import { NextResponse } from 'next/server';
import { requestPasswordReset } from '@/lib/eco/authActions';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    await requestPasswordReset(String(body.email || ''));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[eco-forgot]', error);
    return NextResponse.json({ ok: false, error: 'server_error' }, { status: 500 });
  }
}
