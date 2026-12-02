import { NextRequest } from 'next/server';
import { handlers } from '@/auth';

/**
 * Google Cloud Console redirect URI:
 *   https://brainstorm.ngo/api/v1/auth/google/callback
 *
 * Auth.js expects /api/auth/callback/google. Next rewrites keep the original
 * pathname on the Request, so Auth.js fails with "Bad request." — rewrite the
 * URL before handing off to the Auth.js handlers.
 */
function toAuthJsCallback(req: NextRequest) {
  const url = new URL(req.url);
  url.pathname = '/api/auth/callback/google';
  return new NextRequest(url, req);
}

export async function GET(req: NextRequest) {
  return handlers.GET(toAuthJsCallback(req));
}

export async function POST(req: NextRequest) {
  return handlers.POST(toAuthJsCallback(req));
}
