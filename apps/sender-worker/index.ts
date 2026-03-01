import { initWorker } from './worker';
import { logger } from '../../packages/logger';

console.log('--- Sender Worker IS STARTING ---');
logger.info(`Starting Sender Worker [${process.env.NODE_ID || 'worker-1'}]...`);

try {
    initWorker();
    logger.info('Sender Worker initialized and listening for jobs.');
} catch (error) {
    logger.error(error as Error, 'Failed to initialize Sender Worker:');
    process.exit(1);
}
