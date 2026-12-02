import { NextResponse } from 'next/server';
import { resetPasswordWithToken } from '@/lib/eco/authActions';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = await resetPasswordWithToken(String(body.token || ''), String(body.password || ''));
    if (!result.ok) {
      return NextResponse.json(result, { status: 400 });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error('[eco-reset]', error);
    return NextResponse.json({ ok: false, error: 'server_error' }, { status: 500 });
  }
}
