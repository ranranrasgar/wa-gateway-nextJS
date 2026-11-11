import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { login } from '@/lib/session';
import { getOAuthBaseUrl } from '@/lib/oauth';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');
    const baseUrl = getOAuthBaseUrl(request);

    const cookieStore = await cookies();
    const stateCookie = cookieStore.get('google_oauth_state');
    let savedState: any = null;

    if (stateCookie) {
        try {
            savedState = JSON.parse(stateCookie.value);
        } catch (e) {
            console.warn('Failed to parse google_oauth_state cookie', e);
        }
        cookieStore.delete('google_oauth_state');
    }

    const returnTo = savedState?.returnTo || '/dashboard';

    if (error) {
        console.error('[Google OAuth Error]', error);
        return NextResponse.redirect(new URL('/login?error=google_denied', baseUrl));
    }

    if (!code || !state || !savedState || state !== savedState.state) {
        return NextResponse.redirect(new URL('/login?error=invalid_state', baseUrl));
    }

    const clientId = process.env.GOOGLE_CLIENT_ID || '931909062658-mpa5234q9vrfvgv8la6khs7jqbj253dk.apps.googleusercontent.com';
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET || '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';
    const redirectUri = savedState?.redirectUri || `${baseUrl}/api/auth/callback/google`;

    if (!clientId || !clientSecret) {
        return NextResponse.redirect(new URL('/login?error=google_not_configured', baseUrl));
    }

    try {
        // 1. Exchange authorization code for Google tokens
        const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                code,
                client_id: clientId,
                client_secret: clientSecret,
                redirect_uri: redirectUri,
                grant_type: 'authorization_code'
            })
        });

        if (!tokenResponse.ok) {
            console.error('[Google Token Exchange Failed]', await tokenResponse.text());
            return NextResponse.redirect(new URL('/login?error=token_exchange_failed', baseUrl));
        }

        const tokenData = await tokenResponse.json();
        const accessToken = tokenData.access_token;

        // 2. Fetch User Profile from Google
        const userinfoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${accessToken}` }
        });

        if (!userinfoResponse.ok) {
            return NextResponse.redirect(new URL('/login?error=userinfo_failed', baseUrl));
        }

        const googleUser = await userinfoResponse.json();
        const email = googleUser.email?.toLowerCase().trim();
        const name = googleUser.name?.trim() || 'Pengguna Google';

        if (!email) {
            return NextResponse.redirect(new URL('/login?error=no_email_provided', baseUrl));
        }

        // 3. Find or Create User & Tenant in Database
        let user = await (prisma as any).user.findUnique({
            where: { email },
            include: {
                tenantMembers: {
                    include: { tenant: true }
                }
            }
        });

        let tenantId = '';

        if (!user) {
            // Auto Register new Tenant & User
            const randomPassword = crypto.randomBytes(16).toString('hex');
            const baseSlug = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '-');
            const uniqueSlug = `${baseSlug}-${Math.random().toString(36).substring(2, 6)}`;

            const newTenant = await (prisma as any).tenant.create({
                data: {
                    name: `${name} Workspace`,
                    slug: uniqueSlug,
                    quotaPerDay: 1000,
                    maxDevices: 1,
                    status: 'ACTIVE'
                }
            });

            user = await (prisma as any).user.create({
                data: {
                    email,
                    name,
                    password: randomPassword,
                    role: 'USER',
                    isActive: true,
                    tenantMembers: {
                        create: {
                            tenantId: newTenant.id,
                            role: 'OWNER'
                        }
                    }
                },
                include: {
                    tenantMembers: {
                        include: { tenant: true }
                    }
                }
            });

            // Create default API key for this new tenant
            const rawApiKey = `wak_live_${crypto.randomBytes(16).toString('hex')}`;
            await (prisma as any).apiKey.create({
                data: {
                    tenantId: newTenant.id,
                    name: 'Default Production Key',
                    key: rawApiKey,
                    isActive: true
                }
            });

            tenantId = newTenant.id;
        } else {
            if (!user.isActive) {
                return NextResponse.redirect(new URL('/login?error=account_disabled', baseUrl));
            }

            tenantId = user.tenantMembers?.[0]?.tenantId;

            // If user has no tenant, assign or create one
            if (!tenantId) {
                const firstTenant = await prisma.tenant.findFirst({ where: { status: 'ACTIVE' } });
                if (firstTenant) {
                    tenantId = firstTenant.id;
                    await (prisma as any).tenantMember.create({
                        data: {
                            tenantId: firstTenant.id,
                            userId: user.id,
                            role: 'OWNER'
                        }
                    });
                } else {
                    const baseSlug = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '-');
                    const uniqueSlug = `${baseSlug}-${Math.random().toString(36).substring(2, 6)}`;
                    const newTenant = await (prisma as any).tenant.create({
                        data: {
                            name: `${name} Workspace`,
                            slug: uniqueSlug,
                            quotaPerDay: 1000,
                            maxDevices: 1,
                            status: 'ACTIVE'
                        }
                    });
                    await (prisma as any).tenantMember.create({
                        data: {
                            tenantId: newTenant.id,
                            userId: user.id,
                            role: 'OWNER'
                        }
                    });
                    tenantId = newTenant.id;
                }
            }
        }

        // 4. Create Session Cookie
        await login({
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            tenantId
        });

        return NextResponse.redirect(new URL(returnTo, baseUrl));

    } catch (err) {
        console.error('[Google OAuth Callback Exception]', err);
        return NextResponse.redirect(new URL('/login?error=oauth_internal_error', baseUrl));
    }
}

