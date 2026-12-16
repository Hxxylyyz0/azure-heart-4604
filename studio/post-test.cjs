// Check all four traffic families independently of their respective clocks.
// For a faster preview, use "node post-test.cjs fast".
const fs=require('node:fs'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js'),V=T.Vector3
process.chdir(__dirname)
const fast=process.argv.includes('fast'),hz=fast?12:24 // keep the half sample travel below the tightest approach
const grad={addColorStop(){}}
global.Path2D=class{}
global.document={createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return grad},createRadialGradient(){return grad},measureText(t){return {width:t.length*22}}},{get(t,p){return t[p]??(()=>{})}})
}}}}
const read=k=>fs.readFileSync(k+'.js','utf8')
const airSrc=read('air').replace('return {update,follow}', 'return {update,follow,flight,ships,ports,transit,delay,paths}')
const src=['world','seaway','pier','ferry','city','network','rim','scree','islands','baybus','crossings','heartwood','relay','sentinels','garden','rescue'].map(read)
const postal=read('post').replace('return {update,follow,count:routes.length}','return {update,follow,count:routes.length,sites,routes,flight,fleet,depots}')
const api=new Function([...src,airSrc,postal,'return {marineStudio,makeCity,makeNetwork,makeIslands,makePiers,makeCrossings,railway,makeRelay,makeSentinels,makeTraffic,makeGarden,makeRescue,makeAirPost}'].join('\n'))()
const city=new T.Scene(),kit=api.marineStudio(T,city)
api.makeCity(T,city)
const net=api.makeNetwork(T,city)
api.makeIslands(T,city,kit);api.makePiers(T,city);api.railway(city)
api.makeRelay(T,city);api.makeSentinels(T,city,kit)
api.makeCrossings(T,city,kit,net);api.makeGarden(T,city,{surface:()=>0})
const air=api.makeTraffic(T,new T.Scene())
for(const port of air.ports)city.add(port.root)
const res=api.makeRescue(T,city,kit,net,air)
res.update(0,0);city.updateMatrixWorld(true)
const postScene=new T.Scene(),post=api.makeAirPost(T,postScene,kit)
post.update(0,0,{position:new V()});postScene.updateMatrixWorld(true)
const dynamic=new Set()
for(const f of res.fleet){f.root.traverse(k=>dynamic.add(k));dynamic.add(f.shade)}
for(const {cart} of res.handover)cart.traverse(k=>dynamic.add(k))
const r4=n=>+n.toFixed(4),print=p=>p.toArray().map(r4).join('/')
const reach=post.routes.map(r=>r.fish?10.4:16.2)
module.exports={T,V,kit,city,net,air,res,postScene,post,dynamic,r4,print,reach}
if(require.main!==module)return
const matrix=new T.Matrix4(),localMatrix=new T.Matrix4(),worldBox=new T.Box3()
const tmp=new V(),forward=new V(),up=new V(0,1,0),side=new V(),pos=new V(),oldRot=new T.Quaternion(),quat=new T.Quaternion()
const mark=(x,z)=>x*100000+z,coarse=x=>Math.floor(x/45),cell=x=>Math.floor(x/19)
const span=20
const blocks=new Map(),moving=new Map(),stats=[],margins=[]
function insert(p,r,i,name,t){
 const code=mark(coarse(p.x),coarse(p.z))
 if(!moving.has(code))moving.set(code,[])
 moving.get(code).push({p,r,i,name,t})
}
function probe(p,r,i,name,t,deck=-1){
 const code=mark(cell(p.x),cell(p.z))
 if(!blocks.has(code))blocks.set(code,{points:[],box:new T.Box3()})
 const b=blocks.get(code)
 b.points.push({p,r,i,name,t,deck})
 b.box.expandByPoint(p)
}
for(let i=0;i<6;i++)for(let t=0;t<=2*(air.transit[i]+18);t+=1/hz){
 const f=air.flight(t,i)
 insert(f.p,11,-1,'bus '+i,t)
}
for(const r of res.routes)for(let t=r.epoch;t<=r.epoch+r.mission+1;t+=1/hz){
 const f=res.flight(t,r.i)
 insert(f.pos.add(new V(0,2.5,0)),10.55,-1,'medical '+r.i,t)
}
let mobile=Infinity,steps=0,poses=0,eyeDistance=0,orientation=0
for(const r of post.routes){
 let last=null,old=null
 const {i,epoch,leg,slots,period,fish}=r,all=[]
 const range=reach[i]
 stats.push({hull:{d:span},shaft:{d:span},eye:{d:span},sight:{d:span}})
 margins.push({hull:{d:40},eye:{d:40}})
 const phases=new Set()
 for(let frame=0;frame<=Math.ceil(slots[2].start*hz);frame++){
   const t=epoch+frame/hz,f=post.flight(t,i),v=post.follow(t,i,1)
   const p=v.target
   phases.add(v.state)
   poses++
   if(last){
    steps=Math.max(steps,p.distanceTo(last));eyeDistance=Math.max(eyeDistance,old.distanceTo(v.position))
   }
   last=p;old=v.position
   quat.setFromEuler(new T.Euler(f.pitch,f.yaw,f.bank,'YXZ'))
   if(frame)orientation=Math.max(orientation,quat.angleTo(oldRot))
   oldRot.copy(quat)
   const d=v.position.distanceTo(p)
   mobile=Math.min(mobile,d*Math.sin(Math.atan(Math.tan(v.fov*Math.PI/360)*390/844))-range)
   const deck=f.moving?-1:(f.arc<.5?r.p:r.q).position.y
   const landing=f.arc<.5?r.p:r.q
   if(!f.moving)assert.ok(Math.hypot(p.x-landing.position.x,p.z-landing.position.z)<.001&&f.height>-.001)
   if(f.park)assert.ok(f.height<.001)
   if(f.moving||!f.park||frame%hz===0){
    probe(p,range,i,deck<0?'hull':'shaft',t,deck)
    probe(v.position,.3,i,'eye',t)
    if(frame%3===0)for(let j=1;j<d/3;j++)probe(v.position.clone().lerp(p,j*3/d),.2,i,'sight',t,deck)
    if(frame%2===0)insert(p,range,i,'post '+i,t)
    all.push({p,v:v.position,t})
   }
 }
 r.samples=all
 console.log('line',i,'from',r.p.name,'to',r.q.name,'duration',r4(leg),'states',phases.size)
 assert.ok(phases.size>=7)
 for(let s of slots)for(let at of [s.start,s.start+r.spool,s.start+leg]){
   const p=post.follow(epoch+at-.00001,i),q=post.follow(epoch+at+.00001,i)
   assert.ok(p.target.distanceTo(q.target)<.001&&p.position.distanceTo(q.position)<.001)
 }
}
console.log('poses',poses,'peak speed',r4(steps*hz),'camera',r4(eyeDistance*hz),'turn',r4(orientation*hz),'mobile',r4(mobile))
for(const r of post.routes)for(const {p,v,t} of r.samples){
 for(let [name,where,radius] of [['hull',p,reach[r.i]],['eye',v,.5]]){
  const out=margins[r.i][name]
  for(let x=coarse(where.x)-1;x<=coarse(where.x)+1;x++)for(let z=coarse(where.z)-1;z<=coarse(where.z)+1;z++){
   for(const q of moving.get(mark(x,z))||[]){
    if(q.i===r.i)continue
    const d=where.distanceTo(q.p)-radius-q.r
    if(d<out.d){out.d=d;out.other=q.name;out.t=r4(t);out.at=r4(q.t);out.xyz=[print(where),print(q.p)]}
   }
  }
 }
}
for(let i=0;i<margins.length;i++)console.log('traffic',i,...Object.values(margins[i]).map(a=>[r4(a.d),a.other,a.t,a.at].join(' ')))
if(process.argv.includes('trace')){console.log(margins.at(-1));process.exit()}
// The new dock supports, goods lift, lights and any parked cart all fit
// in this box. Check it against each of the other twenty-four aircraft.
let nearestDock={d:60}
for(const {s,root} of post.depots){
 const bounds=new T.Box3(new V(-12.1,-7.33,-16.1),new V(12.1,4.1,16.1))
 const inverse=root.matrixWorld.clone().invert()
 for(let x=coarse(s.position.x)-2;x<=coarse(s.position.x)+2;x++)for(let z=coarse(s.position.z)-2;z<=coarse(s.position.z)+2;z++){
   for(const o of moving.get(mark(x,z))||[]){
     if(o.i===(s.i>>1))continue
     const d=bounds.distanceToPoint(tmp.copy(o.p).applyMatrix4(inverse))-o.r
     if(d<nearestDock.d)nearestDock={d,site:s.i,name:o.name,t:o.t}
   }
 }
}
console.log('Other air traffic to dock',nearestDock)
assert.ok(nearestDock.d>(fast?7:3))
const triangle=new T.Triangle(),nearest=new V(),bounds=new T.Box3()
for(const q of blocks.values())bounds.union(q.box)
bounds.expandByScalar(span)
let scans=0,triangles=0
function scan(mesh,m){
 const g=mesh.geometry,idx=g.index?.array,attr=g.attributes.position
 if(!g.boundingBox)g.computeBoundingBox()
 worldBox.copy(g.boundingBox).applyMatrix4(m)
 if(!bounds.intersectsBox(worldBox))return
 const store=new Float64Array(attr.count*3)
 for(let i=0;i<attr.count;i++)tmp.fromBufferAttribute(attr,i).applyMatrix4(m).toArray(store,i*3)
 let owner=mesh
 while(!owner.name&&owner.parent)owner=owner.parent
 scans++
 for(let j=0;j<(idx?idx.length:attr.count);j+=3){
   triangles++
   const a=3*(idx?idx[j]:j),b=3*(idx?idx[j+1]:j+1),c=3*(idx?idx[j+2]:j+2)
   const yMax=Math.max(store[a+1],store[b+1],store[c+1]),yMin=Math.min(store[a+1],store[b+1],store[c+1])
   if(yMax<bounds.min.y||yMin>bounds.max.y)continue
   const xMin=Math.min(store[a],store[b],store[c]),xMax=Math.max(store[a],store[b],store[c])
   const zMin=Math.min(store[a+2],store[b+2],store[c+2]),zMax=Math.max(store[a+2],store[b+2],store[c+2])
   let ready=false
   for(let x=cell(xMin-span);x<=cell(xMax+span);x++)for(let z=cell(zMin-span);z<=cell(zMax+span);z++){
    const block=blocks.get(mark(x,z))
    if(!block)continue
    const {min,max}=block.box
    let dx=Math.max(0,min.x-xMax,xMin-max.x),dy=Math.max(0,min.y-yMax,yMin-max.y),dz=Math.max(0,min.z-zMax,zMin-max.z)
    if(dx*dx+dy*dy+dz*dz>span*span)continue
    if(!ready){
     triangle.a.fromArray(store,a);triangle.b.fromArray(store,b);triangle.c.fromArray(store,c)
     if(triangle.getArea()<1e-9)break
     ready=true
    }
    for(const {p,i,t,name,r,deck} of block.points){
     if(deck>0&&yMax<=deck+.035)continue
     const out=stats[i][name],limit=Math.min(span,r+out.d)
     dx=Math.max(0,p.x-xMax,xMin-p.x);dy=Math.max(0,p.y-yMax,yMin-p.y);dz=Math.max(0,p.z-zMax,zMin-p.z)
     if(dx*dx+dy*dy+dz*dz>limit*limit)continue
     const d=triangle.closestPointToPoint(p,nearest).distanceTo(p)-r
     if(d<out.d){out.d=d;out.t=r4(t);out.name=owner.name;out.pos=print(p);out.hit=print(nearest)}
    }
   }
 }
}
city.traverse(mesh=>{
 if(!mesh.isMesh||dynamic.has(mesh))return
 if(mesh.isInstancedMesh){
   for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,localMatrix);scan(mesh,matrix.multiplyMatrices(mesh.matrixWorld,localMatrix))}
 }else scan(mesh,mesh.matrixWorld)
})
console.log('Static geometry',scans,triangles)
for(let i=0;i<stats.length;i++){
 console.log('clearance',i,...Object.entries(stats[i]).map(([k,v])=>k+' '+r4(v.d)))
 for(let [k,v] of Object.entries(stats[i]))if(v.d<2)console.log(k,JSON.stringify(v))
}
assert.ok(steps*hz<48&&eyeDistance*hz<90&&orientation*hz<2&&mobile>0)
for(let m of margins)assert.ok(m.hull.d>(fast?7:3)&&m.eye.d>(fast?7:3))
for(let m of stats)assert.ok(m.hull.d>steps*.5&&m.shaft.d>0&&m.eye.d>eyeDistance*.5&&m.sight.d>1.55)
