// Single-file packer. No npm dependencies, browser or web service required.
const fs = require('node:fs')
const path = require('node:path')
const remix = require('../remix/core.js')
const root = path.join(__dirname, '..')
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8')
const binary = file => fs.readFileSync(path.join(__dirname, file)).toString('base64')
const json = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))

function put(template, marker, value) {
  if (!template.includes(marker)) throw Error('Missing template marker: ' + marker)
  // A function replacement keeps literal $ sequences in JavaScript intact.
  return template.replace(marker, () => value)
}

// Only the developer's explicit CLI option can add JavaScript. Settings from
// the visual workshop never select scripts. Each factory gets its own scope.
function installAddons(js, addons) {
  if (!addons.length) return js
  if (new Set(addons).size !== addons.length) throw Error('Each add-on can only be installed once')
  const factories = addons.map(name => {
    if (typeof name !== 'string' || !/^[a-z][a-z0-9-]*$/.test(name)) throw Error('Expected an add-on name, e.g. balloon')
    const source = read('addons/' + name + '.js')
    if (/<\/script\b/i.test(source) || /^\/\/ boarding · /m.test(source)) throw Error('Reserved HTML boundary in ' + name)
    new Function(source)
    if (!/\bfunction\s+createAddon\s*\(/.test(source)) throw Error('Missing createAddon() in ' + name)
    return '// ' + name + '\n(() => {\n' + source + '\nreturn createAddon({THREE:T, scene, at})\n})()'
  })
  const init = 'let albumArrival=false'
  const tick = 'scene.userData.travelPosition=s'
  for (const marker of [init, tick]) {
    if (js.split(marker).length !== 2) throw Error('Missing or ambiguous scene hook: ' + marker)
  }
  js = put(js, init, init + '\nconst bayAddons = [\n' + factories.join(',\n') + '\n]\n')
  return put(js, tick, tick + '\n for (const update of bayAddons) if (update) update({ time:t, hour, distance:s, paused, camera:cam })')
}

function assemble(addons = []) {
  const { modules, skies, plates } = json(path.join(__dirname, 'manifest.json'))
  for (const set of [modules, skies, plates]) {
    if (!Array.isArray(set) || new Set(set).size !== set.length ||
        !set.every(name => typeof name === 'string' && /^[a-z0-9_-]+$/i.test(name))) {
      throw Error('Expected a list of distinct source names in studio/manifest.json')
    }
  }
  const frames = require('./still.cjs')
  const tour = JSON.stringify({
    regions: require('./album.cjs').regions,
    scene: frames.map(({ file }, i) => [file.slice(3, -4), frames.frames[i]]),
    print: require('./photography.cjs').map(({ file, view }) => [file.slice(3, -4), view])
  }).replaceAll('<', '\\u003c')
  const images = plates.map(name => JSON.stringify(name) + ':' + JSON.stringify(binary('plates/' + name + '.webp')))
  const sky = skies.map(name => binary(name + '.webp'))
  const cards = Array.from({ length: 8 }, (_, i) => JSON.stringify(binary('view-' + i + '.webp')))
  let js = modules.map(name => read(name + '.js')).join('\n\n')
  for (const [marker, value] of [
    ['{/*PHOTOGRAPH_ROUTE*/}', tour], ['/*PHOTO_PLATES*/', images.join(',')],
    ['__SHORE__', binary('shores.webp')], ['/*SKY_MAPS*/', JSON.stringify(sky)],
    ['/*PRINTS*/', cards.join(',')]
  ]) js = put(js, marker, value)
  js = installAddons(js, addons)
  new Function(js) // Syntax-only check, no WebGL context.
  // The group boundaries let the browser paint progress between scene stages.
  js = js.replace(/^\/\/ boarding · (.+)$/gm, (_, label) =>
    '</script>\n<script type="text/plain" data-boarding="' + label.trim() + '">')
  let css = read('neon.css') + '\n' + read('folio.css')
  for (const [key, file] of [['ROLL', 'viewpoints'], ['BAY', 'bay'], ['BAY_TALL', 'bay-tall']]) {
    css = put(css, '__' + key + '__', binary(file + '.webp'))
  }
  const lib = '/*\n' + read('../THREE-LICENSE.txt') + '\n*/\n' + read('three.min.js').replace(/^console.warn.*\n/, '!')
  let html = read('layout.html')
  for (const [marker, value] of [
    ['/*CHAIRS*/', read('seating.css')], ['/*NEON*/', css], ['<!--CHAIRS-->', read('seating.html')],
    ['__BADGE__', binary('azure-heart.png')], ['/*LIB*/', lib], ['/*BODY*/', js]
  ]) html = put(html, marker, value)
  return html
}

function compile(recipe = path.join(root, 'voyage.json'), addons = []) {
  const options = remix.normalize(json(recipe))
  return remix.apply(assemble(addons), options)
}

function writeHTML(file, html) {
  const dir = path.dirname(file)
  if (!/\.html?$/i.test(file)) throw Error('Choose an .html output file')
  fs.mkdirSync(dir, { recursive: true })
  const tmp = file + '.' + process.pid + '.tmp'
  fs.writeFileSync(tmp, html)
  fs.renameSync(tmp, file)
}

module.exports = { root, compile, assemble, writeHTML }
