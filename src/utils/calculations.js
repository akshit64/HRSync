import { SHIFTS, SITES } from '../data/seedData';

export const REFERENCE_NOW = new Date('2026-12-14T18:00:00+05:30').getTime();

export function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDateShort(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
}

export function getHoursWaiting(submittedAtIso, nowMs = Date.now()) {
  const diffMs = Math.max(0, nowMs - new Date(submittedAtIso).getTime());
  return Math.round(diffMs / (1000 * 60 * 60));
}

export function formatWaitDuration(submittedAtIso, nowMs = Date.now()) {
  const hrs = getHoursWaiting(submittedAtIso, nowMs);
  if (hrs < 1) return 'Just now';
  if (hrs < 24) return `${hrs}h waiting`;
  const days = Math.floor(hrs / 24);
  const remHrs = hrs % 24;
  return `${days}d ${remHrs}h waiting`;
}

export function maskSensitive(value, visibleChars = 4) {
  if (!value) return '••••';
  const clean = String(value);
  if (clean.length <= visibleChars) return clean;
  const hiddenLen = clean.length - visibleChars;
  return `${'•'.repeat(Math.min(8, hiddenLen))} ${clean.slice(-visibleChars)}`;
}

export function getSiteById(siteId) {
  return SITES.find((s) => s.id === siteId) || SITES[0];
}

export function calculateEmployeePayroll(emp, todayAttendance, leaves) {
  const isSynced = todayAttendance && todayAttendance.syncStatus === 'Synced';
  let todayShiftCredit = 0;
  if (isSynced) {
    if (todayAttendance.status === 'Present' || todayAttendance.status === 'Late') {
      todayShiftCredit = 1;
    } else if (todayAttendance.status === 'Half Day') {
      todayShiftCredit = 0.5;
    }
  }

  const todayNightCredit =
    todayShiftCredit > 0 && todayAttendance?.shift === 'Night' ? 1 : 0;

  const approvedPaidLeaveDays = leaves
    .filter(
      (lv) =>
        lv.employeeId === emp.id &&
        lv.status === 'Approved' &&
        lv.isPaid
    )
    .reduce((sum, lv) => sum + (lv.days || 0), 0);

  const overtimeHours =
    (emp.mtdOvertimeHours || 0) + (isSynced ? todayAttendance?.overtimeAdded || 0 : 0);

  const shiftsCompleted = (emp.mtdShifts || 0) + todayShiftCredit;
  const payableShifts = shiftsCompleted + approvedPaidLeaveDays;
  const nightShifts = (emp.mtdNightShifts || 0) + todayNightCredit;

  const basePay = Math.round(payableShifts * emp.baseDailyRate);
  const nightDifferential = nightShifts * SHIFTS.Night.nightAllowancePerShift;
  const overtimePay = Math.round(overtimeHours * emp.overtimeHourlyRate);
  const grossPay = basePay + nightDifferential + overtimePay;
  const deductions = emp.mtdDeductions || 0;
  const netPay = Math.max(0, grossPay - deductions);

  return {
    shiftsCompleted,
    approvedPaidLeaveDays,
    payableShifts,
    nightShifts,
    overtimeHours,
    basePay,
    nightDifferential,
    overtimePay,
    grossPay,
    deductions,
    netPay,
    todayCredited: todayShiftCredit > 0,
  };
}

export function calculatePunctualityScore(emp, todayAttendance) {
  // Derive punctuality score combining baseline reliability with today's live log
  let base = Math.round((emp.supervisorRating || 4.2) * 19); // ~74-93
  if (todayAttendance) {
    if (todayAttendance.status === 'Present') base = Math.min(100, base + 5);
    if (todayAttendance.status === 'Late') base = Math.max(55, base - 7);
    if (todayAttendance.status === 'Absent') base = Math.max(45, base - 14);
    if (todayAttendance.status === 'Offline Sync') base = Math.min(98, base + 2);
  }
  return Math.min(100, Math.max(40, base));
}

export function exportPayrollToCSV(rows, payPeriod) {
  const headers = [
    'Employee Code',
    'Name',
    'Role',
    'Site',
    'Shift',
    'Base Rate (INR)',
    'Shifts Completed',
    'Paid Leave Days',
    'Night Shifts',
    'OT Hours',
    'Base Pay (INR)',
    'Night Allowance (INR)',
    'Overtime Pay (INR)',
    'Deductions (INR)',
    'Net Payable (INR)',
  ];

  const escapeCsv = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      [
        r.emp.code,
        r.emp.name,
        r.emp.role,
        getSiteById(r.emp.siteId).name,
        r.emp.shift,
        r.emp.baseDailyRate,
        r.payroll.shiftsCompleted,
        r.payroll.approvedPaidLeaveDays,
        r.payroll.nightShifts,
        r.payroll.overtimeHours,
        r.payroll.basePay,
        r.payroll.nightDifferential,
        r.payroll.overtimePay,
        r.payroll.deductions,
        r.payroll.netPay,
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `HRSync_Amazing_Security_Payroll_${payPeriod.replace(/\s+/g, '_')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
