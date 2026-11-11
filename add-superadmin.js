const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const email = 'ranran.rhansoft@gmail.com';
    const name = 'Ranran Rhansoft (Super Admin)';
    const password = 'AdminSuper2026!';

    console.log('Connecting to database...');

    let tenant = await prisma.tenant.findFirst({
        where: { slug: 'rhan-net' }
    }) || await prisma.tenant.findFirst();

    console.log('Target tenant:', tenant?.id, tenant?.name);

    let user = await prisma.user.findUnique({
        where: { email }
    });

    if (user) {
        user = await prisma.user.update({
            where: { email },
            data: {
                role: 'SUPER_ADMIN',
                name,
                password,
                isActive: true
            }
        });
        console.log('Updated user to SUPER_ADMIN:', user.email);
    } else {
        user = await prisma.user.create({
            data: {
                email,
                name,
                password,
                role: 'SUPER_ADMIN',
                isActive: true,
                tenantMembers: tenant ? {
                    create: {
                        tenantId: tenant.id,
                        role: 'OWNER'
                    }
                } : undefined
            }
        });
        console.log('Created new SUPER_ADMIN user:', user.email);
    }

    if (tenant) {
        const member = await prisma.tenantMember.findFirst({
            where: { userId: user.id, tenantId: tenant.id }
        });
        if (!member) {
            await prisma.tenantMember.create({
                data: {
                    userId: user.id,
                    tenantId: tenant.id,
                    role: 'OWNER'
                }
            });
            console.log('Linked user to tenant:', tenant.name);
        }
    }
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
