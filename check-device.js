const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const session = await prisma.waSession.findFirst({
        where: { id: 'cmm8v6s5t00045dxilynf5f0c' },
        include: { tenant: true }
    });
    console.log('--- Device Session ---');
    console.log(JSON.stringify(session, null, 2));
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
