'use client';

import { useState, useEffect } from 'react';
import {
    Building2,
    Plus,
    Search,
    MoreVertical,
    Shield,
    Activity,
    Trash2,
    Edit2,
    CheckCircle2,
    XCircle,
    RefreshCw,
    UserPlus,
    ExternalLink,
    LogIn,
    ArrowRight
} from 'lucide-react';
import { switchTenantAction } from "@/app/actions/auth";
import { useRouter } from "next/navigation";

export default function TenantsPage() {
    const router = useRouter();
    const [tenants, setTenants] = useState<any[]>([]);
    const [currentTenantId, setCurrentTenantId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [newTenant, setNewTenant] = useState({ name: '', slug: '' });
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
    }

    const fetchTenants = async () => {
        try {
            const res = await fetch('/api/dashboard/tenants');
            const data = await res.json();
            setTenants(data);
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
                setNewTenant({ name: '', slug: '' });
                fetchTenants();
            }
        } catch (err) {
            console.error('Create tenant error:', err);
        } finally {
            setSaving(false);
        }
    };

    const handleSwitchTenant = async (id: string) => {
        router.push(`/tenants/${id}`);
    };

    const handleDeleteTenant = async (id: string) => {
        const confirmMsg = "Are you sure you want to completely drop this tenant? This action will irrecoverably delete all messages, campaigns, API keys, and sessions tied to this tenant.";
        if (!window.confirm(confirmMsg)) return;

        try {
            setLoading(true);
            const res = await fetch(`/api/dashboard/tenants?id=${id}`, {
                method: 'DELETE'
            });
            if (res.ok) {
                fetchTenants();
            } else {
                const data = await res.json();
                alert(`Error: ${data.error}`);
                setLoading(false);
            }
        } catch (err) {
            console.error('Failed to delete tenant:', err);
            alert('Failed to delete tenant');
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

    return (
        <div style={{ color: 'white' }}>
            <header style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '40px'
            }}>
                <div>
                    <h1 style={{ fontSize: '32px', fontWeight: 700, marginBottom: '8px' }}>Tenant Management</h1>
                    <p style={{ color: 'var(--muted)' }}>Manage platform organizations, limits, and access control.</p>
                </div>
                <button
                    onClick={() => setShowAddModal(true)}
                    className="btn btn-primary"
                    style={{ padding: '12px 24px' }}
                >
                    <Plus size={18} />
                    Create New Tenant
                </button>
            </header>

            {/* Stats Overview */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '24px',
                marginBottom: '40px'
            }}>
                {[
                    { label: 'Total Tenants', value: tenants.length, icon: Building2, color: 'var(--primary)' },
                    { label: 'Active Sessions', value: tenants.reduce((acc: number, t: any) => acc + (t._count?.waSessions || 0), 0), icon: Activity, color: 'var(--success)' },
                    { label: 'System Quota', value: 'Unlimited', icon: Shield, color: 'var(--accent)' }
                ].map((stat, i) => (
                    <div key={i} className="glass-card" style={{ padding: '24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                            <span style={{ color: 'var(--muted)', fontSize: '14px' }}>{stat.label}</span>
                            <stat.icon size={20} color={stat.color} />
                        </div>
                        <div style={{ fontSize: '28px', fontWeight: 700 }}>{stat.value}</div>
                    </div>
                ))}
            </div>

            {/* Tenant List Table */}
            <section className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid var(--card-border)', background: 'rgba(255,255,255,0.02)' }}>
                            <th style={{ padding: '16px 24px', fontSize: '13px', color: 'var(--muted)', fontWeight: 600 }}>TENANT NAME</th>
                            <th style={{ padding: '16px 24px', fontSize: '13px', color: 'var(--muted)', fontWeight: 600 }}>STATUS</th>
                            <th style={{ padding: '16px 24px', fontSize: '13px', color: 'var(--muted)', fontWeight: 600 }}>USAGE</th>
                            <th style={{ padding: '16px 24px', fontSize: '13px', color: 'var(--muted)', fontWeight: 600 }}>WEBHOOKS</th>
                            <th style={{ padding: '16px 24px', fontSize: '13px', color: 'var(--muted)', fontWeight: 600 }}>CREATED</th>
                            <th style={{ padding: '16px 24px', width: '150px' }}></th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan={6} style={{ padding: '48px', textAlign: 'center', color: 'var(--muted)' }}>
                                    <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 12px' }} />
                                    Loading tenants...
                                </td>
                            </tr>
                        ) : tenants.length === 0 ? (
                            <tr>
                                <td colSpan={6} style={{ padding: '48px', textAlign: 'center', color: 'var(--muted)' }}>
                                    No tenants found. Create your first one to get started.
                                </td>
                            </tr>
                        ) : tenants.map((tenant) => (
                            <tr key={tenant.id} style={{
                                borderBottom: '1px solid var(--card-border)',
                                transition: 'background 0.2s',
                                background: currentTenantId === tenant.id ? 'rgba(59, 130, 246, 0.03)' : 'transparent'
                            }}>
                                <td style={{ padding: '20px 24px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <div style={{
                                            width: '40px',
                                            height: '40px',
                                            borderRadius: '10px',
                                            background: 'rgba(59, 130, 246, 0.1)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            color: 'var(--primary)',
                                            fontWeight: 700,
                                            position: 'relative'
                                        }}>
                                            {tenant.name.charAt(0)}
                                            {currentTenantId === tenant.id && (
                                                <div style={{
                                                    position: 'absolute',
                                                    bottom: '-4px',
                                                    right: '-4px',
                                                    width: '12px',
                                                    height: '12px',
                                                    borderRadius: '50%',
                                                    background: 'var(--success)',
                                                    border: '2px solid #000'
                                                }} />
                                            )}
                                        </div>
                                        <div>
                                            <div style={{
                                                fontSize: '15px',
                                                fontWeight: 600,
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '8px'
                                            }}>
                                                {tenant.name}
                                                {currentTenantId === tenant.id && (
                                                    <span style={{ fontSize: '10px', color: 'var(--success)', background: 'rgba(34,197,94,0.1)', padding: '2px 6px', borderRadius: '4px' }}>ACTIVE</span>
                                                )}
                                            </div>
                                            <div style={{ fontSize: '12px', color: 'var(--muted)' }}>ID: {tenant.id}</div>
                                        </div>
                                    </div>
                                </td>
                                <td style={{ padding: '20px 24px' }}>
                                    <span style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        padding: '4px 10px',
                                        borderRadius: '20px',
                                        fontSize: '11px',
                                        fontWeight: 600,
                                        background: tenant.status === 'ACTIVE' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                                        color: tenant.status === 'ACTIVE' ? 'var(--success)' : 'var(--danger)',
                                        textTransform: 'uppercase'
                                    }}>
                                        {tenant.status === 'ACTIVE' ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                                        {tenant.status}
                                    </span>
                                </td>
                                <td style={{ padding: '20px 24px' }}>
                                    <div style={{ fontSize: '14px' }}>{tenant._count?.waSessions || 0} Total Instances</div>
                                    <div style={{ fontSize: '12px', color: 'var(--muted)' }}>{tenant._count?.messages || 0} Msgs total</div>
                                    {tenant.waSessions && tenant.waSessions.length > 0 && (
                                        <div style={{ marginTop: '10px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                            {tenant.waSessions.map((s: any, i: number) => (
                                                <span key={i} style={{
                                                    fontSize: '11px',
                                                    background: 'rgba(34, 197, 94, 0.1)',
                                                    color: 'var(--success)',
                                                    padding: '4px 8px',
                                                    borderRadius: '6px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '4px',
                                                    fontWeight: 500
                                                }}>
                                                    <CheckCircle2 size={12} /> {s.phone || s.deviceName}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </td>
                                <td style={{ padding: '20px 24px' }}>
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                        {tenant._count?.webhooks || 0} Active
                                    </div>
                                </td>
                                <td style={{ padding: '20px 24px', color: 'var(--muted)', fontSize: '13px' }}>
                                    {new Date(tenant.createdAt).toLocaleDateString()}
                                </td>
                                <td style={{ padding: '20px 24px' }}>
                                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                        <button
                                            onClick={() => handleSwitchTenant(tenant.id)}
                                            className="btn"
                                            style={{
                                                background: 'rgba(59, 130, 246, 0.1)',
                                                color: 'var(--primary)',
                                                fontSize: '12px',
                                                padding: '6px 12px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '6px',
                                                border: 'none',
                                                cursor: 'pointer',
                                                borderRadius: '8px'
                                            }}
                                        >
                                            <LogIn size={14} />
                                            Manage
                                        </button>
                                        <button
                                            onClick={() => toggleStatus(tenant.id, tenant.status)}
                                            title={tenant.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', padding: '6px' }}
                                        >
                                            {tenant.status === 'ACTIVE' ? <XCircle size={18} /> : <CheckCircle2 size={18} />}
                                        </button>
                                        <button
                                            onClick={() => handleDeleteTenant(tenant.id)}
                                            title="Drop Tenant"
                                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)', padding: '6px' }}
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>

            {/* Add Modal */}
            {showAddModal && (
                <div style={{
                    position: 'fixed',
                    top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.8)',
                    backdropFilter: 'blur(8px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000
                }}>
                    <div className="glass-card" style={{ width: '100%', maxWidth: '480px', padding: '32px' }}>
                        <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '8px' }}>Create New Tenant</h2>
                        <p style={{ color: 'var(--muted)', fontSize: '14px', marginBottom: '32px' }}>Setup a new isolated workspace for your client or project.</p>

                        <form onSubmit={handleCreateTenant} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', color: 'var(--muted)', marginBottom: '8px' }}>Organization Name</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Klinik Rhantech"
                                    value={newTenant.name}
                                    onChange={(e) => setNewTenant({ ...newTenant, name: e.target.value })}
                                    style={{
                                        width: '100%',
                                        background: 'rgba(255,255,255,0.03)',
                                        border: '1px solid var(--card-border)',
                                        padding: '12px 16px',
                                        borderRadius: '10px',
                                        color: 'white',
                                        outline: 'none'
                                    }}
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '13px', color: 'var(--muted)', marginBottom: '8px' }}>System Slug (Unique)</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="klinik-rhantech"
                                    value={newTenant.slug}
                                    onChange={(e) => setNewTenant({ ...newTenant, slug: e.target.value })}
                                    style={{
                                        width: '100%',
                                        background: 'rgba(255,255,255,0.03)',
                                        border: '1px solid var(--card-border)',
                                        padding: '12px 16px',
                                        borderRadius: '10px',
                                        color: 'white',
                                        outline: 'none'
                                    }}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                                <button
                                    type="button"
                                    onClick={() => setShowAddModal(false)}
                                    style={{ flex: 1, padding: '12px', borderRadius: '12px', background: 'transparent', border: '1px solid var(--card-border)', color: 'white', cursor: 'pointer' }}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="btn btn-primary"
                                    style={{ flex: 1, padding: '12px', borderRadius: '12px' }}
                                >
                                    {saving ? <RefreshCw size={18} className="animate-spin" /> : <Shield size={18} />}
                                    Create Account
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <style jsx>{`
        .animate-spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
        </div>
    );
}
