import { expect, test } from '@playwright/test'

test('conflicting votes, retries, invalid cookies', async ({ request, baseURL }) => {
  const headers = { Origin: baseURL! }
  const post = (artist: string, token = 'preview') => request.post('/api/vote', { headers, data: { artist, token } })
  expect((await post('biggie')).status()).toBe(403)
  expect((await request.get("/api/results")).status()).toBe(403)
  const session = await request.get('/api/vote')
  expect((await request.get("/api/results")).status()).toBe(403)
  expect(session.headers()['set-cookie']).toBeUndefined()
  const prepare = '/api/vote/session'
  expect((await request.post(prepare, {headers:{Origin:'https://other.example'}})).status()).toBe(403)
  const started = await request.post(prepare, {headers})
  expect(started.headers()['set-cookie']).toContain('HttpOnly')
  expect(started.headers()['set-cookie']).toContain('Max-Age=31536000')
  expect((await request.post(prepare, {headers})).headers()['set-cookie']).toBeUndefined()
  expect(session.headers()['cache-control']).toContain('private, no-store')
  expect(await session.json()).toEqual({artist:null,siteKey:null,metrics:false})
  const publicTotal = await (await request.get('/api/total')).json()
  expect(publicTotal).toEqual({total:expect.any(Number)})
  const data = { artist: 'biggie', token: 'preview' }
  expect((await request.post('/api/vote', { headers: { Origin: 'https://other.example' }, data })).status()).toBe(403)
  expect((await request.post('/api/vote', { headers, data: 'text' })).status()).toBe(415)
  expect((await request.post('/api/results', {headers})).status()).toBe(405)
  expect((await request.post('/api/stats', {headers})).status()).toBe(405)
  expect((await post('biggie', 'bad')).status()).toBe(403)
  expect((await post('other')).status()).toBe(400)
  const total = async () => (await (await request.get('/api/total')).json()).total
  const before = await total()
  const results = await Promise.all(['biggie','tupac'].map(async a => (await (await post(a)).json()).artist))
  expect(['biggie','tupac']).toContain(results[0])
  expect(results[1]).toBe(results[0])
  expect((await (await post('biggie')).json()).artist).toBe(results[0])
  expect(await total()).toBe(before + 1)
  const tally = await request.get("/api/results")
  expect(tally.headers()["cache-control"]).toContain("no-store")
  const counts = await tally.json()
  expect(counts.tupac + counts.biggie).toBe(before + 1)
  const bad = await request.post('/api/vote', { headers: { ...headers, Cookie: 'voter=invalid' },
    data: { artist: 'biggie', token: 'preview' } })
  expect(bad.status()).toBe(403)
})

test('two tabs confirming their first pick share one vote', async ({page, context}) => {
  const second = await context.newPage()
  const total = async () => (await (await context.request.get('/api/total')).json()).total
  const before = await total()
  await Promise.all([page,second].map(async (tab,i) => {
    await tab.goto('/')
    await tab.getByRole('button',{name:i ? 'Vote for Biggie' : 'Vote for Tupac'}).click()
  }))
  await Promise.all([page,second].map(tab => tab.getByRole('button',{name:'Confirm vote'}).click()))
  for (const tab of [page,second]) await expect(tab.getByRole('status')).toContainText('Vote recorded for')
  expect(await page.getByRole('status').textContent()).toBe(await second.getByRole('status').textContent())
  expect(await total()).toBe(before+1)
})
