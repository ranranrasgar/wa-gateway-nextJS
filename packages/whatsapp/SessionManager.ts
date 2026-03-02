import makeWASocket, {
    DisconnectReason,
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore,
    AuthenticationState,
    SignalKeyStore,
    initAuthCreds,
    BufferJSON,
    proto,
    downloadMediaMessage
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import Redis from 'ioredis';
import Redlock from 'redlock';
import { PrismaClient } from '@prisma/client';
import { QueueManager } from '../queue';
import * as fs from 'fs';
import * as path from 'path';

// Use type-safe strings for enums to avoid issues with Prisma's auto-generated exports in this setup
type MessageStatus = 'QUEUE' | 'PENDING' | 'SENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED' | 'RECEIVED';
type MessageDirection = 'INBOUND' | 'OUTBOUND';

const prisma = new PrismaClient();
const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
const redis = new Redis(REDIS_URL);
const redlock = new Redlock([redis as any], {
    retryCount: 10,
    retryDelay: 200,
});

export class SessionManager {
    private static activeConnections: Map<string, any> = new Map();

    static getSocket(sessionId: string) {
        return this.activeConnections.get(sessionId);
    }

    static async deleteSession(sessionId: string) {
        console.log(`[SessionManager] Deleting session: ${sessionId}`);

        // 1. Close and cleanup active connection
        const sock = this.activeConnections.get(sessionId);
        if (sock) {
            try {
                await sock.logout();
                sock.ev.removeAllListeners('connection.update');
                sock.ev.removeAllListeners('creds.update');
                sock.end(undefined);
            } catch (err) {
                console.error(`[SessionManager] Error during socket logout for ${sessionId}:`, err);
            }
            this.activeConnections.delete(sessionId);
        }

        // 2. Cleanup Redis keys
        const keys = await redis.keys(`session:${sessionId}:*`);
        if (keys.length > 0) {
            await redis.del(...keys);
        }
        await redis.del(`qr:${sessionId}`);

        // 3. Delete from DB
        try {
            await prisma.waSession.delete({
                where: { id: sessionId }
            });
        } catch (err) {
            // Might already be deleted by another process/request
            console.warn(`[SessionManager] Session ${sessionId} already deleted from DB or not found.`);
        }

        console.log(`[SessionManager] Session ${sessionId} cleanup complete.`);
    }

    static async downloadMessageMedia(messageId: string) {
        const message = await prisma.message.findUnique({
            where: { id: messageId },
            include: { session: true }
        });

        if (!message || !(message as any).rawPayload || !message.sessionId) {
            throw new Error('Message or session not found, or no payload available');
        }

        const sock = this.getSocket(message.sessionId);
        if (!sock) throw new Error('Session not active on this node');

        const msg = JSON.parse(JSON.stringify((message as any).rawPayload));
        const imageMsg = msg.message?.imageMessage || msg.message?.viewOnceMessageV2?.message?.imageMessage;
        const videoMsg = msg.message?.videoMessage || msg.message?.viewOnceMessageV2?.message?.videoMessage;
        const docMsg = msg.message?.documentMessage || msg.message?.documentWithCaptionMessage?.message?.documentMessage;

        if (!imageMsg && !videoMsg && !docMsg) throw new Error('Not a downloadable media message');

        const buffer = await downloadMediaMessage(
            msg,
            'buffer',
            {},
            {
                logger: console as any,
                reuploadRequest: sock.updateMediaMessage
            }
        );

        let ext = 'bin';
        if (imageMsg) ext = 'jpg';
        else if (videoMsg) ext = 'mp4';
        else if (docMsg) {
            const fileName = docMsg.fileName || '';
            ext = fileName.split('.').pop() || 'bin';
        }
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;

        // Robust path calculation for monorepo
        let uploadDir = path.join(process.cwd(), 'apps/api-gateway/public/uploads');
        let currentDir = process.cwd();
        for (let i = 0; i < 3; i++) {
            if (fs.existsSync(path.join(currentDir, 'apps/api-gateway'))) {
                uploadDir = path.join(currentDir, 'apps/api-gateway/public/uploads');
                break;
            }
            currentDir = path.join(currentDir, '..');
        }

        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        const filePath = path.join(uploadDir, fileName);
        fs.writeFileSync(filePath, buffer as Buffer);
        const mediaUrl = `/uploads/${fileName}`;

        await prisma.message.update({
            where: { id: messageId },
            data: { mediaUrl }
        });

        return { mediaUrl };
    }

    static async initSession(sessionId: string, forceRestart: boolean = false) {
        if (this.activeConnections.has(sessionId)) {
            // If already active, check if QR is still valid in Redis (for SCANNING sessions)
            const existingQr = await redis.get(`qr:${sessionId}`);
            if (existingQr) {
                console.log(`[SessionManager] Session ${sessionId} already active locally with valid QR.`);
                return this.activeConnections.get(sessionId);
            }
            // QR expired but socket still active - close it so we can re-init
            console.log(`[SessionManager] Session ${sessionId}: QR expired, restarting socket to generate new QR...`);
            const oldSock = this.activeConnections.get(sessionId);
            try { oldSock?.end(undefined); } catch { }
            this.activeConnections.delete(sessionId);
        }

        console.log(`[SessionManager] Initializing session: ${sessionId}`);
        const lockKey = `lock:session:${sessionId}`;
        let heartbeatInterval: NodeJS.Timeout | null = null;
        let lock: any;

        try {
            lock = await redlock.acquire([lockKey], 10000);
            console.log(`[SessionManager] Lock acquired for session: ${sessionId}`);

            const session = await prisma.waSession.findUnique({
                where: { id: sessionId },
                include: { tenant: true }
            });

            if (!session) throw new Error('Session not found');

            const { state, saveCreds } = await this.useRedisAuthState(sessionId);
            const { version } = await fetchLatestBaileysVersion();

            const sock = makeWASocket({
                version,
                auth: state,
                printQRInTerminal: false,
                browser: ['Enterprise Gateway', 'Chrome', '1.0.0'],
                shouldSyncHistoryMessage: () => false,
                markOnlineOnConnect: false,
                connectTimeoutMs: 60000,
                defaultQueryTimeoutMs: 60000,
            });

            this.activeConnections.set(sessionId, sock);

            // Throttle creds.update
            let lastSave = 0;
            sock.ev.on('creds.update', async () => {
                const now = Date.now();
                if (now - lastSave > 2000) {
                    console.log(`[SessionManager] Saving creds for session: ${sessionId}`);
                    await saveCreds();
                    lastSave = now;
                }
            });

            sock.ev.on('connection.update', async (update) => {
                const { connection, lastDisconnect, qr } = update;
                console.log(`[SessionManager] Connection Update: session=${sessionId} status=${connection || 'N/A'}`);

                if (qr) {
                    console.log(`[SessionManager] New QR generated for session: ${sessionId}`);
                    await prisma.waSession.update({
                        where: { id: sessionId },
                        data: { status: 'SCANNING' }
                    });
                    await redis.set(`qr:${sessionId}`, qr, 'EX', 60);
                    await redis.publish(`qr:${sessionId}`, qr);
                }

                if (connection === 'close') {
                    const errorCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
                    console.log(`[SessionManager] Connection CLOSED: session=${sessionId} code=${errorCode}`);

                    this.activeConnections.delete(sessionId);
                    if (heartbeatInterval) clearInterval(heartbeatInterval);
                    try { if (lock) await lock.unlock(); } catch { }

                    // Check if it was scanning and timed out (QR not scanned)
                    const session = await prisma.waSession.findUnique({ where: { id: sessionId } });
                    const wasScanning = session?.status === 'SCANNING';
                    const isQrTimeout = wasScanning && errorCode === 408;

                    await prisma.waSession.update({
                        where: { id: sessionId },
                        data: { status: 'DISCONNECTED', serverNode: null }
                    });

                    const shouldReconnect = errorCode !== DisconnectReason.loggedOut && !isQrTimeout;

                    if (shouldReconnect) {
                        console.log(`[SessionManager] Reconnecting session: ${sessionId}`);
                        setTimeout(() => this.initSession(sessionId), 5000);
                    } else if (isQrTimeout) {
                        console.log(`[SessionManager] QR Timeout for session ${sessionId}, stopping auto-reconnect.`);
                    }
                } else if (connection === 'open') {
                    console.log(`[SessionManager] Connection OPENED: session=${sessionId}`);
                    const phone = sock.user?.id.split(':')[0];
                    await prisma.waSession.update({
                        where: { id: sessionId },
                        data: {
                            status: 'CONNECTED',
                            phone,
                            serverNode: process.env.NODE_ID || 'localhost',
                            lastHeartbeat: new Date()
                        }
                    });
                    // Save creds immediately on open
                    await saveCreds();
                }
            });

            sock.ev.on('messages.upsert', async (m) => {
                const { messages, type } = m;
                console.log(`[SessionManager] messages.upsert event: type=${type}, count=${messages.length}`);

                if (type === 'notify') {
                    for (const msg of messages) {
                        if (!msg.key.fromMe) {
                            const rawRemoteJid = msg.key.remoteJid || '';
                            const rawParticipantJid = msg.key.participant || (msg as any).participant || '';
                            const remoteJidAlt = (msg.key as any).remoteJidAlt || '';
                            const pushName = msg.pushName || '';

                            // Resolve original number:
                            // Priority: remoteJidAlt (real phone if remote is LID) > participant (real person in group) > remoteJid (individual)
                            let senderJid = '';
                            if (rawRemoteJid.endsWith('@lid')) {
                                senderJid = remoteJidAlt || rawRemoteJid;
                            } else if (rawParticipantJid && rawParticipantJid.endsWith('@lid')) {
                                senderJid = (msg as any).participantAlt || rawParticipantJid;
                            } else {
                                senderJid = rawParticipantJid || rawRemoteJid;
                            }

                            const sender = senderJid.split('@')[0].split(':')[0];

                            const imageMsg = msg.message?.imageMessage || msg.message?.viewOnceMessageV2?.message?.imageMessage;
                            const videoMsg = msg.message?.videoMessage || msg.message?.viewOnceMessageV2?.message?.videoMessage;
                            const docMsg = msg.message?.documentMessage || msg.message?.documentWithCaptionMessage?.message?.documentMessage;
                            const audioMsg = msg.message?.audioMessage;
                            const stickerMsg = msg.message?.stickerMessage;

                            const text = msg.message?.conversation ||
                                msg.message?.extendedTextMessage?.text ||
                                imageMsg?.caption ||
                                videoMsg?.caption ||
                                docMsg?.caption ||
                                (docMsg ? docMsg.fileName : null);

                            let type: any = 'TEXT';
                            if (imageMsg) type = 'IMAGE';
                            else if (videoMsg) type = 'VIDEO';
                            else if (docMsg) type = 'DOCUMENT';
                            else if (audioMsg) type = 'AUDIO';
                            else if (stickerMsg) type = 'IMAGE'; // Treat stickers as images for now

                            if (text || imageMsg || videoMsg || docMsg || audioMsg || stickerMsg) {
                                try {
                                    // ── Whitelist check: only accept messages from registered customers ──
                                    // Billing app pushes phone numbers to Redis key: whitelist:{sessionId}
                                    // If the set is empty/missing, whitelist is disabled → all allowed.
                                    const normalizeSender = (num: string): string[] => {
                                        const digits = num.replace(/\D/g, '');
                                        const variants: string[] = [digits];
                                        if (digits.startsWith('62')) variants.push('0' + digits.slice(2));
                                        if (digits.startsWith('0')) variants.push('62' + digits.slice(1));
                                        return variants;
                                    };

                                    const whitelistKey = `whitelist:${sessionId}`;
                                    const whitelistSize = await redis.scard(whitelistKey);

                                    if (whitelistSize > 0) {
                                        const senderVariants = normalizeSender(sender);
                                        let allowed = false;
                                        for (const v of senderVariants) {
                                            const isMember = await redis.sismember(whitelistKey, v);
                                            if (isMember) { allowed = true; break; }
                                        }
                                        if (!allowed) {
                                            console.log(`[SessionManager] BLOCKED incoming from unregistered: ${sender} (session: ${sessionId})`);
                                            continue;
                                        }
                                    }

                                    let mediaUrl = '';

                                    // Download media if exists
                                    if ((imageMsg || videoMsg || docMsg || audioMsg) && (session.tenant as any).autoDownloadMedia) {
                                        try {
                                            const buffer = await downloadMediaMessage(
                                                msg,
                                                'buffer',
                                                {},
                                                {
                                                    logger: console as any,
                                                    reuploadRequest: sock.updateMediaMessage
                                                }
                                            );

                                            let ext = 'bin';
                                            if (imageMsg) ext = 'jpg';
                                            else if (videoMsg) ext = 'mp4';
                                            else if (audioMsg) ext = 'ogg';
                                            else if (docMsg) {
                                                const fileName = docMsg.fileName || '';
                                                ext = fileName.split('.').pop() || 'bin';
                                            }
                                            const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;

                                            // Robust path calculation for monorepo: find apps/api-gateway/public/uploads
                                            let uploadDir = path.join(process.cwd(), 'apps/api-gateway/public/uploads');
                                            let currentDir = process.cwd();

                                            // Search up to 3 levels for the monorepo structure
                                            for (let i = 0; i < 3; i++) {
                                                if (fs.existsSync(path.join(currentDir, 'apps/api-gateway'))) {
                                                    uploadDir = path.join(currentDir, 'apps/api-gateway/public/uploads');
                                                    break;
                                                }
                                                currentDir = path.join(currentDir, '..');
                                            }

                                            if (!fs.existsSync(uploadDir)) {
                                                fs.mkdirSync(uploadDir, { recursive: true });
                                            }

                                            const filePath = path.join(uploadDir, fileName);
                                            fs.writeFileSync(filePath, buffer as Buffer);
                                            mediaUrl = `/uploads/${fileName}`;
                                            console.log(`[SessionManager] Media saved to ${mediaUrl} (Dir: ${currentDir})`);
                                        } catch (downloadErr) {
                                            console.error('[SessionManager] Failed to download media:', downloadErr);
                                        }
                                    }

                                    // Prefix with PushName if it's still an LID (no phone number found)
                                    const isStillLid = sender.length > 15 || senderJid.endsWith('@lid');

                                    let displayContent = text || '';
                                    if (type === 'IMAGE') displayContent = `📷 [Image] ${text || ''}`;
                                    else if (type === 'VIDEO') displayContent = `🎥 [Video] ${text || ''}`;
                                    else if (type === 'DOCUMENT') displayContent = `📄 [Document] ${text || ''}`;
                                    else if (type === 'AUDIO') displayContent = `🎵 [Audio]`;

                                    const finalContent = (isStillLid && pushName) ? `[${pushName}]: ${displayContent}` : displayContent;

                                    const newMessage = await prisma.message.create({
                                        data: {
                                            tenantId: session.tenantId,
                                            sessionId: sessionId,
                                            targetNumber: sender,
                                            direction: 'INBOUND',
                                            content: finalContent,
                                            type: type as any,
                                            status: 'RECEIVED',
                                            mediaUrl: mediaUrl || null,
                                            rawPayload: msg as any
                                        } as any
                                    });
                                    console.log(`[SessionManager] Saved ${type}: ${sender} (${pushName})`);

                                    await QueueManager.addWebhookJob({
                                        messageId: newMessage.id,
                                        status: 'RECEIVED' as any,
                                        tenantId: session.tenantId
                                    });
                                } catch (dbErr) {
                                    console.error('[SessionManager] Failed to save incoming message:', dbErr);
                                }
                            } else if (sender) {
                                console.log(`[SessionManager] Skipping message from ${sender} (unsupported content type)`);
                            }
                        }
                    }
                }
            });

            heartbeatInterval = setInterval(async () => {
                try {
                    if (lock) await lock.extend(10000);
                    await prisma.waSession.update({
                        where: { id: sessionId },
                        data: { lastHeartbeat: new Date() }
                    });
                } catch (err) {
                    console.error(`[SessionManager] Heartbeat failed for ${sessionId}:`, err);
                }
            }, 5000);

            return sock;

        } catch (err) {
            console.error(`[SessionManager] Failed to init session ${sessionId}:`, err);
            if (heartbeatInterval) clearInterval(heartbeatInterval);
            try { if (lock) await lock.unlock(); } catch { }
        }
    }

    private static async useRedisAuthState(sessionId: string) {
        const writeData = async (data: any, key: string) => {
            const content = JSON.stringify(data, BufferJSON.replacer);
            await redis.set(`session:${sessionId}:${key}`, content);
        };

        const readData = async (key: string) => {
            const data = await redis.get(`session:${sessionId}:${key}`);
            return data ? JSON.parse(data, BufferJSON.reviver) : null;
        };

        const session = await prisma.waSession.findUnique({ where: { id: sessionId } });
        let creds: any;

        if (session?.sessionData && (session.sessionData as any).creds) {
            console.log(`[SessionManager] Loading creds from DB for session: ${sessionId}`);
            creds = (session.sessionData as any).creds;
            // Handle BufferJSON reviver for DB data if it was stringified
            if (typeof creds === 'string') creds = JSON.parse(creds, BufferJSON.reviver);
        } else {
            console.log(`[SessionManager] No creds in DB, trying Redis for session: ${sessionId}`);
            creds = await readData('creds');
            if (!creds) {
                console.log(`[SessionManager] Creating new creds for session: ${sessionId}`);
                creds = initAuthCreds();
                await writeData(creds, 'creds');
            }
        }

        const state = {
            creds,
            keys: makeCacheableSignalKeyStore({
                get: async (type: string, ids: string[]) => {
                    const data: any = {};
                    for (const id of ids) {
                        data[id] = await readData(`${type}-${id}`);
                    }
                    return data;
                },
                set: async (data: any) => {
                    for (const type in data) {
                        for (const id in data[type]) {
                            await writeData(data[type][id], `${type}-${id}`);
                        }
                    }
                }
            }, console as any)
        };

        return {
            state,
            saveCreds: async () => {
                const content = JSON.stringify({ creds: state.creds }, BufferJSON.replacer);
                await prisma.waSession.update({
                    where: { id: sessionId },
                    data: { sessionData: content }
                });
                await writeData(state.creds, 'creds');
            }
        };
    }
}
