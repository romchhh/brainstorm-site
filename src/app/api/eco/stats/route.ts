import { NextResponse } from 'next/server';
import { birdStats, waterStats } from '@/lib/eco/queries';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const locale = new URL(request.url).searchParams.get('locale') === 'en' ? 'en' : 'uk';
  return NextResponse.json({
    ok: true,
    birds: birdStats(locale),
    water: waterStats(),
  });
}
