import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSession } from '@/lib/session';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let tenant = null;
    if ((session as any).tenantId) {
      tenant = await prisma.tenant.findUnique({ where: { id: (session as any).tenantId } });
    }
    if (!tenant && (session as any).id) {
      const m = await (prisma as any).tenantMember.findFirst({
        where: { userId: (session as any).id },
        include: { tenant: true }
      });
      if (m?.tenant) tenant = m.tenant;
    }
    if (!tenant && (session as any).role === 'SUPER_ADMIN') {
      tenant = await prisma.tenant.findFirst();
    }
    if (!tenant) {
      return NextResponse.json({ error: 'No tenant found' }, { status: 404 });
    }

    const tenantId = tenant.id;
    const now = new Date();
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // 1. Fetch counts by status for breakdown
    const statusCounts = await prisma.message.groupBy({
      by: ['status'],
      where: { tenantId },
      _count: true
    });

    // 2. Fetch messages from last 24h for traffic volume
    const recentMessages = await prisma.message.findMany({
      where: { 
        tenantId,
        createdAt: { gte: last24h }
      },
      select: { createdAt: true }
    });

    // Process hourly bucket in JS
    const hourlyBuckets = Array(12).fill(0);
    const bucketHours = Array(12).fill(0).map((_, i) => {
      const h = new Date(now.getTime() - (11 - i) * 2 * 60 * 60 * 1000);
      return h.getHours() + ':00';
    });

    recentMessages.forEach(msg => {
      const msgHour = msg.createdAt.getTime();
      const diffHours = Math.floor((now.getTime() - msgHour) / (1000 * 60 * 60));
      // Map to 2-hour buckets to match the UI (12 buckets for 24h)
      const bucketIdx = 11 - Math.floor(diffHours / 2);
      if (bucketIdx >= 0 && bucketIdx < 12) {
        hourlyBuckets[bucketIdx]++;
      }
    });

    // 3. Stats Summary
    const [totalMessages, sentCount, totalOutbound] = await Promise.all([
      prisma.message.count({ where: { tenantId } }),
      prisma.message.count({ 
        where: { 
          tenantId,
          status: { in: ['SENT', 'DELIVERED', 'READ'] } as any
        }
      }),
      prisma.message.count({ 
        where: { 
          tenantId,
          direction: 'OUTBOUND' as any
        }
      })
    ]);

    const successRate = totalOutbound > 0 ? (sentCount / totalOutbound) * 100 : 0;

    return NextResponse.json({
      stats: [
        { name: 'Total Messages', value: totalMessages.toLocaleString(), change: '+0%', trending: 'up' },
        { name: 'Success Rate', value: successRate.toFixed(1) + '%', change: '+0%', trending: 'up' },
        { name: 'Recent (24h)', value: recentMessages.length.toLocaleString(), change: '+0%', trending: 'up' },
        { name: 'Status: Sent', value: sentCount.toLocaleString(), change: '+0%', trending: 'up' }
      ],
      hourlyVolume: {
        labels: bucketHours,
        data: hourlyBuckets
      },
      breakdown: statusCounts.map(s => ({
        label: s.status,
        count: s._count,
        percentage: totalMessages > 0 ? Math.round((s._count / totalMessages) * 100) : 0
      }))
    });
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
