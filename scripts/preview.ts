import { cpSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'

// Only local Wrangler previews may use the unlicensed legacy portraits.
cpSync('dist', '.preview', { recursive: true })
for (const name of ['biggie', 'tupac']) copyFileSync('img/' + name + '.jpg', '.preview/' + name + '.jpg')
for (const path of ['', 'pick/tupac/', 'pick/biggie/']) {
  const file = '.preview/' + path + 'index.html'
  writeFileSync(file, readFileSync(file, 'utf8').replace('</head>',
    '<style>:root{--biggie:url(/biggie.jpg);--tupac:url(/tupac.jpg)}</style></head>'))
}
