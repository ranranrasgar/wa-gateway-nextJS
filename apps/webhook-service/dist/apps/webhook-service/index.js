"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const worker_1 = require("./worker");
const logger_1 = require("../../packages/logger");
logger_1.logger.info('Webhook Delivery Service starting...');
try {
    (0, worker_1.initWebhookWorker)();
    logger_1.logger.info('Webhook Delivery Worker initialized.');
}
catch (error) {
    logger_1.logger.error(error, 'Failed to initialize Webhook Service:');
    process.exit(1);
}
