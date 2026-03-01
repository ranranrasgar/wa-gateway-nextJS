import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import Redis from 'ioredis';
import { validateApiKey } from '@/lib/auth';

const prisma = new PrismaClient();
const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
console.log(`[API] Connecting to Redis at: ${REDIS_URL}`);
const redis = new Redis(REDIS_URL);

redis.on('error', (err) => console.error('[API] Redis Error:', err));
redis.on('connect', () => console.log('[API] Redis Connected'));

export async function GET(
    req: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const authResult = await validateApiKey(req);
        if ('error' in authResult) {
            return NextResponse.json({ error: authResult.error }, { status: authResult.status });
        }

        const { id: sessionId } = await params;
        const session = await prisma.waSession.findFirst({
            where: { id: sessionId, tenantId: authResult.tenant.id }
        });

        if (!session) {
            return NextResponse.json({ error: 'Device not found' }, { status: 404 });
        }

        if (session.status === 'CONNECTED') {
            return NextResponse.json({ message: 'Device already connected', status: 'CONNECTED' });
        }

        // Get QR from Redis (SessionManager publishes it there)
        const qr = await redis.get(`qr:${sessionId}`);

        if (!qr) {
            // If no QR, trigger session initialization to generate one
            console.log(`[API] Publishing INIT command for session: ${sessionId}`);
            const result = await redis.publish('session-commands', JSON.stringify({ command: 'INIT', sessionId }));
            console.log(`[API] Publish result: ${result} subscribers notified`);
            return NextResponse.json({ message: 'Initializing session, please wait...', status: 'INITIALIZING' });
        }

        return NextResponse.json({
            qr,
            status: session?.status
        });
    } catch (error: any) {
        console.error('[API Device QR GET] Error:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}
