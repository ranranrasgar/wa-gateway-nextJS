import Redis from 'ioredis';
import { Job } from 'bull';
import { SessionManager } from '../../packages/whatsapp/SessionManager';
import { logger } from '../../packages/logger';
import { PrismaClient } from '@prisma/client';
import { QueueManager, QueueName } from '../../packages/queue';
import { RateLimiter } from '../../packages/rate-limiter';
import { delay } from '../../packages/core/utils';
import path from 'path';
import fs from 'fs';

function getMimeType(filePathOrUrl: string): string {
    const ext = path.extname(filePathOrUrl.split('?')[0]).toLowerCase();
    switch (ext) {
        case '.pdf': return 'application/pdf';
        case '.xlsx': return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        case '.xls': return 'application/vnd.ms-excel';
        case '.csv': return 'text/csv';
        case '.docx': return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        case '.doc': return 'application/msword';
        case '.zip': return 'application/zip';
        case '.rar': return 'application/x-rar-compressed';
        case '.7z': return 'application/x-7z-compressed';
        case '.txt': return 'text/plain';
        case '.png': return 'image/png';
        case '.jpg':
        case '.jpeg': return 'image/jpeg';
        case '.webp': return 'image/webp';
        case '.gif': return 'image/gif';
        case '.mp4': return 'video/mp4';
        case '.mp3': return 'audio/mp3';
        case '.ogg': return 'audio/ogg; codecs=opus';
        default: return 'application/octet-stream';
    }
}

/**
 * Normalize phone number to international WhatsApp format.
 */
function normalizePhone(phone: string): string {
    let num = phone.replace(/\D/g, '');
    if (num.startsWith('0')) {
        num = '62' + num.slice(1);
    }
    return num;
}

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
    const queue = QueueManager.getQueue(QueueName.MESSAGE_SENDER);

    queue.process('send', 5, async (job: Job) => {
        const { messageId } = job.data as { messageId: string };

        const message = await prisma.message.findUnique({
            where: { id: messageId },
            include: { tenant: true }
        });

        if (!message || message.status === 'SENT') return;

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

        const sock = SessionManager.getSocket(device.id);
        if (!sock) {
            console.log(`[Worker] Device ${device.id} not local.`);
            await delay(2000);
            throw new Error(`Device ${device.id} is not connected to this node`);
        }

        const canSend = await RateLimiter.canSend(device.id);
        if (!canSend) {
            await delay(5000);
            throw new Error(`Rate limit exceeded for device ${device.id}`);
        }

        await prisma.message.update({
            where: { id: messageId },
            data: { status: 'SENDING', sessionId: device.id }
        });

        try {
            const waitTime = Math.floor(Math.random() * (5000 - 2000 + 1)) + 2000;
            await delay(waitTime);

            const waNumber = normalizePhone(message.targetNumber);
            const targetJid = `${waNumber}@s.whatsapp.net`;
            console.log(`[Worker] Sending to WA JID: ${targetJid} (Type: ${message.type})`);

            if (message.mediaUrl) {
                // Resolve file buffer if local uploads
                let mediaBuffer: Buffer | null = null;
                const uploadMatch = message.mediaUrl.match(/\/uploads\/(.+)$/);
                if (uploadMatch) {
                    const localPath = path.join(process.cwd(), 'apps/api-gateway/public/uploads', uploadMatch[1]);
                    if (fs.existsSync(localPath)) {
                        mediaBuffer = fs.readFileSync(localPath);
                    }
                }

                const mimeType = getMimeType(message.mediaUrl);
                const originalFileName = (message.rawPayload as any)?.fileName || path.basename(message.mediaUrl.split('?')[0]);
                const mediaSource = mediaBuffer || { url: message.mediaUrl };

                if (message.type === 'IMAGE') {
                    await sock.sendMessage(targetJid, {
                        image: mediaSource,
                        caption: message.content || ''
                    });
                } else if (message.type === 'VIDEO') {
                    await sock.sendMessage(targetJid, {
                        video: mediaSource,
                        caption: message.content || '',
                        mimetype: mimeType
                    });
                } else if (message.type === 'AUDIO') {
                    await sock.sendMessage(targetJid, {
                        audio: mediaSource,
                        mimetype: mimeType,
                        ptt: mimeType.includes('ogg')
                    });
                } else {
                    // DOCUMENT (PDF, Excel, Word, ZIP, etc.)
                    await sock.sendMessage(targetJid, {
                        document: mediaSource,
                        fileName: originalFileName || message.content || 'dokumen',
                        mimetype: mimeType,
                        caption: message.content || ''
                    });
                }
            } else {
                await sock.sendMessage(targetJid, {
                    text: message.content || ''
                });
            }

            await prisma.message.update({
                where: { id: messageId },
                data: { status: 'SENT', sentAt: new Date() }
            });

            await prisma.waSession.update({
                where: { id: device.id },
                data: { currentLoad: { increment: 1 } }
            });

            console.log(`[Worker] Message ${messageId} sent successfully via ${device.id}`);

        } catch (err: any) {
            console.error(`[Worker] Failed to send message ${messageId}:`, err);
            await prisma.message.update({
                where: { id: messageId },
                data: { status: 'FAILED', error: err.message }
            });
        }
    });

    queue.on('failed', (job, err) => {
        console.error(`[Worker] Job ${job?.id} failed:`, err.message);
    });

    // 3. Listen for session commands
    sub.subscribe('session-commands', (err) => {
        if (!err) console.log('Subscribed to session-commands');
    });

    sub.on('message', async (channel, message) => {
        if (channel === 'session-commands') {
            try {
                const { command, sessionId, messageId, _internal } = JSON.parse(message);
                console.log(`[Worker] Received command: ${command} for session: ${sessionId || messageId}`);
                if (command === 'INIT') {
                    await SessionManager.initSession(sessionId);
                } else if (command === 'DOWNLOAD_MEDIA') {
                    console.log(`[Worker] Manual media download requested: ${messageId}`);
                    await SessionManager.downloadMessageMedia(messageId);
                } else if (command === 'DELETE') {
                    console.log(`[Worker] Session deletion requested: ${sessionId}`);
                    // If it's already an internal broadcast, don't re-broadcast
                    await SessionManager.deleteSession(sessionId, !_internal);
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
