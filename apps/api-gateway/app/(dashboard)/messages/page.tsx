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
  Radio,
  Paperclip,
  CheckSquare,
  Square,
  Copy,
  Check,
  AlertTriangle,
  FileSpreadsheet,
  FileArchive,
  Smartphone,
  Sparkles,
  Smile,
  Bold,
  Italic,
  CheckCheck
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

  // Modals
  const [showSendModal, setShowSendModal] = useState(false);
  const [replyTarget, setReplyTarget] = useState<Message | null>(null);
  const [detailMessage, setDetailMessage] = useState<Message | null>(null);
  const [showClearModal, setShowClearModal] = useState(false);
  const [previewMedia, setPreviewMedia] = useState<{ url: string; type: string } | null>(null);

  // Form states
  const [sending, setSending] = useState(false);
  const [formData, setFormData] = useState({
    to: '',
    message: '',
    sessionId: '',
    tenantId: '',
    type: 'TEXT' as 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'AUDIO',
    mediaUrl: ''
  });

  // Attached file state
  const [attachedFile, setAttachedFile] = useState<{
    name: string;
    size: number;
    url: string;
    type: 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'AUDIO';
  } | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Bulk Selection & Clearing
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [clearOption, setClearOption] = useState<'days-7' | 'days-30' | 'failed' | 'all'>('days-30');
  const [isClearing, setIsClearing] = useState(false);

  // Action states
  const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set());
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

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

  // When filters change, reset to page 1 and clear selections
  useEffect(() => {
    fetchMessages(1);
    setPage(1);
    setSelectedIds([]);
  }, [debouncedSearch, sortBy, sortOrder, statusFilter, directionFilter, selectedTenant]);

  // Handle page change
  useEffect(() => {
    fetchMessages(page);
    fetchActiveDevices();
    setSelectedIds([]);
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

  // Checkbox Selection
  const toggleSelectAll = () => {
    if (selectedIds.length === messages.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(messages.map(m => m.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(x => x !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // Handle File Upload for Media Sending
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingFile(true);
    try {
      const uploadFormData = new FormData();
      uploadFormData.append('file', file);

      const res = await fetch('/api/v1/media/upload', {
        method: 'POST',
        body: uploadFormData
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setAttachedFile({
          name: data.fileName,
          size: data.fileSize,
          url: data.url,
          type: data.type
        });
        setFormData(prev => ({
          ...prev,
          mediaUrl: data.url,
          type: data.type
        }));
      } else {
        alert(data.error || 'Gagal mengunggah file.');
      }
    } catch {
      alert('Network error saat mengunggah file.');
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeAttachedFile = () => {
    setAttachedFile(null);
    setFormData(prev => ({
      ...prev,
      mediaUrl: '',
      type: 'TEXT'
    }));
  };

  // Send / Reply Message Submit
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.to) {
      alert('Nomor tujuan harus diisi.');
      return;
    }
    if (!formData.message && !formData.mediaUrl) {
      alert('Pesan teks atau file lampiran harus diisi.');
      return;
    }

    setSending(true);
    try {
      const payload: any = {
        to: formData.to,
        message: formData.message,
        sessionId: formData.sessionId,
        tenantId: formData.tenantId || undefined,
        type: formData.type || 'TEXT',
        mediaUrl: formData.mediaUrl || null
      };

      const res = await fetch('/api/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setShowSendModal(false);
        setReplyTarget(null);
        setAttachedFile(null);
        setFormData({
          to: '',
          message: '',
          sessionId: formData.sessionId,
          tenantId: '',
          type: 'TEXT',
          mediaUrl: ''
        });
        fetchMessages(1);
        setPage(1);
      } else {
        alert(data.error || 'Gagal mengirim pesan.');
      }
    } catch (err: any) {
      console.error('Error sending message:', err);
      alert('Network error saat mengirim pesan.');
    } finally {
      setSending(false);
    }
  };

  // Open Reply Modal for a Message
  const openReplyModal = (msg: Message) => {
    setReplyTarget(msg);
    setAttachedFile(null);
    setFormData({
      to: msg.targetNumber,
      message: '',
      sessionId: msg.session?.id || devices[0]?.id || '',
      tenantId: msg.tenantId || '',
      type: 'TEXT',
      mediaUrl: ''
    });
    setShowSendModal(true);
  };

  // Open New Message Modal
  const openNewMessageModal = () => {
    setReplyTarget(null);
    setAttachedFile(null);
    setFormData({
      to: '',
      message: '',
      sessionId: devices[0]?.id || '',
      tenantId: selectedTenant || '',
      type: 'TEXT',
      mediaUrl: ''
    });
    setShowSendModal(true);
  };

  // Single Delete
  const handleDeleteMessage = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus riwayat pesan ini?')) return;
    setIsDeleting(id);
    try {
      const res = await fetch(`/api/v1/messages/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setMessages(prev => prev.filter(m => m.id !== id));
        setSelectedIds(prev => prev.filter(x => x !== id));
        if (detailMessage?.id === id) setDetailMessage(null);
      } else {
        alert('Gagal menghapus pesan.');
      }
    } catch {
      alert('Network error.');
    } finally {
      setIsDeleting(null);
    }
  };

  // Bulk Delete Selected
  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Hapus ${selectedIds.length} pesan terpilih secara permanen?`)) return;

    setIsBulkDeleting(true);
    try {
      const res = await fetch('/api/v1/messages', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, tenantId: selectedTenant || undefined })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSelectedIds([]);
        fetchMessages(page);
      } else {
        alert(data.error || 'Gagal menghapus pesan terpilih.');
      }
    } catch {
      alert('Network error saat menghapus pesan terpilih.');
    } finally {
      setIsBulkDeleting(false);
    }
  };

  // Clear / Purge Messages Modal Submit
  const handleExecuteClear = async () => {
    let confirmPrompt = 'Apakah Anda yakin ingin menjalankan pembersihan riwayat pesan ini?';
    if (clearOption === 'all') {
      confirmPrompt = 'PERINGATAN: Seluruh riwayat pesan di workspace ini akan dihapus secara permanen. Lanjutkan?';
    }
    if (!confirm(confirmPrompt)) return;

    setIsClearing(true);
    try {
      let body: any = { tenantId: selectedTenant || undefined };
      if (clearOption === 'days-7') body.olderThanDays = 7;
      else if (clearOption === 'days-30') body.olderThanDays = 30;
      else if (clearOption === 'failed') body.status = 'FAILED';
      else if (clearOption === 'all') body.clearAll = true;

      const res = await fetch('/api/v1/messages', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert(data.message || 'Pembersihan pesan berhasil.');
        setShowClearModal(false);
        fetchMessages(1);
        setPage(1);
      } else {
        alert(data.error || 'Gagal membersihkan riwayat pesan.');
      }
    } catch {
      alert('Network error saat membersihkan pesan.');
    } finally {
      setIsClearing(false);
    }
  };

  // Manual Download Media from WA
  const handleManualDownload = async (id: string) => {
    setDownloadingIds(prev => new Set(prev).add(id));
    try {
      const res = await fetch(`/api/v1/messages/${id}/download`, {
        method: 'POST'
      });
      const data = await res.json();
      if (data.success) {
        fetchMessages(page);
        if (detailMessage && detailMessage.id === id) {
          setDetailMessage({ ...detailMessage, mediaUrl: data.mediaUrl });
        }
      } else {
        alert(data.error || 'Gagal mendownload media.');
      }
    } catch {
      alert('Network error.');
    } finally {
      setDownloadingIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  // Resend Failed Message
  const handleResendMessage = async (msg: Message) => {
    setSending(true);
    try {
      const res = await fetch('/api/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: msg.targetNumber,
          message: msg.content,
          sessionId: msg.session?.id || devices[0]?.id,
          type: msg.type,
          mediaUrl: msg.mediaUrl
        })
      });
      if (res.ok) {
        fetchMessages(1);
        setPage(1);
      } else {
        const d = await res.json();
        alert(d.error || 'Gagal mengirim ulang.');
      }
    } catch {
      alert('Network error.');
    } finally {
      setSending(false);
    }
  };

  // Copy text to clipboard
  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Quick reply canned templates with friendly tags
  const quickTemplates = [
    { label: '👋 Salam Pembuka', text: 'Halo! Terima kasih telah menghubungi kami. Ada yang bisa kami bantu hari ini?' },
    { label: '⏳ Sedang Dicek', text: 'Mohon tunggu sebentar ya Bapak/Ibu, tim kami sedang melakukan pengecekan data.' },
    { label: '✅ Selesai Diproses', text: 'Halo, permintaan / transaksi Anda telah berhasil kami proses. Terima kasih!' },
    { label: '🙏 Terima Kasih', text: 'Terima kasih banyak atas konfirmasinya. Semoga harinya menyenangkan!' },
    { label: '📋 Info Tagihan', text: 'Halo, berikut kami kirimkan rincian informasi dan dokumen Anda. Silakan dicek kembali, terima kasih.' }
  ];

  // Helper for quick formatting (*teks*, _teks_, ~teks~)
  const insertFormatting = (symbol: string) => {
    setFormData(prev => ({
      ...prev,
      message: prev.message ? `${prev.message} ${symbol}teks${symbol}` : `${symbol}teks${symbol}`
    }));
  };

  // Helper for emoji insertion
  const insertEmoji = (emoji: string) => {
    setFormData(prev => ({
      ...prev,
      message: prev.message ? `${prev.message} ${emoji}` : emoji
    }));
  };

  const getMediaIcon = (type: string, size = 15, filename = '') => {
    if (type === 'IMAGE') return <ImageIcon size={size} style={{ color: '#10b981', flexShrink: 0 }} />;
    if (type === 'VIDEO') return <VideoIcon size={size} style={{ color: '#8b5cf6', flexShrink: 0 }} />;
    if (type === 'AUDIO') return <Music size={size} style={{ color: '#ec4899', flexShrink: 0 }} />;
    const fn = (filename || '').toLowerCase();
    if (fn.endsWith('.xls') || fn.endsWith('.xlsx') || fn.endsWith('.csv')) {
      return <FileSpreadsheet size={size} style={{ color: '#10b981', flexShrink: 0 }} />;
    }
    if (fn.endsWith('.zip') || fn.endsWith('.rar') || fn.endsWith('.7z')) {
      return <FileArchive size={size} style={{ color: '#f59e0b', flexShrink: 0 }} />;
    }
    return <FileText size={size} style={{ color: '#ef4444', flexShrink: 0 }} />;
  };

  return (
    <div>
      {/* Header */}
      <header style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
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
            Pantau arus pesan masuk (Inbound) dan pesan keluar (Outbound) dengan dukungan teks & media lengkap (PDF, Excel, Gambar, dll.).
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            className="btn btn-secondary"
            onClick={() => setShowClearModal(true)}
            title="Bersihkan riwayat pesan lama"
            style={{
              background: 'var(--card)',
              color: 'var(--danger)',
              border: '1px solid var(--card-border)',
              fontSize: '12px',
              padding: '8px 12px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Trash2 size={14} /> Bersihkan Pesan
          </button>

          <button
            className="btn btn-secondary"
            onClick={() => setAutoRefresh(!autoRefresh)}
            title={autoRefresh ? 'Jeda Sinkronisasi Otomatis' : 'Aktifkan Sinkronisasi Otomatis'}
            style={{
              background: 'var(--card)',
              color: 'var(--foreground)',
              border: '1px solid var(--card-border)',
              fontSize: '12px',
              padding: '8px 12px'
            }}
          >
            <Radio size={14} style={{ color: autoRefresh ? '#10b981' : 'var(--muted)' }} />
            {autoRefresh ? 'Pause' : 'Resume'}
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
              padding: '8px 12px'
            }}
          >
            <RefreshCcw size={14} className={loading ? 'animate-spin' : ''} /> Segarkan
          </button>

          <button
            className="btn btn-primary"
            onClick={openNewMessageModal}
            style={{ fontSize: '12px', padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Plus size={16} /> Kirim Pesan Baru
          </button>
        </div>
      </header>

      {/* Direction Filter Tabs & Workspace Selector */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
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

      {/* Floating Bulk Action Bar (when messages are selected) */}
      {selectedIds.length > 0 && (
        <div style={{
          marginBottom: '14px',
          padding: '10px 16px',
          background: 'var(--surface-inset)',
          border: '1px solid var(--primary)',
          borderRadius: '10px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          animation: 'fadeIn 0.2s ease'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', fontWeight: 600 }}>
            <CheckSquare size={16} color="var(--primary)" />
            <span>Terpilih <strong>{selectedIds.length}</strong> pesan</span>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setSelectedIds([])}
              className="btn btn-secondary"
              style={{ padding: '6px 12px', fontSize: '12px' }}
            >
              Batal Pilih
            </button>
            <button
              onClick={handleBulkDelete}
              disabled={isBulkDeleting}
              className="btn"
              style={{
                background: 'var(--danger)',
                color: '#fff',
                padding: '6px 14px',
                fontSize: '12px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              {isBulkDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
              Hapus Terpilih ({selectedIds.length})
            </button>
          </div>
        </div>
      )}

      {/* Main Glass Card Table */}
      <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
        {/* Search & Filter Bar */}
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--card-border)', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
            <Search size={15} style={{ position: 'absolute', left: '12px', top: '10px', color: 'var(--muted)' }} />
            <input
              type="text"
              placeholder="Cari berdasarkan nomor kontak atau isi pesan..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: '100%',
                background: 'var(--surface-inset)',
                border: '1px solid var(--card-border)',
                padding: '7px 12px 7px 34px',
                borderRadius: '8px',
                color: 'var(--foreground)',
                outline: 'none',
                fontSize: '12px'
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
                padding: '7px 12px'
              }}
            >
              <Filter size={14} /> {statusFilter ? `Status: ${statusFilter}` : 'Filter Status'}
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
                <th style={{ padding: '12px 14px', width: '38px', textAlign: 'center' }}>
                  <button
                    onClick={toggleSelectAll}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', padding: 0 }}
                    title={selectedIds.length === messages.length && messages.length > 0 ? 'Batal Pilih Semua' : 'Pilih Semua'}
                  >
                    {selectedIds.length === messages.length && messages.length > 0 ? (
                      <CheckSquare size={16} color="var(--primary)" />
                    ) : (
                      <Square size={16} />
                    )}
                  </button>
                </th>
                <th style={{ padding: '12px 16px', fontWeight: 600, width: '110px' }}>Arah</th>
                <th
                  style={{ padding: '12px 16px', fontWeight: 600, cursor: 'pointer', userSelect: 'none', width: '170px' }}
                  onClick={() => toggleSort('targetNumber')}
                >
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    Kontak / Nomor <SortIndicator field="targetNumber" />
                  </div>
                </th>
                <th
                  style={{ padding: '12px 16px', fontWeight: 600, cursor: 'pointer', userSelect: 'none', minWidth: '260px' }}
                  onClick={() => toggleSort('content')}
                >
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    Isi Pesan <SortIndicator field="content" />
                  </div>
                </th>
                <th
                  style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'center', cursor: 'pointer', userSelect: 'none', width: '110px' }}
                  onClick={() => toggleSort('status')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    Status <SortIndicator field="status" />
                  </div>
                </th>
                <th
                  style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right', cursor: 'pointer', userSelect: 'none', width: '130px' }}
                  onClick={() => toggleSort('createdAt')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                    Waktu <SortIndicator field="createdAt" />
                  </div>
                </th>
                <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right', width: '140px' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ padding: '70px', textAlign: 'center' }}>
                    <Loader2 className="animate-spin" size={36} color="var(--primary)" style={{ margin: '0 auto 10px' }} />
                    <p style={{ color: 'var(--muted)', fontSize: '13px' }}>Memuat riwayat pesan...</p>
                  </td>
                </tr>
              ) : messages.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '70px', textAlign: 'center', color: 'var(--muted)' }}>
                    <div style={{ maxWidth: '320px', margin: '0 auto' }}>
                      <Clock size={36} style={{ margin: '0 auto 10px', opacity: 0.3 }} />
                      <p style={{ fontWeight: 600, fontSize: '14px', marginBottom: '4px' }}>Belum ada pesan yang ditemukan</p>
                      <p style={{ fontSize: '12px' }}>Pesan masuk atau keluar akan otomatis tampil di sini saat WhatsApp terhubung.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                messages.map((msg) => {
                  const isInbound = msg.direction === 'INBOUND';
                  const isSelected = selectedIds.includes(msg.id);
                  const isLongText = (msg.content || '').length > 130;

                  return (
                    <tr
                      key={msg.id}
                      style={{
                        borderBottom: '1px solid var(--card-border)',
                        fontSize: '13px',
                        background: isSelected ? 'rgba(99, 102, 241, 0.04)' : 'transparent',
                        transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={e => {
                        if (!isSelected) e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                      }}
                      onMouseLeave={e => {
                        if (!isSelected) e.currentTarget.style.background = 'transparent';
                      }}
                    >
                      {/* Checkbox */}
                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        <button
                          onClick={() => toggleSelectOne(msg.id)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: isSelected ? 'var(--primary)' : 'var(--muted)', padding: 0 }}
                        >
                          {isSelected ? <CheckSquare size={16} /> : <Square size={16} />}
                        </button>
                      </td>

                      {/* Direction Column */}
                      <td style={{ padding: '12px 16px' }}>
                        {isInbound ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                            padding: '3px 7px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 700,
                            background: 'rgba(16, 185, 129, 0.12)',
                            color: '#10b981',
                            border: '1px solid rgba(16, 185, 129, 0.25)'
                          }}>
                            <ArrowDownLeft size={12} strokeWidth={2.5} /> MASUK
                          </span>
                        ) : (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                            padding: '3px 7px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 700,
                            background: 'rgba(59, 130, 246, 0.12)',
                            color: '#3b82f6',
                            border: '1px solid rgba(59, 130, 246, 0.25)'
                          }}>
                            <ArrowUpRight size={12} strokeWidth={2.5} /> KELUAR
                          </span>
                        )}
                      </td>

                      {/* Contact / Number */}
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontWeight: 700, letterSpacing: '0.01em' }}>
                          {msg.targetNumber}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '2px', display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' }}>
                          <span>{isInbound ? 'Pengirim' : 'Tujuan'}</span>
                          {msg.session?.deviceName && (
                            <>
                              <span>•</span>
                              <span>{msg.session.deviceName}</span>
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
                      <td style={{ padding: '12px 16px', maxWidth: '420px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                            {getMediaIcon(msg.type, 15)}
                            <div style={{ flex: 1 }}>
                              <p
                                onClick={() => setDetailMessage(msg)}
                                title="Klik untuk membaca pesan lengkap"
                                style={{
                                  margin: 0,
                                  whiteSpace: 'pre-wrap',
                                  wordBreak: 'break-word',
                                  display: '-webkit-box',
                                  WebkitLineClamp: 3,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                  lineHeight: 1.4,
                                  cursor: 'pointer'
                                }}
                              >
                                {msg.content || (msg.type !== 'TEXT' ? `[Lampiran ${msg.type}]` : '')}
                              </p>

                              {isLongText && (
                                <button
                                  onClick={() => setDetailMessage(msg)}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: 'var(--primary)',
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    padding: '2px 0 0',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px'
                                  }}
                                >
                                  <Eye size={12} /> Lihat Selengkapnya...
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Media Download & Preview Link */}
                          {msg.mediaUrl ? (
                            <div style={{ display: 'flex', gap: '8px', marginTop: '2px', alignItems: 'center' }}>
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
                                  color: 'var(--foreground)',
                                  background: 'var(--surface-inset)',
                                  border: '1px solid var(--card-border)',
                                  textDecoration: 'none',
                                  padding: '3px 8px',
                                  borderRadius: '5px',
                                  fontWeight: 500
                                }}
                              >
                                <Download size={11} /> Download File
                              </a>

                              {msg.type === 'IMAGE' && (
                                <button
                                  onClick={() => setPreviewMedia({ url: msg.mediaUrl!, type: 'IMAGE' })}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    fontSize: '11px',
                                    color: 'var(--primary)',
                                    background: 'transparent',
                                    border: 'none',
                                    cursor: 'pointer',
                                    fontWeight: 600
                                  }}
                                >
                                  <Eye size={11} /> Preview
                                </button>
                              )}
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
                                    borderRadius: '5px',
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
                      <td style={{ padding: '12px 16px', textAlign: 'center' }}>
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
                      <td style={{ padding: '12px 16px', textAlign: 'right', color: 'var(--muted)', whiteSpace: 'nowrap', fontSize: '12px' }}>
                        <div>{new Date(msg.createdAt).toLocaleDateString('id-ID')}</div>
                        <div style={{ fontSize: '11px', opacity: 0.8 }}>
                          {new Date(msg.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '5px', justifyContent: 'flex-end' }}>
                          <button
                            className="btn"
                            style={{ padding: '5px 7px', background: 'var(--surface-inset)', border: '1px solid var(--card-border)' }}
                            title="Lihat Detail Pesan"
                            onClick={() => setDetailMessage(msg)}
                          >
                            <Eye size={13} />
                          </button>

                          <button
                            className="btn"
                            style={{ padding: '5px 7px', background: 'var(--surface-inset)', border: '1px solid var(--card-border)', color: 'var(--primary)' }}
                            title="Balas Pesan Ini"
                            onClick={() => openReplyModal(msg)}
                          >
                            <Reply size={13} />
                          </button>

                          {msg.status === 'FAILED' && (
                            <button
                              className="btn"
                              style={{ padding: '5px 7px', background: 'rgba(59, 130, 246, 0.1)', color: 'var(--primary)' }}
                              title="Kirim Ulang"
                              onClick={() => handleResendMessage(msg)}
                              disabled={sending}
                            >
                              <RefreshCcw size={13} />
                            </button>
                          )}

                          <button
                            className="btn"
                            style={{ padding: '5px 7px', background: 'rgba(239, 68, 68, 0.08)', color: 'var(--danger)' }}
                            title="Hapus Pesan"
                            onClick={() => handleDeleteMessage(msg.id)}
                            disabled={isDeleting === msg.id}
                          >
                            <Trash2 size={13} />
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
        <div style={{ padding: '12px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: 'var(--muted)', borderTop: '1px solid var(--card-border)', flexWrap: 'wrap', gap: '10px' }}>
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

      {/* DETAIL PESAN MODAL (Menjawab pertanyaan #1) */}
      {detailMessage && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1100,
          padding: '20px'
        }}>
          <div style={{
            width: '100%',
            maxWidth: '580px',
            background: 'var(--card)',
            borderRadius: '20px',
            border: '1px solid var(--border-subtle)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            padding: '24px',
            overflow: 'hidden'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: 800, margin: 0 }}>Detail Pesan</h2>
                {detailMessage.direction === 'INBOUND' ? (
                  <span style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: '6px',
                    background: 'rgba(16, 185, 129, 0.15)',
                    color: '#10b981',
                    border: '1px solid rgba(16, 185, 129, 0.3)'
                  }}>
                    PESAN MASUK
                  </span>
                ) : (
                  <span style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: '6px',
                    background: 'rgba(59, 130, 246, 0.15)',
                    color: '#3b82f6',
                    border: '1px solid rgba(59, 130, 246, 0.3)'
                  }}>
                    PESAN KELUAR
                  </span>
                )}
              </div>
              <button
                onClick={() => setDetailMessage(null)}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'var(--surface-inset)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--muted)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Meta info grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '12px',
              padding: '12px',
              background: 'var(--surface-inset)',
              borderRadius: '12px',
              border: '1px solid var(--border-subtle)',
              marginBottom: '16px',
              fontSize: '12px'
            }}>
              <div>
                <span style={{ color: 'var(--muted)', display: 'block', marginBottom: '2px' }}>
                  {detailMessage.direction === 'INBOUND' ? 'Nomor Pengirim' : 'Nomor Tujuan'}:
                </span>
                <strong style={{ fontSize: '13px' }}>{detailMessage.targetNumber}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--muted)', display: 'block', marginBottom: '2px' }}>Perangkat:</span>
                <strong>{detailMessage.session?.deviceName || '-'}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--muted)', display: 'block', marginBottom: '2px' }}>Waktu:</span>
                <strong>{new Date(detailMessage.createdAt).toLocaleString('id-ID')}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--muted)', display: 'block', marginBottom: '2px' }}>Status Pengiriman:</span>
                <strong style={{ color: detailMessage.status === 'RECEIVED' ? '#10b981' : detailMessage.status === 'FAILED' ? '#ef4444' : 'var(--primary)' }}>
                  {detailMessage.status}
                </strong>
              </div>
            </div>

            {/* Full Content Box */}
            <div style={{ marginBottom: '16px', flex: 1, overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--muted)' }}>
                  Isi Pesan Lengkap:
                </label>
                <button
                  onClick={() => handleCopyText(detailMessage.content || '', detailMessage.id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: copiedId === detailMessage.id ? '#10b981' : 'var(--muted)',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  {copiedId === detailMessage.id ? <Check size={12} /> : <Copy size={12} />}
                  {copiedId === detailMessage.id ? 'Tersalin' : 'Salin Teks'}
                </button>
              </div>

              <div style={{
                background: 'var(--surface-inset)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '12px',
                padding: '14px',
                fontSize: '13px',
                lineHeight: 1.6,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                maxHeight: '220px',
                overflowY: 'auto'
              }}>
                {detailMessage.content || <em style={{ color: 'var(--muted)' }}>Tidak ada teks isi pesan.</em>}
              </div>
            </div>

            {/* Media Attachment if available */}
            {detailMessage.mediaUrl && (
              <div style={{
                marginBottom: '20px',
                padding: '12px',
                border: '1px solid var(--border-subtle)',
                borderRadius: '12px',
                background: 'var(--surface-inset)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {getMediaIcon(detailMessage.type, 18, detailMessage.mediaUrl)}
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: 600 }}>File Media ({detailMessage.type})</div>
                      <div style={{ fontSize: '11px', color: 'var(--muted)' }}>{detailMessage.mediaUrl}</div>
                    </div>
                  </div>
                  <a
                    href={detailMessage.mediaUrl}
                    download
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary"
                    style={{ fontSize: '11px', padding: '6px 12px' }}
                  >
                    <Download size={13} /> Download
                  </a>
                </div>
              </div>
            )}

            {/* Footer buttons */}
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                className="btn btn-secondary"
                style={{ flex: 1, padding: '10px' }}
                onClick={() => setDetailMessage(null)}
              >
                Tutup
              </button>
              <button
                className="btn btn-primary"
                style={{ flex: 1.5, padding: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                onClick={() => {
                  const target = detailMessage;
                  setDetailMessage(null);
                  openReplyModal(target);
                }}
              >
                <Reply size={15} /> Balas Pesan Ini
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODERN & BEAUTIFUL REPLY & SEND MESSAGE MODAL */}
      {showSendModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '16px'
        }}>
          <div style={{
            width: '100%',
            maxWidth: '680px',
            maxHeight: '94vh',
            display: 'flex',
            flexDirection: 'column',
            background: 'var(--card)',
            borderRadius: '20px',
            border: '1px solid var(--border-subtle)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.05)',
            overflow: 'hidden'
          }}>
            {/* Header Banner */}
            <div style={{
              padding: '18px 24px',
              borderBottom: '1px solid var(--border-subtle)',
              background: replyTarget 
                ? 'linear-gradient(135deg, rgba(37, 211, 102, 0.08) 0%, rgba(124, 58, 237, 0.05) 100%)'
                : 'linear-gradient(135deg, rgba(124, 58, 237, 0.08) 0%, rgba(37, 211, 102, 0.05) 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '12px',
                  background: replyTarget 
                    ? 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)'
                    : 'linear-gradient(135deg, #7c3aed 0%, #6366f1 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  boxShadow: '0 4px 10px rgba(0,0,0,0.12)'
                }}>
                  {replyTarget ? <Reply size={22} /> : <Send size={20} />}
                </div>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 800, margin: 0, color: 'var(--foreground)' }}>
                    {replyTarget ? 'Balas Pesan WhatsApp' : 'Kirim Pesan WhatsApp'}
                  </h2>
                  <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--muted)' }}>
                    {replyTarget 
                      ? `Membalas pesan langsung ke kontak ${replyTarget.targetNumber}`
                      : 'Kirim pesan instan atau dokumen ke nomor tujuan pelanggan'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowSendModal(false)}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'var(--surface-inset)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--muted)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'background 0.15s ease'
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={handleSendMessage} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflowY: 'auto' }}>
              <div style={{ padding: '20px 24px', flex: 1, overflowY: 'auto' }}>
                
                {/* Quoted Bubble if Replying */}
                {replyTarget && (
                  <div style={{
                    background: 'rgba(37, 211, 102, 0.08)',
                    borderLeft: '4px solid #25D366',
                    padding: '12px 16px',
                    borderRadius: '0 12px 12px 0',
                    marginBottom: '18px',
                    fontSize: '12px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#128C7E', fontWeight: 700, marginBottom: '4px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Reply size={13} /> Membalas dari: {replyTarget.targetNumber}
                      </span>
                      <span style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: 500 }}>
                        {new Date(replyTarget.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div style={{
                      color: 'var(--foreground)',
                      fontStyle: 'italic',
                      lineHeight: 1.4,
                      maxHeight: '42px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      &ldquo;{replyTarget.content || `[Lampiran ${replyTarget.type}]`}&rdquo;
                    </div>
                  </div>
                )}

                {/* 2-Columns Grid: Perangkat & Nomor Tujuan */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '14px',
                  marginBottom: '18px'
                }}>
                  {/* Select Device */}
                  <div>
                    <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px', fontSize: '12px', fontWeight: 700, color: 'var(--foreground)' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Smartphone size={14} color="var(--primary)" /> Perangkat Pengirim
                      </span>
                      {devices.length > 0 && (
                        <span style={{ fontSize: '10px', color: '#10b981', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }} />
                          Siap Kirim
                        </span>
                      )}
                    </label>

                    {devices.length === 0 ? (
                      <p style={{ fontSize: '12px', color: 'var(--danger)', margin: 0, padding: '10px 14px', background: 'rgba(239, 68, 68, 0.08)', borderRadius: '10px' }}>
                        Tidak ada perangkat WA terhubung.
                      </p>
                    ) : (
                      <select
                        value={formData.sessionId}
                        onChange={e => setFormData({ ...formData, sessionId: e.target.value })}
                        style={{
                          width: '100%',
                          background: 'var(--surface-inset)',
                          border: '1px solid var(--border-subtle)',
                          padding: '10px 14px',
                          borderRadius: '10px',
                          color: 'var(--foreground)',
                          fontSize: '13px',
                          fontWeight: 500,
                          outline: 'none',
                          cursor: 'pointer'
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
                  <div>
                    <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px', fontSize: '12px', fontWeight: 700, color: 'var(--foreground)' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Send size={13} color="#25D366" /> Nomor Tujuan WhatsApp
                      </span>
                      <span style={{ fontSize: '10px', color: 'var(--muted)', fontWeight: 500 }}>
                        (08... / 628...)
                      </span>
                    </label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <span style={{
                        position: 'absolute',
                        left: '12px',
                        fontSize: '12px',
                        fontWeight: 700,
                        color: 'var(--muted)',
                        pointerEvents: 'none'
                      }}>
                        🇮🇩 +62
                      </span>
                      <input
                        type="text"
                        placeholder="812-3456-7890 atau 0812..."
                        value={formData.to}
                        onChange={e => setFormData({ ...formData, to: e.target.value })}
                        style={{
                          width: '100%',
                          background: 'var(--surface-inset)',
                          border: '1px solid var(--border-subtle)',
                          padding: '10px 14px 10px 68px',
                          borderRadius: '10px',
                          color: 'var(--foreground)',
                          fontSize: '13px',
                          fontWeight: 500,
                          outline: 'none'
                        }}
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Quick Reply & Template Chips (ALWAYS VISIBLE for both New Message and Reply) */}
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '5px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      <Sparkles size={12} color="#7c3aed" /> Template Pesan Cepat:
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--muted)' }}>Klik untuk isi otomatis</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {quickTemplates.map((tpl, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, message: tpl.text }))}
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          background: 'var(--surface-inset)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: '20px',
                          padding: '5px 12px',
                          color: 'var(--foreground)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Message Content Area */}
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--foreground)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Edit3 size={13} color="var(--primary)" /> Isi Pesan
                    </label>

                    {/* Quick Formatting Tools */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button
                        type="button"
                        onClick={() => insertFormatting('*')}
                        title="Tebal (*teks*)"
                        style={{
                          padding: '3px 7px',
                          fontSize: '11px',
                          fontWeight: 800,
                          background: 'var(--surface-inset)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          color: 'var(--foreground)'
                        }}
                      >
                        B
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting('_')}
                        title="Miring (_teks_)"
                        style={{
                          padding: '3px 7px',
                          fontSize: '11px',
                          fontStyle: 'italic',
                          fontWeight: 700,
                          background: 'var(--surface-inset)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          color: 'var(--foreground)'
                        }}
                      >
                        I
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting('~')}
                        title="Coret (~teks~)"
                        style={{
                          padding: '3px 7px',
                          fontSize: '11px',
                          textDecoration: 'line-through',
                          background: 'var(--surface-inset)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          color: 'var(--foreground)'
                        }}
                      >
                        S
                      </button>

                      <span style={{ width: '1px', height: '14px', background: 'var(--border-subtle)', margin: '0 2px' }} />

                      {['😊', '👍', '🙏', '✅', '📦'].map((emo, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => insertEmoji(emo)}
                          style={{
                            padding: '2px 5px',
                            fontSize: '12px',
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer'
                          }}
                        >
                          {emo}
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    rows={4}
                    placeholder="Ketik isi pesan atau balasan WhatsApp di sini..."
                    value={formData.message}
                    onChange={e => setFormData({ ...formData, message: e.target.value })}
                    style={{
                      width: '100%',
                      background: 'var(--surface-inset)',
                      border: '1px solid var(--border-subtle)',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      color: 'var(--foreground)',
                      fontSize: '13px',
                      outline: 'none',
                      resize: 'none',
                      lineHeight: 1.5,
                      fontFamily: 'inherit'
                    }}
                  />
                </div>

                {/* Media Attachment Upload Section */}
                <div style={{ marginBottom: '16px' }}>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    style={{ display: 'none' }}
                    accept="image/*,video/*,audio/*,.pdf,.xlsx,.xls,.csv,.docx,.doc,.zip,.rar,.txt"
                  />

                  {attachedFile ? (
                    <div style={{
                      padding: '12px 16px',
                      border: '1px solid #10b981',
                      background: 'rgba(16, 185, 129, 0.08)',
                      borderRadius: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden' }}>
                        <div style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '8px',
                          background: 'rgba(16, 185, 129, 0.15)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {getMediaIcon(attachedFile.type, 18, attachedFile.name)}
                        </div>
                        <div style={{ overflow: 'hidden' }}>
                          <div style={{ fontSize: '13px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--foreground)' }}>
                            {attachedFile.name}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--muted)', display: 'flex', gap: '6px' }}>
                            <span>{(attachedFile.size / 1024).toFixed(1)} KB</span>
                            <span>•</span>
                            <span style={{ textTransform: 'uppercase', fontWeight: 600, color: '#10b981' }}>{attachedFile.type} Terlampir</span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={removeAttachedFile}
                        style={{
                          background: 'rgba(239, 68, 68, 0.1)',
                          border: 'none',
                          color: '#ef4444',
                          cursor: 'pointer',
                          padding: '6px',
                          borderRadius: '8px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                        title="Hapus Lampiran"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        background: 'var(--surface-inset)',
                        border: '1.5px dashed var(--border-subtle)',
                        borderRadius: '12px',
                        padding: '14px 18px',
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: uploadingFile ? 'not-allowed' : 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '8px',
                          background: 'rgba(124, 58, 237, 0.1)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {uploadingFile ? <Loader2 size={18} className="animate-spin" color="var(--primary)" /> : <Paperclip size={18} color="var(--primary)" />}
                        </div>
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--foreground)' }}>
                            {uploadingFile ? 'Sedang Mengunggah File...' : 'Lampirkan Dokumen atau Media'}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '2px' }}>
                            PDF, Excel (.xlsx/.xls), Word, ZIP, Gambar JPG/PNG (Maks 50 MB)
                          </div>
                        </div>
                      </div>

                      <span style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        color: 'var(--primary)',
                        padding: '5px 10px',
                        background: 'rgba(124, 58, 237, 0.08)',
                        borderRadius: '6px'
                      }}>
                        Pilih File
                      </span>
                    </div>
                  )}
                </div>

                {/* Live WhatsApp Bubble Preview (Real-time Outbound Chat Simulation) */}
                <div style={{
                  background: 'var(--surface-inset)',
                  borderRadius: '14px',
                  padding: '14px',
                  border: '1px solid var(--border-subtle)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#25D366' }} />
                      <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--foreground)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        Pratinjau Pesan di WhatsApp
                      </span>
                    </div>
                    <span style={{ fontSize: '11px', color: 'var(--muted)' }}>
                      {formData.message.length} karakter
                    </span>
                  </div>

                  {/* WhatsApp Chat Canvas */}
                  <div style={{
                    background: '#e5ddd5',
                    backgroundImage: 'radial-gradient(rgba(0,0,0,0.06) 1px, transparent 1px)',
                    backgroundSize: '12px 12px',
                    borderRadius: '10px',
                    padding: '14px',
                    display: 'flex',
                    justifyContent: 'flex-end'
                  }}>
                    {/* Outbound WhatsApp Message Bubble */}
                    <div style={{
                      maxWidth: '85%',
                      background: '#d9fdd3',
                      borderRadius: '8px 0px 8px 8px',
                      padding: '8px 10px 4px 10px',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.15)',
                      color: '#111b21',
                      fontSize: '13px',
                      lineHeight: 1.45
                    }}>
                      {/* Quoted Bubble inside preview */}
                      {replyTarget && (
                        <div style={{
                          background: 'rgba(0,0,0,0.06)',
                          borderLeft: '4px solid #128c7e',
                          borderRadius: '4px',
                          padding: '4px 8px',
                          marginBottom: '6px',
                          fontSize: '11px',
                          color: '#54656f'
                        }}>
                          <div style={{ fontWeight: 700, color: '#128c7e', fontSize: '11px' }}>
                            {replyTarget.targetNumber}
                          </div>
                          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxHeight: '18px' }}>
                            {replyTarget.content || `[${replyTarget.type}]`}
                          </div>
                        </div>
                      )}

                      {/* Attachment preview inside bubble */}
                      {attachedFile && (
                        <div style={{
                          background: 'rgba(255,255,255,0.75)',
                          borderRadius: '6px',
                          padding: '6px 10px',
                          marginBottom: '6px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          fontSize: '11px',
                          color: '#111b21'
                        }}>
                          {getMediaIcon(attachedFile.type, 16, attachedFile.name)}
                          <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {attachedFile.name}
                          </span>
                        </div>
                      )}

                      {/* Text */}
                      <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: '#111b21' }}>
                        {formData.message || (
                          <span style={{ color: '#8696a0', fontStyle: 'italic' }}>
                            Ketik pesan Anda di atas untuk melihat tampilan langsung...
                          </span>
                        )}
                      </div>

                      {/* Timestamp & Double Blue Ticks */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        gap: '3px',
                        marginTop: '3px',
                        fontSize: '10px',
                        color: '#667781'
                      }}>
                        <span>{new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                        <CheckCheck size={14} color="#53bdeb" />
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              {/* Action Buttons in Modal Footer */}
              <div style={{
                padding: '16px 24px',
                borderTop: '1px solid var(--border-subtle)',
                background: 'var(--surface-inset)',
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: '12px'
              }}>
                <button
                  type="button"
                  onClick={() => setShowSendModal(false)}
                  style={{
                    background: 'transparent',
                    border: '1px solid var(--border-subtle)',
                    padding: '10px 18px',
                    borderRadius: '10px',
                    fontSize: '13px',
                    fontWeight: 600,
                    color: 'var(--muted)',
                    cursor: 'pointer'
                  }}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={sending || uploadingFile || devices.length === 0}
                  style={{
                    background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                    border: 'none',
                    padding: '10px 22px',
                    borderRadius: '10px',
                    fontSize: '13px',
                    fontWeight: 700,
                    color: '#ffffff',
                    cursor: (sending || uploadingFile || devices.length === 0) ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    boxShadow: '0 4px 12px rgba(37, 211, 102, 0.35)',
                    opacity: (sending || uploadingFile || devices.length === 0) ? 0.6 : 1,
                    transition: 'transform 0.1s ease, box-shadow 0.1s ease'
                  }}
                >
                  {sending ? <Loader2 className="animate-spin" size={16} /> : <Send size={15} />}
                  {replyTarget ? 'Kirim Balasan' : 'Kirim Pesan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BERSIHKAN PESAN / PURGE MODAL (Menjawab pertanyaan #3) */}
      {showClearModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1100,
          padding: '20px'
        }}>
          <div style={{
            width: '100%',
            maxWidth: '500px',
            background: 'var(--card)',
            borderRadius: '20px',
            border: '1px solid var(--border-subtle)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            padding: '24px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--danger)' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: 'rgba(239, 68, 68, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 800, margin: 0, color: 'var(--foreground)' }}>
                    Bersihkan Riwayat Pesan
                  </h2>
                  <p style={{ margin: 0, fontSize: '12px', color: 'var(--muted)' }}>
                    Pembersihan otomatis data log pesan
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowClearModal(false)}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'var(--surface-inset)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--muted)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
            </div>

            <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '18px', lineHeight: 1.5 }}>
              Pilihlah kriteria pesan yang ingin dibersihkan dari database untuk menghemat ruang penyimpanan.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '22px' }}>
              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '12px',
                border: '1px solid var(--border-subtle)',
                background: clearOption === 'days-30' ? 'rgba(124, 58, 237, 0.08)' : 'var(--surface-inset)',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}>
                <input
                  type="radio"
                  name="clearOption"
                  checked={clearOption === 'days-30'}
                  onChange={() => setClearOption('days-30')}
                />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--foreground)' }}>Hapus pesan lebih dari 30 hari yang lalu</div>
                  <div style={{ fontSize: '11px', color: 'var(--muted)' }}>Membersihkan pesan lama yang sudah tidak aktif</div>
                </div>
              </label>

              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '12px',
                border: '1px solid var(--border-subtle)',
                background: clearOption === 'days-7' ? 'rgba(124, 58, 237, 0.08)' : 'var(--surface-inset)',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}>
                <input
                  type="radio"
                  name="clearOption"
                  checked={clearOption === 'days-7'}
                  onChange={() => setClearOption('days-7')}
                />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--foreground)' }}>Hapus pesan lebih dari 7 hari yang lalu</div>
                  <div style={{ fontSize: '11px', color: 'var(--muted)' }}>Membersihkan riwayat mingguan</div>
                </div>
              </label>

              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '12px',
                border: '1px solid var(--border-subtle)',
                background: clearOption === 'failed' ? 'rgba(124, 58, 237, 0.08)' : 'var(--surface-inset)',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}>
                <input
                  type="radio"
                  name="clearOption"
                  checked={clearOption === 'failed'}
                  onChange={() => setClearOption('failed')}
                />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--foreground)' }}>Hapus pesan berstatus GAGAL (FAILED) saja</div>
                  <div style={{ fontSize: '11px', color: 'var(--muted)' }}>Membersihkan log pengiriman yang error</div>
                </div>
              </label>

              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '12px',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                background: clearOption === 'all' ? 'rgba(239, 68, 68, 0.08)' : 'var(--surface-inset)',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}>
                <input
                  type="radio"
                  name="clearOption"
                  checked={clearOption === 'all'}
                  onChange={() => setClearOption('all')}
                />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--danger)' }}>
                    Bersihkan SEMUA riwayat pesan
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--muted)' }}>
                    Menghapus seluruh rekaman pesan masuk & keluar di workspace ini
                  </div>
                </div>
              </label>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ flex: 1, padding: '10px' }}
                onClick={() => setShowClearModal(false)}
              >
                Batal
              </button>
              <button
                type="button"
                className="btn"
                onClick={handleExecuteClear}
                disabled={isClearing}
                style={{
                  flex: 1.5,
                  padding: '10px',
                  background: 'var(--danger)',
                  color: '#fff',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                {isClearing ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                Jalankan Pembersihan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Media Image Preview Modal */}
      {previewMedia && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.85)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1200,
          padding: '20px'
        }}
          onClick={() => setPreviewMedia(null)}
        >
          <div style={{ position: 'relative', maxWidth: '90vw', maxHeight: '90vh' }} onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setPreviewMedia(null)}
              style={{
                position: 'absolute',
                top: '-40px',
                right: '0',
                background: 'none',
                border: 'none',
                color: '#fff',
                cursor: 'pointer'
              }}
            >
              <X size={24} />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewMedia.url}
              alt="Media Preview"
              style={{ maxWidth: '100%', maxHeight: '85vh', borderRadius: '8px', objectFit: 'contain' }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
