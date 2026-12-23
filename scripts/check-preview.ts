// Probe each deployment URL and alias without cookies, redirects or bypass headers.
const [mode, ...aliases] = process.argv.slice(2)
if (!['probe','app'].includes(mode) || !aliases.length) throw Error('Expected probe|app and preview hostnames')
const paths = mode === 'probe'
  ? ['/', '/test.js', '/test.css', '/test.png', '/api/health']
  : ['/', '/pick/tupac/', '/pick/biggie/', '/robots.txt', '/share-biggie.png', '/vs-32.png',
    '/admin', '/admin/', '/api/admin', '/api/health', '/api/total', '/api/vote', '/api/stats', '/api/results']
for (const host of aliases) {
  if (!/^[a-z0-9-]+\.vercel\.app$/.test(host)) throw Error('Expected a Vercel preview hostname')
  for (const path of paths) {
    const response = await fetch('https://' + host + path, {
      redirect:'manual', signal: AbortSignal.timeout(10000),
    })
    const location = response.headers.get('location')
    const login = location && new URL(location, response.url)
    if (response.status !== 302 || !login || login.origin !== 'https://vercel.com' ||
        login.pathname !== '/sso-api') throw Error(host + path + ' unexpected response ' + response.status)
    await response.body?.cancel()
  }
  console.log(host, paths.length, 'anonymous requests redirected to Vercel authentication')
}
export {}
