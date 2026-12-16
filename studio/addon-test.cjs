// Test the optional add-on on a separate page. The reference is never written.
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { root, compile, writeHTML } = require('./compile.cjs')
const preset = path.resolve(root, 'examples/sunrise.json')
const out = path.resolve(__dirname, 'review/flight.html')
writeHTML(out, compile(preset, ['balloon']))

require('./browser.cjs')(async page => {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', req => { if (/^https?:/.test(req.url())) errors.push('Unexpected network request') })
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.goto(pathToFileURL(out).href)
  await page.waitForFunction(() => window.ready === true, null, { timeout: 120000 })
  await page.waitForSelector('#boot', { state: 'detached', timeout: 18000 })
  const inspect = () => {
    const model = scene.getObjectByName('风邮一号')
    return { pos: model.position.toArray(), ndc: model.position.clone().project(cam).toArray(),
      angle: model.rotation.y, time: t, paused }
  }
  const a = await page.evaluate(inspect)
  assert.ok(a.ndc.every(v => Number.isFinite(v) && Math.abs(v) < 1), JSON.stringify(a))
  await page.waitForFunction(time => t > time + .1, a.time, {timeout: 30000})
  await page.keyboard.press('p')
  await page.waitForFunction(() => paused)
  const b = await page.evaluate(inspect)
  assert.notDeepEqual(a.pos, b.pos)
  assert.ok(b.angle > a.angle)
  await page.keyboard.press('h')
  await page.waitForTimeout(1200)
  await page.screenshot({ path: path.join(__dirname, 'review/flight.jpg'), quality: 94, type: 'jpeg' })
  const c = await page.evaluate(inspect)
  assert.deepEqual(c.pos, b.pos)
  assert.equal(c.angle, b.angle)
  assert.deepEqual(errors, [])
  console.log('PASS balloon projected in view, animated, paused and captured offline.', c.ndc)
}).catch(e => { console.error(e); process.exitCode = 1 })
