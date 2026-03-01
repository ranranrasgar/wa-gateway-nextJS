"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
const pino_1 = __importDefault(require("pino"));
const transport = pino_1.default.transport({
    targets: [
        {
            target: 'pino-pretty',
            options: { destination: 1 }, // monitor
            level: process.env.LOG_LEVEL || 'info',
        },
        {
            target: 'pino/file',
            options: { destination: './logs/app.log', mkdir: true },
            level: 'error',
        },
    ],
});
exports.logger = (0, pino_1.default)({
    level: process.env.LOG_LEVEL || 'info',
    base: {
        env: process.env.NODE_ENV,
        node_id: process.env.NODE_ID || 'master',
    },
}, transport);
exports.default = exports.logger;
