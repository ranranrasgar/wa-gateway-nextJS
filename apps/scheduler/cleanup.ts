import { PrismaClient } from '@prisma/client';
import { logger } from '../../packages/logger';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

export const initMediaCleanup = () => {
    // Run cleanup immediately then every 24 hours
    runCleanup();
    setInterval(runCleanup, 24 * 60 * 60 * 1000);
};

async function runCleanup() {
    logger.info('[Cleanup] Starting media storage maintenance...');
    try {
        const tenants = await prisma.tenant.findMany();
        
        for (const tenant of tenants) {
            const retentionDays = (tenant as any).mediaRetentionDays || 0;
            if (retentionDays <= 0) continue;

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

            if (messagesWithOldMedia.length === 0) continue;

            logger.info(`[Cleanup] Found ${messagesWithOldMedia.length} old media files for tenant: ${tenant.name}`);

            for (const msg of messagesWithOldMedia) {
                if (!msg.mediaUrl) continue;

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
                        logger.debug(`[Cleanup] Deleted: ${filePath}`);
                    }
                    
                    await prisma.message.update({
                        where: { id: msg.id },
                        data: { mediaUrl: null }
                    });
                } catch (err) {
                    logger.error(err as Error, `[Cleanup] Failed to delete ${filePath}`);
                }
            }
        }
    } catch (error) {
        logger.error(error as Error, '[Cleanup] maintenance failed');
    }
}
