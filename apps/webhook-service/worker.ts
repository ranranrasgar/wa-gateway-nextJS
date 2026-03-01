import { Worker, Job } from 'bullmq';
import { PrismaClient } from '@prisma/client';
import axios from 'axios';
import crypto from 'crypto';
import https from 'https';
import { redisConnection } from '../../packages/queue';

const prisma = new PrismaClient();

export const initWebhookWorker = () => {
    const worker = new Worker(
        'webhook-retry',
        async (job: Job) => {
            const { messageId, status, tenantId } = job.data as { messageId: string, status: string, tenantId: string };

            const webhooks = await prisma.webhookConfig.findMany({
                where: { tenantId, isActive: true }
            });

            if (webhooks.length === 0) return;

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
                    const isStatusUpdate = subscribedEvents.includes('status');

                    if (!isAll && !isMessage && !isReceipt && !isStatusUpdate) {
                        continue;
                    }

                    const headers: any = { 'Content-Type': 'application/json' };
                    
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

                    console.log(`[Webhook] Tiggering ${hook.url} for event: ${status}`);
                    await axios.post(hook.url, payload, { 
                        headers, 
                        timeout: 5000,
                        httpsAgent
                    });
                    
                } catch (error: any) {
                    console.error(`Webhook failed for ${hook.url}:`, error.message);
                    // BullMQ will handle retries based on queue configuration
                    throw error; 
                }
            }
        },
        { connection: redisConnection as any, concurrency: 20 }
    );
};
