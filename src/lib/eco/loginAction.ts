'use server';

import { AuthError } from 'next-auth';
import { signIn } from '@/auth';
import { findUserByEmail } from '@/lib/eco/db';
import { normalizeEmail, verifyPassword } from '@/lib/eco/password';

export type LoginResult = { ok: true } | { ok: false; error: string };

export async function credentialsLogin(emailRaw: string, password: string): Promise<LoginResult> {
  const email = normalizeEmail(emailRaw);
  if (!email || !password) return { ok: false, error: 'invalid' };

  const user = findUserByEmail(email);
  if (user?.passwordHash) {
    const match = await verifyPassword(password, user.passwordHash);
    if (match && !user.emailVerified) {
      return { ok: false, error: 'not_verified' };
    }
  }

  try {
    await signIn('credentials', {
      email,
      password,
      redirectTo: '/ecomonitoring/cabinet/',
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof AuthError) {
      return { ok: false, error: 'invalid' };
    }
    // Successful auth throws a redirect; rethrow it
    throw error;
  }
}

export async function googleLogin() {
  await signIn('google', { redirectTo: '/ecomonitoring/cabinet/' });
}
