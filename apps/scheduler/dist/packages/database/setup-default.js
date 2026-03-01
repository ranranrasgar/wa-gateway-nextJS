"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const uuid_1 = require("uuid");
const prisma = new client_1.PrismaClient();
async function main() {
    let tenant = await prisma.tenant.findFirst();
    if (!tenant) {
        tenant = await prisma.tenant.create({
            data: {
                name: 'Default Tenant',
            },
        });
        console.log('Created default tenant:', tenant.id);
    }
    else {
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
                key: 'wg_live_' + (0, uuid_1.v4)().replace(/-/g, ''),
            },
        });
        console.log('Created default API key:', apiKey.key);
    }
    else {
        console.log('Using existing API key:', apiKey.key);
    }
}
main().catch(console.error).finally(() => prisma.$disconnect());
