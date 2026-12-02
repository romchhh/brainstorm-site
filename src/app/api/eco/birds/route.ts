import { NextResponse } from 'next/server';
import {
  ecoUid,
  getBirdObservation,
  insertBirdObservation,
  listSpecies,
  updateBirdObservation,
} from '@/lib/eco/db';
import { canManageObservation, visibleBirds } from '@/lib/eco/queries';
import { requireEcoUser, getEcoSessionUser } from '@/lib/eco/session';
import type { BirdObservation } from '@/lib/eco/types';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const locale = searchParams.get('locale') === 'en' ? 'en' : 'uk';
  const mine = searchParams.get('mine') === '1';
  const speciesId = searchParams.get('speciesId') || '';
  const community = searchParams.get('community') || '';
  const schoolId = searchParams.get('schoolId') || '';
  const from = searchParams.get('from') || '';
  const to = searchParams.get('to') || '';

  const viewer = await getEcoSessionUser();
  let rows = visibleBirds(viewer, locale);

  if (mine && viewer) rows = rows.filter((r) => r.userId === viewer.id);
  if (speciesId) rows = rows.filter((r) => r.speciesId === speciesId);
  if (community) rows = rows.filter((r) => r.community === community);
  if (schoolId) rows = rows.filter((r) => r.schoolId === schoolId);
  if (from) rows = rows.filter((r) => r.observedAt >= from);
  if (to) rows = rows.filter((r) => r.observedAt <= to);

  return NextResponse.json({
    ok: true,
    items: rows,
    species: listSpecies(locale),
  });
}

export async function POST(request: Request) {
  const { user, error } = await requireEcoUser();
  if (error || !user) return error;

  const body = (await request.json().catch(() => null)) as Partial<BirdObservation> | null;
  if (!body) return NextResponse.json({ ok: false, error: 'invalid_body' }, { status: 400 });

  const speciesId = String(body.speciesId || '');
  const observedAt = String(body.observedAt || '');
  const count = Number(body.count);
  const lat = Number(body.lat);
  const lng = Number(body.lng);

  if (!speciesId || !observedAt || !Number.isFinite(count) || count < 1) {
    return NextResponse.json({ ok: false, error: 'validation' }, { status: 400 });
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ ok: false, error: 'location_required' }, { status: 400 });
  }

  const now = new Date().toISOString();
  const item: BirdObservation = {
    id: ecoUid('bird'),
    userId: user.id,
    speciesId,
    observedAt,
    observedTime: String(body.observedTime || ''),
    count: Math.round(count),
    lat,
    lng,
    placeLabel: String(body.placeLabel || ''),
    community: String(body.community || ''),
    schoolId: user.schoolId || '',
    comment: String(body.comment || ''),
    photos: Array.isArray(body.photos) ? body.photos.map(String).slice(0, 6) : [],
    hidden: false,
    createdAt: now,
    updatedAt: now,
  };

  insertBirdObservation(item);
  return NextResponse.json({ ok: true, item });
}

export async function PATCH(request: Request) {
  const { user, error } = await requireEcoUser();
  if (error || !user) return error;

  const body = (await request.json().catch(() => null)) as (Partial<BirdObservation> & { id?: string }) | null;
  if (!body?.id) return NextResponse.json({ ok: false, error: 'invalid_body' }, { status: 400 });

  const current = getBirdObservation(body.id);
  if (!current) return NextResponse.json({ ok: false, error: 'not_found' }, { status: 404 });
  if (!canManageObservation(user, current.userId, current.schoolId)) {
    return NextResponse.json({ ok: false, error: 'forbidden' }, { status: 403 });
  }

  const isModerator = user.role === 'teacher' || user.role === 'admin';
  const canEditFields = isModerator || user.id === current.userId;

  const nextCount = body.count != null ? Number(body.count) : current.count;
  const nextLat = body.lat != null ? Number(body.lat) : current.lat;
  const nextLng = body.lng != null ? Number(body.lng) : current.lng;

  const updated: BirdObservation = {
    ...current,
    ...(canEditFields
      ? {
          speciesId: body.speciesId != null ? String(body.speciesId) : current.speciesId,
          observedAt: body.observedAt != null ? String(body.observedAt) : current.observedAt,
          observedTime: body.observedTime != null ? String(body.observedTime) : current.observedTime,
          count: Number.isFinite(nextCount) && nextCount >= 1 ? Math.round(nextCount) : current.count,
          lat: Number.isFinite(nextLat) ? nextLat : current.lat,
          lng: Number.isFinite(nextLng) ? nextLng : current.lng,
          placeLabel: body.placeLabel != null ? String(body.placeLabel) : current.placeLabel,
          community: body.community != null ? String(body.community) : current.community,
          comment: body.comment != null ? String(body.comment) : current.comment,
          photos: Array.isArray(body.photos) ? body.photos.map(String).slice(0, 6) : current.photos,
        }
      : {}),
    hidden: isModerator && body.hidden != null ? Boolean(body.hidden) : current.hidden,
    updatedAt: new Date().toISOString(),
  };

  updateBirdObservation(updated);
  return NextResponse.json({ ok: true, item: updated });
}
