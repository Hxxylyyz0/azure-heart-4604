// Compare native skids, blades, glazing and cowl samples with the actual
// projected deck texture. All measurements use project coordinates in metres.
const path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const file=path.resolve(process.argv[2]||'海上都市.html')
require('./browser.cjs')(async p=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.context().setOffline(true);await p.setViewportSize({width:1024,height:576})
 await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await p.goto(pathToFileURL(file).href)
 await p.evaluate(async()=>{
   await stockReady;paused=true;cycleTime=false;quality=.92
   resize();body.classList.add('clean')
   const drawFrame=renderer.render
   window.deckTiles=new Map()
   renderer.render=function(sc,cam){
     const target=renderer.getRenderTarget()
     if(target?.texture.name==='停机坪 · 投影与遮光高度')deckTiles.set(target.texture,target)
     return drawFrame.call(renderer,sc,cam)
   }
 })
 const metrics={pads:0,clinics:0,triangles:0,visible:0,miss:0,probes:{},maxTexels:0}
 for(let id=0;id<12;id++)for(const type of ['base','clinic']){
   const result=await p.evaluate(({id,type})=>{
     const route=rescue.routes[id],at=type==='clinic'?route.leg+3.86:0
     frameVisit(['test','hangar',id,10.81+id*.279,at,[[-12,7,-16],[0,2,0],48]])
     draw(0,true)
     const q=rescue.fleet[id],f=q.state,deck=q.shade,light=scene.userData.skyCycle.light
     const floor=(type==='base'?route.p:route.q).position,u=deck.material.uniforms
     const info=rescue.sunprints, r={ink:u.ink.value,radius:u.radius.value,miss:0,triangles:0,visible:0,probes:{},maxTexels:0}
     const key=scene.children.find(x=>x.isDirectionalLight&&x.castShadow)
     const sheet=key.shadow.map
     if(!sheet)throw Error('Missing native landing projection '+id)
     const gl=renderer.getContext(),old=renderer.getRenderTarget(),n=sheet.width
     const buf=new Uint8Array(n*n*4)
     renderer.setRenderTarget(sheet)
     gl.readPixels(0,0,n,n,gl.RGBA,gl.UNSIGNED_BYTE,buf)
     renderer.setRenderTarget(old)
     const pixel=102/n,pt=new T.Vector3(),inverse=deck.matrixWorld.clone().invert()
     q.body.traverseVisible(m=>{
       if(!m.isMesh||m.material.transparent||m.name.includes('注册号'))return
       if(!m.castShadow)throw Error('Missing caster '+m.name)
       const p=m.geometry.getAttribute('position'),idx=m.geometry.index
       const kind=m.name.split(' · ').at(-1)
       const N=(idx?.count||p.count)/3
       r.triangles+=N
       // Sample visible triangle barycentres, excluding projections with
       // vanishing area in the raster and those beyond the deck rail.
       const h=(i,out)=>{
         const a=idx?idx.getX(i):i
         out.fromBufferAttribute(p,a).applyMatrix4(m.matrixWorld)
         out.addScaledVector(light,-(out.y-floor.y)/light.y).applyMatrix4(inverse)
       }
       const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
       const sq=(x,y)=>x*x+y*y
       for(let i=0;i<N;i+=3){
         h(i*3,a);h(i*3+1,b);h(i*3+2,c)
         const area=Math.abs((b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y))
         if(area<pixel*pixel*.27)continue
         pt.copy(a).add(b).add(c).multiplyScalar(1/3)
         if(sq(pt.x,pt.y)>(r.radius-.42)**2)continue
         pt.applyMatrix4(deck.matrixWorld).applyMatrix4(key.shadow.matrix)
         if(Math.max(Math.abs(pt.x-.5),Math.abs(pt.y-.5))>.485)throw Error('Outside PCF viewport')
         r.visible++;r.probes[kind]=(r.probes[kind]||0)+1
         const x=Math.floor(pt.x*n),y=Math.floor(pt.y*n)
         let err=99
         for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
           const sample=4*((y+j)*n+x+k)
           const depth=(buf[sample]+256*(buf[sample+1]+256*(buf[sample+2]+256*buf[sample+3])))/4294967296
           if(depth<pt.z-.00036)err=Math.min(err,Math.hypot(k,j))
         }
         if(err>2.85)r.miss++;else r.maxTexels=Math.max(err,r.maxTexels)
       }
     })
     const oldCount=info.refreshes
     draw(0,true)
     r.repeat=info.refreshes-oldCount
     r.error=gl.getError()
     return r
   },{id,type})
   assert.equal(result.error,0);assert.ok(result.ink===0&&result.radius>=9.45)
   assert.ok(result.visible>180)
   assert.equal(result.repeat,0)
   metrics[type==='base'?'pads':'clinics']++
   for(const k of ['triangles','visible','miss'])metrics[k]+=result[k]
   for(const [k,v] of Object.entries(result.probes))metrics.probes[k]=(metrics.probes[k]||0)+v
   metrics.maxTexels=Math.max(metrics.maxTexels,result.maxTexels)
   console.log('Deck',id,type,'probes',result.visible,'misses',result.miss,'tiles',result.radius)
 }
 console.log('Geometric coverage',JSON.stringify(metrics))
 assert.ok(metrics.miss/metrics.visible<.0005)
 const live=await p.evaluate(()=>{
   const shots=[],info=rescue.sunprints,frame=(h,t0,rain)=>{
     frameVisit(['test','hangar',0,h,t0,[[80,78,-64],[0,2,0],16]])
     weather.set(rain,true)
     const count=info.refreshes
     draw(0,true)
     const q=rescue.fleet[0],u=q.shade.material.uniforms
     const sheet=deckTiles.get(u.source.value);if(u.ink.value>0&&(!sheet||sheet.width>256))throw Error('bad tile')
     return {active:q.shade.visible,ink:q.shade.visible?u.ink.value:0,delta:info.refreshes-count,alt:q.state.pos.y-q.state.r.p.position.y}
   }
   const noon=frame(12,0,0)
   const sheet=deckTiles.get(rescue.fleet[0].shade.material.uniforms.source.value)
   const gl=renderer.getContext(),rt=renderer.getRenderTarget(),buf=new Uint8Array(256*256*4)
   renderer.setRenderTarget(sheet)
   gl.readPixels(0,0,256,256,gl.RGBA,gl.UNSIGNED_BYTE,buf)
   renderer.setRenderTarget(rt)
   let solid=0,open=0,height=0
   for(let i=0;i<buf.length;i+=4){
     if(buf[i])solid++;else open++
     height=Math.max(height,buf[i+1])
   }
   const tile={solid,open,height}
   const rain=frame(12,0,2),night=frame(22,0,0)
   for(const v of [1.73,1.77,2.53,2.78,3.25,3.71,4.04,4.28,4.61,5.37,6.01])shots.push(frame(12,v,0))
   const count=info.refreshes
   frameVisit(['test','train',0,12,-88]);draw(0,true);draw(0,true)
   return {tile,noon,rain,night,shots,homeRefreshes:info.refreshes-count,holders:info.holders,error:renderer.getContext().getError()}
 })
 console.log('Flight and clock',JSON.stringify(live));assert.ok(live.noon.ink>live.rain.ink&&live.rain.ink>live.night.ink)
 assert.ok(live.tile.open>56000&&live.tile.solid>500&&live.tile.height>=35)
 assert.equal(live.night.ink,0)
 assert.equal(live.homeRefreshes,0)
 assert.equal(live.shots.at(-1).active,false)
 assert.ok(live.shots.slice(0,5).every(x=>x.delta>0))
 assert.ok(live.holders<=3)
 assert.equal(live.error,0)
 assert.deepEqual(errors,[])
 console.log('PASS dynamic landing light for all 12 homes and 12 hospital visits')
})
