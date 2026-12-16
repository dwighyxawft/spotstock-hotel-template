/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: { unoptimized: true },
  experimental: { cpus: 1, serverActions: true },
  typescript: { ignoreBuildErrors: true },
};

module.exports = nextConfig;
