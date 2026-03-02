import { NextRequest, NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import crypto from 'crypto';

export async function POST(req: NextRequest) {
    try {
        const authHeader = req.headers.get('authorization');
        const masterKey = process.env.MASTER_API_KEY;

        if (!masterKey || authHeader !== `Bearer ${masterKey}`) {
            return NextResponse.json({ error: 'Unauthorized: Invalid Master Key' }, { status: 401 });
        }

        const body = await req.json();
        console.log('[System Provision] Body:', body);
        const { name, slug, phone, address, latitude, longitude } = body;

        if (!name || !slug) {
            return NextResponse.json({ error: 'Missing name or slug' }, { status: 400 });
        }

        // 1. Create or Update Tenant
        console.log(`[System Provision] Upserting tenant: ${slug}`);
        const tenant = await prisma.tenant.upsert({
            where: { slug: slug },
            update: {
                name,
                phone,
                address,
                latitude: latitude ? parseFloat(latitude.toString()) : undefined,
                longitude: longitude ? parseFloat(longitude.toString()) : undefined
            },
            create: {
                name,
                slug,
                phone,
                address,
                latitude: latitude ? parseFloat(latitude.toString()) : undefined,
                longitude: longitude ? parseFloat(longitude.toString()) : undefined,
                status: 'ACTIVE'
            }
        });

        // 2. Provision or Get API Key
        console.log(`[System Provision] Provisioning API Key for tenant: ${tenant.id}`);
        let apiKeyRecord = await prisma.apiKey.findFirst({
            where: { tenantId: tenant.id, isActive: true }
        });

        if (!apiKeyRecord) {
            const newKey = `wg_live_${crypto.randomBytes(16).toString('hex')}`;
            apiKeyRecord = await prisma.apiKey.create({
                data: {
                    tenantId: tenant.id,
                    name: 'System Provisioned Key',
                    key: newKey,
                    isActive: true
                }
            });
        }
        console.log(`[System Provision] API Key ready: ${apiKeyRecord.key}`);

        return NextResponse.json({
            success: true,
            tenant: {
                id: tenant.id,
                name: tenant.name,
                slug: tenant.slug
            },
            apiKey: apiKeyRecord.key,
            endpoints: {
                base: `${req.nextUrl.origin}/api/v1`,
                messages: `${req.nextUrl.origin}/api/v1/messages`,
                devices: `${req.nextUrl.origin}/api/v1/devices`
            }
        });

    } catch (error: any) {
        console.error('[System Provision] Error:', error);
        return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
    }
}
