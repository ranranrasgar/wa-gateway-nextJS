import { NextRequest, NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import { validateApiKey } from "@/lib/auth";

export async function GET(req: NextRequest) {
    try {
        const { tenant, error } = await validateApiKey(req);
        if (error || !tenant) return NextResponse.json({ error: error || 'Unauthorized' }, { status: 401 });

        const configs = await prisma.webhookConfig.findMany({
            where: { tenantId: tenant.id }
        });
        return NextResponse.json(configs);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const { tenant, error } = await validateApiKey(req);
        if (error || !tenant) return NextResponse.json({ error: error || 'Unauthorized' }, { status: 401 });

        const { url, secret, events, isActive } = await req.json();

        if (!url) {
            return NextResponse.json({ error: 'URL is required' }, { status: 400 });
        }

        const config = await prisma.webhookConfig.upsert({
            where: {
                // Since user might want to update by URL, we use a unique constraint if it existed, 
                // but prisma schema doesn't have one on URL. So we'll find first or create.
                id: (await prisma.webhookConfig.findFirst({ where: { tenantId: tenant.id, url } }))?.id || 'new-id'
            },
            update: {
                secret,
                events: typeof events === 'string' ? events : JSON.stringify(events || ['all']),
                isActive: isActive ?? true
            },
            create: {
                tenantId: tenant.id,
                url,
                secret,
                events: typeof events === 'string' ? events : JSON.stringify(events || ['all']),
                isActive: isActive ?? true
            }
        });

        return NextResponse.json(config);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const { tenant, error } = await validateApiKey(req);
        if (error || !tenant) return NextResponse.json({ error: error || 'Unauthorized' }, { status: 401 });

        const { searchParams } = new URL(req.url);
        const id = searchParams.get('id');

        if (!id) return NextResponse.json({ error: 'ID is required' }, { status: 400 });

        await prisma.webhookConfig.deleteMany({
            where: { id, tenantId: tenant.id }
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
