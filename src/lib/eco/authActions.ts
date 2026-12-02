import {
  createAuthToken,
  ecoUid,
  findAuthToken,
  findUserByEmail,
  findUserById,
  markAuthTokenUsed,
  upsertEcoUser,
} from '@/lib/eco/db';
import { sendPasswordResetEmail, sendVerificationEmail } from '@/lib/eco/mail';
import {
  createRawToken,
  hashPassword,
  hashToken,
  isStrongPassword,
  isValidEmail,
  normalizeEmail,
} from '@/lib/eco/password';
import type { EcoUser } from '@/lib/eco/types';

function roleFromEmail(email: string) {
  const adminEmails = String(process.env.ECO_ADMIN_EMAILS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  const teacherEmails = String(process.env.ECO_TEACHER_EMAILS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  if (adminEmails.includes(email)) return 'admin' as const;
  if (teacherEmails.includes(email)) return 'teacher' as const;
  return 'student' as const;
}

function hoursFromNow(hours: number) {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

export async function registerWithEmail(input: {
  email: string;
  password: string;
  name: string;
}) {
  const email = normalizeEmail(input.email);
  const name = input.name.trim() || email.split('@')[0] || 'Учасник';
  const password = input.password;

  if (!isValidEmail(email)) return { ok: false as const, error: 'invalid_email' };
  if (!isStrongPassword(password)) return { ok: false as const, error: 'weak_password' };

  const existing = findUserByEmail(email);
  if (existing) {
    if (existing.passwordHash && !existing.emailVerified) {
      try {
        await issueVerificationEmail(existing);
        return { ok: true as const, resent: true };
      } catch (err) {
        console.error('[eco-register] resend verification failed', err);
        return { ok: false as const, error: 'email_failed' };
      }
    }
    if (existing.googleId && !existing.googleId.startsWith('local_') && !existing.passwordHash) {
      return { ok: false as const, error: 'use_google' };
    }
    return { ok: false as const, error: 'email_taken' };
  }

  const now = new Date().toISOString();
  const id = ecoUid('user');
  const user: EcoUser = {
    id,
    googleId: `local_${id}`,
    email,
    name,
    image: '',
    role: roleFromEmail(email),
    schoolId: 'school-volyn-open',
    className: '',
    passwordHash: await hashPassword(password),
    emailVerified: false,
    createdAt: now,
    updatedAt: now,
  };
  upsertEcoUser(user);
  try {
    await issueVerificationEmail(user);
  } catch (err) {
    console.error('[eco-register] verification email failed', err);
    return { ok: false as const, error: 'email_failed' };
  }
  return { ok: true as const, resent: false };
}

export async function issueVerificationEmail(user: EcoUser) {
  const raw = createRawToken();
  createAuthToken(user.id, 'verify', hashToken(raw), hoursFromNow(24));
  await sendVerificationEmail(user.email, raw, user.name);
}

export async function verifyEmailToken(rawToken: string) {
  if (!rawToken) return { ok: false as const, error: 'invalid_token' };
  const token = findAuthToken(hashToken(rawToken), 'verify');
  if (!token || token.usedAt) return { ok: false as const, error: 'invalid_token' };
  if (token.expiresAt < new Date().toISOString()) return { ok: false as const, error: 'expired_token' };

  const ecoUser = findUserById(token.userId);
  if (!ecoUser) return { ok: false as const, error: 'invalid_token' };

  upsertEcoUser({
    ...ecoUser,
    emailVerified: true,
    updatedAt: new Date().toISOString(),
  });
  markAuthTokenUsed(token.id);
  return { ok: true as const, email: ecoUser.email };
}

export async function requestPasswordReset(emailRaw: string) {
  const email = normalizeEmail(emailRaw);
  // Always succeed outwardly to avoid email enumeration
  if (!isValidEmail(email)) return { ok: true as const };

  const user = findUserByEmail(email);
  if (!user) return { ok: true as const };
  if (!user.emailVerified && !user.passwordHash) return { ok: true as const };

  // Allow Google users to set a local password via reset too
  const raw = createRawToken();
  createAuthToken(user.id, 'reset', hashToken(raw), hoursFromNow(1));
  await sendPasswordResetEmail(user.email, raw, user.name);
  return { ok: true as const };
}

export async function resetPasswordWithToken(rawToken: string, password: string) {
  if (!isStrongPassword(password)) return { ok: false as const, error: 'weak_password' };
  if (!rawToken) return { ok: false as const, error: 'invalid_token' };

  const token = findAuthToken(hashToken(rawToken), 'reset');
  if (!token || token.usedAt) return { ok: false as const, error: 'invalid_token' };
  if (token.expiresAt < new Date().toISOString()) return { ok: false as const, error: 'expired_token' };

  const user = findUserById(token.userId);
  if (!user) return { ok: false as const, error: 'invalid_token' };

  upsertEcoUser({
    ...user,
    passwordHash: await hashPassword(password),
    emailVerified: true,
    updatedAt: new Date().toISOString(),
  });
  markAuthTokenUsed(token.id);
  return { ok: true as const };
}

export async function resendVerification(emailRaw: string) {
  const email = normalizeEmail(emailRaw);
  if (!isValidEmail(email)) return { ok: false as const, error: 'invalid_email' };
  const user = findUserByEmail(email);
  if (!user) return { ok: true as const };
  if (user.emailVerified) return { ok: true as const, already: true };
  if (!user.passwordHash) return { ok: false as const, error: 'use_google' };
  await issueVerificationEmail(user);
  return { ok: true as const };
}
