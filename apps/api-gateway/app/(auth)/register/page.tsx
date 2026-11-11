'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Mail, Lock, User, Building, ArrowRight, Loader2, Sparkles, X } from 'lucide-react';
import { registerAction } from '@/app/actions/auth';
import TurnstileWidget from '@/components/TurnstileWidget';
import BrandLogo from '@/components/BrandLogo';

export default function RegisterPage() {
    const router = useRouter();

    const [formData, setFormData] = useState({
        name: '',
        workspaceName: '',
        email: '',
        password: ''
    });
    const [turnstileToken, setTurnstileToken] = useState<string>('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!turnstileToken) {
            setError('Silakan selesaikan verifikasi keamanan Cloudflare Turnstile.');
            return;
        }

        if (formData.password.length < 6) {
            setError('Kata sandi minimal 6 karakter.');
            return;
        }

        setLoading(true);

        try {
            const res = await registerAction({
                ...formData,
                turnstileToken
            });

            if (res.success) {
                router.push(res.data?.redirectPath || '/dashboard');
            } else {
                setError(res.error || 'Pendaftaran gagal. Silakan coba lagi.');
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
            backgroundColor: '#ffffff',
            backgroundImage: 'radial-gradient(circle at 90% 10%, rgba(124, 58, 237, 0.16) 0%, transparent 45%), radial-gradient(circle at 10% 90%, rgba(167, 243, 208, 0.2) 0%, transparent 40%)',
            padding: '24px 16px',
            color: '#111827',
            fontFamily: 'system-ui, -apple-system, sans-serif'
        }}>
            <div style={{ width: '100%', maxWidth: '440px' }}>
                <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                    <Link href="/" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                        <BrandLogo size={38} withText subtitle="by Rhantech" />
                    </Link>
                </div>

                {/* Neo-Brutalist Register Card */}
                <div style={{
                    backgroundColor: '#ffffff',
                    border: '2.5px solid #111827',
                    borderRadius: '18px',
                    padding: '30px 26px',
                    boxShadow: '7px 7px 0px #7c3aed',
                    position: 'relative'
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

                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
                        <div style={{
                            width: '46px',
                            height: '46px',
                            borderRadius: '12px',
                            backgroundColor: '#bbf7d0',
                            border: '2px solid #111827',
                            boxShadow: '3px 3px 0px #111827',
                            transform: 'rotate(-4deg)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#111827'
                        }}>
                            <Sparkles size={20} />
                        </div>
                    </div>

                    <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                        <h1 style={{ fontSize: '23px', fontWeight: 900, margin: '0 0 4px 0', letterSpacing: '-0.03em', color: '#111827' }}>
                            Daftar Akun Baru
                        </h1>
                        <p style={{ color: '#6b7280', fontSize: '13px', margin: 0, fontWeight: 500 }}>
                            Mulai kirim notifikasi, OTP, dan broadcast WhatsApp sekarang.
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
                        <span>Daftar Instan dengan Google / Gmail</span>
                    </a>

                    {/* Divider */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        margin: '16px 0',
                        color: '#6b7280',
                        fontSize: '11px',
                        fontWeight: 800
                    }}>
                        <div style={{ flex: 1, height: '2px', backgroundColor: '#e5e7eb' }} />
                        <span style={{ padding: '0 10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                            Atau Daftar Manual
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
                            marginBottom: '14px'
                        }}>
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#111827', marginBottom: '4px', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                                Nama Lengkap
                            </label>
                            <div style={{ position: 'relative' }}>
                                <User size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
                                <input
                                    type="text"
                                    placeholder="Contoh: Budi Santoso"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    style={{
                                        width: '100%',
                                        backgroundColor: '#ffffff',
                                        border: '2px solid #111827',
                                        borderRadius: '10px',
                                        padding: '9px 12px 9px 38px',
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
                            <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#111827', marginBottom: '4px', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                                Nama Usaha / Organisasi (Workspace)
                            </label>
                            <div style={{ position: 'relative' }}>
                                <Building size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
                                <input
                                    type="text"
                                    placeholder="Contoh: Net Digital ISP"
                                    required
                                    value={formData.workspaceName}
                                    onChange={(e) => setFormData({ ...formData, workspaceName: e.target.value })}
                                    style={{
                                        width: '100%',
                                        backgroundColor: '#ffffff',
                                        border: '2px solid #111827',
                                        borderRadius: '10px',
                                        padding: '9px 12px 9px 38px',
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
                            <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#111827', marginBottom: '4px', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                                Alamat Email
                            </label>
                            <div style={{ position: 'relative' }}>
                                <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
                                <input
                                    type="email"
                                    placeholder="budi@domain.com"
                                    required
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    style={{
                                        width: '100%',
                                        backgroundColor: '#ffffff',
                                        border: '2px solid #111827',
                                        borderRadius: '10px',
                                        padding: '9px 12px 9px 38px',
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
                            <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#111827', marginBottom: '4px', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                                Kata Sandi (Min. 6 Karakter)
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
                                        padding: '9px 12px 9px 38px',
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
                                gap: '8px',
                                marginTop: '4px'
                            }}
                        >
                            {loading ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <>
                                    <span>Buat Akun Sekarang</span>
                                    <ArrowRight size={15} />
                                </>
                            )}
                        </button>
                    </form>

                    <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '2px dashed #e5e7eb', textAlign: 'center' }}>
                        <span style={{ fontSize: '12px', color: '#4b5563', fontWeight: 600 }}>
                            Sudah punya akun?{' '}
                            <Link href="/login" style={{ color: '#7c3aed', textDecoration: 'underline', fontWeight: 800 }}>
                                Masuk di Sini
                            </Link>
                        </span>
                    </div>
                </div>

                <div style={{ textAlign: 'center', marginTop: '18px' }}>
                    <Link href="/" style={{ color: '#4b5563', fontSize: '12px', fontWeight: 700, textDecoration: 'none' }}>
                        &larr; Kembali ke Halaman Utama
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
