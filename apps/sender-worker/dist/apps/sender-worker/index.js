"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const worker_1 = require("./worker");
const logger_1 = require("../../packages/logger");
console.log('--- Sender Worker IS STARTING ---');
logger_1.logger.info(`Starting Sender Worker [${process.env.NODE_ID || 'worker-1'}]...`);
try {
    (0, worker_1.initWorker)();
    logger_1.logger.info('Sender Worker initialized and listening for jobs.');
}
catch (error) {
    logger_1.logger.error(error, 'Failed to initialize Sender Worker:');
    process.exit(1);
}
