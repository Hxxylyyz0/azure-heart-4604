// Geometry audit for active screen faces, including supporting trays and
// later additions such as podium ledges and inter-building galleries.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs')
process.chdir(__dirname)
const T=global.THREE=require('./three.min.js'),V=T.Vector3
const gradient={addColorStop(){}}
global.document={createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return gradient},createRadialGradient(){return gradient}},{get(t,p){return t[p]??(()=>{})}})
}}}}
const code=n=>fs.readFileSync(n+'.js','utf8')
const scene=new T.Scene(),src=code('world')+'\n'+code('city')+'\n'+code('network')
new Function('T','scene',src+'\nmakeCity(T,scene);makeNetwork(T,scene);')(T,scene)
scene.updateMatrixWorld(true)
const plates=[],meshes=[],zones=new Map()
function gridKey(x,z){return x*1000+z}
function overlaps(ax,bx,az,bz,fn){
 for(let x=Math.floor(ax/27);x<=Math.floor(bx/27);x++)
 for(let z=Math.floor(az/27);z<=Math.floor(bz/27);z++)fn(gridKey(x,z))
}
function plate(name,id,A,B,C,D){
 const origin=A.clone().add(B).add(C).add(D).multiplyScalar(.25)
 const i=B.clone().sub(A),j=D.clone().sub(A)
 const hx=i.length()*.5,hy=j.length()*.5
 i.normalize();j.normalize()
 const normal=i.clone().cross(j).normalize()
 const box=new T.Box3().setFromPoints([A,B,C,D,origin.clone().addScaledVector(normal,-2)]).expandByScalar(.1)
 const q={name,id,origin,box,normal,i,j,hx,hy,corners:[A,B,C,D],number:plates.length,back:Infinity,wall:Infinity,hits:0}
 plates.push(q)
 overlaps(box.min.x,box.max.x,box.min.z,box.max.z,k=>{
  if(!zones.has(k))zones.set(k,[])
  zones.get(k).push(q)
 })
}
const point=(attr,j,m)=>new V().fromBufferAttribute(attr,j).applyMatrix4(m)
scene.traverse(m=>{
 if(!m.isMesh||m.isInstancedMesh)return
 const g=m.geometry,attr=g.attributes.position,uv=g.attributes.panel
 if(!attr||!g.index)return
 meshes.push(m)
 if(uv){
  for(let j=0;j<uv.count;j++){
   if(uv.getZ(j)>-1.5)continue
   // Panel quads are stored as four unique vertices even when a
   // preceding polygonal roof has an odd number of vertices.
   assert(j+3<uv.count&&uv.getZ(j+3)===uv.getZ(j))
   plate(m.name,-2-uv.getZ(j),...[0,1,2,3].map(k=>point(attr,j+k,m.matrixWorld)))
   j+=3
  }
 }else if(m.material.name==='中枢区 · 全彩灯箱'){
  for(let j=0;j<attr.count;j+=4){
   plate(m.name,Math.floor(g.attributes.uv.getX(j)/2),...[0,2,3,1].map(k=>point(attr,j+k,m.matrixWorld)))
  }
 }
})
const a=new V(),b=new V(),c=new V(),p=new V(),hit=new V(),ray=new T.Ray()
const faults=[]
function test(q,label,mount=true){
 const {i,j,normal,origin,hx,hy}=q
 const polygon=[a,b,c].map(v=>{
  p.copy(v).sub(origin)
  return [i.dot(p),j.dot(p),normal.dot(p)]
 })
 if(polygon.every(v=>v[2]<-.003)){
  if(!mount)return
  ray.set(origin,p.copy(normal).negate())
  if(ray.intersectTriangle(a,b,c,false,hit)){
   const d=origin.distanceTo(hit)
   q.back=Math.min(q.back,d)
   if(d>.17)q.wall=Math.min(q.wall,d)
  }
  return
 }
 let face=polygon
 for(let [axis,dir,extent] of [[2,-1,.002],[2,1,.10],[0,1,hx-.045],[0,-1,hx-.045],[1,1,hy-.045],[1,-1,hy-.045]]){
  let next=[]
  for(let k=0;k<face.length;k++){
   const A=face[k],B=face[(k+1)%face.length]
   const l=dir*A[axis]-extent,r=dir*B[axis]-extent
   if(l<0)next.push(A)
   if((l<0)!==(r<0))next.push(A.map((v,i)=>v+(B[i]-v)*l/(l-r)))
  }
  if(!next.length)return
  face=next
 }
 if(!q.hits++)faults.push([q.name,q.number,q.id,q.origin.toArray().map(x=>+x.toFixed(2)),label])
}
// A coplanar screen can hide another without piercing either tray.
for(const q of plates)for(const r of plates){
 if(q===r||!q.box.intersectsBox(r.box))continue
 const [A,B,C,D]=r.corners
 a.copy(A);b.copy(B);c.copy(C)
 test(q,r.name+' #'+r.number,false)
 b.copy(C);c.copy(D)
 test(q,r.name+' #'+r.number,false)
}
let serial=0
for(const m of meshes){
 const g=m.geometry,id=g.index.array,attr=g.attributes.position,uv=g.attributes.panel
 if(m.material.name==='中枢区 · 全彩灯箱')continue
 for(let n=0;n<id.length;n+=3){
  if(uv&&uv.getZ(id[n])<-1.5)continue
  a.fromBufferAttribute(attr,id[n]).applyMatrix4(m.matrixWorld)
  b.fromBufferAttribute(attr,id[n+1]).applyMatrix4(m.matrixWorld)
  c.fromBufferAttribute(attr,id[n+2]).applyMatrix4(m.matrixWorld)
  const ax=Math.min(a.x,b.x,c.x),bx=Math.max(a.x,b.x,c.x)
  const az=Math.min(a.z,b.z,c.z),bz=Math.max(a.z,b.z,c.z)
  const ay=Math.min(a.y,b.y,c.y),by=Math.max(a.y,b.y,c.y)
  if(by<6)continue
  serial++
  overlaps(ax,bx,az,bz,key=>{
   const list=zones.get(key)
   if(!list)return
   for(let q of list){
    const {min,max}=q.box
    if(q.last===serial||min.x>bx||min.y>by||min.z>bz||max.x<ax||max.y<ay||max.z<az)continue
    q.last=serial;test(q,m.name)
   }
  })
 }
}
console.log({plates:plates.length,classes:new Set(plates.map(x=>x.id)).size,faces:serial,
  occlusions:faults.length,floating:plates.filter(p=>p.back>.2).length,unanchored:plates.filter(p=>p.wall>1.8).length})
if(faults.length)console.log('Occlusions',faults.slice(0,22))
for(let p of plates.filter(p=>p.back>.2||p.wall>1.8).slice(0,12))console.log('Anchors',p.name,p.id,p.origin.toArray(),p.back,p.wall)
assert(plates.length>600)
assert.equal(new Set(plates.map(p=>p.id)).size,40)
assert(plates.every(p=>Number.isInteger(p.id)&&p.id>=0&&p.id<40))
assert(plates.every(p=>p.back<.2&&p.wall<1.8))
assert.equal(faults.length,0)

