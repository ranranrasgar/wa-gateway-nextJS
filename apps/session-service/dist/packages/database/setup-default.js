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
    let admin = await prisma.user.findFirst({
        where: { email: { in: ['admin@gateway.com', 'superadmin', 'superadmin@gateway.com'] } }
    });
    if (!admin) {
        admin = await prisma.user.create({
            data: {
                email: 'superadmin@gateway.com',
                name: 'Super Admin',
                password: 'password123',
                role: 'SUPER_ADMIN'
            }
        });
        console.log('Created default admin user: superadmin@gateway.com (password: password123)');
    }
    else {
        // Ensure 'superadmin@gateway.com' exists specifically if requested.
        const specificAdmin = await prisma.user.findUnique({ where: { email: 'superadmin@gateway.com' } });
        if (!specificAdmin) {
            const newAdmin = await prisma.user.create({
                data: {
                    email: 'superadmin@gateway.com',
                    name: 'Super Admin',
                    password: 'password123',
                    role: 'SUPER_ADMIN'
                }
            });
            console.log('Created dev admin user: superadmin@gateway.com (password: password123)');
            admin = newAdmin;
        }
        else {
            admin = specificAdmin;
        }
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
