"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QueueManager = exports.QueueName = exports.redisConnection = void 0;
const bull_1 = __importDefault(require("bull"));
const ioredis_1 = __importDefault(require("ioredis"));
const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379');
exports.redisConnection = new ioredis_1.default({
    host: REDIS_HOST,
    port: REDIS_PORT,
    maxRetriesPerRequest: null,
});
var QueueName;
(function (QueueName) {
    QueueName["MESSAGE_SENDER"] = "message-sender";
    QueueName["WEBHOOK_RETRY"] = "webhook-retry";
    QueueName["CAMPAIGN_PROCESSOR"] = "campaign-processor";
})(QueueName || (exports.QueueName = QueueName = {}));
class QueueManager {
    static instances = new Map();
    static getQueue(name) {
        if (!this.instances.has(name)) {
            this.instances.set(name, new bull_1.default(name, {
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
            }));
        }
        return this.instances.get(name);
    }
    static async addMessageJob(messageId, priority = 0) {
        const queue = this.getQueue(QueueName.MESSAGE_SENDER);
        return queue.add('send', { messageId }, { priority });
    }
    static async addWebhookJob(payload) {
        const queue = this.getQueue(QueueName.WEBHOOK_RETRY);
        return queue.add('callback', payload);
    }
    static async addCampaignJob(campaignId) {
        const queue = this.getQueue(QueueName.CAMPAIGN_PROCESSOR);
        return queue.add('process', { campaignId });
    }
}
exports.QueueManager = QueueManager;
