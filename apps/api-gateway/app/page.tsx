import Link from 'next/link';
import { getSession } from '@/lib/session';
import prisma from '@/lib/prisma';
import { Check, ArrowRight, Shield, Zap, Smartphone, Terminal, Webhook, FileText, Send, Server, CreditCard, ChevronRight } from 'lucide-react';

export default async function HomePage() {
  const session = await getSession();
  const plans = await prisma.plan.findMany({
    where: { isActive: true },
    orderBy: { price: 'asc' },
  });

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#090d16', color: '#f1f5f9', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* Top Navbar */}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        backgroundColor: 'rgba(9, 13, 22, 0.95)',
        borderBottom: '1px solid #1e293b',
        backdropFilter: 'blur(8px)'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '6px', backgroundColor: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: '15px' }}>
              W
            </div>
            <div>
              <span style={{ fontWeight: 800, fontSize: '16px', letterSpacing: '-0.4px', color: '#fff' }}>WA-Blast</span>
              <span style={{ fontSize: '12px', color: '#64748b', marginLeft: '6px' }}>by Rhantech</span>
            </div>
          </div>

          <nav style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <a href="#fitur" style={{ color: '#94a3b8', textDecoration: 'none', fontSize: '13px', fontWeight: 500 }}>Fitur</a>
            <a href="#harga" style={{ color: '#94a3b8', textDecoration: 'none', fontSize: '13px', fontWeight: 500 }}>Harga Paket</a>
            <a href="#integrasi" style={{ color: '#94a3b8', textDecoration: 'none', fontSize: '13px', fontWeight: 500 }}>API</a>

            {session ? (
              <Link
                href="/dashboard"
                style={{
                  padding: '7px 16px',
                  borderRadius: '6px',
                  backgroundColor: '#2563eb',
                  color: '#fff',
                  textDecoration: 'none',
                  fontSize: '13px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <span>Dashboard</span>
                <ArrowRight size={14} />
              </Link>
            ) : (
              <Link
                href="/login"
                style={{
                  padding: '7px 16px',
                  borderRadius: '6px',
                  backgroundColor: '#2563eb',
                  color: '#fff',
                  textDecoration: 'none',
                  fontSize: '13px',
                  fontWeight: 600
                }}
              >
                Masuk
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section style={{ padding: '70px 20px 60px 20px', maxWidth: '1000px', margin: '0 auto', textAlign: 'center' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '4px 12px',
          borderRadius: '20px',
          backgroundColor: '#1e293b',
          border: '1px solid #334155',
          fontSize: '12px',
          color: '#93c5fd',
          marginBottom: '20px'
        }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10b981' }} />
          <span>Server WhatsApp REST API Gateway Mandiri & Cepat</span>
        </div>

        <h1 style={{ fontSize: 'clamp(28px, 5vw, 44px)', fontWeight: 800, lineHeight: 1.25, letterSpacing: '-1px', margin: '0 0 16px 0', color: '#f8fafc' }}>
          Kirim Notifikasi, Tagihan & OTP WhatsApp Otomatis ke Pelanggan Anda
        </h1>

        <p style={{ fontSize: 'clamp(14px, 2vw, 17px)', color: '#94a3b8', maxWidth: '720px', margin: '0 auto 32px auto', lineHeight: 1.6 }}>
          Platform WhatsApp Gateway handal untuk Billing ISP (MikroTik), aplikasi toko online, CRM, dan sistem sekolah. Hubungkan nomor WhatsApp Anda sendiri, kirim pesan massal tanpa blokir, dan terima balasan secara realtime.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <a
            href="#harga"
            style={{
              padding: '12px 24px',
              borderRadius: '6px',
              backgroundColor: '#2563eb',
              color: '#fff',
              textDecoration: 'none',
              fontWeight: 700,
              fontSize: '14px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <span>Pilih Paket Langganan</span>
            <ChevronRight size={16} />
          </a>

          <Link
            href="/login"
            style={{
              padding: '12px 22px',
              borderRadius: '6px',
              backgroundColor: '#1e293b',
              color: '#cbd5e1',
              border: '1px solid #334155',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '14px'
            }}
          >
            Masuk ke Akun
          </Link>
        </div>
      </section>

      {/* Architecture Flow Diagram */}
      <section style={{ maxWidth: '1060px', margin: '0 auto 70px auto', padding: '0 20px' }}>
        <div style={{
          backgroundColor: '#0f172a',
          border: '1px solid #1e293b',
          borderRadius: '8px',
          padding: '30px 24px'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px' }}>
              Alur Pengiriman Terintegrasi
            </span>
            <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '4px 0 0 0', color: '#f1f5f9' }}>
              Bagaimana Aplikasi Anda Terhubung dengan WA-Blast
            </h3>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '16px',
            alignItems: 'center'
          }}>
            <div style={{ backgroundColor: '#1e293b', padding: '18px', borderRadius: '6px', border: '1px solid #334155' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <Server size={18} style={{ color: '#38bdf8' }} />
                <strong style={{ fontSize: '14px' }}>1. Aplikasi Anda</strong>
              </div>
              <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8', lineHeight: 1.5 }}>
                Billing MikroTik, Toko Online, Webhook, atau CRM Anda memanggil endpoint REST API sederhana.
              </p>
            </div>

            <div style={{ backgroundColor: '#1e293b', padding: '18px', borderRadius: '6px', border: '1px solid #334155' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <Zap size={18} style={{ color: '#eab308' }} />
                <strong style={{ fontSize: '14px' }}>2. Server WA-Blast</strong>
              </div>
              <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8', lineHeight: 1.5 }}>
                Sistem mengantrekan pesan dengan proteksi anti-spam, format multi-device, dan auto-reconnect.
              </p>
            </div>

            <div style={{ backgroundColor: '#1e293b', padding: '18px', borderRadius: '6px', border: '1px solid #334155' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <Smartphone size={18} style={{ color: '#22c55e' }} />
                <strong style={{ fontSize: '14px' }}>3. WhatsApp Penerima</strong>
              </div>
              <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8', lineHeight: 1.5 }}>
                Pesan tagihan, OTP, atau file PDF faktur langsung diterima di WhatsApp ponsel pelanggan dalam hitungan detik.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Fitur Utama */}
      <section id="fitur" style={{ maxWidth: '1060px', margin: '0 auto 80px auto', padding: '0 20px' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h2 style={{ fontSize: '24px', fontWeight: 800, margin: '0 0 8px 0' }}>Fitur Inti Platform</h2>
          <p style={{ color: '#94a3b8', fontSize: '14px', margin: 0 }}>Didesain khusus untuk efisiensi pengiriman pesan notifikasi skala bisnis.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '20px' }}>
          <div style={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', padding: '22px', borderRadius: '6px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '6px', backgroundColor: 'rgba(56, 189, 248, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#38bdf8', marginBottom: '14px' }}>
              <Terminal size={18} />
            </div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 6px 0' }}>REST API Standar</h3>
            <p style={{ margin: 0, fontSize: '13px', color: '#94a3b8', lineHeight: 1.6 }}>
              Dapat dihubungkan dengan bahasa apa saja: Node.js, PHP/Laravel, Python, Golang, atau cURL. Cukup kirim nomor tujuan dan isi teks.
            </p>
          </div>

          <div style={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', padding: '22px', borderRadius: '6px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '6px', backgroundColor: 'rgba(34, 197, 94, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#22c55e', marginBottom: '14px' }}>
              <Smartphone size={18} />
            </div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 6px 0' }}>Dukungan Multi-Device</h3>
            <p style={{ margin: 0, fontSize: '13px', color: '#94a3b8', lineHeight: 1.6 }}>
              Bisa menghubungkan beberapa nomor WhatsApp sekaligus dalam satu akun untuk membagi beban pengiriman notifikasi.
            </p>
          </div>

          <div style={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', padding: '22px', borderRadius: '6px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '6px', backgroundColor: 'rgba(234, 179, 8, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#eab308', marginBottom: '14px' }}>
              <FileText size={18} />
            </div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 6px 0' }}>Kirim PDF & Gambar</h3>
            <p style={{ margin: 0, fontSize: '13px', color: '#94a3b8', lineHeight: 1.6 }}>
              Bisa melampirkan file dokumen PDF (invoice/faktur tagihan) atau gambar bukti pembayaran langsung ke nomor pelanggan.
            </p>
          </div>

          <div style={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', padding: '22px', borderRadius: '6px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '6px', backgroundColor: 'rgba(236, 72, 153, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ec4899', marginBottom: '14px' }}>
              <Webhook size={18} />
            </div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 6px 0' }}>Webhook Dua Arah</h3>
            <p style={{ margin: 0, fontSize: '13px', color: '#94a3b8', lineHeight: 1.6 }}>
              Ketika pelanggan membalas pesan, sistem otomatis meneruskan pesan tersebut ke endpoint webhook aplikasi Anda secara realtime.
            </p>
          </div>

          <div style={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', padding: '22px', borderRadius: '6px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '6px', backgroundColor: 'rgba(99, 102, 241, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#818cf8', marginBottom: '14px' }}>
              <Shield size={18} />
            </div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 6px 0' }}>Filter Whitelist & Anti-Spam</h3>
            <p style={{ margin: 0, fontSize: '13px', color: '#94a3b8', lineHeight: 1.6 }}>
              Dilengkapi antrian pengiriman teratur dengan jeda aman untuk menjaga nomor WhatsApp Anda tetap sehat dan terhindar dari pemblokiran.
            </p>
          </div>

          <div style={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', padding: '22px', borderRadius: '6px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '6px', backgroundColor: 'rgba(14, 165, 233, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#38bdf8', marginBottom: '14px' }}>
              <CreditCard size={18} />
            </div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 6px 0' }}>Pembayaran Otomatis Midtrans</h3>
            <p style={{ margin: 0, fontSize: '13px', color: '#94a3b8', lineHeight: 1.6 }}>
              Perpanjangan langganan otomatis aktif secara instan menggunakan QRIS, Virtual Account bank, atau e-wallet melalui Midtrans.
            </p>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="harga" style={{ maxWidth: '1060px', margin: '0 auto 80px auto', padding: '0 20px' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h2 style={{ fontSize: '24px', fontWeight: 800, margin: '0 0 8px 0' }}>Pilihan Paket Langganan</h2>
          <p style={{ color: '#94a3b8', fontSize: '14px', margin: 0 }}>Harga transparan, tanpa biaya tersembunyi. Aktif seketika setelah pembayaran.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '20px' }}>
          {plans.map((plan) => (
            <div
              key={plan.id}
              style={{
                backgroundColor: '#0f172a',
                border: plan.slug === 'pro' ? '2px solid #2563eb' : '1px solid #1e293b',
                borderRadius: '8px',
                padding: '28px',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative'
              }}
            >
              {plan.slug === 'pro' && (
                <div style={{
                  position: 'absolute',
                  top: '-11px',
                  right: '20px',
                  backgroundColor: '#2563eb',
                  color: '#fff',
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '2px 10px',
                  borderRadius: '4px'
                }}>
                  PALING BANYAK DIGUNAKAN
                </div>
              )}

              <h3 style={{ fontSize: '18px', fontWeight: 800, margin: '0 0 4px 0' }}>{plan.name}</h3>
              <p style={{ color: '#94a3b8', fontSize: '13px', margin: '0 0 20px 0', minHeight: '38px', lineHeight: 1.5 }}>{plan.description}</p>

              <div style={{ marginBottom: '24px' }}>
                <span style={{ fontSize: '28px', fontWeight: 800, color: '#f8fafc' }}>
                  Rp {plan.price.toLocaleString('id-ID')}
                </span>
                <span style={{ color: '#64748b', fontSize: '13px', marginLeft: '6px' }}>/ {plan.durationDays} hari</span>
              </div>

              <div style={{ borderTop: '1px solid #1e293b', paddingTop: '18px', marginBottom: '24px', flex: 1 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {((plan.features as any) || []).map((feat: string, idx: number) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#cbd5e1' }}>
                      <Check size={15} style={{ color: '#10b981', flexShrink: 0 }} />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <Link
                href={session ? "/billing" : "/login"}
                style={{
                  width: '100%',
                  padding: '11px',
                  borderRadius: '6px',
                  backgroundColor: plan.slug === 'pro' ? '#2563eb' : '#1e293b',
                  color: '#fff',
                  border: plan.slug === 'pro' ? 'none' : '1px solid #334155',
                  textAlign: 'center',
                  textDecoration: 'none',
                  fontWeight: 700,
                  fontSize: '13px',
                  display: 'block'
                }}
              >
                {session ? "Pilih & Bayar Paket" : "Mulai Berlangganan"}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid #1e293b', padding: '30px 20px', textAlign: 'center', color: '#64748b', fontSize: '12px' }}>
        <p style={{ margin: 0 }}>© {new Date().getFullYear()} WA-Blast by Rhantech. All rights reserved.</p>
        <p style={{ margin: '4px 0 0 0' }}>Infrastruktur Gateway WhatsApp Mandiri & Pembayaran Terintegrasi Midtrans.</p>
      </footer>
    </div>
  );
}
