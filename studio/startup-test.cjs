const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
if(!process.argv[2])require('./build.cjs')
require('./browser.cjs')(async p=>{
 const errors=[],requests=[]
 p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
 await p.context().setOffline(true)
 await p.addInitScript(()=>{
   window.__curtain=[];window.__boardingVisits=[]
   const track=new MutationObserver(entries=>{
     for(const e of entries){
       const bar=e.target
       if(!bar.matches('#boot .tide')||e.oldValue===null)continue
       window.__boardingVisits.push([Number(e.oldValue),Number(bar.getAttribute('aria-valuenow')),
         Number(bar.getAttribute('aria-valuemax')),getComputedStyle(bar.parentElement).pointerEvents])
     }
   })
   track.observe(document,{subtree:true,attributeFilter:['aria-valuenow'],attributeOldValue:true})
   new PerformanceObserver(list=>{for(const e of list.getEntries())window.__curtain.push([e.entryType,e.name,Math.round(e.startTime),Math.round(e.duration)])}).observe({entryTypes:['paint','longtask']})
 })
 const t=Date.now()
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href,{waitUntil:'load'})
 const loaded=Date.now()-t
 await p.waitForFunction(()=>window.ready===true,null,{timeout:93000})
 const elapsed=Date.now()-t
 await p.waitForTimeout(1050)
 let info=await p.evaluate(()=>{
  let heap=performance.memory
  const clocks=performance.getEntriesByType('navigation')[0]
  return {milestones:[clocks.responseEnd,clocks.domInteractive,clocks.domComplete,clocks.loadEventEnd].map(Math.round),
    timing:__curtain.slice(0,26),heap:heap?Math.round(heap.usedJSHeapSize/1048576):null,
    resources:performance.getEntriesByType('resource').map(e=>e.name.split(':')[0]).slice(0,10),
    pictures:document.images.length,shaderPrograms:renderer.info.programs.length,
    geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures,source:document.title}
 })
 const bar=await p.evaluate(()=>__boardingVisits)
 assert.ok(bar.length>=7)
 assert.deepEqual(bar.map(r=>r[0]),bar.map((_,i)=>i))
 assert.ok(bar.every(([,v,limit])=>limit===bar.length&&v>0&&v<=limit))
 assert.equal(bar.at(-1)[1],bar.length)
 assert.equal(bar[0][3],'auto');assert.equal(bar.at(-1)[3],'none')
 console.log('Ready indicator completed',bar.length,'real steps before releasing input')
 console.log('Cold page loaded at',loaded,'ms, ready at',elapsed,'ms. Timings and renderer',JSON.stringify(info))
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
 assert.equal(await p.locator('#boot').count(),0)
 console.log('Offline start and all inline assets passed')
})
