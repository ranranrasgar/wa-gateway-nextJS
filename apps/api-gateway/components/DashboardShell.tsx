'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Smartphone,
  MessageSquare,
  Send,
  BarChart3,
  CreditCard,
  BookOpen,
  ShieldCheck,
  Building2,
  LogOut,
  Menu,
  X,
  User,
  ChevronRight
} from 'lucide-react';
import { logoutAction } from '@/app/actions/auth';

interface DashboardShellProps {
  children: React.ReactNode;
}

export default function DashboardShell({ children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    fetch('/api/dashboard/user-info')
      .then(res => res.json())
      .then(data => setUser(data))
      .catch(() => setUser(null));
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    ...(user?.role === 'SUPER_ADMIN' ? [{ name: 'Kelola Tenants', icon: Building2, path: '/tenants' }] : []),
    { name: 'Perangkat WA', icon: Smartphone, path: '/devices' },
    { name: 'Pesan', icon: MessageSquare, path: '/messages' },
    { name: 'Kampanye Blast', icon: Send, path: '/campaigns' },
    { name: 'Statistik', icon: BarChart3, path: '/analytics' },
    { name: 'Paket & Langganan', icon: CreditCard, path: '/billing' },
    { name: 'Panduan API', icon: BookOpen, path: '/docs' },
    { name: 'Pengaturan API', icon: ShieldCheck, path: '/settings' },
  ];

  const handleLogout = async () => {
    await logoutAction();
    router.push('/login');
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', flexDirection: 'column' }}>
      {/* Mobile Top Header */}
      <header
        className="mobile-only"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          height: '56px',
          backgroundColor: '#090d16',
          borderBottom: '1px solid #1e293b',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              background: 'none',
              border: 'none',
              color: '#f8fafc',
              cursor: 'pointer',
              padding: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <span style={{ fontWeight: 800, fontSize: '16px', letterSpacing: '-0.3px', color: '#fff' }}>
            WA-Blast
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{
            fontSize: '11px',
            fontWeight: 700,
            padding: '3px 8px',
            borderRadius: '4px',
            backgroundColor: user?.role === 'SUPER_ADMIN' ? 'rgba(234, 179, 8, 0.15)' : 'rgba(59, 130, 246, 0.15)',
            color: user?.role === 'SUPER_ADMIN' ? '#facc15' : '#60a5fa'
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
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0,0,0,0.6)',
              zIndex: 45,
              backdropFilter: 'blur(2px)'
            }}
          />
        )}

        {/* Sidebar (Desktop Fixed & Mobile Slide-in Drawer) */}
        <aside
          style={{
            width: '250px',
            height: '100vh',
            backgroundColor: '#0b0f19',
            borderRight: '1px solid #1e293b',
            display: 'flex',
            flexDirection: 'column',
            position: 'fixed',
            left: 0,
            top: 0,
            zIndex: 50,
            transition: 'transform 0.25s ease-in-out',
            transform: mobileMenuOpen ? 'translateX(0)' : 'translateX(-100%)',
          }}
          className="sidebar-responsive"
        >
          {/* Logo Brand */}
          <div style={{ padding: '24px 20px', borderBottom: '1px solid #1e293b', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '28px', height: '28px', borderRadius: '4px', backgroundColor: '#2563eb', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '14px' }}>
                W
              </div>
              <div>
                <h1 style={{ fontSize: '15px', fontWeight: 800, letterSpacing: '-0.3px', margin: 0, color: '#f8fafc' }}>
                  WA-Blast
                </h1>
                <span style={{ fontSize: '11px', color: '#64748b' }}>Gateway Server</span>
              </div>
            </div>

            {/* Mobile close button inside drawer */}
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="mobile-only"
              style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Navigation Links */}
          <nav style={{ flex: 1, padding: '16px 10px', overflowY: 'auto' }}>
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
                    padding: '9px 12px',
                    borderRadius: '5px',
                    marginBottom: '3px',
                    textDecoration: 'none',
                    fontSize: '13px',
                    fontWeight: isActive ? 600 : 400,
                    backgroundColor: isActive ? '#1e293b' : 'transparent',
                    color: isActive ? '#f8fafc' : '#94a3b8',
                    borderLeft: isActive ? '3px solid #2563eb' : '3px solid transparent',
                    transition: 'background-color 0.1s ease'
                  }}
                >
                  <Icon size={17} style={{ color: isActive ? '#38bdf8' : '#64748b', flexShrink: 0 }} />
                  <span style={{ flex: 1 }}>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* User Footer Profile */}
          <div style={{ padding: '14px', borderTop: '1px solid #1e293b' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px',
              backgroundColor: '#0f172a',
              borderRadius: '6px',
              border: '1px solid #1e293b'
            }}>
              <div style={{
                width: '30px',
                height: '30px',
                borderRadius: '4px',
                backgroundColor: '#1e293b',
                color: '#38bdf8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '12px'
              }}>
                <User size={16} />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: '12px', fontWeight: 600, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#f1f5f9' }}>
                  {user?.name || 'User'}
                </p>
                <p style={{ fontSize: '10px', color: '#64748b', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user?.role === 'SUPER_ADMIN' ? 'Super Admin' : (user?.tenantName || 'Tenant')}
                </p>
              </div>

              <button
                onClick={handleLogout}
                title="Keluar"
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '6px',
                  color: '#ef4444',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </aside>

        {/* Content Area */}
        <main
          className="dashboard-content"
          style={{
            flex: 1,
            minHeight: '100vh',
            backgroundColor: 'var(--background)',
            padding: '28px 24px 80px 24px',
            width: '100%'
          }}
        >
          <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (PWA Style: Quick 1-Thumb Access) */}
      <nav
        className="mobile-only"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: '60px',
          backgroundColor: '#090d16',
          borderTop: '1px solid #1e293b',
          zIndex: 40,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
          padding: '0 4px'
        }}
      >
        {[
          { label: 'Beranda', icon: LayoutDashboard, path: '/dashboard' },
          { label: 'Perangkat', icon: Smartphone, path: '/devices' },
          { label: 'Pesan', icon: MessageSquare, path: '/messages' },
          { label: 'Paket', icon: CreditCard, path: '/billing' },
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
                color: isActive ? '#38bdf8' : '#64748b',
                fontSize: '10px',
                fontWeight: isActive ? 700 : 500,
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
            color: mobileMenuOpen ? '#38bdf8' : '#64748b',
            fontSize: '10px',
            fontWeight: mobileMenuOpen ? 700 : 500,
            gap: '3px',
            cursor: 'pointer'
          }}
        >
          <Menu size={18} />
          <span>Menu</span>
        </button>
      </nav>

      {/* Responsive Inline Media Queries */}
      <style jsx global>{`
        @media (min-width: 769px) {
          .sidebar-responsive {
            transform: translateX(0) !important;
          }
          .dashboard-content {
            margin-left: 250px !important;
            padding: 28px 32px !important;
          }
        }
        @media (max-width: 768px) {
          .dashboard-content {
            margin-left: 0 !important;
            padding: 16px 14px 80px 14px !important;
          }
        }
      `}</style>
    </div>
  );
}

