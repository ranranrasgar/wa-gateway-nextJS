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
                slug: 'default',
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
    // Create default Admin User
    let admin = await prisma.user.findUnique({
        where: { email: 'admin@gateway.com' }
    });
    if (!admin) {
        admin = await prisma.user.create({
            data: {
                email: 'admin@gateway.com',
                name: 'Super Admin',
                password: 'adminpw', // Should be hashed in real apps, but for local dev setup it's ok temporarily
                role: 'SUPER_ADMIN'
            }
        });
        console.log('Created default admin user: admin@gateway.com (password: adminpw)');
    }
    // Link user to tenant
    const isMember = await prisma.tenantMember.findUnique({
        where: {
            tenantId_userId: {
                tenantId: tenant.id,
                userId: admin.id
            }
        }
    });
    if (!isMember) {
        await prisma.tenantMember.create({
            data: {
                tenantId: tenant.id,
                userId: admin.id,
                role: 'OWNER'
            }
        });
        console.log('Linked admin user to default tenant.');
    }
}
main().catch(console.error).finally(() => prisma.$disconnect());
