import prisma from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, MapPin, Phone, MessageCircle, Calendar, Hash, Smartphone, Map } from "lucide-react";

export default async function TenantDetailsPage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
    // Next.js versions >13 may sometimes pass params as a Promise
    const resolvedParams = await params;
    const id = resolvedParams.id;

    // Fallback any typing if prisma complains
    const tenant = await (prisma as any).tenant.findUnique({
        where: { id },
        include: {
            waSessions: true,
            messages: {
                orderBy: { createdAt: 'desc' },
                take: 10,
            }
        }
    });

    if (!tenant) {
        notFound();
    }

    const mapQuery = tenant.address ? encodeURIComponent(tenant.address) : "";
    const mapLink = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

    return (
        <div>
            <div style={{ marginBottom: '24px' }}>
                <Link href="/tenants" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--muted)', textDecoration: 'none', fontSize: '14px' }}>
                    <ArrowLeft size={16} />
                    Back to Tenants
                </Link>
            </div>

            <header style={{ marginBottom: '40px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '8px' }}>
                    <h1 style={{ fontSize: '32px', fontWeight: 700 }}>{tenant.name}</h1>
                    <span style={{
                        padding: '4px 10px',
                        borderRadius: '20px',
                        fontSize: '11px',
                        fontWeight: 600,
                        background: tenant.status === 'ACTIVE' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                        color: tenant.status === 'ACTIVE' ? 'var(--success)' : 'var(--danger)',
                        textTransform: 'uppercase'
                    }}>
                        {tenant.status}
                    </span>
                </div>
                <p style={{ color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Hash size={16} /> ID: {tenant.id}
                </p>
            </header>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '24px' }}>
                {/* Left Column - Details */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <div className="glass-card" style={{ padding: '24px' }}>
                        <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '20px' }}>Organization Profile</h3>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div style={{ display: 'flex', gap: '12px' }}>
                                <div style={{ color: 'var(--primary)', padding: '8px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', height: 'fit-content' }}>
                                    <Phone size={18} />
                                </div>
                                <div>
                                    <div style={{ fontSize: '12px', color: 'var(--muted)', marginBottom: '4px' }}>Phone Number</div>
                                    <div style={{ fontSize: '15px', fontWeight: 500 }}>{tenant.phone || 'Not provided'}</div>
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <div style={{ color: 'var(--success)', padding: '8px', background: 'rgba(34, 197, 94, 0.1)', borderRadius: '8px', height: 'fit-content' }}>
                                    <MapPin size={18} />
                                </div>
                                <div>
                                    <div style={{ fontSize: '12px', color: 'var(--muted)', marginBottom: '4px' }}>Address</div>
                                    <div style={{ fontSize: '15px', fontWeight: 500 }}>{tenant.address || 'Not provided'}</div>
                                    {tenant.address && (
                                        <a href={mapLink} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '13px', color: 'var(--primary)', textDecoration: 'none', marginTop: '8px' }}>
                                            <Map size={14} /> View on Google Maps
                                        </a>
                                    )}
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <div style={{ color: 'var(--accent)', padding: '8px', background: 'rgba(168, 85, 247, 0.1)', borderRadius: '8px', height: 'fit-content' }}>
                                    <Calendar size={18} />
                                </div>
                                <div>
                                    <div style={{ fontSize: '12px', color: 'var(--muted)', marginBottom: '4px' }}>Joined Date</div>
                                    <div style={{ fontSize: '15px', fontWeight: 500 }}>{new Date(tenant.createdAt).toLocaleDateString()}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="glass-card" style={{ padding: '24px' }}>
                        <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '20px' }}>Linked Devices</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {tenant.waSessions.length === 0 ? (
                                <p style={{ color: 'var(--muted)', fontSize: '14px' }}>No active WhatsApp devices.</p>
                            ) : (
                                tenant.waSessions.map((device: any) => (
                                    <div key={device.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <Smartphone size={16} color="var(--primary)" />
                                            <div>
                                                <div style={{ fontSize: '14px', fontWeight: 500 }}>{device.deviceName}</div>
                                                <div style={{ fontSize: '12px', color: 'var(--muted)' }}>{device.phone || 'No Number'}</div>
                                            </div>
                                        </div>
                                        <span style={{ fontSize: '11px', color: device.status === 'CONNECTED' ? 'var(--success)' : 'var(--danger)' }}>{device.status}</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Column - Message History */}
                <div className="glass-card" style={{ padding: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                        <h3 style={{ fontSize: '18px', fontWeight: 600 }}>Recent Messaging History (Outbound)</h3>
                        <div style={{ background: 'rgba(59, 130, 246, 0.1)', color: 'var(--primary)', padding: '6px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 600 }}>
                            Last 10 messages
                        </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {tenant.messages.length === 0 ? (
                            <p style={{ color: 'var(--muted)', fontSize: '14px', textAlign: 'center', padding: '32px' }}>No message history available for this tenant.</p>
                        ) : (
                            tenant.messages.map((msg: any) => (
                                <div key={msg.id} style={{ display: 'flex', gap: '16px', padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        <MessageCircle size={18} color="var(--primary)" />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                            <span style={{ fontSize: '14px', fontWeight: 600 }}>{msg.targetNumber}</span>
                                            <span style={{ fontSize: '12px', color: 'var(--muted)' }}>
                                                {new Date(msg.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                                            </span>
                                        </div>
                                        <p style={{ fontSize: '14px', color: 'var(--foreground)', marginBottom: '8px', lineHeight: 1.5 }}>
                                            {msg.content || 'Media/Template Message'}
                                        </p>
                                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                            <span style={{
                                                fontSize: '11px',
                                                padding: '2px 8px',
                                                borderRadius: '12px',
                                                background: msg.status === 'SENT' || msg.status === 'DELIVERED' || msg.status === 'READ' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(234, 179, 8, 0.1)',
                                                color: msg.status === 'SENT' || msg.status === 'DELIVERED' || msg.status === 'READ' ? 'var(--success)' : 'var(--warning)',
                                            }}>
                                                {msg.status}
                                            </span>
                                            <span style={{ fontSize: '11px', color: 'var(--muted)' }}>Cost: {msg.cost}</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
