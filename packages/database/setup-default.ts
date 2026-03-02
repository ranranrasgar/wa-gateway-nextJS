import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

async function main() {
  let tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: 'Default Tenant',
        slug: 'default',
      },
    });
    console.log('Created default tenant:', tenant.id);
  } else {
    console.log('Using existing tenant:', tenant.id);
  }

  let apiKey = await prisma.apiKey.findFirst({
    where: { tenantId: tenant.id },
  });

  if (!apiKey) {
    apiKey = await prisma.apiKey.create({
      data: {
        tenantId: tenant.id,
        name: 'Default API Key',
        key: 'wg_live_' + uuidv4().replace(/-/g, ''),
      },
    });
    console.log('Created default API key:', apiKey.key);
  } else {
    console.log('Using existing API key:', apiKey.key);
  }

  // Create default Admin User
  let admin = await (prisma as any).user.findUnique({
    where: { email: 'admin@gateway.com' }
  });

  if (!admin) {
    admin = await (prisma as any).user.create({
      data: {
        email: 'admin@gateway.com',
        name: 'Super Admin',
        password: 'adminpw', // Should be hashed in real apps, but for local dev setup it's ok temporarily
        role: 'SUPER_ADMIN'
      }
    });
    console.log('Created default admin user: admin@gateway.com (password: adminpw)');
  }

  // Link user to tenant
  const isMember = await (prisma as any).tenantMember.findUnique({
    where: {
      tenantId_userId: {
        tenantId: tenant.id,
        userId: admin!.id
      }
    }
  });

  if (!isMember) {
    await (prisma as any).tenantMember.create({
      data: {
        tenantId: tenant.id,
        userId: admin!.id,
        role: 'OWNER'
      }
    });
    console.log('Linked admin user to default tenant.');
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
