import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview as serve } from 'vite'
import { W, D, place, remove, lessons, overlap, end, colors, cottage } from './models.js'

for (const { name, parts } of lessons)
  for (const a of parts) {
    assert(a.x >= 0 && a.z >= 0 && a.x + a.w <= W && a.z + a.d <= D, name)
    assert(
      a.y === 0 || parts.some((b) => end(b) === a.y && overlap(a, b)),
      name + ' unsupported ' + JSON.stringify(a),
    )
    assert(
      !parts.some((b) => b !== a && overlap(a, b) && a.y < end(b) && b.y < end(a)),
      name + ' overlap ' + JSON.stringify(a),
    )
  }
assert.deepEqual(lessons.at(-1).parts, cottage)
const bottom = place([], 15, 13, 4, 0, true)
const top = place([bottom], 15, 13, 0, 2, false)
assert.deepEqual([bottom.x, bottom.z, bottom.w, bottom.d, top.y], [14, 10, 2, 4, 1])
assert.equal(remove([bottom, top], bottom)[0].y, 0)

const server = process.env.TEST_SITE
  ? null
  : await serve({ build: { outDir: 'docs' }, preview: { host: '127.0.0.1', port: 5179 } })
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const errors = []
async function run(mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 820 },
    hasTouch: mobile,
  })
  page.setDefaultTimeout(5500)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url() + ' ' + r.status())
  })
  const click = (s) => (mobile ? page.tap(s) : page.click(s))
  const current = () => page.evaluate(() => JSON.parse(localStorage.getItem('park.current')))
  await page.goto(process.env.TEST_SITE || server.resolvedUrls.local[0])
  await page.waitForSelector('#colors button')
  await click('#sound')
  await click('#clear')
  await click('#yes')
  assert.deepEqual(await current(), [])
  await click('#colors button:nth-child(3)')
  await click('#shapes button:nth-child(5)')
  await click('#rotate')
  const canvas = await page.locator('#scene').boundingBox()
  const x = canvas.x + canvas.width / 2,
    y = canvas.y + canvas.height / 2
  const tap = (dx = 0, dy = 0) =>
    mobile ? page.touchscreen.tap(x + dx, y + dy) : page.mouse.click(x + dx, y + dy)
  await tap()
  const [p] = await current()
  assert.deepEqual([p.c, p.w, p.d], [colors[2], 2, 4])
  await click('#undo')
  assert.deepEqual(await current(), [])
  await click('#redo')
  assert.equal((await current()).length, 1)
  await tap()
  assert.equal((await current()).length, 2)
  await click('#erase')
  await tap()
  assert.equal((await current()).length, 1)
  await click('#save')
  await click('#clear')
  await click('#yes')
  await page.reload()
  await click('#gallery')
  await click('[data-work]')
  await click('#open')
  assert.equal((await current()).length, 1)
  await click('#plus')
  await click('#minus')
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 130, y + 20, { steps: 8 })
  await page.mouse.up()
  assert.equal((await current()).length, 1)
  await click('#home')
  for (const [i, l] of lessons.entries()) {
    await click('#learn')
    await click('.grid button:nth-child(' + (i + 1) + ')')
    await click('#start')
    await click('#next')
    await click('#undo')
    for (const _ of l.steps) await click('#next')
    await click('#continue')
    assert.deepEqual(await current(), JSON.parse(JSON.stringify(l.parts)))
  }
  await click('#ideas')
  await click('.grid button')
  await click('#start')
  await click('#put')
  await tap()
  assert.equal((await current()).length, lessons[0].parts.length + 1)
  for (let i = 0; i < 3; i++) await click('#next')
  await click('#continue')
  await page.close()
  console.log(mobile ? 'Touch checks passed' : 'Desktop checks passed')
}
try {
  await Promise.all([run(true), run(false)])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server?.httpServer.close()
}
