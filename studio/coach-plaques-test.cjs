// Offline, deterministic audit of the 4604 textiles. Compare the actual
// canvas glyphs, UVs, geometry, view rays and makeSeating() click volumes.
const T=require('./three.min.js'),fs=require('node:fs'),assert=require('node:assert/strict')
process.chdir(__dirname)
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const noop=()=>{},grad={addColorStop:noop}
const document={getElementById(){return {addEventListener:noop}},createElement(){
 let x=0,y=0,stack=[]
 const tags=new Map()
 const ctx=new Proxy({
  createLinearGradient:()=>grad,createRadialGradient:()=>grad,
  translate(dx,dy){x+=dx;y+=dy},save(){stack.push([x,y])},restore(){[x,y]=stack.pop()},
  fillText(str,dx,dy){tags.set([x+dx,y+dy].join('/'),str)}
 },{get(target,key){return target[key]??noop}})
 return {tags,getContext:()=>ctx}
}}
const js=['coach','train','seating'].map(x=>fs.readFileSync(x+'.js','utf8')).join('\n')
const {train,seating,pick,cam}=new Function('T','document','window',js+`
 const train=makeTrain(T),city={},voyage={},mode=1,seatMode=0,book={},canvas={
   getBoundingClientRect(){return {left:-1,top:-1,width:2,height:2}},addEventListener(){}
 }
 const $=()=>({addEventListener(){}}),cam=new T.PerspectiveCamera(70,1,.035,100),seating=makeSeating()
 let car=0,walkZ=0
 function carNo(){return car+1}
 function pick(q){car=q.car;walkZ=cam.position.z;return seating.pick(0,0)}
 return {train,seating,cam,pick}`)(T,document,{addEventListener:noop})
train.setInside('coach');train.update(0)
const stats={seats:0,picked:0,clear:0,plates:0,intersections:0,triangles:0}
const faults=[],overlaps=[]
const problem=(...args)=>faults.push(args.join(' '))
const labels='蔚蓝之心 · 绣签与车号'
const round=v=>v.toArray().map(x=>x.toFixed(4)).join('/')
const ray=new T.Ray(),hit=vec()
function cross(a,b){
 for(let k=0;k<3;k++){
  const p=a[k],q=a[(k+1)%3]
  ray.origin.copy(p);ray.direction.subVectors(q,p).normalize()
  if(ray.intersectTriangle(...b,false,hit)&&hit.distanceToSquared(p)<q.distanceToSquared(p)+1e-10)return true
 }
 return false
}
function testFaces(car){
 const grid=new Map(),marks=[]
 function cells(bounds,f){
  const {min,max}=bounds
  for(let i=Math.floor(min.x*5);i<=Math.floor(max.x*5);i++)
   for(let j=Math.floor(min.z*5);j<=Math.floor(max.z*5);j++)f(i*1000+j)
 }
 const a=vec(),b=vec(),c=vec(),box=new T.Box3()
 car.traverseVisible(mesh=>{
  if(!mesh.isMesh||mesh.material.transparent)return
  const g=mesh.geometry,p=g.attributes.position,index=g.index
  const matrix=new T.Matrix4().multiplyMatrices(car.matrixWorld.clone().invert(),mesh.matrixWorld)
  const vertex=(i,v)=>v.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(matrix)
  for(let i=0;i<(index?.count||p.count);i+=3){
   vertex(i,a);vertex(i+1,b);vertex(i+2,c)
   box.setFromPoints([a,b,c])
   if(box.max.y<2.099||box.min.y>3.44||box.max.y<3.328&&box.min.y>2.271)continue
   const face={v:[a.clone(),b.clone(),c.clone()],bounds:box.clone(),idx:i,m:mesh.material.defines?.SURFACE}
   if(mesh.name===labels)marks.push(face)
   else cells(box,key=>{if(!grid.has(key))grid.set(key,[]);grid.get(key).push(face)})
  }
 })
 stats.triangles+=marks.length
 for(const mark of marks){
  cells(mark.bounds,key=>{
   for(const face of grid.get(key)||[]){
    if(face.seen===mark||!mark.bounds.intersectsBox(face.bounds))continue
    face.seen=mark
    if(cross(mark.v,face.v)||cross(face.v,mark.v)){
     stats.intersections++
     if(overlaps.length<16)overlaps.push([face.m,face.idx,round(hit)])
    }
   }
  })
 }
}
const raycast=new T.Raycaster()
for(const [i,car] of train.cars.entries()){
 car.position.z=(i-1)*train.pitch;car.updateMatrixWorld(true)
 const mesh=car.getObjectByName(labels),{position,uv,normal}=mesh.geometry.attributes
 const tags=mesh.material.uniforms.thread.value.image.tags
 const chairs=seating.sea[i]
 assert.equal(chairs.length,i?56:48)
 const qById=new Map(chairs.map(q=>[q.id,q]))
 const tiles=new Map(),plates=[]
 for(let j=0;j<position.count;j++){
  const p=vec().fromBufferAttribute(position,j),u=uv.getX(j)*2048,v=(1-uv.getY(j))*1024
  if(v>896){
   const ix=Math.floor(u/336)
   if(plates.length===0||plates.at(-1).points.length===4)plates.push({id:tags.get([336*ix+168,963].join('/')),points:[]})
   plates.at(-1).points.push(p);continue
  }
  const tx=256*Math.floor(u/256),ty=128*Math.floor(v/128)
  const id=tags.get([tx+128,ty+64].join('/'))
  assert.ok(id&&qById.has(id),'unknown cloth tile '+id)
  if(!tiles.has(id))tiles.set(id,[])
  tiles.get(id).push({u:u-tx,v:v-ty,p,n:vec().fromBufferAttribute(normal,j)})
 }
 assert.equal(tiles.size,chairs.length)
 function unobstructed(eye,aim){
  cam.position.copy(eye).add(car.position);cam.lookAt(aim.clone().add(car.position));cam.updateMatrixWorld()
  raycast.setFromCamera(new T.Vector2(),cam);raycast.far=eye.distanceTo(aim)+.008
  const first=raycast.intersectObject(train.coach.rooms[i],true).find(v=>!v.object.material.transparent)
  return first?.object===mesh
 }
 for(const [id,list] of tiles){
  const q=qById.get(id),mid=list.find(v=>Math.abs(v.u-128)<.01&&Math.abs(v.v-55)<.01)
  assert.ok(mid&&Math.abs(mid.p.x-q.x)<.001&&Math.abs(mid.p.z-q.z+.11*q.d)<.005&&mid.n.z*q.d>.9,'wrong seat pose '+id)
  const eye=vec(0,2.56,q.bay+.41*q.d)
  stats.seats++
  if(!unobstructed(eye,mid.p))problem(i,id,'blocked')
  else stats.clear++
  const picked=pick(q)
  if(picked!==q)problem(i,id,'picked',picked?.id)
  else stats.picked++
 }
 assert.equal(plates.length,8)
 for(const [j,{id,points}] of plates.entries()){
  assert.equal(id,j%2?'01–'+(i?14:12)+' 排':'0'+(i+1)+' 车')
  const target=new T.Box3().setFromPoints(points).getCenter(vec())
  if(!unobstructed(vec(0,2.56,Math.sign(target.z)*4.77),target))problem(i,id,'blocked plate')
  stats.plates++
 }
 testFaces(car)
}
console.log('4604',stats)
if(overlaps.length)console.log('First intersections',overlaps)
if(faults.length)console.log('Problems',faults.slice(0,16))
assert.equal(stats.seats,216)
assert.equal(faults.length+stats.intersections,0)
