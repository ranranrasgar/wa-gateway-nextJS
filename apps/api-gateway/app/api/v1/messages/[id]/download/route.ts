import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { validateApiKey } from '@/lib/auth';
import Redis from 'ioredis';

const prisma = new PrismaClient();
const redis = new Redis(process.env.REDIS_URL || 'redis://127.0.0.1:6379');

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: messageId } = await params;
        const authResult = await validateApiKey(req);
        if ('error' in authResult) {
            return NextResponse.json({ error: authResult.error }, { status: authResult.status });
        }
        const { tenant } = authResult;
        const message = await prisma.message.findUnique({
            where: { id: messageId }
        });

        if (!message) return NextResponse.json({ error: 'Message not found' }, { status: 404 });
        if (message.tenantId !== tenant.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        if (message.mediaUrl) return NextResponse.json({ success: true, mediaUrl: message.mediaUrl });

        // Request session-service to download
        await redis.publish('session-commands', JSON.stringify({
            command: 'DOWNLOAD_MEDIA',
            messageId: messageId
        }));

        // Wait a bit for the download to complete (simple poll)
        for (let i = 0; i < 10; i++) {
            await new Promise(resolve => setTimeout(resolve, 1000));
            const updated = await prisma.message.findUnique({ where: { id: messageId } });
            if (updated?.mediaUrl) {
                return NextResponse.json({ success: true, mediaUrl: updated.mediaUrl });
            }
        }

        return NextResponse.json({ error: 'Download timeout. Please try again later.' }, { status: 408 });
    } catch (error) {
        console.error('Manual download error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
