// Exercise the actual assembled app, including its audio.listen() registration.
// All mixing happens in an offline context. Use --preview to pipe the WAVs as
// base64 on stdout. This test never touches the sound device or the release.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const file=process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:'海上都市.html'
if(!fs.existsSync(file)&&file==='海上都市.html')require('./build.cjs')
require('./browser.cjs')(async page=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.context().setOffline(true)
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>0})
 await page.goto(pathToFileURL(file).href,{waitUntil:'load',timeout:120000})
 await page.evaluate(async()=>{ await stockReady })
 const result=await page.evaluate(async preview=>{
   const sr=48000,seconds=4
   const ctx=new OfflineAudioContext(4,sr*seconds,sr)
   const channels=ctx.createChannelMerger(4)
   channels.connect(ctx.destination)
   function stereo(start){
     const splitter=ctx.createChannelSplitter(2)
     splitter.connect(channels,0,start)
     splitter.connect(channels,1,start+1)
     return splitter
   }
   const main=stereo(0),only=stereo(2)
   const tap=ctx.createBiquadFilter(),gain=ctx.createGain()
   tap.type='lowpass';tap.frequency.value=3280;tap.Q.value=.52
   gain.gain.value=.84;tap.connect(gain);gain.connect(only)
   let active,clock
   const linked=[],events=[]
   const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start
   AudioNode.prototype.connect=function(dest,...args){
     if(dest===ctx.destination)dest=main
     if(active&&this instanceof StereoPannerNode){
       active.pan=this.pan.value
       connect.call(this,tap)
     }
     if(active&&this instanceof GainNode&&dest instanceof StereoPannerNode)active.gain=this.gain.value
     return connect.call(this,dest,...args)
   }
   AudioBufferSourceNode.prototype.start=function(...args){
     if(active){
       active.sample=this.buffer.duration
       active.playbackRate=this.playbackRate.value
       linked.push(active)
     }
     return start.apply(this,args)
   }
   const sounds=wildlife.sounds
   wildlife.sounds=(prev,t,emit)=>sounds(prev,t,(type,p,g)=>{
     const d=cam.position.distanceTo(p)
     active={time:t,type,g,d}
     if(d<(type==='up'?86:110))events.push(active)
     emit(type,p,g)
     active=null
   })
   // Manual tick keeps the piano schedule independent of the host machine's speed.
   window.AudioContext=class {constructor(){return ctx}}
   window.setInterval=fn=>{clock=fn;return 0}
   const shot=wildlife.observe('manta',0)
   function frame(t){
     const {eye,aim}=wildlife.track(shot,t,16/9)
     cam.position.copy(eye);cam.lookAt(aim);cam.updateMatrixWorld(true)
     audio.update(t,1,3,false,0,0)
   }
   frame(0)
   if(!audio.toggle())throw Error('Could not initialize Web Audio')
   const pending=[]
   for(let i=1;i<seconds*20;i++){
     const at=i/20
     pending.push(ctx.suspend(at).then(()=>{
       frame(at)
       if(i%2===0)clock()
       return ctx.resume()
     }))
   }
   const mix=await ctx.startRendering()
   await Promise.all(pending)
   const stats=[],files=[]
   for(let ch=0;ch<4;ch++){
     let peak=0,rms=0
     const a=mix.getChannelData(ch)
     for(const v of a){peak=Math.max(peak,Math.abs(v));rms+=v*v}
     stats.push({peak,rms:Math.sqrt(rms/a.length)})
   }
   if(preview)for(const ch of [0,2]){
     const l=mix.getChannelData(ch),r=mix.getChannelData(ch+1)
     const f=sr/4,n=l.length/4,buf=new ArrayBuffer(44+2*n),v=new DataView(buf)
     const mark=(i,s)=>{for(let k=0;k<s.length;k++)v.setUint8(i+k,s.charCodeAt(k))}
     mark(0,'RIFF');v.setUint32(4,36+2*n,true);mark(8,'WAVEfmt ')
     v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true)
     v.setUint32(24,f,true);v.setUint32(28,2*f,true);v.setUint16(32,2,true)
     v.setUint16(34,16,true);mark(36,'data');v.setUint32(40,2*n,true)
     const scale=26000/Math.max(stats[ch].peak,stats[ch+1].peak)
     for(let i=0;i<n;i++){
       let sample=0
       for(let k=4*i;k<4*i+4;k++)sample+=(l[k]+r[k])*.125
       v.setInt16(44+i*2,scale*sample,true)
     }
     const a=new Uint8Array(buf)
     let s=''
     for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192))
     files.push(btoa(s))
   }
   return {stats,received:events.length,linked,files}
 },process.argv.includes('--preview'))
 const {stats,received,linked,files}=result
 console.log('Stereo mix, direct wildlife bus',stats)
 console.log('Routed splashes',linked)
 assert.equal(linked.length,received)
 assert.deepEqual(linked.filter(e=>e.g>=.95).map(e=>e.type),['up','down'])
 assert(linked.some(e=>e.g<.3))
 assert(linked.every(e=>Math.abs(e.pan)<=1&&e.gain>0&&Math.abs(e.sample-1.17)<.001))
 assert(stats.every(a=>a.rms>1e-5&&a.peak<1))
 assert.deepEqual(errors,[])
 console.log('PASS')
 for(const data of files)console.log('WAV='+data)
}).catch(err=>{console.error(err);process.exitCode=1})
