'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  MessageCircle,
  Clock,
  ArrowUpRight,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Send,
  RefreshCw
} from 'lucide-react';

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tenants, setTenants] = useState<any[]>([]);
  const [selectedTenant, setSelectedTenant] = useState<string>('all');

  const fetchTenants = async () => {
    try {
      const res = await fetch('/api/dashboard/tenants');
      if (res.ok) {
        const json = await res.json();
        setTenants(json);
      }
    } catch (err) {
      console.error('Failed to fetch tenants:', err);
    }
  };

  const fetchStats = async () => {
    try {
      const url = selectedTenant && selectedTenant !== 'all'
        ? `/api/dashboard/stats?tenantId=${selectedTenant}`
        : '/api/dashboard/stats?tenantId=all';
      const res = await fetch(url);
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      setData(json);
    } catch (err) {
      console.error('Failed to fetch dashboard stats:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchStats();
  };

  useEffect(() => {
    fetchTenants();
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchStats();
    // Auto refresh disabled to reduce server load
    // const interval = setInterval(fetchStats, 5000); // Poll every 5 seconds
    // return () => clearInterval(interval);
  }, [selectedTenant]);

  const stats = [
    {
      name: 'Total Messages',
      value: data?.stats?.totalMessages?.toLocaleString() || '0',
      change: '+0.0%',
      icon: MessageCircle,
      color: 'var(--primary)'
    },
    {
      name: 'Active Sessions',
      value: data?.stats?.activeSessions || '0',
      change: 'Live',
      icon: Smartphone,
      color: 'var(--success)'
    },
    {
      name: 'Success Rate',
      value: data?.stats?.successRate || '0%',
      change: '+0.0%',
      icon: CheckCircle2,
      color: 'var(--accent)'
    },
    {
      name: 'Queued',
      value: data?.stats?.queuedCount?.toLocaleString() || '0',
      change: 'Active',
      icon: Clock,
      color: 'var(--warning)'
    },
  ];

  if (loading && !data) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <p style={{ color: 'var(--muted)' }}>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div>
      <header style={{ marginBottom: '40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: 700, marginBottom: '8px' }}>Dashboard Overview</h1>
          <p style={{ color: 'var(--muted)' }}>Monitoring system throughput and node health in real-time.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            className="btn"
            onClick={handleManualRefresh}
            disabled={refreshing}
            style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}
          >
            <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} /> Refresh
          </button>
          <select
            value={selectedTenant}
            onChange={(e) => setSelectedTenant(e.target.value)}
            style={{
              padding: '10px 16px',
              borderRadius: '8px',
              background: 'var(--card-bg)',
              border: '1px solid var(--card-border)',
              color: 'var(--foreground)',
              fontSize: '14px',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="all" style={{ background: '#0f172a', color: '#f8fafc' }}>All Tenants / Global</option>
            {tenants.map(t => (
              <option key={t.id} value={t.id} style={{ background: '#0f172a', color: '#f8fafc' }}>{t.name}</option>
            ))}
          </select>
        </div>
      </header>

      {/* Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '24px',
        marginBottom: '40px'
      }}>
        {stats.map((stat) => (
          <div key={stat.name} className="glass-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{
                padding: '12px',
                borderRadius: '12px',
                background: `rgba(${stat.name === 'Total Messages' ? '59, 130, 246' :
                  stat.name === 'Active Sessions' ? '16, 185, 129' :
                    stat.name === 'Success Rate' ? '6, 182, 212' : '234, 179, 8'
                  }, 0.1)`,
                color: stat.color
              }}>
                <stat.icon size={24} />
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                color: stat.change.includes('+') ? 'var(--success)' : 'var(--muted)',
                fontSize: '14px',
                fontWeight: 600
              }}>
                {stat.change} <ArrowUpRight size={14} />
              </div>
            </div>
            <p style={{ color: 'var(--muted)', fontSize: '14px', marginBottom: '4px' }}>{stat.name}</p>
            <h3 style={{ fontSize: '28px', fontWeight: 700 }}>{stat.value}</h3>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
        {/* Recent Activity */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 600 }}>Real-time Delivery</h3>
            <Link href="/messages" style={{ textDecoration: 'none' }}>
              <button className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '13px' }}>View All</button>
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {(data?.recentMessages || []).map((msg: any) => (
              <div key={msg.id} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                padding: '12px',
                borderRadius: '12px',
                background: 'rgba(255,255,255,0.02)'
              }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: 'var(--card-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--primary)'
                }}>
                  <Send size={18} />
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '14px', fontWeight: 500 }}>{msg.targetNumber}</p>
                  <p style={{ fontSize: '12px', color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '300px' }}>
                    "{msg.content}"
                  </p>
                </div>
                <div className={`status-badge ${msg.status === 'SENT' || msg.status === 'DELIVERED' || msg.status === 'READ' ? 'status-connected' :
                  msg.status === 'RECEIVED' ? 'status-received' : 'status-scanning'
                  }`}>
                  {msg.status}
                </div>
                <p style={{ fontSize: '11px', color: 'var(--muted)' }}>
                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            ))}
            {(!data?.recentMessages || data.recentMessages.length === 0) && (
              <p style={{ textAlign: 'center', color: 'var(--muted)', padding: '20px' }}>No recent messages</p>
            )}
          </div>
        </div>

        {/* Node Health */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '24px' }}>System Nodes</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {(data?.nodes || []).map((node: any) => (
              <div key={node.deviceName}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '14px' }}>
                  <span style={{ fontWeight: 500 }}>{node.deviceName}</span>
                  <span style={{ color: node.status === 'CONNECTED' ? 'var(--success)' : 'var(--warning)' }}>
                    {node.status}
                  </span>
                </div>
                <div style={{ height: '6px', background: 'var(--card-border)', borderRadius: '3px', position: 'relative' }}>
                  <div style={{
                    position: 'absolute',
                    height: '100%',
                    width: `${node.status === 'CONNECTED' ? 100 - (node.currentLoad || 0) : 0}%`,
                    background: (node.currentLoad || 0) > 80 ? 'var(--warning)' : 'var(--primary)',
                    borderRadius: '3px',
                    boxShadow: (node.currentLoad || 0) > 80 ? 'none' : '0 0 10px var(--primary-glow)'
                  }}></div>
                </div>
              </div>
            ))}
            {(!data?.nodes || data.nodes.length === 0) && (
              <p style={{ textAlign: 'center', color: 'var(--muted)' }}>No active nodes</p>
            )}
          </div>

          {(data?.nodes || []).some((node: any) => (node.currentLoad || 0) > 80) && (
            <div style={{
              marginTop: '32px',
              padding: '16px',
              borderRadius: '12px',
              background: 'rgba(239, 68, 68, 0.05)',
              border: '1px solid rgba(239, 68, 68, 0.1)',
              display: 'flex',
              gap: '12px'
            }}>
              <AlertCircle size={20} color="var(--danger)" />
              <div>
                <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--danger)' }}>Alert Detected</p>
                <p style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '2px' }}>High load on one of your nodes.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

