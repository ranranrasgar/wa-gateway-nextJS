import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    // For the internal dashboard, we'll just take the first tenant for now
    const tenant = await prisma.tenant.findFirst();
    if (!tenant) {
      return NextResponse.json({ error: 'No tenant found' }, { status: 404 });
    }

    const tenantId = tenant.id;

    // Use a single transaction/Promise.all for efficiency
    const [totalMessages, activeSessions, sentCount, totalOutbound, queuedCount] = await Promise.all([
      prisma.message.count({ where: { tenantId } }),
      prisma.waSession.count({ where: { tenantId, status: 'CONNECTED' } as any }),
      prisma.message.count({ 
        where: { 
          tenantId,
          status: { in: ['SENT', 'DELIVERED', 'READ'] }
        } as any
      }),
      prisma.message.count({ 
        where: { 
          tenantId,
          direction: 'OUTBOUND'
        } as any
      }),
      prisma.message.count({ 
        where: { 
          tenantId,
          status: { in: ['QUEUE', 'PENDING'] }
        } as any
      })
    ]);

    const successRate = totalOutbound > 0 ? (sentCount / totalOutbound) * 100 : 0;

    // 5. Recent Delivery
    const recentMessages = await prisma.message.findMany({
      where: { tenantId },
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
      where: { tenantId },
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
