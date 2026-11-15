import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { validateApiKey } from '@/lib/auth';

const prisma = new PrismaClient();

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const authResult = await validateApiKey(req);
        if ('error' in authResult) {
            return NextResponse.json({ error: authResult.error }, { status: authResult.status });
        }

        const message = await prisma.message.findUnique({
            where: { id },
            include: {
                session: { select: { deviceName: true, id: true } },
                tenant: { select: { id: true, name: true } }
            }
        });

        if (!message) return NextResponse.json({ error: 'Message not found' }, { status: 404 });
        
        const isSuperAdmin = (authResult as any).session?.role === 'SUPER_ADMIN' || (authResult as any).apiKey?.name === 'SUPER_ADMIN';
        if (!isSuperAdmin && message.tenantId !== authResult.tenant.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        return NextResponse.json(message);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function PUT(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const authResult = await validateApiKey(req);
        if ('error' in authResult) {
            return NextResponse.json({ error: authResult.error }, { status: authResult.status });
        }

        const body = await req.json();
        const { content } = body;

        const message = await prisma.message.findUnique({
            where: { id }
        });

        if (!message) return NextResponse.json({ error: 'Message not found' }, { status: 404 });
        
        const isSuperAdmin = (authResult as any).session?.role === 'SUPER_ADMIN' || (authResult as any).apiKey?.name === 'SUPER_ADMIN';
        if (!isSuperAdmin && message.tenantId !== authResult.tenant.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        const updated = await prisma.message.update({
            where: { id },
            data: { content }
        });

        return NextResponse.json(updated);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const authResult = await validateApiKey(req);
        if ('error' in authResult) {
            return NextResponse.json({ error: authResult.error }, { status: authResult.status });
        }

        const message = await prisma.message.findUnique({
            where: { id }
        });

        if (!message) return NextResponse.json({ error: 'Message not found' }, { status: 404 });
        
        const isSuperAdmin = (authResult as any).session?.role === 'SUPER_ADMIN' || (authResult as any).apiKey?.name === 'SUPER_ADMIN';
        if (!isSuperAdmin && message.tenantId !== authResult.tenant.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        await prisma.message.delete({
            where: { id }
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
