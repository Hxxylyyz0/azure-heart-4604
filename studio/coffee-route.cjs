// Visit the kiosks through the UI. Compare the camera in each kiosk's own
// frame, including the direction, so a swapped matrix cannot silently pass.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const directory=process.argv[3]&&path.join(__dirname,'review',process.argv[3])
if(directory)fs.mkdirSync(directory,{recursive:true})
require('./browser.cjs')(async p=>{
 const bad=[],locals=[],shops=new Set()
 p.on('pageerror',e=>bad.push(e.message))
 p.on('console',m=>{if(m.type()==='error')bad.push(m.text().slice(0,140))})
 await p.context().setOffline(true)
 await p.setViewportSize({width:1360,height:765})
 // Run the ordinary first frame, including disposal of the loading UI.
 // Thereafter advance the simulation with explicit sampled poses only.
 await p.addInitScript(()=>{
   const native=requestAnimationFrame.bind(window)
   window.requestAnimationFrame=fn=>window.ready&&fn.name==='animate'?0:native(fn)
 })
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.waitForFunction(()=>window.ready===true&&!document.getElementById('boot'),null,{timeout:90000})
 const key=k=>p.keyboard.press(k),click=q=>p.locator(q).first().click()
 const total=await p.evaluate(async()=>{
   await stockReady;await Promise.all(scene.userData.envSkies.map(q=>q.image?.decode?.()))
   quality=1;resize();cycleTime=false;paused=true
   return bayline.counters.length
 })
 assert.equal(total,21)
 await key('g');await click('#districts button:nth-child(2)');await click('[data-dest=coffee]')
 for(let i=0;i<total;i++){
   for(let j=0;j<4;j++){
     const q=await p.evaluate(([i,j,photo])=>{
       const {kind,index,cup}=voyage.trip
       const tv=$('views').querySelector('[aria-pressed=true]')
       t=8.32+6*i+.288*j;hour=[13.1,20.5,18.72][i%3];weather.set([0,2,1][i%3],true)
       if(photo)optics.photo.capture(()=>draw(0,true),3,false);else draw(0,true)
       const m=bayline.counters[index].clone().invert(),v=cam.position.clone().applyMatrix4(m)
       const dir=cam.getWorldDirection(new T.Vector3()).transformDirection(m)
       const gl=renderer.getContext()
       let seen=0
       scene.traverseVisible(o=>{
         if(o.name==='湾岸 · 咖啡'&&o.geometry.index.count>60000)seen+=o.isInstancedMesh?o.count:1
       })
       return {kind,index,cup,focus:[...v.toArray(),...dir.toArray(),cam.fov],xz:[cam.position.x,cam.position.z],label:tv?.textContent,
         gl:gl.getError(),lost:gl.isContextLost(),speed:voyage.distanceBoost()[0],seen,
         jpg:photo?canvas.toDataURL('image/jpeg',.958).split(',')[1]:''}
     },[i,j,!!directory&&(i<4||j===0)])
     assert.deepEqual([q.kind,q.index,q.cup,q.label],['coffee',i,j,['店前','咖啡机','点心柜','拿铁'][j]])
     assert.ok(q.seen>0,'near counter '+i+' '+j)
     if(i===0)locals.push(q.focus)
     else q.focus.forEach((a,b)=>assert.ok(Math.abs(a-locals[j][b])<.00001))
     if(!j)shops.add(q.xz.map(a=>a.toFixed(2)).join(','))
     assert.deepEqual([q.gl,q.lost,q.speed],[0,false,.38])
     if(q.jpg)fs.writeFileSync(path.join(directory,i+'-'+j+'.jpg'),Buffer.from(q.jpg,'base64'))
     await key('ArrowRight')
   }
   await p.evaluate(()=>$('views').querySelectorAll('button')[4].click())
 }
 assert.equal(shops.size,total)
 const status=()=>p.evaluate(()=>[voyage.trip?.index,voyage.trip?.cup,streetIndex])
 assert.deepEqual(await status(),[0,0,-1])
 await p.setViewportSize({width:390,height:844})
 await key('ArrowLeft');assert.deepEqual(await status(),[0,3,-1])
 await click('#views button:nth-of-type(3)');assert.deepEqual(await status(),[0,2,-1])
 await click('#views button:nth-of-type(5)');assert.deepEqual(await status(),[1,2,-1])
 await click('#views button:nth-of-type(6)');assert.equal((await status())[2],0)
 await click('#views button:last-child');assert.deepEqual(await status(),[0,0,-1])
 await key('1');assert.equal(await p.evaluate(()=>mode===0&&!voyage.trip),true)
 assert.deepEqual(bad,[])
 console.log(shops.size,'kiosks,',shops.size*4,'rendered views, both keyboard directions, compact controls and return to 4604 passed')
})
