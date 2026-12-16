// Run from any directory. With no flags build the editable voyage.json preset.
const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const { root, compile, writeHTML } = require('./compile.cjs')

function options(args) {
  const argsOut = { addons: [], recipe: path.join(root, 'voyage.json'), out: path.join(root, '海上都市.html') }
  while (args.length) {
    const key = args.shift()
    if (key === '--help' || key === '-h') return { help: true }
    if (key === '--watch') argsOut.watch = true
    else if (key === '--preset' || key === '--out' || key === '--addon') {
      const next = args.shift()
      if (!next || next.startsWith('--')) throw Error('Expected a file after ' + key)
      if (key === '--addon') { argsOut.addons.push(next); continue }
      argsOut[key === '--preset' ? 'recipe' : 'out'] = path.resolve(next)
    } else if (key.startsWith('-') || args.length) throw Error('Unknown option: ' + key)
    else argsOut.out = path.resolve(key)
  }
  if (!/\.json$/i.test(argsOut.recipe)) throw Error('Expected a .json settings file')
  if (!/\.html?$/i.test(argsOut.out)) throw Error('Expected a .html output name')
  const normal = f => process.platform === 'win32' ? f.toLowerCase() : f
  const protectedPages = ['index.html', 'workshop.html', 'studio/layout.html', 'studio/album.html',
    'studio/screening.html', 'studio/seating.html'].map(f => normal(path.resolve(root, f)))
  if (protectedPages.includes(normal(argsOut.out))) throw Error('Keep the reference and source pages intact. Use --out dist/bay.html.')
  return argsOut
}

function watch({ recipe, out, addons }) {
  // A fresh process reloads changed CommonJS modules and releases image buffers.
  const rebuild = () => {
    const step = spawnSync(process.execPath, [__filename, '--preset', recipe, '--out', out,
      ...addons.flatMap(name => ['--addon', name])], {
      stdio: 'inherit', windowsHide: true
    })
    if (step.error || step.status !== 0) console.error('Build failed. Fix the file and save it again.')
    else console.log('Saved. Refresh your browser to see the new scene.')
  }
  const targets = new Set([__dirname, path.join(__dirname, 'plates'), path.join(root, 'remix'), path.dirname(recipe), root])
  const addonFolder = path.join(__dirname, 'addons')
  if (addons.length || fs.existsSync(addonFolder)) targets.add(addonFolder)
  let timer
  for (const dir of targets) fs.watch(dir, (_, name) => {
    if (name) {
      const file = path.resolve(dir, name)
      if (file === out || name.endsWith('.tmp')) return
      if (file !== recipe && file !== path.join(root, 'THREE-LICENSE.txt') &&
          !(dir === __dirname && /\.(?:js|cjs|css|html|webp|png|json)$/.test(name)) &&
          !(dir === path.join(__dirname, 'plates') && name.endsWith('.webp')) &&
          !(dir === addonFolder && name.endsWith('.js')) &&
          file !== path.join(root, 'remix', 'core.js')) return
    }
    clearTimeout(timer)
    timer = setTimeout(rebuild, 240)
  })
  console.log('Watching local sources. Ctrl+C to stop.')
  rebuild()
}

function run(args) {
  const opt = options(args)
  if (opt.help) return console.log('node studio/build.cjs [--preset FILE.json] [--addon NAME] [--out FILE.html] [--watch]')
  if (opt.watch) return watch(opt)
  const html = compile(opt.recipe, opt.addons)
  writeHTML(opt.out, html)
  if (require.main === module) console.log('Built', path.relative(process.cwd(), opt.out), Buffer.byteLength(html), 'bytes')
}

// Older capture and regression scripts require this file to materialize the HTML.
if (require.main === module) {
  try { run(process.argv.slice(2)) }
  catch (error) { console.error(error.message); process.exitCode = 1 }
} else run([])
