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

        return NextResponse.json({ success: true, plans });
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

        const newPlan = await prisma.plan.create({
            data: {
                name,
                slug: slug.toLowerCase().replace(/\s+/g, '-'),
                price: Number(price),
                quotaPerDay: Number(quotaPerDay || 1000),
                maxDevices: Number(maxDevices || 1),
                durationDays: Number(durationDays || 30),
                description: description || '',
                features: features || [],
                isActive: true
            }
        });

        return NextResponse.json({ success: true, plan: newPlan });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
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

        const updated = await prisma.plan.update({
            where: { id },
            data: {
                name: name !== undefined ? name : undefined,
                price: price !== undefined ? Number(price) : undefined,
                quotaPerDay: quotaPerDay !== undefined ? Number(quotaPerDay) : undefined,
                maxDevices: maxDevices !== undefined ? Number(maxDevices) : undefined,
                durationDays: durationDays !== undefined ? Number(durationDays) : undefined,
                description: description !== undefined ? description : undefined,
                features: features !== undefined ? features : undefined,
                isActive: isActive !== undefined ? Boolean(isActive) : undefined,
            }
        });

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
