// Sample real animation frames in headless Edge, including time spent waiting for
// the compositor. No synthetic animation clock, capture calls or readback stalls.
// node studio/cadence.cjs 海上都市.html [day chair park rain cab ocean ...]
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const trials=process.argv.slice(3)
const cases=trials.length?trials:['dusk','day','chair','rain','park','gate','avenue','head','recess','lagoon','map']
const source=path.resolve(process.argv[2]||'海上都市.html')
require('./browser.cjs')(async page=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.context().setOffline(true)
 await page.setViewportSize({width:1440,height:810})
 const start=Date.now()
 await page.goto(pathToFileURL(source).href)
 await page.waitForFunction(()=>window.ready===true,undefined,{timeout:120000})
 const current=await page.evaluate(async()=>{
   await stockReady
   const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
   return [ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),gl.getContextAttributes().antialias]
 })
 console.log('Headless Edge, WebGL, 1440 × 810, adaptive resolution. Ready in',Date.now()-start,'ms',current)
 const results=[]
 for(const kind of cases){
   const result=await page.evaluate(async kind=>{
     const wait=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now())))
     const avg=a=>a.reduce((s,v)=>s+v,0)/a.length
     const quant=(a,k)=>a.slice().sort((x,y)=>x-y)[Math.max(0,Math.ceil(k*a.length)-1)]
     const fixed=n=>+n.toFixed(2)
     cycleTime=false;hour=kind==='dusk'?18.8:kind==='rain'?19.1:13.3
     t=0;s=-88;callAt=null;rolling=1;rate=1
     changeMode(0,true);weather.set(kind==='rain'?2:1,true)
     if(kind==='chair'){changeMode(1,true);seating.select(1,'07B',true)}
     if(kind==='cab'){changeMode(1,true);seatMode=2;resetView()}
     if(kind==='rain'||kind==='avenue')seeLightStreet(1)
     if(kind==='head'||kind==='lagoon')watchNature(kind==='lagoon'?'dive':kind)
     if(kind==='recess'){voyage.descend(0);voyage.observe(0,false)}
     if(kind==='map')changeMode(4,true)
     if(['park','gate','coffee','school','bridge','campus','pier','bus','metro','boat','lineside','rider'].includes(kind)){
       voyage.go(kind,0,kind==='park'?4:kind==='coffee'?3:kind==='lineside'?2:undefined)
     }
     for(let i=0;i<26;i++)await wait()
     const native=draw,issue=renderer.render,dx=[],q=[],cost=[],main=[],tri=[]
     let secondary=0,submitted=0
     renderer.render=function(s,c){
       const a=performance.now()
       issue.call(renderer,s,c)
       if(s===scene||s===voyage.scene){
          if(c===cam){main.push(renderer.info.render.calls);tri.push(renderer.info.render.triangles)}
          else secondary++
       }
       submitted+=performance.now()-a
     }
     draw=function(dt,full){
       const a=performance.now()
       native(dt,full)
       cost.push(performance.now()-a)
       q.push(quality)
     }
     try{
       const step=frame
       let last=performance.now(),first=last,base=t
       while((dx.length<56&&last-first<6200)||dx.length<24){
         const now=await wait()
         dx.push(now-last);last=now
       }
       const milliseconds=last-first
       return {kind,frames:frame-step,fps:fixed(1000*dx.length/milliseconds),interval:[fixed(quant(dx,.5)),fixed(quant(dx,.95)),fixed(Math.max(...dx))],
        cpu:fixed(avg(cost)),submit:fixed(submitted/dx.length),scale:fixed(avg(q)),size:[canvas.width,canvas.height],rate:fixed((t-base)*1e3/milliseconds),
        calls:fixed(avg(main)),triK:fixed(avg(tri)/1000),secondary,error:renderer.getContext().getError()}
     }finally{draw=native;renderer.render=issue}
   },kind)
   console.log(JSON.stringify(result));results.push(result)
   assert.ok(result.frames>=22&&result.fps>0&&result.error===0)
 }
 assert.deepEqual(errors,[])
 console.log('PASS',results.length,'views. FPS is per-view headless throughput. Interval in ms is median, 95th percentile, longest.')
})
