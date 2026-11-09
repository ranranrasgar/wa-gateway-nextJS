'use server';

import prisma from "@/lib/prisma";
import { login, logout, getSession } from "@/lib/session";
import { cookies } from "next/headers";

export async function loginAction(formData: any) {
    const { email, password } = formData;
    console.log(`[DEBUG] Attempting login for email: ${email}`);

    try {
        console.log(`[DEBUG] Connecting to Prisma...`);
        const user = await (prisma as any).user.findUnique({
            where: { email },
            include: {
                tenantMembers: {
                    include: { tenant: true }
                }
            }
        });
        console.log(`[DEBUG] User found: ${!!user}`);

        if (!user) {
            return { success: false, error: "Email or password incorrect." };
        }

        // Temporary plain text check for local dev setup, normally use bcrypt
        if (user.password !== password) {
            return { success: false, error: "Email or password incorrect." };
        }

        if (!user.isActive) {
            return { success: false, error: "Account is disabled. Please contact admin." };
        }

        // Currently restricting access to SUPER_ADMIN only
        if (user.role !== 'SUPER_ADMIN') {
            return { success: false, error: "System is under maintenance. Only Super Admins can login." };
        }

        // Multi-tenant check: use first tenant for now
        let tenantMember = user.tenantMembers[0];
        let tenantId = tenantMember?.tenantId;

        if (!tenantId && user.role === 'SUPER_ADMIN') {
            const firstTenant = await prisma.tenant.findFirst({ where: { status: 'ACTIVE' } });
            if (firstTenant) tenantId = firstTenant.id;
        }

        if (!tenantId) {
            return { success: false, error: "You are not assigned to any tenant." };
        }

        await login({
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            tenantId
        });

        return {
            success: true,
            data: {
                name: user.name,
                redirectPath: "/dashboard"
            }
        };

    } catch (error: any) {
        console.error("Login Action Error:", error);
        return { success: false, error: "Unexpected system error." };
    }
}

export async function logoutAction() {
    await logout();
    return { success: true };
}

export async function switchTenantAction(tenantId: string) {
    try {
        const session = await getSession();
        if (!session || session.role !== 'SUPER_ADMIN') {
            return { success: false, error: "Unauthorized. Super Admin only." };
        }

        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId }
        });

        if (!tenant) {
            return { success: false, error: "Tenant not found." };
        }

        // Re-login with the same user info but new tenantId
        await login({
            id: session.id,
            email: session.email,
            name: session.name,
            role: session.role,
            tenantId: tenant.id
        });

        return { success: true, redirectPath: "/dashboard" };

    } catch (error: any) {
        console.error("Switch Tenant Action Error:", error);
        return { success: false, error: "Unexpected system error." };
    }
}
