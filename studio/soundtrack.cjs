'use strict'
const fs = require('node:fs')
const path = require('node:path')

// Use the app's current score, synthesis and encounter timing. Neither the
// page's audio context nor its timers participate in the offline mix.
async function soundtrack(page, seconds = 120) {
  if (!Number.isFinite(seconds) || seconds <= 0) throw RangeError('Invalid soundtrack duration')
  const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8')
  const source = read('audio.js')
  const result = await page.evaluate(async ({source, seconds}) => {
    if (!globalThis.OfflineAudioContext || !globalThis.AudioEncoder || !globalThis.AudioData) return null
    const rate = 48000, channels = 2, length = Math.round(seconds * rate), block = 1024
    let config
    for (const bitrate of [160000, 128000, 192000, 96000]) {
      const trial = {codec:'mp4a.40.2', sampleRate:rate, numberOfChannels:channels, bitrate, aac:{format:'aac'}}
      try {
        if ((await AudioEncoder.isConfigSupported(trial)).supported) { config = trial; break }
      } catch {}
    }
    if (!config) return null

    const off = new OfflineAudioContext(channels, length, rate)
    const end = off.createGain()
    end.connect(off.destination)
    end.gain.setValueAtTime(1, Math.max(0, seconds - 1.32))
    end.gain.linearRampToValueAtTime(0, seconds)
    // Keep all actual nodes native. A local clock supplies only the timestamp
    // used by makeAudio's scheduler while the graph is being built.
    let now = 0
    const clock = {
      destination:end, sampleRate:rate, get currentTime(){return now},
      async resume(){}, async suspend(){}
    }
    for (const method of ['createBuffer','createGain','createBufferSource','createBiquadFilter',
                          'createStereoPanner','createConvolver','createOscillator']) clock[method] = off[method].bind(off)
    const timers = new Set()
    function schedule(fn, ms, repeat) {
      const item = {fn, step:ms / 1000, next:now + ms / 1000, repeat}
      timers.add(item)
      return item
    }
    const cancel = item => timers.delete(item)
    const make = new Function('window','setInterval','clearInterval','setTimeout','clearTimeout',
      '"use strict";\n' + source + '\nreturn makeAudio()')
    const score = make({AudioContext:function () {return clock}},
      (f,m)=>schedule(f,m,true),cancel,(f,m)=>schedule(f,m,false),cancel)
    const listener=cam.clone()
    score.listen(listener,dolphins,whale,wildlife,gulls)
    const frames3D=window.mixCues,rate3D=frames3D.length/seconds
    if(rate3D!==30||!frames3D.every(Boolean))throw Error('Camera cue sheet incomplete')
    const second=new T.Vector3(),toRot=new T.Quaternion()
    score.update(0,1,0,false,0)
    if (!score.toggle()) throw Error('Offline soundtrack initialization failed')
    for (let frame = 1; frame / 60 <= seconds; frame++) {
      const t = frame / 60
      for (const job of timers) {
        while (job.next <= t && timers.has(job)) {
          now = job.next
          if (job.repeat) job.next += job.step
          else timers.delete(job)
          job.fn()
        }
      }
      now = t
      // Two audio positions for every video frame. Hold the previous pose
      // over the half-frame just before a cut instead of crossing the city.
      const idx=Math.min(frames3D.length-1,Math.floor(t*rate3D+.00001))
      const a=frames3D[idx],b=frames3D[idx+1]||a
      const d=a.cut===b.cut?Math.max(0,t*rate3D-idx):0
      listener.position.fromArray(a.eye).lerp(second.fromArray(b.eye),d)
      listener.quaternion.fromArray(a.q).slerp(toRot.fromArray(b.q),d)
      listener.updateMatrixWorld()
      score.vehicle(a.voice,a.power)
      score.water(a.rain,a.diving)
      score.chords(a.diving?.26:a.cut===8?.81:a.cut>=23?.89:a.cut<2?.58:.39)
      score.update(a.t+d*(b.t-a.t),1,a.view,false,a.dusk,a.speed)
      if(frame===Math.round(62.18*60))score.arrival(true)
      if(frame===Math.round(63.35*60))score.tap()
      if(frame===Math.round(83.87*60))score.tap(true)
      const moments=[.68,10.81,19.99,28.65,42.92,46.47,67.86,70.61,84.67,91.92,95.87,99.69,111.57,115.67]
      const glint=moments.findIndex(n=>Math.round(n*60)===frame)
      if(glint>=0)score.chime([1,3,4,5,4,1,2,3,1,5,4,2,1,0][glint])
    }
    const mix = await off.startRendering()
    const left = mix.getChannelData(0), right = mix.getChannelData(1)
    let peak = 0
    for (let i=0; i<length; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
    if (!Number.isFinite(peak) || peak < .0001) throw Error('Offline mix is silent or invalid')
    const gain = Math.min(1, .965 / peak)
    for(let i=0;i<rate*1.24;i++) {let d=i/(rate*1.24);left[length-1-i]*=d;right[length-1-i]*=d}
    const frames = [], total = Math.ceil(length / block)
    const base64 = bytes => btoa(String.fromCharCode(...bytes))
    // AAC-LC AudioSpecificConfig for 48 kHz stereo if no explicit ASC arrives.
    let description = new Uint8Array([0x11,0x90]), failed = false
    const enc = new AudioEncoder({
      output(chunk, meta) {
        if (meta?.decoderConfig?.description) description = new Uint8Array(meta.decoderConfig.description)
        let b = new Uint8Array(chunk.byteLength)
        chunk.copyTo(b)
        // MP4 stores the access units without transport headers.
        if (b[0]===255 && (b[1]&246)===240 &&
            (((b[3]&3)<<11)|(b[4]<<3)|(b[5]>>5))===b.length) b=b.subarray(b[1]&1?7:9)
        frames.push({timestamp:chunk.timestamp, bytes:base64(b)})
      },
      error(){ failed=true }
    })
    try {
      enc.configure(config)
      const data = new Float32Array(2*block)
      for (let start=0; start<length; start+=block) {
        const count = Math.min(block, length-start)
        if (count < block) data.fill(0)
        for (let i=0; i<count; i++) {
          data[i] = left[start+i]*gain
          data[block+i] = right[start+i]*gain
        }
        const input = new AudioData({
          format:'f32-planar', data, sampleRate:rate, numberOfFrames:block,
          numberOfChannels:channels, timestamp:Math.round(start*1e6/rate)
        })
        try { enc.encode(input) } finally { input.close() }
      }
      await enc.flush()
    } catch { return null }
    finally { if (enc.state !== 'closed') enc.close() }
    if (failed || frames.length < total || frames.some(f=>!f.bytes)) return null
    // Some native encoders emit additional preroll or drain frames.
    let first = 0
    while (first + total < frames.length && frames[first].timestamp < -10000) first++
    return {config:base64(description), samples:frames.slice(first,first+total).map(f=>f.bytes)}
  }, {source, seconds})
  if (!result) return null
  return {
    config:Buffer.from(result.config,'base64'),
    samples:result.samples.map(s=>Buffer.from(s,'base64')),
    sampleRate:48000, channels:2
  }
}
module.exports = soundtrack
