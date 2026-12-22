import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { renderToString } from 'react-dom/server'
import { App } from '../src/App'
import { cards, site } from '../src/share'
import { renderArtwork } from './cards'

const html = readFileSync('dist/index.html', 'utf8')
const root = '<div id="root"></div>'
if (!html.includes(root)) throw new Error('Missing prerender target')
const body = html.replace(root, () => '<div id="root">' + renderToString(<App />) + '</div>')
const description = 'Choose Tupac Shakur or The Notorious B.I.G. in a worldwide fan poll. Vote to explore results by location and over time.'
await renderArtwork()
for (const [key, card] of Object.entries(cards)) {
  const dir = 'dist' + card.path
  mkdirSync(dir, { recursive: true })
  const image = site + '/share-' + key + '.png'
  const meta = `
  <link rel="canonical" href="${site}/">
  <link rel="icon" href="/vs-32.png" sizes="32x32">
  <link rel="apple-touch-icon" href="/vs-180.png">
  <link rel="icon" href="/vs-192.png" sizes="192x192">
  <link rel="icon" href="/vs-512.png" sizes="512x512">
  <meta name="theme-color" content="#10100f">
  <meta name="description" content="${description}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${site}${card.path}">
  <meta property="og:title" content="${card.text}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:alt" content="${card.text}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${card.text}">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${card.text}">`
  writeFileSync(dir + 'index.html', body.replace('</head>', meta + '\n</head>'))
}
writeFileSync('dist/robots.txt', 'User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ' + site + '/sitemap.xml\n')
writeFileSync('dist/sitemap.xml', `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site}/</loc></url></urlset>`)
