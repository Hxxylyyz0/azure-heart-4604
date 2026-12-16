// The browser and the Node builder share this small, dependency-free adapter.
// Keep all inputs declarative. Never interpolate arbitrary text into a script.
;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory()
  else root.BayRemix = factory()
})(globalThis, function () {
  'use strict'
  const original = '511d6bf27c7435907464161d44de9aacf7f6fa78f517f3d93901d893672facc4'
  const defaults = {
    "time": "18:48",
    "weather": "breeze",
    "view": "train",
    "cycle": true,
    "speed": 1,
    "paint": {
      "body": "#1247ac",
      "wave": "#1266cb",
      "skirt": "#0a265d",
      "cream": "#f3f5ed",
      "brass": "#ffce72",
      "stripe": "#7ad0e8"
    }
  }
  const examples = [
    [
      "sunrise",
      "珊瑚晨光",
      {
        "time": "06:35",
        "weather": "clear",
        "view": "train",
        "cycle": false,
        "speed": 1,
        "paint": {
          "body": "#b73927",
          "wave": "#df6939",
          "skirt": "#581d28",
          "cream": "#fff3dd",
          "brass": "#ffc454",
          "stripe": "#ffe58e"
        }
      }
    ],
    [
      "lagoon",
      "浅湾假日",
      {
        "time": "12:12",
        "weather": "clear",
        "view": "carriage",
        "cycle": true,
        "speed": 1,
        "paint": {
          "body": "#017774",
          "wave": "#1ba895",
          "skirt": "#083f52",
          "cream": "#fff9e8",
          "brass": "#d48a40",
          "stripe": "#90ffdb"
        }
      }
    ],
    [
      "rain",
      "夜雨行灯",
      {
        "time": "21:20",
        "weather": "rain",
        "view": "street",
        "cycle": false,
        "speed": 0.5,
        "paint": {
          "body": "#442167",
          "wave": "#9f4ac0",
          "skirt": "#16112d",
          "cream": "#d5d4ff",
          "brass": "#ed905e",
          "stripe": "#fe8ae0"
        }
      }
    ]
  ]
  const paints = { body: 'cobalt', wave: 'sapphire', skirt: 'marine', cream: 'porcelain', brass: 'gold', stripe: 'cyan' }
  const weather = ['clear', 'breeze', 'rain']
  const views = ['train', 'carriage', 'cinema', 'free', 'city', 'air', 'whale', 'dive', 'street']
  const speeds = [0.5, 1, 2, 4]
  const keys = (value, allowed, prefix) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error(prefix + ' 应为 JSON 对象')
    for (const name of Object.keys(value)) {
      if (!Object.hasOwn(allowed, name)) throw Error('不支持的设置 ' + prefix + '.' + name)
    }
  }

  // Partial documents are welcome. Reject misspellings instead of silently
  // replacing the author's intent with defaults.
  function normalize(input) {
    keys(input, defaults, 'voyage')
    if (Object.hasOwn(input, 'paint')) keys(input.paint, paints, 'paint')
    const out = { ...defaults, ...input, paint: { ...defaults.paint, ...input.paint } }
    if (typeof out.time !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(out.time)) throw Error('time 请用 00:00 至 23:59 的 24 小时制')
    if (!weather.includes(out.weather)) throw Error('weather 可选 ' + weather.join(' / '))
    if (!views.includes(out.view)) throw Error('view 可选 ' + views.join(' / '))
    if (!speeds.includes(out.speed)) throw Error('speed 可选 ' + speeds.join(' / '))
    if (typeof out.cycle !== 'boolean') throw Error('cycle 只接受 true 或 false')
    for (const k of Object.keys(paints)) {
      const v = out.paint[k]
      if (typeof v !== 'string' || !/^#[\da-f]{6}$/i.test(v)) throw Error('paint.' + k + ' 需要 # 加六位十六进制颜色')
      out.paint[k] = v.toLowerCase()
    }
    return out
  }

  function once(code, marker, transform) {
    const i = code.indexOf(marker)
    if (i < 0 || code.indexOf(marker, i + marker.length) !== -1) {
      throw Error('找不到唯一的源码位置 ' + marker + '。若已重构该模块，请同步更新 remix/core.js')
    }
    return code.slice(0, i) + transform(marker) + code.slice(i + marker.length)
  }

  function apply(code, recipe) {
    const settings = normalize(recipe)
    if (code.includes('/* BAY_REMIX_V1 */')) throw Error('请从未套用设置的原版开始')
    const changed = Object.keys(paints).filter(k => settings.paint[k] !== defaults.paint[k])
    if (changed.length) {
      // Limit color substitutions to the declarations in makeTrain. Numeric
      // literals with the same value in other materials must not change.
      const first = code.indexOf('function makeTrain(T,env){')
      const end = code.indexOf(';', code.indexOf('const cobalt=', first))
      if (first < 0 || end < first || end - first > 2500) throw Error('无法识别 studio/train.js 顶部的颜色定义')
      let header = code.slice(first, end)
      for (const k of changed) {
        const slot = new RegExp('\\b' + paints[k] + '=0x[0-9a-fA-F]{6}\\b', 'g')
        const occurrences = header.match(slot)
        if (!occurrences || occurrences.length !== 1) throw Error('未找到列车颜色 ' + paints[k])
        header = header.replace(slot, paints[k] + '=0x' + settings.paint[k].slice(1))
      }
      code = code.slice(0, first) + header + code.slice(end)
    }
    const script = []
    const [h, m] = settings.time.split(':').map(Number)
    if (settings.time !== defaults.time) script.push('hour=' + (h + m / 60))
    if (settings.weather !== defaults.weather) {
      script.push('weather.set(' + weather.indexOf(settings.weather) + ',true)')
      script.push("fronts.forEach((b,i)=>b.setAttribute('aria-pressed',String(weather.index===i)))")
    }
    if (settings.cycle !== defaults.cycle) {
      script.push('cycleTime=' + settings.cycle, "$('cycle').setAttribute('aria-pressed',String(cycleTime))")
    }
    if (settings.speed !== defaults.speed) {
      script.push('rate=' + settings.speed, "$('rate').textContent=rate.toFixed(1)+'×'",
        "$('rate').setAttribute('aria-label','调整世界速度 · '+rate+' 倍')")
    }
    if (settings.view !== defaults.view) {
      const special = { whale: "watchNature('head')", dive: "watchNature('dive')", street: 'seeLightStreet(0)' }
      script.push(special[settings.view] || ('changeMode(' + views.indexOf(settings.view) + ',true)'))
    }
    if (!script.length && !changed.length) return code
    // Run only once after model setup. A link to a photograph still determines
    // its own camera, weather and clock. All ordinary controls stay enabled.
    const lines = ['/* BAY_REMIX_V1 */', ...script]
    return once(code, 'albumArrival=visitPhotograph(location.hash)', anchor => lines.join('\n ') + '\n ' + anchor)
  }

  return { original, defaults, examples, paints, weather, views, speeds, normalize, apply }
})
