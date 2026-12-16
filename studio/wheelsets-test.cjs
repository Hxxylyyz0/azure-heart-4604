// Wheel–rail registration against the rendered rail heads and the actual
// tyre vertices. This pass uses only Node and the bundled Three.js.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const T=require('./three.min.js'),noop=()=>{},grad={addColorStop:noop},images=[],labels=[]
const context=new Proxy({createLinearGradient:()=>grad,createRadialGradient:()=>grad,
  drawImage:(o,...q)=>images.push(q),fillText:(w,x,y)=>labels.push([w,x,y])},{get(o,k){return o[k]??noop}})
const document={createElement(){return {getContext:()=>context}},getElementById(){return {complete:true,naturalWidth:216}}}
const src=['world','coach','train'].map(n=>fs.readFileSync(path.join(__dirname,n+'.js'),'utf8')).join('\n')
const {makeTrain,railway,at,R,L,step}=new Function('T','THREE','document',src+';return {makeTrain,railway,at,R,L,step}')(T,T,document)
const route=new T.Scene(),train=makeTrain(T),scene=new T.Scene(),lead=train.cars[0]
train.cars.forEach(c=>scene.add(c))
assert.ok(images.some(([x,y,w,h])=>Math.abs(x+w*.5-1792)<.3&&Math.abs(y+112*h/216-256)<.3))
assert.ok(!labels.some(([w,x,y])=>x>=1536&&y<512&&w.replaceAll(' ','')==='4604'))
assert.ok(labels.some(([w,x,y])=>x===1272&&y===100&&w==='4604'))
const get=(s)=>lead.getObjectByName('蔚蓝之心 · 轮对'+s+'景')
const batches=[get('远'),get('近')],camera=new T.PerspectiveCamera(55,1,.04,10000)
assert.equal(batches[0].material,batches[1].material)
const V=()=>new T.Vector3(),M=()=>new T.Matrix4(),instance=M(),model=M(),world=M()
const q=V(),span=V(),count=1080,heads=[new Map(),new Map()]
const nearSector=(x,z)=>Math.floor((Math.atan2(-z,x+R)/(2*Math.PI)+1)%1*count)
railway(route)
route.updateMatrixWorld(true)
// Read the position, top and physical width of each of the segmented rails.
route.traverse(m=>{
 if(!m.isInstancedMesh)return
 for(let i=0;i<m.count;i++){
   m.getMatrixAt(i,instance);world.multiplyMatrices(m.matrixWorld,instance)
   span.setFromMatrixScale(world)
   if(Math.abs(span.x-.124)>.00001||Math.abs(span.y-.044)>.00001)continue
   q.setFromMatrixPosition(world)
   const n=nearSector(q.x,q.z),d=Number(Math.hypot(q.x+R,q.z)>R)
   heads[d].set(n,{mat:world.clone().invert(),width:span.x,depth:span.z,top:q.y+span.y*.5})
 }
})
assert.deepEqual(heads.map(v=>v.size),[count,count])
const flanges=[]
const rim=batches.map(({geometry:g})=>{
  const positions=g.attributes.position,groups=[[],[]]
  const used=new Set(),lip=[]
  flanges.push(lip)
  for(let i=0;i<positions.count;i++){
    const v=V().fromBufferAttribute(positions,i),d=Math.sign(v.x)
    assert.ok(Number.isFinite(v.length()))
    const match=Math.abs(Math.hypot(v.y,v.z)-(R+d*.755)/2160)<.00001
    if(Math.hypot(v.y,v.z)>(R+d*.755)/2160+.001)lip.push(v)
    if(match&&Math.abs(v.x)>.75&&Math.abs(v.x)<.798){
      const key=v.x.toFixed(5)
      used.add(key);groups[Number(d>0)].push(v)
    }
  }
  assert.equal(used.size,2)
  assert.ok(groups[0].length===groups[1].length&&groups[0].length>=20)
  return groups
})
function draw(s,t,mode){
 scene.userData.travelPosition=s
 train.cars.forEach((m,i)=>{
   const u=s-i*train.pitch
   m.position.copy(at(u,0,3.2));m.rotation.set(0,u/R,.002*Math.sin(t*3.4-i*.58),'YXZ')
 })
 camera.position.copy(at(s-8,mode===1?110:3.1,4.75))
 train.update(t,0,0,mode===0?null:camera)
 lead.updateMatrix()
 for(const m of batches)m.updateMatrix()
 assert.equal(batches[0].count+batches[1].count,16)
 if(mode===0)assert.equal(batches[1].count,16)
 if(mode===1)assert.equal(batches[0].count,16)
}
const gaps=[0,0],sizes=[0,0],p=V(),axle=V()
let over=0,margin=1,snapshots=0,clearance=1,under=0
function test(){
 for(const [k,m] of batches.entries()){
   model.multiplyMatrices(lead.matrix,m.matrix)
   for(let i=0;i<m.count;i++){
     m.getMatrixAt(i,instance);world.multiplyMatrices(model,instance)
     axle.setFromMatrixPosition(world)
     assert.ok(Math.abs(Math.hypot(axle.x+R,axle.z)-R)<.00002)
     // Each flange drops below the head, so it must stay on its inside
     // edge. Test against the straight segment, not an ideal circle.
     if(snapshots%9===0)for(const vertex of flanges[k]){
       p.copy(vertex).applyMatrix4(world)
       if(p.y>=3.207)continue
       const d=Math.sign(vertex.x),rail=heads[Number(d>0)].get(nearSector(p.x,p.z))
       p.applyMatrix4(rail.mat)
       clearance=Math.min(clearance,(-.5-d*p.x)*rail.width)
       under++
     }
     for(const [side,band] of rim[k].entries()){
       let y=Infinity
       for(const v of band){
         q.copy(v).applyMatrix4(world)
         if(q.y<y){p.copy(q);y=q.y}
       }
       const rail=heads[side].get(nearSector(p.x,p.z))
       p.applyMatrix4(rail.mat)
       const cover=(.5-Math.abs(p.x))*rail.width
       margin=Math.min(margin,cover)
       assert.ok(cover>.015&&Math.abs(p.z)<.5)
       over=Math.max(over,rail.top-y)
       gaps[k]=Math.max(gaps[k],y-rail.top)
       sizes[k]++
     }
   }
 }
 snapshots++
}
// Stepping by slightly more than one segment avoids always sampling a
// single phase of the wheel and tests both sides of the course seam.
for(let j=0;j<1081;j++){
 const s=(j+.13)*L/1079.751-102
 draw(s,j*.031,0);test()
 draw(s,j*.047,1);test()
 if(j%10===0){draw(s,j*.17,2);test()}
}
assert.ok(clearance>.004&&under>1000,'flange edge '+clearance+' count '+under)
assert.ok(gaps[1]<.00072&&gaps[0]<.00418&&over<.00005)
function states(s,t,mode){
 draw(s,t,mode)
 const list=[]
 for(const m of batches){
   model.multiplyMatrices(lead.matrix,m.matrix)
   for(let k=0;k<m.count;k++){
     m.getMatrixAt(k,instance)
     list.push(world.multiplyMatrices(model,instance).clone())
   }
 }
 return list.sort((a,b)=>a.elements[14]-b.elements[14])
}
const close=(a,b,epsilon=2e-6)=>a.every((m,i)=>m.elements.every((n,j)=>Math.abs(n-b[i].elements[j])<epsilon))
for(const s of [-102,-39.48,0,L*.078]){
 const initial=states(s,.112,0)
 assert.ok(close(initial,states(s+L,3.106,1)))
 assert.ok(close(initial,states(s,57.342,2)))
 assert.ok(close(initial,states(s,64.713,0)))
}
// Both the direction of rotation and its amount matter. The instantaneous
// velocity of the wheel's bottom generator should vanish as it rolls.
let maxSlip=0
const ds=.0001,s0=0
const a=states(s0,0,0),b=states(s0+ds,.043,0)
for(let i=0;i<16;i++)for(const d of [-1,1]){
  axle.setFromMatrixPosition(a[i])
  const angle=Math.atan2(-axle.z,axle.x+R)
  const point=at(angle*R,d*.755,3.207)
  const next=point.clone().applyMatrix4(a[i].clone().invert()).applyMatrix4(b[i])
  maxSlip=Math.max(maxSlip,next.distanceTo(point)/ds)
}
assert.ok(maxSlip<.001)
console.log('Tyre/rail poses',snapshots,'checks',sizes,'minimum tread support (mm)',(margin*1000).toFixed(2),
  'max penetration (mm)',(over*1000).toFixed(4),'max facet gaps (mm)',gaps.map(v=>(v*1000).toFixed(3)))
console.log('Flange vertices below running surface',under,'least lateral clearance (mm)',(1000*clearance).toFixed(2))
console.log('Full loop, camera swaps, parked wheelsets and rolling direction passed. Peak relative slip',maxSlip.toFixed(6))
console.log('Shared material. Triangles per axle at distance and in close up',batches.map(o=>o.geometry.index.count/3))
