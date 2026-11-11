import { NextRequest, NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import crypto from 'crypto';
import { getSession } from '@/lib/session';

async function getOrCreateActiveTenant(session: any) {
    let tenantId = session.tenantId;

    if (tenantId) {
        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
            include: {
                apiKeys: { where: { isActive: true } },
                webhooks: true
            }
        });
        if (tenant) return tenant;
    }

    if (session.id) {
        const membership = await (prisma as any).tenantMember.findFirst({
            where: { userId: session.id },
            include: {
                tenant: {
                    include: {
                        apiKeys: { where: { isActive: true } },
                        webhooks: true
                    }
                }
            }
        });
        if (membership?.tenant) return membership.tenant;
    }

    if (session.role === 'SUPER_ADMIN') {
        const anyTenant = await prisma.tenant.findFirst({
            where: { status: 'ACTIVE' },
            include: {
                apiKeys: { where: { isActive: true } },
                webhooks: true
            }
        });
        if (anyTenant) return anyTenant;
    }

    // Auto create default workspace if none exists
    const user = session.id ? await (prisma as any).user.findUnique({ where: { id: session.id } }) : null;
    const baseName = user?.name || session.name || 'Workspace';
    const emailPrefix = (user?.email || session.email || 'workspace').split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '-');
    const slug = `${emailPrefix}-${Math.random().toString(36).substring(2, 6)}`;

    const newTenant = await (prisma as any).tenant.create({
        data: {
            name: `${baseName}`,
            slug,
            quotaPerDay: 0,
            maxDevices: 0,
            status: 'ACTIVE'
        },
        include: {
            apiKeys: { where: { isActive: true } },
            webhooks: true
        }
    });

    if (session.id) {
        await (prisma as any).tenantMember.create({
            data: {
                tenantId: newTenant.id,
                userId: session.id,
                role: 'OWNER'
            }
        });
    }

    return newTenant;
}

export async function GET() {
    try {
        const session = await getSession();
        if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const tenant = await getOrCreateActiveTenant(session);
        if (!tenant) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

        const isSuperAdmin = session.role === 'SUPER_ADMIN';
        const activeSub = await prisma.subscription.findFirst({
            where: {
                tenantId: tenant.id,
                status: 'ACTIVE',
                endDate: { gte: new Date() }
            },
            include: { plan: true }
        });

        return NextResponse.json({
            tenantId: tenant.id,
            apiKeys: tenant.apiKeys,
            webhooks: (tenant.webhooks || []).map((h: { id: string; url: string; events: unknown; isActive: boolean }) => ({
                id: h.id,
                url: h.url,
                events: h.events,
                isActive: h.isActive
            })),
            autoDownloadMedia: (tenant as any).autoDownloadMedia,
            mediaRetentionDays: (tenant as any).mediaRetentionDays,
            hasActivePlan: isSuperAdmin || !!activeSub,
            activePlanName: isSuperAdmin ? 'Super Admin VIP' : (activeSub?.plan?.name || null)
        });
    } catch (error) {
        console.error('[Settings API Error]', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const tenant = await getOrCreateActiveTenant(session);
        if (!tenant) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

        const body = await req.json();
        const { action, url, events } = body;

        if (action === 'refresh_apikey' || action === 'create_apikey') {
            const isSuperAdmin = session.role === 'SUPER_ADMIN';
            if (!isSuperAdmin) {
                const activeSub = await prisma.subscription.findFirst({
                    where: {
                        tenantId: tenant.id,
                        status: 'ACTIVE',
                        endDate: { gte: new Date() }
                    }
                });

                if (!activeSub) {
                    return NextResponse.json({
                        error: 'Anda belum memiliki paket aktif. Silakan pilih paket langganan (tersedia paket gratis atau berbayar) di menu Paket & Langganan terlebih dahulu.'
                    }, { status: 403 });
                }
            }

            const { name } = body;
            const newKey = `wg_live_${crypto.randomBytes(24).toString('hex')}`;

            if (action === 'refresh_apikey') {
                // Invalidate old keys ONLY if it's a refresh of the existing one (legacy support)
                await prisma.apiKey.updateMany({
                    where: { tenantId: tenant.id },
                    data: { isActive: false }
                });
            }

            const apiKey = await prisma.apiKey.create({
                data: {
                    tenantId: tenant.id,
                    name: name || (action === 'create_apikey' ? 'New API Key' : 'Admin Key'),
                    key: newKey,
                    isActive: true
                }
            });

            return NextResponse.json({ success: true, apiKey: apiKey.key });
        }

        if (action === 'save_media_settings') {
            const { autoDownload, retentionDays } = body;
            await prisma.tenant.update({
                where: { id: tenant.id },
                data: {
                    autoDownloadMedia: autoDownload,
                    mediaRetentionDays: parseInt(retentionDays) || 30
                } as any
            });
            return NextResponse.json({ success: true });
        }

        if (action === 'save_webhook') {
            if (!url) return NextResponse.json({ error: 'URL is required' }, { status: 400 });

            await prisma.webhookConfig.create({
                data: {
                    tenantId: tenant.id,
                    url,
                    events: JSON.stringify(events || ['all']),
                    isActive: true
                }
            });

            return NextResponse.json({ success: true });
        }

        if (action === 'delete_webhook') {
            const { id } = body;
            if (!id) return NextResponse.json({ error: 'ID is required' }, { status: 400 });

            await prisma.webhookConfig.delete({
                where: { id, tenantId: tenant.id }
            });

            return NextResponse.json({ success: true });
        }

        if (action === 'delete_apikey') {
            const { id } = body;
            if (!id) return NextResponse.json({ error: 'ID is required' }, { status: 400 });

            await prisma.apiKey.delete({
                where: { id, tenantId: tenant.id }
            });

            return NextResponse.json({ success: true });
        }

        if (action === 'save_security') {
            const { ipWhitelist } = body;
            const apiKey = await prisma.apiKey.findFirst({
                where: { tenantId: tenant.id, isActive: true }
            });

            if (apiKey) {
                await prisma.apiKey.update({
                    where: { id: apiKey.id },
                    data: { ipWhitelist }
                });
            }
            return NextResponse.json({ success: true });
        }

        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    } catch (error) {
        console.error('Settings API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
