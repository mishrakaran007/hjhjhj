import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Clock,
  Inbox,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  UserRound,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import type { FounderProfileData, FounderQuestionItem } from '../types.ts';
import { SB_ICON_STROKE } from './Icon.tsx';
import { FounderPortrait } from './FounderView.tsx';

type SubTab = 'questions' | 'profile';

interface QuestionCounts {
  total: number;
  pending: number;
  in_progress: number;
  answered: number;
  closed: number;
  archived: number;
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  answered: 'Answered',
  closed: 'Closed',
};

const STATUS_STYLES: Record<string, string> = {
  pending: 'border-[#B69A61]/70 bg-[#FAF6EC] text-[#7C6A34]',
  in_progress: 'border-[#556B7A]/60 bg-[#F1F5F8] text-[#2F4A5C]',
  answered: 'border-[#74836A] bg-[#F2F5F0] text-[#2A3B24]',
  closed: 'border-[#C7C2B4] bg-[#F3F0E8] text-[#54574D]',
};

interface AdminFounderPanelProps {
  initialSubTab?: SubTab;
}

export function AdminFounderPanel({ initialSubTab = 'questions' }: AdminFounderPanelProps) {
  const [subTab, setSubTab] = useState<SubTab>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);
  const [questions, setQuestions] = useState<FounderQuestionItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [counts, setCounts] = useState<QuestionCounts>({
    total: 0,
    pending: 0,
    in_progress: 0,
    answered: 0,
    closed: 0,
    archived: 0,
  });

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  // Selected question editor
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editStatus, setEditStatus] = useState('pending');
  const [editResponse, setEditResponse] = useState('');
  const [editInternalNote, setEditInternalNote] = useState('');
  const [savingQ, setSavingQ] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Profile editor
  const [profile, setProfile] = useState<FounderProfileData | null>(null);
  const [pFullName, setPFullName] = useState('');
  const [pDesignation, setPDesignation] = useState('');
  const [pEmail, setPEmail] = useState('');
  const [pMobile, setPMobile] = useState('');
  const [pCountryCode, setPCountryCode] = useState('+91');
  const [pPhotoUrl, setPPhotoUrl] = useState('');
  const [pStoryText, setPStoryText] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({
        archived: showArchived ? 'true' : 'false',
        category: categoryFilter,
        status: statusFilter,
      });
      if (search.trim()) params.set('search', search.trim());
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);

      const res = await authFetch(`/api/admin/founder/questions?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load founder questions.');
      setQuestions(data.questions ?? []);
      setCounts(data.counts ?? { total: 0, pending: 0, in_progress: 0, answered: 0, closed: 0, archived: 0 });
      if (Array.isArray(data.categories)) setCategories(data.categories);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load founder questions.');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, statusFilter, dateFrom, dateTo, showArchived]);

  const loadProfile = useCallback(async () => {
    const res = await authFetch('/api/admin/founder/profile');
    if (res.ok) {
      const data = await res.json();
      if (data.profile) {
        setProfile(data.profile);
        setPFullName(data.profile.fullName);
        setPDesignation(data.profile.designation);
        setPEmail(data.profile.email);
        setPMobile(data.profile.mobile);
        setPCountryCode(data.profile.countryCode);
        setPPhotoUrl(data.profile.photoUrl || '');
        setPStoryText(data.profile.storyText);
      }
    }
  }, []);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const selectedQuestion = questions.find((q) => q.id === selectedId) ?? null;

  function selectQuestion(q: FounderQuestionItem) {
    setSelectedId(q.id);
    setEditStatus(q.status);
    setEditResponse(q.response ?? '');
    setEditInternalNote(q.internalNote ?? '');
    setConfirmDeleteId(null);
    setNotice(null);
    setErrorMsg(null);
  }

  async function saveQuestionUpdate(override?: { status?: string; isArchived?: boolean }) {
    if (!selectedQuestion) return;
    setSavingQ(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const payload: Record<string, unknown> = {
        status: override?.status ?? editStatus,
        response: editResponse,
        internalNote: editInternalNote,
      };
      if (override?.isArchived !== undefined) {
        payload.isArchived = override.isArchived;
      }

      const res = await authFetch(`/api/admin/founder/questions/${selectedQuestion.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update question.');
      setNotice(`Updated ${selectedQuestion.referenceNumber}.`);
      await loadQuestions();
      if (override?.isArchived !== undefined && override.isArchived !== showArchived) {
        setSelectedId(null);
      } else if (data.question) {
        setEditStatus(data.question.status);
        setEditResponse(data.question.response ?? '');
        setEditInternalNote(data.question.internalNote ?? '');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSavingQ(false);
    }
  }

  async function deleteQuestion(id: number) {
    setNotice(null);
    setErrorMsg(null);
    const res = await authFetch(`/api/admin/founder/questions/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setNotice('Question record deleted.');
      setSelectedId(null);
      setConfirmDeleteId(null);
      await loadQuestions();
    } else {
      const d = await res.json().catch(() => ({}));
      setErrorMsg(d.error || 'Could not delete question.');
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await authFetch('/api/admin/founder/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: pFullName,
          designation: pDesignation,
          email: pEmail,
          mobile: pMobile,
          countryCode: pCountryCode,
          photoUrl: pPhotoUrl,
          storyText: pStoryText,
        }),
      });
      const text = await res.text();
      let data: { profile?: FounderProfileData; error?: string } = {};
      try {
        data = text ? (JSON.parse(text) as typeof data) : {};
      } catch {
        throw new Error(res.ok ? 'Received unexpected response from server.' : `Server error (${res.status}). Please try again.`);
      }
      if (!res.ok) throw new Error(data.error || 'Could not save founder profile.');
      if (data.profile) setProfile(data.profile);
      setNotice('Founder profile details saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save founder profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setErrorMsg('Image is too large. Please select an image up to 8 MB.');
      e.target.value = '';
      return;
    }
    setUploadingPhoto(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await authFetch('/api/admin/founder/photo', {
        method: 'POST',
        body: formData,
      });
      const text = await res.text();
      let data: { profile?: FounderProfileData; error?: string } = {};
      try {
        data = text ? (JSON.parse(text) as typeof data) : {};
      } catch {
        throw new Error(
          res.status === 413
            ? 'Image is too large for upload. Please choose a smaller image.'
            : `Server returned an unexpected response (${res.status}). Please retry.`,
        );
      }
      if (!res.ok) throw new Error(data.error || 'Photo upload failed.');
      if (data.profile) {
        setProfile(data.profile);
        setPPhotoUrl(data.profile.photoUrl || '');
      }
      setNotice('Founder photograph saved permanently to the database.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not upload photograph.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  }

  return (
    <div className="space-y-6">
      <div className="sb-cmd-subbar flex flex-wrap items-center justify-between gap-4 border border-[#DDD8CB] border-l-4 border-l-[#B69A61] bg-[#FFFFFF]/90 px-5 py-4 transition-all duration-300 hover:border-[#B69A61]/70 hover:shadow-[0_10px_24px_-18px_rgba(23,28,25,0.45)]">
        <div>
          <p className="font-mono text-[11px] tracking-[0.14em] text-[#7C6A34] uppercase">
            Direct Student Guidance &amp; Identity
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-wide text-[#171C19]">
            Founder Contact &amp; Questions
          </h2>
          <span className="sb-cmd-subbar-rail mt-2 block h-0.5 w-8 bg-[#34452F]" aria-hidden="true" />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-active={subTab === 'questions'}
            onClick={() => setSubTab('questions')}
            className={`sb-cmd-tab group/tab inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold tracking-[0.05em] uppercase ${
              subTab === 'questions'
                ? 'bg-[#18251E] text-[#F3F0E8] border border-[#18251E]'
                : 'border border-[#D3CDBD] bg-[#FAF9F5] text-[#3D423A] hover:border-[#B69A61] hover:bg-[#FFFFFF]'
            }`}
          >
            <Inbox
              className={`h-4 w-4 transition-transform duration-200 group-hover/tab:-translate-y-0.5 group-hover/tab:scale-105 ${
                subTab === 'questions' ? 'text-[#B69A61]' : 'text-[#74836A]'
              }`}
              strokeWidth={SB_ICON_STROKE}
              aria-hidden="true"
            />
            <span>Questions ({counts.total})</span>
          </button>
          <button
            type="button"
            data-active={subTab === 'profile'}
            onClick={() => setSubTab('profile')}
            className={`sb-cmd-tab group/tab inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold tracking-[0.05em] uppercase ${
              subTab === 'profile'
                ? 'bg-[#18251E] text-[#F3F0E8] border border-[#18251E]'
                : 'border border-[#D3CDBD] bg-[#FAF9F5] text-[#3D423A] hover:border-[#B69A61] hover:bg-[#FFFFFF]'
            }`}
          >
            <UserRound
              className={`h-4 w-4 transition-transform duration-200 group-hover/tab:-translate-y-0.5 group-hover/tab:scale-105 ${
                subTab === 'profile' ? 'text-[#B69A61]' : 'text-[#74836A]'
              }`}
              strokeWidth={SB_ICON_STROKE}
              aria-hidden="true"
            />
            <span>Profile &amp; Photo</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 border border-[#74836A] bg-[#F2F5F0] px-4 py-2.5 text-xs text-[#1F3327]">
          <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}
      {errorMsg && (
        <div className="border border-[#B94B45]/45 bg-[#FBF2F2] px-4 py-2.5 text-xs text-[#7A2323]">
          {errorMsg}
        </div>
      )}

      {subTab === 'questions' && (
        <div className="space-y-5">
          {/* Status Metrics */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: 'Pending', value: counts.pending },
              { label: 'In Progress', value: counts.in_progress },
              { label: 'Answered', value: counts.answered },
              { label: 'Closed', value: counts.closed },
              { label: 'Archived', value: counts.archived },
            ].map((m) => (
              <div key={m.label} className="sb-card border border-[#DDD8CB] bg-[#FFFFFF] px-4 py-3">
                <p className="font-mono text-[10px] tracking-[0.12em] text-[#6B6D61]">{m.label}</p>
                <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#171C19]">{m.value}</p>
              </div>
            ))}
          </div>

          {/* Search & Filters */}
          <div className="grid gap-3 border border-[#DDD8CB] bg-[#FFFFFF] p-4 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6B6D61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, ref, or text..."
                className="w-full border border-[#D3CDBD] py-2 pl-9 pr-3 text-xs focus:border-[#B69A61] focus:outline-none"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="border border-[#D3CDBD] px-3 py-2 text-xs md:col-span-2"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-[#D3CDBD] px-3 py-2 text-xs md:col-span-2"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="answered">Answered</option>
              <option value="closed">Closed</option>
            </select>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
              className="border border-[#D3CDBD] px-2.5 py-2 text-xs md:col-span-1.5"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To date"
              className="border border-[#D3CDBD] px-2.5 py-2 text-xs md:col-span-1.5"
            />
            <div className="flex items-center justify-end gap-2 md:col-span-12">
              <button
                type="button"
                onClick={() => setShowArchived((v) => !v)}
                className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs ${
                  showArchived
                    ? 'border-[#18251E] bg-[#18251E] text-[#F3F0E8]'
                    : 'border-[#D3CDBD] bg-[#FAF9F5] text-[#3D423A]'
                }`}
              >
                <Archive className="h-3.5 w-3.5" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                {showArchived ? 'Viewing Archived' : 'Show Archived'}
              </button>
              <button
                type="button"
                onClick={() => void loadQuestions()}
                className="inline-flex items-center gap-1.5 border border-[#D3CDBD] bg-[#FAF9F5] px-3 py-1.5 text-xs text-[#3D423A] hover:border-[#B69A61]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                Refresh
              </button>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            {/* Questions List */}
            <div className="divide-y divide-[#ECE8DE] border border-[#DDD8CB] bg-[#FFFFFF] lg:col-span-5">
              {questions.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#6B6D61]">
                  {showArchived
                    ? 'No archived founder questions match these filters.'
                    : 'No submitted founder questions match these filters yet.'}
                </div>
              ) : (
                questions.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => selectQuestion(q)}
                    className={`block w-full px-4 py-4 text-left transition-colors hover:bg-[#FAF9F5] ${
                      selectedId === q.id ? 'border-l-2 border-l-[#B69A61] bg-[#FAF6EC]/60' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-mono text-[10px] tracking-[0.08em] text-[#7C6A34]">
                        {q.referenceNumber}
                      </p>
                      <span
                        className={`border px-2 py-0.5 font-mono text-[10px] ${
                          STATUS_STYLES[q.status] ?? STATUS_STYLES.closed
                        }`}
                      >
                        {STATUS_LABELS[q.status] ?? q.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-[#171C19]">{q.studentName}</p>
                    <p className="mt-0.5 text-xs text-[#6B6D61]">{q.category}</p>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#4E5147]">{q.question}</p>
                    <p className="mt-2 font-mono text-[10px] text-[#7C7D72]">
                      {new Date(q.createdAt).toLocaleString('en-IN')}
                    </p>
                  </button>
                ))
              )}
            </div>

            {/* Question Detail & Response Editor */}
            <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6 lg:col-span-7">
              {!selectedQuestion ? (
                <div className="flex min-h-[280px] flex-col items-center justify-center text-center text-sm text-[#6B6D61]">
                  <Inbox className="h-8 w-8 text-[#B69A61]/70" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  <p className="mt-3">Select a question to inspect student details, reply, or update status.</p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ECE8DE] pb-4">
                    <div>
                      <p className="font-mono text-xs text-[#7C6A34]">{selectedQuestion.referenceNumber}</p>
                      <h3 className="mt-1 font-display text-xl font-semibold text-[#171C19]">
                        {selectedQuestion.studentName}
                      </h3>
                      <p className="mt-1 text-xs text-[#54574D]">
                        {selectedQuestion.email}
                        {selectedQuestion.mobile ? ` · ${selectedQuestion.mobile}` : ''}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-[#6B6D61]">
                        {selectedQuestion.category} · Submitted {new Date(selectedQuestion.createdAt).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void saveQuestionUpdate({ isArchived: !selectedQuestion.isArchived })}
                        className="inline-flex items-center gap-1.5 border border-[#D3CDBD] px-3 py-1.5 text-xs text-[#3D423A] hover:border-[#B69A61]"
                      >
                        <Archive className="h-3.5 w-3.5" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                        {selectedQuestion.isArchived ? 'Restore' : 'Archive'}
                      </button>
                      {confirmDeleteId === selectedQuestion.id ? (
                        <button
                          type="button"
                          onClick={() => void deleteQuestion(selectedQuestion.id)}
                          className="bg-[#7A2323] px-3 py-1.5 text-xs font-medium text-[#FFFFFF]"
                        >
                          Confirm Delete
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(selectedQuestion.id)}
                          className="inline-flex items-center gap-1 border border-[#D3CDBD] px-3 py-1.5 text-xs text-[#7A2323] hover:border-[#B94B45]"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="border-l-2 border-[#B69A61] bg-[#FAF9F5] p-4">
                    <p className="font-mono text-[10px] tracking-[0.12em] text-[#6B6D61]">STUDENT QUESTION</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#171C19]">
                      {selectedQuestion.question}
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-mono text-[10px] tracking-[0.12em] text-[#54574D]">
                        Status
                      </label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                        className="w-full border border-[#D3CDBD] px-3 py-2 text-sm"
                      >
                        <option value="pending">Pending</option>
                        <option value="in_progress">In Progress</option>
                        <option value="answered">Answered</option>
                        <option value="closed">Closed</option>
                      </select>
                    </div>
                    <div className="flex items-end gap-2">
                      <button
                        type="button"
                        onClick={() => void saveQuestionUpdate({ status: 'in_progress' })}
                        disabled={savingQ}
                        className="border border-[#D3CDBD] px-3 py-2 text-xs text-[#2F4A5C] hover:border-[#556B7A]"
                      >
                        Mark In Progress
                      </button>
                      <button
                        type="button"
                        onClick={() => void saveQuestionUpdate({ status: 'answered' })}
                        disabled={savingQ}
                        className="border border-[#74836A] bg-[#F2F5F0] px-3 py-2 text-xs text-[#2A3B24]"
                      >
                        Mark Answered
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[10px] tracking-[0.12em] text-[#54574D]">
                      Founder Response (private record)
                    </label>
                    <textarea
                      rows={4}
                      value={editResponse}
                      onChange={(e) => setEditResponse(e.target.value)}
                      placeholder="Write your guidance or response summary..."
                      className="w-full border border-[#D3CDBD] px-3 py-2 text-sm leading-relaxed"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[10px] tracking-[0.12em] text-[#54574D]">
                      Internal Note (admin only)
                    </label>
                    <textarea
                      rows={2}
                      value={editInternalNote}
                      onChange={(e) => setEditInternalNote(e.target.value)}
                      placeholder="Optional internal note for tracking..."
                      className="w-full border border-[#D3CDBD] px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={savingQ}
                      onClick={() => void saveQuestionUpdate()}
                      className="bg-[#18251E] px-5 py-2.5 text-xs font-semibold tracking-[0.04em] text-[#F3F0E8] hover:bg-[#2A3B24] disabled:opacity-60"
                    >
                      {savingQ ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>

                  {/* History */}
                  <div className="border-t border-[#ECE8DE] pt-4">
                    <p className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.12em] text-[#6B6D61]">
                      <Clock className="h-3.5 w-3.5" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      QUESTION HISTORY
                    </p>
                    <ol className="mt-3 space-y-2 text-xs text-[#4E5147]">
                      {selectedQuestion.history.map((h, i) => (
                        <li key={i} className="flex flex-wrap items-baseline justify-between gap-2 border-l border-[#D3CDBD] pl-3">
                          <span>
                            <strong className="text-[#171C19]">{h.actor}</strong> — {h.note}
                          </span>
                          <span className="font-mono text-[10px] text-[#7C7D72]">
                            {new Date(h.at).toLocaleString('en-IN')}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'profile' && (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <FounderPortrait
              photoUrl={pPhotoUrl || profile?.photoUrl || ''}
              fullName={pFullName || 'MISHRA KARAN VICKYBHAI'}
              size="sm"
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex cursor-pointer items-center gap-2 border border-[#B69A61] bg-[#18251E] px-4 py-2.5 text-xs font-semibold text-[#F3F0E8] hover:bg-[#2A3B24]">
                <Upload className="h-4 w-4 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                {uploadingPhoto ? 'Uploading...' : 'Change Founder DP / Upload Photo'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="hidden"
                  onChange={(e) => void handlePhotoUpload(e)}
                />
              </label>
              {pPhotoUrl && (
                <button
                  type="button"
                  onClick={() => setPPhotoUrl('')}
                  className="border border-[#D3CDBD] bg-[#FFFFFF] px-3 py-2.5 text-xs text-[#7A2323] hover:border-[#B94B45]"
                >
                  Remove Photo
                </button>
              )}
            </div>
            <p className="text-xs leading-relaxed text-[#6B6D61]">
              Accepts JPG, PNG, WEBP, or AVIF up to 8 MB. Uploaded photos are stored securely in the database so they remain visible after restarts.
            </p>
          </div>

          <form
            onSubmit={handleSaveProfile}
            className="space-y-4 border border-[#DDD8CB] bg-[#FFFFFF] p-6 lg:col-span-8"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] tracking-[0.12em] text-[#54574D]">Full Name</label>
                <input
                  required
                  value={pFullName}
                  onChange={(e) => setPFullName(e.target.value)}
                  className="w-full border border-[#D3CDBD] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] tracking-[0.12em] text-[#54574D]">Designation</label>
                <input
                  required
                  value={pDesignation}
                  onChange={(e) => setPDesignation(e.target.value)}
                  className="w-full border border-[#D3CDBD] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label className="mb-1 block font-mono text-[10px] tracking-[0.12em] text-[#54574D]">Country Code</label>
                <input
                  required
                  value={pCountryCode}
                  onChange={(e) => setPCountryCode(e.target.value)}
                  className="w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm"
                />
              </div>
              <div className="sm:col-span-1">
                <label className="mb-1 block font-mono text-[10px] tracking-[0.12em] text-[#54574D]">Mobile Number</label>
                <input
                  required
                  value={pMobile}
                  onChange={(e) => setPMobile(e.target.value)}
                  className="w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm"
                />
              </div>
              <div className="sm:col-span-1">
                <label className="mb-1 block font-mono text-[10px] tracking-[0.12em] text-[#54574D]">Public Email</label>
                <input
                  required
                  type="email"
                  value={pEmail}
                  onChange={(e) => setPEmail(e.target.value)}
                  className="w-full border border-[#D3CDBD] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] tracking-[0.12em] text-[#54574D]">
                Photo URL (optional — automatically filled on upload)
              </label>
              <input
                value={pPhotoUrl}
                onChange={(e) => setPPhotoUrl(e.target.value)}
                placeholder="/uploads/images/..."
                className="w-full border border-[#D3CDBD] px-3 py-2 font-mono text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] tracking-[0.12em] text-[#54574D]">
                Personal Story (separate paragraphs with a blank line)
              </label>
              <textarea
                rows={8}
                required
                value={pStoryText}
                onChange={(e) => setPStoryText(e.target.value)}
                className="w-full border border-[#D3CDBD] px-3 py-2 text-sm leading-relaxed"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="bg-[#B69A61] px-6 py-2.5 text-xs font-semibold tracking-[0.04em] text-[#171C19] hover:bg-[#D6C7A5] disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save Founder Profile'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
