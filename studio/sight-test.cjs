// Same-camera, same-instant comparison between interactive geometry and the
// full-resolution postcard. Read directly from the browser's WebGL buffer.
const fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
if(!process.argv[2])require('./build.cjs')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await p.setViewportSize({width:1024,height:576})
 await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.evaluate(()=>{paused=true;cycleTime=false;quality=1;resize()})
 const places=['train','window','aisle','head','pier','span','bridge','gull','shot']
 const results=[]
 let sum=0
 for(const kind of places)for(let i=0;i<(kind==='pier'?4:kind==='bridge'?6:8);i++){
   const check=await p.evaluate(([kind,i])=>{
     changeMode(0,true)
     t=i*17.25+1.65;s=-88+(i/8)*L;hour=[12,10,16.55,21,18.8,6.72,12.05,19.09][i];callAt=null
     if(kind==='window'||kind==='aisle'){
       changeMode(1,true)
       if(kind==='window')seating.select(i%4,['07B','07A','09D','05C'][i%4],true)
     }
     if(kind==='span')overlook(at(s,32,11),at(s+55,-65,18),1,true)
     if(kind==='shot'){changeMode(2,true);film=sequence.indexOf([1,2,3,5,6,7,10,29][i])*12+4.5}
     if(kind==='pier'||kind==='bridge')voyage.go(kind,i)
     if(kind==='head'||kind==='gull')watchNature(kind)
     const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
     function snap(full){
       draw(0,full);draw(0,full)
       const d=new Uint8Array(4*w*h)
       gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,d)
       return [d,(optics.enabled?optics.stats:renderer.info.render).triangles]
     }
     const [a,full]=snap(true),[b,live]=snap(false)
     let error=0,bad=0,invalid=0
     for(let i=0;i<a.length;i+=4){
       let d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
       error+=d;if(d>60)bad++
     }
     return {full,live,delta:full-live,meanRGB:+(error/(3*w*h)).toFixed(5),over20:+(bad/(w*h)).toFixed(6),invalid,gl:gl.getError()}
   },[kind,i])
   results.push({kind,i,...check})
   if(check.over20>.005||check.meanRGB>.4){
     console.log('notable',kind,i,check.meanRGB,check.over20)
     for(const full of [true,false]){
      const pic=await p.evaluate(full=>{draw(0,full);return canvas.toDataURL('image/jpeg',.94).split(',')[1]},full)
      fs.writeFileSync(__dirname+'/review/lod-'+kind+i+'-'+Number(full)+'.jpg',Buffer.from(pic,'base64'))
     }
   }
   assert.equal(check.invalid+check.gl,0)
   assert.ok(check.live<=check.full)

   sum+=check.delta
 }
 fs.writeFileSync(__dirname+'/review/reach.json',JSON.stringify(results))
 const worst=key=>results.slice().sort((a,b)=>b[key]-a[key]).slice(0,3).map(x=>[x.kind,x.i,x[key]])
 console.log('Highest mean 8-bit RGB error',worst('meanRGB'),'highest fraction exceeding 20/255',worst('over20'))
 for(const kind of places){
   const q=results.filter(v=>v.kind===kind)
   const agg=k=>Math.round(q.reduce((t,v)=>t+v[k],0)/q.length)
   console.log(kind,q.length,agg('full'),agg('live'),((1-agg('live')/agg('full'))*100).toFixed(2)+'% fewer triangles')
 }
 assert.ok(sum>100000)
 assert.ok(results.every(x=>x.meanRGB<.55&&x.over20<.009))
 assert.deepEqual(errors,[])
 console.log('PASS',results.length,'paired views')
})
