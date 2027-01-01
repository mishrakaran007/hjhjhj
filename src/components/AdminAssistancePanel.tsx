import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Bell,
  CreditCard,
  FileCheck2,
  Layers,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { SB_ICON_STROKE } from './Icon.tsx';
import type {
  AdmitCardAlertItem,
  ExecutiveItem,
  RecruitmentApplicationItem,
  RecruitmentCategoryItem,
  RecruitmentUpdateItem,
  SubscriptionItem,
  SubscriptionPlanItem,
} from '../types.ts';
import { authFetch } from '../lib/firebase.ts';

interface AdminAssistancePanelProps {
  onRefreshBootstrap: () => void;
}

type SubTab = 'categories' | 'plans' | 'subscriptions' | 'applications' | 'updates' | 'admit';

export function AdminAssistancePanel({ onRefreshBootstrap }: AdminAssistancePanelProps) {
  const [subTab, setSubTab] = useState<SubTab>('categories');
  const [categories, setCategories] = useState<RecruitmentCategoryItem[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlanItem[]>([]);
  const [subscriptions, setSubscriptions] = useState<Array<SubscriptionItem & { studentName?: string; studentEmail?: string }>>([]);
  const [applications, setApplications] = useState<RecruitmentApplicationItem[]>([]);
  const [callLetterNotes, setCallLetterNotes] = useState<Record<number, string>>({});
  const [uploadingCallAppId, setUploadingCallAppId] = useState<number | null>(null);
  const [updates, setUpdates] = useState<RecruitmentUpdateItem[]>([]);
  const [alerts, setAlerts] = useState<AdmitCardAlertItem[]>([]);
  const [executives, setExecutives] = useState<ExecutiveItem[]>([]);
  const [users, setUsers] = useState<Array<{ id: number; fullName: string; email: string; role: string }>>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Category form
  const [cName, setCName] = useState('');
  const [cShort, setCShort] = useState('');
  const [cNotif, setCNotif] = useState('');
  const [cElig, setCElig] = useState('');
  const [cDates, setCDates] = useState('');
  const [cPortal, setCPortal] = useState('https://joinindianarmy.nic.in');
  const [cVerified, setCVerified] = useState(false);

  // Complimentary grant form
  const [gUserId, setGUserId] = useState<number>(0);
  const [gPlanId, setGPlanId] = useState<number>(0);
  const [gReason, setGReason] = useState('');

  // Update form
  const [uTitle, setUTitle] = useState('');
  const [uType, setUType] = useState('notification');
  const [uCycle, setUCycle] = useState('2026–2027 Cycle');
  const [uSummary, setUSummary] = useState('');
  const [uSource, setUSource] = useState('Join Indian Army Official Portal');
  const [uUrl, setUUrl] = useState('https://joinindianarmy.nic.in');
  const [uPubDate, setUPubDate] = useState(new Date().toISOString().slice(0, 10));
  const [uVerified, setUVerified] = useState(true);

  // Admit alert form
  const [aTitle, setATitle] = useState('');
  const [aKind, setAKind] = useState<'admit_card' | 'call_letter'>('admit_card');
  const [aCycle, setACycle] = useState('2026–2027 Cycle');
  const [aUrl, setAUrl] = useState('https://joinindianarmy.nic.in');
  const [aInstr, setAInstr] = useState('');
  const [aDocs, setADocs] = useState('Printed Admit Card, Original Photo ID, 2 Passport Photos');

  const loadAll = useCallback(async () => {
    const res = await authFetch('/api/admin/assistance/overview');
    if (res.ok) {
      const data = await res.json();
      setCategories(data.categories ?? []);
      setPlans(data.plans ?? []);
      setSubscriptions(data.subscriptions ?? []);
      setApplications(data.applications ?? []);
      setUpdates(data.updates ?? []);
      setAlerts(data.alerts ?? []);
      setExecutives(data.executives ?? []);
      setUsers(data.users ?? []);
      if (!gUserId && data.users?.[0]) setGUserId(data.users[0].id);
      if (!gPlanId && data.plans?.[1]) setGPlanId(data.plans[1].id);
    }
  }, [gUserId, gPlanId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null); setErrorMsg(null);
    const res = await authFetch('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({
        name: cName,
        shortLabel: cShort || 'ARMY',
        officialNotificationTitle: cNotif,
        eligibilityCriteria: cElig,
        applicableDatesLabel: cDates || 'Verify on official portal',
        officialPortalUrl: cPortal,
        isVerified: cVerified,
      }),
    });
    if (res.ok) {
      setCName(''); setCShort(''); setCNotif(''); setCElig(''); setCDates('');
      setNotice('Recruitment category added.');
      await loadAll();
      onRefreshBootstrap();
    } else {
      const d = await res.json().catch(() => ({}));
      setErrorMsg(d.error || 'Could not add category.');
    }
  }

  async function updatePlanPrice(plan: SubscriptionPlanItem, priceInr: number, validityDays: number, applicationLimit: number) {
    setNotice(null); setErrorMsg(null);
    const res = await authFetch(`/api/admin/plans/${plan.id}`, {
      method: 'PUT',
      body: JSON.stringify({ priceInr, validityDays, applicationLimit }),
    });
    if (res.ok) {
      setNotice(`Updated ${plan.name}.`);
      await loadAll();
      onRefreshBootstrap();
    }
  }

  async function grantComplimentary(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null); setErrorMsg(null);
    const res = await authFetch('/api/admin/subscriptions/complimentary', {
      method: 'POST',
      body: JSON.stringify({ userId: gUserId, planId: gPlanId, reason: gReason }),
    });
    const d = await res.json();
    if (res.ok) {
      setGReason('');
      setNotice('Complimentary subscription granted and logged in audit trail.');
      await loadAll();
    } else {
      setErrorMsg(d.error || 'Could not grant subscription.');
    }
  }

  async function publishUpdate(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null); setErrorMsg(null);
    const res = await authFetch('/api/admin/updates', {
      method: 'POST',
      body: JSON.stringify({
        title: uTitle,
        updateType: uType,
        cycleLabel: uCycle,
        summary: uSummary,
        sourceName: uSource,
        officialUrl: uUrl,
        publishedDate: uPubDate,
        isVerified: uVerified,
      }),
    });
    if (res.ok) {
      setUTitle(''); setUSummary('');
      setNotice('Recruitment update published.');
      await loadAll();
      onRefreshBootstrap();
    } else {
      const d = await res.json().catch(() => ({}));
      setErrorMsg(d.error || 'Could not publish update.');
    }
  }

  async function publishAdmitAlert(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null); setErrorMsg(null);
    const res = await authFetch('/api/admin/admit-alerts', {
      method: 'POST',
      body: JSON.stringify({
        title: aTitle,
        alertKind: aKind,
        cycleLabel: aCycle,
        officialDownloadUrl: aUrl,
        instructions: aInstr,
        requiredDocs: aDocs.split(',').map((s) => s.trim()).filter(Boolean),
        isVerified: true,
      }),
    });
    if (res.ok) {
      setATitle(''); setAInstr('');
      setNotice('Admit card / call letter guidance published.');
      await loadAll();
      onRefreshBootstrap();
    } else {
      const d = await res.json().catch(() => ({}));
      setErrorMsg(d.error || 'Could not publish alert.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5 border-b border-[#ECE8DE] pb-3">
        {[
          { id: 'categories', label: 'Recruitment Categories', icon: Layers },
          { id: 'plans', label: 'Plans & Pricing', icon: Award },
          { id: 'subscriptions', label: 'Subscriptions & Refunds', icon: CreditCard },
          { id: 'applications', label: 'Application Assignments', icon: FileCheck2 },
          { id: 'updates', label: 'Live Updates', icon: Bell },
          { id: 'admit', label: 'Admit Card Alerts', icon: ShieldCheck },
        ].map((t) => {
          const TabIcon = t.icon;
          const isActive = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as SubTab)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium transition-colors ${
                isActive ? 'bg-[#1F3327] text-[#F3F0E8]' : 'bg-[#EFECE3] text-[#3F4239] hover:bg-[#E4E0D4]'
              }`}
            >
              <TabIcon
                className={`sb-icon h-4 w-4 ${isActive ? 'text-[#B69A61]' : 'text-[#74836A]'}`}
                strokeWidth={SB_ICON_STROKE}
                aria-hidden="true"
              />
              {t.label}
            </button>
          );
        })}
      </div>

      {notice && <div className="border border-[#2A3B24]/30 bg-[#EEF2EA] px-4 py-2.5 text-xs text-[#2A3B24]">{notice}</div>}
      {errorMsg && <div className="border border-[#B94B45]/40 bg-[#FBF2F2] px-4 py-2.5 text-xs text-[#7A2323]">{errorMsg}</div>}

      {subTab === 'categories' && (
        <div className="space-y-6">
          <form onSubmit={addCategory} className="max-w-3xl space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-5">
            <h3 className="font-display text-lg font-medium">Add Recruitment Category</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <input required placeholder="Category name" value={cName} onChange={(e) => setCName(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
              <input placeholder="Short label (e.g. NCC-SPL)" value={cShort} onChange={(e) => setCShort(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
              <input required placeholder="Official notification title" value={cNotif} onChange={(e) => setCNotif(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm sm:col-span-2" />
              <textarea required rows={2} placeholder="Eligibility criteria" value={cElig} onChange={(e) => setCElig(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm sm:col-span-2" />
              <input placeholder="Applicable dates label" value={cDates} onChange={(e) => setCDates(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
              <input required type="url" placeholder="Official portal URL" value={cPortal} onChange={(e) => setCPortal(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={cVerified} onChange={(e) => setCVerified(e.target.checked)} />
              Verified against official notification
            </label>
            <button type="submit" className="bg-[#2A3B24] px-4 py-2 text-xs font-medium text-[#F6F4EE]">Save Category</button>
          </form>

          <div className="divide-y divide-[#ECE8DE] border border-[#DDD8CB] bg-[#FFFFFF]">
            {categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <div>
                  <p className="font-medium text-[#1A1C16]">{c.name}</p>
                  <p className="text-xs font-mono text-[#6B6D61]">{c.shortLabel} · {c.isVerified ? 'Verified' : 'Verify officially'} · {c.lastVerifiedDate}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await authFetch(`/api/admin/categories/${c.id}`, { method: 'DELETE' });
                    await loadAll();
                    onRefreshBootstrap();
                  }}
                  aria-label="Delete category"
                  className="text-[#74836A] transition-colors hover:text-[#7A2323]"
                >
                  <Trash2 className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'plans' && (
        <div className="grid gap-4 md:grid-cols-3">
          {plans.map((p) => (
            <form
              key={p.id}
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                void updatePlanPrice(p, Number(fd.get('priceInr')), Number(fd.get('validityDays')), Number(fd.get('applicationLimit')));
              }}
              className="space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-5"
            >
              <p className="font-display text-lg font-medium text-[#1A1C16]">{p.name}</p>
              <label className="block text-xs">
                <span className="text-[#5C5E53]">Price (INR)</span>
                <input name="priceInr" type="number" min={0} defaultValue={p.priceInr} className="mt-1 w-full border border-[#D3CDBD] px-3 py-1.5 font-mono text-sm" />
              </label>
              <label className="block text-xs">
                <span className="text-[#5C5E53]">Validity (days)</span>
                <input name="validityDays" type="number" min={7} defaultValue={p.validityDays} className="mt-1 w-full border border-[#D3CDBD] px-3 py-1.5 font-mono text-sm" />
              </label>
              <label className="block text-xs">
                <span className="text-[#5C5E53]">Application Limit</span>
                <input name="applicationLimit" type="number" min={0} defaultValue={p.applicationLimit} className="mt-1 w-full border border-[#D3CDBD] px-3 py-1.5 font-mono text-sm" />
              </label>
              <button type="submit" className="bg-[#2A3B24] px-4 py-1.5 text-xs text-[#F6F4EE]">Save Plan</button>
            </form>
          ))}
        </div>
      )}

      {subTab === 'subscriptions' && (
        <div className="space-y-6">
          <form onSubmit={grantComplimentary} className="max-w-3xl space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-5">
            <h3 className="font-display text-lg font-medium">Grant Authorized Complimentary Subscription</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <select value={gUserId} onChange={(e) => setGUserId(Number(e.target.value))} className="border border-[#D3CDBD] px-3 py-2 text-xs">
                {users.map((u) => <option key={u.id} value={u.id}>{u.fullName} ({u.email})</option>)}
              </select>
              <select value={gPlanId} onChange={(e) => setGPlanId(Number(e.target.value))} className="border border-[#D3CDBD] px-3 py-2 text-xs">
                {plans.filter((p) => p.includesAssistance).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <input required placeholder="Authorization reason" value={gReason} onChange={(e) => setGReason(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-xs" />
            </div>
            <button type="submit" className="bg-[#2A3B24] px-4 py-2 text-xs font-medium text-[#F6F4EE]">Grant Access (Audited)</button>
          </form>

          <div className="overflow-x-auto border border-[#DDD8CB] bg-[#FFFFFF]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#DDD8CB] bg-[#F2EFE7] font-mono text-[#5C5E53]">
                <tr>
                  <th className="px-4 py-3 font-medium">Invoice / Student</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Refund</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8DE]">
                {subscriptions.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#1A1C16]">{s.invoiceNumber || `#${s.id}`} · {s.studentName}</p>
                      <p className="text-[#6B6D61]">{s.studentEmail}</p>
                    </td>
                    <td className="px-4 py-3">{s.planName} (₹{s.amountInr})</td>
                    <td className="px-4 py-3 font-mono capitalize">{s.status}</td>
                    <td className="px-4 py-3">
                      {s.refundStatus === 'requested' ? (
                        <div className="flex gap-1.5">
                          <button type="button" onClick={() => void authFetch(`/api/admin/subscriptions/${s.id}/refund`, { method: 'PUT', body: JSON.stringify({ refundStatus: 'processed' }) }).then(() => loadAll())} className="bg-[#2A3B24] px-2 py-1 text-[11px] text-[#F6F4EE]">Approve</button>
                          <button type="button" onClick={() => void authFetch(`/api/admin/subscriptions/${s.id}/refund`, { method: 'PUT', body: JSON.stringify({ refundStatus: 'rejected' }) }).then(() => loadAll())} className="border border-[#D3CDBD] px-2 py-1 text-[11px]">Reject</button>
                        </div>
                      ) : (
                        <span className="font-mono capitalize text-[#6B6D61]">{s.refundStatus}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'applications' && (
        <div className="overflow-x-auto border border-[#DDD8CB] bg-[#FFFFFF]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#DDD8CB] bg-[#F2EFE7] font-mono text-[#5C5E53]">
              <tr>
                <th className="px-4 py-3 font-medium">Student / Trade</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Assign Executive</th>
                <th className="px-4 py-3 font-medium">Call Letter (Premium)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE8DE]">
              {applications.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-6 text-center text-[#6B6D61]">No recruitment applications submitted yet.</td></tr>
              ) : (
                applications.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#1A1C16]">{a.studentName} — {a.categoryName}</p>
                      <p className="text-[#6B6D61]">
                        {a.cycleLabel} · Ref: {a.applicationRefNumber || 'pending'}
                        {a.applicantSummary?.tradePreference ? ` · Trade: ${a.applicantSummary.tradePreference}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono">{a.assistanceStatus.replace(/_/g, ' ')}</td>
                    <td className="px-4 py-3">
                      <select
                        value={a.executiveId ?? ''}
                        onChange={(e) => {
                          const execId = Number(e.target.value);
                          if (execId > 0) void authFetch(`/api/admin/applications/${a.id}/assign`, { method: 'PUT', body: JSON.stringify({ executiveId: execId }) }).then(() => { setNotice('Application assigned.'); void loadAll(); });
                        }}
                        className="border border-[#D3CDBD] px-2.5 py-1 text-xs"
                      >
                        <option value="">Unassigned</option>
                        {executives.map((ex) => <option key={ex.id} value={ex.id}>{ex.name}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-1.5">
                        {a.hasCallLetterFile && (
                          <p className="font-mono text-[10px] text-[#2A3B24]">
                            Uploaded: {a.callLetterFileName}
                          </p>
                        )}
                        <input
                          type="text"
                          placeholder="Note (optional)"
                          value={callLetterNotes[a.id] ?? ''}
                          onChange={(e) => setCallLetterNotes((prev) => ({ ...prev, [a.id]: e.target.value }))}
                          className="w-full min-w-[140px] border border-[#D3CDBD] px-2 py-1 text-[11px]"
                        />
                        <label className="inline-flex cursor-pointer items-center gap-1.5 bg-[#18251E] px-2.5 py-1 text-[11px] font-medium text-[#F3F0E8] hover:bg-[#2A3B24]">
                          {uploadingCallAppId === a.id ? 'Uploading...' : (a.hasCallLetterFile ? 'Replace Call Letter' : 'Upload Call Letter')}
                          <input
                            type="file"
                            accept="application/pdf,image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setUploadingCallAppId(a.id);
                              try {
                                const fd = new FormData();
                                fd.append('file', file);
                                fd.append('note', callLetterNotes[a.id] ?? '');
                                const res = await authFetch(`/api/admin/applications/${a.id}/call-letter`, {
                                  method: 'POST',
                                  body: fd,
                                });
                                if (res.ok) {
                                  setNotice(`Call Letter uploaded for ${a.studentName}.`);
                                  await loadAll();
                                } else {
                                  const d = await res.json().catch(() => ({}));
                                  setErrorMsg(d.error || 'Could not upload call letter.');
                                }
                              } finally {
                                setUploadingCallAppId(null);
                                e.target.value = '';
                              }
                            }}
                          />
                        </label>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'updates' && (
        <div className="space-y-6">
          <form onSubmit={publishUpdate} className="max-w-3xl space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-5">
            <h3 className="font-display text-lg font-medium">Publish Verified Recruitment Update</h3>
            <input required placeholder="Update title" value={uTitle} onChange={(e) => setUTitle(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
            <div className="grid gap-3 sm:grid-cols-3">
              <select value={uType} onChange={(e) => setUType(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-xs">
                <option value="notification">Notification</option>
                <option value="form_open">Form Opening</option>
                <option value="form_close">Form Closing</option>
                <option value="correction">Correction</option>
                <option value="admit_card">Admit Card</option>
                <option value="exam">Examination</option>
                <option value="physical_test">Physical Test</option>
                <option value="rally">Rally</option>
                <option value="call_letter">Call Letter</option>
                <option value="result">Result</option>
                <option value="merit_list">Merit List</option>
              </select>
              <input required placeholder="Cycle label" value={uCycle} onChange={(e) => setUCycle(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-xs" />
              <input required type="date" value={uPubDate} onChange={(e) => setUPubDate(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 font-mono text-xs" />
            </div>
            <textarea required rows={2} placeholder="Short factual explanation..." value={uSummary} onChange={(e) => setUSummary(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
            <div className="grid gap-3 sm:grid-cols-2">
              <input required placeholder="Source name" value={uSource} onChange={(e) => setUSource(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-xs" />
              <input required type="url" placeholder="Official source URL" value={uUrl} onChange={(e) => setUUrl(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-xs" />
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={uVerified} onChange={(e) => setUVerified(e.target.checked)} />
              Verified against official source
            </label>
            <button type="submit" className="bg-[#2A3B24] px-4 py-2 text-xs font-medium text-[#F6F4EE]">Publish Update</button>
          </form>

          <div className="divide-y divide-[#ECE8DE] border border-[#DDD8CB] bg-[#FFFFFF]">
            {updates.map((u) => (
              <div key={u.id} className="flex items-center justify-between gap-4 px-4 py-3 text-xs">
                <div>
                  <p className="font-medium text-[#1A1C16]">{u.title}</p>
                  <p className="font-mono text-[#6B6D61]">{u.updateType} · {u.publishedDate} · {u.isArchived ? 'Archived' : 'Live'}</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void authFetch(`/api/admin/updates/${u.id}/archive`, { method: 'PUT', body: JSON.stringify({ isArchived: !u.isArchived }) }).then(() => { void loadAll(); onRefreshBootstrap(); })}
                    className="border border-[#D3CDBD] px-2.5 py-1 text-[11px]"
                  >
                    {u.isArchived ? 'Restore' : 'Archive'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void authFetch(`/api/admin/updates/${u.id}`, { method: 'DELETE' }).then(() => { void loadAll(); onRefreshBootstrap(); })}
                    aria-label="Delete recruitment update"
                    className="text-[#74836A] transition-colors hover:text-[#7A2323]"
                  >
                    <Trash2 className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'admit' && (
        <div className="space-y-6">
          <form onSubmit={publishAdmitAlert} className="max-w-3xl space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-5">
            <h3 className="font-display text-lg font-medium">Publish Admit Card / Call Letter Alert</h3>
            <input required placeholder="Alert title" value={aTitle} onChange={(e) => setATitle(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
            <div className="grid gap-3 sm:grid-cols-3">
              <select value={aKind} onChange={(e) => setAKind(e.target.value as 'admit_card' | 'call_letter')} className="border border-[#D3CDBD] px-3 py-2 text-xs">
                <option value="admit_card">Admit Card</option>
                <option value="call_letter">Call Letter</option>
              </select>
              <input required placeholder="Cycle label" value={aCycle} onChange={(e) => setACycle(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-xs" />
              <input required type="url" placeholder="Official download portal" value={aUrl} onChange={(e) => setAUrl(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-xs" />
            </div>
            <textarea required rows={2} placeholder="Download & reporting instructions..." value={aInstr} onChange={(e) => setAInstr(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
            <input placeholder="Required docs (comma-separated)" value={aDocs} onChange={(e) => setADocs(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-xs" />
            <button type="submit" className="bg-[#2A3B24] px-4 py-2 text-xs font-medium text-[#F6F4EE]">Publish Guidance</button>
          </form>

          <div className="divide-y divide-[#ECE8DE] border border-[#DDD8CB] bg-[#FFFFFF]">
            {alerts.map((al) => (
              <div key={al.id} className="flex items-center justify-between gap-4 px-4 py-3 text-xs">
                <div>
                  <p className="font-medium text-[#1A1C16]">{al.title}</p>
                  <p className="font-mono text-[#6B6D61]">{al.alertKind} · {al.cycleLabel} · Verified {al.lastVerifiedDate}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void authFetch(`/api/admin/admit-alerts/${al.id}`, { method: 'DELETE' }).then(() => { void loadAll(); onRefreshBootstrap(); })}
                  aria-label="Delete admit alert"
                  className="text-[#74836A] transition-colors hover:text-[#7A2323]"
                >
                  <Trash2 className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
