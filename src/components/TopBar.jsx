import React, { useState, useRef, useEffect } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Info,
  Lock,
  RotateCcw,
  Shield,
  Smartphone,
  UserCheck,
  WifiOff,
  Building2,
} from 'lucide-react';
import { useHR } from '../context/HRContext';
import { COMPANY_INFO } from '../data/seedData';
import { formatTime, getSiteById } from '../utils/calculations';

export default function TopBar({ onSelectHRTab }) {
  const {
    persona,
    setPersona,
    employees,
    activeGuardId,
    setActiveGuardId,
    notifications,
    unreadNotificationsCount,
    markAllNotificationsRead,
    markNotificationRead,
    resetDemoData,
    isOfflineMode,
  } = useHR();

  const [notifOpen, setNotifOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const activeGuard = employees.find((e) => e.id === activeGuardId) || employees[0];

  return (
    <header className="sticky top-0 z-40 bg-slate-900 text-white border-b border-slate-800 shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Brand & Organization */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base tracking-tight text-white">
                HRSync
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-slate-800 border border-slate-700 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                <Lock className="w-2.5 h-2.5" />
                {persona === 'hr' ? 'RBAC: HR Admin' : 'RBAC: Guard (Self-Only)'}
              </span>
              {isOfflineMode && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-400/40 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  <WifiOff className="w-2.5 h-2.5" />
                  Offline Sim
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {COMPANY_INFO.name} • Kanpur
            </p>
          </div>
        </div>

        {/* Right: Role Switcher, Guard Picker (when in Guard view), Notifications, Reset */}
        <div className="flex items-center gap-2 flex-wrap">
          {persona === 'guard' && (
            <div className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1">
              <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 hidden sm:block" />
              <select
                value={activeGuard?.id}
                onChange={(e) => setActiveGuardId(e.target.value)}
                aria-label="Select Guard Profile"
                className="bg-transparent text-xs font-medium text-slate-100 focus:outline-none cursor-pointer max-w-[155px] sm:max-w-[210px]"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id} className="bg-slate-900 text-white">
                    {emp.code} • {emp.name} ({getSiteById(emp.siteId).code})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Instant Role Switcher */}
          <div
            className="inline-flex rounded-xl bg-slate-800 p-1 border border-slate-700"
            role="group"
            aria-label="Role Switcher"
          >
            <button
              type="button"
              onClick={() => setPersona('hr')}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                persona === 'hr'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>HR Manager</span>
            </button>
            <button
              type="button"
              onClick={() => setPersona('guard')}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                persona === 'guard'
                  ? 'bg-emerald-500 text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Field Guard</span>
            </button>
          </div>

          {/* Notification Center */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="relative p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors cursor-pointer"
              aria-label="Open Notification Center"
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center ring-2 ring-slate-900">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Notification Center</h4>
                    <p className="text-[11px] text-slate-500">
                      Real-time attendance, SLA & sync alerts
                    </p>
                  </div>
                  {unreadNotificationsCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      All caught up! No notifications.
                    </div>
                  ) : (
                    notifications.slice(0, 12).map((n) => {
                      const badgeColor =
                        n.type === 'alert'
                          ? 'bg-rose-100 text-rose-700'
                          : n.type === 'warning' || n.type === 'offline'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-emerald-100 text-emerald-700';

                      const Icon =
                        n.type === 'alert' || n.type === 'warning'
                          ? AlertTriangle
                          : n.type === 'offline'
                          ? WifiOff
                          : Info;

                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            if (n.targetTab && onSelectHRTab && persona === 'hr') {
                              onSelectHRTab(n.targetTab);
                            }
                            setNotifOpen(false);
                          }}
                          className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                            !n.read ? 'bg-slate-50/80' : ''
                          }`}
                        >
                          <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${badgeColor}`}>
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p
                                className={`text-xs truncate ${
                                  !n.read ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'
                                }`}
                              >
                                {n.title}
                              </p>
                              {!n.read && (
                                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                              {n.detail}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-1">
                              {formatTime(n.timestamp)}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Reset Demo Data */}
          <button
            type="button"
            onClick={resetDemoData}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            title="Reset Demo Data"
            aria-label="Reset Demo Data"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
