import { Router } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { and, desc, eq, gte, ilike, lte, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.ts';
import {
  auditLogs,
  founderProfile,
  founderQuestions,
  type FounderAchievementCard,
  type FounderQuestionHistoryEntry,
} from '../db/schema.ts';
import { requireAdmin, type AuthRequest } from '../middleware/auth.ts';

const router = Router();

export const FOUNDER_QUESTION_CATEGORIES = [
  'Army GD Recruitment',
  'Agniveer Tradesman',
  'Written Examination',
  'Physical / Ground Test',
  'Medical Examination',
  'Documents and Form Filling',
  'Recruitment Notifications',
  'Study Preparation',
  'SANGHARSH BATTALION Website',
  'Other Questions',
] as const;

const DEFAULT_FOUNDER_STORY = `My name is Mishra Karan Vickybhai, and I am the founder of SANGHARSH BATTALION.

I have personally experienced the Indian Army recruitment process through Agniveer GD and Tradesman.

I successfully passed the written examinations and completed the physical and medical stages in both recruitment categories. However, my name was not included in the final merit list.

This journey gave me practical exposure to the recruitment process and helped me understand the importance of discipline, preparation, physical fitness, correct information, and proper guidance.

I started SANGHARSH BATTALION with the aim of helping other aspiring candidates prepare with better direction, structured learning resources, and recruitment guidance.

I want students to have access to useful information and support throughout their preparation journey.`;

const DEFAULT_ACHIEVEMENTS: FounderAchievementCard[] = [
  {
    code: 'ACHIEVEMENT 01',
    title: 'AGNIVEER GD',
    stages: [
      { label: 'Written Examination', outcome: 'PASSED', completed: true },
      { label: 'Physical / Ground Test', outcome: 'COMPLETED', completed: true },
      { label: 'Medical Examination', outcome: 'COMPLETED', completed: true },
      { label: 'Final Merit List', outcome: 'Name Not Included', completed: false },
    ],
  },
  {
    code: 'ACHIEVEMENT 02',
    title: 'AGNIVEER TRADESMAN',
    stages: [
      { label: 'Written Examination', outcome: 'PASSED', completed: true },
      { label: 'Physical / Ground Test', outcome: 'COMPLETED', completed: true },
      { label: 'Medical Examination', outcome: 'COMPLETED', completed: true },
      { label: 'Final Merit List', outcome: 'Name Not Included', completed: false },
    ],
  },
];

let seedPromise: Promise<void> | null = null;

export function ensureFounderSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      const existing = await db.select({ id: founderProfile.id }).from(founderProfile).limit(1);
      if (existing.length === 0) {
        await db.insert(founderProfile).values({
          fullName: 'MISHRA KARAN VICKYBHAI',
          designation: 'Founder — SANGHARSH BATTALION',
          email: 'mishrakaran2006@gmail.com',
          mobile: '9974996684',
          countryCode: '+91',
          photoUrl: '',
          storyText: DEFAULT_FOUNDER_STORY,
          achievementsJson: DEFAULT_ACHIEVEMENTS,
          updatedBy: 'system-seed',
        });
      }
    })().catch((err) => {
      seedPromise = null;
      console.error('Founder profile seed failed:', err);
    });
  }
  return seedPromise;
}

// Store founder photograph persistently in PostgreSQL (photo_data / photo_mime)
// so it survives container restarts and redeployments.
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

function detectImageMime(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  // AVIF: ....ftypavif or ....ftypavis
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii');
    if (brand === 'avif' || brand === 'avis' || brand === 'mif1') {
      return 'image/avif';
    }
  }
  return null;
}

const IMAGE_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'images');
fs.mkdirSync(IMAGE_UPLOAD_DIR, { recursive: true });

const founderPhotoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIMES.has(file.mimetype.toLowerCase())) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WEBP, or AVIF image files are allowed.'));
    }
  },
});

// Simple in-memory rate limiter for public Ask Karan question submissions
const ipHits = new Map<string, number[]>();
const emailHits = new Map<string, number[]>();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_IP = 5;
const MAX_PER_EMAIL = 3;

function checkRateLimit(store: Map<string, number[]>, key: string, limit: number): boolean {
  const now = Date.now();
  const recent = (store.get(key) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= limit) {
    store.set(key, recent);
    return false;
  }
  recent.push(now);
  store.set(key, recent);
  return true;
}

function safeImageUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('/api/founder/photo') ||
    trimmed.startsWith('/uploads/images/') ||
    trimmed.startsWith('/src/assets/images/')
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function safePositiveInt(raw: unknown): number | null {
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}

function generateReferenceNumber(): string {
  const now = new Date();
  const yyyy = String(now.getUTCFullYear());
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const token = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SB-FQ-${yyyy}${mm}${dd}-${token}`;
}

function serializeFounderProfile(row: typeof founderProfile.$inferSelect) {
  const version = row.updatedAt ? new Date(row.updatedAt).getTime() : Date.now();
  let resolvedPhotoUrl = '';
  if (row.photoData && row.photoMime && ALLOWED_IMAGE_MIMES.has(row.photoMime)) {
    resolvedPhotoUrl = `/api/founder/photo?v=${version}`;
  } else if (row.photoUrl) {
    const candidate = safeImageUrl(row.photoUrl);
    if (candidate.startsWith('/uploads/images/')) {
      const safeName = path.basename(candidate);
      const localPath = path.resolve(IMAGE_UPLOAD_DIR, safeName);
      resolvedPhotoUrl = localPath.startsWith(IMAGE_UPLOAD_DIR + path.sep) && fs.existsSync(localPath) ? candidate : '';
    } else {
      resolvedPhotoUrl = candidate;
    }
  }
  return {
    id: row.id,
    fullName: row.fullName,
    designation: row.designation,
    email: row.email,
    mobile: row.mobile,
    countryCode: row.countryCode,
    photoUrl: resolvedPhotoUrl,
    storyText: row.storyText,
    achievements: Array.isArray(row.achievementsJson) && row.achievementsJson.length > 0
      ? row.achievementsJson
      : DEFAULT_ACHIEVEMENTS,
    updatedAt: row.updatedAt,
  };
}

function serializeQuestion(row: typeof founderQuestions.$inferSelect) {
  return {
    id: row.id,
    referenceNumber: row.referenceNumber,
    studentName: row.studentName,
    email: row.email,
    mobile: row.mobile,
    category: row.category,
    question: row.question,
    response: row.response,
    internalNote: row.internalNote,
    status: row.status,
    isArchived: row.isArchived,
    respondedBy: row.respondedBy,
    history: Array.isArray(row.historyJson) ? row.historyJson : [],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

// ==================== PUBLIC FOUNDER PROFILE ====================

router.get('/founder/photo', async (_req, res) => {
  try {
    await ensureFounderSeeded();
    const [row] = await db
      .select({ photoData: founderProfile.photoData, photoMime: founderProfile.photoMime })
      .from(founderProfile)
      .limit(1);
    if (!row?.photoData || !row.photoMime || !ALLOWED_IMAGE_MIMES.has(row.photoMime)) {
      res.status(404).json({ error: 'Founder photograph not uploaded.' });
      return;
    }
    const imageBytes = Buffer.from(row.photoData, 'base64');
    res.setHeader('Content-Type', row.photoMime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(imageBytes);
  } catch (error) {
    console.error('Founder photo serve failed:', error);
    res.status(500).json({ error: 'Could not load founder photograph.' });
  }
});

router.get('/founder/profile', async (_req, res) => {
  try {
    await ensureFounderSeeded();
    const [row] = await db.select().from(founderProfile).limit(1);
    if (!row) {
      res.status(404).json({ error: 'Founder profile is not available.' });
      return;
    }
    res.json({
      profile: serializeFounderProfile(row),
      categories: FOUNDER_QUESTION_CATEGORIES,
    });
  } catch (error) {
    console.error('Founder profile load failed:', error);
    res.status(500).json({ error: 'Could not load founder profile.' });
  }
});

// ==================== PUBLIC ASK KARAN SUBMISSION ====================

const questionSubmissionSchema = z.object({
  studentName: z.string().trim().min(2, 'Please enter your full name.').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  mobile: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((v) => v || '')
    .refine(
      (v) => v === '' || /^[0-9+\-\s()]{7,18}$/.test(v),
      'Please enter a valid mobile number or leave it blank.'
    ),
  category: z.enum(FOUNDER_QUESTION_CATEGORIES),
  question: z.string().trim().min(10, 'Please describe your question in at least 10 characters.').max(3000),
  website: z.string().optional().default(''), // honeypot anti-spam field
});

router.post('/founder/questions', async (req: AuthRequest, res) => {
  try {
    await ensureFounderSeeded();

    const parsed = questionSubmissionSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? 'Please review the highlighted fields and try again.';
      res.status(400).json({ error: firstIssue });
      return;
    }

    // Silent honeypot success so automated bots do not retry
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      res.json({
        ok: true,
        referenceNumber: generateReferenceNumber(),
        notificationSent: false,
        message:
          'Your question has been submitted successfully. Thank you for contacting SANGHARSH BATTALION. You can also contact the founder directly through WhatsApp or email.',
      });
      return;
    }

    const clientIp = String(req.headers['x-forwarded-for'] ?? req.ip ?? 'unknown')
      .split(',')[0]
      .trim();
    const normalizedEmail = parsed.data.email.toLowerCase();

    if (!checkRateLimit(ipHits, clientIp, MAX_PER_IP) || !checkRateLimit(emailHits, normalizedEmail, MAX_PER_EMAIL)) {
      res.status(429).json({
        error: 'Too many submissions in a short time. Please wait a few minutes or contact the founder via WhatsApp or email.',
      });
      return;
    }

    const referenceNumber = generateReferenceNumber();
    const nowIso = new Date().toISOString();
    const initialHistory: FounderQuestionHistoryEntry[] = [
      {
        actor: parsed.data.studentName,
        action: 'submitted',
        status: 'pending',
        note: `Question submitted under ${parsed.data.category}.`,
        at: nowIso,
      },
    ];

    const [created] = await db
      .insert(founderQuestions)
      .values({
        referenceNumber,
        studentName: parsed.data.studentName,
        email: normalizedEmail,
        mobile: parsed.data.mobile || null,
        category: parsed.data.category,
        question: parsed.data.question,
        status: 'pending',
        isArchived: false,
        historyJson: initialHistory,
        userId: req.dbUser?.id ?? null,
      })
      .returning();

    // Email notification check: only attempt if server SMTP env vars are explicitly configured
    const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
    if (!smtpConfigured) {
      console.info(
        `[Founder Question Saved] Ref ${created.referenceNumber} (${created.category}). Email notifications are not configured on this server; question is stored in the database for review.`
      );
    }

    res.status(201).json({
      ok: true,
      referenceNumber: created.referenceNumber,
      notificationSent: false,
      emailConfigured: smtpConfigured,
      message:
        'Your question has been submitted successfully. Thank you for contacting SANGHARSH BATTALION. You can also contact the founder directly through WhatsApp or email.',
    });
  } catch (error) {
    console.error('Founder question submission failed:', error);
    res.status(500).json({
      error: 'Unable to submit your question right now. Please try again or reach out directly via WhatsApp or email.',
    });
  }
});

// ==================== ADMIN FOUNDER PROFILE & PHOTO ====================

router.get('/admin/founder/profile', requireAdmin, async (_req, res) => {
  try {
    await ensureFounderSeeded();
    const [row] = await db.select().from(founderProfile).limit(1);
    res.json({ profile: row ? serializeFounderProfile(row) : null });
  } catch (error) {
    console.error('Admin founder profile load failed:', error);
    res.status(500).json({ error: 'Could not load founder profile.' });
  }
});

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  designation: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  mobile: z.string().trim().regex(/^[0-9]{7,15}$/, 'Enter digits only for the mobile number.'),
  countryCode: z.string().trim().regex(/^\+[0-9]{1,4}$/, 'Country code must look like +91.'),
  photoUrl: z.string().trim().max(500).optional().default(''),
  storyText: z.string().trim().min(20).max(5000),
});

router.patch('/admin/founder/profile', requireAdmin, async (req: AuthRequest, res) => {
  try {
    await ensureFounderSeeded();
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid founder profile data.' });
      return;
    }

    const sanitizedPhoto = parsed.data.photoUrl ? safeImageUrl(parsed.data.photoUrl) : '';
    if (parsed.data.photoUrl && !sanitizedPhoto) {
      res.status(400).json({ error: 'Photograph URL must be an uploaded image path or a valid http(s) URL.' });
      return;
    }

    const [existing] = await db.select().from(founderProfile).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Founder profile record not found.' });
      return;
    }

    const clearStoredPhoto = !sanitizedPhoto || !sanitizedPhoto.startsWith('/api/founder/photo');

    const [updated] = await db
      .update(founderProfile)
      .set({
        fullName: parsed.data.fullName,
        designation: parsed.data.designation,
        email: parsed.data.email,
        mobile: parsed.data.mobile,
        countryCode: parsed.data.countryCode,
        photoUrl: sanitizedPhoto,
        ...(clearStoredPhoto ? { photoData: null, photoMime: null } : {}),
        storyText: parsed.data.storyText,
        updatedBy: req.dbUser?.email ?? 'admin',
        updatedAt: new Date(),
      })
      .where(eq(founderProfile.id, existing.id))
      .returning();

    await db.insert(auditLogs).values({
      actorEmail: req.dbUser?.email ?? 'admin',
      action: 'FOUNDER_PROFILE_UPDATED',
      target: `founder_profile:${updated.id}`,
      detail: `Updated founder profile (${updated.fullName})`,
    });

    res.json({ profile: serializeFounderProfile(updated) });
  } catch (error) {
    console.error('Admin founder profile update failed:', error);
    res.status(500).json({ error: 'Could not update founder profile.' });
  }
});

router.post('/admin/founder/photo', requireAdmin, (req: AuthRequest, res) => {
  founderPhotoUpload.single('file')(req, res, async (uploadErr: unknown) => {
    if (uploadErr) {
      const errObj = uploadErr as { name?: string; code?: string; message?: string };
      const status = errObj?.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      const msg =
        errObj?.code === 'LIMIT_FILE_SIZE'
          ? 'Image is too large. Maximum allowed size is 8 MB.'
          : errObj?.message || 'Could not process uploaded image.';
      res.status(status).json({ error: msg });
      return;
    }
    try {
      await ensureFounderSeeded();
      if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
        res.status(400).json({ error: 'Please select a valid image file (JPG, PNG, WEBP, or AVIF, max 8 MB).' });
        return;
      }

      const detectedMime = detectImageMime(req.file.buffer);
      if (!detectedMime || !ALLOWED_IMAGE_MIMES.has(detectedMime)) {
        res.status(400).json({ error: 'Unsupported or corrupted image file. Please upload a valid JPG, PNG, WEBP, or AVIF image.' });
        return;
      }

      const now = new Date();
      const photoUrl = `/api/founder/photo?v=${now.getTime()}`;
      const photoData = req.file.buffer.toString('base64');
      const [existing] = await db.select().from(founderProfile).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Founder profile record not found.' });
        return;
      }

      const [updated] = await db
        .update(founderProfile)
        .set({
          photoUrl,
          photoData,
          photoMime: detectedMime,
          updatedBy: req.dbUser?.email ?? 'admin',
          updatedAt: now,
        })
        .where(eq(founderProfile.id, existing.id))
        .returning();

      await db.insert(auditLogs).values({
        actorEmail: req.dbUser?.email ?? 'admin',
        action: 'FOUNDER_PHOTO_UPDATED',
        target: `founder_profile:${updated.id}`,
        detail: `Uploaded persistent founder photograph (${detectedMime}, ${Math.round(req.file.buffer.length / 1024)} KB)`,
      });

      res.json({ profile: serializeFounderProfile(updated) });
    } catch (error) {
      console.error('Admin founder photo upload failed:', error);
      res.status(500).json({ error: 'Could not upload founder photograph.' });
    }
  });
});

// ==================== ADMIN FOUNDER QUESTIONS MANAGEMENT ====================

router.get('/admin/founder/questions', requireAdmin, async (req, res) => {
  try {
    const search = String(req.query.search ?? '').trim();
    const category = String(req.query.category ?? '').trim();
    const status = String(req.query.status ?? '').trim();
    const dateFrom = String(req.query.dateFrom ?? '').trim();
    const dateTo = String(req.query.dateTo ?? '').trim();
    const archivedParam = String(req.query.archived ?? 'false').trim();

    const conditions = [];
    if (archivedParam === 'true') {
      conditions.push(eq(founderQuestions.isArchived, true));
    } else if (archivedParam === 'false') {
      conditions.push(eq(founderQuestions.isArchived, false));
    }

    if (category && category !== 'all') {
      conditions.push(eq(founderQuestions.category, category));
    }
    if (status && status !== 'all') {
      conditions.push(eq(founderQuestions.status, status));
    }
    if (dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
      conditions.push(gte(founderQuestions.createdAt, new Date(`${dateFrom}T00:00:00.000Z`)));
    }
    if (dateTo && /^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
      conditions.push(lte(founderQuestions.createdAt, new Date(`${dateTo}T23:59:59.999Z`)));
    }
    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        or(
          ilike(founderQuestions.studentName, pattern),
          ilike(founderQuestions.email, pattern),
          ilike(founderQuestions.referenceNumber, pattern),
          ilike(founderQuestions.question, pattern)
        )!
      );
    }

    const [rows, allForCounts] = await Promise.all([
      conditions.length > 0
        ? db.select().from(founderQuestions).where(and(...conditions)).orderBy(desc(founderQuestions.createdAt))
        : db.select().from(founderQuestions).orderBy(desc(founderQuestions.createdAt)),
      db
        .select({ status: founderQuestions.status, isArchived: founderQuestions.isArchived })
        .from(founderQuestions),
    ]);

    const counts = {
      total: allForCounts.filter((r) => !r.isArchived).length,
      pending: allForCounts.filter((r) => !r.isArchived && r.status === 'pending').length,
      in_progress: allForCounts.filter((r) => !r.isArchived && r.status === 'in_progress').length,
      answered: allForCounts.filter((r) => !r.isArchived && r.status === 'answered').length,
      closed: allForCounts.filter((r) => !r.isArchived && r.status === 'closed').length,
      archived: allForCounts.filter((r) => r.isArchived).length,
    };

    res.json({
      questions: rows.map(serializeQuestion),
      counts,
      categories: FOUNDER_QUESTION_CATEGORIES,
    });
  } catch (error) {
    console.error('Admin founder questions load failed:', error);
    res.status(500).json({ error: 'Could not load founder questions.' });
  }
});

const updateQuestionSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'answered', 'closed']).optional(),
  response: z.string().trim().max(4000).optional(),
  internalNote: z.string().trim().max(2000).optional(),
  isArchived: z.boolean().optional(),
});

router.patch('/admin/founder/questions/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = safePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid question ID.' });
      return;
    }

    const parsed = updateQuestionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid update payload.' });
      return;
    }

    const [existing] = await db.select().from(founderQuestions).where(eq(founderQuestions.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Question record not found.' });
      return;
    }

    const nextStatus = parsed.data.status ?? existing.status;
    const nextResponse = parsed.data.response !== undefined ? parsed.data.response : existing.response;
    const nextInternal = parsed.data.internalNote !== undefined ? parsed.data.internalNote : existing.internalNote;
    const nextArchived = parsed.data.isArchived !== undefined ? parsed.data.isArchived : existing.isArchived;

    const actorLabel = req.dbUser?.fullName || req.dbUser?.email || 'Admin';
    const history: FounderQuestionHistoryEntry[] = Array.isArray(existing.historyJson)
      ? [...existing.historyJson]
      : [];

    const notes: string[] = [];
    if (parsed.data.status && parsed.data.status !== existing.status) {
      notes.push(`Status changed to ${parsed.data.status.replace('_', ' ')}`);
    }
    if (parsed.data.response !== undefined && parsed.data.response !== (existing.response ?? '')) {
      notes.push('Founder response updated');
    }
    if (parsed.data.internalNote !== undefined && parsed.data.internalNote !== (existing.internalNote ?? '')) {
      notes.push('Internal note updated');
    }
    if (parsed.data.isArchived !== undefined && parsed.data.isArchived !== existing.isArchived) {
      notes.push(parsed.data.isArchived ? 'Question archived' : 'Question restored from archive');
    }

    history.push({
      actor: actorLabel,
      action: 'updated',
      status: nextStatus,
      note: notes.join(' · ') || 'Record reviewed',
      at: new Date().toISOString(),
    });

    const [updated] = await db
      .update(founderQuestions)
      .set({
        status: nextStatus,
        response: nextResponse || null,
        internalNote: nextInternal || null,
        isArchived: nextArchived,
        respondedBy: parsed.data.response !== undefined ? actorLabel : existing.respondedBy,
        historyJson: history,
        updatedAt: new Date(),
      })
      .where(eq(founderQuestions.id, id))
      .returning();

    await db.insert(auditLogs).values({
      actorEmail: req.dbUser?.email ?? 'admin',
      action: 'FOUNDER_QUESTION_UPDATED',
      target: `founder_questions:${updated.referenceNumber}`,
      detail: notes.join('; ') || `Updated status to ${updated.status}`,
    });

    res.json({ question: serializeQuestion(updated) });
  } catch (error) {
    console.error('Admin founder question update failed:', error);
    res.status(500).json({ error: 'Could not update question record.' });
  }
});

router.delete('/admin/founder/questions/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = safePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid question ID.' });
      return;
    }

    const [deleted] = await db
      .delete(founderQuestions)
      .where(eq(founderQuestions.id, id))
      .returning();

    if (!deleted) {
      res.status(404).json({ error: 'Question record not found.' });
      return;
    }

    await db.insert(auditLogs).values({
      actorEmail: req.dbUser?.email ?? 'admin',
      action: 'FOUNDER_QUESTION_DELETED',
      target: `founder_questions:${deleted.referenceNumber}`,
      detail: `Removed question from ${deleted.studentName}`,
    });

    res.json({ ok: true });
  } catch (error) {
    console.error('Admin founder question delete failed:', error);
    res.status(500).json({ error: 'Could not delete question.' });
  }
});

export default router;
