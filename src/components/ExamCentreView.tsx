import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Flag,
  Play,
  RotateCcw,
  ShieldCheck,
  Target,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { SB_ICON_STROKE } from './Icon.tsx';
import type { AppRoute } from '../types.ts';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend, Filler);

interface ExamCentreViewProps {
  isSignedIn: boolean;
  initialTrackSlug?: string;
  onSignIn: () => void;
  onNavigate: (route: AppRoute, opts?: { trackSlug?: string }) => void;
}

interface MockTestItem {
  id: number;
  slug: string;
  title: string;
  testType: string;
  trackSlug: string;
  subjectSlug: string;
  instructions: string;
  totalQuestions: number;
  durationMinutes: number;
  marksPerQuestion: number;
  negativeMarks: number;
  passingMarks: number;
  totalMarks: number;
  attemptLimit: number;
  revealAnswersMode: string;
  multiSelectScoring: string;
}

interface AttemptSummary {
  id: number;
  testId: number;
  testTitle: string;
  status: string;
  startedAt: string;
  submittedAt: string | null;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  totalMarks: number;
  obtainedMarks: number;
  accuracyPercent: number;
  timeTakenSeconds: number;
  isPassed: boolean;
}

interface ExamQuestion {
  id: number;
  questionType: string;
  questionText: string;
  passageText: string;
  options: Array<{ id: string; text: string }>;
  subjectSlug: string;
  topic: string;
  difficulty: string;
  marks: number;
  negativeMarks: number;
  selectedAnswer: string[];
  status: 'not_visited' | 'not_answered' | 'answered' | 'marked_for_review' | 'answered_marked_for_review';
  correctAnswer?: string[];
  explanation?: string;
  isCorrect?: boolean;
  marksAwarded?: number;
  sourceReference?: string;
}

interface AttemptSession {
  serverNow: string;
  remainingSeconds: number;
  canRevealAnswers: boolean;
  attempt: {
    id: number;
    testId: number;
    status: string;
    totalQuestions: number;
    correctCount: number;
    incorrectCount: number;
    unansweredCount: number;
    totalMarks: number;
    obtainedMarks: number;
    accuracyPercent: number;
    timeTakenSeconds: number;
    isPassed: boolean;
    subjectBreakdown: Array<{
      subjectSlug: string;
      total: number;
      correct: number;
      incorrect: number;
      unanswered: number;
      marksObtained: number;
      totalMarks: number;
      accuracyPercent: number;
    }>;
    topicBreakdown: Array<{
      topic: string;
      subjectSlug: string;
      total: number;
      correct: number;
      incorrect: number;
      accuracyPercent: number;
    }>;
  };
  test: {
    id: number;
    title: string;
    testType: string;
    instructions: string;
    durationMinutes: number;
    marksPerQuestion: number;
    negativeMarks: number;
    passingMarks: number;
    revealAnswersMode: string;
    multiSelectScoring: string;
  } | null;
  questions: ExamQuestion[];
}

interface AnalyticsData {
  hasData: boolean;
  period: string;
  summary: {
    testsCompleted: number;
    questionsPracticed: number;
    lessonsCompleted: number;
    overallAccuracy: number;
    correctTotal: number;
    incorrectTotal: number;
    avgTimePerQuestion: number;
  };
  subjectPerformance: Array<{ subjectSlug: string; correct: number; incorrect: number; total: number; accuracyPercent: number }>;
  weakTopics: Array<{ topic: string; subjectSlug: string; total: number; accuracyPercent: number }>;
  strongTopics: Array<{ topic: string; subjectSlug: string; total: number; accuracyPercent: number }>;
  trend: Array<{ date: string; accuracyPercent: number; scorePercent: number }>;
  recommendations: string[];
}

function formatTimer(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function ExamCentreView({ isSignedIn, initialTrackSlug, onSignIn, onNavigate }: ExamCentreViewProps) {
  const [subTab, setSubTab] = useState<'tests' | 'history' | 'analytics'>('tests');
  const [tests, setTests] = useState<MockTestItem[]>([]);
  const [attempts, setAttempts] = useState<AttemptSummary[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [analyticsPeriod, setAnalyticsPeriod] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [typeFilter, setTypeFilter] = useState('all');
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Active exam or result session
  const [session, setSession] = useState<AttemptSession | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const autoSubmitTriggered = useRef(false);

  const loadLobby = useCallback(async () => {
    const params = new URLSearchParams({ trackSlug: initialTrackSlug || 'all', testType: typeFilter });
    const res = await fetch(`/api/exams/tests?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setTests(data.tests ?? []);
    }
    if (isSignedIn) {
      const attRes = await authFetch('/api/exams/my-attempts');
      if (attRes.ok) {
        const data = await attRes.json();
        setAttempts(data.attempts ?? []);
      }
    }
  }, [initialTrackSlug, typeFilter, isSignedIn]);

  const loadAnalytics = useCallback(async () => {
    if (!isSignedIn) return;
    const res = await authFetch(`/api/exams/analytics?period=${analyticsPeriod}`);
    if (res.ok) {
      const data = await res.json();
      setAnalytics(data);
    }
  }, [isSignedIn, analyticsPeriod]);

  useEffect(() => {
    void loadLobby();
  }, [loadLobby]);

  useEffect(() => {
    if (subTab === 'analytics' && isSignedIn) {
      void loadAnalytics();
    }
  }, [subTab, isSignedIn, loadAnalytics]);

  const openAttempt = useCallback(async (attemptId: number) => {
    setErrorMsg(null);
    const res = await authFetch(`/api/exams/attempts/${attemptId}`);
    if (res.ok) {
      const data: AttemptSession = await res.json();
      setSession(data);
      setRemainingSec(data.remainingSeconds);
      setQIndex(0);
      autoSubmitTriggered.current = false;
    } else {
      const d = await res.json().catch(() => ({}));
      setErrorMsg(d.error || 'Could not load examination session.');
    }
  }, []);

  async function startTest(testId: number) {
    if (!isSignedIn) {
      onSignIn();
      return;
    }
    setErrorMsg(null);
    setNotice(null);
    const res = await authFetch(`/api/exams/tests/${testId}/start`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.attemptId) {
      await openAttempt(data.attemptId);
    } else {
      setErrorMsg(data.error || 'Could not start mock test.');
    }
  }

  const submitExam = useCallback(async (attemptId: number) => {
    setSubmitting(true);
    setShowSubmitConfirm(false);
    try {
      const res = await authFetch(`/api/exams/attempts/${attemptId}/submit`, { method: 'POST' });
      if (res.ok) {
        await openAttempt(attemptId);
        void loadLobby();
      } else {
        const d = await res.json().catch(() => ({}));
        setErrorMsg(d.error || 'Could not submit test.');
      }
    } finally {
      setSubmitting(false);
    }
  }, [openAttempt, loadLobby]);

  // Countdown synchronized strictly to server remainingSeconds
  useEffect(() => {
    if (!session || session.attempt.status !== 'in_progress') return;
    const timer = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          if (!autoSubmitTriggered.current) {
            autoSubmitTriggered.current = true;
            void submitExam(session.attempt.id);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session, submitExam]);

  async function autosave(
    question: ExamQuestion,
    nextSelected: string[],
    nextStatus: ExamQuestion['status'],
  ) {
    if (!session || session.attempt.status !== 'in_progress') return;
    setSaveState('saving');
    setSession((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        questions: prev.questions.map((q) =>
          q.id === question.id ? { ...q, selectedAnswer: nextSelected, status: nextStatus } : q
        ),
      };
    });
    const res = await authFetch(`/api/exams/attempts/${session.attempt.id}/answer`, {
      method: 'PUT',
      body: JSON.stringify({
        questionId: question.id,
        selectedAnswer: nextSelected,
        status: nextStatus,
      }),
    });
    if (res.ok) {
      const d = await res.json();
      setRemainingSec(d.remainingSeconds);
      setSaveState('saved');
    } else if (res.status === 409) {
      await openAttempt(session.attempt.id);
    } else {
      setSaveState('idle');
    }
  }

  function handleOptionClick(q: ExamQuestion, optId: string) {
    const nextSel =
      q.questionType === 'multiple_correct'
        ? q.selectedAnswer.includes(optId)
          ? q.selectedAnswer.filter((x) => x !== optId)
          : [...q.selectedAnswer, optId]
        : [optId];
    const nextStatus: ExamQuestion['status'] =
      nextSel.length > 0
        ? q.status === 'marked_for_review' || q.status === 'answered_marked_for_review'
          ? 'answered_marked_for_review'
          : 'answered'
        : 'not_answered';
    void autosave(q, nextSel, nextStatus);
  }

  function handleNavigateQuestion(nextIdx: number) {
    if (!session) return;
    setQIndex(nextIdx);
    const targetQ = session.questions[nextIdx];
    if (session.attempt.status === 'in_progress' && targetQ && targetQ.status === 'not_visited') {
      void autosave(targetQ, targetQ.selectedAnswer, 'not_answered');
    }
  }

  function toggleMarkReview(q: ExamQuestion) {
    const isMarked = q.status === 'marked_for_review' || q.status === 'answered_marked_for_review';
    const hasAns = q.selectedAnswer.length > 0;
    const nextStatus: ExamQuestion['status'] = isMarked
      ? hasAns
        ? 'answered'
        : 'not_answered'
      : hasAns
        ? 'answered_marked_for_review'
        : 'marked_for_review';
    void autosave(q, q.selectedAnswer, nextStatus);
  }

  const paletteCounts = useMemo(() => {
    const qs = session?.questions ?? [];
    return {
      answered: qs.filter((q) => q.status === 'answered').length,
      review: qs.filter((q) => q.status === 'marked_for_review').length,
      ansReview: qs.filter((q) => q.status === 'answered_marked_for_review').length,
      notAnswered: qs.filter((q) => q.status === 'not_answered').length,
      notVisited: qs.filter((q) => q.status === 'not_visited').length,
    };
  }, [session]);

  // ==================== DISTRACTION-FREE ACTIVE EXAM ROOM ====================
  if (session && session.attempt.status === 'in_progress') {
    const q = session.questions[qIndex];
    const isLowTime = remainingSec <= 120;
    return (
      <div className="min-h-screen bg-[#F3F0E8] pb-16">
        <div className="sticky top-16 z-30 border-b border-[#435344] bg-[#18251E] text-[#F3F0E8]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
            <div className="min-w-0">
              <p className="font-mono text-[10px] tracking-widest text-[#B69A61] uppercase">
                Live Examination · Server-Timed
              </p>
              <h1 className="truncate font-display text-lg font-medium">{session.test?.title}</h1>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-mono text-[11px] text-[#9CA59A]">
                {saveState === 'saving' ? 'Saving...' : saveState === 'saved' ? 'Autosaved' : ''}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-sm font-semibold tabular-nums ${
                  isLowTime
                    ? 'border-[#C96B64] bg-[#7A2323]/40 text-[#FFDAD7]'
                    : 'border-[#B69A61]/60 bg-[#1F3327] text-[#F3F0E8]'
                }`}
              >
                <Clock className="sb-icon h-4 w-4 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                {formatTimer(remainingSec)}
              </span>
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(true)}
                className="bg-[#B69A61] px-4 py-2 text-xs font-semibold text-[#171C19] hover:bg-[#C9AD72]"
              >
                Submit Test
              </button>
            </div>
          </div>
        </div>

        <div className="mx-auto grid max-w-6xl gap-6 px-6 pt-8 lg:grid-cols-12">
          {/* Question Workspace */}
          <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6 lg:col-span-8">
            {q && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE8DE] pb-3">
                  <p className="font-mono text-xs text-[#7C6A34]">
                    Question {qIndex + 1} of {session.questions.length} · +{q.marks} / -{q.negativeMarks}
                  </p>
                  <span className="font-mono text-[11px] text-[#6B6D61] uppercase">
                    {q.subjectSlug.replace(/-/g, ' ')} · {q.topic}
                  </span>
                </div>

                {q.passageText && (
                  <div className="mt-4 border border-[#DDD8CB] bg-[#FBF9F5] p-4 text-sm leading-relaxed text-[#3F4239]">
                    {q.passageText}
                  </div>
                )}

                <h2 className="mt-5 font-display text-2xl font-medium leading-snug text-[#171C19]">
                  {q.questionText}
                </h2>
                {q.questionType === 'multiple_correct' && (
                  <p className="mt-1 font-mono text-xs text-[#6B6D61]">Multiple answers allowed — select all that apply.</p>
                )}

                {q.questionType === 'fill_blank' ? (
                  <input
                    type="text"
                    value={q.selectedAnswer[0] ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      void autosave(q, val.trim() ? [val] : [], val.trim() ? 'answered' : 'not_answered');
                    }}
                    placeholder="Type your answer..."
                    className="mt-5 w-full max-w-md border border-[#D3CDBD] px-4 py-3 text-sm focus:border-[#18251E] focus:outline-none"
                  />
                ) : (
                  <div className="mt-5 space-y-2.5">
                    {q.options.map((opt) => {
                      const selected = q.selectedAnswer.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleOptionClick(q, opt.id)}
                          className={`flex w-full items-center gap-3 border px-4 py-3 text-left text-sm transition-colors ${
                            selected
                              ? 'border-[#B69A61] bg-[#18251E] text-[#F3F0E8]'
                              : 'border-[#D3CDBD] bg-[#FFFFFF] text-[#171C19] hover:border-[#74836A]'
                          }`}
                        >
                          <span className="font-mono text-xs font-semibold">{opt.id}.</span>
                          <span>{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECE8DE] pt-5">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => toggleMarkReview(q)}
                      className="inline-flex items-center gap-1.5 border border-[#B69A61] px-3 py-2 text-xs font-medium text-[#7C6A34] hover:bg-[#FBF6E8]"
                    >
                      <Flag className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      {q.status.includes('review') ? 'Unmark Review' : 'Mark for Review'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void autosave(q, [], 'not_answered')}
                      className="inline-flex items-center gap-1.5 border border-[#D3CDBD] px-3 py-2 text-xs font-medium text-[#54574D]"
                    >
                      <RotateCcw className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      Clear Response
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={qIndex === 0}
                      onClick={() => handleNavigateQuestion(qIndex - 1)}
                      className="inline-flex items-center gap-1 border border-[#D3CDBD] px-3 py-2 text-xs font-medium disabled:opacity-40"
                    >
                      <ArrowLeft className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={qIndex >= session.questions.length - 1}
                      onClick={() => handleNavigateQuestion(qIndex + 1)}
                      className="inline-flex items-center gap-1 bg-[#18251E] px-4 py-2 text-xs font-medium text-[#F3F0E8] disabled:opacity-40"
                    >
                      Next
                      <ArrowRight className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Question Status Palette */}
          <aside className="border border-[#DDD8CB] bg-[#FFFFFF] p-5 lg:col-span-4 h-fit">
            <h3 className="font-mono text-xs uppercase tracking-wider text-[#5C5E53]">Question Palette</h3>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {session.questions.map((item, idx) => {
                let cls = 'border-[#D3CDBD] bg-[#F3F0E8] text-[#54574D]';
                if (item.status === 'answered') cls = 'border-[#2A3B24] bg-[#2A3B24] text-[#F3F0E8]';
                else if (item.status === 'marked_for_review') cls = 'border-[#B69A61] bg-[#FBF6E8] text-[#7C6A34]';
                else if (item.status === 'answered_marked_for_review') cls = 'border-[#B69A61] bg-[#18251E] text-[#B69A61]';
                else if (item.status === 'not_answered') cls = 'border-[#7A2323]/60 bg-[#FBF2F2] text-[#7A2323]';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigateQuestion(idx)}
                    className={`h-9 border font-mono text-xs font-medium transition-colors ${cls} ${idx === qIndex ? 'ring-2 ring-[#B69A61]' : ''}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <dl className="mt-5 space-y-1.5 border-t border-[#ECE8DE] pt-4 text-xs text-[#4E5147] font-mono">
              <div className="flex justify-between"><dt>Answered</dt><dd>{paletteCounts.answered}</dd></div>
              <div className="flex justify-between"><dt>Marked for Review</dt><dd>{paletteCounts.review}</dd></div>
              <div className="flex justify-between"><dt>Answered &amp; Review</dt><dd>{paletteCounts.ansReview}</dd></div>
              <div className="flex justify-between"><dt>Not Answered</dt><dd>{paletteCounts.notAnswered}</dd></div>
              <div className="flex justify-between"><dt>Not Visited</dt><dd>{paletteCounts.notVisited}</dd></div>
            </dl>
          </aside>
        </div>

        {/* Submission Warning Modal */}
        {showSubmitConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141B11]/80 p-4">
            <div className="w-full max-w-md border border-[#DDD8CB] bg-[#FFFFFF] p-6">
              <h3 className="font-display text-2xl font-medium text-[#171C19]">Submit Examination?</h3>
              <p className="mt-2 text-sm text-[#54574D]">
                You have answered <strong>{paletteCounts.answered + paletteCounts.ansReview}</strong> of{' '}
                <strong>{session.questions.length}</strong> questions. Once submitted, answers are evaluated immediately on the server and cannot be changed.
              </p>
              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSubmitConfirm(false)}
                  className="border border-[#D3CDBD] px-4 py-2 text-xs font-medium text-[#3F4239]"
                >
                  Continue Exam
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void submitExam(session.attempt.id)}
                  className="bg-[#18251E] px-5 py-2 text-xs font-semibold text-[#F3F0E8]"
                >
                  {submitting ? 'Evaluating...' : 'Confirm & Submit'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== POST-SUBMISSION RESULT & ANSWER REVIEW ====================
  if (session && session.attempt.status !== 'in_progress') {
    const a = session.attempt;
    return (
      <div className="bg-[#F3F0E8] pb-20">
        <section className="border-b border-[#435344]/60 bg-[#18251E] text-[#F3F0E8]">
          <div className="mx-auto max-w-6xl px-6 py-12">
            <button
              type="button"
              onClick={() => setSession(null)}
              className="inline-flex items-center gap-1.5 text-xs text-[#D6C7A5] hover:underline"
            >
              <ArrowLeft className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              Back to Mock Tests
            </button>
            <p className="mt-4 font-mono text-xs tracking-[0.18em] text-[#B69A61] uppercase">
              Server-Evaluated Result · {a.status === 'auto_submitted' ? 'Auto-Submitted on Expiry' : 'Submitted'}
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold md:text-4xl">{session.test?.title}</h1>
            <p className="mt-2 font-mono text-sm text-[#D6D3C9]">
              Status: {a.isPassed ? 'PASSED' : 'NEEDS MORE PRACTICE'} · Passing threshold: {session.test?.passingMarks} marks
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-6xl space-y-8 px-6 pt-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ['Marks Obtained', `${a.obtainedMarks} / ${a.totalMarks}`],
              ['Accuracy', `${a.accuracyPercent}%`],
              ['Correct / Incorrect', `${a.correctCount} / ${a.incorrectCount}`],
              ['Unanswered', `${a.unansweredCount}`],
              ['Time Taken', formatTimer(a.timeTakenSeconds)],
            ].map(([label, val]) => (
              <div key={label} className="border border-[#DDD8CB] bg-[#FFFFFF] p-5">
                <p className="text-xs text-[#6B6D61]">{label}</p>
                <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#171C19]">{val}</p>
              </div>
            ))}
          </div>

          {a.subjectBreakdown.length > 0 && (
            <section className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
              <h2 className="font-display text-xl font-medium text-[#171C19]">Subject-Wise Breakdown</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#DDD8CB] bg-[#EFECE3] font-mono text-[#5C5E53]">
                    <tr>
                      <th className="px-4 py-2.5">Subject</th>
                      <th className="px-4 py-2.5 text-right">Correct</th>
                      <th className="px-4 py-2.5 text-right">Incorrect</th>
                      <th className="px-4 py-2.5 text-right">Marks</th>
                      <th className="px-4 py-2.5 text-right">Accuracy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE8DE]">
                    {a.subjectBreakdown.map((s) => (
                      <tr key={s.subjectSlug}>
                        <td className="px-4 py-2.5 font-medium capitalize text-[#171C19]">{s.subjectSlug.replace(/-/g, ' ')}</td>
                        <td className="px-4 py-2.5 text-right font-mono">{s.correct}</td>
                        <td className="px-4 py-2.5 text-right font-mono">{s.incorrect}</td>
                        <td className="px-4 py-2.5 text-right font-mono">{s.marksObtained} / {s.totalMarks}</td>
                        <td className="px-4 py-2.5 text-right font-mono">{s.accuracyPercent}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {session.canRevealAnswers ? (
            <section className="space-y-4">
              <h2 className="font-display text-2xl font-medium text-[#171C19]">Detailed Answer Review</h2>
              {session.questions.map((q, idx) => (
                <article key={q.id} className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                    <span className="text-[#7C6A34]">Q{idx + 1} · {q.topic}</span>
                    <span className={q.isCorrect ? 'text-[#2A3B24]' : q.selectedAnswer.length === 0 ? 'text-[#6B6D61]' : 'text-[#7A2323]'}>
                      {q.isCorrect ? 'Correct' : q.selectedAnswer.length === 0 ? 'Unanswered' : 'Incorrect'} ({q.marksAwarded ?? 0} marks)
                    </span>
                  </div>
                  <p className="mt-2 text-base font-medium text-[#171C19]">{q.questionText}</p>
                  <p className="mt-2 text-xs text-[#4E5147]">
                    Your Answer: <span className="font-mono">{q.selectedAnswer.length ? q.selectedAnswer.join(', ') : '—'}</span>
                    {' · '}
                    Correct Answer: <span className="font-mono text-[#2A3B24]">{q.correctAnswer?.join(', ')}</span>
                  </p>
                  {q.explanation && (
                    <p className="mt-2 border-l-2 border-[#B69A61] bg-[#FBF9F5] px-4 py-2.5 text-xs leading-relaxed text-[#3F4239]">
                      {q.explanation}
                    </p>
                  )}
                </article>
              ))}
            </section>
          ) : (
            <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6 text-sm text-[#54574D]">
              Answer key and explanations are restricted by this test&rsquo;s visibility setting ({session.test?.revealAnswersMode}).
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== EXAM LOBBY, HISTORY & ANALYTICS ====================
  return (
    <div className="bg-[#F3F0E8] pb-20">
      <section className="border-b border-[#435344]/60 bg-[#18251E] text-[#F3F0E8]">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="font-mono text-xs tracking-[0.18em] text-[#B69A61] uppercase">
            Online Examination Engine
          </p>
          <div className="mt-2 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h1 className="font-display text-4xl font-semibold tracking-wide md:text-5xl">
                MOCK TESTS &amp; PERFORMANCE ANALYTICS
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#D6D3C9]">
                Server-timed mock tests with configurable marking schemes, live autosave, refresh recovery, automatic evaluation, and real performance charts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('learning', { trackSlug: initialTrackSlug })}
              className="border border-[#B69A61]/70 px-4 py-2.5 text-xs font-semibold text-[#F3F0E8] hover:border-[#B69A61]"
            >
              Open Learning Centre
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6 pt-8">
        <div className="mb-8 flex flex-wrap gap-2 border-b border-[#DDD8CB] pb-4">
          {[
            { id: 'tests', label: 'Available Mock Tests', icon: Target },
            { id: 'history', label: 'My Attempt History', icon: Clock },
            { id: 'analytics', label: 'Performance Analytics', icon: BarChart3 },
          ].map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as typeof subTab)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors ${
                  active ? 'bg-[#18251E] text-[#F3F0E8]' : 'border border-[#DDD8CB] bg-[#FFFFFF] text-[#3F4239]'
                }`}
              >
                <Icon className={`sb-icon h-4 w-4 ${active ? 'text-[#B69A61]' : 'text-[#74836A]'}`} strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                {t.label}
              </button>
            );
          })}
        </div>

        {notice && <div className="mb-6 border border-[#2A3B24]/30 bg-[#EEF2EA] px-4 py-3 text-sm text-[#18251E]">{notice}</div>}
        {errorMsg && <div className="mb-6 border border-[#7A2323]/40 bg-[#FBF2F2] px-4 py-3 text-sm text-[#7A2323]">{errorMsg}</div>}

        {subTab === 'tests' && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {[
                ['all', 'All Types'],
                ['simulation', 'Simulations'],
                ['full_length', 'Full-Length'],
                ['subject_wise', 'Subject-Wise'],
                ['practice', 'Practice'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTypeFilter(id)}
                  className={`px-3 py-1.5 text-xs font-medium ${
                    typeFilter === id ? 'bg-[#2A3B24] text-[#F3F0E8]' : 'bg-[#EFECE3] text-[#3F4239]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {tests.map((test) => (
                <article key={test.id} className="sb-card flex flex-col justify-between border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#7C6A34] uppercase">
                      <span>{test.testType.replace(/_/g, ' ')}</span>
                      <span>{test.trackSlug === 'all' ? 'All Tracks' : test.trackSlug.replace(/-/g, ' ')}</span>
                    </div>
                    <h2 className="mt-2 font-display text-2xl font-medium text-[#171C19]">{test.title}</h2>
                    <p className="mt-2 text-xs leading-relaxed text-[#54574D]">{test.instructions}</p>
                    <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-[#ECE8DE] pt-3 font-mono text-[11px] text-[#4E5147]">
                      <div>Questions: {test.totalQuestions}</div>
                      <div>Duration: {test.durationMinutes} min</div>
                      <div>Marking: +{test.marksPerQuestion} / -{test.negativeMarks}</div>
                      <div>Pass Marks: {test.passingMarks} / {test.totalMarks}</div>
                    </dl>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[#ECE8DE] pt-4">
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#6B6D61]">
                      <ShieldCheck className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      Server-timed
                    </span>
                    <button
                      type="button"
                      onClick={() => void startTest(test.id)}
                      className="inline-flex items-center gap-1.5 bg-[#18251E] px-4 py-2 text-xs font-semibold text-[#F3F0E8] hover:bg-[#2A3B24]"
                    >
                      <Play className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      {isSignedIn ? 'Start Exam' : 'Sign In & Start'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {subTab === 'history' && (
          !isSignedIn ? (
            <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-12 text-center">
              <p className="text-sm text-[#54574D]">Sign in to review your past mock examination attempts.</p>
              <button type="button" onClick={onSignIn} className="mt-4 bg-[#18251E] px-5 py-2 text-xs font-semibold text-[#F3F0E8]">
                Sign In with Google
              </button>
            </div>
          ) : attempts.length === 0 ? (
            <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-12 text-center text-sm text-[#54574D]">
              You have not attempted any mock examinations yet.
            </div>
          ) : (
            <div className="overflow-x-auto border border-[#DDD8CB] bg-[#FFFFFF]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#DDD8CB] bg-[#EFECE3] font-mono text-[#5C5E53]">
                  <tr>
                    <th className="px-4 py-3">Examination</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Score</th>
                    <th className="px-4 py-3 text-right">Accuracy</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DE]">
                  {attempts.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#171C19]">{a.testTitle}</p>
                        <p className="font-mono text-[11px] text-[#6B6D61]">{new Date(a.startedAt).toLocaleString('en-IN')}</p>
                      </td>
                      <td className="px-4 py-3 font-mono uppercase text-[#54574D]">{a.status.replace(/_/g, ' ')}</td>
                      <td className="px-4 py-3 text-right font-mono">{a.status === 'in_progress' ? '—' : `${a.obtainedMarks} / ${a.totalMarks}`}</td>
                      <td className="px-4 py-3 text-right font-mono">{a.status === 'in_progress' ? '—' : `${a.accuracyPercent}%`}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void openAttempt(a.id)}
                          className="border border-[#18251E] px-3 py-1 text-[11px] font-medium text-[#18251E]"
                        >
                          {a.status === 'in_progress' ? 'Resume' : 'View Result'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {subTab === 'analytics' && (
          !isSignedIn ? (
            <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-12 text-center">
              <p className="text-sm text-[#54574D]">Sign in to view real performance analytics from your attempts.</p>
              <button type="button" onClick={onSignIn} className="mt-4 bg-[#18251E] px-5 py-2 text-xs font-semibold text-[#F3F0E8]">
                Sign In with Google
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex justify-end gap-2">
                {(['daily', 'weekly', 'monthly'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setAnalyticsPeriod(p)}
                    className={`px-3 py-1.5 text-xs font-medium capitalize ${
                      analyticsPeriod === p ? 'bg-[#18251E] text-[#F3F0E8]' : 'border border-[#DDD8CB] bg-[#FFFFFF] text-[#3F4239]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              {!analytics || !analytics.hasData ? (
                <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-12 text-center">
                  <BarChart3 className="sb-icon mx-auto h-10 w-10 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  <h2 className="mt-3 font-display text-2xl font-medium text-[#171C19]">No Performance Data Yet</h2>
                  <p className="mt-2 max-w-md mx-auto text-sm text-[#54574D]">
                    We never display fabricated charts. Complete lessons, practice questions, or take a mock test to unlock real analytics and topic recommendations.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    {[
                      ['Tests Completed', analytics.summary.testsCompleted],
                      ['Questions Practiced', analytics.summary.questionsPracticed],
                      ['Lessons Completed', analytics.summary.lessonsCompleted],
                      ['Overall Accuracy', `${analytics.summary.overallAccuracy}%`],
                      ['Avg Time / Q', `${analytics.summary.avgTimePerQuestion}s`],
                    ].map(([label, val]) => (
                      <div key={String(label)} className="border border-[#DDD8CB] bg-[#FFFFFF] p-5">
                        <p className="text-xs text-[#6B6D61]">{label}</p>
                        <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#171C19]">{val}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                      <h3 className="mb-4 flex items-center gap-2 font-display text-lg font-medium">
                        <BarChart3 className="sb-icon h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                        Subject Accuracy (%)
                      </h3>
                      <div className="h-64">
                        <Bar
                          data={{
                            labels: analytics.subjectPerformance.map((s) => s.subjectSlug.replace(/-/g, ' ')),
                            datasets: [
                              {
                                label: 'Accuracy %',
                                data: analytics.subjectPerformance.map((s) => s.accuracyPercent),
                                backgroundColor: '#2A3B24',
                              },
                            ],
                          }}
                          options={{ responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100 } } }}
                        />
                      </div>
                    </div>

                    <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                      <h3 className="mb-4 flex items-center gap-2 font-display text-lg font-medium">
                        <TrendingUp className="sb-icon h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                        Recent Mock Test Trend
                      </h3>
                      <div className="h-64">
                        {analytics.trend.length > 0 ? (
                          <Line
                            data={{
                              labels: analytics.trend.map((t) => t.date),
                              datasets: [
                                {
                                  label: 'Accuracy %',
                                  data: analytics.trend.map((t) => t.accuracyPercent),
                                  borderColor: '#B69A61',
                                  backgroundColor: 'rgba(182, 154, 97, 0.16)',
                                  fill: true,
                                  tension: 0.25,
                                },
                              ],
                            }}
                            options={{ responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100 } } }}
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-[#6B6D61]">
                            Complete a mock test to plot your accuracy trend.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                      <h3 className="flex items-center gap-2 font-display text-lg font-medium text-[#7A2323]">
                        <XCircle className="sb-icon h-5 w-5" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                        Weak Topics (&lt; 60% Accuracy)
                      </h3>
                      {analytics.weakTopics.length === 0 ? (
                        <p className="mt-3 text-xs text-[#6B6D61]">No weak topics flagged yet in this period.</p>
                      ) : (
                        <ul className="mt-3 space-y-2 text-xs">
                          {analytics.weakTopics.map((w) => (
                            <li key={`${w.subjectSlug}-${w.topic}`} className="flex justify-between border-b border-[#ECE8DE] pb-1.5">
                              <span className="font-medium text-[#171C19]">{w.topic}</span>
                              <span className="font-mono text-[#7A2323]">{w.accuracyPercent}% ({w.total} Q)</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                      <h3 className="flex items-center gap-2 font-display text-lg font-medium text-[#2A3B24]">
                        <CheckCircle2 className="sb-icon h-5 w-5" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                        Strong Topics (75%+ Accuracy)
                      </h3>
                      {analytics.strongTopics.length === 0 ? (
                        <p className="mt-3 text-xs text-[#6B6D61]">Keep practicing to build verified strong topics.</p>
                      ) : (
                        <ul className="mt-3 space-y-2 text-xs">
                          {analytics.strongTopics.map((s) => (
                            <li key={`${s.subjectSlug}-${s.topic}`} className="flex justify-between border-b border-[#ECE8DE] pb-1.5">
                              <span className="font-medium text-[#171C19]">{s.topic}</span>
                              <span className="font-mono text-[#2A3B24]">{s.accuracyPercent}% ({s.total} Q)</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
}
