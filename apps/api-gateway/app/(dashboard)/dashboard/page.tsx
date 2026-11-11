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
  Activity,
  Boxes,
  RefreshCw,
  ExternalLink,
  Plus,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  Terminal,
  Clock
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
        color: '#94a3b8'
      }}>
        <ScanLine size={36} className="animate-pulse" style={{ color: '#38bdf8' }} />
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
        background: 'linear-gradient(180deg, rgba(14, 20, 34, 0.95) 0%, rgba(10, 15, 26, 0.95) 100%)',
        border: '1px solid #1a2336',
        borderRadius: '8px',
        padding: '18px 22px',
        marginBottom: '24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.5)'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '2px 8px',
              borderRadius: '4px',
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: '#34d399',
              fontSize: '11px',
              fontWeight: 800,
              letterSpacing: '0.06em'
            }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981', display: 'inline-block', boxShadow: '0 0 8px #10b981' }} />
              CLUSTER ENGINE LIVE
            </span>

            <span style={{ color: '#475569', fontSize: '12px' }}>|</span>

            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              color: '#38bdf8',
              fontSize: '11px',
              fontWeight: 600,
              fontFamily: 'monospace'
            }}>
              <Satellite size={13} /> WS Baileys v2.3000
            </span>

            <span style={{ color: '#475569', fontSize: '12px' }} className="hidden sm:inline">|</span>

            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              color: '#a78bfa',
              fontSize: '11px',
              fontWeight: 600,
              fontFamily: 'monospace'
            }} className="hidden sm:inline">
              <Zap size={13} /> Redis Queue Latency: &lt;1ms
            </span>
          </div>

          <h1 style={{ fontSize: '22px', fontWeight: 800, letterSpacing: '-0.02em', margin: 0, color: '#f8fafc' }}>
            Telemetry Command Center
          </h1>
          <p style={{ color: '#64748b', fontSize: '12px', margin: '3px 0 0 0' }}>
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
                background: '#070b12',
                border: '1px solid #1e293b',
                color: '#f1f5f9',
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
              background: '#070b12',
              border: '1px solid #1e293b',
              color: '#94a3b8',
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
            <div style={{ fontSize: '11px', color: '#64748b', fontFamily: 'monospace' }} className="hidden md:block">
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
          background: '#0d1320',
          border: '1px solid #1a2336',
          borderRadius: '8px',
          padding: '18px 20px',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', letterSpacing: '0.06em' }}>
                THROUGHPUT TRANSMISI
              </div>
              <div style={{ fontSize: '26px', fontWeight: 900, color: '#f8fafc', marginTop: '6px', letterSpacing: '-0.03em' }}>
                {(stats.totalMessages || 0).toLocaleString('id-ID')}
              </div>
            </div>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              background: 'rgba(56, 189, 248, 0.1)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#38bdf8'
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
            borderTop: '1px solid #151d2d',
            fontSize: '11px',
            fontFamily: 'monospace'
          }}>
            <span style={{ color: '#38bdf8' }}>OUT: {(stats.totalOutbound || 0).toLocaleString('id-ID')}</span>
            <span style={{ color: '#34d399' }}>IN: {(stats.totalInbound || 0).toLocaleString('id-ID')}</span>
            <span style={{ color: '#64748b' }}>HARI INI: {(stats.todaySentCount || 0).toLocaleString('id-ID')}</span>
          </div>
        </div>

        {/* Card 2: Cluster Node Fleet */}
        <div style={{
          background: '#0d1320',
          border: '1px solid #1a2336',
          borderRadius: '8px',
          padding: '18px 20px',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', letterSpacing: '0.06em' }}>
                CLUSTER NODE FLEET
              </div>
              <div style={{ fontSize: '26px', fontWeight: 900, color: '#34d399', marginTop: '6px', letterSpacing: '-0.03em' }}>
                {stats.activeSessions || 0} <span style={{ fontSize: '14px', fontWeight: 600, color: '#64748b' }}>/ {nodes.length} Sesi</span>
              </div>
            </div>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#34d399'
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
            borderTop: '1px solid #151d2d',
            fontSize: '11px'
          }}>
            <span style={{ color: '#34d399', fontWeight: 600 }}>● {stats.activeSessions > 0 ? 'Routing Siap' : 'Perlu Pairing'}</span>
            <Link href="/devices" style={{ color: '#38bdf8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '3px' }}>
              Kelola Sesi &rarr;
            </Link>
          </div>
        </div>

        {/* Card 3: SLA & Precision Delivery */}
        <div style={{
          background: '#0d1320',
          border: '1px solid #1a2336',
          borderRadius: '8px',
          padding: '18px 20px',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', letterSpacing: '0.06em' }}>
                SLA & PRESISI PENGIRIMAN
              </div>
              <div style={{ fontSize: '26px', fontWeight: 900, color: '#a78bfa', marginTop: '6px', letterSpacing: '-0.03em' }}>
                {stats.successRate || '100%'}
              </div>
            </div>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              background: 'rgba(167, 139, 250, 0.1)',
              border: '1px solid rgba(167, 139, 250, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#a78bfa'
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
            borderTop: '1px solid #151d2d',
            fontSize: '11px',
            fontFamily: 'monospace'
          }}>
            <span style={{ color: (stats.failedCount || 0) > 0 ? '#f87171' : '#34d399' }}>
              GAGAL: {stats.failedCount || 0}
            </span>
            <span style={{ color: '#94a3b8' }}>DROP RATE: 0.0%</span>
          </div>
        </div>

        {/* Card 4: Engine Queue Pipeline */}
        <div style={{
          background: '#0d1320',
          border: '1px solid #1a2336',
          borderRadius: '8px',
          padding: '18px 20px',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', letterSpacing: '0.06em' }}>
                REDIS QUEUE PIPELINE
              </div>
              <div style={{ fontSize: '26px', fontWeight: 900, color: (stats.queuedCount || 0) > 0 ? '#fbbf24' : '#f8fafc', marginTop: '6px', letterSpacing: '-0.03em' }}>
                {stats.queuedCount || 0} <span style={{ fontSize: '14px', fontWeight: 600, color: '#64748b' }}>Buffer</span>
              </div>
            </div>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              background: 'rgba(251, 191, 36, 0.1)',
              border: '1px solid rgba(251, 191, 36, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fbbf24'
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
            borderTop: '1px solid #151d2d',
            fontSize: '11px',
            fontFamily: 'monospace'
          }}>
            <span style={{ color: '#fbbf24' }}>WORKERS: 20 ACTIVE</span>
            <span style={{ color: '#34d399' }}>STATE: READY</span>
          </div>
        </div>
      </div>

      {/* Main Telemetry Telemetry Grid (Feed 7 : Nodes 5) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        {/* Left Column: Live Telemetry Event Stream */}
        <div style={{
          background: '#0c111c',
          border: '1px solid #1a2336',
          borderRadius: '8px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column'
        }}>
          {/* Header & Filter Controls */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingBottom: '14px',
            borderBottom: '1px solid #161e2e',
            marginBottom: '16px',
            flexWrap: 'wrap',
            gap: '10px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AudioWaveform size={18} style={{ color: '#38bdf8' }} />
              <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: '#f8fafc' }}>
                Live Transmission Stream
              </h3>
            </div>

            {/* Filter Pills */}
            <div style={{ display: 'flex', gap: '4px', background: '#070a12', padding: '3px', borderRadius: '6px', border: '1px solid #1a2336' }}>
              {(['ALL', 'OUTBOUND', 'INBOUND'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFeedFilter(f)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '4px',
                    border: 'none',
                    background: feedFilter === f ? '#1e293b' : 'transparent',
                    color: feedFilter === f ? '#f8fafc' : '#64748b',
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
                color: '#64748b',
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
                      background: '#080d16',
                      border: '1px solid #161e2e',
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
                        color: isOut ? '#38bdf8' : '#34d399',
                        border: isOut ? '1px solid rgba(56, 189, 248, 0.25)' : '1px solid rgba(52, 211, 153, 0.25)',
                        flexShrink: 0
                      }}>
                        {isOut ? 'OUT' : 'IN'}
                      </span>

                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '13px', fontWeight: 700, color: '#f1f5f9', fontFamily: 'monospace' }}>
                            {msg.targetNumber || 'Unknown'}
                          </span>
                          <span style={{ fontSize: '10px', color: '#64748b', fontFamily: 'monospace' }}>
                            {msg.type || 'TEXT'}
                          </span>
                        </div>
                        <p style={{
                          margin: '2px 0 0 0',
                          fontSize: '12px',
                          color: '#94a3b8',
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
                          ? '#34d399'
                          : isReceived
                            ? '#34d399'
                            : msg.status === 'SENT'
                              ? '#38bdf8'
                              : '#f87171',
                        border: isDelivered
                          ? '1px solid rgba(16, 185, 129, 0.25)'
                          : '1px solid rgba(255,255,255,0.06)'
                      }}>
                        {msg.status}
                      </span>

                      <span style={{ fontSize: '11px', color: '#64748b', fontFamily: 'monospace' }}>
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Action */}
          <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid #161e2e', display: 'flex', justifyContent: 'flex-end' }}>
            <Link
              href="/messages"
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#38bdf8',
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
            background: '#0c111c',
            border: '1px solid #1a2336',
            borderRadius: '8px',
            padding: '20px'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingBottom: '14px',
              borderBottom: '1px solid #161e2e',
              marginBottom: '16px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CircuitBoard size={18} style={{ color: '#34d399' }} />
                <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: '#f8fafc' }}>
                  Cluster Node Fleet
                </h3>
              </div>

              <Link
                href="/devices"
                style={{
                  padding: '4px 10px',
                  borderRadius: '4px',
                  background: '#1e293b',
                  color: '#f8fafc',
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
                <div style={{ textAlign: 'center', padding: '30px 10px', color: '#64748b', fontSize: '12px' }}>
                  Belum ada node WhatsApp yang terpasang.
                </div>
              ) : (
                nodes.map((node: any) => {
                  const isConn = node.status === 'CONNECTED';

                  return (
                    <div
                      key={node.id || node.deviceName}
                      style={{
                        background: '#080d16',
                        border: '1px solid #161e2e',
                        borderRadius: '6px',
                        padding: '14px',
                        position: 'relative'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 700, color: '#f8fafc' }}>
                            {node.deviceName}
                          </div>
                          {node.phone ? (
                            <div style={{ fontSize: '12px', color: '#38bdf8', fontFamily: 'monospace', marginTop: '2px' }}>
                              +{node.phone}
                            </div>
                          ) : (
                            <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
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
                          color: isConn ? '#34d399' : '#facc15',
                          border: isConn ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(234, 179, 8, 0.3)'
                        }}>
                          {node.status}
                        </span>
                      </div>

                      {/* Load Bar */}
                      <div style={{ marginTop: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#64748b', marginBottom: '4px' }}>
                          <span>Beban Node: {node.currentLoad || 0}%</span>
                          <span>Ping: ~28ms</span>
                        </div>
                        <div style={{ height: '4px', background: '#1e293b', borderRadius: '2px', overflow: 'hidden' }}>
                          <div style={{
                            width: `${Math.max(8, isConn ? (node.currentLoad || 15) : 0)}%`,
                            height: '100%',
                            background: isConn ? '#10b981' : '#f59e0b',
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
            background: '#0c111c',
            border: '1px solid #1a2336',
            borderRadius: '8px',
            padding: '18px 20px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Terminal size={16} style={{ color: '#a78bfa' }} />
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#f8fafc' }}>
                Gateway Endpoints & Telemetri
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '11px', fontFamily: 'monospace' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: '#080d16', borderRadius: '4px', border: '1px solid #161e2e' }}>
                <span style={{ color: '#94a3b8' }}>REST API v1</span>
                <span style={{ color: '#34d399' }}>/api/v1/messages [ACTIVE]</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: '#080d16', borderRadius: '4px', border: '1px solid #161e2e' }}>
                <span style={{ color: '#94a3b8' }}>Webhook Relay</span>
                <span style={{ color: '#38bdf8' }}>Delivery Worker [ONLINE]</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: '#080d16', borderRadius: '4px', border: '1px solid #161e2e' }}>
                <span style={{ color: '#94a3b8' }}>Security</span>
                <span style={{ color: '#a78bfa' }}>Bearer Token + HMAC SHA256</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Tenant Quota & Plan Telemetry Strip */}
      {tenantInfo && (
        <div style={{
          marginTop: '24px',
          background: 'linear-gradient(90deg, #0e1422 0%, #0a0f19 100%)',
          border: '1px solid #1a2336',
          borderRadius: '8px',
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: 'rgba(56, 189, 248, 0.1)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#38bdf8'
            }}>
              <Boxes size={18} />
            </div>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#f8fafc' }}>
                {tenantInfo.name} &bull; <span style={{ color: '#38bdf8' }}>{tenantInfo.planName}</span>
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                Kuota: {tenantInfo.quotaPerDay?.toLocaleString('id-ID')} pesan/hari &bull; Maksimal {tenantInfo.maxDevices} nomor terhubung
              </div>
            </div>
          </div>

          <Link
            href="/billing"
            style={{
              padding: '8px 16px',
              borderRadius: '6px',
              background: '#2563eb',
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
