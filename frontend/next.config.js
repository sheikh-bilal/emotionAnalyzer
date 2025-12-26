/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // CORS proxy for API calls to backend
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:8000/:path*',
      },
    ];
  },
};

module.exports = nextConfig;
