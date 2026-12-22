import { test, expect } from '@playwright/test'

test('preview denies both admin routes even with an asserted email', async ({request}) => {
  for (const path of ['/admin','/admin/','/api/admin']) {
    const response = await request.get(path,{headers:{'Cf-Access-Authenticated-User-Email':'owner@example.test'}})
    expect(response.status()).toBe(403)
    expect(await response.text()).toBe('')
  }
})

test('non-voter, recovery, repeat actions, blocked metrics and returning sessions', async ({page}) => {
  const events: string[] = []
  const leaks: string[] = []
  await page.addInitScript(() => Object.defineProperty(navigator,'share',{value:undefined}))
  await page.route('**/api/engagement', async route => {
    const req = route.request()
    const headers = await req.allHeaders()
    if (headers.cookie || headers.referer) leaks.push(req.url())
    events.push(req.postData()!)
    await route.abort()
  })
  await page.route('**/api/vote',async route => {
    const response = await route.fetch()
    if (route.request().method() === 'POST') return route.abort()
    await route.fulfill({ response, json:{ ...await response.json(), metrics:true } })
  })
  await page.goto('/')
  await expect.poll(() => events.slice()).toEqual(['ballot'])
  await page.reload()
  await page.getByRole('button',{name:'Vote for Tupac'}).click()
  await page.getByText('Confirm vote').click()
  for (let i=0; i<2; i++) {
    await page.getByText(/Share my pick/).click()
    await page.getByText('Close sharing').click()
    await page.getByText(/Explore stats/).click()
    await expect(page.locator('.stats')).toBeVisible()
    await page.getByText(/Hide stats/).click()
  }
  await expect.poll(() => events.slice().sort()).toEqual(['ballot','ballot','confirmed','explore','results','share'])
  await page.reload()
  await expect.poll(() => events.slice(-2).sort()).toEqual(['results','return'])
  expect(leaks).toEqual([])
})
