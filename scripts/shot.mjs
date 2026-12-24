import { chromium } from 'playwright-core'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const url = process.argv[2] || 'http://localhost:5173/#/venue/gaddafi-stadium?event=gad-psl-08'
const out = process.argv[3] || '.shots/shot.png'
const width = Number(process.argv[4] || 1440)
const height = Number(process.argv[5] || 900)
const delay = Number(process.argv[6] || 2600)

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox'],
})
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
await page.goto(url, { waitUntil: 'networkidle' })
await page.waitForTimeout(delay)
if (process.env.SCROLL_TOP) await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: out, timeout: 120000 })
console.log(JSON.stringify({ out, errors, canvas: await page.evaluate(() => {
  const c = document.querySelector('canvas')
  if (!c) return null
  const r = c.getBoundingClientRect()
  return { w: Math.round(r.width), h: Math.round(r.height), bw: c.width, bh: c.height }
}) }))
await browser.close()
