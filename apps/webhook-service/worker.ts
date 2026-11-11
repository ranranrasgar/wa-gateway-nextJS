import { Job } from 'bull';
import { PrismaClient } from '@prisma/client';
import axios from 'axios';
import crypto from 'crypto';
import https from 'https';
import { QueueManager, QueueName } from '../../packages/queue';

const prisma = new PrismaClient();

export const initWebhookWorker = () => {
    const queue = QueueManager.getQueue(QueueName.WEBHOOK_RETRY);

    queue.process('callback', 20, async (job: Job) => {
        const { messageId, status, tenantId, mediaUrl: jobMediaUrl } = job.data as { messageId: string, status: string, tenantId: string, mediaUrl?: string };

        const webhooks = await prisma.webhookConfig.findMany({
            where: { tenantId, isActive: true }
        });

        if (webhooks.length === 0) return;

        const message = await prisma.message.findUnique({
            where: { id: messageId }
        });

        // Convert relative mediaUrl to absolute for the webhook receiver
        let finalMediaUrl = jobMediaUrl || message?.mediaUrl;
        if (finalMediaUrl && finalMediaUrl.startsWith('/')) {
            const gatewayUrl = process.env.PUBLIC_GATEWAY_URL || 'http://localhost:3001';
            finalMediaUrl = `${gatewayUrl}${finalMediaUrl}`;
        }

        const payload = {
            id: messageId,
            sessionId: message?.sessionId,
            tenantId,
            status,
            to: message?.targetNumber,
            content: message?.content,
            type: message?.type,
            mediaUrl: finalMediaUrl,
            timestamp: new Date().toISOString()
        };

        const errors = [];
        for (const hook of webhooks) {
            try {
                // Event filtering logic
                let subscribedEvents: string[] = ['all'];
                try {
                    if (hook.events) {
                        subscribedEvents = JSON.parse(hook.events);
                    }
                } catch (e) {
                    subscribedEvents = ['all'];
                }

                const isAll = subscribedEvents.includes('all') || subscribedEvents.includes('*');
                const isMessage = status === 'RECEIVED' && subscribedEvents.includes('messages');
                const isReceipt = ['SENT', 'DELIVERED', 'READ'].includes(status) && subscribedEvents.includes('receipts');
                const isStatusUpdate = status === 'STATUS_UPDATE' || subscribedEvents.includes('status');

                if (!isAll && !isMessage && !isReceipt && !isStatusUpdate) {
                    continue;
                }

                const headers: any = {
                    'Content-Type': 'application/json',
                    'User-Agent': 'WA-Gateway-Webhook/1.0',
                    'X-Tenant-ID': tenantId,
                    'X-Session-ID': message?.sessionId || ''
                };

                if (hook.secret) {
                    const signature = crypto
                        .createHmac('sha256', hook.secret)
                        .update(JSON.stringify(payload))
                        .digest('hex');
                    headers['X-Gateway-Signature'] = signature;
                }

                const httpsAgent = new https.Agent({
                    rejectUnauthorized: false // Ignore SSL certificate errors (common in dev/staging)
                });

                console.log(`[Webhook] Triggering ${hook.url} for event: ${status} (Tenant: ${tenantId})`);
                await axios.post(hook.url, payload, {
                    headers,
                    timeout: 10000,
                    httpsAgent,
                    validateStatus: (s) => s >= 200 && s < 300
                });

            } catch (error: any) {
                console.error(`[Webhook Error] Failed for ${hook.url}:`, error.message);
                errors.push({ url: hook.url, error: error.message });
            }
        }

        if (errors.length > 0) {
            // If any failed, throw so Bull retries the entire job
            throw new Error(`Webhook batch failed for some endpoints: ${JSON.stringify(errors)}`);
        }
    });
};
