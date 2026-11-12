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
  const [selectedTenant, setSelectedTenant] = useState<string>('');
  const [feedFilter, setFeedFilter] = useState<'ALL' | 'OUTBOUND' | 'INBOUND'>('ALL');
  const [lastSyncTime, setLastSyncTime] = useState<string>('');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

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

  const fetchStats = async (tenantScope: string) => {
    if (!tenantScope) return;
    try {
      const url = tenantScope !== 'all'
        ? `/api/dashboard/stats?tenantId=${encodeURIComponent(tenantScope)}`
        : '/api/dashboard/stats?tenantId=all';
      const res = await fetch(url, { cache: 'no-store' });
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
    fetchStats(selectedTenant);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramTenantId = params.get('tenantId');

    fetch('/api/dashboard/user-info', { cache: 'no-store' })
      .then(res => res.json())
      .then(u => {
        const superAdmin = u?.role === 'SUPER_ADMIN';
        setIsSuperAdmin(superAdmin);
        if (superAdmin) fetchTenants();
        setSelectedTenant(paramTenantId || u?.tenantId || (superAdmin ? 'all' : ''));
      })
      .catch(() => {
        setSelectedTenant(paramTenantId || 'all');
      });
  }, []);

  useEffect(() => {
    if (!selectedTenant) return;
    setLoading(true);
    fetchStats(selectedTenant);
    const interval = setInterval(() => fetchStats(selectedTenant), 12000);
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
        color: 'var(--foreground)'
      }}>
        <div style={{
          width: '56px',
          height: '56px',
          borderRadius: '14px',
          background: 'var(--pastel-purple)',
          border: '2px solid var(--card-border)',
          boxShadow: 'var(--shadow-card)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <ScanLine size={28} className="animate-pulse" style={{ color: 'var(--primary)' }} />
        </div>
        <div style={{ fontSize: '14px', fontWeight: 800, letterSpacing: '0.04em' }}>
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
      {/* Top Neo-Brutalist Command Header */}
      <div style={{
        background: 'var(--card)',
        border: '2px solid var(--card-border)',
        borderRadius: '16px',
        padding: '20px 24px',
        marginBottom: '24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        boxShadow: 'var(--shadow-purple)'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '3px 10px',
              borderRadius: '9999px',
              background: 'var(--pastel-mint)',
              border: '1.5px solid var(--card-border)',
              color: 'var(--foreground)',
              fontSize: '10px',
              fontWeight: 900,
              letterSpacing: '0.05em'
            }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', border: '1px solid #111827', display: 'inline-block' }} />
              CLUSTER ENGINE LIVE
            </span>

            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '3px 10px',
              borderRadius: '9999px',
              background: 'var(--pastel-purple)',
              border: '1.5px solid var(--card-border)',
              color: 'var(--foreground)',
              fontSize: '10px',
              fontWeight: 800,
              fontFamily: 'monospace'
            }}>
              <Satellite size={12} /> WS Baileys v2.3000
            </span>

            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '3px 10px',
              borderRadius: '9999px',
              background: 'var(--pastel-yellow)',
              border: '1.5px solid var(--card-border)',
              color: 'var(--foreground)',
              fontSize: '10px',
              fontWeight: 800,
              fontFamily: 'monospace'
            }} className="hidden sm:inline-flex">
              <Zap size={12} /> Redis Latency &lt;1ms
            </span>
          </div>

          <h1 style={{ fontSize: '24px', fontWeight: 900, letterSpacing: '-0.03em', margin: 0, color: 'var(--foreground)' }}>
            <span style={{ borderBottom: '4px solid var(--primary)', paddingBottom: '2px' }}>Telemetry</span> Command Center
          </h1>
          <p style={{ color: 'var(--muted-light)', fontSize: '13px', margin: '6px 0 0 0', fontWeight: 500 }}>
            Pemantauan langsung transmisi paket pesan, perutean multi-node Baileys, dan throughput antrian.
          </p>
        </div>

        {/* Right Header Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {isSuperAdmin && (
            <select
              value={selectedTenant}
              onChange={(e) => setSelectedTenant(e.target.value)}
              style={{
                height: '40px',
                padding: '0 14px',
                borderRadius: '9999px',
                background: 'var(--input-bg)',
                border: '2px solid var(--card-border)',
                boxShadow: 'var(--shadow-sm)',
                color: 'var(--foreground)',
                fontSize: '12px',
                fontWeight: 700,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="all">Semua Tenant / Global</option>
              {tenants.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name}{t.members?.[0]?.user?.email ? ` (${t.members[0].user.email})` : ''}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={handleManualRefresh}
            disabled={refreshing}
            title="Refresh Telemetri"
            className="btn btn-secondary"
            style={{
              height: '40px',
              padding: '0 16px',
              borderRadius: '9999px',
              fontSize: '12px',
              fontWeight: 800,
              cursor: refreshing ? 'not-allowed' : 'pointer'
            }}
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>{refreshing ? 'Syncing...' : 'Sync'}</span>
          </button>

          {lastSyncTime && (
            <div style={{
              fontSize: '11px',
              fontWeight: 700,
              color: 'var(--muted-light)',
              fontFamily: 'monospace',
              padding: '4px 10px',
              borderRadius: '9999px',
              border: '1.5px solid var(--border-subtle)',
              background: 'var(--surface-inset)'
            }} className="hidden md:block">
              {lastSyncTime}
            </div>
          )}
        </div>
      </div>

      {/* 4 Pastel Neo-Brutalist HUD Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '18px',
        marginBottom: '24px'
      }}>
        {/* Card 1: Throughput Transmisi */}
        <div style={{
          background: 'var(--pastel-yellow)',
          border: '2px solid var(--card-border)',
          borderRadius: '16px',
          padding: '20px',
          boxShadow: 'var(--shadow-card)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 900, color: 'var(--foreground)', letterSpacing: '0.05em' }}>
                THROUGHPUT TRANSMISI
              </div>
              <div style={{ fontSize: '28px', fontWeight: 900, color: 'var(--foreground)', marginTop: '6px', letterSpacing: '-0.03em' }}>
                {(stats.totalMessages || 0).toLocaleString('id-ID')}
              </div>
            </div>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'var(--card)',
              border: '2px solid var(--card-border)',
              boxShadow: 'var(--shadow-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--foreground)'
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
            borderTop: '2px solid rgba(17, 24, 39, 0.15)',
            fontSize: '11px',
            fontWeight: 800,
            fontFamily: 'monospace',
            color: 'var(--foreground)'
          }}>
            <span>OUT: {(stats.totalOutbound || 0).toLocaleString('id-ID')}</span>
            <span>IN: {(stats.totalInbound || 0).toLocaleString('id-ID')}</span>
            <span>HARI INI: {(stats.todaySentCount || 0).toLocaleString('id-ID')}</span>
          </div>
        </div>

        {/* Card 2: Cluster Node Fleet */}
        <div style={{
          background: 'var(--pastel-mint)',
          border: '2px solid var(--card-border)',
          borderRadius: '16px',
          padding: '20px',
          boxShadow: 'var(--shadow-card)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 900, color: 'var(--foreground)', letterSpacing: '0.05em' }}>
                CLUSTER NODE FLEET
              </div>
              <div style={{ fontSize: '28px', fontWeight: 900, color: 'var(--foreground)', marginTop: '6px', letterSpacing: '-0.03em' }}>
                {stats.activeSessions || 0} <span style={{ fontSize: '14px', fontWeight: 700, opacity: 0.7 }}>/ {nodes.length} Sesi</span>
              </div>
            </div>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'var(--card)',
              border: '2px solid var(--card-border)',
              boxShadow: 'var(--shadow-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--foreground)'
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
            borderTop: '2px solid rgba(17, 24, 39, 0.15)',
            fontSize: '11px'
          }}>
            <span style={{ color: 'var(--foreground)', fontWeight: 800 }}>● {stats.activeSessions > 0 ? 'Routing Siap' : 'Perlu Pairing'}</span>
            <Link href="/devices" style={{ color: 'var(--foreground)', textDecoration: 'underline', fontWeight: 800 }}>
              Kelola Sesi &rarr;
            </Link>
          </div>
        </div>

        {/* Card 3: SLA & Precision Delivery */}
        <div style={{
          background: 'var(--pastel-purple)',
          border: '2px solid var(--card-border)',
          borderRadius: '16px',
          padding: '20px',
          boxShadow: 'var(--shadow-card)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 900, color: 'var(--foreground)', letterSpacing: '0.05em' }}>
                SLA &amp; PRESISI PENGIRIMAN
              </div>
              <div style={{ fontSize: '28px', fontWeight: 900, color: 'var(--foreground)', marginTop: '6px', letterSpacing: '-0.03em' }}>
                {stats.successRate || '100%'}
              </div>
            </div>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'var(--card)',
              border: '2px solid var(--card-border)',
              boxShadow: 'var(--shadow-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--foreground)'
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
            borderTop: '2px solid rgba(17, 24, 39, 0.15)',
            fontSize: '11px',
            fontWeight: 800,
            fontFamily: 'monospace',
            color: 'var(--foreground)'
          }}>
            <span>GAGAL: {stats.failedCount || 0}</span>
            <span>DROP RATE: 0.0%</span>
          </div>
        </div>

        {/* Card 4: Engine Queue Pipeline */}
        <div style={{
          background: 'var(--pastel-blue)',
          border: '2px solid var(--card-border)',
          borderRadius: '16px',
          padding: '20px',
          boxShadow: 'var(--shadow-card)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 900, color: 'var(--foreground)', letterSpacing: '0.05em' }}>
                REDIS QUEUE PIPELINE
              </div>
              <div style={{ fontSize: '28px', fontWeight: 900, color: 'var(--foreground)', marginTop: '6px', letterSpacing: '-0.03em' }}>
                {stats.queuedCount || 0} <span style={{ fontSize: '14px', fontWeight: 700, opacity: 0.7 }}>Buffer</span>
              </div>
            </div>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'var(--card)',
              border: '2px solid var(--card-border)',
              boxShadow: 'var(--shadow-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--foreground)'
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
            borderTop: '2px solid rgba(17, 24, 39, 0.15)',
            fontSize: '11px',
            fontWeight: 800,
            fontFamily: 'monospace',
            color: 'var(--foreground)'
          }}>
            <span>WORKERS: 20 ACTIVE</span>
            <span>STATE: READY</span>
          </div>
        </div>
      </div>

      {/* Main Telemetry Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        {/* Left Column: Live Telemetry Event Stream */}
        <div style={{
          background: 'var(--card)',
          border: '2px solid var(--card-border)',
          borderRadius: '16px',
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
            borderBottom: '2px dashed var(--border-subtle)',
            marginBottom: '16px',
            flexWrap: 'wrap',
            gap: '10px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'var(--pastel-purple)',
                border: '1.5px solid var(--card-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <AudioWaveform size={16} style={{ color: 'var(--foreground)' }} />
              </div>
              <h3 style={{ fontSize: '16px', fontWeight: 900, margin: 0, color: 'var(--foreground)' }}>
                Live Transmission Stream
              </h3>
            </div>

            {/* Filter Pills */}
            <div style={{
              display: 'flex',
              gap: '4px',
              background: 'var(--surface-inset)',
              padding: '4px',
              borderRadius: '9999px',
              border: '2px solid var(--card-border)'
            }}>
              {(['ALL', 'OUTBOUND', 'INBOUND'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFeedFilter(f)}
                  style={{
                    padding: '4px 12px',
                    borderRadius: '9999px',
                    border: feedFilter === f ? '1.5px solid var(--card-border)' : '1.5px solid transparent',
                    background: feedFilter === f ? 'var(--primary)' : 'transparent',
                    color: feedFilter === f ? '#ffffff' : 'var(--muted-light)',
                    fontSize: '11px',
                    fontWeight: 800,
                    cursor: 'pointer'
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
                fontWeight: 600,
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
                      border: '2px solid var(--card-border)',
                      borderRadius: '12px',
                      padding: '12px 14px',
                      boxShadow: 'var(--shadow-sm)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                      <span style={{
                        padding: '3px 8px',
                        borderRadius: '9999px',
                        fontSize: '10px',
                        fontWeight: 900,
                        fontFamily: 'monospace',
                        background: isOut ? 'var(--pastel-purple)' : 'var(--pastel-mint)',
                        color: 'var(--foreground)',
                        border: '1.5px solid var(--card-border)',
                        flexShrink: 0
                      }}>
                        {isOut ? 'OUT' : 'IN'}
                      </span>

                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--foreground)', fontFamily: 'monospace' }}>
                            {msg.targetNumber || 'Unknown'}
                          </span>
                          <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--muted)', fontFamily: 'monospace' }}>
                            {msg.type || 'TEXT'}
                          </span>
                        </div>
                        <p style={{
                          margin: '2px 0 0 0',
                          fontSize: '12px',
                          fontWeight: 500,
                          color: 'var(--muted-light)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          maxWidth: '300px'
                        }}>
                          {msg.content || `[${msg.type || 'Media'}]`}
                        </p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: '9999px',
                        fontSize: '10px',
                        fontWeight: 800,
                        fontFamily: 'monospace',
                        background: isDelivered || isReceived
                          ? 'var(--pastel-mint)'
                          : msg.status === 'SENT'
                            ? 'var(--pastel-blue)'
                            : 'var(--pastel-pink)',
                        color: 'var(--foreground)',
                        border: '1.5px solid var(--card-border)'
                      }}>
                        {msg.status}
                      </span>

                      <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--muted)', fontFamily: 'monospace' }}>
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '2px dashed var(--border-subtle)', display: 'flex', justifyContent: 'flex-end' }}>
            <Link
              href="/messages"
              style={{
                fontSize: '12px',
                fontWeight: 800,
                color: 'var(--primary)',
                textDecoration: 'underline',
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
            background: 'var(--card)',
            border: '2px solid var(--card-border)',
            borderRadius: '16px',
            padding: '20px',
            boxShadow: 'var(--shadow-card)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingBottom: '14px',
              borderBottom: '2px dashed var(--border-subtle)',
              marginBottom: '16px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'var(--pastel-mint)',
                  border: '1.5px solid var(--card-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <CircuitBoard size={16} style={{ color: 'var(--foreground)' }} />
                </div>
                <h3 style={{ fontSize: '16px', fontWeight: 900, margin: 0, color: 'var(--foreground)' }}>
                  Cluster Node Fleet
                </h3>
              </div>

              <Link
                href="/devices"
                className="btn btn-secondary"
                style={{
                  padding: '5px 12px',
                  borderRadius: '9999px',
                  fontSize: '11px',
                  fontWeight: 800,
                  textDecoration: 'none'
                }}
              >
                <Plus size={12} /> Tambah Node
              </Link>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {nodes.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--muted)', fontSize: '12px', fontWeight: 600 }}>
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
                        border: '2px solid var(--card-border)',
                        borderRadius: '12px',
                        padding: '14px',
                        boxShadow: 'var(--shadow-sm)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--foreground)' }}>
                            {node.deviceName}
                          </div>
                          {node.phone ? (
                            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--primary)', fontFamily: 'monospace', marginTop: '2px' }}>
                              +{node.phone}
                            </div>
                          ) : (
                            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--muted)', marginTop: '2px' }}>
                              Belum terhubung nomor
                            </div>
                          )}
                        </div>

                        <span style={{
                          padding: '3px 10px',
                          borderRadius: '9999px',
                          fontSize: '10px',
                          fontWeight: 900,
                          fontFamily: 'monospace',
                          background: isConn ? 'var(--pastel-mint)' : 'var(--pastel-yellow)',
                          color: 'var(--foreground)',
                          border: '1.5px solid var(--card-border)'
                        }}>
                          {node.status}
                        </span>
                      </div>

                      <div style={{ marginTop: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: 700, color: 'var(--muted-light)', marginBottom: '5px' }}>
                          <span>Beban Node: {node.currentLoad || 0}%</span>
                          <span>Ping: ~28ms</span>
                        </div>
                        <div style={{ height: '8px', background: 'var(--card)', border: '1.5px solid var(--card-border)', borderRadius: '9999px', overflow: 'hidden' }}>
                          <div style={{
                            width: `${Math.max(8, isConn ? (node.currentLoad || 15) : 0)}%`,
                            height: '100%',
                            background: isConn ? '#10b981' : '#f59e0b'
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
            background: 'var(--card)',
            border: '2px solid var(--card-border)',
            borderRadius: '16px',
            padding: '18px 20px',
            boxShadow: 'var(--shadow-card)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Terminal size={16} style={{ color: 'var(--primary)' }} />
              <div style={{ fontSize: '14px', fontWeight: 900, color: 'var(--foreground)' }}>
                Gateway Endpoints &amp; Telemetri
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '11px', fontFamily: 'monospace', fontWeight: 700 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--surface-inset)', borderRadius: '10px', border: '1.5px solid var(--card-border)' }}>
                <span style={{ color: 'var(--muted-light)' }}>REST API v1</span>
                <span style={{ color: 'var(--accent-emerald)' }}>/api/v1/messages [ACTIVE]</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--surface-inset)', borderRadius: '10px', border: '1.5px solid var(--card-border)' }}>
                <span style={{ color: 'var(--muted-light)' }}>Webhook Relay</span>
                <span style={{ color: 'var(--primary)' }}>Delivery Worker [ONLINE]</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--surface-inset)', borderRadius: '10px', border: '1.5px solid var(--card-border)' }}>
                <span style={{ color: 'var(--muted-light)' }}>Security</span>
                <span style={{ color: 'var(--foreground)' }}>Bearer + HMAC SHA256</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Tenant Quota & Plan Telemetry Strip */}
      {tenantInfo && (
        <div style={{
          marginTop: '24px',
          background: 'var(--pastel-purple)',
          border: '2px solid var(--card-border)',
          borderRadius: '16px',
          padding: '18px 22px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          boxShadow: 'var(--shadow-card)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: 'var(--card)',
              border: '2px solid var(--card-border)',
              boxShadow: 'var(--shadow-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--primary)'
            }}>
              <Boxes size={18} />
            </div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 900, color: 'var(--foreground)' }}>
                {tenantInfo.name} &bull; <span style={{ color: 'var(--primary)' }}>{tenantInfo.planName}</span>
              </div>
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginTop: '2px' }}>
                Kuota: {tenantInfo.quotaPerDay?.toLocaleString('id-ID')} pesan/hari &bull; Maksimal {tenantInfo.maxDevices} nomor terhubung
              </div>
            </div>
          </div>

          <Link
            href="/billing"
            className="btn btn-primary"
            style={{
              padding: '10px 18px',
              borderRadius: '9999px',
              fontSize: '12px',
              fontWeight: 800,
              textDecoration: 'none'
            }}
          >
            Kelola Paket Langganan &rarr;
          </Link>
        </div>
      )}
    </div>
  );
}
