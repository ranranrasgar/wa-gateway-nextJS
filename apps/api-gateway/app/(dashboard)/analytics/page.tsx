'use client';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  MessageSquare,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Loader2
} from 'lucide-react';
import { useState, useEffect } from 'react';

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    try {
      const res = await fetch('/api/dashboard/analytics');
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      setData(json);
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 10000); // UI updates or manual refresh
    return () => clearInterval(interval);
  }, []);

  const getIcon = (name: string) => {
    if (name.includes('Rate')) return TrendingUp;
    if (name.includes('Recent')) return Clock;
    return MessageSquare;
  };

  if (loading && !data) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <Loader2 className="animate-spin" size={32} color="var(--primary)" />
      </div>
    );
  }

  return (
    <div>
      <header style={{ marginBottom: '40px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: 700, marginBottom: '8px' }}>System Analytics</h1>
          <p style={{ color: 'var(--muted)' }}>In-depth insights into your WhatsApp communication performance.</p>
        </div>
        <button className="btn" style={{ background: 'var(--card-border)', color: 'white' }}>
          <Download size={18} /> Export Data
        </button>
      </header>

      {/* Stats Grid */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', 
        gap: '24px', 
        marginBottom: '40px' 
      }}>
        {(data?.stats || []).map((stat: any) => {
          const Icon = getIcon(stat.name);
          return (
            <div key={stat.name} className="glass-card" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', gap: '16px', alignItems: 'center', marginBottom: '16px' }}>
                <div style={{ 
                  padding: '10px', 
                  borderRadius: '10px', 
                  background: 'rgba(59, 130, 246, 0.1)',
                  color: 'var(--primary)' 
                }}>
                  <Icon size={20} />
                </div>
                <p style={{ color: 'var(--muted)', fontSize: '14px' }}>{stat.name}</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                <h3 style={{ fontSize: '28px', fontWeight: 700 }}>{stat.value}</h3>
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '2px', 
                  color: stat.trending === 'up' ? 'var(--success)' : 'var(--danger)',
                  fontSize: '13px',
                  fontWeight: 600,
                  marginBottom: '4px'
                }}>
                  {stat.change} {stat.trending === 'up' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
        {/* Chart */}
        <div className="glass-card" style={{ padding: '24px', minHeight: '400px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 600 }}>Traffic Volume (Last 24h)</h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              {['24h', '7d', '30d'].map(t => (
                <button key={t} style={{ 
                  padding: '4px 12px', 
                  fontSize: '12px', 
                  borderRadius: '6px', 
                  border: '1px solid var(--card-border)',
                  background: t === '24h' ? 'var(--primary)' : 'transparent',
                  color: t === '24h' ? 'white' : 'var(--muted)',
                  cursor: 'pointer'
                }}>{t}</button>
              ))}
            </div>
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', gap: '8px', paddingBottom: '20px' }}>
            {(data?.hourlyVolume?.data || []).map((h: number, i: number) => {
              const max = Math.max(...data.hourlyVolume.data, 1);
              const height = (h / max) * 100;
              return (
                <div key={i} style={{ 
                  flex: 1, 
                  height: h > 0 ? `${Math.max(height, 5)}%` : '2px', 
                  background: 'linear-gradient(to top, var(--primary), var(--secondary))',
                  borderRadius: '4px 4px 0 0',
                  opacity: 0.6 + (h/max)*0.4,
                  position: 'relative',
                  transition: 'height 0.5s ease'
                }}>
                  <div style={{
                    position: 'absolute',
                    top: '-25px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    fontSize: '10px',
                    color: 'var(--muted)',
                    whiteSpace: 'nowrap'
                  }}>{data.hourlyVolume.labels[i]}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Breakdown */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '24px' }}>Status Breakdown</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {(data?.breakdown || []).map((cat: any) => (
              <div key={cat.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '14px' }}>
                  <span style={{ color: 'var(--muted)' }}>{cat.label}</span>
                  <span style={{ fontWeight: 600 }}>{cat.percentage}%</span>
                </div>
                <div style={{ height: '6px', background: 'var(--card-border)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ 
                    width: `${cat.percentage}%`, 
                    height: '100%', 
                    background: cat.label === 'SENT' || cat.label === 'DELIVERED' || cat.label === 'READ' ? 'var(--primary)' : 
                               cat.label === 'FAILED' ? 'var(--danger)' : 
                               cat.label === 'RECEIVED' ? 'var(--success)' : 'var(--muted)' 
                  }}></div>
                </div>
              </div>
            ))}
            {(!data?.breakdown || data.breakdown.length === 0) && (
              <p style={{ textAlign: 'center', color: 'var(--muted)', marginTop: '20px' }}>No data available</p>
            )}
          </div>

          <div style={{ 
            marginTop: '40px', 
            padding: '20px', 
            borderRadius: '16px', 
            background: 'rgba(255,255,255,0.02)',
            border: '1px solid var(--card-border)'
          }}>
            <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '4px' }}>System Status</p>
            <h4 style={{ fontSize: '20px', fontWeight: 700 }}>Operational</h4>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--success)', fontSize: '12px', marginTop: '8px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--success)', boxShadow: '0 0 10px var(--success)' }}></div>
              All nodes are healthy
            </div>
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
