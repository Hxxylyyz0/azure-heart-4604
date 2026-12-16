// Sweep complete moving body profiles around the 3 circular corridors.
// Clip each triangle into thin height slices. The radial extrema of the
// resulting polygons bound a continuous sweep rather than isolated poses.
const fs=require('node:fs'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js')
process.chdir(__dirname)
const grad={addColorStop(){}}
global.document={getElementById(){return {addEventListener(){}}},createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return grad},createRadialGradient(){return grad}},{get(t,p){return t[p]??(()=>{})}})
}}}}
// With "roads", sweep the 22 through lanes instead. The join/exit portions
// of the slip roads are covered separately by network-test.cjs.
const roads=process.argv[2]==='roads'
const code=['world','air','city','seaway','network','pier','ferry','baybus','crossings','lifts','coach','train','rim','scree','islands','sentinels'].map(k=>fs.readFileSync(k+'.js','utf8')).join('\n')
const {scene,train,islands,rail,net,bridges}=new Function('T',code+`
 const scene=new T.Scene(),kit=marineStudio(T,scene),net=makeNetwork(T,scene),bridges=makeCrossings(T,scene,kit,net)
 const lifts=makeLifts(T,kit,bridges),islands=makeIslands(T,scene,kit),rail=new T.Group()
 const guards=makeSentinels(T,scene,kit),piers=makePiers(T,scene),train=makeTrain(T)
 scene.add(rail);railway(rail)
 // Populate instance buffers before measuring them. New Three.js instances
 // are initially all identity matrices at the project's origin.
 net(0,0,{position:new T.Vector3(0,20,0)})
 train.cars.forEach((car,i)=>{const s=-i*train.pitch;scene.add(car);car.position.copy(at(s,0,3.2));car.rotation.y=s/R})
 if(${roads}){makeCity(T,scene);makeTraffic(T,scene)}
 return {scene,train,islands,rail,net,bridges}
`)(T)
const {cars,fleet,roadPose}=islands.crew
const rolling=scene.children.filter(m=>m.isInstancedMesh&&['巡游车','冷链配送车','环海巴士'].includes(m.name))
const moving=new Set([...cars,...fleet,...train.cars,...rolling,...bridges.shuttles.fleet.map(q=>q.root)])
const v=new T.Vector3(),tr=new T.Matrix4(),inst=new T.Matrix4()
function faces(mesh,label,fn){
 if(!mesh.isMesh||!mesh.geometry.attributes.position)return
 const g=mesh.geometry,cs=g.attributes.position,id=g.index
 if(!g.boundingBox)g.computeBoundingBox()
 const b=new T.Box3()
 for(let j=0;j<(mesh.isInstancedMesh?mesh.count:1);j++){
  if(mesh.isInstancedMesh){mesh.getMatrixAt(j,inst);tr.multiplyMatrices(mesh.matrixWorld,inst)}
  else tr.copy(mesh.matrixWorld)
  b.copy(g.boundingBox).applyMatrix4(tr)
  if(b.max.y<3||b.min.y>25)continue
  const P=Array.from({length:cs.count},(_,i)=>{
    v.fromBufferAttribute(cs,i).applyMatrix4(tr)
    return [v.x+870,v.y,v.z]
  })
  const at=i=>P[id?id.getX(i):i]
  for(let i=0,n=id?id.count:cs.count;i<n;i+=3)fn(at(i),at(i+1),at(i+2),label)
 }
}
function clip(poly,y,sign){
 const out=[]
 let a=poly.at(-1),A=(a[1]-y)*sign
 for(const b of poly){
  const B=(b[1]-y)*sign
  if((A<0)!==(B<0)){
   const t=A/(A-B)
   out.push([a[0]+(b[0]-a[0])*t,y,a[2]+(b[2]-a[2])*t])
  }
  if(B>=0)out.push(b)
  a=b;A=B
 }
 return out
}
function radius(p){
 let lo=Infinity,hi=0,a=p.at(-1)
 for(const b of p){
   const x=a[0],z=a[2],u=b[0]-x,w=b[2]-z
   const frac=Math.max(0,Math.min(1,-(u*x+w*z)/(u*u+w*w||1)))
   lo=Math.min(lo,(x+u*frac)**2+(z+w*frac)**2)
   hi=Math.max(hi,x*x+z*z);a=b
 }
 return [Math.sqrt(lo),Math.sqrt(hi)]
}
const levels=32,groups=[]
function profile(name,center,minHeight,maxHeight){
 const rows=new Map()
 let n=0
 return {name,center,rows,minHeight,maxHeight,get n(){return n},
 add(a,b,c){
   const lo=Math.max(minHeight,Math.min(a[1],b[1],c[1])),hi=Math.min(maxHeight,Math.max(a[1],b[1],c[1]))
   if(hi<lo)return
   n++
   for(let j=Math.floor(levels*lo);j<=Math.floor(levels*hi);j++){
    const base=clip([a,b,c],Math.max(minHeight,j/levels),1)
    if(!base.length)continue
    const poly=clip(base,Math.min(maxHeight,(j+1)/levels),-1)
    if(!poly.length)continue
    const [m,M]=radius(poly),prior=rows.get(j)||[Infinity,-Infinity]
    rows.set(j,[Math.min(prior[0],m),Math.max(prior[1],M)])
   }
 },gaps:[],tests:0}
}
// The wheel-running surfaces and the current collection wire are contact
// surfaces. Test train bodywork between them and track above the rim deck.
const wireBottom=8.45-Math.SQRT2*.025/2 // square section with any rotation
const coach=profile('train',870,3.226,wireBottom-.00001),orbit=profile('outer',2043,9.286,24)
const traffic=Array.from({length:4},(_,i)=>profile('lane'+i,roadPose(0,i).r,6.328,12.1))
if(!roads)groups.push(coach,orbit,...traffic)
function take(r,band){
 r.traverseVisible(o=>faces(o,o.name,band.add))
}
const cam={position:new T.Vector3(0,90,0)}
train.setInside(false)
if(roads){
 assert.equal(rolling.length,6)
 const through=new Map()
 for(const {r,y,j,kind,a} of net.flow){
   let band=through.get(r)
   if(!band){
     band=profile('r'+r.toFixed(2),r,y+.16,y+4.25)
     band.types=new Set();band.drivers=[]
     through.set(r,band)
   }
   band.types.add(kind);band.drivers.push(a)
 }
 let minSeparation=Infinity
 for(const [r,band] of through){
   const a=band.drivers.sort((a,b)=>a-b)
   const gap=Math.min(...a.map((ang,i)=>(i===0?ang+Math.PI*2-a.at(-1):ang-a[i-1])*r))
   minSeparation=Math.min(minSeparation,gap)
   for(const kind of band.types){
     const m=new T.Mesh(rolling[kind].geometry)
     m.position.set(r-870,band.minHeight-.16,0);m.updateMatrixWorld(true)
     take(m,band)
   }
   groups.push(band)
 }
 assert.equal(groups.length,22)
 assert.ok(minSeparation>12)
 console.log('Through lanes',groups.length,'drivers',net.flow.length,'smallest same-lane pitch',minSeparation)
 scene.updateMatrixWorld(true)
}else{
for(const angle of [-.002,0,.002]){
 train.cars.forEach(c=>{c.rotation.z=angle;c.updateMatrixWorld(true);take(c,coach)})
}
for(let k=0;k<23;k++){
 islands.update(k*.487,cam);scene.updateMatrixWorld(true)
 for(let i=0;i<3;i++){fleet[i].visible=true;take(fleet[i],orbit)}
 if(!k)for(let i=0;i<12;i++){cars[i].visible=true;take(cars[i],traffic[i%4])}
}
}
let triangles=0
function check(a,b,c,label){
 const y0=Math.min(a[1],b[1],c[1]),y1=Math.max(a[1],b[1],c[1])
 if(y1<3.226||y0>24)return
 const x0=Math.min(a[0],b[0],c[0]),x1=Math.max(a[0],b[0],c[0])
 const z0=Math.min(a[2],b[2],c[2]),z1=Math.max(a[2],b[2],c[2])
 const lo=Math.sqrt(Math.max(x0,-x1,0)**2+Math.max(z0,-z1,0)**2),hi=Math.sqrt(Math.max(x0*x0,x1*x1)+Math.max(z0*z0,z1*z1))
 if(roads?hi<412||lo>1214:hi<862||lo>2058||lo>882&&hi<2006)return
 triangles++
 for(const band of groups){
  if(y0>band.maxHeight||y1<band.minHeight||lo>band.center+12||hi<band.center-12)continue
  let d=Infinity,at
  for(let j=Math.floor(levels*y0);j<=Math.floor(levels*y1);j++){
   const row=band.rows.get(j)
   if(!row||lo>row[1]+1.25||hi<row[0]-1.25)continue
   const cut=clip([a,b,c],Math.max(j/levels,band.minHeight),1)
   if(!cut.length)continue
   const pts=clip(cut,Math.min((j+1)/levels,band.maxHeight),-1)
   if(!pts.length)continue
   const [m,M]=radius(pts)
   const gap=Math.max(row[0]-M,m-row[1])
   band.tests++
   if(gap<d){d=gap;at=[j/levels,m,M,...row].map(x=>+x.toFixed(4))}
  }
  if(d!==Infinity&&(!roads||d<0||!band.gaps.length||d<band.gaps.at(-1).d))band.gaps.push({d,at,label,p:a.map(x=>+x.toFixed(2))})
 }
}
function scan(root,name='sea'){
 if(moving.has(root))return
 // This ring is drawn only as a cartographic overlay in the aerial atlas.
 if(root.geometry?.type==='RingGeometry'&&root.position.y===4.2&&root.parent===rail)return
 const title=root.name||name
 faces(root,title,check)
 for(const child of root.children)scan(child,title)
}
scan(scene)
console.log('Nearby static triangles',triangles)
let failures=0
for(const g of groups){
 const list=g.gaps.sort((a,b)=>a.d-b.d)
 const hits=list.filter(q=>q.d<-.0001)
 const found=new Set()
 const bad=hits.filter(q=>!found.has(q.label)&&found.add(q.label))
 console.log(g.name,g.n,'moving triangles',g.tests,'slices',hits.length,'hits',list[0]||'clear (>1.25 m)')
 if(bad.length)console.log(bad.slice(1,5))
 assert.ok(g.n>100&&g.rows.size>20)
 failures+=hits.length
}
assert.equal(failures,0)
