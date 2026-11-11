import prisma from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, MapPin, Phone, MessageCircle, Calendar, Hash, Smartphone, Map, CreditCard, Users, Key } from "lucide-react";
import TenantSwitchButton from "@/components/TenantSwitchButton";

export default async function TenantDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await getSession();
    if (!session || (session as any).role !== 'SUPER_ADMIN') {
        redirect('/dashboard');
    }

    const resolvedParams = await params;
    const id = resolvedParams.id;

    const tenant = await (prisma as any).tenant.findUnique({
        where: { id },
        include: {
            waSessions: { orderBy: { updatedAt: 'desc' } },
            subscriptions: {
                include: { plan: true },
                orderBy: [{ status: 'asc' }, { endDate: 'desc' }],
                take: 3
            },
            members: {
                include: {
                    user: { select: { id: true, name: true, email: true, role: true } }
                },
                orderBy: { createdAt: 'asc' }
            },
            apiKeys: {
                where: { isActive: true },
                select: { id: true, name: true, key: true, createdAt: true }
            },
            messages: {
                orderBy: { createdAt: 'desc' },
                take: 15,
            }
        }
    });

    if (!tenant) {
        notFound();
    }

    const activeSub = tenant.subscriptions?.find((s: any) => s.status === 'ACTIVE' && new Date(s.endDate) > new Date())
        || tenant.subscriptions?.[0]
        || null;
    const isSubActive = activeSub && activeSub.status === 'ACTIVE' && new Date(activeSub.endDate) > new Date();
    const isFreePlan = activeSub?.plan?.price === 0;

    const mapQuery = tenant.address ? encodeURIComponent(tenant.address) : "";
    const mapLink = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

    return (
        <div style={{ paddingBottom: '40px', color: 'var(--foreground)' }}>
            <div style={{ marginBottom: '20px' }}>
                <Link href="/tenants" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--muted-light)', textDecoration: 'none', fontSize: '13px', fontWeight: 500 }}>
                    <ArrowLeft size={16} />
                    Kembali ke Daftar Tenants
                </Link>
            </div>

            <header style={{
                marginBottom: '28px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '16px'
            }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '6px' }}>
                        <h1 style={{ fontSize: '26px', fontWeight: 800, margin: 0 }}>{tenant.name}</h1>
                        <span style={{
                            padding: '3px 10px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 700,
                            background: tenant.status === 'ACTIVE' ? 'rgba(34, 197, 94, 0.14)' : 'rgba(239, 68, 68, 0.14)',
                            color: tenant.status === 'ACTIVE' ? 'var(--accent-emerald)' : 'var(--accent-danger)',
                            textTransform: 'uppercase'
                        }}>
                            {tenant.status}
                        </span>
                        {activeSub && (
                            <span style={{
                                padding: '3px 10px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: 700,
                                background: isFreePlan ? 'rgba(16, 185, 129, 0.14)' : 'rgba(37, 99, 235, 0.14)',
                                color: isFreePlan ? 'var(--accent-emerald)' : 'var(--accent-cyan)',
                            }}>
                                {isFreePlan ? 'PAKET GRATIS (Rp 0)' : 'PAKET BERBAYAR'}
                            </span>
                        )}
                    </div>
                    <p style={{ color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontFamily: 'monospace', margin: 0 }}>
                        <Hash size={14} /> ID: {tenant.id} &bull; slug: {tenant.slug}
                    </p>
                </div>

                <TenantSwitchButton tenantId={tenant.id} label="Kelola Workspace Tenant Ini" />
            </header>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
                {/* Left Column - Details */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {/* Subscription & Quota Card */}
                    <div className="glass-card" style={{ padding: '20px' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <CreditCard size={18} color="var(--accent-cyan)" />
                            Paket &amp; Kuota
                        </h3>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
                            <div style={{ background: 'var(--surface-inset)', border: '1px solid var(--card-border)', borderRadius: '6px', padding: '10px 12px' }}>
                                <div style={{ fontSize: '10px', color: 'var(--muted)', fontWeight: 700 }}>KUOTA / HARI</div>
                                <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--accent-cyan)', marginTop: '2px' }}>
                                    {(tenant.quotaPerDay || 0).toLocaleString('id-ID')}
                                </div>
                            </div>
                            <div style={{ background: 'var(--surface-inset)', border: '1px solid var(--card-border)', borderRadius: '6px', padding: '10px 12px' }}>
                                <div style={{ fontSize: '10px', color: 'var(--muted)', fontWeight: 700 }}>SLOT DEVICE</div>
                                <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--accent-violet)', marginTop: '2px' }}>
                                    {tenant.maxDevices || 0} Device
                                </div>
                            </div>
                        </div>

                        {activeSub ? (
                            <div style={{ background: 'var(--surface-inset)', border: '1px solid var(--card-border)', borderRadius: '6px', padding: '12px', fontSize: '12px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                    <span style={{ fontWeight: 700 }}>{activeSub.plan?.name || 'Paket Kustom'}</span>
                                    <span style={{ color: isSubActive ? 'var(--accent-emerald)' : 'var(--accent-danger)', fontWeight: 700, fontSize: '11px' }}>
                                        {isSubActive ? 'AKTIF' : activeSub.status}
                                    </span>
                                </div>
                                <div style={{ color: 'var(--muted-light)', fontSize: '11px' }}>
                                    Harga: Rp {(activeSub.plan?.price || 0).toLocaleString('id-ID')} &bull; Berlaku s/d {new Date(activeSub.endDate).toLocaleDateString('id-ID')}
                                </div>
                            </div>
                        ) : (
                            <div style={{ background: 'var(--surface-inset)', border: '1px solid var(--card-border)', borderRadius: '6px', padding: '12px', fontSize: '12px', color: 'var(--muted)' }}>
                                Belum memiliki paket langganan aktif.
                            </div>
                        )}
                    </div>

                    {/* Profile & Owners Card */}
                    <div className="glass-card" style={{ padding: '20px' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px' }}>Profil &amp; Pemilik Akun</h3>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            <div style={{ display: 'flex', gap: '12px' }}>
                                <div style={{ color: 'var(--primary)', padding: '8px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', height: 'fit-content' }}>
                                    <Users size={16} />
                                </div>
                                <div style={{ minWidth: 0, flex: 1 }}>
                                    <div style={{ fontSize: '11px', color: 'var(--muted)', marginBottom: '4px' }}>Pemilik / Anggota ({tenant.members?.length || 0})</div>
                                    {tenant.members?.length === 0 ? (
                                        <div style={{ fontSize: '13px', color: 'var(--muted)' }}>Tidak ada anggota terdaftar</div>
                                    ) : (
                                        tenant.members.map((m: any) => (
                                            <div key={m.id} style={{ fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>
                                                {m.user?.name || 'User'} <span style={{ color: 'var(--muted-light)', fontSize: '12px' }}>({m.user?.email})</span>{' '}
                                                <span style={{ fontSize: '10px', color: 'var(--accent-cyan)', fontFamily: 'monospace' }}>[{m.user?.role}]</span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <div style={{ color: 'var(--primary)', padding: '8px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', height: 'fit-content' }}>
                                    <Phone size={16} />
                                </div>
                                <div>
                                    <div style={{ fontSize: '11px', color: 'var(--muted)', marginBottom: '2px' }}>Nomor Telepon</div>
                                    <div style={{ fontSize: '13px', fontWeight: 500 }}>{tenant.phone || 'Belum diisi'}</div>
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <div style={{ color: 'var(--accent-emerald)', padding: '8px', background: 'rgba(34, 197, 94, 0.1)', borderRadius: '8px', height: 'fit-content' }}>
                                    <MapPin size={16} />
                                </div>
                                <div>
                                    <div style={{ fontSize: '11px', color: 'var(--muted)', marginBottom: '2px' }}>Alamat</div>
                                    <div style={{ fontSize: '13px', fontWeight: 500 }}>{tenant.address || 'Belum diisi'}</div>
                                    {tenant.address && (
                                        <a href={mapLink} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--primary)', textDecoration: 'none', marginTop: '6px' }}>
                                            <Map size={13} /> Lihat di Google Maps
                                        </a>
                                    )}
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <div style={{ color: 'var(--accent-violet)', padding: '8px', background: 'rgba(168, 85, 247, 0.1)', borderRadius: '8px', height: 'fit-content' }}>
                                    <Calendar size={16} />
                                </div>
                                <div>
                                    <div style={{ fontSize: '11px', color: 'var(--muted)', marginBottom: '2px' }}>Tanggal Bergabung</div>
                                    <div style={{ fontSize: '13px', fontWeight: 500 }}>{new Date(tenant.createdAt).toLocaleDateString('id-ID', { dateStyle: 'medium' })}</div>
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <div style={{ color: 'var(--accent-amber)', padding: '8px', background: 'rgba(245, 158, 11, 0.1)', borderRadius: '8px', height: 'fit-content' }}>
                                    <Key size={16} />
                                </div>
                                <div>
                                    <div style={{ fontSize: '11px', color: 'var(--muted)', marginBottom: '2px' }}>API Keys Aktif</div>
                                    <div style={{ fontSize: '13px', fontWeight: 500 }}>{tenant.apiKeys?.length || 0} Key aktif</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Linked Devices Card */}
                    <div className="glass-card" style={{ padding: '20px' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px' }}>Perangkat WhatsApp ({tenant.waSessions?.length || 0})</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {tenant.waSessions.length === 0 ? (
                                <p style={{ color: 'var(--muted)', fontSize: '13px' }}>Belum ada perangkat WhatsApp terdaftar.</p>
                            ) : (
                                tenant.waSessions.map((device: any) => (
                                    <div key={device.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', background: 'var(--surface-inset)', border: '1px solid var(--card-border)', borderRadius: '8px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <Smartphone size={16} color="var(--primary)" />
                                            <div>
                                                <div style={{ fontSize: '13px', fontWeight: 600 }}>{device.deviceName}</div>
                                                <div style={{ fontSize: '11px', color: 'var(--muted-light)', fontFamily: 'monospace' }}>{device.phone || 'Belum pairing'}</div>
                                            </div>
                                        </div>
                                        <span style={{ fontSize: '11px', fontWeight: 700, color: device.status === 'CONNECTED' ? 'var(--accent-emerald)' : 'var(--accent-danger)' }}>{device.status}</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Column - Message History */}
                <div className="glass-card" style={{ padding: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>Riwayat Pesan Terbaru</h3>
                        <div style={{ background: 'rgba(59, 130, 246, 0.12)', color: 'var(--accent-cyan)', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 600 }}>
                            {tenant.messages?.length || 0} Pesan terakhir
                        </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {tenant.messages.length === 0 ? (
                            <p style={{ color: 'var(--muted)', fontSize: '13px', textAlign: 'center', padding: '32px' }}>Belum ada riwayat pesan untuk tenant ini.</p>
                        ) : (
                            tenant.messages.map((msg: any) => (
                                <div key={msg.id} style={{ display: 'flex', gap: '12px', padding: '12px 14px', background: 'var(--surface-inset)', border: '1px solid var(--card-border)', borderRadius: '8px' }}>
                                    <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        <MessageCircle size={16} color="var(--primary)" />
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
                                            <span style={{ fontSize: '13px', fontWeight: 600, fontFamily: 'monospace' }}>{msg.targetNumber}</span>
                                            <span style={{ fontSize: '11px', color: 'var(--muted)', fontFamily: 'monospace' }}>
                                                {new Date(msg.createdAt).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}
                                            </span>
                                        </div>
                                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px', lineHeight: 1.4, wordBreak: 'break-word' }}>
                                            {msg.content || `[${msg.type || 'Media'}]`}
                                        </p>
                                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                            <span style={{
                                                fontSize: '10px',
                                                fontWeight: 700,
                                                padding: '2px 7px',
                                                borderRadius: '4px',
                                                background: msg.direction === 'INBOUND' ? 'rgba(16, 185, 129, 0.14)' : 'rgba(56, 189, 248, 0.14)',
                                                color: msg.direction === 'INBOUND' ? 'var(--accent-emerald)' : 'var(--accent-cyan)',
                                            }}>
                                                {msg.direction}
                                            </span>
                                            <span style={{
                                                fontSize: '10px',
                                                fontWeight: 700,
                                                padding: '2px 7px',
                                                borderRadius: '4px',
                                                background: msg.status === 'SENT' || msg.status === 'DELIVERED' || msg.status === 'READ' || msg.status === 'RECEIVED' ? 'rgba(34, 197, 94, 0.12)' : 'rgba(234, 179, 8, 0.12)',
                                                color: msg.status === 'SENT' || msg.status === 'DELIVERED' || msg.status === 'READ' || msg.status === 'RECEIVED' ? 'var(--accent-emerald)' : 'var(--accent-amber)',
                                            }}>
                                                {msg.status}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
