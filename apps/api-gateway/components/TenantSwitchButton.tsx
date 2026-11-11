'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogIn, Loader2 } from 'lucide-react';
import { switchTenantAction } from '@/app/actions/auth';

export default function TenantSwitchButton({ tenantId, label = 'Masuk ke Workspace Ini' }: { tenantId: string; label?: string }) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const handleSwitch = async () => {
        setLoading(true);
        try {
            const res = await switchTenantAction(tenantId);
            if (res.success) {
                router.push(res.redirectPath || '/dashboard');
                router.refresh();
            } else {
                alert(res.error || 'Gagal beralih workspace');
                setLoading(false);
            }
        } catch {
            alert('Terjadi kesalahan saat beralih workspace');
            setLoading(false);
        }
    };

    return (
        <button
            onClick={handleSwitch}
            disabled={loading}
            className="btn btn-primary"
            style={{
                padding: '8px 14px',
                fontSize: '12px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
            }}
        >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <LogIn size={14} />}
            <span>{loading ? 'Mengalihkan...' : label}</span>
        </button>
    );
}

