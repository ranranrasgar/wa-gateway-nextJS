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

        const devices = await prisma.waSession.findMany({
            where: { tenantId: authResult.tenant.id },
            orderBy: { createdAt: 'desc' }
        });

        return NextResponse.json(devices);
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

        const isSuperAdmin = (authResult as any).session?.role === 'SUPER_ADMIN';
        if (!isSuperAdmin) {
            const activeSub = await prisma.subscription.findFirst({
                where: {
                    tenantId: authResult.tenant.id,
                    status: 'ACTIVE',
                    endDate: { gte: new Date() }
                }
            });

            if (!activeSub) {
                return NextResponse.json({
                    error: 'Anda belum memiliki paket aktif. Silakan pilih dan aktifkan paket langganan (tersedia paket gratis atau berbayar) di menu Paket & Langganan terlebih dahulu.'
                }, { status: 403 });
            }

            const currentCount = await prisma.waSession.count({
                where: { tenantId: authResult.tenant.id }
            });

            const maxDevices = Number(authResult.tenant.maxDevices || 0);
            if (currentCount >= maxDevices) {
                return NextResponse.json({
                    error: `Slot perangkat sudah penuh (maksimal ${maxDevices} perangkat). Silakan upgrade paket Anda di menu Paket & Langganan.`
                }, { status: 403 });
            }
        }

        const { name } = await req.json();

        const device = await prisma.waSession.create({
            data: {
                tenantId: authResult.tenant.id,
                deviceName: name || 'New Device',
                status: 'DISCONNECTED'
            }
        });

        return NextResponse.json(device);
    } catch (error: any) {
        console.error('[API Devices POST] Error:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}
