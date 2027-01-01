import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  chapterProgress,
  eligibilityChecks,
  membershipRecords,
  pdfDownloadLogs,
  studyLogs,
  users,
  videoWatchHistory,
} from '../db/schema.ts';

export interface MembershipStage {
  key: string;
  label: string;
  weight: number;
  completed: boolean;
  detail: string;
}

/**
 * Server-authoritative 5-stage membership progress calculation.
 * Never trusts client-submitted progress percentages.
 */
export async function computeAndSaveMembership(userId: number) {
  const [userRow] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!userRow) throw new Error('User not found.');

  const [existing] = await db.select().from(membershipRecords).where(eq(membershipRecords.userId, userId)).limit(1);

  const [chDone, pdfs, videos, mocks, checks] = await Promise.all([
    db.select({ id: chapterProgress.id, status: chapterProgress.status }).from(chapterProgress).where(eq(chapterProgress.userId, userId)),
    db.select({ id: pdfDownloadLogs.id }).from(pdfDownloadLogs).where(eq(pdfDownloadLogs.userId, userId)).limit(1),
    db.select({ id: videoWatchHistory.id, watchStatus: videoWatchHistory.watchStatus }).from(videoWatchHistory).where(eq(videoWatchHistory.userId, userId)),
    db.select({ id: studyLogs.id, activityType: studyLogs.activityType }).from(studyLogs).where(eq(studyLogs.userId, userId)),
    db.select({ id: eligibilityChecks.id }).from(eligibilityChecks).where(eq(eligibilityChecks.userId, userId)).limit(1),
  ]);

  const completedChapters = chDone.filter((c) => c.status === 'completed').length;
  const completedVideos = videos.filter((v) => v.watchStatus === 'completed').length;
  const mockCount = mocks.filter((m) => m.activityType === 'mock_test').length;

  const introDone = userRow.isFirstTimeOnboardingDone;
  const profileDone = Boolean(userRow.fullName && userRow.state && userRow.educationLevel);
  const trackDone = Boolean(userRow.selectedTrackSlug);
  const learningDone = completedChapters >= 1 || pdfs.length >= 1 || completedVideos >= 1;
  const assessmentDone = mockCount >= 1 || checks.length >= 1;

  const stages: MembershipStage[] = [
    { key: 'intro', label: 'Welcome Orientation Completed', weight: 15, completed: introDone, detail: introDone ? 'Induction finished' : 'Finish the 6-step welcome briefing' },
    { key: 'profile', label: 'Student Profile Completed', weight: 20, completed: profileDone, detail: profileDone ? 'Name, state & education saved' : 'Add your state and education in Profile' },
    { key: 'track', label: 'Recruitment Track Selected', weight: 15, completed: trackDone, detail: trackDone ? `Active: ${userRow.selectedTrackSlug}` : 'Choose a recruitment track' },
    { key: 'learning', label: 'Learning Activity Completed', weight: 30, completed: learningDone, detail: learningDone ? 'PDF, chapter, or video activity logged' : 'Read a PDF, finish a chapter, or watch a lesson' },
    { key: 'assessment', label: 'Assessment or Eligibility Check', weight: 20, completed: assessmentDone, detail: assessmentDone ? 'Completed' : 'Run the Eligibility Checker or log a Mock Test' },
  ];

  const calculatedPercent = stages.reduce((sum, s) => sum + (s.completed ? s.weight : 0), 0);
  const finalPercent = existing?.adminOverride ? 100 : calculatedPercent;
  const status = finalPercent >= 100 ? 'active_member' : 'in_progress';

  const [saved] = await db
    .insert(membershipRecords)
    .values({
      userId,
      status,
      progressPercent: finalPercent,
      stageBreakdown: stages,
      unlockedAt: status === 'active_member' ? new Date() : null,
    })
    .onConflictDoUpdate({
      target: membershipRecords.userId,
      set: {
        status,
        progressPercent: finalPercent,
        stageBreakdown: stages,
        unlockedAt: status === 'active_member' ? existing?.unlockedAt ?? new Date() : null,
        updatedAt: new Date(),
      },
    })
    .returning();

  return saved;
}
