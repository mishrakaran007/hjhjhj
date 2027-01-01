import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  HelpCircle,
  Play,
  RotateCcw,
  Target,
  XCircle,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { SB_ICON_STROKE } from './Icon.tsx';
import type { AppRoute } from '../types.ts';

interface LearningCentreViewProps {
  isSignedIn: boolean;
  initialTrackSlug?: string;
  initialTab?: 'lessons' | 'qbank';
  onSignIn: () => void;
  onNavigate: (route: AppRoute, opts?: { trackSlug?: string }) => void;
}

interface LmsTrack {
  slug: string;
  title: string;
  shortCode: string;
  tagline: string;
}

interface LmsSubject {
  id: number;
  slug: string;
  name: string;
  description: string;
}

interface LmsLesson {
  id: number;
  trackSlug: string;
  subjectSlug: string;
  chapterId: number | null;
  lessonNumber: number;
  title: string;
  description: string;
  objectives: string[];
  contentBody: string;
  notesText: string;
  difficulty: string;
  estimatedMinutes: number;
  videoUrl: string;
}

interface LessonProgressItem {
  lessonId: number;
  status: string;
  lastVisitedAt: string;
  completedAt: string | null;
}

interface SafeQuestion {
  id: number;
  questionType: 'single_mcq' | 'multiple_correct' | 'true_false' | 'fill_blank' | 'passage';
  questionText: string;
  passageText: string;
  options: Array<{ id: string; text: string }>;
  trackSlug: string;
  subjectSlug: string;
  topic: string;
  difficulty: string;
  marks: number;
  negativeMarks: number;
  sourceReference: string;
  isBookmarked: boolean;
  lastAttempt: { isCorrect: boolean; selectedAnswer: string[]; createdAt: string } | null;
}

interface QFeedback {
  isCorrect: boolean;
  isUnanswered: boolean;
  marksAwarded: number;
  correctAnswer: string[];
  explanation: string;
  sourceReference: string;
}

export function LearningCentreView({
  isSignedIn,
  initialTrackSlug,
  initialTab = 'lessons',
  onSignIn,
  onNavigate,
}: LearningCentreViewProps) {
  const [activeTab, setActiveTab] = useState<'lessons' | 'qbank'>(initialTab);
  const [trackSlug, setTrackSlug] = useState(initialTrackSlug || 'agniveer-gd');
  const [subjectSlug, setSubjectSlug] = useState('all');

  // LMS state
  const [tracks, setTracks] = useState<LmsTrack[]>([]);
  const [subjects, setSubjects] = useState<LmsSubject[]>([]);
  const [lessons, setLessons] = useState<LmsLesson[]>([]);
  const [progressList, setProgressList] = useState<LessonProgressItem[]>([]);
  const [lastVisitedLessonId, setLastVisitedLessonId] = useState<number | null>(null);
  const [bookmarkedLessonIds, setBookmarkedLessonIds] = useState<number[]>([]);
  const [activeLessonId, setActiveLessonId] = useState<number | null>(null);
  const [lmsLoading, setLmsLoading] = useState(true);
  const [lmsNotice, setLmsNotice] = useState<string | null>(null);

  // QBank state
  const [qbMode, setQbMode] = useState<'practice' | 'random' | 'weak' | 'incorrect' | 'bookmarked'>('practice');
  const [qbDifficulty, setQbDifficulty] = useState('all');
  const [questions, setQuestions] = useState<SafeQuestion[]>([]);
  const [weakTopics, setWeakTopics] = useState<Array<{ subjectSlug: string; topic: string; total: number; wrong: number }>>([]);
  const [qbLoading, setQbLoading] = useState(false);
  const [qbIndex, setQbIndex] = useState(0);
  const [selectedAns, setSelectedAns] = useState<string[]>([]);
  const [blankInput, setBlankInput] = useState('');
  const [feedback, setFeedback] = useState<QFeedback | null>(null);
  const [submittingAns, setSubmittingAns] = useState(false);

  const loadLmsOverview = useCallback(async (slug: string) => {
    setLmsLoading(true);
    try {
      const res = await fetch(`/api/lms/overview?trackSlug=${encodeURIComponent(slug)}`);
      if (res.ok) {
        const data = await res.json();
        setTracks(data.tracks ?? []);
        setSubjects(data.subjects ?? []);
        setLessons(data.lessons ?? []);
        setTrackSlug(data.selectedTrackSlug || slug);
      }
    } finally {
      setLmsLoading(false);
    }
  }, []);

  const loadLmsProgress = useCallback(async () => {
    if (!isSignedIn) return;
    const res = await authFetch('/api/lms/progress');
    if (res.ok) {
      const data = await res.json();
      setProgressList(data.progress ?? []);
      setLastVisitedLessonId(data.lastVisitedLessonId ?? null);
      setBookmarkedLessonIds(data.bookmarkedLessonIds ?? []);
    }
  }, [isSignedIn]);

  useEffect(() => {
    void loadLmsOverview(trackSlug);
  }, [trackSlug, loadLmsOverview]);

  useEffect(() => {
    void loadLmsProgress();
  }, [loadLmsProgress]);

  const loadQuestions = useCallback(async () => {
    if (!isSignedIn) return;
    setQbLoading(true);
    setFeedback(null);
    setSelectedAns([]);
    setBlankInput('');
    setQbIndex(0);
    try {
      const params = new URLSearchParams({
        trackSlug,
        subjectSlug,
        difficulty: qbDifficulty,
        mode: qbMode,
      });
      const res = await authFetch(`/api/qbank/questions?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setQuestions(data.questions ?? []);
        setWeakTopics(data.weakTopics ?? []);
      }
    } finally {
      setQbLoading(false);
    }
  }, [isSignedIn, trackSlug, subjectSlug, qbDifficulty, qbMode]);

  useEffect(() => {
    if (activeTab === 'qbank' && isSignedIn) {
      void loadQuestions();
    }
  }, [activeTab, isSignedIn, loadQuestions]);

  const progressMap = useMemo(
    () => new Map(progressList.map((p) => [p.lessonId, p])),
    [progressList]
  );

  const filteredLessons = useMemo(() => {
    if (subjectSlug === 'all') return lessons;
    return lessons.filter((l) => l.subjectSlug === subjectSlug);
  }, [lessons, subjectSlug]);

  const activeLesson = useMemo(
    () => filteredLessons.find((l) => l.id === activeLessonId) ?? lessons.find((l) => l.id === activeLessonId) ?? null,
    [filteredLessons, lessons, activeLessonId]
  );

  const activeLessonIdx = useMemo(
    () => (activeLesson ? filteredLessons.findIndex((l) => l.id === activeLesson.id) : -1),
    [filteredLessons, activeLesson]
  );

  const completedCount = useMemo(
    () => lessons.filter((l) => progressMap.get(l.id)?.status === 'completed').length,
    [lessons, progressMap]
  );

  const resumeLesson = useMemo(
    () => (lastVisitedLessonId ? lessons.find((l) => l.id === lastVisitedLessonId) ?? null : null),
    [lastVisitedLessonId, lessons]
  );

  async function openLesson(lesson: LmsLesson) {
    setActiveLessonId(lesson.id);
    setLmsNotice(null);
    if (isSignedIn) {
      await authFetch(`/api/lms/lessons/${lesson.id}/visit`, { method: 'POST' });
      void loadLmsProgress();
    }
  }

  async function toggleLessonComplete(lesson: LmsLesson) {
    if (!isSignedIn) {
      onSignIn();
      return;
    }
    const isCurrentlyDone = progressMap.get(lesson.id)?.status === 'completed';
    const res = await authFetch(`/api/lms/lessons/${lesson.id}/complete`, {
      method: 'POST',
      body: JSON.stringify({ completed: !isCurrentlyDone, timeSpentMinutes: lesson.estimatedMinutes }),
    });
    if (res.ok) {
      setLmsNotice(
        !isCurrentlyDone
          ? 'Lesson marked as completed and added to your study log.'
          : 'Lesson moved back to in-progress.'
      );
      await loadLmsProgress();
    }
  }

  async function toggleBookmark(itemType: 'lesson' | 'question', itemId: number) {
    if (!isSignedIn) {
      onSignIn();
      return;
    }
    const res = await authFetch('/api/bookmarks/toggle', {
      method: 'POST',
      body: JSON.stringify({ itemType, itemId }),
    });
    if (res.ok) {
      if (itemType === 'lesson') {
        void loadLmsProgress();
      } else {
        setQuestions((prev) =>
          prev.map((q) => (q.id === itemId ? { ...q, isBookmarked: !q.isBookmarked } : q))
        );
      }
    }
  }

  const currentQuestion = questions[qbIndex] ?? null;

  function toggleOption(optId: string) {
    if (!currentQuestion || feedback) return;
    if (currentQuestion.questionType === 'multiple_correct') {
      setSelectedAns((prev) =>
        prev.includes(optId) ? prev.filter((x) => x !== optId) : [...prev, optId]
      );
    } else {
      setSelectedAns([optId]);
    }
  }

  async function submitPracticeAnswer() {
    if (!currentQuestion || !isSignedIn) return;
    const answerPayload =
      currentQuestion.questionType === 'fill_blank'
        ? blankInput.trim()
          ? [blankInput.trim()]
          : []
        : selectedAns;
    if (answerPayload.length === 0) return;

    setSubmittingAns(true);
    try {
      const res = await authFetch(`/api/qbank/questions/${currentQuestion.id}/attempt`, {
        method: 'POST',
        body: JSON.stringify({
          selectedAnswer: answerPayload,
          mode: qbMode === 'weak' ? 'weak_topic' : qbMode === 'incorrect' ? 'review' : qbMode,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setFeedback(data);
        setQuestions((prev) =>
          prev.map((q) =>
            q.id === currentQuestion.id
              ? { ...q, lastAttempt: { isCorrect: data.isCorrect, selectedAnswer: answerPayload, createdAt: new Date().toISOString() } }
              : q
          )
        );
      }
    } finally {
      setSubmittingAns(false);
    }
  }

  function moveQuestion(nextIdx: number) {
    setQbIndex(nextIdx);
    setSelectedAns([]);
    setBlankInput('');
    setFeedback(null);
  }

  return (
    <div className="bg-[#F3F0E8] pb-20">
      {/* Masthead */}
      <section className="border-b border-[#435344]/60 bg-[#18251E] text-[#F3F0E8]">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="font-mono text-xs tracking-[0.18em] text-[#B69A61] uppercase">
            Structured Recruitment Preparation
          </p>
          <div className="mt-2 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h1 className="font-display text-4xl font-semibold tracking-wide md:text-5xl">
                LEARNING CENTRE &amp; QUESTION BANK
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#D6D3C9]">
                Follow your recruitment track hierarchy from subjects to structured lessons, then sharpen weak topics inside the verified multi-type question bank.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('exams', { trackSlug })}
              className="inline-flex items-center gap-2 bg-[#B69A61] px-5 py-3 text-sm font-semibold text-[#171C19] hover:bg-[#C9AD72] whitespace-nowrap shrink-0"
            >
              <Target className="sb-icon h-5 w-5" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              Open Mock Exam Centre
            </button>
          </div>

          {/* Track Switcher */}
          <div className="mt-8 flex flex-wrap gap-2 border-t border-[#435344]/60 pt-5">
            {tracks.map((t) => {
              const active = t.slug === trackSlug;
              return (
                <button
                  key={t.slug}
                  type="button"
                  onClick={() => {
                    setTrackSlug(t.slug);
                    setSubjectSlug('all');
                    setActiveLessonId(null);
                  }}
                  className={`px-3.5 py-2 text-xs font-medium transition-colors border whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#B69A61] bg-[#1F3327] text-[#F3F0E8]'
                      : 'border-[#435344]/60 text-[#C7CBC2] hover:border-[#B69A61]/60 hover:text-[#F3F0E8]'
                  }`}
                >
                  {t.title}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6 pt-8">
        {/* Main Mode Tabs */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#DDD8CB] pb-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('lessons')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'lessons'
                  ? 'bg-[#18251E] text-[#F3F0E8]'
                  : 'bg-[#FFFFFF] border border-[#DDD8CB] text-[#3F4239] hover:border-[#18251E]'
              }`}
            >
              <BookOpen className={`sb-icon h-4 w-4 ${activeTab === 'lessons' ? 'text-[#B69A61]' : 'text-[#74836A]'}`} strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              Structured Lessons ({lessons.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('qbank')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'qbank'
                  ? 'bg-[#18251E] text-[#F3F0E8]'
                  : 'bg-[#FFFFFF] border border-[#DDD8CB] text-[#3F4239] hover:border-[#18251E]'
              }`}
            >
              <HelpCircle className={`sb-icon h-4 w-4 ${activeTab === 'qbank' ? 'text-[#B69A61]' : 'text-[#74836A]'}`} strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              Smart Question Bank
            </button>
          </div>

          {isSignedIn && activeTab === 'lessons' && (
            <p className="font-mono text-xs text-[#54574D] tabular-nums">
              Completed: {completedCount} / {lessons.length} lessons
            </p>
          )}
        </div>

        {/* Subject Filter Strip */}
        <div className="mb-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSubjectSlug('all');
              setActiveLessonId(null);
            }}
            className={`px-3 py-1.5 text-xs font-medium transition-colors ${
              subjectSlug === 'all' ? 'bg-[#2A3B24] text-[#F3F0E8]' : 'bg-[#EFECE3] text-[#3F4239] hover:bg-[#E4E0D4]'
            }`}
          >
            All Track Subjects
          </button>
          {subjects.map((s) => (
            <button
              key={s.slug}
              type="button"
              onClick={() => {
                setSubjectSlug(s.slug);
                setActiveLessonId(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                subjectSlug === s.slug ? 'bg-[#2A3B24] text-[#F3F0E8]' : 'bg-[#EFECE3] text-[#3F4239] hover:bg-[#E4E0D4]'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>

        {lmsNotice && (
          <div className="mb-6 border border-[#2A3B24]/30 bg-[#EEF2EA] px-4 py-3 text-sm text-[#18251E]">
            {lmsNotice}
          </div>
        )}

        {/* ========== LESSONS TAB ========== */}
        {activeTab === 'lessons' && (
          <>
            {isSignedIn && resumeLesson && !activeLesson && (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border border-[#B69A61]/60 bg-[#FFFFFF] p-4">
                <div className="flex items-center gap-3 min-w-0">
                  <Play className="sb-icon h-5 w-5 shrink-0 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#7C6A34]">Resume Where You Stopped</p>
                    <p className="truncate text-sm font-medium text-[#171C19]">{resumeLesson.title}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void openLesson(resumeLesson)}
                  className="bg-[#18251E] px-4 py-2 text-xs font-medium text-[#F3F0E8] hover:bg-[#2A3B24]"
                >
                  Resume Lesson
                </button>
              </div>
            )}

            {lmsLoading ? (
              <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-12 text-center text-sm text-[#54574D]">
                Loading track lessons...
              </div>
            ) : activeLesson ? (
              <article className="border border-[#DDD8CB] bg-[#FFFFFF] p-6 md:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECE8DE] pb-4">
                  <button
                    type="button"
                    onClick={() => setActiveLessonId(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2A3B24] hover:underline"
                  >
                    <ArrowLeft className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    Back to Lessons
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleBookmark('lesson', activeLesson.id)}
                      className="inline-flex items-center gap-1.5 border border-[#D3CDBD] px-3 py-1.5 text-xs font-medium text-[#171C19] hover:border-[#18251E]"
                    >
                      {bookmarkedLessonIds.includes(activeLesson.id) ? (
                        <BookmarkCheck className="sb-icon h-4 w-4 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      ) : (
                        <Bookmark className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      )}
                      {bookmarkedLessonIds.includes(activeLesson.id) ? 'Saved' : 'Bookmark'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleLessonComplete(activeLesson)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold ${
                        progressMap.get(activeLesson.id)?.status === 'completed'
                          ? 'bg-[#EEF2EA] text-[#18251E] border border-[#2A3B24]/40'
                          : 'bg-[#18251E] text-[#F3F0E8] hover:bg-[#2A3B24]'
                      }`}
                    >
                      <CheckCircle2
                        className={`sb-icon h-4 w-4 ${progressMap.get(activeLesson.id)?.status === 'completed' ? 'text-[#B69A61]' : 'text-[#F3F0E8]'}`}
                        strokeWidth={SB_ICON_STROKE}
                        aria-hidden="true"
                      />
                      {progressMap.get(activeLesson.id)?.status === 'completed' ? 'Completed' : 'Mark as Completed'}
                    </button>
                  </div>
                </div>

                <header className="mt-6">
                  <p className="font-mono text-xs text-[#7C6A34]">
                    {activeLesson.subjectSlug.replace(/-/g, ' ').toUpperCase()} · Lesson {activeLesson.lessonNumber} · {activeLesson.difficulty} · {activeLesson.estimatedMinutes} min
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-semibold text-[#171C19]">
                    {activeLesson.title}
                  </h2>
                  <p className="mt-2 text-sm text-[#54574D]">{activeLesson.description}</p>
                </header>

                {activeLesson.objectives.length > 0 && (
                  <div className="mt-6 border border-[#DDD8CB] bg-[#FBF9F5] p-5">
                    <h3 className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#2A3B24]">
                      <ClipboardList className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      Learning Objectives
                    </h3>
                    <ul className="mt-3 space-y-1.5 text-sm text-[#3F4239]">
                      {activeLesson.objectives.map((obj, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="sb-icon mt-0.5 h-4 w-4 shrink-0 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-6 space-y-4 text-[15px] leading-[1.8] text-[#262921] whitespace-pre-line">
                  {activeLesson.contentBody}
                </div>

                {activeLesson.notesText && (
                  <div className="mt-8 border-l-2 border-[#B69A61] bg-[#FBF9F5] px-5 py-4">
                    <p className="font-mono text-xs uppercase tracking-wider text-[#7C6A34]">Quick Revision Note</p>
                    <p className="mt-1 text-sm text-[#3F4239]">{activeLesson.notesText}</p>
                  </div>
                )}

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#ECE8DE] pt-5">
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => onNavigate('library', { trackSlug })}
                      className="inline-flex items-center gap-1.5 border border-[#D3CDBD] px-3 py-1.5 text-xs font-medium text-[#171C19] hover:border-[#18251E]"
                    >
                      <FileText className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      Open Study PDFs
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSubjectSlug(activeLesson.subjectSlug);
                        setActiveTab('qbank');
                      }}
                      className="inline-flex items-center gap-1.5 border border-[#D3CDBD] px-3 py-1.5 text-xs font-medium text-[#171C19] hover:border-[#18251E]"
                    >
                      <HelpCircle className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      Practice Questions
                    </button>
                  </div>

                  <div className="flex gap-2">
                    {activeLessonIdx > 0 && (
                      <button
                        type="button"
                        onClick={() => void openLesson(filteredLessons[activeLessonIdx - 1])}
                        className="inline-flex items-center gap-1 border border-[#D3CDBD] px-3 py-1.5 text-xs font-medium text-[#171C19]"
                      >
                        <ArrowLeft className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                        Previous
                      </button>
                    )}
                    {activeLessonIdx >= 0 && activeLessonIdx < filteredLessons.length - 1 && (
                      <button
                        type="button"
                        onClick={() => void openLesson(filteredLessons[activeLessonIdx + 1])}
                        className="inline-flex items-center gap-1 bg-[#18251E] px-3.5 py-1.5 text-xs font-medium text-[#F3F0E8]"
                      >
                        Next Lesson
                        <ArrowRight className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ) : filteredLessons.length === 0 ? (
              <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-12 text-center">
                <BookOpen className="sb-icon mx-auto h-9 w-9 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-[#171C19]">No published lessons for this filter yet.</p>
                <p className="mt-1 text-xs text-[#6B6D61]">Choose another subject or recruitment track above.</p>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {filteredLessons.map((lesson) => {
                  const prog = progressMap.get(lesson.id);
                  const isDone = prog?.status === 'completed';
                  const isSaved = bookmarkedLessonIds.includes(lesson.id);
                  return (
                    <article
                      key={lesson.id}
                      className="sb-card flex flex-col justify-between border border-[#DDD8CB] bg-[#FFFFFF] p-6"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <p className="font-mono text-xs text-[#7C6A34]">
                            {lesson.subjectSlug.replace(/-/g, ' ')} · Lesson {lesson.lessonNumber}
                          </p>
                          <div className="flex items-center gap-2">
                            {isDone && (
                              <span className="font-mono text-[11px] text-[#2A3B24]">Completed</span>
                            )}
                            {isSaved && (
                              <BookmarkCheck className="sb-icon h-4 w-4 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                            )}
                          </div>
                        </div>
                        <h3 className="mt-2 font-display text-xl font-medium text-[#171C19]">{lesson.title}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-[#54574D]">{lesson.description}</p>
                      </div>
                      <div className="mt-5 flex items-center justify-between border-t border-[#ECE8DE] pt-4 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[#6B6D61]">
                          <Clock className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                          {lesson.estimatedMinutes} min · {lesson.difficulty}
                        </span>
                        <button
                          type="button"
                          onClick={() => void openLesson(lesson)}
                          className="inline-flex items-center gap-1.5 bg-[#18251E] px-3.5 py-2 font-medium text-[#F3F0E8] hover:bg-[#2A3B24]"
                        >
                          {prog ? 'Continue' : 'Open Lesson'}
                          <ArrowRight className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ========== QUESTION BANK TAB ========== */}
        {activeTab === 'qbank' && (
          <>
            {!isSignedIn ? (
              <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-12 text-center">
                <HelpCircle className="sb-icon mx-auto h-9 w-9 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                <h2 className="mt-3 font-display text-2xl font-medium text-[#171C19]">Sign in to practice questions</h2>
                <p className="mt-2 text-sm text-[#54574D]">
                  Your attempts, weak-topic recommendations, and bookmarks are tracked from your real practice history.
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="mt-5 bg-[#18251E] px-6 py-2.5 text-xs font-semibold text-[#F3F0E8]"
                >
                  Sign In with Google
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Smart Modes & Difficulty */}
                <div className="flex flex-wrap items-center justify-between gap-3 border border-[#DDD8CB] bg-[#FFFFFF] p-4">
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'practice', label: 'All Questions' },
                      { id: 'random', label: 'Random Mode' },
                      { id: 'weak', label: 'Weak Topics' },
                      { id: 'incorrect', label: 'Review Incorrect' },
                      { id: 'bookmarked', label: 'Bookmarked' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setQbMode(m.id as typeof qbMode)}
                        className={`px-3 py-1.5 text-xs font-medium ${
                          qbMode === m.id ? 'bg-[#18251E] text-[#F3F0E8]' : 'bg-[#EFECE3] text-[#3F4239] hover:bg-[#E4E0D4]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                  <select
                    aria-label="Filter difficulty"
                    value={qbDifficulty}
                    onChange={(e) => setQbDifficulty(e.target.value)}
                    className="border border-[#D3CDBD] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#171C19]"
                  >
                    <option value="all">All Difficulty</option>
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>

                {/* Weak Topic Recommendations (Strictly from real attempts!) */}
                {weakTopics.length > 0 && (
                  <div className="border-l-2 border-[#B69A61] bg-[#FFFFFF] p-4">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#7C6A34]">
                      Smart Weak-Topic Focus (From Your Real Attempts)
                    </p>
                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#3F4239]">
                      {weakTopics.map((wt) => (
                        <span key={`${wt.subjectSlug}-${wt.topic}`}>
                          <strong>{wt.topic}</strong> ({wt.wrong}/{wt.total} incorrect)
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {qbLoading ? (
                  <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-12 text-center text-sm text-[#54574D]">
                    Loading verified questions...
                  </div>
                ) : !currentQuestion ? (
                  <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-12 text-center">
                    <HelpCircle className="sb-icon mx-auto h-9 w-9 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    <p className="mt-3 text-sm font-medium text-[#171C19]">
                      No questions match this mode yet.
                    </p>
                    <p className="mt-1 text-xs text-[#6B6D61]">
                      {qbMode === 'weak' || qbMode === 'incorrect'
                        ? 'Answer a few practice questions first so real recommendations can be generated.'
                        : 'Try clearing a filter or switching to All Questions.'}
                    </p>
                  </div>
                ) : (
                  <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6 md:p-8">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECE8DE] pb-4">
                      <p className="font-mono text-xs text-[#7C6A34]">
                        Question {qbIndex + 1} of {questions.length} · {currentQuestion.topic} · {currentQuestion.difficulty} · +{currentQuestion.marks} / -{currentQuestion.negativeMarks}
                      </p>
                      <button
                        type="button"
                        onClick={() => void toggleBookmark('question', currentQuestion.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#54574D] hover:text-[#171C19]"
                      >
                        {currentQuestion.isBookmarked ? (
                          <BookmarkCheck className="sb-icon h-4 w-4 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                        ) : (
                          <Bookmark className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                        )}
                        {currentQuestion.isBookmarked ? 'Bookmarked' : 'Bookmark'}
                      </button>
                    </div>

                    {currentQuestion.passageText && (
                      <div className="mt-5 border border-[#DDD8CB] bg-[#FBF9F5] p-4 text-sm leading-relaxed text-[#3F4239]">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#7C6A34] mb-1">Reading Passage</p>
                        {currentQuestion.passageText}
                      </div>
                    )}

                    <h3 className="mt-5 font-display text-2xl font-medium leading-snug text-[#171C19]">
                      {currentQuestion.questionText}
                    </h3>
                    {currentQuestion.questionType === 'multiple_correct' && (
                      <p className="mt-1 font-mono text-xs text-[#6B6D61]">Select all correct options.</p>
                    )}

                    {currentQuestion.questionType === 'fill_blank' ? (
                      <input
                        type="text"
                        disabled={Boolean(feedback)}
                        value={blankInput}
                        onChange={(e) => setBlankInput(e.target.value)}
                        placeholder="Type your answer..."
                        className="mt-5 w-full max-w-md border border-[#D3CDBD] px-4 py-3 text-sm focus:border-[#18251E] focus:outline-none"
                      />
                    ) : (
                      <div className="mt-5 space-y-2.5">
                        {currentQuestion.options.map((opt) => {
                          const isSelected = selectedAns.includes(opt.id);
                          const isRight = feedback?.correctAnswer.map((c) => c.toUpperCase()).includes(opt.id.toUpperCase());
                          let rowCls = 'border-[#D3CDBD] bg-[#FFFFFF] text-[#171C19] hover:border-[#74836A]';
                          if (feedback) {
                            if (isRight) rowCls = 'border-[#2A3B24] bg-[#EEF2EA] text-[#18251E]';
                            else if (isSelected && !isRight) rowCls = 'border-[#7A2323] bg-[#FBF2F2] text-[#7A2323]';
                          } else if (isSelected) {
                            rowCls = 'border-[#B69A61] bg-[#18251E] text-[#F3F0E8]';
                          }
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={Boolean(feedback)}
                              onClick={() => toggleOption(opt.id)}
                              className={`flex w-full items-center gap-3 border px-4 py-3 text-left text-sm transition-colors ${rowCls}`}
                            >
                              <span className="font-mono text-xs font-semibold">{opt.id}.</span>
                              <span>{opt.text}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {feedback && (
                      <div className={`mt-6 border p-4 text-sm ${feedback.isCorrect ? 'border-[#2A3B24]/40 bg-[#EEF2EA]' : 'border-[#7A2323]/40 bg-[#FBF2F2]'}`}>
                        <p className="flex items-center gap-2 font-semibold">
                          {feedback.isCorrect ? (
                            <CheckCircle2 className="sb-icon h-5 w-5 text-[#2A3B24]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                          ) : (
                            <XCircle className="sb-icon h-5 w-5 text-[#7A2323]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                          )}
                          {feedback.isCorrect ? 'Correct Answer' : 'Incorrect Answer'} ({feedback.marksAwarded >= 0 ? `+${feedback.marksAwarded}` : feedback.marksAwarded} marks)
                        </p>
                        <p className="mt-1 font-mono text-xs text-[#3F4239]">
                          Verified Answer: {feedback.correctAnswer.join(', ')}
                        </p>
                        {feedback.explanation && <p className="mt-2 text-[#262921]">{feedback.explanation}</p>}
                        {feedback.sourceReference && (
                          <p className="mt-1.5 font-mono text-[11px] text-[#6B6D61]">Source: {feedback.sourceReference}</p>
                        )}
                      </div>
                    )}

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECE8DE] pt-5">
                      <div className="flex gap-2">
                        {!feedback ? (
                          <button
                            type="button"
                            disabled={submittingAns || (currentQuestion.questionType === 'fill_blank' ? !blankInput.trim() : selectedAns.length === 0)}
                            onClick={() => void submitPracticeAnswer()}
                            className="bg-[#18251E] px-5 py-2.5 text-xs font-semibold text-[#F3F0E8] hover:bg-[#2A3B24] disabled:opacity-50"
                          >
                            {submittingAns ? 'Evaluating...' : 'Check Answer'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setFeedback(null);
                              setSelectedAns([]);
                              setBlankInput('');
                            }}
                            className="inline-flex items-center gap-1.5 border border-[#D3CDBD] px-4 py-2 text-xs font-medium text-[#171C19]"
                          >
                            <RotateCcw className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                            Retry Question
                          </button>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={qbIndex === 0}
                          onClick={() => moveQuestion(qbIndex - 1)}
                          className="inline-flex items-center gap-1 border border-[#D3CDBD] px-3 py-2 text-xs font-medium disabled:opacity-40"
                        >
                          <ArrowLeft className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                          Previous
                        </button>
                        <button
                          type="button"
                          disabled={qbIndex >= questions.length - 1}
                          onClick={() => moveQuestion(qbIndex + 1)}
                          className="inline-flex items-center gap-1 bg-[#2A3B24] px-3.5 py-2 text-xs font-medium text-[#F3F0E8] disabled:opacity-40"
                        >
                          Next
                          <ArrowRight className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
