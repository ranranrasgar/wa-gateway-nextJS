import { NextRequest, NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import { getSession } from '@/lib/session';
import { redisConnection } from '@packages/queue';

export async function GET() {
    try {
        const session = await getSession();
        if (!session || session.role !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Auto-provision workspaces for any regular USER accounts that do not have a tenant yet
        const orphanedUsers = await (prisma as any).user.findMany({
            where: {
                role: 'USER',
                tenantMembers: { none: {} }
            },
            select: { id: true, name: true, email: true }
        });

        for (const u of orphanedUsers) {
            const baseName = (u.name || u.email?.split('@')[0] || 'User').trim();
            const emailPrefix = (u.email || 'workspace').split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '-');
            const uniqueSlug = `${emailPrefix}-${Math.random().toString(36).substring(2, 6)}`;
            await (prisma as any).tenant.create({
                data: {
                    name: `${baseName} Workspace`,
                    slug: uniqueSlug,
                    quotaPerDay: 0,
                    maxDevices: 0,
                    status: 'ACTIVE',
                    members: {
                        create: {
                            userId: u.id,
                            role: 'OWNER'
                        }
                    }
                }
            });
        }

        const tenants = await prisma.tenant.findMany({
            include: {
                _count: {
                    select: {
                        waSessions: true,
                        messages: true,
                        webhooks: true
                    }
                },
                waSessions: {
                    where: { status: 'CONNECTED' },
                    select: { phone: true, deviceName: true }
                },
                subscriptions: {
                    include: { plan: true },
                    orderBy: [
                        { status: 'asc' }, // ACTIVE comes before CANCELLED / EXPIRED
                        { endDate: 'desc' }
                    ],
                    take: 1
                },
                members: {
                    include: {
                        user: {
                            select: { id: true, name: true, email: true, role: true }
                        }
                    },
                    orderBy: { createdAt: 'asc' }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        return NextResponse.json(tenants);
    } catch (error) {
        console.error('Tenants API GET Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session || session.role !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { name, slug, phone, quotaPerDay, maxDevices } = await req.json();
        if (!name || !slug) {
            return NextResponse.json({ error: 'Name and slug are required' }, { status: 400 });
        }

        const tenant = await (prisma as any).tenant.create({
            data: {
                name,
                slug: slug.toLowerCase().replace(/\s+/g, '-'),
                phone: phone || null,
                quotaPerDay: quotaPerDay !== undefined ? Number(quotaPerDay) : 1000,
                maxDevices: maxDevices !== undefined ? Number(maxDevices) : 1,
                status: 'ACTIVE'
            }
        });

        return NextResponse.json(tenant);
    } catch (error: any) {
        console.error('Tenants API POST Error:', error);
        if (error.code === 'P2002') {
            return NextResponse.json({ error: 'Slug must be unique' }, { status: 400 });
        }
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function PUT(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session || session.role !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json();
        const { id, name, phone, status, quotaPerDay, maxDevices, addDays } = body;
        if (!id) {
            return NextResponse.json({ error: 'ID is required' }, { status: 400 });
        }

        const dataToUpdate: any = {};
        if (name !== undefined) dataToUpdate.name = name;
        if (phone !== undefined) dataToUpdate.phone = phone;
        if (status !== undefined) dataToUpdate.status = status;
        if (quotaPerDay !== undefined) dataToUpdate.quotaPerDay = Number(quotaPerDay);
        if (maxDevices !== undefined) dataToUpdate.maxDevices = Number(maxDevices);

        const tenant = await (prisma as any).tenant.update({
            where: { id },
            data: dataToUpdate
        });

        // If addDays is specified, extend or create subscription
        if (addDays && Number(addDays) > 0) {
            const firstPlan = await prisma.plan.findFirst({ where: { isActive: true } });
            if (firstPlan) {
                const now = new Date();
                const existingSub = await prisma.subscription.findFirst({
                    where: { tenantId: id, status: 'ACTIVE' },
                    orderBy: { endDate: 'desc' }
                });
                let newEndDate = new Date();
                if (existingSub && new Date(existingSub.endDate) > now) {
                    newEndDate = new Date(new Date(existingSub.endDate).getTime() + Number(addDays) * 24 * 60 * 60 * 1000);
                } else {
                    newEndDate = new Date(now.getTime() + Number(addDays) * 24 * 60 * 60 * 1000);
                }

                await prisma.subscription.create({
                    data: {
                        tenantId: id,
                        planId: firstPlan.id,
                        startDate: now,
                        endDate: newEndDate,
                        status: 'ACTIVE'
                    }
                });
            }
        }

        return NextResponse.json(tenant);
    } catch (error) {
        console.error('Tenants API PUT Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session || session.role !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'Tenant ID is required' }, { status: 400 });
        }

        // We must perform a transaction to cascade delete all related models manually if 
        // cascade rules are not defined in prisma schema
        await prisma.$transaction(async (tx: any) => {
            // Delete MessageEvents directly related to Messages of this tenant
            const messages = await tx.message.findMany({ where: { tenantId: id }, select: { id: true } });
            const messageIds = messages.map((m: any) => m.id);
            if (messageIds.length > 0) {
                await tx.messageEvent.deleteMany({ where: { messageId: { in: messageIds } } });
                await tx.campaignRecipient.deleteMany({ where: { messageId: { in: messageIds } } });
            }

            // Delete Campaigns and Recipients
            const campaigns = await tx.campaign.findMany({ where: { tenantId: id }, select: { id: true } });
            const campaignIds = campaigns.map((c: any) => c.id);
            if (campaignIds.length > 0) {
                await tx.campaignRecipient.deleteMany({ where: { campaignId: { in: campaignIds } } });
                await tx.campaign.deleteMany({ where: { tenantId: id } });
            }

            // Delete Messages
            await tx.message.deleteMany({ where: { tenantId: id } });

            // Notify session-service to cleanup runtime WhatsApp sessions and Redis keys
            const waSessions = await tx.waSession.findMany({ where: { tenantId: id }, select: { id: true } });
            for (const s of waSessions) {
                await redisConnection.publish('session-commands', JSON.stringify({
                    command: 'DELETE',
                    sessionId: s.id
                }));
            }

            // Delete Invoices, Subscriptions, Sessions, Webhooks, API Keys, TenantMembers
            await tx.invoice.deleteMany({ where: { tenantId: id } });
            await tx.subscription.deleteMany({ where: { tenantId: id } });
            await tx.waSession.deleteMany({ where: { tenantId: id } });
            await tx.webhookConfig.deleteMany({ where: { tenantId: id } });
            await tx.apiKey.deleteMany({ where: { tenantId: id } });
            await tx.tenantMember.deleteMany({ where: { tenantId: id } });

            // Finally delete the tenant
            await tx.tenant.delete({ where: { id } });
        });


        return NextResponse.json({ success: true, message: 'Tenant successfully deleted' });
    } catch (error) {
        console.error('Tenants API DELETE Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
