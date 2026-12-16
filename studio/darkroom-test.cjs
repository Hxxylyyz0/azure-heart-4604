// A held frame is exposed in small steps so a wheel/drag/key input can
// interrupt it. The result should match a single nine-ray exposure.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const out=path.join(__dirname,'review',process.argv[3]||'darkroom')
fs.mkdirSync(out,{recursive:true})
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.context().setOffline(true)
 await p.setViewportSize({width:1120,height:630})
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href+'#print=3')
 await p.waitForFunction(()=>window.ready&&paused&&optics.hdr,null,{timeout:120000})
 await p.evaluate(async()=>{
   await stockReady
   const old=optics.photo.refine,gl=renderer.getContext()
   window.rays=[];window.tapIndex=-1
   window.readInk=()=>{
     const a=new Uint8Array(canvas.width*canvas.height*4)
     gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,a)
     return a
   }
   optics.photo.refine=(draw,k,n)=>{
     const status=old(draw,k,n)
     rays.push(k)
     if(k===0){window.startRaw=readInk();window.firstRay=canvas.toDataURL('image/jpeg',.968)}
     if(k===n-1){
       window.stillRaw=readInk()
       window.ninthRay=canvas.toDataURL('image/jpeg',.968)
       window.finalEye=[...cam.position.toArray(),...cam.quaternion.toArray(),cam.fov,t,s,hour]
     }
     if(k===3&&window.testInterruption)window.testInterruption=false
     return status
   }
 })
 const ready=()=>p.waitForFunction(()=>pauseRay===pauseSamples&&rays.at(-1)===pauseSamples-1,null,{timeout:18000})
 for(const id of [3,7,13,16,19,24,31]){
   await p.evaluate(i=>{
     rays.length=0
     if(!visitPhotograph('#print='+i))throw Error('Missing index')
     wakeDisplay()
   },id)
   await ready()
   const {a,b,stats}=await p.evaluate(()=>{
     optics.photo.capture(()=>draw(0,true),pauseSamples)
     const held=readInk()
     const eye=[...cam.position.toArray(),...cam.quaternion.toArray(),cam.fov,t,s,hour]
     let sum=0,max=0,affected=0,changed=0
     for(let k=0;k<held.length;k+=4){
       const peak=Math.max(Math.abs(held[k]-stillRaw[k]),Math.abs(held[k+1]-stillRaw[k+1]),Math.abs(held[k+2]-stillRaw[k+2]))
       sum+=peak;max=Math.max(max,peak)
       if(peak>2)affected++
       if(Math.abs(stillRaw[k+1]-startRaw[k+1])>1)changed++
     }
     return {a:firstRay,b:ninthRay,stats:{sum,max,affected,changed,samples:rays.length,drift:Math.max(...eye.map((v,i)=>Math.abs(v-finalEye[i]))),
       series:rays.join(''),gl:renderer.getContext().getError()}}
   })
   for(const [k,s] of [['single',a],['held',b]])fs.writeFileSync(path.join(out,k+id+'.jpg'),Buffer.from(s.split(',')[1],'base64'))
   console.log('#print='+id,JSON.stringify(stats))
   assert.equal(stats.gl,0)
   assert.equal(stats.series,'012345678')
   assert.ok(stats.drift<.0001&&stats.affected<160&&stats.changed>200)
 }
 await p.evaluate(()=>{window.testInterruption=true;rays.length=0;wakeDisplay()})
 await p.waitForFunction(()=>!window.testInterruption)
 await p.keyboard.press('c')
 await ready()
 const seq=await p.evaluate(()=>rays.slice())
 assert.equal(seq.slice(-9).join(''),'012345678')
 assert.ok(seq.filter(k=>k===0).length===2)
 await p.keyboard.press('p')
 await p.waitForFunction(()=>!paused&&pauseRay===0&&optics.photo.samples===0)
 assert.deepEqual(errors,[])
 console.log('Seven matched exposures. Weather input restarted at ray 0. P resumed normally.')
}).catch(e=>{console.error(e);process.exitCode=1})
