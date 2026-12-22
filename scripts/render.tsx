import { readFileSync, writeFileSync } from 'node:fs'
import { renderToString } from 'react-dom/server'
import { App } from '../src/App'

const file = 'dist/index.html'
const html = readFileSync(file, 'utf8')
const root = '<div id="root"></div>'
if (!html.includes(root)) throw new Error('Missing prerender target')
writeFileSync(file, html.replace(root, '<div id="root">' + renderToString(<App />) + '</div>'))
