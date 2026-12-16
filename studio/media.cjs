// Optional offline gallery / movie pipeline. All outputs are ignored by Git.
const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const root = path.join(__dirname, '..')
const review = path.join(__dirname, 'review')
const out = path.join(root, '发行')
const main = '海上都市.html'
const takes = require('./still.cjs')
const prints = require('./photography.cjs')
const render = process.argv.slice(2)
const actions = {
  photos: [['still', main], ['photography', main]],
  proof: [['capture', '--proof'], ['check-motion', '--proof']],
  film: [['capture'], ['check-motion'], ['projector']],
  album: [],
  thumbnails: [],
  cinema: []
}
function run([script, ...args]) {
  console.log('Rendering', script, ...args)
  const r = spawnSync(process.execPath, [path.join(__dirname, script + '.cjs'), ...args],
    { cwd: root, stdio: 'inherit', windowsHide: true })
  if (r.error) throw r.error
  if (r.status !== 0) throw Error(script + ' failed')
}
function table() {
  const files = [
    [path.join(root, main), main],
    ...takes.map(({id,file}) => [path.join(review, 'hero-' + id + '.jpg'), path.join('实景', file)]),
    ...prints.map(({file}) => [path.join(review, 'photographs', file), path.join('摄影', file)])
  ]
  const missing = files.filter(([from]) => !fs.existsSync(from))
  if (missing.length) throw Error('Missing ' + missing.length + ' inputs. Run node studio/media.cjs photos first.')
  for (const [from, name] of files) {
    const dest = path.join(out, name)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.copyFileSync(from, dest)
  }
}
async function mainTask() {
  if (!render.length || render.includes('--help')) {
    console.log('Usage: node studio/media.cjs photos album [film cinema]')
    console.log('Other tasks: proof (short encode), thumbnails (updates studio/viewpoints.webp)')
    return
  }
  for (const step of render) if (!Object.hasOwn(actions, step)) throw Error('Unknown step ' + step)
  if (!fs.existsSync(path.join(root, main))) throw Error('Run node studio/build.cjs first.')
  fs.mkdirSync(review, { recursive: true })
  for (const step of render) {
    for (const command of actions[step]) run(command)
    if (['album', 'thumbnails', 'cinema'].includes(step)) {
      table()
      if (step === 'cinema') await require('./screening.cjs').build(out)
      const sheet = await require('./album.cjs')(out)
      if (step === 'thumbnails') {
        fs.writeFileSync(path.join(__dirname, 'viewpoints.webp'), sheet)
        console.log('Updated studio/viewpoints.webp. Rebuild your HTML to embed this sheet.')
      }
    }
  }
}
mainTask().catch(e => { console.error(e.message); process.exitCode = 1 })
