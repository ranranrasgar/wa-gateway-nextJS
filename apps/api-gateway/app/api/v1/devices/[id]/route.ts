import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { validateApiKey } from '@/lib/auth';
import Redis from 'ioredis';

const prisma = new PrismaClient();
const redis = new Redis(process.env.REDIS_URL || 'redis://127.0.0.1:6379');

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: sessionId } = await params;
        const authResult = await validateApiKey(req);
        if ('error' in authResult) {
            return NextResponse.json({ error: authResult.error }, { status: authResult.status });
        }

        // Check ownership
        const session = await prisma.waSession.findUnique({
            where: { id: sessionId }
        });

        if (!session) {
            return NextResponse.json({ error: 'Device not found' }, { status: 404 });
        }

        if (session.tenantId !== authResult.tenant.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        // Send delete command to session service
        await redis.publish('session-commands', JSON.stringify({
            command: 'DELETE',
            sessionId: sessionId
        }));

        // We also delete from DB here to be sure, 
        // although session-service also tries to delete it.
        // Doing it here ensures the UI reflects it immediately.
        try {
            await prisma.waSession.delete({
                where: { id: sessionId }
            });
        } catch (dbErr) {
            // Already deleted or not found
        }

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error('[API Device DELETE] Error:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}
