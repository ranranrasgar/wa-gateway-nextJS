const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const users = await prisma.user.findMany({
        where: {
            role: { in: ['SUPER_ADMIN', 'TENANT_OWNER'] }
        }
    });
    console.log('--- Admin Users ---');
    console.log(JSON.stringify(users.map(u => ({ id: u.id, email: u.email, role: u.role })), null, 2));

    for (const user of users) {
        const memberships = await prisma.tenantMember.findMany({
            where: { userId: user.id },
            include: { tenant: true }
        });
        console.log(`--- Memberships for ${user.email} (${user.role}) ---`);
        console.log(JSON.stringify(memberships.map(m => ({
            tenantId: m.tenantId,
            tenantName: m.tenant.name,
            role: m.role
        })), null, 2));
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
