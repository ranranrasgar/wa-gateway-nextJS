import makeWASocket, {
    DisconnectReason,
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore,
    AuthenticationState,
    SignalKeyStore,
    initAuthCreds,
    BufferJSON,
    proto,
    downloadMediaMessage,
    Browsers
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import Redis from 'ioredis';
import Redlock from 'redlock';
import { PrismaClient } from '@prisma/client';
import { QueueManager } from '../queue';
import * as fs from 'fs';
import * as path from 'path';
import { logger } from '../logger';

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
    private static connectingSessions: Set<string> = new Set();

    static getSocket(sessionId: string) {
        return this.activeConnections.get(sessionId);
    }

    static async deleteSession(sessionId: string, broadcast: boolean = true) {
        console.log(`[SessionManager] Deleting session: ${sessionId} (broadcast: ${broadcast})`);

        if (broadcast) {
            try {
                await redis.publish('session-commands', JSON.stringify({ 
                    command: 'DELETE', 
                    sessionId,
                    _internal: true // Mark as internal to avoid loops
                }));
            } catch (err) {
                console.error(`[SessionManager] Failed to publish delete command:`, err);
            }
        }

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

        // 4. Cleanup Lock
        try {
            await redis.del(`lock:session:${sessionId}`);
        } catch (err) {}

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
        const imageMessage = msg.message?.imageMessage || msg.message?.viewOnceMessageV2?.message?.imageMessage;
        const videoMessage = msg.message?.videoMessage || msg.message?.viewOnceMessageV2?.message?.videoMessage;
        const documentMessage = msg.message?.documentMessage || msg.message?.documentWithCaptionMessage?.message?.documentMessage;
        const audioMessage = msg.message?.audioMessage;

        if (!imageMessage && !videoMessage && !documentMessage && !audioMessage) throw new Error('Not a downloadable media message');

        const buffer = await downloadMediaMessage(
            msg,
            'buffer',
            {},
            {
                logger: logger as any,
                reuploadRequest: sock.updateMediaMessage
            }
        );

        let ext = 'bin';
        if (imageMessage) ext = 'jpg';
        else if (videoMessage) ext = 'mp4';
        else if (audioMessage) ext = audioMessage.mimetype?.includes('audio/ogg') ? 'ogg' : 'mp3';
        else if (documentMessage) {
            const fileName = documentMessage.fileName || '';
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

        console.log(`[SessionManager] Media downloaded successfully: ${filePath} -> ${mediaUrl}`);

        await prisma.message.update({
            where: { id: messageId },
            data: { mediaUrl }
        });

        return { mediaUrl };
    }

    static async initSession(sessionId: string, forceRestart: boolean = false) {
        if (this.connectingSessions.has(sessionId)) {
            console.log(`[SessionManager] Session ${sessionId} is currently connecting. Skipping restart.`);
            return this.activeConnections.get(sessionId);
        }

        if (this.activeConnections.has(sessionId)) {
            // If already active, check if QR is still valid in Redis (for SCANNING sessions)
            const existingQr = await redis.get(`qr:${sessionId}`);
            if (existingQr) {
                console.log(`[SessionManager] Session ${sessionId} already active locally with valid QR.`);
                return this.activeConnections.get(sessionId);
            }

            // Check if it's currently connecting to avoid restart loop (polling)
            const sessionInfo = await prisma.waSession.findUnique({ where: { id: sessionId } });
            if (sessionInfo && (sessionInfo.status as any) === 'CONNECTING') {
                console.log(`[SessionManager] Session ${sessionId} is currently connecting (DB). Skipping restart.`);
                return this.activeConnections.get(sessionId);
            }

            // QR expired but socket still active - close it so we can re-init
            console.log(`[SessionManager] Session ${sessionId}: QR expired or stuck, restarting socket to generate new QR...`);
            const oldSock = this.activeConnections.get(sessionId);
            try { oldSock?.end(undefined); } catch { }
            this.activeConnections.delete(sessionId);
        }

        console.log(`[SessionManager] Initializing session: ${sessionId}`);
        const lockKey = `lock:session:${sessionId}`;
        let heartbeatInterval: NodeJS.Timeout | null = null;
        let lock: any;

        try {
            // 1. Acquire Lock
            try {
                console.log(`[SessionManager] Trying to acquire lock for ${sessionId} (key: ${lockKey})...`);
                lock = await redlock.acquire([lockKey], 10000);
                console.log(`[SessionManager] Lock acquired for session: ${sessionId}`);
            } catch (err: any) {
                console.error(`[SessionManager] Lock acquisition failed for ${sessionId}: ${err.message}.`);
                this.connectingSessions.delete(sessionId);
                return; // CRITICAL: Stop here if we don't have the lock
            }

            // 2. Load Session from DB
            const session = await prisma.waSession.findUnique({
                where: { id: sessionId },
                include: { tenant: true }
            });

            if (!session) throw new Error('Session not found');

            // 3. Setup Auth State
            const { state, saveCreds } = await this.useRedisAuthState(sessionId);

            // 4. Baileys Version
            let version: [number, number, number] = [2, 3000, 1015901307]; // Fallback
            try {
                const latest = await fetchLatestBaileysVersion();
                version = latest.version;
            } catch (e) {
                console.warn(`[SessionManager] Failed to fetch latest Baileys version, using default.`);
            }

            // 5. Initialize Socket
            console.log(`[SessionManager] Starting socket for ${sessionId} (v${version.join('.')})...`);

            this.connectingSessions.add(sessionId);

            const sock = makeWASocket({
                version,
                auth: state,
                printQRInTerminal: false,
                browser: Browsers.ubuntu('Chrome'),
                shouldSyncHistoryMessage: () => false,
                markOnlineOnConnect: false,
                connectTimeoutMs: 60000,
                defaultQueryTimeoutMs: 60000,
                logger: logger as any,
            });

            this.activeConnections.set(sessionId, sock);

            // 6. Handle Events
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
                    this.connectingSessions.delete(sessionId);
                    console.log(`[SessionManager] New QR generated for session: ${sessionId}`);
                    try {
                        await prisma.waSession.update({
                            where: { id: sessionId },
                            data: { status: 'SCANNING' }
                        });
                    } catch (e: any) {
                        console.warn(`[SessionManager] QR status update failed for ${sessionId}:`, e.message);
                    }
                    await redis.set(`qr:${sessionId}`, qr, 'EX', 60);
                    await redis.publish(`qr:${sessionId}`, qr);
                }

                if (connection === 'close') {
                    this.connectingSessions.delete(sessionId);
                    const errorCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
                    console.log(`[SessionManager] Connection CLOSED: session=${sessionId} code=${errorCode}`);

                    this.activeConnections.delete(sessionId);
                    if (heartbeatInterval) clearInterval(heartbeatInterval);
                    try { if (lock) await lock.unlock(); } catch { }

                    const sessionState = await prisma.waSession.findUnique({ where: { id: sessionId } });
                    const wasScanning = sessionState?.status === 'SCANNING';
                    const isQrTimeout = wasScanning && errorCode === 408;
                    const isLoggedOut = errorCode === DisconnectReason.loggedOut || errorCode === 401 || errorCode === 403;

                    if (sessionState) {
                        try {
                            await prisma.waSession.update({
                                where: { id: sessionId },
                                data: isLoggedOut
                                    ? { status: 'DISCONNECTED', serverNode: null, phone: null, sessionData: null as any }
                                    : { status: 'DISCONNECTED', serverNode: null }
                            });
                        } catch (e: any) {
                            console.warn(`[SessionManager] Close status update failed for ${sessionId}:`, e.message);
                        }
                    }

                    if (isLoggedOut) {
                        console.log(`[SessionManager] Clearing stale auth credentials for logged-out session: ${sessionId}`);
                        try {
                            const keys = await redis.keys(`session:${sessionId}:*`);
                            if (keys.length > 0) await redis.del(...keys);
                            await redis.del(`qr:${sessionId}`);
                        } catch (e: any) {
                            console.warn(`[SessionManager] Redis auth cleanup failed for ${sessionId}:`, e.message);
                        }
                    }

                    // Only reconnect if the session has already been authenticated (has phone or sessionData)
                    // Never auto-reconnect unauthenticated sessions in an infinite loop!
                    const hasCredentials = !isLoggedOut && Boolean(sessionState?.sessionData || sessionState?.phone);
                    const shouldReconnect = hasCredentials && !isLoggedOut && !isQrTimeout;

                    if (shouldReconnect) {
                        console.log(`[SessionManager] Reconnecting session: ${sessionId}`);
                        setTimeout(() => this.initSession(sessionId), 5000);
                    } else {
                        console.log(`[SessionManager] Not reconnecting session: ${sessionId} (hasCredentials: ${hasCredentials}, code: ${errorCode})`);
                    }
                } else if (connection === 'open') {
                    this.connectingSessions.delete(sessionId);
                    console.log(`[SessionManager] Connection OPENED: session=${sessionId}`);
                    
                    const phone = sock.user?.id.split(':')[0];
                    if (phone) {
                        try {
                            // Find any existing session with the same phone number
                            const existingSessions = await prisma.waSession.findMany({
                                where: { 
                                    phone,
                                    id: { not: sessionId }
                                }
                            });

                            for (const sess of existingSessions) {
                                console.log(`[SessionManager] Found duplicate phone ${phone} in session ${sess.id}. Deleting old session.`);
                                // Run full cleanup including DB and broadcast
                                await SessionManager.deleteSession(sess.id, true);
                            }
                        } catch (err) {
                            console.error(`[SessionManager] Error checking for duplicate phone sessions:`, err);
                        }
                    }

                    try {
                        await prisma.waSession.update({
                            where: { id: sessionId },
                            data: {
                                status: 'CONNECTED',
                                phone,
                                serverNode: process.env.NODE_ID || 'localhost',
                                lastHeartbeat: new Date()
                            }
                        });
                        await saveCreds();
                    } catch (e: any) {
                        console.warn(`[SessionManager] Open status update failed for ${sessionId}:`, e.message);
                    }
                }

            });

            sock.ev.on('presence.update', async (p) => {
                const { id, presences } = p;
                const sender = id.split('@')[0].split(':')[0];
                
                // For 1:1 chats, the presence is in the presences[id] or presences[some_participant]
                for (const participant in presences) {
                    const presence = presences[participant];
                    if (presence.lastKnownPresence === 'composing') {
                        await QueueManager.addWebhookJob({
                            status: 'TYPING' as any,
                            tenantId: session.tenantId,
                            targetNumber: sender
                        });
                    }
                }
            });

            sock.ev.on('messages.upsert', async (m) => {
                const { messages, type } = m;
                if (type !== 'notify') return;

                for (const msg of messages) {
                    const rawRemoteJid = msg.key.remoteJid || '';

                    if (rawRemoteJid.endsWith('@g.us') || rawRemoteJid.endsWith('@broadcast') || rawRemoteJid === 'status@broadcast') continue;

                    const rawParticipantJid = msg.key.participant || (msg as any).participant || '';
                    const remoteJidAlt = (msg.key as any).remoteJidAlt || '';
                    let senderJid = '';
                    if (rawRemoteJid.endsWith('@lid')) {
                        senderJid = remoteJidAlt || rawRemoteJid;
                    } else {
                        senderJid = rawParticipantJid || rawRemoteJid;
                    }

                    const sender = senderJid.split('@')[0].split(':')[0];
                    const pushName = msg.pushName || '';

                    const imageMsg = msg.message?.imageMessage || msg.message?.viewOnceMessageV2?.message?.imageMessage;
                    const videoMsg = msg.message?.videoMessage || msg.message?.viewOnceMessageV2?.message?.videoMessage;
                    const docMsg = msg.message?.documentMessage || msg.message?.documentWithCaptionMessage?.message?.documentMessage;
                    const audioMsg = msg.message?.audioMessage;

                    const text = msg.message?.conversation ||
                        msg.message?.extendedTextMessage?.text ||
                        imageMsg?.caption || videoMsg?.caption || docMsg?.caption || (docMsg ? docMsg.fileName : null);

                    let msgType: any = 'TEXT';
                    if (imageMsg) msgType = 'IMAGE';
                    else if (videoMsg) msgType = 'VIDEO';
                    else if (docMsg) msgType = 'DOCUMENT';
                    else if (audioMsg) msgType = 'AUDIO';

                    if (text || imageMsg || videoMsg || docMsg || audioMsg) {
                        try {
                            // If message is sent from the connected device itself (fromMe)
                            if (msg.key.fromMe) {
                                // Outbound message from device - check if already created via API
                                const recentOutbound = await prisma.message.findFirst({
                                    where: {
                                        tenantId: session.tenantId,
                                        sessionId: sessionId,
                                        targetNumber: sender,
                                        direction: 'OUTBOUND',
                                        createdAt: { gte: new Date(Date.now() - 30000) }
                                    }
                                });

                                if (!recentOutbound) {
                                    await prisma.message.create({
                                        data: {
                                            tenantId: session.tenantId,
                                            sessionId: sessionId,
                                            targetNumber: sender,
                                            direction: 'OUTBOUND',
                                            content: text || `[${msgType}]`,
                                            type: msgType,
                                            status: 'SENT',
                                            sentAt: new Date(Number(msg.messageTimestamp || Date.now() / 1000) * 1000),
                                            rawPayload: msg as any
                                        }
                                    });
                                }
                                continue;
                            }

                            // Whitelist check
                            const normalizeSender = (num: string): string[] => {
                                const digits = num.replace(/\D/g, '');
                                const variants = [digits];
                                if (digits.startsWith('62')) variants.push('0' + digits.slice(2));
                                if (digits.startsWith('0')) variants.push('62' + digits.slice(1));
                                return variants;
                            };

                            const whitelistKey = `whitelist:${sessionId}`;
                            const whitelistSize = await redis.scard(whitelistKey);
                            if (whitelistSize > 0) {
                                const variants = normalizeSender(sender);
                                let allowed = false;
                                for (const v of variants) {
                                    if (await redis.sismember(whitelistKey, v)) { allowed = true; break; }
                                }
                                if (!allowed) continue;
                            }

                            const newMessage = await prisma.message.create({
                                data: {
                                    tenantId: session.tenantId,
                                    sessionId: sessionId,
                                    targetNumber: sender,
                                    direction: 'INBOUND',
                                    content: text || `[${msgType}]`,
                                    type: msgType,
                                    status: 'RECEIVED',
                                    rawPayload: msg as any
                                }
                            });

                            let mediaUrl = null;
                            // Auto-download media for inbound messages
                            if (msgType !== 'TEXT') {
                                try {
                                    console.log(`[SessionManager] Auto-downloading media for inbound message: ${newMessage.id}`);
                                    const result = await this.downloadMessageMedia(newMessage.id);
                                    mediaUrl = result.mediaUrl;
                                } catch (downErr: any) {
                                    console.error(`[SessionManager] Failed to auto-download media for ${newMessage.id}:`, downErr.message);
                                }
                            }

                            await QueueManager.addWebhookJob({
                                messageId: newMessage.id,
                                status: 'RECEIVED' as any,
                                tenantId: session.tenantId,
                                mediaUrl: mediaUrl // Pass it directly
                            });
                        } catch (err) {
                            console.error('[SessionManager] Failed to save message:', err);
                        }
                    }
                }
            });

            // 7. Heartbeat
            heartbeatInterval = setInterval(async () => {
                try {
                    if (lock) await lock.extend(10000);
                    await prisma.waSession.update({
                        where: { id: sessionId },
                        data: { lastHeartbeat: new Date() }
                    });
                } catch { }
            }, 5000);

            return sock;

        } catch (err: any) {
            this.connectingSessions.delete(sessionId);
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
            creds = (session.sessionData as any).creds;
            if (typeof creds === 'string') creds = JSON.parse(creds, BufferJSON.reviver);
        } else {
            creds = await readData('creds');
            if (!creds) {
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
            }, logger as any)
        };

        return {
            state,
            saveCreds: async () => {
                const content = JSON.stringify({ creds: state.creds }, BufferJSON.replacer);
                try {
                    await prisma.waSession.update({
                        where: { id: sessionId },
                        data: { sessionData: content }
                    });
                } catch (e: any) {
                    console.warn(`[SessionManager] saveCreds update failed for ${sessionId}:`, e.message);
                }
                await writeData(state.creds, 'creds');
            }
        };
    }
}
