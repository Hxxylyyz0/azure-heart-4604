const assert=require('node:assert/strict'),{pathToFileURL,fileURLToPath}=require('node:url')
const path=require('node:path')
require('./browser.cjs')(async p=>{
 const problems=[]
 p.on('pageerror',e=>problems.push(e.message))
 p.on('console',msg=>{if(msg.type()==='error')problems.push(msg.text())})
 const target=path.resolve(process.argv[2]||'海上都市.html')
 p.on('request',r=>{
  const u=r.url()
  if(/^file:/.test(u)&&fileURLToPath(u)===target)return
  if(!/^(data:|blob:|about:)/.test(u))problems.push('Unexpected local or remote dependency '+u.slice(0,260))
 })
 await p.context().setOffline(true)
 await p.goto(pathToFileURL(target).href)
 await p.waitForFunction(()=>window.ready===true)
 const click=selector=>p.locator(selector).click({timeout:6500})
 await p.waitForTimeout(790)
 await click('#sound');await click('#play')
 const facts=await p.evaluate(()=>{
    const tree=scene.getObjectByName('源之大树 · 斯布林蒂')
    const leaf=scene.getObjectByName('源之大树 · 叶脉光导')
    const tower=tree.localToWorld(new T.Vector3(0,286,0)).toArray()
    const anchors=islands.stations.map(x=>x.position.toArray().map(n=>Math.round(n)||0))
    const visits=[]
    for(let i=0;i<6;i++){
      let states=new Set(),range=[1e8,0],prev,delta=0
      for(let j=0;j<165*5;j++){
        const {position,target,state}=air.follow(j*.2,i)
        states.add(state)
        const d=Math.hypot(target.x+870,target.z)
        range[0]=Math.min(d,range[0]);range[1]=Math.max(d,range[1])
        if(prev)delta=Math.max(delta,prev.distanceTo(position))
        prev=position
      }
      visits.push([states.size,...range.map(Math.round),+delta.toFixed(2)])
    }
    const dwell=[]
    const start=s
    for(let n=0;n<4;n++){
      callAt=null;s=wharves[n]-45
      let stopped=0
      for(let j=0;j<990;j++){service(1/30);if(!rolling)stopped++}
      dwell.push([stopped,s>wharves[n]+95])
    }
    s=start;callAt=null;rolling=1
    return {tower,leaves:leaf.count,anchors,visits,dwell}
 })
 console.log(facts)
 assert(facts.leaves>500&&facts.tower[0]===-870&&facts.tower[1]>440)
 assert.deepEqual(facts.anchors,[[1030,0,0],[-870,0,-1900],[-2770,0,0],[-870,0,1900]])
 assert(facts.visits.every(([count,min,max,delta])=>count===5&&min<530&&max>=1077&&delta<15))
 assert(facts.dwell.every(([frames,passed])=>frames>=208&&passed))
 const press=key=>p.keyboard.press(key)
 // Mark the two native key events in the page's own render clock. A
 // wall-clock delay alone doesn't imply a frame was drawn on a cold view.
 await p.evaluate(()=>{
   window.gangwayEvents=[]
   for(const name of ['keydown','keyup'])addEventListener(name,e=>{
     if(e.repeat||!['KeyW','KeyS'].includes(e.code))return
     gangwayEvents.push([e.type,e.code,frame,walkZ,mode,seatMode,Math.round(performance.now())])
   })
 })
 async function walk(key,warm){
   await p.keyboard.down(key)
   try{
     await p.waitForTimeout(350)
     if(warm)await p.waitForFunction(()=>frame>=gangwayEvents.at(-1)[2]+2,undefined,{timeout:6000})
   }finally{await p.keyboard.up(key)}
   const [start,end]=await p.evaluate(()=>gangwayEvents.slice(-2))
   console.log('Aisle '+(warm?'ready':'entry'),JSON.stringify([start,end]))
   assert.equal(start[0],'keydown');assert.equal(end[0],'keyup')
   assert.equal(start[1],key==='w'?'KeyW':'KeyS');assert.equal(end[1],start[1])
   for(const q of [start,end])assert.deepEqual(q.slice(4,6),[1,0])
   if(warm)assert.ok(end[2]-start[2]>=2)
   if(end[2]===start[2]){
     assert.ok(!warm)
     assert.equal(end[3],start[3])
     await p.waitForFunction(z=>walkZ<z,start[3],{timeout:6000})
     const moved=await p.evaluate(()=>walkZ)
     assert.ok(moved<start[3])
     await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))
     assert.equal(await p.evaluate(()=>walkZ),moved)
     console.log('Entry press released between frames and integrated exactly once.')
   }else assert.ok(key==='w'?end[3]<start[3]:end[3]>start[3])
 }
 await press('2')
 await walk('w',false)
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))
 const z=await p.evaluate(()=>walkZ)
 await walk('w',true)
 const forward=await p.evaluate(()=>walkZ)
 assert(forward<z)
 await walk('s',true)
 const released=await p.evaluate(()=>walkZ)
 assert(released>forward)
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))
 assert.equal(await p.evaluate(()=>walkZ),released)
 console.log('Cabin key events, forward, reverse and stop after release verified')
 await require('./keysteps.cjs')(p)
 await click('#views button:text-is("临窗座位")');assert.equal(await p.evaluate(()=>seatMode),1)
 assert.ok(await p.isVisible('#keepsake'))
 await click('#views button:text-is("驾驶室")');assert.equal(await p.evaluate(()=>seatMode),2)
 assert.equal(await p.locator('#keepsake').count(),0)
 console.log('Gangway, window seat, keepsake action and cab verified by name')
 await press('5')
 await click('#pins button:nth-child(5)')
 await click('#views button:nth-child(2)');assert.equal(await p.evaluate(()=>landmark),5)
 for(let i=0;i<4;i++){
    await press('5');await click('#pins button:nth-child('+(i+1)+')')
    assert.equal(await p.evaluate(()=>landmark),i)
 }
 await click('#views button:last-child')
 const patrolId=await p.evaluate(()=>orbitCar)
 assert(patrolId>=0)
 await click('#views button:last-child')
 assert.equal(await p.evaluate(()=>orbitCar),(patrolId+1)%24)
 await p.keyboard.down('Space');await p.waitForFunction(()=>orbitCar===-1);await p.keyboard.up('Space')
 await press('5');await click('#pins button:nth-child(7)')
 await click('#views button:nth-child(3)');assert.equal(await p.evaluate(()=>landmark),16)
 await click('#views button:nth-child(3)');assert.equal(await p.evaluate(()=>landmark),17)
 await press('6');await click('#play')
 for(let j=1;j<=6;j++){
   await click('#views button:has-text("切换飞船")');assert.equal(await p.evaluate(()=>shipIndex),j%6)
 }
 await click('#route');await click('#platform');assert.equal(await p.evaluate(()=>landmark>=10),true)
 await click('#route');await click('#ferry');assert.equal(await p.evaluate(()=>boatIndex>=0),true)
 await press('3')
 const shots=await p.evaluate(()=>{
    paused=true
    return sequence.map((v,i)=>{film=i*12+6;draw(1/30);return [v,cam.position.y,(optics.enabled?optics.stats:renderer.info.render).triangles,renderer.getContext().getError()]})
 })
 for(const [id,y,tris,err] of shots){
   assert(Number.isFinite(y)&&(id===27?y< -1.4&&y> -5:y>0)&&tris>40000&&err===0,JSON.stringify({id,y,tris,err}))
 }
 console.log('Film',shots.map(x=>x[0]))
 await p.setViewportSize({width:430,height:860})
 await press('5');await p.waitForTimeout(360)
 for(let i=0;i<4;i++)assert(await p.locator('#pins button').nth(i).isVisible())
 await click('#pins button:nth-child(1)');assert.equal(await p.evaluate(()=>landmark),0)
 await press('1');await click('#route');await click('#ferry')
 await click('#sound');assert.deepEqual(problems,[])
 console.log('PASS standalone, city geometry, flights, 4 stops, '+shots.length+' shots, mobile, desktop, controls, audio')
}).catch(e=>{console.error(e);process.exitCode=1})
