"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const processor_1 = require("./processor");
const cleanup_1 = require("./cleanup");
const logger_1 = require("../../packages/logger");
logger_1.logger.info('Campaign Scheduler Service starting...');
try {
    (0, processor_1.initCampaignWorker)();
    (0, cleanup_1.initMediaCleanup)();
    logger_1.logger.info('Campaign Scheduler & Cleanup initialized.');
}
catch (error) {
    logger_1.logger.error(error, 'Failed to initialize Campaign Scheduler:');
    process.exit(1);
}
