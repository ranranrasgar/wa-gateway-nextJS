import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tenantIdParam = searchParams.get('tenantId');

    const whereClause: any = tenantIdParam && tenantIdParam !== 'all' ? { tenantId: tenantIdParam } : {};

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Run parallel counts for fast response
    const [
      totalMessages,
      activeSessions,
      sentCount,
      totalOutbound,
      totalInbound,
      failedCount,
      queuedCount,
      todaySentCount
    ] = await Promise.all([
      prisma.message.count({ where: whereClause }),
      prisma.waSession.count({ where: { ...whereClause, status: 'CONNECTED' } as any }),
      prisma.message.count({
        where: {
          ...whereClause,
          status: { in: ['SENT', 'DELIVERED', 'READ'] }
        } as any
      }),
      prisma.message.count({
        where: {
          ...whereClause,
          direction: 'OUTBOUND'
        } as any
      }),
      prisma.message.count({
        where: {
          ...whereClause,
          direction: 'INBOUND'
        } as any
      }),
      prisma.message.count({
        where: {
          ...whereClause,
          status: 'FAILED'
        } as any
      }),
      prisma.message.count({
        where: {
          ...whereClause,
          status: { in: ['QUEUE', 'PENDING'] }
        } as any
      }),
      prisma.message.count({
        where: {
          ...whereClause,
          createdAt: { gte: today },
          direction: 'OUTBOUND'
        } as any
      })
    ]);

    const successRate = totalOutbound > 0 ? (sentCount / totalOutbound) * 100 : 100;

    // Recent Messages with direction, type, and snippet
    const recentMessages = await prisma.message.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: 8,
      select: {
        id: true,
        targetNumber: true,
        content: true,
        status: true,
        direction: true,
        type: true,
        createdAt: true,
        sessionId: true
      }
    });

    // Node Health (based on sessions)
    const nodes = await prisma.waSession.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        deviceName: true,
        phone: true,
        status: true,
        serverNode: true,
        currentLoad: true,
        lastHeartbeat: true,
        updatedAt: true
      }
    });

    // Optional Tenant Quota Info
    let tenantInfo = null;
    if (tenantIdParam && tenantIdParam !== 'all') {
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantIdParam },
        select: {
          name: true,
          quotaPerDay: true,
          maxDevices: true,
          subscriptions: {
            where: { status: 'ACTIVE', endDate: { gte: new Date() } },
            include: { plan: true },
            take: 1
          }
        }
      });
      if (tenant) {
        tenantInfo = {
          name: tenant.name,
          quotaPerDay: tenant.quotaPerDay,
          maxDevices: tenant.maxDevices,
          planName: tenant.subscriptions[0]?.plan?.name || 'Belum Langganan'
        };
      }
    }

    return NextResponse.json({
      stats: {
        totalMessages,
        activeSessions,
        totalOutbound,
        totalInbound,
        failedCount,
        todaySentCount,
        successRate: successRate.toFixed(1) + '%',
        queuedCount
      },
      recentMessages,
      nodes,
      tenantInfo,
      serverTime: new Date().toISOString()
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
