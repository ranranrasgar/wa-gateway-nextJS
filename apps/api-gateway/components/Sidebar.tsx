'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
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
  LogOut
} from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { logoutAction } from '@/app/actions/auth';
import BrandLogo from './BrandLogo';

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
      { name: 'Dashboard', icon: ScanLine, path: '/dashboard' },
      { name: 'Devices', icon: RadioTower, path: '/devices' },
      { name: 'Messages', icon: AudioWaveform, path: '/messages' },
      { name: 'Campaigns', icon: Workflow, path: '/campaigns' },
      { name: 'Analytics', icon: Gauge, path: '/analytics' },
      { name: 'Paket & Billing', icon: CircuitBoard, path: '/billing' },
      { name: 'Panduan API', icon: TerminalSquare, path: '/docs' },
      { name: 'API Settings', icon: Fingerprint, path: '/settings' },
    ];

    if (user?.role === 'SUPER_ADMIN') {
      items.splice(1, 0, { name: 'Tenants', icon: Boxes, path: '/tenants' });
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
      <div style={{ padding: '24px 20px', borderBottom: '1px solid #1e293b', marginBottom: '12px' }}>
        <BrandLogo size={36} withText subtitle="Gateway Server" />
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
