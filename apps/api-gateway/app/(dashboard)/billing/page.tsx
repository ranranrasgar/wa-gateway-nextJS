'use client';

import React, { useState, useEffect } from 'react';
import { CreditCard, CheckCircle2, Zap, AlertCircle, Clock, ShieldCheck, Sparkles } from 'lucide-react';

export default function BillingPage() {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<any>(null);
    const [processingPlanId, setProcessingPlanId] = useState<string | null>(null);

    const loadBillingData = () => {
        fetch('/api/dashboard/billing')
            .then(res => res.json())
            .then(resData => {
                setData(resData);
                setLoading(false);
            })
            .catch(() => setLoading(false));
    };

    useEffect(() => {
        loadBillingData();

        // Load Midtrans Snap JS
        const snapScript = 'https://app.midtrans.com/snap/snap.js';
        const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || 'Mid-client-sample';
        const script = document.createElement('script');
        script.src = snapScript;
        script.setAttribute('data-client-key', clientKey);
        script.async = true;
        document.body.appendChild(script);

        return () => {
            if (document.body.contains(script)) {
                document.body.removeChild(script);
            }
        };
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

            if (checkoutRes.snapToken && (window as any).snap) {
                (window as any).snap.pay(checkoutRes.snapToken, {
                    onSuccess: () => {
                        alert('Pembayaran berhasil! Paket Anda sedang diaktifkan.');
                        loadBillingData();
                    },
                    onPending: () => {
                        alert('Menunggu pembayaran. Silakan selesaikan pembayaran sesuai petunjuk.');
                        loadBillingData();
                    },
                    onError: () => {
                        alert('Pembayaran gagal atau dibatalkan.');
                        loadBillingData();
                    },
                    onClose: () => {
                        loadBillingData();
                    }
                });
            } else if (checkoutRes.redirectUrl) {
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

    if (loading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', color: '#94a3b8' }}>
                <p>Memuat data paket & langganan...</p>
            </div>
        );
    }

    const sub = data?.activeSubscription;
    const isSubActive = sub && new Date(sub.endDate) > new Date();

    return (
        <div style={{ paddingBottom: '80px', color: '#f1f5f9' }}>
            {/* Header */}
            <div style={{ marginBottom: '32px' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', borderRadius: '20px', background: 'rgba(59, 130, 246, 0.1)', color: '#60a5fa', fontSize: '13px', fontWeight: 600, marginBottom: '12px' }}>
                    <CreditCard size={16} />
                    <span>Paket & Langganan SaaS</span>
                </div>
                <h1 style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.8px', margin: 0 }}>
                    Kelola Paket Langganan WA Blast
                </h1>
                <p style={{ color: '#94a3b8', fontSize: '14px', marginTop: '6px' }}>
                    Tingkatkan kuota pesan harian dan hubungkan lebih banyak nomor WhatsApp untuk kebutuhan bisnis Anda.
                </p>
            </div>

            {/* Current Subscription Card */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.8), rgba(15, 23, 42, 0.9))',
                border: isSubActive ? '1px solid rgba(59, 130, 246, 0.4)' : '1px solid #334155',
                borderRadius: '16px',
                padding: '24px',
                marginBottom: '36px',
                boxShadow: isSubActive ? '0 10px 25px -5px rgba(59, 130, 246, 0.1)' : 'none'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{
                                padding: '4px 10px',
                                borderRadius: '8px',
                                background: isSubActive ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                                color: isSubActive ? '#34d399' : '#f87171',
                                fontSize: '12px',
                                fontWeight: 700
                            }}>
                                {isSubActive ? 'PAKET AKTIF' : 'BELUM BERLANGGANAN'}
                            </span>
                            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800 }}>
                                {sub?.plan?.name || 'Paket Percobaan / Gratis'}
                            </h2>
                        </div>
                        <p style={{ color: '#94a3b8', fontSize: '13px', marginTop: '6px' }}>
                            {isSubActive
                                ? `Aktif sampai: ${new Date(sub.endDate).toLocaleDateString('id-ID', { dateStyle: 'long' })}`
                                : 'Langganan Anda belum aktif atau telah kedaluwarsa. Silakan pilih paket di bawah untuk mengaktifkan.'}
                        </p>
                    </div>

                    <div style={{ display: 'flex', gap: '20px' }}>
                        <div style={{ background: '#0f172a', padding: '12px 18px', borderRadius: '12px', border: '1px solid #1e293b' }}>
                            <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>KUOTA PESAN / HARI</span>
                            <div style={{ fontSize: '18px', fontWeight: 800, color: '#38bdf8', marginTop: '2px' }}>
                                {data?.tenant?.quotaPerDay?.toLocaleString('id-ID')} Pesan
                            </div>
                        </div>

                        <div style={{ background: '#0f172a', padding: '12px 18px', borderRadius: '12px', border: '1px solid #1e293b' }}>
                            <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>SLOT NOMOR WA</span>
                            <div style={{ fontSize: '18px', fontWeight: 800, color: '#a78bfa', marginTop: '2px' }}>
                                {data?.tenant?.maxDevices || 1} Perangkat
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Plans Grid */}
            <div style={{ marginBottom: '40px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px' }}>Pilihan Paket Langganan</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '20px' }}>
                    {data?.plans?.map((plan: any) => {
                        const isProcessing = processingPlanId === plan.id;
                        const isCurrent = sub?.plan?.id === plan.id && isSubActive;

                        return (
                            <div key={plan.id} style={{
                                background: '#1e293b',
                                border: plan.slug === 'pro' ? '2px solid #3b82f6' : '1px solid #334155',
                                borderRadius: '18px',
                                padding: '28px',
                                display: 'flex',
                                flexDirection: 'column',
                                position: 'relative'
                            }}>
                                {plan.slug === 'pro' && (
                                    <div style={{
                                        position: 'absolute',
                                        top: '-12px',
                                        right: '24px',
                                        background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                                        color: '#fff',
                                        fontSize: '11px',
                                        fontWeight: 800,
                                        padding: '3px 12px',
                                        borderRadius: '20px',
                                        letterSpacing: '0.5px'
                                    }}>
                                        POPULER
                                    </div>
                                )}

                                <h4 style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}>{plan.name}</h4>
                                <p style={{ color: '#94a3b8', fontSize: '13px', minHeight: '38px', marginTop: '6px' }}>{plan.description}</p>

                                <div style={{ margin: '20px 0 24px 0' }}>
                                    <span style={{ fontSize: '30px', fontWeight: 800, color: '#f8fafc' }}>
                                        Rp {plan.price.toLocaleString('id-ID')}
                                    </span>
                                    <span style={{ color: '#64748b', fontSize: '13px', marginLeft: '6px' }}>/ {plan.durationDays} hari</span>
                                </div>

                                <div style={{ flex: 1, borderTop: '1px solid #334155', paddingTop: '18px', marginBottom: '24px' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        {(plan.features || []).map((feat: string, idx: number) => (
                                            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#cbd5e1' }}>
                                                <CheckCircle2 size={16} style={{ color: '#10b981', flexShrink: 0 }} />
                                                <span>{feat}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <button
                                    onClick={() => handleCheckout(plan)}
                                    disabled={isProcessing}
                                    style={{
                                        width: '100%',
                                        padding: '12px',
                                        borderRadius: '12px',
                                        background: isCurrent ? 'rgba(59, 130, 246, 0.2)' : 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                                        color: isCurrent ? '#60a5fa' : '#fff',
                                        border: isCurrent ? '1px solid #3b82f6' : 'none',
                                        fontWeight: 700,
                                        fontSize: '14px',
                                        cursor: isProcessing ? 'not-allowed' : 'pointer',
                                        transition: 'all 0.2s',
                                        opacity: isProcessing ? 0.7 : 1
                                    }}
                                >
                                    {isProcessing ? 'Memproses...' : (isCurrent ? 'Perpanjang Paket Ini' : 'Pilih & Bayar Paket')}
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Invoices History Table */}
            <div>
                <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px' }}>Riwayat Tagihan Pembelian (Midtrans)</h3>
                <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '16px', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                        <thead>
                            <tr style={{ background: '#0f172a', borderBottom: '1px solid #334155', color: '#94a3b8' }}>
                                <th style={{ padding: '14px 20px' }}>No. Invoice (Order ID)</th>
                                <th style={{ padding: '14px 20px' }}>Paket</th>
                                <th style={{ padding: '14px 20px' }}>Jumlah</th>
                                <th style={{ padding: '14px 20px' }}>Metode</th>
                                <th style={{ padding: '14px 20px' }}>Status</th>
                                <th style={{ padding: '14px 20px' }}>Tanggal</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data?.invoices?.length === 0 ? (
                                <tr>
                                    <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#64748b' }}>
                                        Belum ada riwayat pembelian.
                                    </td>
                                </tr>
                            ) : (
                                data?.invoices?.map((inv: any) => (
                                    <tr key={inv.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                        <td style={{ padding: '14px 20px', fontFamily: 'monospace', fontWeight: 600, color: '#38bdf8' }}>
                                            {inv.orderId}
                                        </td>
                                        <td style={{ padding: '14px 20px', fontWeight: 600 }}>{inv.plan?.name}</td>
                                        <td style={{ padding: '14px 20px' }}>Rp {inv.amount?.toLocaleString('id-ID')}</td>
                                        <td style={{ padding: '14px 20px', textTransform: 'uppercase', color: '#94a3b8' }}>{inv.paymentMethod || 'Midtrans'}</td>
                                        <td style={{ padding: '14px 20px' }}>
                                            <span style={{
                                                padding: '3px 8px',
                                                borderRadius: '6px',
                                                fontSize: '11px',
                                                fontWeight: 700,
                                                background: inv.status === 'PAID' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(234, 179, 8, 0.15)',
                                                color: inv.status === 'PAID' ? '#34d399' : '#facc15'
                                            }}>
                                                {inv.status}
                                            </span>
                                        </td>
                                        <td style={{ padding: '14px 20px', color: '#94a3b8' }}>
                                            {new Date(inv.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
