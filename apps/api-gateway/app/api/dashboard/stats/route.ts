import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tenantIdParam = searchParams.get('tenantId');

    const whereClause: any = tenantIdParam && tenantIdParam !== 'all' ? { tenantId: tenantIdParam } : {};

    // Use a single transaction/Promise.all for efficiency
    const [totalMessages, activeSessions, sentCount, totalOutbound, queuedCount] = await Promise.all([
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
          status: { in: ['QUEUE', 'PENDING'] }
        } as any
      })
    ]);

    const successRate = totalOutbound > 0 ? (sentCount / totalOutbound) * 100 : 0;

    // 5. Recent Delivery
    const recentMessages = await prisma.message.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        targetNumber: true,
        content: true,
        status: true,
        createdAt: true
      }
    });

    // 6. Node Health (based on sessions)
    const nodes = await prisma.waSession.findMany({
      where: whereClause,
      select: {
        deviceName: true,
        status: true,
        currentLoad: true,
        lastHeartbeat: true
      }
    });

    return NextResponse.json({
      stats: {
        totalMessages,
        activeSessions,
        successRate: successRate.toFixed(1) + '%',
        queuedCount
      },
      recentMessages,
      nodes
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
