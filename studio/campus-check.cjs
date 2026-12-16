// Check the six entrance routes against the actual merged campus geometry.
// Oversized floor slabs, door blades and fixtures are tested as triangles,
// not just the parcel reservations. The local walking surface is sampled
// every 12 cm; the handrail and lamp checks include the LOD fixtures.
const T=global.THREE=require('./three.min.js'),fs=require('fs'),assert=require('assert/strict')
process.chdir(__dirname)
const gradient={addColorStop(){}}
global.document={createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return gradient},createRadialGradient(){return gradient}},{get(t,p){return t[p]??(()=>{})}})
}}}}
const source=fs.readFileSync('city.js','utf8')
const forbidden=/\b(?:float|int|vec[234]|bool)\s+(?:cast|active|common|float|half|fixed|filter|sample|class|input|output|flat|external|patch)\b/g
assert.deepEqual(source.match(forbidden)||[],[])
const makeCity=new Function(fs.readFileSync('world.js','utf8')+source+';return makeCity')()
const scene=new T.Scene()
const city=makeCity(T,scene)
const root=scene.children[0],V=T.Vector3
const bank=Array.from({length:6},()=>[])
const finishes=[
 'plinth','aluminium','grass','pavers','patinated roof','brass','cedar','bark','glazing','enamel',
 'sliding glass','cladding','flag','water','boards','solar','crest','directory','lab trim','gallery trim',
 'louvre','fan','lantern','fabric','ceramic'
]
const used=Array.from({length:finishes.length},()=>new Set())
const defines=new Set(Array.from(source.matchAll(/\bfinish==(\d+)(?!\d)/g),m=>Number(m[1])))
assert.deepEqual([...defines].sort((a,b)=>a-b),finishes.map((_,i)=>i),'unmapped shader finish')
let triangles=0,installations=0
root.traverse(o=>{
 if(!o.isMesh||!(/^(中枢区 · |学园街具 · )/.test(o.name))) return
 const g=o.geometry,p=g.attributes.position,idx=g.index.array
 if(o.material.customProgramCacheKey()==='commons-07'){
   const st=g.attributes.uv
   assert.equal(st.count,p.count)
   for(let i=0;i<p.count;i++){
     assert.ok(Number.isFinite(st.getX(i))&&Number.isFinite(st.getY(i)))
     const u=st.getX(i),v=st.getY(i)
     const id=Math.floor(u),area=Math.floor(v)
     assert.ok(finishes[id]&&area>=0&&area<6)
     // Torus/sphere poles can go outside the nominal .125..875 window.
     const margin=Math.min(u-id,v-area,1+id-u,1+area-v)
     assert.ok(margin>.0624,'bleed into adjacent material or campus')
     used[id].add(area)
   }
   const address=i=>Math.floor(st.getX(i))+32*Math.floor(st.getY(i))
   for(let i=0;i<idx.length;i+=3){
     const base=address(idx[i])
     assert.equal(base,address(idx[i+1]));assert.equal(base,address(idx[i+2]))
   }
   installations++
 }
 for(let i=0;i<idx.length;i+=3){
   triangles++
   const j=idx[i],k=idx[i+1],l=idx[i+2]
   const lo=Math.min(p.getY(j),p.getY(k),p.getY(l)),hi=Math.max(p.getY(j),p.getY(k),p.getY(l))
   if(hi<6.111||lo>=10)continue
   const r=Math.hypot(p.getX(j),p.getZ(j))
   if(r<119||r>211)continue
   const q=(Math.floor(Math.atan2(p.getX(j),p.getZ(j))*3/Math.PI)+6)%6
   const a=(q+.5)*Math.PI/3
   const c=Math.cos(a),s=Math.sin(a)
   const local=n=>new V(p.getX(n)*c-p.getZ(n)*s,p.getY(n),p.getX(n)*s+p.getZ(n)*c-165)
   const tri=new T.Triangle(local(j),local(k),local(l))
   bank[q].push({tri,min:new V(Infinity,Infinity,Infinity).min(tri.a).min(tri.b).min(tri.c),max:new V(-Infinity,-Infinity,-Infinity).max(tri.a).max(tri.b).max(tri.c)})
 }
})
assert.equal(installations,7)
for(let i=0;i<finishes.length;i++)assert.ok(used[i].size,finishes[i]+' not installed')
for(let id of [0,1,2,3,5,6,7,10,11,16,17,22,23,24])assert.equal(used[id].size,6,finishes[id]+' missing from campus')
for(const [id,area] of [[12,0],[13,2],[14,2],[15,3],[18,1],[19,5],[21,3]])
  assert.deepEqual([...used[id]],[area],finishes[id]+' outside its campus')
const windowSize=3.056,nearby=bank.map(list=>{
 const cells=new Map()
 for(const tri of list){
   const {min,max}=tri
   const x0=Math.floor((min.x-.576)/windowSize),x1=Math.floor((max.x+.576)/windowSize)
   const z0=Math.floor((min.z-.576)/windowSize),z1=Math.floor((max.z+.576)/windowSize)
   for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
     const index=x*4096+z
     if(!cells.has(index))cells.set(index,[])
     cells.get(index).push(tri)
   }
 }
 return cells
})
const ray=new T.Ray(new V(),new V(0,-1,0)),out=new V()
let count=0,maxStep=0,clearance=10
const bad=[]
function walk(i,x,z,prev){
 let floor=-10
 const list=nearby[i].get(Math.floor(x/windowSize)*4096+Math.floor(z/windowSize))||[]
 ray.origin.set(x,7.26,z)
 for(const {tri,min,max} of list){
   if(x<min.x||x>max.x||z<min.z||z>max.z)continue
   if(ray.intersectTriangle(tri.a,tri.b,tri.c,true,out))floor=Math.max(out.y,floor)
 }
 if(floor<6.115||floor>7.1){bad.push(['ground',i,x,z,floor]);return floor}
 if(prev!==undefined)maxStep=Math.max(maxStep,Math.abs(floor-prev))
 const axis=new V(x,floor+1.19,z)
 for(const {tri,min,max} of list){
   if(x+.571<min.x||x-.571>max.x||z+.571<min.z||z-.571>max.z)continue
   if(max.y<=floor+.264||min.y>=floor+1.997)continue
   const d=axis.distanceTo(tri.closestPointToPoint(axis,out))
   clearance=Math.min(clearance,d)
   if(d<.471){bad.push(['blocked',i,x,z,d]);break}
 }
 count++
 return floor
}
function leg(i,x,z,X,Z){
 let prev
 const n=Math.ceil(Math.hypot(x-X,z-Z)/.12)
 for(let k=0;k<=n;k++)prev=walk(i,x+(X-x)*k/n,z+(Z-z)*k/n,prev)
}
for(let i=0;i<6;i++){
 for(const side of [-1,1]){
   leg(i,side*33.45,-32.24,side*33.45,19.45)
   leg(i,side*33.45,19.45,0,19.45)
   leg(i,side*6.54,30.38,side*6.54,36.61)
 }
 const target=[3.64,10.46,.664,12.77,12.76,15.91][i]
 leg(i,0,40.61,0,i===3?19.443:target+.874)
 if(i===3)for(const side of [-1,1]){
   leg(i,0,19.443,side*19.71,19.443)
   leg(i,side*19.71,19.443,side*19.71,target+.874)
 }
}
console.log({triangles,installations,finishes:used.length,count,maxStep,clearance,bad:bad.length,first:bad.slice(0,6)})
assert.equal(bad.length,0)
assert.ok(maxStep<.163)

// Use the unculled shell only. Every cross rail, skylight, return and
// rainwater head must still exist at the cut-off for the furniture meshes.
const shell=root.getObjectByName('中枢区 · 0')
assert.ok(shell.parent===root)
const mesh=shell.geometry,vertices=mesh.attributes.position,faces=mesh.index.array
const roofs=Array.from({length:12},()=>[])
for(let t=0;t<faces.length;t+=3){
 const i=faces[t]
 if(vertices.getY(i)<21.63||vertices.getY(i)>26.12)continue
 const x=vertices.getX(i),z=vertices.getZ(i),r=Math.hypot(x,z)
 if(r<210.48||r>230.04||Math.abs(221-r)<3.84)continue
 const station=(Math.floor(Math.atan2(x,z)*3/Math.PI)+6)%6
 const point=k=>new V().fromBufferAttribute(vertices,faces[t+k])
 roofs[station*2+(r>221?1:0)].push(new T.Triangle(point(0),point(1),point(2)))
}
let seams=0,glass=0,drains=0,downpipes=0
const drop=new T.Ray(new V(),new V(0,-1,0)),hit=new V()
for(let q=0;q<12;q++){
 const side=q%2?1:-1,a=(Math.floor(q/2)+.5)*Math.PI/3,back=side<0?210.6:229.89
 const edge=221+side*3.96,slab=Math.abs(edge-back)/3
 const top=(x,u,y)=>{
   const angle=a+x/221,r=edge+side*u
   drop.origin.set(Math.sin(angle)*r,27,Math.cos(angle)*r)
   let h=0
   for(const f of roofs[q])if(drop.intersectTriangle(f.a,f.b,f.c,true,hit))h=Math.max(h,hit.y)
   assert.ok(Math.abs(y-h)<.001,[q,x,u,h,y].join(' '))
 }
 for(let k=-12;k<=12;k++){
   if(k<12){
     for(let j=0;j<3;j++){
       top((k+.5)*56.5/24,(j+.52)*slab,25.566+.176*j);glass++
     }
     top((k+.5)*56.5/24,.302,25.577)
     top((k+.5)*56.5/24,.402,25.624);drains++
   }
   for(let j=0;j<3;j++){
     top(k*56.5/24,(j+.53)*slab,(Math.abs(k)===12?25.611:25.609)+.176*j);seams++
   }
 }
 for(const sign of [-1,1]){
   const angle=a+sign*14/221,r=back-1.16*side,S=Math.sin(angle),C=Math.cos(angle)
   const axis=new T.Ray(new V(),new V(-C*sign,0,S*sign))
   for(const y of [21.96,22.733,23.638,24.679]){
     axis.origin.set(S*r+sign*C*.38,y,C*r-sign*S*.38)
     let d=Infinity
     for(const f of roofs[q])if(axis.intersectTriangle(f.a,f.b,f.c,true,hit))d=Math.min(d,hit.distanceTo(axis.origin))
     assert.ok(d>.104&&d<.126,[q,sign,y,d].join(' '))
   }
   downpipes++
 }
}
console.log({seams,glass,drains,downpipes})
assert.deepEqual([seams,glass,drains,downpipes],[900,864,288,24])

// Split on each side of every station's near-detail cull radius. Only
// removable furniture may change; the structural profile stays in place.
const shelters=root.children.filter(g=>/^C0. · 站台器物$/.test(g.name))
assert.equal(shelters.length,12)
let transitions=0
const inspector=new T.PerspectiveCamera(35,1,.1,3200)
for(let q=0;q<12;q++){
 const side=q%2?1:-1,a=(Math.floor(q/2)+.5)*Math.PI/3
 const mid=(221+side*3.37+(side<0?210.6:229.89))/2
 const center=new V(-870+mid*Math.cos(a),15,-mid*Math.sin(a))
 for(let d of [519.95,520.05]){
   inspector.position.copy(center).add(new V(0,d,0))
   inspector.lookAt(center);inspector.updateMatrixWorld()
   city.update(1.42,0,0,inspector,12)
   assert.equal(shelters[q].visible,d<520)
   assert.ok(shell.visible&&root.visible&&shell.geometry===mesh)
   transitions++
 }
}
console.log({transitions})

// Measure each expansion joint against the outside of the yellow studs.
// A 37.5 mm buffer separates its first edge from the tactile path.
let expansion=0
for(const [q,group] of shelters.entries()){
 const side=q%2?1:-1,front=221+side*3.37
 const joints=new Map()
 const p=group.children.find(v=>v.name.endsWith(' · 0')).geometry.attributes.position
 for(let k=0;k<p.count;k++){
   if(Math.abs(p.getY(k)-20.783)>.00002)continue
   let a=Math.atan2(p.getX(k),p.getZ(k))-(Math.floor(q/2)+.5)*Math.PI/3
   if(a<-Math.PI)a+=2*Math.PI
   const j=Math.round((221*a+31.2)/2.4)
   assert.ok(j>=0&&j<27)
   const u=side*(Math.hypot(p.getX(k),p.getZ(k))-front)
   if(!joints.has(j))joints.set(j,[])
   joints.get(j).push(u)
 }
 assert.equal(joints.size,27)
 for(const points of joints.values()){
   points.sort((a,b)=>a-b)
   assert.equal(points.length,4)
   for(const [i,u] of points.entries())assert.ok(Math.abs(u-(i<2?.78:3.095))<.00004)
   assert.ok(points[0]-(.545+.395/2)>.0374)
   expansion++
 }
}
assert.equal(expansion,324)
console.log({expansion})
