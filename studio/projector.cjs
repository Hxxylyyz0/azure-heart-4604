// Check the two sample tables in the actual, standalone MP4 and decode every
// coded picture in order. No source negative, install server or ffmpeg needed.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),crypto=require('node:crypto')
const proof=process.argv.includes('--proof'),duration=proof?2:120,rate=30
const folder=path.join(__dirname,'review')
const moviePath=process.argv.slice(2).find(arg=>!arg.startsWith('--'))
const input=proof?path.join(folder,'4604-proof.mp4'):moviePath||path.join(folder,'4604-final.mp4')
const bytes=fs.readFileSync(input)
const word=(b,x)=>b.readUInt32BE(x)
function list(b,start=0){
  const out=[]
  for(let i=start;i<b.length;){
    const n=word(b,i)
    assert.ok(n>=8&&i+n<=b.length,'Invalid box length')
    out.push({type:b.toString('ascii',i+4,i+8),b:b.subarray(i+8,i+n)})
    i+=n
  }
  return out
}
function get(b,...types){
  for(const name of types){
    const matches=list(b).filter(x=>x.type===name)
    assert.equal(matches.length,1,name)
    b=matches[0].b
  }
  return b
}
const moov=get(bytes,'moov'),body=get(bytes,'mdat'),mvhd=get(moov,'mvhd')
const scale=word(mvhd,12)
assert.equal(word(mvhd,16),scale*duration)
assert.deepEqual(list(bytes).map(x=>x.type),['ftyp','moov','mdat'])
const tracks={},packets=[]
for(const {b:track} of list(moov).filter(x=>x.type==='trak')){
 const mdia=get(track,'mdia'),hdlr=get(mdia,'hdlr').toString('ascii',8,12)
 const video=hdlr==='vide',time=get(mdia,'mdhd'),tickRate=word(time,12)
 const st=get(mdia,'minf','stbl'),stsd=get(st,'stsd'),stts=get(st,'stts')
 const stsc=get(st,'stsc'),stco=get(st,'stco'),stsz=get(st,'stsz')
 const entry=list(stsd,8)[0],sz=word(stsz,8),delta=word(stts,12)
 const edit=list(track).some(x=>x.type==='edts')?get(track,'edts','elst'):null,lead=edit?word(edit,12):0
 assert.equal(entry.type,video?'avc1':'mp4a');if(edit)assert.equal(word(edit,8),duration*scale)
 assert.equal(word(get(track,'tkhd'),20),duration*scale)
 assert.equal(word(stts,4),1);assert.equal(word(stts,8),sz)
 assert.equal(delta,video?1000:1024);assert.equal(tickRate,video?30000:48000)
 assert.equal(sz,Math.ceil(duration*tickRate/delta))
 assert.equal(word(time,16),sz*delta+lead)
 assert.equal(word(stsz,4),0);assert.equal(word(stco,4),duration)
 const pts=[],key=new Set(),data=[]
 let avcc
 if(video){
   assert.equal(entry.b.readUInt16BE(24),1920);assert.equal(entry.b.readUInt16BE(26),1080)
   avcc=get(entry.b.subarray(78),'avcC')
   assert.equal(avcc[0],1);assert.equal(avcc[4]&3,3)
   const sync=get(st,'stss')
   for(let j=0;j<word(sync,4);j++)key.add(word(sync,8+4*j)-1)
   const d=list(st).find(x=>x.type==='ctts')?.b
   if(d){
     for(let j=0;j<word(d,4);j++){
       for(let i=0;i<word(d,8+j*8);i++)pts.push((word(d,12+j*8)-lead)/delta)
     }
     assert.equal(pts.length,sz)
   }
 }else{
   assert.equal(entry.b.readUInt16BE(16),2)
   assert.equal(entry.b.readUInt16BE(24),48000)
 }
 let rule=0
 for(let i=0;i<duration;i++){
   while(rule+1<word(stsc,4)&&word(stsc,8+12*(rule+1))<=i+1)rule++
   let offset=word(stco,8+i*4)
   const count=word(stsc,12+rule*12)
   for(let j=0;j<count;j++){
     const index=data.length,size=word(stsz,12+4*index)
     assert.ok(size>0&&offset+size<=bytes.length)
     const packet={index,size,offset,number:index+(pts[index]||0),key:key.has(index)}
     if(video){
       let idr=false
       for(let r=offset;r<offset+size;){
         const width=word(bytes,r)
         assert.ok(width>0&&r+width+4<=offset+size,'NAL unit outside sample')
         if((bytes[r+4]&31)===5)idr=true
         r+=width+4
       }
       assert.equal(idr,packet.key,'Sync sample '+index)
     }
     packets.push(packet);data.push(packet);offset+=size
   }
 }
 assert.equal(data.length,sz)
 tracks[hdlr]={key,avcc,data}
}
let offset=bytes.length-body.length
for(const p of packets.sort((a,b)=>a.offset-b.offset)){
 assert.equal(p.offset,offset,'Missing or overlapping packets');offset+=p.size
}
assert.equal(offset,bytes.length)
const {data:frames,avcc,key}=tracks.vide
assert.deepEqual(frames.map(f=>f.number).sort((a,b)=>a-b),frames.map(f=>f.index))
const cuts=JSON.parse(require('./trailer.cjs').toString().match(/const cuts=(\[.*?\])/)[1])
const points=cuts.map((v,i)=>proof?i*2:Math.round(v*rate))
for(const point of points.slice(0,-1))assert.ok(frames.some(f=>f.key&&f.number===point),'Missing IDR at '+point)
const sha=crypto.createHash('sha256').update(bytes).digest('hex')
console.log('MP4 SHA-256',sha)
console.log('Verified',frames.length,'AVC samples,',tracks.soun.data.length,'AAC samples,',key.size,'IDR pictures and',points.length-1,'edit points.')
if(!process.argv.includes('--headers-only'))require('./browser.cjs')(async p=>{
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  await p.context().setOffline(true)
  // The decoder API requires a secure context. Use a local, inert text file.
  await p.goto(pathToFileURL(path.join(__dirname,'..','THREE-LICENSE.txt')).href)
  await p.evaluate(async desc=>{
    if(!globalThis.VideoDecoder)throw Error('WebCodecs video decoder unavailable')
    const from=s=>Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0))
    const description=from(desc)
    const codec='avc1.'+[...description.slice(1,4)].map(c=>c.toString(16).padStart(2,'0')).join('')
    const config={codec,description,codedWidth:1920,codedHeight:1080,hardwareAcceleration:'prefer-software'}
    if(!(await VideoDecoder.isConfigSupported(config)).supported)config.hardwareAcceleration='no-preference'
    const canvas=new OffscreenCanvas(144,81)
    const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
    let prior=null,problem=null
    const measures=[]
    const decoder=new VideoDecoder({
      output(frame){
        try {
          if(frame.displayWidth!==1920||frame.displayHeight!==1080)throw Error('Decoded size changed')
          ctx.drawImage(frame,0,0,144,81)
          const cur=ctx.getImageData(0,0,144,81).data
          let y=0,delta=0,low=255,high=0
          for(let i=0;i<cur.length;i+=4){
            const l=.25*cur[i]+.625*cur[i+1]+.125*cur[i+2]
            y+=l;low=Math.min(low,l);high=Math.max(high,l)
            if(prior)delta+=Math.abs(cur[i]-prior[i])+Math.abs(cur[i+1]-prior[i+1])+Math.abs(cur[i+2]-prior[i+2])
          }
          const size=cur.length/4
          measures.push([frame.timestamp,+(y/size).toFixed(4),+(delta/(size*3)).toFixed(6),low,high])
          prior=cur
        }catch(e){problem=e}finally{frame.close()}
      },error(e){problem=e}
    })
    decoder.configure(config)
    window.pushVideo=async batch=>{
      for(const [stamp,key,data] of batch){
        while(decoder.decodeQueueSize>15&&!problem)await new Promise(r=>setTimeout(r,3))
        if(problem)throw problem
        decoder.decode(new EncodedVideoChunk({timestamp:stamp,type:key?'key':'delta',data:from(data)}))
      }
    }
    window.finishVideo=async()=>{
      await decoder.flush()
      decoder.close()
      if(problem)throw problem
      return measures
    }
  },avcc.toString('base64'))
  for(let start=0;start<frames.length;start+=30){
    const data=frames.slice(start,start+30).map(f=>[Math.round(f.number*1e6/rate),f.key,bytes.subarray(f.offset,f.offset+f.size).toString('base64')])
    await p.evaluate(d=>pushVideo(d),data)
  }
  const record=await p.evaluate(()=>finishVideo())
  assert.deepEqual(errors,[]);assert.equal(record.length,duration*rate)
  let still=0,black=0,freeze=0,run=0
  for(let i=0;i<record.length;i++){
    const [time,y,d,low,high]=record[i]
    assert.equal(time,Math.round(i*1e6/rate))
    assert.ok(y>=0&&y<=255&&low<=high&&Number.isFinite(d))
    if(high<=3){black++;assert.ok(i>=record.length-10,'Dark frame '+i)}
    if(i&&d===0){run++;still++;freeze=Math.max(run,freeze)}else run=0
  }
  console.log('Decoded every picture:',record.length,'in presentation order.',still,'matching frame pairs, maximum streak',freeze,'terminal fade frames',black)
  assert.ok(freeze<=5)
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1],series=record.slice(a,b)
    const change=series.slice(1).map(v=>v[2])
    const peak=Math.max(...change),mean=change.reduce((a,b)=>a+b,0)/change.length
    const bright=series.map(v=>v[1])
    console.log('Shot',i+1,'range',a,b-1,'luma',Math.min(...bright),Math.max(...bright),'mean step',mean.toFixed(4),'peak',peak,'at',a+1+change.indexOf(peak))
    if(!proof)assert.ok(mean>.01&&Math.max(...bright)>6,'Stationary shot '+(i+1))
  }
  fs.writeFileSync(path.join(folder,proof?'filmstrip-proof.json':'filmstrip.json'),JSON.stringify({sha,points,record}))
  console.log('PASS complete film decode')
}).catch(e=>{console.error(e);process.exitCode=1})
