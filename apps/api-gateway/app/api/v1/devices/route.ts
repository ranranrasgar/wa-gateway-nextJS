import { NextRequest, NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import { validateApiKey } from '@/lib/auth';
import Redis from 'ioredis';

export async function GET(req: NextRequest) {
    try {
        const authResult = await validateApiKey(req);
        if ('error' in authResult) {
            return NextResponse.json({ error: authResult.error }, { status: authResult.status });
        }

        const activeSub = await prisma.subscription.findFirst({
            where: {
                tenantId: authResult.tenant.id,
                status: 'ACTIVE',
                endDate: { gte: new Date() }
            },
            include: { plan: true },
            orderBy: { createdAt: 'desc' }
        });

        // Determine maxDevices strictly from active subscription plan, fallback to tenant.maxDevices, default 1
        const maxDevices = activeSub?.plan?.maxDevices ?? authResult.tenant.maxDevices ?? 1;

        const devices = await prisma.waSession.findMany({
            where: { tenantId: authResult.tenant.id },
            orderBy: { createdAt: 'desc' }
        });

        const connectedCount = devices.filter(d => d.status === 'CONNECTED').length;
        const isLimitReached = devices.length >= maxDevices;
        const isConnectedLimitReached = connectedCount >= maxDevices;

        // If client requested meta or if Accept header / query
        const wantsMeta = req.nextUrl.searchParams.get('meta') === 'true';
        if (wantsMeta) {
            return NextResponse.json({
                devices,
                maxDevices,
                connectedCount,
                totalCount: devices.length,
                isLimitReached,
                isConnectedLimitReached,
                hasActiveSubscription: !!activeSub,
                planName: activeSub?.plan?.name || null
            });
        }

        const res = NextResponse.json(devices);
        res.headers.set('X-Max-Devices', String(maxDevices));
        res.headers.set('X-Connected-Count', String(connectedCount));
        res.headers.set('X-Is-Limit-Reached', String(isLimitReached));
        return res;
    } catch (error: any) {
        console.error('[API Devices GET] Error:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const authResult = await validateApiKey(req);
        if ('error' in authResult) {
            return NextResponse.json({ error: authResult.error }, { status: authResult.status });
        }

        const activeSub = await prisma.subscription.findFirst({
            where: {
                tenantId: authResult.tenant.id,
                status: 'ACTIVE',
                endDate: { gte: new Date() }
            },
            include: { plan: true },
            orderBy: { createdAt: 'desc' }
        });

        // Non-superadmin tenants must have an active subscription
        if (!activeSub && authResult.session?.role !== 'SUPER_ADMIN') {
            return NextResponse.json({
                error: 'Anda belum memiliki paket aktif. Silakan pilih dan aktifkan paket langganan (tersedia paket gratis atau berbayar) di menu Paket & Langganan terlebih dahulu.'
            }, { status: 403 });
        }

        // Limit strictly follows the active plan, then tenant setting, default 1
        const maxDevices = activeSub?.plan?.maxDevices ?? authResult.tenant.maxDevices ?? 1;

        const currentCount = await prisma.waSession.count({
            where: { tenantId: authResult.tenant.id }
        });

        if (currentCount >= maxDevices) {
            return NextResponse.json({
                error: `Slot perangkat sudah penuh (paket Anda mengizinkan maksimal ${maxDevices} perangkat). Anda telah menggunakan ${currentCount} dari ${maxDevices} slot perangkat. Silakan upgrade paket Anda di menu Paket & Langganan untuk menambah nomor baru.`
            }, { status: 403 });
        }

        const { name } = await req.json().catch(() => ({ name: '' }));

        const device = await prisma.waSession.create({
            data: {
                tenantId: authResult.tenant.id,
                deviceName: name || `Node ${currentCount + 1}`,
                status: 'DISCONNECTED'
            }
        });

        return NextResponse.json(device);
    } catch (error: any) {
        console.error('[API Devices POST] Error:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}
