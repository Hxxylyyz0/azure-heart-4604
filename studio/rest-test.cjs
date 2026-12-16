// Send real input after the last frozen frame was handed to the compositor.
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.context().setOffline(true)
 await p.setViewportSize({width:1066,height:600})
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href+'#print=3')
 await p.waitForFunction(()=>window.ready===true&&paused,null,{timeout:120000})
 await p.keyboard.press('h')
 const read=()=>p.evaluate(()=>[frame,t,s,hour,mode,weather.index,cam.fov,...cam.position.toArray(),...cam.quaternion.toArray(),canvas.width,canvas.height,renderer.getContext().getError()])
 const idle=async(label,photo=false)=>{
  // After stopping, the camera still accumulates nine subpixel exposures.
  // On integrated GPUs a single pass can be slower than the old quiet period.
  await p.waitForFunction(()=>paused&&performance.now()>paintThrough+150&&paintDebt===0&&!document.getElementById('boot')&&
    (qualityMode===1||!optics.enabled||!optics.hdr||pauseRay>=pauseSamples),
    null,{timeout:45000})
  // A mode change displays translated instructions for a few seconds even
  // in clean mode. Compare the settled compositor images, including the HUD.
  if(photo)await p.waitForFunction(()=>!document.querySelector('#note.show')&&
    +getComputedStyle(document.querySelector('#note')).opacity===0)
  const a=await read()
  const snap=async()=>{
   const jpg=await p.screenshot({type:'jpeg',quality:90,clip:{x:160,y:118,width:686,height:305}})
   assert.ok(jpg.length>4000,'Empty paused view')
   return createHash('sha256').update(jpg).digest('hex')
  }
  const image=photo?await snap():null
  await p.waitForTimeout(442)
  const b=await read()
  if(photo)assert.equal(await snap(),image)
  assert.equal(a.at(-1),0);assert.deepEqual(b,a,label)
  console.log('Held',label,'mode',a[4],'frame',a[0],'texture',image?.slice(0,10)||'same position')
  return a
 }
 const initial=await idle('cold seat',true)
 await p.keyboard.press('c')
 const rain=await idle('weather')
 assert.notEqual(rain[5],initial[5]);assert.equal(rain[1],initial[1])
 await p.keyboard.press('t')
 const day=await idle('sun')
 assert.notEqual(day[3],initial[3])
 await p.keyboard.press('4')
 const first=await idle('ground')
 const key=async (name,ms)=>{await p.keyboard.down(name);await p.waitForTimeout(ms);await p.keyboard.up(name)}
 await key('Space',1280)
 const next=await idle('space')
 assert.ok(next[8]>first[8]+13,'Free camera did not rise')
 await p.mouse.move(410,352);await p.mouse.down()
 await p.mouse.move(537,222,{steps:12});await p.mouse.up()
 const look=await idle('drag')
 assert.notDeepEqual(look.slice(10,14),next.slice(10,14))
 await p.mouse.wheel(0,-89)
 const lens=await idle('wheel')
 assert.notDeepEqual(lens.slice(6,14),look.slice(6,14))
 await p.setViewportSize({width:821,height:527})
 const small=await idle('resize',true)
 assert.equal(small.at(-3),821)
 await p.evaluate(()=>{location.hash='#scene=6'})
 const step=await idle('boarding photo')
 assert.equal(await p.evaluate(()=>voyage.trip?.still===true),true)
 await p.keyboard.press('p')
 await p.waitForFunction(t0=>!paused&&t>t0+.31,step[1])
 await p.keyboard.press('1')
 await p.waitForFunction(()=>mode===0)
 await p.keyboard.press('p')
 await idle('train',true)
 assert.deepEqual(errors,[])
 console.log('Verified frozen image, clock, input, viewport and train resumption after resting.')
})
