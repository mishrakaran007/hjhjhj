import { and, desc, eq, gte, lte } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  chapterProgress,
  dailyTargets,
  dailyTasks,
  fitnessLogs,
  pdfDownloadLogs,
  studyLogs,
  studyMaterials,
  subjects,
  syllabusChapters,
  users,
  videoWatchHistory,
  youtubeVideos,
} from '../db/schema.ts';

function toDateStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return toDateStr(d);
}

export async function buildStudentProgressReport(userId: number, selectedDate?: string) {
  const todayStr = selectedDate && /^\d{4}-\d{2}-\d{2}$/.test(selectedDate) ? selectedDate : toDateStr(new Date());
  const weekStart = addDays(todayStr, -6);
  const monthStart = addDays(todayStr, -29);
  const prevMonthStart = addDays(todayStr, -59);
  const prevMonthEnd = addDays(todayStr, -30);

  const [userRow] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!userRow) throw new Error('User profile not found.');

  const [targetRow] = await db.select().from(dailyTargets).where(eq(dailyTargets.userId, userId)).limit(1);
  const plannedDailyMinutes = targetRow?.plannedStudyMinutes ?? 300;
  const targetRunKm = targetRow?.targetRunKm ?? 5.0;
  const targetPushups = targetRow?.targetPushups ?? 50;
  const weeklyRevisionMinutes = targetRow?.weeklyRevisionMinutes ?? 240;

  const [
    allSubjects,
    trackChapters,
    userChapterProg,
    recentStudyLogs,
    prevMonthStudyLogs,
    recentFitnessLogs,
    todayTasks,
    pdfLogsToday,
    videoHistory,
  ] = await Promise.all([
    db.select().from(subjects).orderBy(subjects.sortOrder),
    db.select().from(syllabusChapters).where(eq(syllabusChapters.trackSlug, userRow.selectedTrackSlug)).orderBy(syllabusChapters.chapterNumber),
    db.select().from(chapterProgress).where(eq(chapterProgress.userId, userId)),
    db.select().from(studyLogs).where(and(eq(studyLogs.userId, userId), gte(studyLogs.logDate, monthStart), lte(studyLogs.logDate, todayStr))).orderBy(desc(studyLogs.logDate), desc(studyLogs.createdAt)),
    db.select().from(studyLogs).where(and(eq(studyLogs.userId, userId), gte(studyLogs.logDate, prevMonthStart), lte(studyLogs.logDate, prevMonthEnd))),
    db.select().from(fitnessLogs).where(and(eq(fitnessLogs.userId, userId), gte(fitnessLogs.logDate, monthStart), lte(fitnessLogs.logDate, todayStr))).orderBy(desc(fitnessLogs.logDate)),
    db.select().from(dailyTasks).where(and(eq(dailyTasks.userId, userId), eq(dailyTasks.taskDate, todayStr))).orderBy(dailyTasks.priority, dailyTasks.createdAt),
    db.select({ id: pdfDownloadLogs.id, title: studyMaterials.title, action: pdfDownloadLogs.action, createdAt: pdfDownloadLogs.createdAt })
      .from(pdfDownloadLogs)
      .innerJoin(studyMaterials, eq(pdfDownloadLogs.materialId, studyMaterials.id))
      .where(eq(pdfDownloadLogs.userId, userId))
      .orderBy(desc(pdfDownloadLogs.createdAt))
      .limit(20),
    db.select({ id: videoWatchHistory.id, title: youtubeVideos.title, watchStatus: videoWatchHistory.watchStatus, lastOpenedAt: videoWatchHistory.lastOpenedAt, completedAt: videoWatchHistory.completedAt })
      .from(videoWatchHistory)
      .innerJoin(youtubeVideos, eq(videoWatchHistory.videoId, youtubeVideos.id))
      .where(eq(videoWatchHistory.userId, userId))
      .orderBy(desc(videoWatchHistory.lastOpenedAt))
      .limit(20),
  ]);

  const chapterProgMap = new Map(userChapterProg.map((p) => [p.chapterId, p]));

  // Today aggregates
  const studyToday = recentStudyLogs.filter((l) => l.logDate === todayStr);
  const actualDailyMinutes = studyToday.reduce((acc, l) => acc + l.minutesStudied, 0);
  const fitnessToday = recentFitnessLogs.filter((f) => f.logDate === todayStr);
  const runKmToday = Number(fitnessToday.reduce((acc, f) => acc + f.runDistanceKm, 0).toFixed(2));
  const pushupsToday = fitnessToday.reduce((acc, f) => acc + f.pushups, 0);
  const bestRunTimeToday = fitnessToday.length
    ? Math.min(...fitnessToday.filter((f) => f.runTimeMinutes > 0).map((f) => f.runTimeMinutes), Infinity)
    : 0;

  const pdfsExploredToday = pdfLogsToday.filter((p) => p.createdAt && toDateStr(new Date(p.createdAt)) === todayStr);
  const videosCompletedToday = videoHistory.filter((v) => v.watchStatus === 'completed' && v.completedAt && toDateStr(new Date(v.completedAt)) === todayStr);
  const tasksCompletedToday = todayTasks.filter((t) => t.status === 'completed');
  const tasksPendingToday = todayTasks.filter((t) => t.status === 'pending');

  const mockTestsRecent = recentStudyLogs.filter((l) => l.activityType === 'mock_test' && l.mockScorePercent !== null);

  // Subject-wise breakdown
  const subjectBreakdown = allSubjects
    .map((subj) => {
      const chapters = trackChapters.filter((c) => c.subjectSlug === subj.slug);
      if (chapters.length === 0 && !recentStudyLogs.some((l) => l.subjectSlug === subj.slug)) {
        return null;
      }
      const completed = chapters.filter((c) => chapterProgMap.get(c.id)?.status === 'completed');
      const remaining = chapters.filter((c) => chapterProgMap.get(c.id)?.status !== 'completed');
      const subjLogsToday = studyToday.filter((l) => l.subjectSlug === subj.slug);
      const subjLogsMonth = recentStudyLogs.filter((l) => l.subjectSlug === subj.slug);
      const subjScores = [
        ...chapters.map((c) => chapterProgMap.get(c.id)?.scorePercent).filter((x): x is number => typeof x === 'number'),
        ...subjLogsMonth.map((l) => l.mockScorePercent).filter((x): x is number => typeof x === 'number'),
      ];
      const avgScore = subjScores.length ? Math.round(subjScores.reduce((a, b) => a + b, 0) / subjScores.length) : null;
      const minutesToday = subjLogsToday.reduce((a, l) => a + l.minutesStudied, 0);
      const minutesMonth = subjLogsMonth.reduce((a, l) => a + l.minutesStudied, 0);
      const completionPercent = chapters.length ? Math.round((completed.length / chapters.length) * 100) : 0;
      const plannedShareMinutes = Math.round(plannedDailyMinutes / Math.max(1, 4));
      const isWeak = (avgScore !== null && avgScore < 60) || (chapters.length > 0 && completionPercent < 30 && minutesMonth < 120);
      return {
        subjectSlug: subj.slug,
        subjectName: subj.name,
        plannedMinutes: plannedShareMinutes,
        actualMinutesToday: minutesToday,
        actualMinutesMonth: minutesMonth,
        totalChapters: chapters.length,
        completedChapters: completed.length,
        remainingChapters: remaining.length,
        remainingChapterTitles: remaining.slice(0, 3).map((c) => c.title),
        completionPercent,
        avgScorePercent: avgScore,
        isWeak,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  // Weekly series (7 days)
  const weeklySeries: Array<{ date: string; label: string; actualMinutes: number; plannedMinutes: number; runKm: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const dStr = addDays(todayStr, -i);
    const dObj = new Date(`${dStr}T00:00:00Z`);
    const label = dObj.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', timeZone: 'UTC' });
    const mins = recentStudyLogs.filter((l) => l.logDate === dStr).reduce((a, l) => a + l.minutesStudied, 0);
    const run = Number(recentFitnessLogs.filter((f) => f.logDate === dStr).reduce((a, f) => a + f.runDistanceKm, 0).toFixed(2));
    weeklySeries.push({ date: dStr, label, actualMinutes: mins, plannedMinutes: plannedDailyMinutes, runKm: run });
  }

  const totalWeeklyMinutes = weeklySeries.reduce((a, d) => a + d.actualMinutes, 0);
  const avgDailyMinutesWeek = Math.round(totalWeeklyMinutes / 7);
  const bestDay = [...weeklySeries].sort((a, b) => b.actualMinutes - a.actualMinutes)[0];
  const weakestDay = [...weeklySeries].sort((a, b) => a.actualMinutes - b.actualMinutes)[0];
  const weeklyRevisionLogged = recentStudyLogs
    .filter((l) => l.logDate >= weekStart && l.activityType === 'revision')
    .reduce((a, l) => a + l.minutesStudied, 0);

  // Monthly series (30 days grouped into 4 weeks + daily bars)
  const monthlySeries: Array<{ date: string; label: string; actualMinutes: number; runKm: number }> = [];
  for (let i = 29; i >= 0; i--) {
    const dStr = addDays(todayStr, -i);
    const dObj = new Date(`${dStr}T00:00:00Z`);
    const label = dObj.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    const mins = recentStudyLogs.filter((l) => l.logDate === dStr).reduce((a, l) => a + l.minutesStudied, 0);
    const run = Number(recentFitnessLogs.filter((f) => f.logDate === dStr).reduce((a, f) => a + f.runDistanceKm, 0).toFixed(2));
    monthlySeries.push({ date: dStr, label, actualMinutes: mins, runKm: run });
  }

  const totalMonthlyMinutes = monthlySeries.reduce((a, d) => a + d.actualMinutes, 0);
  const prevMonthMinutes = prevMonthStudyLogs.reduce((a, l) => a + l.minutesStudied, 0);
  const activeStudyDaysMonth = monthlySeries.filter((d) => d.actualMinutes > 0).length;
  const totalRunKmMonth = Number(monthlySeries.reduce((a, d) => a + d.runKm, 0).toFixed(1));

  // Remaining workload math
  const totalChaptersCount = trackChapters.length;
  const completedChaptersCount = trackChapters.filter((c) => chapterProgMap.get(c.id)?.status === 'completed').length;
  const remainingChapters = trackChapters.filter((c) => chapterProgMap.get(c.id)?.status !== 'completed');
  const remainingHours = Number(remainingChapters.reduce((a, c) => a + Number(c.estimatedHours || 2.5), 0).toFixed(1));

  let daysUntilExam: number | null = null;
  if (userRow.targetExamDate && /^\d{4}-\d{2}-\d{2}$/.test(userRow.targetExamDate)) {
    const diffMs = new Date(`${userRow.targetExamDate}T00:00:00Z`).getTime() - new Date(`${todayStr}T00:00:00Z`).getTime();
    daysUntilExam = Math.max(0, Math.ceil(diffMs / 86400000));
  }

  const recommendedDailyHours =
    daysUntilExam && daysUntilExam > 0
      ? Number(Math.min(8, Math.max(1.5, remainingHours / daysUntilExam)).toFixed(1))
      : Number(Math.max(1.5, plannedDailyMinutes / 60).toFixed(1));

  // Activity timeline for today
  const completedTodayTimeline: Array<{ kind: string; title: string; detail: string; timeLabel: string }> = [
    ...studyToday.map((l) => ({
      kind: l.activityType === 'mock_test' ? 'Mock Test' : l.activityType === 'revision' ? 'Revision' : 'Study',
      title: l.chapterTitle || `${l.subjectSlug.replace(/-/g, ' ')} session`,
      detail: l.mockScorePercent !== null ? `${l.minutesStudied} min · Score ${l.mockScorePercent}%` : `${l.minutesStudied} min logged`,
      timeLabel: new Date(l.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    })),
    ...fitnessToday.map((f) => ({
      kind: 'Fitness',
      title: `${f.runDistanceKm} km Run & Conditioning`,
      detail: `${f.pushups} push-ups · ${f.pullups} pull-ups${f.runTimeMinutes > 0 ? ` · ${f.runTimeMinutes} min` : ''}`,
      timeLabel: new Date(f.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    })),
    ...pdfsExploredToday.map((p) => ({
      kind: 'PDF Library',
      title: p.title,
      detail: p.action === 'download' ? 'Downloaded study PDF' : 'Previewed study PDF',
      timeLabel: new Date(p.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    })),
    ...videosCompletedToday.map((v) => ({
      kind: 'Video Lesson',
      title: v.title,
      detail: 'Marked as watched',
      timeLabel: v.completedAt ? new Date(v.completedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '',
    })),
    ...tasksCompletedToday.map((t) => ({
      kind: 'Task',
      title: t.title,
      detail: `Completed · ${t.plannedMinutes} min target`,
      timeLabel: t.completedAt ? new Date(t.completedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '',
    })),
  ];

  // Tomorrow suggested plan (realistic, capped at student's planned daily minutes!)
  const tomorrowStr = addDays(todayStr, 1);
  const weakSubjects = subjectBreakdown.filter((s) => s.isWeak).sort((a, b) => a.completionPercent - b.completionPercent);
  const suggestedTomorrow: Array<{ subjectSlug: string; title: string; plannedMinutes: number; reason: string }> = [];
  let budgetMinutes = Math.min(plannedDailyMinutes, 360);

  for (const pt of tasksPendingToday.slice(0, 2)) {
    const mins = Math.min(pt.plannedMinutes, budgetMinutes);
    if (mins >= 20) {
      suggestedTomorrow.push({
        subjectSlug: pt.subjectSlug,
        title: `Finish pending: ${pt.title}`,
        plannedMinutes: mins,
        reason: 'Carried over from incomplete daily task',
      });
      budgetMinutes -= mins;
    }
  }
  for (const ws of weakSubjects.slice(0, 2)) {
    if (budgetMinutes < 30) break;
    const nextTopic = ws.remainingChapterTitles[0] || `${ws.subjectName} revision`;
    const mins = Math.min(90, budgetMinutes);
    suggestedTomorrow.push({
      subjectSlug: ws.subjectSlug,
      title: `${ws.subjectName}: ${nextTopic}`,
      plannedMinutes: mins,
      reason: ws.avgScorePercent !== null ? `Recent average ${ws.avgScorePercent}% — strengthen fundamentals` : `Syllabus ${ws.completionPercent}% complete`,
    });
    budgetMinutes -= mins;
  }
  if (budgetMinutes >= 30) {
    suggestedTomorrow.push({
      subjectSlug: 'general-knowledge',
      title: 'Evening revision & 15-minute formula recall',
      plannedMinutes: Math.min(60, budgetMinutes),
      reason: 'Reinforces long-term retention for CEE readiness',
    });
  }

  return {
    date: todayStr,
    tomorrowDate: tomorrowStr,
    student: {
      fullName: userRow.fullName,
      email: userRow.email,
      selectedTrackSlug: userRow.selectedTrackSlug,
      preparationLevel: userRow.preparationLevel,
      targetExamDate: userRow.targetExamDate,
    },
    targets: {
      plannedDailyMinutes,
      targetRunKm,
      targetPushups,
      weeklyRevisionMinutes,
    },
    dailySummary: {
      plannedMinutes: plannedDailyMinutes,
      actualMinutes: actualDailyMinutes,
      remainingMinutes: Math.max(0, plannedDailyMinutes - actualDailyMinutes),
      lessonsCompletedCount: userChapterProg.filter((p) => p.status === 'completed' && toDateStr(new Date(p.updatedAt)) === todayStr).length,
      pdfsExploredCount: pdfsExploredToday.length,
      videosWatchedCount: videosCompletedToday.length,
      tasksCompletedCount: tasksCompletedToday.length,
      tasksPendingCount: tasksPendingToday.length,
      runKmToday,
      pushupsToday,
      bestRunTimeToday: bestRunTimeToday === Infinity ? null : bestRunTimeToday,
      mockTestsRecent: mockTestsRecent.slice(0, 5),
    },
    subjectBreakdown,
    completedTodayTimeline,
    pendingToday: {
      tasks: tasksPendingToday,
      weakSubjects: weakSubjects.map((w) => ({
        subjectName: w.subjectName,
        subjectSlug: w.subjectSlug,
        completionPercent: w.completionPercent,
        avgScorePercent: w.avgScorePercent,
      })),
      nextChapters: remainingChapters.slice(0, 5),
      fitnessPending: {
        runKmRemaining: Number(Math.max(0, targetRunKm - runKmToday).toFixed(2)),
        pushupsRemaining: Math.max(0, targetPushups - pushupsToday),
      },
    },
    workload: {
      totalChapters: totalChaptersCount,
      completedChapters: completedChaptersCount,
      remainingChapters: remainingChapters.length,
      syllabusCompletionPercent: totalChaptersCount ? Math.round((completedChaptersCount / totalChaptersCount) * 100) : 0,
      remainingHours,
      daysUntilExam,
      recommendedDailyHours,
      weeklyRevisionRemainingMinutes: Math.max(0, weeklyRevisionMinutes - weeklyRevisionLogged),
    },
    tomorrowPlan: suggestedTomorrow,
    weekly: {
      series: weeklySeries,
      totalMinutes: totalWeeklyMinutes,
      avgDailyMinutes: avgDailyMinutesWeek,
      bestDay,
      weakestDay,
      revisionMinutesLogged: weeklyRevisionLogged,
    },
    monthly: {
      series: monthlySeries,
      totalMinutes: totalMonthlyMinutes,
      prevMonthMinutes,
      deltaMinutes: totalMonthlyMinutes - prevMonthMinutes,
      activeStudyDays: activeStudyDaysMonth,
      totalRunKm: totalRunKmMonth,
    },
    recentTasks: todayTasks,
    chaptersWithProgress: trackChapters.map((ch) => {
      const prog = chapterProgMap.get(ch.id);
      return {
        ...ch,
        status: prog?.status ?? 'pending',
        scorePercent: prog?.scorePercent ?? null,
        notes: prog?.notes ?? '',
      };
    }),
  };
}
