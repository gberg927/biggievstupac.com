import { expect, test } from '@playwright/test'

test('prerendered page, Worker and local D1', async ({ page, request }) => {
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
    await choice.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByText('You picked ' + name + '.')).toBeVisible()
    const back = page.getByRole('button', { name: 'Go back' })
    await expect(back).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(choice).toBeFocused()
    await choice.click()
    await back.click()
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
    await page.reload()
    await expect(page.getByRole('status')).toContainText('Vote recorded for ' + name)
    await expect(choice).toBeDisabled()
  })
}
