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

