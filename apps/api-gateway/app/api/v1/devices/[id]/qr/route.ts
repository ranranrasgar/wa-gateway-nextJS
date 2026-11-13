import { NextRequest, NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import Redis from 'ioredis';
import { validateApiKey } from '@/lib/auth';
const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
console.log(`[API] Connecting to Redis at: ${REDIS_URL}`);
const redis = new Redis(REDIS_URL);

redis.on('error', (err) => console.error('[API] Redis Error:', err));
redis.on('connect', () => console.log('[API] Redis Connected'));

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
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

        // Check active subscription & max connected devices limit
        const activeSub = await prisma.subscription.findFirst({
            where: {
                tenantId: authResult.tenant.id,
                status: 'ACTIVE',
                endDate: { gte: new Date() }
            },
            include: { plan: true },
            orderBy: { createdAt: 'desc' }
        });

        const maxDevices = activeSub?.plan?.maxDevices ?? authResult.tenant.maxDevices ?? 1;

        // Count how many OTHER devices are ALREADY connected for this tenant
        const connectedCount = await prisma.waSession.count({
            where: {
                tenantId: authResult.tenant.id,
                status: 'CONNECTED',
                id: { not: sessionId }
            }
        });

        if (connectedCount >= maxDevices) {
            return NextResponse.json({
                error: `Batas kuota perangkat terhubung tercapai. Paket Anda hanya mengizinkan maksimal ${maxDevices} perangkat aktif terhubung (saat ini sudah ada ${connectedCount} terhubung). Putuskan perangkat lain terlebih dahulu atau upgrade paket Anda di menu Paket & Langganan.`,
                status: 'LIMIT_REACHED'
            }, { status: 403 });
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
