import React from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react';
import { useHR } from '../../context/HRContext';
import {
  formatDateShort,
  formatWaitDuration,
  getHoursWaiting,
  getSiteById,
} from '../../utils/calculations';

export default function LeavesPanel() {
  const {
    leaves,
    employees,
    reviewLeaveRequest,
    sendLeaveReminderAlert,
  } = useHR();

  const pendingLeaves = leaves.filter((l) => l.status === 'Pending Review');
  const historyLeaves = leaves.filter((l) => l.status !== 'Pending Review');
  const overduePending = pendingLeaves.filter(
    (l) => getHoursWaiting(l.submittedAt) >= 24
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Fast Leave Approvals Queue
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track turnaround SLA, flag requests &gt;24 hours, and approve paid leaves with automatic payroll sync.
          </p>
        </div>
        {overduePending.length > 0 && (
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            {overduePending.length} Request{overduePending.length > 1 ? 's' : ''} Exceeded 24h SLA
          </div>
        )}
      </div>

      {/* Pending Queue */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900">
            Pending Review ({pendingLeaves.length})
          </h2>
          <span className="text-[11px] font-semibold text-slate-500">
            Automated SLA Threshold: 24 Hours
          </span>
        </div>

        {pendingLeaves.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            All leave requests have been reviewed! Zero pending queue.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingLeaves.map((lv) => {
              const emp = employees.find((e) => e.id === lv.employeeId);
              const site = emp ? getSiteById(emp.siteId) : null;
              const hoursWaiting = getHoursWaiting(lv.submittedAt);
              const isOverdue = hoursWaiting >= 24;

              return (
                <div
                  key={lv.id}
                  className={`p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    isOverdue ? 'bg-rose-50/40' : ''
                  }`}
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-slate-900">
                        {emp?.name}
                      </span>
                      <span className="text-xs font-mono text-slate-500">
                        ({emp?.code})
                      </span>
                      <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                        {site?.name} • {emp?.shift}
                      </span>
                      {isOverdue ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-bold">
                          <AlertTriangle className="w-3 h-3" />
                          Delayed (&gt;24h): {formatWaitDuration(lv.submittedAt)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                          <Clock className="w-3 h-3" />
                          {formatWaitDuration(lv.submittedAt)}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <span
                        className={`font-bold ${
                          lv.isPaid ? 'text-emerald-700' : 'text-slate-700'
                        }`}
                      >
                        {lv.leaveType}
                      </span>
                      <span className="text-slate-500">
                        Dates: <strong className="text-slate-800">{formatDateShort(lv.startDate)} – {formatDateShort(lv.endDate)}</strong> ({lv.days} day{lv.days > 1 ? 's' : ''})
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-slate-200/70">
                      Reason: &ldquo;{lv.reason}&rdquo;
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isOverdue && (
                      <button
                        type="button"
                        disabled={lv.reminderSent}
                        onClick={() => sendLeaveReminderAlert(lv.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          lv.reminderSent
                            ? 'bg-amber-50 border-amber-200 text-amber-700 cursor-default'
                            : 'bg-white border-amber-300 text-amber-800 hover:bg-amber-50'
                        }`}
                      >
                        <BellRing className="w-3.5 h-3.5" />
                        {lv.reminderSent ? 'Reminder Sent' : 'Send SLA Alert'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => reviewLeaveRequest(lv.id, 'Rejected')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject
                    </button>

                    <button
                      type="button"
                      onClick={() => reviewLeaveRequest(lv.id, 'Approved')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Approve {lv.isPaid ? '& Sync Pay' : ''}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reviewed History */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
          <h2 className="text-sm font-extrabold text-slate-900">
            Recent Leave Decisions ({historyLeaves.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Guard</th>
                <th className="py-2.5 px-3">Leave Type</th>
                <th className="py-2.5 px-3">Dates</th>
                <th className="py-2.5 px-3">Reviewed By</th>
                <th className="py-2.5 px-4 text-right">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {historyLeaves.map((lv) => {
                const emp = employees.find((e) => e.id === lv.employeeId);
                return (
                  <tr key={lv.id}>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {emp?.name}{' '}
                      <span className="font-mono font-normal text-slate-500">
                        ({emp?.code})
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-700">{lv.leaveType}</td>
                    <td className="py-3 px-3 text-slate-600">
                      {formatDateShort(lv.startDate)} – {formatDateShort(lv.endDate)} ({lv.days}d)
                    </td>
                    <td className="py-3 px-3 text-slate-500">{lv.reviewedBy || '—'}</td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          lv.status === 'Approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {lv.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
