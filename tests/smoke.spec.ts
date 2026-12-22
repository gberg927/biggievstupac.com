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
