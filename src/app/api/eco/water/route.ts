import { NextResponse } from 'next/server';
import {
  ecoUid,
  getWaterSample,
  insertWaterSample,
  listWaterParams,
  updateWaterSample,
} from '@/lib/eco/db';
import { canManageObservation, visibleWater } from '@/lib/eco/queries';
import { getEcoSessionUser, requireEcoUser } from '@/lib/eco/session';
import type { WaterSample } from '@/lib/eco/types';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mine = searchParams.get('mine') === '1';
  const waterbody = searchParams.get('waterbody') || '';
  const community = searchParams.get('community') || '';
  const schoolId = searchParams.get('schoolId') || '';
  const from = searchParams.get('from') || '';
  const to = searchParams.get('to') || '';
  const paramKey = searchParams.get('param') || '';

  const viewer = await getEcoSessionUser();
  let rows = visibleWater(viewer);

  if (mine && viewer) rows = rows.filter((r) => r.userId === viewer.id);
  if (waterbody) rows = rows.filter((r) => r.waterbodyName.toLowerCase().includes(waterbody.toLowerCase()));
  if (community) rows = rows.filter((r) => r.community === community);
  if (schoolId) rows = rows.filter((r) => r.schoolId === schoolId);
  if (from) rows = rows.filter((r) => r.sampledAt >= from);
  if (to) rows = rows.filter((r) => r.sampledAt <= to);
  if (paramKey) {
    rows = rows.filter((r) => typeof r.values[paramKey] === 'number');
  }

  return NextResponse.json({
    ok: true,
    items: rows,
    params: listWaterParams(),
  });
}

export async function POST(request: Request) {
  const { user, error } = await requireEcoUser();
  if (error || !user) return error;

  const body = (await request.json().catch(() => null)) as Partial<WaterSample> | null;
  if (!body) return NextResponse.json({ ok: false, error: 'invalid_body' }, { status: 400 });

  const waterbodyName = String(body.waterbodyName || '').trim();
  const sampledAt = String(body.sampledAt || '');
  const lat = Number(body.lat);
  const lng = Number(body.lng);

  if (!waterbodyName || !sampledAt) {
    return NextResponse.json({ ok: false, error: 'validation' }, { status: 400 });
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ ok: false, error: 'location_required' }, { status: 400 });
  }

  const params = listWaterParams();
  const values: Record<string, number | null> = {};
  const incoming = (body.values || {}) as Record<string, unknown>;
  for (const param of params) {
    const raw = incoming[param.key];
    if (raw === '' || raw == null) {
      values[param.key] = null;
    } else {
      const num = Number(raw);
      values[param.key] = Number.isFinite(num) ? num : null;
    }
  }

  const now = new Date().toISOString();
  const item: WaterSample = {
    id: ecoUid('water'),
    userId: user.id,
    waterbodyName,
    sampledAt,
    lat,
    lng,
    placeLabel: String(body.placeLabel || ''),
    community: String(body.community || ''),
    schoolId: user.schoolId || '',
    comment: String(body.comment || ''),
    photos: Array.isArray(body.photos) ? body.photos.map(String).slice(0, 6) : [],
    values,
    hidden: false,
    createdAt: now,
    updatedAt: now,
  };

  insertWaterSample(item);
  return NextResponse.json({ ok: true, item });
}

export async function PATCH(request: Request) {
  const { user, error } = await requireEcoUser();
  if (error || !user) return error;

  const body = (await request.json().catch(() => null)) as (Partial<WaterSample> & { id?: string }) | null;
  if (!body?.id) return NextResponse.json({ ok: false, error: 'invalid_body' }, { status: 400 });

  const current = getWaterSample(body.id);
  if (!current) return NextResponse.json({ ok: false, error: 'not_found' }, { status: 404 });
  if (!canManageObservation(user, current.userId, current.schoolId)) {
    return NextResponse.json({ ok: false, error: 'forbidden' }, { status: 403 });
  }

  const isModerator = user.role === 'teacher' || user.role === 'admin';
  const canEditFields = isModerator || user.id === current.userId;
  const params = listWaterParams();

  let values = current.values;
  if (canEditFields && body.values && typeof body.values === 'object') {
    values = { ...current.values };
    const incoming = body.values as Record<string, unknown>;
    for (const param of params) {
      if (!(param.key in incoming)) continue;
      const raw = incoming[param.key];
      if (raw === '' || raw == null) values[param.key] = null;
      else {
        const num = Number(raw);
        values[param.key] = Number.isFinite(num) ? num : null;
      }
    }
  }

  const nextLat = body.lat != null ? Number(body.lat) : current.lat;
  const nextLng = body.lng != null ? Number(body.lng) : current.lng;

  const updated: WaterSample = {
    ...current,
    ...(canEditFields
      ? {
          waterbodyName: body.waterbodyName != null ? String(body.waterbodyName).trim() : current.waterbodyName,
          sampledAt: body.sampledAt != null ? String(body.sampledAt) : current.sampledAt,
          lat: Number.isFinite(nextLat) ? nextLat : current.lat,
          lng: Number.isFinite(nextLng) ? nextLng : current.lng,
          placeLabel: body.placeLabel != null ? String(body.placeLabel) : current.placeLabel,
          community: body.community != null ? String(body.community) : current.community,
          comment: body.comment != null ? String(body.comment) : current.comment,
          photos: Array.isArray(body.photos) ? body.photos.map(String).slice(0, 6) : current.photos,
          values,
        }
      : {}),
    hidden: isModerator && body.hidden != null ? Boolean(body.hidden) : current.hidden,
    updatedAt: new Date().toISOString(),
  };

  updateWaterSample(updated);
  return NextResponse.json({ ok: true, item: updated });
}
