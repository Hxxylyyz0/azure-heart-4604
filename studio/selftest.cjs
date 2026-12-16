// Quick offline test. No browser, package install or writes to the project.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const remix = require('../remix/core.js')
const { root, assemble, compile } = require('./compile.cjs')
const read = file => fs.readFileSync(path.join(root, file))
const hash = value => crypto.createHash('sha256').update(value).digest('hex')
const cfg = require('./manifest.json')
const spec = JSON.parse(read('voyage.json').toString().replace(/^\uFEFF/, ''))
const official = process.argv.includes('--original')
const base = assemble()
const current = remix.apply(base, spec)
assert.equal(hash(compile()), hash(current))
assert.equal(hash(remix.apply(base, {})), hash(base))
assert.ok(base.includes(read('THREE-LICENSE.txt').toString().trim()))
assert.ok(!/__(?:BADGE|BAY|BAY_TALL|ROLL|SHORE)__|\/\*(?:LIB|BODY|CHAIRS|NEON|PHOTOGRAPH_ROUTE|PRINTS|SKY_MAPS|PHOTO_PLATES)\*\//.test(current))
assert.ok(!/<(?:script|iframe|link|img|audio|video)\b[^>]*\s(?:href|src)\s*=\s*["'](?:https?:|file:|\/\/|\.\.?\/)/i.test(current))
const media = [
  'azure-heart.png', 'shores.webp', 'viewpoints.webp', 'bay.webp', 'bay-tall.webp',
  ...Array.from({ length: 8 }, (_, i) => 'view-' + i + '.webp'),
  ...cfg.skies.map(n => n + '.webp'),
  ...cfg.plates.map(n => 'plates/' + n + '.webp')
]
const embedded = new Set()
for (const [, bytes] of current.matchAll(/([A-Za-z0-9+/]{180,}={0,2})/g)) embedded.add(hash(bytes))
for (const file of media) {
  const bytes = read('studio/' + file)
  assert.ok(embedded.has(hash(bytes.toString('base64'))), file + ' missing from bundle')
}
console.log('Checked', cfg.modules.length, 'scene modules and', media.length, 'embedded images.')
const trials = Object.values(require('./verify.cjs')).flat()
for (const suite of trials) {
  const name = suite === 'lanes' ? 'envelopes' : suite
  assert.ok(fs.existsSync(path.join(__dirname, name + '.cjs')), name)
}
for (const file of fs.readdirSync(__dirname).filter(x => x.endsWith('.cjs'))) {
  const body = read('studio/' + file).toString()
  new Function(body)
  for (const [, dep] of body.matchAll(/require\(['"](\.[^'"]+)['"]\)/g)) {
    assert.ok(fs.existsSync(path.resolve(__dirname, dep)), file + ' needs ' + dep)
  }
}
for (const v of [
  null, [], '3', { time: '25:00' }, { time: '01:60' }, { cycle: 'true' },
  { view: 'station' }, { sky: 'clear' }, { weather: 0 }, { speed: 3 },
  { paint: { roof: '#334455' } }, { paint: { body: '#fff' } },
  { paint: { body: '#123456</script>' } }, JSON.parse('{"__proto__":{}}')
]) assert.throws(() => remix.normalize(v))
for (const [id, label, sample] of remix.examples) {
  const preset = path.join(root, 'examples', id + '.json')
  assert.deepEqual(JSON.parse(fs.readFileSync(preset, 'utf8')), sample, label)
  const code = remix.apply(base, sample)
  assert.ok(code.includes('/* BAY_REMIX_V1 */'))
  assert.ok(code.includes('cobalt=0x' + sample.paint.body.slice(1)))
  assert.ok(code.includes('weather.set(' + remix.weather.indexOf(sample.weather) + ',true)'))
  assert.throws(() => remix.apply(code, {}))
  const source = [...code.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)]
  assert.ok(source.length > 1)
  for (const [, js] of source) new Function(js)
}
// Exercise every lens and reject folder paths before attempting to read an add-on.
assert.throws(() => assemble(['../main']), /add-on name/)
assert.throws(() => assemble(['balloon', 'balloon']), /only be installed once/)
const demo = assemble(['balloon'])
assert.ok(demo.includes('const bayAddons = ['))
assert.ok(!base.includes('const bayAddons = ['))
for (const [i, view] of remix.views.entries()) {
  const code = remix.apply(base, { view, time: '01:15', speed: 2 })
  assert.ok(code.includes('hour=1.25') && code.includes('rate=2'))
  const edits = code.split('/* BAY_REMIX_V1 */')[1].split('albumArrival=visitPhotograph')[0]
  const lens = { whale: "watchNature('head')", dive: "watchNature('dive')", street: 'seeLightStreet(0)' }
  if (i) assert.ok(edits.includes(lens[view] || ('changeMode(' + i + ',true)')), view)
  new Function(edits)
}
console.log('Checked', trials.length, 'test entries, builder imports, all lenses, presets and the balloon example.')
if (official) {
  assert.equal(hash(current), remix.original, 'Edited build differs from the reference')
  assert.equal(hash(read('index.html')), remix.original, 'Edited reference page')
  console.log('Reference build reproduced byte for byte.')
}
console.log('PASS', Buffer.byteLength(current), 'bytes SHA-256', hash(current))
