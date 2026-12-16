// Offline two-ended ferry verification. Optional prints use the real camera.
// node studio/docklens-views.cjs studio/review/docklensA.html docklensA
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const save=process.argv[3]||''
if(save&&!/^docklens[A-Za-z0-9]+$/.test(save))throw Error('Use a local docklens name.')
const folder=path.join(__dirname,'review',save)
if(save)fs.mkdirSync(folder,{recursive:true})
require('./browser.cjs')(async p=>{
 const errors=[],fail=(msg)=>errors.push(msg)
 p.on('pageerror',e=>fail(e.message))
 p.on('console',m=>{if(m.type()==='error')fail(m.text())})
 await p.context().setOffline(true)
 await p.setViewportSize({width:1440,height:810})
 await p.addInitScript(()=>{
   const loop=requestAnimationFrame.bind(window)
   window.requestAnimationFrame=fn=>fn.name==='animate'?0:loop(fn)
 })
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.evaluate(async()=>{
   await stockReady
   await Promise.all(scene.userData.envSkies.map(tex=>tex.image?.decode?.()))
   paused=true;cycleTime=false;quality=1;resize();weather.set(0,true)
   hour=14.1;t=31.9+3.74;animate(0)
 })
 const cdp=await p.context().newCDPSession(p)
 let count=0,frames=0
 const press=code=>p.keyboard.press(code)
 const verify=async(id,route=0,still=false)=>{
   const result=await p.evaluate(still=>{
     if(still)draw(0,true)
     const roll=$('views'),active=roll.querySelector('[aria-pressed=true]')
     const selected=active?.textContent,r=active?.getBoundingClientRect(),b=roll.getBoundingClientRect()
     return {id:vesselView,route:boatIndex,selected,safe:!!r&&r.left>=b.left-2&&r.right<=b.right+2,
       isInside:inFerry(),clock:t,paused,width:innerWidth,noOverflow:document.documentElement.scrollWidth<=innerWidth+1,
       gl:renderer.getContext().getError(),eye:cam.position.toArray(),now:vesselState}
   },still)
   assert.equal(result.id,id,JSON.stringify(result))
   assert.equal(result.route,route)
   assert.equal(result.selected,{citydeck:'内城侧',deck:'甲板',wake:'跟船',saloon:'客舱',berth:'临窗'}[id])
   assert.equal(result.isInside,id==='saloon'||id==='berth')
   assert(result.safe&&result.paused&&result.noOverflow&&!result.gl,JSON.stringify(result))
   count++
   return result
 }
 const click=async name=>p.locator('#views').getByRole('button',{name,exact:true}).click()
 const tap=async name=>{
   const b=p.locator('#views').getByRole('button',{name,exact:true})
   await b.scrollIntoViewIfNeeded()
   const [x,y]=await b.evaluate(v=>{const r=v.getBoundingClientRect();return [r.x+r.width*.5,r.y+r.height*.5]})
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   await p.waitForTimeout(80)
 }
 async function shot(name,i,side,age,day,wet=0,samples=3){
   const image=await p.evaluate(([i,side,age,day,wet,samples])=>{
     hour=day;weather.set(wet,true)
     const leg=34.2+i*.82
     t=(2+side)*leg-[2.3,14,26,36][i]+age
     harbor(i,true,side?'citydeck':'deck')
     if(samples>1)optics.photo.capture(()=>draw(0,true),samples,false)
     else draw(0,true)
     return {state:vesselState,gl:renderer.getContext().getError(),w:canvas.width,h:canvas.height,
       img:canvas.toDataURL('image/jpeg',.965).split(',')[1]}
   },[i,side,age,day,wet,samples])
   const n=Buffer.from(image.img,'base64')
   assert.equal(image.gl,0)
   assert(n.length>26000,name+' too small')
   if(age>=2.207&&age<6.872){
     assert(side?image.state.includes('内城码头'):image.state.includes('站 · '),image.state)
   }
   fs.writeFileSync(path.join(folder,name+'.jpg'),n)
   console.log(++frames,name,image.state,image.w,image.h)
 }
 if(save){
   for(let i=0;i<4;i++)for(let end of [0,1])await shot((end?'city':'rail')+i,i,end,3.95,[13.5,18.65,22,15.5][i],i===3?2:0)
   for(let [name,age] of [['inbound',-3.62],['landing',1.62],['sliding',2.57],['closing',6.43],['depart',8.6],['underway',16.35]]){
     await shot(name,0,1,age,13.5)
   }
   await shot('azure',1,1,10.6,18.4)
   await shot('rain',2,1,2.7,20.38,2)
 }
 for(const [width,height] of [[1440,810],[390,844],[844,390],[320,568]]){
   const mobile=width<1100
   await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:mobile})
   await p.setViewportSize({width,height})
   await p.evaluate(()=>{resize();weather.set(0,true);hour=13.4;t=31.9+3.76;harbor(0,true);draw(0,true)})
   await verify('wake')
   for(let [key,id] of [['ArrowRight','deck'],['ArrowRight','saloon'],['ArrowUp','saloon'],['ArrowRight','berth'],
     ['ArrowDown','berth'],['ArrowRight','wake'],['ArrowLeft','berth'],['ArrowLeft','saloon'],['ArrowLeft','deck']]){
     await press(key);await verify(id)
   }
   if(mobile)await tap('内城侧');else await click('内城侧')
   const one=await verify('citydeck',0,true)
   assert.equal(one.now,'内城码头 · 上下客')
   await press('ArrowUp');const back=await verify('deck',0,true)
   assert.notDeepEqual(one.eye,back.eye)
   await press('ArrowDown');const two=await verify('citydeck',0,true)
   assert.equal(one.clock,two.clock)
   assert.deepEqual(one.eye,two.eye)
   await press('ArrowRight');await verify('saloon')
   await press('ArrowLeft');await verify('deck')
   await press('ArrowUp');await verify('citydeck')
   await press('ArrowLeft');await verify('wake')
   await press('ArrowRight');await press('ArrowDown');await verify('citydeck')
   await click('换航线 ›');await verify('citydeck',1,true)
   await click('甲板');await verify('deck',1,true)
   if(save&&width===390)await shot('vertical',1,1,4.5,13.5)
   console.log('Ferry controls OK',width,height,count)
 }
 assert.deepEqual(errors,[])
 console.log('OK',count,'live controls,',frames,'frames, 4 aspect ratios')
})
