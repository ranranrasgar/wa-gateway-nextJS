const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const configs = await prisma.webhookConfig.findMany({
        include: { tenant: true }
    });
    console.log('--- Webhook Configs ---');
    console.log(JSON.stringify(configs, null, 2));

    const tenants = await prisma.tenant.findMany({
        include: { apiKeys: true }
    });
    console.log('--- Tenants & Keys ---');
    console.log(JSON.stringify(tenants.map(t => ({
        id: t.id,
        name: t.name,
        slug: t.slug,
        keys: t.apiKeys.length
    })), null, 2));
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
