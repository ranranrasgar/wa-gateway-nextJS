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
        const { name, slug, phone, address, latitude, longitude, ownerEmail, ownerName, webhookUrl } = body;

        if (!name || !slug) {
            return NextResponse.json({ error: 'Missing name or slug' }, { status: 400 });
        }

        const cleanEmail = ownerEmail ? String(ownerEmail).toLowerCase().trim() : null;

        // 1. Create or Update Tenant
        console.log(`[System Provision] Upserting tenant: ${slug} (ownerEmail: ${cleanEmail || 'none'})`);
        const tenant = await prisma.tenant.upsert({
            where: { slug: slug },
            update: {
                name,
                phone: phone || undefined,
                address: address || undefined,
                latitude: latitude ? parseFloat(latitude.toString()) : undefined,
                longitude: longitude ? parseFloat(longitude.toString()) : undefined
            },
            create: {
                name,
                slug,
                phone: phone || null,
                address: address || null,
                latitude: latitude ? parseFloat(latitude.toString()) : undefined,
                longitude: longitude ? parseFloat(longitude.toString()) : undefined,
                status: 'ACTIVE'
            }
        });

        // 1b. Link or Create Owner User account (so tenant can directly Login with Google on wa.rhantech.com)
        let linkedUser: any = null;
        if (cleanEmail) {
            linkedUser = await (prisma as any).user.findUnique({
                where: { email: cleanEmail },
                include: {
                    tenantMembers: {
                        include: {
                            tenant: {
                                include: {
                                    _count: {
                                        select: { messages: true, invoices: true, waSessions: true }
                                    }
                                }
                            }
                        }
                    }
                }
            });

            if (!linkedUser) {
                const randomPassword = crypto.randomBytes(16).toString('hex');
                linkedUser = await (prisma as any).user.create({
                    data: {
                        email: cleanEmail,
                        name: ownerName || name,
                        password: randomPassword,
                        role: 'USER',
                        isActive: true
                    }
                });
            }

            // Ensure this user is linked as OWNER of the provisioned tenant
            await (prisma as any).tenantMember.upsert({
                where: {
                    tenantId_userId: {
                        tenantId: tenant.id,
                        userId: linkedUser.id
                    }
                },
                update: { role: 'OWNER' },
                create: {
                    tenantId: tenant.id,
                    userId: linkedUser.id,
                    role: 'OWNER'
                }
            });

            // Remove any duplicate auto-generated empty "* Workspace" tenants previously created for this user
            if (linkedUser.tenantMembers && Array.isArray(linkedUser.tenantMembers)) {
                for (const tm of linkedUser.tenantMembers) {
                    const otherTenant = tm.tenant;
                    if (
                        otherTenant &&
                        otherTenant.id !== tenant.id &&
                        otherTenant.name.endsWith('Workspace') &&
                        (otherTenant._count?.messages || 0) === 0 &&
                        (otherTenant._count?.invoices || 0) === 0
                    ) {
                        try {
                            await prisma.subscription.deleteMany({ where: { tenantId: otherTenant.id } });
                            await prisma.waSession.deleteMany({ where: { tenantId: otherTenant.id } });
                            await prisma.webhookConfig.deleteMany({ where: { tenantId: otherTenant.id } });
                            await prisma.apiKey.deleteMany({ where: { tenantId: otherTenant.id } });
                            await prisma.tenantMember.deleteMany({ where: { tenantId: otherTenant.id } });
                            await prisma.tenant.delete({ where: { id: otherTenant.id } });
                        } catch (cleanupErr) {
                            console.warn('[System Provision] Duplicate workspace cleanup warning:', cleanupErr);
                        }
                    }
                }
            }
        }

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

        // 5. Auto-configure Webhook URL if provided
        let webhookConfig = null;
        if (webhookUrl) {
            const existingWebhook = await prisma.webhookConfig.findFirst({
                where: { tenantId: tenant.id }
            });
            if (existingWebhook) {
                webhookConfig = await prisma.webhookConfig.update({
                    where: { id: existingWebhook.id },
                    data: {
                        url: webhookUrl,
                        events: JSON.stringify(['all']),
                        isActive: true
                    }
                });
            } else {
                webhookConfig = await prisma.webhookConfig.create({
                    data: {
                        tenantId: tenant.id,
                        url: webhookUrl,
                        events: JSON.stringify(['all']),
                        isActive: true
                    }
                });
            }
        }

        const publicBaseUrl = process.env.NEXTAUTH_URL || 'https://wa.rhantech.com';

        return NextResponse.json({
            success: true,
            tenant: {
                id: tenant.id,
                name: tenant.name,
                slug: tenant.slug,
                maxDevices: tenant.maxDevices,
                quotaPerDay: tenant.quotaPerDay,
                ownerEmail: cleanEmail
            },
            apiKey: apiKeyRecord.key,
            device: {
                id: device.id,
                name: device.deviceName,
                status: device.status
            },
            webhook: webhookConfig ? {
                id: webhookConfig.id,
                url: webhookConfig.url,
                isActive: webhookConfig.isActive
            } : null,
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
