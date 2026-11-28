/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  reactStrictMode: true,
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '**' }]
  },
  async rewrites() {
    return [
      {
        source: '/card/:scoreId.png',
        destination: '/card/:scoreId'
      }
    ];
  }
};

export default nextConfig;
