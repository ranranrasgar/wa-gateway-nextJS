'use client';
import { useState, useEffect, useRef } from 'react';
import {
  Smartphone,
  Plus,
  RefreshCw,
  Trash2,
  QrCode,
  CheckCircle2,
  XCircle,
  MoreVertical,
  ExternalLink,
  Loader2
} from 'lucide-react';
import QRCode from 'react-qr-code';

interface Device {
  id: string;
  deviceName: string;
  phone: string | null;
  status: 'CONNECTED' | 'SCANNING' | 'DISCONNECTED' | 'BANNED';
  updatedAt: string;
  currentLoad: number;
}

export default function DevicesPage() {
  const [showQR, setShowQR] = useState(false);
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [qrContent, setQrContent] = useState<string | null>(null);
  const [pollingStatus, setPollingStatus] = useState<string>('');

  const [error, setError] = useState<string | null>(null);

  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchDevices = async () => {
    try {
      const res = await fetch('/api/v1/devices');
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || `Error ${res.status}: Failed to fetch devices`);
        return;
      }

      if (Array.isArray(data)) {
        setDevices(data);
        setError(null);
      }
    } catch (err: any) {
      console.error('Failed to fetch devices:', err);
      setError('Network error or server is down');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
    // Auto refresh disabled to reduce server load
    // const interval = setInterval(fetchDevices, 5000);
    // return () => clearInterval(interval);
  }, []);

  const startNewSession = async () => {
    try {
      setError(null);
      setPollingStatus('Creating device...');
      const res = await fetch('/api/v1/devices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: `Node ${devices.length + 1}` })
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to create device');
        return;
      }

      setCurrentSessionId(data.id);
      setShowQR(true);
      startPollingQR(data.id);
    } catch (err: any) {
      console.error('Failed to start session:', err);
      setError('Failed to start session: Network error');
    }
  };

  const startPollingQR = (id: string) => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);

    setPollingStatus('Initializing...');

    pollIntervalRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/v1/devices/${id}/qr`);
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setPollingStatus(data.error || 'Retrying...');
          return;
        }
        const data = await res.json();

        if (data.qr) {
          setQrContent(data.qr);
          setPollingStatus('Ready to scan');
        } else if (data.status === 'CONNECTED') {
          setPollingStatus('Connected!');
          setShowQR(false);
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          fetchDevices();
        } else {
          setPollingStatus(data.message || 'Waiting for QR...');
        }
      } catch (err) {
        setPollingStatus('Retrying...');
      }
    }, 2000);
  };

  const stopPolling = () => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    setQrContent(null);
    setCurrentSessionId(null);
  };

  const handleDeleteDevice = async (id: string) => {
    if (!confirm('Are you sure you want to delete this device? This will log out the session.')) return;

    try {
      const res = await fetch(`/api/v1/devices/${id}`, {
        method: 'DELETE'
      });

      const data = await res.json();
      if (res.ok) {
        setDevices(prev => prev.filter(d => d.id !== id));
        if (currentSessionId === id) stopPolling();
      } else {
        alert(data.error || 'Failed to delete device');
      }
    } catch (err) {
      alert('Network error');
    }
  };

  return (
    <div>
      <header style={{ marginBottom: '40px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: 700, marginBottom: '8px' }}>WhatsApp Devices</h1>
          <p style={{ color: 'var(--muted)' }}>Manage your connected sessions and pairing status.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn" onClick={fetchDevices} disabled={loading} style={{ background: 'var(--card-border)' }}>
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button className="btn btn-primary" onClick={startNewSession}>
            <Plus size={18} /> Add New Device
          </button>
        </div>
      </header>

      {error && (
        <div style={{
          background: 'rgba(239, 68, 68, 0.1)',
          border: '1px solid rgba(239, 68, 68, 0.2)',
          color: '#ef4444',
          padding: '12px 16px',
          borderRadius: '12px',
          marginBottom: '24px',
          fontSize: '14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <XCircle size={18} />
            <span>{error}</span>
          </div>
          {(error.toLowerCase().includes('paket') || error.toLowerCase().includes('langganan')) && (
            <a
              href="/billing"
              style={{
                background: '#2563eb',
                color: '#fff',
                padding: '6px 14px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 600,
                textDecoration: 'none',
                whiteSpace: 'nowrap'
              }}
            >
              Menu Paket & Langganan &rarr;
            </a>
          )}
        </div>
      )}

      {/* QR Modal Overlay */}
      {showQR && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(5, 7, 10, 0.8)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }} onClick={() => {
          setShowQR(false);
          stopPolling();
        }}>
          <div className="glass-card" style={{
            width: '400px',
            padding: '32px',
            textAlign: 'center',
            background: '#0a0e14',
            borderColor: 'rgba(255,255,255,0.1)'
          }} onClick={e => e.stopPropagation()}>
            <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px' }}>Scan QR Code</h2>

            <div style={{
              background: 'white',
              padding: '24px',
              borderRadius: '20px',
              marginBottom: '24px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 10px 25px rgba(0,0,0,0.5)'
            }}>
              {qrContent ? (
                <QRCode
                  value={qrContent}
                  size={260}
                  style={{ height: "auto", maxWidth: "100%", width: "260px" }}
                />
              ) : (
                <div style={{ textAlign: 'center' }}>
                  <Loader2 className="animate-spin" size={48} color="var(--primary)" />
                  <p style={{ marginTop: '12px', fontSize: '12px', color: '#64748b' }}>Generating QR...</p>
                </div>
              )}
            </div>

            <p style={{ fontSize: '14px', color: 'var(--muted)', marginBottom: '8px' }}>
              {pollingStatus}
            </p>
            <p style={{ fontSize: '12px', color: 'var(--muted)', marginBottom: '32px' }}>
              Open WhatsApp on your phone, go to Linked Devices and scan this code.
            </p>
            <button className="btn" style={{ background: 'var(--card-border)', color: 'white', width: '100%' }} onClick={() => {
              setShowQR(false);
              stopPolling();
            }}>
              Cancel Connection
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gap: '20px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '100px' }}>
            <Loader2 className="animate-spin" size={48} color="var(--primary)" />
          </div>
        ) : (
          devices.map((device) => (
            <div key={device.id} className="glass-card" style={{
              padding: '20px 24px',
              display: 'flex',
              alignItems: 'center',
              gap: '24px'
            }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '14px',
                background: 'rgba(255,255,255,0.03)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: device.status === 'CONNECTED' ? 'var(--success)' : 'var(--muted)'
              }}>
                <Smartphone size={28} />
              </div>

              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 600 }}>{device.deviceName}</h3>
                  <span className={`status-badge ${device.status === 'CONNECTED' ? 'status-connected' :
                    device.status === 'SCANNING' ? 'status-scanning' : 'status-disconnected'
                    }`}>
                    {device.status}
                  </span>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--muted)' }}>{device.phone || 'Ready to pair'}</p>
              </div>

              <div style={{ display: 'flex', gap: '40px', paddingRight: '40px', borderRight: '1px solid var(--card-border)' }}>
                <div>
                  <p style={{ fontSize: '11px', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>Last Updated</p>
                  <p style={{ fontSize: '13px', fontWeight: 500 }}>{new Date(device.updatedAt).toLocaleTimeString()}</p>
                </div>
                <div>
                  <p style={{ fontSize: '11px', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>Load</p>
                  <p style={{ fontSize: '13px', fontWeight: 500 }}>{device.currentLoad} msg/min</p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                {device.status !== 'CONNECTED' && (
                  <button
                    className="btn btn-primary"
                    style={{ padding: '8px 16px', fontSize: '12px' }}
                    onClick={() => {
                      setCurrentSessionId(device.id);
                      setShowQR(true);
                      startPollingQR(device.id);
                    }}
                  >
                    Scan QR
                  </button>
                )}
                <button className="btn" style={{ padding: '10px', background: 'rgba(255,255,255,0.03)' }} title="Restart Session">
                  <RefreshCw size={18} />
                </button>
                <button
                  className="btn"
                  style={{ padding: '10px', background: 'rgba(239, 68, 68, 0.05)', color: 'var(--danger)' }}
                  title="Delete Device"
                  onClick={() => handleDeleteDevice(device.id)}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))
        )}

        {/* Empty State / Add Card */}
        {!loading && devices.length === 0 && (
          <div style={{
            border: '2px dashed var(--card-border)',
            borderRadius: '16px',
            padding: '40px',
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--primary)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--card-border)'}
            onClick={startNewSession}
          >
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: 'rgba(59, 130, 246, 0.1)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px'
            }}>
              <Plus size={24} />
            </div>
            <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '4px' }}>Register New Service Node</h4>
            <p style={{ fontSize: '13px', color: 'var(--muted)' }}>Scale your gateway by adding more WhatsApp instances.</p>
          </div>
        )}
      </div>

      <style jsx>{`
        .animate-spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
