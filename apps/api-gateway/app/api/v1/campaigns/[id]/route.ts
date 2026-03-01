import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { validateApiKey } from '@/lib/auth';

const prisma = new PrismaClient();

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;
    console.log(`[API Campaigns DELETE] Attempting to delete campaign: ${id}`);

    const authResult = await validateApiKey(req);
    if ('error' in authResult) {
        return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    try {
        const campaign = await prisma.campaign.findUnique({
            where: { id }
        });

        if (!campaign || campaign.tenantId !== authResult.tenant.id) {
            console.warn(`[API Campaigns DELETE] Campaign ${id} not found for tenant ${authResult.tenant.id}`);
            return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
        }

        // Delete recipients first
        await prisma.campaignRecipient.deleteMany({
            where: { campaignId: id }
        });

        await prisma.campaign.delete({
            where: { id }
        });

        console.log(`[API Campaigns DELETE] Successfully deleted campaign: ${id}`);
        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error(`[API Campaigns DELETE] Error:`, error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
