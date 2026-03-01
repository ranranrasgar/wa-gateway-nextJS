"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initWebhookWorker = void 0;
const bullmq_1 = require("bullmq");
const client_1 = require("@prisma/client");
const axios_1 = __importDefault(require("axios"));
const crypto_1 = __importDefault(require("crypto"));
const https_1 = __importDefault(require("https"));
const queue_1 = require("../../packages/queue");
const prisma = new client_1.PrismaClient();
const initWebhookWorker = () => {
    const worker = new bullmq_1.Worker('webhook-retry', async (job) => {
        const { messageId, status, tenantId } = job.data;
        const webhooks = await prisma.webhookConfig.findMany({
            where: { tenantId, isActive: true }
        });
        if (webhooks.length === 0)
            return;
        const message = await prisma.message.findUnique({
            where: { id: messageId }
        });
        const payload = {
            id: messageId,
            status,
            to: message?.targetNumber,
            timestamp: new Date().toISOString()
        };
        for (const hook of webhooks) {
            try {
                // Event filtering logic
                let subscribedEvents = ['all'];
                try {
                    if (hook.events) {
                        subscribedEvents = JSON.parse(hook.events);
                    }
                }
                catch (e) {
                    subscribedEvents = ['all'];
                }
                const isAll = subscribedEvents.includes('all') || subscribedEvents.includes('*');
                const isMessage = status === 'RECEIVED' && subscribedEvents.includes('messages');
                const isReceipt = ['SENT', 'DELIVERED', 'READ'].includes(status) && subscribedEvents.includes('receipts');
                const isStatusUpdate = subscribedEvents.includes('status');
                if (!isAll && !isMessage && !isReceipt && !isStatusUpdate) {
                    continue;
                }
                const headers = { 'Content-Type': 'application/json' };
                if (hook.secret) {
                    const signature = crypto_1.default
                        .createHmac('sha256', hook.secret)
                        .update(JSON.stringify(payload))
                        .digest('hex');
                    headers['X-Gateway-Signature'] = signature;
                }
                const httpsAgent = new https_1.default.Agent({
                    rejectUnauthorized: false // Ignore SSL certificate errors (common in dev/staging)
                });
                console.log(`[Webhook] Tiggering ${hook.url} for event: ${status}`);
                await axios_1.default.post(hook.url, payload, {
                    headers,
                    timeout: 5000,
                    httpsAgent
                });
            }
            catch (error) {
                console.error(`Webhook failed for ${hook.url}:`, error.message);
                // BullMQ will handle retries based on queue configuration
                throw error;
            }
        }
    }, { connection: queue_1.redisConnection, concurrency: 20 });
};
exports.initWebhookWorker = initWebhookWorker;
