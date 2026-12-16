// Scene-generated reflection probes. Run from the studio folder with
// node curtainwall-probe.cjs <path to offline HTML>. All geometry is local.
// Day and night skies are paired at the bay, street, air station and civic pool.
// horizon is composited at render time with the real time-of-day sky.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),sharp=require('sharp')
const tmp=path.join(__dirname,'review','curtain')
fs.mkdirSync(tmp,{recursive:true})
const source=path.resolve(process.argv[2]||path.join(__dirname,'..','海上都市.html'))
const width=3072,height=512
require('./browser.cjs')(async page=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.setViewportSize({width:640,height:360})
 await page.context().setOffline(true)
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>0})
 await page.goto(pathToFileURL(source).href)
 await page.evaluate(async()=>{
   await stockReady
   await Promise.all((scene.userData.envSkies||[]).map(s=>s.image?.decode()))
   paused=true;cycleTime=false;t=0
   weather.set(0,true)
   const a=Math.PI*4/3+.273
   // The last pair is centred just above the pool deck. It borrows the
   // actual neighbourhood rather than the row of shops in the high street.
   const positions=[[-24,30,-80],[-295.8,21,-45],[985,20.21,0],
      [-870+536.5*Math.cos(a),11.23,-536.5*Math.sin(a)]]
   const models=scene.children.filter(q=>/^内湾 第|^外海 第|^苍星 · 都市核心|^苍星 · 钢铁森林|^桥台 ·|^主桥拱肋 ·|^萨芙凯特 · 东响应站|^东响应站|^海上救援 ·|^海岸设施 · 近景街具 4$/.test(q.name))
   console.log('Probe neighbourhoods',models.length)
   for(const obj of scene.children)if(!obj.isLight&&!models.includes(obj))obj.visible=false
   for(const {root,shade} of rescue.fleet){root.visible=false;shade.visible=false}
   if(models.length<8)throw Error('No city districts to capture')
   console.log('Air & deck',models.filter(m=>m.name.includes('响应站')||m.name.includes('救援')||m.name.includes('近景街具')).map(q=>q.name))
   scene.background=null
   renderer.setClearColor(0x000000,0)
   window.bayFrame=(index,clock,W,H)=>{
     hour=clock;k=Math.max(sky.night(hour),sky.warmth(hour));t=7.53
     const where=positions[index]
     const heading=Math.atan2(-where[2],where[0]+870)
     cam.position.set(...where)
     sky(t,k,s,hour,cam);city.update(t,k,sky.night(hour),cam,hour);network(t,k,cam,hour)
     scene.fog.density=.00048
     scene.updateMatrixWorld(true)
     const pan=new T.PerspectiveCamera(119.5,384/2200,.35,2350)
     const rays=12,dphi=2*Math.PI/rays,wide=W/rays
     const bW=384,bH=2200,data=new Uint8Array(bW*bH*4)
     const rt=new T.WebGLRenderTarget(bW,bH,{samples:2,colorSpace:T.SRGBColorSpace})
     const tanY=Math.tan(pan.fov*Math.PI/360),tanX=tanY*pan.aspect
     const img=document.createElement('canvas');img.width=W;img.height=H
     const cx=img.getContext('2d'),pix=cx.createImageData(W,H),v=pix.data
     pan.layers.enable(1)
     pan.position.set(...where)
     renderer.setRenderTarget(rt)
     for(let j=0;j<rays;j++){
       const yaw=dphi*(j+.5)+heading
       pan.lookAt(where[0]+Math.sin(yaw),where[1],where[2]+Math.cos(yaw))
       pan.updateMatrixWorld()
       horizon(pan,true);renderer.clear();renderer.render(scene,pan)
       renderer.readRenderTargetPixels(rt,0,0,bW,bH,data)
       for(let i=0;i<wide;i++){
         const az=((i+.5)/wide-.5)*dphi
         const fx=(.5-.5*Math.tan(az)/tanX)*bW-.5,u=Math.floor(fx)
         const cor=.5/tanY/Math.cos(az)
         for(let y=0;y<H;y++){
           const el=(56.5-83.5*(y+.5)/H)*Math.PI/180
           const fy=(.5+cor*Math.tan(el))*bH-.5,ty=Math.floor(fy)
           const p=4*(ty*bW+u),o=4*(y*W+j*wide+i)
           const ax=fx-u,ay=fy-ty
           for(let c=0;c<4;c++){
             const at=p+c,bt=p+4*bW+c
             const a=data[at]+ax*(data[at+4]-data[at]),b=data[bt]+ax*(data[bt+4]-data[bt])
             v[o+c]=a+(b-a)*ay
           }
         }
       }
     }
     renderer.setRenderTarget(null)
     rt.dispose()
     cx.putImageData(pix,0,0)
     return img.toDataURL('image/png').split(',')[1]
   }
 })
 const out=[]
 for(let j=0;j<8;j++){
   const raw=Buffer.from(await page.evaluate(q=>window.bayFrame(...q),[j>>1,(j%2)?21.6:12.6,width,height]),'base64')
   out.push({input:raw,left:0,top:height*j})
   console.log('Probe',j,raw.length)
 }
 assert.deepEqual(errors,[])
 const tex=sharp({create:{width,height:height*8,channels:4,background:'#00000000'}}).composite(out)
 const target=process.argv[3]?path.resolve(process.argv[3]):path.join(__dirname,'plates','skyline.webp')
 const record=await tex.webp({quality:92,alphaQuality:92,effort:5}).toFile(target)
 console.log('WebP',record.width,record.height,record.size)
 await sharp(target).resize(1260).flatten({background:'#a3487b'}).jpeg({quality:95}).toFile(path.join(tmp,'cityprobe.jpg'))
}).catch(e=>{console.error(e);process.exitCode=1})
