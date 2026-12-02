import { auth } from '@/auth';
import { findUserById } from '@/lib/eco/db';
import type { EcoRole, EcoUser } from '@/lib/eco/types';
import { NextResponse } from 'next/server';

export async function getEcoSessionUser(): Promise<EcoUser | null> {
  const session = await auth();
  const ecoId = session?.user?.ecoId;
  if (!ecoId) return null;
  return findUserById(ecoId) ?? null;
}

export async function requireEcoUser(roles?: EcoRole[]): Promise<
  { user: EcoUser; error: null } | { user: null; error: NextResponse }
> {
  const user = await getEcoSessionUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 }),
    };
  }
  if (roles && !roles.includes(user.role)) {
    return {
      user: null,
      error: NextResponse.json({ ok: false, error: 'forbidden' }, { status: 403 }),
    };
  }
  return { user, error: null };
}
