import { expect, test } from '@playwright/test'
import type { Stats } from '../src/stats'

test('only voters can explore statistics and small groups stay private', async ({ page }) => {
  await page.setViewportSize({width: 375, height: 812})
  const request = page.context().request
  expect((await request.get('/api/stats')).status()).toBe(403)
  const scripts: Promise<string>[] = []
  page.on('response', response => {
    if (response.request().resourceType() === 'script') scripts.push(response.text())
  })
  await page.goto('/')
  const choice = page.getByRole('button', { name: 'Vote for Biggie' })
  await expect(choice).toBeEnabled()
  expect((await request.get('/api/stats')).status()).toBe(403)
  await choice.click()
  await page.getByRole('button', { name: 'Confirm vote' }).click()
  const explore = page.getByRole('button', { name: /Explore stats/ })
  await expect(explore).toBeVisible()
  const before = (await Promise.all(scripts)).join('')
  expect(before).not.toMatch(/Map license|Vote share over time/)
  await explore.click()
  await expect(page.getByText('Vote share over time')).toBeVisible()
  const after = (await Promise.all(scripts)).join('')
  expect(after).toContain('Map license')
  expect(after).toContain('Vote share over time')
  const response = await request.get('/api/stats')
  expect(response.headers()['cache-control']).toContain('no-store')
  const stats = await response.json() as Stats
  expect(stats.groups.find(g => g.location === 'CA')).toEqual({location:'CA', total:9})
  expect(stats.groups.find(g => g.location === 'FR')).toMatchObject({total:10,split:{tupac:3,biggie:7}})
  await expect(page.locator('.stats')).toBeVisible()
  await page.getByText('How it works').click()
  await expect(page.getByText(/Each browser cookie/)).toBeVisible()
  await expect(page.getByText(/The West Coast includes/)).toBeVisible()
  await page.getByText('How it works').click()
  await page.getByText(/Most active countries/).click()
  await expect(page.getByRole('row').filter({hasText:'Canada'})).toContainText('Insufficient data')
  await expect(page.getByRole('row').filter({hasText:'France'})).toContainText('30.0%')
  await page.getByRole('button', { name: 'France' }).click()
  await expect(page.locator('.stats p[aria-live]').last()).toContainText('France')
  for (const name of ['24 hours','7 days','30 days','1 year','All time']) {
    const button = page.getByRole('button', { name, exact:true })
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed','true')
  }
  await page.getByText(/Most active countries/).click()
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(375)
  await page.screenshot({path:'test-results/stats.jpg',fullPage:true})
})
