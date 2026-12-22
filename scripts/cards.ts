import { mkdirSync, writeFileSync } from 'node:fs'
import { site } from '../src/share'
import sharp from 'sharp'
import opentype from 'opentype.js'

const font = opentype.loadSync('node_modules/@fontsource/anton/files/anton-latin-400-normal.woff')
const paper = '#faf5e9'
const ink = '#111110'
const red = '#c9282d'
const blue = '#2455c4'

// Fit the actual glyph outlines, independent of fonts installed on the build host.
function line(text: string, x: number, y: number, width: number, height: number, color = paper) {
  const path = font.getPath(text, 0, 0, 160)
  const { x1, y1, x2, y2 } = path.getBoundingBox()
  const scale = Math.min(width / (x2 - x1), height / (y2 - y1))
  return `<path fill="${color}" transform="translate(${x} ${y}) scale(${scale}) translate(${-(x1+x2)/2} ${-(y1+y2)/2})" d="${path.toPathData(2)}"/>`
}

function mark(x: number, y: number, size: number) {
  return `<g transform="translate(${x} ${y}) scale(${size/200}) rotate(-9)">
    <path fill="${paper}" d="M-95 -87 L102 -94 92 89 -102 96Z"/>
    ${line('VS',0,0,158,143,ink)}</g>`
}

function svg(width: number, height: number, content: string) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${content}</svg>`)
}

export async function renderArtwork() {
  const icon = svg(512,512,`<rect width="512" height="512" fill="${blue}"/>
    <path d="M0 0H310L202 512H0Z" fill="${red}"/>${mark(256,256,374)}`)
  for (const size of [32,180,192,512]) {
    await sharp(icon).resize(size).png().toFile('public/vs-' + size + '.png')
  }
  for (const pick of ['neutral','biggie','tupac']) {
    const headline = pick === 'neutral' ? 'TWO LEGENDS. ONE VOTE.' : 'I PICKED ' + pick.toUpperCase() + '.'
    const background = pick === 'neutral' ? `<rect width="1200" height="630" fill="${blue}"/>
      <path fill="${red}" d="M0 0H670L530 630H0Z"/>` :
      `<rect width="1200" height="630" fill="${pick === 'tupac' ? red : blue}"/>`
    const art = svg(1200,630, `${background}
      <path fill="${ink}" d="M0 172L1200 140V488L0 520Z"/>
      ${line('TUPAC',323,88,320,70)}${line('BIGGIE',877,88,320,70)}
      ${mark(600,87,111)}
      ${line(headline,600,232,990,60)}
      ${line('WHO YOU GOT?',600,377,1060,176)}
      ${line('BIGGIEVSTUPAC.COM',600,562,550,46)}`)
    await sharp(art).png().toFile('public/share-' + pick + '.png')
  }
}

mkdirSync('public', { recursive: true })
await renderArtwork()
writeFileSync('public/robots.txt', 'User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ' + site + '/sitemap.xml\n')
writeFileSync('public/sitemap.xml', `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site}/</loc></url></urlset>`)
