import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { z } from 'zod';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import * as dotenv from 'dotenv';

import { db } from './src/db/index.ts';
import {
  admitCardAlerts,
  auditLogs,
  bookmarks,
  chapterProgress,
  dailyTargets,
  dailyTasks,
  documentChecklistItems,
  eligibilityChecks,
  examDates,
  executiveAssignments,
  executives,
  faqs,
  fitnessLogs,
  historyArticles,
  historyCategories,
  historyTimeline,
  mediaLibrary,
  membershipRecords,
  notificationReads,
  notifications,
  onboardingProgress,
  pdfDownloadLogs,
  preparationRoadmaps,
  recruitmentCategories,
  recruitmentTracks,
  recruitmentUpdates,
  studentActivityHistory,
  studyLogs,
  studyMaterials,
  subjects,
  subscriptionPlans,
  supportReplies,
  supportRequests,
  syllabusChapters,
  userDocumentStatus,
  users,
  videoWatchHistory,
  welcomeContent,
  youtubeVideos,
} from './src/db/schema.ts';
import { ensureSeeded, getAdminStats } from './src/db/seed.ts';
import { requireAdmin, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { buildStudyMaterialPdfBuffer } from './src/lib/pdf-generator.ts';
import { buildStudentProgressReport } from './src/lib/report-engine.ts';
import { evaluateEligibility } from './src/lib/eligibility-engine.ts';
import { computeAndSaveMembership } from './src/lib/membership-engine.ts';
import recruitmentAssistanceRouter, { isRazorpayConfigured } from './src/routes/recruitment-assistance.ts';
import learningExamRouter from './src/routes/learning-exam.ts';
import founderRouter from './src/routes/founder.ts';

dotenv.config();

const app = express();
app.use(
  express.json({
    limit: '4mb',
    verify: (req: express.Request & { rawBody?: Buffer }, _res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use('/api', recruitmentAssistanceRouter);
app.use('/api', learningExamRouter);
app.use('/api', founderRouter);

// Safe upload directories
const UPLOAD_ROOT = path.resolve(process.cwd(), 'uploads');
const PDF_UPLOAD_DIR = path.join(UPLOAD_ROOT, 'pdfs');
const IMAGE_UPLOAD_DIR = path.join(UPLOAD_ROOT, 'images');
fs.mkdirSync(PDF_UPLOAD_DIR, { recursive: true });
fs.mkdirSync(IMAGE_UPLOAD_DIR, { recursive: true });

function safeUrlOrPath(raw: string): string {
  const value = raw.trim();
  if (!value) return '';
  if (value.startsWith('/src/assets/images/') || value.startsWith('/uploads/')) return value;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function extractYouTubeEmbedId(inputUrl: string): string | null {
  try {
    const u = new URL(inputUrl.trim());
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').trim();
      return /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v && /^[A-Za-z0-9_-]{6,20}$/.test(v)) return v;
      const parts = u.pathname.split('/').filter(Boolean);
      const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts');
      if (embedIdx >= 0 && parts[embedIdx + 1] && /^[A-Za-z0-9_-]{6,20}$/.test(parts[embedIdx + 1])) {
        return parts[embedIdx + 1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

const pdfUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, PDF_UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() === '.pdf' ? '.pdf' : '.pdf';
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed.'));
    }
  },
});

const imageUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, IMAGE_UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.avif'];
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${crypto.randomUUID()}${allowed.includes(ext) ? ext : '.jpg'}`);
    },
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed.'));
    }
  },
});

// Serve safely confined uploaded images (PDFs go through authenticated/logged routes)
app.get('/uploads/images/:filename', (req, res) => {
  const safeName = path.basename(req.params.filename);
  const resolved = path.resolve(IMAGE_UPLOAD_DIR, safeName);
  if (!resolved.startsWith(IMAGE_UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Image not found.' });
    return;
  }
  res.sendFile(resolved);
});

// Serve standalone PHP/MySQL project archive as a real downloadable ZIP
app.get('/downloads/sangharsh-battalion-php.zip', (_req, res) => {
  const zipPath = path.resolve(process.cwd(), 'public', 'downloads', 'sangharsh-battalion-php.zip');
  if (!fs.existsSync(zipPath)) {
    res.status(404).json({ error: 'ZIP export not found.' });
    return;
  }
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.download(zipPath, 'sangharsh-battalion-php.zip');
});

// Serve complete VS Code-ready full-stack project archive (no secrets / no node_modules)
app.get('/downloads/sangharsh-battalion-full-project.zip', (_req, res) => {
  const zipPath = path.resolve(process.cwd(), 'public', 'downloads', 'sangharsh-battalion-full-project.zip');
  if (!fs.existsSync(zipPath)) {
    res.status(404).json({ error: 'Full project ZIP export not found.' });
    return;
  }
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.download(zipPath, 'sangharsh-battalion-full-project.zip');
});

async function logActivity(userId: number, eventType: string, title: string, detail = '') {
  try {
    await db.insert(studentActivityHistory).values({ userId, eventType, title, detail });
  } catch (err) {
    console.error('Activity log failed:', err);
  }
}

async function logAudit(actor: typeof users.$inferSelect | undefined, action: string, target: string, detail = '') {
  try {
    await db.insert(auditLogs).values({ actorId: actor?.id ?? null, actorEmail: actor?.email ?? '', action, target, detail });
  } catch (err) {
    console.error('Audit log failed:', err);
  }
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Bootstrap public overview & trigger idempotent seed on first request
app.get('/api/bootstrap', async (_req, res) => {
  try {
    await ensureSeeded();
    const [
      welcomeRows,
      tracks,
      categories,
      articles,
      timeline,
      media,
      subjectList,
      materials,
      videos,
      roadmaps,
      examDateList,
      faqList,
      docItems,
      recCats,
      plans,
      recUpdates,
      alerts,
    ] = await Promise.all([
      db.select().from(welcomeContent).limit(1),
      db.select().from(recruitmentTracks).where(eq(recruitmentTracks.isPublished, true)).orderBy(asc(recruitmentTracks.sortOrder)),
      db.select().from(historyCategories).orderBy(asc(historyCategories.sortOrder)),
      db.select().from(historyArticles).where(eq(historyArticles.isPublished, true)).orderBy(asc(historyArticles.sortOrder)),
      db.select().from(historyTimeline).orderBy(asc(historyTimeline.sortYear)),
      db.select().from(mediaLibrary).where(eq(mediaLibrary.isPublished, true)).orderBy(asc(mediaLibrary.id)),
      db.select().from(subjects).orderBy(asc(subjects.sortOrder)),
      db.select().from(studyMaterials).where(eq(studyMaterials.isPublished, true)).orderBy(desc(studyMaterials.lastUpdated)),
      db.select().from(youtubeVideos).where(eq(youtubeVideos.isPublished, true)).orderBy(desc(youtubeVideos.createdAt)),
      db.select().from(preparationRoadmaps).orderBy(asc(preparationRoadmaps.phaseNumber)),
      db.select().from(examDates).orderBy(asc(examDates.examDate)),
      db.select().from(faqs).orderBy(asc(faqs.sortOrder)),
      db.select().from(documentChecklistItems).orderBy(asc(documentChecklistItems.sortOrder)),
      db.select().from(recruitmentCategories).where(eq(recruitmentCategories.isActive, true)).orderBy(asc(recruitmentCategories.sortOrder)),
      db.select().from(subscriptionPlans).where(eq(subscriptionPlans.isActive, true)).orderBy(asc(subscriptionPlans.sortOrder)),
      db.select().from(recruitmentUpdates).where(eq(recruitmentUpdates.isArchived, false)).orderBy(desc(recruitmentUpdates.publishedDate), desc(recruitmentUpdates.id)),
      db.select().from(admitCardAlerts).orderBy(desc(admitCardAlerts.lastVerifiedDate), desc(admitCardAlerts.id)),
    ]);

    const catNameMap = new Map(recCats.map((c) => [c.id, c.name]));

    res.json({
      welcomeContent: welcomeRows[0] ?? null,
      tracks,
      historyCategories: categories,
      historyArticles: articles,
      historyTimeline: timeline,
      mediaLibrary: media,
      subjects: subjectList,
      studyMaterials: materials.map(({ storedFilePath: _hidden, ...rest }) => rest),
      youtubeVideos: videos,
      roadmaps,
      examDates: examDateList,
      faqs: faqList,
      documentChecklistItems: docItems,
      recruitmentCategories: recCats,
      subscriptionPlans: plans,
      recruitmentUpdates: recUpdates.map((u) => ({ ...u, categoryName: u.categoryId ? catNameMap.get(u.categoryId) ?? null : null })),
      admitCardAlerts: [],
      paymentsConfigured: isRazorpayConfigured(),
    });
  } catch (error) {
    console.error('Bootstrap failed:', error);
    res.status(500).json({ error: 'Unable to load platform data right now.' });
  }
});

// Auth profile & first-time welcome onboarding
app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const u = req.dbUser!;
    const [
      onboardingRows,
      targetRows,
      userBookmarks,
      watchRows,
      pdfRows,
      historyRows,
      membership,
      assignedExecRows,
      allExecs,
      allNotifs,
      readNotifs,
      docStatuses,
      eligHistory,
    ] = await Promise.all([
      db.select().from(onboardingProgress).where(eq(onboardingProgress.userId, u.id)).limit(1),
      db.select().from(dailyTargets).where(eq(dailyTargets.userId, u.id)).limit(1),
      db.select().from(bookmarks).where(eq(bookmarks.userId, u.id)),
      db.select().from(videoWatchHistory).where(eq(videoWatchHistory.userId, u.id)),
      db.select({
        id: pdfDownloadLogs.id,
        materialId: pdfDownloadLogs.materialId,
        action: pdfDownloadLogs.action,
        createdAt: pdfDownloadLogs.createdAt,
        title: studyMaterials.title,
      })
        .from(pdfDownloadLogs)
        .innerJoin(studyMaterials, eq(pdfDownloadLogs.materialId, studyMaterials.id))
        .where(eq(pdfDownloadLogs.userId, u.id))
        .orderBy(desc(pdfDownloadLogs.createdAt))
        .limit(20),
      db.select().from(studentActivityHistory).where(eq(studentActivityHistory.userId, u.id)).orderBy(desc(studentActivityHistory.createdAt)).limit(40),
      computeAndSaveMembership(u.id),
      db.select({ exec: executives })
        .from(executiveAssignments)
        .innerJoin(executives, eq(executiveAssignments.executiveId, executives.id))
        .where(eq(executiveAssignments.userId, u.id))
        .limit(1),
      db.select().from(executives).where(eq(executives.isActive, true)).orderBy(asc(executives.id)).limit(1),
      db.select().from(notifications).where(eq(notifications.isPublished, true)).orderBy(desc(notifications.createdAt)).limit(30),
      db.select().from(notificationReads).where(eq(notificationReads.userId, u.id)),
      db.select().from(userDocumentStatus).where(eq(userDocumentStatus.userId, u.id)),
      db.select().from(eligibilityChecks).where(eq(eligibilityChecks.userId, u.id)).orderBy(desc(eligibilityChecks.createdAt)).limit(5),
    ]);

    let onboarding = onboardingRows[0];
    if (!onboarding) {
      const created = await db.insert(onboardingProgress).values({ userId: u.id, currentStep: 1, completedSteps: [] }).returning();
      onboarding = created[0];
      await logActivity(u.id, 'registration', 'Joined Sangharsh Battalion', `Account created with email ${u.email}`);
    }

    const readSet = new Set(readNotifs.map((r) => r.notificationId));
    const userNotifications = allNotifs
      .filter((n) => n.trackSlug === 'all' || n.trackSlug === u.selectedTrackSlug)
      .map((n) => ({ ...n, isRead: readSet.has(n.id) }));

    res.json({
      user: u,
      onboarding,
      targets: targetRows[0] ?? { plannedStudyMinutes: 300, targetRunKm: 5, targetPushups: 50, weeklyRevisionMinutes: 240 },
      bookmarks: userBookmarks,
      watchHistory: watchRows,
      recentPdfLogs: pdfRows,
      activityHistory: historyRows,
      membership,
      assignedExecutive: assignedExecRows[0]?.exec ?? allExecs[0] ?? null,
      notifications: userNotifications,
      documentStatuses: docStatuses,
      eligibilityHistory: eligHistory,
    });
  } catch (error) {
    console.error('GET /api/auth/me error:', error);
    res.status(500).json({ error: 'Unable to load account details.' });
  }
});

const profileSchema = z.object({
  fullName: z.string().min(2).max(80).optional(),
  selectedTrackSlug: z.string().min(2).max(50).optional(),
  preparationLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  phone: z.string().max(25).optional(),
  state: z.string().max(60).optional(),
  city: z.string().max(60).optional(),
  educationLevel: z.string().max(80).optional(),
  fitnessGoal: z.string().max(120).optional(),
  targetExamDate: z.string().max(20).optional(),
  plannedStudyMinutes: z.number().int().min(30).max(720).optional(),
  targetRunKm: z.number().min(0.5).max(30).optional(),
  targetPushups: z.number().int().min(5).max(300).optional(),
});

app.put('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = profileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid profile details provided.' });
      return;
    }
    const u = req.dbUser!;
    const data = parsed.data;
    const isNowComplete = Boolean((data.fullName ?? u.fullName) && (data.state ?? u.state));

    const [updated] = await db
      .update(users)
      .set({
        fullName: data.fullName ?? u.fullName,
        selectedTrackSlug: data.selectedTrackSlug ?? u.selectedTrackSlug,
        preparationLevel: data.preparationLevel ?? u.preparationLevel,
        phone: data.phone ?? u.phone,
        state: data.state ?? u.state,
        city: data.city ?? u.city,
        educationLevel: data.educationLevel ?? u.educationLevel,
        fitnessGoal: data.fitnessGoal ?? u.fitnessGoal,
        targetExamDate: data.targetExamDate ?? u.targetExamDate,
        profileCompletedAt: u.profileCompletedAt ?? (isNowComplete ? new Date() : null),
        updatedAt: new Date(),
      })
      .where(eq(users.id, u.id))
      .returning();

    if (data.plannedStudyMinutes !== undefined || data.targetRunKm !== undefined || data.targetPushups !== undefined) {
      await db
        .insert(dailyTargets)
        .values({
          userId: u.id,
          plannedStudyMinutes: data.plannedStudyMinutes ?? 300,
          targetRunKm: data.targetRunKm ?? 5,
          targetPushups: data.targetPushups ?? 50,
        })
        .onConflictDoUpdate({
          target: dailyTargets.userId,
          set: {
            plannedStudyMinutes: data.plannedStudyMinutes ?? 300,
            targetRunKm: data.targetRunKm ?? 5,
            targetPushups: data.targetPushups ?? 50,
            updatedAt: new Date(),
          },
        });
    }

    await logActivity(u.id, 'profile', 'Updated student profile', `Track: ${updated.selectedTrackSlug}`);
    res.json({ user: updated });
  } catch (error) {
    console.error('Profile update failed:', error);
    res.status(500).json({ error: 'Could not save profile changes.' });
  }
});

app.put('/api/onboarding', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      currentStep: z.number().int().min(1).max(6),
      completedSteps: z.array(z.number().int().min(1).max(6)).max(6),
      goalsSummary: z.string().max(400).optional(),
      markComplete: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid onboarding step payload.' });
      return;
    }
    const u = req.dbUser!;
    const { currentStep, completedSteps, goalsSummary, markComplete } = parsed.data;
    const uniqueSteps = Array.from(new Set(completedSteps)).sort((a, b) => a - b);

    const [saved] = await db
      .insert(onboardingProgress)
      .values({
        userId: u.id,
        currentStep,
        completedSteps: uniqueSteps,
        goalsSummary: goalsSummary ?? '',
        completedAt: markComplete ? new Date() : null,
      })
      .onConflictDoUpdate({
        target: onboardingProgress.userId,
        set: {
          currentStep,
          completedSteps: uniqueSteps,
          goalsSummary: goalsSummary ?? '',
          completedAt: markComplete ? new Date() : undefined,
          updatedAt: new Date(),
        },
      })
      .returning();

    if (markComplete) {
      await db
        .update(users)
        .set({ isFirstTimeOnboardingDone: true, updatedAt: new Date() })
        .where(eq(users.id, u.id));
      await logActivity(u.id, 'onboarding', 'Completed first-time welcome onboarding', goalsSummary || 'Ready for daily preparation');
    }

    res.json({ onboarding: saved, isFirstTimeOnboardingDone: markComplete ? true : u.isFirstTimeOnboardingDone });
  } catch (error) {
    console.error('Onboarding update failed:', error);
    res.status(500).json({ error: 'Failed to save onboarding progress.' });
  }
});

// Study Materials PDF Preview & Download (streams real PDF bytes!)
app.get('/api/materials/:id/pdf', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid material ID.' });
      return;
    }
    const mode = req.query.mode === 'download' ? 'download' : 'preview';
    const [material] = await db.select().from(studyMaterials).where(eq(studyMaterials.id, id)).limit(1);
    if (!material || !material.isPublished) {
      res.status(404).json({ error: 'Study material not found.' });
      return;
    }

    const safeFileName = material.fileName.replace(/[^A-Za-z0-9._-]/g, '_');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${mode === 'download' ? 'attachment' : 'inline'}; filename="${safeFileName}"`);

    if (material.storedFilePath) {
      const resolved = path.resolve(PDF_UPLOAD_DIR, path.basename(material.storedFilePath));
      if (resolved.startsWith(PDF_UPLOAD_DIR + path.sep) && fs.existsSync(resolved)) {
        res.sendFile(resolved);
        return;
      }
    }

    const pdfBuf = buildStudyMaterialPdfBuffer({
      title: material.title,
      description: material.description,
      category: material.category,
      trackSlug: material.trackSlug,
      subjectSlug: material.subjectSlug,
      language: material.language,
      authorSource: material.authorSource,
      version: material.version,
      pdfSections: material.pdfSections,
    });
    res.send(pdfBuf);
  } catch (error) {
    console.error('PDF serve failed:', error);
    res.status(500).json({ error: 'Unable to generate PDF document.' });
  }
});

app.post('/api/materials/:id/log', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const action = req.body?.action === 'download' ? 'download' : 'preview';
    const [material] = await db.select().from(studyMaterials).where(eq(studyMaterials.id, id)).limit(1);
    if (!material) {
      res.status(404).json({ error: 'Material not found.' });
      return;
    }
    await db.insert(pdfDownloadLogs).values({ userId: req.dbUser!.id, materialId: id, action });
    if (action === 'download') {
      await db.update(studyMaterials).set({ downloadCount: sql`${studyMaterials.downloadCount} + 1` }).where(eq(studyMaterials.id, id));
      await logActivity(req.dbUser!.id, 'pdf_download', `Downloaded PDF: ${material.title}`, material.category);
    }
    res.json({ ok: true });
  } catch (error) {
    console.error('PDF log failed:', error);
    res.status(500).json({ error: 'Could not log material activity.' });
  }
});

// YouTube Watch History
app.post('/api/videos/:id/watch', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const status = req.body?.status === 'completed' ? 'completed' : 'opened';
    const [video] = await db.select().from(youtubeVideos).where(eq(youtubeVideos.id, id)).limit(1);
    if (!video) {
      res.status(404).json({ error: 'Video not found.' });
      return;
    }
    const [saved] = await db
      .insert(videoWatchHistory)
      .values({
        userId: req.dbUser!.id,
        videoId: id,
        watchStatus: status,
        lastOpenedAt: new Date(),
        completedAt: status === 'completed' ? new Date() : null,
      })
      .onConflictDoUpdate({
        target: [videoWatchHistory.userId, videoWatchHistory.videoId],
        set: {
          watchStatus: status,
          lastOpenedAt: new Date(),
          completedAt: status === 'completed' ? new Date() : undefined,
        },
      })
      .returning();

    if (status === 'completed') {
      await logActivity(req.dbUser!.id, 'video_completed', `Completed video: ${video.title}`, video.channelName);
    }
    res.json({ watch: saved });
  } catch (error) {
    console.error('Watch history save failed:', error);
    res.status(500).json({ error: 'Could not save watch history.' });
  }
});

// Bookmarks
app.post('/api/bookmarks/toggle', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      itemType: z.enum(['pdf', 'video', 'article', 'lesson', 'question']),
      itemId: z.number().int().positive(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid bookmark request.' });
      return;
    }
    const { itemType, itemId } = parsed.data;
    const existing = await db
      .select()
      .from(bookmarks)
      .where(and(eq(bookmarks.userId, req.dbUser!.id), eq(bookmarks.itemType, itemType), eq(bookmarks.itemId, itemId)))
      .limit(1);

    if (existing[0]) {
      await db.delete(bookmarks).where(eq(bookmarks.id, existing[0].id));
      res.json({ bookmarked: false });
      return;
    }
    await db.insert(bookmarks).values({ userId: req.dbUser!.id, itemType, itemId });
    res.json({ bookmarked: true });
  } catch (error) {
    console.error('Bookmark toggle failed:', error);
    res.status(500).json({ error: 'Could not update bookmark.' });
  }
});

// Daily Progress Report & Logs
app.get('/api/progress/report', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dateParam = typeof req.query.date === 'string' ? req.query.date : undefined;
    const report = await buildStudentProgressReport(req.dbUser!.id, dateParam);
    res.json({ report });
  } catch (error) {
    console.error('Progress report error:', error);
    res.status(500).json({ error: 'Could not calculate your progress report.' });
  }
});

app.post('/api/progress/study-logs', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      subjectSlug: z.string().min(2).max(50),
      chapterTitle: z.string().max(120).optional(),
      minutesStudied: z.number().int().min(5).max(720),
      activityType: z.enum(['study', 'revision', 'mock_test']),
      mockScorePercent: z.number().int().min(0).max(100).nullable().optional(),
      notes: z.string().max(300).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter valid study session details.' });
      return;
    }
    const [created] = await db
      .insert(studyLogs)
      .values({ userId: req.dbUser!.id, ...parsed.data, chapterTitle: parsed.data.chapterTitle ?? '', notes: parsed.data.notes ?? '' })
      .returning();
    await logActivity(
      req.dbUser!.id,
      'study_log',
      `Logged ${parsed.data.minutesStudied} min (${parsed.data.subjectSlug})`,
      parsed.data.chapterTitle || parsed.data.activityType
    );
    res.status(201).json({ log: created });
  } catch (error) {
    console.error('Study log error:', error);
    res.status(500).json({ error: 'Unable to record study session.' });
  }
});

app.post('/api/progress/fitness-logs', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      runDistanceKm: z.number().min(0).max(42),
      runTimeMinutes: z.number().min(0).max(240),
      pushups: z.number().int().min(0).max(500),
      pullups: z.number().int().min(0).max(100),
      longJumpFeet: z.number().min(0).max(30).optional(),
      obstacleDone: z.boolean().optional(),
      notes: z.string().max(300).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter valid fitness measurements.' });
      return;
    }
    const [created] = await db
      .insert(fitnessLogs)
      .values({
        userId: req.dbUser!.id,
        ...parsed.data,
        longJumpFeet: parsed.data.longJumpFeet ?? 0,
        obstacleDone: parsed.data.obstacleDone ?? false,
        notes: parsed.data.notes ?? '',
      })
      .returning();
    await logActivity(
      req.dbUser!.id,
      'fitness_log',
      `Recorded ${parsed.data.runDistanceKm} km run`,
      `${parsed.data.pushups} push-ups · ${parsed.data.pullups} pull-ups`
    );
    res.status(201).json({ log: created });
  } catch (error) {
    console.error('Fitness log error:', error);
    res.status(500).json({ error: 'Unable to record fitness session.' });
  }
});

app.post('/api/progress/chapters/:chapterId', requireAuth, async (req: AuthRequest, res) => {
  try {
    const chapterId = Number(req.params.chapterId);
    const schema = z.object({
      status: z.enum(['pending', 'in_progress', 'completed']),
      scorePercent: z.number().int().min(0).max(100).nullable().optional(),
      notes: z.string().max(300).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!Number.isInteger(chapterId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid chapter update.' });
      return;
    }
    const [chapter] = await db.select().from(syllabusChapters).where(eq(syllabusChapters.id, chapterId)).limit(1);
    if (!chapter) {
      res.status(404).json({ error: 'Chapter not found.' });
      return;
    }
    const [saved] = await db
      .insert(chapterProgress)
      .values({
        userId: req.dbUser!.id,
        chapterId,
        status: parsed.data.status,
        scorePercent: parsed.data.scorePercent ?? null,
        notes: parsed.data.notes ?? '',
      })
      .onConflictDoUpdate({
        target: [chapterProgress.userId, chapterProgress.chapterId],
        set: {
          status: parsed.data.status,
          scorePercent: parsed.data.scorePercent ?? null,
          notes: parsed.data.notes ?? '',
          updatedAt: new Date(),
        },
      })
      .returning();
    if (parsed.data.status === 'completed') {
      await logActivity(req.dbUser!.id, 'chapter_completed', `Completed chapter: ${chapter.title}`, chapter.subjectSlug);
    }
    res.json({ progress: saved });
  } catch (error) {
    console.error('Chapter progress update error:', error);
    res.status(500).json({ error: 'Could not update chapter status.' });
  }
});

app.post('/api/progress/tasks', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      taskDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      subjectSlug: z.string().min(2).max(50),
      title: z.string().min(2).max(160),
      plannedMinutes: z.number().int().min(10).max(480),
      priority: z.enum(['high', 'normal']).optional(),
      isSuggested: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid task details.' });
      return;
    }
    const [created] = await db
      .insert(dailyTasks)
      .values({
        userId: req.dbUser!.id,
        taskDate: parsed.data.taskDate,
        subjectSlug: parsed.data.subjectSlug,
        title: parsed.data.title,
        plannedMinutes: parsed.data.plannedMinutes,
        priority: parsed.data.priority ?? 'normal',
        isSuggested: parsed.data.isSuggested ?? false,
      })
      .returning();
    res.status(201).json({ task: created });
  } catch (error) {
    console.error('Task create error:', error);
    res.status(500).json({ error: 'Could not create task.' });
  }
});

app.patch('/api/progress/tasks/:taskId', requireAuth, async (req: AuthRequest, res) => {
  try {
    const taskId = Number(req.params.taskId);
    const status = req.body?.status === 'completed' ? 'completed' : 'pending';
    const [updated] = await db
      .update(dailyTasks)
      .set({ status, completedAt: status === 'completed' ? new Date() : null })
      .where(and(eq(dailyTasks.id, taskId), eq(dailyTasks.userId, req.dbUser!.id)))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    res.json({ task: updated });
  } catch (error) {
    console.error('Task patch error:', error);
    res.status(500).json({ error: 'Could not update task.' });
  }
});

app.delete('/api/progress/tasks/:taskId', requireAuth, async (req: AuthRequest, res) => {
  try {
    const taskId = Number(req.params.taskId);
    await db.delete(dailyTasks).where(and(eq(dailyTasks.id, taskId), eq(dailyTasks.userId, req.dbUser!.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('Task delete error:', error);
    res.status(500).json({ error: 'Could not delete task.' });
  }
});

// ==================== ELIGIBILITY CHECKER, DOCUMENTS, NOTIFICATIONS ====================
app.post('/api/eligibility/check', async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      dob: z.string().max(20).optional(),
      ageYears: z.number().min(14).max(55),
      educationLevel: z.enum(['8th', '10th', '12th-arts', '12th-pcm', 'iti-diploma', 'graduate', 'engineering']),
      aggregatePercent: z.number().min(0).max(100),
      englishPercent: z.number().min(0).max(100).default(0),
      mathsPercent: z.number().min(0).max(100).default(0),
      pcmAggregatePercent: z.number().min(0).max(100).default(0),
      heightCm: z.number().min(130).max(220).default(170),
      weightKg: z.number().min(30).max(160).default(60),
      chestCm: z.number().min(60).max(130).default(77),
      isEmployed: z.boolean().default(false),
      isUnmarried: z.boolean().default(true),
      hasJeeMain: z.boolean().default(false),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter valid age, education, and measurement values.' });
      return;
    }

    const evaluation = evaluateEligibility(parsed.data);

    // Optional auth check: save result to student history when Bearer token is valid
    const authHeader = req.headers.authorization;
    let savedId: number | null = null;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const { adminAuth } = await import('./src/lib/firebase-admin.ts');
        const decoded = await adminAuth.verifyIdToken(authHeader.slice(7).trim());
        const [u] = await db.select().from(users).where(eq(users.uid, decoded.uid)).limit(1);
        if (u) {
          const [row] = await db
            .insert(eligibilityChecks)
            .values({
              userId: u.id,
              dob: parsed.data.dob ?? '',
              ageYears: parsed.data.ageYears,
              educationLevel: parsed.data.educationLevel,
              aggregatePercent: parsed.data.aggregatePercent,
              englishPercent: parsed.data.englishPercent,
              mathsPercent: parsed.data.mathsPercent,
              pcmAggregatePercent: parsed.data.pcmAggregatePercent,
              heightCm: parsed.data.heightCm,
              weightKg: parsed.data.weightKg,
              chestCm: parsed.data.chestCm,
              bmi: evaluation.bmi,
              isEmployed: parsed.data.isEmployed,
              isUnmarried: parsed.data.isUnmarried,
              hasJeeMain: parsed.data.hasJeeMain,
              eligibleCount: evaluation.eligibleCount,
              resultsJson: evaluation.results,
            })
            .returning();
          savedId = row.id;
          await logActivity(u.id, 'eligibility_check', `Checked eligibility (${evaluation.eligibleCount} eligible tracks)`, `Age ${parsed.data.ageYears.toFixed(1)} yrs · BMI ${evaluation.bmi}`);
          await computeAndSaveMembership(u.id);
        }
      } catch {
        // Anonymous eligibility evaluation still works seamlessly
      }
    }

    res.json({ ...evaluation, savedId });
  } catch (error) {
    console.error('Eligibility check failed:', error);
    res.status(500).json({ error: 'Unable to evaluate eligibility right now.' });
  }
});

app.post('/api/documents/:id/toggle', requireAuth, async (req: AuthRequest, res) => {
  try {
    const documentId = Number(req.params.id);
    const isReady = Boolean(req.body?.isReady);
    if (!Number.isInteger(documentId) || documentId <= 0) {
      res.status(400).json({ error: 'Invalid document ID.' });
      return;
    }
    const [saved] = await db
      .insert(userDocumentStatus)
      .values({ userId: req.dbUser!.id, documentId, isReady })
      .onConflictDoUpdate({
        target: [userDocumentStatus.userId, userDocumentStatus.documentId],
        set: { isReady, updatedAt: new Date() },
      })
      .returning();
    res.json({ documentStatus: saved });
  } catch (error) {
    console.error('Document toggle failed:', error);
    res.status(500).json({ error: 'Could not update document status.' });
  }
});

app.post('/api/notifications/:id/read', requireAuth, async (req: AuthRequest, res) => {
  try {
    const notificationId = Number(req.params.id);
    await db
      .insert(notificationReads)
      .values({ userId: req.dbUser!.id, notificationId })
      .onConflictDoNothing();
    res.json({ ok: true });
  } catch (error) {
    console.error('Notification read mark failed:', error);
    res.status(500).json({ error: 'Could not mark notification read.' });
  }
});

// Support Requests & Replies
app.post('/api/support', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({ subject: z.string().min(3).max(120), message: z.string().min(10).max(1500) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please include a clear subject and message.' });
      return;
    }
    const [ticket] = await db.insert(supportRequests).values({ userId: req.dbUser!.id, ...parsed.data }).returning();
    await logActivity(req.dbUser!.id, 'support', `Support request submitted: ${parsed.data.subject}`);
    res.status(201).json({ ticket });
  } catch (error) {
    console.error('Support request error:', error);
    res.status(500).json({ error: 'Could not submit request.' });
  }
});

app.get('/api/support/mine', requireAuth, async (req: AuthRequest, res) => {
  const rows = await db.select().from(supportRequests).where(eq(supportRequests.userId, req.dbUser!.id)).orderBy(desc(supportRequests.createdAt));
  const replies = await db.select().from(supportReplies).orderBy(asc(supportReplies.createdAt));
  const withReplies = rows.map((t) => ({ ...t, replies: replies.filter((r) => r.ticketId === t.id) }));
  res.json({ requests: withReplies });
});

app.post('/api/support/:ticketId/reply', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ticketId = Number(req.params.ticketId);
    const message = String(req.body?.message ?? '').trim();
    if (!Number.isInteger(ticketId) || message.length < 2) {
      res.status(400).json({ error: 'Please enter a reply message.' });
      return;
    }
    const [ticket] = await db.select().from(supportRequests).where(eq(supportRequests.id, ticketId)).limit(1);
    if (!ticket) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    if (req.dbUser!.role !== 'admin' && ticket.userId !== req.dbUser!.id) {
      res.status(403).json({ error: 'Not authorized to reply on this ticket.' });
      return;
    }
    const [reply] = await db.insert(supportReplies).values({
      ticketId,
      authorId: req.dbUser!.id,
      authorRole: req.dbUser!.role === 'admin' ? 'admin' : 'student',
      message,
    }).returning();
    if (req.dbUser!.role === 'admin' && req.body?.resolve) {
      await db.update(supportRequests).set({ status: 'resolved' }).where(eq(supportRequests.id, ticketId));
      await logAudit(req.dbUser, 'ticket_resolved', `ticket:${ticketId}`, message.slice(0, 80));
    }
    res.status(201).json({ reply });
  } catch (error) {
    console.error('Support reply error:', error);
    res.status(500).json({ error: 'Could not send reply.' });
  }
});

// ==================== ADMIN MANAGEMENT ROUTES ====================
app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
  try {
    const [
      stats,
      studentList,
      tickets,
      execList,
      assignList,
      examList,
      notifList,
      logs,
      memberships,
      replies,
      faqList,
      admitList,
      checklistList,
    ] = await Promise.all([
      getAdminStats(),
      db.select().from(users).orderBy(desc(users.createdAt)).limit(200),
      db.select().from(supportRequests).orderBy(desc(supportRequests.createdAt)).limit(50),
      db.select().from(executives).orderBy(asc(executives.id)),
      db.select().from(executiveAssignments),
      db.select().from(examDates).orderBy(asc(examDates.examDate)),
      db.select().from(notifications).orderBy(desc(notifications.createdAt)).limit(50),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(60),
      db.select().from(membershipRecords),
      db.select().from(supportReplies).orderBy(asc(supportReplies.createdAt)),
      db.select().from(faqs).orderBy(asc(faqs.sortOrder), asc(faqs.id)),
      db.select().from(admitCardAlerts).orderBy(desc(admitCardAlerts.createdAt)),
      db.select().from(documentChecklistItems).orderBy(asc(documentChecklistItems.sortOrder), asc(documentChecklistItems.id)),
    ]);
    res.json({
      stats,
      users: studentList,
      supportRequests: tickets.map((t) => ({ ...t, replies: replies.filter((r) => r.ticketId === t.id) })),
      executives: execList,
      assignments: assignList,
      examDates: examList,
      notifications: notifList,
      auditLogs: logs,
      memberships,
      faqs: faqList,
      admitCardAlerts: admitList,
      documentChecklistItems: checklistList,
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    res.status(500).json({ error: 'Unable to load admin summary.' });
  }
});

// Admin Users Management (Update role/profile & Delete with self-protection)
app.put('/api/admin/users/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid user ID.' });
      return;
    }
    const schema = z.object({
      fullName: z.string().min(2).max(120).optional(),
      role: z.enum(['student', 'admin']).optional(),
      selectedTrackSlug: z.string().min(2).max(60).optional(),
      preparationLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide valid user details.' });
      return;
    }
    if (req.dbUser?.id === id && parsed.data.role && parsed.data.role !== 'admin') {
      res.status(400).json({ error: 'You cannot remove your own administrator role.' });
      return;
    }
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (parsed.data.fullName !== undefined) updates.fullName = parsed.data.fullName.trim();
    if (parsed.data.role !== undefined) updates.role = parsed.data.role;
    if (parsed.data.selectedTrackSlug !== undefined) updates.selectedTrackSlug = parsed.data.selectedTrackSlug;
    if (parsed.data.preparationLevel !== undefined) updates.preparationLevel = parsed.data.preparationLevel;

    const [updated] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    await logAudit(req.dbUser, 'user_updated', `user:${id}`, `role=${updated.role}, track=${updated.selectedTrackSlug}`);
    res.json({ user: updated });
  } catch (error) {
    console.error('Admin user update failed:', error);
    res.status(500).json({ error: 'Could not update user.' });
  }
});

app.delete('/api/admin/users/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid user ID.' });
      return;
    }
    if (req.dbUser?.id === id) {
      res.status(400).json({ error: 'You cannot delete your own active administrator account.' });
      return;
    }
    const [removed] = await db.delete(users).where(eq(users.id, id)).returning({ id: users.id, email: users.email });
    if (!removed) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    await logAudit(req.dbUser, 'user_deleted', `user:${id}`, removed.email);
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin user delete failed:', error);
    res.status(500).json({ error: 'Could not delete user.' });
  }
});

app.post('/api/admin/executives', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      name: z.string().min(2).max(100),
      designation: z.string().min(2).max(100),
      specialization: z.string().min(2).max(160),
      phone: z.string().min(5).max(30),
      whatsapp: z.string().min(5).max(20),
      email: z.string().email(),
      availabilityHours: z.string().max(100).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete executive contact details.' });
      return;
    }
    const [created] = await db.insert(executives).values({
      ...parsed.data,
      availabilityHours: parsed.data.availabilityHours || 'Mon–Sat · 9:00 AM – 6:00 PM IST',
    }).returning();
    await logAudit(req.dbUser, 'executive_created', `executive:${created.id}`, created.name);
    res.status(201).json({ executive: created });
  } catch (error) {
    console.error('Admin exec create failed:', error);
    res.status(500).json({ error: 'Could not add executive.' });
  }
});

app.delete('/api/admin/executives/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid executive ID.' });
      return;
    }
    const [removed] = await db.delete(executives).where(eq(executives.id, id)).returning({ name: executives.name });
    if (!removed) {
      res.status(404).json({ error: 'Executive not found.' });
      return;
    }
    await logAudit(req.dbUser, 'executive_deleted', `executive:${id}`, removed.name);
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin exec delete failed:', error);
    res.status(500).json({ error: 'Could not delete executive.' });
  }
});

app.post('/api/admin/assignments', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const userId = Number(req.body?.userId);
    const executiveId = Number(req.body?.executiveId);
    if (!Number.isInteger(userId) || !Number.isInteger(executiveId)) {
      res.status(400).json({ error: 'Invalid student or executive ID.' });
      return;
    }
    const [saved] = await db
      .insert(executiveAssignments)
      .values({ userId, executiveId })
      .onConflictDoUpdate({
        target: executiveAssignments.userId,
        set: { executiveId, assignedAt: new Date() },
      })
      .returning();
    await logAudit(req.dbUser, 'executive_assigned', `user:${userId}`, `executive:${executiveId}`);
    res.json({ assignment: saved });
  } catch (error) {
    console.error('Admin assignment failed:', error);
    res.status(500).json({ error: 'Could not assign executive.' });
  }
});

app.post('/api/admin/notifications', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      title: z.string().min(3).max(140),
      body: z.string().min(5).max(800),
      category: z.string().min(2).max(60),
      trackSlug: z.string().default('all'),
      priority: z.enum(['normal', 'important']).default('normal'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Complete notification title and message.' });
      return;
    }
    const [created] = await db.insert(notifications).values(parsed.data).returning();
    await logAudit(req.dbUser, 'notification_broadcast', `notif:${created.id}`, created.title);
    res.status(201).json({ notification: created });
  } catch (error) {
    console.error('Admin notification error:', error);
    res.status(500).json({ error: 'Could not publish notification.' });
  }
});

app.delete('/api/admin/notifications/:id', requireAdmin, async (req: AuthRequest, res) => {
  await db.delete(notifications).where(eq(notifications.id, Number(req.params.id)));
  res.json({ ok: true });
});

app.post('/api/admin/exam-dates', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      trackSlug: z.string().default('all'),
      title: z.string().min(3).max(160),
      cycleLabel: z.string().min(2).max(80),
      examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      registrationWindow: z.string().min(2).max(160),
      sourceLabel: z.string().default('Join Indian Army Portal'),
      officialUrl: z.string().url().default('https://joinindianarmy.nic.in'),
      isVerified: z.boolean().default(false),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter valid exam date details.' });
      return;
    }
    const [created] = await db.insert(examDates).values(parsed.data).returning();
    await logAudit(req.dbUser, 'exam_date_added', `exam:${created.id}`, created.title);
    res.status(201).json({ examDate: created });
  } catch (error) {
    console.error('Admin exam date error:', error);
    res.status(500).json({ error: 'Could not add exam date.' });
  }
});

app.delete('/api/admin/exam-dates/:id', requireAdmin, async (req: AuthRequest, res) => {
  await db.delete(examDates).where(eq(examDates.id, Number(req.params.id)));
  res.json({ ok: true });
});

app.post('/api/admin/membership/override', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const userId = Number(req.body?.userId);
    const reason = String(req.body?.reason ?? 'Admin verified').trim().slice(0, 200);
    if (!Number.isInteger(userId)) {
      res.status(400).json({ error: 'Invalid user ID.' });
      return;
    }
    await db
      .insert(membershipRecords)
      .values({ userId, status: 'active_member', progressPercent: 100, adminOverride: true, overrideReason: reason, unlockedAt: new Date() })
      .onConflictDoUpdate({
        target: membershipRecords.userId,
        set: { status: 'active_member', progressPercent: 100, adminOverride: true, overrideReason: reason, unlockedAt: new Date(), updatedAt: new Date() },
      });
    await logAudit(req.dbUser, 'membership_override', `user:${userId}`, reason);
    await logActivity(userId, 'membership', 'Active Membership unlocked by administrator', reason);
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin membership override failed:', error);
    res.status(500).json({ error: 'Could not update membership.' });
  }
});

app.put('/api/admin/welcome', requireAdmin, async (req, res) => {
  try {
    const schema = z.object({
      headline: z.string().min(3).max(140),
      subheadline: z.string().min(3).max(200),
      introMessage: z.string().min(10).max(1000),
      guidanceNote: z.string().min(5).max(500),
      backgroundUrl: z.string().min(5).max(500),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid welcome page fields.' });
      return;
    }
    const safeBg = safeUrlOrPath(parsed.data.backgroundUrl);
    if (!safeBg) {
      res.status(400).json({ error: 'Background URL must be valid.' });
      return;
    }
    const existing = await db.select().from(welcomeContent).limit(1);
    if (existing[0]) {
      const [updated] = await db
        .update(welcomeContent)
        .set({ ...parsed.data, backgroundUrl: safeBg, updatedAt: new Date() })
        .where(eq(welcomeContent.id, existing[0].id))
        .returning();
      res.json({ welcomeContent: updated });
      return;
    }
    const [created] = await db.insert(welcomeContent).values({ ...parsed.data, backgroundUrl: safeBg }).returning();
    res.json({ welcomeContent: created });
  } catch (error) {
    console.error('Admin welcome save error:', error);
    res.status(500).json({ error: 'Failed to update welcome content.' });
  }
});

// Admin History Articles
app.post('/api/admin/history', requireAdmin, async (req, res) => {
  try {
    const schema = z.object({
      id: z.number().int().positive().optional(),
      title: z.string().min(3).max(160),
      eraLabel: z.string().min(2).max(60),
      introduction: z.string().min(10).max(600),
      body: z.string().min(20).max(6000),
      verifiedDates: z.string().min(2).max(300),
      historicalBackground: z.string().min(5).max(1000),
      significance: z.string().min(5).max(1000),
      factVsInterpretation: z.string().min(5).max(1000),
      sources: z.array(z.string()).default([]),
      keyFacts: z.array(z.string()).default([]),
      imageUrl: z.string().default('/src/assets/images/history_legacy_archive_1798021164632.jpg'),
      imageCaption: z.string().default('Archival heritage study'),
      isPublished: z.boolean().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all required article fields.' });
      return;
    }
    const imgUrl = safeUrlOrPath(parsed.data.imageUrl) || '/src/assets/images/history_legacy_archive_1798021164632.jpg';
    const slug = parsed.data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (parsed.data.id) {
      const [updated] = await db
        .update(historyArticles)
        .set({ ...parsed.data, imageUrl: imgUrl, lastUpdated: new Date() })
        .where(eq(historyArticles.id, parsed.data.id))
        .returning();
      res.json({ article: updated });
      return;
    }
    const [created] = await db
      .insert(historyArticles)
      .values({ ...parsed.data, slug: `${slug}-${Date.now().toString().slice(-4)}`, imageUrl: imgUrl, lastUpdated: new Date() })
      .returning();
    res.status(201).json({ article: created });
  } catch (error) {
    console.error('Admin history save error:', error);
    res.status(500).json({ error: 'Could not save history article.' });
  }
});

app.delete('/api/admin/history/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid article ID.' });
      return;
    }
    const [removed] = await db.delete(historyArticles).where(eq(historyArticles.id, id)).returning({ title: historyArticles.title });
    if (!removed) {
      res.status(404).json({ error: 'History chapter not found.' });
      return;
    }
    await logAudit(req.dbUser, 'history_deleted', `history:${id}`, removed.title);
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin history delete error:', error);
    res.status(500).json({ error: 'Could not delete history chapter.' });
  }
});

// Admin Tracks Image / Content Update
app.put('/api/admin/tracks/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      title: z.string().min(2).max(120).optional(),
      tagline: z.string().min(2).max(240).optional(),
      cardImage: z.string().max(400).optional(),
      coverImage: z.string().max(400).optional(),
      eligibility: z.string().max(1000).optional(),
      ageRequirements: z.string().max(400).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) {
      res.status(400).json({ error: 'Invalid track update.' });
      return;
    }
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (parsed.data.title) updates.title = parsed.data.title;
    if (parsed.data.tagline) updates.tagline = parsed.data.tagline;
    if (parsed.data.eligibility) updates.eligibility = parsed.data.eligibility;
    if (parsed.data.ageRequirements) updates.ageRequirements = parsed.data.ageRequirements;
    if (parsed.data.cardImage) {
      const safe = safeUrlOrPath(parsed.data.cardImage);
      if (safe) {
        updates.cardImage = safe;
        updates.visualVariant = 'photo';
      }
    }
    if (parsed.data.coverImage) {
      const safe = safeUrlOrPath(parsed.data.coverImage);
      if (safe) updates.coverImage = safe;
    }
    const [updated] = await db.update(recruitmentTracks).set(updates).where(eq(recruitmentTracks.id, id)).returning();
    res.json({ track: updated });
  } catch (error) {
    console.error('Admin track update failed:', error);
    res.status(500).json({ error: 'Could not update track.' });
  }
});

// Admin Media Library Upload
app.post('/api/admin/media', requireAdmin, imageUpload.single('file'), async (req, res) => {
  try {
    const title = String(req.body?.title ?? '').trim();
    const category = String(req.body?.category ?? 'homepage').trim();
    const altText = String(req.body?.altText ?? title).trim();
    const trackSlug = String(req.body?.trackSlug ?? '').trim();
    const externalUrl = String(req.body?.imageUrl ?? '').trim();

    const imageUrl = req.file ? `/uploads/images/${req.file.filename}` : safeUrlOrPath(externalUrl);
    if (!title || !imageUrl) {
      res.status(400).json({ error: 'Provide a title and either upload an image file or enter a valid URL.' });
      return;
    }
    const [created] = await db
      .insert(mediaLibrary)
      .values({ title, category, altText, trackSlug, imageUrl, creditLicense: String(req.body?.creditLicense ?? 'Authorized Admin Upload') })
      .returning();
    res.status(201).json({ media: created });
  } catch (error) {
    console.error('Admin media upload failed:', error);
    res.status(500).json({ error: 'Could not add media item.' });
  }
});

app.delete('/api/admin/media/:id', requireAdmin, async (req, res) => {
  try {
    await db.delete(mediaLibrary).where(eq(mediaLibrary.id, Number(req.params.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin media delete error:', error);
    res.status(500).json({ error: 'Could not delete media item.' });
  }
});

// Admin PDF Upload & Delete
app.post('/api/admin/materials', requireAdmin, pdfUpload.single('file'), async (req, res) => {
  try {
    const title = String(req.body?.title ?? '').trim();
    const description = String(req.body?.description ?? '').trim();
    const category = String(req.body?.category ?? 'Recruitment guides').trim();
    const trackSlug = String(req.body?.trackSlug ?? 'all').trim();
    const subjectSlug = String(req.body?.subjectSlug ?? 'general').trim();
    const language = String(req.body?.language ?? 'English').trim();
    const authorSource = String(req.body?.authorSource ?? 'Sangharsh Battalion Admin').trim();
    const version = String(req.body?.version ?? '1.0').trim();
    if (!title || !description) {
      res.status(400).json({ error: 'Title and description are required.' });
      return;
    }
    const [created] = await db
      .insert(studyMaterials)
      .values({
        title,
        description,
        category,
        trackSlug,
        subjectSlug,
        language,
        authorSource,
        version,
        fileName: req.file ? req.file.originalname : `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`,
        fileSizeBytes: req.file ? req.file.size : 48200,
        storedFilePath: req.file ? req.file.filename : '',
        pdfSections: req.file ? [] : [{ heading: title, points: [description] }],
      })
      .returning();
    const { storedFilePath: _hidden, ...safeItem } = created;
    res.status(201).json({ material: safeItem });
  } catch (error) {
    console.error('Admin PDF upload error:', error);
    res.status(500).json({ error: 'Could not upload PDF resource.' });
  }
});

app.delete('/api/admin/materials/:id', requireAdmin, async (req, res) => {
  try {
    await db.delete(studyMaterials).where(eq(studyMaterials.id, Number(req.params.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin PDF delete error:', error);
    res.status(500).json({ error: 'Could not delete material.' });
  }
});

// Admin YouTube Video Curation
app.post('/api/admin/videos', requireAdmin, async (req, res) => {
  try {
    const schema = z.object({
      title: z.string().min(3).max(160),
      youtubeUrl: z.string().url(),
      channelName: z.string().min(2).max(100),
      description: z.string().min(5).max(800),
      category: z.string().min(2).max(80),
      subjectSlug: z.string().min(2).max(50),
      trackSlug: z.string().min(2).max(50),
      language: z.string().default('English'),
      difficultyLevel: z.string().default('Beginner'),
      durationLabel: z.string().default('15 min'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all required video fields.' });
      return;
    }
    const embedId = extractYouTubeEmbedId(parsed.data.youtubeUrl);
    if (!embedId) {
      res.status(400).json({ error: 'Please provide a valid YouTube watch, youtu.be, or embed URL.' });
      return;
    }
    const [created] = await db
      .insert(youtubeVideos)
      .values({
        ...parsed.data,
        embedId,
        lastVerifiedAt: new Date().toISOString().slice(0, 10),
        isVerified: true,
      })
      .returning();
    res.status(201).json({ video: created });
  } catch (error) {
    console.error('Admin video create error:', error);
    res.status(500).json({ error: 'Could not publish video.' });
  }
});

app.delete('/api/admin/videos/:id', requireAdmin, async (req, res) => {
  try {
    await db.delete(youtubeVideos).where(eq(youtubeVideos.id, Number(req.params.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin video delete error:', error);
    res.status(500).json({ error: 'Could not delete video.' });
  }
});

// Admin FAQs Management
app.post('/api/admin/faqs', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      category: z.string().min(2).max(60),
      question: z.string().min(5).max(300),
      answer: z.string().min(5).max(2000),
      sortOrder: z.coerce.number().int().min(0).max(999).default(0),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete category, question, and answer.' });
      return;
    }
    const [created] = await db.insert(faqs).values(parsed.data).returning();
    await logAudit(req.dbUser, 'faq_created', `faq:${created.id}`, created.question.slice(0, 80));
    res.status(201).json({ faq: created });
  } catch (error) {
    console.error('Admin FAQ create error:', error);
    res.status(500).json({ error: 'Could not create FAQ.' });
  }
});

app.delete('/api/admin/faqs/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid FAQ ID.' });
      return;
    }
    await db.delete(faqs).where(eq(faqs.id, id));
    await logAudit(req.dbUser, 'faq_deleted', `faq:${id}`, 'Deleted FAQ entry');
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin FAQ delete error:', error);
    res.status(500).json({ error: 'Could not delete FAQ.' });
  }
});

// Admin Document Checklist Management
app.post('/api/admin/checklist', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      category: z.string().min(2).max(60),
      title: z.string().min(3).max(160),
      description: z.string().min(3).max(600),
      isMandatory: z.boolean().default(true),
      sortOrder: z.coerce.number().int().min(0).max(999).default(0),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete document checklist fields.' });
      return;
    }
    const [created] = await db.insert(documentChecklistItems).values(parsed.data).returning();
    await logAudit(req.dbUser, 'checklist_created', `checklist:${created.id}`, created.title);
    res.status(201).json({ item: created });
  } catch (error) {
    console.error('Admin checklist create error:', error);
    res.status(500).json({ error: 'Could not add checklist item.' });
  }
});

app.delete('/api/admin/checklist/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid checklist item ID.' });
      return;
    }
    await db.delete(documentChecklistItems).where(eq(documentChecklistItems.id, id));
    await logAudit(req.dbUser, 'checklist_deleted', `checklist:${id}`, 'Deleted checklist item');
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin checklist delete error:', error);
    res.status(500).json({ error: 'Could not delete checklist item.' });
  }
});

function readCliArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && process.argv[idx + 1]) return process.argv[idx + 1];
  const prefix = `${flag}=`;
  const match = process.argv.find((a) => a.startsWith(prefix));
  return match ? match.slice(prefix.length) : undefined;
}

// Mount Vite in dev or serve dist in prod
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const cliPort = Number(readCliArg('--port'));
  const cliHost = readCliArg('--host');

  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  const defaultAppPort = Number(process.env.DEFAULT_APP_PORT || 3000);

  let port = 3000;
  if (Number.isInteger(cliPort) && cliPort > 0) {
    port = cliPort;
  } else if (!isProd && Number.isInteger(envPort) && envPort > 0 && envPort === nginxPort) {
    port = defaultAppPort;
  } else if (Number.isInteger(envPort) && envPort > 0) {
    port = envPort;
  } else {
    port = defaultAppPort;
  }
  const host = cliHost || '0.0.0.0';

  // Always return JSON for unmatched API routes and API errors (never HTML)
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (!req.path.startsWith('/api')) {
      next(err);
      return;
    }
    const maybeErr = err as { name?: string; code?: string; message?: string; status?: number };
    if (maybeErr?.name === 'MulterError') {
      const status = maybeErr.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      const message =
        maybeErr.code === 'LIMIT_FILE_SIZE'
          ? 'File is too large. Please upload a smaller image (up to 8 MB).'
          : maybeErr.message || 'File upload failed.';
      res.status(status).json({ error: message });
      return;
    }
    const status = typeof maybeErr?.status === 'number' && maybeErr.status >= 400 && maybeErr.status < 600
      ? maybeErr.status
      : 500;
    console.error('API error:', err);
    res.status(status).json({ error: maybeErr?.message || 'Unexpected server error.' });
  });

  if (isProd) {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(port, host, () => {
    console.log(`Sangharsh Battalion server running on http://${host}:${port}`);
  });

  server.on('error', (err) => {
    console.error('Server listen error:', err);
    process.exit(1);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 2000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
