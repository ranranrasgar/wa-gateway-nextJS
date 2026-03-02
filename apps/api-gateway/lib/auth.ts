import { NextRequest } from 'next/server';
import prisma from './prisma';
import { getSession } from './session';

export async function validateApiKey(req: NextRequest) {
    const authHeader = req.headers.get('authorization');
    const tenantIdHeader = req.headers.get('x-tenant-id');

    // 1. Try API Key Auth
    if (authHeader && authHeader.startsWith('Bearer ')) {
        const apiKey = authHeader.split(' ')[1];

        const keyRecord = await prisma.apiKey.findFirst({
            where: {
                key: apiKey,
                ...(tenantIdHeader ? { tenantId: tenantIdHeader } : {}),
                isActive: true,
                tenant: { status: 'ACTIVE' }
            },
            include: { tenant: true }
        });

        if (keyRecord) {
            // IP Whitelist check
            if (keyRecord.ipWhitelist) {
                const clientIp = req.headers.get('x-forwarded-for') || '127.0.0.1';
                if (!keyRecord.ipWhitelist.split(',').includes(clientIp)) {
                    return { error: 'IP not whitelisted', status: 403 };
                }
            }
            return { tenant: keyRecord.tenant, apiKey: keyRecord };
        }
    }

    // 2. Fallback to Session Auth (for Dashboard)
    try {
        const session = await getSession();
        if (session && session.tenantId) {
            const tenant = await prisma.tenant.findUnique({
                where: { id: session.tenantId }
            });

            if (tenant && tenant.status === 'ACTIVE') {
                return { tenant, session };
            }
        }
    } catch (e) {
        console.error('[Auth] Session validation failed:', e);
    }

    return { error: 'Unauthorized: Invalid API Key or Session', status: 401 };
}
