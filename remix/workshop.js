'use strict'
;(() => {
  const { original, defaults, examples, speeds, normalize, apply } = window.BayRemix
  const $ = id => document.getElementById(id)
  const views = {
    train: '跟随列车', carriage: '进入客厢', cinema: '电影漫游', free: '自由探索',
    city: '全城鸟瞰', air: '通勤飞船', whale: '海上观鲸', dive: '浅湾潜游', street: '游光长街'
  }
  const names = { body: '车身', wave: '波纹', skirt: '裙边', cream: '窗框', brass: '黄铜', stripe: '光带' }
  const choices = [['original', '原版暮色', defaults], ...examples]
  const colors = Object.keys(names)
  const chips = new Map(), skies = new Map(), buttons = new Map()
  let picked = normalize({}), base = '', pending = false, playback, error = ''
  const idOf = value => JSON.stringify(value)
  const timeText = t => [Math.floor(t / 60), t % 60].map(k => String(k).padStart(2, '0')).join(':')
  function say(msg) {
    $('message').hidden = !msg
    $('message').textContent = msg
    if (msg) $('status').textContent = msg
  }
  function update() {
    const key = idOf(picked)
    let variant = '自定义'
    for (const [id, label, settings] of choices) {
      const selected = idOf(settings) === key
      buttons.get(id).setAttribute('aria-pressed', String(selected))
      if (selected) variant = label
    }
    $('variant').textContent = variant
    for (const [weather, button] of skies) button.setAttribute('aria-pressed', String(picked.weather === weather))
    for (const [id, { color, text }] of chips) {
      const value = picked.paint[id]
      $('chips').parentElement.style.setProperty('--' + id, value)
      color.style.setProperty('--sample', value)
      if (color.value !== value) color.value = value
      if (text !== document.activeElement && text.getAttribute('aria-invalid') !== 'true') text.value = value
    }
    const changed = playback && playback.key !== key
    error = $('time').validity.valid ? '' : '请补全发车时刻'
    if ($('chips').querySelector('[aria-invalid=true]')) error = '请输入 # 加六位色值，比如 #279979'
    say(error)
    const blocked = pending || !!error
    $('download').disabled = $('preview').disabled = blocked || !base
    $('export').disabled = blocked
    $('choose').disabled = pending
    $('stop').hidden = $('expandBtn').hidden = !playback
    $('preview').querySelector('span').textContent = !playback ? '预览 3D' : changed ? '更新预览' : '重新预览'
    $('status').dataset.ready = String(!!base && !changed && !pending && !error)
    if (!error) $('status').textContent = pending ? '正在校验原版…' : !base ? '未载入原版' :
      !playback ? '原版已校验' : changed ? '改动待预览' : playback.ready ? '正在预览' : '正在生成城市…'
    $('note').textContent = !base
      ? '无需载入网页也可以导出设置。在源码目录用这份 JSON 构建同样的作品。'
      : '下载会直接采用当前设置，无需先预览。请同时保留设置文件，方便下次导入。'
  }
  function load(value) {
    picked = normalize(value)
    const [h, m] = picked.time.split(':').map(Number)
    $('time').value = picked.time
    $('sunDial').value = h * 60 + m
    $('lens').value = picked.view
    $('speed').value = String(picked.speed)
    $('cycle').checked = picked.cycle
    for (const [id, { text }] of chips) {
      text.removeAttribute('aria-invalid')
      text.value = picked.paint[id]
    }
    update()
  }
  function button(parent, name, onClick) {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = name
    b.addEventListener('click', onClick)
    $(parent).append(b)
    return b
  }
  for (const [id, label, sample] of choices) {
    const b = button('sets', label, () => load(sample))
    b.dataset.key = id
    b.style.setProperty('--hue', sample.paint.body)
    b.style.setProperty('--accent', sample.paint.cream)
    b.style.setProperty('--trim', sample.paint.wave)
    buttons.set(id, b)
  }
  for (const [key, name, symbol] of [['clear','晴空','sun'], ['breeze','海风','wind'], ['rain','阵雨','rain']]) {
    const b = button('air', name, () => { picked.weather = key; update() })
    b.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true"><use href="#' + symbol + '"/></svg>')
    b.dataset.weather = key
    skies.set(key, b)
  }
  for (const [key, name] of Object.entries(views)) $('lens').add(new Option(name, key))
  for (const rate of speeds) $('speed').add(new Option(rate.toFixed(1) + ' ×', rate))
  $('time').oninput = e => {
    if (e.target.validity.valid) {
      const [h, m] = e.target.value.split(':').map(Number)
      $('sunDial').value = h * 60 + m
      picked.time = timeText(h * 60 + m)
    }
    update()
  }
  $('sunDial').oninput = e => { $('time').value = picked.time = timeText(Number(e.target.value)); update() }
  $('lens').onchange = e => { picked.view = e.target.value; update() }
  $('speed').onchange = e => { picked.speed = Number(e.target.value); update() }
  $('cycle').onchange = e => { picked.cycle = e.target.checked; update() }
  for (const id of colors) {
    const wrap = document.createElement('div')
    wrap.className = 'paint'
    const label = document.createElement('label'), color = document.createElement('input'), text = document.createElement('input')
    label.textContent = names[id]
    label.htmlFor = color.id = 'paint-' + id
    color.type = 'color'
    text.type = 'text'
    text.className = 'hex'
    text.id = 'hex-' + id
    text.autocomplete = 'off'
    text.spellcheck = false
    text.setAttribute('aria-label', names[id] + '色值')
    color.oninput = () => {
      text.removeAttribute('aria-invalid')
      text.value = picked.paint[id] = color.value
      update()
    }
    text.oninput = () => {
      const hex = text.value.trim().replace(/^#?/, '#')
      const ok = /^#[0-9a-f]{6}$/i.test(hex)
      text.setAttribute('aria-invalid', String(!ok))
      if (ok) picked.paint[id] = hex.toLowerCase()
      update()
    }
    text.onblur = () => { if (text.getAttribute('aria-invalid') !== 'true') text.value = picked.paint[id] }
    text.onkeydown = e => {
      if (e.key === 'Escape') { text.value = picked.paint[id]; text.oninput() }
      if (e.key === 'Enter') text.blur()
    }
    wrap.append(label, color, text)
    $('chips').append(wrap)
    chips.set(id, { color, text })
  }
  $('repaint').onclick = () => load({ ...picked, paint: defaults.paint })
  $('help').onclick = () => $('directions').showModal()
  $('read').onclick = () => $('config').click()
  $('config').onchange = async e => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      if (file.size > 65536) throw Error('设置文件不能超过 64 KiB')
      const recipe = JSON.parse(await file.text())
      load(recipe)
    } catch (e) { say(e instanceof SyntaxError ? '请检查 JSON 格式' : e.message) }
  }
  async function open(file) {
    if (!file || pending || base) return
    pending = true
    update()
    let issue = ''
    try {
      if (!crypto.subtle) throw Error('当前环境无法校验文件。请在桌面版 Edge 或 Chrome 中打开本页。')
      if (file.size !== 41187378) throw Error('请选择仓库根目录未修改的 index.html')
      const data = await file.arrayBuffer()
      const digest = await crypto.subtle.digest('SHA-256', data)
      const hash = Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('')
      if (hash !== original) throw Error('与原版校验值不一致，请重新选择 index.html')
      base = new TextDecoder('utf-8', { fatal: true }).decode(data)
      $('promptTitle').textContent = '海湾已就绪'
      $('promptText').textContent = '调整出发设定，点「预览 3D」查看列车出发时的景色。'
      $('choose').hidden = true
    } catch (e) { issue = e.message }
    pending = false
    update()
    if (issue) say(issue)
  }
  $('choose').onclick = () => $('source').click()
  $('source').onchange = e => { open(e.target.files[0]); e.target.value = '' }
  $('stage').ondragover = e => e.preventDefault()
  $('stage').ondrop = e => { e.preventDefault(); open(e.dataTransfer.files[0]) }
  function stop() {
    if (!playback) return
    clearInterval(playback.timer)
    playback.frame.remove()
    URL.revokeObjectURL(playback.url)
    playback = null
    $('stage').classList.remove('active')
    $('shade').hidden = false
    update()
  }
  const bundle = () => new Blob([apply(base, picked)], { type: 'text/html;charset=utf-8' })
  $('preview').onclick = () => {
    if (pending || error || !base) return
    try {
      const data = bundle()
      stop()
      const frame = document.createElement('iframe')
      const url = URL.createObjectURL(data)
      playback = { frame, url, ready: false, key: idOf(picked) }
      frame.title = '蔚蓝之心 · 三维预览'
      frame.allowFullscreen = true
      frame.src = url
      frame.onload = () => {
        if (playback?.frame !== frame) return
        let ticks = 0
        const timer = playback.timer = setInterval(() => {
          if (playback?.frame !== frame) return clearInterval(timer)
          try {
            if (!frame.contentWindow.ready && ++ticks < 480) return
          } catch { /* Browsers may isolate local blob origins. */ }
          clearInterval(timer)
          playback.ready = true
          update()
        }, 250)
      }
      $('stage').append(frame)
      $('stage').classList.add('active')
      $('shade').hidden = true
      update()
    } catch (e) { say(e.message) }
  }
  $('stop').onclick = stop
  $('expandBtn').onclick = async () => {
    try { await playback.frame.requestFullscreen(); playback.frame.focus() }
    catch { say('此浏览器不支持全屏，请下载网页后单独打开。') }
  }
  function save(blob, filename) {
    const a = document.createElement('a')
    a.download = filename
    a.href = URL.createObjectURL(blob)
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
  $('export').onclick = () => {
    if (!error) save(new Blob([JSON.stringify(normalize(picked), null, 2) + '\n'], { type: 'application/json' }), 'voyage.json')
  }
  $('download').onclick = () => {
    if (error || pending || !base) return
    try { save(bundle(), '海湾纪行-' + picked.time.replace(':', '') + '.html') }
    catch (e) { say(e.message) }
  }
  window.addEventListener('pagehide', stop)
  load(defaults)
})()
