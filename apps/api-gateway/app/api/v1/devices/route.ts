import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { validateApiKey } from '@/lib/auth';

const prisma = new PrismaClient();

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
