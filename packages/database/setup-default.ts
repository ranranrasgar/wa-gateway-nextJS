import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

async function main() {
  let tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: 'Default Tenant',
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
}

main().catch(console.error).finally(() => prisma.$disconnect());
