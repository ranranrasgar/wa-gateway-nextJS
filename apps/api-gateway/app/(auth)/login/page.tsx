'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Mail, Lock, ArrowRight, Loader2, KeyRound, X } from 'lucide-react';
import { loginAction } from '@/app/actions/auth';
import TurnstileWidget from '@/components/TurnstileWidget';
import BrandLogo from '@/components/BrandLogo';

function LoginForm() {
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
        <div style={{ width: '100%', maxWidth: '420px' }}>
            {/* Top Brand Link */}
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                <Link href="/" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                    <BrandLogo size={38} withText subtitle="by Rhantech" />
                </Link>
            </div>

            {/* Neo-Brutalist Login Card (Flyls Style) */}
            <div style={{
                backgroundColor: '#ffffff',
                border: '2.5px solid #111827',
                borderRadius: '18px',
                padding: '30px 26px',
                boxShadow: '7px 7px 0px #7c3aed',
                position: 'relative',
                color: '#111827'
            }}>
                <Link
                    href="/"
                    title="Kembali ke Beranda"
                    style={{
                        position: 'absolute',
                        top: '14px',
                        right: '14px',
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        backgroundColor: '#7c3aed',
                        border: '2px solid #111827',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textDecoration: 'none'
                    }}
                >
                    <X size={14} strokeWidth={3} />
                </Link>

                {/* Floating Purple Key Badge */}
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '14px' }}>
                    <div style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '12px',
                        backgroundColor: '#7c3aed',
                        border: '2px solid #111827',
                        boxShadow: '3px 3px 0px #111827',
                        transform: 'rotate(-4deg)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#ffffff'
                    }}>
                        <KeyRound size={22} />
                    </div>
                </div>

                <div style={{ textAlign: 'center', marginBottom: '22px' }}>
                    <h1 style={{ fontSize: '24px', fontWeight: 900, margin: '0 0 6px 0', letterSpacing: '-0.03em', color: '#111827' }}>
                        Selamat datang kembali
                    </h1>
                    <p style={{ color: '#6b7280', fontSize: '13px', margin: 0, fontWeight: 500 }}>
                        Masuk untuk membuka dasbor gateway WhatsApp-mu.
                    </p>
                </div>

                {/* Google OAuth Button */}
                <a
                    href="/api/auth/google"
                    className="btn"
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '10px',
                        width: '100%',
                        padding: '11px 16px',
                        borderRadius: '9999px',
                        backgroundColor: '#ffffff',
                        border: '2px solid #111827',
                        boxShadow: '3px 3px 0px #111827',
                        color: '#111827',
                        textDecoration: 'none',
                        fontSize: '13px',
                        fontWeight: 800,
                        boxSizing: 'border-box'
                    }}
                >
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
                    margin: '18px 0',
                    color: '#6b7280',
                    fontSize: '11px',
                    fontWeight: 800
                }}>
                    <div style={{ flex: 1, height: '2px', backgroundColor: '#e5e7eb' }} />
                    <span style={{ padding: '0 10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        Atau Email
                    </span>
                    <div style={{ flex: 1, height: '2px', backgroundColor: '#e5e7eb' }} />
                </div>

                {error && (
                    <div style={{
                        backgroundColor: '#fee2e2',
                        border: '2px solid #111827',
                        boxShadow: '2px 2px 0px #111827',
                        color: '#991b1b',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        fontSize: '12px',
                        fontWeight: 700,
                        marginBottom: '16px'
                    }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#111827', marginBottom: '6px', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                            Alamat Email
                        </label>
                        <div style={{ position: 'relative' }}>
                            <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
                            <input
                                type="email"
                                placeholder="nama@perusahaan.com"
                                required
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                style={{
                                    width: '100%',
                                    backgroundColor: '#ffffff',
                                    border: '2px solid #111827',
                                    borderRadius: '10px',
                                    padding: '10px 12px 10px 38px',
                                    color: '#111827',
                                    fontSize: '13px',
                                    fontWeight: 600,
                                    outline: 'none',
                                    boxSizing: 'border-box'
                                }}
                            />
                        </div>
                    </div>

                    <div>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#111827', marginBottom: '6px', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                            Kata Sandi
                        </label>
                        <div style={{ position: 'relative' }}>
                            <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
                            <input
                                type="password"
                                placeholder="••••••••"
                                required
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                style={{
                                    width: '100%',
                                    backgroundColor: '#ffffff',
                                    border: '2px solid #111827',
                                    borderRadius: '10px',
                                    padding: '10px 12px 10px 38px',
                                    color: '#111827',
                                    fontSize: '13px',
                                    fontWeight: 600,
                                    outline: 'none',
                                    boxSizing: 'border-box'
                                }}
                            />
                        </div>
                    </div>

                    {/* Cloudflare Turnstile CAPTCHA */}
                    <div style={{ margin: '4px 0' }}>
                        <TurnstileWidget
                            onVerify={(token) => setTurnstileToken(token)}
                            onError={() => setError('Gagal memuat proteksi Cloudflare. Silakan refresh.')}
                            theme="light"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="btn btn-primary"
                        style={{
                            width: '100%',
                            padding: '12px',
                            backgroundColor: '#7c3aed',
                            border: '2px solid #111827',
                            boxShadow: '3px 3px 0px #111827',
                            borderRadius: '9999px',
                            color: '#ffffff',
                            fontSize: '14px',
                            fontWeight: 800,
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
                                <span>Masuk</span>
                                <ArrowRight size={15} />
                            </>
                        )}
                    </button>
                </form>

                <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '2px dashed #e5e7eb', textAlign: 'center' }}>
                    <span style={{ fontSize: '12px', color: '#4b5563', fontWeight: 600 }}>
                        Belum punya akun?{' '}
                        <Link href="/register" style={{ color: '#7c3aed', textDecoration: 'underline', fontWeight: 800 }}>
                            Daftar Sekarang
                        </Link>
                    </span>
                </div>
            </div>

            <div style={{ textAlign: 'center', marginTop: '20px' }}>
                <Link href="/" style={{ color: '#4b5563', fontSize: '12px', fontWeight: 700, textDecoration: 'none' }}>
                    &larr; Kembali ke Halaman Utama
                </Link>
            </div>
        </div>
    );
}

export default function LoginPage() {
    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#ffffff',
            backgroundImage: 'radial-gradient(circle at 90% 10%, rgba(124, 58, 237, 0.16) 0%, transparent 45%), radial-gradient(circle at 10% 90%, rgba(167, 243, 208, 0.2) 0%, transparent 40%)',
            padding: '24px 16px',
            color: '#111827',
            fontFamily: 'system-ui, -apple-system, sans-serif'
        }}>
            <Suspense fallback={<div style={{ color: '#4b5563', fontWeight: 700 }}>Memuat...</div>}>
                <LoginForm />
            </Suspense>

            <style jsx global>{`
                .animate-spin { animation: spin 1s linear infinite; }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `}</style>
        </div>
    );
}
