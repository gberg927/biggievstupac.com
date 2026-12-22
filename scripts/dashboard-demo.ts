import { createServer } from 'node:http'
import { dashboard } from '../src/dashboard'

const html = dashboard({
  generated: new Date().toISOString(), total: 8420, recent: 742, hour: 53,
  countries: [{ label: 'US', total: 4850 }, { label: 'CA', total: 965 }, { label: 'GB', total: 840 }],
  sources: [{ label: 'Direct or unknown', total: 406 }, { label: 'reddit.com', total: 183 }, { label: 'instagram.com', total: 102 }],
  events: { ballot: 1100, return: 275, confirmed: 742, results: 1017, explore: 489, share: 121, limited: 7, challenge_failed: 19, repeat: 4 },
}, true)

createServer((req, res) => {
  if (req.method !== 'GET' || req.url !== '/') return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(html)
}).listen(8795, '127.0.0.1', () => console.log('Sample dashboard http://127.0.0.1:8795'))
