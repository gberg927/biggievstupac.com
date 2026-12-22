import { test, expect } from '@playwright/test'

// Observe existing behavior only. Never log cookie values, payloads or query strings.
test('engagement coverage in a fresh local browser', async ({ page, baseURL }) => {
  if (baseURL !== 'http://127.0.0.1:8791') throw Error('Local test Worker required')
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {value: undefined})
    Object.defineProperty(navigator, 'clipboard', {value: {writeText: async () => {}}})
  })
  const requests: string[] = []
  page.on('request', request => {
    const url = new URL(request.url())
    if (url.origin !== baseURL) requests.push('external')
    else if (request.isNavigationRequest() || ['xhr','fetch','ping'].includes(request.resourceType())) {
      requests.push(request.method() + ' ' + url.pathname)
    }
  })
  const report = (step: string) => console.log(step, new URL(page.url()).pathname, requests.splice(0))
  await page.goto('/pick/biggie/')
  await expect(page.locator('footer')).toContainText(/votes? cast/)
  report('unvoted arrival')
  await page.getByRole('button',{name:'Vote for Tupac'}).click()
  await page.getByText('Go back').click()
  report('cancel')
  await page.reload()
  await expect(page.locator('footer')).toContainText(/votes? cast/)
  report('unvoted reload')
  await page.getByRole('button',{name:'Vote for Tupac'}).click()
  await page.getByText('Confirm vote').click()
  await expect(page.locator('.score strong')).toHaveCount(2)
  report('confirmation')
  await page.getByText(/Share my pick/).click()
  await page.getByText('Copy link').click()
  await expect(page.getByText('Link copied.')).toBeVisible()
  report('share and copy')
  for (let i = 0; i < 2; i++) {
    await page.getByText(/Explore stats/).click()
    await expect(page.locator('.stats')).toBeVisible()
    await page.getByText(/Hide stats/).click()
    report('explore')
  }
  await page.reload()
  await expect(page.locator('.score strong')).toHaveCount(2)
  report('voted reload')
})
