import React from 'react';
import { Printer, ShieldCheck, X } from 'lucide-react';
import { COMPANY_INFO, SHIFTS } from '../data/seedData';
import { formatINR, getSiteById } from '../utils/calculations';
import MaskedField from './MaskedField';

export default function PayslipModal({ employee, payroll, onClose }) {
  if (!employee || !payroll) return null;
  const site = getSiteById(employee.siteId);
  const shiftInfo = SHIFTS[employee.shift];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Salary Slip • {COMPANY_INFO.payPeriod}
              </p>
              <h3 className="text-base font-bold leading-tight">{COMPANY_INFO.name}</h3>
              <p className="text-[11px] text-slate-300">{COMPANY_INFO.hq}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Employee Info */}
        <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-3 bg-slate-50 rounded-xl p-3.5 border border-slate-200/80 text-xs">
            <div>
              <p className="text-slate-500">Staff Name & ID</p>
              <p className="font-bold text-slate-900 text-sm mt-0.5">{employee.name}</p>
              <p className="text-slate-600 font-mono">{employee.code} • {employee.role}</p>
            </div>
            <div>
              <p className="text-slate-500">Assigned Site & Shift</p>
              <p className="font-semibold text-slate-900 mt-0.5">{site.name}</p>
              <p className="text-slate-600">{shiftInfo.label}</p>
            </div>
            <div className="col-span-2 pt-2 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <MaskedField label="Bank A/C:" value={employee.bankAccount} compact />
              <MaskedField label="UAN / PF:" value={employee.uan} compact />
            </div>
          </div>

          {/* Earnings & Attendance Breakdown */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 flex justify-between">
              <span>Automated Shift & Earnings Breakdown</span>
              <span>Amount (INR)</span>
            </div>
            <div className="divide-y divide-slate-100 text-sm">
              <div className="px-3.5 py-2.5 flex justify-between items-center">
                <div>
                  <p className="font-medium text-slate-800">Base Shift Wages</p>
                  <p className="text-xs text-slate-500">
                    {payroll.shiftsCompleted} verified shifts + {payroll.approvedPaidLeaveDays} paid leave days @ {formatINR(employee.baseDailyRate)}/day
                  </p>
                </div>
                <span className="font-semibold text-slate-900">{formatINR(payroll.basePay)}</span>
              </div>

              <div className="px-3.5 py-2.5 flex justify-between items-center">
                <div>
                  <p className="font-medium text-slate-800">Night Shift Differential</p>
                  <p className="text-xs text-slate-500">
                    {payroll.nightShifts} night shifts @ ₹120/shift
                  </p>
                </div>
                <span className="font-semibold text-slate-900">
                  {formatINR(payroll.nightDifferential)}
                </span>
              </div>

              <div className="px-3.5 py-2.5 flex justify-between items-center">
                <div>
                  <p className="font-medium text-slate-800">Verified Overtime Pay</p>
                  <p className="text-xs text-slate-500">
                    {payroll.overtimeHours} hrs @ {formatINR(employee.overtimeHourlyRate)}/hr
                  </p>
                </div>
                <span className="font-semibold text-slate-900">{formatINR(payroll.overtimePay)}</span>
              </div>

              <div className="px-3.5 py-2.5 flex justify-between items-center bg-slate-50/70">
                <span className="font-semibold text-slate-700">Gross Earnings</span>
                <span className="font-bold text-slate-900">{formatINR(payroll.grossPay)}</span>
              </div>

              <div className="px-3.5 py-2.5 flex justify-between items-center text-rose-700">
                <div>
                  <p className="font-medium">Statutory Deductions (PF / ESIC)</p>
                  <p className="text-xs text-rose-500">
                    {employee.pfActive ? 'PF Active' : 'PF Exempt'} • {employee.esiActive ? 'ESIC Active' : 'ESIC Exempt'}
                  </p>
                </div>
                <span className="font-semibold">-{formatINR(payroll.deductions)}</span>
              </div>
            </div>
          </div>

          {/* Net Payable Banner */}
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                Net Payable Salary
              </p>
              <p className="text-[11px] text-emerald-600">
                Auto-calculated from verified GPS & shift attendance logs
              </p>
            </div>
            <p className="text-2xl font-extrabold text-emerald-800">
              {formatINR(payroll.netPay)}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            System-generated by HRSync Payroll Engine
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
