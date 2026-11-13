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
        if (session) {
            let tenant = null;
            if (session.tenantId) {
                tenant = await prisma.tenant.findUnique({
                    where: { id: session.tenantId }
                });
            }

            // Fallback: Check tenant members for this user
            if (!tenant && session.id) {
                const membership = await (prisma as any).tenantMember.findFirst({
                    where: { userId: session.id },
                    include: { tenant: true }
                });
                if (membership?.tenant) {
                    tenant = membership.tenant;
                }
            }

            // Fallback for SUPER_ADMIN if tenantId is missing or tenant was deleted
            if (!tenant && session.role === 'SUPER_ADMIN') {
                tenant = await prisma.tenant.findFirst({
                    where: { status: 'ACTIVE' }
                });
            }

            // Auto create default workspace if regular user is logged in but tenant was completely wiped
            if (!tenant && session.id && session.role !== 'SUPER_ADMIN') {
                const user = await (prisma as any).user.findUnique({ where: { id: session.id } });
                const baseName = user?.name || session.name || 'Workspace';
                const emailPrefix = (user?.email || session.email || 'workspace').split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '-');
                const slug = `${emailPrefix}-${Math.random().toString(36).substring(2, 6)}`;

                tenant = await (prisma as any).tenant.create({
                    data: {
                        name: `${baseName}`,
                        slug,
                        quotaPerDay: 0,
                        maxDevices: 0,
                        status: 'ACTIVE'
                    }
                });

                await (prisma as any).tenantMember.create({
                    data: {
                        tenantId: tenant.id,
                        userId: session.id,
                        role: 'OWNER'
                    }
                });
            }

            if (tenant && tenant.status === 'ACTIVE') {
                return { tenant, session };
            }
        }
    } catch (e) {
        console.error('[Auth] Session validation failed:', e);
    }

    return { error: 'Unauthorized: Invalid API Key or Session', status: 401 };
}
