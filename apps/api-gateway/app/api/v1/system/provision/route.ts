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

        // 3. Find and ensure Active Free/Trial Plan (Paket 1)
        const freePlan = await prisma.plan.findFirst({
            where: {
                OR: [
                    { price: 0 },
                    { slug: 'trial-gratis' },
                    { slug: 'free' }
                ],
                isActive: true
            },
            orderBy: { price: 'asc' }
        });

        let activeSub = await prisma.subscription.findFirst({
            where: {
                tenantId: tenant.id,
                status: 'ACTIVE',
                endDate: { gte: new Date() }
            },
            include: { plan: true },
            orderBy: { createdAt: 'desc' }
        });

        if (!activeSub && freePlan) {
            // Free plan default duration 30 days or permanent/long-term
            const durationDays = freePlan.durationDays || 30;
            const endDate = new Date();
            endDate.setDate(endDate.getDate() + durationDays);

            activeSub = await prisma.subscription.create({
                data: {
                    tenantId: tenant.id,
                    planId: freePlan.id,
                    startDate: new Date(),
                    endDate,
                    status: 'ACTIVE'
                },
                include: { plan: true }
            });

            await prisma.tenant.update({
                where: { id: tenant.id },
                data: {
                    maxDevices: freePlan.maxDevices || 1,
                    quotaPerDay: freePlan.quotaPerDay || 100
                }
            });
        }

        // 4. Ensure initial WhatsApp Device (waSession) exists
        let device = await prisma.waSession.findFirst({
            where: { tenantId: tenant.id }
        });

        if (!device) {
            device = await prisma.waSession.create({
                data: {
                    tenantId: tenant.id,
                    deviceName: `Node 1`,
                    status: 'DISCONNECTED'
                }
            });
        }

        const publicBaseUrl = process.env.NEXTAUTH_URL || 'https://wa.rhantech.com';

        return NextResponse.json({
            success: true,
            tenant: {
                id: tenant.id,
                name: tenant.name,
                slug: tenant.slug,
                maxDevices: tenant.maxDevices,
                quotaPerDay: tenant.quotaPerDay
            },
            apiKey: apiKeyRecord.key,
            device: {
                id: device.id,
                name: device.deviceName,
                status: device.status
            },
            subscription: activeSub ? {
                planName: activeSub.plan?.name,
                planSlug: activeSub.plan?.slug,
                quotaPerDay: activeSub.plan?.quotaPerDay,
                maxDevices: activeSub.plan?.maxDevices,
                endDate: activeSub.endDate
            } : null,
            endpoints: {
                base: `${publicBaseUrl}/api/v1`,
                messages: `${publicBaseUrl}/api/v1/messages`,
                devices: `${publicBaseUrl}/api/v1/devices`,
                qr: `${publicBaseUrl}/api/v1/devices/${device.id}/qr`
            }
        });

    } catch (error: any) {
        console.error('[System Provision] Error:', error);
        return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
    }
}
