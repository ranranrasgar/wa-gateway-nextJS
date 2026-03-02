"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initCampaignWorker = void 0;
const client_1 = require("@prisma/client");
const queue_1 = require("../../packages/queue");
const prisma = new client_1.PrismaClient();
const initCampaignWorker = () => {
    const queue = queue_1.QueueManager.getQueue(queue_1.QueueName.CAMPAIGN_PROCESSOR);
    queue.process('process', 1, async (job) => {
        const { campaignId } = job.data;
        const campaign = await prisma.campaign.findUnique({
            where: { id: campaignId },
            include: { recipients: { where: { status: 'QUEUE' } } }
        });
        if (!campaign || campaign.status === 'COMPLETED')
            return;
        await prisma.campaign.update({
            where: { id: campaignId },
            data: { status: 'PROCESSING' }
        });
        // Process in batches of 100 to avoid memory issues and Redis overload
        const batchSize = 100;
        const recipients = campaign.recipients;
        for (let i = 0; i < recipients.length; i += batchSize) {
            const batch = recipients.slice(i, i + batchSize);
            await Promise.all(batch.map(async (recipient) => {
                // 1. Create message entry
                const message = await prisma.message.create({
                    data: {
                        tenantId: campaign.tenantId,
                        targetNumber: recipient.number,
                        content: campaign.message,
                        mediaUrl: campaign.mediaUrl,
                        status: 'QUEUE',
                    }
                });
                // 2. Link message to recipient
                await prisma.campaignRecipient.update({
                    where: { id: recipient.id },
                    data: { messageId: message.id, status: 'PENDING' }
                });
                // 3. Add to sender queue
                await queue_1.QueueManager.addMessageJob(message.id);
            }));
            // Short sleep between batches to let the sender worker breathe
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
        // Check if all recipients processed
        const remaining = await prisma.campaignRecipient.count({
            where: { campaignId, status: 'QUEUE' }
        });
        if (remaining === 0) {
            await prisma.campaign.update({
                where: { id: campaignId },
                data: { status: 'COMPLETED' }
            });
        }
    });
};
exports.initCampaignWorker = initCampaignWorker;
