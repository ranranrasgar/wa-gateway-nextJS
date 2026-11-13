import { NextRequest, NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import { getSession } from '@/lib/session';

export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const isSuperAdmin = (session as any).role === 'SUPER_ADMIN';
        let tenantId = (session as any).tenantId;

        if (!tenantId && (session as any).id) {
            const membership = await (prisma as any).tenantMember.findFirst({
                where: { userId: (session as any).id }
            });
            if (membership) tenantId = membership.tenantId;
        }

        if (!tenantId && isSuperAdmin) {
            const firstTenant = await prisma.tenant.findFirst({ where: { status: 'ACTIVE' } });
            if (firstTenant) tenantId = firstTenant.id;
        }

        if (!tenantId && !isSuperAdmin && (session as any).id) {
            const emailPrefix = ((session as any).email || 'workspace').split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '-');
            const slug = `${emailPrefix}-${Math.random().toString(36).substring(2, 6)}`;
            const newTenant = await (prisma as any).tenant.create({
                data: {
                    name: `${(session as any).name || 'Workspace'} Workspace`,
                    slug,
                    quotaPerDay: 0,
                    maxDevices: 0,
                    status: 'ACTIVE'
                }
            });
            await (prisma as any).tenantMember.create({
                data: { tenantId: newTenant.id, userId: (session as any).id, role: 'OWNER' }
            });
            tenantId = newTenant.id;
        }

        if (!tenantId) {
            return NextResponse.json({ error: 'Tenant context missing' }, { status: 400 });
        }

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
