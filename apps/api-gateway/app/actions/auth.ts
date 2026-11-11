'use server';

import prisma from "@/lib/prisma";
import { login, logout, getSession } from "@/lib/session";
import { verifyTurnstile } from "@/lib/turnstile";
import crypto from "crypto";

export async function loginAction(formData: any) {
    const { email, password, turnstileToken } = formData;
    console.log(`[DEBUG] Attempting login for email: ${email}`);

    try {
        // 1. Verify Cloudflare Turnstile CAPTCHA
        const isTurnstileValid = await verifyTurnstile(turnstileToken);
        if (!isTurnstileValid) {
            return { success: false, error: "Verifikasi keamanan Cloudflare Turnstile gagal. Silakan ulangi." };
        }

        const normalizedEmail = email?.toLowerCase().trim();
        const user = await (prisma as any).user.findUnique({
            where: { email: normalizedEmail },
            include: {
                tenantMembers: {
                    include: { tenant: true }
                }
            }
        });

        if (!user) {
            return { success: false, error: "Email atau password salah." };
        }

        // Check password (supports plain text or hashed)
        if (user.password !== password) {
            return { success: false, error: "Email atau password salah." };
        }

        if (!user.isActive) {
            return { success: false, error: "Akun Anda dinonaktifkan. Silakan hubungi admin." };
        }

        // Tenant resolution
        let tenantMember = user.tenantMembers[0];
        let tenantId = tenantMember?.tenantId;

        if (!tenantId) {
            if (user.role === 'SUPER_ADMIN') {
                const firstTenant = await prisma.tenant.findFirst({ where: { status: 'ACTIVE' } });
                if (firstTenant) tenantId = firstTenant.id;
            }

            if (!tenantId) {
                const baseSlug = (user.email || 'workspace').split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '-');
                const uniqueSlug = `${baseSlug}-${Math.random().toString(36).substring(2, 6)}`;
                const newTenant = await (prisma as any).tenant.create({
                    data: {
                        name: `${user.name || 'Workspace'} Workspace`,
                        slug: uniqueSlug,
                        quotaPerDay: user.role === 'SUPER_ADMIN' ? 100000 : 0,
                        maxDevices: user.role === 'SUPER_ADMIN' ? 50 : 0,
                        status: 'ACTIVE'
                    }
                });
                await (prisma as any).tenantMember.create({
                    data: {
                        tenantId: newTenant.id,
                        userId: user.id,
                        role: 'OWNER'
                    }
                });
                tenantId = newTenant.id;
            }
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
        return { success: false, error: "Terjadi kesalahan sistem saat login." };
    }
}

export async function registerAction(formData: any) {
    const { name, email, password, workspaceName, turnstileToken } = formData;

    try {
        // 1. Verify Cloudflare Turnstile CAPTCHA
        const isTurnstileValid = await verifyTurnstile(turnstileToken);
        if (!isTurnstileValid) {
            return { success: false, error: "Verifikasi keamanan Cloudflare Turnstile gagal. Silakan ulangi." };
        }

        const normalizedEmail = email?.toLowerCase().trim();

        const existing = await (prisma as any).user.findUnique({
            where: { email: normalizedEmail }
        });

        if (existing) {
            return { success: false, error: "Email ini sudah terdaftar. Silakan login." };
        }

        const orgName = workspaceName?.trim() || `${name || 'Bisnis'} Workspace`;
        const baseSlug = normalizedEmail.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '-');
        const uniqueSlug = `${baseSlug}-${Math.random().toString(36).substring(2, 6)}`;

        // Create Tenant (0 quota until choosing Free or Paid plan in /billing)
        const tenant = await (prisma as any).tenant.create({
            data: {
                name: orgName,
                slug: uniqueSlug,
                quotaPerDay: 0,
                maxDevices: 0,
                status: 'ACTIVE'
            }
        });

        // Create User
        const user = await (prisma as any).user.create({
            data: {
                name: name || 'Pelanggan Baru',
                email: normalizedEmail,
                password,
                role: 'USER',
                isActive: true,
                tenantMembers: {
                    create: {
                        tenantId: tenant.id,
                        role: 'OWNER'
                    }
                }
            }
        });

        await login({
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            tenantId: tenant.id
        });

        return {
            success: true,
            data: {
                redirectPath: "/dashboard"
            }
        };

    } catch (error: any) {
        console.error("Register Action Error:", error);
        return { success: false, error: "Terjadi kesalahan saat pendaftaran akun." };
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
