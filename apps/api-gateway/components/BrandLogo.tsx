import React from 'react';

interface BrandLogoProps {
  size?: number;
  withText?: boolean;
  subtitle?: string;
  className?: string;
}

export default function BrandLogo({
  size = 32,
  withText = false,
  subtitle = 'Gateway Server',
  className = ''
}: BrandLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
      {/* Crisp Neo-Brutalist badge with initial "wA" */}
      <div
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: `${Math.max(8, Math.round(size * 0.28))}px`,
          background: '#7c3aed',
          border: '2px solid #111827',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          userSelect: 'none',
          flexShrink: 0,
          boxShadow: '2.5px 2.5px 0px #111827'
        }}
      >
        <span
          style={{
            fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Inter, sans-serif",
            fontWeight: 900,
            fontSize: `${Math.round(size * 0.44)}px`,
            letterSpacing: '-0.04em',
            lineHeight: 1,
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <span style={{ color: '#ffffff' }}>w</span>
          <span style={{ color: '#a7f3d0' }}>A</span>
        </span>

        {/* Mint live dot */}
        <span
          style={{
            position: 'absolute',
            top: '-3px',
            right: '-3px',
            width: `${Math.max(7, Math.round(size * 0.22))}px`,
            height: `${Math.max(7, Math.round(size * 0.22))}px`,
            borderRadius: '50%',
            backgroundColor: '#34d399',
            border: '1.5px solid #111827'
          }}
        />
      </div>

      {withText && (
        <div style={{ textAlign: 'left', lineHeight: 1.15 }}>
          <div
            style={{
              fontSize: `${Math.max(15, Math.round(size * 0.48))}px`,
              fontWeight: 900,
              letterSpacing: '-0.03em',
              color: 'var(--foreground)',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <span>wA-Blast</span>
          </div>
          {subtitle && (
            <div style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--muted)', marginTop: '1px' }}>
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
