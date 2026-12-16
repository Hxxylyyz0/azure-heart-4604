// Render on both sides of all passenger cars. Compare the old approximation
// against live glazing at identical time, exposure, resolution and weather.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const output=path.join(__dirname,'review',process.argv[3]||'silver')
fs.mkdirSync(output,{recursive:true})
const detail=process.argv.includes('--detail')
const angles=[
  ['tea',1,'07B',20.42,0,-745,.031,.157],
  ['sun',1,'07B',13.6,0,-139,0,0],
  ['rain',0,'04C',19.9,2,-152,0,.096],
  ['amber',0,'05A',18.88,1,-164,-.218,.098],
  ['last',3,'09D',22.72,0,-179,.122,.156],
  ['port',3,'04A',23.4,0,-92,.126,.165],
  ['paper',2,'03A',15.18,0,-234,-.18,.104],
  ['bag',2,'04C',6.21,1,5009,.037,.141],
  ['mirror',1,'07C',21.7,0,-128,.593,.255],
  ['aisle',1,'',19.4,0,-145,0,0],
  ['cab',0,'',20.4,2,-141,0,0],
  ['outside',-1,'',18.9,0,-88,0,0]
]
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await p.context().setOffline(true)
 await p.setViewportSize({width:detail?1920:1280,height:detail?1080:720})
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>0})
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.evaluate(async()=>{
   await stockReady;await Promise.all(scene.userData.envSkies.map(s=>s.image?.decode?.()))
   paused=true;quality=1;cycleTime=false;resize()
 })
 let changes=0,identical=0
 for(const q of angles){
   const pair=await p.evaluate(([id,i,seat,h,w,pos,yaw,pitch])=>{
     s=pos;t=8.151;hour=h;weather.set(w,true)
     changeMode(i<0?0:1,true)
     if(seat&&!seating.select(i,seat,true))throw Error('Unknown seat '+seat)
     if(id==='cab')seatMode=2
     if(id==='aisle'){seatMode=0;walkZ=2;walkX=0}
     dragPitch=tilt=pitch;dragYaw=pan=yaw
     draw(0,true)
     const g=renderer.getContext(),w0=canvas.width,h0=canvas.height
     const state=()=>[renderer.getRenderTarget()?.id||0,renderer.getClearAlpha(),renderer.getClearColor(new T.Color()).getHex(),renderer.autoClear,renderer.shadowMap.autoUpdate]
     const snap=active=>{
       silver.enabled=active;draw(0,true)
       const pixels=new Uint8Array(w0*h0*4)
       g.readPixels(0,0,w0,h0,g.RGBA,g.UNSIGNED_BYTE,pixels)
       return [pixels,canvas.toDataURL('image/jpeg',.968).split(',')[1],state()]
     }
     const [a,old,stateA]=snap(false),[b,now,stateB]=snap(true)
     if(JSON.stringify(stateA)!==JSON.stringify(stateB))throw Error('GL settings changed '+id)
     const [c]=snap(true)
     let signal=0,changed=0,max=0,drift=0
     for(let j=0;j<a.length;j+=4){
       const d=Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))
       signal+=d;if(d>1)changed++
       max=Math.max(max,d);drift=Math.max(drift,Math.abs(b[j]-c[j]))
     }
     const {active,surfaces,calls,pixels,triangles}=silver
     // Re-run the direct passenger reflection under the travel LOD mask.
     // Saving a photograph forces all distant meshes on, so it is not
     // representative of what a passenger sees during playback.
     draw(0,false)
     const travelCalls=silver.calls,travelTriangles=silver.triangles
     return {old,now,report:{id,active,surfaces,calls,pixels,triangles,travelCalls,travelTriangles,signal,changed,max,drift,gl:g.getError()}}
   },q)
   const r=pair.report
   console.log(JSON.stringify(r))
   assert.equal(r.gl,0)
   assert.ok(r.drift<=1)
   if(q[2]){
     assert.equal(r.active,q[1])
     assert.ok(r.surfaces>0&&r.calls>0)
     assert.equal(r.travelCalls,r.calls);assert.equal(r.travelTriangles,r.triangles)
     if(r.changed>500)changes++
   }
   if(r.id==='outside')assert.ok(r.signal===0&&r.pixels===0&&r.calls===0)
   if(!r.drift)identical++
   for(const key of ['old','now'])fs.writeFileSync(path.join(output,q[0]+'-'+key+'.jpg'),Buffer.from(pair[key],'base64'))
 }
 assert.deepEqual(errors,[])
 console.log('Measured',changes,'seated views on both sides of four cars, repeat matches',identical)
 assert.equal(changes,9)
}).catch(e=>{console.error(e);process.exitCode=1})
