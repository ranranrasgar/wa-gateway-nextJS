import { NextRequest, NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import { validateApiKey } from '@/lib/auth';
import { QueueManager } from '@packages/queue';

export async function POST(req: NextRequest) {
    try {
        const authResult = await validateApiKey(req);
        if ('error' in authResult) {
            return NextResponse.json({ error: authResult.error }, { status: authResult.status });
        }

        const body = await req.json();
        const { to, message, priority = 0, sessionId, type = 'TEXT', mediaUrl = null, tenantId: bodyTenantId } = body;

        if (!to || (!message && !mediaUrl)) {
            return NextResponse.json({ error: 'Missing to or message content' }, { status: 400 });
        }

        const isSuperAdmin = (authResult as any).session?.role === 'SUPER_ADMIN' || (authResult as any).apiKey?.name === 'SUPER_ADMIN';
        
        let targetTenant = authResult.tenant;
        if (isSuperAdmin && bodyTenantId) {
            const requested = await prisma.tenant.findUnique({ where: { id: bodyTenantId } });
            if (requested) targetTenant = requested;
        }

        // Check Quota & Subscription
        if (!isSuperAdmin) {
            if (!targetTenant.quotaPerDay || targetTenant.quotaPerDay <= 0) {
                return NextResponse.json({
                    error: 'Paket langganan belum aktif atau kuota 0. Silakan aktifkan paket di menu Paket & Langganan.'
                }, { status: 403 });
            }

            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const sentCount = await prisma.message.count({
                where: {
                    tenantId: targetTenant.id,
                    createdAt: { gte: today },
                    status: { not: 'FAILED' }
                }
            });

            if (sentCount >= targetTenant.quotaPerDay) {
                return NextResponse.json({ error: 'Daily quota exceeded' }, { status: 429 });
            }
        }

        // Create Message in DB
        const newMessage = await prisma.message.create({
            data: {
                tenantId: targetTenant.id,
                targetNumber: to,
                content: message || '',
                priority,
                status: 'QUEUE',
                direction: 'OUTBOUND',
                sessionId: sessionId || null,
                type: type as any,
                mediaUrl: mediaUrl,
            }
        });

        // Push to Queue
        await QueueManager.addMessageJob(newMessage.id, priority);

        return NextResponse.json({
            success: true,
            messageId: newMessage.id,
            status: 'queued'
        });
    } catch (error: any) {
        console.error('POST messages error:', error);
        return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
    }
}

export async function GET(req: NextRequest) {
    try {
        const authResult = await validateApiKey(req);
        if ('error' in authResult) {
            return NextResponse.json({ error: authResult.error }, { status: authResult.status });
        }

        const { searchParams } = new URL(req.url);
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '10');
        const search = searchParams.get('search') || '';
        const sortBy = searchParams.get('sortBy') || 'createdAt';
        const sortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc';
        const status = searchParams.get('status') || '';
        const direction = searchParams.get('direction') || '';
        const tenantFilter = searchParams.get('tenantId') || '';

        const isSuperAdmin = (authResult as any).session?.role === 'SUPER_ADMIN' || (authResult as any).apiKey?.name === 'SUPER_ADMIN';

        const skip = (page - 1) * limit;

        const where: any = {
            NOT: [
                { targetNumber: { contains: '@g.us' } },
                { targetNumber: { contains: '@broadcast' } }
            ]
        };

        // Tenant filtering logic
        if (isSuperAdmin) {
            if (tenantFilter && tenantFilter !== 'ALL') {
                where.tenantId = tenantFilter;
            } else if (!tenantFilter && authResult.tenant?.id) {
                where.tenantId = authResult.tenant.id;
            }
            // If tenantFilter === 'ALL', no tenantId restriction!
        } else {
            where.tenantId = authResult.tenant.id;
        }

        // Direction filtering (INBOUND / OUTBOUND)
        if (direction && ['INBOUND', 'OUTBOUND'].includes(direction.toUpperCase())) {
            where.direction = direction.toUpperCase();
        }

        // Search: in MySQL, contains is already case-insensitive, do not use mode: 'insensitive'
        if (search) {
            where.OR = [
                { targetNumber: { contains: search } },
                { content: { contains: search } }
            ];
        }

        if (status) {
            where.status = status;
        }

        const [messages, total] = await Promise.all([
            prisma.message.findMany({
                where,
                orderBy: { [sortBy]: sortOrder },
                skip,
                take: limit,
                include: {
                    session: { select: { deviceName: true, id: true } },
                    tenant: { select: { id: true, name: true, slug: true } }
                }
            }),
            prisma.message.count({
                where
            })
        ]);

        return NextResponse.json({
            messages,
            pagination: {
                total,
                page,
                limit,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error: any) {
        console.error('GET messages error:', error);
        return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const authResult = await validateApiKey(req);
        if ('error' in authResult) {
            return NextResponse.json({ error: authResult.error }, { status: authResult.status });
        }

        await prisma.message.deleteMany({
            where: { tenantId: authResult.tenant.id }
        });

        return NextResponse.json({ success: true, message: 'All messages deleted' });
    } catch (error: any) {
        console.error('DELETE messages error:', error);
        return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
    }
}
