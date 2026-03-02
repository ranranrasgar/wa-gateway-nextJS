import { Job } from 'bull';
import { PrismaClient } from '@prisma/client';
import { SessionManager } from '../../packages/whatsapp/SessionManager';
import { QueueManager, QueueName } from '../../packages/queue';
import { delay } from '../../packages/core/utils';
import { RateLimiter } from '../../packages/rate-limiter';

const prisma = new PrismaClient();

export const initWorker = () => {
  console.log('[Sender-Worker] Standalone sender disabled. Session service will handle message sending to guarantee socket access.');
};
