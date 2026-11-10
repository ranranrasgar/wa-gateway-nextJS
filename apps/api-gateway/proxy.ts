import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { decrypt } from './lib/session';

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // 1. Skip middleware for API v1 & public webhooks
    if (
        pathname.startsWith('/api/v1') ||
        pathname.startsWith('/api/webhooks') ||
        pathname.startsWith('/api/auth')
    ) {
        return NextResponse.next();
    }

    // 2. Public pages exclusion: Landing page, login, register, docs, and static assets
    if (
        pathname === '/' ||
        pathname === '/login' ||
        pathname === '/register' ||
        pathname === '/docs' ||
        pathname.includes('.') ||
        pathname.startsWith('/_next')
    ) {
        return NextResponse.next();
    }

    // 3. Check for session cookie
    const session = request.cookies.get('session')?.value;

    if (!session) {
        return NextResponse.redirect(new URL('/login', request.url));
    }

    try {
        // 4. Verify session
        await decrypt(session);
        return NextResponse.next();
    } catch (error) {
        // Session invalid or expired
        console.error('Session validation error:', error);
        const res = NextResponse.redirect(new URL('/login', request.url));
        res.cookies.delete('session');
        return res;
    }
}

export const config = {
    matcher: ['/((?!api/v1|_next/static|_next/image|favicon.ico).*)'],
};
