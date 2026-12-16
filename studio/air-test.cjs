// Run node studio/air-test.cjs. Reconstruct the actual city and both LODs of the
// air taxis in memory. No GPU, network access, image downloads or HTML rebuild.
const fs=require('node:fs'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js'),V=T.Vector3
process.chdir(__dirname)
const grad={addColorStop(){}}
global.Path2D=class{}
global.document={createElement(){return {getContext(){
  return new Proxy({createLinearGradient(){return grad},createRadialGradient(){return grad},measureText(t){return {width:t.length*22}}},{get(t,p){return t[p]??(()=>{})}})
}}}}
const read=k=>fs.readFileSync(k+'.js','utf8')
const flightCode=read('air')
  .replace('return {update,follow}', 'return {update,follow,flight,ships,ports,transit,delay,paths}')
const sources=['world','seaway','pier','ferry','city','network','rim','scree','islands','baybus','crossings','heartwood','relay','sentinels','garden'].map(read)
const api=new Function([...sources,flightCode,'return {marineStudio,makeCity,makeNetwork,makeIslands,makePiers,makeCrossings,railway,makeRelay,makeSentinels,makeTraffic,makeGarden}'].join('\n'))()
const staticCity=new T.Scene(),kit=api.marineStudio(T,staticCity)
const app=f=>{let g=new T.Group();staticCity.add(g);return f(g)}
app(g=>api.makeCity(T,g))
const net=app(g=>api.makeNetwork(T,g))
app(g=>api.makeIslands(T,g,kit));app(g=>api.makePiers(T,g));app(g=>api.railway(g))
app(g=>api.makeRelay(T,g))
api.makeSentinels(T,staticCity,kit);api.makeCrossings(T,staticCity,kit,net)
api.makeGarden(T,staticCity,{surface:()=>0})
staticCity.updateMatrixWorld(true)
const airScene=new T.Scene(),air=api.makeTraffic(T,airScene)
airScene.updateMatrixWorld(true)
assert.equal(air.ships.length,6);assert.equal(air.ports.length,12)
assert.equal(net.landmarks.length,17)
const vec=new V(),mat=new T.Matrix4(),tmpM=new T.Matrix4()
function each(g,fn){
 const xyz=g.attributes.position
 for(let i=0;i<xyz.count;i++)fn(vec.fromBufferAttribute(xyz,i))
}
let rHull=0,rFan=0,rGear=0,lowest=Infinity,cabinFloor=Infinity
// Radius is measured from the actual pivot. Include the alternate hull,
// every orientation of the four independent gimbals and deployed gear.
for(const {body,distant,drives,legs} of air.ships){
 each(distant.geometry,v=>{rHull=Math.max(rHull,v.length());cabinFloor=Math.min(cabinFloor,v.y)})
 for(let piece of body.children){
   if(piece===legs||piece.children.length)continue
   each(piece.geometry,v=>{v.applyMatrix4(piece.matrix);rHull=Math.max(rHull,v.length());cabinFloor=Math.min(cabinFloor,v.y)})
 }
 for(const {fan} of drives){
   let r=0
   for(let p of [fan,...fan.children])each(p.geometry,v=>{r=Math.max(r,v.length()+(p===fan?0:p.position.length()))})
   rFan=Math.max(rFan,fan.position.length()+r)
   cabinFloor=Math.min(cabinFloor,fan.position.y-r)
 }
 each(legs.geometry,v=>{
   v.applyMatrix4(legs.matrix);lowest=Math.min(lowest,v.y);rGear=Math.max(rGear,v.length(),Math.hypot(v.x,legs.position.y,v.z))
 })
}
const envelope=Math.max(rHull,rFan,rGear)
assert.ok(envelope>7&&envelope<11&&lowest>=-.0001&&lowest<.04&&cabinFloor>.2)
const fmt=q=>+q.toFixed(4)
console.log('Craft radius',fmt(envelope),'hull',fmt(rHull),'gimbals',fmt(rFan),'landing gear',fmt(rGear),'tire contact height',fmt(lowest))
// Validate all twelve terminal structures separately. The flat pad and its
// transparent markings are the intended support, not a collision.
let nearestEdge=Infinity,shaft=0,deckFaces=0
for(let [i,port] of air.ports.entries()){
 const p=port.root.position;assert.equal(p.y,44)
 const H=Math.hypot(p.x+870,p.z)
 assert.ok(Math.abs(H-(i<6?525:1077.5))<1e-5)
 port.root.traverse(m=>{
   if(!m.isMesh||m.material.map)return
   const g=m.geometry,ix=g.index.array,attr=g.attributes.position
   const tri=new T.Triangle(),point=new V(),origin=new V()
   for(let j=0;j<ix.length;j+=3){
     let minY=Infinity,maxY=-Infinity,wallR=0
     for(let [k,v] of [tri.a,tri.b,tri.c].entries()){
       v.fromBufferAttribute(attr,ix[j+k]).applyMatrix4(m.matrixWorld).sub(p)
       minY=Math.min(minY,v.y);maxY=Math.max(maxY,v.y)
       wallR=Math.max(wallR,Math.hypot(v.x,v.z))
       v.y=0
     }
     if(minY<=11-p.y&&maxY>=6-p.y)shaft=Math.max(shaft,wallR)
     if(maxY<.03)continue
     // Plan view covers the full hover turn. Vertical triangles are handled
     // by all three projected edges even if the projected face has no area.
     const line=new T.Line3()
     for(let [a,b] of [[tri.a,tri.b],[tri.b,tri.c],[tri.c,tri.a]]){
       line.set(a,b)
       if(line.distanceSq()>1e-13)nearestEdge=Math.min(nearestEdge,line.closestPointToPoint(origin,true,point).length())
     }
     if(tri.getArea()>1e-8)nearestEdge=Math.min(nearestEdge,tri.closestPointToPoint(origin,point).length())
     deckFaces++
   }
 })
}
assert.ok(shaft<13.1&&nearestEdge>envelope&&nearestEdge<16&&deckFaces>1000)
console.log('Airports',air.ports.length,'clearance to deck fixtures',fmt(nearestEdge-envelope),'roundabout inradius margin',fmt(13.1-shaft))
let placards=0,intersections=0
// Check each physical sign plane in its own oriented frame, including a
// 2 mm tolerance either side. Digit and route labels share a single atlas.
for(const port of air.ports){
 const label=port.detail.children.find(m=>m.name.startsWith('空港导视 '))
 assert.ok(label,'Missing terminal ID')
 const vertices=label.geometry.attributes.position
 const pt=k=>new V().fromBufferAttribute(vertices,k)
 const hull=port.root.children[0],trim=port.detail.children[0]
 const inverse=new T.Matrix4(),tri=new T.Triangle(),temp=new V()
 for(let j=0;j<vertices.count;j+=4){
   const x=pt(j+1).sub(pt(j)),y=pt(j+3).sub(pt(j))
   const radius=new V(x.length()*.5,y.length()*.5,.002)
   const region=new T.Box3(radius.clone().negate(),radius)
   const z=x.clone().cross(y).normalize()
   const center=pt(j).lerp(pt(j+2),.5)
   inverse.makeBasis(x.normalize(),y.normalize(),z).setPosition(center).invert()
   for(const m of [hull,trim]){
     const {index:{array:ids},attributes:{position}}=m.geometry
     const points=new Float64Array(position.count*3)
     for(let i=0;i<position.count;i++)temp.fromBufferAttribute(position,i).applyMatrix4(inverse).toArray(points,3*i)
     for(let k=0;k<ids.length;k+=3){
       const a=ids[k]*3,b=ids[k+1]*3,c=ids[k+2]*3
       if(Math.min(points[a+2],points[b+2],points[c+2])>.002||Math.max(points[a+2],points[b+2],points[c+2])<-.002)continue
       tri.a.fromArray(points,a);tri.b.fromArray(points,b);tri.c.fromArray(points,c)
       if(region.intersectsTriangle(tri))intersections++
     }
   }
   placards++
 }
}
console.log('Oriented labels',placards,'intersections',intersections)
assert.equal(placards,96)
assert.equal(intersections,0,'Airport signs intersect the terminal or its trim')
// Probe the actual airborne trajectory in both directions. A spatial hash keeps
// this test independent of art batch sizes or the names of individual buildings.
const hz=30,step=1/hz,cells=new Map(),cellSize=10,range=25
const code=(x,z)=>x*100000+z,coord=q=>Math.floor(q/cellSize)
const flights=[],events=[],stats={craft:{min:range,checks:0},camera:{min:range,checks:0},view:{min:range,checks:0}}
let longest=0,fastest=0,eyeStep=0,frames=0,approaches=0,pairMin=Infinity
function add(p,i,t,kind){
 const key=code(coord(p.x),coord(p.z))
 if(!cells.has(key))cells.set(key,{points:[],box:new T.Box3()})
 let bin=cells.get(key)
 bin.points.push({p,i,t,kind});bin.box.expandByPoint(p)
}
for(let i=0;i<6;i++){
 const duration=2*(air.transit[i]+17.6),begin=-air.delay[i],states=new Set(),ports=new Set()
 const traces=[]
 let last,eye
 for(let frame=0;frame<=Math.round(duration*hz);frame++){
   const t=begin+frame*step,f=air.flight(t,i),view=air.follow(t,i),p=f.p
   if(last)fastest=Math.max(fastest,last.distanceTo(p))
   if(eye)eyeStep=Math.max(eyeStep,eye.distanceTo(view.position))
   last=p;eye=view.position
   states.add(f.state);frames++
   if(f.state==='垂直起飞'||f.state==='停靠'||f.state==='垂直降落'){
     const n=air.ports.findIndex(({root})=>Math.hypot(p.x-root.position.x,p.z-root.position.z)<.01)
     assert.ok(n!==-1&&p.y>=43.9999&&Math.abs(f.bank)+Math.abs(f.pitch)<1e-4,'Pad alignment '+i+' '+t)
     if(f.state==='停靠')assert.equal(f.lower,1)
     ports.add(n);approaches++
   }
   traces.push(p)
   add(p,i,t,'craft');add(view.position,i,t,'camera')
   const length=view.position.distanceTo(view.target)
   longest=Math.max(longest,length)
   // Sample the sightline every ~5m, incl. the point above the cabin.
   const count=Math.ceil(length/5)
   for(let j=1;j<=count;j++)add(view.position.clone().lerp(view.target,j/count),i,t,'view')
 }
 assert.equal(ports.size,2);assert.equal(states.size,5)
 events.push([[...ports].sort((a,b)=>a-b).join('↔'),traces.length])
 flights.push(traces)
}
console.log('Routes',events,'both ways, frames',frames,'vertical and landed',approaches,'max step',fmt(fastest),'camera',fmt(eyeStep))
assert.ok(fastest<1.2&&eyeStep<2.4)
// Include one extra cell at every side of the actual probe bounds. This
// avoids relying on a hard-coded island radius when the world is edited.
const domain=new T.Box3()
for(let {box} of cells.values())domain.union(box)
domain.expandByScalar(range)
const lo=domain.min,hi=domain.max,radius2=range*range
const closest=new V(),triangle=new T.Triangle(),world=new T.Box3()
let candidates=0,transforms=0,triangles=0
function inspect(mesh,matrix){
 const g=mesh.geometry
 if(!g.boundingBox)g.computeBoundingBox()
 world.copy(g.boundingBox).applyMatrix4(matrix)
 if(!domain.intersectsBox(world))return
 const attr=g.attributes.position,ix=g.index?.array
 const pts=new Float64Array(attr.count*3)
 for(let i=0;i<attr.count;i++)vec.fromBufferAttribute(attr,i).applyMatrix4(matrix).toArray(pts,3*i)
 let owner=mesh
 while(!owner.name&&owner.parent)owner=owner.parent
 transforms++
 for(let j=0;j<(ix?ix.length:attr.count);j+=3){
   triangles++
   const a=3*(ix?ix[j]:j),b=3*(ix?ix[j+1]:j+1),c=3*(ix?ix[j+2]:j+2)
   const yMax=Math.max(pts[a+1],pts[b+1],pts[c+1]),yMin=Math.min(pts[a+1],pts[b+1],pts[c+1])
   if(yMax<lo.y||yMin>hi.y)continue
   const x0=Math.min(pts[a],pts[b],pts[c]),x1=Math.max(pts[a],pts[b],pts[c])
   const z0=Math.min(pts[a+2],pts[b+2],pts[c+2]),z1=Math.max(pts[a+2],pts[b+2],pts[c+2])
   if(x0>hi.x||x1<lo.x||z0>hi.z||z1<lo.z)continue
   let init=false
   for(let k=coord(x0-range);k<=coord(x1+range);k++)for(let l=coord(z0-range);l<=coord(z1+range);l++){
     const bin=cells.get(code(k,l))
     if(!bin)continue
     const {min,max}=bin.box
     let dx=Math.max(0,min.x-x1,x0-max.x),dy=Math.max(0,min.y-yMax,yMin-max.y),dz=Math.max(0,min.z-z1,z0-max.z)
     if(dx*dx+dy*dy+dz*dz>radius2)continue
     if(!init){
       triangle.a.fromArray(pts,a);triangle.b.fromArray(pts,b);triangle.c.fromArray(pts,c)
       if(triangle.getArea()<1e-12)break
       candidates++;init=true
     }
     for(const {p,i,t,kind} of bin.points){
       const out=stats[kind]
       dx=Math.max(0,p.x-x1,x0-p.x);dy=Math.max(0,p.y-yMax,yMin-p.y);dz=Math.max(0,p.z-z1,z0-p.z)
       if(dx*dx+dy*dy+dz*dz>out.min*out.min)continue
       const dist=triangle.closestPointToPoint(p,closest).distanceTo(p)
       out.checks++
       if(dist<out.min){out.min=dist;out.route=i;out.t=t;out.owner=owner.name;out.loc=closest.toArray().map(fmt)}
     }
   }
 }
}
staticCity.traverse(m=>{
 if(!m.isMesh)return
 if(m.isInstancedMesh){
   // Skip empty traffic allocations; their models never exceed the lane deck.
   if(['巡游车','冷链配送车','环海巴士'].includes(m.name))return
   for(let i=0;i<m.count;i++){m.getMatrixAt(i,tmpM);inspect(m,mat.multiplyMatrices(m.matrixWorld,tmpM))}
 }else inspect(m,m.matrixWorld)
})
// Distinct routes at every phase, not just at a synchronized time slice.
for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
 for(let a of flights[i]){
   for(let b of flights[j]){
     if(Math.abs(a.x-b.x)>pairMin||Math.abs(a.z-b.z)>pairMin)continue
     pairMin=Math.min(pairMin,a.distanceTo(b))
   }
 }
}
console.log('Transformed groups',transforms,'triangles',triangles,'near-path faces',candidates)
console.log('Minimum sampled distances (search cap 25 m)',stats)
const margin=fastest+.38 // include both extremes of bobbing in later cycles
// Camera drift across every later pass is bounded by the full yaw swing
// at 27 m, both vertical oscillations, and the corridor's lateral easing.
const drift=2*27*Math.sin(.16)
const sway=Math.hypot(drift,2*1.87+.38+.44*drift)
const cameraMargin=stats.camera.min-eyeStep-sway
const viewMargin=stats.view.min-eyeStep-sway-2.5
console.log('Camera after full swing',fmt(cameraMargin),'view ray after interpolation',fmt(viewMargin))
console.log('Sampled static margin at least',fmt(stats.craft.min-envelope-margin),'closest pair margin',fmt(pairMin-2*(envelope+margin)))
assert.ok(candidates>100&&transforms>20,'Expected building or bridge samples')
assert.ok(stats.craft.min>envelope+margin&&pairMin>2*(envelope+margin),'Flight intersects a structure or another route')
assert.ok(cameraMargin>0&&viewMargin>0,'Camera or line of sight enters a structure')
console.log('PASS all six flight paths and twelve terminals')

// Optional visual review. The application bundle is read only, and its air.js
// source is replaced in memory so a pending change can be tested before release.
async function photos(){
 const html=fs.readFileSync('../海上都市.html','utf8').replace(/function makeTraffic\([\s\S]*?\n\}/,()=>read('air'))
 await require('./browser.cjs')(async p=>{
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   await p.context().setOffline(true)
   await p.setContent(html,{waitUntil:'load'})
   await p.waitForFunction(()=>window.ready,null,{timeout:80000})
   const shots=[
     ['street',0,12,20,[5.46,8.38,19.71],[2.87,8.38,10.77],42],
     ['plaza',0,12,28,[24,16.55,23.2],[0,8.4,0],54],
     ['night',9,20,8,[-18.84,8.38,6.07],[-10.68,8.31,2.84],42],
     ['roof',0,12,28.2,[22,61,21],[0,45.6,0],51],
     ['lift',0,12,14.5,[7.88,46.18,1.66],[14.8,45.82,0],37],
     ['tower',6,17.5,74.6,[10.75,22.42,54],[0,26.8,0],58],
     ['land',0,17.2,29],['turn',5,12,12],['urban',1,12,.1333],['nightship',2,21,35.8]
   ]
   for(const [name,...args] of shots){
     await p.evaluate(([i,hourValue,time,p,q,fov])=>{
       paused=true;t=time;hour=hourValue;cycleTime=false;document.body.classList.add('clean')
       frames=0;perf=0;quality=1;resize()
       if(!p){changeMode(5,true);shipIndex=i}
       else{
         const port=scene.getObjectByName((i<6?'中枢空港':'外环空港')+' '+(i%6+1))
         const point=([x,y,z])=>port.localToWorld(new T.Vector3(x,y-44,z))
         overlook(point(p),point(q),1,true);fieldLens=fov
       }
       draw(0)
     },args)
     await p.waitForTimeout(470)
     await p.screenshot({path:'review/air-'+name+'.jpg',quality:94})
   }
   assert.deepEqual(errors,[])
   console.log('Visual review',shots.length,'offline screenshots')
 })
}
if(process.argv.includes('photos'))photos().catch(e=>{console.error(e);process.exitCode=1})
