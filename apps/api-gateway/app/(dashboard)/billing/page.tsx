'use client';

import React, { useState, useEffect } from 'react';
import {
    CreditCard,
    CheckCircle2,
    Clock,
    Crown,
    Plus,
    Edit2,
    Trash2,
    X,
    Check,
    Layers,
    FileText,
    RefreshCw
} from 'lucide-react';

export default function BillingPage() {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<any>(null);
    const [processingPlanId, setProcessingPlanId] = useState<string | null>(null);

    // Active main tab
    const [mainTab, setMainTab] = useState<'plans' | 'manage_plans' | 'invoices'>('plans');
    const [invoiceTab, setInvoiceTab] = useState<'my' | 'all'>('my');

    // Super Admin Plan Management
    const [plansList, setPlansList] = useState<any[]>([]);
    const [showPlanModal, setShowPlanModal] = useState(false);
    const [editingPlan, setEditingPlan] = useState<any>(null);
    const [planForm, setPlanForm] = useState({
        name: '',
        slug: '',
        price: 50000,
        durationDays: 30,
        quotaPerDay: 1000,
        maxDevices: 1,
        description: '',
        features: '1 Nomor WhatsApp\n1.000 Pesan / Hari\nREST API & Webhook',
        isActive: true
    });
    const [savingPlan, setSavingPlan] = useState(false);

    const loadBillingData = () => {
        fetch('/api/dashboard/billing')
            .then(res => res.json())
            .then(resData => {
                setData(resData);
                setPlansList(resData.plans || []);
                setLoading(false);

                // Dynamically inject Midtrans Snap Script with active client key
                if (typeof window !== 'undefined' && !document.getElementById('midtrans-snap-script')) {
                    const snapScript = resData.isProduction
                        ? 'https://app.midtrans.com/snap/snap.js'
                        : 'https://app.sandbox.midtrans.com/snap/snap.js';
                    const script = document.createElement('script');
                    script.id = 'midtrans-snap-script';
                    script.src = snapScript;
                    script.setAttribute('data-client-key', resData.clientKey || 'Mid-client-evts-akuwPi7AsYI');
                    script.async = true;
                    document.body.appendChild(script);
                }
            })
            .catch(() => setLoading(false));
    };

    const fetchPlans = async () => {
        try {
            const res = await fetch('/api/dashboard/plans');
            if (res.ok) {
                const resData = await res.json();
                const list = Array.isArray(resData) ? resData : (Array.isArray(resData.plans) ? resData.plans : []);
                setPlansList(list);
            }
        } catch (e) {
            console.error('Fetch plans error:', e);
            setPlansList([]);
        }
    };

    useEffect(() => {
        loadBillingData();
    }, []);

    const handleCheckout = async (plan: any) => {
        if (!data?.tenant?.id) return;
        setProcessingPlanId(plan.id);

        try {
            const res = await fetch('/api/v1/billing/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    planId: plan.id,
                    tenantId: data.tenant.id,
                    customerName: data.tenant.name,
                    customerPhone: data.tenant.phone
                })
            });

            const checkoutRes = await res.json();
            setProcessingPlanId(null);

            if (!checkoutRes.success) {
                alert(checkoutRes.error || 'Gagal memproses pembayaran');
                return;
            }

            if (checkoutRes.isFree) {
                alert('Paket gratis berhasil diaktifkan! Anda sekarang dapat membuat API Key dan menautkan nomor WhatsApp.');
                loadBillingData();
                return;
            }

            // 1. Try opening Midtrans Snap Modal
            if (checkoutRes.snapToken && (window as any).snap) {
                (window as any).snap.pay(checkoutRes.snapToken, {
                    onSuccess: () => {
                        alert('Pembayaran berhasil! Paket Anda telah diaktifkan.');
                        loadBillingData();
                    },
                    onPending: () => {
                        alert('Menunggu pembayaran. Silakan selesaikan pembayaran sesuai petunjuk.');
                        loadBillingData();
                    },
                    onError: () => {
                        alert('Pembayaran dibatalkan atau gagal.');
                        loadBillingData();
                    },
                    onClose: () => {
                        loadBillingData();
                    }
                });
            } else if (checkoutRes.redirectUrl) {
                // 2. Direct redirect to Midtrans Hosted Payment Page
                window.location.href = checkoutRes.redirectUrl;
            } else {
                alert(`Invoice berhasil dibuat (${checkoutRes.orderId}). Hubungi admin untuk konfirmasi pembayaran.`);
                loadBillingData();
            }
        } catch (err: any) {
            setProcessingPlanId(null);
            alert(err.message || 'Terjadi kesalahan sistem');
        }
    };

    const handleOpenCreatePlan = () => {
        setEditingPlan(null);
        setPlanForm({
            name: '',
            slug: '',
            price: 50000,
            durationDays: 30,
            quotaPerDay: 1500,
            maxDevices: 1,
            description: '',
            features: '1 Nomor WhatsApp\n1.500 Pesan / Hari\nREST API & Webhook',
            isActive: true
        });
        setShowPlanModal(true);
    };

    const handleOpenEditPlan = (p: any) => {
        setEditingPlan(p);
        setPlanForm({
            name: p.name,
            slug: p.slug,
            price: p.price,
            durationDays: p.durationDays,
            quotaPerDay: p.quotaPerDay,
            maxDevices: p.maxDevices,
            description: p.description || '',
            features: Array.isArray(p.features) ? p.features.join('\n') : (typeof p.features === 'string' ? p.features : ''),
            isActive: p.isActive
        });
        setShowPlanModal(true);
    };

    const syncFeatureText = (text: string, quota: number, devices: number, days: number) => {
        let lines = (text || '').split('\n').map(l => l.trim()).filter(Boolean);
        const qLine = `${Number(quota || 0).toLocaleString('id-ID')} Pesan / Hari`;
        const dLine = devices > 1 ? `${devices} Nomor WhatsApp (Multi-device)` : `${devices} Nomor WhatsApp`;

        let hasQuota = false;
        let hasDevices = false;

        lines = lines.map((line) => {
            if (/pesan\s*\/\s*hari/i.test(line)) {
                hasQuota = true;
                return qLine;
            }
            if (/^\d+\s*nomor\s*whatsapp/i.test(line)) {
                hasDevices = true;
                return dLine;
            }
            if (/masa\s*aktif\s*\d+\s*hari/i.test(line)) return `Masa Aktif ${days} Hari`;
            return line;
        });

        if (!hasDevices) {
            lines.unshift(dLine);
        }
        if (!hasQuota) {
            lines.splice(1, 0, qLine);
        }

        return lines.join('\n');
    };

    const handleSavePlan = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingPlan(true);

        const syncedFeatures = syncFeatureText(
            planForm.features,
            planForm.quotaPerDay,
            planForm.maxDevices,
            planForm.durationDays
        );

        const featuresArray = syncedFeatures
            .split('\n')
            .map(s => s.trim())
            .filter(Boolean);

        const payload = {
            ...planForm,
            features: featuresArray,
            id: editingPlan?.id
        };

        try {
            const method = editingPlan ? 'PUT' : 'POST';
            const res = await fetch('/api/dashboard/plans', {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                setShowPlanModal(false);
                fetchPlans();
                loadBillingData();
            } else {
                const err = await res.json();
                alert(`Gagal: ${err.error || 'Terjadi kesalahan'}`);
            }
        } catch (err) {
            console.error('Save plan error:', err);
            alert('Gagal menyimpan paket');
        } finally {
            setSavingPlan(false);
        }
    };

    const handleDeletePlan = async (id: string, name: string) => {
        if (!confirm(`Hapus paket master "${name}"? Tindakan ini tidak dapat dibatalkan.`)) return;

        try {
            const res = await fetch(`/api/dashboard/plans?id=${id}`, {
                method: 'DELETE'
            });
            if (res.ok) {
                fetchPlans();
                loadBillingData();
            } else {
                const err = await res.json();
                alert(`Gagal: ${err.error || 'Terjadi kesalahan'}`);
            }
        } catch (err) {
            console.error('Delete plan error:', err);
            alert('Gagal menghapus paket');
        }
    };

    if (loading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', color: 'var(--muted-light)' }}>
                <p>Memuat data paket & langganan...</p>
            </div>
        );
    }

    const sub = data?.activeSubscription;
    const isSubActive = sub && new Date(sub.endDate) > new Date();
    const isSuperAdmin = data?.isSuperAdmin;
    const safePlansList = Array.isArray(plansList) ? plansList : [];

    return (
        <div style={{ paddingBottom: '60px', color: 'var(--foreground)' }}>
            {/* Header */}
            <header style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <CreditCard size={18} color="#3b82f6" />
                    <h1 style={{ fontSize: '22px', fontWeight: 700, margin: 0, letterSpacing: '-0.02em' }}>
                        Paket & Langganan SaaS
                    </h1>
                </div>
                <p style={{ color: 'var(--muted-light)', fontSize: '13px', margin: 0 }}>
                    Tingkatkan kuota pesan WhatsApp harian dan tambah slot nomor untuk integrasi aplikasi.
                </p>
            </header>

            {/* Super Admin Notice Banner */}
            {isSuperAdmin && (
                <div style={{
                    background: 'var(--pastel-yellow)',
                    border: '2px solid var(--card-border)',
                    borderRadius: '14px',
                    boxShadow: 'var(--shadow-card)',
                    padding: '12px 16px',
                    marginBottom: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px'
                }}>
                    <Crown size={20} color="var(--foreground)" style={{ flexShrink: 0 }} />
                    <div style={{ fontSize: '12px', color: 'var(--foreground)', fontWeight: 600 }}>
                        <span style={{ fontWeight: 900 }}>HAK AKSES SUPER ADMIN:</span> Anda dapat mengelola daftar paket master, mengubah harga/kuota, dan memantau seluruh transaksi Midtrans penyewa platform.
                    </div>
                </div>
            )}

            {/* Current Active Plan Status */}
            <div style={{
                background: 'var(--card)',
                border: '2px solid var(--card-border)',
                borderRadius: '16px',
                boxShadow: 'var(--shadow-purple)',
                padding: '20px 22px',
                marginBottom: '24px'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{
                                padding: '3px 10px',
                                borderRadius: '9999px',
                                border: '1.5px solid var(--card-border)',
                                background: isSubActive ? 'var(--pastel-mint)' : (isSuperAdmin ? 'var(--pastel-purple)' : 'var(--pastel-pink)'),
                                color: 'var(--foreground)',
                                fontSize: '10px',
                                fontWeight: 900
                            }}>
                                {isSubActive ? 'LANGGANAN AKTIF' : (isSuperAdmin ? 'SUPER ADMIN VIP' : 'BELUM BERLANGGANAN')}
                            </span>
                            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 900 }}>
                                {data?.tenant?.name ? `${data.tenant.name} — ` : ''}
                                {isSubActive ? (sub?.plan?.name || 'Paket Aktif') : (isSuperAdmin ? 'Mode Super Admin' : 'Tidak Ada Paket Aktif')}
                            </h2>
                        </div>
                        <p style={{ color: 'var(--muted-light)', fontSize: '12px', margin: '6px 0 0 0', fontWeight: 500 }}>
                            {isSubActive
                                ? `Masa aktif s/d: ${new Date(sub.endDate).toLocaleDateString('id-ID', { dateStyle: 'full' })}`
                                : (isSuperAdmin
                                    ? 'Workspace ini belum berlangganan paket. Sebagai Super Admin Anda tetap memiliki akses penuh.'
                                    : 'Pilih paket di bawah untuk mengaktifkan kuota pesan, slot nomor WhatsApp, dan API.')}
                        </p>
                    </div>

                    <div style={{ display: 'flex', gap: '12px' }}>
                        <div style={{ background: 'var(--pastel-blue)', padding: '10px 14px', borderRadius: '12px', border: '2px solid var(--card-border)', boxShadow: 'var(--shadow-sm)' }}>
                            <div style={{ fontSize: '10px', color: 'var(--foreground)', fontWeight: 800 }}>KUOTA / HARI</div>
                            <div style={{ fontSize: '16px', fontWeight: 900, color: 'var(--foreground)', marginTop: '2px' }}>
                                {isSubActive ? `${(data?.tenant?.quotaPerDay || 0).toLocaleString('id-ID')} Pesan` : (isSuperAdmin ? 'Unlimited (Admin)' : '0 Pesan')}
                            </div>
                        </div>

                        <div style={{ background: 'var(--pastel-purple)', padding: '10px 14px', borderRadius: '12px', border: '2px solid var(--card-border)', boxShadow: 'var(--shadow-sm)' }}>
                            <div style={{ fontSize: '10px', color: 'var(--foreground)', fontWeight: 800 }}>SLOT PERANGKAT</div>
                            <div style={{ fontSize: '16px', fontWeight: 900, color: 'var(--foreground)', marginTop: '2px' }}>
                                {isSubActive ? `${data?.tenant?.maxDevices || 0} Device` : (isSuperAdmin ? 'Unlimited (Admin)' : '0 Device')}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div style={{
                display: 'flex',
                gap: '10px',
                borderBottom: '2px dashed var(--border-subtle)',
                paddingBottom: '14px',
                marginBottom: '26px',
                overflowX: 'auto'
            }}>
                <button
                    onClick={() => { setMainTab('plans'); loadBillingData(); }}
                    style={{
                        padding: '8px 16px',
                        borderRadius: '9999px',
                        border: '2px solid var(--card-border)',
                        boxShadow: 'var(--shadow-sm)',
                        background: mainTab === 'plans' ? 'var(--primary)' : 'var(--card)',
                        color: mainTab === 'plans' ? '#fff' : 'var(--foreground)',
                        fontSize: '12px',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        whiteSpace: 'nowrap'
                    }}
                >
                    <CreditCard size={14} />
                    Pilihan Paket Langganan
                </button>

                {isSuperAdmin && (
                    <button
                        onClick={() => { setMainTab('manage_plans'); fetchPlans(); }}
                        style={{
                            padding: '8px 16px',
                            borderRadius: '9999px',
                            border: '2px solid var(--card-border)',
                            boxShadow: 'var(--shadow-sm)',
                            background: mainTab === 'manage_plans' ? 'var(--primary)' : 'var(--card)',
                            color: mainTab === 'manage_plans' ? '#fff' : 'var(--foreground)',
                            fontSize: '12px',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            whiteSpace: 'nowrap'
                        }}
                    >
                        <Layers size={14} />
                        Kelola Master Paket (Super Admin)
                    </button>
                )}

                <button
                    onClick={() => setMainTab('invoices')}
                    style={{
                        padding: '8px 16px',
                        borderRadius: '9999px',
                        border: '2px solid var(--card-border)',
                        boxShadow: 'var(--shadow-sm)',
                        background: mainTab === 'invoices' ? 'var(--primary)' : 'var(--card)',
                        color: mainTab === 'invoices' ? '#fff' : 'var(--foreground)',
                        fontSize: '12px',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        whiteSpace: 'nowrap'
                    }}
                >
                    <FileText size={14} />
                    Riwayat Tagihan Midtrans
                </button>
            </div>

            {/* TAB 1: Pilihan Paket (User Checkout) */}
            {mainTab === 'plans' && (
                <div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '24px', paddingTop: '10px' }}>
                        {safePlansList.filter(p => p.isActive).map((plan: any) => {
                            const isProcessing = processingPlanId === plan.id;
                            const isCurrent = sub?.plan?.id === plan.id && isSubActive;
                            const isPro = plan.slug === 'pro';
                            const isFree = plan.price === 0;

                            return (
                                <div
                                    key={plan.id}
                                    style={{
                                        background: 'var(--card)',
                                        border: '2.5px solid var(--card-border)',
                                        borderRadius: '18px',
                                        boxShadow: isPro ? 'var(--shadow-purple)' : 'var(--shadow-card)',
                                        padding: '30px 22px 22px 22px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        position: 'relative'
                                    }}
                                >
                                    {isPro ? (
                                        <div style={{
                                            position: 'absolute',
                                            top: '-14px',
                                            left: '50%',
                                            transform: 'translateX(-50%)',
                                            background: '#7c3aed',
                                            color: '#fff',
                                            border: '2px solid var(--card-border)',
                                            boxShadow: 'var(--shadow-sm)',
                                            fontSize: '10px',
                                            fontWeight: 900,
                                            padding: '3px 14px',
                                            borderRadius: '9999px',
                                            whiteSpace: 'nowrap'
                                        }}>
                                            ★ PALING POPULER ★
                                        </div>
                                    ) : (
                                        <div style={{
                                            position: 'absolute',
                                            top: '-13px',
                                            left: '50%',
                                            transform: 'translateX(-50%)',
                                            background: 'var(--card)',
                                            color: 'var(--foreground)',
                                            border: '2px solid var(--card-border)',
                                            fontSize: '10px',
                                            fontWeight: 800,
                                            padding: '2px 12px',
                                            borderRadius: '9999px',
                                            whiteSpace: 'nowrap'
                                        }}>
                                            {isFree ? 'Uji coba gratis!' : 'Skala bisnis'}
                                        </div>
                                    )}

                                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                                        <span style={{
                                            padding: '5px 16px',
                                            borderRadius: '9999px',
                                            background: isFree ? 'var(--pastel-purple)' : (isPro ? 'var(--card)' : '#111827'),
                                            color: isFree || isPro ? 'var(--foreground)' : '#ffffff',
                                            border: '2px solid var(--card-border)',
                                            fontSize: '13px',
                                            fontWeight: 900,
                                            textTransform: 'uppercase'
                                        }}>
                                            {plan.name}
                                        </span>
                                        {isFree && (
                                            <span style={{
                                                background: 'var(--pastel-mint)',
                                                border: '1.5px solid var(--card-border)',
                                                color: 'var(--foreground)',
                                                fontSize: '9px',
                                                fontWeight: 900,
                                                padding: '2px 7px',
                                                borderRadius: '6px',
                                                transform: 'rotate(-8deg)'
                                            }}>
                                                GRATIS
                                            </span>
                                        )}
                                    </div>

                                    <div style={{
                                        border: '2px solid var(--card-border)',
                                        borderRadius: '14px',
                                        boxShadow: 'var(--shadow-sm)',
                                        padding: '10px 14px',
                                        textAlign: 'center',
                                        marginBottom: '12px',
                                        background: 'var(--surface-inset)'
                                    }}>
                                        <span style={{ fontSize: '24px', fontWeight: 900, color: 'var(--foreground)' }}>
                                            Rp {plan.price.toLocaleString('id-ID')}
                                        </span>
                                        <span style={{ color: 'var(--muted)', fontSize: '12px', fontWeight: 700, marginLeft: '5px' }}>/ {plan.durationDays} hr</span>
                                    </div>

                                    <p style={{ color: 'var(--muted-light)', fontSize: '12px', minHeight: '32px', margin: '0 0 14px 0', textAlign: 'center', fontWeight: 500 }}>
                                        {plan.description || 'Paket langganan WhatsApp gateway & blast otomatis.'}
                                    </p>

                                    <div style={{ flex: 1, borderTop: '2px dashed var(--border-subtle)', paddingTop: '14px', marginBottom: '18px' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--foreground)', fontWeight: 700 }}>
                                                <CheckCircle2 size={15} color="var(--accent-emerald)" style={{ flexShrink: 0 }} />
                                                <span>{plan.maxDevices || 1} Nomor WhatsApp{(plan.maxDevices || 1) > 1 ? ' (Multi-device)' : ''}</span>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--foreground)', fontWeight: 700 }}>
                                                <CheckCircle2 size={15} color="var(--accent-emerald)" style={{ flexShrink: 0 }} />
                                                <span>{(plan.quotaPerDay || 0).toLocaleString('id-ID')} Pesan / Hari</span>
                                            </div>
                                            {(plan.features || [])
                                                .filter((feat: string) => !/pesan\s*\/\s*hari/i.test(feat) && !/^\d+\s*nomor\s*whatsapp/i.test(feat))
                                                .map((feat: string, idx: number) => (
                                                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--foreground)', fontWeight: 600 }}>
                                                        <CheckCircle2 size={15} color="var(--accent-emerald)" style={{ flexShrink: 0 }} />
                                                        <span>{feat}</span>
                                                    </div>
                                                ))}
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => handleCheckout(plan)}
                                        disabled={isProcessing}
                                        className="btn"
                                        style={{
                                            width: '100%',
                                            padding: '11px',
                                            borderRadius: '9999px',
                                            background: isCurrent ? 'var(--pastel-mint)' : (isPro ? '#7c3aed' : (isFree ? 'var(--card)' : '#111827')),
                                            color: isCurrent || (isFree && !isPro) ? 'var(--foreground)' : '#ffffff',
                                            border: '2px solid var(--card-border)',
                                            boxShadow: 'var(--shadow-btn)',
                                            fontWeight: 800,
                                            fontSize: '13px',
                                            cursor: isProcessing ? 'not-allowed' : 'pointer'
                                        }}
                                    >
                                        {isProcessing
                                            ? (isFree ? 'Mengaktifkan Paket...' : 'Menghubungkan Midtrans...')
                                            : (isCurrent
                                                ? 'Paket Aktif Saat Ini ✓'
                                                : (isFree ? 'Mulai Gratis →' : 'Pilih & Bayar Paket →'))}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* TAB 2: Kelola Master Paket (Super Admin) */}
            {mainTab === 'manage_plans' && isSuperAdmin && (
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                        <div>
                            <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>Daftar Master Paket Langganan</h3>
                            <p style={{ color: 'var(--muted-light)', fontSize: '12px', margin: '2px 0 0 0' }}>
                                Ubah harga, nama, kuota pesan harian, dan slot nomor WhatsApp untuk pembeli baru.
                            </p>
                        </div>
                        <button
                            onClick={handleOpenCreatePlan}
                            style={{
                                background: 'var(--primary)',
                                color: 'white',
                                border: 'none',
                                padding: '8px 14px',
                                borderRadius: '6px',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}
                        >
                            <Plus size={14} />
                            Tambah Paket Baru
                        </button>
                    </div>

                    <div style={{ background: 'var(--card)', border: '2px solid var(--card-border)', borderRadius: '16px', boxShadow: 'var(--shadow-card)', overflow: 'hidden' }}>
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '700px', fontSize: '12px' }}>
                                <thead>
                                    <tr style={{ background: 'var(--surface-inset)', borderBottom: '1px solid var(--card-border)', color: 'var(--muted-light)' }}>
                                        <th style={{ padding: '10px 14px' }}>NAMA PAKET</th>
                                        <th style={{ padding: '10px 14px' }}>SLUG</th>
                                        <th style={{ padding: '10px 14px' }}>HARGA</th>
                                        <th style={{ padding: '10px 14px' }}>DURASI</th>
                                        <th style={{ padding: '10px 14px' }}>KUOTA / HARI</th>
                                        <th style={{ padding: '10px 14px' }}>SLOT DEVICE</th>
                                        <th style={{ padding: '10px 14px' }}>STATUS</th>
                                        <th style={{ padding: '10px 14px', textAlign: 'right' }}>AKSI</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {safePlansList.map((p) => (
                                        <tr key={p.id} style={{ borderBottom: '1px solid var(--card-border)' }}>
                                            <td style={{ padding: '12px 14px', fontWeight: 600 }}>{p.name}</td>
                                            <td style={{ padding: '12px 14px', color: 'var(--muted-light)', fontFamily: 'monospace' }}>{p.slug}</td>
                                            <td style={{ padding: '12px 14px', fontWeight: 600, color: 'var(--accent-cyan)' }}>
                                                Rp {p.price.toLocaleString('id-ID')}
                                            </td>
                                            <td style={{ padding: '12px 14px' }}>{p.durationDays} hari</td>
                                            <td style={{ padding: '12px 14px' }}>{p.quotaPerDay?.toLocaleString('id-ID')}</td>
                                            <td style={{ padding: '12px 14px' }}>{p.maxDevices} Device</td>
                                            <td style={{ padding: '12px 14px' }}>
                                                <span style={{
                                                    padding: '2px 6px',
                                                    borderRadius: '4px',
                                                    fontSize: '10px',
                                                    fontWeight: 600,
                                                    background: p.isActive ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                                                    color: p.isActive ? '#4ade80' : '#f87171'
                                                }}>
                                                    {p.isActive ? 'AKTIF' : 'NONAKTIF'}
                                                </span>
                                            </td>
                                            <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                                                <div style={{ display: 'inline-flex', gap: '6px' }}>
                                                    <button
                                                        onClick={() => handleOpenEditPlan(p)}
                                                        title="Edit Paket"
                                                        style={{
                                                            background: 'var(--btn-secondary-bg)',
                                                            border: '1px solid var(--btn-secondary-border)',
                                                            color: 'var(--text-secondary)',
                                                            padding: '5px 8px',
                                                            borderRadius: '4px',
                                                            cursor: 'pointer'
                                                        }}
                                                    >
                                                        <Edit2 size={12} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeletePlan(p.id, p.name)}
                                                        title="Hapus Paket"
                                                        style={{
                                                            background: 'var(--btn-secondary-bg)',
                                                            border: '1px solid var(--btn-secondary-border)',
                                                            color: '#ef4444',
                                                            padding: '5px 8px',
                                                            borderRadius: '4px',
                                                            cursor: 'pointer'
                                                        }}
                                                    >
                                                        <Trash2 size={12} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 3: Riwayat Tagihan (Midtrans) */}
            {mainTab === 'invoices' && (
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                        <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>Daftar Tagihan Pembelian (Midtrans)</h3>
                        {isSuperAdmin && (
                            <div style={{ display: 'flex', gap: '4px', background: 'var(--surface-inset)', padding: '3px', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
                                <button
                                    onClick={() => setInvoiceTab('my')}
                                    style={{
                                        padding: '5px 12px',
                                        borderRadius: '4px',
                                        border: 'none',
                                        fontSize: '11px',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        background: invoiceTab === 'my' ? 'var(--primary)' : 'transparent',
                                        color: invoiceTab === 'my' ? '#fff' : 'var(--muted-light)'
                                    }}
                                >
                                    Tagihan Saya
                                </button>
                                <button
                                    onClick={() => setInvoiceTab('all')}
                                    style={{
                                        padding: '5px 12px',
                                        borderRadius: '4px',
                                        border: 'none',
                                        fontSize: '11px',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        background: invoiceTab === 'all' ? 'var(--primary)' : 'transparent',
                                        color: invoiceTab === 'all' ? '#fff' : 'var(--muted-light)'
                                    }}
                                >
                                    Semua Tagihan Penyewa ({data?.allInvoices?.length || 0})
                                </button>
                            </div>
                        )}
                    </div>

                    <div style={{ background: 'var(--card)', border: '2px solid var(--card-border)', borderRadius: '16px', boxShadow: 'var(--shadow-card)', overflow: 'hidden' }}>
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '700px', fontSize: '12px' }}>
                                <thead>
                                    <tr style={{ background: 'var(--surface-inset)', borderBottom: '1px solid var(--card-border)', color: 'var(--muted-light)' }}>
                                        <th style={{ padding: '10px 14px' }}>No. Invoice (Order ID)</th>
                                        {invoiceTab === 'all' && isSuperAdmin && <th style={{ padding: '10px 14px' }}>Penyewa / Tenant</th>}
                                        <th style={{ padding: '10px 14px' }}>Paket</th>
                                        <th style={{ padding: '10px 14px' }}>Nominal</th>
                                        <th style={{ padding: '10px 14px' }}>Status</th>
                                        <th style={{ padding: '10px 14px' }}>Tanggal</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(() => {
                                        const list = invoiceTab === 'all' && isSuperAdmin ? data?.allInvoices : data?.invoices;
                                        if (!list || list.length === 0) {
                                            return (
                                                <tr>
                                                    <td colSpan={invoiceTab === 'all' ? 6 : 5} style={{ padding: '32px', textAlign: 'center', color: '#64748b' }}>
                                                        Belum ada riwayat tagihan.
                                                    </td>
                                                </tr>
                                            );
                                        }
                                        return list.map((inv: any) => (
                                            <tr key={inv.id} style={{ borderBottom: '1px solid var(--card-border)' }}>
                                                <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontWeight: 600, color: 'var(--accent-cyan)' }}>
                                                    {inv.orderId}
                                                </td>
                                                {invoiceTab === 'all' && isSuperAdmin && (
                                                    <td style={{ padding: '12px 14px' }}>
                                                        <div style={{ fontWeight: 600 }}>{inv.tenant?.name || '-'}</div>
                                                        <div style={{ fontSize: '11px', color: 'var(--muted-light)' }}>{inv.tenant?.phone || '-'}</div>
                                                    </td>
                                                )}
                                                <td style={{ padding: '12px 14px', fontWeight: 600 }}>{inv.plan?.name}</td>
                                                <td style={{ padding: '12px 14px' }}>Rp {inv.amount?.toLocaleString('id-ID')}</td>
                                                <td style={{ padding: '12px 14px' }}>
                                                    <span style={{
                                                        padding: '2px 6px',
                                                        borderRadius: '4px',
                                                        fontSize: '10px',
                                                        fontWeight: 700,
                                                        background: inv.status === 'PAID' ? 'rgba(34, 197, 94, 0.15)' : 'rgba(234, 179, 8, 0.15)',
                                                        color: inv.status === 'PAID' ? '#4ade80' : '#facc15'
                                                    }}>
                                                        {inv.status}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '12px 14px', color: 'var(--muted-light)' }}>
                                                    {new Date(inv.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                                                </td>
                                            </tr>
                                        ));
                                    })()}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Tambah / Edit Paket Master (Super Admin) */}
            {showPlanModal && (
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
                        border: '2.5px solid var(--card-border)',
                        borderRadius: '18px',
                        boxShadow: 'var(--shadow-purple)',
                        width: '100%',
                        maxWidth: '480px',
                        maxHeight: '90vh',
                        overflowY: 'auto',
                        padding: '24px'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                            <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>
                                {editingPlan ? 'Edit Master Paket' : 'Tambah Paket Baru'}
                            </h2>
                            <button
                                onClick={() => setShowPlanModal(false)}
                                style={{ background: 'none', border: 'none', color: 'var(--muted-light)', cursor: 'pointer' }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSavePlan} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--muted-light)', marginBottom: '4px' }}>Nama Paket</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Contoh: Pro"
                                        value={planForm.name}
                                        onChange={(e) => {
                                            const name = e.target.value;
                                            const slug = name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
                                            setPlanForm({ ...planForm, name, slug: editingPlan ? planForm.slug : slug });
                                        }}
                                        style={{
                                            width: '100%',
                                            background: 'var(--surface-inset)',
                                            border: '1px solid var(--card-border)',
                                            padding: '8px 10px',
                                            borderRadius: '6px',
                                            color: 'var(--foreground)',
                                            fontSize: '12px',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--muted-light)', marginBottom: '4px' }}>Slug (Unik)</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="pro"
                                        value={planForm.slug}
                                        onChange={(e) => setPlanForm({ ...planForm, slug: e.target.value })}
                                        style={{
                                            width: '100%',
                                            background: 'var(--surface-inset)',
                                            border: '1px solid var(--card-border)',
                                            padding: '8px 10px',
                                            borderRadius: '6px',
                                            color: 'var(--foreground)',
                                            fontSize: '12px',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--muted-light)', marginBottom: '4px' }}>Harga (Rp)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={planForm.price}
                                        onChange={(e) => setPlanForm({ ...planForm, price: Number(e.target.value) })}
                                        style={{
                                            width: '100%',
                                            background: 'var(--surface-inset)',
                                            border: '1px solid var(--card-border)',
                                            padding: '8px 10px',
                                            borderRadius: '6px',
                                            color: 'var(--foreground)',
                                            fontSize: '12px',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--muted-light)', marginBottom: '4px' }}>Durasi (Hari)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={planForm.durationDays}
                                        onChange={(e) => {
                                            const days = Number(e.target.value);
                                            setPlanForm({
                                                ...planForm,
                                                durationDays: days,
                                                features: syncFeatureText(planForm.features, planForm.quotaPerDay, planForm.maxDevices, days)
                                            });
                                        }}
                                        style={{
                                            width: '100%',
                                            background: 'var(--surface-inset)',
                                            border: '1px solid var(--card-border)',
                                            padding: '8px 10px',
                                            borderRadius: '6px',
                                            color: 'var(--foreground)',
                                            fontSize: '12px',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--muted-light)', marginBottom: '4px' }}>Kuota Pesan / Hari</label>
                                    <input
                                        type="number"
                                        min="1"
                                        step="any"
                                        value={planForm.quotaPerDay}
                                        onChange={(e) => {
                                            const q = Number(e.target.value);
                                            setPlanForm({
                                                ...planForm,
                                                quotaPerDay: q,
                                                features: syncFeatureText(planForm.features, q, planForm.maxDevices, planForm.durationDays)
                                            });
                                        }}
                                        style={{
                                            width: '100%',
                                            background: 'var(--surface-inset)',
                                            border: '1px solid var(--card-border)',
                                            padding: '8px 10px',
                                            borderRadius: '6px',
                                            color: 'var(--foreground)',
                                            fontSize: '12px',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--muted-light)', marginBottom: '4px' }}>Slot Max Device</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="50"
                                        step="1"
                                        value={planForm.maxDevices}
                                        onChange={(e) => {
                                            const d = Number(e.target.value);
                                            setPlanForm({
                                                ...planForm,
                                                maxDevices: d,
                                                features: syncFeatureText(planForm.features, planForm.quotaPerDay, d, planForm.durationDays)
                                            });
                                        }}
                                        style={{
                                            width: '100%',
                                            background: 'var(--surface-inset)',
                                            border: '1px solid var(--card-border)',
                                            padding: '8px 10px',
                                            borderRadius: '6px',
                                            color: 'var(--foreground)',
                                            fontSize: '12px',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '11px', color: 'var(--muted-light)', marginBottom: '4px' }}>Deskripsi Singkat</label>
                                <input
                                    type="text"
                                    placeholder="Contoh: Cocok untuk bisnis berkembang dengan volume tinggi"
                                    value={planForm.description}
                                    onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
                                    style={{
                                        width: '100%',
                                        background: 'var(--surface-inset)',
                                        border: '1px solid var(--card-border)',
                                        padding: '8px 10px',
                                        borderRadius: '6px',
                                        color: 'var(--foreground)',
                                        fontSize: '12px',
                                        boxSizing: 'border-box'
                                    }}
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '11px', color: 'var(--muted-light)', marginBottom: '4px' }}>
                                    Daftar Fitur (Satu baris per fitur)
                                </label>
                                <textarea
                                    rows={4}
                                    placeholder="1 Nomor WhatsApp&#10;5.000 Pesan / Hari&#10;REST API & Webhook"
                                    value={planForm.features}
                                    onChange={(e) => setPlanForm({ ...planForm, features: e.target.value })}
                                    style={{
                                        width: '100%',
                                        background: 'var(--surface-inset)',
                                        border: '1px solid var(--card-border)',
                                        padding: '8px 10px',
                                        borderRadius: '6px',
                                        color: 'var(--foreground)',
                                        fontSize: '12px',
                                        boxSizing: 'border-box',
                                        resize: 'vertical'
                                    }}
                                />
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '4px 0' }}>
                                <input
                                    type="checkbox"
                                    id="planActive"
                                    checked={planForm.isActive}
                                    onChange={(e) => setPlanForm({ ...planForm, isActive: e.target.checked })}
                                    style={{ cursor: 'pointer' }}
                                />
                                <label htmlFor="planActive" style={{ fontSize: '12px', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                                    Paket Aktif & Tampil untuk Pembeli
                                </label>
                            </div>

                            <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                                <button
                                    type="button"
                                    onClick={() => setShowPlanModal(false)}
                                    style={{
                                        flex: 1,
                                        padding: '9px',
                                        borderRadius: '6px',
                                        background: 'var(--btn-secondary-bg)',
                                        border: 'none',
                                        color: 'var(--btn-secondary-text)',
                                        cursor: 'pointer',
                                        fontSize: '12px'
                                    }}
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingPlan}
                                    style={{
                                        flex: 1,
                                        padding: '9px',
                                        borderRadius: '6px',
                                        background: 'var(--primary)',
                                        border: 'none',
                                        color: 'white',
                                        cursor: 'pointer',
                                        fontSize: '12px',
                                        fontWeight: 600
                                    }}
                                >
                                    {savingPlan ? 'Menyimpan...' : 'Simpan Paket'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}