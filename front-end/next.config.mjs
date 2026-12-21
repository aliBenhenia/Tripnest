// When the site runs on its own (Docker, local), it passes API and picture requests to the
// backend itself. On Vercel both live on one address and vercel.json does this.
const backend = process.env.BACKEND_URL

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { unoptimized: true },
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error'] } : false,
  },
  poweredByHeader: false,
  async rewrites() {
    if (!backend) return []
    return [
      { source: '/api/:path*', destination: `${backend}/api/:path*` },
      { source: '/uploads/:path*', destination: `${backend}/uploads/:path*` },
    ]
  },
}

export default nextConfig
