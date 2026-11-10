import { NextRequest, NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import crypto from 'crypto';

function verifyMidtransSignature(body: any, serverKey: string): boolean {
    if (!serverKey) return true; // fallback if server key is not configured locally
    const { order_id, status_code, gross_amount, signature_key } = body || {};
    if (!order_id || !status_code || !gross_amount || !signature_key) return false;

    const expected = crypto
        .createHash('sha512')
        .update(order_id + status_code + gross_amount + serverKey)
        .digest('hex');

    return expected === signature_key;
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        console.log('🔔 [WA Blast Midtrans Callback]:', JSON.stringify(body, null, 2));

        const orderId = body.order_id;
        const transactionStatus = body.transaction_status;
        const fraudStatus = body.fraud_status;

        if (!orderId || typeof orderId !== 'string') {
            return NextResponse.json({ message: 'Invalid Order ID' }, { status: 400 });
        }

        // Must follow WA Blast prefix convention WAB-
        if (!orderId.startsWith('WAB-')) {
            console.warn(`[WA Blast Midtrans Callback] Non-WAB order prefix received: ${orderId}`);
            return NextResponse.json({ message: 'Ignored: Order is not for WA Blast' }, { status: 200 });
        }

        const serverKey = process.env.MIDTRANS_SERVER_KEY || '';
        if (serverKey && !verifyMidtransSignature(body, serverKey)) {
            console.warn(`[WA Blast Midtrans Callback] Invalid signature for: ${orderId}`);
            return NextResponse.json({ message: 'Invalid signature' }, { status: 403 });
        }

        const invoice = await prisma.invoice.findUnique({
            where: { orderId },
            include: { plan: true, tenant: true }
        });

        if (!invoice) {
            console.error(`[WA Blast Midtrans Callback] Invoice with orderId ${orderId} not found`);
            return NextResponse.json({ message: 'Invoice not found' }, { status: 404 });
        }

        // Payment Success / Settlement
        if (transactionStatus === 'capture' || transactionStatus === 'settlement') {
            if (fraudStatus === 'challenge') {
                return NextResponse.json({ message: 'Payment challenged' });
            }

            console.log(`✅ [WA Blast Midtrans Callback] Payment SUCCESS for invoice ${invoice.id} (${orderId})`);

            // 1. Mark Invoice as PAID
            await prisma.invoice.update({
                where: { id: invoice.id },
                data: {
                    status: 'PAID',
                    paidAt: new Date(),
                    paymentMethod: body.payment_type || 'MIDTRANS',
                    rawResponse: body
                }
            });

            // 2. Extend or create Subscription
            const now = new Date();
            const existingSub = await prisma.subscription.findFirst({
                where: {
                    tenantId: invoice.tenantId,
                    status: 'ACTIVE'
                },
                orderBy: { endDate: 'desc' }
            });

            const durationDays = invoice.plan.durationDays || 30;
            let newEndDate = new Date();

            if (existingSub && new Date(existingSub.endDate) > now) {
                // Add to remaining active days
                newEndDate = new Date(new Date(existingSub.endDate).getTime() + durationDays * 24 * 60 * 60 * 1000);
            } else {
                // Start fresh from today
                newEndDate = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);
            }

            await prisma.subscription.create({
                data: {
                    tenantId: invoice.tenantId,
                    planId: invoice.planId,
                    startDate: now,
                    endDate: newEndDate,
                    status: 'ACTIVE'
                }
            });

            // 3. Update Tenant Quota & Device slots
            await prisma.tenant.update({
                where: { id: invoice.tenantId },
                data: {
                    status: 'ACTIVE',
                    quotaPerDay: invoice.plan.quotaPerDay,
                    maxDevices: invoice.plan.maxDevices
                }
            });

            return NextResponse.json({ message: 'Payment processed successfully' });
        }

        // Payment Expired / Denied / Cancelled
        if (transactionStatus === 'deny' || transactionStatus === 'cancel' || transactionStatus === 'expire') {
            console.log(`⚠️ [WA Blast Midtrans Callback] Payment ${transactionStatus} for order ${orderId}`);
            await prisma.invoice.update({
                where: { id: invoice.id },
                data: {
                    status: transactionStatus === 'expire' ? 'EXPIRED' : 'FAILED',
                    rawResponse: body
                }
            });
            return NextResponse.json({ message: `Invoice marked as ${transactionStatus}` });
        }

        return NextResponse.json({ message: 'Callback received' });
    } catch (error: any) {
        console.error('❌ [WA Blast Midtrans Callback Error]:', error);
        return NextResponse.json({ message: error.message || 'Internal error' }, { status: 500 });
    }
}

