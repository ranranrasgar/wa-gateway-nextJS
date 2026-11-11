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
  Database,
  Plus,
  ShieldCheck
} from 'lucide-react';
import { useState, useEffect } from 'react';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('api');
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const [newKeyName, setNewKeyName] = useState('');
  const [webhooks, setWebhooks] = useState<any[]>([]);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);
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
  const [hasActivePlan, setHasActivePlan] = useState<boolean>(true);
  const [activePlanName, setActivePlanName] = useState<string | null>(null);
  const [ipWhitelist, setIpWhitelist] = useState('');
  const [savingSecurity, setSavingSecurity] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [baseUrl, setBaseUrl] = useState('');

  useEffect(() => {
    setBaseUrl(window.location.origin);
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/dashboard/settings');
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to load settings');
      }
      const data = await res.json();
      setApiKeys(data.apiKeys || []);
      setHasActivePlan(data.hasActivePlan ?? true);
      setActivePlanName(data.activePlanName || null);
      if (data.apiKeys?.[0]) {
        setIpWhitelist(data.apiKeys[0].ipWhitelist || '');
      }
      setWebhooks(data.webhooks || []);
      setAutoDownload(data.autoDownloadMedia ?? true);
      setRetentionDays(data.mediaRetentionDays ?? 30);
    } catch (err: any) {
      console.error('Settings fetch error:', err);
      showToast(err.message || 'Failed to load settings', 'error');
    }
  };

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 3000);
  };

  const handleCopy = (id: string, key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedKeyId(id);
    setTimeout(() => setCopiedKeyId(null), 2000);
    showToast('API Key copied to clipboard');
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return showToast('Please enter a name for the key', 'error');

    setRefreshing(true);
    try {
      const res = await fetch('/api/dashboard/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_apikey',
          name: newKeyName
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast('New API Key generated successfully');
        setNewKeyName('');
        fetchSettings();
      } else {
        throw new Error(data.error || data.message || 'Failed to generate API Key');
      }
    } catch (e: any) {
      showToast(e.message || 'Failed to generate API Key', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const handleDeleteKey = async (id: string) => {
    if (!confirm('Warning: Deleting this key will instantly block any applications using it. Are you sure?')) return;

    try {
      const res = await fetch('/api/dashboard/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete_apikey',
          id
        })
      });
      if (res.ok) {
        showToast('API Key revoked');
        fetchSettings();
      } else {
        throw new Error('Failed to revoke API Key');
      }
    } catch (e: any) {
      showToast(e.message || 'Failed to revoke API Key', 'error');
    }
  };

  const toggleReveal = (id: string) => {
    setRevealedKeys(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const maskKey = (key: string) => {
    if (key.length <= 16) return key;
    return `${key.substring(0, 12)}...${key.substring(key.length - 4)}`;
  };

  const handleAddWebhook = async () => {
    if (!webhookUrl) return showToast('Please enter a Webhook URL', 'error');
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

      if (!res.ok) throw new Error('Failed to add');

      setWebhookUrl('');
      fetchSettings();
      showToast('Webhook added successfully!');
    } catch (e) {
      showToast('Failed to add webhook', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteWebhook = async (id: string) => {
    if (!confirm('Are you sure you want to delete this webhook?')) return;
    try {
      const res = await fetch('/api/dashboard/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete_webhook',
          id
        })
      });
      if (!res.ok) throw new Error('Failed to delete');
      fetchSettings();
      showToast('Webhook deleted');
    } catch (e) {
      showToast('Failed to delete webhook', 'error');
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

  const handleSaveSecurity = async () => {
    setSavingSecurity(true);
    try {
      const res = await fetch('/api/dashboard/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_security',
          ipWhitelist
        })
      });
      if (!res.ok) throw new Error('Failed to save');
      showToast('Security settings updated successfully!');
    } catch (e) {
      showToast('Failed to update security settings', 'error');
    } finally {
      setSavingSecurity(false);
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
              <h3 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Key size={20} color="var(--primary)" /> Tenant API Keys
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '24px' }}>
                Manage keys for your external applications (Billing, Clinic, etc.) to access this tenant's API.
              </p>

              {/* Warning jika paket langganan belum aktif */}
              {!hasActivePlan && (
                <div style={{
                  background: 'rgba(239, 68, 68, 0.08)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  borderRadius: '10px',
                  padding: '16px 20px',
                  marginBottom: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '16px',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '38px', height: '38px', borderRadius: '8px',
                      background: 'rgba(239, 68, 68, 0.15)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#f87171', flexShrink: 0
                    }}>
                      <Shield size={20} />
                    </div>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: '#f87171' }}>
                        Paket Langganan Belum Aktif
                      </div>
                      <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#94a3b8' }}>
                        Pelanggan baru dapat membuat API Key setelah mengaktifkan paket (tersedia paket gratis Rp 0 atau berbayar).
                      </p>
                    </div>
                  </div>
                  <a
                    href="/billing"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: '#2563eb',
                      color: '#ffffff',
                      padding: '8px 16px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: 600,
                      textDecoration: 'none',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    Pilih / Aktifkan Paket &rarr;
                  </a>
                </div>
              )}

              {/* Create New Key Form */}
              <form onSubmit={handleCreateKey} style={{
                display: 'flex',
                gap: '12px',
                marginBottom: '32px',
                padding: '20px',
                background: 'var(--tint-subtle)',
                border: '1px solid var(--card-border)',
                borderRadius: '12px'
              }}>
                <div style={{ flex: 1 }}>
                  <input
                    type="text"
                    required
                    disabled={!hasActivePlan || refreshing}
                    placeholder={hasActivePlan ? "e.g. Billing App Key" : "Aktifkan paket langganan terlebih dahulu..."}
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    style={{
                      width: '100%',
                      height: '46px',
                      background: !hasActivePlan ? 'var(--tint-subtle)' : 'var(--input-bg)',
                      border: '1px solid var(--card-border)',
                      borderRadius: '10px',
                      padding: '0 16px',
                      color: !hasActivePlan ? 'var(--muted)' : 'var(--foreground)',
                      fontSize: '14px',
                      outline: 'none',
                      cursor: !hasActivePlan ? 'not-allowed' : 'text'
                    }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={!hasActivePlan || refreshing}
                  className="btn btn-primary"
                  style={{
                    height: '46px',
                    padding: '0 24px',
                    opacity: !hasActivePlan ? 0.5 : 1,
                    cursor: !hasActivePlan ? 'not-allowed' : 'pointer'
                  }}
                >
                  {refreshing ? <RefreshCw size={18} className="animate-spin" /> : <Plus size={18} />}
                  Generate New Key
                </button>
              </form>

              {/* API Keys List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {apiKeys.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--muted)' }}>
                    No API keys found. Generate one above to start integrating.
                  </div>
                ) : (
                  apiKeys.map((key) => {
                    const isRevealed = revealedKeys[key.id];
                    return (
                      <div key={key.id} style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '16px 20px',
                        background: 'var(--tint-subtle)',
                        border: '1px solid var(--card-border)',
                        borderRadius: '12px',
                        transition: 'border-color 0.2s'
                      }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                            <ShieldCheck size={14} color="var(--primary)" />
                            <span style={{ fontSize: '14px', fontWeight: 600 }}>{key.name || 'API Key'}</span>
                            <span style={{ fontSize: '11px', color: 'var(--muted)' }}>Created {new Date(key.createdAt).toLocaleDateString()}</span>
                          </div>
                          <code style={{
                            fontSize: '13px',
                            color: isRevealed ? 'var(--primary)' : 'var(--muted)',
                            fontFamily: 'monospace'
                          }}>
                            {isRevealed ? key.key : maskKey(key.key)}
                          </code>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', marginLeft: '24px' }}>
                          <button
                            onClick={() => toggleReveal(key.id)}
                            className="btn"
                            style={{ background: 'var(--tint-subtle)', padding: '8px' }}
                            title={isRevealed ? "Hide Secret" : "Reveal Secret"}
                          >
                            {isRevealed ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                          <button
                            onClick={() => handleCopy(key.id, key.key)}
                            className="btn"
                            style={{ background: 'rgba(59, 130, 246, 0.1)', padding: '8px', color: 'var(--primary)' }}
                          >
                            {copiedKeyId === key.id ? <Check size={16} color="var(--success)" /> : <Copy size={16} />}
                          </button>
                          <button
                            onClick={() => handleDeleteKey(key.id)}
                            className="btn"
                            style={{ background: 'rgba(239, 68, 68, 0.1)', padding: '8px', color: 'var(--danger)' }}
                            title="Revoke Key"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Endpoints */}
              <div style={{ marginTop: '40px', borderTop: '1px solid var(--card-border)', paddingTop: '32px' }}>
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', fontSize: '13px', color: 'var(--muted)', marginBottom: '8px' }}>Gateway Server URL</label>
                  <div style={{
                    background: 'var(--tint-subtle)',
                    border: '1px solid var(--card-border)',
                    padding: '12px 16px',
                    borderRadius: '10px',
                    fontFamily: 'monospace',
                    fontSize: '14px',
                    color: 'var(--success)'
                  }}>
                    {baseUrl || 'http://...'}
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', color: 'var(--muted)', marginBottom: '8px' }}>Base API v1 Endpoint</label>
                  <div style={{
                    background: 'var(--tint-subtle)',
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
                    {baseUrl || 'http://...'}/api/v1
                    <ExternalLink size={14} />
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Webhook Section */}
          {activeTab === 'webhook' && (
            <section className="glass-card" style={{ padding: '32px' }}>
              <h3 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Webhook size={20} color="var(--accent)" /> Callback Webhooks
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                {/* Existing Webhooks List */}
                {webhooks.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '4px' }}>Active Webhooks ({webhooks.length})</p>
                    {webhooks.map((hook) => (
                      <div key={hook.id} style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '16px',
                        background: 'var(--tint-subtle)',
                        border: '1px solid var(--card-border)',
                        borderRadius: '12px'
                      }}>
                        <div style={{ overflow: 'hidden' }}>
                          <p style={{ fontSize: '14px', fontWeight: 500, color: 'var(--foreground)', marginBottom: '4px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{hook.url}</p>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            {(() => {
                              let evts: string[] = [];
                              try {
                                evts = typeof hook.events === 'string' ? JSON.parse(hook.events) : (Array.isArray(hook.events) ? hook.events : [hook.events]);
                              } catch {
                                evts = [hook.events || 'all'];
                              }
                              return evts.map((e: string) => (
                                <span key={e} style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '4px', background: 'rgba(59, 130, 246, 0.1)', color: 'var(--primary)', textTransform: 'uppercase' }}>{e}</span>
                              ));
                            })()}
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteWebhook(hook.id)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)', padding: '8px' }}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add New Webhook Form */}
                <div style={{ borderTop: '1px solid var(--card-border)', paddingTop: '24px' }}>
                  <h4 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--foreground)', marginBottom: '16px' }}>Add New Webhook</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', color: 'var(--muted)', marginBottom: '8px' }}>Webhook URL (HTTPS Recommended)</label>
                      <input
                        type="text"
                        value={webhookUrl}
                        onChange={(e) => setWebhookUrl(e.target.value)}
                        placeholder="https://your-app.com/api/webhooks/whatsapp"
                        style={{
                          width: '100%',
                          background: 'var(--tint-subtle)',
                          border: '1px solid var(--card-border)',
                          padding: '12px 16px',
                          borderRadius: '10px',
                          color: 'var(--foreground)',
                          outline: 'none',
                          fontSize: '14px'
                        }}
                      />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <p style={{ fontSize: '13px', color: 'var(--foreground)', fontWeight: 600 }}>Subscribe to Events:</p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={events.any}
                            onChange={(e) => setEvents({ ...events, any: e.target.checked })}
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
                                onChange={(e) => setEvents({ ...events, receipts: e.target.checked })}
                                style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }}
                              />
                              <span style={{ fontSize: '14px' }}>Delivery Receipts</span>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={events.messages}
                                onChange={(e) => setEvents({ ...events, messages: e.target.checked })}
                                style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }}
                              />
                              <span style={{ fontSize: '14px' }}>Incoming Messages</span>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={events.status}
                                onChange={(e) => setEvents({ ...events, status: e.target.checked })}
                                style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }}
                              />
                              <span style={{ fontSize: '14px' }}>Status Updates</span>
                            </label>
                          </>
                        )}
                      </div>
                    </div>

                    <button className="btn btn-primary" onClick={handleAddWebhook} disabled={saving} style={{ width: 'fit-content' }}>
                      {saving ? <RefreshCw size={18} className="animate-spin" /> : <Save size={18} />}
                      Add Webhook
                    </button>
                  </div>
                </div>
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
                  <div style={{ padding: '12px', background: 'var(--tint-subtle)', borderRadius: '8px', border: '1px solid var(--card-border)', fontSize: '12px', color: 'var(--muted)' }}>
                    {autoDownload ?
                      '✅ Media will be instantly available in the dashboard.' :
                      '⚠️ Media will only be downloaded when you click "Preview" (Saves disk space).'}
                  </div>
                </div>

                <div>
                  <h4 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--foreground)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Trash2 size={16} color="var(--danger)" /> Auto Clean-Up
                  </h4>
                  <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '16px' }}>Automatically delete media files older than a certain period.</p>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <select
                      value={retentionDays}
                      onChange={(e) => setRetentionDays(parseInt(e.target.value))}
                      style={{
                        background: 'var(--input-bg)',
                        border: '1px solid var(--card-border)',
                        padding: '10px 16px',
                        borderRadius: '10px',
                        color: 'var(--foreground)',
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
                    value={ipWhitelist}
                    onChange={(e) => setIpWhitelist(e.target.value)}
                    placeholder="e.g. 192.168.1.1, 10.0.0.1"
                    style={{
                      width: '100%',
                      background: 'var(--tint-subtle)',
                      border: '1px solid var(--card-border)',
                      padding: '12px 16px',
                      borderRadius: '10px',
                      color: 'var(--foreground)',
                      outline: 'none',
                      fontSize: '14px'
                    }}
                  />
                  <p style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '8px' }}>
                    Only allow API requests from these IP addresses. Leave blank to allow all.
                  </p>
                </div>

                <div style={{ borderTop: '1px solid var(--card-border)', paddingTop: '24px' }}>
                  <button className="btn btn-primary" onClick={handleSaveSecurity} disabled={savingSecurity} style={{ width: 'fit-content' }}>
                    {savingSecurity ? <RefreshCw size={18} className="animate-spin" /> : <Save size={18} />}
                    Save Security Settings
                  </button>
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
                <div style={{ background: 'var(--tint-subtle)', padding: '24px', borderRadius: '16px', border: '1px solid var(--card-border)', marginBottom: '24px' }}>
                  <p style={{ color: 'var(--foreground)', fontWeight: 600, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Activity size={18} color="var(--primary)" /> Sending from Your Application
                  </p>
                  <p style={{ marginBottom: '16px' }}>Use this JSON payload to send notifications from your application:</p>
                  <pre style={{ fontSize: '12px', background: '#000', padding: '16px', borderRadius: '8px', overflowX: 'auto', border: '1px solid #333' }}>
                    {`POST ${baseUrl || 'http://...'}/api/v1/messages
Headers: {
  'Authorization': 'Bearer ${apiKeys[0]?.key || "YOUR_API_KEY"}',
  'Content-Type': 'application/json'
}
Body: {
  "to": "6285551234100",
  "message": "Halo! Pesan ini dikirim melalui WhatsApp Gateway."
}`}
                  </pre>
                </div>

                <div style={{ background: 'var(--tint-subtle)', padding: '24px', borderRadius: '16px', border: '1px solid var(--card-border)' }}>
                  <p style={{ color: 'var(--foreground)', fontWeight: 600, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Globe size={18} color="var(--accent)" /> Handling Webhook Callback
                  </p>
                  <p style={{ marginBottom: '8px' }}>Your application should provide an endpoint (e.g., <code>/api/whatsapp-callback</code>) to receive events from this gateway:</p>
                  <pre style={{ fontSize: '12px', background: '#000', padding: '16px', borderRadius: '8px', overflowX: 'auto', border: '1px solid #333' }}>
                    {`// Payload sent by the Gateway to your Webhook URL:
{
  "event": "message.received",
  "data": {
    "from": "628555...",
    "text": "Halo, saya ada pertanyaan.",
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
