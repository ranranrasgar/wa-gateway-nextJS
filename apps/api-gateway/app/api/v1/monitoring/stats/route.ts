import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { QueueManager, QueueName } from '@packages/queue';
import { validateApiKey } from '@/lib/auth';

const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
    const authResult = await validateApiKey(req);
    if ('error' in authResult) {
        return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const tenantId = authResult.tenant.id;

    // 1. Active subscription & plan info
    const activeSub = await prisma.subscription.findFirst({
        where: {
            tenantId,
            status: 'ACTIVE',
            endDate: { gte: new Date() }
        },
        include: { plan: true },
        orderBy: { createdAt: 'desc' }
    });

    // 2. Today's messages (since 00:00 local time)
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const messagesTodayCount = await prisma.message.count({
        where: {
            tenantId,
            createdAt: { gte: todayStart },
            status: { notIn: ['FAILED'] }
        }
    });

    const quotaPerDay = activeSub?.plan?.quotaPerDay ?? authResult.tenant.quotaPerDay ?? 100;
    const maxDevices = activeSub?.plan?.maxDevices ?? authResult.tenant.maxDevices ?? 1;
    const quotaRemaining = Math.max(0, quotaPerDay - messagesTodayCount);
    const isQuotaLow = quotaRemaining <= 20;
    const isQuotaExhausted = quotaRemaining <= 0;

    // 3. Message Stats (Last 24h)
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const messageStats = await prisma.message.groupBy({
        by: ['status'],
        where: {
            tenantId,
            createdAt: { gte: last24h }
        },
        _count: true
    });

    // 4. Active Sessions
    const sessions = await prisma.waSession.findMany({
        where: { tenantId },
        select: {
            id: true,
            phone: true,
            deviceName: true,
            status: true,
            currentLoad: true,
            lastHeartbeat: true
        }
    });

    // 5. Queue Overall Stats (System-wide)
    let queueCounts = null;
    try {
        const senderQueue = QueueManager.getQueue(QueueName.MESSAGE_SENDER);
        queueCounts = await senderQueue.getJobCounts();
    } catch {
        // queue counts fallback
    }

    return NextResponse.json({
        plan: {
            name: activeSub?.plan?.name || "Trial / Gratis",
            slug: activeSub?.plan?.slug || "trial-gratis",
            price: activeSub?.plan?.price ?? 0,
            quotaPerDay,
            quotaUsedToday: messagesTodayCount,
            quotaRemainingToday: quotaRemaining,
            maxDevices,
            endDate: activeSub?.endDate || null,
            isExpired: !activeSub,
            isQuotaLow,
            isQuotaExhausted
        },
        messages_24h: messageStats,
        active_sessions: sessions,
        system_queue_depth: queueCounts,
        quota_remaining: quotaRemaining
    });
}
