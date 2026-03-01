import { Worker, Job } from 'bullmq';
import { PrismaClient } from '@prisma/client';
import { SessionManager } from '../../packages/whatsapp/SessionManager';
import { QueueManager, redisConnection } from '../../packages/queue';
import { delay } from '../../packages/core/utils';
import { RateLimiter } from '../../packages/rate-limiter';

const prisma = new PrismaClient();

export const initWorker = () => {
  const worker = new Worker(
    'message-sender',
    async (job: Job) => {
      const { messageId } = job.data as { messageId: string };
      
      const message = await prisma.message.findUnique({
        where: { id: messageId },
        include: { tenant: true }
      });

      if (!message || message.status === 'SENT') return;

      // DISPATCHER LOGIC: Select best device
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
        // Retry later if no device available
        throw new Error('No available device');
      }

      // 1. Rate Limit Check (20 msg / min)
      const canSend = await RateLimiter.canSend(device.id);
      if (!canSend) {
          // Delay job and retry later
          await job.moveToDelayed(Date.now() + 5000, job.token);
          throw new Error(`Rate limit exceeded for session ${device.id}, retrying in 5s...`);
      }

      // 2. Lock device and increment load
      await prisma.waSession.update({
        where: { id: device.id },
        data: { currentLoad: { increment: 1 } }
      });

      try {
        await prisma.message.update({
          where: { id: messageId },
          data: { status: 'SENDING', sessionId: device.id }
        });

        const sock = SessionManager.getSocket(device.id);
        if (!sock) {
          // Attempt to boot session if not active on this node
          console.log(`[Worker] Session ${device.id} not active locally. Initializing...`);
          const initializedSock = await SessionManager.initSession(device.id);
          
          if (!initializedSock) {
            // If still no socket (could be locked by another node), throw without marking FAILED in DB
            // We want BullMQ to retry this job later/elsewhere
            throw { retryable: true, message: 'Device session not ready on this node, retrying...' };
          }
        }

        const activeSock = sock || SessionManager.getSocket(device.id);

        // ANTI-BANNED: Random delay 3-12s
        const waitTime = Math.floor(Math.random() * (12000 - 3000 + 1)) + 3000;
        await delay(waitTime);

        // Send message via Baileys
        await activeSock.sendMessage(`${message.targetNumber}@s.whatsapp.net`, {
          text: message.content || ''
        });

        // Update success
        await prisma.message.update({
          where: { id: messageId },
          data: { status: 'SENT', sentAt: new Date() }
        });

        // Trigger Webhook
        await QueueManager.addWebhookJob({
          messageId,
          status: 'SENT',
          tenantId: message.tenantId
        });

      } catch (error: any) {
        console.error('Send error:', error);
        
        // If it's a retryable error, don't mark as FAILED in DB
        if (error.retryable) {
            console.log(`[Worker] Retryable error: ${error.message}. Job will be retried by BullMQ.`);
            throw new Error(error.message); // This goes to BullMQ instead of being swallowed
        }

        await prisma.message.update({
          where: { id: messageId },
          data: { status: 'FAILED', error: error.message }
        });
        
        // Cooldown if many failures
        if (error.message?.includes('forbidden') || error.message?.includes('logged out')) {
           await prisma.waSession.update({
             where: { id: device.id },
             data: { 
               status: 'BANNED', 
               cooldownUntil: new Date(Date.now() + 3600000) // 1 hour cooldown
             }
           });
        }
      }
 finally {
        // Decrease load
        await prisma.waSession.update({
          where: { id: device.id },
          data: { currentLoad: { decrement: 1 } }
        });
      }
    },
    { connection: redisConnection as any, concurrency: 10 }
  );

  worker.on('failed', (job: Job | undefined, err: Error) => {
    console.error(`Job ${job?.id} failed: ${err.message}`);
  });
};
