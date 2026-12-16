// Offline geometry and gate audit. From the project folder run node studio/archive-geometry.cjs
process.chdir(__dirname)
const T=require('./three.min.js'),fs=require('node:fs'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync(name+'.js','utf8')
const blank=new Proxy({},{get:(_,k)=>k==='width'||k==='height'?1:()=>blank})
const source=['world','heartwood','relay'].map(read).join('\n;\n')+'\nreturn {makeArchive,makeRelay,heartPalette}'
const studio=new Function('THREE','document','Path2D','globalThis',source)(T,{getElementById:()=>null,createElement:()=>blank},class {},{stock:{canopies:new T.Texture(),surfaces:new T.DataArrayTexture(),brushed:new T.Texture(),cetacea:new T.Texture()}})
const t=performance.now()
const archive=studio.makeArchive(T),scene=archive.scene
const camera=new T.PerspectiveCamera(60,16/9,.035,5800)
const dt=performance.now()-t
scene.updateMatrixWorld(true)
console.log('Archive construction in ms',dt)
const seen=new Set(),materials=new Set()
let triangles=0,vertices=0,bytes=0,calls=0,totalInstances=0
const large=[]
scene.traverse(o=>{
 if(!o.isMesh||!o.geometry)return
 calls++
 const g=o.geometry,m=o.material
 const n=(o.isInstancedMesh?o.count:1)
 const num=(g.index?.count||g.attributes.position.count)/3*n
 if(num>15000)large.push([o.name||o.parent.name,m.type,num])
 triangles+=num
 if(o.isInstancedMesh){
   totalInstances+=n;bytes+=o.instanceMatrix.array.byteLength+o.instanceColor.array.byteLength
   assert.ok(o.instanceMatrix.array.every(Number.isFinite))
   assert.ok(o.instanceColor.array.every(Number.isFinite))
 }
 if(!seen.has(g)){
   seen.add(g);vertices+=g.attributes.position.count
   bytes+=g.index?.array.byteLength||0
   for(let k of Object.keys(g.attributes)){
     bytes+=g.attributes[k].array.byteLength
     assert.ok(g.attributes[k].array.every(Number.isFinite),k+' '+(o.name||o.parent.name||o.material.type))
   }
   if(g.index)for(let x of g.index.array)assert.ok(x<g.attributes.position.count)
 }
 if(!materials.has(m)&&m.isMeshPhongMaterial&&m.customProgramCacheKey().includes('archive-satin')){
   const shader={vertexShader:T.ShaderLib.phong.vertexShader,fragmentShader:T.ShaderLib.phong.fragmentShader,uniforms:{}}
   m.onBeforeCompile(shader)
   assert.ok(shader.fragmentShader.includes('lightEcho'))
   assert.ok(shader.vertexShader.includes('archivePoint'))
   assert.ok(!shader.fragmentShader.includes('undefined'))
   materials.add(m)
 }
})
console.log({calls,totalInstances,triangles,vertices,mb:bytes/1048576,shaders:materials.size})
console.log('Library',scene.children.find(x=>x.userData.catalogue)?.userData)
console.log('Large meshes',large.slice(0,7))

const meshes=[],hits=[]
scene.traverse(o=>{if(o.isMesh&&!o.material.transparent)meshes.push(o)})
for(const gate of archive.gates) {
 const tan=new T.Vector3(gate.normal.z,0,-gate.normal.x)
 for(let dx of [-2.14,-1.2,0,.82,2.14])for(let h of [.26,1.58,2.13,3.47]){
  const p=gate.center.clone().addScaledVector(gate.normal,14.76).addScaledVector(tan,dx)
  p.y+=h
  const r=new T.Raycaster(p,gate.normal.clone().negate(),0,15)
  const first=r.intersectObjects(meshes,false)[0]
  hits.push(first?.distance)
  assert.ok(Math.abs(first?.distance-14.733)<.007,'gate '+gate.index+' '+dx+' '+h+' '+first?.object?.name)
 }
 camera.position.copy(gate.center).addScaledVector(gate.normal,3);camera.position.y+=1.71
 archive.clamp(camera.position);archive.update(1.4,camera)
 assert.ok(gate.opening>=.96)
 for(let r=21.6;r<34;r+=.2){
   const p=gate.center.clone().addScaledVector(gate.normal,34-r);p.y=1.69
   const q=archive.clamp(p.clone())
   assert.ok(Math.abs(r-Math.hypot(q.x,q.z))<=.111,'radius '+r)
 }
}
console.log('Clear return rays',hits.length)
const frustum=new T.Frustum()
for(const {name,eye,aim,fov} of archive.views){
 assert.ok(eye.distanceTo(archive.clamp(eye.clone()))<=.01,'view '+name)
 camera.position.copy(eye);camera.fov=fov;camera.updateProjectionMatrix();camera.lookAt(aim);camera.updateMatrixWorld()
 archive.update(1.4,camera)
 frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 let count=0,draw=0
 scene.traverseVisible(o=>{if(o.isMesh&&(!o.frustumCulled||frustum.intersectsObject(o))){
    count+=(o.geometry.index?.count||o.geometry.attributes.position?.count)/3*(o.isInstancedMesh?o.count:1);draw++
 }})
 console.log(name,count,draw)
}
const pt=new T.Vector3(),lo=new T.Vector3(1e10,1e10,1e10),hi=new T.Vector3(-1e10,-1e10,-1e10)
let radiusMin=1e9,radiusMax=0,count=0
for(const g of scene.children.filter(o=>o.name.includes('光萼'))){
 g.traverse(o=>{
   if(!o.isMesh)return
   const p=o.geometry.attributes.position
   for(let i=0;i<p.count;i++){
     pt.fromBufferAttribute(p,i)
     lo.min(pt);hi.max(pt)
     pt.applyMatrix4(o.matrixWorld)
     radiusMin=Math.min(radiusMin,Math.hypot(pt.x,pt.z));radiusMax=Math.max(radiusMax,Math.hypot(pt.x,pt.z));count++
   }
 })
}
console.log({lo,hi,radiusMin,radiusMax,count});assert.ok(count>0&&radiusMax<34.45&&radiusMin>30.14)
let checks=0
for(let i=0;i<108;i++)for(let r=0;r<=38;r+=.91)for(let y of [-5,2.1,4.5,6.4,10,15]){
 const a=Math.PI*i/54,p=new T.Vector3(Math.cos(a)*r,y,-Math.sin(a)*r)
 archive.clamp(p)
 const d=Math.hypot(p.x,p.z)
 assert.ok(Number.isFinite(d)&&d>=8.059&&d<=33.901&&p.y>=1.57&&p.y<=13.52)
 checks++
}
console.log('Clamping cases',checks)

const library=scene.children.find(x=>x.userData.catalogue),levels=[.47,5.04,10.24,15.36,20.58]
const pose=new T.Matrix4(),measures=Array.from({length:120},()=>[])
const minPoint=new T.Vector3(),maxPoint=new T.Vector3(),point=new T.Vector3(),pos=new T.Vector3()
const limits={rMin:1e9,rMax:0,clearanceMin:1e9,overlapMax:0}
const faults=[]
let browsed=0
for(const mesh of library.children){
 if(!mesh.isInstancedMesh)continue
 const isShelf=mesh.material.vertexColors
 for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,pose)
   pos.setFromMatrixPosition(pose)
   const th=Math.atan2(-pos.z,pos.x)
   const serial=(Math.floor(th*60/Math.PI)+120)%120
   const alpha=(serial+.5)*Math.PI/60,C=Math.cos(alpha),S=Math.sin(alpha)
   minPoint.setScalar(1e9);maxPoint.setScalar(-1e9)
   for(let k=0;k<8;k++){
     point.set((k&1)-.5,((k>>1)&1)-.5,((k>>2)&1)-.5).applyMatrix4(pose)
     assert.ok(mesh.boundingSphere.containsPoint(point),'sector frustum '+mesh.name+' '+i)
     const r=Math.hypot(point.x,point.z)
     limits.rMin=Math.min(limits.rMin,r);limits.rMax=Math.max(limits.rMax,r)
     assert.ok(r<35.407&&r>34.501)
     const x=point.x*S+point.z*C,radial=point.x*C-point.z*S
     point.set(x,point.y,radial)
     minPoint.min(point);maxPoint.max(point)
   }
   if(isShelf)continue
   const id=mesh.instanceColor.array[i*3]
   if(id>=104)continue
   const level=levels.findIndex((h,i)=>h<=pos.y&&levels[i+1]>=pos.y)
   const bottom=levels[level]+.473,pitch=(levels[level+1]-levels[level]-.946-.182)/6
   const row=Math.floor((pos.y-bottom)/pitch),height=pitch-.06
   const lower=minPoint.y-(bottom+row*pitch+.06),upper=bottom+(row+1)*pitch-maxPoint.y
   limits.clearanceMin=Math.min(limits.clearanceMin,upper)
   if(lower<-.000003||upper<-.000003)faults.push({i,serial,row,level,lower,upper})
   const result={left:minPoint.x,right:maxPoint.x,bottom:minPoint.y,top:maxPoint.y,id,level,row}
   const prev=measures[serial]
   for(const p of prev){
      if(result.row!==p.row||result.level!==p.level)continue
      const X=Math.min(result.right,p.right)-Math.max(result.left,p.left)
      const Y=Math.min(result.top,p.top)-Math.max(result.bottom,p.bottom)
      limits.overlapMax=Math.max(limits.overlapMax,Math.min(X,Y))
      if(Math.min(X,Y)>.0001)faults.push({i,serial,result,p,X,Y})
   }
   prev.push(result);browsed++
 }
}
console.log('Shelf audit',{browsed,limits,faults:faults.length,examples:faults.slice(0,3)})
assert.deepEqual(faults.slice(0,3),[])
const plinths=scene.children.filter(o=>o.isGroup&&Math.abs(Math.hypot(o.position.x,o.position.z)-21.4)<.001)
const supports=[]
assert.equal(plinths.length,6)
for(let j=0;j<plinths.length;j++){
   const ground=plinths[j],core=ground.children.find(o=>o.isGroup&&o.position.y>=4.5)
   let maxDis=0,maxSize=0,objects=0
   for(let k=0;k<24;k++){
     archive.update(k*1.347,camera);ground.updateMatrixWorld(true)
     core.traverse(o=>{
       if(!o.isMesh)return
       if(!k)objects++
       const p=o.geometry.attributes.position
       for(let i=0;i<p.count;i+=k>0?6:1){
         point.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)
         const L=Math.hypot(point.x-ground.position.x,point.z-ground.position.z)
         maxDis=Math.max(maxDis,L);maxSize=Math.max(maxSize,point.y)
       }
     })
   }
   supports.push([j+1,objects,+maxDis.toFixed(3),+maxSize.toFixed(3)])
   assert.ok(maxDis<4.46&&maxSize<8.03,'exhibit '+j+' height '+maxSize+' width '+maxDis)
}
console.log('Display clearance over 24 phases',[...supports])
