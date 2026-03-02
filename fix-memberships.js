const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const admin = await prisma.user.findUnique({
        where: { email: 'superadmin@rhantech.com' }
    });

    const tenants = await prisma.tenant.findMany();

    for (const tenant of tenants) {
        await prisma.tenantMember.upsert({
            where: {
                tenantId_userId: {
                    tenantId: tenant.id,
                    userId: admin.id
                }
            },
            update: { role: 'OWNER' },
            create: {
                tenantId: tenant.id,
                userId: admin.id,
                role: 'OWNER'
            }
        });
        console.log(`Added superadmin@rhantech.com as OWNER of tenant: ${tenant.name}`);
    }
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
