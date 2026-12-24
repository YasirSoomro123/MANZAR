import { chromium } from 'playwright-core'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = 'http://localhost:5173'
const VENUE = `${BASE}/#/venue/gaddafi-stadium?event=gad-psl-08`

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-gpu-sandbox',
  ],
})

const logs = []

async function pageWith(viewport) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 })
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`)
  })
  page.on('pageerror', (err) => logs.push(`[pageerror] ${err.message}`))
  page.setDefaultTimeout(120000)
  return page
}

async function measure(page) {
  return page.evaluate(() => {
    const rect = (sel) => {
      const el = document.querySelector(sel)
      if (!el) return null
      const r = el.getBoundingClientRect()
      return {
        x: Math.round(r.x),
        y: Math.round(r.y),
        w: Math.round(r.width),
        h: Math.round(r.height),
      }
    }
    const canvas = document.querySelector('canvas')
    const r = canvas?.getBoundingClientRect()
    return {
      iw: innerWidth,
      ih: innerHeight,
      docW: document.documentElement.scrollWidth,
      docH: document.documentElement.scrollHeight,
      header: rect('header'),
      canvasWrap: rect('.canvas-wrap'),
      canvas: r ? { w: Math.round(r.width), h: Math.round(r.height), bw: canvas.width, bh: canvas.height } : null,
      aside: rect('aside'),
      bodyOverflowX: document.documentElement.scrollWidth > innerWidth,
      building: document.body.innerText.includes('Building the bowl'),
      selectedText: (document.body.innerText.match(/Your seats/) || []).length,
    }
  })
}

// Desktop venue
{
  const page = await pageWith({ width: 1440, height: 900 })
  await page.goto(VENUE, { waitUntil: 'networkidle' })
  await page.waitForFunction(() => !document.body.innerText.includes('Building the bowl'), { timeout: 15000 })
  await page.waitForTimeout(2200)
  console.log('DESKTOP', JSON.stringify(await measure(page)))
  await page.screenshot({ path: '.shots/d-v.png' })

  await page.getByRole('button', { name: /Pavilion \(West\)/ }).click()
  await page.waitForTimeout(1400)
  await page.screenshot({ path: '.shots/d-section.png' })

  await page.getByRole('button', { name: 'Whole stand' }).click()
  await page.waitForTimeout(1400)
  await page.screenshot({ path: '.shots/d-stand.png' })

  await page.getByRole('button', { name: /Pavilion \(West\)/ }).click()
  await page.getByRole('button', { name: 'Look from a seat' }).click()
  await page.waitForTimeout(2200)
  console.log('EYE', await page.evaluate(() => ({ eye: /eye-level · demo/i.test(document.body.innerText), seat: document.body.innerText.match(/Row \d+\s*Seat \d+/)?.[0] || null })))
  await page.screenshot({ path: '.shots/d-eye.png' })

  await page.getByRole('button', { name: 'Select this seat' }).click()
  await page.waitForTimeout(600)
  await page.screenshot({ path: '.shots/d-eye-selected.png' })

  await page.getByRole('button', { name: /Done/ }).click()
  await page.waitForTimeout(1600)
  console.log('SELECTED', await page.evaluate(() => ({ seats: /your seats/i.test(document.body.innerText), cont: !!Array.from(document.querySelectorAll('button')).find(b => b.textContent.toLowerCase().includes('continue')) })))
  await page.screenshot({ path: '.shots/d-selected.png' })

  await page.getByRole('button', { name: /Continue to checkout/ }).click()
  await page.waitForTimeout(700)
  await page.screenshot({ path: '.shots/d-modal.png' })
  console.log('MODAL', await page.evaluate(() => document.body.innerText.includes('Your seats are picked.')))
  await page.keyboard.press('Escape')
  await page.close()
}

// Mobile venue
{
  const page = await pageWith({ width: 390, height: 844 })
  await page.goto(VENUE, { waitUntil: 'networkidle' })
  await page.waitForFunction(() => !document.body.innerText.includes('Building the bowl'), { timeout: 15000 })
  await page.waitForTimeout(1800)
  console.log('MOBILE', JSON.stringify(await measure(page)))
  await page.screenshot({ path: '.shots/m-v.png' })
  await page.getByRole('button', { name: /Pavilion \(West\)/ }).click()
  await page.waitForTimeout(900)
  await page.getByRole('button', { name: 'Look from a seat' }).click()
  await page.waitForTimeout(2000)
  await page.screenshot({ path: '.shots/m-eye.png' })
  await page.getByRole('button', { name: 'Select this seat' }).click()
  await page.waitForTimeout(500)
  await page.getByRole('button', { name: /Done/ }).click()
  await page.waitForTimeout(2600)
  console.log('MOBILE AFTER', JSON.stringify(await measure(page)))
  await page.screenshot({ path: '.shots/m-selected.png', fullPage: false })
  await page.close()
}

// Home
{
  const page = await pageWith({ width: 1440, height: 900 })
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1200)
  console.log('HOME', JSON.stringify(await measure(page)))
  await page.screenshot({ path: '.shots/d-home.png' })
  await page.getByRole('button', { name: /Find seats/ }).first().click()
  await page.waitForTimeout(900)
  await page.screenshot({ path: '.shots/d-home-find.png' })
  await page.close()
}

console.log('LOGS', logs.length ? logs.join('\n') : 'none')
await browser.close()
