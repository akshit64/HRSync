import React, { useState } from 'react';
import {
  Award,
  CheckSquare,
  Plus,
  ShieldCheck,
  Square,
  Star,
  UserPlus,
} from 'lucide-react';
import { useHR } from '../../context/HRContext';
import { SITES } from '../../data/seedData';
import {
  calculatePunctualityScore,
  getSiteById,
} from '../../utils/calculations';
import MaskedField from '../MaskedField';

export default function SupportModulesPanel() {
  const {
    applicants,
    toggleApplicantChecklist,
    addApplicant,
    employees,
    attendance,
    updateSupervisorRating,
  } = useHR();

  const [subTab, setSubTab] = useState('onboarding'); // 'onboarding' | 'performance'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [experience, setExperience] = useState('');
  const [appliedForSite, setAppliedForSite] = useState(SITES[0].id);

  const handleAddApplicant = (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    addApplicant({
      name: name.trim(),
      phone: phone.trim(),
      experience: experience.trim() || '1 yr Security',
      appliedForSite,
    });
    setName('');
    setPhone('');
    setExperience('');
  };

  const checklistItems = [
    { key: 'idProof', label: 'Aadhaar / ID Proof' },
    { key: 'policeVerification', label: 'Police Verification' },
    { key: 'uniformIssued', label: 'Uniform Issued' },
    { key: 'siteAssigned', label: 'Site Assigned' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Recruitment, Onboarding &amp; Benefits
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track new Kanpur guard verification checklists, auto-calculated punctuality scores, and PF/ESIC compliance.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-200/80 p-1">
          <button
            type="button"
            onClick={() => setSubTab('onboarding')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              subTab === 'onboarding'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Recruitment &amp; Onboarding
          </button>
          <button
            type="button"
            onClick={() => setSubTab('performance')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              subTab === 'performance'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            Performance &amp; PF/ESIC
          </button>
        </div>
      </div>

      {subTab === 'onboarding' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Add New Applicant Form */}
          <form
            onSubmit={handleAddApplicant}
            className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3 h-fit"
          >
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-emerald-600" />
              Register New Guard Applicant
            </h2>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name (e.g. Amit Tiwari)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
              required
            />
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Mobile Number (+91 ...)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
              required
            />
            <input
              type="text"
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder="Prior Experience (e.g. 3 yrs Ex-Bank Guard)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Target Kanpur Site
              </label>
              <select
                value={appliedForSite}
                onChange={(e) => setAppliedForSite(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold bg-white cursor-pointer"
              >
                {SITES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              Add to Onboarding Pipeline
            </button>
          </form>

          {/* Applicant Checklist Cards */}
          <div className="lg:col-span-2 space-y-3">
            {applicants.map((app) => {
              const site = getSiteById(app.appliedForSite);
              const doneCount = Object.values(app.checklist).filter(Boolean).length;
              return (
                <div
                  key={app.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {app.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {app.phone} • {app.experience} • Target:{' '}
                        <strong className="text-slate-700">{site.name}</strong>
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        app.stage === 'Ready to Deploy'
                          ? 'bg-emerald-100 text-emerald-800'
                          : app.stage === 'Verification'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {app.stage} ({doneCount}/4)
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 pt-3 border-t border-slate-100">
                    {checklistItems.map((item) => {
                      const checked = app.checklist[item.key];
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => toggleApplicantChecklist(app.id, item.key)}
                          className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                            checked
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {checked ? (
                            <CheckSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'performance' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900">
              Guard Punctuality, Supervisor Ratings &amp; Statutory Benefits
            </h2>
            <span className="text-[11px] text-slate-500 font-semibold">
              Punctuality auto-updates from Attendance logs
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Guard</th>
                  <th className="py-2.5 px-3">Punctuality Score</th>
                  <th className="py-2.5 px-3">Supervisor Rating</th>
                  <th className="py-2.5 px-3">PF / ESIC Status</th>
                  <th className="py-2.5 px-4">Protected UAN (Click to Reveal)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((emp) => {
                  const att = attendance.find((a) => a.employeeId === emp.id);
                  const score = calculatePunctualityScore(emp, att);
                  const site = getSiteById(emp.siteId);
                  return (
                    <tr key={emp.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{emp.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {emp.code} • {site.name}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <div className="w-20 bg-slate-200 rounded-full h-2 overflow-hidden">
                            <div
                              className={`h-full ${
                                score >= 85
                                  ? 'bg-emerald-600'
                                  : score >= 70
                                  ? 'bg-amber-500'
                                  : 'bg-rose-600'
                              }`}
                              style={{ width: `${score}%` }}
                            />
                          </div>
                          <span className="font-extrabold text-slate-900">
                            {score}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="inline-flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                          <select
                            value={emp.supervisorRating}
                            onChange={(e) =>
                              updateSupervisorRating(emp.id, Number(e.target.value))
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-800 cursor-pointer"
                            aria-label={`Supervisor rating for ${emp.name}`}
                          >
                            {[5.0, 4.8, 4.5, 4.3, 4.0, 3.8, 3.5].map((r) => (
                              <option key={r} value={r}>
                                {r.toFixed(1)} / 5
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              emp.pfActive
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            <ShieldCheck className="w-3 h-3" />
                            PF
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              emp.esiActive
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            ESIC
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <MaskedField value={emp.uan} compact />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
