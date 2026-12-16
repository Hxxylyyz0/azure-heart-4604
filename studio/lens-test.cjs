// Exercise the actual download commands, including one aborted exposure.
// Usage: node studio/lens-test.cjs [absolute or relative path to HTML]
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const {readFileSync}=require('node:fs'),{createHash}=require('node:crypto')
const {frames,expose}=require('./still.cjs')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.context().setOffline(true)
 await p.setViewportSize({width:1360,height:765})
 // Let the real loading surface release the pointer on the first frame.
 await p.addInitScript(()=>{
   const native=requestAnimationFrame.bind(window)
   window.requestAnimationFrame=fn=>window.ready&&fn.name==='animate'?0:native(fn)
 })
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.waitForFunction(()=>window.ready===true&&!document.getElementById('boot'),null,{timeout:90000})
 assert.ok(await p.evaluate(()=>document.elementFromPoint(611,571)===canvas),'Point focus must reach the canvas')
 await p.evaluate(async()=>{
   await stockReady;paused=true;cycleTime=false;quality=1;resize();globalThis._samples=0
   globalThis.audit=()=>[s,t,hour,cam.position.toArray(),cam.projectionMatrix.toArray(),
    cam.projectionMatrixInverse.toArray(),cam.quaternion.toArray(),renderer.autoClear,
    renderer.shadowMap.autoUpdate,optics.photo.samples,optics.photo.aperture,quality,qualityMode,renderer.getPixelRatio(),canvas.width,canvas.height,paused,printing]
 })
 await p.evaluate(expose,frames.find(q=>q[0]==='coffee'))
 const initial=await p.evaluate(()=>audit())
 const hashes=[]
 const sharp=require('sharp'),rgb=[]
 for(const [key,n] of [['k',4],['Shift+k',18],['spot',18],['Alt+k',12],['Alt+Shift+k',18]]){
   const spot=key==='spot'
   const w=key.includes('Alt')?3840:1360,h=w*9/16
   async function publish(){
     if(!spot)return p.keyboard.press(key)
     await p.keyboard.down('Shift')
     await p.mouse.click(611,571)
     await p.keyboard.up('Shift')
   }
   const [file]=await Promise.all([p.waitForEvent('download',{timeout:60000}),publish()])
   const bytes=readFileSync(await file.path())
   assert.ok(bytes.length>100000,bytes.length)
   assert.equal(bytes.toString('ascii',1,4),'PNG')
   assert.equal(bytes.readUInt32BE(16),w);assert.equal(bytes.readUInt32BE(20),h)
   const {last,state}=await p.evaluate(()=>({last:optics.photo.last,state:audit()}))
   assert.equal(last.samples,n);assert.equal(last.width,w);assert.equal(last.height,h)
   if(n===18){assert.equal(last.fstop,1.8);assert.ok(spot?(last.distance>=.48&&last.distance<1.5):(last.distance>10&&last.distance<200),last.distance)}
   assert.deepEqual(state,initial)
   hashes.push(createHash('sha256').update(bytes).digest('hex'))
   const thumb=await sharp(bytes).resize(272,153).removeAlpha().raw().toBuffer()
   assert.ok(thumb.reduce((p,i)=>Math.max(p,i),0)>128)
   if(w===3840){
    assert.ok(file.suggestedFilename().includes('3840×2160'))
    const src=rgb[n===18?1:0]
    const mae=thumb.reduce((sum,v,i)=>sum+Math.abs(src[i]-v),0)/src.length
    console.log('Common framing, mean RGB difference at 272 × 153',mae.toFixed(3))
    assert.ok(mae<7.5)
   }
   rgb.push(thumb)
   console.log(key,file.suggestedFilename(),last,bytes.length,'bytes',hashes.at(-1))
 }
 assert.equal(new Set(hashes).size,5)
 // A vertical print and an irregular window must restore a sub-native sensor.
 await p.setViewportSize({width:432,height:768})
 const held=await p.evaluate(()=>{
   quality=.66;resize();draw(0)
   return {state:audit(),square:printFormat(911,911),wide:printFormat(1543,492)}
 })
 assert.deepEqual(held.square,[2880,2880]);assert.deepEqual(held.wide,[3840,1224])
 const [portrait]=await Promise.all([p.waitForEvent('download',{timeout:60000}),p.keyboard.press('Alt+k')])
 const jpeg=readFileSync(await portrait.path())
 assert.equal(jpeg.readUInt32BE(16),2160);assert.equal(jpeg.readUInt32BE(20),3840)
 const portraitState=await p.evaluate(()=>audit())
 assert.deepEqual(portraitState,held.state)
 console.log('Portrait 2160 × 3840 in a 432 × 768 window',jpeg.length,'bytes')
 await p.setViewportSize({width:1360,height:765})
 await p.evaluate(()=>{quality=1;resize();draw(0)})
 const state=await p.evaluate(()=>{
   let aborted=false
   try{optics.photo.capture(()=>{throw Error('abort')},11,true)}
   catch(e){aborted=e.message==='abort'}
   if(!aborted)throw Error('Missing abort')
   draw(0,true)
   // Fail the actual handoff as well, then check neither the 4K drawing
   // buffer nor a "busy" flag poisons the next live frame.
   const save=canvas.toBlob
   canvas.toBlob=()=>{throw Error('abort encoding')}
   try{$('shot').onclick({altKey:true})}finally{canvas.toBlob=save}
   return audit()
 })
 assert.deepEqual(state,initial);assert.deepEqual(errors,[])
 console.log('Camera restoration verified after 6 PNGs, 1 aborted exposure and 1 aborted 4K encode')
})
