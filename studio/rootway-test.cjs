// node studio/rootway-test.cjs — check both meshes at the park boundary.
process.chdir(__dirname)
const T=require('./three.min.js'),fs=require('node:fs'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync(name+'.js','utf8')
const blank=new Proxy({},{get:(_,k)=>k==='width'||k==='height'?1:()=>blank})
const source=['world','heartwood'].map(read).join('\n;\n')+'\nreturn {growHeartwood}'
const kit=new Function('THREE','document','Path2D','globalThis',source)(T,{getElementById:()=>null,createElement:()=>blank},class {},{})
const scene=new T.Scene(),entry=kit.growHeartwood(T,scene),root=entry.root
const find=name=>root.getObjectByName('源树 · '+name)
const floor=find('六门步道'),close=find('门扇与嵌饰'),porch=find('门廊远景')
scene.updateMatrixWorld(true)
const down=new T.Vector3(0,-1,0),probe=new T.Raycaster()
const pose=(gate,z,x,h)=>gate.center.clone().addScaledVector(gate.normal,z).add(new T.Vector3(gate.normal.z*x,h,-gate.normal.x*x))
const cityCode=['world','city'].map(read).join('\n;\n')+'\nreturn makeCity'
const city=new Function('THREE','document','Path2D','globalThis',cityCode)(T,{getElementById:()=>null,createElement:()=>blank},class {},{})
const cityScene=new T.Scene();city(T,cityScene)
cityScene.updateMatrixWorld(true)
const cityMesh=cityScene.getObjectByName('中枢区 · 0')
const roads=cityMesh.geometry.attributes.position
const join=[]
for(let i=0;i<roads.count;i++){
 let v=new T.Vector3().fromBufferAttribute(roads,i)
 if(Math.abs(Math.hypot(v.x,v.z)-59.05)>.12)continue
 if(v.y<6.35||v.y>6.442)continue
 join.push(v.applyMatrix4(cityMesh.matrixWorld))
}

const banks=find('林下远景')
const slab=floor.children.find(q=>q.material.userData.coast==='core')
const camera=new T.PerspectiveCamera(55,16/9,.1,10000)
const shapes=[],clip=[]
for(let g of [floor,porch,banks,close])g.traverse(m=>{
 if(!m.isMesh||m.material.transparent)return
 shapes.push(m)
 if(g!==close)clip.push(m)
})
let seam=0,joins=0,walk=0,lamps=0,doorways=0,changes=0,kerbs=0,shaft=0,minLap=Infinity
const ng=slab.geometry.getAttribute('position'),matrix=new T.Matrix4(),tip=new T.Vector3()
assert.equal(slab.count,6)
for(const gate of entry.gates){
 slab.getMatrixAt(gate.index,matrix)
 matrix.premultiply(slab.matrixWorld)
 const nearEdge=[]
 for(let i=0;i<ng.count;i++){
   if(Math.abs(ng.getZ(i)-15)>.0001)continue
   nearEdge.push(tip.fromBufferAttribute(ng,i).applyMatrix4(matrix).clone())
 }
 // Use the generated city street vertices including each end of the kerb.
 for(const side of [-1,1])for(const [x,h] of [[2.5,0],[2.445,.027],[2.575,.027]]){
   const guess=pose(gate,15,x*side,h)
   const street=join.find(v=>v.distanceTo(guess)<.00002)
   assert.ok(street,'Missing park edge on '+gate.name)
   const d=Math.min(...nearEdge.map(end=>end.distanceTo(street)))
   seam=Math.max(d,seam)
   assert.ok(d<.00002,'Joint '+gate.name+' '+d)
   joins++
 }
 // The top of the cast stone must stay continuous up to the arch.
 for(let row=0;row<241;row++)for(let k=-5;k<=5;k++){
   probe.set(pose(gate,.032+(14.967*row/240),.478*k,1.91),down)
   const hits=probe.intersectObject(slab,false)
   assert.ok(hits.length>0&&hits[0].instanceId===gate.index)
   assert.ok(Math.abs(hits[0].distance-1.91)<.00001)
   walk++
 }
 for(let e of [-1,1])for(let row=0;row<48;row++){
   probe.set(pose(gate,6.49+(8.502*row/47),e*2.51,1.61),down)
   const hit=probe.intersectObject(slab,false)[0]
   assert.ok(hit&&Math.abs(hit.distance-(1.61-.027))<.00001)
   kerbs++
 }
 // The shoulders must actually reach the tapered wood behind the doors.
 // Test both the original recessed return and the lighter distant casing.
 for(let v=-4;v<=4;v++)for(let k=0;k<12;k++){
   const x=v*.704,h=.15+(.751*k)*(1-.35*Math.abs(v)/4)
   probe.set(pose(gate,8,x,h),gate.normal.clone().negate())
   const bark=probe.intersectObject(root.children[0],false)[0]
   assert.ok(bark)
   const back=bark.distance-8
   assert.ok(back>.3&&back<5.08)
   minLap=Math.min(minLap,5.08-back)
   shaft++
 }
 for(let x of [-2.14,-1.2,0,.82,2.14])for(let y of [.26,1.58,2.13,3.47]){
   probe.set(pose(gate,14.76,x,y),gate.normal.clone().negate())
   const a=probe.intersectObjects(shapes,false)[0],b=probe.intersectObjects(clip,false)[0]
   assert.ok(a&&Math.abs(a.distance-14.733)<.007)
   assert.ok(b&&Math.abs(b.distance-a.distance)<.00001)
   assert.equal(b.object.material,close.children[gate.index].children.find(o=>o.material?.uniforms?.seal).material)
   doorways++
 }
 for(let e of [-1,1]){
   // Start between the signpost and the lantern on the left.
   probe.set(pose(gate,3,e*4.35,1.81),gate.normal.clone().negate())
   const hit=probe.intersectObject(porch,true)[0]
   assert.ok(hit?.object.material.isMeshBasicMaterial&&Math.abs(hit.distance-1.95)<.075)
   lamps++
 }
 for(let r of [185,232.999,233.001,265.999,266,266.001,407,434.999,435,435.001,640,650.001,719.999,720.001,1130,1640,420]){
   camera.position.copy(gate.normal).multiplyScalar(r).add(new T.Vector3(-870,22,0))
   entry.update(13,.8,camera)
   assert.ok(floor.visible&&root.visible)
   assert.notEqual(porch.visible,close.visible)
   assert.equal(close.visible,camera.position.distanceToSquared(new T.Vector3(-870,22,0))<435*435)
   assert.equal(banks.visible,camera.position.distanceToSquared(new T.Vector3(-870,22,0))>=233*233)
   const grass=banks.children[0].geometry
   assert.equal(grass.index.count,(r<650?45:15)*grass.getAttribute('position').count/11)
   changes++
 }
}
let totalTriangles=0,vertices=0,leaves=0
for(let group of [floor,porch,banks])for(let mesh of group.children){
 const geom=mesh.geometry,p=geom.attributes.position
 for(let attr of Object.values(geom.attributes))assert.ok(attr.array.every(Number.isFinite))
 for(let i of geom.index.array)assert.ok(i<p.count)
 totalTriangles+=geom.index.count/3*(mesh.count||1);vertices+=p.count
 if(group===banks)for(let i=0;i<p.count;i++){
   const r=Math.hypot(p.getX(i),p.getZ(i)),theta=Math.atan2(-p.getZ(i),p.getX(i))
   const a=theta-Math.round(theta*3/Math.PI)*Math.PI/3
   assert.ok(Math.abs(r*Math.sin(a))>2.667)
   assert.ok(Math.hypot(r*Math.sin(a),r*Math.cos(a)-46.62)>4.60)
   leaves++
 }
}
// Independently trace every connected strand in the full-resolution
// model, then check that the distance pass retains the same endpoints.
const ribs=root.children[1].children.map(m=>({g:m.geometry,full:m.geometry.index}))
const strandEnds=(g,index)=>{
 const size=g.getAttribute('position').count
 const head=Int32Array.from({length:size},(_,i)=>i)
 function id(i){while(head[i]!==i){head[i]=head[head[i]];i=head[i]}return i}
 const span=new Map()
 for(let i=0;i<index.count;i+=3){
   const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
   assert.ok(Math.max(a,b,c)<size&&a!==b&&a!==c&&b!==c)
   head[id(a)]=id(b);head[id(c)]=id(b)
 }
 for(let i of index.array){
   const r=id(i),pair=span.get(r)||[size,-1]
   pair[0]=Math.min(pair[0],i);pair[1]=Math.max(pair[1],i)
   span.set(r,pair)
 }
 return [...span.values()].sort((a,b)=>a[0]-b[0])
}
let veinCount=0,nearTris=0,farTris=0
camera.position.set(-870,22,721)
entry.update(15,.3,camera)
for(let {g,full} of ribs){
 const strands=strandEnds(g,full)
 assert.deepEqual(strandEnds(g,g.index),strands)
 veinCount+=strands.length;nearTris+=full.count/3;farTris+=g.index.count/3
}
assert.equal(veinCount,126)
assert.ok(farTris<.34*nearTris)
camera.position.set(-870,22,719)
entry.update(15,.3,camera)
for(let {g,full} of ribs)assert.equal(g.index,full)
assert.equal(joins,36)
assert.equal(doorways,120)
assert.ok(totalTriangles<30000&&leaves>10000)
console.log({joins,worstJoinMm:seam*1000,walk,kerbs,shaft,minLap,doorways,lamps,changes,leaves,totalTriangles,vertices,veinCount,nearTris,farTris})
