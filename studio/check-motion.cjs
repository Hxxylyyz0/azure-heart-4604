const proof=process.argv.includes('--proof'),duration=proof?2:120
const fs=require('fs'),assert=require('assert').strict
// Analyse decoded audio per shot. An absent channel or abrupt splice can
// easily be missed by a measurement made over the entire film.
function waveform(edits){
 const {a,b,rate}=globalThis.listenBack
 delete globalThis.listenBack
 const square=n=>n*n,rec=[]
 for(let s=0;s+1<edits.length;s++){
   const start=Math.round(edits[s]*rate),end=Math.min(a.length,Math.round(edits[s+1]*rate))
   let L=0,R=0,M=0,S=0,peak=0,jump=0,cut=0,at=0,quiet=0,run=0
   if(end<=start)throw Error('Track ends before scene '+(s+1))
   for(let j=start;j<end;j++){
     const l=a[j],r=b[j],p=Math.max(Math.abs(l),Math.abs(r))
     L+=square(l);R+=square(r);M+=square((l+r)*.5);S+=square((l-r)*.5)
     peak=Math.max(peak,p)
     run=p<.00001?run+1:0
     if(run>quiet)quiet=run
     if(j){
       const step=Math.max(Math.abs(l-a[j-1]),Math.abs(r-b[j-1]))
       if(j===start)cut=step
       if(step>jump){jump=step;at=j}
     }
   }
   const rms=q=>Math.sqrt(q/(end-start))
   const row=[s+1,edits[s],rms(L),rms(R),rms(M),rms(S),peak,cut,jump,at/rate,quiet/rate]
   if(!row.every(Number.isFinite))throw Error('Invalid audio samples at scene '+(s+1))
   rec.push(row.map(v=>+v.toFixed(7)))
 }
 return rec
}
require('./browser.cjs')(async p=>{
 await p.setContent('<video muted playsinline preload="auto"></video>')
 const file=fs.readFileSync(proof?'studio/review/4604-proof.mp4':process.argv[2]||'studio/review/4604-final.mp4')
 const block=1536*1024
 await p.evaluate(n=>{window.packet=new Uint8Array(n)},file.length)
 for(let i=0;i<file.length;i+=block){
   const chunk=file.subarray(i,i+block).toString('base64')
   await p.evaluate(([offset,str])=>window.packet.set(Uint8Array.fromBase64?Uint8Array.fromBase64(str):Uint8Array.from(atob(str),s=>s.charCodeAt(0)),offset),[i,chunk])
 }
 const facts=await p.evaluate(async ()=>{
  const v=document.querySelector('video')
  const loaded=new Promise((resolve,reject)=>{v.onloadeddata=resolve;v.onerror=()=>reject(new Error(v.error.message))})
  const bytes=window.packet;delete window.packet
  v.src=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}))
  await loaded
  const context=new OfflineAudioContext(2,48000,48000)
  const song=await context.decodeAudioData(bytes.buffer)
  const a=song.getChannelData(0),b=song.getChannelData(1)
  let max=0,sq=0,r=0,stereo=0
  for(let j=0;j<a.length;j++){
    const x=a[j],y=b[j]
    sq+=x*x;r+=y*y;stereo+=(x-y)**2
    max=Math.max(Math.abs(x),Math.abs(y),max)
  }
  globalThis.listenBack={a,b,rate:song.sampleRate}
  const rms=q=>Math.sqrt(q/a.length)
  return [v.videoWidth,v.videoHeight,v.duration,song.numberOfChannels,song.duration,max,rms(sq),rms(r),rms(stereo)]
 })
 console.log('W, H, time, channels, audio time, peak, RMS left, right, difference',facts)
 assert(facts[0]===1920&&facts[1]===1080&&Math.abs(facts[2]-duration)<.001&&facts[3]===2&&Math.abs(facts[4]-duration)<.12&&facts[5]<1&&facts[6]>.001&&facts[7]>.001&&facts[8]>.00001)
 const marks=proof?[0,2]:[...require('./screening.cjs').arrange().map(o=>o.at),duration]
 const stereoEdits=await p.evaluate(waveform,marks)
 assert.equal(stereoEdits.length,marks.length-1)
 console.log('Audio measurements per shot: scene, start, L/R/M/S RMS, peak, boundary jump, maximum step and its time, longest quiet run (seconds)')
 for(const row of stereoEdits){
   console.log('Mix',JSON.stringify(row))
   assert.ok(row[2]>0&&row[3]>0&&row[4]>0&&row[6]<1,'Silent or clipping audio on shot '+row[0])
 }
 console.log('Audio checked across',stereoEdits.length,'shots at 48 kHz')
 const motion=await p.evaluate(async()=>{
   const v=document.querySelector('video')
   let c=document.createElement('canvas');c.width=96;c.height=54
   const ctx=c.getContext('2d',{willReadFrequently:true}), seen=new Set()
   let prev, scores=[]
   const frame=(now,info)=>{
     ctx.drawImage(v,0,0,96,54)
     const a=ctx.getImageData(0,0,96,54).data
     seen.add(info.mediaTime)
     if(prev){
       let delta=0
       for(let i=0;i<a.length;i+=4)delta+=Math.abs(a[i]-prev[i])
       scores.push(4*delta/a.length)
     }
     prev=a
     if(!v.ended)v.requestVideoFrameCallback(frame)
   }
   await new Promise((resolve,reject)=>{v.onended=resolve;v.requestVideoFrameCallback(frame);v.play().catch(reject)})
   return [seen.size,scores.filter(x=>x===0).length, v.getVideoPlaybackQuality().totalVideoFrames]
 })
 console.log('Unique video times, still frames, total video frames',motion)
 assert(motion[0]>(proof?28:1960)&&motion[1]<6&&motion[2]===duration*30)
 for(const at of proof?[.12,.57,1.1,1.9]:[1.2,6.7,12.3,18.5,22.2,26.6,30.6,33.7,37.1,44.3,48,50.9,53.7,57.55,61,65,68,72,76,79,83,86,90,93,97.45,101,105.45,109.87,113.3,116.71]){
  let data=await p.evaluate(async at=>{
   const v=document.querySelector('video')
   await new Promise(resolve=>{v.onseeked=resolve;v.currentTime=at})
   await new Promise(resolve=>setTimeout(resolve,170))
   let c=document.createElement('canvas');c.width=896;c.height=504
   c.getContext('2d').drawImage(v,0,0,896,504)
   return c.toDataURL('image/jpeg',.92).split(',')[1]
  },at)
  const bytes=Buffer.from(data,'base64')
  assert(bytes.length>18000)
  fs.writeFileSync('studio/review/'+(proof?'pilot':'motion')+at+'.jpg',bytes)
 }
}).catch(e=>{console.error(e);process.exitCode=1})
