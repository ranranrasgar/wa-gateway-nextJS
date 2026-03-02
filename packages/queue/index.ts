import Queue, { Job } from 'bull';
import Redis from 'ioredis';

const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379');

export const redisConnection = new Redis({
  host: REDIS_HOST,
  port: REDIS_PORT,
  maxRetriesPerRequest: null,
});

export enum QueueName {
  MESSAGE_SENDER = 'message-sender',
  WEBHOOK_RETRY = 'webhook-retry',
  CAMPAIGN_PROCESSOR = 'campaign-processor',
}

export class QueueManager {
  private static instances: Map<string, Queue.Queue> = new Map();

  static getQueue(name: QueueName): Queue.Queue {
    if (!this.instances.has(name)) {
      this.instances.set(
        name,
        new Queue(name, {
          redis: { host: REDIS_HOST, port: REDIS_PORT },
          defaultJobOptions: {
            attempts: 5,
            backoff: {
              type: 'exponential',
              delay: 1000,
            },
            removeOnComplete: true,
            removeOnFail: false,
          },
        })
      );
    }
    return this.instances.get(name)! as any;
  }

  static async addMessageJob(messageId: string, priority: number = 0) {
    const queue = this.getQueue(QueueName.MESSAGE_SENDER);
    return queue.add('send', { messageId }, { priority });
  }

  static async addWebhookJob(payload: any) {
    const queue = this.getQueue(QueueName.WEBHOOK_RETRY);
    return queue.add('callback', payload);
  }

  static async addCampaignJob(campaignId: string) {
    const queue = this.getQueue(QueueName.CAMPAIGN_PROCESSOR);
    return queue.add('process', { campaignId });
  }
}

export type { Job };
