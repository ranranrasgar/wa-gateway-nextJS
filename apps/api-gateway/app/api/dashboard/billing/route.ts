import { NextRequest, NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import { getSession } from '@/lib/session';

export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        let tenantId = (session as any).tenantId;
        if (!tenantId) {
            const firstTenant = await prisma.tenant.findFirst({ where: { status: 'ACTIVE' } });
            if (firstTenant) tenantId = firstTenant.id;
        }

        if (!tenantId) {
            return NextResponse.json({ error: 'Tenant context missing' }, { status: 400 });
        }

        const isSuperAdmin = (session as any).role === 'SUPER_ADMIN';

        const [plans, tenant, activeSubscription, invoices, allInvoices] = await Promise.all([
            prisma.plan.findMany({
                where: { isActive: true },
                orderBy: { price: 'asc' }
            }),
            prisma.tenant.findUnique({
                where: { id: tenantId },
                select: { id: true, name: true, phone: true, quotaPerDay: true, maxDevices: true, status: true }
            }),
            prisma.subscription.findFirst({
                where: { tenantId, status: 'ACTIVE' },
                include: { plan: true },
                orderBy: { endDate: 'desc' }
            }),
            prisma.invoice.findMany({
                where: { tenantId },
                include: { plan: true },
                orderBy: { createdAt: 'desc' },
                take: 15
            }),
            isSuperAdmin
                ? prisma.invoice.findMany({
                    include: { plan: true, tenant: true },
                    orderBy: { createdAt: 'desc' },
                    take: 50
                })
                : Promise.resolve([])
        ]);

        return NextResponse.json({
            plans,
            tenant,
            activeSubscription,
            invoices,
            allInvoices: isSuperAdmin ? allInvoices : [],
            isSuperAdmin,
            clientKey: process.env.MIDTRANS_CLIENT_KEY || 'Mid-client-evts-akuwPi7AsYI',
            isProduction: process.env.MIDTRANS_IS_PRODUCTION !== 'false'
        });
    } catch (error: any) {
        console.error('❌ [Billing API Error]:', error);
        return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
    }
}
