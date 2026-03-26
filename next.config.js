/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['lgtv2', 'node-ssdp', 'ws'],
  },
};

module.exports = nextConfig;
