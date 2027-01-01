import { useCallback, useEffect, useState } from 'react';
import { Briefcase, Download, RefreshCw } from 'lucide-react';
import { SB_ICON_STROKE } from './Icon.tsx';
import type { RecruitmentApplicationItem } from '../types.ts';
import { authFetch } from '../lib/firebase.ts';
import { AjaxStatusBar, DashboardSkeleton } from './LoadingSystem.tsx';

const STATUS_OPTIONS = [
  'assistance_requested',
  'awaiting_student_information',
  'documents_pending',
  'documents_under_review',
  'correction_required',
  'ready_for_student_approval',
  'awaiting_official_submission',
  'submitted_by_student',
  'submission_confirmation_received',
  'application_tracking_active',
  'admit_card_announced',
  'examination_stage',
  'physical_test_stage',
  'medical_stage',
  'final_result_announced',
  'completed',
  'closed_withdrawn',
];

function labelize(s: string) {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function ExecutiveDashboardView() {
  const [applications, setApplications] = useState<RecruitmentApplicationItem[]>([]);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [execName, setExecName] = useState<string>('Executive Workspace');
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [draftNotes, setDraftNotes] = useState<Record<number, string>>({});
  const [draftCorrections, setDraftCorrections] = useState<Record<number, string>>({});
  const [draftNextAction, setDraftNextAction] = useState<Record<number, string>>({});
  const [docNotes, setDocNotes] = useState<Record<number, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadDashboard = useCallback(async (isInitial = false) => {
    if (isInitial) setIsLoading(true);
    else setIsRefreshing(true);
    try {
      const res = await authFetch('/api/executive/dashboard');
      if (res.ok) {
        const data = await res.json();
        setApplications(data.applications ?? []);
        setSummary(data.summary ?? {});
        setExecName(data.executive?.name || (data.isAdmin ? 'All Desks (Admin View)' : 'Executive Workspace'));
      } else {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.error || 'Executive authorization required.');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard(true);
  }, [loadDashboard]);

  async function updateApp(appId: number, payload: Record<string, unknown>) {
    setErrorMsg(null);
    setNotice(null);
    const res = await authFetch(`/api/executive/applications/${appId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      setNotice('Application updated.');
      await loadDashboard();
    } else {
      setErrorMsg(data.error || 'Could not update application.');
    }
  }

  async function reviewDoc(docId: number, status: string) {
    setErrorMsg(null);
    setNotice(null);
    const res = await authFetch(`/api/executive/documents/${docId}`, {
      method: 'PUT',
      body: JSON.stringify({ status, reviewerNote: docNotes[docId] || '' }),
    });
    const data = await res.json();
    if (res.ok) {
      setNotice(`Document marked ${labelize(status)}.`);
      await loadDashboard();
    } else {
      setErrorMsg(data.error || 'Could not update document status.');
    }
  }

  async function downloadFile(docId: number, fileName: string) {
    const res = await authFetch(`/api/assistance/documents/${docId}/file`);
    if (!res.ok) {
      setErrorMsg('Unable to download file.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'document.pdf';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#DDD8CB] pb-6">
        <div>
          <p className="font-mono text-xs tracking-wider text-[#7C6A34]">Executive Application Management</p>
          <h1 className="mt-2 flex items-center gap-2.5 font-display text-3xl font-semibold text-[#1A1C16]">
            <Briefcase className="sb-icon h-6 w-6 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            {execName}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {isRefreshing && <AjaxStatusBar label="Refreshing queue..." />}
          <button
            type="button"
            onClick={() => void loadDashboard(false)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 border border-[#D3CDBD] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#3F4239] hover:border-[#18251E] hover:text-[#171C19] disabled:opacity-60"
          >
            <RefreshCw className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </header>

      {notice && <div className="mb-6 border border-[#2A3B24]/30 bg-[#EEF2EA] px-4 py-3 text-sm text-[#2A3B24]">{notice}</div>}
      {errorMsg && <div className="mb-6 border border-[#B94B45]/40 bg-[#FBF2F2] px-4 py-3 text-sm text-[#7A2323]">{errorMsg}</div>}

      {isLoading ? (
        <DashboardSkeleton kpiCount={4} label="Loading executive application queue..." />
      ) : (
        <>
      <div className="mb-8 grid gap-4 sm:grid-cols-3 lg:grid-cols-7">
        {[
          ['Assigned', summary.totalAssigned ?? 0],
          ['New Requests', summary.newRequests ?? 0],
          ['Pending Docs', summary.pendingDocs ?? 0],
          ['Under Review', summary.underReview ?? 0],
          ['Corrections', summary.correctionsNeeded ?? 0],
          ['Admit Alerts', summary.admitFollowUps ?? 0],
          ['Completed', summary.completed ?? 0],
        ].map(([label, val]) => (
          <div key={String(label)} className="sb-card border border-[#DDD8CB] bg-[#FFFFFF] p-4">
            <p className="text-xs text-[#6B6D61]">{label}</p>
            <p className="mt-1 font-mono text-2xl tabular-nums text-[#1A1C16]">{val}</p>
          </div>
        ))}
      </div>

      {applications.length === 0 ? (
        <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-8 text-center text-sm text-[#6B6D61]">
          No assigned recruitment applications yet.
        </div>
      ) : (
        <div className="space-y-6">
          {applications.map((app) => (
            <article key={app.id} className="sb-card border border-[#DDD8CB] bg-[#FFFFFF] p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ECE8DE] pb-3">
                <div>
                  <p className="font-mono text-xs text-[#7C6A34]">
                    App #{app.id} · {app.cycleLabel} · Official Ref: {app.applicationRefNumber || 'Not yet submitted'}
                  </p>
                  <h2 className="mt-1 font-display text-xl font-medium text-[#1A1C16]">
                    {app.studentName} — {app.categoryName}
                  </h2>
                  <p className="text-xs text-[#54574D]">{app.studentEmail} · {app.applicantSummary?.state || ''} {app.applicantSummary?.educationSummary ? `· ${app.applicantSummary.educationSummary}` : ''}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={app.assistanceStatus}
                    onChange={(e) => void updateApp(app.id, { assistanceStatus: e.target.value })}
                    className="border border-[#D3CDBD] px-2.5 py-1.5 text-xs"
                  >
                    {STATUS_OPTIONS.map((st) => <option key={st} value={st}>{labelize(st)}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <input
                  type="text"
                  placeholder="Next action for student..."
                  value={draftNextAction[app.id] ?? app.nextAction}
                  onChange={(e) => setDraftNextAction((p) => ({ ...p, [app.id]: e.target.value }))}
                  className="border border-[#D3CDBD] px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Correction request note (optional)"
                  value={draftCorrections[app.id] ?? app.correctionNote ?? ''}
                  onChange={(e) => setDraftCorrections((p) => ({ ...p, [app.id]: e.target.value }))}
                  className="border border-[#D3CDBD] px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Internal executive note..."
                  value={draftNotes[app.id] ?? app.executiveNotes ?? ''}
                  onChange={(e) => setDraftNotes((p) => ({ ...p, [app.id]: e.target.value }))}
                  className="border border-[#D3CDBD] px-3 py-1.5 text-xs"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void updateApp(app.id, {
                      nextAction: draftNextAction[app.id] ?? app.nextAction,
                      correctionNote: draftCorrections[app.id] ?? app.correctionNote ?? '',
                      executiveNotes: draftNotes[app.id] ?? app.executiveNotes ?? '',
                    })
                  }
                  className="bg-[#2A3B24] px-3.5 py-1.5 text-xs font-medium text-[#F6F4EE]"
                >
                  Save Notes &amp; Next Action
                </button>
                <button
                  type="button"
                  onClick={() => void updateApp(app.id, { admitCardStatus: 'announced', assistanceStatus: 'admit_card_announced' })}
                  className="border border-[#2A3B24] px-3 py-1.5 text-xs font-medium text-[#2A3B24]"
                >
                  Notify Admit Card Stage
                </button>
              </div>

              {app.documents && app.documents.length > 0 && (
                <div className="border-t border-[#ECE8DE] pt-3">
                  <h3 className="font-mono text-[11px] uppercase text-[#5C5E53]">Document Review Queue</h3>
                  <div className="mt-2 divide-y divide-[#F0ECE2]">
                    {app.documents.map((doc) => (
                      <div key={doc.id} className="flex flex-col justify-between gap-2 py-2.5 lg:flex-row lg:items-center">
                        <div className="text-xs">
                          <span className="font-medium text-[#1A1C16]">{doc.docTitle}</span>
                          <span className="mx-1.5 text-[#9CA59A]">·</span>
                          <span className="font-mono text-[#7C6A34]">{labelize(doc.status)}</span>
                          {doc.studentNote && <p className="text-[#54574D]">Student note: {doc.studentNote}</p>}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {doc.hasFile && (
                            <button
                              type="button"
                              onClick={() => void downloadFile(doc.id, doc.privateFileName || 'document.pdf')}
                              className="inline-flex items-center gap-1 border border-[#D3CDBD] px-2.5 py-1 text-[11px] text-[#2A3B24]"
                            >
                              <Download className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                              View File
                            </button>
                          )}
                          <input
                            type="text"
                            placeholder="Review note"
                            value={docNotes[doc.id] || ''}
                            onChange={(e) => setDocNotes((p) => ({ ...p, [doc.id]: e.target.value }))}
                            className="w-36 border border-[#D3CDBD] px-2 py-1 text-xs"
                          />
                          <button type="button" onClick={() => void reviewDoc(doc.id, 'verified')} className="bg-[#4E8B61] px-2.5 py-1 text-[11px] text-[#FFFFFF]">Verify</button>
                          <button type="button" onClick={() => void reviewDoc(doc.id, 'correction_required')} className="bg-[#C69A45] px-2.5 py-1 text-[11px] text-[#171C19]">Request Fix</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
        </>
      )}
    </div>
  );
}
