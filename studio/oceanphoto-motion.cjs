// Deterministic pause, shallow and offshore wave motion, refraction and night
// checks. Run at the studio root with Node and the shared playwright dependency.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const file=path.resolve(process.argv[2]||'海上都市.html')
assert(fs.existsSync(file)&&file.endsWith('.html'))
require('./browser.cjs')(async page=>{
 const errors=[],outside=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('request',r=>{if(/^https?:/.test(r.url()))outside.push(r.url().slice(0,95))})
 await page.context().setOffline(true)
 await page.setViewportSize({width:960,height:540})
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>0})
 await page.goto(pathToFileURL(file).href,{timeout:130000})
 const info=await page.evaluate(async()=>{
   await globalThis.stockReady
   paused=true
   cycleTime=false
   quality=1
   resize()
   body.classList.add('clean')
   const gl=renderer.getContext()
   const keys=Object.entries(ocean.mesh.material.uniforms).filter(([,u])=>u.value?.isTexture).map(([k])=>k)
   return {samplers:keys,limit:gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),version:gl.getParameter(gl.VERSION)}
 })
 console.log(info);assert(info.samplers.length<=info.limit)
 for(const [place,light,wind] of [['harbour',11.6,0],['night',21.54,1],['offshore',14.12,1],['storm',16.7,2],['distant',12.2,1],['farstorm',14.1,2],['diving',12,0]]){
   const result=await page.evaluate(([place,light,wind])=>{
     changeMode(3,true);t=8.43;s=-128
     weather.set(wind,true);hour=light
     if(place==='diving'){
       watchNature('dive');swimming=true
       const q=lagoon.pose(t)
       flyPos.copy(q.eye);cam.position.copy(flyPos)
       cam.lookAt(q.aim)
       freePitch=.71;freeYaw=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ').y
     }else if(place==='distant'||place==='farstorm'){
        const shore=(r,y)=>new T.Vector3(r*.294-870,y,-r*.956)
        overlook(shore(2240,68),shore(2710,12),1,true)
        fieldLens=23
     }else if(place==='offshore'||place==='storm'){
       overlook(at(-940,1360,3.38),at(-928,1450,-10),1,true);fieldLens=65
     }else{
       overlook(at(426,44,4.2),at(467,97,-7.9),1,true);fieldLens=57
     }
     const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
     const x0=Math.floor(.17*w),y0=Math.floor((place==='diving'?.55:place==='farstorm'||place==='distant'?.33:.05)*h)
     const dw=Math.floor(.71*w),dh=Math.floor(.28*h)
     const n=dw*dh
     function sample(){
       draw(0,true)
       const data=new Uint8Array(4*n),gray=new Uint8Array(n)
       gl.readPixels(x0,y0,dw,dh,gl.RGBA,gl.UNSIGNED_BYTE,data)
       for(let i=0;i<n;i++)gray[i]=Math.round((data[i*4]*.25+data[i*4+1]*.625+data[i*4+2]*.125))
       return gray
     }
     function contrast(a,b){
        let s=0,g=0,hist=new Uint32Array(256),tail=0,max=0
        for(let i=0;i<n;i++){const d=Math.abs(a[i]-b[i]);max=Math.max(max,d);hist[d]++;s+=d*d;g+=Number(d>55)}
        let k=255;while(tail<n*.01&&k>0)tail+=hist[k--]
        return {rms:+Math.sqrt(s/n).toFixed(3),p99:k+1,big:+(g/n).toFixed(4),max}
     }
     sample()
     const start=t,first=sample(),pause=contrast(first,sample())
     let previous=first
     const motion=[]
     for(let i=1;i<=4;i++){
       t=start+i/60
       const next=sample()
       motion.push(contrast(previous,next))
       previous=next
     }
     t=start+.65
     const long=contrast(first,sample())
     return {place,pause,motion,long,gl:gl.getError(),width:w,height:h}
   },[place,light,wind])
   console.log(JSON.stringify(result))
   assert.equal(result.gl,0)
   assert(result.pause.rms<.2)
   assert(result.motion.every(m=>m.rms>.05&&m.rms<60))
   assert(result.long.rms>.32)
 }
 assert.deepEqual(outside,[])
 assert.deepEqual(errors,[])
 console.log('All sample windows animate, hold on pause, and render offline.')
}).catch(e=>{console.error(e);process.exitCode=1})
