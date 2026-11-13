'use client';

import { useState, useEffect } from 'react';
import {
    Building2,
    Plus,
    Search,
    Shield,
    Activity,
    Trash2,
    Edit2,
    CheckCircle2,
    XCircle,
    RefreshCw,
    LogIn,
    ExternalLink,
    Calendar,
    Smartphone,
    MessageSquare,
    AlertTriangle,
    X
} from 'lucide-react';
import { useRouter } from "next/navigation";
import { switchTenantAction } from "@/app/actions/auth";

export default function TenantsPage() {
    const router = useRouter();
    const [tenants, setTenants] = useState<any[]>([]);
    const [currentTenantId, setCurrentTenantId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [planFilter, setPlanFilter] = useState<'ALL' | 'FREE' | 'PAID' | 'NONE'>('ALL');

    // Modal state
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [newTenant, setNewTenant] = useState({ name: '', slug: '', phone: '', quotaPerDay: 1000, maxDevices: 1 });
    const [editTenant, setEditTenant] = useState<any>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchTenants();
        fetchCurrentSession();
    }, []);

    const fetchCurrentSession = async () => {
        try {
            const res = await fetch('/api/dashboard/user-info');
            if (res.ok) {
                const data = await res.json();
                setCurrentTenantId(data.tenantId);
            }
        } catch (e) {
            console.error('Fetch session error:', e);
        }
    };

    const fetchTenants = async () => {
        try {
            const res = await fetch('/api/dashboard/tenants');
            if (res.ok) {
                const data = await res.json();
                setTenants(Array.isArray(data) ? data : []);
            }
        } catch (err) {
            console.error('Fetch tenants error:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateTenant = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await fetch('/api/dashboard/tenants', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newTenant)
            });
            if (res.ok) {
                setShowAddModal(false);
                setNewTenant({ name: '', slug: '', phone: '', quotaPerDay: 1000, maxDevices: 1 });
                fetchTenants();
            } else {
                const err = await res.json();
                alert(`Gagal: ${err.error || 'Terjadi kesalahan'}`);
            }
        } catch (err) {
            console.error('Create tenant error:', err);
            alert('Gagal membuat tenant');
        } finally {
            setSaving(false);
        }
    };

    const handleOpenEdit = (tenant: any) => {
        setEditTenant({
            id: tenant.id,
            name: tenant.name || '',
            phone: tenant.phone || '',
            status: tenant.status || 'ACTIVE',
            quotaPerDay: tenant.quotaPerDay || 1000,
            maxDevices: tenant.maxDevices || 1,
            addDays: 0
        });
        setShowEditModal(true);
    };

    const handleSaveEdit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editTenant) return;
        setSaving(true);
        try {
            const res = await fetch('/api/dashboard/tenants', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(editTenant)
            });
            if (res.ok) {
                setShowEditModal(false);
                setEditTenant(null);
                fetchTenants();
            } else {
                const err = await res.json();
                alert(`Gagal: ${err.error || 'Terjadi kesalahan'}`);
            }
        } catch (err) {
            console.error('Save edit error:', err);
            alert('Gagal menyimpan perubahan');
        } finally {
            setSaving(false);
        }
    };

    const handleSwitchTenant = async (id: string) => {
        router.push(`/tenants/${id}`);
    };

    const handleWorkspaceSwitch = async (id: string) => {
        try {
            const res = await switchTenantAction(id);
            if (res.success) {
                setCurrentTenantId(id);
                window.location.href = `/dashboard?tenantId=${encodeURIComponent(id)}`;
            } else {
                alert(res.error || 'Gagal beralih workspace');
            }
        } catch (err) {
            console.error('Switch workspace error:', err);
            alert('Gagal beralih workspace');
        }
    };

    const handleDeleteTenant = async (id: string, name: string) => {
        const confirmMsg = `PERINGATAN: Apakah Anda yakin ingin menghapus permanen Tenant "${name}"?\n\nSemua riwayat pesan, sesi WhatsApp, API key, tagihan, dan langganan akan dihapus permanen.`;
        if (!window.confirm(confirmMsg)) return;

        try {
            setLoading(true);
            const res = await fetch(`/api/dashboard/tenants?id=${encodeURIComponent(id)}`, {
                method: 'DELETE'
            });
            if (res.ok) {
                setTenants(prev => prev.filter(t => t.id !== id));
                await fetchTenants();
                await fetchCurrentSession();
            } else {
                const data = await res.json();
                alert(`Gagal menghapus: ${data.error}`);
            }
        } catch (err) {
            console.error('Failed to delete tenant:', err);
            alert('Gagal menghapus tenant');
        } finally {
            setLoading(false);
        }
    };

    const toggleStatus = async (id: string, currentStatus: string) => {
        const newStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
        try {
            await fetch('/api/dashboard/tenants', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, status: newStatus })
            });
            fetchTenants();
        } catch (err) {
            console.error('Toggle status error:', err);
        }
    };

    const filteredTenants = tenants.filter(t => {
        const q = search.toLowerCase();
        const matchesSearch = !q ||
            t.name?.toLowerCase().includes(q) ||
            t.slug?.toLowerCase().includes(q) ||
            t.phone?.includes(search) ||
            t.members?.some((m: any) => m.user?.email?.toLowerCase().includes(q) || m.user?.name?.toLowerCase().includes(q));

        if (!matchesSearch) return false;

        const sub = t.subscriptions?.[0];
        const isActiveSub = sub && sub.status === 'ACTIVE' && new Date(sub.endDate) > new Date();

        if (planFilter === 'FREE') return isActiveSub && (sub.plan?.price === 0);
        if (planFilter === 'PAID') return isActiveSub && (sub.plan?.price > 0);
        if (planFilter === 'NONE') return !isActiveSub;
        return true;
    });

    return (
        <div style={{ color: 'var(--foreground)' }}>
            {/* Header */}
            <header style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '16px',
                marginBottom: '24px'
            }}>
                <div>
                    <h1 style={{ fontSize: '24px', fontWeight: 700, margin: '0 0 6px 0', letterSpacing: '-0.02em' }}>
                        Kelola Tenants & Penyewa
                    </h1>
                    <p style={{ color: 'var(--muted-light)', margin: 0, fontSize: '13px' }}>
                        Kelola akun pengguna, kuota harian, status langganan, dan pembatasan device gateway WhatsApp.
                    </p>
                </div>
                <button
                    onClick={() => setShowAddModal(true)}
                    className="btn btn-primary"
                    style={{
                        padding: '10px 18px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        borderRadius: '9999px',
                        fontWeight: 800,
                        fontSize: '13px'
                    }}
                >
                    <Plus size={16} />
                    Tambah Tenant Baru
                </button>
            </header>

            {/* Quick Stats Grid */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '14px',
                marginBottom: '24px'
            }}>
                <div style={{ background: 'var(--pastel-yellow)', border: '2px solid var(--card-border)', borderRadius: '14px', boxShadow: 'var(--shadow-card)', padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ color: 'var(--foreground)', fontSize: '12px', fontWeight: 800 }}>Total Tenant</span>
                        <Building2 size={18} color="var(--foreground)" />
                    </div>
                    <div style={{ fontSize: '26px', fontWeight: 900 }}>{tenants.length}</div>
                </div>

                <div style={{ background: 'var(--pastel-mint)', border: '2px solid var(--card-border)', borderRadius: '14px', boxShadow: 'var(--shadow-card)', padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ color: 'var(--foreground)', fontSize: '12px', fontWeight: 800 }}>Device WA Terhubung</span>
                        <Smartphone size={18} color="var(--foreground)" />
                    </div>
                    <div style={{ fontSize: '26px', fontWeight: 900 }}>
                        {tenants.reduce((acc, t) => acc + (t.waSessions?.length || 0), 0)}
                    </div>
                </div>

                <div style={{ background: 'var(--pastel-purple)', border: '2px solid var(--card-border)', borderRadius: '14px', boxShadow: 'var(--shadow-card)', padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ color: 'var(--foreground)', fontSize: '12px', fontWeight: 800 }}>Penyewa Aktif</span>
                        <Activity size={18} color="var(--foreground)" />
                    </div>
                    <div style={{ fontSize: '26px', fontWeight: 900 }}>
                        {tenants.filter(t => t.status === 'ACTIVE').length}
                    </div>
                </div>

                <div style={{ background: 'var(--pastel-blue)', border: '2px solid var(--card-border)', borderRadius: '14px', boxShadow: 'var(--shadow-card)', padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ color: 'var(--foreground)', fontSize: '12px', fontWeight: 800 }}>Total Pesan Terkirim</span>
                        <MessageSquare size={18} color="var(--foreground)" />
                    </div>
                    <div style={{ fontSize: '26px', fontWeight: 900 }}>
                        {tenants.reduce((acc, t) => acc + (t._count?.messages || 0), 0).toLocaleString()}
                    </div>
                </div>
            </div>

            {/* Filter and Search */}
            <div style={{
                display: 'flex',
                gap: '12px',
                marginBottom: '18px',
                alignItems: 'center',
                flexWrap: 'wrap'
            }}>
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'var(--card)',
                    border: '2px solid var(--card-border)',
                    borderRadius: '9999px',
                    boxShadow: 'var(--shadow-sm)',
                    padding: '8px 16px',
                    flex: '1',
                    minWidth: '240px'
                }}>
                    <Search size={16} color="var(--muted-light)" />
                    <input
                        type="text"
                        placeholder="Cari nama tenant, slug, email owner, atau no HP..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            outline: 'none',
                            color: 'var(--foreground)',
                            fontSize: '13px',
                            fontWeight: 600,
                            width: '100%'
                        }}
                    />
                </div>

                {/* Plan Filter Tabs (All, Free, Paid, Unsubscribed) */}
                <div style={{
                    display: 'flex',
                    gap: '4px',
                    background: 'var(--card)',
                    border: '2px solid var(--card-border)',
                    borderRadius: '9999px',
                    boxShadow: 'var(--shadow-sm)',
                    padding: '4px',
                    flexWrap: 'wrap'
                }}>
                    {([
                        { id: 'ALL', label: 'Semua' },
                        { id: 'FREE', label: 'Gratis (Rp 0)' },
                        { id: 'PAID', label: 'Berbayar' },
                        { id: 'NONE', label: 'Belum Langganan' },
                    ] as const).map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setPlanFilter(tab.id)}
                            style={{
                                padding: '6px 14px',
                                borderRadius: '9999px',
                                border: planFilter === tab.id ? '1.5px solid var(--card-border)' : '1.5px solid transparent',
                                background: planFilter === tab.id ? 'var(--primary)' : 'transparent',
                                color: planFilter === tab.id ? '#ffffff' : 'var(--muted-light)',
                                fontSize: '12px',
                                fontWeight: 800,
                                cursor: 'pointer',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Content Table / List */}
            <div style={{
                background: 'var(--card)',
                border: '2px solid var(--card-border)',
                borderRadius: '16px',
                boxShadow: 'var(--shadow-card)',
                overflow: 'hidden'
            }}>
                {loading ? (
                    <div style={{ padding: '48px', textAlign: 'center', color: 'var(--muted-light)' }}>
                        <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 12px' }} />
                        Memuat data penyewa...
                    </div>
                ) : filteredTenants.length === 0 ? (
                    <div style={{ padding: '48px', textAlign: 'center', color: 'var(--muted-light)' }}>
                        Tidak ada data tenant ditemukan.
                    </div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '850px' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid var(--card-border)', background: 'var(--surface-inset)' }}>
                                    <th style={{ padding: '12px 16px', fontSize: '11px', color: 'var(--muted-light)', fontWeight: 600 }}>TENANT / AKUN</th>
                                    <th style={{ padding: '12px 16px', fontSize: '11px', color: 'var(--muted-light)', fontWeight: 600 }}>STATUS</th>
                                    <th style={{ padding: '12px 16px', fontSize: '11px', color: 'var(--muted-light)', fontWeight: 600 }}>PAKET & EXPIRED</th>
                                    <th style={{ padding: '12px 16px', fontSize: '11px', color: 'var(--muted-light)', fontWeight: 600 }}>LIMIT / HARI</th>
                                    <th style={{ padding: '12px 16px', fontSize: '11px', color: 'var(--muted-light)', fontWeight: 600 }}>DEVICE WA</th>
                                    <th style={{ padding: '12px 16px', fontSize: '11px', color: 'var(--muted-light)', fontWeight: 600, textAlign: 'right' }}>AKSI</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredTenants.map((t) => {
                                    const activeSub = t.subscriptions && t.subscriptions.length > 0 ? t.subscriptions[0] : null;
                                    const isSubActive = activeSub && activeSub.status === 'ACTIVE' && new Date(activeSub.endDate) > new Date();
                                    const isFreePlan = isSubActive && activeSub.plan?.price === 0;
                                    const isCurrent = currentTenantId === t.id;

                                    return (
                                        <tr
                                            key={t.id}
                                            style={{
                                                borderBottom: '1px solid var(--card-border)',
                                                background: isCurrent ? 'rgba(59, 130, 246, 0.05)' : 'transparent'
                                            }}
                                        >
                                            <td style={{ padding: '14px 16px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                    <div style={{
                                                        width: '34px',
                                                        height: '34px',
                                                        borderRadius: '6px',
                                                        background: 'var(--btn-secondary-bg)',
                                                        color: '#60a5fa',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        fontWeight: 700,
                                                        fontSize: '14px'
                                                    }}>
                                                        {t.name?.charAt(0)?.toUpperCase() || 'T'}
                                                    </div>
                                                    <div>
                                                        <div style={{ fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                            {t.name}
                                                            {isCurrent && (
                                                                <span style={{ fontSize: '10px', background: 'rgba(34, 197, 94, 0.2)', color: 'var(--accent-emerald)', padding: '1px 5px', borderRadius: '4px' }}>
                                                                    AKTIF DIPILIH
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div style={{ fontSize: '11px', color: 'var(--muted-light)' }}>
                                                            slug: {t.slug} {t.phone ? `• ${t.phone}` : ''}
                                                        </div>
                                                        {t.members && t.members.length > 0 && (
                                                            <div style={{ fontSize: '11px', color: 'var(--muted)' }}>
                                                                Owner: {t.members.map((m: any) => m.user?.email).filter(Boolean).join(', ')}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>

                                            <td style={{ padding: '14px 16px' }}>
                                                <span style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '4px',
                                                    padding: '3px 8px',
                                                    borderRadius: '4px',
                                                    fontSize: '11px',
                                                    fontWeight: 600,
                                                    background: t.status === 'ACTIVE' ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                                                    color: t.status === 'ACTIVE' ? 'var(--accent-emerald)' : 'var(--accent-danger)'
                                                }}>
                                                    {t.status === 'ACTIVE' ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                                                    {t.status}
                                                </span>
                                            </td>

                                            <td style={{ padding: '14px 16px' }}>
                                                {activeSub ? (
                                                    <div>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                                            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--accent-cyan)' }}>
                                                                {activeSub.plan?.name || 'Paket Kustom'}
                                                            </span>
                                                            {isSubActive && (
                                                                <span style={{
                                                                    fontSize: '9px',
                                                                    fontWeight: 700,
                                                                    padding: '1px 5px',
                                                                    borderRadius: '3px',
                                                                    background: isFreePlan ? 'rgba(16, 185, 129, 0.15)' : 'rgba(37, 99, 235, 0.15)',
                                                                    color: isFreePlan ? 'var(--accent-emerald)' : 'var(--accent-cyan)'
                                                                }}>
                                                                    {isFreePlan ? 'FREE' : 'PAID'}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div style={{ fontSize: '11px', color: isSubActive ? 'var(--muted-light)' : 'var(--accent-danger)' }}>
                                                            {isSubActive ? `Berlaku s/d ${new Date(activeSub.endDate).toLocaleDateString('id-ID')}` : 'Expired'}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span style={{ fontSize: '11px', color: 'var(--muted)' }}>Belum Langganan</span>
                                                )}
                                            </td>

                                            <td style={{ padding: '14px 16px' }}>
                                                <div style={{ fontSize: '12px', fontWeight: 600 }}>
                                                    {(t.quotaPerDay ?? 0).toLocaleString()} Pesan/hari
                                                </div>
                                                <div style={{ fontSize: '11px', color: 'var(--muted-light)' }}>
                                                    Slot WA: {t.maxDevices ?? 0} Device
                                                </div>
                                            </td>

                                            <td style={{ padding: '14px 16px' }}>
                                                <div style={{ fontSize: '12px', fontWeight: 700 }}>
                                                    {t.waSessions?.length || 0} / {t.subscriptions?.[0]?.plan?.maxDevices ?? t.maxDevices ?? 1} Terkoneksi
                                                </div>
                                                {t.waSessions && t.waSessions.length > 0 && (
                                                    <div style={{ fontSize: '11px', color: 'var(--accent-emerald)', marginTop: '2px', fontWeight: 600 }}>
                                                        {t.waSessions.map((s: any) => s.phone || s.deviceName).filter(Boolean).join(', ')}
                                                    </div>
                                                )}
                                            </td>

                                            <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                                                <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                                                    <button
                                                        onClick={() => handleSwitchTenant(t.id)}
                                                        title="Buka Detail & Log Tenant"
                                                        style={{
                                                            background: 'var(--btn-secondary-bg)',
                                                            border: '1px solid var(--card-border)',
                                                            color: 'var(--accent-cyan)',
                                                            padding: '6px 10px',
                                                            borderRadius: '4px',
                                                            fontSize: '11px',
                                                            fontWeight: 600,
                                                            cursor: 'pointer',
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '4px'
                                                        }}
                                                    >
                                                        <ExternalLink size={12} />
                                                        Buka
                                                    </button>
                                                    <button
                                                        onClick={() => handleWorkspaceSwitch(t.id)}
                                                        title="Masuk & Kelola Workspace Tenant Ini"
                                                        style={{
                                                            background: 'rgba(37, 99, 235, 0.14)',
                                                            border: '1px solid rgba(37, 99, 235, 0.3)',
                                                            color: 'var(--accent-cyan)',
                                                            padding: '6px 10px',
                                                            borderRadius: '4px',
                                                            fontSize: '11px',
                                                            fontWeight: 600,
                                                            cursor: 'pointer',
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '4px'
                                                        }}
                                                    >
                                                        <LogIn size={12} />
                                                        Switch
                                                    </button>
                                                    <button
                                                        onClick={() => handleOpenEdit(t)}
                                                        title="Edit Pengaturan Tenant"
                                                        style={{
                                                            background: 'var(--btn-secondary-bg)',
                                                            border: '1px solid var(--card-border)',
                                                            color: 'var(--text-secondary)',
                                                            padding: '6px 8px',
                                                            borderRadius: '4px',
                                                            cursor: 'pointer'
                                                        }}
                                                    >
                                                        <Edit2 size={13} />
                                                    </button>
                                                    <button
                                                        onClick={() => toggleStatus(t.id, t.status)}
                                                        title={t.status === 'ACTIVE' ? 'Suspend / Blokir' : 'Aktifkan'}
                                                        style={{
                                                            background: 'var(--btn-secondary-bg)',
                                                            border: '1px solid var(--card-border)',
                                                            color: t.status === 'ACTIVE' ? '#eab308' : '#22c55e',
                                                            padding: '6px 8px',
                                                            borderRadius: '4px',
                                                            cursor: 'pointer'
                                                        }}
                                                    >
                                                        {t.status === 'ACTIVE' ? <XCircle size={13} /> : <CheckCircle2 size={13} />}
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteTenant(t.id, t.name)}
                                                        title="Hapus Permanen"
                                                        style={{
                                                            background: 'var(--btn-secondary-bg)',
                                                            border: '1px solid var(--card-border)',
                                                            color: '#ef4444',
                                                            padding: '6px 8px',
                                                            borderRadius: '4px',
                                                            cursor: 'pointer'
                                                        }}
                                                    >
                                                        <Trash2 size={13} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Modal Tambah Tenant */}
            {showAddModal && (
                <div style={{
                    position: 'fixed',
                    top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.7)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000,
                    padding: '16px'
                }}>
                    <div style={{
                        background: 'var(--card)',
                        border: '1px solid var(--card-border)',
                        borderRadius: '6px',
                        width: '100%',
                        maxWidth: '460px',
                        padding: '20px'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>Tambah Tenant Baru</h2>
                            <button
                                onClick={() => setShowAddModal(false)}
                                style={{ background: 'none', border: 'none', color: 'var(--muted-light)', cursor: 'pointer' }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleCreateTenant} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '12px', color: 'var(--muted-light)', marginBottom: '6px' }}>Nama Organisasi / Usaha</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Contoh: Net Digital ISP"
                                    value={newTenant.name}
                                    onChange={(e) => {
                                        const name = e.target.value;
                                        const slug = name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
                                        setNewTenant({ ...newTenant, name, slug });
                                    }}
                                    style={{
                                        width: '100%',
                                        background: 'var(--surface-inset)',
                                        border: '1px solid var(--card-border)',
                                        padding: '10px 12px',
                                        borderRadius: '6px',
                                        color: 'var(--foreground)',
                                        fontSize: '13px',
                                        boxSizing: 'border-box'
                                    }}
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '12px', color: 'var(--muted-light)', marginBottom: '6px' }}>Slug Unik (Subdomain/ID)</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="net-digital-isp"
                                    value={newTenant.slug}
                                    onChange={(e) => setNewTenant({ ...newTenant, slug: e.target.value })}
                                    style={{
                                        width: '100%',
                                        background: 'var(--surface-inset)',
                                        border: '1px solid var(--card-border)',
                                        padding: '10px 12px',
                                        borderRadius: '6px',
                                        color: 'var(--foreground)',
                                        fontSize: '13px',
                                        boxSizing: 'border-box'
                                    }}
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', color: 'var(--muted-light)', marginBottom: '6px' }}>Kuota Pesan / Hari</label>
                                    <input
                                        type="number"
                                        min="100"
                                        value={newTenant.quotaPerDay}
                                        onChange={(e) => setNewTenant({ ...newTenant, quotaPerDay: Number(e.target.value) })}
                                        style={{
                                            width: '100%',
                                            background: 'var(--surface-inset)',
                                            border: '1px solid var(--card-border)',
                                            padding: '10px 12px',
                                            borderRadius: '6px',
                                            color: 'var(--foreground)',
                                            fontSize: '13px',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', color: 'var(--muted-light)', marginBottom: '6px' }}>Slot Max Device</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="50"
                                        value={newTenant.maxDevices}
                                        onChange={(e) => setNewTenant({ ...newTenant, maxDevices: Number(e.target.value) })}
                                        style={{
                                            width: '100%',
                                            background: 'var(--surface-inset)',
                                            border: '1px solid var(--card-border)',
                                            padding: '10px 12px',
                                            borderRadius: '6px',
                                            color: 'var(--foreground)',
                                            fontSize: '13px',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                                <button
                                    type="button"
                                    onClick={() => setShowAddModal(false)}
                                    style={{
                                        flex: 1,
                                        padding: '10px',
                                        borderRadius: '6px',
                                        background: 'var(--btn-secondary-bg)',
                                        border: 'none',
                                        color: 'var(--text-secondary)',
                                        cursor: 'pointer',
                                        fontSize: '13px'
                                    }}
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    style={{
                                        flex: 1,
                                        padding: '10px',
                                        borderRadius: '6px',
                                        background: 'var(--primary)',
                                        border: 'none',
                                        color: 'white',
                                        cursor: 'pointer',
                                        fontSize: '13px',
                                        fontWeight: 600
                                    }}
                                >
                                    {saving ? 'Menyimpan...' : 'Buat Tenant'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Edit Tenant */}
            {showEditModal && editTenant && (
                <div style={{
                    position: 'fixed',
                    top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.7)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000,
                    padding: '16px'
                }}>
                    <div style={{
                        background: 'var(--card)',
                        border: '1px solid var(--card-border)',
                        borderRadius: '6px',
                        width: '100%',
                        maxWidth: '480px',
                        padding: '20px'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>Edit Pengaturan Tenant</h2>
                            <button
                                onClick={() => { setShowEditModal(false); setEditTenant(null); }}
                                style={{ background: 'none', border: 'none', color: 'var(--muted-light)', cursor: 'pointer' }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '12px', color: 'var(--muted-light)', marginBottom: '6px' }}>Nama Organisasi</label>
                                <input
                                    type="text"
                                    required
                                    value={editTenant.name}
                                    onChange={(e) => setEditTenant({ ...editTenant, name: e.target.value })}
                                    style={{
                                        width: '100%',
                                        background: 'var(--surface-inset)',
                                        border: '1px solid var(--card-border)',
                                        padding: '10px 12px',
                                        borderRadius: '6px',
                                        color: 'var(--foreground)',
                                        fontSize: '13px',
                                        boxSizing: 'border-box'
                                    }}
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '12px', color: 'var(--muted-light)', marginBottom: '6px' }}>No Telepon / WhatsApp</label>
                                <input
                                    type="text"
                                    placeholder="Contoh: 08123456789"
                                    value={editTenant.phone || ''}
                                    onChange={(e) => setEditTenant({ ...editTenant, phone: e.target.value })}
                                    style={{
                                        width: '100%',
                                        background: 'var(--surface-inset)',
                                        border: '1px solid var(--card-border)',
                                        padding: '10px 12px',
                                        borderRadius: '6px',
                                        color: 'var(--foreground)',
                                        fontSize: '13px',
                                        boxSizing: 'border-box'
                                    }}
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', color: 'var(--muted-light)', marginBottom: '6px' }}>Status Akun</label>
                                    <select
                                        value={editTenant.status}
                                        onChange={(e) => setEditTenant({ ...editTenant, status: e.target.value })}
                                        style={{
                                            width: '100%',
                                            background: 'var(--surface-inset)',
                                            border: '1px solid var(--card-border)',
                                            padding: '10px 12px',
                                            borderRadius: '6px',
                                            color: 'var(--foreground)',
                                            fontSize: '13px',
                                            boxSizing: 'border-box'
                                        }}
                                    >
                                        <option value="ACTIVE">ACTIVE (Aktif)</option>
                                        <option value="SUSPENDED">SUSPENDED (Blokir)</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', color: 'var(--muted-light)', marginBottom: '6px' }}>Slot Max Device</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={editTenant.maxDevices}
                                        onChange={(e) => setEditTenant({ ...editTenant, maxDevices: Number(e.target.value) })}
                                        style={{
                                            width: '100%',
                                            background: 'var(--surface-inset)',
                                            border: '1px solid var(--card-border)',
                                            padding: '10px 12px',
                                            borderRadius: '6px',
                                            color: 'var(--foreground)',
                                            fontSize: '13px',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '12px', color: 'var(--muted-light)', marginBottom: '6px' }}>Kuota Kirim Pesan / Hari</label>
                                <input
                                    type="number"
                                    min="0"
                                    value={editTenant.quotaPerDay}
                                    onChange={(e) => setEditTenant({ ...editTenant, quotaPerDay: Number(e.target.value) })}
                                    style={{
                                        width: '100%',
                                        background: 'var(--surface-inset)',
                                        border: '1px solid var(--card-border)',
                                        padding: '10px 12px',
                                        borderRadius: '6px',
                                        color: 'var(--foreground)',
                                        fontSize: '13px',
                                        boxSizing: 'border-box'
                                    }}
                                />
                            </div>

                            <div style={{ background: 'var(--surface-inset)', border: '1px solid var(--card-border)', borderRadius: '6px', padding: '12px' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--accent-cyan)', marginBottom: '4px' }}>
                                    Tambah Masa Aktif Langganan (Hari)
                                </label>
                                <p style={{ fontSize: '11px', color: 'var(--muted-light)', margin: '0 0 8px 0' }}>
                                    Masukkan jumlah hari untuk memperpanjang durasi aktif paket (cth: 30 untuk 1 bulan).
                                </p>
                                <input
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    value={editTenant.addDays || 0}
                                    onChange={(e) => setEditTenant({ ...editTenant, addDays: Number(e.target.value) })}
                                    style={{
                                        width: '100%',
                                        background: 'var(--card)',
                                        border: '1px solid var(--card-border)',
                                        padding: '8px 12px',
                                        borderRadius: '4px',
                                        color: 'var(--foreground)',
                                        fontSize: '13px',
                                        boxSizing: 'border-box'
                                    }}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                                <button
                                    type="button"
                                    onClick={() => { setShowEditModal(false); setEditTenant(null); }}
                                    style={{
                                        flex: 1,
                                        padding: '10px',
                                        borderRadius: '6px',
                                        background: 'var(--btn-secondary-bg)',
                                        border: 'none',
                                        color: 'var(--text-secondary)',
                                        cursor: 'pointer',
                                        fontSize: '13px'
                                    }}
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    style={{
                                        flex: 1,
                                        padding: '10px',
                                        borderRadius: '6px',
                                        background: 'var(--primary)',
                                        border: 'none',
                                        color: 'white',
                                        cursor: 'pointer',
                                        fontSize: '13px',
                                        fontWeight: 600
                                    }}
                                >
                                    {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}