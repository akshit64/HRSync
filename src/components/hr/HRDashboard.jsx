import React from 'react';
import {
  Award,
  CalendarClock,
  IndianRupee,
  LayoutDashboard,
  MapPin,
  MessageSquareText,
} from 'lucide-react';
import { useHR } from '../../context/HRContext';
import AttendancePanel from './AttendancePanel';
import CommsPanel from './CommsPanel';
import LeavesPanel from './LeavesPanel';
import OverviewPanel from './OverviewPanel';
import PayrollPanel from './PayrollPanel';
import SupportModulesPanel from './SupportModulesPanel';

export default function HRDashboard({ activeTab, setActiveTab }) {
  const { leaves, attendance, overdueLeavesCount } = useHR();

  const pendingLeavesCount = leaves.filter(
    (l) => l.status === 'Pending Review'
  ).length;
  const offlinePendingCount = attendance.filter(
    (a) => a.syncStatus === 'Pending Sync'
  ).length;

  const navItems = [
    { id: 'overview', label: 'Analytics & Overview', icon: LayoutDashboard },
    {
      id: 'attendance',
      label: 'Site Attendance',
      icon: MapPin,
      badge: offlinePendingCount > 0 ? offlinePendingCount : null,
      badgeTone: 'amber',
    },
    {
      id: 'leaves',
      label: 'Leave Approvals',
      icon: CalendarClock,
      badge: pendingLeavesCount > 0 ? pendingLeavesCount : null,
      badgeTone: overdueLeavesCount > 0 ? 'rose' : 'amber',
    },
    { id: 'payroll', label: 'Automated Payroll', icon: IndianRupee },
    { id: 'comms', label: 'Broadcasts & Chat', icon: MessageSquareText },
    { id: 'support', label: 'Onboarding & PF', icon: Award },
  ];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-5">
      {/* Responsive Horizontal Navigation Tabs */}
      <div className="mb-5 overflow-x-auto pb-1">
        <div
          className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-2xl p-1.5 shadow-xs min-w-full sm:min-w-0"
          role="tablist"
          aria-label="HR Manager Modules"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
                {item.badge && (
                  <span
                    className={`min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-extrabold flex items-center justify-center ${
                      item.badgeTone === 'rose'
                        ? 'bg-rose-500 text-white'
                        : 'bg-amber-400 text-slate-950'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Panel */}
      {activeTab === 'overview' && <OverviewPanel onNavigate={setActiveTab} />}
      {activeTab === 'attendance' && <AttendancePanel />}
      {activeTab === 'leaves' && <LeavesPanel />}
      {activeTab === 'payroll' && <PayrollPanel />}
      {activeTab === 'comms' && <CommsPanel />}
      {activeTab === 'support' && <SupportModulesPanel />}
    </div>
  );
}
