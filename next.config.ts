import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactStrictMode: false,
  devIndicators: false,
  // The card playground used to live at /card; keep old README links working.
  async redirects() {
    return [{ source: '/card', destination: '/', permanent: true }]
  },
}

export default nextConfig
