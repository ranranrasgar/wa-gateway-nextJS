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

        let tenant = null;

        if ((session as any).tenantId) {
            if (user.role === 'SUPER_ADMIN') {
                tenant = await prisma.tenant.findUnique({ where: { id: (session as any).tenantId } });
            } else {
                const matched = user.tenantMembers?.find((m: any) => m.tenantId === (session as any).tenantId);
                if (matched?.tenant) tenant = matched.tenant;
            }
        }

        if (!tenant) {
            tenant = user.tenantMembers?.[0]?.tenant || null;
        }

        if (!tenant && user.role === 'SUPER_ADMIN') {
            tenant = await prisma.tenant.findFirst({
                orderBy: { createdAt: 'desc' }
            });
        }

        if (!tenant && user.role !== 'SUPER_ADMIN') {
            const emailPrefix = (user.email || 'workspace').split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '-');
            const slug = `${emailPrefix}-${Math.random().toString(36).substring(2, 6)}`;
            tenant = await (prisma as any).tenant.create({
                data: {
                    name: `${user.name || 'Workspace'} Workspace`,
                    slug,
                    quotaPerDay: 0,
                    maxDevices: 0,
                    status: 'ACTIVE'
                }
            });
            await (prisma as any).tenantMember.create({
                data: {
                    tenantId: tenant.id,
                    userId: user.id,
                    role: 'OWNER'
                }
            });
        }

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
