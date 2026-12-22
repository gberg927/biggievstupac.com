// The Worker serves the static export until the API moves to Route Handlers.
export default {
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: false,
  ...(process.env.NODE_ENV === 'development' ? {
    async rewrites() {
      return [{ source: '/api/:path*', destination: 'http://127.0.0.1:8787/api/:path*' }]
    },
  } : {
    output: 'export',
    distDir: 'dist',
    trailingSlash: true,
  }),
}
