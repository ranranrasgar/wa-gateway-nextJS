"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    // Check if tenant exists, if not create one
    let tenant = await prisma.tenant.findFirst();
    if (!tenant) {
        tenant = await prisma.tenant.create({
            data: {
                name: 'Default Tenant',
                quotaPerDay: 1000,
                status: 'ACTIVE',
            },
        });
        console.log('Created Default Tenant:', tenant.id);
    }
    else {
        console.log('Existing Tenant ID:', tenant.id);
    }
    // Check if API key exists, if not create one
    let apiKey = await prisma.apiKey.findFirst({
        where: { tenantId: tenant.id },
    });
    if (!apiKey) {
        apiKey = await prisma.apiKey.create({
            data: {
                tenantId: tenant.id,
                name: 'Default Admin Key',
                key: 'test_admin_key_12345',
                isActive: true,
            },
        });
        console.log('Created API Key:', apiKey.key);
    }
    else {
        console.log('Existing API Key:', apiKey.key);
    }
}
main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
