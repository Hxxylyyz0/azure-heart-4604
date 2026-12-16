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
 await p.evaluate(()=>{body.classList.add('clean');paused=false;t=0;hour=12;cycleTime=false;rate=4})
 async function shot(n){
   await p.waitForTimeout(460)
   await p.screenshot({path:'studio/review/trip-'+n+'.jpg',quality:94})
 }
 for(let n=0;n<4;n++){
   await p.evaluate(i=>{voyage.go('platform',i);draw(.05);voyage.board(i);draw(0)},n)
   for(const leave of [false,true]){
    if(leave)await p.evaluate(()=>{voyage.board(callAt.index,true);draw(0)})
    let open=false,dt0=0
    const frames=leave?[.16,.6,1.13,1.61,2.06,2.61,3.21]:[.21,.65,1.05,1.36,2.01,2.49,2.98,3.51,3.86,4.34]
    for(let i=0;i<frames.length;i++){
      const now=frames[i]
      const status=await p.evaluate(({dt,n})=>{
        t+=dt
        if(!voyage.transferring)service(rate*dt)
        draw(dt)
        const v=train.cars[train.access.car].worldToLocal(cam.position.clone())
        return {mode,where:v.toArray(),amount:train.doorAmount,s,mark:wharves[n]+24.15,trip:voyage.trip?.kind,time:callAt?.clock}
      },{dt:now-dt0,n})
      dt0=now
      assert.ok(Math.abs(status.s-status.mark)<.001,JSON.stringify(status))
      if(status.amount>.995)open=true
      if(!leave&&status.where[0]>-2.12)assert.ok(open,JSON.stringify(status))
      if(i===frames.length-1)assert.ok(leave?status.trip==='platform':status.mode===1,JSON.stringify(status))
      if(n===0)await shot((leave?'return':'board')+i)
      if(n>0&&!leave&&i===5)await shot('dock'+n)
    }
    assert.ok(open);console.log('Dock',n+1,leave?'alighted':'boarded')
   }
   const end=await p.evaluate(()=>{service(3.08);draw(0);return [train.doorAmount,rolling]})
   assert.ok(end[0]===0&&end[1]>0)
 }
 // Walk, do not teleport, through doors on every axis in both directions.
 for(let i=0;i<6;i++){
   const entry=await p.evaluate(i=>{
      voyage.go('gate',i)
      buttons.add('KeyW')
      for(let n=0;n<60&&!voyage.underground;n++){drive(.06);voyage.nearby()}
      buttons.clear()
      return [voyage.underground,voyage.trip.index,flyPos.toArray()]
   },i)
   assert.deepEqual(entry.slice(0,2),[true,i],JSON.stringify(entry))
   if(!i){await p.evaluate(()=>draw(0));await shot('hall')}
   await p.waitForTimeout(610)
   const exit=await p.evaluate(i=>{
     buttons.add('KeyS')
     for(let j=0;j<50&&voyage.underground;j++){drive(.05);voyage.nearby()}
     buttons.clear()
     return [voyage.underground,voyage.trip.index,flyPos.toArray()]
   },i)
   assert.deepEqual(exit.slice(0,2),[false,i],JSON.stringify(exit))
   await p.waitForTimeout(650)
   console.log('Tree gate',i+1,'OK')
 }
 assert.deepEqual(errors,[])
 console.log('All 4 platform transfers & 6 two-way tree gates passed')
})
