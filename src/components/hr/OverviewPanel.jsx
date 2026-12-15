import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Building2,
  Clock,
  Download,
  IndianRupee,
  ShieldAlert,
  TrendingUp,
  Users,
  WifiOff,
} from 'lucide-react';
import { useHR } from '../../context/HRContext';
import { COMPANY_INFO, SITES, WEEKLY_ATTENDANCE_TREND } from '../../data/seedData';
import {
  calculateEmployeePayroll,
  exportPayrollToCSV,
  formatINR,
  getHoursWaiting,
  getSiteById,
} from '../../utils/calculations';

export default function OverviewPanel({ onNavigate }) {
  const { employees, attendance, leaves, addToast } = useHR();

  const metrics = useMemo(() => {
    const activeLogs = attendance.filter((a) => a.status !== 'Scheduled');
    const presentOrLate = attendance.filter(
      (a) => a.status === 'Present' || a.status === 'Late' || a.status === 'Offline Sync'
    );
    const overallAttendancePct =
      activeLogs.length > 0
        ? Math.round((presentOrLate.length / activeLogs.length) * 100)
        : 100;

    // Site coverage: sites where no guard is Absent for active shifts
    const siteStats = SITES.map((site) => {
      const siteAtt = attendance.filter((a) => a.siteId === site.id);
      const absentCount = siteAtt.filter((a) => a.status === 'Absent').length;
      const pendingSyncCount = siteAtt.filter((a) => a.syncStatus === 'Pending Sync').length;
      const presentCount = siteAtt.filter(
        (a) => a.status === 'Present' || a.status === 'Late'
      ).length;
      const totalAssigned = employees.filter((e) => e.siteId === site.id).length;
      return {
        site,
        absentCount,
        pendingSyncCount,
        presentCount,
        totalAssigned,
        understaffed: absentCount > 0,
      };
    });

    const coveredSites = siteStats.filter((s) => !s.understaffed).length;
    const coverageRate = Math.round((coveredSites / SITES.length) * 100);

    const pendingLeaves = leaves.filter((l) => l.status === 'Pending Review');
    const avgWaitHours =
      pendingLeaves.length > 0
        ? Math.round(
            pendingLeaves.reduce((sum, l) => sum + getHoursWaiting(l.submittedAt), 0) /
              pendingLeaves.length
          )
        : 0;
    const overdueCount = pendingLeaves.filter(
      (l) => getHoursWaiting(l.submittedAt) >= 24
    ).length;

    const payrollRows = employees.map((emp) => {
      const att = attendance.find((a) => a.employeeId === emp.id);
      return {
        emp,
        payroll: calculateEmployeePayroll(emp, att, leaves),
      };
    });
    const mtdPayrollTotal = payrollRows.reduce((s, r) => s + r.payroll.netPay, 0);
    // Project full 26-day month from MTD pace
    const projectedMonthlyPayroll = Math.round(mtdPayrollTotal * 2.05);

    const offlinePendingCount = attendance.filter(
      (a) => a.syncStatus === 'Pending Sync'
    ).length;

    return {
      overallAttendancePct,
      presentCount: presentOrLate.length,
      activeCount: activeLogs.length,
      coverageRate,
      coveredSites,
      siteStats,
      pendingLeavesCount: pendingLeaves.length,
      avgWaitHours,
      overdueCount,
      mtdPayrollTotal,
      projectedMonthlyPayroll,
      payrollRows,
      offlinePendingCount,
    };
  }, [employees, attendance, leaves]);

  const handleExportCSV = () => {
    exportPayrollToCSV(metrics.payrollRows, COMPANY_INFO.payPeriod);
    addToast('Exported CSV report with attendance & payroll breakdown.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Kanpur Operations Overview
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live multi-site attendance, SLA turnaround & automated shift payroll ({COMPANY_INFO.payPeriod})
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCSV}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Export CSV Report
        </button>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Overall Attendance</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            {metrics.overallAttendancePct}%
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {metrics.presentCount} of {metrics.activeCount} active shifts logged
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Site Coverage Rate</span>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            {metrics.coverageRate}%
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {metrics.coveredSites}/{SITES.length} Kanpur sites fully staffed
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Leave Turnaround</span>
            <div
              className={`p-2 rounded-xl ${
                metrics.overdueCount > 0
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            {metrics.avgWaitHours} hrs
          </p>
          <p className="text-xs mt-1">
            {metrics.overdueCount > 0 ? (
              <span className="font-bold text-rose-700">
                {metrics.overdueCount} pending &gt;24h SLA
              </span>
            ) : (
              <span className="text-emerald-700 font-semibold">All within 24h SLA</span>
            )}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Monthly Payroll Projection
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            {formatINR(metrics.projectedMonthlyPayroll)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            MTD Accrued: <span className="font-semibold text-slate-700">{formatINR(metrics.mtdPayrollTotal)}</span>
          </p>
        </div>
      </div>

      {/* Charts + Action Alerts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Lightweight Weekly Attendance Bar Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                7-Day Attendance & Shift Coverage Trend
              </h2>
              <p className="text-xs text-slate-500">
                14 assigned security personnel across 5 Kanpur client sites
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
              Target ≥ 92%
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4">
            {[
              ...WEEKLY_ATTENDANCE_TREND,
              {
                day: 'Today',
                rate: metrics.overallAttendancePct,
                present: metrics.presentCount,
                total: metrics.activeCount,
                isToday: true,
              },
            ].map((bar) => (
              <div key={bar.day} className="flex flex-col items-center h-full justify-end">
                <span className="text-[11px] font-bold text-slate-700 mb-1">
                  {bar.rate}%
                </span>
                <div className="w-full max-w-[40px] bg-slate-100 rounded-t-xl h-28 flex items-end overflow-hidden">
                  <div
                    style={{ height: `${Math.max(12, bar.rate)}%` }}
                    className={`w-full rounded-t-xl transition-all duration-300 ${
                      bar.isToday
                        ? 'bg-emerald-600'
                        : bar.rate >= 90
                        ? 'bg-slate-800'
                        : 'bg-amber-500'
                    }`}
                  />
                </div>
                <span
                  className={`text-[11px] mt-2 font-semibold ${
                    bar.isToday ? 'text-emerald-700 font-extrabold' : 'text-slate-500'
                  }`}
                >
                  {bar.day}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Priority Action Watchlist */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5 mb-3">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              Immediate Attention Required
            </h2>

            <div className="space-y-2.5">
              {metrics.siteStats
                .filter((s) => s.understaffed)
                .map((s) => (
                  <button
                    key={s.site.id}
                    type="button"
                    onClick={() => onNavigate('attendance')}
                    className="w-full text-left p-3 rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-100/70 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-rose-900">
                        Understaffed: {s.site.name}
                      </span>
                      <span className="text-[10px] font-extrabold bg-rose-600 text-white px-2 py-0.5 rounded-full">
                        {s.absentCount} Absent
                      </span>
                    </div>
                    <p className="text-[11px] text-rose-700 mt-0.5">
                      Tap to assign reliever or review attendance log
                    </p>
                  </button>
                ))}

              {metrics.overdueCount > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('leaves')}
                  className="w-full text-left p-3 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100/70 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-950 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      {metrics.overdueCount} Overdue Leave Requests
                    </span>
                    <span className="text-[10px] font-bold text-amber-800">&gt;24 hrs</span>
                  </div>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Approve or dispatch SLA reminder now
                  </p>
                </button>
              )}

              {metrics.offlinePendingCount > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('attendance')}
                  className="w-full text-left p-3 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
                      <WifiOff className="w-3.5 h-3.5 text-amber-600" />
                      {metrics.offlinePendingCount} Offline Punches Pending
                    </span>
                    <span className="text-[10px] font-bold text-amber-700">Verify</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Excluded from payroll until verified/synced
                  </p>
                </button>
              )}

              {metrics.siteStats.every((s) => !s.understaffed) &&
                metrics.overdueCount === 0 &&
                metrics.offlinePendingCount === 0 && (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                    All 5 Kanpur sites are fully covered and SLA queues are clear!
                  </div>
                )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>HQ: {getSiteById('site-triveni').address}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
