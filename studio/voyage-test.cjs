// Run from the project directory. All interactions run against the offline document.
const assert=require('node:assert/strict'), fs=require('fs'),{pathToFileURL}=require('url')
if(!process.argv[2])require('./build.cjs')
const url=pathToFileURL(process.argv[2]||'海上都市.html').href
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,333))})
 await p.goto(url);await p.waitForFunction(()=>window.ready===true,null,{timeout:72000})
 await p.evaluate(()=>{paused=true;cycleTime=false;hour=12;s=-102;t=0;draw(0)})
 const pause=ms=>p.waitForTimeout(ms),key=k=>p.keyboard.press(k),click=id=>p.locator(id).click({timeout:5500})
 const within=async()=>await p.evaluate(()=>({under:voyage.underground,trip:voyage.trip?.kind,mode,open:voyage.isOpen,index:voyage.trip?.index,cam:cam.position.toArray().map(q=>+q.toFixed(1)),status:document.querySelector('#journeyInfo')?.textContent}))
 async function shot(n){
   await pause(455)
   console.log(n,JSON.stringify(await within()))
   await p.screenshot({path:'studio/review/route-'+n+'.jpg',quality:92})
 }
 await key('g');await shot('guide')
 await click('[data-dest=gate]');await shot('root')
 await key('Enter');await p.waitForFunction(()=>voyage.underground,null,{timeout:14000});await shot('underground')
 await p.getByRole('button',{name:'下一展区 ›'}).click();await shot('memory')
 await p.getByRole('button',{name:'看出口'}).click();await shot('exit')
 await key('Enter');await shot('back');assert.equal((await within()).under,false)
 await key('7');await shot('rail')
 await p.getByRole('button',{name:'车内',exact:true}).click();await shot('rider')
 await p.getByRole('button',{name:'去站台'}).click();await shot('station')
 await p.getByRole('button',{name:'乘坐高铁',exact:true}).click();assert.equal((await within()).trip,'rider')
 await key('9');await shot('platform');await p.getByRole('button',{name:'走到月台'}).click()
 await p.evaluate(()=>{t+=4.5;draw(.017)});await shot('walk')
 await p.evaluate(()=>{t+=34;draw(.017)});await shot('end')
 await key('0');await shot('sea')
 const seen=await p.evaluate(()=>{
   const list=[]
   let total=0,min=Infinity
   const anchors=marineLife.rocks.filter(p=>p[2]===21)
   let opening
   for(let q=0;q<200;q++){
     const waters=whale.waters(q)
     if(q===0)opening=waters[34]
     total+=waters.length
     for(const [x,z] of waters)for(const [X,Z,R] of anchors)min=Math.min(min,Math.hypot(x+870-X,z-Z)-R)
     const test=waters.filter(([x,z])=>!marineLife.clear(x,z,35))
     if(test.length)list.push(...test)
   }
   return {total,moorings:anchors.length,minimum:min,opening,violations:list.length,example:list.slice(0,2)}
 })
 console.log('Whale surfacing margins',JSON.stringify(seen));assert.equal(seen.total,9800)
 assert.equal(seen.moorings,18);assert.ok(seen.minimum>=35);assert.equal(seen.violations,0)
 assert.ok(Math.hypot(seen.opening[0]+71,seen.opening[1]-57)<.0001)
 await key('g');await p.locator('#districts button').nth(1).click();await shot('civic')
 await click('[data-dest=stadium]');await shot('stadium')
 await p.setViewportSize({width:390,height:840});await key('g');await shot('mobileMenu')
 await key('g');await key('9');await shot('mobilePier')
 await key('7');await shot('mobileRail')
 await key('8');await shot('mobileDoor')
 assert.deepEqual(errors,[])
 console.log('Route guide, stations, archive and surfacing margins passed')
})
