import { Router } from 'express';
import { and, asc, desc, eq, inArray, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.ts';
import {
  auditLogs,
  bookmarks,
  lessonProgress,
  lmsLessons,
  mockTestAnswers,
  mockTestAttempts,
  mockTestQuestions,
  mockTests,
  questionAttempts,
  questionBank,
  recruitmentTracks,
  studentActivityHistory,
  studyLogs,
  studyMaterials,
  subjects,
  syllabusChapters,
  trackSubjects,
  youtubeVideos,
} from '../db/schema.ts';
import { requireAdmin, requireAuth, type AuthRequest } from '../middleware/auth.ts';
import { ensureLmsSeeded, normalizeQuestionFingerprint } from '../db/seed-lms.ts';

const router = Router();

function safePositiveInt(raw: unknown): number | null {
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}

function isValidHttpUrl(value: string): boolean {
  if (!value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function normalizeAnswerList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw
        .map((v) => String(v ?? '').trim())
        .filter(Boolean)
    )
  );
}

function evaluateAnswer(
  question: typeof questionBank.$inferSelect,
  selectedRaw: string[],
  marks: number,
  negativeMarks: number,
  multiSelectScoring: 'exact' | 'partial' = 'exact',
): { isCorrect: boolean; isUnanswered: boolean; marksAwarded: number } {
  const selected = normalizeAnswerList(selectedRaw);
  if (selected.length === 0) {
    return { isCorrect: false, isUnanswered: true, marksAwarded: 0 };
  }

  const correct = normalizeAnswerList(question.correctAnswerJson);

  if (question.questionType === 'fill_blank') {
    const given = selected[0].toLowerCase().replace(/\s+/g, ' ').trim();
    const matched = correct.some((c) => c.toLowerCase().replace(/\s+/g, ' ').trim() === given);
    return {
      isCorrect: matched,
      isUnanswered: false,
      marksAwarded: matched ? marks : -Math.abs(negativeMarks),
    };
  }

  if (question.questionType === 'multiple_correct') {
    const correctSet = new Set(correct.map((c) => c.toUpperCase()));
    const selSet = new Set(selected.map((s) => s.toUpperCase()));
    const exactMatch =
      selSet.size === correctSet.size && [...selSet].every((v) => correctSet.has(v));
    if (exactMatch) {
      return { isCorrect: true, isUnanswered: false, marksAwarded: marks };
    }
    if (multiSelectScoring === 'partial' && correctSet.size > 0) {
      const hasWrong = [...selSet].some((v) => !correctSet.has(v));
      if (!hasWrong && selSet.size > 0) {
        const partial = Number(((selSet.size / correctSet.size) * marks).toFixed(2));
        return { isCorrect: false, isUnanswered: false, marksAwarded: partial };
      }
    }
    return {
      isCorrect: false,
      isUnanswered: false,
      marksAwarded: -Math.abs(negativeMarks),
    };
  }

  // single_mcq, true_false, passage
  const isCorrect =
    correct.length > 0 && selected[0].toUpperCase() === correct[0].toUpperCase();
  return {
    isCorrect,
    isUnanswered: false,
    marksAwarded: isCorrect ? marks : -Math.abs(negativeMarks),
  };
}

async function logStudentActivity(userId: number, eventType: string, title: string, detail: string) {
  try {
    await db.insert(studentActivityHistory).values({ userId, eventType, title, detail });
  } catch {
    // Non-blocking audit history
  }
}

async function logAdminAudit(actor: AuthRequest['dbUser'], action: string, target: string, detail: string) {
  try {
    await db.insert(auditLogs).values({
      actorId: actor?.id ?? null,
      actorEmail: actor?.email ?? '',
      action,
      target,
      detail,
    });
  } catch {
    // Non-blocking
  }
}

/**
 * Evaluates and finalizes a mock test attempt atomically.
 * Safe against concurrent tabs / double submissions.
 */
async function finalizeAttempt(
  attemptId: number,
  userId: number,
  reasonStatus: 'submitted' | 'auto_submitted',
) {
  const existingRows = await db
    .select()
    .from(mockTestAttempts)
    .where(and(eq(mockTestAttempts.id, attemptId), eq(mockTestAttempts.userId, userId)))
    .limit(1);
  const attempt = existingRows[0];
  if (!attempt) return null;
  if (attempt.status !== 'in_progress') {
    return attempt;
  }

  const testRows = await db.select().from(mockTests).where(eq(mockTests.id, attempt.testId)).limit(1);
  const test = testRows[0];
  if (!test) return null;

  const qIds = attempt.questionOrderJson ?? [];
  const questions =
    qIds.length > 0
      ? await db.select().from(questionBank).where(inArray(questionBank.id, qIds))
      : [];
  const qMap = new Map(questions.map((q) => [q.id, q]));

  const mappings = await db
    .select()
    .from(mockTestQuestions)
    .where(eq(mockTestQuestions.testId, test.id));
  const mapOverride = new Map(mappings.map((m) => [m.questionId, m]));

  const answerRows = await db
    .select()
    .from(mockTestAnswers)
    .where(eq(mockTestAnswers.attemptId, attempt.id));
  const ansMap = new Map(answerRows.map((a) => [a.questionId, a]));

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let totalMarks = 0;
  let obtainedMarks = 0;

  const subjAgg = new Map<string, {
    subjectSlug: string;
    total: number;
    correct: number;
    incorrect: number;
    unanswered: number;
    marksObtained: number;
    totalMarks: number;
  }>();
  const topicAgg = new Map<string, {
    topic: string;
    subjectSlug: string;
    total: number;
    correct: number;
    incorrect: number;
  }>();

  const answerUpdates: Array<{ id: number; isCorrect: boolean; marksAwarded: number }> = [];

  for (const qId of qIds) {
    const q = qMap.get(qId);
    if (!q) continue;
    const ov = mapOverride.get(qId);
    const marks = ov?.marksOverride ?? test.marksPerQuestion;
    const negMarks = ov?.negativeMarksOverride ?? test.negativeMarks;
    totalMarks += marks;

    const ans = ansMap.get(qId);
    const selected = ans?.selectedAnswerJson ?? [];
    const res = evaluateAnswer(
      q,
      selected,
      marks,
      negMarks,
      test.multiSelectScoring === 'partial' ? 'partial' : 'exact',
    );

    obtainedMarks += res.marksAwarded;
    if (res.isUnanswered) unansweredCount += 1;
    else if (res.isCorrect) correctCount += 1;
    else incorrectCount += 1;

    if (ans) {
      answerUpdates.push({
        id: ans.id,
        isCorrect: res.isCorrect,
        marksAwarded: Number(res.marksAwarded.toFixed(2)),
      });
    }

    const sEntry = subjAgg.get(q.subjectSlug) ?? {
      subjectSlug: q.subjectSlug,
      total: 0,
      correct: 0,
      incorrect: 0,
      unanswered: 0,
      marksObtained: 0,
      totalMarks: 0,
    };
    sEntry.total += 1;
    sEntry.totalMarks += marks;
    sEntry.marksObtained += res.marksAwarded;
    if (res.isUnanswered) sEntry.unanswered += 1;
    else if (res.isCorrect) sEntry.correct += 1;
    else sEntry.incorrect += 1;
    subjAgg.set(q.subjectSlug, sEntry);

    const tKey = `${q.subjectSlug}::${q.topic}`;
    const tEntry = topicAgg.get(tKey) ?? {
      topic: q.topic,
      subjectSlug: q.subjectSlug,
      total: 0,
      correct: 0,
      incorrect: 0,
    };
    tEntry.total += 1;
    if (res.isCorrect) tEntry.correct += 1;
    else if (!res.isUnanswered) tEntry.incorrect += 1;
    topicAgg.set(tKey, tEntry);
  }

  const now = new Date();
  const cappedEnd = now.getTime() > attempt.expiresAt.getTime() ? attempt.expiresAt.getTime() : now.getTime();
  const timeTakenSeconds = Math.max(1, Math.round((cappedEnd - attempt.startedAt.getTime()) / 1000));
  const attemptedCount = correctCount + incorrectCount;
  const accuracyPercent = attemptedCount > 0 ? Number(((correctCount / attemptedCount) * 100).toFixed(1)) : 0;
  const finalObtained = Number(obtainedMarks.toFixed(2));
  const finalTotal = Number(totalMarks.toFixed(2));
  const isPassed = finalObtained >= test.passingMarks;

  const subjectBreakdown = [...subjAgg.values()].map((s) => ({
    ...s,
    marksObtained: Number(s.marksObtained.toFixed(2)),
    totalMarks: Number(s.totalMarks.toFixed(2)),
    accuracyPercent:
      s.correct + s.incorrect > 0 ? Number(((s.correct / (s.correct + s.incorrect)) * 100).toFixed(1)) : 0,
  }));

  const topicBreakdown = [...topicAgg.values()].map((t) => ({
    ...t,
    accuracyPercent:
      t.correct + t.incorrect > 0 ? Number(((t.correct / (t.correct + t.incorrect)) * 100).toFixed(1)) : 0,
  }));

  // Atomic conditional update — prevents double submission across concurrent tabs
  const updatedRows = await db
    .update(mockTestAttempts)
    .set({
      status: reasonStatus,
      submittedAt: now,
      totalQuestions: qIds.length,
      correctCount,
      incorrectCount,
      unansweredCount,
      totalMarks: finalTotal,
      obtainedMarks: finalObtained,
      accuracyPercent,
      timeTakenSeconds,
      isPassed,
      subjectBreakdownJson: subjectBreakdown,
      topicBreakdownJson: topicBreakdown,
    })
    .where(and(eq(mockTestAttempts.id, attemptId), eq(mockTestAttempts.status, 'in_progress')))
    .returning();

  if (updatedRows.length === 0) {
    // Another request already finalized it — return saved snapshot
    const [already] = await db
      .select()
      .from(mockTestAttempts)
      .where(eq(mockTestAttempts.id, attemptId))
      .limit(1);
    return already ?? attempt;
  }

  for (const upd of answerUpdates) {
    await db
      .update(mockTestAnswers)
      .set({ isCorrect: upd.isCorrect, marksAwarded: upd.marksAwarded, updatedAt: now })
      .where(eq(mockTestAnswers.id, upd.id));
  }

  // Record in study_logs so existing Progress Report reflects mock test score seamlessly
  const scorePercent = finalTotal > 0 ? Math.max(0, Math.round((finalObtained / finalTotal) * 100)) : 0;
  await db.insert(studyLogs).values({
    userId,
    logDate: now.toISOString().slice(0, 10),
    subjectSlug: test.subjectSlug || 'general-knowledge',
    chapterTitle: test.title,
    minutesStudied: Math.max(1, Math.round(timeTakenSeconds / 60)),
    activityType: 'mock_test',
    mockScorePercent: scorePercent,
    notes: `${reasonStatus === 'auto_submitted' ? 'Auto-submitted on timer expiry' : 'Submitted'} · ${finalObtained}/${finalTotal} marks`,
  });

  await logStudentActivity(
    userId,
    'mock_test_completed',
    `Completed ${test.title}`,
    `Scored ${finalObtained}/${finalTotal} (${accuracyPercent}% accuracy)`,
  );

  return updatedRows[0];
}

// ==================== 1. LEARNING CENTRE (PUBLIC + STUDENT) ====================

router.get('/lms/overview', async (req: AuthRequest, res) => {
  try {
    await ensureLmsSeeded();
    const trackSlug = String(req.query.trackSlug ?? '').trim();

    const [allTracks, allSubjects, mappings, chapters, lessons, materials, videos] = await Promise.all([
      db.select().from(recruitmentTracks).where(eq(recruitmentTracks.isPublished, true)).orderBy(asc(recruitmentTracks.sortOrder)),
      db.select().from(subjects).orderBy(asc(subjects.sortOrder)),
      db.select().from(trackSubjects).where(eq(trackSubjects.isActive, true)).orderBy(asc(trackSubjects.sortOrder)),
      db.select().from(syllabusChapters).orderBy(asc(syllabusChapters.chapterNumber)),
      db.select().from(lmsLessons).where(eq(lmsLessons.isPublished, true)).orderBy(asc(lmsLessons.sortOrder), asc(lmsLessons.lessonNumber)),
      db.select({ id: studyMaterials.id, title: studyMaterials.title, fileName: studyMaterials.fileName, trackSlug: studyMaterials.trackSlug, subjectSlug: studyMaterials.subjectSlug }).from(studyMaterials).where(eq(studyMaterials.isPublished, true)),
      db.select({ id: youtubeVideos.id, title: youtubeVideos.title, youtubeUrl: youtubeVideos.youtubeUrl, embedId: youtubeVideos.embedId, durationLabel: youtubeVideos.durationLabel }).from(youtubeVideos).where(eq(youtubeVideos.isPublished, true)),
    ]);

    const selectedTrack = trackSlug || allTracks[0]?.slug || 'agniveer-gd';
    const mappedSubjectSlugs = mappings.filter((m) => m.trackSlug === selectedTrack).map((m) => m.subjectSlug);
    const activeSubjects =
      mappedSubjectSlugs.length > 0
        ? mappedSubjectSlugs
            .map((slug) => allSubjects.find((s) => s.slug === slug))
            .filter((s): s is NonNullable<typeof s> => Boolean(s))
        : allSubjects;

    const trackChapters = chapters.filter((c) => c.trackSlug === selectedTrack);
    const trackLessons = lessons.filter((l) => l.trackSlug === selectedTrack || l.trackSlug === 'all');

    res.json({
      selectedTrackSlug: selectedTrack,
      tracks: allTracks.map((t) => ({ slug: t.slug, title: t.title, shortCode: t.shortCode, tagline: t.tagline })),
      subjects: activeSubjects,
      allSubjects,
      chapters: trackChapters,
      lessons: trackLessons,
      materials,
      videos,
    });
  } catch (error) {
    console.error('LMS overview error:', error);
    res.status(500).json({ error: 'Could not load Learning Centre.' });
  }
});

router.get('/lms/progress', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureLmsSeeded();
    const userId = req.dbUser!.id;
    const [progressRows, bookmarkRows] = await Promise.all([
      db.select().from(lessonProgress).where(eq(lessonProgress.userId, userId)).orderBy(desc(lessonProgress.lastVisitedAt)),
      db.select().from(bookmarks).where(eq(bookmarks.userId, userId)),
    ]);

    res.json({
      progress: progressRows,
      lastVisitedLessonId: progressRows[0]?.lessonId ?? null,
      bookmarkedLessonIds: bookmarkRows.filter((b) => b.itemType === 'lesson').map((b) => b.itemId),
      bookmarkedQuestionIds: bookmarkRows.filter((b) => b.itemType === 'question').map((b) => b.itemId),
    });
  } catch (error) {
    console.error('LMS progress error:', error);
    res.status(500).json({ error: 'Could not load learning progress.' });
  }
});

// Visiting a lesson records 'visited' and lastVisitedAt — NEVER marks completed automatically!
router.post('/lms/lessons/:id/visit', requireAuth, async (req: AuthRequest, res) => {
  try {
    const lessonId = safePositiveInt(req.params.id);
    if (!lessonId) {
      res.status(400).json({ error: 'Invalid lesson ID.' });
      return;
    }
    const [lesson] = await db.select().from(lmsLessons).where(eq(lmsLessons.id, lessonId)).limit(1);
    if (!lesson || !lesson.isPublished) {
      res.status(404).json({ error: 'Lesson not found.' });
      return;
    }
    const userId = req.dbUser!.id;
    const now = new Date();
    const [existing] = await db
      .select()
      .from(lessonProgress)
      .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.lessonId, lessonId)))
      .limit(1);

    if (existing) {
      const [updated] = await db
        .update(lessonProgress)
        .set({ lastVisitedAt: now })
        .where(eq(lessonProgress.id, existing.id))
        .returning();
      res.json({ progress: updated });
      return;
    }

    const [created] = await db
      .insert(lessonProgress)
      .values({ userId, lessonId, status: 'visited', lastVisitedAt: now })
      .returning();
    res.json({ progress: created });
  } catch (error) {
    console.error('Lesson visit error:', error);
    res.status(500).json({ error: 'Could not record lesson visit.' });
  }
});

// Explicit user confirmation to complete or un-complete a lesson
router.post('/lms/lessons/:id/complete', requireAuth, async (req: AuthRequest, res) => {
  try {
    const lessonId = safePositiveInt(req.params.id);
    if (!lessonId) {
      res.status(400).json({ error: 'Invalid lesson ID.' });
      return;
    }
    const schema = z.object({
      completed: z.boolean().default(true),
      timeSpentMinutes: z.number().int().min(0).max(600).optional(),
    });
    const parsed = schema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid completion payload.' });
      return;
    }

    const [lesson] = await db.select().from(lmsLessons).where(eq(lmsLessons.id, lessonId)).limit(1);
    if (!lesson || !lesson.isPublished) {
      res.status(404).json({ error: 'Lesson not found.' });
      return;
    }

    const userId = req.dbUser!.id;
    const now = new Date();
    const nextStatus = parsed.data.completed ? 'completed' : 'visited';
    const [existing] = await db
      .select()
      .from(lessonProgress)
      .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.lessonId, lessonId)))
      .limit(1);

    let saved;
    if (existing) {
      [saved] = await db
        .update(lessonProgress)
        .set({
          status: nextStatus,
          completedAt: parsed.data.completed ? now : null,
          lastVisitedAt: now,
          timeSpentMinutes: parsed.data.timeSpentMinutes ?? existing.timeSpentMinutes,
        })
        .where(eq(lessonProgress.id, existing.id))
        .returning();
    } else {
      [saved] = await db
        .insert(lessonProgress)
        .values({
          userId,
          lessonId,
          status: nextStatus,
          completedAt: parsed.data.completed ? now : null,
          lastVisitedAt: now,
          timeSpentMinutes: parsed.data.timeSpentMinutes ?? lesson.estimatedMinutes,
        })
        .returning();
    }

    if (parsed.data.completed) {
      await db.insert(studyLogs).values({
        userId,
        logDate: now.toISOString().slice(0, 10),
        subjectSlug: lesson.subjectSlug,
        chapterTitle: lesson.title,
        minutesStudied: parsed.data.timeSpentMinutes ?? lesson.estimatedMinutes,
        activityType: 'study',
        notes: 'Completed LMS lesson',
      });
      await logStudentActivity(userId, 'lesson_completed', `Completed Lesson: ${lesson.title}`, lesson.subjectSlug);
    }

    res.json({ progress: saved });
  } catch (error) {
    console.error('Lesson complete error:', error);
    res.status(500).json({ error: 'Could not update lesson completion.' });
  }
});

// ==================== 2. SMART QUESTION BANK ====================

router.get('/qbank/questions', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureLmsSeeded();
    const userId = req.dbUser!.id;
    const trackSlug = String(req.query.trackSlug ?? 'all').trim();
    const subjectSlug = String(req.query.subjectSlug ?? 'all').trim();
    const difficulty = String(req.query.difficulty ?? 'all').trim();
    const mode = String(req.query.mode ?? 'practice').trim(); // 'practice' | 'random' | 'incorrect' | 'bookmarked' | 'weak'

    const conditions = [eq(questionBank.isPublished, true)];
    if (trackSlug !== 'all' && trackSlug !== '') {
      conditions.push(or(eq(questionBank.trackSlug, trackSlug), eq(questionBank.trackSlug, 'all'))!);
    }
    if (subjectSlug !== 'all' && subjectSlug !== '') {
      conditions.push(eq(questionBank.subjectSlug, subjectSlug));
    }
    if (difficulty !== 'all' && difficulty !== '') {
      conditions.push(eq(questionBank.difficulty, difficulty));
    }

    let pool = await db
      .select()
      .from(questionBank)
      .where(and(...conditions))
      .orderBy(asc(questionBank.id));

    const [attempts, userBookmarks] = await Promise.all([
      db.select().from(questionAttempts).where(eq(questionAttempts.userId, userId)).orderBy(desc(questionAttempts.createdAt)),
      db.select().from(bookmarks).where(and(eq(bookmarks.userId, userId), eq(bookmarks.itemType, 'question'))),
    ]);

    const bookmarkedSet = new Set(userBookmarks.map((b) => b.itemId));
    const latestAttemptMap = new Map<number, typeof questionAttempts.$inferSelect>();
    const topicStats = new Map<string, { subjectSlug: string; topic: string; total: number; wrong: number }>();

    for (const a of attempts) {
      if (!latestAttemptMap.has(a.questionId)) {
        latestAttemptMap.set(a.questionId, a);
      }
    }

    const allQRows = await db.select().from(questionBank).where(eq(questionBank.isPublished, true));
    const qLookup = new Map(allQRows.map((q) => [q.id, q]));
    for (const a of attempts) {
      const q = qLookup.get(a.questionId);
      if (!q) continue;
      const key = `${q.subjectSlug}::${q.topic}`;
      const st = topicStats.get(key) ?? { subjectSlug: q.subjectSlug, topic: q.topic, total: 0, wrong: 0 };
      st.total += 1;
      if (!a.isCorrect) st.wrong += 1;
      topicStats.set(key, st);
    }

    const weakTopics = [...topicStats.values()]
      .filter((t) => t.total >= 1 && t.wrong / t.total >= 0.4)
      .sort((a, b) => b.wrong / b.total - a.wrong / a.total);

    if (mode === 'incorrect') {
      pool = pool.filter((q) => {
        const last = latestAttemptMap.get(q.id);
        return last && !last.isCorrect;
      });
    } else if (mode === 'bookmarked') {
      pool = pool.filter((q) => bookmarkedSet.has(q.id));
    } else if (mode === 'weak') {
      if (weakTopics.length > 0) {
        const weakSet = new Set(weakTopics.map((w) => `${w.subjectSlug}::${w.topic}`));
        pool = pool.filter((q) => weakSet.has(`${q.subjectSlug}::${q.topic}`));
      } else {
        pool = [];
      }
    } else if (mode === 'random') {
      pool = shuffle(pool);
    }

    // Never leak correct answers before the student answers in practice mode!
    const safeQuestions = pool.map((q) => {
      const last = latestAttemptMap.get(q.id);
      return {
        id: q.id,
        questionType: q.questionType,
        questionText: q.questionText,
        passageText: q.passageText,
        options: q.optionsJson,
        trackSlug: q.trackSlug,
        subjectSlug: q.subjectSlug,
        chapterId: q.chapterId,
        topic: q.topic,
        difficulty: q.difficulty,
        language: q.language,
        marks: q.marks,
        negativeMarks: q.negativeMarks,
        sourceReference: q.sourceReference,
        isBookmarked: bookmarkedSet.has(q.id),
        lastAttempt: last
          ? { isCorrect: last.isCorrect, selectedAnswer: last.selectedAnswerJson, createdAt: last.createdAt }
          : null,
      };
    });

    res.json({
      questions: safeQuestions,
      weakTopics: weakTopics.slice(0, 5),
      totalAttempted: attempts.length,
    });
  } catch (error) {
    console.error('QBank fetch error:', error);
    res.status(500).json({ error: 'Could not load question bank.' });
  }
});

router.post('/qbank/questions/:id/attempt', requireAuth, async (req: AuthRequest, res) => {
  try {
    const questionId = safePositiveInt(req.params.id);
    if (!questionId) {
      res.status(400).json({ error: 'Invalid question ID.' });
      return;
    }
    const schema = z.object({
      selectedAnswer: z.array(z.string()).max(10),
      timeTakenSeconds: z.number().int().min(0).max(3600).optional(),
      mode: z.enum(['practice', 'random', 'weak_topic', 'review']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid answer payload.' });
      return;
    }

    const [question] = await db
      .select()
      .from(questionBank)
      .where(and(eq(questionBank.id, questionId), eq(questionBank.isPublished, true)))
      .limit(1);
    if (!question) {
      res.status(404).json({ error: 'Question not found.' });
      return;
    }

    const evalResult = evaluateAnswer(
      question,
      parsed.data.selectedAnswer,
      question.marks,
      question.negativeMarks,
      'exact',
    );

    const userId = req.dbUser!.id;
    const [attempt] = await db
      .insert(questionAttempts)
      .values({
        userId,
        questionId: question.id,
        selectedAnswerJson: normalizeAnswerList(parsed.data.selectedAnswer),
        isCorrect: evalResult.isCorrect,
        marksAwarded: evalResult.marksAwarded,
        timeTakenSeconds: parsed.data.timeTakenSeconds ?? 0,
        mode: parsed.data.mode ?? 'practice',
      })
      .returning();

    res.json({
      attemptId: attempt.id,
      isCorrect: evalResult.isCorrect,
      isUnanswered: evalResult.isUnanswered,
      marksAwarded: evalResult.marksAwarded,
      correctAnswer: question.correctAnswerJson,
      explanation: question.explanation,
      sourceReference: question.sourceReference,
    });
  } catch (error) {
    console.error('QBank attempt error:', error);
    res.status(500).json({ error: 'Could not evaluate answer.' });
  }
});

// ==================== 3. ONLINE MOCK EXAMINATION ENGINE ====================

router.get('/exams/tests', async (req: AuthRequest, res) => {
  try {
    await ensureLmsSeeded();
    const trackSlug = String(req.query.trackSlug ?? 'all').trim();
    const testType = String(req.query.testType ?? 'all').trim();

    const conditions = [eq(mockTests.isPublished, true)];
    if (trackSlug !== 'all' && trackSlug !== '') {
      conditions.push(or(eq(mockTests.trackSlug, trackSlug), eq(mockTests.trackSlug, 'all'))!);
    }
    if (testType !== 'all' && testType !== '') {
      conditions.push(eq(mockTests.testType, testType));
    }

    const tests = await db
      .select()
      .from(mockTests)
      .where(and(...conditions))
      .orderBy(asc(mockTests.id));

    res.json({ tests });
  } catch (error) {
    console.error('Exams list error:', error);
    res.status(500).json({ error: 'Could not load mock tests.' });
  }
});

router.get('/exams/my-attempts', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.dbUser!.id;
    const attempts = await db
      .select()
      .from(mockTestAttempts)
      .where(eq(mockTestAttempts.userId, userId))
      .orderBy(desc(mockTestAttempts.startedAt));

    const testIds = Array.from(new Set(attempts.map((a) => a.testId)));
    const tests =
      testIds.length > 0 ? await db.select().from(mockTests).where(inArray(mockTests.id, testIds)) : [];
    const testMap = new Map(tests.map((t) => [t.id, t]));

    res.json({
      attempts: attempts.map((a) => ({
        ...a,
        testTitle: testMap.get(a.testId)?.title ?? 'Mock Test',
        testType: testMap.get(a.testId)?.testType ?? 'practice',
        trackSlug: testMap.get(a.testId)?.trackSlug ?? 'all',
        passingMarks: testMap.get(a.testId)?.passingMarks ?? 0,
      })),
    });
  } catch (error) {
    console.error('My attempts error:', error);
    res.status(500).json({ error: 'Could not load exam attempts.' });
  }
});

router.post('/exams/tests/:id/start', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureLmsSeeded();
    const testId = safePositiveInt(req.params.id);
    if (!testId) {
      res.status(400).json({ error: 'Invalid test ID.' });
      return;
    }

    const [test] = await db
      .select()
      .from(mockTests)
      .where(and(eq(mockTests.id, testId), eq(mockTests.isPublished, true)))
      .limit(1);
    if (!test) {
      res.status(404).json({ error: 'Mock test not found or unpublished.' });
      return;
    }

    const now = new Date();
    if (test.availableFrom && now < test.availableFrom) {
      res.status(400).json({ error: 'This examination is not yet open.' });
      return;
    }
    if (test.availableUntil && now > test.availableUntil) {
      res.status(400).json({ error: 'This examination availability window has ended.' });
      return;
    }

    const userId = req.dbUser!.id;

    // Resume any active in-progress attempt instead of creating duplicate attempts
    const activeAttempts = await db
      .select()
      .from(mockTestAttempts)
      .where(
        and(
          eq(mockTestAttempts.userId, userId),
          eq(mockTestAttempts.testId, test.id),
          eq(mockTestAttempts.status, 'in_progress'),
        ),
      )
      .orderBy(desc(mockTestAttempts.startedAt));

    for (const active of activeAttempts) {
      if (now.getTime() >= active.expiresAt.getTime()) {
        await finalizeAttempt(active.id, userId, 'auto_submitted');
      } else {
        res.json({ attemptId: active.id, resumed: true });
        return;
      }
    }

    // Check attempt limit
    if (test.attemptLimit > 0) {
      const prior = await db
        .select({ id: mockTestAttempts.id })
        .from(mockTestAttempts)
        .where(and(eq(mockTestAttempts.userId, userId), eq(mockTestAttempts.testId, test.id)));
      if (prior.length >= test.attemptLimit) {
        res.status(400).json({ error: `Attempt limit (${test.attemptLimit}) reached for this examination.` });
        return;
      }
    }

    // Select question pool from explicit mappings first, else dynamic match
    const mappedRows = await db
      .select()
      .from(mockTestQuestions)
      .where(eq(mockTestQuestions.testId, test.id))
      .orderBy(asc(mockTestQuestions.sortOrder));

    let chosenQuestions: Array<typeof questionBank.$inferSelect> = [];
    if (mappedRows.length > 0) {
      const ids = mappedRows.map((m) => m.questionId);
      const qRows = await db
        .select()
        .from(questionBank)
        .where(and(inArray(questionBank.id, ids), eq(questionBank.isPublished, true)));
      const qMap = new Map(qRows.map((q) => [q.id, q]));
      chosenQuestions = ids.map((id) => qMap.get(id)).filter((q): q is NonNullable<typeof q> => Boolean(q));
    } else {
      const qConds = [eq(questionBank.isPublished, true)];
      if (test.subjectSlug) qConds.push(eq(questionBank.subjectSlug, test.subjectSlug));
      if (test.trackSlug && test.trackSlug !== 'all' && test.testType !== 'simulation') {
        qConds.push(or(eq(questionBank.trackSlug, test.trackSlug), eq(questionBank.trackSlug, 'all'))!);
      }
      if (test.chapterId) qConds.push(eq(questionBank.chapterId, test.chapterId));
      chosenQuestions = await db.select().from(questionBank).where(and(...qConds)).orderBy(asc(questionBank.id));
    }

    if (chosenQuestions.length === 0) {
      res.status(400).json({ error: 'No published questions are currently assigned to this test.' });
      return;
    }

    const ordered = test.randomizeQuestions ? shuffle(chosenQuestions) : chosenQuestions;
    const finalQuestions = ordered.slice(0, Math.min(test.totalQuestions, ordered.length));
    const questionOrder = finalQuestions.map((q) => q.id);

    const optionOrderMap: Record<string, string[]> = {};
    for (const q of finalQuestions) {
      const optIds = (q.optionsJson ?? []).map((o) => o.id);
      optionOrderMap[String(q.id)] =
        test.randomizeOptions && q.questionType !== 'true_false' && optIds.length > 1
          ? shuffle(optIds)
          : optIds;
    }

    const expiresAt = new Date(now.getTime() + test.durationMinutes * 60 * 1000);
    const computedTotalMarks = finalQuestions.length * test.marksPerQuestion;

    const [created] = await db
      .insert(mockTestAttempts)
      .values({
        userId,
        testId: test.id,
        status: 'in_progress',
        startedAt: now,
        expiresAt,
        questionOrderJson: questionOrder,
        optionOrderMapJson: optionOrderMap,
        totalQuestions: finalQuestions.length,
        totalMarks: computedTotalMarks,
      })
      .returning();

    // Pre-create answer rows with 'not_visited' status so navigation palette is authoritative
    if (questionOrder.length > 0) {
      await db.insert(mockTestAnswers).values(
        questionOrder.map((qId, idx) => ({
          attemptId: created.id,
          questionId: qId,
          selectedAnswerJson: [],
          status: idx === 0 ? 'not_answered' : 'not_visited',
          timeSpentSeconds: 0,
        })),
      );
    }

    res.json({ attemptId: created.id, resumed: false });
  } catch (error) {
    console.error('Exam start error:', error);
    res.status(500).json({ error: 'Could not start examination.' });
  }
});

// Active exam session state — NEVER exposes correctAnswerJson or explanation while in_progress!
router.get('/exams/attempts/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const attemptId = safePositiveInt(req.params.id);
    if (!attemptId) {
      res.status(400).json({ error: 'Invalid attempt ID.' });
      return;
    }
    const userId = req.dbUser!.id;
    const [attemptRow] = await db
      .select()
      .from(mockTestAttempts)
      .where(and(eq(mockTestAttempts.id, attemptId), eq(mockTestAttempts.userId, userId)))
      .limit(1);

    if (!attemptRow) {
      res.status(404).json({ error: 'Attempt not found.' });
      return;
    }

    let attempt = attemptRow;
    const now = new Date();
    if (attempt.status === 'in_progress' && now.getTime() >= attempt.expiresAt.getTime()) {
      attempt = (await finalizeAttempt(attempt.id, userId, 'auto_submitted')) ?? attempt;
    }

    const [test] = await db.select().from(mockTests).where(eq(mockTests.id, attempt.testId)).limit(1);
    const qIds = attempt.questionOrderJson ?? [];
    const qRows =
      qIds.length > 0 ? await db.select().from(questionBank).where(inArray(questionBank.id, qIds)) : [];
    const qMap = new Map(qRows.map((q) => [q.id, q]));

    const ansRows = await db
      .select()
      .from(mockTestAnswers)
      .where(eq(mockTestAnswers.attemptId, attempt.id));
    const ansMap = new Map(ansRows.map((a) => [a.questionId, a]));

    const canRevealAnswers =
      attempt.status !== 'in_progress' &&
      test &&
      (test.revealAnswersMode === 'after_submit' ||
        (test.revealAnswersMode === 'after_window' && (!test.availableUntil || now > test.availableUntil)));

    const questions = qIds
      .map((qId) => {
        const q = qMap.get(qId);
        if (!q) return null;
        const optOrder = attempt.optionOrderMapJson?.[String(qId)] ?? [];
        const optMap = new Map((q.optionsJson ?? []).map((o) => [o.id, o]));
        const orderedOptions =
          optOrder.length > 0
            ? optOrder.map((oid) => optMap.get(oid)).filter((o): o is NonNullable<typeof o> => Boolean(o))
            : q.optionsJson ?? [];
        const ans = ansMap.get(qId);

        const base = {
          id: q.id,
          questionType: q.questionType,
          questionText: q.questionText,
          passageText: q.passageText,
          options: orderedOptions,
          subjectSlug: q.subjectSlug,
          topic: q.topic,
          difficulty: q.difficulty,
          marks: test?.marksPerQuestion ?? q.marks,
          negativeMarks: test?.negativeMarks ?? q.negativeMarks,
          selectedAnswer: ans?.selectedAnswerJson ?? [],
          status: ans?.status ?? 'not_visited',
        };

        if (canRevealAnswers) {
          return {
            ...base,
            correctAnswer: q.correctAnswerJson,
            explanation: q.explanation,
            isCorrect: ans?.isCorrect ?? false,
            marksAwarded: ans?.marksAwarded ?? 0,
            sourceReference: q.sourceReference,
          };
        }
        return base;
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));

    const remainingSeconds =
      attempt.status === 'in_progress'
        ? Math.max(0, Math.floor((attempt.expiresAt.getTime() - now.getTime()) / 1000))
        : 0;

    res.json({
      serverNow: now.toISOString(),
      remainingSeconds,
      canRevealAnswers: Boolean(canRevealAnswers),
      attempt: {
        id: attempt.id,
        testId: attempt.testId,
        status: attempt.status,
        startedAt: attempt.startedAt,
        expiresAt: attempt.expiresAt,
        submittedAt: attempt.submittedAt,
        totalQuestions: attempt.totalQuestions,
        correctCount: attempt.correctCount,
        incorrectCount: attempt.incorrectCount,
        unansweredCount: attempt.unansweredCount,
        totalMarks: attempt.totalMarks,
        obtainedMarks: attempt.obtainedMarks,
        accuracyPercent: attempt.accuracyPercent,
        timeTakenSeconds: attempt.timeTakenSeconds,
        isPassed: attempt.isPassed,
        subjectBreakdown: attempt.subjectBreakdownJson,
        topicBreakdown: attempt.topicBreakdownJson,
      },
      test: test
        ? {
            id: test.id,
            title: test.title,
            testType: test.testType,
            instructions: test.instructions,
            durationMinutes: test.durationMinutes,
            marksPerQuestion: test.marksPerQuestion,
            negativeMarks: test.negativeMarks,
            passingMarks: test.passingMarks,
            revealAnswersMode: test.revealAnswersMode,
            multiSelectScoring: test.multiSelectScoring,
          }
        : null,
      questions,
    });
  } catch (error) {
    console.error('Attempt fetch error:', error);
    res.status(500).json({ error: 'Could not load examination session.' });
  }
});

// Autosave a single answer securely with server deadline enforcement
router.put('/exams/attempts/:id/answer', requireAuth, async (req: AuthRequest, res) => {
  try {
    const attemptId = safePositiveInt(req.params.id);
    if (!attemptId) {
      res.status(400).json({ error: 'Invalid attempt ID.' });
      return;
    }
    const schema = z.object({
      questionId: z.number().int().positive(),
      selectedAnswer: z.array(z.string()).max(10),
      status: z.enum([
        'not_visited',
        'not_answered',
        'answered',
        'marked_for_review',
        'answered_marked_for_review',
      ]),
      timeSpentSeconds: z.number().int().min(0).max(14400).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid response payload.' });
      return;
    }

    const userId = req.dbUser!.id;
    const [attempt] = await db
      .select()
      .from(mockTestAttempts)
      .where(and(eq(mockTestAttempts.id, attemptId), eq(mockTestAttempts.userId, userId)))
      .limit(1);

    if (!attempt) {
      res.status(404).json({ error: 'Attempt not found.' });
      return;
    }
    if (attempt.status !== 'in_progress') {
      res.status(409).json({ error: 'This attempt has already been submitted.', status: attempt.status });
      return;
    }

    const now = new Date();
    if (now.getTime() >= attempt.expiresAt.getTime()) {
      const finalized = await finalizeAttempt(attempt.id, userId, 'auto_submitted');
      res.status(409).json({ error: 'Time expired. Examination auto-submitted.', autoSubmitted: true, attempt: finalized });
      return;
    }

    if (!attempt.questionOrderJson.includes(parsed.data.questionId)) {
      res.status(400).json({ error: 'Question does not belong to this attempt.' });
      return;
    }

    const cleaned = normalizeAnswerList(parsed.data.selectedAnswer);
    const derivedStatus =
      parsed.data.status === 'marked_for_review' && cleaned.length > 0
        ? 'answered_marked_for_review'
        : parsed.data.status === 'answered_marked_for_review' && cleaned.length === 0
          ? 'marked_for_review'
          : parsed.data.status === 'answered' && cleaned.length === 0
            ? 'not_answered'
            : parsed.data.status;

    const [existing] = await db
      .select()
      .from(mockTestAnswers)
      .where(and(eq(mockTestAnswers.attemptId, attemptId), eq(mockTestAnswers.questionId, parsed.data.questionId)))
      .limit(1);

    if (existing) {
      await db
        .update(mockTestAnswers)
        .set({
          selectedAnswerJson: cleaned,
          status: derivedStatus,
          timeSpentSeconds: parsed.data.timeSpentSeconds ?? existing.timeSpentSeconds,
          updatedAt: now,
        })
        .where(eq(mockTestAnswers.id, existing.id));
    } else {
      await db.insert(mockTestAnswers).values({
        attemptId,
        questionId: parsed.data.questionId,
        selectedAnswerJson: cleaned,
        status: derivedStatus,
        timeSpentSeconds: parsed.data.timeSpentSeconds ?? 0,
        updatedAt: now,
      });
    }

    res.json({
      ok: true,
      savedAt: now.toISOString(),
      status: derivedStatus,
      remainingSeconds: Math.max(0, Math.floor((attempt.expiresAt.getTime() - now.getTime()) / 1000)),
    });
  } catch (error) {
    console.error('Exam autosave error:', error);
    res.status(500).json({ error: 'Could not save response.' });
  }
});

router.post('/exams/attempts/:id/submit', requireAuth, async (req: AuthRequest, res) => {
  try {
    const attemptId = safePositiveInt(req.params.id);
    if (!attemptId) {
      res.status(400).json({ error: 'Invalid attempt ID.' });
      return;
    }
    const userId = req.dbUser!.id;
    const finalized = await finalizeAttempt(attemptId, userId, 'submitted');
    if (!finalized) {
      res.status(404).json({ error: 'Attempt not found.' });
      return;
    }
    res.json({ ok: true, attempt: finalized });
  } catch (error) {
    console.error('Exam submit error:', error);
    res.status(500).json({ error: 'Could not submit examination.' });
  }
});

// ==================== 4. REAL STUDENT PERFORMANCE ANALYTICS ====================

router.get('/exams/analytics', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.dbUser!.id;
    const period = String(req.query.period ?? 'monthly').trim(); // 'daily' | 'weekly' | 'monthly'

    const now = new Date();
    const daysBack = period === 'daily' ? 1 : period === 'weekly' ? 7 : 30;
    const cutoff = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000);

    const [allAttempts, allQAttempts, allLessonsProg, allQuestions] = await Promise.all([
      db
        .select()
        .from(mockTestAttempts)
        .where(and(eq(mockTestAttempts.userId, userId), inArray(mockTestAttempts.status, ['submitted', 'auto_submitted'])))
        .orderBy(desc(mockTestAttempts.submittedAt)),
      db.select().from(questionAttempts).where(eq(questionAttempts.userId, userId)).orderBy(desc(questionAttempts.createdAt)),
      db.select().from(lessonProgress).where(eq(lessonProgress.userId, userId)),
      db.select().from(questionBank),
    ]);

    const qMap = new Map(allQuestions.map((q) => [q.id, q]));
    const periodAttempts = allAttempts.filter((a) => (a.submittedAt ?? a.startedAt) >= cutoff);
    const periodQAttempts = allQAttempts.filter((a) => a.createdAt >= cutoff);

    // Build subject & topic accuracy strictly from real attempts
    const subjectMap = new Map<string, { subjectSlug: string; correct: number; incorrect: number; total: number }>();
    const topicMap = new Map<string, { topic: string; subjectSlug: string; correct: number; incorrect: number; total: number }>();

    for (const a of periodQAttempts) {
      const q = qMap.get(a.questionId);
      if (!q) continue;
      const s = subjectMap.get(q.subjectSlug) ?? { subjectSlug: q.subjectSlug, correct: 0, incorrect: 0, total: 0 };
      s.total += 1;
      if (a.isCorrect) s.correct += 1;
      else s.incorrect += 1;
      subjectMap.set(q.subjectSlug, s);

      const tKey = `${q.subjectSlug}::${q.topic}`;
      const t = topicMap.get(tKey) ?? { topic: q.topic, subjectSlug: q.subjectSlug, correct: 0, incorrect: 0, total: 0 };
      t.total += 1;
      if (a.isCorrect) t.correct += 1;
      else t.incorrect += 1;
      topicMap.set(tKey, t);
    }

    for (const att of periodAttempts) {
      for (const s of att.subjectBreakdownJson ?? []) {
        const cur = subjectMap.get(s.subjectSlug) ?? { subjectSlug: s.subjectSlug, correct: 0, incorrect: 0, total: 0 };
        cur.correct += s.correct;
        cur.incorrect += s.incorrect;
        cur.total += s.correct + s.incorrect;
        subjectMap.set(s.subjectSlug, cur);
      }
      for (const t of att.topicBreakdownJson ?? []) {
        const tKey = `${t.subjectSlug}::${t.topic}`;
        const cur = topicMap.get(tKey) ?? { topic: t.topic, subjectSlug: t.subjectSlug, correct: 0, incorrect: 0, total: 0 };
        cur.correct += t.correct;
        cur.incorrect += t.incorrect;
        cur.total += t.correct + t.incorrect;
        topicMap.set(tKey, cur);
      }
    }

    const totalCorrect = [...subjectMap.values()].reduce((acc, s) => acc + s.correct, 0);
    const totalIncorrect = [...subjectMap.values()].reduce((acc, s) => acc + s.incorrect, 0);
    const totalAnswered = totalCorrect + totalIncorrect;
    const overallAccuracy = totalAnswered > 0 ? Number(((totalCorrect / totalAnswered) * 100).toFixed(1)) : 0;

    const avgTimePerQuestion = (() => {
      const totalQ = periodAttempts.reduce((sum, a) => sum + a.totalQuestions, 0);
      const totalSec = periodAttempts.reduce((sum, a) => sum + a.timeTakenSeconds, 0);
      return totalQ > 0 ? Math.round(totalSec / totalQ) : 0;
    })();

    const subjectPerformance = [...subjectMap.values()].map((s) => ({
      ...s,
      accuracyPercent: s.total > 0 ? Number(((s.correct / s.total) * 100).toFixed(1)) : 0,
    }));

    const topicPerformance = [...topicMap.values()].map((t) => ({
      ...t,
      accuracyPercent: t.total > 0 ? Number(((t.correct / t.total) * 100).toFixed(1)) : 0,
    }));

    const weakTopics = topicPerformance
      .filter((t) => t.total >= 1 && t.accuracyPercent < 60)
      .sort((a, b) => a.accuracyPercent - b.accuracyPercent)
      .slice(0, 6);

    const strongTopics = topicPerformance
      .filter((t) => t.total >= 1 && t.accuracyPercent >= 75)
      .sort((a, b) => b.accuracyPercent - a.accuracyPercent)
      .slice(0, 6);

    const trend = periodAttempts
      .slice(0, 12)
      .reverse()
      .map((a) => ({
        date: (a.submittedAt ?? a.startedAt).toISOString().slice(0, 10),
        accuracyPercent: a.accuracyPercent,
        scorePercent: a.totalMarks > 0 ? Math.max(0, Math.round((a.obtainedMarks / a.totalMarks) * 100)) : 0,
      }));

    const completedLessons = allLessonsProg.filter((l) => l.status === 'completed').length;
    const totalAttemptsEver = allAttempts.length + allQAttempts.length;

    const recommendations: string[] = [];
    if (weakTopics.length > 0) {
      recommendations.push(`Prioritize revision in ${weakTopics[0].topic} (${weakTopics[0].accuracyPercent}% accuracy across ${weakTopics[0].total} answered questions).`);
    }
    if (allAttempts.length === 0 && totalAttemptsEver > 0) {
      recommendations.push('Take a timed mock test to evaluate your speed and accuracy under server-enforced exam conditions.');
    }
    if (avgTimePerQuestion > 75) {
      recommendations.push(`Your average time is ${avgTimePerQuestion}s per question. Practice timed chapter drills to build pace.`);
    }
    if (completedLessons === 0 && totalAttemptsEver > 0) {
      recommendations.push('Complete foundational lessons in the Learning Centre and explicitly mark them finished to strengthen concepts.');
    }

    res.json({
      hasData: totalAttemptsEver > 0 || completedLessons > 0,
      period,
      summary: {
        testsCompleted: periodAttempts.length,
        questionsPracticed: periodQAttempts.length,
        lessonsCompleted: completedLessons,
        overallAccuracy,
        correctTotal: totalCorrect,
        incorrectTotal: totalIncorrect,
        avgTimePerQuestion,
      },
      subjectPerformance,
      weakTopics,
      strongTopics,
      trend,
      recommendations,
    });
  } catch (error) {
    console.error('Exam analytics error:', error);
    res.status(500).json({ error: 'Could not compute analytics.' });
  }
});

// ==================== 5. ADMIN LMS & EXAMINATION MANAGEMENT ====================

router.get('/admin/lms/overview', requireAdmin, async (_req: AuthRequest, res) => {
  try {
    await ensureLmsSeeded();
    const [allSubjects, mappings, lessons, questions, tests, tracks, chapters] = await Promise.all([
      db.select().from(subjects).orderBy(asc(subjects.sortOrder)),
      db.select().from(trackSubjects).orderBy(asc(trackSubjects.sortOrder)),
      db.select().from(lmsLessons).orderBy(asc(lmsLessons.trackSlug), asc(lmsLessons.sortOrder)),
      db.select().from(questionBank).orderBy(desc(questionBank.id)),
      db.select().from(mockTests).orderBy(desc(mockTests.id)),
      db.select({ slug: recruitmentTracks.slug, title: recruitmentTracks.title }).from(recruitmentTracks).orderBy(asc(recruitmentTracks.sortOrder)),
      db.select().from(syllabusChapters).orderBy(asc(syllabusChapters.trackSlug), asc(syllabusChapters.chapterNumber)),
    ]);

    res.json({
      subjects: allSubjects,
      trackSubjects: mappings,
      lessons,
      questions,
      tests,
      tracks,
      chapters,
    });
  } catch (error) {
    console.error('Admin LMS overview error:', error);
    res.status(500).json({ error: 'Could not load admin LMS data.' });
  }
});

router.post('/admin/lms/subjects', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      name: z.string().trim().min(2).max(100),
      slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
      description: z.string().trim().max(400).default(''),
      trackSlugs: z.array(z.string()).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid subject name and lowercase-hyphen slug are required.' });
      return;
    }

    const [created] = await db
      .insert(subjects)
      .values({
        name: parsed.data.name,
        slug: parsed.data.slug,
        description: parsed.data.description || `${parsed.data.name} preparation module.`,
      })
      .onConflictDoUpdate({
        target: subjects.slug,
        set: { name: parsed.data.name, description: parsed.data.description || `${parsed.data.name} preparation module.` },
      })
      .returning();

    if (parsed.data.trackSlugs && parsed.data.trackSlugs.length > 0) {
      for (const ts of parsed.data.trackSlugs) {
        await db.insert(trackSubjects).values({ trackSlug: ts, subjectSlug: created.slug, isActive: true }).onConflictDoNothing();
      }
    }
    await logAdminAudit(req.dbUser, 'subject_upserted', `subject:${created.slug}`, created.name);
    res.json({ subject: created });
  } catch (error) {
    console.error('Admin subject save error:', error);
    res.status(500).json({ error: 'Could not save subject.' });
  }
});

router.delete('/admin/lms/subjects/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = safePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid subject ID.' });
      return;
    }
    const [removed] = await db.delete(subjects).where(eq(subjects.id, id)).returning();
    if (!removed) {
      res.status(404).json({ error: 'Subject not found.' });
      return;
    }
    await db.delete(trackSubjects).where(eq(trackSubjects.subjectSlug, removed.slug));
    await logAdminAudit(req.dbUser, 'subject_deleted', `subject:${removed.slug}`, removed.name);
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin subject delete error:', error);
    res.status(500).json({ error: 'Could not delete subject.' });
  }
});

router.post('/admin/lms/lessons', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      trackSlug: z.string().trim().min(1),
      subjectSlug: z.string().trim().min(1),
      chapterId: z.number().int().positive().nullable().optional(),
      lessonNumber: z.number().int().positive().default(1),
      title: z.string().trim().min(3).max(200),
      description: z.string().trim().min(3).max(500),
      objectives: z.array(z.string().trim().min(1)).optional(),
      contentBody: z.string().trim().min(10),
      notesText: z.string().trim().optional(),
      difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Beginner'),
      estimatedMinutes: z.number().int().min(5).max(300).default(25),
      videoUrl: z.string().trim().optional(),
      isPublished: z.boolean().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all required lesson fields.' });
      return;
    }
    if (parsed.data.videoUrl && !isValidHttpUrl(parsed.data.videoUrl)) {
      res.status(400).json({ error: 'Video URL must use http or https.' });
      return;
    }

    const [created] = await db
      .insert(lmsLessons)
      .values({
        trackSlug: parsed.data.trackSlug,
        subjectSlug: parsed.data.subjectSlug,
        chapterId: parsed.data.chapterId ?? null,
        lessonNumber: parsed.data.lessonNumber,
        title: parsed.data.title,
        description: parsed.data.description,
        objectives: parsed.data.objectives ?? [],
        contentBody: parsed.data.contentBody,
        notesText: parsed.data.notesText ?? '',
        difficulty: parsed.data.difficulty,
        estimatedMinutes: parsed.data.estimatedMinutes,
        videoUrl: parsed.data.videoUrl ?? '',
        isPublished: parsed.data.isPublished,
      })
      .returning();

    await logAdminAudit(req.dbUser, 'lesson_created', `lesson:${created.id}`, created.title);
    res.json({ lesson: created });
  } catch (error) {
    console.error('Admin lesson create error:', error);
    res.status(500).json({ error: 'Could not create lesson.' });
  }
});

router.patch('/admin/lms/lessons/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = safePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid lesson ID.' });
      return;
    }
    const schema = z.object({ isPublished: z.boolean() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid payload.' });
      return;
    }
    const [updated] = await db
      .update(lmsLessons)
      .set({ isPublished: parsed.data.isPublished, updatedAt: new Date() })
      .where(eq(lmsLessons.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Lesson not found.' });
      return;
    }
    res.json({ lesson: updated });
  } catch (error) {
    console.error('Admin lesson toggle error:', error);
    res.status(500).json({ error: 'Could not update lesson.' });
  }
});

router.delete('/admin/lms/lessons/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = safePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid lesson ID.' });
      return;
    }
    await db.delete(lmsLessons).where(eq(lmsLessons.id, id));
    await logAdminAudit(req.dbUser, 'lesson_deleted', `lesson:${id}`, 'Deleted lesson');
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin lesson delete error:', error);
    res.status(500).json({ error: 'Could not delete lesson.' });
  }
});

router.post('/admin/lms/questions', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      questionType: z.enum(['single_mcq', 'multiple_correct', 'true_false', 'fill_blank', 'passage']),
      questionText: z.string().trim().min(5),
      passageText: z.string().trim().optional(),
      options: z.array(z.object({ id: z.string().trim().min(1), text: z.string().trim().min(1) })).max(6).default([]),
      correctAnswer: z.array(z.string().trim().min(1)).min(1),
      explanation: z.string().trim().default(''),
      trackSlug: z.string().trim().default('all'),
      subjectSlug: z.string().trim().min(1),
      topic: z.string().trim().min(1).default('General'),
      difficulty: z.enum(['Easy', 'Medium', 'Hard']).default('Medium'),
      marks: z.number().min(0.25).max(100).default(2),
      negativeMarks: z.number().min(0).max(50).default(0.5),
      sourceReference: z.string().trim().default('Admin Verified'),
      isVerified: z.boolean().default(true),
      isPublished: z.boolean().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide question text, subject, and verified correct answer.' });
      return;
    }

    const fingerprint = normalizeQuestionFingerprint(parsed.data.questionText);
    const dupes = await db
      .select({ id: questionBank.id, questionText: questionBank.questionText })
      .from(questionBank)
      .where(eq(questionBank.fingerprint, fingerprint))
      .limit(1);

    if (dupes.length > 0 && req.body.allowDuplicate !== true) {
      res.status(409).json({
        error: 'A very similar question already exists in the Question Bank.',
        duplicateId: dupes[0].id,
      });
      return;
    }

    const [created] = await db
      .insert(questionBank)
      .values({
        questionType: parsed.data.questionType,
        questionText: parsed.data.questionText,
        passageText: parsed.data.passageText ?? '',
        optionsJson: parsed.data.options,
        correctAnswerJson: parsed.data.correctAnswer,
        explanation: parsed.data.explanation,
        trackSlug: parsed.data.trackSlug,
        subjectSlug: parsed.data.subjectSlug,
        topic: parsed.data.topic,
        difficulty: parsed.data.difficulty,
        marks: parsed.data.marks,
        negativeMarks: parsed.data.negativeMarks,
        sourceReference: parsed.data.sourceReference,
        fingerprint,
        isVerified: parsed.data.isVerified,
        isPublished: parsed.data.isVerified && parsed.data.isPublished,
      })
      .returning();

    await logAdminAudit(req.dbUser, 'question_created', `question:${created.id}`, created.topic);
    res.json({ question: created });
  } catch (error) {
    console.error('Admin question create error:', error);
    res.status(500).json({ error: 'Could not save question.' });
  }
});

// Safe validated CSV bulk import with duplicate detection
router.post('/admin/lms/questions/import-csv', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const csvText = String(req.body?.csvText ?? '').trim();
    if (!csvText) {
      res.status(400).json({ error: 'CSV content is empty.' });
      return;
    }

    const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      res.status(400).json({ error: 'Include a header row and at least one question row.' });
      return;
    }
    if (lines.length > 201) {
      res.status(400).json({ error: 'Maximum 200 questions per CSV import batch.' });
      return;
    }

    const parseCsvLine = (line: string): string[] => {
      const cells: string[] = [];
      let cur = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];
        if (ch === '"' && line[i + 1] === '"' && inQuotes) {
          cur += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === ',' && !inQuotes) {
          cells.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      cells.push(cur.trim());
      return cells;
    };

    const existingFps = new Set(
      (await db.select({ fp: questionBank.fingerprint }).from(questionBank)).map((r) => r.fp),
    );

    const insertedIds: number[] = [];
    const skippedDuplicates: number[] = [];
    const rowErrors: string[] = [];

    for (let i = 1; i < lines.length; i += 1) {
      const cols = parseCsvLine(lines[i]);
      // Expected: questionText,optionA,optionB,optionC,optionD,correctAnswer,subjectSlug,topic,difficulty,explanation
      const [qText, optA, optB, optC, optD, ans, subj, topic, diff, expl] = cols;
      if (!qText || !optA || !optB || !ans || !subj) {
        rowErrors.push(`Row ${i + 1}: missing required fields (question, optionA, optionB, correctAnswer, subjectSlug).`);
        continue;
      }
      const fp = normalizeQuestionFingerprint(qText);
      if (existingFps.has(fp)) {
        skippedDuplicates.push(i + 1);
        continue;
      }
      const options = [
        { id: 'A', text: optA },
        { id: 'B', text: optB },
        ...(optC ? [{ id: 'C', text: optC }] : []),
        ...(optD ? [{ id: 'D', text: optD }] : []),
      ];
      const validDifficulty = diff === 'Easy' || diff === 'Hard' ? diff : 'Medium';
      const [saved] = await db
        .insert(questionBank)
        .values({
          questionType: 'single_mcq',
          questionText: qText,
          optionsJson: options,
          correctAnswerJson: [ans.toUpperCase()],
          subjectSlug: subj,
          topic: topic || 'General',
          difficulty: validDifficulty,
          explanation: expl || '',
          fingerprint: fp,
          isVerified: false, // require admin verification before publishing
          isPublished: false,
          sourceReference: 'CSV Import (Pending Review)',
        })
        .returning({ id: questionBank.id });
      insertedIds.push(saved.id);
      existingFps.add(fp);
    }

    await logAdminAudit(req.dbUser, 'questions_csv_imported', 'question_bank', `Imported ${insertedIds.length}, dupes ${skippedDuplicates.length}`);
    res.json({
      importedCount: insertedIds.length,
      skippedDuplicates,
      rowErrors,
      note: 'Imported questions are saved as drafts pending answer-key verification.',
    });
  } catch (error) {
    console.error('CSV import error:', error);
    res.status(500).json({ error: 'Could not import CSV.' });
  }
});

router.patch('/admin/lms/questions/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = safePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid question ID.' });
      return;
    }
    const schema = z.object({
      isVerified: z.boolean().optional(),
      isPublished: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid payload.' });
      return;
    }
    const [existing] = await db.select().from(questionBank).where(eq(questionBank.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Question not found.' });
      return;
    }
    const nextVerified = parsed.data.isVerified ?? existing.isVerified;
    const nextPublished = nextVerified ? (parsed.data.isPublished ?? existing.isPublished) : false;

    const [updated] = await db
      .update(questionBank)
      .set({ isVerified: nextVerified, isPublished: nextPublished, updatedAt: new Date() })
      .where(eq(questionBank.id, id))
      .returning();

    res.json({ question: updated });
  } catch (error) {
    console.error('Admin question update error:', error);
    res.status(500).json({ error: 'Could not update question.' });
  }
});

router.delete('/admin/lms/questions/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = safePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid question ID.' });
      return;
    }
    await db.delete(questionBank).where(eq(questionBank.id, id));
    await logAdminAudit(req.dbUser, 'question_deleted', `question:${id}`, 'Deleted question');
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin question delete error:', error);
    res.status(500).json({ error: 'Could not delete question.' });
  }
});

router.post('/admin/lms/tests', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      title: z.string().trim().min(3).max(200),
      testType: z.enum(['full_length', 'subject_wise', 'chapter_wise', 'topic_wise', 'practice', 'simulation']).default('practice'),
      trackSlug: z.string().trim().default('all'),
      subjectSlug: z.string().trim().default(''),
      instructions: z.string().trim().default('Read every question carefully. Server enforces the timer.'),
      totalQuestions: z.number().int().min(1).max(200).default(10),
      durationMinutes: z.number().int().min(1).max(240).default(15),
      marksPerQuestion: z.number().min(0.25).max(100).default(2),
      negativeMarks: z.number().min(0).max(50).default(0.5),
      passingMarks: z.number().min(0).max(5000).default(8),
      attemptLimit: z.number().int().min(0).max(100).default(0),
      randomizeQuestions: z.boolean().default(true),
      randomizeOptions: z.boolean().default(false),
      revealAnswersMode: z.enum(['after_submit', 'after_window', 'never']).default('after_submit'),
      multiSelectScoring: z.enum(['exact', 'partial']).default('exact'),
      isPublished: z.boolean().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid mock test configuration.' });
      return;
    }
    const slug = `${parsed.data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60)}-${Date.now().toString(36)}`;
    const totalMarks = Number((parsed.data.totalQuestions * parsed.data.marksPerQuestion).toFixed(2));

    const [created] = await db
      .insert(mockTests)
      .values({
        slug,
        ...parsed.data,
        totalMarks,
      })
      .returning();

    await logAdminAudit(req.dbUser, 'mock_test_created', `test:${created.id}`, created.title);
    res.json({ test: created });
  } catch (error) {
    console.error('Admin mock test create error:', error);
    res.status(500).json({ error: 'Could not create mock test.' });
  }
});

router.patch('/admin/lms/tests/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = safePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid test ID.' });
      return;
    }
    const schema = z.object({ isPublished: z.boolean() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid payload.' });
      return;
    }
    const [updated] = await db
      .update(mockTests)
      .set({ isPublished: parsed.data.isPublished, updatedAt: new Date() })
      .where(eq(mockTests.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Mock test not found.' });
      return;
    }
    res.json({ test: updated });
  } catch (error) {
    console.error('Admin test toggle error:', error);
    res.status(500).json({ error: 'Could not update mock test.' });
  }
});

router.delete('/admin/lms/tests/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = safePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid test ID.' });
      return;
    }
    await db.delete(mockTests).where(eq(mockTests.id, id));
    await logAdminAudit(req.dbUser, 'mock_test_deleted', `test:${id}`, 'Deleted mock test');
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin test delete error:', error);
    res.status(500).json({ error: 'Could not delete mock test.' });
  }
});

export default router;
