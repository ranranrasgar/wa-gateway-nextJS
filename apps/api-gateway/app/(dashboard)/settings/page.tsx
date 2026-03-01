'use client';
import { 
  Shield, 
  Key, 
  Globe, 
  Bell, 
  Webhook,
  Save,
  Copy,
  RefreshCw,
  Eye,
  EyeOff,
  Check,
  ExternalLink,
  Book,
  Activity,
  HardDrive,
  Trash2,
  Database
} from 'lucide-react';
import { useState, useEffect } from 'react';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('api');
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [events, setEvents] = useState({
    receipts: true,
    messages: true,
    status: false,
    any: true
  });
  const [autoDownload, setAutoDownload] = useState(true);
  const [retentionDays, setRetentionDays] = useState(30);
  const [savingStorage, setSavingStorage] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/dashboard/settings');
      if (!res.ok) throw new Error('Failed to load settings');
      const data = await res.json();
      if (data.apiKeys?.[0]) {
        setApiKey(data.apiKeys[0].key);
      }
      if (data.webhooks?.[0]) {
        setWebhookUrl(data.webhooks[0].url);
        try {
          const evts = JSON.parse(data.webhooks[0].events);
          setEvents({
            receipts: evts.includes('receipts') || evts.includes('all'),
            messages: evts.includes('messages') || evts.includes('all'),
            status: evts.includes('status') || evts.includes('all'),
            any: evts.includes('all') || evts.length === 0
          });
        } catch(e) {}
      }
      setAutoDownload(data.autoDownloadMedia ?? true);
      setRetentionDays(data.mediaRetentionDays ?? 30);
    } catch (err) {
      console.error('Settings fetch error:', err);
    }
  };

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 3000);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(apiKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    showToast('API Key copied to clipboard');
  };

  const handleRefreshKey = async () => {
    if (!confirm('Refreshing your API key will immediately invalidate the current one. Continue?')) return;
    setRefreshing(true);
    try {
      const res = await fetch('/api/dashboard/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'refresh_apikey' })
      });
      const data = await res.json();
      if (data.apiKey) {
        setApiKey(data.apiKey);
        setShowApiKey(true);
        showToast('API Key refreshed successfully');
      }
    } catch (e) {
      showToast('Failed to refresh API Key', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const handleSaveWebhook = async () => {
    setSaving(true);
    try {
      const eventList = [];
      if (events.any) eventList.push('all');
      else {
        if (events.receipts) eventList.push('receipts');
        if (events.messages) eventList.push('messages');
        if (events.status) eventList.push('status');
      }

      const res = await fetch('/api/dashboard/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          action: 'save_webhook',
          url: webhookUrl,
          events: eventList
        })
      });
      
      if (!res.ok) throw new Error('Failed to save');
      
      showToast('Webhook settings saved successfully!');
    } catch (e) {
      showToast('Failed to save webhook settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveStorage = async () => {
    setSavingStorage(true);
    try {
      const res = await fetch('/api/dashboard/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          action: 'save_media_settings',
          autoDownload,
          retentionDays
        })
      });
      if (!res.ok) throw new Error('Failed to save');
      showToast('Storage settings updated successfully!');
    } catch (e) {
      showToast('Failed to update storage settings', 'error');
    } finally {
      setSavingStorage(false);
    }
  };

  const sections = [
    { id: 'api', name: 'API Configuration', icon: Key },
    { id: 'webhook', name: 'Webhooks', icon: Webhook },
    { id: 'storage', name: 'Storage & Media', icon: Database },
    { id: 'security', name: 'Security', icon: Shield },
    { id: 'guide', name: 'Integration Guide', icon: Book },
  ];

  return (
    <div>
      {/* Toast Notification */}
      {message.text && (
        <div style={{
          position: 'fixed',
          top: '24px',
          right: '24px',
          padding: '12px 24px',
          borderRadius: '12px',
          background: message.type === 'error' ? 'var(--danger)' : 'var(--success)',
          color: 'white',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
          zIndex: 1000,
          animation: 'slideIn 0.3s ease-out'
        }}>
          {message.text}
        </div>
      )}

      <header style={{ marginBottom: '40px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: 700, marginBottom: '8px' }}>System Settings</h1>
        <p style={{ color: 'var(--muted)' }}>Configure your gateway endpoints, security protocols, and API access.</p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '48px' }}>
        {/* Navigation Sidebar */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {sections.map((sec) => (
            <button 
              key={sec.id} 
              onClick={() => setActiveTab(sec.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                borderRadius: '10px',
                background: activeTab === sec.id ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
                color: activeTab === sec.id ? 'var(--primary)' : 'var(--muted)',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: '14px',
                fontWeight: 500,
                transition: 'all 0.2s'
              }}
            >
              <sec.icon size={18} />
              {sec.name}
            </button>
          ))}
        </nav>

        {/* content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {/* API Keys Section */}
          {activeTab === 'api' && (
            <section className="glass-card" style={{ padding: '32px' }}>
              <h3 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Key size={20} color="var(--primary)" /> API Credentials
              </h3>
              
              <div style={{ marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <label style={{ fontSize: '13px', color: 'var(--muted)' }}>Production API Key</label>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <div style={{ 
                    flex: 1, 
                    background: 'rgba(255,255,255,0.03)', 
                    border: '1px solid var(--card-border)',
                    padding: '12px 16px',
                    borderRadius: '10px',
                    fontFamily: 'monospace',
                    fontSize: '14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    overflow: 'hidden'
                  }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {showApiKey ? apiKey : '••••••••••••••••••••••••••••••••••••••••'}
                    </span>
                    <button onClick={() => setShowApiKey(!showApiKey)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', padding: '4px' }}>
                      {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <button className="btn" onClick={handleCopy} style={{ background: 'var(--card-border)', color: 'white' }}>
                    {copied ? <Check size={18} color="var(--success)" /> : <Copy size={18} />}
                  </button>
                  <button className="btn" onClick={handleRefreshKey} disabled={refreshing} style={{ background: 'rgba(59, 130, 246, 0.1)', color: 'var(--primary)' }}>
                    <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
                  </button>
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', color: 'var(--muted)', marginBottom: '8px' }}>Gateway Server URL</label>
                <div style={{ 
                  background: 'rgba(255,255,255,0.03)', 
                  border: '1px solid var(--card-border)',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  fontFamily: 'monospace',
                  fontSize: '14px',
                  color: 'var(--success)'
                }}>
                  {typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', color: 'var(--muted)', marginBottom: '8px' }}>Base API v1 Endpoint</label>
                <div style={{ 
                  background: 'rgba(255,255,255,0.03)', 
                  border: '1px solid var(--card-border)',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  fontFamily: 'monospace',
                  fontSize: '14px',
                  color: 'var(--primary)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  {typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/api/v1
                  <ExternalLink size={14} />
                </div>
              </div>
            </section>
          )}

          {/* Webhook Section */}
          {activeTab === 'webhook' && (
            <section className="glass-card" style={{ padding: '32px' }}>
              <h3 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Webhook size={20} color="var(--accent)" /> Callback Webhook
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', color: 'var(--muted)', marginBottom: '8px' }}>Webhook URL (HTTPS Recommended)</label>
                  <input 
                    type="text" 
                    value={webhookUrl} 
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder="https://your-app.com/api/webhooks/whatsapp" 
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid var(--card-border)',
                      padding: '12px 16px',
                      borderRadius: '10px',
                      color: 'white',
                      outline: 'none',
                      fontSize: '14px'
                    }} 
                  />
                  <p style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '8px' }}>
                    Gateway will send POST requests to this URL for the events selected below.
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <p style={{ fontSize: '13px', color: 'white', fontWeight: 600 }}>Subscribe to Events:</p>
                  
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                      <input 
                        type="checkbox" 
                        checked={events.any} 
                        onChange={(e) => setEvents({...events, any: e.target.checked})}
                        style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }} 
                      />
                      <span style={{ fontSize: '14px' }}>All Events (*)</span>
                    </label>

                    {!events.any && (
                      <>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                          <input 
                            type="checkbox" 
                            checked={events.receipts} 
                            onChange={(e) => setEvents({...events, receipts: e.target.checked})}
                            style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }} 
                          />
                          <span style={{ fontSize: '14px' }}>Delivery Receipts</span>
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                          <input 
                            type="checkbox" 
                            checked={events.messages} 
                            onChange={(e) => setEvents({...events, messages: e.target.checked})}
                            style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }} 
                          />
                          <span style={{ fontSize: '14px' }}>Incoming Messages</span>
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                          <input 
                            type="checkbox" 
                            checked={events.status} 
                            onChange={(e) => setEvents({...events, status: e.target.checked})}
                            style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }} 
                          />
                          <span style={{ fontSize: '14px' }}>Status Updates</span>
                        </label>
                      </>
                    )}
                  </div>
                </div>

                <button className="btn btn-primary" onClick={handleSaveWebhook} disabled={saving} style={{ width: 'fit-content' }}>
                  {saving ? <RefreshCw size={18} className="animate-spin" /> : <Save size={18} />} 
                  Save Webhook Configuration
                </button>
              </div>
            </section>
          )}
          {/* Storage Section */}
          {activeTab === 'storage' && (
            <section className="glass-card" style={{ padding: '32px' }}>
              <h3 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Database size={20} color="var(--primary)" /> Storage & Maintenance
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <div>
                      <h4 style={{ fontSize: '15px', fontWeight: 600, color: 'white' }}>Auto-Download Media</h4>
                      <p style={{ fontSize: '13px', color: 'var(--muted)' }}>Automatically save images and videos to server storage when received.</p>
                    </div>
                    <label style={{ position: 'relative', display: 'inline-block', width: '50px', height: '26px' }}>
                      <input 
                        type="checkbox" 
                        checked={autoDownload}
                        onChange={(e) => setAutoDownload(e.target.checked)}
                        style={{ opacity: 0, width: 0, height: 0 }} 
                      />
                      <span style={{
                        position: 'absolute',
                        cursor: 'pointer',
                        top: 0, left: 0, right: 0, bottom: 0,
                        backgroundColor: autoDownload ? 'var(--primary)' : '#333',
                        transition: '.4s',
                        borderRadius: '34px'
                      }}>
                        <span style={{
                          position: 'absolute',
                          height: '18px', width: '18px',
                          left: autoDownload ? '28px' : '4px',
                          bottom: '4px',
                          backgroundColor: 'white',
                          transition: '.4s',
                          borderRadius: '50%'
                        }}></span>
                      </span>
                    </label>
                  </div>
                  <div style={{ padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--card-border)', fontSize: '12px', color: 'var(--muted)' }}>
                    {autoDownload ? 
                      '✅ Media will be instantly available in the dashboard.' : 
                      '⚠️ Media will only be downloaded when you click "Preview" (Saves disk space).'}
                  </div>
                </div>

                <div>
                  <h4 style={{ fontSize: '15px', fontWeight: 600, color: 'white', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Trash2 size={16} color="var(--danger)" /> Auto Clean-Up
                  </h4>
                  <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '16px' }}>Automatically delete media files older than a certain period.</p>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <select 
                      value={retentionDays}
                      onChange={(e) => setRetentionDays(parseInt(e.target.value))}
                      style={{
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid var(--card-border)',
                        padding: '10px 16px',
                        borderRadius: '10px',
                        color: 'white',
                        outline: 'none',
                        fontSize: '14px',
                        cursor: 'pointer'
                      }}
                    >
                      <option value={7}>7 Days</option>
                      <option value={14}>14 Days</option>
                      <option value={30}>30 Days (Recommended)</option>
                      <option value={90}>90 Days</option>
                      <option value={0}>Never (Not Recommended)</option>
                    </select>
                    <span style={{ fontSize: '14px', color: 'var(--muted)' }}>Retention Period</span>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--card-border)', paddingTop: '24px' }}>
                  <button className="btn btn-primary" onClick={handleSaveStorage} disabled={savingStorage} style={{ width: 'fit-content' }}>
                    {savingStorage ? <RefreshCw size={18} className="animate-spin" /> : <Save size={18} />} 
                    Save Storage Configuration
                  </button>
                </div>
              </div>
            </section>
          )}


          {/* Security Section */}
          {activeTab === 'security' && (
            <section className="glass-card" style={{ padding: '32px' }}>
              <h3 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Shield size={20} color="var(--success)" /> Security Settings
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', color: 'var(--muted)', marginBottom: '8px' }}>IP Whitelist (Optional)</label>
                  <input 
                    type="text" 
                    placeholder="e.g. 192.168.1.1, 10.0.0.1" 
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid var(--card-border)',
                      padding: '12px 16px',
                      borderRadius: '10px',
                      color: 'white',
                      outline: 'none',
                      fontSize: '14px'
                    }} 
                  />
                  <p style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '8px' }}>
                    Only allow API requests from these IP addresses. Leave blank to allow all.
                  </p>
                </div>

                <div style={{ 
                  marginTop: '16px', 
                  padding: '24px', 
                  borderRadius: '16px', 
                  border: '1px solid rgba(239, 68, 68, 0.2)',
                  background: 'rgba(239, 68, 68, 0.05)'
                }}>
                  <h4 style={{ color: 'var(--danger)', fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>Danger Zone</h4>
                  <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '20px' }}>
                    Resetting API credentials will immediately block all external integrations.
                  </p>
                  <button className="btn" style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                    Revoke All Active Tokens
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Integration Guide Section */}
          {activeTab === 'guide' && (
            <section className="glass-card" style={{ padding: '32px' }}>
              <h3 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Book size={20} color="var(--secondary)" /> Integration Guide
              </h3>
              
              <div style={{ fontSize: '14px', lineHeight: '1.6', color: 'var(--muted)' }}>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '24px', borderRadius: '16px', border: '1px solid var(--card-border)', marginBottom: '24px' }}>
                  <p style={{ color: 'white', fontWeight: 600, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Activity size={18} color="var(--primary)" /> Sending from Billing App (NOCR)
                  </p>
                  <p style={{ marginBottom: '16px' }}>Use this JSON payload to send billing notifications from <code>https://noc.rhantech.com</code>:</p>
                  <pre style={{ fontSize: '12px', background: '#000', padding: '16px', borderRadius: '8px', overflowX: 'auto', border: '1px solid #333' }}>
{`POST ${typeof window !== 'undefined' ? window.location.origin : ''}/api/v1/messages
Headers: {
  'Authorization': 'Bearer YOUR_API_KEY',
  'Content-Type': 'application/json'
}
Body: {
  "to": "6285551234100",
  "message": "Tagihan NOCR Anda sudah terbit."
}`}
                  </pre>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '24px', borderRadius: '16px', border: '1px solid var(--card-border)' }}>
                  <p style={{ color: 'white', fontWeight: 600, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Globe size={18} color="var(--accent)" /> Handling Webhook Callback
                  </p>
                  <p style={{ marginBottom: '8px' }}>Aplikasi billing Anda harus menyediakan endpoint (misal: <code>/api/whatsapp-callback</code>) untuk menerima data ini:</p>
                  <pre style={{ fontSize: '12px', background: '#000', padding: '16px', borderRadius: '8px', overflowX: 'auto', border: '1px solid #333' }}>
{`// Payload yang akan dikirim Gateway ke noc.rhantech.com:
{
  "event": "message.received",
  "data": {
    "from": "628555...",
    "text": "Saya sudah bayar tagihannya",
    "timestamp": "2026-02-15..."
  }
}`}
                  </pre>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
      <style jsx>{`
        .animate-spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
      `}</style>
    </div>
  );
}
