import { NextRequest, NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import { getSession } from '@/lib/session';

export async function GET() {
    try {
        const session = await getSession();
        if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const user = await (prisma as any).user.findUnique({
            where: { id: session.id },
            include: {
                tenantMembers: {
                    include: { tenant: true }
                }
            }
        });

        if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

        const tenant = user.tenantMembers[0]?.tenant;

        return NextResponse.json({
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            tenantId: tenant?.id,
            tenantName: tenant?.name
        });
    } catch (error) {
        console.error('User Info API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
