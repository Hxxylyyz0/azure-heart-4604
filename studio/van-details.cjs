// node studio/van-details.cjs
// Supplement bypass-test.cjs with cab sight lines, swept tyre clearance and
// wiper travel. The software-only fixture uses no display or network access.
process.chdir(__dirname)
const fs=require('node:fs'),assert=require('node:assert/strict')

const T=global.THREE=require('./three.min.js')
const grad={addColorStop(){}}
global.document={createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return grad},createRadialGradient(){return grad},measureText(s){return {width:s.length*20}}},{get(o,k){return o[k]??(()=>{})}})
}}}}

const body=['world','seaway','crossings'].map(k=>fs.readFileSync(k+'.js','utf8')).join('\n')
const {marineStudio,makeResponseRoad}=new Function(body+';return {marineStudio,makeResponseRoad}')()
const scene=new T.Scene(),kit=marineStudio(T,scene)
const ways=Array.from({length:4},(_,i)=>({a:i*Math.PI*.5,name:'东北西南'[i]+'响应站'}))
scene.userData.weather={rain:{value:0}}
const system=makeResponseRoad(T,scene,kit,ways),{vehicle}=system
const extents=new T.Box3().setFromObject(vehicle,true)
const bound=[-1.349,0,-2.741,1.349,3.1471157,2.761]
assert.equal(vehicle.visible,false)
;[...extents.min.toArray(),...extents.max.toArray()].forEach((value,i)=>assert(Math.abs(value-bound[i])<1e-5,'vehicle envelope '+i))
let triangles=0,n=0,bytes=0
const meshes=new Set(),wheels=[],wipers=[]
vehicle.traverse(o=>{
 if(o.name==='刮臂')wipers.push(o)
 if(o.name.startsWith('海岬 · ')&&/[前后]桥/.test(o.name))wheels.push(o)
 if(!o.geometry)return
 const g=o.geometry
 triangles+=(g.index?.count||g.attributes.position.count)/3;n++
 if(meshes.has(g))return
 for(const a of Object.values(g.attributes)){
   bytes+=a.array.byteLength;assert(a.array.every(Number.isFinite),'nonfinite attribute in '+o.name)
 }
 if(g.index){
   bytes+=g.index.array.byteLength
   assert(g.index.array.every(i=>i<g.attributes.position.count),'out of bounds index')
 }
 meshes.add(g)
})
assert.equal(wheels.length,4)
assert.equal(wipers.length,2)
assert.equal(new Set(wheels.map(a=>a.children[0].geometry)).size,1)
const sample=system.trip(0,0).sample(6),cab=system.drive(sample,'cab',6);scene.updateMatrixWorld()
const lens=vehicle.worldToLocal(cab.eye.clone()),glazing=vehicle.children.find(c=>c.name.includes('双曲后视镜'))
const cast=(v,source=lens)=>{
 const target=vehicle.localToWorld(new T.Vector3(...v)),from=vehicle.localToWorld(source.clone())
 const ray=new T.Raycaster(from,target.clone().sub(from).normalize(),0,target.distanceTo(from)+.0002)
 return ray.intersectObject(vehicle,true).map(h=>[h.object.name,+(h.distance-target.distanceTo(from)).toFixed(4),h.object===glazing?glazing.geometry.attributes.medPane.getX(h.face.a):'-'])
}

// The two headlight inserts must sit in front of the bonnet across the bend.
const shell=vehicle.getObjectByName('支援车外壳与医疗舱')
let lensRays=0,hidden=0
for(const side of [-1,1])for(let i=0;i<29;i++)for(let j=0;j<15;j++){
 const x=.64+i*.0151,y=.886+j*.0144
 if(x<.753&&y<.926)continue
 const from=vehicle.localToWorld(new T.Vector3(side*x,y,-3.1)),aim=vehicle.localToWorld(new T.Vector3(side*x,y,-2))
 const hit=new T.Raycaster(from,aim.sub(from).normalize(),0,1).intersectObject(shell)[0]
 assert(hit,'open lamp housing')
 const finish=shell.geometry.attributes.inlay.getX(hit.face.a)
 if(finish===-1){
   if(hidden<6)console.log('behind body',x,y)
   hidden++
 }
 lensRays++
}
assert.equal(hidden,0,'paint obscures a lamp')
const rear=new T.Vector3(-1.35,4.08,10.13)
let rays=0
for(const suffix of ['行车记录面板','时速表','导航提示','· 海 岬  /  08','· MED    /    08']){
 let m;vehicle.traverse(c=>{if(c.name.endsWith(suffix))m=c})
 const g=m.geometry;g.computeBoundingBox()
 const r=g.boundingBox.max
 for(let iy=0;iy<=6;iy++)for(let ix=0;ix<=16;ix++){
   const position=new T.Vector3(r.x*(ix-8)/8.02,r.y*(iy-3)/3.01,0)
   const target=vehicle.worldToLocal(m.localToWorld(position)).toArray()
   const hits=cast(target,suffix.startsWith('·')?rear:lens)
   assert.equal(hits[0]?.[0],m.name,'obscured '+suffix+' ray '+ix+' / '+iy)
   rays++
 }
}
for(const y of [1.719,1.592]){
 const hits=cast([-1.203,y,-1.703])
 assert.deepEqual(hits.slice(0,2).map(h=>h[2]),[1,y>1.697?2:3])
}
const inside=[-.358,1.91,-5]
assert.deepEqual(cast(inside).map(h=>h[2]),[0])
const nav=vehicle.getObjectByName('海岬 · 导航提示')
let navEdge=0
for(const aspect of [.44,.462, .56,.66,.75,.85,1,1.22,1.5,16/9]){
 const n=T.MathUtils.clamp((1.38-aspect)/.89,0,1)
 const p=system.drive(sample,'cab',6,n)
 scene.updateMatrixWorld()
 const camera=new T.PerspectiveCamera(p.fov,aspect,.052,10500)
 camera.position.copy(p.eye);camera.lookAt(p.aim);camera.updateMatrixWorld()
 for(const x of [-.195,.195])for(let y of [-.041,.041]){
   const w=nav.localToWorld(new T.Vector3(x,y,0)),q=w.clone().project(camera)
   assert.equal(cast(vehicle.worldToLocal(w.clone()).toArray())[0]?.[0],nav.name)
   navEdge=Math.max(navEdge,Math.abs(q.x),Math.abs(q.y))
 }
}
assert(navEdge<.93)
scene.userData.weather.rain.value=1
let wMax=0
for(let j=0;j<=64;j++){
 const t=j*Math.PI/64/5.13
 system.drive(sample,'cab',t)
 scene.updateMatrixWorld()
 for(const w of wipers){
   wMax=Math.max(wMax,Math.abs(w.rotation.z))
   const pos=w.children[0].geometry.attributes.position
   for(let i=0;i<pos.count;i++){
     const p=vehicle.worldToLocal(w.children[0].localToWorld(new T.Vector3().fromBufferAttribute(pos,i)))
     assert(p.y<2.291&&Math.abs(p.x)<.895,'wiper beyond glazing')
   }
 }
}
assert(wMax>1.25)
scene.userData.weather.rain.value=0
let gap=0,odometer=0,turn=0,samples=0,clearance=1
for(let routeID=0;routeID<ways.length;routeID++){
 const trip=system.trip(routeID,0),previous=[]
 for(let j=0;j<=900;j++){
   const t=j/900*(trip.duration+5),frame=trip.sample(t)
   system.drive(frame,'chase',t)
   const p=frame.route.local(frame.distance)
   wheels.forEach((q,idx)=>{
     const {x,y,z}=q.position,d=Math.sign(x)
     const a=q.rotation.y-(d<0?Math.PI:0)
     const m=q.children[0],rotation=m.rotation.x
     if(j>0)assert((rotation-previous[idx])*d<0,'tyre reversed')
     previous[idx]=rotation
     odometer=Math.max(odometer,Math.abs(rotation))
     turn=Math.max(turn,Math.abs(a))
     // Ground contact relative to the two raised roundabout surfaces.
     const X=p.x-z*p.dx-x*p.dz,Z=p.z-z*p.dz+x*p.dx
     const r0=Math.hypot(X+93,Z),r1=Math.hypot(X-58,Z)
     const target=r0<11.27?.014:r1<8.91?.019:0
     const off=rotation-Math.round(rotation*32/Math.PI)*Math.PI/32
     if(Math.abs(r0-11.27)>.09&&Math.abs(r1-8.91)>.09)gap=Math.max(gap,Math.abs(y-.467*Math.cos(off)-target))
     samples++
     if(routeID||j%9) return
     // Test against the fender well, including the flared front edge.
     q.updateMatrix();m.updateMatrix()
     const M=q.matrix.clone().multiply(m.matrix),v=new T.Vector3()
     const attr=m.geometry.attributes.position
     for(let k=0;k<attr.count;k++){
       v.fromBufferAttribute(attr,k).applyMatrix4(M)
       const dz=Math.hypot(v.z-z,Math.max(0,v.y-.467))
       const wall=Math.abs(v.x)-.651
       const arch=Math.abs(v.x)>1.08?.504:.557
       clearance=Math.min(clearance,wall,arch-dz)
     }
   })
 }
}
assert(gap<.00058,'tire gap '+gap)
assert(clearance>0,'tire strikes wheel well '+clearance)
assert(turn>.18&&turn<.29&&odometer>1840)
system.drive(null)
assert.equal(vehicle.visible,false)
console.log({triangles,navEdge,draws:n,bytes,rays,lensRays,samples,wiperAngle:wMax,maxSteer:turn,maxGapMM:gap*1000,minWheelMarginMM:clearance*1000})
