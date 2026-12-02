import { NextResponse } from 'next/server';
import { registerWithEmail } from '@/lib/eco/authActions';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = await registerWithEmail({
      email: String(body.email || ''),
      password: String(body.password || ''),
      name: String(body.name || ''),
    });
    if (!result.ok) {
      return NextResponse.json(result, { status: 400 });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error('[eco-register]', error);
    return NextResponse.json({ ok: false, error: 'server_error' }, { status: 500 });
  }
}
