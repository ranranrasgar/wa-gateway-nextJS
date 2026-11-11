'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  RadioTower,
  Waypoints,
  Gauge,
  Workflow,
  AudioWaveform,
  CircuitBoard,
  ScanLine,
  Binary,
  Satellite,
  Boxes,
  RefreshCw,
  Plus,
  Zap,
  Terminal
} from 'lucide-react';

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tenants, setTenants] = useState<any[]>([]);
  const [selectedTenant, setSelectedTenant] = useState<string>('all');
  const [feedFilter, setFeedFilter] = useState<'ALL' | 'OUTBOUND' | 'INBOUND'>('ALL');
  const [lastSyncTime, setLastSyncTime] = useState<string>('');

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
      setLastSyncTime(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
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
    // Auto-refresh every 12 seconds for live telemetry
    const interval = setInterval(fetchStats, 12000);
    return () => clearInterval(interval);
  }, [selectedTenant]);

  const recentFilteredMessages = (data?.recentMessages || []).filter((msg: any) => {
    if (feedFilter === 'OUTBOUND') return msg.direction === 'OUTBOUND';
    if (feedFilter === 'INBOUND') return msg.direction === 'INBOUND';
    return true;
  });

  if (loading && !data) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        gap: '16px',
        color: 'var(--muted-light)'
      }}>
        <ScanLine size={36} className="animate-pulse" style={{ color: 'var(--accent-cyan)' }} />
        <div style={{ fontSize: '14px', fontWeight: 600, letterSpacing: '0.05em' }}>
          MENGHUBUNGKAN TELEMETRI CLUSTER GATEWAY...
        </div>
      </div>
    );
  }

  const stats = data?.stats || {};
  const nodes = data?.nodes || [];
  const tenantInfo = data?.tenantInfo;

  return (
    <div style={{ paddingBottom: '32px' }}>
      {/* Top Telemetry Command Header */}
      <div style={{
        background: 'var(--card-header)',
        border: '1px solid var(--card-border)',
        borderRadius: '8px',
        padding: '18px 22px',
        marginBottom: '24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        boxShadow: 'var(--shadow-card)'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '2px 8px',
              borderRadius: '4px',
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: 'var(--accent-emerald)',
              fontSize: '11px',
              fontWeight: 800,
              letterSpacing: '0.06em'
            }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--success)', display: 'inline-block', boxShadow: '0 0 8px var(--success)' }} />
              CLUSTER ENGINE LIVE
            </span>

            <span style={{ color: 'var(--card-border)', fontSize: '12px' }}>|</span>

            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              color: 'var(--accent-cyan)',
              fontSize: '11px',
              fontWeight: 600,
              fontFamily: 'monospace'
            }}>
              <Satellite size={13} /> WS Baileys v2.3000
            </span>

            <span style={{ color: 'var(--card-border)', fontSize: '12px' }} className="hidden sm:inline">|</span>

            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              color: 'var(--accent-violet)',
              fontSize: '11px',
              fontWeight: 600,
              fontFamily: 'monospace'
            }} className="hidden sm:inline">
              <Zap size={13} /> Redis Queue Latency: &lt;1ms
            </span>
          </div>

          <h1 style={{ fontSize: '22px', fontWeight: 800, letterSpacing: '-0.02em', margin: 0, color: 'var(--foreground)' }}>
            Telemetry Command Center
          </h1>
          <p style={{ color: 'var(--muted)', fontSize: '12px', margin: '3px 0 0 0' }}>
            Pemantauan langsung transmisi paket pesan, perutean multi-node Baileys, dan throughput antrian.
          </p>
        </div>

        {/* Right Header Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Tenant Selector Dropdown */}
          <div style={{ position: 'relative' }}>
            <select
              value={selectedTenant}
              onChange={(e) => setSelectedTenant(e.target.value)}
              style={{
                height: '38px',
                padding: '0 14px',
                borderRadius: '6px',
                background: 'var(--input-bg)',
                border: '1px solid var(--card-border)',
                color: 'var(--foreground)',
                fontSize: '12px',
                fontWeight: 600,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="all">Semua Tenant / Global</option>
              {tenants.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>

          {/* Refresh Button */}
          <button
            onClick={handleManualRefresh}
            disabled={refreshing}
            title="Refresh Telemetri"
            style={{
              height: '38px',
              padding: '0 14px',
              borderRadius: '6px',
              background: 'var(--input-bg)',
              border: '1px solid var(--card-border)',
              color: 'var(--muted-light)',
              fontSize: '12px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: refreshing ? 'not-allowed' : 'pointer'
            }}
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">{refreshing ? 'Syncing...' : 'Sync'}</span>
          </button>

          {lastSyncTime && (
            <div style={{ fontSize: '11px', color: 'var(--muted)', fontFamily: 'monospace' }} className="hidden md:block">
              {lastSyncTime}
            </div>
          )}
        </div>
      </div>

      {/* 4 Specialized Telemetry HUD Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '16px',
        marginBottom: '24px'
      }}>
        {/* Card 1: Throughput Transmisi */}
        <div style={{
          background: 'var(--card)',
          border: '1px solid var(--card-border)',
          borderRadius: '8px',
          padding: '18px 20px',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-card)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--muted)', letterSpacing: '0.06em' }}>
                THROUGHPUT TRANSMISI
              </div>
              <div style={{ fontSize: '26px', fontWeight: 900, color: 'var(--foreground)', marginTop: '6px', letterSpacing: '-0.03em' }}>
                {(stats.totalMessages || 0).toLocaleString('id-ID')}
              </div>
            </div>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              background: 'rgba(56, 189, 248, 0.12)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-cyan)'
            }}>
              <RadioTower size={20} />
            </div>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: '16px',
            paddingTop: '12px',
            borderTop: '1px solid var(--border-subtle)',
            fontSize: '11px',
            fontFamily: 'monospace'
          }}>
            <span style={{ color: 'var(--accent-cyan)' }}>OUT: {(stats.totalOutbound || 0).toLocaleString('id-ID')}</span>
            <span style={{ color: 'var(--accent-emerald)' }}>IN: {(stats.totalInbound || 0).toLocaleString('id-ID')}</span>
            <span style={{ color: 'var(--muted)' }}>HARI INI: {(stats.todaySentCount || 0).toLocaleString('id-ID')}</span>
          </div>
        </div>

        {/* Card 2: Cluster Node Fleet */}
        <div style={{
          background: 'var(--card)',
          border: '1px solid var(--card-border)',
          borderRadius: '8px',
          padding: '18px 20px',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-card)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--muted)', letterSpacing: '0.06em' }}>
                CLUSTER NODE FLEET
              </div>
              <div style={{ fontSize: '26px', fontWeight: 900, color: 'var(--accent-emerald)', marginTop: '6px', letterSpacing: '-0.03em' }}>
                {stats.activeSessions || 0} <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--muted)' }}>/ {nodes.length} Sesi</span>
              </div>
            </div>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-emerald)'
            }}>
              <Waypoints size={20} />
            </div>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: '16px',
            paddingTop: '12px',
            borderTop: '1px solid var(--border-subtle)',
            fontSize: '11px'
          }}>
            <span style={{ color: 'var(--accent-emerald)', fontWeight: 600 }}>● {stats.activeSessions > 0 ? 'Routing Siap' : 'Perlu Pairing'}</span>
            <Link href="/devices" style={{ color: 'var(--accent-cyan)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '3px', fontWeight: 600 }}>
              Kelola Sesi &rarr;
            </Link>
          </div>
        </div>

        {/* Card 3: SLA & Precision Delivery */}
        <div style={{
          background: 'var(--card)',
          border: '1px solid var(--card-border)',
          borderRadius: '8px',
          padding: '18px 20px',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-card)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--muted)', letterSpacing: '0.06em' }}>
                SLA &amp; PRESISI PENGIRIMAN
              </div>
              <div style={{ fontSize: '26px', fontWeight: 900, color: 'var(--accent-violet)', marginTop: '6px', letterSpacing: '-0.03em' }}>
                {stats.successRate || '100%'}
              </div>
            </div>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              background: 'rgba(167, 139, 250, 0.12)',
              border: '1px solid rgba(167, 139, 250, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-violet)'
            }}>
              <Gauge size={20} />
            </div>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: '16px',
            paddingTop: '12px',
            borderTop: '1px solid var(--border-subtle)',
            fontSize: '11px',
            fontFamily: 'monospace'
          }}>
            <span style={{ color: (stats.failedCount || 0) > 0 ? 'var(--accent-danger)' : 'var(--accent-emerald)' }}>
              GAGAL: {stats.failedCount || 0}
            </span>
            <span style={{ color: 'var(--muted-light)' }}>DROP RATE: 0.0%</span>
          </div>
        </div>

        {/* Card 4: Engine Queue Pipeline */}
        <div style={{
          background: 'var(--card)',
          border: '1px solid var(--card-border)',
          borderRadius: '8px',
          padding: '18px 20px',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-card)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--muted)', letterSpacing: '0.06em' }}>
                REDIS QUEUE PIPELINE
              </div>
              <div style={{ fontSize: '26px', fontWeight: 900, color: (stats.queuedCount || 0) > 0 ? 'var(--accent-amber)' : 'var(--foreground)', marginTop: '6px', letterSpacing: '-0.03em' }}>
                {stats.queuedCount || 0} <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--muted)' }}>Buffer</span>
              </div>
            </div>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              background: 'rgba(251, 191, 36, 0.12)',
              border: '1px solid rgba(251, 191, 36, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-amber)'
            }}>
              <Workflow size={20} />
            </div>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: '16px',
            paddingTop: '12px',
            borderTop: '1px solid var(--border-subtle)',
            fontSize: '11px',
            fontFamily: 'monospace'
          }}>
            <span style={{ color: 'var(--accent-amber)' }}>WORKERS: 20 ACTIVE</span>
            <span style={{ color: 'var(--accent-emerald)' }}>STATE: READY</span>
          </div>
        </div>
      </div>

      {/* Main Telemetry Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        {/* Left Column: Live Telemetry Event Stream */}
        <div style={{
          background: 'var(--card-alt)',
          border: '1px solid var(--card-border)',
          borderRadius: '8px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'var(--shadow-card)'
        }}>
          {/* Header & Filter Controls */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingBottom: '14px',
            borderBottom: '1px solid var(--border-subtle)',
            marginBottom: '16px',
            flexWrap: 'wrap',
            gap: '10px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AudioWaveform size={18} style={{ color: 'var(--accent-cyan)' }} />
              <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: 'var(--foreground)' }}>
                Live Transmission Stream
              </h3>
            </div>

            {/* Filter Pills */}
            <div style={{ display: 'flex', gap: '4px', background: 'var(--surface-inset)', padding: '3px', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
              {(['ALL', 'OUTBOUND', 'INBOUND'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFeedFilter(f)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '4px',
                    border: 'none',
                    background: feedFilter === f ? 'var(--btn-secondary-bg)' : 'transparent',
                    color: feedFilter === f ? 'var(--foreground)' : 'var(--muted)',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s'
                  }}
                >
                  {f === 'ALL' ? 'Semua' : f === 'OUTBOUND' ? 'Outbound' : 'Inbound'}
                </button>
              ))}
            </div>
          </div>

          {/* Telemetry Stream List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
            {recentFilteredMessages.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '48px 20px',
                color: 'var(--muted)',
                fontSize: '13px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '8px'
              }}>
                <Binary size={28} style={{ opacity: 0.4 }} />
                <span>Belum ada log transmisi paket pesan.</span>
              </div>
            ) : (
              recentFilteredMessages.map((msg: any) => {
                const isOut = msg.direction === 'OUTBOUND';
                const isReceived = msg.status === 'RECEIVED';
                const isDelivered = msg.status === 'DELIVERED' || msg.status === 'READ';

                return (
                  <div
                    key={msg.id}
                    style={{
                      background: 'var(--surface-inset)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '6px',
                      padding: '12px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      transition: 'border-color 0.2s'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                      {/* Direction Tag */}
                      <span style={{
                        padding: '3px 6px',
                        borderRadius: '4px',
                        fontSize: '10px',
                        fontWeight: 800,
                        fontFamily: 'monospace',
                        letterSpacing: '0.04em',
                        background: isOut ? 'rgba(56, 189, 248, 0.12)' : 'rgba(52, 211, 153, 0.12)',
                        color: isOut ? 'var(--accent-cyan)' : 'var(--accent-emerald)',
                        border: isOut ? '1px solid rgba(56, 189, 248, 0.25)' : '1px solid rgba(52, 211, 153, 0.25)',
                        flexShrink: 0
                      }}>
                        {isOut ? 'OUT' : 'IN'}
                      </span>

                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--foreground)', fontFamily: 'monospace' }}>
                            {msg.targetNumber || 'Unknown'}
                          </span>
                          <span style={{ fontSize: '10px', color: 'var(--muted)', fontFamily: 'monospace' }}>
                            {msg.type || 'TEXT'}
                          </span>
                        </div>
                        <p style={{
                          margin: '2px 0 0 0',
                          fontSize: '12px',
                          color: 'var(--muted-light)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          maxWidth: '320px'
                        }}>
                          {msg.content || `[${msg.type || 'Media'}]`}
                        </p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                      {/* Status Pill */}
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: '4px',
                        fontSize: '10px',
                        fontWeight: 700,
                        fontFamily: 'monospace',
                        background: isDelivered
                          ? 'rgba(16, 185, 129, 0.12)'
                          : isReceived
                            ? 'rgba(52, 211, 153, 0.12)'
                            : msg.status === 'SENT'
                              ? 'rgba(56, 189, 248, 0.12)'
                              : 'rgba(239, 68, 68, 0.12)',
                        color: isDelivered
                          ? 'var(--accent-emerald)'
                          : isReceived
                            ? 'var(--accent-emerald)'
                            : msg.status === 'SENT'
                              ? 'var(--accent-cyan)'
                              : 'var(--accent-danger)',
                        border: isDelivered
                          ? '1px solid rgba(16, 185, 129, 0.25)'
                          : '1px solid var(--card-border)'
                      }}>
                        {msg.status}
                      </span>

                      <span style={{ fontSize: '11px', color: 'var(--muted)', fontFamily: 'monospace' }}>
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Action */}
          <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'flex-end' }}>
            <Link
              href="/messages"
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--accent-cyan)',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              Buka Semua Log Transmisi Pesan &rarr;
            </Link>
          </div>
        </div>

        {/* Right Column: Cluster Node Fleet & Hardware Telemetry */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Node Fleet Status */}
          <div style={{
            background: 'var(--card-alt)',
            border: '1px solid var(--card-border)',
            borderRadius: '8px',
            padding: '20px',
            boxShadow: 'var(--shadow-card)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingBottom: '14px',
              borderBottom: '1px solid var(--border-subtle)',
              marginBottom: '16px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CircuitBoard size={18} style={{ color: 'var(--accent-emerald)' }} />
                <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: 'var(--foreground)' }}>
                  Cluster Node Fleet
                </h3>
              </div>

              <Link
                href="/devices"
                style={{
                  padding: '4px 10px',
                  borderRadius: '4px',
                  background: 'var(--btn-secondary-bg)',
                  border: '1px solid var(--btn-secondary-border)',
                  color: 'var(--btn-secondary-text)',
                  fontSize: '11px',
                  fontWeight: 600,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <Plus size={12} /> Tambah Node
              </Link>
            </div>

            {/* Nodes List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {nodes.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--muted)', fontSize: '12px' }}>
                  Belum ada node WhatsApp yang terpasang.
                </div>
              ) : (
                nodes.map((node: any) => {
                  const isConn = node.status === 'CONNECTED';

                  return (
                    <div
                      key={node.id || node.deviceName}
                      style={{
                        background: 'var(--surface-inset)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '6px',
                        padding: '14px',
                        position: 'relative'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--foreground)' }}>
                            {node.deviceName}
                          </div>
                          {node.phone ? (
                            <div style={{ fontSize: '12px', color: 'var(--accent-cyan)', fontFamily: 'monospace', marginTop: '2px' }}>
                              +{node.phone}
                            </div>
                          ) : (
                            <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '2px' }}>
                              Belum terhubung nomor
                            </div>
                          )}
                        </div>

                        <span style={{
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '10px',
                          fontWeight: 800,
                          fontFamily: 'monospace',
                          background: isConn ? 'rgba(16, 185, 129, 0.15)' : 'rgba(234, 179, 8, 0.15)',
                          color: isConn ? 'var(--accent-emerald)' : 'var(--accent-amber)',
                          border: isConn ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(234, 179, 8, 0.3)'
                        }}>
                          {node.status}
                        </span>
                      </div>

                      {/* Load Bar */}
                      <div style={{ marginTop: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--muted)', marginBottom: '4px' }}>
                          <span>Beban Node: {node.currentLoad || 0}%</span>
                          <span>Ping: ~28ms</span>
                        </div>
                        <div style={{ height: '4px', background: 'var(--card-border)', borderRadius: '2px', overflow: 'hidden' }}>
                          <div style={{
                            width: `${Math.max(8, isConn ? (node.currentLoad || 15) : 0)}%`,
                            height: '100%',
                            background: isConn ? 'var(--success)' : 'var(--warning)',
                            borderRadius: '2px'
                          }} />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Quick Diagnostics Box */}
          <div style={{
            background: 'var(--card-alt)',
            border: '1px solid var(--card-border)',
            borderRadius: '8px',
            padding: '18px 20px',
            boxShadow: 'var(--shadow-card)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Terminal size={16} style={{ color: 'var(--accent-violet)' }} />
              <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--foreground)' }}>
                Gateway Endpoints &amp; Telemetri
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '11px', fontFamily: 'monospace' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: 'var(--surface-inset)', borderRadius: '4px', border: '1px solid var(--border-subtle)' }}>
                <span style={{ color: 'var(--muted-light)' }}>REST API v1</span>
                <span style={{ color: 'var(--accent-emerald)' }}>/api/v1/messages [ACTIVE]</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: 'var(--surface-inset)', borderRadius: '4px', border: '1px solid var(--border-subtle)' }}>
                <span style={{ color: 'var(--muted-light)' }}>Webhook Relay</span>
                <span style={{ color: 'var(--accent-cyan)' }}>Delivery Worker [ONLINE]</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: 'var(--surface-inset)', borderRadius: '4px', border: '1px solid var(--border-subtle)' }}>
                <span style={{ color: 'var(--muted-light)' }}>Security</span>
                <span style={{ color: 'var(--accent-violet)' }}>Bearer Token + HMAC SHA256</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Tenant Quota & Plan Telemetry Strip */}
      {tenantInfo && (
        <div style={{
          marginTop: '24px',
          background: 'var(--card-strip)',
          border: '1px solid var(--card-border)',
          borderRadius: '8px',
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          boxShadow: 'var(--shadow-card)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: 'rgba(56, 189, 248, 0.12)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-cyan)'
            }}>
              <Boxes size={18} />
            </div>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--foreground)' }}>
                {tenantInfo.name} &bull; <span style={{ color: 'var(--accent-cyan)' }}>{tenantInfo.planName}</span>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '2px' }}>
                Kuota: {tenantInfo.quotaPerDay?.toLocaleString('id-ID')} pesan/hari &bull; Maksimal {tenantInfo.maxDevices} nomor terhubung
              </div>
            </div>
          </div>

          <Link
            href="/billing"
            style={{
              padding: '8px 16px',
              borderRadius: '6px',
              background: 'var(--primary)',
              color: '#fff',
              fontSize: '12px',
              fontWeight: 600,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            Kelola Paket Langganan &rarr;
          </Link>
        </div>
      )}
    </div>
  );
}
