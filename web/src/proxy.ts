import { NextResponse, type NextRequest } from 'next/server';
import { setSessionCookie } from '@/server/auth/cookie';
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  signSessionToken,
  verifySessionToken,
} from '@/server/auth/session';

const PUBLIC_PATHS = [
  '/login',
  '/api/auth/login',
  '/api/auth/logout',
  '/api/health',
  '/manifest.webmanifest',
  '/sw.js',
];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  const isApi = pathname.startsWith('/api/');
  const isLoginPage = pathname === '/login';

  if (isLoginPage && session) {
    const url = request.nextUrl.clone();
    url.pathname = '/';
    return NextResponse.redirect(url);
  }

  if (!isPublicPath(pathname) && !session) {
    if (isApi) {
      return NextResponse.json(
        { success: false, error: 'غير مصرح — يرجى تسجيل الدخول' },
        { status: 401 }
      );
    }
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  const response = NextResponse.next();

  // Refresh the 30-day session cookie automatically when less than half its lifetime remains.
  if (session && session.exp - Date.now() < SESSION_TTL_MS / 2) {
    const refreshedToken = await signSessionToken({
      userId: session.userId,
      email: session.email,
      name: session.name,
    });
    setSessionCookie(response, request, refreshedToken);
  }

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
};
