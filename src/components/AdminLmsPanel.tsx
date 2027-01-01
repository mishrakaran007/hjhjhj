import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  HelpCircle,
  Layers,
  Target,
  Trash2,
  Upload,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { SB_ICON_STROKE } from './Icon.tsx';

type SubTab = 'subjects' | 'lessons' | 'questions' | 'tests';

interface LmsAdminData {
  subjects: Array<{ id: number; slug: string; name: string; description: string }>;
  tracks: Array<{ slug: string; title: string }>;
  lessons: Array<{ id: number; trackSlug: string; subjectSlug: string; title: string; difficulty: string; estimatedMinutes: number; isPublished: boolean }>;
  questions: Array<{ id: number; questionType: string; questionText: string; subjectSlug: string; topic: string; difficulty: string; isVerified: boolean; isPublished: boolean }>;
  tests: Array<{ id: number; title: string; testType: string; trackSlug: string; totalQuestions: number; durationMinutes: number; marksPerQuestion: number; negativeMarks: number; isPublished: boolean }>;
}

export function AdminLmsPanel() {
  const [subTab, setSubTab] = useState<SubTab>('lessons');
  const [data, setData] = useState<LmsAdminData>({ subjects: [], tracks: [], lessons: [], questions: [], tests: [] });
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Subject form
  const [sName, setSName] = useState('');
  const [sSlug, setSSlug] = useState('');
  const [sDesc, setSDesc] = useState('');

  // Lesson form
  const [lTrack, setLTrack] = useState('agniveer-gd');
  const [lSubject, setLSubject] = useState('general-knowledge');
  const [lTitle, setLTitle] = useState('');
  const [lDesc, setLDesc] = useState('');
  const [lBody, setLBody] = useState('');
  const [lDiff, setLDiff] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [lMins, setLMins] = useState(25);

  // Question form
  const [qType, setQType] = useState<'single_mcq' | 'multiple_correct' | 'true_false' | 'fill_blank'>('single_mcq');
  const [qSubject, setQSubject] = useState('general-knowledge');
  const [qTopic, setQTopic] = useState('General');
  const [qDiff, setQDiff] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [qText, setQText] = useState('');
  const [qOptA, setQOptA] = useState('');
  const [qOptB, setQOptB] = useState('');
  const [qOptC, setQOptC] = useState('');
  const [qOptD, setQOptD] = useState('');
  const [qCorrect, setQCorrect] = useState('A');
  const [qExpl, setQExpl] = useState('');
  const [csvText, setCsvText] = useState('');

  // Test form
  const [tTitle, setTTitle] = useState('');
  const [tType, setTType] = useState<'full_length' | 'subject_wise' | 'practice' | 'simulation'>('practice');
  const [tTrack, setTTrack] = useState('all');
  const [tSubject, setTSubject] = useState('');
  const [tQs, setTQs] = useState(10);
  const [tDur, setTDur] = useState(15);
  const [tMarks, setTMarks] = useState(2);
  const [tNeg, setTNeg] = useState(0.5);
  const [tPass, setTPass] = useState(8);

  const loadAll = useCallback(async () => {
    const res = await authFetch('/api/admin/lms/overview');
    if (res.ok) {
      const json = await res.json();
      setData(json);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function addSubject(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null); setErrorMsg(null);
    const res = await authFetch('/api/admin/lms/subjects', {
      method: 'POST',
      body: JSON.stringify({ name: sName, slug: sSlug.toLowerCase().trim(), description: sDesc }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setSName(''); setSSlug(''); setSDesc('');
      setNotice('Subject saved.');
      await loadAll();
    } else setErrorMsg(d.error || 'Could not save subject.');
  }

  async function addLesson(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null); setErrorMsg(null);
    const res = await authFetch('/api/admin/lms/lessons', {
      method: 'POST',
      body: JSON.stringify({
        trackSlug: lTrack,
        subjectSlug: lSubject,
        title: lTitle,
        description: lDesc,
        contentBody: lBody,
        difficulty: lDiff,
        estimatedMinutes: Number(lMins),
        isPublished: true,
      }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setLTitle(''); setLDesc(''); setLBody('');
      setNotice('Lesson published to Learning Centre.');
      await loadAll();
    } else setErrorMsg(d.error || 'Could not create lesson.');
  }

  async function addQuestion(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null); setErrorMsg(null);
    const options =
      qType === 'fill_blank'
        ? []
        : qType === 'true_false'
          ? [{ id: 'A', text: 'True' }, { id: 'B', text: 'False' }]
          : [
              { id: 'A', text: qOptA },
              { id: 'B', text: qOptB },
              ...(qOptC ? [{ id: 'C', text: qOptC }] : []),
              ...(qOptD ? [{ id: 'D', text: qOptD }] : []),
            ];
    const correctAnswer = qCorrect.split(',').map((s) => s.trim()).filter(Boolean);
    const res = await authFetch('/api/admin/lms/questions', {
      method: 'POST',
      body: JSON.stringify({
        questionType: qType,
        questionText: qText,
        options,
        correctAnswer,
        explanation: qExpl,
        subjectSlug: qSubject,
        topic: qTopic,
        difficulty: qDiff,
        isVerified: true,
        isPublished: true,
      }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setQText(''); setQOptA(''); setQOptB(''); setQOptC(''); setQOptD(''); setQExpl('');
      setNotice('Verified question added to bank.');
      await loadAll();
    } else setErrorMsg(d.error || 'Could not add question.');
  }

  async function importCsv(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null); setErrorMsg(null);
    const res = await authFetch('/api/admin/lms/questions/import-csv', {
      method: 'POST',
      body: JSON.stringify({ csvText }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setCsvText('');
      setNotice(`Imported ${d.importedCount} draft questions (${d.skippedDuplicates?.length ?? 0} duplicates skipped). Review and verify keys before publishing.`);
      await loadAll();
    } else setErrorMsg(d.error || 'CSV import failed.');
  }

  async function addTest(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null); setErrorMsg(null);
    const res = await authFetch('/api/admin/lms/tests', {
      method: 'POST',
      body: JSON.stringify({
        title: tTitle,
        testType: tType,
        trackSlug: tTrack,
        subjectSlug: tSubject,
        totalQuestions: Number(tQs),
        durationMinutes: Number(tDur),
        marksPerQuestion: Number(tMarks),
        negativeMarks: Number(tNeg),
        passingMarks: Number(tPass),
        isPublished: true,
      }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setTTitle('');
      setNotice('Mock test published.');
      await loadAll();
    } else setErrorMsg(d.error || 'Could not create mock test.');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5 border-b border-[#ECE8DE] pb-3">
        {[
          { id: 'subjects', label: `Subjects (${data.subjects.length})`, icon: Layers },
          { id: 'lessons', label: `Lessons (${data.lessons.length})`, icon: BookOpen },
          { id: 'questions', label: `Question Bank (${data.questions.length})`, icon: HelpCircle },
          { id: 'tests', label: `Mock Tests (${data.tests.length})`, icon: Target },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as SubTab)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium ${
                active ? 'bg-[#1F3327] text-[#F3F0E8]' : 'bg-[#EFECE3] text-[#3F4239]'
              }`}
            >
              <Icon className={`sb-icon h-4 w-4 ${active ? 'text-[#B69A61]' : 'text-[#74836A]'}`} strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              {t.label}
            </button>
          );
        })}
      </div>

      {notice && <div className="border border-[#2A3B24]/30 bg-[#EEF2EA] px-4 py-2.5 text-xs text-[#18251E]">{notice}</div>}
      {errorMsg && <div className="border border-[#7A2323]/40 bg-[#FBF2F2] px-4 py-2.5 text-xs text-[#7A2323]">{errorMsg}</div>}

      {subTab === 'subjects' && (
        <div className="space-y-5">
          <form onSubmit={addSubject} className="max-w-2xl space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-5">
            <h3 className="flex items-center gap-2 font-display text-lg font-medium">
              <ClipboardList className="sb-icon h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              Create or Update Subject
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <input required placeholder="Subject Name" value={sName} onChange={(e) => setSName(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
              <input required placeholder="slug (e.g. military-law)" value={sSlug} onChange={(e) => setSSlug(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 font-mono text-xs" />
            </div>
            <input placeholder="Short description" value={sDesc} onChange={(e) => setSDesc(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
            <button type="submit" className="bg-[#18251E] px-4 py-2 text-xs font-medium text-[#F3F0E8]">Save Subject</button>
          </form>

          <div className="divide-y divide-[#ECE8DE] border border-[#DDD8CB] bg-[#FFFFFF]">
            {data.subjects.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-4 px-4 py-3 text-xs">
                <div>
                  <p className="font-medium text-[#171C19]">{s.name}</p>
                  <p className="font-mono text-[#6B6D61]">{s.slug} · {s.description}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Delete ${s.name}`}
                  onClick={() => void authFetch(`/api/admin/lms/subjects/${s.id}`, { method: 'DELETE' }).then(() => loadAll())}
                  className="text-[#74836A] hover:text-[#7A2323]"
                >
                  <Trash2 className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'lessons' && (
        <div className="space-y-5">
          <form onSubmit={addLesson} className="max-w-3xl space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-5">
            <h3 className="font-display text-lg font-medium">Add Structured Lesson</h3>
            <div className="grid gap-3 sm:grid-cols-4">
              <select value={lTrack} onChange={(e) => setLTrack(e.target.value)} className="border border-[#D3CDBD] px-2.5 py-2 text-xs">
                {data.tracks.map((tr) => <option key={tr.slug} value={tr.slug}>{tr.title}</option>)}
              </select>
              <select value={lSubject} onChange={(e) => setLSubject(e.target.value)} className="border border-[#D3CDBD] px-2.5 py-2 text-xs">
                {data.subjects.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
              </select>
              <select value={lDiff} onChange={(e) => setLDiff(e.target.value as typeof lDiff)} className="border border-[#D3CDBD] px-2.5 py-2 text-xs">
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              <input type="number" min={5} value={lMins} onChange={(e) => setLMins(Number(e.target.value))} className="border border-[#D3CDBD] px-2.5 py-2 font-mono text-xs" placeholder="Minutes" />
            </div>
            <input required placeholder="Lesson title" value={lTitle} onChange={(e) => setLTitle(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
            <input required placeholder="Short description" value={lDesc} onChange={(e) => setLDesc(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
            <textarea required rows={4} placeholder="Lesson study content..." value={lBody} onChange={(e) => setLBody(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
            <button type="submit" className="bg-[#18251E] px-4 py-2 text-xs font-medium text-[#F3F0E8]">Publish Lesson</button>
          </form>

          <div className="divide-y divide-[#ECE8DE] border border-[#DDD8CB] bg-[#FFFFFF]">
            {data.lessons.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
                <div>
                  <p className="font-medium text-[#171C19]">{l.title}</p>
                  <p className="font-mono text-[#6B6D61]">{l.trackSlug} · {l.subjectSlug} · {l.difficulty} · {l.isPublished ? 'Published' : 'Draft'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void authFetch(`/api/admin/lms/lessons/${l.id}`, { method: 'PATCH', body: JSON.stringify({ isPublished: !l.isPublished }) }).then(() => loadAll())}
                    className="border border-[#D3CDBD] px-2.5 py-1 text-[11px]"
                  >
                    {l.isPublished ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${l.title}`}
                    onClick={() => void authFetch(`/api/admin/lms/lessons/${l.id}`, { method: 'DELETE' }).then(() => loadAll())}
                    className="text-[#74836A] hover:text-[#7A2323]"
                  >
                    <Trash2 className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'questions' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <form onSubmit={addQuestion} className="space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-5">
              <h3 className="font-display text-lg font-medium">Add Question Manually</h3>
              <div className="grid gap-2 sm:grid-cols-3">
                <select value={qType} onChange={(e) => setQType(e.target.value as typeof qType)} className="border border-[#D3CDBD] px-2 py-1.5 text-xs">
                  <option value="single_mcq">Single MCQ</option>
                  <option value="multiple_correct">Multiple Correct</option>
                  <option value="true_false">True / False</option>
                  <option value="fill_blank">Fill in Blank</option>
                </select>
                <select value={qSubject} onChange={(e) => setQSubject(e.target.value)} className="border border-[#D3CDBD] px-2 py-1.5 text-xs">
                  {data.subjects.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
                </select>
                <select value={qDiff} onChange={(e) => setQDiff(e.target.value as typeof qDiff)} className="border border-[#D3CDBD] px-2 py-1.5 text-xs">
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              <input required placeholder="Topic (e.g. Indian Constitution)" value={qTopic} onChange={(e) => setQTopic(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-1.5 text-xs" />
              <textarea required rows={2} placeholder="Question text..." value={qText} onChange={(e) => setQText(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-1.5 text-sm" />
              {qType !== 'fill_blank' && qType !== 'true_false' && (
                <div className="grid gap-2 sm:grid-cols-2">
                  <input required placeholder="Option A" value={qOptA} onChange={(e) => setQOptA(e.target.value)} className="border border-[#D3CDBD] px-2.5 py-1.5 text-xs" />
                  <input required placeholder="Option B" value={qOptB} onChange={(e) => setQOptB(e.target.value)} className="border border-[#D3CDBD] px-2.5 py-1.5 text-xs" />
                  <input placeholder="Option C" value={qOptC} onChange={(e) => setQOptC(e.target.value)} className="border border-[#D3CDBD] px-2.5 py-1.5 text-xs" />
                  <input placeholder="Option D" value={qOptD} onChange={(e) => setQOptD(e.target.value)} className="border border-[#D3CDBD] px-2.5 py-1.5 text-xs" />
                </div>
              )}
              <input required placeholder="Correct answer (e.g. A, or A,C for multi, or word for blank)" value={qCorrect} onChange={(e) => setQCorrect(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-1.5 font-mono text-xs" />
              <input placeholder="Explanation" value={qExpl} onChange={(e) => setQExpl(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-1.5 text-xs" />
              <button type="submit" className="bg-[#18251E] px-4 py-2 text-xs font-medium text-[#F3F0E8]">Save Verified Question</button>
            </form>

            <form onSubmit={importCsv} className="space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-5">
              <h3 className="flex items-center gap-2 font-display text-lg font-medium">
                <Upload className="sb-icon h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                Validated CSV Bulk Import
              </h3>
              <p className="font-mono text-[11px] text-[#6B6D61]">
                Header: questionText,optionA,optionB,optionC,optionD,correctAnswer,subjectSlug,topic,difficulty,explanation
              </p>
              <textarea
                rows={7}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={'questionText,optionA,optionB,optionC,optionD,correctAnswer,subjectSlug,topic,difficulty,explanation\n"Capital of India?",Mumbai,New Delhi,Kolkata,Chennai,B,general-knowledge,Geography,Easy,"New Delhi is the capital."'}
                className="w-full border border-[#D3CDBD] p-2.5 font-mono text-[11px]"
              />
              <button type="submit" className="bg-[#2A3B24] px-4 py-2 text-xs font-medium text-[#F3F0E8]">
                Import Draft Batch (Deduplicated)
              </button>
            </form>
          </div>

          <div className="divide-y divide-[#ECE8DE] border border-[#DDD8CB] bg-[#FFFFFF] max-h-[420px] overflow-y-auto">
            {data.questions.map((q) => (
              <div key={q.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-[#171C19]">{q.questionText}</p>
                  <p className="font-mono text-[11px] text-[#6B6D61]">
                    {q.questionType} · {q.subjectSlug} · {q.topic} · {q.isVerified ? 'Verified' : 'Pending Key Check'} · {q.isPublished ? 'Published' : 'Draft'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {!q.isVerified && (
                    <button
                      type="button"
                      onClick={() => void authFetch(`/api/admin/lms/questions/${q.id}`, { method: 'PATCH', body: JSON.stringify({ isVerified: true, isPublished: true }) }).then(() => loadAll())}
                      className="inline-flex items-center gap-1 bg-[#2A3B24] px-2.5 py-1 text-[11px] text-[#F3F0E8]"
                    >
                      <CheckCircle2 className="sb-icon h-3.5 w-3.5" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      Verify &amp; Publish
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Delete question"
                    onClick={() => void authFetch(`/api/admin/lms/questions/${q.id}`, { method: 'DELETE' }).then(() => loadAll())}
                    className="text-[#74836A] hover:text-[#7A2323]"
                  >
                    <Trash2 className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'tests' && (
        <div className="space-y-5">
          <form onSubmit={addTest} className="max-w-3xl space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-5">
            <h3 className="font-display text-lg font-medium">Create Configurable Mock Test</h3>
            <input required placeholder="Mock Test Name" value={tTitle} onChange={(e) => setTTitle(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
            <div className="grid gap-3 sm:grid-cols-3">
              <select value={tType} onChange={(e) => setTType(e.target.value as typeof tType)} className="border border-[#D3CDBD] px-2.5 py-2 text-xs">
                <option value="practice">Practice</option>
                <option value="subject_wise">Subject-Wise</option>
                <option value="full_length">Full-Length</option>
                <option value="simulation">Simulation</option>
              </select>
              <select value={tTrack} onChange={(e) => setTTrack(e.target.value)} className="border border-[#D3CDBD] px-2.5 py-2 text-xs">
                <option value="all">All Tracks</option>
                {data.tracks.map((tr) => <option key={tr.slug} value={tr.slug}>{tr.title}</option>)}
              </select>
              <select value={tSubject} onChange={(e) => setTSubject(e.target.value)} className="border border-[#D3CDBD] px-2.5 py-2 text-xs">
                <option value="">All Subjects (Mixed)</option>
                {data.subjects.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-5 text-xs">
              <label><span>Questions</span><input type="number" min={1} value={tQs} onChange={(e) => setTQs(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-2 py-1.5 font-mono" /></label>
              <label><span>Minutes</span><input type="number" min={1} value={tDur} onChange={(e) => setTDur(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-2 py-1.5 font-mono" /></label>
              <label><span>+Marks</span><input type="number" step="0.25" value={tMarks} onChange={(e) => setTMarks(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-2 py-1.5 font-mono" /></label>
              <label><span>-Negative</span><input type="number" step="0.25" min={0} value={tNeg} onChange={(e) => setTNeg(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-2 py-1.5 font-mono" /></label>
              <label><span>Pass Marks</span><input type="number" step="0.5" min={0} value={tPass} onChange={(e) => setTPass(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-2 py-1.5 font-mono" /></label>
            </div>
            <button type="submit" className="bg-[#18251E] px-4 py-2 text-xs font-medium text-[#F3F0E8]">Publish Mock Test</button>
          </form>

          <div className="divide-y divide-[#ECE8DE] border border-[#DDD8CB] bg-[#FFFFFF]">
            {data.tests.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
                <div>
                  <p className="font-medium text-[#171C19]">{t.title}</p>
                  <p className="font-mono text-[#6B6D61]">
                    {t.testType} · {t.totalQuestions} Q · {t.durationMinutes} min · +{t.marksPerQuestion}/-{t.negativeMarks} · {t.isPublished ? 'Published' : 'Draft'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void authFetch(`/api/admin/lms/tests/${t.id}`, { method: 'PATCH', body: JSON.stringify({ isPublished: !t.isPublished }) }).then(() => loadAll())}
                    className="border border-[#D3CDBD] px-2.5 py-1 text-[11px]"
                  >
                    {t.isPublished ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${t.title}`}
                    onClick={() => void authFetch(`/api/admin/lms/tests/${t.id}`, { method: 'DELETE' }).then(() => loadAll())}
                    className="text-[#74836A] hover:text-[#7A2323]"
                  >
                    <Trash2 className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
