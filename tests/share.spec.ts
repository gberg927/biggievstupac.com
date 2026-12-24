import { expect, test } from '@playwright/test'
import { cards, site } from '../src/share'
import sharp from 'sharp'

for (const [key, card] of Object.entries(cards)) {
  test(key + ' card and public ballot', async ({page, request}) => {
    const errors: string[] = []
    if (key === 'neutral') await page.setViewportSize({width:320,height:568})
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text())
    })
    const response = await page.goto(card.path)
    const html = await response!.text()
    expect(html).not.toContain('The Rivalry')
    expect(html).toContain('rel="canonical" href="' + site + '/"')
    expect(html).toContain('property="og:title" content="' + card.text + '"')
    expect(html).not.toContain('Methodology')
    expect(html).not.toContain('Vote recorded for')
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', card.text)
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', site + card.path)
    const image = '/share-' + key + '.png'
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', site + image)
    const png = await request.get(image)
    expect(await sharp(await png.body()).metadata()).toMatchObject({width:1200,height:630,format:'png'})
    await expect(page.getByRole('button', {name:'Vote for Tupac'})).toBeEnabled()
    await expect(page.getByRole('button', {name:'Vote for Biggie'})).toBeEnabled()
    await expect(page.getByText('Confirm vote')).toHaveCount(0)
    await expect(page.locator('.results')).toHaveCount(0)
    expect(errors).toEqual([])
    const info = page.getByRole('contentinfo')
    await expect(info).toHaveText('Unofficial fan project · Privacy')
    expect(await info.evaluate(el => el.getBoundingClientRect().height)).toBeLessThan(80)
    await info.getByRole('link', {name:'Privacy'}).click()
    await expect(page.getByRole('heading', {name:'Privacy'})).toBeVisible()
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(page.viewportSize()!.width)
    await expect(page.getByText(/365 days/)).toBeVisible()
    await page.getByText('Back to the poll').click()
    await expect(page.getByRole('button', {name:'Vote for Tupac'})).toBeEnabled()
  })
}

for (const mode of ['native','clipboard','manual']) {
  test('share through ' + mode, async ({page,baseURL}) => {
    await page.addInitScript(mode => {
      Object.defineProperty(navigator, 'share', { value: mode === 'native' ?
        async (data: ShareData) => sessionStorage.setItem('share',JSON.stringify(data)) : undefined })
      Object.defineProperty(navigator, 'clipboard', { value: mode === 'manual' ? undefined : {
        writeText: async (text: string) => sessionStorage.setItem('copied',text),
      }})
    },mode)
    const artist = mode === 'native' ? 'biggie' : 'tupac'
    await page.route('**/api/vote', route => route.fulfill({json:{artist,siteKey:null}}))
    await page.route('**/api/results', route => route.fulfill({json:{tupac:7,biggie:11}}))
    await page.goto('/')
    await page.getByRole('button',{name:/Share my pick/}).click()
    const url = baseURL + cards[artist].path
    if (mode === 'native') {
      expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem('share')!))).toEqual({url,text:cards[artist].text})
      return
    }
    await page.getByText('Copy link').click()
    await expect(page.getByLabel('Share link')).toHaveValue(url)
    for (const name of ['X','WhatsApp','Facebook']) {
      await expect(page.getByRole('link',{name,exact:true})).toHaveAttribute('href', new RegExp(encodeURIComponent(url)))
    }
    if (mode === 'manual') await expect(page.getByText('Select and copy the link below.')).toBeVisible()
    else expect(await page.evaluate(() => sessionStorage.getItem('copied'))).toBe(url)
  })
}
