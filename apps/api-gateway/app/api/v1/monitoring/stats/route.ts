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

    // 1. Message Stats (Last 24h)
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const messageStats = await prisma.message.groupBy({
        by: ['status'],
        where: {
            tenantId,
            createdAt: { gte: last24h }
        },
        _count: true
    });

    // 2. Active Sessions
    const sessions = await prisma.waSession.findMany({
        where: { tenantId },
        select: {
            id: true,
            phone: true,
            status: true,
            currentLoad: true,
            lastHeartbeat: true
        }
    });

    // 3. Queue Overall Stats (System-wide)
    const senderQueue = QueueManager.getQueue(QueueName.MESSAGE_SENDER);
    const queueCounts = await senderQueue.getJobCounts('waiting', 'active', 'completed', 'failed', 'delayed');

    return NextResponse.json({
        messages_24h: messageStats,
        active_sessions: sessions,
        system_queue_depth: queueCounts,
        quota_remaining: authResult.tenant.quotaPerDay - (messageStats.find(s => s.status !== 'FAILED')?._count || 0)
    });
}
