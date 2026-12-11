/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: { unoptimized: true },
  experimental: { cpus: 1 },
  typescript: { ignoreBuildErrors: true },
};

module.exports = nextConfig;
