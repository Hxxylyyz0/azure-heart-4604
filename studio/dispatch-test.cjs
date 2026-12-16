const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
if(!process.argv[2])require('./build.cjs')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,256))})
 p.setDefaultTimeout(16000);p.setDefaultNavigationTimeout(90000)
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.waitForFunction(()=>window.ready,null,{timeout:70000})
 await p.evaluate(()=>{if(!paused)$('play').click();t=0;cycleTime=false;hour=12;draw(0)})
 const key=k=>p.keyboard.press(k),click=q=>p.locator(q).click(),tap=label=>p.getByRole('button',{name:label,exact:true}).click(),shot=async n=>{
  await p.waitForTimeout(430)
  await p.screenshot({path:'studio/review/duty-'+n+'.jpg',quality:95})
 }
 const state=()=>p.evaluate(()=>{const r=voyage.trip;return {mode,kind:r?.kind,index:r?.index,lens:r?.lens,eye:cam.position.toArray(),fov:cam.fov,label:$('journeyInfo')?.textContent,van:bridges.response.vehicle.visible,time:t}})
 await key('6');await tap('空中救援')
 assert.equal((await state()).kind,'rescue')
 await shot('first');await click('#timetable')
 assert.equal(await p.locator('#dutyList .craft').count(),3)
 await shot('board')
 for(let j=0;j<4;j++){
   await p.locator('#dispatch nav button').nth(j).click()
   const count=await p.evaluate(()=>document.querySelectorAll('#dutyList button').length)
   assert.equal(count,12)
   await click('#baseShot')
   let a=await state();assert.equal(a.lens,'base');assert.equal(Math.floor(a.index/3),j)
   if(j===0)await shot('hub')
   await click('#timetable')
   await click('#roofShot')
   assert.equal((await state()).lens,'hospital')
   if(j===2)await shot('ward')
   await click('#timetable')
 }
 for(let i=0;i<12;i++){
   const j=Math.floor(i/3)
   await p.locator('#dispatch nav button').nth(j).click()
   const stage=i%3,before=(await state()).time
   await p.locator('[data-craft="'+i+'"] .quick button').nth(stage).click()
   const a=await state();assert.ok(a.time>before);assert.equal(a.index,i);assert.equal(a.lens,['follow','hospital','transfer'][stage])
   if(i<3){await p.evaluate(n=>{seekWorld(t+n);draw(0,true)},[9,1.52,9.7][i]);await shot('stage'+i)}
   await click('#timetable')
 }
 const followThrough=await p.evaluate(()=>{
   let cuts=0,manual=0
   for(const r of rescue.routes){
     voyage.dispatch.jump(r.i,'next')
     const landing=t+.85+r.leg
     const samples=[[-12,'follow'],[-3.35,'hospital'],[1,'hospital','降落停稳'],
       [3.45,'transfer','厅门开启'],[6,'transfer','转运出厅'],[12.7,'transfer','伸臂对接'],
       [14.5,'transfer','移交样本'],[16.1,'transfer','收回吊臂'],[19.4,'transfer','交接确认'],
       [r.hold-8,'transfer','转运回厅'],[r.hold-2.8,'transfer','厅门关闭'],
       [r.hold-.2,'follow','准备返航'],[r.hold+7,'follow']]
     for(const [offset,lens,phase] of samples){
       t=landing+offset;drive(0)
       const a=voyage.trip,q=rescue.status(r.i,t)
       if(a.lens!==lens||phase&&q.phase!==phase)throw Error('trip '+r.id+' '+offset+' '+a.lens+' '+q.phase)
       cuts++
     }
     voyage.dispatch.jump(r.i,'arrival')
     Array.from($('views').querySelectorAll('button')).find(b=>b.textContent==='跟拍').click()
     t+=10;drive(0)
     if(voyage.trip.lens!=='follow'||voyage.trip.reel)throw Error('manual shot was overridden')
     manual++
   }
   voyage.dispatch.board(3)
   return {cuts,manual}
 })
 console.log('Twelve automatic rescue itineraries',followThrough)
 assert.deepEqual(followThrough,{cuts:156,manual:12})
 await click('#rideRoad')
 assert.equal((await state()).kind,'response')
 await key('r');await shot('road')
 await tap('驾驶室')
 await click('#toIsland')
 await shot('cab')
 await tap('航拍');await shot('aerial')
 await tap('车顶');await click('#toMerge')
 await shot('merge')
 await tap('追车')
 await p.evaluate(()=>{seekWorld(t+11);draw(0,true)})
 await shot('outer')
 const a=await state();assert.match(a.label,/海堤外环/);assert.ok(a.van)
 for(let i=0;i<4;i++){
   await tap('换站 ›')
   const x=await state();assert.equal(x.index,(i+1)%4);assert.equal(x.kind,'response')
   await click('#toIsland')
   await click('#toMerge')
   await p.evaluate(()=>{seekWorld(t+10);draw(0,true)})
   assert.match((await state()).label,/海堤外环/)
 }
 await tap('机坪');assert.equal((await state()).van,false)
 const ward=await p.evaluate(()=>{
   const a=[]
   for(let j=0;j<network.landmarks.filter(l=>l.kind==='hospital').length;j++){
     voyage.go('hospital',j)
     const b=Array.from($('views').querySelectorAll('button')).find(n=>n.textContent==='屋顶机坪')
     if(b){b.click();a.push(Math.floor(voyage.trip.index/3))}
   }
   return a
 })
 assert.deepEqual(ward.sort(),[0,1,2,3]);console.log('All hospital links',ward)
 await key('v');await click('#timetable')
 await p.setViewportSize({width:390,height:844});await shot('mobile')
 await p.locator('#dutyList .craftName').nth(2).click()
 await shot('mobile-follow')
 await key('r');await shot('mobile-road')
 await key('g');await p.locator('#districts button').last().click();await shot('mobile-guide')
 await click('[data-dest="base"]')
 assert.equal((await state()).lens,'base')
 const matrix=await p.evaluate(()=>{
   let time=t,poses=0
   for(let i=0;i<12;i++)for(let lens of ['follow','pad','deck','base','hospital','transfer','roof']){
     voyage.dispatch.showAir(i,lens);drive(0)
     const v=rescue.view(i,t,1,lens)
     if(!Number.isFinite(cam.position.x)||v.eye.distanceTo(cam.position)>.0001||Math.abs(cam.fov-v.fov)>2)throw Error('camera '+i+' '+lens)
     poses++
   }
   for(let i=0;i<4;i++)for(let mode of ['cab','chase','roof','aerial']){
     voyage.dispatch.ride(i,mode)
     const r=voyage.trip.route
     for(let k=0;k<110;k++){
       t=r.startTime+r.duration*k/100;drive(0)
       if(!bridges.response.vehicle.visible||cam.position.distanceTo(r.sample(t).position)>(mode==='aerial'?224:14))throw Error('support vehicle '+i+' '+mode+' '+k)
       poses++
     }
   }
   changeMode(0,true)
   return {poses,van:bridges.response.vehicle.visible}
 })
 console.log('integrated cameras',matrix)
 assert.equal(matrix.poses,1844);assert.equal(matrix.van,false);assert.deepEqual(errors,[])
 console.log('12 aircraft, four flight boards, four hospital links, four merges, 1844 shots and mobile passed')
})
