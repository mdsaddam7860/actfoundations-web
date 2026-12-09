import { NextResponse, type NextRequest } from 'next/server';

// Geo hint for default currency. Works behind Vercel / Cloudflare; harmless elsewhere.
export function middleware(req: NextRequest) {
  const res = NextResponse.next();
  if (!req.cookies.get('act_geo')) {
    const cc = req.headers.get('x-vercel-ip-country') ?? req.headers.get('cf-ipcountry');
    if (cc) res.cookies.set('act_geo', cc, { path: '/', maxAge: 86400, sameSite: 'lax' });
  }
  return res;
}
export const config = { matcher: ['/((?!_next|api|favicon.ico).*)'] };
