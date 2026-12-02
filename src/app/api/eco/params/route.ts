import { NextResponse } from 'next/server';
import { ecoUid, listWaterParams, upsertWaterParam } from '@/lib/eco/db';
import { requireEcoUser } from '@/lib/eco/session';
import type { WaterParam } from '@/lib/eco/types';

export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json({ ok: true, items: listWaterParams() });
}

export async function POST(request: Request) {
  const { user, error } = await requireEcoUser(['admin']);
  if (error || !user) return error;

  const body = (await request.json().catch(() => null)) as Partial<WaterParam> | null;
  if (!body?.key || !body.labelUk) {
    return NextResponse.json({ ok: false, error: 'validation' }, { status: 400 });
  }

  const item: WaterParam = {
    id: body.id || ecoUid('wp'),
    key: String(body.key).trim(),
    labelUk: String(body.labelUk).trim(),
    labelEn: String(body.labelEn || body.labelUk).trim(),
    unit: String(body.unit || ''),
    minNorm: body.minNorm == null || body.minNorm === ('' as never) ? null : Number(body.minNorm),
    maxNorm: body.maxNorm == null || body.maxNorm === ('' as never) ? null : Number(body.maxNorm),
    sortOrder: Number(body.sortOrder) || listWaterParams().length + 1,
    published: body.published !== false,
  };

  upsertWaterParam(item);
  return NextResponse.json({ ok: true, item });
}
