import { expect, test } from '@playwright/test'

test('prerendered page, Next.js and local PostgreSQL', async ({ page, request }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  const response = await page.goto('/')
  expect(await response!.text()).toContain('WHO YOU GOT?')
  await expect(page.getByRole('heading')).toHaveText('WHO YOU GOT?')
  expect(await (await request.get('/api/health')).json()).toEqual({ ok: true })
  expect((await request.get('/index.php')).status()).toBe(404)
  expect(errors).toEqual([])
})

for (const [name, width, height] of [['Tupac', 320, 568], ['Biggie', 1366, 768]] as const) {
  test(name + ' selection and cancellation', async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await expect(page.locator('footer')).toContainText(/votes? cast/)
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: 'test-results/' + name + '.jpg' })
    for (const button of await page.getByRole('button').all()) {
      const box = await button.boundingBox()
      expect(box!.y + box!.height).toBeLessThanOrEqual(height)
    }
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width)
    const choice = page.getByRole('button', { name: 'Vote for ' + name })
    const voterCookies = async () => (await page.context().cookies()).filter(c => c.name === 'voter')
    expect(await voterCookies()).toEqual([])
    await choice.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByText('You picked ' + name + '.')).toBeVisible()
    const back = page.getByRole('button', { name: 'Go back' })
    await expect(back).toBeFocused()
    await expect(page.locator('#cookie-notice')).toContainText('365 days')
    expect(await voterCookies()).toEqual([])
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0,0])
    await page.keyboard.press('Escape')
    await expect(choice).toBeFocused()
    await choice.click()
    await back.click()
    expect(await voterCookies()).toEqual([])
    await expect(choice).toBeFocused()
    await choice.click()
    if (name === 'Biggie') {
      await page.route('**/api/vote', async route => {
        if (route.request().method() === 'GET') return route.continue()
        await route.fetch()
        await route.abort()
      })
    }
    await page.getByRole('button', { name: 'Confirm vote' }).click()
    await expect(page.getByRole('status')).toContainText('Vote recorded for ' + name)
    expect(await voterCookies()).toHaveLength(1)
    await page.reload()
    await expect(page.getByRole('status')).toContainText('Vote recorded for ' + name)
    await expect(choice).toHaveCount(0)
    await expect(page.locator(".score strong")).toHaveCount(2)
    await page.screenshot({ path: "test-results/results-" + name + ".jpg" })
  })
}

test('reduced motion, paused polling, stale results and recovery', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install()
  let calls = 0
  await page.route('**/api/results', route => {
    calls++
    if (calls === 2) return route.fulfill({ status: 503 })
    return route.fulfill({ json: { tupac: 1, biggie: calls === 1 ? 0 : 1 } })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Vote for Tupac' }).click()
  await page.getByRole('button', { name: 'Confirm vote' }).click()
  const percent = page.locator('.score strong').first()
  await expect(percent).toHaveText('100.0%')
  expect(await percent.evaluate(el => el.textContent)).toBe('100.0%')
  const visibility = (hidden: boolean) => page.evaluate(value => {
    Object.defineProperty(document, 'hidden', { configurable: true, value })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)
  await visibility(true)
  await page.clock.fastForward(60000)
  expect(calls).toBe(1)
  await visibility(false)
  await expect(page.getByRole('main').getByRole('alert')).toContainText('last known')
  await expect(percent).toHaveText('100.0%')
  await page.clock.fastForward(21000)
  await expect(percent).toHaveText('50.0%')
  await expect(page.getByText('Dead even')).toBeVisible()
  await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0)
})
