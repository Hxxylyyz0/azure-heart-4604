'use strict'
// Run from the project root after building 海上都市.html. No network required.
const fs = require('node:fs')
const path = require('node:path')
const {pathToFileURL} = require('node:url')
const assert = require('node:assert/strict')
// --proof checks two 1080p frames from every setup in a separate magazine.
// --fresh explicitly re-records, --remix retains every coded picture.
const proof=process.argv.includes('--proof')
const width=1920, height=1080, fps=30, seconds=proof?2:120

// ISO BMFF. The optional soundtrack is interleaved with AVC in one-second chunks.
const bytes = (...items) => Buffer.concat(items)
const pad = size => Buffer.alloc(size)
const ascii = s => Buffer.from(s,'ascii')
const u32 = (...xs) => {
  const b = pad(4*xs.length)
  xs.forEach((x,i)=>b.writeUInt32BE(x>>>0,4*i))
  return b
}
const u16 = (...xs) => {
  const b = pad(2*xs.length)
  xs.forEach((x,i)=>b.writeUInt16BE(x,2*i))
  return b
}
const box = (type,...body) => bytes(u32(8+body.reduce((len,b)=>len+b.length,0)),ascii(type),...body)
const full = (type,flags,...body) => box(type,u32(flags),...body)

// ISO/IEC 14496-1 elementary stream descriptors use base-128 lengths.
function descriptor(tag,...payload) {
  const data=bytes(...payload), size=[data.length&127]
  for(let n=data.length>>>7;n;n>>>=7)size.unshift((n&127)|128)
  return bytes(Buffer.from([tag,...size]),data)
}
function prepareAudio(track,duration,matrix,dinf){
  const {config,samples,sampleRate,channels}=track
  assert.equal(sampleRate,48000)
  assert.equal(channels,2)
  assert.ok(Buffer.isBuffer(config)&&config.length>=2,'Missing AAC AudioSpecificConfig')
  assert.equal(config.readUInt16BE()&0xfff8,0x1190,'Expected stereo AAC-LC at 48 kHz')
  const count=Math.ceil(seconds*sampleRate/1024)
  assert.ok(samples?.length>=count,'Audio track is shorter than the movie')
  const packets=samples.slice(0,count)
  assert.ok(packets.every(s=>Buffer.isBuffer(s)&&s.length>0),'Empty AAC packet')
  const sizes=packets.map(s=>s.length)
  const avg=Math.round(sizes.reduce((a,b)=>a+b,0)*8*sampleRate/(count*1024))
  const peak=Math.ceil(Math.max(...sizes)*8*sampleRate/1024)
  const decoder=descriptor(4,Buffer.from([0x40,0x15,0x00,0x20,0x00]),u32(peak,avg),descriptor(5,config))
  const esds=full('esds',0,descriptor(3,Buffer.from([0,2,0]),decoder,descriptor(6,Buffer.from([2]))))
  const mp4a=box('mp4a',pad(6),u16(1),pad(8),u16(channels,16,0,0,sampleRate,0),esds)
  const tkhd=full('tkhd',7,u32(0,0,2,0,duration),pad(8),u16(0,0,256,0),matrix,pad(8))
  // Keep whole AAC access units and limit the edit to picture duration.
  const edts=box('edts',full('elst',0,u32(1,duration,0),u16(1,0)))
  const mdhd=full('mdhd',0,u32(0,0,sampleRate,count*1024),u16(0x55c4,0))
  const hdlr=full('hdlr',0,u32(0),ascii('soun'),pad(12),ascii('SoundHandler\0'))
  const smhd=full('smhd',0,pad(4))
  const stsd=full('stsd',0,u32(1),mp4a)
  const stts=full('stts',0,u32(1,count,1024))
  const stsz=full('stsz',0,u32(0,count,...sizes))
  const cut=n=>Math.ceil(n*sampleRate/1024)
  const runs=[]
  for(let i=0,prev=0;i<seconds;i++){
    const n=cut(i+1)-cut(i)
    if(n!==prev)runs.push(i+1,n,1)
    prev=n
  }
  const stsc=full('stsc',0,u32(runs.length/3,...runs))
  return {
    chunk:i=>packets.slice(cut(i),cut(i+1)),
    build(offsets){
      const stco=full('stco',0,u32(offsets.length,...offsets))
      const stbl=box('stbl',stsd,stts,stsc,stsz,stco)
      const minf=box('minf',smhd,dinf,stbl)
      return box('trak',tkhd,edts,box('mdia',mdhd,hdlr,minf))
    }
  }
}

// Only the compressed packets have to stay in memory. When an output path is
// supplied, write them in order, without a second full-length picture buffer
// or a third copy for the multiplex. Publish the file after the last packet.
function writePackets(dest,parts,hash){
  const partial=dest+'.recording'
  const fd=fs.openSync(partial,'w')
  let length=0
  try{
    for(const part of parts){
      let offset=0
      while(offset<part.length){
        const n=fs.writeSync(fd,part,offset,part.length-offset)
        if(!n)throw Error('No space for the next picture packet')
        offset+=n
      }
      length+=part.length
      if(hash)hash.update(part)
    }
    assert.equal(fs.fstatSync(fd).size,length)
    fs.fsyncSync(fd)
  }finally{fs.closeSync(fd)}
  fs.renameSync(partial,dest)
  return length
}
function mp4(samples,config,audio=null,dest=null) {
  assert.equal(samples.length,fps*seconds,'Frame count')
  assert.ok(samples[0].key,'First frame must be seekable')
  assert.ok(config?.length>6 && config[0]===1,'Missing AVC decoder configuration')
  const rate=fps*1000, duration=seconds*rate
  const matrix=u32(65536,0,0,0,65536,0,0,0,0x40000000)
  const ftyp=box('ftyp',ascii('isom'),u32(512),ascii('isomiso2avc1mp41'))
  const mvhd=full('mvhd',0,u32(0,0,rate,duration,65536),u16(256,0),pad(8),matrix,pad(24),u32(audio?3:2))
  const tkhd=full('tkhd',7,u32(0,0,1,0,duration),pad(8),u16(0,0,0,0),matrix,u32(width*65536,height*65536))
  const hdlr=full('hdlr',0,u32(0),ascii('vide'),pad(12),ascii('VideoHandler\0'))
  const vmhd=full('vmhd',1,pad(8))
  const dinf=box('dinf',full('dref',0,u32(1),full('url ',1)))
  const avc1=box('avc1',pad(6),u16(1),pad(16),u16(width,height),u32(72<<16,72<<16,0),
                 u16(1),pad(32),u16(24,65535),box('avcC',config))
  const stsd=full('stsd',0,u32(1),avc1)
  const stts=full('stts',0,u32(1,samples.length,1000))
  const keys=samples.flatMap((sample,i)=>sample.key?[i+1]:[])
  const stss=full('stss',0,u32(keys.length,...keys))
  const stsc=full('stsc',0,u32(1,1,fps,1))
  const stsz=full('stsz',0,u32(0,samples.length,...samples.map(s=>s.data.length)))

  // Keep the coded order. When an encoder emits B frames, translate its PTS
  // to nonnegative composition offsets, with an edit to remove the lead-in.
  const pts=samples.map(s=>Math.round(s.timestamp*fps/1e6))
  assert.deepEqual([...pts].sort((a,b)=>a-b),samples.map((_,i)=>i),'Lost or repeated frames')
  const offsets=pts.map((p,i)=>(p-i)*1000)
  const delay=-Math.min(...offsets)
  const ctts=delay ? full('ctts',0,u32(samples.length,...offsets.flatMap(n=>[1,n+delay]))) : pad(0)
  const edts=delay ? box('edts',full('elst',0,u32(1,duration,delay),u16(1,0))) : pad(0)
  const mdhd=full('mdhd',0,u32(0,0,rate,duration+delay),u16(0x55c4,0))
  const sound=audio?prepareAudio(audio,duration,matrix,dinf):null
  const videoOffsets=[],audioOffsets=[],packets=[]
  let size=0
  function append(offsets,buffers){
    offsets.push(size)
    for(const b of buffers){packets.push(b);size+=b.length}
  }
  for(let i=0;i<seconds;i++){
    if(sound)append(audioOffsets,sound.chunk(i))
    append(videoOffsets,samples.slice(i*fps,(i+1)*fps).map(s=>s.data))
  }
  function moov(offset) {
    const stco=full('stco',0,u32(videoOffsets.length,...videoOffsets.map(n=>n+offset)))
    const stbl=box('stbl',stsd,stts,ctts,stss,stsc,stsz,stco)
    const minf=box('minf',vmhd,dinf,stbl)
    const mdia=box('mdia',mdhd,hdlr,minf)
    return box('moov',mvhd,box('trak',tkhd,edts,mdia),sound?sound.build(audioOffsets.map(n=>n+offset)):pad(0))
  }
  const offset=ftyp.length+moov(0).length+8
  const parts=[ftyp,moov(offset),u32(size+8),ascii('mdat'),...packets]
  return dest?writePackets(dest,parts):Buffer.concat(parts)
}

async function capture(page) {
  const problems=[]
  page.on('request',r=>{if(/^https?:/.test(r.url()))problems.push(r.url())})
  page.on('pageerror',e=>problems.push(e.message))
  page.on('console',m=>{if(m.type()==='error')problems.push(m.text())})
  await page.context().setOffline(true)
  await page.setViewportSize({width,height})
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>0})
  await page.goto(pathToFileURL(path.join(__dirname,'..','海上都市.html')).href,{waitUntil:'load'})
  await page.evaluate(require('./trailer.cjs'))
  await page.evaluate(require('./shutter.cjs'))
  if(proof)await page.evaluate(({fps,seconds})=>{
    if(cuts.length-1!==fps*seconds/2)throw Error('Proof interval')
    for(let i=0;i<cuts.length;i++)cuts[i]=i*2/fps
  },{fps,seconds})
  const samples=[]
  let config
  // Keep a local camera negative. The sound mix, packet layout and audio level
  // can be verified or revised without another full GPU recording pass.
  const crypto=require('node:crypto'),hash=b=>crypto.createHash('sha256').update(b).digest('hex')
  const fingerprint=hash(Buffer.concat(['../海上都市.html','trailer.cjs','shutter.cjs'].map(file=>fs.readFileSync(path.join(__dirname,file)))))
  const folder=path.join(__dirname,'review',proof?'test-negative':'negative')
  const index=path.join(folder,'exposures.json'),frames=path.join(folder,'pictures.avc')
  let exposures
  if(process.argv.includes('--remix')){
    const roll=JSON.parse(fs.readFileSync(index,'utf8'))
    assert.equal(roll.fingerprint,fingerprint,'Changed HTML or camera path. Re-record the picture track.')
    const stream=fs.readFileSync(frames)
    assert.equal(roll.checksum,hash(stream),'Picture track damaged')
    let offset=0
    for(const [timestamp,key,length] of roll.headers){
      samples.push({timestamp,key,data:stream.subarray(offset,offset+length)})
      offset+=length
    }
    assert.equal(offset,stream.length)
    config=Buffer.from(roll.config,'base64')
    exposures=roll.exposures
    assert.equal(roll.mixCues.length,seconds*fps)
    await page.evaluate(async cues=>{await stockReady;paused=true;window.mixCues=cues},roll.mixCues)
    console.log('Recovered',samples.length,'encoded pictures and camera positions')
  }else{
  const framePlan=await page.evaluate(()=>({cuts:window.cuts,schedule:window.filmStock}))
  const tape=require('./negative.cjs')({folder,fingerprint,fps,width,height,...framePlan})
  const fresh=process.argv.includes('--fresh')
  const reel=fresh?{samples:[],cues:[],exposures:0,cuts:0}:tape.load()
  config=reel.config;samples.push(...reel.samples)
  if(samples.length)console.log('Resuming after',reel.cuts,'checked shots,',samples.length,'pictures')
  let shot=reel.cuts,stamp=Date.now()
  await page.exposeFunction('__receive4604',(avcc,batch,cues)=>{
    if(avcc){
      const next=Buffer.from(avcc,'base64')
      if(config) assert.ok(config.equals(next),'Decoder config changed midway')
      config=next
    }
    for(const {timestamp,key,data} of batch) samples.push({timestamp,key,data:Buffer.from(data,'base64')})
    console.log('Encoded',samples.length,'/',fps*seconds)
    if(cues){
      assert.deepEqual(problems,[])
      assert.equal(samples.length,tape.boundaries[shot+1])
      const count=tape.store(shot,config,samples.slice(tape.boundaries[shot]),cues)
      console.log('Saved shot',++shot,'of',framePlan.schedule.length,count,'bytes in',Math.round((Date.now()-stamp)/1000),'s')
      stamp=Date.now()
    }
  })
  exposures=await page.evaluate(async ({width,height,fps,seconds,previous,recorded})=>{
    if(cuts.at(-1)!==seconds)throw Error('Unexpected cut list length')
    if(typeof VideoEncoder==='undefined') throw Error('VideoEncoder unavailable in this browser')
    await Promise.all((scene.userData.envSkies||[]).map(s=>s.image?.decode()))
    await stockReady
    let exposures=recorded
    window.mixCues=previous
    paused=true
    quality=1
    resize()
    changeMode(0,true)
    hour=12;cycleTime=false
    document.body.classList.add('clean')
    document.getElementById('boot')?.remove()
    if(canvas.width!==width||canvas.height!==height)throw Error('Unexpected WebGL drawing buffer size')
    const base64=raw=>{
      const b=new Uint8Array(raw)
      let bin=''
      for(let i=0;i<b.length;i+=16384)bin+=String.fromCharCode(...b.subarray(i,i+16384))
      return btoa(bin)
    }
    let avcc, failure, settings
    const pending=[]
    const enc=new VideoEncoder({
      output(chunk,meta){
        if(meta?.decoderConfig?.description)avcc=base64(meta.decoderConfig.description)
        const b=new Uint8Array(chunk.byteLength)
        chunk.copyTo(b)
        pending.push({key:chunk.type==='key',timestamp:chunk.timestamp,data:base64(b)})
      },
      error(e){ failure=e }
    })
    for(const latencyMode of ['quality','realtime']){
      const cfg={codec:'avc1.420028',width,height,framerate:fps,bitrate:18000000,hardwareAcceleration:'prefer-software',
        latencyMode,avc:{format:'avc'}}
      if((await VideoEncoder.isConfigSupported(cfg)).supported){settings=cfg;break}
    }
    if(!settings)throw Error('AVC 1080p encoder unavailable')
    enc.configure(settings)
    const copy=new OffscreenCanvas(width,height),rgba=copy.getContext('2d',{alpha:false,willReadFrequently:true})
    const stamp=n=>Math.round(n*1e6/fps)
    const gop=2*fps
    let first=previous.length
    const marks=new Set(cuts.map(t=>Math.round(t*fps)))
    try{
      for(let i=first;i<seconds*fps;i++){
        while(enc.encodeQueueSize>=4&&!failure)await new Promise(r=>setTimeout(r,2))
        if(failure)throw failure
        const u=i/fps
        exposures+=exposeAt(u,fps)
        if(i%10===0&&renderer.getContext().getError()!==0)throw Error('WebGL '+i)
        // Snapshot before yielding, since the WebGL buffer is not preserved.
        rgba.drawImage(canvas,0,0);titleCard(rgba,u)
        const v=new VideoFrame(copy,{timestamp:stamp(i),duration:stamp(i+1)-stamp(i),alpha:'discard'})
        try{ enc.encode(v,{keyFrame:i%gop===0||cuts.includes(u)}) } finally { v.close() }
        if((i+1)%gop===0||marks.has(i+1)){
          await enc.flush()
          if(failure)throw failure
          const done=marks.has(i+1)
          await window.__receive4604(avcc,pending.splice(0),done?window.mixCues.slice(first,i+1):null)
          if(done)first=i+1
        }
      }
    }finally{ if(enc.state!=='closed')enc.close() }
    if(window.mixCues.length!==seconds*fps)throw Error('Missing sound cues')
    return exposures
  },{width,height,fps,seconds,previous:reel.cues,recorded:reel.exposures})
  assert.equal(shot,framePlan.schedule.length)
  assert.deepEqual(problems,[])
  assert.equal(samples.length,seconds*fps)
  const sheet=await page.evaluate(()=>({mixCues:window.mixCues,cuts:window.cuts}))
  // All edits are random access points, including sub-second cuts.
  const keys=new Set(samples.filter(q=>q.key).map(q=>Math.round(q.timestamp*fps/1e6)))
  for(const cut of sheet.cuts.slice(0,-1))assert.ok(keys.has(Math.round(cut*fps)),'Missing keyframe at '+cut)
  const negative=crypto.createHash('sha256')
  fs.mkdirSync(folder,{recursive:true})
  writePackets(frames,samples.map(s=>s.data),negative)
  fs.writeFileSync(index,JSON.stringify({...sheet,fingerprint,exposures,config:config.toString('base64'),checksum:negative.digest('hex'),
    headers:samples.map(s=>[s.timestamp,s.key,s.data.length])}))
  console.log('Recorded',sheet.cuts.length-1,'keyframe-aligned shots,',keys.size,'keyframes')
  }
  console.log('Linear shutter samples:',exposures)
  assert.deepEqual(problems,[])
  const track=await require('./soundtrack.cjs')(page,seconds)
  assert.ok(track,'AAC encoder unavailable. Use an AAC-capable browser and --remix.')
  const dest=path.join(__dirname,'review',proof?'4604-proof.mp4':'4604-final.mp4')
  fs.mkdirSync(path.dirname(dest),{recursive:true})
  const length=mp4(samples,config,track,dest)
  console.log('Muxed stereo AAC-LC',track.sampleRate,'Hz')
  console.log(dest,length,'bytes')
}
if(require.main===module)require('./browser.cjs')(capture).catch(e=>{console.error(e);process.exitCode=1})
module.exports={mp4}
