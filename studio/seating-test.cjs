// Regression run on the distributed HTML, with all external requests blocked.
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
if(!process.argv[2])require('./build.cjs')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,240))})
 p.setDefaultTimeout(30000);p.setDefaultNavigationTimeout(90000)
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.waitForFunction(()=>window.ready,null,{timeout:65000})
 await p.evaluate(()=>{if(!paused)$('play').click();cycleTime=false;hour=12;s=-138;t=0;draw(0)})
 const key=k=>p.keyboard.press(k),click=q=>p.locator(q).click(),shot=async name=>{
  await p.waitForTimeout(405)
  await p.screenshot({path:'studio/review/seat-'+name+'.jpg',quality:93})
 }
 const current=()=>p.evaluate(()=>seating.current()?.id+' '+seating.car())
 const check=async()=>{
  const problems=await p.evaluate(()=>{
    const l=document.querySelector('#berth'),r=l.getBoundingClientRect()
    return Array.from(document.querySelectorAll('#seatLayout button,#seatCars button')).filter(n=>{
      const b=n.getBoundingClientRect()
      return b.left<r.left||b.right>r.right||n.clientWidth<n.scrollWidth-1||b.height<22
    }).map(v=>v.textContent)
  })
  assert.deepEqual(problems,[])
 }
 await key('2');await key('b');await shot('ticket');await check()
 assert.equal(await p.locator('.chair').count(),56)
 await click('[data-car="0"]')
 assert.equal(await p.locator('.chair').count(),48)
 await click('[data-id="01A"]')
 assert.equal(await current(),'01A 0');await shot('sea-1A')
 await click('#chooseSeat');await click('[data-car="3"]');await click('[data-id="14D"]')
 assert.equal(await current(),'14D 3');await shot('sea-14D')
 await key('z')
 assert.equal(await p.evaluate(()=>seatMode),0)
 await key('b');await click('[data-car="1"]');await click('[data-id="07B"]')
 await shot('sea-7B')
 await key('b');await click('#seatStand')
 assert.equal(await p.evaluate(()=>seatMode),0)
 // physical ray below the horizon, selected on a real cushion
 const realClick=async name=>{
  const hit=await p.evaluate(()=>{
    pan=dragYaw=.93;tilt=dragPitch=-.43;draw(0,true)
    for(let d=0;d<340;d+=14)for(let [x,y] of [[d*.4,d],[-d*.4,d],[d,-d*.2],[-d,-d*.2],[0,d],[0,-d]]){
      x+=innerWidth/2;y+=innerHeight/2
      const h=seating.pick(x,y)
      if(h)return {x,y,id:h.id,car:h.car}
    }
  })
  assert.ok(hit,name+' seat pick')
  await p.mouse.move(hit.x,hit.y)
  await shot(name+'-before')
  await p.mouse.click(hit.x,hit.y)
  assert.equal(await current(),hit.id+' '+hit.car)
  await shot(name+'-after')
  console.log(name,'physical pointer',hit.id,'in car',hit.car+1)
 }
 await realClick('sea')
 const stats=await p.evaluate(()=>{
   const log=[],camSet=new Set(),bad=[],check=q=>{
     seating.select(q.car,q.id,true);drive(0)
     const origin=cam.position,v=cam.getWorldDirection(new T.Vector3())
     const id=q.car+'-'+q.id
     const expected=train.cars[q.car].localToWorld(new T.Vector3(q.x,q.y,q.z))
     if(origin.distanceTo(expected)>.0041||!Number.isFinite(v.x)||seating.car()!==q.car||carNo()!==q.car+1||walkZ<train.coach.minZ-.001||walkZ>train.coach.maxZ+.001)bad.push(id)
     camSet.add(origin.toArray().map(n=>n.toFixed(3)).join('.'))
   }
   for(let rows of seating.sea){log.push(rows.length);for(let q of rows)check(q)}
   return {log,bad,unique:camSet.size}
 })
 console.log('sea seat audit',JSON.stringify(stats))
 assert.deepEqual(stats.log,[48,56,56,56])
 assert.equal(stats.unique,216);assert.deepEqual(stats.bad,[])
 await key('7')
 await p.getByText('车内',{exact:true}).click()
 await shot('metro-stand')
 await key('b');await shot('metro-chart');await check()
 assert.equal(await p.locator('.chair').count(),16)
 await click('[data-car="5"]');await click('[data-id="07B"]')
 assert.equal(await current(),'07B 5')
 await shot('metro-07B')
 await key('z')
 await realClick('metro')
 const counts=await p.evaluate(()=>{
  const positions=new Set(),bad=[];let seatN=0
  for(let index=0;index<6;index++){
    voyage.go('rider',index)
    for(let c=0;c<6;c++)for(let q of city.metro.seats(c)){
      seating.select(c,q.id,true);drive(0)
      let target=city.metro.sit(t,index,c,q.id)
      if(!voyage.inMotion||seating.car()!==c||!Number.isFinite(cam.position.x)||cam.position.distanceTo(target.eye)>.002)bad.push([c,q.id])
      positions.add(cam.position.toArray().map(n=>n.toFixed(4)).join(','))
      seatN++
    }
  }
  return {seatN,unique:positions.size,bad}
 })
 console.log('metro seat audit',JSON.stringify(counts));assert.equal(counts.seatN,576);assert.equal(counts.unique,576);assert.deepEqual(counts.bad,[])
 await key('z')
 const walk=await p.evaluate(()=>{
   const path=[],tr=voyage.trip
   buttons.add('KeyW')
   for(let n=0;n<353;n++){drive(.084);if(path.at(-1)!==tr.walk.car)path.push(tr.walk.car)}
   buttons.clear();drive(.05)
   return {path,locked:tr.locked}
 })
 assert.deepEqual(walk,{path:[5,4,3,2,1,0],locked:true})
 await p.getByText('下一站',{exact:true}).click()
 await p.evaluate(()=>draw(0))
 await key('Enter')
 await p.waitForFunction(()=>voyage.trip?.kind==='station')
 await shot('metro-platform')
 await key('Enter')
 await p.waitForFunction(()=>voyage.trip?.kind==='rider'&&!voyage.trip.passage)
 assert.equal(await p.evaluate(()=>seating.car()),0)
 // Shift through both directions at all stations, including animated crossings.
 const paths=await p.evaluate(()=>{
   const done=[]
   for(let index=0;index<6;index++)for(let car=0;car<6;car++){
     voyage.go('rider',index)
     seating.select(car,'06A',true)
     document.querySelector('#views button[title*="下车"]').click()
     let z=voyage.trip,p=city.ring(t,index),clear=true
     while(z.passage&&voyage.trip===z){
       t+=.04;drive(.04)
       if(city.ring(t,index).open<.97)clear=false
     }
     if(voyage.trip.kind!=='station'||voyage.trip.index!==p.station||voyage.trip.car!==car)throw Error('wrong platform')
     voyage.nearby();voyage.key({code:'Enter'})
     z=voyage.trip
     if(z.kind!=='rider'||city.ring(t,z.index).side!==p.side||z.walk.car!==car)throw Error('wrong boarding '+[index,car,z.kind,z.index,z.walk?.car])
     while(z.passage){t+=.04;drive(.04);if(city.ring(t,z.index).open<.97)clear=false}
     if(!clear)throw Error('closed door')
     done.push([index,car])
   }
   return done.length
 })
 console.log('alighting and boarding pairs',paths);assert.equal(paths,36)
 for(const [w,h] of [[390,844],[844,390],[320,568],[720,600],[1024,768],[1366,760]]){
   await p.setViewportSize({width:w,height:h})
   await key('2');await key('b');await check()
   if(w<900)await shot('s-'+w)
   await key('Escape')
   await p.evaluate(()=>voyage.go('rider',0))
   await key('b');await check()
   if(w<900)await shot('m-'+w)
   await key('Escape')
 }
 assert.deepEqual(errors,[])
 console.log('All 792 seats, 2 physical picks, 6-car walk, 36 paired crossings and 12 layouts passed')
})
