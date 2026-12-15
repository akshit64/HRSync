import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  IndianRupee,
  Moon,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useHR } from '../../context/HRContext';
import { COMPANY_INFO, SITES } from '../../data/seedData';
import {
  calculateEmployeePayroll,
  exportPayrollToCSV,
  formatINR,
  getSiteById,
} from '../../utils/calculations';
import MaskedField from '../MaskedField';
import PayslipModal from '../PayslipModal';

export default function PayrollPanel() {
  const { employees, attendance, leaves, addToast } = useHR();
  const [siteFilter, setSiteFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedPayslip, setSelectedPayslip] = useState(null);

  const rows = useMemo(() => {
    return employees
      .map((emp) => {
        const att = attendance.find((a) => a.employeeId === emp.id);
        const payroll = calculateEmployeePayroll(emp, att, leaves);
        return { emp, att, payroll, site: getSiteById(emp.siteId) };
      })
      .filter(({ emp }) => {
        if (siteFilter !== 'ALL' && emp.siteId !== siteFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            emp.name.toLowerCase().includes(q) ||
            emp.code.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [employees, attendance, leaves, siteFilter, search]);

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        basePay: acc.basePay + r.payroll.basePay,
        nightDiff: acc.nightDiff + r.payroll.nightDifferential,
        overtime: acc.overtime + r.payroll.overtimePay,
        deductions: acc.deductions + r.payroll.deductions,
        netPay: acc.netPay + r.payroll.netPay,
      }),
      { basePay: 0, nightDiff: 0, overtime: 0, deductions: 0, netPay: 0 }
    );
  }, [rows]);

  const handleExport = () => {
    exportPayrollToCSV(rows, COMPANY_INFO.payPeriod);
    addToast('Payroll register exported to CSV.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Shift-Aware Automated Payroll Engine
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Zero manual entry — pulls verified GPS shifts, Night differential (+₹120/shift), OT hours & approved paid leaves in real time.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Export Payroll CSV
        </button>
      </div>

      {/* Live Sync Banner */}
      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-emerald-900">
          <RefreshCw className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            <strong>Live Engine Active:</strong> Attendance updates, synced offline punches, and approved paid leaves recalculate Net Payable automatically.
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-white px-2.5 py-1 rounded-full border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          Period: {COMPANY_INFO.payPeriod}
        </span>
      </div>

      {/* Totals Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs text-slate-500 font-semibold">Base Shift Wages</p>
          <p className="text-xl font-extrabold text-slate-900 mt-1">
            {formatINR(totals.basePay)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs text-slate-500 font-semibold flex items-center gap-1">
            <Moon className="w-3.5 h-3.5 text-slate-600" />
            Night + OT Pay
          </p>
          <p className="text-xl font-extrabold text-slate-900 mt-1">
            {formatINR(totals.nightDiff + totals.overtime)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs text-slate-500 font-semibold">Statutory Deductions</p>
          <p className="text-xl font-extrabold text-rose-700 mt-1">
            -{formatINR(totals.deductions)}
          </p>
        </div>
        <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-xs">
          <p className="text-xs text-emerald-300 font-semibold flex items-center gap-1">
            <IndianRupee className="w-3.5 h-3.5" />
            Total Net Payable
          </p>
          <p className="text-xl font-extrabold mt-1">{formatINR(totals.netPay)}</p>
        </div>
      </div>

      {/* Filter + Payroll Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter staff..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <select
            value={siteFilter}
            onChange={(e) => setSiteFilter(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 bg-white cursor-pointer"
          >
            <option value="ALL">All Sites ({employees.length} Staff)</option>
            {SITES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Employee</th>
                <th className="py-2.5 px-3">Base Rate</th>
                <th className="py-2.5 px-3">Shifts + Paid Leave</th>
                <th className="py-2.5 px-3">Night Diff &amp; OT</th>
                <th className="py-2.5 px-3">Deductions</th>
                <th className="py-2.5 px-3">Bank A/C (Masked)</th>
                <th className="py-2.5 px-3 text-right">Net Payable</th>
                <th className="py-2.5 px-4 text-right">Payslip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map(({ emp, payroll, site }) => (
                <tr key={emp.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-900">{emp.name}</p>
                    <p className="text-[11px] text-slate-500">
                      <span className="font-mono">{emp.code}</span> • {site.name} ({emp.shift})
                    </p>
                  </td>
                  <td className="py-3 px-3 font-semibold text-slate-800">
                    {formatINR(emp.baseDailyRate)}/d
                  </td>
                  <td className="py-3 px-3">
                    <span className="font-bold text-slate-900">
                      {payroll.shiftsCompleted} shifts
                    </span>
                    {payroll.approvedPaidLeaveDays > 0 && (
                      <span className="ml-1.5 inline-flex px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        +{payroll.approvedPaidLeaveDays}d Paid Leave
                      </span>
                    )}
                    {payroll.todayCredited && (
                      <span className="block text-[10px] text-emerald-700 font-semibold">
                        Today&apos;s shift included
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-800">
                      {formatINR(payroll.nightDifferential + payroll.overtimePay)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {payroll.nightShifts}N • {payroll.overtimeHours}h OT
                    </div>
                  </td>
                  <td className="py-3 px-3 text-rose-700 font-semibold">
                    -{formatINR(payroll.deductions)}
                  </td>
                  <td className="py-3 px-3">
                    <MaskedField value={emp.bankAccount} compact />
                  </td>
                  <td className="py-3 px-3 text-right font-extrabold text-slate-900 text-sm">
                    {formatINR(payroll.netPay)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedPayslip({ emp, payroll })}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-900 hover:text-white text-slate-800 font-bold text-[11px] transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Generate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedPayslip && (
        <PayslipModal
          employee={selectedPayslip.emp}
          payroll={selectedPayslip.payroll}
          onClose={() => setSelectedPayslip(null)}
        />
      )}
    </div>
  );
}
