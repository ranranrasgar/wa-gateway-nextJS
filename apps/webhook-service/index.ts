import { initWebhookWorker } from './worker';
import { logger } from '../../packages/logger';

logger.info('Webhook Delivery Service starting...');

try {
    initWebhookWorker();
    logger.info('Webhook Delivery Worker initialized.');
} catch (error) {
    logger.error(error as Error, 'Failed to initialize Webhook Service:');
    process.exit(1);
}
