import { NextResponse } from 'next/server';
import { listWaterParams } from '@/lib/eco/db';
import {
  birdsToCsv,
  birdsToGeoJson,
  birdsToXlsx,
  waterToCsv,
  waterToGeoJson,
  waterToXlsx,
} from '@/lib/eco/export';
import { visibleBirds, visibleWater } from '@/lib/eco/queries';
import { requireEcoUser } from '@/lib/eco/session';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const { user, error } = await requireEcoUser(['teacher', 'admin', 'student']);
  if (error || !user) return error;

  const { searchParams } = new URL(request.url);
  const kind = searchParams.get('kind') === 'water' ? 'water' : 'birds';
  const format = searchParams.get('format') || 'csv';
  const scope = searchParams.get('scope') || 'mine';

  let birdRows = visibleBirds(user);
  let waterRows = visibleWater(user);

  if (scope === 'mine') {
    birdRows = birdRows.filter((r) => r.userId === user.id);
    waterRows = waterRows.filter((r) => r.userId === user.id);
  } else if (scope === 'school' && (user.role === 'teacher' || user.role === 'admin')) {
    birdRows = birdRows.filter((r) => r.schoolId === user.schoolId);
    waterRows = waterRows.filter((r) => r.schoolId === user.schoolId);
  } else if (scope === 'all' && user.role !== 'admin' && user.role !== 'teacher') {
    return NextResponse.json({ ok: false, error: 'forbidden' }, { status: 403 });
  } else if (scope === 'all' && user.role === 'teacher') {
    birdRows = birdRows.filter((r) => r.schoolId === user.schoolId);
    waterRows = waterRows.filter((r) => r.schoolId === user.schoolId);
  }

  const params = listWaterParams();

  if (kind === 'birds') {
    if (format === 'geojson') {
      return NextResponse.json(birdsToGeoJson(birdRows));
    }
    if (format === 'xlsx') {
      const buffer = await birdsToXlsx(birdRows);
      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': 'attachment; filename="birds.xlsx"',
        },
      });
    }
    return new NextResponse(birdsToCsv(birdRows), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="birds.csv"',
      },
    });
  }

  if (format === 'geojson') {
    return NextResponse.json(waterToGeoJson(waterRows));
  }
  if (format === 'xlsx') {
    const buffer = await waterToXlsx(waterRows, params);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="water.xlsx"',
      },
    });
  }
  return new NextResponse(waterToCsv(waterRows, params), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="water.csv"',
    },
  });
}
