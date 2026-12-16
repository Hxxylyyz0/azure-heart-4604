// Independent camera study for the source tree and the archive.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8')
require('./browser.cjs')(async page=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.context().setOffline(true)
 await page.setViewportSize({width:1280,height:800})
 const badge=fs.readFileSync('azure-heart.png').toString('base64')
 await page.setContent('<html><style>body{margin:0}</style><body><img hidden id="azureHeart" src="data:image/png;base64,'+badge+'"></body></html>')
 const sources=['three.min.js','world.js','heartwood.js','relay.js'].map(read).join('\n;\n').replace('/*SKY_MAPS*/',()=>JSON.stringify(["kloofendal_48d_partly_cloudy_puresky_hdri_4k","industrial_sunset_02_puresky_hdri_4k","belfast_sunset_puresky_hdri_4k","mud_road_puresky_hdri_4k"].map(n=>fs.readFileSync(n+'.webp').toString('base64'))))
 await page.addScriptTag({content:sources})
 const archiveOnly=process.argv.slice(2).every(s=>s.startsWith('arc'))
 await page.evaluate(archiveOnly=>{
   const T=THREE,renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
   document.body.appendChild(renderer.domElement)
   renderer.setSize(innerWidth,innerHeight)
   const cam=new T.PerspectiveCamera(58,1.6,.035,4800)
   const scene=new T.Scene()
   const sky=archiveOnly?null:skyWorld(scene),relay=archiveOnly?null:makeRelay(T,scene)
   const patch=new T.Mesh(new T.CircleGeometry(110,120),new T.MeshLambertMaterial({color:0x78b24e}))
   patch.rotation.x=-Math.PI/2;patch.position.set(-870,6.31,0);scene.add(patch)
   let archive
   window.auditWoods=()=>{
     if(!archive)archive=makeArchive(T)
     const report={hits:0,clearGroundPaths:0,clearReturnPaths:0,clampChecks:0,finiteVertices:0,issues:[],layers:[]}
     for(let [level,world,obj,top] of [[0,scene,relay,scene.getObjectByName('源树 · 生长环与六座记忆门')],[1,archive.scene,archive,archive.scene]]){
       const meshes=[]
       world.updateMatrixWorld(true)
       top.traverse(o=>{if(o.isMesh&&!o.material.transparent)meshes.push(o)})
       const seen=new Set()
       world.traverse(o=>{
         if(!o.isMesh||seen.has(o.geometry))return
         seen.add(o.geometry)
         const p=o.geometry.attributes.position.array
         report.finiteVertices+=p.length/3
         if(!p.every(Number.isFinite))report.issues.push({level,mesh:o.name,invalid:'position'})
       })
       for(const gate of obj.gates){
         const tang=new T.Vector3(gate.normal.z,0,-gate.normal.x)
         for(let dx of [-2.14,-1.2,0,.82,2.14])for(let h of [.26,1.58,2.13,3.47]){
           const p=gate.center.clone().addScaledVector(gate.normal,14.76).addScaledVector(tang,dx)
           p.y+=h
           const ray=new T.Raycaster(p,gate.normal.clone().negate(),0,15)
           let hit=ray.intersectObjects(meshes,false)[0]
           report.hits++
           report[level?'clearReturnPaths':'clearGroundPaths']++
           if(!hit||Math.abs(hit.distance-14.733)>.007)report.issues.push({level,gate:gate.index,dx,h,d:hit?.distance,m:hit?.object?.material?.type})
         }
         cam.position.copy(gate.center).addScaledVector(gate.normal,3)
         cam.position.y+=1.71
         if(level){archive.clamp(cam.position);archive.update(1.4,cam)}
         else relay(1.4,0,cam)
         if(gate.opening<.96)report.issues.push({level,gate:gate.index,opening:gate.opening})
       }
       if(level){
         for(let {name,eye} of archive.views){
            if(eye.distanceTo(archive.clamp(eye.clone()))>.01)report.issues.push({name,clipped:'view'})
         }
         for(let {center,normal,index} of archive.gates)for(let r=21.6;r<34;r+=.2){
           const p=center.clone().addScaledVector(normal,34-r);p.y=1.69
           const q=archive.clamp(p.clone())
           if(Math.abs(r-Math.hypot(q.x,q.z))>.111)report.issues.push({index,r,clipped:'doorway'})
         }
         for(let i=0;i<108;i++)for(let r=0;r<=38;r+=.91)for(let y of [-5,2.1,4.5,6.4,10,15]){
           const a=Math.PI*i/54,p=new T.Vector3(Math.cos(a)*r,y,-Math.sin(a)*r)
           archive.clamp(p)
           const d=Math.hypot(p.x,p.z)
           if(!Number.isFinite(d)||d<8.059||d>33.901||p.y<1.57||p.y>13.52)report.issues.push({r,y,d,index:i})
           report.clampChecks++
         }
       }
       if(!level)world.traverse(o=>{
         if(o.geometry){
            const m=o.geometry,t=m.index?m.index.count/3:m.attributes.position?.count/3,tris=Math.floor(t*(o.isInstancedMesh?o.count:m.instanceCount||1))
            if(tris>21000)report.layers.push([o.name||o.parent.name,o.material?.type,tris])
         }
       })
     }
     return report
   }
   window.woodshot=([name,r=59,y=9.7,aimR=44,aimY=11.2,fov=58,hour=12,angle=0,angle2=0,t=1.1])=>{
    const local=name.startsWith('arc'),k=hour>=17||hour<8?1:0
    let sc=scene
    cam.fov=fov;cam.updateProjectionMatrix()
    if(local){if(!archive)archive=makeArchive(T);sc=archive.scene}
    const target=(r,a,y)=>new T.Vector3((local?0:-870)+r*Math.cos(a),y,-r*Math.sin(a))
    cam.position.copy(target(r,angle,y));cam.lookAt(target(aimR,angle2,aimY));cam.updateMatrixWorld()
    if(local){archive.update(t,cam)}
    else{sky(t,k,0,hour,cam);relay(t,k,cam)}
    renderer.render(sc,cam)
    const info=renderer.info.render
    return [info.calls,info.triangles,info.points,renderer.info.memory.geometries,renderer.info.memory.textures]
   }
 },archiveOnly)
 await page.waitForTimeout(200)
 for(const str of process.argv.slice(2)){
  let [name,...params]=str.split(',')
  if(name==='audit'){
    const report=await page.evaluate(()=>window.auditWoods())
    console.log('Gate clearance',report)
    assert.deepEqual(report.issues,[])
    continue
  }
  const info=await page.evaluate(values=>window.woodshot(values),[name,...params.map(Number)])
  console.log(name,info)
  await page.screenshot({path:path.join(__dirname,'review','wood-'+name+'.jpg'),quality:93})
 }
 assert.deepEqual(errors,[])
}).catch(e=>{console.error(e);process.exitCode=1})
