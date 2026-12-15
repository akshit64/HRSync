import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  Plus,
  Search,
  WifiOff,
} from 'lucide-react';
import { useHR } from '../../context/HRContext';
import { SHIFTS, SITES } from '../../data/seedData';
import { formatTime, getSiteById } from '../../utils/calculations';

export default function AttendancePanel() {
  const { employees, attendance, updateAttendanceStatus } = useHR();
  const [siteFilter, setSiteFilter] = useState('ALL');
  const [shiftFilter, setShiftFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  // Site-by-Site Coverage Matrix
  const matrixRows = useMemo(() => {
    return SITES.map((site) => {
      const siteEmps = employees.filter((e) => e.siteId === site.id);
      const siteLogs = siteEmps.map((emp) => ({
        emp,
        att: attendance.find((a) => a.employeeId === emp.id),
      }));

      const present = siteLogs.filter((r) => r.att?.status === 'Present').length;
      const late = siteLogs.filter((r) => r.att?.status === 'Late').length;
      const absent = siteLogs.filter((r) => r.att?.status === 'Absent').length;
      const offline = siteLogs.filter(
        (r) => r.att?.status === 'Offline Sync' || r.att?.syncStatus === 'Pending Sync'
      ).length;
      const scheduled = siteLogs.filter((r) => r.att?.status === 'Scheduled').length;
      const understaffed = absent > 0;

      return {
        site,
        total: siteEmps.length,
        present,
        late,
        absent,
        offline,
        scheduled,
        understaffed,
      };
    });
  }, [employees, attendance]);

  const filteredLogs = useMemo(() => {
    return employees
      .map((emp) => ({
        emp,
        att: attendance.find((a) => a.employeeId === emp.id),
        site: getSiteById(emp.siteId),
      }))
      .filter(({ emp, site }) => {
        if (siteFilter !== 'ALL' && emp.siteId !== siteFilter) return false;
        if (shiftFilter !== 'ALL' && emp.shift !== shiftFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            emp.name.toLowerCase().includes(q) ||
            emp.code.toLowerCase().includes(q) ||
            site.name.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [employees, attendance, siteFilter, shiftFilter, search]);

  const statusBadge = (att) => {
    if (!att) return null;
    if (att.syncStatus === 'Pending Sync' || att.status === 'Offline Sync') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
          <WifiOff className="w-3 h-3" />
          Offline / Pending Sync
        </span>
      );
    }
    if (att.status === 'Present') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
          <CheckCircle2 className="w-3 h-3" />
          Present
        </span>
      );
    }
    if (att.status === 'Late') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
          <Clock className="w-3 h-3" />
          Late
        </span>
      );
    }
    if (att.status === 'Absent') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-bold">
          <AlertTriangle className="w-3 h-3" />
          Absent
        </span>
      );
    }
    if (att.status === 'Half Day') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-100 text-sky-800 text-xs font-bold">
          Half Day
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
        Scheduled
      </span>
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">
          Multi-Site Coverage & Geo-Fenced Attendance
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Real-time site matrix across Kanpur posts. Updating any log or verifying an offline punch recalculates Payroll immediately.
        </p>
      </div>

      {/* Live Site-by-Site Coverage Matrix */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900">
            Live Site-by-Site Coverage Matrix
          </h2>
          <span className="text-[11px] font-semibold text-slate-500">
            Click a site row to filter logs
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/60 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Kanpur Client Site</th>
                <th className="py-2.5 px-3 text-center">Present</th>
                <th className="py-2.5 px-3 text-center">Late</th>
                <th className="py-2.5 px-3 text-center">Absent</th>
                <th className="py-2.5 px-3 text-center">Offline / Unverified</th>
                <th className="py-2.5 px-3 text-center">Night / Upcoming</th>
                <th className="py-2.5 px-4 text-right">Site Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matrixRows.map((row) => (
                <tr
                  key={row.site.id}
                  onClick={() =>
                    setSiteFilter((prev) =>
                      prev === row.site.id ? 'ALL' : row.site.id
                    )
                  }
                  className={`cursor-pointer transition-colors hover:bg-slate-50 ${
                    siteFilter === row.site.id ? 'bg-emerald-50/50' : ''
                  }`}
                >
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-900">{row.site.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {row.site.code} • {row.total} Guards Assigned
                    </p>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className="inline-flex min-w-[26px] justify-center px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                      {row.present}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className="inline-flex min-w-[26px] justify-center px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                      {row.late}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span
                      className={`inline-flex min-w-[26px] justify-center px-2 py-0.5 rounded-full font-bold ${
                        row.absent > 0
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {row.absent}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span
                      className={`inline-flex min-w-[26px] justify-center px-2 py-0.5 rounded-full font-bold ${
                        row.offline > 0
                          ? 'bg-amber-200 text-amber-950'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {row.offline}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className="inline-flex min-w-[26px] justify-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                      {row.scheduled}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {row.understaffed ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 font-bold">
                        <AlertTriangle className="w-3 h-3" />
                        Understaffed
                      </span>
                    ) : row.offline > 0 ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-bold">
                        Sync Pending
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                        Fully Covered
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Filters & Guard Log Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guard name or ID..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={siteFilter}
              onChange={(e) => setSiteFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 bg-white cursor-pointer"
            >
              <option value="ALL">All 5 Kanpur Sites</option>
              {SITES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={shiftFilter}
              onChange={(e) => setShiftFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 bg-white cursor-pointer"
            >
              <option value="ALL">All Shifts</option>
              {Object.values(SHIFTS).map((sh) => (
                <option key={sh.id} value={sh.id}>
                  {sh.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Guard & Role</th>
                <th className="py-2.5 px-3">Site & Shift</th>
                <th className="py-2.5 px-3">Punch In / Out</th>
                <th className="py-2.5 px-3">GPS & Geo-Fence</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-4 text-right">HR Verify / Override</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map(({ emp, att, site }) => (
                <tr key={emp.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-900">{emp.name}</p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {emp.code} • {emp.role}
                    </p>
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-semibold text-slate-800">{site.name}</p>
                    <p className="text-[11px] text-slate-500">{SHIFTS[emp.shift].label}</p>
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-slate-700">
                    <div>In: {formatTime(att?.punchInTime)}</div>
                    <div>Out: {formatTime(att?.punchOutTime)}</div>
                  </td>
                  <td className="py-3 px-3">
                    {att?.coords ? (
                      <div>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            att.withinGeofence ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          <MapPin className="w-3 h-3" />
                          {att.withinGeofence ? 'Inside Radius' : 'Outside Radius'}
                        </span>
                        <p className="text-[10px] font-mono text-slate-400">
                          {att.coords.lat}, {att.coords.lng}
                        </p>
                      </div>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="py-3 px-3">{statusBadge(att)}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                      <select
                        value={att?.status || 'Scheduled'}
                        onChange={(e) =>
                          updateAttendanceStatus(emp.id, { status: e.target.value })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 cursor-pointer"
                        aria-label={`Change attendance status for ${emp.name}`}
                      >
                        <option value="Present">Present</option>
                        <option value="Late">Late</option>
                        <option value="Half Day">Half Day</option>
                        <option value="Absent">Absent</option>
                        <option value="Scheduled">Scheduled</option>
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          updateAttendanceStatus(emp.id, {
                            status: att?.status === 'Absent' ? 'Present' : att?.status || 'Present',
                            overtimeAdded: (att?.overtimeAdded || 0) + 1,
                          })
                        }
                        className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] cursor-pointer"
                        title="Add 1 Overtime Hour (updates Payroll)"
                      >
                        <Plus className="w-3 h-3" />
                        1h OT
                        {(att?.overtimeAdded || 0) > 0 ? ` (${att.overtimeAdded}h)` : ''}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
