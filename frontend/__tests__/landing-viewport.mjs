// Landing viewport check (plan 0014 §3.4, §8 item 6). Test only, never imported by the app.
//   (frontend running on :3100)  node __tests__/landing-viewport.mjs        BASE=http://localhost:3100  PUPPETEER=/path/to/puppeteer
import { createRequire } from 'node:module'
const puppeteer = createRequire(import.meta.url)(process.env.PUPPETEER || 'puppeteer')
const BASE = process.env.BASE || 'http://localhost:3100'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const SIZES = [[375, 667], [390, 844], [412, 915], [768, 1024], [1280, 720], [1366, 768], [1440, 900], [1920, 1080]]
const failures = []
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`); if (!ok) failures.push(name) }

const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true })

for (const [width, height] of SIZES) {
  const label = `${width}x${height}`
  const page = await browser.newPage()
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: width < 768, hasTouch: width < 768 })
  await page.goto(BASE + '/', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(1500)

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  check(`${label} no horizontal overflow`, overflow <= 0, `scrollWidth - innerWidth = ${overflow}`)

  if (width >= 768 && height >= 640) {
    const bottom = await page.evaluate(() => {
      const pills = [...document.querySelectorAll('#top span')].filter((element) => /No prize pool/.test(element.textContent))
      return pills.length ? Math.round(pills[0].getBoundingClientRect().bottom) : -1
    })
    const buttons = await page.evaluate(() => [...document.querySelectorAll('#top a')].map((element) => Math.round(element.getBoundingClientRect().bottom)))
    check(`${label} hero pills and buttons inside the first screen`, bottom > 0 && bottom <= height && buttons.every((value) => value <= height), `pills bottom ${bottom}, buttons ${buttons.join('/')}, viewport ${height}`)
  }

  if (width < 768) {
    const pinSpacers = await page.evaluate(() => document.querySelectorAll('.pin-spacer').length)
    check(`${label} no pin spacer`, pinSpacers === 0, `${pinSpacers} found`)

    // scrolling never stalls: every touch-sized step moves scrollY until the page end
    let stalled = 0
    let last = -1
    for (let step = 0; step < 60; step++) {
      const y = await page.evaluate(() => { window.scrollBy(0, 160); return Math.round(window.scrollY) })
      await sleep(60)
      if (y === last && y < (await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)) - 2) stalled++
      last = y
    }
    check(`${label} scrolls through the page without stalling`, stalled === 0, `stalled steps ${stalled}`)

    await page.evaluate(() => window.scrollTo(0, 0))
    const finals = []
    for (const index of [0, 1, 2]) {
      await page.evaluate((i) => document.querySelectorAll('[data-scene]')[i].scrollIntoView({ block: 'center' }), index)
      await sleep(2600)
      finals.push(await page.evaluate((i) => {
        const scene = document.querySelectorAll('[data-scene]')[i]
        const read = (selector, property) => { const element = scene.querySelector(selector); return element ? getComputedStyle(element)[property] : null }
        return { played: scene.classList.contains('is-in'), check: read('.sc-check', 'opacity'), crack: read('.sc-crack', 'opacity'), run: read('.sc-run', 'transform') }
      }, index))
    }
    check(`${label} scene 1 reached its final frame`, finals[0].played && finals[0].check === '1', JSON.stringify(finals[0]))
    check(`${label} scene 2 reached its final frame`, finals[1].played && finals[1].crack === '1', JSON.stringify(finals[1]))
    check(`${label} scene 3 reached its final frame`, finals[2].played && !!finals[2].run && finals[2].run !== 'none' && /230/.test(finals[2].run), JSON.stringify(finals[2]))
  } else {
    const pinSpacers = await page.evaluate(() => document.querySelectorAll('.pin-spacer').length)
    check(`${label} desktop How-it-works pin still exists`, pinSpacers === 1, `${pinSpacers} found`)
  }

  await page.screenshot({ path: `/tmp/landing-check/after-${label}.png` })
  await page.close()
}

await browser.close()
console.log(failures.length ? `\n${failures.length} FAILED` : '\nall passed')
process.exit(failures.length ? 1 : 0)
