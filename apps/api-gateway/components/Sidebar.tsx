'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Smartphone,
  MessageSquare,
  Send,
  Settings,
  BarChart3,
  ShieldCheck,
  LogOut,
  Building2,
  CreditCard,
  BookOpen
} from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { logoutAction } from '@/app/actions/auth';

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    fetch('/api/dashboard/user-info')
      .then(res => res.json())
      .then(data => setUser(data))
      .catch(() => setUser(null));
  }, []);

  const menuItems = useMemo(() => {
    const items = [
      { name: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
      { name: 'Devices', icon: Smartphone, path: '/devices' },
      { name: 'Messages', icon: MessageSquare, path: '/messages' },
      { name: 'Campaigns', icon: Send, path: '/campaigns' },
      { name: 'Analytics', icon: BarChart3, path: '/analytics' },
      { name: 'Paket & Billing', icon: CreditCard, path: '/billing' },
      { name: 'Panduan API', icon: BookOpen, path: '/docs' },
      { name: 'API Settings', icon: ShieldCheck, path: '/settings' },
    ];

    if (user?.role === 'SUPER_ADMIN') {
      items.splice(1, 0, { name: 'Tenants', icon: Building2, path: '/tenants' });
    }

    return items;
  }, [user]);

  const handleLogout = async () => {
    await logoutAction();
    router.push('/login');
  };

  return (
    <aside style={{
      width: '280px',
      height: '100vh',
      background: 'var(--sidebar)',
      borderRight: '1px solid var(--sidebar-border)',
      display: 'flex',
      flexDirection: 'column',
      position: 'fixed',
      left: 0,
      top: 0,
      zIndex: 100
    }}>
      <div style={{ padding: '32px 24px' }}>
        <h1 className="gradient-text" style={{ fontSize: '24px', letterSpacing: '-1.2px', fontWeight: 800 }}>
          WAR-Gateway
        </h1>
        <p style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '2px', opacity: 0.8 }}>Scalable Solution</p>
      </div>

      <nav style={{ flex: 1, padding: '0 16px' }}>
        {menuItems.map((item) => {
          const isActive = pathname === item.path;
          const Icon = item.icon;

          return (
            <Link key={item.path} href={item.path} style={{ textDecoration: 'none' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                borderRadius: '12px',
                marginBottom: '4px',
                transition: 'all 0.2s',
                backgroundColor: isActive ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
                color: isActive ? 'var(--primary)' : 'var(--muted)',
                cursor: 'pointer'
              }}>
                <Icon size={20} />
                <span style={{ fontWeight: isActive ? 600 : 400, fontSize: '14px' }}>{item.name}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      <div style={{ padding: '24px', borderTop: '1px solid var(--sidebar-border)' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '12px',
          background: 'rgba(255,255,255,0.03)',
          borderRadius: '12px'
        }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--primary), var(--secondary))'
          }}></div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: '13px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name || 'Loading...'}</p>
            <p style={{ fontSize: '11px', color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.tenantName || 'Standard Plan'}</p>
          </div>
          <button onClick={handleLogout} title="Sign Out" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', color: 'var(--muted)', display: 'flex' }}>
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
