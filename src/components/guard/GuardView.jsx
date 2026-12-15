import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  FileText,
  IndianRupee,
  Lock,
  MapPin,
  Megaphone,
  MessageCircle,
  Navigation,
  Send,
  ShieldCheck,
  User,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useHR } from '../../context/HRContext';
import { SHIFTS } from '../../data/seedData';
import {
  calculateEmployeePayroll,
  calculatePunctualityScore,
  formatDateShort,
  formatINR,
  formatTime,
  getSiteById,
} from '../../utils/calculations';
import MaskedField from '../MaskedField';
import PayslipModal from '../PayslipModal';

export default function GuardView() {
  const {
    employees,
    activeGuardId,
    attendance,
    isOfflineMode,
    toggleOfflineMode,
    recordGuardPunch,
    leaves,
    submitLeaveRequest,
    announcements,
    markAnnouncementRead,
    chatThreads,
    sendChatMessage,
    ensureDirectThread,
  } = useHR();

  const [tab, setTab] = useState('checkin'); // 'checkin' | 'leave' | 'messages' | 'pay'
  const [simInsideGeo, setSimInsideGeo] = useState(true);
  const [nowTick, setNowTick] = useState(Date.now());
  const [payslipOpen, setPayslipOpen] = useState(false);

  // 3-step leave form state
  const [leaveStep, setLeaveStep] = useState(1);
  const [leaveType, setLeaveType] = useState('Medical Leave (Paid)');
  const [startDate, setStartDate] = useState('2026-12-16');
  const [endDate, setEndDate] = useState('2026-12-16');
  const [reason, setReason] = useState('');

  // Guard chat state
  const [selectedChatTab, setSelectedChatTab] = useState('direct'); // 'direct' | 'site'
  const [chatInput, setChatInput] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const guard = employees.find((e) => e.id === activeGuardId) || employees[0];
  const site = getSiteById(guard.siteId);
  const shiftInfo = SHIFTS[guard.shift];
  const todayAtt = attendance.find((a) => a.employeeId === guard.id);

  const isPunchedIn = Boolean(todayAtt?.punchInTime && !todayAtt?.punchOutTime);
  const isShiftCompleted = Boolean(todayAtt?.punchInTime && todayAtt?.punchOutTime);
  const isPendingSync = todayAtt?.syncStatus === 'Pending Sync';

  // Live shift timer string
  const shiftTimerText = useMemo(() => {
    if (!todayAtt?.punchInTime) return '00:00:00';
    const endMs = todayAtt.punchOutTime
      ? new Date(todayAtt.punchOutTime).getTime()
      : nowTick;
    const diffSec = Math.max(
      0,
      Math.floor((endMs - new Date(todayAtt.punchInTime).getTime()) / 1000)
    );
    const hrs = String(Math.floor(diffSec / 3600)).padStart(2, '0');
    const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
    const secs = String(diffSec % 60).padStart(2, '0');
    return `${hrs}:${mins}:${secs}`;
  }, [todayAtt, nowTick]);

  // Simulated display coordinates
  const displayCoords = todayAtt?.coords || {
    lat: Number((site.coords.lat + (simInsideGeo ? 0.0002 : 0.0042)).toFixed(4)),
    lng: Number((site.coords.lng - (simInsideGeo ? 0.0002 : 0.0042)).toFixed(4)),
  };

  // Guard's own leave requests
  const myLeaves = useMemo(
    () => leaves.filter((l) => l.employeeId === guard.id),
    [leaves, guard.id]
  );

  // Relevant announcements for this guard
  const myAnnouncements = useMemo(
    () =>
      announcements.filter((a) => {
        if (a.targetType === 'All') return true;
        if (a.targetType === 'Site') return a.targetValue === guard.siteId;
        if (a.targetType === 'Shift') return a.targetValue === guard.shift;
        return false;
      }),
    [announcements, guard.siteId, guard.shift]
  );

  const unreadAnnCount = myAnnouncements.filter(
    (a) => !a.readBy.includes(guard.id)
  ).length;

  // Guard's payroll & punctuality
  const payroll = useMemo(
    () => calculateEmployeePayroll(guard, todayAtt, leaves),
    [guard, todayAtt, leaves]
  );
  const punctuality = useMemo(
    () => calculatePunctualityScore(guard, todayAtt),
    [guard, todayAtt]
  );

  // Chat thread resolution
  const siteThread = chatThreads.find(
    (t) => t.type === 'site' && t.siteId === guard.siteId
  );
  const directThread = chatThreads.find(
    (t) => t.type === 'direct' && t.employeeId === guard.id
  );
  const activeThread = selectedChatTab === 'site' ? siteThread : directThread;

  const handleSendGuardChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    let threadId = activeThread?.id;
    if (!threadId && selectedChatTab === 'direct') {
      threadId = ensureDirectThread(guard.id);
    }
    if (threadId) {
      sendChatMessage(threadId, 'Guard', guard.name, chatInput, guard.id);
      setChatInput('');
    }
  };

  const handleLeaveSubmit = (e) => {
    e.preventDefault();
    if (!reason.trim()) return;
    submitLeaveRequest({
      employeeId: guard.id,
      leaveType,
      startDate,
      endDate,
      reason: reason.trim(),
    });
    setReason('');
    setLeaveStep(1);
  };

  return (
    <div className="max-w-md mx-auto pb-24 px-3 pt-4">
      {/* Guard Identity Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-md mb-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              {guard.code} • {guard.role}
            </span>
            <h1 className="text-lg font-extrabold mt-1.5 leading-tight">{guard.name}</h1>
            <p className="text-xs text-slate-300 flex items-center gap-1 mt-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              {site.name} • {shiftInfo.label}
            </p>
          </div>
          <div className="text-right shrink-0">
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800 border border-slate-700 px-2 py-1 text-[10px] font-semibold text-slate-300">
              <Lock className="w-3 h-3 text-emerald-400" />
              Private View
            </span>
          </div>
        </div>

        {/* Offline Mode Simulator Toggle (Always visible & easy to tap) */}
        <div className="mt-3.5 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isOfflineMode ? (
              <WifiOff className="w-4 h-4 text-amber-400" />
            ) : (
              <Wifi className="w-4 h-4 text-emerald-400" />
            )}
            <div>
              <p className="text-xs font-bold">
                {isOfflineMode ? 'Offline Mode Active' : 'Online • Live Sync'}
              </p>
              <p className="text-[10px] text-slate-400">
                {isOfflineMode
                  ? 'Punches save on phone & sync later'
                  : 'Connected to Kanpur HR Server'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleOfflineMode}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              isOfflineMode
                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                : 'bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700'
            }`}
          >
            {isOfflineMode ? 'Go Online & Sync' : 'Simulate Offline'}
          </button>
        </div>
      </div>

      {/* TAB 1: PUNCH IN / OUT & GEO-FENCE */}
      {tab === 'checkin' && (
        <div className="space-y-4">
          {/* Geo-Fence & GPS Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Navigation className="w-4 h-4 text-slate-700" />
                Duty Location Check
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                  (todayAtt?.punchInTime ? todayAtt.withinGeofence : simInsideGeo)
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {(todayAtt?.punchInTime ? todayAtt.withinGeofence : simInsideGeo)
                  ? 'Inside Site Area'
                  : 'Outside Site Area'}
              </span>
            </div>

            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/80 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Assigned Site:</span>
                <span className="font-bold text-slate-900">{site.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">GPS Coordinates:</span>
                <span className="font-mono font-semibold text-slate-700">
                  {displayCoords.lat}° N, {displayCoords.lng}° E
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Geo-Fence Radius:</span>
                <span className="font-semibold text-slate-700">{site.radiusMeters} meters</span>
              </div>
            </div>

            {/* Demo GPS Simulator Selector */}
            <div className="mt-3 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-500 font-medium">Test GPS Position:</span>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setSimInsideGeo(true)}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                    simInsideGeo
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Inside Gate
                </button>
                <button
                  type="button"
                  onClick={() => setSimInsideGeo(false)}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                    !simInsideGeo
                      ? 'bg-white text-rose-700 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Outside (450m)
                </button>
              </div>
            </div>
          </div>

          {/* Giant One-Tap Punch Button Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs text-center">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Today&apos;s Duty Timer
              </span>
              {isPendingSync && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                  <WifiOff className="w-3 h-3" />
                  Pending Sync
                </span>
              )}
              {todayAtt?.syncStatus === 'Synced' && todayAtt?.punchInTime && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="w-3 h-3" />
                  Synced
                </span>
              )}
            </div>

            <div className="text-4xl font-extrabold font-mono tracking-tight text-slate-900 my-2">
              {shiftTimerText}
            </div>
            <p className="text-xs text-slate-500 mb-5">
              Shift Timing: <span className="font-semibold text-slate-700">{shiftInfo.time}</span>
            </p>

            {/* Primary Giant Tap Target */}
            {!isPunchedIn ? (
              <button
                type="button"
                onClick={() => recordGuardPunch(guard.id, 'in', simInsideGeo)}
                className={`w-full py-5 px-6 rounded-2xl font-extrabold text-lg text-white shadow-lg active:scale-[0.98] transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                  isOfflineMode
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-6 h-6" />
                  {isShiftCompleted ? 'PUNCH IN AGAIN' : 'TAP TO PUNCH IN'}
                </span>
                <span className="text-xs font-medium opacity-90">
                  {isOfflineMode
                    ? 'Will save on phone (Offline Backup)'
                    : 'Saves GPS location & starts shift'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => recordGuardPunch(guard.id, 'out', simInsideGeo)}
                className="w-full py-5 px-6 rounded-2xl bg-rose-600 hover:bg-rose-700 font-extrabold text-lg text-white shadow-lg active:scale-[0.98] transition-all flex flex-col items-center justify-center gap-1 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Clock className="w-6 h-6" />
                  TAP TO PUNCH OUT
                </span>
                <span className="text-xs font-medium opacity-90">
                  Started at {formatTime(todayAtt.punchInTime)}
                </span>
              </button>
            )}

            {/* Simple Punch Summary */}
            <div className="grid grid-cols-2 gap-2.5 mt-4 text-left">
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/70">
                <p className="text-[11px] text-slate-500 font-medium">Punch In Time</p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {formatTime(todayAtt?.punchInTime)}
                </p>
              </div>
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/70">
                <p className="text-[11px] text-slate-500 font-medium">Punch Out Time</p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {formatTime(todayAtt?.punchOutTime)}
                </p>
              </div>
            </div>
          </div>

          {/* Unread Urgent Announcement Alert */}
          {unreadAnnCount > 0 && (
            <button
              type="button"
              onClick={() => setTab('messages')}
              className="w-full bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 text-left flex items-center justify-between gap-3 cursor-pointer hover:bg-amber-100/70 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-amber-950">
                    {unreadAnnCount} New Notice{unreadAnnCount > 1 ? 's' : ''} from HR
                  </p>
                  <p className="text-xs text-amber-800">Tap here to read & confirm</p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-amber-800 shrink-0" />
            </button>
          )}
        </div>
      )}

      {/* TAB 2: 3-STEP LEAVE REQUEST & LIVE TRACKER */}
      {tab === 'leave' && (
        <div className="space-y-4">
          <form
            onSubmit={handleLeaveSubmit}
            className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-extrabold text-slate-900">Apply for Leave</h2>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                Step {leaveStep} of 3
              </span>
            </div>

            {/* Step Progress Bar */}
            <div className="grid grid-cols-3 gap-1.5 mb-4">
              {[1, 2, 3].map((stepNum) => (
                <div
                  key={stepNum}
                  className={`h-2 rounded-full transition-colors ${
                    leaveStep >= stepNum ? 'bg-emerald-600' : 'bg-slate-200'
                  }`}
                />
              ))}
            </div>

            {leaveStep === 1 && (
              <div className="space-y-2.5">
                <p className="text-sm font-bold text-slate-800">1. Choose Leave Type</p>
                {[
                  {
                    val: 'Medical Leave (Paid)',
                    desc: 'Fever, sickness, or hospital visit (Full Pay)',
                  },
                  {
                    val: 'Earned Leave (Paid)',
                    desc: 'Planned family event or personal work (Full Pay)',
                  },
                  {
                    val: 'Casual Leave (Unpaid)',
                    desc: 'Emergency off when paid balance is used',
                  },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setLeaveType(opt.val)}
                    className={`w-full text-left p-3.5 rounded-xl border-2 transition-all cursor-pointer ${
                      leaveType === opt.val
                        ? 'border-emerald-600 bg-emerald-50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-sm font-bold text-slate-900">{opt.val}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{opt.desc}</p>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setLeaveStep(2)}
                  className="w-full mt-2 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  Next: Pick Dates
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {leaveStep === 2 && (
              <div className="space-y-3">
                <p className="text-sm font-bold text-slate-800">2. Select Dates</p>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    From Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      if (e.target.value > endDate) setEndDate(e.target.value);
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm font-semibold text-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    To Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm font-semibold text-slate-900"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setLeaveStep(1)}
                    className="py-3 rounded-xl border border-slate-300 font-bold text-sm text-slate-700 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeaveStep(3)}
                    className="py-3 rounded-xl bg-slate-900 text-white font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    Next: Reason
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {leaveStep === 3 && (
              <div className="space-y-3">
                <p className="text-sm font-bold text-slate-800">3. Short Reason</p>
                <div className="bg-slate-50 rounded-xl p-3 text-xs text-slate-600">
                  <span className="font-bold text-slate-900">{leaveType}</span> •{' '}
                  {formatDateShort(startDate)} to {formatDateShort(endDate)}
                </div>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Write a short reason (e.g. Fever / Family function)..."
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setLeaveStep(2)}
                    className="py-3.5 rounded-xl border border-slate-300 font-bold text-sm text-slate-700 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm cursor-pointer"
                  >
                    Send Leave Request
                  </button>
                </div>
              </div>
            )}
          </form>

          {/* Live Visual Status Tracker */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <h3 className="text-sm font-extrabold text-slate-900 mb-3">
              My Leave Status Tracker
            </h3>
            {myLeaves.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No leave requests submitted yet.
              </p>
            ) : (
              <div className="space-y-3">
                {myLeaves.map((lv) => {
                  const isApproved = lv.status === 'Approved';
                  const isRejected = lv.status === 'Rejected';
                  return (
                    <div
                      key={lv.id}
                      className="rounded-xl border border-slate-200 p-3.5 bg-slate-50/70"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{lv.leaveType}</p>
                          <p className="text-xs text-slate-600">
                            {formatDateShort(lv.startDate)} – {formatDateShort(lv.endDate)} ({lv.days}d)
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isApproved
                              ? 'bg-emerald-100 text-emerald-800'
                              : isRejected
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {lv.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1.5 italic">
                        &ldquo;{lv.reason}&rdquo;
                      </p>

                      {/* 3-Node Visual Tracker: Submitted -> Pending Review -> Approved/Rejected */}
                      <div className="mt-3 pt-2.5 border-t border-slate-200/80 flex items-center justify-between text-[11px] font-semibold">
                        <div className="flex items-center gap-1 text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Submitted</span>
                        </div>
                        <div className="flex-1 h-0.5 bg-emerald-400 mx-1.5" />
                        <div className="flex items-center gap-1 text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Pending Review</span>
                        </div>
                        <div
                          className={`flex-1 h-0.5 mx-1.5 ${
                            isApproved
                              ? 'bg-emerald-500'
                              : isRejected
                              ? 'bg-rose-400'
                              : 'bg-slate-300'
                          }`}
                        />
                        <div
                          className={`flex items-center gap-1 ${
                            isApproved
                              ? 'text-emerald-700 font-bold'
                              : isRejected
                              ? 'text-rose-700 font-bold'
                              : 'text-slate-400'
                          }`}
                        >
                          {isApproved ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : isRejected ? (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          <span>{isApproved ? 'Approved' : isRejected ? 'Rejected' : 'Decision'}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: NOTICES & WHATSAPP-STYLE CHAT */}
      {tab === 'messages' && (
        <div className="space-y-4">
          {/* Announcements with Read Receipts */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5 mb-3">
              <Megaphone className="w-4 h-4 text-slate-700" />
              HR Instructions & Notices
            </h2>
            <div className="space-y-3">
              {myAnnouncements.map((ann) => {
                const hasRead = ann.readBy.includes(guard.id);
                return (
                  <div
                    key={ann.id}
                    className={`rounded-xl border p-3.5 ${
                      ann.urgent && !hasRead
                        ? 'border-amber-300 bg-amber-50/70'
                        : 'border-slate-200 bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900">{ann.title}</p>
                      {ann.urgent && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold shrink-0">
                          Urgent
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
                      {ann.message}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500">
                        {formatTime(ann.createdAt)} • {ann.createdBy}
                      </span>
                      {hasRead ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <CheckCheck className="w-4 h-4" />
                          Confirmed Read
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => markAnnouncementRead(ann.id, guard.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Mark as Read
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* WhatsApp-Style Chat */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                <span className="text-sm font-bold">Quick Chat</span>
              </div>
              <div className="inline-flex rounded-lg bg-slate-800 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedChatTab('direct')}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                    selectedChatTab === 'direct'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300'
                  }`}
                >
                  HR Office
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedChatTab('site')}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                    selectedChatTab === 'site'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300'
                  }`}
                >
                  Site Group
                </button>
              </div>
            </div>

            <div className="bg-[#efeae2] p-3.5 h-64 overflow-y-auto space-y-2.5">
              {!activeThread || activeThread.messages.length === 0 ? (
                <div className="text-center text-xs text-slate-600 bg-white/80 rounded-xl p-3 my-8">
                  Send a message to {selectedChatTab === 'site' ? `${site.name} group` : 'HR Desk'}.
                </div>
              ) : (
                activeThread.messages.map((msg) => {
                  const isMine = msg.senderRole === 'Guard' && msg.senderId === guard.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2 shadow-xs text-xs ${
                          isMine
                            ? 'bg-emerald-600 text-white rounded-br-xs'
                            : 'bg-white text-slate-900 rounded-bl-xs'
                        }`}
                      >
                        {!isMine && (
                          <p className="text-[10px] font-bold text-emerald-700 mb-0.5">
                            {msg.senderName}
                          </p>
                        )}
                        <p className="leading-snug">{msg.text}</p>
                        <p
                          className={`text-[9px] mt-1 text-right ${
                            isMine ? 'text-emerald-100' : 'text-slate-400'
                          }`}
                        >
                          {formatTime(msg.timestamp)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleSendGuardChat}
              className="p-2.5 bg-slate-50 border-t border-slate-200 flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                className="p-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 4: MY PAY, PUNCTUALITY & MASKED PROFILE */}
      {tab === 'pay' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  Estimated December Salary
                </p>
                <p className="text-3xl font-extrabold text-slate-900 mt-0.5">
                  {formatINR(payroll.netPay)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayslipOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                View Payslip
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-100 text-center">
              <div className="bg-slate-50 rounded-xl p-2.5">
                <p className="text-[11px] text-slate-500">Shifts</p>
                <p className="text-base font-extrabold text-slate-900">
                  {payroll.shiftsCompleted}
                </p>
              </div>
              <div className="bg-slate-50 rounded-xl p-2.5">
                <p className="text-[11px] text-slate-500">Paid Leave</p>
                <p className="text-base font-extrabold text-emerald-700">
                  {payroll.approvedPaidLeaveDays}d
                </p>
              </div>
              <div className="bg-slate-50 rounded-xl p-2.5">
                <p className="text-[11px] text-slate-500">Punctuality</p>
                <p className="text-base font-extrabold text-slate-900">{punctuality}%</p>
              </div>
            </div>
          </div>

          {/* Benefits & Protected IDs */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <User className="w-4 h-4 text-slate-700" />
                My Protected Details
              </h3>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                Encrypted
              </span>
            </div>

            <div className="space-y-2.5 pt-1">
              <MaskedField label="Aadhaar Number" value={guard.aadhaar} />
              <MaskedField label="Bank Account" value={guard.bankAccount} />
              <MaskedField label="PF UAN Number" value={guard.uan} />
              <MaskedField label="ESIC Health ID" value={guard.esic} />
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
              <span
                className={`flex-1 text-center py-2 rounded-xl text-xs font-bold ${
                  guard.pfActive
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                PF Benefits: {guard.pfActive ? 'Active' : 'Exempt'}
              </span>
              <span
                className={`flex-1 text-center py-2 rounded-xl text-xs font-bold ${
                  guard.esiActive
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                ESIC Medical: {guard.esiActive ? 'Active' : 'Exempt'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Bottom Navigation for Mobile-First Guard UX */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 shadow-lg"
        aria-label="Guard Navigation"
      >
        <div className="max-w-md mx-auto grid grid-cols-4">
          {[
            { id: 'checkin', label: 'Duty Punch', icon: MapPin },
            { id: 'leave', label: 'Leave', icon: Calendar },
            {
              id: 'messages',
              label: 'Notices',
              icon: MessageCircle,
              badge: unreadAnnCount > 0 ? unreadAnnCount : null,
            },
            { id: 'pay', label: 'My Pay', icon: IndianRupee },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative py-2.5 px-1 flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  active ? 'text-emerald-700 bg-emerald-50/60' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
                {item.badge && (
                  <span className="absolute top-1.5 right-4 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {payslipOpen && (
        <PayslipModal
          employee={guard}
          payroll={payroll}
          onClose={() => setPayslipOpen(false)}
        />
      )}
    </div>
  );
}
