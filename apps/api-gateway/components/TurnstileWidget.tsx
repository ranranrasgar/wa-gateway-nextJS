'use client';

import { useEffect, useRef } from 'react';

interface TurnstileProps {
    onVerify: (token: string) => void;
    onError?: () => void;
    theme?: 'light' | 'dark' | 'auto';
}

export default function TurnstileWidget({ onVerify, onError, theme = 'dark' }: TurnstileProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const widgetIdRef = useRef<string | null>(null);

    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '0x4AAAAAAEThLG8THi390oLg';

    useEffect(() => {
        let isMounted = true;

        const renderWidget = () => {
            if (!containerRef.current || !(window as any).turnstile) return;

            // Remove existing widget if already rendered
            if (widgetIdRef.current) {
                try {
                    (window as any).turnstile.remove(widgetIdRef.current);
                } catch (e) { }
            }

            try {
                widgetIdRef.current = (window as any).turnstile.render(containerRef.current, {
                    sitekey: siteKey,
                    theme: theme,
                    callback: (token: string) => {
                        if (isMounted) onVerify(token);
                    },
                    'error-callback': () => {
                        if (isMounted && onError) onError();
                    }
                });
            } catch (err) {
                console.error('Turnstile render error:', err);
            }
        };

        if (typeof window !== 'undefined') {
            if ((window as any).turnstile) {
                renderWidget();
            } else {
                // Check if script tag is already in DOM
                const existingScript = document.getElementById('cf-turnstile-script');
                if (!existingScript) {
                    const script = document.createElement('script');
                    script.id = 'cf-turnstile-script';
                    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
                    script.async = true;
                    script.defer = true;
                    script.onload = () => {
                        renderWidget();
                    };
                    document.head.appendChild(script);
                } else {
                    existingScript.addEventListener('load', renderWidget);
                }
            }
        }

        return () => {
            isMounted = false;
            if (widgetIdRef.current && (window as any).turnstile) {
                try {
                    (window as any).turnstile.remove(widgetIdRef.current);
                } catch (e) { }
            }
        };
    }, [siteKey, theme]);

    return (
        <div style={{ display: 'flex', justifyContent: 'center', margin: '8px 0' }}>
            <div ref={containerRef} />
        </div>
    );
}

