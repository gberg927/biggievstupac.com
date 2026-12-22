import { test, expect } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'

test('production assets with isolated synthetic votes', async ({page, request}) => {
  const folder = 'test-results/parity/'
  mkdirSync(folder, {recursive:true})
  const metadata = {}
  for (const path of ['/', '/pick/tupac/', '/pick/biggie/']) {
    await page.goto(path)
    Object.assign(metadata, { [path]: await page.evaluate(() => ({
      title: document.title,
      canonical: document.querySelector('link[rel=canonical]')?.getAttribute('href'),
      tags: Array.from(document.querySelectorAll('meta[property],meta[name]'), el => el.outerHTML),
    })) })
  }
  writeFileSync(folder + 'metadata.json', JSON.stringify(metadata, null, 2) + '\n')
  for (const path of ['/admin','/admin/','/api/admin']) {
    const response = await request.get(path)
    expect(response.status()).toBe(403)
    expect(await response.text()).toBe('')
  }
  await page.goto('/')
  const choice = page.getByRole('button', {name:'Vote for Biggie'})
  await expect(choice).toBeEnabled()
  expect(await (await request.get('/api/total')).json()).toEqual({total:65})
  async function capture(state: string) {
    for (const [width,height] of [[375,812],[1440,900]]) {
      await page.setViewportSize({width,height})
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({path: folder + state + '-' + width + '.png', animations:'disabled', fullPage:true})
    }
  }
  await capture('ballot')
  await choice.click()
  const confirm = page.getByRole('button',{name:'Confirm vote'})
  await expect(confirm).toBeVisible()
  await capture('pick')
  await confirm.click()
  const stats = page.getByRole('button',{name:/Explore stats/})
  await expect(stats).toBeVisible()
  await expect(page.locator('.score strong')).toHaveText(['40.9%', '59.1%'])
  await capture('results')
  await stats.click()
  await expect(page.getByText(/Most active countries/)).toBeVisible()
  await expect(page.locator('.recharts-line-curve').first()).toBeVisible()
  await capture('stats')
})
