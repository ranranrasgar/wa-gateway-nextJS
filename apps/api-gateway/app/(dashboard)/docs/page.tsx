'use client';

import React, { useState, useEffect } from 'react';
import { BookOpen, Copy, Check, Terminal, Code2, Globe, Shield, Send, Webhook, Zap } from 'lucide-react';

export default function ApiDocsPage() {
    const [apiKey, setApiKey] = useState('YOUR_API_KEY_HERE');
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    useEffect(() => {
        fetch('/api/dashboard/settings')
            .then(res => res.json())
            .then(data => {
                if (data.apiKeys && data.apiKeys.length > 0) {
                    setApiKey(data.apiKeys[0].key);
                }
            })
            .catch(() => {});
    }, []);

    const copyToClipboard = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopiedKey(id);
        setTimeout(() => setCopiedKey(null), 2000);
    };

    const nodeCode = `// 1. Kirim Pesan Teks (Node.js / Next.js)
async function sendWhatsApp(to, message) {
  const response = await fetch('https://wa.rhantech.com/api/v1/messages', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ${apiKey}',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      to: to,           // Contoh: '08123456789' atau '628123456789'
      message: message  // Teks pesan WhatsApp
    })
  });
  return await response.json();
}

// Contoh Penggunaan:
sendWhatsApp('08123456789', 'Halo! Tagihan internet Anda sebesar Rp 150.000 sudah terbit.')
  .then(res => console.log('Sukses:', res))
  .catch(err => console.error('Error:', err));`;

    const phpCode = `<?php
// 2. Kirim Pesan Teks (PHP Native / cURL)
function sendWhatsApp($to, $message) {
    $curl = curl_init();
    curl_setopt_array($curl, array(
        CURLOPT_URL => 'https://wa.rhantech.com/api/v1/messages',
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode([
            'to' => $to,
            'message' => $message
        ]),
        CURLOPT_HTTPHEADER => array(
            'Authorization: Bearer ${apiKey}',
            'Content-Type: application/json'
        ),
    ));
    $response = curl_exec($curl);
    curl_close($curl);
    return json_decode($response, true);
}

// Contoh Penggunaan:
$hasil = sendWhatsApp('08123456789', 'Halo dari PHP!');
print_r($hasil);
?>`;

    const mediaCode = `// 3. Kirim File PDF Tagihan / Gambar
await fetch('https://wa.rhantech.com/api/v1/messages', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer ${apiKey}',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    to: '08123456789',
    message: 'Yth. Pelanggan, berikut faktur tagihan Anda.',
    type: 'DOCUMENT', // Pilih: 'DOCUMENT' atau 'IMAGE'
    mediaUrl: 'https://domain-anda.com/invoices/INV-2026.pdf'
  })
});`;

    const curlCode = `# 4. Tes Pengiriman via Terminal (cURL)
curl -X POST https://wa.rhantech.com/api/v1/messages \\
  -H "Authorization: Bearer ${apiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "to": "08123456789",
    "message": "Tes kirim pesan dari cURL WA Blast Rhantech!"
  }'`;

    return (
        <div style={{ paddingBottom: '80px', color: 'var(--foreground)' }}>
            {/* Header */}
            <div style={{ marginBottom: '32px' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', borderRadius: '20px', background: 'rgba(59, 130, 246, 0.12)', color: 'var(--primary)', fontSize: '13px', fontWeight: 600, marginBottom: '12px' }}>
                    <BookOpen size={16} />
                    <span>Dokumentasi & Panduan Integrasi</span>
                </div>
                <h1 style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.8px', margin: 0 }}>
                    Panduan Integrasi REST API WA Blast
                </h1>
                <p style={{ color: 'var(--muted-light)', fontSize: '14px', marginTop: '6px' }}>
                    Hubungkan sistem aplikasi Anda (Billing ISP, Toko Online, Webhook, CRM) dengan server WhatsApp Gateway Rhantech.
                </p>
            </div>

            {/* Quick Credentials Card */}
            <div style={{ background: 'var(--card)', border: '1px solid var(--card-border)', borderRadius: '16px', padding: '24px', marginBottom: '28px', boxShadow: 'var(--shadow-card)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                    <Shield size={20} style={{ color: 'var(--accent-cyan)' }} />
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>Kredensial API Akun Anda</h3>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                    <div style={{ background: 'var(--surface-inset)', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--card-border)' }}>
                        <span style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase' }}>Gateway URL (Base URL)</span>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                            <code style={{ color: 'var(--accent-cyan)', fontSize: '14px', fontFamily: 'monospace' }}>https://wa.rhantech.com</code>
                            <button onClick={() => copyToClipboard('https://wa.rhantech.com', 'url')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-light)' }}>
                                {copiedKey === 'url' ? <Check size={16} style={{ color: 'var(--accent-emerald)' }} /> : <Copy size={16} />}
                            </button>
                        </div>
                    </div>

                    <div style={{ background: 'var(--surface-inset)', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--card-border)' }}>
                        <span style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase' }}>API Key Anda</span>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                            <code style={{ color: 'var(--accent-emerald)', fontSize: '13px', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '240px' }}>{apiKey}</code>
                            <button onClick={() => copyToClipboard(apiKey, 'key')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-light)' }}>
                                {copiedKey === 'key' ? <Check size={16} style={{ color: 'var(--accent-emerald)' }} /> : <Copy size={16} />}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Step by Step Guide */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '32px' }}>
                <div style={{ background: 'var(--card)', border: '1px solid var(--card-border)', borderRadius: '14px', padding: '18px', boxShadow: 'var(--shadow-card)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                        <span style={{ width: '26px', height: '26px', borderRadius: '50%', background: '#3b82f6', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700 }}>1</span>
                        <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600 }}>Hubungkan Nomor WA</h4>
                    </div>
                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--muted-light)' }}>
                        Buka menu <b>Devices</b>, buat nama perangkat, lalu scan QR Code menggunakan WhatsApp di HP Anda.
                    </p>
                </div>

                <div style={{ background: 'var(--card)', border: '1px solid var(--card-border)', borderRadius: '14px', padding: '18px', boxShadow: 'var(--shadow-card)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                        <span style={{ width: '26px', height: '26px', borderRadius: '50%', background: '#10b981', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700 }}>2</span>
                        <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600 }}>Gunakan API Key</h4>
                    </div>
                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--muted-light)' }}>
                        Pasang API Key pada header HTTP request aplikasi Anda: <code>Authorization: Bearer [API_KEY]</code>.
                    </p>
                </div>

                <div style={{ background: 'var(--card)', border: '1px solid var(--card-border)', borderRadius: '14px', padding: '18px', boxShadow: 'var(--shadow-card)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                        <span style={{ width: '26px', height: '26px', borderRadius: '50%', background: '#8b5cf6', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700 }}>3</span>
                        <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600 }}>Kirim Pesan Otomatis</h4>
                    </div>
                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--muted-light)' }}>
                        Kirimkan payload JSON berisi nomor tujuan dan teks/media ke endpoint <code>/api/v1/messages</code>.
                    </p>
                </div>
            </div>

            {/* Code Snippets Section */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {/* Node.js */}
                <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '16px', overflow: 'hidden' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px', background: '#1e293b', color: '#f8fafc' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
                            <Code2 size={16} style={{ color: '#60a5fa' }} />
                            <span>Node.js / Next.js / JavaScript (Fetch API)</span>
                        </div>
                        <button onClick={() => copyToClipboard(nodeCode, 'node')} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1', padding: '4px 10px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px' }}>
                            {copiedKey === 'node' ? <Check size={14} style={{ color: '#4ade80' }} /> : <Copy size={14} />}
                            <span>{copiedKey === 'node' ? 'Tersalin' : 'Salin Kode'}</span>
                        </button>
                    </div>
                    <pre style={{ margin: 0, padding: '20px', fontSize: '13px', color: '#cbd5e1', overflowX: 'auto', fontFamily: 'monospace', lineHeight: 1.6 }}>
                        {nodeCode}
                    </pre>
                </div>

                {/* PHP */}
                <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '16px', overflow: 'hidden' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px', background: '#1e293b', color: '#f8fafc' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
                            <Code2 size={16} style={{ color: '#a78bfa' }} />
                            <span>PHP (cURL Standar / Laravel)</span>
                        </div>
                        <button onClick={() => copyToClipboard(phpCode, 'php')} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1', padding: '4px 10px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px' }}>
                            {copiedKey === 'php' ? <Check size={14} style={{ color: '#4ade80' }} /> : <Copy size={14} />}
                            <span>{copiedKey === 'php' ? 'Tersalin' : 'Salin Kode'}</span>
                        </button>
                    </div>
                    <pre style={{ margin: 0, padding: '20px', fontSize: '13px', color: '#cbd5e1', overflowX: 'auto', fontFamily: 'monospace', lineHeight: 1.6 }}>
                        {phpCode}
                    </pre>
                </div>

                {/* Media / Invoice PDF */}
                <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '16px', overflow: 'hidden' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px', background: '#1e293b', color: '#f8fafc' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
                            <Send size={16} style={{ color: '#34d399' }} />
                            <span>Kirim Tagihan PDF / Gambar Promo (Media File)</span>
                        </div>
                        <button onClick={() => copyToClipboard(mediaCode, 'media')} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1', padding: '4px 10px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px' }}>
                            {copiedKey === 'media' ? <Check size={14} style={{ color: '#4ade80' }} /> : <Copy size={14} />}
                            <span>{copiedKey === 'media' ? 'Tersalin' : 'Salin Kode'}</span>
                        </button>
                    </div>
                    <pre style={{ margin: 0, padding: '20px', fontSize: '13px', color: '#cbd5e1', overflowX: 'auto', fontFamily: 'monospace', lineHeight: 1.6 }}>
                        {mediaCode}
                    </pre>
                </div>

                {/* cURL */}
                <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '16px', overflow: 'hidden' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px', background: '#1e293b', color: '#f8fafc' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
                            <Terminal size={16} style={{ color: '#fbbf24' }} />
                            <span>Terminal Linux / Bash (cURL)</span>
                        </div>
                        <button onClick={() => copyToClipboard(curlCode, 'curl')} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1', padding: '4px 10px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px' }}>
                            {copiedKey === 'curl' ? <Check size={14} style={{ color: '#4ade80' }} /> : <Copy size={14} />}
                            <span>{copiedKey === 'curl' ? 'Tersalin' : 'Salin Kode'}</span>
                        </button>
                    </div>
                    <pre style={{ margin: 0, padding: '20px', fontSize: '13px', color: '#cbd5e1', overflowX: 'auto', fontFamily: 'monospace', lineHeight: 1.6 }}>
                        {curlCode}
                    </pre>
                </div>

                {/* Webhook Guide */}
                <div style={{ background: 'var(--card)', border: '1px solid var(--card-border)', borderRadius: '16px', padding: '24px', boxShadow: 'var(--shadow-card)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                        <Webhook size={20} style={{ color: '#ec4899' }} />
                        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>Menerima Balasan Chat (Webhook Inbound)</h3>
                    </div>
                    <p style={{ color: 'var(--muted-light)', fontSize: '14px', lineHeight: 1.6 }}>
                        Jika Anda ingin aplikasi Anda dapat menerima balasan pesan otomatis dari pelanggan saat mereka membalas pesan WhatsApp:
                    </p>
                    <ol style={{ color: 'var(--text-secondary)', fontSize: '13px', paddingLeft: '20px', lineHeight: 1.8 }}>
                        <li>Buka menu <b>Settings</b> pada dashboard ini, lalu masukkan URL Webhook endpoint sistem Anda.</li>
                        <li>Server kami akan mengirimkan HTTP POST secara otomatis dengan payload berisi data pesan (nomor pengirim, teks pesan, timestamp).</li>
                        <li>Sistem Anda tinggal merespons status HTTP <code>200 OK</code>.</li>
                    </ol>
                </div>
            </div>
        </div>
    );
}

