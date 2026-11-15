'use client';
import { useState, useEffect, useRef } from 'react';
import {
  Send,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  Download,
  Image as ImageIcon,
  Video as VideoIcon,
  FileText,
  Music,
  Trash2,
  Edit3,
  Reply,
  RefreshCcw,
  CheckCircle2,
  Clock,
  Building2,
  Radio
} from 'lucide-react';

interface Message {
  id: string;
  tenantId: string;
  targetNumber: string;
  content: string;
  status: 'QUEUE' | 'PENDING' | 'SENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED' | 'RECEIVED';
  direction: 'INBOUND' | 'OUTBOUND';
  type: 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'AUDIO';
  mediaUrl: string | null;
  createdAt: string;
  sentAt: string | null;
  error: string | null;
  session?: { id: string; deviceName: string } | null;
  tenant?: { id: string; name: string; slug: string } | null;
}

export default function MessagesPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [showSendModal, setShowSendModal] = useState(false);
  const [previewMedia, setPreviewMedia] = useState<{ url: string; type: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [formData, setFormData] = useState({ to: '', message: '', sessionId: '', tenantId: '' });
  const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set());
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  // User & Tenant info
  const [user, setUser] = useState<any>(null);
  const [tenants, setTenants] = useState<{ id: string; name: string }[]>([]);
  const [selectedTenant, setSelectedTenant] = useState<string>('');

  // Devices
  const [devices, setDevices] = useState<{ id: string; deviceName: string; phone: string | null }[]>([]);

  // Sorting and filtering states
  const [directionFilter, setDirectionFilter] = useState<'ALL' | 'INBOUND' | 'OUTBOUND'>('ALL');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  // Auto-refresh state
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Fetch current user & tenant list for Super Admin
  useEffect(() => {
    fetch('/api/dashboard/user-info')
      .then(res => res.json())
      .then(data => {
        if (data && !data.error) {
          setUser(data);
          if (data.role === 'SUPER_ADMIN') {
            fetch('/api/dashboard/tenants')
              .then(res => res.json())
              .then(tenantsData => {
                if (Array.isArray(tenantsData)) {
                  setTenants(tenantsData);
                }
              })
              .catch(err => console.error('Failed to fetch tenants:', err));
          }
        }
      })
      .catch(err => console.error('Failed to fetch user-info:', err));
  }, []);

  // Fetch active connected devices
  const fetchActiveDevices = async () => {
    try {
      const res = await fetch('/api/v1/devices?meta=true');
      if (res.ok) {
        const data = await res.json();
        const deviceList = Array.isArray(data) ? data : (data.devices || []);
        const connected = deviceList.filter((d: any) => d.status === 'CONNECTED');
        setDevices(connected);
        if (connected.length > 0 && !formData.sessionId) {
          setFormData(prev => ({ ...prev, sessionId: connected[0].id }));
        }
      }
    } catch (err) {
      console.error('Failed to fetch devices', err);
    }
  };

  // Fetch messages from backend
  const fetchMessages = async (p = page) => {
    try {
      const query = new URLSearchParams({
        page: p.toString(),
        limit: '10',
        search: debouncedSearch,
        sortBy,
        sortOrder,
        status: statusFilter,
        direction: directionFilter === 'ALL' ? '' : directionFilter,
        ...(selectedTenant ? { tenantId: selectedTenant } : {})
      });

      const res = await fetch(`/api/v1/messages?${query}`);
      const data = await res.json();
      if (res.ok) {
        setMessages(data.messages || []);
        setPagination(data.pagination || { total: 0, pages: 1 });
      } else {
        console.error('Failed to fetch messages:', data.error);
      }
    } catch (err) {
      console.error('Network error fetching messages:', err);
    } finally {
      setLoading(false);
    }
  };

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // When filters change, reset to page 1
  useEffect(() => {
    fetchMessages(1);
    setPage(1);
  }, [debouncedSearch, sortBy, sortOrder, statusFilter, directionFilter, selectedTenant]);

  // Handle page change
  useEffect(() => {
    fetchMessages(page);
    fetchActiveDevices();
  }, [page]);

  // Auto-refresh interval (every 6 seconds if enabled)
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchMessages(page);
    }, 6000);
    return () => clearInterval(interval);
  }, [autoRefresh, page, debouncedSearch, sortBy, sortOrder, statusFilter, directionFilter, selectedTenant]);

  const toggleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const SortIndicator = ({ field }: { field: string }) => {
    if (sortBy !== field) return <RefreshCcw size={12} style={{ opacity: 0.2, marginLeft: '4px' }} />;
    return sortOrder === 'asc' ?
      <ChevronRight size={12} style={{ transform: 'rotate(-90deg)', marginLeft: '4px', color: 'var(--primary)' }} /> :
      <ChevronRight size={12} style={{ transform: 'rotate(90deg)', marginLeft: '4px', color: 'var(--primary)' }} />;
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setShowSendModal(false);
        setFormData({ to: '', message: '', sessionId: formData.sessionId, tenantId: formData.tenantId });
        fetchMessages(1);
        setPage(1);
      } else {
        alert(data.error || 'Gagal mengirim pesan');
      }
    } catch (err: any) {
      console.error('Error sending message:', err);
      alert('Network error saat mengirim pesan');
    } finally {
      setSending(false);
    }
  };

  const handleManualDownload = async (id: string) => {
    setDownloadingIds(prev => new Set(prev).add(id));
    try {
      const res = await fetch(`/api/v1/messages/${id}/download`, {
        method: 'POST'
      });
      const data = await res.json();
      if (data.success) {
        fetchMessages(page);
      } else {
        alert(data.error || 'Gagal mendownload media');
      }
    } catch {
      alert('Network error');
    } finally {
      setDownloadingIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleDeleteMessage = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus riwayat pesan ini?')) return;
    setIsDeleting(id);
    try {
      const res = await fetch(`/api/v1/messages/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setMessages(prev => prev.filter(m => m.id !== id));
      } else {
        alert('Gagal menghapus pesan');
      }
    } catch {
      alert('Network error');
    } finally {
      setIsDeleting(null);
    }
  };

  const handleUpdateMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMessage) return;
    setSending(true);
    try {
      const res = await fetch(`/api/v1/messages/${editingMessage.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editingMessage.content })
      });
      if (res.ok) {
        setMessages(prev => prev.map(m => m.id === editingMessage.id ? { ...m, content: editingMessage.content } : m));
        setEditingMessage(null);
      } else {
        alert('Gagal memperbarui catatan pesan');
      }
    } catch {
      alert('Network error');
    } finally {
      setSending(false);
    }
  };

  const handleResendMessage = async (msg: Message) => {
    setSending(true);
    try {
      const res = await fetch('/api/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: msg.targetNumber,
          message: msg.content,
          sessionId: msg.session?.id || devices[0]?.id
        })
      });
      if (res.ok) {
        fetchMessages(1);
        setPage(1);
      } else {
        const d = await res.json();
        alert(d.error || 'Gagal mengirim ulang');
      }
    } catch {
      alert('Network error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <header style={{ marginBottom: '28px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '28px', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
              Riwayat Pesan
            </h1>
            <span style={{
              fontSize: '11px',
              padding: '3px 8px',
              borderRadius: '999px',
              background: autoRefresh ? 'rgba(16, 185, 129, 0.15)' : 'rgba(156, 163, 175, 0.2)',
              color: autoRefresh ? '#10b981' : 'var(--muted)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontWeight: 600
            }}>
              <span style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: autoRefresh ? '#10b981' : '#9ca3af',
                animation: autoRefresh ? 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' : 'none'
              }} />
              {autoRefresh ? 'Live Auto-Sync' : 'Paused'}
            </span>
          </div>
          <p style={{ color: 'var(--muted)', marginTop: '6px', fontSize: '13px' }}>
            Pantau arus lalu lintas pesan masuk (Inbound) dan pesan keluar (Outbound) secara real-time.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            className="btn btn-secondary"
            onClick={() => setAutoRefresh(!autoRefresh)}
            title={autoRefresh ? 'Jeda Sinkronisasi Otomatis' : 'Aktifkan Sinkronisasi Otomatis'}
            style={{
              background: 'var(--card)',
              color: 'var(--foreground)',
              border: '1px solid var(--card-border)',
              fontSize: '12px',
              padding: '8px 14px'
            }}
          >
            <Radio size={14} style={{ color: autoRefresh ? '#10b981' : 'var(--muted)' }} />
            {autoRefresh ? 'Pause Sync' : 'Resume Sync'}
          </button>

          <button
            className="btn btn-secondary"
            onClick={() => fetchMessages(page)}
            disabled={loading}
            style={{
              background: 'var(--card)',
              color: 'var(--foreground)',
              border: '1px solid var(--card-border)',
              fontSize: '12px',
              padding: '8px 14px'
            }}
          >
            <RefreshCcw size={14} className={loading ? 'animate-spin' : ''} /> Segarkan
          </button>

          <button
            className="btn btn-primary"
            onClick={() => setShowSendModal(true)}
            style={{ fontSize: '12px', padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Plus size={16} /> Kirim Pesan Baru
          </button>
        </div>
      </header>

      {/* Direction Filter Tabs & Workspace Selector */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        {/* Arah Pesan Tabs */}
        <div style={{
          display: 'inline-flex',
          background: 'var(--card)',
          border: '1px solid var(--card-border)',
          borderRadius: '10px',
          padding: '4px',
          gap: '4px'
        }}>
          <button
            onClick={() => setDirectionFilter('ALL')}
            style={{
              padding: '6px 14px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 600,
              border: 'none',
              cursor: 'pointer',
              background: directionFilter === 'ALL' ? 'var(--primary)' : 'transparent',
              color: directionFilter === 'ALL' ? '#fff' : 'var(--muted)',
              transition: 'all 0.15s ease'
            }}
          >
            Semua Pesan ({pagination.total})
          </button>

          <button
            onClick={() => setDirectionFilter('INBOUND')}
            style={{
              padding: '6px 14px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 600,
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: directionFilter === 'INBOUND' ? 'rgba(16, 185, 129, 0.2)' : 'transparent',
              color: directionFilter === 'INBOUND' ? '#10b981' : 'var(--muted)',
              transition: 'all 0.15s ease'
            }}
          >
            <ArrowDownLeft size={14} /> Pesan Masuk
          </button>

          <button
            onClick={() => setDirectionFilter('OUTBOUND')}
            style={{
              padding: '6px 14px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 600,
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: directionFilter === 'OUTBOUND' ? 'rgba(59, 130, 246, 0.2)' : 'transparent',
              color: directionFilter === 'OUTBOUND' ? '#3b82f6' : 'var(--muted)',
              transition: 'all 0.15s ease'
            }}
          >
            <ArrowUpRight size={14} /> Pesan Keluar
          </button>
        </div>

        {/* Super Admin Workspace Selector */}
        {user?.role === 'SUPER_ADMIN' && tenants.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Building2 size={15} style={{ color: 'var(--muted)' }} />
            <select
              value={selectedTenant}
              onChange={(e) => setSelectedTenant(e.target.value)}
              style={{
                background: 'var(--card)',
                color: 'var(--foreground)',
                border: '1px solid var(--card-border)',
                borderRadius: '8px',
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: 600,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="">Semua Workspace / Tenant</option>
              {tenants.map(t => (
                <option key={t.id} value={t.id}>
                  Workspace: {t.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Main Glass Card Table */}
      <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
        {/* Search & Status Bar */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--card-border)', display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '11px', color: 'var(--muted)' }} />
            <input
              type="text"
              placeholder="Cari berdasarkan nomor kontak atau isi pesan..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: '100%',
                background: 'var(--surface-inset)',
                border: '1px solid var(--card-border)',
                padding: '8px 14px 8px 36px',
                borderRadius: '8px',
                color: 'var(--foreground)',
                outline: 'none',
                fontSize: '13px'
              }}
            />
          </div>

          <div style={{ position: 'relative' }}>
            <button
              className="btn btn-secondary"
              onClick={() => setShowFilterMenu(!showFilterMenu)}
              style={{
                background: statusFilter ? 'rgba(99, 102, 241, 0.15)' : 'var(--card)',
                color: statusFilter ? 'var(--primary)' : 'var(--foreground)',
                border: '1px solid var(--card-border)',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                padding: '8px 12px'
              }}
            >
              <Filter size={15} /> {statusFilter ? `Status: ${statusFilter}` : 'Filter Status'}
            </button>

            {showFilterMenu && (
              <div style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                marginTop: '6px',
                background: 'var(--card)',
                border: '1px solid var(--card-border)',
                borderRadius: '10px',
                boxShadow: 'var(--shadow-md)',
                zIndex: 100,
                minWidth: '170px',
                overflow: 'hidden'
              }}>
                {['', 'RECEIVED', 'SENT', 'DELIVERED', 'READ', 'QUEUE', 'FAILED'].map(status => (
                  <button
                    key={status}
                    onClick={() => {
                      setStatusFilter(status);
                      setShowFilterMenu(false);
                    }}
                    style={{
                      width: '100%',
                      padding: '8px 14px',
                      textAlign: 'left',
                      background: statusFilter === status ? 'var(--tint-subtle)' : 'transparent',
                      color: statusFilter === status ? 'var(--primary)' : 'var(--muted)',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: statusFilter === status ? 600 : 400
                    }}
                  >
                    {status ? status : 'Semua Status'}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--card-border)', color: 'var(--muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <th style={{ padding: '14px 20px', fontWeight: 600, width: '130px' }}>Arah</th>
                <th
                  style={{ padding: '14px 20px', fontWeight: 600, cursor: 'pointer', userSelect: 'none' }}
                  onClick={() => toggleSort('targetNumber')}
                >
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    Kontak / Nomor <SortIndicator field="targetNumber" />
                  </div>
                </th>
                <th
                  style={{ padding: '14px 20px', fontWeight: 600, cursor: 'pointer', userSelect: 'none', minWidth: '280px' }}
                  onClick={() => toggleSort('content')}
                >
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    Isi Pesan <SortIndicator field="content" />
                  </div>
                </th>
                <th
                  style={{ padding: '14px 20px', fontWeight: 600, textAlign: 'center', cursor: 'pointer', userSelect: 'none', width: '120px' }}
                  onClick={() => toggleSort('status')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    Status <SortIndicator field="status" />
                  </div>
                </th>
                <th
                  style={{ padding: '14px 20px', fontWeight: 600, textAlign: 'right', cursor: 'pointer', userSelect: 'none', width: '150px' }}
                  onClick={() => toggleSort('createdAt')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                    Waktu <SortIndicator field="createdAt" />
                  </div>
                </th>
                <th style={{ padding: '14px 20px', fontWeight: 600, textAlign: 'right', width: '130px' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ padding: '80px', textAlign: 'center' }}>
                    <Loader2 className="animate-spin" size={40} color="var(--primary)" style={{ margin: '0 auto 12px' }} />
                    <p style={{ color: 'var(--muted)', fontSize: '13px' }}>Memuat riwayat pesan...</p>
                  </td>
                </tr>
              ) : messages.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '80px', textAlign: 'center', color: 'var(--muted)' }}>
                    <div style={{ maxWidth: '320px', margin: '0 auto' }}>
                      <Clock size={36} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
                      <p style={{ fontWeight: 600, fontSize: '14px', marginBottom: '4px' }}>Belum ada pesan yang ditemukan</p>
                      <p style={{ fontSize: '12px' }}>Pesan masuk atau keluar akan otomatis tampil di sini saat WhatsApp terhubung.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                messages.map((msg) => {
                  const isInbound = msg.direction === 'INBOUND';
                  return (
                    <tr
                      key={msg.id}
                      style={{
                        borderBottom: '1px solid var(--card-border)',
                        fontSize: '13px',
                        transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      {/* Direction Column */}
                      <td style={{ padding: '14px 20px' }}>
                        {isInbound ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 700,
                            background: 'rgba(16, 185, 129, 0.12)',
                            color: '#10b981',
                            border: '1px solid rgba(16, 185, 129, 0.25)'
                          }}>
                            <ArrowDownLeft size={13} strokeWidth={2.5} /> MASUK
                          </span>
                        ) : (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 700,
                            background: 'rgba(59, 130, 246, 0.12)',
                            color: '#3b82f6',
                            border: '1px solid rgba(59, 130, 246, 0.25)'
                          }}>
                            <ArrowUpRight size={13} strokeWidth={2.5} /> KELUAR
                          </span>
                        )}
                      </td>

                      {/* Contact / Number */}
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ fontWeight: 700, letterSpacing: '0.01em' }}>
                          {msg.targetNumber}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '2px', display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                          <span>{isInbound ? 'Pengirim' : 'Tujuan'}</span>
                          {msg.session?.deviceName && (
                            <>
                              <span>•</span>
                              <span>Perangkat: {msg.session.deviceName}</span>
                            </>
                          )}
                          {user?.role === 'SUPER_ADMIN' && msg.tenant?.name && (
                            <>
                              <span>•</span>
                              <span style={{ color: 'var(--primary)', fontWeight: 600 }}>{msg.tenant.name}</span>
                            </>
                          )}
                        </div>
                      </td>

                      {/* Message Content */}
                      <td style={{ padding: '14px 20px', maxWidth: '420px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                            {msg.type === 'IMAGE' && <ImageIcon size={15} style={{ color: 'var(--primary)', marginTop: '2px', flexShrink: 0 }} />}
                            {msg.type === 'VIDEO' && <VideoIcon size={15} style={{ color: 'var(--primary)', marginTop: '2px', flexShrink: 0 }} />}
                            {msg.type === 'DOCUMENT' && <FileText size={15} style={{ color: 'var(--primary)', marginTop: '2px', flexShrink: 0 }} />}
                            {msg.type === 'AUDIO' && <Music size={15} style={{ color: 'var(--primary)', marginTop: '2px', flexShrink: 0 }} />}
                            <span style={{
                              whiteSpace: 'pre-wrap',
                              wordBreak: 'break-word',
                              display: '-webkit-box',
                              WebkitLineClamp: 3,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                              lineHeight: 1.45
                            }}>
                              {msg.content || (msg.type !== 'TEXT' ? `[Media ${msg.type}]` : '')}
                            </span>
                          </div>

                          {msg.mediaUrl ? (
                            <div style={{ display: 'flex', gap: '8px', marginTop: '2px' }}>
                              <a
                                href={msg.mediaUrl}
                                download
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  fontSize: '11px',
                                  color: 'var(--muted)',
                                  background: 'var(--surface-inset)',
                                  border: '1px solid var(--card-border)',
                                  textDecoration: 'none',
                                  padding: '3px 8px',
                                  borderRadius: '4px',
                                  fontWeight: 500
                                }}
                              >
                                <Download size={11} /> Download Media
                              </a>
                            </div>
                          ) : (
                            msg.type !== 'TEXT' && (
                              <div style={{ marginTop: '2px' }}>
                                <button
                                  onClick={() => handleManualDownload(msg.id)}
                                  disabled={downloadingIds.has(msg.id)}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    fontSize: '11px',
                                    color: 'var(--muted)',
                                    background: 'var(--surface-inset)',
                                    border: '1px solid var(--card-border)',
                                    padding: '3px 8px',
                                    borderRadius: '4px',
                                    cursor: 'pointer'
                                  }}
                                >
                                  {downloadingIds.has(msg.id) ? (
                                    <Loader2 size={11} className="animate-spin" />
                                  ) : (
                                    <Download size={11} />
                                  )}
                                  Ambil Media dari WA
                                </button>
                              </div>
                            )
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td style={{ padding: '14px 20px', textAlign: 'center' }}>
                        <span style={{
                          display: 'inline-block',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          fontSize: '10px',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          background:
                            msg.status === 'RECEIVED' ? 'rgba(16, 185, 129, 0.12)' :
                            msg.status === 'SENT' ? 'rgba(59, 130, 246, 0.12)' :
                            msg.status === 'DELIVERED' ? 'rgba(6, 182, 212, 0.12)' :
                            msg.status === 'READ' ? 'rgba(99, 102, 241, 0.12)' :
                            msg.status === 'FAILED' ? 'rgba(239, 68, 68, 0.12)' :
                            'rgba(245, 158, 11, 0.12)',
                          color:
                            msg.status === 'RECEIVED' ? '#10b981' :
                            msg.status === 'SENT' ? '#3b82f6' :
                            msg.status === 'DELIVERED' ? '#06b6d4' :
                            msg.status === 'READ' ? '#6366f1' :
                            msg.status === 'FAILED' ? '#ef4444' :
                            '#f59e0b'
                        }}>
                          {msg.status}
                        </span>
                      </td>

                      {/* Date & Time */}
                      <td style={{ padding: '14px 20px', textAlign: 'right', color: 'var(--muted)', whiteSpace: 'nowrap', fontSize: '12px' }}>
                        <div>{new Date(msg.createdAt).toLocaleDateString('id-ID')}</div>
                        <div style={{ fontSize: '11px', opacity: 0.8 }}>
                          {new Date(msg.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                          <button
                            className="btn"
                            style={{ padding: '5px 8px', background: 'var(--surface-inset)', border: '1px solid var(--card-border)' }}
                            title="Balas Pesan"
                            onClick={() => {
                              setFormData({
                                to: msg.targetNumber,
                                message: '',
                                sessionId: msg.session?.id || devices[0]?.id || '',
                                tenantId: msg.tenantId || ''
                              });
                              setShowSendModal(true);
                            }}
                          >
                            <Reply size={14} />
                          </button>

                          {msg.status === 'FAILED' && (
                            <button
                              className="btn"
                              style={{ padding: '5px 8px', background: 'rgba(59, 130, 246, 0.1)', color: 'var(--primary)' }}
                              title="Kirim Ulang"
                              onClick={() => handleResendMessage(msg)}
                              disabled={sending}
                            >
                              <RefreshCcw size={14} />
                            </button>
                          )}

                          <button
                            className="btn"
                            style={{ padding: '5px 8px', background: 'rgba(239, 68, 68, 0.08)', color: 'var(--danger)' }}
                            title="Hapus Rekord"
                            onClick={() => handleDeleteMessage(msg.id)}
                            disabled={isDeleting === msg.id}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: 'var(--muted)', borderTop: '1px solid var(--card-border)', flexWrap: 'wrap', gap: '10px' }}>
          <span>
            Menampilkan {pagination.total > 0 ? (page - 1) * 10 + 1 : 0} hingga {Math.min(page * 10, pagination.total)} dari {pagination.total} pesan
          </span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              className="btn btn-secondary"
              style={{ padding: '5px 10px', fontSize: '11px' }}
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft size={14} /> Sebelumnya
            </button>
            <button
              className="btn btn-secondary"
              style={{ padding: '5px 10px', fontSize: '11px' }}
              disabled={page >= pagination.pages}
              onClick={() => setPage(page + 1)}
            >
              Berikutnya <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Send Message Modal */}
      {showSendModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div className="glass-card" style={{ width: '100%', maxWidth: '500px', background: 'var(--card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>Kirim Pesan WhatsApp</h2>
              <button onClick={() => setShowSendModal(false)} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSendMessage}>
              {/* Select Device */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', fontWeight: 600, color: 'var(--muted)' }}>
                  Pilih Perangkat Pengirim
                </label>
                {devices.length === 0 ? (
                  <p style={{ fontSize: '12px', color: 'var(--danger)' }}>
                    Tidak ada perangkat WhatsApp yang sedang terhubung (Connected).
                  </p>
                ) : (
                  <select
                    value={formData.sessionId}
                    onChange={e => setFormData({ ...formData, sessionId: e.target.value })}
                    style={{
                      width: '100%',
                      background: 'var(--surface-inset)',
                      border: '1px solid var(--card-border)',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      color: 'var(--foreground)',
                      fontSize: '13px',
                      outline: 'none'
                    }}
                    required
                  >
                    {devices.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.deviceName} ({d.phone || d.id})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Recipient Number */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', fontWeight: 600, color: 'var(--muted)' }}>
                  Nomor Tujuan WhatsApp
                </label>
                <input
                  type="text"
                  placeholder="Contoh: 08123456789 atau 628123456789"
                  value={formData.to}
                  onChange={e => setFormData({ ...formData, to: e.target.value })}
                  style={{
                    width: '100%',
                    background: 'var(--surface-inset)',
                    border: '1px solid var(--card-border)',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    color: 'var(--foreground)',
                    fontSize: '13px',
                    outline: 'none'
                  }}
                  required
                />
              </div>

              {/* Message Content */}
              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', fontWeight: 600, color: 'var(--muted)' }}>
                  Isi Pesan
                </label>
                <textarea
                  rows={4}
                  placeholder="Ketik pesan yang ingin dikirimkan..."
                  value={formData.message}
                  onChange={e => setFormData({ ...formData, message: e.target.value })}
                  style={{
                    width: '100%',
                    background: 'var(--surface-inset)',
                    border: '1px solid var(--card-border)',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    color: 'var(--foreground)',
                    fontSize: '13px',
                    outline: 'none',
                    resize: 'none'
                  }}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1, padding: '10px' }}
                  onClick={() => setShowSendModal(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ flex: 2, padding: '10px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
                  disabled={sending || devices.length === 0}
                >
                  {sending ? <Loader2 className="animate-spin" size={18} /> : <Send size={16} />}
                  Kirim Pesan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
