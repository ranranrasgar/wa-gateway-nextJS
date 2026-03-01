import { initCampaignWorker } from './processor';
import { initMediaCleanup } from './cleanup';
import { logger } from '../../packages/logger';

logger.info('Campaign Scheduler Service starting...');

try {
    initCampaignWorker();
    initMediaCleanup();
    logger.info('Campaign Scheduler & Cleanup initialized.');
} catch (error) {
    logger.error(error as Error, 'Failed to initialize Campaign Scheduler:');
    process.exit(1);
}
