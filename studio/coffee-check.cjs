// Rebuild the real frontage list, then ray-check the displays from outside
// their glazing and inspect the production LOD chooser for every counter.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js')
const V=T.Vector3,source=name=>fs.readFileSync(path.join(__dirname,name+'.js'),'utf8')
const gradient={addColorStop(){}}
global.document={createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return gradient},createRadialGradient(){return gradient}},{get(t,p){return t[p]??(()=>{})}})
}}}}
const network=new Function('T','scene',[source('world'),source('city'),source('network'),'return makeNetwork(T,scene)'].join('\n'))(T,new T.Scene())
delete global.document
global.stock={quayside:1,surfaces:1,canopies:1,rooms:1}
const scene=new T.Scene()
const hub=new Function('T','scene','network',source('bayline')+'\nreturn makeBayline(T,scene,network)')(T,scene,network)
const all=hub.inspect().filter(o=>o[0]==='咖啡'),meshes=[]
scene.traverse(o=>{if(o.name==='湾岸 · 咖啡')meshes.push(o)})
assert.equal(all.length,21,'missing Wake counters')
assert.equal(hub.counters.length,21)
const models=meshes.filter(o=>o.isInstancedMesh).sort((a,b)=>b.geometry.index.count-a.geometry.index.count)
assert.equal(models.length,2)
const [hi,lo]=models.map(o=>o.geometry)
assert.ok(hi.index.count<3*95000&&hi.index.count>3*30000)
assert.ok(lo.index.count<hi.index.count*.14)
let vertices=0,tests=0,printing=0
for(const g of [hi,lo]){
 const {position:p,normal:n,bayMark:m}=g.attributes
 const a=new V()
 assert.equal(n.count,p.count)
 assert.equal(m.count,p.count)
 for(let i=0;i<p.count;i++){
   a.fromBufferAttribute(p,i)
   assert.ok(Number.isFinite(a.lengthSq()))
   assert.ok(Math.abs(a.fromBufferAttribute(n,i).length()-1)<.012)
   if(m.getZ(i)===14){
     assert.ok(m.getX(i)>0&&m.getX(i)<1&&m.getY(i)>0&&m.getY(i)<1)
     printing++
   }
   vertices++
 }
 for(let j of g.index.array)assert.ok(j>=0&&j<p.count)
}
assert.ok(hi.boundingBox.min.distanceTo(lo.boundingBox.min)<.001)
assert.ok(hi.boundingBox.max.distanceTo(lo.boundingBox.max)<.001)
console.log('Wake counters',all.length,'triangles per near/far counter',hi.index.count/3,lo.index.count/3)
const probe=new T.Mesh(hi,new T.MeshBasicMaterial())
const lens=new T.Raycaster(),direction=new V(0,0,-1)
function see(x,y,z,expected){
  lens.set(new V(x,y,z),direction)
  const hit=lens.intersectObject(probe,false)[0]
  assert.ok(hit)
  const surface=hi.attributes.bayMark.getZ(hit.face.a)
  assert.ok(expected.includes(surface),'occluded '+[x,y,z]+' material '+surface+' at '+hit.point.toArray())
  tests++
}
for(let j=0;j<5;j++)for(let i=0;i<2;i++){
  const x=.66+.265*(j-2),y=i?1.4305:1.1765
  see(x,y+.049,1.61,[14])
  see(x,y+.091,1.61,[16,17,18,19,20,21,24])
}
for(let i of [-1,1])see(-1.467+.287*i-.029,1.6025,1.61,[14])
see(-1.467,1.6065,1.61,[14])
see(-.732,1.237,1.61,[14])
for(let j=0;j<3;j++)for(let i=-4;i<=4;i++)see(-.87+i*.237,.956+j*.417+.139,-.24,[14])
// Read down through the latte rather than hitting an invisible cap or
// a solid cup. Check the lid, print and concave spoon independently.
for(const [x,z,mode,height] of [[-.399,1.283,14,1.229],[-.557,1.368,14,1.1555],[-.333,1.246,23,1.168],[-.731,1.29,5,1.326]]){
  lens.set(new V(x,1.49,z),new V(0,-1,0))
  const hit=lens.intersectObject(probe,false)[0]
  assert.ok(hit)
  const surface=hi.attributes.bayMark.getZ(hit.face.a)
  assert.ok(mode===surface&&Math.abs(hit.point.y-height)<.005,'unexpected counter surface '+[x,z]+' material '+surface+' at '+hit.point.toArray())
  tests++
}
// Reconstruct the solid display at each site with the row and shelf dispatch
// used by the renderer. Read the physical ticket texture and the pastry in
// front of every ray. The iron trim, posts and glass never move with them.
let counterRays=0
const arrangements=new Set()
for(const [level,g] of [hi,lo].entries()){
  const p=g.attributes.position,m=g.attributes.bayMark
  const array=[...Array(10)].map(()=>[])
  const body=new T.Mesh(g.clone(),probe.material),clone=body.geometry.attributes.position
  let cup=0,number=0
  for(let j=0;j<p.count;j++){
    const bit=Math.floor(m.getW(j)/4)
    if(bit===6)cup++
    if(bit===7||bit===8)number++
    if(bit<16)continue
    const part=bit-16
    assert.ok(part>=0&&part<10)
    assert.ok(Math.abs(p.getX(j)-(.13+part%5*.265))<.121)
    assert.ok(p.getZ(j)>.87&&p.getZ(j)<1.326)
    array[part].push(j)
  }
  assert.equal(number,8)
  assert.ok(level?cup===0:cup>32)
  assert.ok(array.every(x=>x.length>30))
  for(let site=0;site<all.length;site++){
    const phase=Math.floor(site/5),pattern=[]
    for(let h=0;h<10;h++){
      const row=h/5|0,slot=h%5
      const by=(site+3*phase+row*[0,1,2,4,0][phase])%5
      const cell=((site===20?4-slot:slot)+by)%5
      const id=(slot+row*3)%5
      pattern[cell+5*row]=id
      for(const j of array[h])clone.setX(j,p.getX(j)+.265*(cell-slot))
    }
    arrangements.add(pattern.join(''))
    if(!site)assert.deepEqual(pattern,[0,1,2,3,4,3,4,0,1,2])
    for(let h=0;h<10;h++){
      const row=h/5|0,slot=h%5
      const x=.13+.265*slot,y=row?1.4305:1.1765
      lens.set(new V(x,y+.049,1.61),direction)
      const hit=lens.intersectObject(body,false)[0]
      assert.ok(hit&&m.getZ(hit.face.a)===14)
      const ticket=Math.floor((1-m.getY(hit.face.a))*8)*4-4+Math.floor(m.getX(hit.face.a)*4)
      assert.equal(ticket,4+pattern[h])
      counterRays++
      lens.set(new V(x,y+.091,1.61),direction)
      const sweet=lens.intersectObject(body,false)[0]
      assert.ok(sweet&&[16,17,18,19,20,21,24].includes(m.getZ(sweet.face.a)))
      const bit=Math.floor(m.getW(sweet.face.a)/4)-16
      assert.equal(Math.floor(bit/5),row)
      assert.equal((bit%5+3*row)%5,pattern[h])
      counterRays++
    }
  }
  body.geometry.dispose()
}
assert.equal(arrangements.size,21)
assert.equal(counterRays,840)
console.log('Wake displays',arrangements.size,'two LODs, labelled pastry rays',counterRays)
let changes=0,pairs=0
const xf=new T.Matrix4(),cam=new T.PerspectiveCamera(55,16/9,.03,1000)
function visible(center,id){
 let count=0,tier=0
 for(const o of meshes){
  if(!o.visible)continue
  for(let j=0;j<(o.isInstancedMesh?o.count:1);j++){
    if(o.isInstancedMesh)o.getMatrixAt(j,xf);else xf.copy(o.matrix)
    if(new V().setFromMatrixPosition(xf).distanceTo(center)>.021)continue
    const raw=o.geometry.attributes.blOwner.getX(o.isInstancedMesh?j:0)
    assert.equal(Math.floor(raw/1024),id===0?1:id+3)
    count++
    tier=o.geometry.index.count===hi.index.count?1:-1
  }
 }
 assert.equal(count,1,'missing or doubled coffee counter')
 return tier
}
for(const [id,a] of all.entries()){
 const world=new T.Matrix4().fromArray(a[5])
 assert.deepEqual(world.elements,hub.counters[id].elements)
 const center=new V().setFromMatrixPosition(world),target=new V(0,1.59,1.06).applyMatrix4(world)
 let last=0
 for(const [z,fov,expect] of [[2.6,55,1],[26,55,1],[28.5,55,1],[30.42,55,-1],[28.5,55,-1],[26,55,1],[58,55,-1],[58,13,1],[84,55,-1]]){
   cam.position.copy(new V(0,1.68,z).applyMatrix4(world));cam.fov=fov
   cam.updateProjectionMatrix();cam.lookAt(target)
   hub(2.4,cam)
   const tier=visible(center,id)
   assert.equal(tier,expect,'unexpected LOD for '+z+' / '+fov)
   if(last&&last!==tier)changes++
   pairs++
   last=tier
 }
}
console.log({vertices,printedVertices:printing,rays:tests,visiblePairs:pairs,lodCrossings:changes})

