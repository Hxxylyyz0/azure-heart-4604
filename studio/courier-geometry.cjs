// Run with node studio/courier-geometry.cjs from littoral.
const {T,V,post,air,r4}=require('./post-test.cjs') // same build as the flight corridor test
const assert=require('node:assert/strict')
const round=x=>Number(x.toFixed(4))
const stats={meshes:0,vertices:0,bytes:0,degen:0,tri:0,badNormals:0}
const seen=new Set()
function verifyMesh(mesh){
 const g=mesh.geometry
 if(!g||seen.has(g))return
 seen.add(g)
 stats.meshes++
 for(const [att,k] of Object.entries(g.attributes)){
   assert.ok(k.array.every(Number.isFinite),mesh.name+' '+att)
   stats.bytes+=k.array.byteLength
 }
 const p=g.attributes.position,n=g.attributes.normal,N=g.index?.array
 stats.vertices+=p.count
 if(N){
  assert.ok(N.every(j=>j>=0&&j<p.count),mesh.name)
  stats.bytes+=N.byteLength
 }
 const number=N?N.length:p.count
 stats.tri+=number/3
 const tri=new T.Triangle()
 if(n)for(let i=0;i<n.count;i++){
   const d=tri.a.fromBufferAttribute(n,i).length()
   if(Math.abs(d-1)>.01)stats.badNormals++
 }
 const d0=stats.degen
 for(let i=0;i<number;i+=3){
   tri.a.fromBufferAttribute(p,N?N[i]:i);tri.b.fromBufferAttribute(p,N?N[i+1]:i+1);tri.c.fromBufferAttribute(p,N?N[i+2]:i+2)
   if(tri.getArea()<1e-10)stats.degen++
 }
 if(stats.degen>d0)console.log('skip candidates',mesh.name,stats.degen-d0)
}
function estimate(root){
 let tris=0,count=0
 root.traverseVisible(k=>{
  if(!k.geometry)return
  count++
  tris+=(k.geometry.index||k.geometry.attributes.position).count/3
 })
 return [count,tris]
}
function localMeshes(root){
 root.updateMatrixWorld(true)
 const inv=new T.Matrix4().copy(root.matrixWorld).invert(),hidden=[],opaque=[]
 root.traverseVisible(k=>{
  if(!k.isMesh)return
  const m=new T.Mesh(k.geometry,k.material)
  m.matrixAutoUpdate=false;m.matrixWorld.multiplyMatrices(inv,k.matrixWorld)
  if(k.material.isShaderMaterial&&k.material.transparent)hidden.push(m)
  else if(!k.material.transparent)opaque.push(m)
 })
 return {hidden,opaque}
}
function rayLabel(obj,key,origins,dir){
 const {hidden,opaque}=obj
 assert.ok(hidden.length===1,'glass layer '+key)
 const test=new T.Raycaster()
 let hits=0,deep=0,clear=0,min=Infinity,total=0
 for(const xyz of origins){
   test.set(new V(...xyz),new V(...dir))
   const g=test.intersectObjects(hidden,false)[0],o=test.intersectObjects(opaque,false)[0]
   total++;if(!g)continue;hits++
   if(!o){clear++;continue}
   if(o.distance-g.distance>.14)deep++
   min=Math.min(min,o.distance-g.distance)
 }
 console.log(key+':',hits+'/'+total,'glazed, clear',clear,'deep',deep,'minGap',round(min))
 assert.equal(total,hits,'glass coverage '+key)
 assert.ok(clear+deep>=total*.69,'obstructed '+key)
}
const pos=new V()
for(const [i,ship] of air.ships.entries()){
 const f=air.flight(0,i)
 const lod=[]
 for(const d of [0,140,370]){
   air.update(0,0,{position:pos.copy(f.p).addScalar(d/Math.sqrt(3))})
   ship.root.traverse(verifyMesh)
   lod.push(estimate(ship.root))
 }
 if(i>2)continue
 console.log(ship.root.name,lod)
 air.update(0,0,{position:f.p})
 // A fan tilts around local X, so the blade's horizontal sweep is an
 // invariant lower bound even during the pitch transition.
 let bladeClear=100
 for(const {spin,fan} of ship.drives){
  let reach=0,wing=0
  const p=spin.geometry.attributes.position,q=ship.hull.geometry.attributes.position
  for(let j=0;j<p.count;j++)reach=Math.max(reach,Math.hypot(p.getX(j),p.getZ(j)))
  for(let j=0;j<q.count;j++){
   if(Math.abs(q.getZ(j)-fan.position.z)>2.45||Math.abs(q.getY(j)-fan.position.y)>2.45)continue
   wing=Math.max(wing,Math.abs(q.getX(j)))
  }
  const gap=Math.abs(fan.position.x)-reach-wing
  assert.ok(gap>.21,'airfoil in blade path')
  assert.ok(1.267-reach>.02,'blade rubbing shroud')
  bladeClear=Math.min(bladeClear,gap)
 }
 console.log('Blade clearance',round(bladeClear))
 const kit=localMeshes(ship.root)
 for(const s of [-1,1])rayLabel(kit,'commuter x'+s,[-3.04,-1.81,-.58,.65,1.88].flatMap(z=>[2.64,2.84,3.05].map(y=>[2.1*s,y,z])),[-s,0,0])
 rayLabel(kit,'pilot',[-.61,-.39,.39,.61].flatMap(x=>[3.126,3.31,3.519].map(y=>[x,y,-7.419])),[0,0,1])
 if(i===2)rayLabel(kit,'observatory',[-1.97,-1.031,.236,1.521].flatMap(z=>[-.671,.671].map(x=>[x,6,z])),[0,-1,0])
}
for(const [i,item] of post.fleet.entries()){
 const r=item.r,t=r.epoch+r.leg+7
 const dock=post.depots[r.q.i],f=post.flight(t,i)
 const lod=[]
 for(const d of [0,80,150,360]){
   post.update(t,0,{position:pos.copy(f.pos).addScalar(d/Math.sqrt(3))})
   item.root.traverse(verifyMesh)
   dock.root.traverse(verifyMesh)
   lod.push({ship:estimate(item.root),cart:estimate(dock.cart)})
 }
 if(i>1)continue
 console.log(item.r.id,JSON.stringify(lod))
 post.update(t,0,{position:f.pos})
 const kit=localMeshes(item.root)
 if(!r.fish){
  for(const s of [-1,1])rayLabel(kit,'Gondola x'+s,[-3.681,-2.65,-1.22,.12,.791,1.87,2.959,4.11].flatMap(z=>[3.22,3.47,3.68].map(y=>[2.244*s,y,z])),[-s,0,0])
  rayLabel(kit,'Gondola forward',[-.61,-.39,.39,.61].flatMap(x=>[2.912,3.21,3.527].map(y=>[x,y,-5.919])),[0,0,1])
 }else rayLabel(kit,'Fish Pilot',[-5.16,-4.11,-3.42,-2.514].flatMap(z=>[-.53,-.16,.16,.53].map(x=>[x,6,z])),[0,-1,0])
}
let poses=0,min=Infinity,max=0,transfers=0
for(const [i,item] of post.fleet.entries()){
 const r=item.r
 for(const slot of r.slots){
   const dock=post.depots[(slot.back?r.p:r.q).i]
   const mat=new T.Matrix4(),v=new V()
   for(let j=-30;j<slot.wait*36+30;j++){
     const t=r.epoch+slot.start+r.leg+j/36
     post.update(t,0,{position:dock.s.position})
     assert.ok(item.near.visible&&item.salon.visible&&!item.shield.visible)
     assert.ok(dock.base.visible&&dock.detail.visible)
     const error=Math.abs(dock.wheels[0].rotation.z+(dock.cart.position.x+6.847)/.232)
     assert.ok(error<.00001,'wheel slide')
     if(dock.tray.position.x>0){
       assert.ok(item.shutter.position.y>.31,'shutter closed')
       dock.tray.updateWorldMatrix(true,false);item.root.updateWorldMatrix(true,false)
       mat.copy(item.root.matrixWorld).invert().multiply(dock.tray.matrixWorld)
       v.set(.6835,1.276,0).applyMatrix4(mat)
       const y=item.r.fish?1.644:1.923,face=item.r.fish?1.78:1.926
       const gap=-v.x-face
       assert.ok(Math.abs(v.y-y)<.001&&Math.abs(v.z+2.65)<.001,'port registration')
       assert.ok(gap>.003,'tray collision')
       min=Math.min(min,gap);max=Math.max(max,gap)
       transfers++
     }
     poses++
   }
 }
}
console.log('Loading samples',poses,'port engaged',transfers,'gap',round(min),round(max))
console.log(stats)
assert.equal(stats.badNormals,0)
assert.equal(stats.degen,0)
console.log('PASS')
