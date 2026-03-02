/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@gateway/queue", "@gateway/core", "@gateway/whatsapp", "@gateway/rate-limiter", "@gateway/logger"],
  serverExternalPackages: [
    'bull',
    'ioredis',
    '@whiskeysockets/baileys',
    'redlock',
    'pino',
    'pino-pretty'
  ],
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

module.exports = nextConfig;
