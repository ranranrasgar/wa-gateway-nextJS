const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Seeding initial plans for WA Blast...');

    const plans = [
        {
            name: 'Starter',
            slug: 'starter',
            price: 50000,
            quotaPerDay: 1500,
            maxDevices: 1,
            durationDays: 30,
            description: 'Cocok untuk bisnis pemula, notifikasi billing, dan OTP.',
            features: [
                '1 Nomor WhatsApp',
                '1.500 Pesan / Hari',
                'Kirim Pesan Teks & Gambar',
                'REST API & Webhook',
                'Dukungan Teknis'
            ]
        },
        {
            name: 'Pro',
            slug: 'pro',
            price: 100000,
            quotaPerDay: 5000,
            maxDevices: 2,
            durationDays: 30,
            description: 'Untuk bisnis berkembang dengan volume pesan lebih tinggi.',
            features: [
                '2 Nomor WhatsApp (Multi-device)',
                '5.000 Pesan / Hari',
                'Kirim Pesan Teks, Gambar & Dokumen PDF',
                'Fitur Campaign / Auto-Blast',
                'Prioritas Jalur Antrian Cepat',
                'REST API & Webhook Realtime'
            ]
        },
        {
            name: 'Enterprise',
            slug: 'enterprise',
            price: 250000,
            quotaPerDay: 20000,
            maxDevices: 5,
            durationDays: 30,
            description: 'Untuk ISP skala besar, instansi, atau aplikasi multi-cabang.',
            features: [
                '5 Nomor WhatsApp',
                '20.000 Pesan / Hari',
                'Kirim Semua Tipe Media',
                'Full Speed & Anti-Delay Queue',
                'Prioritas Support 24/7'
            ]
        }
    ];

    for (const p of plans) {
        await prisma.plan.upsert({
            where: { slug: p.slug },
            update: {
                name: p.name,
                price: p.price,
                quotaPerDay: p.quotaPerDay,
                maxDevices: p.maxDevices,
                durationDays: p.durationDays,
                description: p.description,
                features: p.features,
                isActive: true
            },
            create: p
        });
        console.log(`✓ Plan ${p.name} ready (Rp ${p.price.toLocaleString('id-ID')})`);
    }

    console.log('✅ Seeding completed.');
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());

