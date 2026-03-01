import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

export async function GET() {
    try {
        const tenant = await prisma.tenant.findFirst({
            include: {
                apiKeys: { where: { isActive: true } },
                webhooks: true
            }
        });

        if (!tenant) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

        return NextResponse.json({
            tenantId: tenant.id,
            apiKeys: tenant.apiKeys,
            webhooks: tenant.webhooks,
            autoDownloadMedia: (tenant as any).autoDownloadMedia,
            mediaRetentionDays: (tenant as any).mediaRetentionDays
        });
    } catch (error) {
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { action, url, events } = body;

        const tenant = await prisma.tenant.findFirst();
        if (!tenant) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

        if (action === 'refresh_apikey') {
            const newKey = `wg_live_${crypto.randomBytes(24).toString('hex')}`;
            
            // Deactivate old keys and create new one
            await prisma.apiKey.updateMany({
                where: { tenantId: tenant.id },
                data: { isActive: false }
            });

            const apiKey = await prisma.apiKey.create({
                data: {
                    tenantId: tenant.id,
                    name: 'Renewed Admin Key',
                    key: newKey,
                    isActive: true
                }
            });

            return NextResponse.json({ success: true, apiKey: apiKey.key });
        }

        if (action === 'save_media_settings') {
            const { autoDownload, retentionDays } = body;
            await prisma.tenant.update({
                where: { id: tenant.id },
                data: {
                    autoDownloadMedia: autoDownload,
                    mediaRetentionDays: parseInt(retentionDays) || 30
                } as any
            });
            return NextResponse.json({ success: true });
        }

        if (action === 'save_webhook') {
            if (!url) return NextResponse.json({ error: 'URL is required' }, { status: 400 });

            const webhook = await prisma.webhookConfig.upsert({
                where: { id: (await prisma.webhookConfig.findFirst({ where: { tenantId: tenant.id } }))?.id || 'new' },
                update: {
                    url,
                    events: JSON.stringify(events || ['all']),
                    isActive: true
                },
                create: {
                    tenantId: tenant.id,
                    url,
                    events: JSON.stringify(events || ['all']),
                    isActive: true
                }
            });

            return NextResponse.json({ success: true, webhook });
        }

        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    } catch (error) {
        console.error('Settings API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
