import { NextResponse } from 'next/server';
import { listSchools, upsertEcoUser } from '@/lib/eco/db';
import { requireEcoUser } from '@/lib/eco/session';
import type { EcoRole } from '@/lib/eco/types';

export const runtime = 'nodejs';

export async function GET() {
  const { user, error } = await requireEcoUser();
  if (error || !user) return error;
  return NextResponse.json({ ok: true, user, schools: listSchools() });
}

export async function PATCH(request: Request) {
  const { user, error } = await requireEcoUser();
  if (error || !user) return error;

  const body = (await request.json().catch(() => null)) as {
    schoolId?: string;
    className?: string;
    name?: string;
    image?: string;
    role?: EcoRole;
  } | null;
  if (!body) return NextResponse.json({ ok: false, error: 'invalid_body' }, { status: 400 });

  let nextImage = user.image;
  if (body.image != null) {
    const raw = String(body.image).trim();
    if (!raw) {
      nextImage = '';
    } else if (raw.startsWith('/api/media/') || raw.startsWith('https://')) {
      nextImage = raw.slice(0, 500);
    } else {
      return NextResponse.json({ ok: false, error: 'invalid_image' }, { status: 400 });
    }
  }

  const next = {
    ...user,
    schoolId: body.schoolId != null ? String(body.schoolId) : user.schoolId,
    className: body.className != null ? String(body.className).slice(0, 40) : user.className,
    name: body.name != null ? String(body.name).slice(0, 80) : user.name,
    image: nextImage,
    updatedAt: new Date().toISOString(),
  };

  // Only existing admins can promote roles
  if (body.role && user.role === 'admin') {
    next.role = body.role;
  }

  upsertEcoUser(next);
  return NextResponse.json({ ok: true, user: next });
}
