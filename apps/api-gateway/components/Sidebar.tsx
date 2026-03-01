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
  ShieldCheck 
} from 'lucide-react';

const menuItems = [
  { name: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { name: 'Devices', icon: Smartphone, path: '/devices' },
  { name: 'Messages', icon: MessageSquare, path: '/messages' },
  { name: 'Campaigns', icon: Send, path: '/campaigns' },
  { name: 'Analytics', icon: BarChart3, path: '/analytics' },
  { name: 'API Settings', icon: ShieldCheck, path: '/settings' },
];

export default function Sidebar() {
  const pathname = usePathname();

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
        <h1 className="gradient-text" style={{ fontSize: '24px', letterSpacing: '-1px' }}>
          WA GATEWAY
        </h1>
        <p style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '4px' }}>Enterprise Edition</p>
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
              }}
              onMouseEnter={(e) => {
                if(!isActive) (e.currentTarget as any).style.background = 'rgba(255,255,255,0.03)';
              }}
              onMouseLeave={(e) => {
                if(!isActive) (e.currentTarget as any).style.background = 'transparent';
              }}
              >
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
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: '13px', fontWeight: 600 }}>Admin User</p>
            <p style={{ fontSize: '11px', color: 'var(--muted)' }}>Pro Plan</p>
          </div>
          <Settings size={16} color="var(--muted)" />
        </div>
      </div>
    </aside>
  );
}
