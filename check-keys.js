const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const keys = await prisma.apiKey.findMany({
        include: { tenant: true }
    });
    console.log('--- API Keys and Tenants ---');
    keys.forEach(k => {
        console.log(`Key: ${k.key}`);
        console.log(`Tenant: ${k.tenant.name} (${k.tenant.slug})`);
        console.log(`Active: ${k.isActive}`);
        console.log('---');
    });
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
