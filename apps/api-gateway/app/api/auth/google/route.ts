import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import { getOAuthBaseUrl } from '@/lib/oauth';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const returnTo = searchParams.get('returnTo') || '/dashboard';

    const clientId = process.env.GOOGLE_CLIENT_ID || '931909062658-mpa5234q9vrfvgv8la6khs7jqbj253dk.apps.googleusercontent.com';
    const baseUrl = getOAuthBaseUrl(request);
    const redirectUri = `${baseUrl}/api/auth/callback/google`;

    if (!clientId) {
        return NextResponse.redirect(new URL('/login?error=google_not_configured', baseUrl));
    }

    const state = crypto.randomBytes(16).toString('hex');
    const cookieStore = await cookies();

    cookieStore.set(
        'google_oauth_state',
        JSON.stringify({ state, returnTo, redirectUri }),
        {
            path: '/',
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production' || baseUrl.startsWith('https'),
            maxAge: 60 * 10 // 10 minutes
        }
    );

    const googleAuthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    googleAuthUrl.searchParams.set('client_id', clientId);
    googleAuthUrl.searchParams.set('redirect_uri', redirectUri);
    googleAuthUrl.searchParams.set('response_type', 'code');
    googleAuthUrl.searchParams.set('scope', 'openid email profile');
    googleAuthUrl.searchParams.set('state', state);
    googleAuthUrl.searchParams.set('prompt', 'select_account');

    return NextResponse.redirect(googleAuthUrl.toString());
}

