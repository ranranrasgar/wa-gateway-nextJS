'use client';
import { useState, useEffect } from 'react';
import { 
  Plus, 
  Send, 
  Users, 
  Calendar,
  Trash2,
  Play,
  Pause,
  BarChart2,
  Loader2,
  X,
  FileText,
  Clock
} from 'lucide-react';

interface Campaign {
  id: string;
  name: string;
  message: string;
  status: 'PROCESSING' | 'COMPLETED' | 'PAUSED' | 'SCHEDULED';
  scheduleAt: string | null;
  createdAt: string;
  _count: {
    recipients: number;
  };
  // Progress would normally come from a separate aggregate
  successCount?: number;
  failCount?: number;
}

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    message: '',
    recipients: '',
    scheduleAt: ''
  });

  const API_HEADERS = {
    'Authorization': 'Bearer test_admin_key_12345',
    'x-tenant-id': 'cmlmlwxwa0000hwdkdmvhfucy',
    'Content-Type': 'application/json'
  };

  const fetchCampaigns = async () => {
    try {
      const res = await fetch('/api/v1/campaigns', { headers: API_HEADERS });
      const data = await res.json();
      setCampaigns(data || []);
    } catch (err) {
      console.error('Failed to fetch campaigns:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
    const interval = setInterval(fetchCampaigns, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    
    // Parse recipients from textarea (one per line)
    const recipientList = formData.recipients
      .split('\n')
      .map(r => r.trim())
      .filter(r => r.length > 0);

    try {
      const res = await fetch('/api/v1/campaigns', {
        method: 'POST',
        headers: API_HEADERS,
        body: JSON.stringify({
          ...formData,
          recipients: recipientList,
          scheduleAt: formData.scheduleAt || null
        })
      });

      if (res.ok) {
        setShowModal(false);
        setFormData({ name: '', message: '', recipients: '', scheduleAt: '' });
        fetchCampaigns();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to create campaign');
      }
    } catch (err) {
      console.error('Error creating campaign:', err);
      alert('Network error');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteCampaign = async (id: string) => {
    if (!confirm('Are you sure you want to delete this campaign?')) return;
    try {
      const res = await fetch(`/api/v1/campaigns/${id}`, {
        method: 'DELETE',
        headers: API_HEADERS
      });
      if (res.ok) {
        fetchCampaigns();
      }
    } catch (err) {
      console.error('Failed to delete campaign:', err);
    }
  };

  return (
    <div>
      <header style={{ marginBottom: '40px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: 700, marginBottom: '8px' }}>Broadcast Campaigns</h1>
          <p style={{ color: 'var(--muted)' }}>Create and manage high-volume message broadcasts.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={18} /> New Campaign
        </button>
      </header>

      {/* New Campaign Modal */}
      {showModal && (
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
          <div className="glass-card" style={{ width: '600px', maxHeight: '90vh', overflowY: 'auto', padding: '32px', background: '#0a0e14' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 600 }}>Create New Campaign</h2>
              <button onClick={() => setShowModal(false)} style={{ color: 'var(--muted)' }}><X size={20} /></button>
            </div>
            
            <form onSubmit={handleCreateCampaign}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--muted)' }}>Campaign Name</label>
                <input 
                  type="text" 
                  placeholder="e.g. Promo Ramadhan" 
                  style={{
                    width: '100%',
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid var(--card-border)',
                    padding: '12px 16px',
                    borderRadius: '10px',
                    color: 'white',
                    outline: 'none'
                  }}
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  required
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--muted)' }}>Recipients (One number per line)</label>
                <textarea 
                  rows={5}
                  placeholder="628123456789\n628987654321..." 
                  style={{
                    width: '100%',
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid var(--card-border)',
                    padding: '12px 16px',
                    borderRadius: '10px',
                    color: 'white',
                    outline: 'none',
                    resize: 'none',
                    fontFamily: 'monospace'
                  }}
                  value={formData.recipients}
                  onChange={e => setFormData({...formData, recipients: e.target.value})}
                  required
                />
                <p style={{ marginTop: '4px', fontSize: '12px', color: 'var(--muted)' }}>Total: {formData.recipients.split('\n').filter(r => r.trim()).length} recipients</p>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--muted)' }}>Message Content</label>
                <textarea 
                  rows={4}
                  placeholder="Type your message here..." 
                  style={{
                    width: '100%',
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid var(--card-border)',
                    padding: '12px 16px',
                    borderRadius: '10px',
                    color: 'white',
                    outline: 'none',
                    resize: 'none'
                  }}
                  value={formData.message}
                  onChange={e => setFormData({...formData, message: e.target.value})}
                  required
                />
              </div>

              <div style={{ marginBottom: '32px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--muted)' }}>Schedule (Optional)</label>
                <input 
                  type="datetime-local" 
                  style={{
                    width: '100%',
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid var(--card-border)',
                    padding: '12px 16px',
                    borderRadius: '10px',
                    color: 'white',
                    outline: 'none'
                  }}
                  value={formData.scheduleAt}
                  onChange={e => setFormData({...formData, scheduleAt: e.target.value})}
                />
              </div>

              <button className="btn btn-primary" style={{ width: '100%', padding: '14px' }} disabled={creating}>
                {creating ? <Loader2 className="animate-spin" size={20} /> : <><Send size={18} /> Launch Campaign</>}
              </button>
            </form>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gap: '24px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '100px' }}>
            <Loader2 className="animate-spin" size={48} color="var(--primary)" />
          </div>
        ) : campaigns.length === 0 ? (
          <div style={{ 
            border: '2px dashed var(--card-border)', 
            borderRadius: '16px', 
            padding: '80px', 
            textAlign: 'center' 
          }}>
            <FileText size={48} color="var(--muted)" style={{ margin: '0 auto 16px' }} />
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>No campaigns found</h3>
            <p style={{ color: 'var(--muted)', marginBottom: '24px' }}>Create your first broadcast campaign to start sending messages in bulk.</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <Plus size={18} /> New Campaign
            </button>
          </div>
        ) : (
          campaigns.map((camp) => (
            <div key={camp.id} className="glass-card" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: 600 }}>{camp.name}</h3>
                    <span className={`status-badge ${
                      camp.status === 'COMPLETED' ? 'status-connected' : 
                      camp.status === 'PROCESSING' ? 'status-scanning' : 
                      camp.status === 'SCHEDULED' ? 'status-scanning' : 'status-disconnected'
                    }`}>
                      {camp.status}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '13px', color: 'var(--muted)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Calendar size={14} /> Created {new Date(camp.createdAt).toLocaleDateString()}
                    </div>
                    {camp.scheduleAt && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--primary)' }}>
                        <Clock size={14} /> Scheduled: {new Date(camp.scheduleAt).toLocaleString()}
                      </div>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Users size={14} /> {camp._count.recipients.toLocaleString()} Recipients
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn" style={{ padding: '8px', background: 'rgba(255,255,255,0.03)' }}>
                    <BarChart2 size={18} />
                  </button>
                  <button 
                    className="btn" 
                    style={{ padding: '8px', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)' }}
                    onClick={() => handleDeleteCampaign(camp.id)}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <p style={{ fontSize: '14px', color: 'var(--muted)', marginBottom: '16px', fontStyle: 'italic' }}>
                  "{camp.message}"
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                <div style={{ padding: '12px', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '8px', border: '1px solid var(--card-border)' }}>
                  <p style={{ fontSize: '11px', color: 'var(--muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: '2px' }}>Total Recipients</p>
                  <p style={{ fontSize: '16px', fontWeight: 700 }}>{camp._count.recipients.toLocaleString()}</p>
                </div>
                <div style={{ padding: '12px', background: 'rgba(16, 185, 129, 0.05)', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.1)' }}>
                  <p style={{ fontSize: '11px', color: 'var(--success)', textTransform: 'uppercase', fontWeight: 600, marginBottom: '2px' }}>Success</p>
                  <p style={{ fontSize: '16px', fontWeight: 700, color: 'var(--success)' }}>{camp.successCount?.toLocaleString() || 0}</p>
                </div>
                <div style={{ padding: '12px', background: 'rgba(239, 68, 68, 0.05)', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.1)' }}>
                  <p style={{ fontSize: '11px', color: 'var(--danger)', textTransform: 'uppercase', fontWeight: 600, marginBottom: '2px' }}>Failed</p>
                  <p style={{ fontSize: '16px', fontWeight: 700, color: 'var(--danger)' }}>{camp.failCount?.toLocaleString() || 0}</p>
                </div>
              </div>
            </div>
          ))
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
