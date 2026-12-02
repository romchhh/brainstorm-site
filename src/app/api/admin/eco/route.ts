import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/cms/session';
import { ecoAdminSummary } from '@/lib/eco/adminSummary';
import {
  deleteBirdObservation,
  deleteEcoUser,
  deleteWaterParam,
  deleteWaterSample,
  ecoUid,
  findUserById,
  getBirdObservation,
  getWaterSample,
  listWaterParams,
  updateBirdObservation,
  updateWaterSample,
  upsertEcoUser,
  upsertWaterParam,
} from '@/lib/eco/db';
import type { EcoRole, WaterParam } from '@/lib/eco/types';

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    return NextResponse.json({
      ok: true,
      ...ecoAdminSummary(),
      waterParams: listWaterParams(),
    });
  } catch (err) {
    console.error('[admin/eco GET]', err);
    return NextResponse.json({ ok: false, error: 'eco_unavailable' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await req.json();
    const action = String(body.action || '');

    if (action === 'set_user_role') {
      const user = findUserById(String(body.userId || ''));
      if (!user) return NextResponse.json({ ok: false, error: 'not_found' }, { status: 404 });
      const role = String(body.role || '') as EcoRole;
      if (!['student', 'teacher', 'admin'].includes(role)) {
        return NextResponse.json({ ok: false, error: 'invalid_role' }, { status: 400 });
      }
      upsertEcoUser({ ...user, role, updatedAt: new Date().toISOString() });
      return NextResponse.json({ ok: true });
    }

    if (action === 'set_user_verified') {
      const user = findUserById(String(body.userId || ''));
      if (!user) return NextResponse.json({ ok: false, error: 'not_found' }, { status: 404 });
      upsertEcoUser({
        ...user,
        emailVerified: Boolean(body.emailVerified),
        updatedAt: new Date().toISOString(),
      });
      return NextResponse.json({ ok: true });
    }

    if (action === 'set_bird_hidden') {
      const item = getBirdObservation(String(body.id || ''));
      if (!item) return NextResponse.json({ ok: false, error: 'not_found' }, { status: 404 });
      updateBirdObservation({
        ...item,
        hidden: Boolean(body.hidden),
        updatedAt: new Date().toISOString(),
      });
      return NextResponse.json({ ok: true });
    }

    if (action === 'set_water_hidden') {
      const item = getWaterSample(String(body.id || ''));
      if (!item) return NextResponse.json({ ok: false, error: 'not_found' }, { status: 404 });
      updateWaterSample({
        ...item,
        hidden: Boolean(body.hidden),
        updatedAt: new Date().toISOString(),
      });
      return NextResponse.json({ ok: true });
    }

    if (action === 'upsert_water_param') {
      const key = String(body.key || '').trim();
      const labelUk = String(body.labelUk || '').trim();
      if (!key || !labelUk) {
        return NextResponse.json({ ok: false, error: 'validation' }, { status: 400 });
      }
      const item: WaterParam = {
        id: String(body.id || ecoUid('wp')),
        key,
        labelUk,
        labelEn: String(body.labelEn || labelUk).trim(),
        unit: String(body.unit || ''),
        minNorm: body.minNorm == null || body.minNorm === '' ? null : Number(body.minNorm),
        maxNorm: body.maxNorm == null || body.maxNorm === '' ? null : Number(body.maxNorm),
        sortOrder: Number(body.sortOrder) || listWaterParams().length + 1,
        published: body.published !== false,
      };
      upsertWaterParam(item);
      return NextResponse.json({ ok: true, item });
    }

    if (action === 'delete_user') {
      const userId = String(body.userId || '');
      const user = findUserById(userId);
      if (!user) return NextResponse.json({ ok: false, error: 'not_found' }, { status: 404 });
      deleteEcoUser(userId);
      return NextResponse.json({ ok: true });
    }

    if (action === 'delete_bird') {
      const id = String(body.id || '');
      if (!getBirdObservation(id)) {
        return NextResponse.json({ ok: false, error: 'not_found' }, { status: 404 });
      }
      deleteBirdObservation(id);
      return NextResponse.json({ ok: true });
    }

    if (action === 'delete_water') {
      const id = String(body.id || '');
      if (!getWaterSample(id)) {
        return NextResponse.json({ ok: false, error: 'not_found' }, { status: 404 });
      }
      deleteWaterSample(id);
      return NextResponse.json({ ok: true });
    }

    if (action === 'delete_water_param') {
      const id = String(body.id || '');
      if (!id) return NextResponse.json({ ok: false, error: 'not_found' }, { status: 404 });
      deleteWaterParam(id);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, error: 'unknown_action' }, { status: 400 });
  } catch (err) {
    console.error('[admin/eco PATCH]', err);
    return NextResponse.json({ ok: false, error: 'server_error' }, { status: 500 });
  }
}
