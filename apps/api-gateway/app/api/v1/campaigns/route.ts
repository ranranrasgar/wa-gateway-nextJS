import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { validateApiKey } from '@/lib/auth';
import { QueueManager } from '@packages/queue';

const prisma = new PrismaClient();

export async function POST(req: NextRequest) {
    const authResult = await validateApiKey(req);
    if ('error' in authResult) {
        return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const { tenant } = authResult;
    const body = await req.json();
    const { name, message, recipients, mediaUrl, scheduleAt } = body;

    if (!name || !message || !recipients || !Array.isArray(recipients)) {
        return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // 1. Create Campaign
    const campaign = await prisma.campaign.create({
        data: {
            tenantId: tenant.id,
            name,
            message,
            mediaUrl,
            scheduleAt: scheduleAt ? new Date(scheduleAt) : null,
            status: scheduleAt ? 'SCHEDULED' : 'PROCESSING',
            recipients: {
                create: recipients.map((phone: string) => ({
                    number: phone,
                    status: 'QUEUE'
                }))
            }
        }
    });

    // 2. If not scheduled, trigger immediate processing
    if (!scheduleAt) {
        await QueueManager.addCampaignJob(campaign.id);
    }

    return NextResponse.json({
        success: true,
        campaignId: campaign.id,
        status: campaign.status
    });
}

export async function GET(req: NextRequest) {
    const authResult = await validateApiKey(req);
    if ('error' in authResult) {
        return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const campaigns = await prisma.campaign.findMany({
        where: { tenantId: authResult.tenant.id },
        orderBy: { createdAt: 'desc' },
        include: {
            _count: {
                select: { recipients: true }
            },
            recipients: {
                select: {
                    status: true
                }
            }
        }
    });

    // Map to include status counts
    const mappedCampaigns = campaigns.map(c => {
        const successCount = c.recipients.filter(r => r.status === 'SENT' || r.status === 'DELIVERED' || r.status === 'READ').length;
        const failCount = c.recipients.filter(r => r.status === 'FAILED').length;
        const { recipients, ...rest } = c;
        return {
            ...rest,
            successCount,
            failCount
        };
    });

    return NextResponse.json(mappedCampaigns);
}
