import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'

const server = process.env.TEST_SITE
  ? null
  : await preview({ build: { outDir: 'docs' }, preview: { host: '127.0.0.1', port: 5197 } })
const sizes = [
  [320, 548],
  [360, 640],
  [375, 667],
  [390, 740],
  [430, 850],
  [568, 260],
  [667, 325],
  [740, 300],
  [844, 390],
  [932, 430],
]
async function layout(page) {
  const failures = await page.evaluate(() => {
    const results = []
    const controls = [...document.querySelectorAll('header button, main button')].filter(
      (button) => button.clientWidth > 0,
    )
    for (const el of controls) {
      const r = el.getBoundingClientRect()
      const center = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      if (r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || !el.contains(center))
        results.push(el.id || el.title || el.innerText)
    }
    const scene = document.querySelector('#scene')
    if (scene.clientWidth < 200 || scene.clientHeight < 110) results.push('canvas too small')
    return results
  })
  assert.deepEqual(failures, [], JSON.stringify(page.viewportSize()) + ' ' + failures.join(','))
}
async function pinch(page) {
  const session = await page.context().newCDPSession(page)
  const { x, y, width, height } = await page.locator('#scene').boundingBox()
  const fingers = (gap) =>
    [-gap, gap].map((delta, id) => ({
      x: Math.round(x + width / 2 + delta),
      y: Math.round(y + height / 2),
      id,
    }))
  const touch = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const before = await page.locator('#scene').evaluate((c) => c.toDataURL())
  await touch('touchStart', fingers(40))
  await touch('touchMove', fingers(70))
  await touch('touchEnd', [])
  await page.waitForTimeout(130)
  assert(await page.locator('#scene').evaluate((c, old) => c.toDataURL() !== old, before))
  await session.detach()
  await page.tap('#home')
}
async function check(engine) {
  const browser = await engine.launch(engine === chromium ? { channel: 'chrome' } : {})
  try {
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
      viewport: { width: 390, height: 740 },
    })
    page.setDefaultTimeout(12000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(process.env.TEST_SITE || server.resolvedUrls.local[0])
    await page.waitForSelector('#colors button')
    await page.tap('#sound')
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(120)
      await layout(page)
    }
    await page.setViewportSize({ width: 390, height: 740 })
    await page.tap('#clear')
    await page.tap('#yes')
    if (engine === chromium) await pinch(page)
    assert.equal(await page.evaluate(() => localStorage.getItem('park.current')), '[]')
    await page.tap('#colors button:nth-child(3)')
    await page.tap('#scene')
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('park.current')).length), 1)
    await page.tap('#learn')
    await page.tap('[data-model="0"]')
    await page.tap('#start')
    if (engine === chromium) await pinch(page)
    assert.match(await page.innerText('#guide small'), /1 \/ 4/)
    await page.tap('#scene')
    await page.setViewportSize({ width: 667, height: 325 })
    await layout(page)
    assert.match(await page.innerText('#guide small'), /2 \/ 4/)
    await page.tap('#next')
    await page.tap('#exit')
    await page.tap('#ideas')
    await page.tap('.grid button')
    await page.tap('#start')
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(100)
      await layout(page)
    }
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'mobile layout, touch and orientation passed')
  } finally {
    await browser.close()
  }
}
try {
  for (const engine of [chromium, webkit]) await check(engine)
} finally {
  server?.httpServer.close()
}
