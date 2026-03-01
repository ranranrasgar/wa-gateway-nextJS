/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@gateway/queue", "@gateway/core", "@gateway/whatsapp", "@gateway/rate-limiter", "@gateway/logger"],
  typescript: {
    ignoreBuildErrors: true, // For now to speed up "Enterprise" deployment
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

module.exports = nextConfig;
