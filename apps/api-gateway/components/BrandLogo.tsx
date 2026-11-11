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
      {/* Crisp minimal badge with initial "wA" */}
      <div
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: `${Math.round(size * 0.22)}px`,
          background: 'linear-gradient(135deg, #0b111e 0%, #070a12 100%)',
          border: '1px solid #1e293b',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          userSelect: 'none',
          flexShrink: 0,
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.4)'
        }}
      >
        <span
          style={{
            fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Inter, sans-serif",
            fontWeight: 900,
            fontSize: `${Math.round(size * 0.46)}px`,
            letterSpacing: '-0.04em',
            lineHeight: 1,
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <span style={{ color: '#ffffff' }}>w</span>
          <span style={{ color: '#10b981' }}>A</span>
        </span>

        {/* Status dot in top-right */}
        <span
          style={{
            position: 'absolute',
            top: `${Math.max(2, Math.round(size * 0.1))}px`,
            right: `${Math.max(2, Math.round(size * 0.1))}px`,
            width: `${Math.max(4, Math.round(size * 0.15))}px`,
            height: `${Math.max(4, Math.round(size * 0.15))}px`,
            borderRadius: '50%',
            backgroundColor: '#10b981'
          }}
        />
      </div>

      {withText && (
        <div style={{ textAlign: 'left', lineHeight: 1.2 }}>
          <div
            style={{
              fontSize: `${Math.max(14, Math.round(size * 0.48))}px`,
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: 'var(--foreground)',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <span>wA-Blast</span>
          </div>
          {subtitle && (
            <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

