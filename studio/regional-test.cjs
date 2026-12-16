// Offline round trips with the real guide, transport bar and input bindings.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.context().setOffline(true)
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.waitForFunction(()=>window.ready,{},{timeout:115000})
 await p.keyboard.press('p')
 assert.equal(await p.evaluate(()=>paused),true)
 const cdp=await p.context().newCDPSession(p),views=p.locator('#views')
 const state=()=>p.evaluate(()=>{
   const roll=$('views'),v=roll.querySelector('[aria-pressed=true]'),r=v?.getBoundingClientRect(),b=roll.getBoundingClientRect(),trip=voyage.trip
   const x=r?.x+r?.width/2,y=r?.y+r?.height/2
   return {
     kind:boatIndex>=0?'boat':trip?.kind,index:boatIndex>=0?boatIndex:trip?.index,
     name:v?.textContent,lens:boatIndex>=0?vesselView:trip?.lens,inRoom:inFerry()||voyage.inBus,
     pose:cam.position.toArray().concat(cam.quaternion.toArray(),cam.fov),paused,t,
     selected:r&&r.left>=b.left-2&&r.right<=b.right+2&&y>=0&&y<innerHeight&&x>0&&x<innerWidth,
     overflow:document.documentElement.scrollWidth>innerWidth+1,gl:renderer.getContext().getError()
   }
 })
 const click=async name=>views.getByRole('button',{name,exact:true}).click()
 let checked=0
 const verify=async(kind,index,name,lens=null)=>{
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
   const a=await state()
   assert.equal(a.kind,kind,JSON.stringify(a))
   assert.equal(a.index,index,JSON.stringify(a));assert.equal(a.gl,0)
   assert(a.paused&&!a.overflow&&a.pose.every(Number.isFinite),JSON.stringify(a))
   if(name){
     assert.equal(a.name,name);assert.equal(a.lens,lens)
     assert.equal(a.inRoom,kind==='bus'?lens!=='road':lens==='saloon'||lens==='berth')
     assert.ok(a.selected,JSON.stringify(a))
   }
   checked++
   return a
 }
 const route=async id=>{
   await p.keyboard.press('g')
   await p.locator('#districts button').nth(2).click()
   await p.locator('#destinations [data-dest="'+id+'"]').click()
 }
 const photo=async id=>{await p.waitForTimeout(320);await p.screenshot({path:path.join(__dirname,'review','regional-'+id+'.jpg'),quality:94})}
 const tap=async name=>{
   const b=views.getByRole('button',{name,exact:true})
   await b.scrollIntoViewIfNeeded()
   const [x,y]=await b.evaluate(v=>{const b=v.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   await p.waitForTimeout(100)
 }
 const sizes=[[1440,900],[390,844],[844,390],[320,568]]
 for(const [width,height] of sizes){
   await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:width<1000})
   await p.setViewportSize({width,height})
   await p.evaluate(()=>{t=12.16;hour=13.2;weather.set(0,true);cycleTime=false})
   await route('bus')
   const pos=await verify('bus',0,'前排','front')
   await p.keyboard.press('ArrowRight');await verify('bus',0,'靠窗','side')
   if(width<1000)await tap('客厢');else await click('客厢')
   const salon=await verify('bus',0,'客厢','saloon')
   assert.notDeepEqual(salon.pose,pos.pose)
   if(width===1440||width===390)await photo('coach'+width)
   await p.keyboard.press('ArrowRight');await verify('bus',0,'路景','road')
   await p.keyboard.press('ArrowRight');await verify('bus',0,'前排','front')
   await p.keyboard.press('ArrowLeft');await verify('bus',0,'路景','road')
   await click('换线路 ›');await verify('bus',1,'路景','road')
   await click('看大桥');await verify('bridge',1)
   await click('乘巴士');await verify('bus',1,'前排','front')
   if(width===1440){
     const result=await p.evaluate(()=>{
       const bus=scene.getObjectByName('B02 · 环湾交通'),blade=bus.getObjectByName('雨刷 1')
       const step=(at,rain)=>{weather.set(rain,true);t=at;draw(0);return [blade.rotation.x,voyage.trip.drive,bus.visible]}
       const dry=step(.66,0),a=step(0,2),b=step(.66,2),c=step(.66,2),d=step(19.64,2)
       return {dry,a,b,c,d}
     })
     console.log('Wiper, engine, visible',result)
     assert(result.b[2]&&Math.abs(result.a[0]-result.b[0])>.6)
     assert(Math.abs(result.dry[0]-result.a[0])<1e-5)
     assert.deepEqual(result.b,result.c)
     await photo('wash')
   }
   await route('boat')
   await verify('boat',0,'跟船','wake')
   await p.keyboard.press('ArrowRight');await verify('boat',0,'甲板','deck')
   await p.keyboard.press('ArrowRight');await verify('boat',0,'客舱','saloon')
   if(width<1000)await tap('临窗');else await click('临窗')
   const a=await verify('boat',0,'临窗','berth')
   if(width===390||width===1440)await photo('ferry'+width)
   const b=await state()
   assert.equal(a.t,b.t)
   assert.deepEqual(a.pose,b.pose)
   await p.keyboard.press('ArrowRight');await verify('boat',0,'跟船','wake')
   await p.keyboard.press('ArrowLeft');await verify('boat',0,'临窗','berth')
   await click('换航线 ›');await verify('boat',1,'临窗','berth')
   await click('海上月台');await verify('platform',1)
   await click('乘渡船');await verify('boat',1,'甲板','deck')
   await p.keyboard.press('1')
   await p.keyboard.press('9');await click('乘渡船');await verify('boat',0,'甲板','deck')
   await p.keyboard.press('1')
   console.log('PASS connection',width,height,checked)
 }
 const t0=await p.evaluate(()=>t)
 await p.keyboard.press('p')
 await p.waitForFunction(a=>t>a,t0)
 assert.deepEqual(errors,[])
 console.log('Verified',checked,'bus, ferry, bridge and pier views with keyboard, pointer and touch')
})
