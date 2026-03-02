"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initWorker = void 0;
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
const initWorker = () => {
    console.log('[Sender-Worker] Standalone sender disabled. Session service will handle message sending to guarantee socket access.');
};
exports.initWorker = initWorker;
