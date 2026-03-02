"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SessionManager = void 0;
const baileys_1 = __importStar(require("@whiskeysockets/baileys"));
const ioredis_1 = __importDefault(require("ioredis"));
const redlock_1 = __importDefault(require("redlock"));
const client_1 = require("@prisma/client");
const queue_1 = require("../queue");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const prisma = new client_1.PrismaClient();
const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
const redis = new ioredis_1.default(REDIS_URL);
const redlock = new redlock_1.default([redis], {
    retryCount: 10,
    retryDelay: 200,
});
class SessionManager {
    static activeConnections = new Map();
    static connectingSessions = new Set();
    static getSocket(sessionId) {
        return this.activeConnections.get(sessionId);
    }
    static async deleteSession(sessionId) {
        console.log(`[SessionManager] Deleting session: ${sessionId}`);
        // 1. Close and cleanup active connection
        const sock = this.activeConnections.get(sessionId);
        if (sock) {
            try {
                await sock.logout();
                sock.ev.removeAllListeners('connection.update');
                sock.ev.removeAllListeners('creds.update');
                sock.end(undefined);
            }
            catch (err) {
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
        }
        catch (err) {
            // Might already be deleted by another process/request
            console.warn(`[SessionManager] Session ${sessionId} already deleted from DB or not found.`);
        }
        console.log(`[SessionManager] Session ${sessionId} cleanup complete.`);
    }
    static async downloadMessageMedia(messageId) {
        const message = await prisma.message.findUnique({
            where: { id: messageId },
            include: { session: true }
        });
        if (!message || !message.rawPayload || !message.sessionId) {
            throw new Error('Message or session not found, or no payload available');
        }
        const sock = this.getSocket(message.sessionId);
        if (!sock)
            throw new Error('Session not active on this node');
        const msg = JSON.parse(JSON.stringify(message.rawPayload));
        const imageMessage = msg.message?.imageMessage || msg.message?.viewOnceMessageV2?.message?.imageMessage;
        const videoMessage = msg.message?.videoMessage || msg.message?.viewOnceMessageV2?.message?.videoMessage;
        const documentMessage = msg.message?.documentMessage || msg.message?.documentWithCaptionMessage?.message?.documentMessage;
        if (!imageMessage && !videoMessage && !documentMessage)
            throw new Error('Not a downloadable media message');
        const buffer = await (0, baileys_1.downloadMediaMessage)(msg, 'buffer', {}, {
            logger: console,
            reuploadRequest: sock.updateMediaMessage
        });
        let ext = 'bin';
        if (imageMessage)
            ext = 'jpg';
        else if (videoMessage)
            ext = 'mp4';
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
        fs.writeFileSync(filePath, buffer);
        const mediaUrl = `/uploads/${fileName}`;
        await prisma.message.update({
            where: { id: messageId },
            data: { mediaUrl }
        });
        return { mediaUrl };
    }
    static async initSession(sessionId, forceRestart = false) {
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
            if (sessionInfo && sessionInfo.status === 'CONNECTING') {
                console.log(`[SessionManager] Session ${sessionId} is currently connecting (DB). Skipping restart.`);
                return this.activeConnections.get(sessionId);
            }
            // QR expired but socket still active - close it so we can re-init
            console.log(`[SessionManager] Session ${sessionId}: QR expired or stuck, restarting socket to generate new QR...`);
            const oldSock = this.activeConnections.get(sessionId);
            try {
                oldSock?.end(undefined);
            }
            catch { }
            this.activeConnections.delete(sessionId);
        }
        console.log(`[SessionManager] Initializing session: ${sessionId}`);
        const lockKey = `lock:session:${sessionId}`;
        let heartbeatInterval = null;
        let lock;
        try {
            // 1. Acquire Lock
            try {
                console.log(`[SessionManager] Trying to acquire lock for ${sessionId} (key: ${lockKey})...`);
                lock = await redlock.acquire([lockKey], 10000);
                console.log(`[SessionManager] Lock acquired for session: ${sessionId}`);
            }
            catch (err) {
                console.warn(`[SessionManager] Lock acquisition failed for ${sessionId}: ${err.message}. Proceeding anyway in dev...`);
            }
            // 2. Load Session from DB
            const session = await prisma.waSession.findUnique({
                where: { id: sessionId },
                include: { tenant: true }
            });
            if (!session)
                throw new Error('Session not found');
            // 3. Setup Auth State
            const { state, saveCreds } = await this.useRedisAuthState(sessionId);
            // 4. Baileys Version
            let version = [2, 3000, 1015901307]; // Fallback
            try {
                const latest = await (0, baileys_1.fetchLatestBaileysVersion)();
                version = latest.version;
            }
            catch (e) {
                console.warn(`[SessionManager] Failed to fetch latest Baileys version, using default.`);
            }
            // 5. Initialize Socket
            console.log(`[SessionManager] Starting socket for ${sessionId} (v${version.join('.')})...`);
            this.connectingSessions.add(sessionId);
            const sock = (0, baileys_1.default)({
                version,
                auth: state,
                printQRInTerminal: false,
                browser: baileys_1.Browsers.macOS('Desktop'),
                shouldSyncHistoryMessage: () => false,
                markOnlineOnConnect: false,
                connectTimeoutMs: 60000,
                defaultQueryTimeoutMs: 60000,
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
                    await prisma.waSession.update({
                        where: { id: sessionId },
                        data: { status: 'SCANNING' }
                    });
                    await redis.set(`qr:${sessionId}`, qr, 'EX', 60);
                    await redis.publish(`qr:${sessionId}`, qr);
                }
                if (connection === 'close') {
                    this.connectingSessions.delete(sessionId);
                    const errorCode = lastDisconnect?.error?.output?.statusCode;
                    console.log(`[SessionManager] Connection CLOSED: session=${sessionId} code=${errorCode}`);
                    this.activeConnections.delete(sessionId);
                    if (heartbeatInterval)
                        clearInterval(heartbeatInterval);
                    try {
                        if (lock)
                            await lock.unlock();
                    }
                    catch { }
                    const sessionState = await prisma.waSession.findUnique({ where: { id: sessionId } });
                    const wasScanning = sessionState?.status === 'SCANNING';
                    const isQrTimeout = wasScanning && errorCode === 408;
                    await prisma.waSession.update({
                        where: { id: sessionId },
                        data: { status: 'DISCONNECTED', serverNode: null }
                    });
                    const shouldReconnect = errorCode !== baileys_1.DisconnectReason.loggedOut && !isQrTimeout;
                    if (shouldReconnect) {
                        console.log(`[SessionManager] Reconnecting session: ${sessionId}`);
                        setTimeout(() => this.initSession(sessionId), 5000);
                    }
                }
                else if (connection === 'open') {
                    this.connectingSessions.delete(sessionId);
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
                    await saveCreds();
                }
            });
            sock.ev.on('messages.upsert', async (m) => {
                const { messages, type } = m;
                if (type !== 'notify')
                    return;
                for (const msg of messages) {
                    if (msg.key.fromMe)
                        continue;
                    const rawRemoteJid = msg.key.remoteJid || '';
                    if (rawRemoteJid.endsWith('@g.us') || rawRemoteJid.endsWith('@broadcast') || rawRemoteJid === 'status@broadcast')
                        continue;
                    const rawParticipantJid = msg.key.participant || msg.participant || '';
                    const remoteJidAlt = msg.key.remoteJidAlt || '';
                    let senderJid = '';
                    if (rawRemoteJid.endsWith('@lid')) {
                        senderJid = remoteJidAlt || rawRemoteJid;
                    }
                    else {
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
                    let msgType = 'TEXT';
                    if (imageMsg)
                        msgType = 'IMAGE';
                    else if (videoMsg)
                        msgType = 'VIDEO';
                    else if (docMsg)
                        msgType = 'DOCUMENT';
                    else if (audioMsg)
                        msgType = 'AUDIO';
                    if (text || imageMsg || videoMsg || docMsg || audioMsg) {
                        try {
                            // Whitelist check
                            const normalizeSender = (num) => {
                                const digits = num.replace(/\D/g, '');
                                const variants = [digits];
                                if (digits.startsWith('62'))
                                    variants.push('0' + digits.slice(2));
                                if (digits.startsWith('0'))
                                    variants.push('62' + digits.slice(1));
                                return variants;
                            };
                            const whitelistKey = `whitelist:${sessionId}`;
                            const whitelistSize = await redis.scard(whitelistKey);
                            if (whitelistSize > 0) {
                                const variants = normalizeSender(sender);
                                let allowed = false;
                                for (const v of variants) {
                                    if (await redis.sismember(whitelistKey, v)) {
                                        allowed = true;
                                        break;
                                    }
                                }
                                if (!allowed)
                                    continue;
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
                                    rawPayload: msg
                                }
                            });
                            await queue_1.QueueManager.addWebhookJob({
                                messageId: newMessage.id,
                                status: 'RECEIVED',
                                tenantId: session.tenantId
                            });
                        }
                        catch (err) {
                            console.error('[SessionManager] Failed to save message:', err);
                        }
                    }
                }
            });
            // 7. Heartbeat
            heartbeatInterval = setInterval(async () => {
                try {
                    if (lock)
                        await lock.extend(10000);
                    await prisma.waSession.update({
                        where: { id: sessionId },
                        data: { lastHeartbeat: new Date() }
                    });
                }
                catch { }
            }, 5000);
            return sock;
        }
        catch (err) {
            this.connectingSessions.delete(sessionId);
            console.error(`[SessionManager] Failed to init session ${sessionId}:`, err);
            if (heartbeatInterval)
                clearInterval(heartbeatInterval);
            try {
                if (lock)
                    await lock.unlock();
            }
            catch { }
        }
    }
    static async useRedisAuthState(sessionId) {
        const writeData = async (data, key) => {
            const content = JSON.stringify(data, baileys_1.BufferJSON.replacer);
            await redis.set(`session:${sessionId}:${key}`, content);
        };
        const readData = async (key) => {
            const data = await redis.get(`session:${sessionId}:${key}`);
            return data ? JSON.parse(data, baileys_1.BufferJSON.reviver) : null;
        };
        const session = await prisma.waSession.findUnique({ where: { id: sessionId } });
        let creds;
        if (session?.sessionData && session.sessionData.creds) {
            creds = session.sessionData.creds;
            if (typeof creds === 'string')
                creds = JSON.parse(creds, baileys_1.BufferJSON.reviver);
        }
        else {
            creds = await readData('creds');
            if (!creds) {
                creds = (0, baileys_1.initAuthCreds)();
                await writeData(creds, 'creds');
            }
        }
        const state = {
            creds,
            keys: (0, baileys_1.makeCacheableSignalKeyStore)({
                get: async (type, ids) => {
                    const data = {};
                    for (const id of ids) {
                        data[id] = await readData(`${type}-${id}`);
                    }
                    return data;
                },
                set: async (data) => {
                    for (const type in data) {
                        for (const id in data[type]) {
                            await writeData(data[type][id], `${type}-${id}`);
                        }
                    }
                }
            }, console)
        };
        return {
            state,
            saveCreds: async () => {
                const content = JSON.stringify({ creds: state.creds }, baileys_1.BufferJSON.replacer);
                await prisma.waSession.update({
                    where: { id: sessionId },
                    data: { sessionData: content }
                });
                await writeData(state.creds, 'creds');
            }
        };
    }
}
exports.SessionManager = SessionManager;
