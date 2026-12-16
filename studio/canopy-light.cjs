// GPU A/B audit. Compare the same celestial dome with its star atlas enabled
// and zeroed; the moon, local radiance and all timings are identical.
// For the tree, compare the coverage cast on real buildings by two solar
// angles. This also catches lost instance data and framebuffer format errors.
const {pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.context().setOffline(true)
 await p.setViewportSize({width:1376,height:774})
 await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.evaluate(async()=>{await stockReady;await Promise.all(scene.userData.envSkies.map(x=>x.image?.decode?.()));paused=true;cycleTime=false;quality=1;resize();body.classList.add('clean')})
 const test=await p.evaluate(()=>{
   const dome=scene.children.find(m=>m.material?.uniforms?.atlasStars&&!m.material.defines?.LANDSCAPE)
   const testSky=new T.Scene(),camera=new T.PerspectiveCamera(57,1.875,.1,6300)
   const black=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1)
   const w=750,h=400
   const rt=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace,depthBuffer:false})
   testSky.add(dome.clone())
   camera.lookAt(.35,.73,-.98)
   black.needsUpdate=true
   const u=dome.material.uniforms.atlasStars,map=u.value
   const past=renderer.getRenderTarget(),a=new Uint8Array(w*h*4),b=new Uint8Array(w*h*4)
   const stats=[]
   try{
     for(const [hour0,wx] of [[4.28,0],[5.3,0],[6.4,0],[12,0],[18.4,0],[18.8,0],[19.2,0],[20.5,0],[22.3,0],[19.2,2],[20.5,2],[22.3,2]]){
       weather.set(wx,true)
       sky(2.53,0,s,hour0,cam)
       renderer.setRenderTarget(rt)
       for(const [src,dst] of [[map,a],[black,b]]){
         u.value=src
         renderer.render(testSky,camera)
         renderer.readRenderTargetPixels(rt,0,0,w,h,dst)
       }
       let out=0,total=0,brightness=0,peak=0
       for(let i=0;i<a.length;i+=4){
         const d=Math.max(a[i]-b[i],a[i+1]-b[i+1],a[i+2]-b[i+2])
         if(d>11)out++
         total+=d;brightness+=a[i+1];peak=Math.max(peak,d)
       }
       stats.push({hour:hour0,rain:wx===2,brightPixels:out,light:total,peak,green:Math.round(brightness/(w*h))})
     }
   }finally{u.value=map;renderer.setRenderTarget(past);rt.dispose();black.dispose()}
   const leaf=optics.leafSun,ctx=renderer.getContext()
   const V=(x,y,z)=>new T.Vector3(x-870,y,z)
   function view(pose,light){
     t=2.74;hour=light;weather.set(0,true);s=-134
     changeMode(3,true);overlook(V(...pose),V(-112,0,-172),1,true);fieldLens=32
     // Settle view-dependent reflection maps after a time, weather or camera jump.
     draw(0,true);draw(0,true)
     const pixels=new Uint8Array(canvas.width*canvas.height*4)
     ctx.readPixels(0,0,canvas.width,canvas.height,ctx.RGBA,ctx.UNSIGNED_BYTE,pixels)
     return pixels
   }
   const cache=[],checks=[]
   for(const [pos,angle] of [
     [[-188,491,-256],12.1],[[-484,475,-586],12.1],[[-584,530,-676],12.1],
     [[-684,661,-786],12.1],[[-584,530,-676],10.14],[[-188,491,-256],22]
   ]){
     leaf.enabled=false;let before=view(pos,angle)
     leaf.enabled=true;let after=view(pos,angle)
     cache.push(leaf.refreshes)
     let pixels=0,peak=0,x=0,y=0,score=0,lighter=0
     for(let i=0;i<after.length;i+=4){
       let d=before[i+1]-after[i+1]
       if(d>6){pixels++;x+=i/4%canvas.width;y+=Math.floor(i/4/canvas.width)}
       if(d< -8)lighter++
       peak=Math.max(peak,d);score+=Math.max(0,d)
     }
     checks.push({angle,pixels,peak,score,lighter,x:pixels?Math.round(x/pixels):0,y:pixels?Math.round(y/pixels):0})
   }
   return {stars:stats,casters:leaf.parts,clusters:leaf.clusters,cache,checks,gl:ctx.getError()}
 })
 console.log(JSON.stringify(test))
 assert.deepEqual(errors,[])
 assert.equal(test.gl,0)
 const {stars,casters,clusters,cache,checks}=test
 assert.ok(casters>=3&&clusters>3000)
 assert.ok(stars.every(k=>k.green>3))
 for(let k of stars){
   if(k.rain||k.hour>=5.3&&k.hour<=18.8)assert.equal(k.peak,0,JSON.stringify(k))
   else if(k.hour>=20.5||k.hour<4.3)assert(k.peak>28&&k.brightPixels>50,JSON.stringify(k))
 }
 assert.ok(stars[6].light<stars[7].light)
 assert.ok(cache[0]>0&&cache[3]===cache[0]&&cache[4]===cache[0]+1&&cache[5]===cache[4])
 for(let c of checks){
   if(c.angle>20)assert.equal(c.score,0)
   else assert.ok(c.pixels>100&&c.peak>7&&c.lighter<c.pixels*.08,JSON.stringify(c))
 }
 console.log('OK ·',stars.length,'sky pairs,',checks.length,'casts on real receivers,',clusters,'leaf sprays')
})
