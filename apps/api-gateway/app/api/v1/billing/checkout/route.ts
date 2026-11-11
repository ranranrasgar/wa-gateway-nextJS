import { NextRequest, NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import { createMidtransSnapToken } from '@/lib/midtrans';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { planId, tenantId, customerName, customerEmail, customerPhone } = body;

        if (!planId || !tenantId) {
            return NextResponse.json({ error: 'planId and tenantId are required' }, { status: 400 });
        }

        const [plan, tenant] = await Promise.all([
            prisma.plan.findUnique({ where: { id: planId } }),
            prisma.tenant.findUnique({ where: { id: tenantId } })
        ]);

        if (!plan) return NextResponse.json({ error: 'Plan not found' }, { status: 404 });
        if (!tenant) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

        // Generate Order ID with mandatory WAB- prefix
        // Format: WAB-[Timestamp]-[Random 4 digits]
        const orderId = `WAB-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

        // Handle Free Plan (Price == 0)
        if (Number(plan.price) === 0) {
            const startDate = new Date();
            const endDate = new Date();
            endDate.setDate(endDate.getDate() + (plan.durationDays || 30));

            // Create Paid Invoice for audit
            const invoice = await prisma.invoice.create({
                data: {
                    orderId,
                    tenantId: tenant.id,
                    planId: plan.id,
                    amount: 0,
                    status: 'PAID',
                    paidAt: new Date(),
                },
                include: { plan: true }
            });

            // Deactivate old active subscriptions for this tenant
            await prisma.subscription.updateMany({
                where: { tenantId: tenant.id, status: 'ACTIVE' },
                data: { status: 'CANCELLED' }
            });

            // Create new active subscription
            await prisma.subscription.create({
                data: {
                    tenantId: tenant.id,
                    planId: plan.id,
                    startDate,
                    endDate,
                    status: 'ACTIVE'
                }
            });

            // Update Tenant Quota and Max Devices to match the Admin's configured Plan
            await prisma.tenant.update({
                where: { id: tenant.id },
                data: {
                    quotaPerDay: Number(plan.quotaPerDay || 100),
                    maxDevices: Number(plan.maxDevices || 1)
                }
            });

            return NextResponse.json({
                success: true,
                isFree: true,
                message: 'Paket gratis berhasil diaktifkan!',
                invoice
            });
        }

        let snapToken: string | null = null;
        let redirectUrl: string | null = null;

        try {
            const snap = await createMidtransSnapToken({
                orderId,
                amount: plan.price,
                customerName: customerName || tenant.name,
                customerEmail: customerEmail || 'customer@rhantech.com',
                customerPhone: customerPhone || tenant.phone || '08123456789',
                itemDetails: [
                    {
                        id: plan.slug,
                        name: `Paket ${plan.name} (${plan.durationDays} Hari)`,
                        price: plan.price,
                        quantity: 1
                    }
                ]
            });
            snapToken = snap.token;
            redirectUrl = snap.redirectUrl;
        } catch (snapErr: any) {
            console.warn('[Billing Checkout] Midtrans Snap creation warning:', snapErr.message);
            // Even if Midtrans key is not ready, still create the invoice record for manual / testing
        }

        const invoice = await prisma.invoice.create({
            data: {
                orderId,
                tenantId: tenant.id,
                planId: plan.id,
                amount: plan.price,
                status: 'PENDING',
                snapToken: snapToken,
            },
            include: { plan: true }
        });

        return NextResponse.json({
            success: true,
            invoice,
            orderId,
            snapToken,
            redirectUrl
        });
    } catch (error: any) {
        console.error('❌ [Billing Checkout Error]:', error);
        return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
    }
}

