// Sample frame cadence and scene complexity at the most common locations.
// Measurements are for the selected browser and monitor, not a device promise.
const {pathToFileURL}=require('url')
if(!process.argv[2])require('./build.cjs')
require('./browser.cjs')(async p=>{
 const start=Date.now()
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.waitForFunction(()=>window.ready===true,null,{timeout:90000})
 console.log('Startup',Date.now()-start,'ms',await p.evaluate(()=>{let gl=renderer.getContext();return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}))
 for(let kind of ['train','map','metro','gate','inside','bridge','school','open','fleet','pier','rider','response','rescue','post','seated','guard','head','dive','manta','turtle','flyingfish']){
   const r=await p.evaluate(async kind=>{
     if(kind==='train')changeMode(0,true)
     else if(kind==='map')changeMode(4,true)
     else if(kind==='seated'){changeMode(1,true);seating.select(1,'07B',true)}
     else if(kind==='guard'){voyage.go('open',6);voyage.trip.lens='close'}
     else if(kind==='inside')voyage.descend(0)
     else if(lenses.some(item=>item[0]===kind))watchNature(kind)
     else voyage.go(kind,0)
     const wait=()=>new Promise(r=>requestAnimationFrame(r))
     for(let j=0;j<12;j++)await wait()
     const now=performance.now()
     let n=0,samples=[]
     while(performance.now()-now<1200){
       const a=performance.now()
       await wait();n++;samples.push(performance.now()-a)
     }
     const ms=performance.now()-now,report=optics.enabled?optics.stats:renderer.info.render
     let total=0,w=0,by=[]
     const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
     voyage.scene.traverseVisible(m=>{
       if(!m.isMesh||m.frustumCulled&&!frustum.intersectsObject(m))return
        const g=m.geometry,tri=Math.min(g.drawRange.count,g.index?g.index.count:g.attributes.position.count)/3*(m.isInstancedMesh?m.count:1)
       w++;total+=tri
       if(tri>=20000){
         let q=m
         while(!q.name&&q.parent)q=q.parent
         by.push([q.name||m.material.type,Math.round(tri/1000)])
       }
     })
     return [+(1000*n/ms).toFixed(1),samples.sort((a,b)=>a-b)[n>>1].toFixed(1),quality.toFixed(2),report.calls,Math.round(report.triangles/1000),by.sort((a,b)=>b[1]-a[1]).slice(0,6)]
   },kind)
   console.log(kind,JSON.stringify(r))
 }
})
