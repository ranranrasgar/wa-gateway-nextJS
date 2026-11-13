'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ScanLine,
  RadioTower,
  AudioWaveform,
  Workflow,
  Gauge,
  CircuitBoard,
  TerminalSquare,
  Fingerprint,
  Boxes,
  LogOut,
  X,
  User,
  Sun,
  Moon
} from 'lucide-react';
import { logoutAction } from '@/app/actions/auth';
import BrandLogo from './BrandLogo';

interface DashboardShellProps {
  children: React.ReactNode;
}

function HamburgerThreeLines({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

export default function DashboardShell({ children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    try {
      const savedTheme = (localStorage.getItem('wa_nb_theme') as 'dark' | 'light') || 'light';
      setTheme(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);

      const savedSidebar = localStorage.getItem('wa_sidebar_hidden') === 'true';
      setSidebarHidden(savedSidebar);
    } catch {
      // Ignore storage errors
    }

    fetch('/api/dashboard/user-info', { cache: 'no-store' })
      .then(res => res.json())
      .then(data => setUser(data))
      .catch(() => setUser(null));
  }, [pathname]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('wa_nb_theme', next);
    } catch {
      // Ignore
    }
  };

  const toggleDesktopSidebar = () => {
    const next = !sidebarHidden;
    setSidebarHidden(next);
    try {
      localStorage.setItem('wa_sidebar_hidden', String(next));
    } catch {
      // Ignore
    }
  };

  const menuItems = [
    { name: 'Dashboard', icon: ScanLine, path: '/dashboard' },
    ...(user?.role === 'SUPER_ADMIN' ? [{ name: 'Kelola Tenants', icon: Boxes, path: '/tenants' }] : []),
    { name: 'Perangkat WA', icon: RadioTower, path: '/devices' },
    { name: 'Pesan', icon: AudioWaveform, path: '/messages' },
    { name: 'Kampanye Blast', icon: Workflow, path: '/campaigns' },
    { name: 'Statistik', icon: Gauge, path: '/analytics' },
    { name: 'Paket & Langganan', icon: CircuitBoard, path: '/billing' },
    { name: 'Panduan API', icon: TerminalSquare, path: '/docs' },
    { name: 'Pengaturan API', icon: Fingerprint, path: '/settings' },
  ];

  const activeItem = menuItems.find(
    (item) => pathname === item.path || (item.path !== '/dashboard' && pathname.startsWith(item.path))
  );

  const handleLogout = async () => {
    await logoutAction();
    router.push('/login');
  };

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      flexDirection: 'column',
      backgroundColor: 'var(--background)',
      backgroundImage: 'var(--bg-mesh)',
      color: 'var(--foreground)'
    }}>
      {/* Mobile Top Header */}
      <header
        className="mobile-only"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          height: '60px',
          backgroundColor: 'var(--topbar-bg)',
          backdropFilter: 'blur(8px)',
          borderBottom: '2px solid var(--sidebar-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 14px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle Sidebar Menu"
            style={{
              background: 'var(--card)',
              border: '2px solid var(--card-border)',
              borderRadius: '10px',
              boxShadow: 'var(--shadow-sm)',
              color: 'var(--foreground)',
              cursor: 'pointer',
              width: '36px',
              height: '36px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {mobileMenuOpen ? <X size={18} /> : <HamburgerThreeLines size={18} />}
          </button>
          <BrandLogo size={28} withText subtitle="" />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            title={theme === 'dark' ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
            style={{
              background: 'var(--card)',
              border: '2px solid var(--card-border)',
              borderRadius: '9999px',
              boxShadow: 'var(--shadow-sm)',
              color: theme === 'dark' ? '#fbbf24' : '#7c3aed',
              cursor: 'pointer',
              width: '34px',
              height: '34px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <span style={{
            fontSize: '10px',
            fontWeight: 800,
            padding: '4px 10px',
            borderRadius: '9999px',
            border: '2px solid var(--card-border)',
            boxShadow: 'var(--shadow-sm)',
            backgroundColor: user?.role === 'SUPER_ADMIN' ? 'var(--pastel-yellow)' : 'var(--pastel-purple)',
            color: 'var(--foreground)',
            maxWidth: '105px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}>
            {user?.role === 'SUPER_ADMIN' ? 'SUPER ADMIN' : (user?.tenantName || 'TENANT')}
          </span>
        </div>
      </header>

      {/* Main Container */}
      <div style={{ display: 'flex', flex: 1, position: 'relative' }}>
        {/* Mobile Backdrop Overlay */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="mobile-only"
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(17, 24, 39, 0.45)',
              zIndex: 45,
              backdropFilter: 'blur(3px)'
            }}
          />
        )}

        {/* Sidebar (Desktop Collapsible & Mobile Slide-in Drawer) */}
        <aside
          className={`shell-sidebar ${mobileMenuOpen ? 'mobile-open' : ''} ${sidebarHidden ? 'desktop-hidden' : ''}`}
          style={{
            width: '254px',
            height: '100vh',
            backgroundColor: 'var(--sidebar)',
            borderRight: '2px solid var(--sidebar-border)',
            display: 'flex',
            flexDirection: 'column',
            position: 'fixed',
            left: 0,
            top: 0,
            zIndex: 50,
            transition: 'transform 0.22s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.2s ease'
          }}
        >
          {/* Logo Brand */}
          <div style={{ height: '62px', padding: '0 16px', borderBottom: '2px solid var(--sidebar-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
            <BrandLogo size={32} withText subtitle="Gateway Server" />

            {mobileMenuOpen && (
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="mobile-only"
                title="Tutup Menu"
                aria-label="Close Menu"
                style={{
                  background: 'var(--card)',
                  border: '2px solid var(--card-border)',
                  borderRadius: '10px',
                  boxShadow: 'var(--shadow-sm)',
                  color: 'var(--foreground)',
                  cursor: 'pointer',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* Navigation Links */}
          <nav style={{ flex: 1, padding: '14px 12px', overflowY: 'auto' }}>
            {menuItems.map((item) => {
              const isActive = pathname === item.path || (item.path !== '/dashboard' && pathname.startsWith(item.path));
              const Icon = item.icon;

              return (
                <Link
                  key={item.path}
                  href={item.path}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 14px',
                    borderRadius: '9999px',
                    marginBottom: '6px',
                    textDecoration: 'none',
                    fontSize: '13px',
                    fontWeight: isActive ? 800 : 600,
                    backgroundColor: isActive ? 'var(--sidebar-active)' : 'transparent',
                    color: isActive ? 'var(--foreground)' : 'var(--muted-light)',
                    border: isActive ? '2px solid var(--card-border)' : '2px solid transparent',
                    boxShadow: isActive ? 'var(--shadow-sm)' : 'none',
                    transition: 'all 0.12s ease'
                  }}
                >
                  <Icon size={17} style={{ color: isActive ? 'var(--primary)' : 'var(--muted)', flexShrink: 0 }} />
                  <span style={{ flex: 1 }}>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* User Footer Profile */}
          <div style={{ padding: '12px', borderTop: '2px solid var(--sidebar-border)' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px',
              backgroundColor: 'var(--surface-inset)',
              borderRadius: '12px',
              border: '2px solid var(--card-border)',
              boxShadow: 'var(--shadow-sm)'
            }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: '#7c3aed',
                border: '2px solid var(--card-border)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '12px',
                flexShrink: 0
              }}>
                <User size={16} />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: '12px', fontWeight: 800, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--foreground)' }}>
                  {user?.name || 'User'}
                </p>
                <p style={{ fontSize: '10px', fontWeight: 600, color: 'var(--muted)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user?.role === 'SUPER_ADMIN'
                    ? `Admin · ${user?.tenantName || 'Workspace'}`
                    : (user?.tenantName || 'Tenant')}
                </p>
              </div>

              <button
                onClick={handleLogout}
                title="Keluar"
                style={{
                  background: 'var(--pastel-pink)',
                  border: '1.5px solid var(--card-border)',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  padding: '6px',
                  color: '#111827',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <LogOut size={14} />
              </button>
            </div>
          </div>
        </aside>

        {/* Content Area */}
        <div
          className={`shell-main ${sidebarHidden ? 'desktop-expanded' : ''}`}
          style={{
            flex: 1,
            minHeight: '100vh',
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            transition: 'margin-left 0.22s cubic-bezier(0.4, 0, 0.2, 1)'
          }}
        >
          {/* Desktop Top Control Bar */}
          <header
            className="desktop-only"
            style={{
              position: 'sticky',
              top: 0,
              zIndex: 35,
              height: '62px',
              backgroundColor: 'var(--topbar-bg)',
              backdropFilter: 'blur(8px)',
              borderBottom: '2px solid var(--sidebar-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 28px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button
                onClick={toggleDesktopSidebar}
                aria-label={sidebarHidden ? 'Tampilkan Sidebar' : 'Sembunyikan Sidebar'}
                title={sidebarHidden ? 'Tampilkan Sidebar' : 'Sembunyikan Sidebar'}
                style={{
                  background: 'var(--card)',
                  border: '2px solid var(--card-border)',
                  borderRadius: '10px',
                  boxShadow: 'var(--shadow-sm)',
                  color: 'var(--foreground)',
                  cursor: 'pointer',
                  width: '38px',
                  height: '38px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <HamburgerThreeLines size={18} />
              </button>

              {sidebarHidden && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingRight: '10px', borderRight: '2px solid var(--border-subtle)' }}>
                  <BrandLogo size={28} withText subtitle="" />
                </div>
              )}

              <span style={{
                fontSize: '13px',
                fontWeight: 800,
                color: 'var(--foreground)',
                padding: '5px 14px',
                borderRadius: '9999px',
                border: '2px solid var(--card-border)',
                backgroundColor: 'var(--card)',
                boxShadow: 'var(--shadow-sm)'
              }}>
                {activeItem?.name || 'Workspace'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
                title={theme === 'dark' ? 'Switch ke Mode Light' : 'Switch ke Mode Dark'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  height: '36px',
                  padding: '0 14px',
                  borderRadius: '9999px',
                  background: 'var(--card)',
                  border: '2px solid var(--card-border)',
                  boxShadow: 'var(--shadow-sm)',
                  color: 'var(--foreground)',
                  fontSize: '12px',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                {theme === 'dark' ? (
                  <>
                    <Sun size={14} style={{ color: '#fbbf24' }} />
                    <span>Light</span>
                  </>
                ) : (
                  <>
                    <Moon size={14} style={{ color: '#7c3aed' }} />
                    <span>Dark</span>
                  </>
                )}
              </button>

              {user?.role === 'SUPER_ADMIN' && user?.tenantName && (
                <Link
                  href="/tenants"
                  title="Workspace aktif saat ini (klik untuk ganti tenant)"
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '6px 14px',
                    borderRadius: '9999px',
                    backgroundColor: 'var(--pastel-purple)',
                    color: 'var(--foreground)',
                    border: '2px solid var(--card-border)',
                    boxShadow: 'var(--shadow-sm)',
                    textDecoration: 'none',
                    maxWidth: '190px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {user.tenantName}
                </Link>
              )}

              <span style={{
                fontSize: '11px',
                fontWeight: 800,
                padding: '6px 14px',
                borderRadius: '9999px',
                backgroundColor: user?.role === 'SUPER_ADMIN' ? 'var(--pastel-yellow)' : 'var(--pastel-purple)',
                color: 'var(--foreground)',
                border: '2px solid var(--card-border)',
                boxShadow: 'var(--shadow-sm)'
              }}>
                {user?.role === 'SUPER_ADMIN' ? '★ SUPER ADMIN' : (user?.tenantName || 'TENANT')}
              </span>
            </div>
          </header>

          <main className="dashboard-content" style={{ flex: 1, width: '100%' }}>
            <div style={{ maxWidth: '1180px', margin: '0 auto' }}>
              {children}
            </div>
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="mobile-only"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: '62px',
          backgroundColor: 'var(--sidebar)',
          borderTop: '2px solid var(--sidebar-border)',
          zIndex: 40,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
          padding: '0 4px'
        }}
      >
        {[
          { label: 'Telemetri', icon: ScanLine, path: '/dashboard' },
          { label: 'Node WA', icon: RadioTower, path: '/devices' },
          { label: 'Stream', icon: AudioWaveform, path: '/messages' },
          { label: 'Paket', icon: Boxes, path: '/billing' },
        ].map((item) => {
          const isActive = pathname === item.path;
          const Icon = item.icon;

          return (
            <Link
              key={item.path}
              href={item.path}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                flex: 1,
                height: '100%',
                textDecoration: 'none',
                color: isActive ? 'var(--primary)' : 'var(--muted)',
                fontSize: '10px',
                fontWeight: isActive ? 800 : 600,
                gap: '3px'
              }}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            flex: 1,
            height: '100%',
            background: 'none',
            border: 'none',
            color: mobileMenuOpen ? 'var(--primary)' : 'var(--muted)',
            fontSize: '10px',
            fontWeight: mobileMenuOpen ? 800 : 600,
            gap: '3px',
            cursor: 'pointer'
          }}
        >
          <HamburgerThreeLines size={18} />
          <span>Menu</span>
        </button>
      </nav>

      {/* Responsive & Collapse Layout Styles */}
      <style jsx global>{`
        @media (min-width: 769px) {
          .shell-sidebar {
            transform: translateX(0);
          }
          .shell-sidebar.desktop-hidden {
            transform: translateX(-100%);
          }
          .shell-main {
            margin-left: 254px;
          }
          .shell-main.desktop-expanded {
            margin-left: 0;
          }
          .dashboard-content {
            padding: 24px 28px 40px 28px;
          }
        }
        @media (max-width: 768px) {
          .shell-sidebar {
            transform: translateX(-100%);
          }
          .shell-sidebar.mobile-open {
            transform: translateX(0);
          }
          .shell-main {
            margin-left: 0;
          }
          .dashboard-content {
            padding: 16px 14px 82px 14px;
          }
        }
      `}</style>
    </div>
  );
}
