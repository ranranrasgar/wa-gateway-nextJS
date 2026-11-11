import { NextRequest, NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import { getSession } from '@/lib/session';

export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        const isSuperAdmin = (session as any)?.role === 'SUPER_ADMIN';

        const plans = await prisma.plan.findMany({
            where: isSuperAdmin ? undefined : { isActive: true },
            include: {
                _count: {
                    select: {
                        subscriptions: true,
                        invoices: true
                    }
                }
            },
            orderBy: { price: 'asc' }
        });

        return NextResponse.json(plans);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if ((session as any)?.role !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Unauthorized: Super Admin required' }, { status: 403 });
        }

        const body = await req.json();
        const { name, slug, price, quotaPerDay, maxDevices, durationDays, description, features } = body;

        if (!name || !slug || price === undefined) {
            return NextResponse.json({ error: 'Nama, slug, dan harga wajib diisi' }, { status: 400 });
        }

        const finalQuota = Number(quotaPerDay || 1000);
        const finalDevices = Number(maxDevices || 1);
        const finalDuration = Number(durationDays || 30);
        const syncedFeatures = syncPlanFeatures(
            Array.isArray(features) ? features : [],
            finalQuota,
            finalDevices,
            finalDuration
        );

        const newPlan = await prisma.plan.create({
            data: {
                name,
                slug: slug.toLowerCase().replace(/\s+/g, '-'),
                price: Number(price),
                quotaPerDay: finalQuota,
                maxDevices: finalDevices,
                durationDays: finalDuration,
                description: description || '',
                features: syncedFeatures,
                isActive: true
            }
        });

        return NextResponse.json({ success: true, plan: newPlan });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

function syncPlanFeatures(features: string[], quotaPerDay: number, maxDevices: number, durationDays: number): string[] {
    const list = Array.isArray(features) ? [...features] : [];
    const formattedQuota = `${Number(quotaPerDay).toLocaleString('id-ID')} Pesan / Hari`;
    const formattedDevices = maxDevices > 1 ? `${maxDevices} Nomor WhatsApp (Multi-device)` : `${maxDevices} Nomor WhatsApp`;

    let hasQuota = false;
    let hasDevice = false;

    const updated = list.map((line) => {
        if (/pesan\s*\/\s*hari/i.test(line)) {
            hasQuota = true;
            return formattedQuota;
        }
        if (/^\d+\s*nomor\s*whatsapp/i.test(line)) {
            hasDevice = true;
            return formattedDevices;
        }
        if (/masa\s*aktif\s*\d+\s*hari/i.test(line)) {
            return `Masa Aktif ${durationDays} Hari`;
        }
        return line;
    });

    if (!hasQuota) updated.unshift(formattedQuota);
    if (!hasDevice) updated.unshift(formattedDevices);
    return updated;
}

export async function PUT(req: NextRequest) {
    try {
        const session = await getSession();
        if ((session as any)?.role !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Unauthorized: Super Admin required' }, { status: 403 });
        }

        const body = await req.json();
        const { id, name, price, quotaPerDay, maxDevices, durationDays, description, features, isActive } = body;

        if (!id) {
            return NextResponse.json({ error: 'Plan ID required' }, { status: 400 });
        }

        const existing = await prisma.plan.findUnique({ where: { id } });
        if (!existing) {
            return NextResponse.json({ error: 'Paket tidak ditemukan' }, { status: 404 });
        }

        const finalQuota = quotaPerDay !== undefined ? Number(quotaPerDay) : existing.quotaPerDay;
        const finalDevices = maxDevices !== undefined ? Number(maxDevices) : existing.maxDevices;
        const finalDuration = durationDays !== undefined ? Number(durationDays) : existing.durationDays;
        const baseFeatures = features !== undefined
            ? (Array.isArray(features) ? features : [])
            : (Array.isArray(existing.features) ? (existing.features as string[]) : []);
        const syncedFeatures = syncPlanFeatures(baseFeatures, finalQuota, finalDevices, finalDuration);

        const updated = await prisma.plan.update({
            where: { id },
            data: {
                name: name !== undefined ? name : undefined,
                price: price !== undefined ? Number(price) : undefined,
                quotaPerDay: finalQuota,
                maxDevices: finalDevices,
                durationDays: finalDuration,
                description: description !== undefined ? description : undefined,
                features: syncedFeatures,
                isActive: isActive !== undefined ? Boolean(isActive) : undefined,
            }
        });

        // Also sync quotaPerDay & maxDevices to tenants actively subscribed to this plan
        if (quotaPerDay !== undefined || maxDevices !== undefined) {
            const activeSubs = await prisma.subscription.findMany({
                where: { planId: id, status: 'ACTIVE', endDate: { gte: new Date() } },
                select: { tenantId: true }
            });
            const tenantIds = activeSubs.map((s) => s.tenantId);
            if (tenantIds.length > 0) {
                await prisma.tenant.updateMany({
                    where: { id: { in: tenantIds } },
                    data: {
                        quotaPerDay: finalQuota,
                        maxDevices: finalDevices
                    }
                });
            }
        }

        return NextResponse.json({ success: true, plan: updated });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const session = await getSession();
        if ((session as any)?.role !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Unauthorized: Super Admin required' }, { status: 403 });
        }

        const { searchParams } = new URL(req.url);
        const id = searchParams.get('id');

        if (!id) return NextResponse.json({ error: 'Plan ID required' }, { status: 400 });

        // Toggle active status or delete if no references
        const count = await prisma.subscription.count({ where: { planId: id } });
        if (count > 0) {
            // Cannot hard delete, set inactive
            await prisma.plan.update({ where: { id }, data: { isActive: false } });
            return NextResponse.json({ success: true, message: 'Paket dinonaktifkan karena sudah memiliki pelanggan aktif' });
        }

        await prisma.plan.delete({ where: { id } });
        return NextResponse.json({ success: true, message: 'Paket berhasil dihapus' });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

