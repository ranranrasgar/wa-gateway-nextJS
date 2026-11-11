import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { validateApiKey } from '@/lib/auth';
import { QueueManager } from '@packages/queue';

const prisma = new PrismaClient();

export async function POST(req: NextRequest) {
    const authResult = await validateApiKey(req);
    if ('error' in authResult) {
        return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const { tenant } = authResult;
    const body = await req.json();
    const { messages } = body; // Array of { to: string, message: string }

    if (!Array.isArray(messages) || messages.length === 0) {
        return NextResponse.json({ error: 'Invalid payload: messages must be an array' }, { status: 400 });
    }

    // Batch quota & subscription check
    const isSuperAdmin = (authResult as any).session?.role === 'SUPER_ADMIN' || (authResult as any).apiKey?.name === 'SUPER_ADMIN';
    if (!isSuperAdmin) {
        if (!tenant.quotaPerDay || tenant.quotaPerDay <= 0) {
            return NextResponse.json({
                error: 'Paket langganan belum aktif atau kuota 0. Silakan aktifkan paket di menu Paket & Langganan.'
            }, { status: 403 });
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const sentCount = await prisma.message.count({
            where: {
                tenantId: tenant.id,
                createdAt: { gte: today },
                status: { not: 'FAILED' }
            }
        });

        if (sentCount + messages.length > tenant.quotaPerDay) {
            return NextResponse.json({ error: 'Bulk request exceeds daily quota' }, { status: 429 });
        }
    }

    // Create multiple messages efficiently using createMany (if supported by DB provider)
    // For predictability, we'll map them
    const createdMessages = await Promise.all(messages.map(async (msg: any) => {
        const newMessage = await prisma.message.create({
            data: {
                tenantId: tenant.id,
                targetNumber: msg.to,
                content: msg.message,
                status: 'QUEUE'
            }
        });
        
        await QueueManager.addMessageJob(newMessage.id);
        return newMessage.id;
    }));

    return NextResponse.json({
        success: true,
        count: createdMessages.length,
        messageIds: createdMessages
    });
}
