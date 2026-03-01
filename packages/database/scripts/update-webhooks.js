const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const result = await prisma.webhookConfig.updateMany({
    where: {
      url: {
        contains: 'linknet.nrp-bandung.cloud'
      }
    },
    data: {
      url: 'https://noc.rhantech.com/api/webhook' // Assuming /api/webhook as per standard pattern
    }
  });
  console.log(`Updated ${result.count} webhook configurations.`);
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
