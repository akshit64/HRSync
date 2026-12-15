import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_ANNOUNCEMENTS,
  INITIAL_APPLICANTS,
  INITIAL_ATTENDANCE,
  INITIAL_CHAT_THREADS,
  INITIAL_EMPLOYEES,
  INITIAL_LEAVES,
  INITIAL_NOTIFICATIONS,
  SITES,
} from '../data/seedData';
import { getHoursWaiting, getSiteById } from '../utils/calculations';

const STORAGE_KEY = 'hrsync_amazing_security_v1';

const HRContext = createContext(null);

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.employees)) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Failed to parse HRSync localStorage state:', e);
  }
  return {
    persona: 'hr', // 'hr' | 'guard'
    activeGuardId: 'emp-104', // Default guard: Vikram Pratap Singh (Night Shift, Scheduled) for easy demo punch-in
    isOfflineMode: false,
    employees: INITIAL_EMPLOYEES,
    attendance: INITIAL_ATTENDANCE,
    offlineQueue: [], // Queued punches when offline
    leaves: INITIAL_LEAVES,
    announcements: INITIAL_ANNOUNCEMENTS,
    chatThreads: INITIAL_CHAT_THREADS,
    applicants: INITIAL_APPLICANTS,
    notifications: INITIAL_NOTIFICATIONS,
  };
}

export function HRProvider({ children }) {
  const [state, setState] = useState(loadInitialState);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Failed to persist HRSync state:', e);
    }
  }, [state]);

  const addToast = (message, tone = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const pushNotification = (notif) => {
    setState((prev) => ({
      ...prev,
      notifications: [
        {
          id: `notif-${Date.now()}`,
          timestamp: new Date().toISOString(),
          read: false,
          ...notif,
        },
        ...prev.notifications,
      ],
    }));
  };

  const setPersona = (persona) => {
    setState((prev) => ({ ...prev, persona }));
  };

  const setActiveGuardId = (activeGuardId) => {
    setState((prev) => ({ ...prev, activeGuardId }));
  };

  // Toggle offline mode: when turning back ONLINE, automatically sync queued punches!
  const toggleOfflineMode = () => {
    setState((prev) => {
      const nextOffline = !prev.isOfflineMode;
      if (!nextOffline) {
        // Going back online: sync any queued punches AND any guard's Pending Sync attendance records
        const pendingGuardIds = new Set(prev.offlineQueue.map((q) => q.employeeId));
        const updatedAttendance = prev.attendance.map((att) => {
          if (pendingGuardIds.has(att.employeeId) || att.syncStatus === 'Pending Sync') {
            return {
              ...att,
              syncStatus: 'Synced',
              status: att.withinGeofence ? 'Present' : 'Late',
              verifiedByHR: true,
            };
          }
          return att;
        });

        const syncedCount =
          prev.offlineQueue.length > 0
            ? prev.offlineQueue.length
            : prev.attendance.filter((a) => a.syncStatus === 'Pending Sync').length;

        const newNotifs =
          syncedCount > 0
            ? [
                {
                  id: `notif-sync-${Date.now()}`,
                  type: 'offline',
                  title: `${syncedCount} Offline Punch${syncedCount > 1 ? 'es' : ''} Auto-Synced`,
                  detail: 'Saved offline timestamps & GPS coordinates uploaded and applied to Payroll.',
                  timestamp: new Date().toISOString(),
                  read: false,
                  targetTab: 'attendance',
                },
                ...prev.notifications,
              ]
            : prev.notifications;

        setTimeout(() => {
          addToast(
            syncedCount > 0
              ? `Back online! ${syncedCount} offline punch(es) synced & payroll updated.`
              : 'Network restored: Online mode active.',
            'success'
          );
        }, 50);

        return {
          ...prev,
          isOfflineMode: false,
          offlineQueue: [],
          attendance: updatedAttendance,
          notifications: newNotifs,
        };
      } else {
        setTimeout(() => {
          addToast('Offline Mode simulated. Punches will queue locally.', 'warning');
        }, 50);
        return {
          ...prev,
          isOfflineMode: true,
        };
      }
    });
  };

  // Guard Punch In / Punch Out with simulated GPS + Geofence check + Offline backup
  const recordGuardPunch = (employeeId, actionType, simulatedInsideGeofence = true) => {
    const emp = state.employees.find((e) => e.id === employeeId);
    if (!emp) return;
    const site = getSiteById(emp.siteId);
    const nowIso = new Date().toISOString();

    // Simulated GPS coordinates: inside radius (~20m offset) or outside radius (~450m offset)
    const offset = simulatedInsideGeofence ? 0.0002 : 0.0042;
    const coords = {
      lat: Number((site.coords.lat + offset).toFixed(4)),
      lng: Number((site.coords.lng - offset).toFixed(4)),
    };

    setState((prev) => {
      const existing = prev.attendance.find((a) => a.employeeId === employeeId);
      const isOffline = prev.isOfflineMode;

      const updatedRecord = {
        id: existing?.id || `att-${employeeId}`,
        employeeId,
        siteId: emp.siteId,
        shift: emp.shift,
        status: isOffline
          ? 'Offline Sync'
          : simulatedInsideGeofence
          ? 'Present'
          : 'Late',
        punchInTime: actionType === 'in' ? nowIso : existing?.punchInTime || nowIso,
        punchOutTime: actionType === 'out' ? nowIso : existing?.punchOutTime || null,
        coords,
        withinGeofence: simulatedInsideGeofence,
        syncStatus: isOffline ? 'Pending Sync' : 'Synced',
        overtimeAdded: existing?.overtimeAdded || 0,
        verifiedByHR: !isOffline,
      };

      const nextAttendance = existing
        ? prev.attendance.map((a) => (a.employeeId === employeeId ? updatedRecord : a))
        : [...prev.attendance, updatedRecord];

      const nextQueue = isOffline
        ? [
            ...prev.offlineQueue.filter((q) => q.employeeId !== employeeId),
            {
              id: `oq-${Date.now()}`,
              employeeId,
              actionType,
              timestamp: nowIso,
              coords,
              withinGeofence: simulatedInsideGeofence,
            },
          ]
        : prev.offlineQueue;

      const notif = {
        id: `notif-punch-${Date.now()}`,
        type: isOffline ? 'offline' : simulatedInsideGeofence ? 'info' : 'warning',
        title: isOffline
          ? `Offline Punch Saved: ${emp.name}`
          : `${emp.name} Punched ${actionType === 'in' ? 'In' : 'Out'} (${site.name})`,
        detail: isOffline
          ? `Queued locally at ${new Date(nowIso).toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
            })}. Awaiting sync.`
          : simulatedInsideGeofence
          ? `Verified inside ${site.radiusMeters}m geo-fence.`
          : `Warning: Punched outside ${site.name} geo-fence radius.`,
        timestamp: nowIso,
        read: false,
        targetTab: 'attendance',
      };

      return {
        ...prev,
        attendance: nextAttendance,
        offlineQueue: nextQueue,
        notifications: [notif, ...prev.notifications],
      };
    });

    if (state.isOfflineMode) {
      addToast(
        `Saved offline! Punch ${actionType === 'in' ? 'In' : 'Out'} queued for auto-sync.`,
        'warning'
      );
    } else if (!simulatedInsideGeofence) {
      addToast('Punched outside geo-fence! Flagged for HR review.', 'warning');
    } else {
      addToast(
        `Punch ${actionType === 'in' ? 'In' : 'Out'} verified at ${site.name}.`,
        'success'
      );
    }
  };

  // HR Attendance manual status / overtime update -> triggers live Payroll recalc
  const updateAttendanceStatus = (employeeId, updates) => {
    setState((prev) => {
      const emp = prev.employees.find((e) => e.id === employeeId);
      const nextAttendance = prev.attendance.map((att) =>
        att.employeeId === employeeId
          ? {
              ...att,
              ...updates,
              syncStatus: 'Synced',
              verifiedByHR: true,
            }
          : att
      );
      return {
        ...prev,
        attendance: nextAttendance,
        notifications: [
          {
            id: `notif-hratt-${Date.now()}`,
            type: 'info',
            title: `Attendance Updated: ${emp?.name || employeeId}`,
            detail: `Status set to ${updates.status || 'Updated'}${
              updates.overtimeAdded !== undefined
                ? ` • OT: ${updates.overtimeAdded}h`
                : ''
            }. Payroll recalculated.`,
            timestamp: new Date().toISOString(),
            read: false,
            targetTab: 'payroll',
          },
          ...prev.notifications,
        ],
      };
    });
    addToast('Attendance updated & Payroll recalculated in real time.', 'success');
  };

  // Submit Leave Request (from Guard View)
  const submitLeaveRequest = ({ employeeId, leaveType, startDate, endDate, reason }) => {
    const emp = state.employees.find((e) => e.id === employeeId);
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = Math.max(
      1,
      Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
    );
    const isPaid = !leaveType.toLowerCase().includes('unpaid');
    const newLeave = {
      id: `lv-${Date.now()}`,
      employeeId,
      leaveType,
      isPaid,
      startDate,
      endDate,
      days,
      reason,
      status: 'Pending Review',
      submittedAt: new Date().toISOString(),
      reminderSent: false,
      reviewedBy: null,
      reviewedAt: null,
    };

    setState((prev) => ({
      ...prev,
      leaves: [newLeave, ...prev.leaves],
      notifications: [
        {
          id: `notif-lv-${Date.now()}`,
          type: 'info',
          title: `New Leave Request: ${emp?.name || 'Guard'}`,
          detail: `${leaveType} (${days} day${days > 1 ? 's' : ''}) submitted for review.`,
          timestamp: new Date().toISOString(),
          read: false,
          targetTab: 'leaves',
        },
        ...prev.notifications,
      ],
    }));
    addToast('Leave request submitted! Live status tracker updated.', 'success');
  };

  // Approve or Reject Leave (from HR Manager View)
  const reviewLeaveRequest = (leaveId, decision) => {
    const targetLeave = state.leaves.find((l) => l.id === leaveId);
    if (!targetLeave) return;
    const emp = state.employees.find((e) => e.id === targetLeave.employeeId);

    setState((prev) => ({
      ...prev,
      leaves: prev.leaves.map((lv) =>
        lv.id === leaveId
          ? {
              ...lv,
              status: decision,
              reviewedBy: 'HR Manager (S. Kulshrestha)',
              reviewedAt: new Date().toISOString(),
            }
          : lv
      ),
      notifications: [
        {
          id: `notif-lvrev-${Date.now()}`,
          type: decision === 'Approved' ? 'info' : 'warning',
          title: `Leave ${decision}: ${emp?.name || 'Staff'}`,
          detail:
            decision === 'Approved' && targetLeave.isPaid
              ? `Paid leave (${targetLeave.days}d) approved — Payroll recalculated automatically.`
              : `${targetLeave.leaveType} marked as ${decision}.`,
          timestamp: new Date().toISOString(),
          read: false,
          targetTab: decision === 'Approved' && targetLeave.isPaid ? 'payroll' : 'leaves',
        },
        ...prev.notifications,
      ],
    }));

    addToast(
      decision === 'Approved' && targetLeave.isPaid
        ? `Approved! Paid leave credited & ${emp?.name}'s payroll updated.`
        : `Leave request ${decision.toLowerCase()}.`,
      decision === 'Approved' ? 'success' : 'info'
    );
  };

  // Send Automated Reminder for Overdue (>24h) Leave Requests
  const sendLeaveReminderAlert = (leaveId) => {
    const lv = state.leaves.find((l) => l.id === leaveId);
    const emp = state.employees.find((e) => e.id === lv?.employeeId);
    setState((prev) => ({
      ...prev,
      leaves: prev.leaves.map((item) =>
        item.id === leaveId ? { ...item, reminderSent: true } : item
      ),
      notifications: [
        {
          id: `notif-rem-${Date.now()}`,
          type: 'warning',
          title: `Escalation Alert Sent: ${emp?.name}`,
          detail: `Urgent SLA reminder dispatched to Operations Head for >24h pending leave.`,
          timestamp: new Date().toISOString(),
          read: false,
          targetTab: 'leaves',
        },
        ...prev.notifications,
      ],
    }));
    addToast('SLA escalation alert sent to HR & Operations Desk.', 'warning');
  };

  // Broadcast Targeted Announcement
  const createAnnouncement = ({ title, message, targetType, targetValue, urgent }) => {
    const newAnn = {
      id: `ann-${Date.now()}`,
      title,
      message,
      targetType,
      targetValue,
      urgent,
      createdAt: new Date().toISOString(),
      createdBy: 'HR Manager (Kanpur HQ)',
      readBy: [],
    };
    setState((prev) => ({
      ...prev,
      announcements: [newAnn, ...prev.announcements],
      notifications: [
        {
          id: `notif-ann-${Date.now()}`,
          type: 'info',
          title: `Broadcast Sent: ${title}`,
          detail: `Target: ${
            targetType === 'Site'
              ? getSiteById(targetValue).name
              : targetType === 'Shift'
              ? `${targetValue} Shift`
              : 'All Staff'
          }.`,
          timestamp: new Date().toISOString(),
          read: false,
          targetTab: 'comms',
        },
        ...prev.notifications,
      ],
    }));
    addToast('Targeted announcement broadcast to field staff!', 'success');
  };

  // Mark Announcement as Read (Guard View)
  const markAnnouncementRead = (annId, employeeId) => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((ann) =>
        ann.id === annId && !ann.readBy.includes(employeeId)
          ? { ...ann, readBy: [...ann.readBy, employeeId] }
          : ann
      ),
    }));
    addToast('Read receipt recorded.', 'success');
  };

  // Send Chat Message (WhatsApp-style thread)
  const sendChatMessage = (threadId, senderRole, senderName, text, senderId = null) => {
    if (!text.trim()) return;
    setState((prev) => ({
      ...prev,
      chatThreads: prev.chatThreads.map((thread) =>
        thread.id === threadId
          ? {
              ...thread,
              messages: [
                ...thread.messages,
                {
                  id: `msg-${Date.now()}`,
                  senderRole,
                  senderId,
                  senderName,
                  text: text.trim(),
                  timestamp: new Date().toISOString(),
                },
              ],
            }
          : thread
      ),
    }));
  };

  // Ensure a direct chat thread exists for a guard
  const ensureDirectThread = (employeeId) => {
    const existing = state.chatThreads.find(
      (t) => t.type === 'direct' && t.employeeId === employeeId
    );
    if (existing) return existing.id;
    const emp = state.employees.find((e) => e.id === employeeId);
    if (!emp) return state.chatThreads[0]?.id;
    const site = getSiteById(emp.siteId);
    const newThread = {
      id: `chat-${employeeId}`,
      type: 'direct',
      employeeId,
      title: `${emp.name} (${emp.code})`,
      subtitle: `${emp.role} • ${site.name}`,
      messages: [],
    };
    setState((prev) => ({
      ...prev,
      chatThreads: [...prev.chatThreads, newThread],
    }));
    return newThread.id;
  };

  // Recruitment & Onboarding actions
  const toggleApplicantChecklist = (applicantId, key) => {
    setState((prev) => ({
      ...prev,
      applicants: prev.applicants.map((app) => {
        if (app.id !== applicantId) return app;
        const nextChecklist = {
          ...app.checklist,
          [key]: !app.checklist[key],
        };
        const doneCount = Object.values(nextChecklist).filter(Boolean).length;
        const nextStage =
          doneCount === 4
            ? 'Ready to Deploy'
            : doneCount >= 2
            ? 'Verification'
            : doneCount === 1
            ? 'Document Check'
            : 'Screening';
        return {
          ...app,
          checklist: nextChecklist,
          stage: nextStage,
        };
      }),
    }));
    addToast('Onboarding checklist updated.', 'success');
  };

  const addApplicant = ({ name, phone, experience, appliedForSite }) => {
    const newApp = {
      id: `app-${Date.now()}`,
      name,
      phone,
      experience,
      appliedForSite,
      stage: 'Screening',
      checklist: {
        idProof: false,
        policeVerification: false,
        uniformIssued: false,
        siteAssigned: false,
      },
      appliedDate: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({
      ...prev,
      applicants: [newApp, ...prev.applicants],
    }));
    addToast(`Added applicant ${name} to onboarding tracker.`, 'success');
  };

  const updateSupervisorRating = (employeeId, rating) => {
    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) =>
        e.id === employeeId ? { ...e, supervisorRating: rating } : e
      ),
    }));
    addToast('Supervisor performance rating updated.', 'success');
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const markNotificationRead = (notifId) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notifId ? { ...n, read: true } : n
      ),
    }));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      persona: state.persona,
      activeGuardId: 'emp-104',
      isOfflineMode: false,
      employees: INITIAL_EMPLOYEES,
      attendance: INITIAL_ATTENDANCE,
      offlineQueue: [],
      leaves: INITIAL_LEAVES,
      announcements: INITIAL_ANNOUNCEMENTS,
      chatThreads: INITIAL_CHAT_THREADS,
      applicants: INITIAL_APPLICANTS,
      notifications: INITIAL_NOTIFICATIONS,
    });
    addToast('Demo data reset to Amazing Security Services Kanpur defaults.', 'info');
  };

  const overdueLeavesCount = useMemo(
    () =>
      state.leaves.filter(
        (lv) => lv.status === 'Pending Review' && getHoursWaiting(lv.submittedAt) >= 24
      ).length,
    [state.leaves]
  );

  const unreadNotificationsCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const value = {
    ...state,
    sites: SITES,
    toasts,
    overdueLeavesCount,
    unreadNotificationsCount,
    addToast,
    dismissToast,
    pushNotification,
    setPersona,
    setActiveGuardId,
    toggleOfflineMode,
    recordGuardPunch,
    updateAttendanceStatus,
    submitLeaveRequest,
    reviewLeaveRequest,
    sendLeaveReminderAlert,
    createAnnouncement,
    markAnnouncementRead,
    sendChatMessage,
    ensureDirectThread,
    toggleApplicantChecklist,
    addApplicant,
    updateSupervisorRating,
    markAllNotificationsRead,
    markNotificationRead,
    resetDemoData,
  };

  return <HRContext.Provider value={value}>{children}</HRContext.Provider>;
}

export function useHR() {
  const ctx = useContext(HRContext);
  if (!ctx) throw new Error('useHR must be used inside HRProvider');
  return ctx;
}
