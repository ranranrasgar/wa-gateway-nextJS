export interface SnapTransactionOptions {
    orderId: string;
    amount: number;
    customerName: string;
    customerEmail?: string;
    customerPhone?: string;
    itemDetails?: Array<{
        id: string;
        price: number;
        quantity: number;
        name: string;
    }>;
}

export async function createMidtransSnapToken(options: SnapTransactionOptions): Promise<{ token: string; redirectUrl: string }> {
    const serverKey = process.env.MIDTRANS_SERVER_KEY || '';
    const isProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true';

    if (!serverKey) {
        throw new Error('MIDTRANS_SERVER_KEY is not configured in .env');
    }

    const snapEndpoint = isProduction
        ? 'https://app.midtrans.com/snap/v1/transactions'
        : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

    const authHeader = 'Basic ' + Buffer.from(serverKey + ':').toString('base64');

    const payload = {
        transaction_details: {
            order_id: options.orderId,
            gross_amount: Math.round(options.amount),
        },
        customer_details: {
            first_name: options.customerName || 'Customer',
            email: options.customerEmail || 'billing@rhantech.com',
            phone: options.customerPhone || '08123456789',
        },
        item_details: options.itemDetails || [
            {
                id: options.orderId,
                price: Math.round(options.amount),
                quantity: 1,
                name: `Paket Langganan ${options.orderId}`,
            },
        ],
    };

    const res = await fetch(snapEndpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': authHeader,
        },
        body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
        throw new Error(data.error_messages ? data.error_messages.join(', ') : 'Failed to create Snap token');
    }

    return {
        token: data.token,
        redirectUrl: data.redirect_url,
    };
}

