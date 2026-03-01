"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.initMediaCleanup = void 0;
const client_1 = require("@prisma/client");
const logger_1 = require("../../packages/logger");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const prisma = new client_1.PrismaClient();
const initMediaCleanup = () => {
    // Run cleanup immediately then every 24 hours
    runCleanup();
    setInterval(runCleanup, 24 * 60 * 60 * 1000);
};
exports.initMediaCleanup = initMediaCleanup;
async function runCleanup() {
    logger_1.logger.info('[Cleanup] Starting media storage maintenance...');
    try {
        const tenants = await prisma.tenant.findMany();
        for (const tenant of tenants) {
            const retentionDays = tenant.mediaRetentionDays || 0;
            if (retentionDays <= 0)
                continue;
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
            const messagesWithOldMedia = await prisma.message.findMany({
                where: {
                    tenantId: tenant.id,
                    createdAt: { lt: cutoffDate },
                    mediaUrl: { not: null }
                },
                select: { id: true, mediaUrl: true }
            });
            if (messagesWithOldMedia.length === 0)
                continue;
            logger_1.logger.info(`[Cleanup] Found ${messagesWithOldMedia.length} old media files for tenant: ${tenant.name}`);
            for (const msg of messagesWithOldMedia) {
                if (!msg.mediaUrl)
                    continue;
                // Path calculation for monorepo
                let uploadDir = path.join(process.cwd(), 'apps/api-gateway/public');
                let currentDir = process.cwd();
                for (let i = 0; i < 3; i++) {
                    if (fs.existsSync(path.join(currentDir, 'apps/api-gateway'))) {
                        uploadDir = path.join(currentDir, 'apps/api-gateway/public');
                        break;
                    }
                    currentDir = path.join(currentDir, '..');
                }
                const filePath = path.join(uploadDir, msg.mediaUrl);
                try {
                    if (fs.existsSync(filePath)) {
                        fs.unlinkSync(filePath);
                        logger_1.logger.debug(`[Cleanup] Deleted: ${filePath}`);
                    }
                    await prisma.message.update({
                        where: { id: msg.id },
                        data: { mediaUrl: null }
                    });
                }
                catch (err) {
                    logger_1.logger.error(err, `[Cleanup] Failed to delete ${filePath}`);
                }
            }
        }
    }
    catch (error) {
        logger_1.logger.error(error, '[Cleanup] maintenance failed');
    }
}
