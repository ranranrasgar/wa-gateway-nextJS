import Link from 'next/link';
import { getSession } from '@/lib/session';
import prisma from '@/lib/prisma';
import BrandLogo from '@/components/BrandLogo';
import {
  Check,
  ArrowRight,
  Shield,
  Zap,
  Smartphone,
  Terminal,
  Webhook,
  FileText,
  Server,
  CreditCard,
  Eye,
  CheckCircle2,
  Sparkles
} from 'lucide-react';

export default async function HomePage() {
  const session = await getSession();
  const plans = await prisma.plan.findMany({
    where: { isActive: true },
    orderBy: { price: 'asc' },
  });

  const pastelCards = [
    {
      bg: '#fef08a',
      icon: Terminal,
      title: 'REST API Super Cepat',
      desc: 'Kirim pesan teks, tagihan, atau OTP hanya dengan 1 HTTP POST request dari Node.js, PHP/Laravel, Python, atau MikroTik.',
      badge: '00:00:01',
      badgeSub: 'KECEPATAN ANTRIAN',
      ribbon: null
    },
    {
      bg: '#e9d5ff',
      icon: Smartphone,
      title: 'Multi-Device Baileys',
      desc: 'Hubungkan beberapa nomor WhatsApp sekaligus dalam satu workspace untuk membagi beban pengiriman notifikasi.',
      badge: null,
      badgeSub: null,
      ribbon: 'MULTI NODE'
    },
    {
      bg: '#bbf7d0',
      icon: FileText,
      title: 'Kirim PDF & Gambar',
      desc: 'Lampirkan file faktur tagihan PDF, bukti bayar, atau gambar promo langsung ke WhatsApp pelanggan.',
      badge: null,
      badgeSub: null,
      ribbon: null
    },
    {
      bg: '#fbcfe8',
      icon: Webhook,
      title: 'Webhook Dua Arah',
      desc: 'Terima balasan pesan masuk pelanggan secara real-time langsung ke endpoint webhook aplikasi billing atau CRM Anda.',
      badge: null,
      badgeSub: null,
      ribbon: null
    },
    {
      bg: '#fed7aa',
      icon: Shield,
      title: 'Antrian Redis Anti-Spam',
      desc: 'Dilengkapi worker queue dan jeda pengiriman aman agar nomor WhatsApp tetap sehat dan terhindar dari blokir.',
      badge: null,
      badgeSub: null,
      ribbon: null
    },
    {
      bg: '#bae6fd',
      icon: CreditCard,
      title: 'Checkout Instan Midtrans',
      desc: 'Aktivasi paket berbayar maupun paket gratis (Rp 0) langsung aktif seketika via QRIS, Virtual Account, atau e-wallet.',
      badge: null,
      badgeSub: null,
      ribbon: 'OTOMATIS'
    }
  ];

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#ffffff',
      backgroundImage: 'radial-gradient(circle at 90% 8%, rgba(124, 58, 237, 0.16) 0%, transparent 42%), radial-gradient(circle at 8% 45%, rgba(167, 243, 208, 0.2) 0%, transparent 38%)',
      color: '#111827',
      fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {/* Top Navbar */}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        backgroundColor: 'rgba(255, 255, 255, 0.94)',
        borderBottom: '2px solid #111827',
        backdropFilter: 'blur(8px)'
      }}>
        <div style={{
          maxWidth: '1160px',
          margin: '0 auto',
          padding: '12px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap'
        }}>
          <BrandLogo size={36} withText subtitle="by Rhantech" />

          <nav className="desktop-only" style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            <a href="#ringkasan" style={{
              padding: '6px 14px',
              borderRadius: '9999px',
              border: '2px solid #111827',
              backgroundColor: '#ffffff',
              boxShadow: '2px 2px 0px #111827',
              color: '#111827',
              textDecoration: 'none',
              fontSize: '13px',
              fontWeight: 700
            }}>Ringkasan</a>
            <a href="#cara-kerja" style={{ color: '#374151', textDecoration: 'none', fontSize: '13px', fontWeight: 700 }}>Cara Kerja</a>
            <a href="#fitur" style={{ color: '#374151', textDecoration: 'none', fontSize: '13px', fontWeight: 700 }}>Fitur</a>
            <a href="#harga" style={{ color: '#374151', textDecoration: 'none', fontSize: '13px', fontWeight: 700 }}>Harga</a>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {session ? (
              <Link
                href="/dashboard"
                className="btn btn-primary"
                style={{
                  padding: '9px 18px',
                  borderRadius: '9999px',
                  backgroundColor: '#7c3aed',
                  color: '#ffffff',
                  border: '2px solid #111827',
                  boxShadow: '3px 3px 0px #111827',
                  textDecoration: 'none',
                  fontSize: '13px',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <span>Buka Dashboard</span>
                <ArrowRight size={14} />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  style={{
                    color: '#111827',
                    textDecoration: 'none',
                    fontSize: '13px',
                    fontWeight: 800,
                    padding: '6px 10px'
                  }}
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="btn btn-dark"
                  style={{
                    padding: '9px 18px',
                    borderRadius: '9999px',
                    backgroundColor: '#111827',
                    color: '#ffffff',
                    border: '2px solid #111827',
                    boxShadow: '3px 3px 0px #7c3aed',
                    textDecoration: 'none',
                    fontSize: '13px',
                    fontWeight: 800
                  }}
                >
                  Daftar Gratis
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section (Split 2-Column Neo-Brutalism like Flyls) */}
      <section id="ringkasan" style={{
        maxWidth: '1160px',
        margin: '0 auto',
        padding: '56px 20px 72px 20px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '48px',
        alignItems: 'center'
      }}>
        {/* Left Hero Copy */}
        <div>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 14px',
            borderRadius: '9999px',
            backgroundColor: '#ffffff',
            border: '2px solid #111827',
            boxShadow: '2.5px 2.5px 0px #111827',
            fontSize: '12px',
            fontWeight: 700,
            color: '#111827',
            marginBottom: '22px'
          }}>
            <Eye size={14} style={{ color: '#7c3aed' }} />
            <span>Pantau setiap notifikasi &amp; balasan WhatsApp.</span>
          </div>

          <h1 style={{
            fontSize: 'clamp(34px, 4.8vw, 52px)',
            fontWeight: 900,
            lineHeight: 1.15,
            letterSpacing: '-0.03em',
            margin: '0 0 20px 0',
            color: '#111827'
          }}>
            <span style={{ borderBottom: '4px solid #7c3aed', paddingBottom: '2px' }}>Pesan-mu</span>{' '}
            <span style={{
              display: 'inline-block',
              backgroundColor: '#111827',
              color: '#ffffff',
              padding: '2px 12px',
              borderRadius: '8px',
              transform: 'rotate(-2deg)',
              boxShadow: '3px 3px 0px #7c3aed',
              margin: '4px 4px'
            }}>
              Terkirim
            </span>
            ? Kamu Pasti Tahu.
          </h1>

          <p style={{
            fontSize: '16px',
            color: '#4b5563',
            lineHeight: 1.65,
            margin: '0 0 30px 0',
            maxWidth: '540px',
            fontWeight: 500
          }}>
            Gateway WhatsApp mandiri untuk Billing ISP (MikroTik), toko online, OTP, dan CRM. Hubungkan nomor WhatsApp Anda sendiri, kirim tagihan PDF otomatis, dan terima balasan secara real-time.
          </p>

          <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
            <Link
              href={session ? '/dashboard' : '/register'}
              className="btn btn-primary"
              style={{
                padding: '13px 26px',
                borderRadius: '9999px',
                backgroundColor: '#7c3aed',
                color: '#ffffff',
                border: '2px solid #111827',
                boxShadow: '4px 4px 0px #111827',
                textDecoration: 'none',
                fontWeight: 800,
                fontSize: '14px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <Zap size={16} />
              <span>Coba sekarang</span>
            </Link>

            <a
              href="#harga"
              className="btn btn-secondary"
              style={{
                padding: '13px 24px',
                borderRadius: '9999px',
                backgroundColor: '#ffffff',
                color: '#111827',
                border: '2px solid #111827',
                boxShadow: '4px 4px 0px #111827',
                textDecoration: 'none',
                fontWeight: 800,
                fontSize: '14px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <span>Lihat Paket Harga</span>
              <ArrowRight size={15} />
            </a>
          </div>
        </div>

        {/* Right Hero Mockup Card with Hard Purple Offset Block */}
        <div style={{ position: 'relative', padding: '16px' }}>
          {/* Floating Check Circle Badge Top-Left */}
          <div style={{
            position: 'absolute',
            top: '0px',
            left: '0px',
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            backgroundColor: '#bbf7d0',
            border: '2.5px solid #111827',
            boxShadow: '3px 3px 0px #111827',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10
          }}>
            <CheckCircle2 size={20} color="#111827" strokeWidth={2.5} />
          </div>

          {/* Main Card */}
          <div style={{
            backgroundColor: '#ffffff',
            border: '2.5px solid #111827',
            borderRadius: '18px',
            padding: '22px',
            boxShadow: '8px 8px 0px #7c3aed',
            position: 'relative'
          }}>
            {/* Top Pills inside card */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
              <span style={{
                padding: '5px 14px',
                borderRadius: '9999px',
                backgroundColor: '#111827',
                color: '#ffffff',
                fontSize: '11px',
                fontWeight: 800
              }}>
                Yang pelanggan lihat
              </span>
              <span style={{
                padding: '5px 14px',
                borderRadius: '9999px',
                backgroundColor: '#ffffff',
                border: '1.5px solid #111827',
                color: '#111827',
                fontSize: '11px',
                fontWeight: 700
              }}>
                Yang kamu pantau
              </span>
            </div>

            {/* Inner Window Box */}
            <div style={{
              backgroundColor: '#ffffff',
              border: '2px solid #111827',
              borderRadius: '12px',
              overflow: 'hidden'
            }}>
              <div style={{
                padding: '10px 14px',
                borderBottom: '1.5px solid #e5e7eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#faf8ff'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#ef4444' }} />
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#f59e0b' }} />
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#10b981' }} />
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#374151', marginLeft: '6px' }}>
                    Kepada: Pelanggan &bull; Tagihan Maret
                  </span>
                </div>
                <Terminal size={13} color="#6b7280" />
              </div>

              <div style={{ padding: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                  <div style={{ height: '9px', width: '82%', backgroundColor: '#e5e7eb', borderRadius: '9999px' }} />
                  <div style={{ height: '9px', width: '94%', backgroundColor: '#e5e7eb', borderRadius: '9999px' }} />
                  <div style={{ height: '9px', width: '68%', backgroundColor: '#e5e7eb', borderRadius: '9999px' }} />
                </div>

                {/* Mini Signature / Invoice Card inside */}
                <div style={{
                  backgroundColor: '#faf8ff',
                  border: '1.5px solid #111827',
                  borderRadius: '10px',
                  padding: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '50%',
                      backgroundColor: '#ede9fe',
                      border: '1.5px solid #111827',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 900,
                      fontSize: '12px',
                      color: '#7c3aed'
                    }}>
                      wA
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: 800, color: '#111827' }}>FastNet Billing</div>
                      <div style={{ fontSize: '10px', fontWeight: 600, color: '#7c3aed' }}>Faktur Otomatis &bull; Rp 150.000</div>
                    </div>
                  </div>

                  <span style={{
                    padding: '5px 10px',
                    borderRadius: '8px',
                    backgroundColor: '#7c3aed',
                    border: '1.5px solid #111827',
                    boxShadow: '2px 2px 0px #111827',
                    color: '#ffffff',
                    fontSize: '10px',
                    fontWeight: 800
                  }}>
                    Terkirim &check;&check;
                  </span>
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'center', marginTop: '16px' }}>
              <div style={{ fontSize: '14px', fontWeight: 900, color: '#111827' }}>
                Pelanggan melihat notifikasi resmi.
              </div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#9ca3af', marginTop: '2px' }}>
                Kamu memantau status baca &amp; balasan.
              </div>
            </div>
          </div>

          {/* Floating Dark Circle Badge Bottom-Right */}
          <div style={{
            position: 'absolute',
            bottom: '0px',
            right: '0px',
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            backgroundColor: '#111827',
            border: '2.5px solid #111827',
            boxShadow: '3px 3px 0px #7c3aed',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10
          }}>
            <Sparkles size={18} color="#ffffff" />
          </div>
        </div>
      </section>

      {/* Cara Kerja Section */}
      <section id="cara-kerja" style={{ maxWidth: '1120px', margin: '0 auto 80px auto', padding: '0 20px' }}>
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <h2 style={{ fontSize: '28px', fontWeight: 900, margin: '0 0 8px 0', letterSpacing: '-0.02em' }}>
            <span style={{ borderBottom: '4px solid #7c3aed', paddingBottom: '2px' }}>Alur Integrasi</span> Singkat
          </h2>
          <p style={{ color: '#4b5563', fontSize: '14px', margin: 0, fontWeight: 500 }}>
            Tiga langkah sederhana menghubungkan aplikasi Anda dengan server WhatsApp WA-Blast.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
          <div style={{ backgroundColor: '#ffffff', border: '2px solid #111827', borderRadius: '16px', padding: '24px', boxShadow: '4px 4px 0px #111827' }}>
            <div style={{
              width: '38px', height: '38px', borderRadius: '10px',
              backgroundColor: '#ede9fe', border: '2px solid #111827', boxShadow: '2px 2px 0px #111827',
              display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px', color: '#7c3aed'
            }}>
              <Server size={18} />
            </div>
            <h3 style={{ fontSize: '16px', fontWeight: 800, margin: '0 0 8px 0' }}>1. Aplikasi Anda</h3>
            <p style={{ margin: 0, fontSize: '13px', color: '#4b5563', lineHeight: 1.6 }}>
              Billing MikroTik, Toko Online, Webhook, atau CRM Anda memanggil endpoint REST API dengan Bearer Token.
            </p>
          </div>

          <div style={{ backgroundColor: '#ffffff', border: '2px solid #111827', borderRadius: '16px', padding: '24px', boxShadow: '4px 4px 0px #7c3aed' }}>
            <div style={{
              width: '38px', height: '38px', borderRadius: '10px',
              backgroundColor: '#fef08a', border: '2px solid #111827', boxShadow: '2px 2px 0px #111827',
              display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px', color: '#111827'
            }}>
              <Zap size={18} />
            </div>
            <h3 style={{ fontSize: '16px', fontWeight: 800, margin: '0 0 8px 0' }}>2. Engine WA-Blast</h3>
            <p style={{ margin: 0, fontSize: '13px', color: '#4b5563', lineHeight: 1.6 }}>
              Redis Queue mengatur laju pengiriman multi-device lengkap dengan retry otomatis dan proteksi anti-blokir.
            </p>
          </div>

          <div style={{ backgroundColor: '#ffffff', border: '2px solid #111827', borderRadius: '16px', padding: '24px', boxShadow: '4px 4px 0px #111827' }}>
            <div style={{
              width: '38px', height: '38px', borderRadius: '10px',
              backgroundColor: '#bbf7d0', border: '2px solid #111827', boxShadow: '2px 2px 0px #111827',
              display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px', color: '#111827'
            }}>
              <Smartphone size={18} />
            </div>
            <h3 style={{ fontSize: '16px', fontWeight: 800, margin: '0 0 8px 0' }}>3. WhatsApp Penerima</h3>
            <p style={{ margin: 0, fontSize: '13px', color: '#4b5563', lineHeight: 1.6 }}>
              Pesan tagihan, OTP, atau file PDF faktur langsung diterima pelanggan dan statusnya tercatat di dashboard.
            </p>
          </div>
        </div>
      </section>

      {/* Fitur Andalan (Pastel Bento Neo-Brutalism Cards) */}
      <section id="fitur" style={{ maxWidth: '1120px', margin: '0 auto 88px auto', padding: '0 20px' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h2 style={{ fontSize: '32px', fontWeight: 900, margin: '0 0 10px 0', letterSpacing: '-0.02em' }}>
            <span style={{ borderBottom: '4px solid #7c3aed', paddingBottom: '2px' }}>Fitur Andalan</span>
          </h2>
          <p style={{ color: '#4b5563', fontSize: '14px', margin: 0, fontWeight: 500 }}>
            Semua infrastruktur pengiriman WhatsApp API dalam satu dashboard yang tegas dan cepat.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
          {pastelCards.map((card, i) => {
            const Icon = card.icon;
            return (
              <div
                key={i}
                style={{
                  backgroundColor: card.bg,
                  border: '2px solid #111827',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: '4px 4px 0px #111827',
                  position: 'relative',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '16px'
                }}
              >
                {card.ribbon && (
                  <div style={{
                    position: 'absolute',
                    top: '14px',
                    right: '-32px',
                    transform: 'rotate(35deg)',
                    backgroundColor: '#7c3aed',
                    color: '#ffffff',
                    borderTop: '2px solid #111827',
                    borderBottom: '2px solid #111827',
                    fontSize: '9px',
                    fontWeight: 900,
                    padding: '3px 36px',
                    letterSpacing: '0.06em'
                  }}>
                    {card.ribbon}
                  </div>
                )}

                <div>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    backgroundColor: '#ffffff',
                    border: '2px solid #111827',
                    boxShadow: '2px 2px 0px #111827',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#111827',
                    marginBottom: '16px'
                  }}>
                    <Icon size={18} />
                  </div>

                  <h3 style={{ fontSize: '17px', fontWeight: 900, margin: '0 0 8px 0', color: '#111827' }}>
                    {card.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: '13px', color: '#1f2937', lineHeight: 1.6, fontWeight: 500 }}>
                    {card.desc}
                  </p>
                </div>

                {card.badge && (
                  <div style={{
                    backgroundColor: '#ffffff',
                    border: '2px solid #111827',
                    borderRadius: '10px',
                    padding: '10px 14px',
                    boxShadow: '2px 2px 0px #111827',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '20px', fontWeight: 900, fontFamily: 'monospace', color: '#111827' }}>
                      {card.badge}
                    </div>
                    <div style={{ fontSize: '9px', fontWeight: 800, color: '#6b7280', letterSpacing: '0.08em' }}>
                      {card.badgeSub}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Paket Kami (Neo-Brutalism Pricing Cards like Flyls) */}
      <section id="harga" style={{ maxWidth: '1120px', margin: '0 auto 90px auto', padding: '0 20px' }}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <h2 style={{ fontSize: '32px', fontWeight: 900, margin: '0 0 10px 0', letterSpacing: '-0.02em' }}>
            <span style={{ borderBottom: '4px solid #7c3aed', paddingBottom: '2px' }}>Paket Kami</span>
          </h2>
          <p style={{ color: '#4b5563', fontSize: '14px', margin: 0, fontWeight: 500 }}>
            Pilih paket gratis untuk uji coba atau paket berbayar untuk kuota tinggi.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', alignItems: 'stretch' }}>
          {plans.map((plan) => {
            const isPro = plan.slug === 'pro';
            const isFree = plan.price === 0;

            return (
              <div
                key={plan.id}
                style={{
                  backgroundColor: '#ffffff',
                  border: '2.5px solid #111827',
                  borderRadius: '18px',
                  padding: '32px 24px 24px 24px',
                  boxShadow: isPro ? '6px 6px 0px #7c3aed' : '5px 5px 0px #111827',
                  display: 'flex',
                  flexDirection: 'column',
                  position: 'relative',
                  marginTop: isPro ? '0px' : '8px'
                }}
              >
                {/* Floating Top Tab */}
                {isPro ? (
                  <div style={{
                    position: 'absolute',
                    top: '-15px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    backgroundColor: '#7c3aed',
                    color: '#ffffff',
                    border: '2px solid #111827',
                    boxShadow: '2px 2px 0px #111827',
                    fontSize: '11px',
                    fontWeight: 900,
                    padding: '4px 16px',
                    borderRadius: '9999px',
                    whiteSpace: 'nowrap',
                    letterSpacing: '0.04em'
                  }}>
                    ★ PALING POPULER ★
                  </div>
                ) : (
                  <div style={{
                    position: 'absolute',
                    top: '-14px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    backgroundColor: '#ffffff',
                    color: '#111827',
                    border: '2px solid #111827',
                    fontSize: '10px',
                    fontWeight: 800,
                    padding: '3px 14px',
                    borderRadius: '9999px',
                    whiteSpace: 'nowrap'
                  }}>
                    {isFree ? 'Uji coba gratis!' : 'Skala bisnis'}
                  </div>
                )}

                {/* Plan Name Pill + Sticker */}
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginBottom: '16px', position: 'relative' }}>
                  <span style={{
                    padding: '6px 18px',
                    borderRadius: '9999px',
                    backgroundColor: isFree ? '#e9d5ff' : (isPro ? '#ffffff' : '#111827'),
                    color: isFree || isPro ? '#111827' : '#ffffff',
                    border: '2px solid #111827',
                    fontSize: '13px',
                    fontWeight: 900,
                    textTransform: 'uppercase'
                  }}>
                    {plan.name}
                  </span>

                  {isFree && (
                    <span style={{
                      backgroundColor: '#ffffff',
                      border: '1.5px solid #111827',
                      color: '#111827',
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

                {/* Price Pill Box */}
                <div style={{
                  border: '2px solid #111827',
                  borderRadius: '14px',
                  boxShadow: '3px 3px 0px #111827',
                  padding: '12px 16px',
                  textAlign: 'center',
                  marginBottom: '14px',
                  backgroundColor: '#ffffff'
                }}>
                  <span style={{ fontSize: '26px', fontWeight: 900, color: '#111827', letterSpacing: '-0.03em' }}>
                    Rp {plan.price.toLocaleString('id-ID')}
                  </span>
                  <span style={{ color: '#6b7280', fontSize: '12px', fontWeight: 700, marginLeft: '4px' }}>
                    / {plan.durationDays} hr
                  </span>
                </div>

                <p style={{ color: '#4b5563', fontSize: '12px', textAlign: 'center', margin: '0 0 18px 0', minHeight: '32px', lineHeight: 1.5, fontWeight: 500 }}>
                  {plan.description}
                </p>

                <div style={{ borderTop: '2px dashed #e5e7eb', paddingTop: '16px', marginBottom: '22px', flex: 1 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {((plan.features as any) || []).map((feat: string, idx: number) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#111827', fontWeight: 600 }}>
                        <span style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '50%',
                          border: '1.5px solid #111827',
                          backgroundColor: isPro ? '#ede9fe' : '#f3f4f6',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          <Check size={11} strokeWidth={3} style={{ color: '#111827' }} />
                        </span>
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <Link
                  href={session ? '/billing' : '/login'}
                  className="btn"
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '9999px',
                    backgroundColor: isPro ? '#7c3aed' : (isFree ? '#ffffff' : '#111827'),
                    color: isPro || !isFree ? '#ffffff' : '#111827',
                    border: '2px solid #111827',
                    boxShadow: '3px 3px 0px #111827',
                    textAlign: 'center',
                    textDecoration: 'none',
                    fontWeight: 800,
                    fontSize: '13px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  <span>{session ? 'Pilih Paket Ini' : (isFree ? 'Mulai Gratis' : 'Mulai Sekarang')}</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        borderTop: '2px solid #111827',
        backgroundColor: '#faf8ff',
        padding: '32px 20px',
        textAlign: 'center',
        color: '#4b5563',
        fontSize: '12px',
        fontWeight: 600
      }}>
        <p style={{ margin: 0, color: '#111827', fontWeight: 800 }}>
          &copy; {new Date().getFullYear()} wA-Blast by Rhantech. All rights reserved.
        </p>
        <p style={{ margin: '6px 0 0 0' }}>
          Infrastruktur Gateway WhatsApp Mandiri &amp; Pembayaran Terintegrasi Midtrans.
        </p>
      </footer>
    </div>
  );
}
