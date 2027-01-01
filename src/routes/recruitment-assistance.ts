import { Router, type Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { z } from 'zod';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  admitCardAcknowledgements,
  admitCardAlerts,
  applicationDocuments,
  applicationEvents,
  auditLogs,
  executiveAssignments,
  executives,
  paymentTransactions,
  recruitmentApplications,
  recruitmentCategories,
  recruitmentUpdates,
  studentActivityHistory,
  subscriptionPlans,
  subscriptions,
  users,
} from '../db/schema.ts';
import {
  getExecutiveForUser,
  requireAdmin,
  requireAuth,
  requireExecutiveOrAdmin,
  type AuthRequest,
} from '../middleware/auth.ts';
import { buildSubscriptionInvoicePdfBuffer } from '../lib/invoice-pdf.ts';

const router = Router();

const PRIVATE_DOC_DIR = path.resolve(process.cwd(), 'uploads', 'private-docs');
fs.mkdirSync(PRIVATE_DOC_DIR, { recursive: true });

const privateDocUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, PRIVATE_DOC_DIR),
    filename: (_req, file, cb) => {
      const allowed = ['.pdf', '.jpg', '.jpeg', '.png', '.webp'];
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${crypto.randomUUID()}${allowed.includes(ext) ? ext : '.pdf'}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedMime = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (allowedMime.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only PDF, JPG, PNG, or WebP files up to 5 MB are allowed.'));
  },
});

export function isRazorpayConfigured(): boolean {
  return Boolean(process.env['RAZORPAY_KEY_ID']?.trim() && process.env['RAZORPAY_KEY_SECRET']?.trim());
}

function safeHttpsUrl(raw: string, fallback = 'https://joinindianarmy.nic.in'): string {
  const value = (raw || '').trim();
  if (!value) return fallback;
  try {
    const u = new URL(value);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
  } catch {
    return fallback;
  }
  return fallback;
}

const CREDENTIAL_PATTERN = /(password|passwd|passcode|otp\s*[:=]|cvv|upi\s*pin|atm\s*pin)/i;

function rejectCredentialContent(obj: unknown): boolean {
  try {
    const str = JSON.stringify(obj ?? {});
    return CREDENTIAL_PATTERN.test(str);
  } catch {
    return false;
  }
}

export const ASSISTANCE_STATUS_VALUES = [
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
] as const;

async function logAuditSafe(actor: typeof users.$inferSelect | undefined, action: string, target: string, detail = '') {
  try {
    await db.insert(auditLogs).values({
      actorId: actor?.id ?? null,
      actorEmail: actor?.email ?? '',
      action,
      target,
      detail: detail.slice(0, 400),
    });
  } catch (err) {
    console.error('Audit log error:', err);
  }
}

async function logStudentActivitySafe(userId: number, eventType: string, title: string, detail = '') {
  try {
    await db.insert(studentActivityHistory).values({ userId, eventType, title, detail: detail.slice(0, 300) });
  } catch (err) {
    console.error('Activity log error:', err);
  }
}

async function logAppEvent(
  applicationId: number,
  actorRole: 'student' | 'executive' | 'admin' | 'system',
  actorName: string,
  title: string,
  detail = ''
) {
  try {
    await db.insert(applicationEvents).values({ applicationId, actorRole, actorName, title, detail: detail.slice(0, 500) });
  } catch (err) {
    console.error('App event log error:', err);
  }
}

async function hydrateApplications(rows: Array<typeof recruitmentApplications.$inferSelect>) {
  if (rows.length === 0) return [];
  const appIds = rows.map((r) => r.id);
  const [cats, execs, userRows, docs, events] = await Promise.all([
    db.select().from(recruitmentCategories),
    db.select().from(executives),
    db.select({ id: users.id, fullName: users.fullName, email: users.email }).from(users),
    db.select().from(applicationDocuments).where(inArray(applicationDocuments.applicationId, appIds)).orderBy(asc(applicationDocuments.id)),
    db.select().from(applicationEvents).where(inArray(applicationEvents.applicationId, appIds)).orderBy(desc(applicationEvents.createdAt)),
  ]);
  const catMap = new Map(cats.map((c) => [c.id, c]));
  const execMap = new Map(execs.map((e) => [e.id, e]));
  const userMap = new Map(userRows.map((u) => [u.id, u]));

  return rows.map((r) => {
    const cat = catMap.get(r.categoryId);
    const exec = r.executiveId ? execMap.get(r.executiveId) : null;
    const owner = userMap.get(r.userId);
    const { callLetterStoredPath, ...safeApp } = r;
    return {
      ...safeApp,
      hasCallLetterFile: Boolean(callLetterStoredPath),
      categoryName: cat?.name ?? 'Army Recruitment',
      categorySlug: cat?.slug ?? '',
      officialPortalUrl: cat?.officialPortalUrl ?? 'https://joinindianarmy.nic.in',
      executiveName: exec?.name ?? null,
      executivePhone: exec?.phone ?? null,
      executiveWhatsapp: exec?.whatsapp ?? null,
      studentName: owner?.fullName ?? 'Student',
      studentEmail: owner?.email ?? '',
      documents: docs
        .filter((d) => d.applicationId === r.id)
        .map(({ storedFilePath, ...safeDoc }) => ({ ...safeDoc, hasFile: Boolean(storedFilePath) })),
      events: events.filter((e) => e.applicationId === r.id),
    };
  });
}

async function getActiveSubscriptionForUser(userId: number) {
  const rows = await db
    .select({ sub: subscriptions, plan: subscriptionPlans })
    .from(subscriptions)
    .innerJoin(subscriptionPlans, eq(subscriptions.planId, subscriptionPlans.id))
    .where(and(eq(subscriptions.userId, userId), eq(subscriptions.status, 'active')))
    .orderBy(desc(subscriptions.createdAt));

  const now = Date.now();
  const valid = rows.find((r) => !r.sub.expiresAt || new Date(r.sub.expiresAt).getTime() > now);
  if (!valid) return null;
  return {
    ...valid.sub,
    planName: valid.plan.name,
    planSlug: valid.plan.slug,
    applicationLimit: valid.plan.applicationLimit,
    includesAssistance: valid.plan.includesAssistance,
    isPrioritySupport: valid.plan.isPrioritySupport,
  };
}

function generateInvoiceNumber(subId: number): string {
  const yr = new Date().getUTCFullYear();
  return `SB-${yr}-${String(subId).padStart(5, '0')}`;
}

function safeTimingEqualHex(expectedHex: string, receivedHex: string): boolean {
  try {
    const a = Buffer.from(expectedHex, 'utf8');
    const b = Buffer.from(receivedHex, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

// ==================== STUDENT ASSISTANCE HUB ====================
router.get('/assistance/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const u = req.dbUser!;
    const [activeSub, allSubs, txRows, appRows, acks, execProfile] = await Promise.all([
      getActiveSubscriptionForUser(u.id),
      db
        .select({ sub: subscriptions, plan: subscriptionPlans })
        .from(subscriptions)
        .innerJoin(subscriptionPlans, eq(subscriptions.planId, subscriptionPlans.id))
        .where(eq(subscriptions.userId, u.id))
        .orderBy(desc(subscriptions.createdAt)),
      db.select().from(paymentTransactions).where(eq(paymentTransactions.userId, u.id)).orderBy(desc(paymentTransactions.createdAt)).limit(25),
      db.select().from(recruitmentApplications).where(eq(recruitmentApplications.userId, u.id)).orderBy(desc(recruitmentApplications.createdAt)),
      db.select().from(admitCardAcknowledgements).where(eq(admitCardAcknowledgements.userId, u.id)),
      getExecutiveForUser(u),
    ]);

    const applications = await hydrateApplications(appRows);
    const hasPremiumAccess = Boolean(u.role === 'admin' || (activeSub && activeSub.includesAssistance));

    let premiumAdmitAlerts: Array<Record<string, unknown>> = [];
    if (hasPremiumAccess) {
      const [alertRows, cats] = await Promise.all([
        db.select().from(admitCardAlerts).orderBy(desc(admitCardAlerts.lastVerifiedDate), desc(admitCardAlerts.id)),
        db.select({ id: recruitmentCategories.id, name: recruitmentCategories.name }).from(recruitmentCategories),
      ]);
      const catNameMap = new Map(cats.map((c) => [c.id, c.name]));
      premiumAdmitAlerts = alertRows.map((a) => ({
        ...a,
        categoryName: a.categoryId ? catNameMap.get(a.categoryId) ?? null : null,
      }));
    }

    res.json({
      hasPremiumAccess,
      activeSubscription: activeSub,
      subscriptions: allSubs.map((r) => ({
        ...r.sub,
        planName: r.plan.name,
        planSlug: r.plan.slug,
        applicationLimit: r.plan.applicationLimit,
        includesAssistance: r.plan.includesAssistance,
        isPrioritySupport: r.plan.isPrioritySupport,
      })),
      transactions: txRows,
      applications,
      admitCardAlerts: premiumAdmitAlerts,
      acknowledgedAlertIds: acks.map((a) => a.alertId),
      isExecutive: Boolean(u.role === 'executive' || u.role === 'admin' || execProfile),
      paymentsConfigured: isRazorpayConfigured(),
    });
  } catch (err) {
    console.error('GET /api/assistance/me error:', err);
    res.status(500).json({ error: 'Unable to load recruitment assistance account data.' });
  }
});

// ==================== SUBSCRIPTIONS & RAZORPAY VERIFICATION ====================
router.post('/subscriptions/create-order', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const planId = Number(req.body?.planId);
    const termsAccepted = Boolean(req.body?.termsAccepted);
    if (!Number.isInteger(planId) || !termsAccepted) {
      res.status(400).json({ error: 'Please select a plan and accept the terms and conditions.' });
      return;
    }

    const [plan] = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.id, planId)).limit(1);
    if (!plan || !plan.isActive) {
      res.status(404).json({ error: 'Selected subscription plan is not available.' });
      return;
    }

    if (plan.priceInr <= 0) {
      res.status(400).json({ error: 'The Basic Plan is free and already available without payment.' });
      return;
    }

    if (!isRazorpayConfigured()) {
      res.status(503).json({
        configured: false,
        error: 'Online payment gateway credentials (Razorpay) are not configured yet. Administrators can configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET or assign authorized complimentary access from the Admin Console.',
      });
      return;
    }

    const keyId = process.env['RAZORPAY_KEY_ID']!.trim();
    const keySecret = process.env['RAZORPAY_KEY_SECRET']!.trim();
    const amountPaise = plan.priceInr * 100;

    const authHeader = 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: `sb_u${req.dbUser!.id}_p${plan.id}_${Date.now()}`,
        notes: {
          userId: String(req.dbUser!.id),
          planId: String(plan.id),
          planSlug: plan.slug,
        },
      }),
    });

    if (!rzpRes.ok) {
      const text = await rzpRes.text();
      console.error('Razorpay order create error:', rzpRes.status, text);
      res.status(502).json({ error: 'Payment gateway could not initialize the order. Please try again.' });
      return;
    }

    const orderData = (await rzpRes.json()) as { id: string; amount: number; currency: string };

    const [sub] = await db
      .insert(subscriptions)
      .values({
        userId: req.dbUser!.id,
        planId: plan.id,
        status: 'pending_payment',
        paymentProvider: 'razorpay',
        providerOrderId: orderData.id,
        amountInr: plan.priceInr,
      })
      .returning();

    const invoiceNumber = generateInvoiceNumber(sub.id);
    await db.update(subscriptions).set({ invoiceNumber }).where(eq(subscriptions.id, sub.id));

    await db.insert(paymentTransactions).values({
      subscriptionId: sub.id,
      userId: req.dbUser!.id,
      planId: plan.id,
      provider: 'razorpay',
      orderId: orderData.id,
      amountInr: plan.priceInr,
      currency: orderData.currency || 'INR',
      status: 'created',
      eventType: 'order.created',
    });

    res.json({
      configured: true,
      keyId,
      orderId: orderData.id,
      amountPaise: orderData.amount,
      currency: orderData.currency || 'INR',
      subscriptionId: sub.id,
      planName: plan.name,
    });
  } catch (err) {
    console.error('Create order error:', err);
    res.status(500).json({ error: 'Could not initialize subscription checkout.' });
  }
});

router.post('/subscriptions/verify', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    if (!isRazorpayConfigured()) {
      res.status(503).json({ error: 'Payment gateway is not configured.' });
      return;
    }

    const schema = z.object({
      razorpay_order_id: z.string().min(4),
      razorpay_payment_id: z.string().min(4),
      razorpay_signature: z.string().min(10),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid payment verification payload.' });
      return;
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;
    const expectedSig = crypto
      .createHmac('sha256', process.env['RAZORPAY_KEY_SECRET']!.trim())
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (!safeTimingEqualHex(expectedSig, razorpay_signature)) {
      res.status(400).json({ error: 'Payment signature verification failed. Subscription was not activated.' });
      return;
    }

    const [sub] = await db
      .select()
      .from(subscriptions)
      .where(and(eq(subscriptions.providerOrderId, razorpay_order_id), eq(subscriptions.userId, req.dbUser!.id)))
      .limit(1);

    if (!sub) {
      res.status(404).json({ error: 'Matching subscription order not found.' });
      return;
    }

    const [plan] = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.id, sub.planId)).limit(1);
    const startsAt = new Date();
    const expiresAt = new Date(startsAt.getTime() + (plan?.validityDays ?? 180) * 86400000);

    const [activated] = await db
      .update(subscriptions)
      .set({
        status: 'active',
        providerPaymentId: razorpay_payment_id,
        startsAt,
        expiresAt,
        updatedAt: new Date(),
      })
      .where(eq(subscriptions.id, sub.id))
      .returning();

    await db.insert(paymentTransactions).values({
      subscriptionId: sub.id,
      userId: req.dbUser!.id,
      planId: sub.planId,
      provider: 'razorpay',
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signatureVerified: true,
      amountInr: sub.amountInr,
      currency: 'INR',
      status: 'verified',
      eventType: 'payment.verified',
    });

    await logStudentActivitySafe(req.dbUser!.id, 'subscription_active', `Activated ${plan?.name ?? 'Subscription'}`, `Invoice ${sub.invoiceNumber}`);
    res.json({ subscription: activated, verified: true });
  } catch (err) {
    console.error('Payment verify error:', err);
    res.status(500).json({ error: 'Payment verification error.' });
  }
});

// Signed Razorpay Webhook (uses rawBody captured by express.json verify hook in server.ts)
router.post('/payments/razorpay/webhook', async (req: AuthRequest & { rawBody?: Buffer }, res: Response) => {
  try {
    const webhookSecret = (process.env['RAZORPAY_WEBHOOK_SECRET'] || '').trim();
    if (!webhookSecret) {
      res.status(503).json({ error: 'Webhook secret not configured.' });
      return;
    }
    const signature = String(req.headers['x-razorpay-signature'] || '');
    const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}));
    const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');

    if (!signature || !safeTimingEqualHex(expected, signature)) {
      res.status(400).json({ error: 'Invalid webhook signature.' });
      return;
    }

    const event = String(req.body?.event || '');
    const paymentEntity = req.body?.payload?.payment?.entity;
    const orderId = String(paymentEntity?.order_id || '');
    const paymentId = String(paymentEntity?.id || '');

    if ((event === 'payment.captured' || event === 'order.paid') && orderId) {
      const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.providerOrderId, orderId)).limit(1);
      if (sub && sub.status !== 'active') {
        const [plan] = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.id, sub.planId)).limit(1);
        const startsAt = new Date();
        const expiresAt = new Date(startsAt.getTime() + (plan?.validityDays ?? 180) * 86400000);
        await db
          .update(subscriptions)
          .set({ status: 'active', providerPaymentId: paymentId || sub.providerPaymentId, startsAt, expiresAt, updatedAt: new Date() })
          .where(eq(subscriptions.id, sub.id));

        await db.insert(paymentTransactions).values({
          subscriptionId: sub.id,
          userId: sub.userId,
          planId: sub.planId,
          provider: 'razorpay',
          orderId,
          paymentId,
          signatureVerified: true,
          amountInr: sub.amountInr,
          currency: 'INR',
          status: 'verified',
          eventType: event,
        });
      }
    }

    res.json({ received: true });
  } catch (err) {
    console.error('Webhook error:', err);
    res.status(500).json({ error: 'Webhook processing failed.' });
  }
});

router.post('/subscriptions/:id/cancel', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const reason = String(req.body?.reason ?? 'Requested by student').slice(0, 300);
  const [sub] = await db.select().from(subscriptions).where(and(eq(subscriptions.id, id), eq(subscriptions.userId, req.dbUser!.id))).limit(1);
  if (!sub) {
    res.status(404).json({ error: 'Subscription not found.' });
    return;
  }
  const [updated] = await db.update(subscriptions).set({ status: 'cancelled', cancelReason: reason, updatedAt: new Date() }).where(eq(subscriptions.id, id)).returning();
  await logStudentActivitySafe(req.dbUser!.id, 'subscription_cancelled', `Cancelled subscription #${sub.invoiceNumber || sub.id}`, reason);
  res.json({ subscription: updated });
});

router.post('/subscriptions/:id/refund-request', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const reason = String(req.body?.reason ?? '').trim().slice(0, 400);
  if (reason.length < 5) {
    res.status(400).json({ error: 'Please provide a brief reason for your refund request.' });
    return;
  }
  const [sub] = await db.select().from(subscriptions).where(and(eq(subscriptions.id, id), eq(subscriptions.userId, req.dbUser!.id))).limit(1);
  if (!sub) {
    res.status(404).json({ error: 'Subscription not found.' });
    return;
  }
  const [updated] = await db
    .update(subscriptions)
    .set({ refundStatus: 'requested', refundReason: reason, updatedAt: new Date() })
    .where(eq(subscriptions.id, id))
    .returning();
  await logStudentActivitySafe(req.dbUser!.id, 'refund_requested', `Refund requested for ${sub.invoiceNumber || sub.id}`, reason);
  res.json({ subscription: updated });
});

router.get('/subscriptions/:id/invoice.pdf', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.id, id)).limit(1);
  if (!sub) {
    res.status(404).json({ error: 'Subscription not found.' });
    return;
  }
  if (req.dbUser!.role !== 'admin' && sub.userId !== req.dbUser!.id) {
    res.status(403).json({ error: 'Not authorized to access this invoice.' });
    return;
  }
  const [plan] = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.id, sub.planId)).limit(1);
  const [owner] = await db.select().from(users).where(eq(users.id, sub.userId)).limit(1);

  const buf = buildSubscriptionInvoicePdfBuffer({
    invoiceNumber: sub.invoiceNumber || generateInvoiceNumber(sub.id),
    studentName: owner?.fullName ?? 'Student',
    studentEmail: owner?.email ?? '',
    planName: plan?.name ?? 'Recruitment Assistance',
    amountInr: sub.amountInr,
    status: sub.status,
    paymentProvider: sub.paymentProvider,
    paymentRef: sub.providerPaymentId || sub.providerOrderId || 'N/A',
    startsAt: sub.startsAt,
    expiresAt: sub.expiresAt,
    isComplimentary: sub.isComplimentary,
  });

  const safeInv = (sub.invoiceNumber || `SB-${sub.id}`).replace(/[^A-Za-z0-9._-]/g, '_');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Disposition', `attachment; filename="${safeInv}.pdf"`);
  res.send(buf);
});

// ==================== APPLICATION ASSISTANCE CENTRE ====================
router.post('/assistance/applications', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const schema = z.object({
      categoryId: z.number().int().positive(),
      cycleLabel: z.string().min(2).max(80).default('2026–2027 Cycle'),
      studentConsentGiven: z.literal(true),
      applicantSummary: z.object({
        fullName: z.string().min(2).max(100),
        dob: z.string().max(20).optional(),
        state: z.string().max(60).optional(),
        district: z.string().max(80).optional(),
        educationSummary: z.string().max(180).optional(),
        tradePreference: z.string().max(120).optional(),
        contactEmail: z.string().email().optional(),
        contactPhone: z.string().max(25).optional(),
      }),
      studentNotes: z.string().max(1000).optional(),
    });

    if (rejectCredentialContent(req.body)) {
      res.status(400).json({
        error: 'Security policy: never submit portal passwords, OTPs, PINs, or banking credentials.',
      });
      return;
    }

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please select a category, fill basic details, and confirm consent.' });
      return;
    }

    const u = req.dbUser!;
    const activeSub = await getActiveSubscriptionForUser(u.id);
    if (u.role !== 'admin') {
      if (!activeSub || !activeSub.includesAssistance) {
        res.status(403).json({ error: 'An active Recruitment Assist or Complete Support subscription is required.' });
        return;
      }
      const existingApps = await db
        .select()
        .from(recruitmentApplications)
        .where(eq(recruitmentApplications.userId, u.id));
      const activeCount = existingApps.filter((a) => a.assistanceStatus !== 'closed_withdrawn').length;
      if (activeCount >= (activeSub.applicationLimit ?? 0)) {
        res.status(403).json({
          error: `Your current plan supports up to ${activeSub.applicationLimit} application assistance requests. Upgrade or contact admin for additional requests.`,
        });
        return;
      }
    }

    const [cat] = await db.select().from(recruitmentCategories).where(eq(recruitmentCategories.id, parsed.data.categoryId)).limit(1);
    if (!cat || !cat.isActive) {
      res.status(404).json({ error: 'Recruitment category not found.' });
      return;
    }

    // Assign student's existing executive or first active desk
    const [assigned] = await db.select().from(executiveAssignments).where(eq(executiveAssignments.userId, u.id)).limit(1);
    const [fallbackExec] = await db.select().from(executives).where(eq(executives.isActive, true)).orderBy(asc(executives.id)).limit(1);
    const execId = assigned?.executiveId ?? fallbackExec?.id ?? null;

    const [created] = await db
      .insert(recruitmentApplications)
      .values({
        userId: u.id,
        categoryId: cat.id,
        executiveId: execId,
        cycleLabel: parsed.data.cycleLabel,
        assistanceStatus: 'assistance_requested',
        officialPortalStatus: 'not_submitted',
        submissionConfirmed: false,
        studentConsentGiven: true,
        studentConsentAt: new Date(),
        applicantSummary: parsed.data.applicantSummary,
        studentNotes: parsed.data.studentNotes ?? '',
        importantDatesLabel: cat.applicableDatesLabel,
        nextAction: 'Prepare and mark your required documents in the checklist for executive review.',
      })
      .returning();

    // Seed per-application document checklist from category configuration
    if (cat.requiredDocuments && cat.requiredDocuments.length > 0) {
      for (const docItem of cat.requiredDocuments) {
        await db
          .insert(applicationDocuments)
          .values({
            applicationId: created.id,
            docKey: docItem.key,
            docTitle: docItem.title,
            formatGuidance: docItem.formatGuidance,
            sizeGuidance: docItem.sizeGuidance,
            isMandatory: docItem.isMandatory,
            status: 'not_submitted',
          })
          .onConflictDoNothing();
      }
    }

    await logAppEvent(created.id, 'student', u.fullName, 'Assistance requested', `${cat.name} · ${parsed.data.cycleLabel}`);
    await logStudentActivitySafe(u.id, 'application_requested', `Requested assistance: ${cat.name}`, parsed.data.cycleLabel);

    const [hydrated] = await hydrateApplications([created]);
    res.status(201).json({ application: hydrated });
  } catch (err) {
    console.error('Create application error:', err);
    res.status(500).json({ error: 'Could not submit application assistance request.' });
  }
});

router.put('/assistance/applications/:id/student-action', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (rejectCredentialContent(req.body)) {
      res.status(400).json({ error: 'Never submit passwords, OTPs, or banking credentials.' });
      return;
    }

    const [appRow] = await db
      .select()
      .from(recruitmentApplications)
      .where(and(eq(recruitmentApplications.id, id), eq(recruitmentApplications.userId, req.dbUser!.id)))
      .limit(1);

    if (!appRow) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    const action = String(req.body?.action || 'update_notes');
    const updates: Record<string, unknown> = { updatedAt: new Date() };

    if (action === 'update_notes') {
      if (req.body?.studentNotes !== undefined) updates.studentNotes = String(req.body.studentNotes).slice(0, 1000);
      if (req.body?.applicantSummary && typeof req.body.applicantSummary === 'object') {
        updates.applicantSummary = { ...appRow.applicantSummary, ...req.body.applicantSummary };
      }
      await logAppEvent(id, 'student', req.dbUser!.fullName, 'Updated application notes', 'Student refreshed summary information.');
    } else if (action === 'approve') {
      updates.studentApprovalAt = new Date();
      updates.assistanceStatus = 'awaiting_official_submission';
      updates.nextAction = 'Log in personally to the official portal, verify every field, and submit your final application.';
      await logAppEvent(id, 'student', req.dbUser!.fullName, 'Approved application draft', 'Student reviewed and approved details prior to official portal submission.');
    } else if (action === 'confirm_submission') {
      const refNo = String(req.body?.applicationRefNumber || '').trim().slice(0, 80);
      if (refNo.length < 4) {
        res.status(400).json({ error: 'Please enter the official application reference/roll number to confirm submission.' });
        return;
      }
      updates.applicationRefNumber = refNo;
      updates.submissionConfirmed = true;
      updates.officialPortalStatus = 'submitted_verified';
      updates.assistanceStatus = 'submission_confirmation_received';
      updates.nextAction = 'Monitor Admit Card & Call Letter Centre for your upcoming examination schedule.';
      await logAppEvent(id, 'student', req.dbUser!.fullName, 'Submission confirmed by student', `Official reference: ${refNo}`);
    } else if (action === 'withdraw') {
      updates.assistanceStatus = 'closed_withdrawn';
      updates.nextAction = 'Request withdrawn by student.';
      await logAppEvent(id, 'student', req.dbUser!.fullName, 'Application withdrawn', 'Assistance request closed by student.');
    }

    const [updated] = await db.update(recruitmentApplications).set(updates).where(eq(recruitmentApplications.id, id)).returning();
    const [hydrated] = await hydrateApplications([updated]);
    res.json({ application: hydrated });
  } catch (err) {
    console.error('Student application action error:', err);
    res.status(500).json({ error: 'Could not update application.' });
  }
});

router.post(
  '/assistance/applications/:id/documents/:docId',
  requireAuth,
  privateDocUpload.single('file'),
  async (req: AuthRequest, res: Response) => {
    try {
      const appId = Number(req.params.id);
      const docId = Number(req.params.docId);
      const u = req.dbUser!;
      if (u.role !== 'admin') {
        const activeSub = await getActiveSubscriptionForUser(u.id);
        if (!activeSub || !activeSub.includesAssistance) {
          if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
          res.status(403).json({
            error: 'An active premium subscription is required to submit documents for form filling.',
          });
          return;
        }
      }
      const [appRow] = await db
        .select()
        .from(recruitmentApplications)
        .where(and(eq(recruitmentApplications.id, appId), eq(recruitmentApplications.userId, u.id)))
        .limit(1);

      if (!appRow) {
        if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        res.status(404).json({ error: 'Application not found.' });
        return;
      }

      const [docRow] = await db
        .select()
        .from(applicationDocuments)
        .where(and(eq(applicationDocuments.id, docId), eq(applicationDocuments.applicationId, appId)))
        .limit(1);

      if (!docRow) {
        if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        res.status(404).json({ error: 'Document item not found.' });
        return;
      }

      const studentNote = String(req.body?.studentNote ?? docRow.studentNote ?? '').slice(0, 400);
      const status = req.body?.status === 'not_applicable' ? 'not_applicable' : 'submitted_for_review';

      const [updated] = await db
        .update(applicationDocuments)
        .set({
          status,
          studentNote,
          privateFileName: req.file ? req.file.originalname : docRow.privateFileName,
          storedFilePath: req.file ? req.file.filename : docRow.storedFilePath,
          updatedAt: new Date(),
        })
        .where(eq(applicationDocuments.id, docId))
        .returning();

      await logAppEvent(appId, 'student', req.dbUser!.fullName, `Document updated: ${docRow.docTitle}`, status.replace(/_/g, ' '));
      const { storedFilePath, ...safeDoc } = updated;
      res.json({ document: { ...safeDoc, hasFile: Boolean(storedFilePath) } });
    } catch (err) {
      console.error('Document update error:', err);
      res.status(500).json({ error: 'Could not save document update.' });
    }
  }
);

router.get('/assistance/documents/:docId/file', requireAuth, async (req: AuthRequest, res: Response) => {
  const docId = Number(req.params.docId);
  const [docRow] = await db.select().from(applicationDocuments).where(eq(applicationDocuments.id, docId)).limit(1);
  if (!docRow || !docRow.storedFilePath) {
    res.status(404).json({ error: 'Document file not found.' });
    return;
  }
  const [appRow] = await db.select().from(recruitmentApplications).where(eq(recruitmentApplications.id, docRow.applicationId)).limit(1);
  if (!appRow) {
    res.status(404).json({ error: 'Application not found.' });
    return;
  }

  const u = req.dbUser!;
  const exec = await getExecutiveForUser(u);
  const isAllowed =
    u.role === 'admin' ||
    appRow.userId === u.id ||
    (exec && appRow.executiveId === exec.id);

  if (!isAllowed) {
    res.status(403).json({ error: 'Not authorized to access this private document.' });
    return;
  }

  const resolved = path.resolve(PRIVATE_DOC_DIR, path.basename(docRow.storedFilePath));
  if (!resolved.startsWith(PRIVATE_DOC_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Stored document file is unavailable.' });
    return;
  }

  const safeName = (docRow.privateFileName || 'document.pdf').replace(/[^A-Za-z0-9._-]/g, '_');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
  res.sendFile(resolved);
});

router.get('/assistance/applications/:id/call-letter/file', requireAuth, async (req: AuthRequest, res: Response) => {
  const appId = Number(req.params.id);
  if (!Number.isInteger(appId) || appId <= 0) {
    res.status(400).json({ error: 'Invalid application ID.' });
    return;
  }
  const [appRow] = await db
    .select()
    .from(recruitmentApplications)
    .where(eq(recruitmentApplications.id, appId))
    .limit(1);
  if (!appRow || !appRow.callLetterStoredPath) {
    res.status(404).json({ error: 'Call letter has not been uploaded for this application yet.' });
    return;
  }

  const u = req.dbUser!;
  if (u.role !== 'admin') {
    if (appRow.userId !== u.id) {
      res.status(403).json({ error: 'Not authorized to access this call letter.' });
      return;
    }
    const activeSub = await getActiveSubscriptionForUser(u.id);
    if (!activeSub || !activeSub.includesAssistance) {
      res.status(403).json({ error: 'An active premium subscription is required to download your call letter.' });
      return;
    }
  }

  const resolved = path.resolve(PRIVATE_DOC_DIR, path.basename(appRow.callLetterStoredPath));
  if (!resolved.startsWith(PRIVATE_DOC_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Stored call letter file is unavailable.' });
    return;
  }

  const safeName = (appRow.callLetterFileName || 'call-letter.pdf').replace(/[^A-Za-z0-9._-]/g, '_');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
  res.sendFile(resolved);
});

router.post('/assistance/admit-alerts/:id/acknowledge', requireAuth, async (req: AuthRequest, res: Response) => {
  const u = req.dbUser!;
  if (u.role !== 'admin') {
    const activeSub = await getActiveSubscriptionForUser(u.id);
    if (!activeSub || !activeSub.includesAssistance) {
      res.status(403).json({ error: 'An active premium subscription is required to access call letter updates.' });
      return;
    }
  }
  const alertId = Number(req.params.id);
  if (!Number.isInteger(alertId) || alertId <= 0) {
    res.status(400).json({ error: 'Invalid alert ID.' });
    return;
  }
  await db
    .insert(admitCardAcknowledgements)
    .values({ userId: u.id, alertId })
    .onConflictDoNothing();
  res.json({ ok: true });
});

// ==================== EXECUTIVE DASHBOARD (Part 43) ====================
router.get('/executive/dashboard', requireExecutiveOrAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const isAdmin = req.dbUser!.role === 'admin';
    const exec = req.executiveProfile;

    let appRows: Array<typeof recruitmentApplications.$inferSelect> = [];
    if (isAdmin) {
      appRows = await db.select().from(recruitmentApplications).orderBy(desc(recruitmentApplications.updatedAt)).limit(100);
    } else if (exec) {
      appRows = await db
        .select()
        .from(recruitmentApplications)
        .where(eq(recruitmentApplications.executiveId, exec.id))
        .orderBy(desc(recruitmentApplications.updatedAt));
    }

    const hydrated = await hydrateApplications(appRows);
    const execList = await db.select().from(executives).where(eq(executives.isActive, true));

    res.json({
      executive: exec ?? null,
      isAdmin,
      executives: execList,
      applications: hydrated,
      summary: {
        totalAssigned: hydrated.length,
        newRequests: hydrated.filter((a) => a.assistanceStatus === 'assistance_requested').length,
        pendingDocs: hydrated.filter((a) => (a.documents || []).some((d) => d.status === 'submitted_for_review' || d.status === 'not_submitted')).length,
        underReview: hydrated.filter((a) => a.assistanceStatus === 'documents_under_review').length,
        correctionsNeeded: hydrated.filter((a) => a.assistanceStatus === 'correction_required').length,
        admitFollowUps: hydrated.filter((a) => a.assistanceStatus === 'admit_card_announced' || a.admitCardStatus === 'announced').length,
        completed: hydrated.filter((a) => a.assistanceStatus === 'completed').length,
      },
    });
  } catch (err) {
    console.error('Executive dashboard error:', err);
    res.status(500).json({ error: 'Unable to load executive dashboard.' });
  }
});

router.put('/executive/applications/:id', requireExecutiveOrAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const [appRow] = await db.select().from(recruitmentApplications).where(eq(recruitmentApplications.id, id)).limit(1);
    if (!appRow) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    const isAdmin = req.dbUser!.role === 'admin';
    if (!isAdmin && (!req.executiveProfile || appRow.executiveId !== req.executiveProfile.id)) {
      res.status(403).json({ error: 'You are not assigned to this application.' });
      return;
    }

    if (rejectCredentialContent(req.body)) {
      res.status(400).json({ error: 'Never record portal passwords, OTPs, or banking credentials.' });
      return;
    }

    const schema = z.object({
      assistanceStatus: z.enum(ASSISTANCE_STATUS_VALUES).optional(),
      officialPortalStatus: z.string().max(60).optional(),
      applicationRefNumber: z.string().max(80).optional(),
      nextAction: z.string().max(300).optional(),
      correctionNote: z.string().max(600).optional(),
      executiveNotes: z.string().max(1000).optional(),
      admitCardStatus: z.string().max(60).optional(),
      callLetterStatus: z.string().max(60).optional(),
      importantDatesLabel: z.string().max(200).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid application status update.' });
      return;
    }

    const updates: Record<string, unknown> = { ...parsed.data, updatedAt: new Date() };
    const finalRef = (parsed.data.applicationRefNumber ?? appRow.applicationRefNumber ?? '').trim();
    if (parsed.data.officialPortalStatus === 'submitted_verified' && finalRef.length < 4) {
      res.status(400).json({ error: 'Cannot mark application officially submitted without a valid reference number.' });
      return;
    }
    if (parsed.data.officialPortalStatus === 'submitted_verified') {
      updates.submissionConfirmed = true;
    }

    const [updated] = await db.update(recruitmentApplications).set(updates).where(eq(recruitmentApplications.id, id)).returning();
    await logAppEvent(
      id,
      isAdmin ? 'admin' : 'executive',
      req.executiveProfile?.name ?? req.dbUser!.fullName,
      `Status updated: ${(updated.assistanceStatus || '').replace(/_/g, ' ')}`,
      parsed.data.correctionNote || parsed.data.nextAction || ''
    );
    await logAuditSafe(req.dbUser, 'application_updated', `app:${id}`, updated.assistanceStatus);

    const [hydrated] = await hydrateApplications([updated]);
    res.json({ application: hydrated });
  } catch (err) {
    console.error('Executive update app error:', err);
    res.status(500).json({ error: 'Could not update application.' });
  }
});

router.put('/executive/documents/:docId', requireExecutiveOrAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const docId = Number(req.params.docId);
    const [docRow] = await db.select().from(applicationDocuments).where(eq(applicationDocuments.id, docId)).limit(1);
    if (!docRow) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }
    const [appRow] = await db.select().from(recruitmentApplications).where(eq(recruitmentApplications.id, docRow.applicationId)).limit(1);
    if (!appRow) {
      res.status(404).json({ error: 'Parent application not found.' });
      return;
    }
    const isAdmin = req.dbUser!.role === 'admin';
    if (!isAdmin && (!req.executiveProfile || appRow.executiveId !== req.executiveProfile.id)) {
      res.status(403).json({ error: 'Not authorized to verify this document.' });
      return;
    }

    const schema = z.object({
      status: z.enum(['not_submitted', 'submitted_for_review', 'under_verification', 'correction_required', 'verified', 'not_applicable']),
      reviewerNote: z.string().max(400).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid document status.' });
      return;
    }

    const [updated] = await db
      .update(applicationDocuments)
      .set({
        status: parsed.data.status,
        reviewerNote: parsed.data.reviewerNote ?? docRow.reviewerNote,
        verifiedByUserId: parsed.data.status === 'verified' ? req.dbUser!.id : docRow.verifiedByUserId,
        verifiedAt: parsed.data.status === 'verified' ? new Date() : docRow.verifiedAt,
        updatedAt: new Date(),
      })
      .where(eq(applicationDocuments.id, docId))
      .returning();

    await logAppEvent(
      appRow.id,
      isAdmin ? 'admin' : 'executive',
      req.executiveProfile?.name ?? req.dbUser!.fullName,
      `Document ${parsed.data.status.replace(/_/g, ' ')}: ${docRow.docTitle}`,
      parsed.data.reviewerNote || ''
    );
    const { storedFilePath, ...safeDoc } = updated;
    res.json({ document: { ...safeDoc, hasFile: Boolean(storedFilePath) } });
  } catch (err) {
    console.error('Executive doc review error:', err);
    res.status(500).json({ error: 'Could not update document verification status.' });
  }
});

// ==================== ADMIN MANAGEMENT ROUTES ====================
router.get('/admin/assistance/overview', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const [categories, plans, subs, txs, apps, updates, alerts, execs, userList] = await Promise.all([
      db.select().from(recruitmentCategories).orderBy(asc(recruitmentCategories.sortOrder), asc(recruitmentCategories.id)),
      db.select().from(subscriptionPlans).orderBy(asc(subscriptionPlans.sortOrder), asc(subscriptionPlans.id)),
      db.select().from(subscriptions).orderBy(desc(subscriptions.createdAt)).limit(100),
      db.select().from(paymentTransactions).orderBy(desc(paymentTransactions.createdAt)).limit(100),
      db.select().from(recruitmentApplications).orderBy(desc(recruitmentApplications.updatedAt)).limit(100),
      db.select().from(recruitmentUpdates).orderBy(desc(recruitmentUpdates.publishedDate), desc(recruitmentUpdates.id)),
      db.select().from(admitCardAlerts).orderBy(desc(admitCardAlerts.lastVerifiedDate), desc(admitCardAlerts.id)),
      db.select().from(executives).orderBy(asc(executives.id)),
      db.select({ id: users.id, fullName: users.fullName, email: users.email, role: users.role }).from(users).orderBy(desc(users.createdAt)).limit(100),
    ]);

    const planMap = new Map(plans.map((p) => [p.id, p]));
    const userMap = new Map(userList.map((u) => [u.id, u]));
    const hydratedApps = await hydrateApplications(apps);

    res.json({
      categories,
      plans,
      subscriptions: subs.map((s) => ({
        ...s,
        planName: planMap.get(s.planId)?.name ?? 'Plan',
        studentName: userMap.get(s.userId)?.fullName ?? `User #${s.userId}`,
        studentEmail: userMap.get(s.userId)?.email ?? '',
      })),
      transactions: txs,
      applications: hydratedApps,
      updates,
      alerts,
      executives: execs,
      users: userList,
      paymentsConfigured: isRazorpayConfigured(),
    });
  } catch (err) {
    console.error('Admin assistance overview error:', err);
    res.status(500).json({ error: 'Unable to load recruitment assistance admin data.' });
  }
});

// Admin: Recruitment Categories CRUD
router.post('/admin/categories', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const schema = z.object({
      name: z.string().min(2).max(120),
      shortLabel: z.string().max(24).default('ARMY'),
      officialNotificationTitle: z.string().min(2).max(200),
      eligibilityCriteria: z.string().min(5).max(1500),
      applicableDatesLabel: z.string().max(200).default('To be announced'),
      applicationOpenDate: z.string().max(20).optional(),
      applicationCloseDate: z.string().max(20).optional(),
      officialPortalUrl: z.string().url().default('https://joinindianarmy.nic.in'),
      applicationFeeInfo: z.string().max(300).default('Confirm in official notification'),
      examInfo: z.string().max(600).default(''),
      admitCardInfo: z.string().max(400).default(''),
      stageInfo: z.string().max(600).default(''),
      lastVerifiedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      isVerified: z.boolean().default(false),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete required recruitment category fields.' });
      return;
    }
    const slug = `${parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString().slice(-4)}`;
    const [created] = await db
      .insert(recruitmentCategories)
      .values({
        ...parsed.data,
        slug,
        officialPortalUrl: safeHttpsUrl(parsed.data.officialPortalUrl),
        lastVerifiedDate: parsed.data.lastVerifiedDate || new Date().toISOString().slice(0, 10),
        requiredDocuments: [
          { key: 'education_cert', title: 'Educational Certificates & Marksheets', formatGuidance: 'PDF / JPG clear scan', sizeGuidance: '100 KB – 1 MB', isMandatory: true },
          { key: 'identity_doc', title: 'Aadhaar / Valid Photo ID', formatGuidance: 'PDF / JPG clear scan', sizeGuidance: '100 KB – 1 MB', isMandatory: true },
          { key: 'photograph', title: 'Recent Passport Photograph', formatGuidance: 'JPG white background', sizeGuidance: '10 KB – 50 KB', isMandatory: true },
        ],
      })
      .returning();
    await logAuditSafe(req.dbUser, 'category_created', `category:${created.id}`, created.name);
    res.status(201).json({ category: created });
  } catch (err) {
    console.error('Admin category create error:', err);
    res.status(500).json({ error: 'Could not create recruitment category.' });
  }
});

router.delete('/admin/categories/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  await db.delete(recruitmentCategories).where(eq(recruitmentCategories.id, id));
  await logAuditSafe(req.dbUser, 'category_deleted', `category:${id}`);
  res.json({ ok: true });
});

// Admin: Subscription Plans create/edit
router.put('/admin/plans/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      name: z.string().min(2).max(120).optional(),
      tagline: z.string().max(240).optional(),
      priceInr: z.number().int().min(0).max(100000).optional(),
      validityDays: z.number().int().min(7).max(1095).optional(),
      applicationLimit: z.number().int().min(0).max(100).optional(),
      supportLimitLabel: z.string().max(200).optional(),
      benefits: z.array(z.string()).optional(),
      isActive: z.boolean().optional(),
      renewalPolicy: z.string().max(400).optional(),
      cancellationPolicy: z.string().max(400).optional(),
      refundPolicy: z.string().max(400).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) {
      res.status(400).json({ error: 'Invalid plan update fields.' });
      return;
    }
    const [updated] = await db
      .update(subscriptionPlans)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(subscriptionPlans.id, id))
      .returning();
    await logAuditSafe(req.dbUser, 'plan_updated', `plan:${id}`, `${updated?.name} ₹${updated?.priceInr}`);
    res.json({ plan: updated });
  } catch (err) {
    console.error('Admin plan update error:', err);
    res.status(500).json({ error: 'Could not update subscription plan.' });
  }
});

// Admin: Grant authorized complimentary subscription (with audit log)
router.post('/admin/subscriptions/complimentary', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const schema = z.object({
      userId: z.number().int().positive(),
      planId: z.number().int().positive(),
      reason: z.string().min(3).max(250),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Select student, plan, and provide an authorization reason.' });
      return;
    }
    const [plan] = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.id, parsed.data.planId)).limit(1);
    if (!plan) {
      res.status(404).json({ error: 'Plan not found.' });
      return;
    }
    const startsAt = new Date();
    const expiresAt = new Date(startsAt.getTime() + plan.validityDays * 86400000);

    const [created] = await db
      .insert(subscriptions)
      .values({
        userId: parsed.data.userId,
        planId: plan.id,
        status: 'active',
        paymentProvider: 'complimentary',
        amountInr: 0,
        startsAt,
        expiresAt,
        isComplimentary: true,
        grantedByAdminId: req.dbUser!.id,
        grantReason: parsed.data.reason,
      })
      .returning();
    const invoiceNumber = generateInvoiceNumber(created.id);
    const [updated] = await db.update(subscriptions).set({ invoiceNumber }).where(eq(subscriptions.id, created.id)).returning();

    await logAuditSafe(req.dbUser, 'complimentary_subscription', `user:${parsed.data.userId}`, `${plan.name} — ${parsed.data.reason}`);
    await logStudentActivitySafe(parsed.data.userId, 'subscription_active', `Complimentary access granted: ${plan.name}`, parsed.data.reason);
    res.status(201).json({ subscription: updated });
  } catch (err) {
    console.error('Admin complimentary sub error:', err);
    res.status(500).json({ error: 'Could not grant complimentary subscription.' });
  }
});

router.put('/admin/subscriptions/:id/refund', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const refundStatus = String(req.body?.refundStatus || 'approved');
  const allowed = ['approved', 'rejected', 'processed'];
  if (!allowed.includes(refundStatus)) {
    res.status(400).json({ error: 'Invalid refund decision.' });
    return;
  }
  const [updated] = await db
    .update(subscriptions)
    .set({
      refundStatus,
      status: refundStatus === 'processed' ? 'refunded' : undefined,
      updatedAt: new Date(),
    })
    .where(eq(subscriptions.id, id))
    .returning();
  await logAuditSafe(req.dbUser, 'refund_status_updated', `sub:${id}`, refundStatus);
  res.json({ subscription: updated });
});

// Admin: Live Recruitment Updates CRUD
router.post('/admin/updates', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const schema = z.object({
      categoryId: z.number().int().positive().nullable().optional(),
      title: z.string().min(3).max(180),
      updateType: z.string().min(2).max(40),
      cycleLabel: z.string().min(2).max(80),
      summary: z.string().min(5).max(1000),
      sourceName: z.string().min(2).max(120),
      officialUrl: z.string().url(),
      publishedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      applicableDates: z.string().max(200).optional(),
      isVerified: z.boolean().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete required recruitment update details.' });
      return;
    }
    const [created] = await db
      .insert(recruitmentUpdates)
      .values({
        ...parsed.data,
        officialUrl: safeHttpsUrl(parsed.data.officialUrl),
        lastVerifiedDate: new Date().toISOString().slice(0, 10),
      })
      .returning();
    await logAuditSafe(req.dbUser, 'recruitment_update_published', `update:${created.id}`, created.title);
    res.status(201).json({ update: created });
  } catch (err) {
    console.error('Admin update create error:', err);
    res.status(500).json({ error: 'Could not publish recruitment update.' });
  }
});

router.put('/admin/updates/:id/archive', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const isArchived = Boolean(req.body?.isArchived ?? true);
  const [updated] = await db.update(recruitmentUpdates).set({ isArchived, updatedAt: new Date() }).where(eq(recruitmentUpdates.id, id)).returning();
  res.json({ update: updated });
});

router.delete('/admin/updates/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  await db.delete(recruitmentUpdates).where(eq(recruitmentUpdates.id, Number(req.params.id)));
  res.json({ ok: true });
});

// Admin: Admit Card & Call Letter Alerts CRUD
router.post('/admin/admit-alerts', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const schema = z.object({
      categoryId: z.number().int().positive().nullable().optional(),
      title: z.string().min(3).max(180),
      alertKind: z.enum(['admit_card', 'call_letter']),
      cycleLabel: z.string().min(2).max(80),
      officialDownloadUrl: z.string().url(),
      instructions: z.string().min(5).max(1200),
      requiredDocs: z.array(z.string()).default([]),
      examReportingInfo: z.string().max(500).optional(),
      isVerified: z.boolean().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete required admit card / call letter alert fields.' });
      return;
    }
    const [created] = await db
      .insert(admitCardAlerts)
      .values({
        ...parsed.data,
        officialDownloadUrl: safeHttpsUrl(parsed.data.officialDownloadUrl),
        lastVerifiedDate: new Date().toISOString().slice(0, 10),
      })
      .returning();
    await logAuditSafe(req.dbUser, 'admit_alert_published', `alert:${created.id}`, created.title);
    res.status(201).json({ alert: created });
  } catch (err) {
    console.error('Admin admit alert error:', err);
    res.status(500).json({ error: 'Could not publish admit card alert.' });
  }
});

router.delete('/admin/admit-alerts/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  await db.delete(admitCardAlerts).where(eq(admitCardAlerts.id, Number(req.params.id)));
  res.json({ ok: true });
});

// Admin: Assign application to executive & link executive to user account
router.put('/admin/applications/:id/assign', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const executiveId = Number(req.body?.executiveId);
  if (!Number.isInteger(id) || !Number.isInteger(executiveId)) {
    res.status(400).json({ error: 'Invalid application or executive ID.' });
    return;
  }
  const [updated] = await db
    .update(recruitmentApplications)
    .set({ executiveId, updatedAt: new Date() })
    .where(eq(recruitmentApplications.id, id))
    .returning();
  await logAppEvent(id, 'admin', req.dbUser!.fullName, 'Assigned executive', `Executive #${executiveId}`);
  await logAuditSafe(req.dbUser, 'app_exec_assigned', `app:${id}`, `exec:${executiveId}`);
  res.json({ application: updated });
});

// Admin: Upload premium Call Letter file for a specific subscribed student's application
router.post(
  '/admin/applications/:id/call-letter',
  requireAdmin,
  privateDocUpload.single('file'),
  async (req: AuthRequest, res: Response) => {
    try {
      const appId = Number(req.params.id);
      if (!Number.isInteger(appId) || appId <= 0) {
        if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        res.status(400).json({ error: 'Invalid application ID.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'Please select a Call Letter PDF or image file to upload.' });
        return;
      }

      const [appRow] = await db
        .select()
        .from(recruitmentApplications)
        .where(eq(recruitmentApplications.id, appId))
        .limit(1);
      if (!appRow) {
        if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        res.status(404).json({ error: 'Application not found.' });
        return;
      }

      const note = String(req.body?.note ?? '').trim().slice(0, 600);
      const [updated] = await db
        .update(recruitmentApplications)
        .set({
          callLetterFileName: req.file.originalname,
          callLetterStoredPath: req.file.filename,
          callLetterUploadedAt: new Date(),
          callLetterNote: note,
          callLetterStatus: 'issued',
          updatedAt: new Date(),
        })
        .where(eq(recruitmentApplications.id, appId))
        .returning();

      await logAppEvent(
        appId,
        'admin',
        req.dbUser!.fullName,
        'Call Letter Uploaded (Premium)',
        note || req.file.originalname
      );
      await logAuditSafe(req.dbUser, 'call_letter_uploaded', `app:${appId}`, req.file.originalname);

      const { callLetterStoredPath: _hidden, ...safeApp } = updated;
      res.json({ application: { ...safeApp, hasCallLetterFile: true } });
    } catch (err) {
      console.error('Admin call letter upload error:', err);
      res.status(500).json({ error: 'Could not upload call letter file.' });
    }
  }
);

router.put('/admin/executives/:id/link-user', requireAdmin, async (req: AuthRequest, res: Response) => {
  const execId = Number(req.params.id);
  const userId = Number(req.body?.userId);
  if (!Number.isInteger(execId) || !Number.isInteger(userId)) {
    res.status(400).json({ error: 'Invalid executive or user ID.' });
    return;
  }
  await db.update(executives).set({ userId }).where(eq(executives.id, execId));
  const [targetUser] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (targetUser && targetUser.role === 'student') {
    await db.update(users).set({ role: 'executive' }).where(eq(users.id, userId));
  }
  await logAuditSafe(req.dbUser, 'executive_linked', `exec:${execId}`, `user:${userId}`);
  res.json({ ok: true });
});

export default router;
