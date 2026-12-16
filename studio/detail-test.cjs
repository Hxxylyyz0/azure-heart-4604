// Same-camera, same-instant comparison between interactive geometry and the
// full-resolution postcard. Read directly from the browser's WebGL buffer.
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
if(!process.argv[2])require('./build.cjs')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await p.setViewportSize({width:1600,height:900})
 await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.evaluate(()=>{paused=true;cycleTime=false;quality=1;resize()})
 const places=['train','map','metro','bridge','gate','school','causeway','railPatrol','pier','outer','park','fleet']
 let sum=0
 for(const [i,kind] of places.entries()){
   const check=await p.evaluate(([kind,i])=>{
     if(kind==='train')changeMode(0,true)
     else if(kind==='map')changeMode(4,true)

     else voyage.go(kind,0)
     t=i*1.5+1;hour=[12,10,16.55,21][i%4]
     const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
     function snap(full){
       draw(0,full);draw(0,full)
       const d=new Uint8Array(4*w*h)
       gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,d)
       return [d,(optics.enabled?optics.stats:renderer.info.render).triangles]
     }
     const [a,full]=snap(true),[b,live]=snap(false)
     let error=0,bad=0,invalid=0
     for(let i=0;i<a.length;i+=4){
       let d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
       error+=d;if(d>60)bad++
     }
     if(!window.checkedCoast)window.checkedCoast=new Set()
     scene.traverse(m=>{
       if(!m.isMesh||!m.geometry.index||window.checkedCoast.has(m.geometry))return
       const s=m.geometry
       window.checkedCoast.add(s)
       for(let v of s.index.array)if(v<0||v>=s.attributes.position.count)invalid++
     })
     return {full,live,delta:full-live,meanRGB:+(error/(3*w*h)).toFixed(5),over20:+(bad/(w*h)).toFixed(6),invalid,gl:gl.getError()}
   },[kind,i])
   console.log(kind,JSON.stringify(check))
   assert.equal(check.invalid+check.gl,0)
   assert.ok(check.live<=check.full)
   assert.ok(check.over20<.006&&check.meanRGB<.48)
   sum+=check.delta
 }
 assert.ok(sum>100000)
 assert.deepEqual(errors,[])
 console.log('PASS',places.length,'paired views')
})
