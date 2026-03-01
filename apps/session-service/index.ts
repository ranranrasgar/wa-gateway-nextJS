import Redis from 'ioredis';
import { Worker, Job } from 'bullmq';
import { SessionManager } from '../../packages/whatsapp/SessionManager';
import { logger } from '../../packages/logger';
import { PrismaClient } from '@prisma/client';
import { QueueManager, redisConnection, QueueName } from '../../packages/queue';
import { RateLimiter } from '../../packages/rate-limiter';
import { delay } from '../../packages/core/utils';

const prisma = new PrismaClient();
const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

const redis = new Redis(REDIS_URL);
const sub = new Redis(REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false
});

async function startSessionService() {
    console.log('--- WhatsApp Session Service + Worker IS STARTING ---');
    logger.info('WhatsApp Session Service starting...');

    // 1. Auto-resume existing active sessions
    try {
        const sessions = await prisma.waSession.findMany({
            where: {
                status: { in: ['CONNECTED', 'SCANNING'] }
            }
        });

        console.log(`Found ${sessions.length} sessions to resume`);
        for (const session of sessions) {
            console.log(`Resuming session: ${session.id}`);
            SessionManager.initSession(session.id).catch(err => {
                console.error(`Failed to resume session ${session.id}:`, err);
            });
        }
    } catch (err) {
        console.error('Failed to fetch sessions for resume:', err);
    }

    // 2. Start Message Sender Worker
    console.log('Initializing Message Sender Worker...');
    const worker = new Worker(
        QueueName.MESSAGE_SENDER,
        async (job: Job) => {
            const { messageId } = job.data as { messageId: string };
            
            const message = await prisma.message.findUnique({
                where: { id: messageId },
                include: { tenant: true }
            });

            if (!message || message.status === 'SENT') return;

            // Select local device if possible, or any connected device
            const device = await prisma.waSession.findFirst({
                where: {
                    tenantId: message.tenantId,
                    status: 'CONNECTED',
                    OR: [
                        { cooldownUntil: null },
                        { cooldownUntil: { lt: new Date() } }
                    ]
                },
                orderBy: [
                    { currentLoad: 'asc' },
                    { updatedAt: 'asc' }
                ]
            });

            if (!device) {
                throw new Error('No available connected device for this tenant');
            }

            // Check if we have the socket locally
            const sock = SessionManager.getSocket(device.id);
            if (!sock) {
                // If not local, this node might not be the one managing this session
                console.log(`[Worker] Device ${device.id} not local. Possibly another node handles it.`);
                await delay(2000);
                // Throwing here without updating DB to FAILED so BullMQ can retry
                throw new Error(`Device ${device.id} is not connected to this node`);
            }

            // Rate Limit
            const canSend = await RateLimiter.canSend(device.id);
            if (!canSend) {
                await delay(5000);
                throw new Error(`Rate limit exceeded for device ${device.id}`);
            }

            // Update status to SENDING
            await prisma.message.update({
                where: { id: messageId },
                data: { status: 'SENDING', sessionId: device.id }
            });

            try {
                // Anti-ban delay
                const waitTime = Math.floor(Math.random() * (5000 - 2000 + 1)) + 2000;
                await delay(waitTime);

                await sock.sendMessage(`${message.targetNumber}@s.whatsapp.net`, {
                    text: message.content || ''
                });

                await prisma.message.update({
                    where: { id: messageId },
                    data: { status: 'SENT', sentAt: new Date() }
                });

                // Update load
                await prisma.waSession.update({
                    where: { id: device.id },
                    data: { currentLoad: { increment: 1 } }
                });

                console.log(`[Worker] Message ${messageId} sent successfully via ${device.id}`);

            } catch (err: any) {
                console.error(`[Worker] Failed to send message ${messageId}:`, err);
                // Permanent failure: update DB
                await prisma.message.update({
                    where: { id: messageId },
                    data: { status: 'FAILED', error: err.message }
                });
            }
        },
        { 
            connection: redisConnection as any,
            concurrency: 5,
            removeOnComplete: { count: 100 },
            removeOnFail: { count: 500 }
        }
    );

    worker.on('failed', (job, err) => {
        console.error(`[Worker] Job ${job?.id} failed:`, err.message);
    });

    // 3. Listen for session commands
    sub.subscribe('session-commands', (err) => {
        if (!err) console.log('Subscribed to session-commands');
    });

    sub.on('message', async (channel, message) => {
        if (channel === 'session-commands') {
            try {
                const { command, sessionId, messageId } = JSON.parse(message);
                if (command === 'INIT') {
                    await SessionManager.initSession(sessionId);
                } else if (command === 'DOWNLOAD_MEDIA') {
                    console.log(`[Worker] Manual media download requested for message: ${messageId}`);
                    await SessionManager.downloadMessageMedia(messageId);
                } else if (command === 'DELETE') {
                    console.log(`[Worker] Session deletion requested: ${sessionId}`);
                    await SessionManager.deleteSession(sessionId);
                }
            } catch (err) {
                console.error('Failed to parse command:', err);
            }
        }
    });
}

startSessionService().catch(err => {
    console.error('Fatal error in Session Service:', err);
    process.exit(1);
});
