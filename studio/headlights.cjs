// Verify actual lamp axes for a whole revolution, including both meridians,
// and compare the main pass twice, switching only the moving beam irradiance.
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
require('./browser.cjs')(async page=>{
 const errors=[]
 await page.context().setOffline(true)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.setViewportSize({width:960,height:540})
 await page.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await page.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 const result=await page.evaluate(async()=>{
   await stockReady
   await Promise.all(scene.userData.envSkies.map(s=>s.image?.decode?.()))
   cycleTime=false;paused=true;quality=.95;body.classList.add('clean');resize()
   changeMode(0,true);s=0;t=8;hour=22;weather.set(2,true);draw(0,true)
   const gl=renderer.getContext()
   let u
   scene.traverse(o=>{
     if(!u&&o.material?.userData?.coast==='rail')u=renderer.properties.get(o.material).uniforms
   })
   if(!u?.bayFlux)throw Error('Expected the compiled rail material.')
   let drift=0,samples=0
   const p=new T.Vector3(),anchor=new T.Vector3(),car=train.cars[0]
   for(let i=-8888;i<=8888;i++){
     const a=i*Math.PI/4444
     car.position.copy(at(a*R,0,3.2));car.rotation.set(0,a,.002*Math.sin(i*.19),'YXZ')
     car.updateMatrixWorld(true);finishes(a*R,car.rotation.z)
     const v=u.bayLamp.value
     for(const x of [-1.066,1.066]){
       anchor.set(x,1.609,-7.918).applyMatrix4(car.matrixWorld)
       const pair=u.bayLens.value,k=Math.sign(x)
       p.set(v.x+k*pair.x*v.z,pair.y+k*pair.z,v.y+k*pair.x*v.w)
       drift=Math.max(drift,anchor.distanceTo(p))
       samples++
     }
   }
   const pixels=()=>{
     const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
     const d=new Uint8Array(w*h*4)
     gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,d)
     return d
   }
   const view=(id,chain,atHour,weatherIndex,rear=false)=>{
     hour=atHour;s=chain;t=7.4;weather.set(weatherIndex,true)
     const eye=rear?at(s-82,4.4,6.8):at(s+37,3.6,5.51)
     const aim=rear?at(s-64,.25,3.26):at(s+14,.18,3.79)
     overlook(eye,aim,1,true)
     fieldLens=22
     draw(0,true)
     const compare=flux=>{
       u.bayFlux.value=flux
       opts()
       return pixels()
     }
     function opts(){optics.render(scene,t,quality)}
     const strength=u.bayFlux.value
     compare(strength)
     const on=compare(strength),dark=compare(0),repeat=compare(strength)
     let affected=0,signal=0,maxDiff=0,drift=0
     for(let k=0;k<on.length;k+=4){
       const d=on[k]-dark[k]
       if(d>9)affected++
       if(d>0)signal+=d
       maxDiff=Math.max(maxDiff,d)
       drift=Math.max(drift,Math.abs(on[k]-repeat[k]))
     }
     u.bayFlux.value=strength
     return {id,strength,affected,signal,maxDiff,drift,gl:gl.getError()}
   }
   const data=[view('day',0,13.2,0),view('night',0,22,1),view('wet',0,22,2),
               view('seam',Math.PI*R-20,22,2),view('back',0,22,1,true)]
   return {samples,drift,data}
 })
 console.log(JSON.stringify(result))
 assert.ok(result.samples>35000&&result.drift<1e-8)
 for(const q of result.data){
   assert.equal(q.gl,0)
   assert.ok(q.drift<=1,q.id)
   if(['back','day'].includes(q.id))assert.equal(q.affected,0,q.id)
   else assert.ok(q.affected>240&&q.maxDiff>30,q.id)
 }
 assert.deepEqual(errors,[])
 console.log('PASS moving light, wet rail, daytime, rear and ring seam. Maximum lamp drift in mm:',(result.drift*1000).toFixed(3))
})
