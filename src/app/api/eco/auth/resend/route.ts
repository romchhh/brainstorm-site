import { NextResponse } from 'next/server';
import { resendVerification } from '@/lib/eco/authActions';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = await resendVerification(String(body.email || ''));
    if (!result.ok) {
      return NextResponse.json(result, { status: 400 });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error('[eco-resend]', error);
    return NextResponse.json({ ok: false, error: 'server_error' }, { status: 500 });
  }
}
