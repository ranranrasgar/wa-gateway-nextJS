'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Mail, Lock, ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import { loginAction } from '@/app/actions/auth';
import TurnstileWidget from '@/components/TurnstileWidget';

export default function LoginPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const urlError = searchParams.get('error');

    const [formData, setFormData] = useState({ email: '', password: '' });
    const [turnstileToken, setTurnstileToken] = useState<string>('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(
        urlError === 'google_denied'
            ? 'Akses Google dibatalkan.'
            : urlError === 'token_exchange_failed'
                ? 'Gagal verifikasi token Google. Silakan coba lagi.'
                : urlError === 'account_disabled'
                    ? 'Akun Anda dinonaktifkan.'
                    : ''
    );

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!turnstileToken) {
            setError('Silakan selesaikan verifikasi keamanan Cloudflare Turnstile.');
            return;
        }

        setLoading(true);

        try {
            const res = await loginAction({
                ...formData,
                turnstileToken
            });

            if (res.success) {
                router.push(res.data?.redirectPath || '/dashboard');
            } else {
                setError(res.error || 'Login gagal. Periksa email dan password Anda.');
                setLoading(false);
            }
        } catch (err) {
            setError('Terjadi kesalahan pada sistem. Silakan coba lagi.');
            setLoading(false);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#090d16',
            padding: '24px 16px',
            color: '#f1f5f9',
            fontFamily: 'system-ui, -apple-system, sans-serif'
        }}>
            <div style={{ width: '100%', maxWidth: '420px' }}>
                {/* Header Brand */}
                <div style={{ textAlign: 'center', marginBottom: '28px' }}>
                    <Link href="/" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                        <div style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '6px',
                            backgroundColor: '#2563eb',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#fff',
                            fontWeight: 800,
                            fontSize: '18px'
                        }}>
                            W
                        </div>
                        <div style={{ textAlign: 'left' }}>
                            <div style={{ fontSize: '18px', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.3px' }}>WA-Blast</div>
                            <div style={{ fontSize: '11px', color: '#64748b' }}>by Rhantech</div>
                        </div>
                    </Link>

                    <h1 style={{ fontSize: '20px', fontWeight: 700, margin: '6px 0 4px 0', letterSpacing: '-0.02em' }}>
                        Masuk ke Akun Anda
                    </h1>
                    <p style={{ color: '#94a3b8', fontSize: '13px', margin: 0 }}>
                        Kelola gateway WhatsApp, nomor bot, dan pantau pengiriman notifikasi.
                    </p>
                </div>

                {/* Login Card */}
                <div style={{
                    backgroundColor: '#111827',
                    border: '1px solid #1f2937',
                    borderRadius: '6px',
                    padding: '28px 24px'
                }}>
                    {/* 1. Google OAuth Button */}
                    <a
                        href="/api/auth/google"
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '10px',
                            width: '100%',
                            padding: '11px 16px',
                            borderRadius: '6px',
                            backgroundColor: '#1f2937',
                            border: '1px solid #334155',
                            color: '#f8fafc',
                            textDecoration: 'none',
                            fontSize: '13px',
                            fontWeight: 600,
                            boxSizing: 'border-box',
                            transition: 'background-color 0.15s ease'
                        }}
                    >
                        {/* Official Google G Icon */}
                        <svg width="18" height="18" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                        </svg>
                        <span>Masuk dengan Google / Gmail</span>
                    </a>

                    {/* Divider */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        margin: '20px 0',
                        color: '#64748b',
                        fontSize: '11px',
                        fontWeight: 600
                    }}>
                        <div style={{ flex: 1, height: '1px', backgroundColor: '#1f2937' }} />
                        <span style={{ padding: '0 10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            Atau dengan Email
                        </span>
                        <div style={{ flex: 1, height: '1px', backgroundColor: '#1f2937' }} />
                    </div>

                    {error && (
                        <div style={{
                            backgroundColor: 'rgba(239, 68, 68, 0.15)',
                            border: '1px solid rgba(239, 68, 68, 0.3)',
                            color: '#f87171',
                            padding: '10px 12px',
                            borderRadius: '6px',
                            fontSize: '12px',
                            marginBottom: '16px'
                        }}>
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: '#94a3b8', marginBottom: '6px' }}>
                                Alamat Email
                            </label>
                            <div style={{ position: 'relative' }}>
                                <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                                <input
                                    type="email"
                                    placeholder="nama@domain.com"
                                    required
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    style={{
                                        width: '100%',
                                        backgroundColor: '#0b0f17',
                                        border: '1px solid #1f2937',
                                        borderRadius: '6px',
                                        padding: '10px 12px 10px 38px',
                                        color: '#fff',
                                        fontSize: '13px',
                                        outline: 'none',
                                        boxSizing: 'border-box'
                                    }}
                                />
                            </div>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: '#94a3b8', marginBottom: '6px' }}>
                                Kata Sandi
                            </label>
                            <div style={{ position: 'relative' }}>
                                <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                                <input
                                    type="password"
                                    placeholder="••••••••"
                                    required
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    style={{
                                        width: '100%',
                                        backgroundColor: '#0b0f17',
                                        border: '1px solid #1f2937',
                                        borderRadius: '6px',
                                        padding: '10px 12px 10px 38px',
                                        color: '#fff',
                                        fontSize: '13px',
                                        outline: 'none',
                                        boxSizing: 'border-box'
                                    }}
                                />
                            </div>
                        </div>

                        {/* Cloudflare Turnstile CAPTCHA */}
                        <div style={{ margin: '6px 0' }}>
                            <TurnstileWidget
                                onVerify={(token) => setTurnstileToken(token)}
                                onError={() => setError('Gagal memuat proteksi Cloudflare. Silakan refresh.')}
                                theme="dark"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            style={{
                                width: '100%',
                                padding: '11px',
                                backgroundColor: '#2563eb',
                                border: 'none',
                                borderRadius: '6px',
                                color: '#fff',
                                fontSize: '13px',
                                fontWeight: 600,
                                cursor: loading ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px'
                            }}
                        >
                            {loading ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <>
                                    <span>Masuk ke Dashboard</span>
                                    <ArrowRight size={14} />
                                </>
                            )}
                        </button>
                    </form>

                    <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #1f2937', textAlign: 'center' }}>
                        <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                            Belum punya akun?{' '}
                            <Link href="/register" style={{ color: '#38bdf8', textDecoration: 'none', fontWeight: 600 }}>
                                Daftar Sekarang
                            </Link>
                        </span>
                    </div>
                </div>

                <div style={{ textAlign: 'center', marginTop: '20px' }}>
                    <Link href="/" style={{ color: '#64748b', fontSize: '12px', textDecoration: 'none' }}>
                        ← Kembali ke Halaman Utama
                    </Link>
                </div>
            </div>

            <style jsx global>{`
                .animate-spin { animation: spin 1s linear infinite; }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `}</style>
        </div>
    );
}
