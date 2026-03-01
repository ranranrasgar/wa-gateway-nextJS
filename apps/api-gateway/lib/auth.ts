import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function validateApiKey(req: NextRequest) {
    const authHeader = req.headers.get('authorization');
    const tenantIdHeader = req.headers.get('x-tenant-id');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return { error: 'Unauthorized: Missing or invalid Authorization header', status: 401 };
    }

    const apiKey = authHeader.split(' ')[1];

    const keyRecord = await prisma.apiKey.findFirst({
        where: {
            key: apiKey,
            ...(tenantIdHeader ? { tenantId: tenantIdHeader } : {}),
            isActive: true,
            tenant: { status: 'ACTIVE' }
        },
        include: { tenant: true }
    });

    if (!keyRecord) {
        return { error: 'Invalid API Key or Tenant', status: 403 };
    }

    // IP Whitelist check
    if (keyRecord.ipWhitelist) {
        const clientIp = req.headers.get('x-forwarded-for') || '127.0.0.1';
        if (!keyRecord.ipWhitelist.split(',').includes(clientIp)) {
            return { error: 'IP not whitelisted', status: 403 };
        }
    }

    return { tenant: keyRecord.tenant, apiKey: keyRecord };
}
