// Deterministic passage tests in the actual offline document, with the
// requested time steps independent of Edge's current display frame rate.
const assert=require('node:assert/strict'),{pathToFileURL}=require('url')
if(!process.argv[2])require('./build.cjs')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,500))})
 await p.addInitScript(()=>{
   const raf=window.requestAnimationFrame.bind(window)
   window.requestAnimationFrame=fn=>{if(window.ready&&fn.name==='animate')return -1;return raf(fn)}
 })
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.waitForFunction(()=>window.ready,null,{timeout:72000})
 await p.evaluate(()=>{body.classList.add('clean');paused=false;t=0;hour=12;cycleTime=false;rate=1})
 async function shot(n){
   await p.waitForTimeout(460)
   await p.screenshot({path:'studio/review/access-'+n+'.jpg',quality:94})
 }
 for(const kind of ['dock','road'])for(let i=0;i<4;i++){
   if(kind==='road'){
     await p.evaluate(i=>{voyage.go('causeway',i);draw(.01)},i)
     await p.keyboard.press('Enter')
     for(let j=0;j<=7;j++){
       const state=await p.evaluate(j=>{
         const ride=voyage.trip;t=ride.start+lifts.duration*[0,.29,.61,.768,.806,.88,.947,1.012][j]
         draw(.01);return [voyage.trip.kind,cam.position.y]
       },j)
       assert.equal(state[0],j<7?'path':'roadBase',JSON.stringify(state))
       assert.ok(state[1]>7.8)
       if(!i)await shot('lane'+j)
     }
   }
   for(const down of [false,true]){
     await p.evaluate(([kind,i,down])=>{
       if(kind==='dock'&&!down)voyage.go('dockLift',i)
       else voyage.key({code:'Enter'})
       if(voyage.trip.kind!=='lift'||voyage.trip.down!==down||voyage.trip.index!==i)throw Error('wrong pickup '+voyage.trip.kind)
       draw(0)
     },[kind,i,down])
     const keys=[.15,.98,1.93,2.75,3.46,4.49,5.76,6.7,7.67,8.27,9.28,10.3,11.24]
     let prev=0
     for(let j=0;j<keys.length;j++){
       const state=await p.evaluate(([dt,kind,i])=>{
         t+=dt;draw(dt)
         const lift=lifts.found(kind==='dock',i)
         return [voyage.trip.kind,...cam.position.toArray(),cam.position.y-lift.cage.position.y]
       },[keys[j]-prev,kind,i])
       assert.ok(state.slice(1).every(Number.isFinite)&&Math.abs(state[4]-1.63)<.1,JSON.stringify(state))
       assert.equal(state[0],j<keys.length-1?'lift':kind+(down?'Base':'Top'))
       prev=keys[j]
       if(!i&&!down)await shot(kind+j)
     }
     await p.waitForTimeout(490)
     await p.evaluate(()=>draw(0))
     assert.ok(await p.evaluate(()=>!document.getElementById('interact').hidden))
   }
   console.log(kind,i+1,'round trip passed')
 }
 const checks=await p.evaluate(()=>{
   let rows=[]
   for(let side of [-1,1])for(let i=0;i<6;i++){
     const a=(i+.5)*Math.PI/3,r=221+6.28*side
     overlook(studio.polar(a,r,22.5,11),studio.polar(a,221,21.7),1,true)
     drive(.02);voyage.nearby()
     if(document.getElementById('interact').hidden)throw Error("Missing platform action")
     voyage.key({code:'Enter'})
     const {kind,index}=voyage.trip,state=city.ring(t,index)
     rows.push([kind==='rider',state.station===i,side===state.side,state.open>.97])
   }
   return rows
 })
 assert.equal(checks.length,12);assert.ok(checks.flat().every(Boolean),JSON.stringify(checks))
 assert.deepEqual(errors,[])
 console.log('All 8 lift cars and 12 directional high speed platforms passed')
})
