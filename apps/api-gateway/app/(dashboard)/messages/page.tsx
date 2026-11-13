'use client';
import { useState, useEffect } from 'react';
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
  RefreshCcw
} from 'lucide-react';

interface Message {
  id: string;
  targetNumber: string;
  content: string;
  status: 'QUEUE' | 'PENDING' | 'SENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED' | 'RECEIVED';
  direction: 'INBOUND' | 'OUTBOUND';
  type: 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'AUDIO';
  mediaUrl: string | null;
  createdAt: string;
  sentAt: string | null;
  error: string | null;
}

export default function MessagesPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [showSendModal, setShowSendModal] = useState(false);
  const [previewMedia, setPreviewMedia] = useState<{ url: string, type: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [formData, setFormData] = useState({ to: '', message: '', sessionId: '' });
  const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set());
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  // Device Selection
  const [devices, setDevices] = useState<{ id: string, deviceName: string, phone: string | null }[]>([]);

  // New sorting and filtering states
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [statusFilter, setStatusFilter] = useState('');
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  const API_HEADERS = {
    'Authorization': 'Bearer wg_live_ccb96ae503344e93840878ef68ba8ce3',
    'x-tenant-id': 'cmm86jtj20000p5f75tnri0kc',
    'Content-Type': 'application/json'
  };

  const fetchMessages = async (p = page) => {
    try {
      const query = new URLSearchParams({
        page: p.toString(),
        limit: '10',
        search: debouncedSearch,
        sortBy,
        sortOrder,
        status: statusFilter
      });
      const res = await fetch(`/api/v1/messages?${query}`, { headers: API_HEADERS });
      const data = await res.json();
      setMessages(data.messages || []);
      setPagination(data.pagination || { total: 0, pages: 1 });
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchActiveDevices = async () => {
    try {
      const res = await fetch('/api/v1/devices', { headers: API_HEADERS });
      if (res.ok) {
        const data = await res.json();
        // Only keep devices that are actually connected
        const connected = data.filter((d: any) => d.status === 'CONNECTED');
        setDevices(connected);
        if (connected.length > 0 && !formData.sessionId) {
          setFormData(prev => ({ ...prev, sessionId: connected[0].id }));
        }
      }
    } catch (err) {
      console.error('Failed to fetch devices', err);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchMessages(1); // Reset to page 1 on filter/sort change
    setPage(1);
  }, [debouncedSearch, sortBy, sortOrder, statusFilter]);

  useEffect(() => {
    fetchMessages(page);
    fetchActiveDevices();

    // Auto refresh disabled as per user request
    // const interval = setInterval(() => fetchMessages(page), 4000);

    // Also refresh when tab becomes active - disabled as per user request
    // const handleFocus = () => fetchMessages(page);
    // window.addEventListener('focus', handleFocus);

    return () => {
      // clearInterval(interval);
      // window.removeEventListener('focus', handleFocus);
    };
  }, [page]);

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
        headers: API_HEADERS,
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        setShowSendModal(false);
        setFormData({ to: '', message: '', sessionId: formData.sessionId });
        fetchMessages(1);
        setPage(1);
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to send message');
      }
    } catch (err) {
      console.error('Error sending message:', err);
      alert('Network error');
    } finally {
      setSending(false);
    }
  };

  const handleManualDownload = async (id: string) => {
    setDownloadingIds(prev => new Set(prev).add(id));
    try {
      const res = await fetch(`/api/v1/messages/${id}/download`, {
        method: 'POST',
        headers: API_HEADERS
      });
      const data = await res.json();
      if (data.success) {
        fetchMessages(page);
      } else {
        alert(data.error || 'Failed to download media');
      }
    } catch (err) {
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
    if (!confirm('Are you sure you want to delete this message record?')) return;
    setIsDeleting(id);
    try {
      const res = await fetch(`/api/v1/messages/${id}`, {
        method: 'DELETE',
        headers: API_HEADERS
      });
      if (res.ok) {
        setMessages(prev => prev.filter(m => m.id !== id));
      } else {
        alert('Failed to delete message');
      }
    } catch (err) {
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
        headers: API_HEADERS,
        body: JSON.stringify({ content: editingMessage.content })
      });
      if (res.ok) {
        setMessages(prev => prev.map(m => m.id === editingMessage.id ? { ...m, content: editingMessage.content } : m));
        setEditingMessage(null);
      } else {
        alert('Failed to update message');
      }
    } catch (err) {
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
        headers: API_HEADERS,
        body: JSON.stringify({ to: msg.targetNumber, message: msg.content })
      });
      if (res.ok) {
        fetchMessages(1);
        setPage(1);
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to resend');
      }
    } catch (err) {
      alert('Network error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <header style={{ marginBottom: '40px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: 700, marginBottom: '8px' }}>Messages History</h1>
          <p style={{ color: 'var(--muted)' }}>Detailed log of all outbound messages and delivery receipts.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            className="btn btn-secondary"
            onClick={() => fetchMessages(page)}
            disabled={loading}
            style={{
              background: 'var(--card)',
              color: 'var(--foreground)',
              border: '2px solid var(--card-border)',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <RefreshCcw size={18} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowSendModal(true)}>
            <Plus size={18} /> Send New Message
          </button>
        </div>
      </header>

      {/* Media Preview Modal */}
      {previewMedia && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.9)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2000,
          padding: '40px'
        }} onClick={() => setPreviewMedia(null)}>
          <button style={{ position: 'absolute', top: '24px', right: '24px', color: 'white', background: 'none', border: 'none', cursor: 'pointer' }}>
            <X size={32} />
          </button>
          <div onClick={e => e.stopPropagation()} style={{ maxWidth: '100%', maxHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {previewMedia.type === 'IMAGE' ? (
              <img src={previewMedia.url} alt="Preview" style={{ maxWidth: '100%', maxHeight: '80vh', borderRadius: '12px', boxShadow: '0 20px 50px rgba(0,0,0,0.5)' }} />
            ) : previewMedia.type === 'VIDEO' ? (
              <video src={previewMedia.url} controls autoPlay style={{ maxWidth: '100%', maxHeight: '80vh', borderRadius: '12px', boxShadow: '0 20px 50px rgba(0,0,0,0.5)' }} />
            ) : previewMedia.type === 'AUDIO' ? (
              <audio src={previewMedia.url} controls autoPlay style={{ width: '400px', marginTop: '20px' }} />
            ) : (
              <div style={{ background: 'var(--tint-subtle)', padding: '40px', borderRadius: '12px', textAlign: 'center' }}>
                <FileText size={64} style={{ marginBottom: '16px', color: 'var(--primary)' }} />
                <p>This document type cannot be previewed directly.</p>
              </div>
            )}
            <a href={previewMedia.url} download className="btn btn-primary" style={{ marginTop: '24px' }}>
              <Download size={18} /> Download Original
            </a>
          </div>
        </div>
      )}

      {/* Send Message Modal */}
      {showSendModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(5, 7, 10, 0.8)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="glass-card" style={{ width: '500px', padding: '32px', background: 'var(--card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 600 }}>Send New Message</h2>
              <button onClick={() => setShowSendModal(false)} style={{ color: 'var(--muted)' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleSendMessage}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--muted)' }}>Send From Session</label>
                <select
                  value={formData.sessionId || ""}
                  onChange={e => setFormData({ ...formData, sessionId: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    background: 'var(--tint-subtle)',
                    border: '1px solid var(--card-border)',
                    padding: '12px 16px',
                    borderRadius: '10px',
                    color: 'var(--foreground)',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="" disabled style={{ background: 'var(--card)', color: 'var(--foreground)' }}>Select a Connected Device</option>
                  {devices.map(d => (
                    <option key={d.id} value={d.id} style={{ background: 'var(--card)', color: 'var(--foreground)' }}>
                      {d.deviceName} {d.phone ? `(${d.phone})` : ''}
                    </option>
                  ))}
                </select>
                {devices.length === 0 && <p style={{ fontSize: '12px', color: 'var(--warning)', marginTop: '8px' }}>You have no active sessions. Please connect a device first.</p>}
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--muted)' }}>Recipient Number</label>
                <input
                  type="text"
                  placeholder="e.g. 628123456789"
                  style={{
                    width: '100%',
                    background: 'var(--tint-subtle)',
                    border: '1px solid var(--card-border)',
                    padding: '12px 16px',
                    borderRadius: '10px',
                    color: 'var(--foreground)',
                    outline: 'none'
                  }}
                  value={formData.to}
                  onChange={e => setFormData({ ...formData, to: e.target.value })}
                  required
                />
              </div>

              <div style={{ marginBottom: '32px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--muted)' }}>Message Content</label>
                <textarea
                  rows={4}
                  placeholder="Type your message here..."
                  style={{
                    width: '100%',
                    background: 'var(--tint-subtle)',
                    border: '1px solid var(--card-border)',
                    padding: '12px 16px',
                    borderRadius: '10px',
                    color: 'var(--foreground)',
                    outline: 'none',
                    resize: 'none'
                  }}
                  value={formData.message}
                  onChange={e => setFormData({ ...formData, message: e.target.value })}
                  required
                />
              </div>

              <button className="btn btn-primary" style={{ width: '100%', padding: '14px' }} disabled={sending}>
                {sending ? <Loader2 className="animate-spin" size={20} /> : <><Send size={18} /> Send Message Now</>}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Message Modal */}
      {editingMessage && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(5, 7, 10, 0.8)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="glass-card" style={{ width: '500px', padding: '32px', background: 'var(--card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 600 }}>Edit Message Record</h2>
              <button onClick={() => setEditingMessage(null)} style={{ color: 'var(--muted)' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleUpdateMessage}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--muted)' }}>To: {editingMessage.targetNumber}</label>
              </div>

              <div style={{ marginBottom: '32px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--muted)' }}>Message Content</label>
                <textarea
                  rows={4}
                  style={{
                    width: '100%',
                    background: 'var(--tint-subtle)',
                    border: '1px solid var(--card-border)',
                    padding: '12px 16px',
                    borderRadius: '10px',
                    color: 'var(--foreground)',
                    outline: 'none',
                    resize: 'none'
                  }}
                  value={editingMessage.content}
                  onChange={e => setEditingMessage({ ...editingMessage, content: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setEditingMessage(null)}>Cancel</button>
                <button className="btn btn-primary" style={{ flex: 2 }} disabled={sending}>
                  {sending ? <Loader2 className="animate-spin" size={20} /> : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ padding: '24px', borderBottom: '1px solid var(--card-border)', display: 'flex', gap: '16px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--muted)' }} />
            <input
              type="text"
              placeholder="Search by number or content..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: '100%',
                background: 'var(--surface-inset)',
                border: '1.5px solid var(--card-border)',
                padding: '10px 16px 10px 40px',
                borderRadius: '10px',
                color: 'var(--foreground)',
                outline: 'none',
                fontSize: '13px',
                fontWeight: 500
              }}
            />
          </div>
          <div style={{ position: 'relative' }}>
            <button
              className="btn btn-secondary"
              onClick={() => setShowFilterMenu(!showFilterMenu)}
              style={{
                background: statusFilter ? 'var(--pastel-purple)' : 'var(--card)',
                color: 'var(--foreground)',
                border: '2px solid var(--card-border)',
                boxShadow: 'var(--shadow-sm)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <Filter size={18} /> {statusFilter || 'Filter Status'}
            </button>

            {showFilterMenu && (
              <div style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                marginTop: '8px',
                background: 'var(--card)',
                border: '1px solid var(--card-border)',
                borderRadius: '12px',
                boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
                zIndex: 100,
                minWidth: '160px',
                overflow: 'hidden'
              }}>
                {['', 'QUEUE', 'SENT', 'DELIVERED', 'READ', 'FAILED', 'RECEIVED'].map(status => (
                  <button
                    key={status}
                    onClick={() => {
                      setStatusFilter(status);
                      setShowFilterMenu(false);
                    }}
                    style={{
                      width: '100%',
                      padding: '10px 16px',
                      textAlign: 'left',
                      background: statusFilter === status ? 'var(--tint-subtle)' : 'transparent',
                      color: statusFilter === status ? 'var(--primary)' : 'var(--muted)',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '13px',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--tint-subtle)'}
                    onMouseLeave={e => e.currentTarget.style.background = statusFilter === status ? 'var(--tint-subtle)' : 'transparent'}
                  >
                    {status || 'All Statuses'}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--card-border)', color: 'var(--muted)', fontSize: '13px' }}>
              <th
                style={{ padding: '16px 24px', fontWeight: 500, cursor: 'pointer', userSelect: 'none' }}
                onClick={() => toggleSort('targetNumber')}
              >
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  RECIPIENT <SortIndicator field="targetNumber" />
                </div>
              </th>
              <th
                style={{ padding: '16px 24px', fontWeight: 500, cursor: 'pointer', userSelect: 'none' }}
                onClick={() => toggleSort('content')}
              >
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  MESSAGE <SortIndicator field="content" />
                </div>
              </th>
              <th
                style={{ padding: '16px 24px', fontWeight: 500, textAlign: 'center', cursor: 'pointer', userSelect: 'none' }}
                onClick={() => toggleSort('status')}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  STATUS <SortIndicator field="status" />
                </div>
              </th>
              <th
                style={{ padding: '16px 24px', fontWeight: 500, textAlign: 'right', cursor: 'pointer', userSelect: 'none' }}
                onClick={() => toggleSort('createdAt')}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                  DATE & TIME <SortIndicator field="createdAt" />
                </div>
              </th>
              <th style={{ padding: '16px 24px', fontWeight: 500, textAlign: 'right' }}>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} style={{ padding: '100px', textAlign: 'center' }}>
                  <Loader2 className="animate-spin" size={48} color="var(--primary)" style={{ margin: '0 auto' }} />
                </td>
              </tr>
            ) : messages.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ padding: '100px', textAlign: 'center', color: 'var(--muted)' }}>
                  No messages found.
                </td>
              </tr>
            ) : (
              messages.map((msg) => (
                <tr key={msg.id} style={{ borderBottom: '1px solid var(--card-border)', fontSize: '14px', transition: 'background 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.01)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <td style={{ padding: '16px 24px', fontWeight: 600 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      {msg.targetNumber}
                    </div>
                    {(msg as any).session?.deviceName && (
                      <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '4px', display: 'flex', gap: '4px', alignItems: 'center' }}>
                        Via: {(msg as any).session.deviceName}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '16px 24px', color: 'var(--muted)', maxWidth: '400px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {msg.type === 'IMAGE' && <ImageIcon size={16} color="var(--primary)" />}
                        {msg.type === 'VIDEO' && <VideoIcon size={16} color="var(--primary)" />}
                        {msg.type === 'DOCUMENT' && <FileText size={16} color="var(--primary)" />}
                        {msg.type === 'AUDIO' && <Music size={16} color="var(--primary)" />}
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {msg.content?.startsWith('📷 [Image]') || msg.content?.startsWith('🎥 [Video]') || msg.content?.startsWith('📄 [Document]') || msg.content?.startsWith('🎵 [Audio]')
                            ? msg.content.split('] ').slice(1).join('] ') || msg.type
                            : msg.content || (msg.type !== 'TEXT' ? msg.type : '')}
                        </span>
                      </div>

                      {msg.mediaUrl ? (
                        <div style={{ display: 'flex', gap: '12px', marginTop: '4px' }}>
                          <a
                            href={msg.mediaUrl}
                            download
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '11px',
                              color: 'var(--muted)',
                              background: 'rgba(255, 255, 255, 0.05)',
                              textDecoration: 'none',
                              padding: '4px 8px',
                              borderRadius: '6px'
                            }}
                          >
                            <Download size={12} /> Download
                          </a>
                        </div>
                      ) : (
                        (msg.type !== 'TEXT') && (
                          <div style={{ marginTop: '4px' }}>
                            <button
                              onClick={() => handleManualDownload(msg.id)}
                              disabled={downloadingIds.has(msg.id)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                fontSize: '11px',
                                color: 'var(--muted)',
                                background: 'rgba(255, 255, 255, 0.05)',
                                border: 'none',
                                padding: '4px 12px',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                              }}
                            >
                              {downloadingIds.has(msg.id) ?
                                <Loader2 size={12} className="animate-spin" /> :
                                <Download size={12} />
                              }
                              Download from WhatsApp
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  </td>
                  <td style={{ padding: '16px 24px', textAlign: 'center' }}>
                    <span className={`status-badge ${msg.status === 'SENT' || msg.status === 'DELIVERED' || msg.status === 'READ' ? 'status-connected' :
                      msg.status === 'RECEIVED' ? 'status-received' :
                        msg.status === 'FAILED' ? 'status-disconnected' : 'status-scanning'
                      }`}>
                      {msg.status}
                    </span>
                  </td>
                  <td style={{ padding: '16px 24px', textAlign: 'right', color: 'var(--muted)' }}>
                    {new Date(msg.createdAt).toLocaleString()}
                  </td>
                  <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button
                        className="btn"
                        style={{ padding: '6px', background: 'var(--tint-subtle)' }}
                        title="Reply"
                        onClick={() => {
                          setFormData({ to: msg.targetNumber, message: '', sessionId: devices[0]?.id || '' });
                          setShowSendModal(true);
                        }}
                      >
                        <Reply size={16} />
                      </button>

                      {msg.status === 'FAILED' && (
                        <button
                          className="btn"
                          style={{ padding: '6px', background: 'rgba(59, 130, 246, 0.1)', color: 'var(--primary)' }}
                          title="Resend"
                          onClick={() => handleResendMessage(msg)}
                          disabled={sending}
                        >
                          <RefreshCcw size={16} className={sending ? 'animate-spin' : ''} />
                        </button>
                      )}

                      <button
                        className="btn"
                        style={{ padding: '6px', background: 'var(--tint-subtle)' }}
                        title="Edit Record"
                        onClick={() => setEditingMessage(msg)}
                      >
                        <Edit3 size={16} />
                      </button>

                      <button
                        className="btn"
                        style={{ padding: '6px', background: 'rgba(239, 68, 68, 0.05)', color: 'var(--danger)' }}
                        title="Delete Record"
                        onClick={() => handleDeleteMessage(msg.id)}
                        disabled={isDeleting === msg.id}
                      >
                        {isDeleting === msg.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div style={{ padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', color: 'var(--muted)' }}>
          <span>Showing {(page - 1) * 10 + 1} to {Math.min(page * 10, pagination.total)} of {pagination.total} messages</span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              className="btn btn-secondary"
              style={{
                padding: '6px 14px',
                fontSize: '12px',
                background: 'var(--card)',
                color: 'var(--foreground)',
                border: '2px solid var(--card-border)',
                boxShadow: 'var(--shadow-sm)',
                opacity: page === 1 ? 0.5 : 1,
                cursor: page === 1 ? 'not-allowed' : 'pointer'
              }}
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft size={16} /> Previous
            </button>
            <button
              className="btn btn-secondary"
              style={{
                padding: '6px 14px',
                fontSize: '12px',
                background: 'var(--card)',
                color: 'var(--foreground)',
                border: '2px solid var(--card-border)',
                boxShadow: 'var(--shadow-sm)',
                opacity: page >= pagination.pages ? 0.5 : 1,
                cursor: page >= pagination.pages ? 'not-allowed' : 'pointer'
              }}
              disabled={page >= pagination.pages}
              onClick={() => setPage(page + 1)}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>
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
