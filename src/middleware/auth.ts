import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { executives, users } from '../db/schema.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: typeof users.$inferSelect;
  executiveProfile?: typeof executives.$inferSelect | null;
}

export async function getExecutiveForUser(user: typeof users.$inferSelect) {
  const byUserId = await db.select().from(executives).where(eq(executives.userId, user.id)).limit(1);
  if (byUserId[0]) return byUserId[0];
  if (user.email) {
    const byEmail = await db.select().from(executives).where(eq(executives.email, user.email.toLowerCase())).limit(1);
    if (byEmail[0]) return byEmail[0];
  }
  return null;
}

export async function upsertUserFromToken(decoded: DecodedIdToken) {
  const email = (decoded.email ?? '').trim().toLowerCase();
  const displayName = decoded.name?.trim() || (email ? email.split('@')[0] : 'Cadet');
  const configuredAdmin = (process.env['ADMIN_EMAIL'] ?? '').trim().toLowerCase();
  const existing = await db.select().from(users).where(eq(users.uid, decoded.uid)).limit(1);

  if (existing[0]) {
    const shouldPromote = Boolean(configuredAdmin && email === configuredAdmin && existing[0].role !== 'admin');
    if (shouldPromote || existing[0].email !== email) {
      const updated = await db
        .update(users)
        .set({
          email,
          role: shouldPromote ? 'admin' : existing[0].role,
          updatedAt: new Date(),
        })
        .where(eq(users.id, existing[0].id))
        .returning();
      return { user: updated[0], isNew: false };
    }
    return { user: existing[0], isNew: false };
  }

  // First user ever created or matching configured ADMIN_EMAIL gets admin role
  const allUsersCount = await db.select({ id: users.id }).from(users).limit(1);
  const role =
    (configuredAdmin && email === configuredAdmin) || allUsersCount.length === 0 ? 'admin' : 'student';

  const inserted = await db
    .insert(users)
    .values({
      uid: decoded.uid,
      email,
      fullName: displayName,
      role,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: { email, updatedAt: new Date() },
    })
    .returning();

  return { user: inserted[0], isNew: true };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    const { user } = await upsertUserFromToken(decoded);
    req.dbUser = user;
    next();
  } catch (error) {
    console.error('Auth verification failed:', error);
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  await requireAuth(req, res, async () => {
    if (!req.dbUser || req.dbUser.role !== 'admin') {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    next();
  });
};

export const requireExecutiveOrAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  await requireAuth(req, res, async () => {
    if (!req.dbUser) {
      res.status(401).json({ error: 'Please sign in to continue.' });
      return;
    }
    if (req.dbUser.role === 'admin') {
      req.executiveProfile = await getExecutiveForUser(req.dbUser);
      next();
      return;
    }
    const exec = await getExecutiveForUser(req.dbUser);
    if (req.dbUser.role === 'executive' || exec) {
      req.executiveProfile = exec;
      next();
      return;
    }
    res.status(403).json({ error: 'Executive or administrator access required.' });
  });
};
