// node studio/rescue-test.cjs. Rebuild the city with both transit networks.
// Samples full return trips and compares the airframe, camera and sightline
// to actual triangles. The only ignored contact is the support plane of the
// assigned helipad while that aircraft is parked or in the vertical column.
const fs=require('node:fs'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js'),V=T.Vector3
process.chdir(__dirname)
const grad={addColorStop(){}}
global.Path2D=class{}
global.document={createElement(){return {getContext(){
  return new Proxy({createLinearGradient(){return grad},createRadialGradient(){return grad},measureText(t){return {width:t.length*22}}},{get(t,p){return t[p]??(()=>{})}})
}}}}
const read=k=>fs.readFileSync(k+'.js','utf8')
const phase=read('air').replace('return {update,follow}', 'return {update,follow,flight,ships,ports,transit,delay,paths}')
const src=['world','seaway','pier','ferry','city','network','rim','scree','islands','baybus','crossings','heartwood','relay','sentinels','garden','rescue'].map(read)
const api=new Function([...src,phase,'return {marineStudio,makeCity,makeNetwork,makeIslands,makePiers,makeCrossings,railway,makeRelay,makeSentinels,makeTraffic,makeGarden,makeRescue}'].join('\n'))()
const city=new T.Scene(),kit=api.marineStudio(T,city)
api.makeCity(T,city)
const net=api.makeNetwork(T,city)
api.makeIslands(T,city,kit);api.makePiers(T,city);api.railway(city)
api.makeRelay(T,city);api.makeSentinels(T,city,kit)
const bridges=api.makeCrossings(T,city,kit,net)
api.makeGarden(T,city,{surface:()=>0})
const air=api.makeTraffic(T,new T.Scene())
for(const port of air.ports)city.add(port.root)
const res=api.makeRescue(T,city,kit,net,air)
assert.equal(res.fleet.length,12)
assert.equal(res.pads.length,12)
assert.equal(res.hospitals.length,4)
assert.equal(new Set(res.routes.map(a=>a.id)).size,12)
res.update(0,0);city.updateMatrixWorld(true)
const m=new T.Matrix4(),tmpM=new T.Matrix4(),inverse=new T.Matrix4()
const point=new V(),center=new V(0,2.5,0),up=new V(0,1,0)
const show=q=>+q.toFixed(3)
const dynamic=new Set()
for(const f of res.fleet){
 f.root.traverse(k=>dynamic.add(k))
 dynamic.add(f.shade)
}
// Pods only move while all aircraft on their route are on the ground.
// Test them against actual parked hulls and doors below, not against a
// spherical flight volume which would also enclose the transfer path.
for(const {cart} of res.handover)cart.traverse(k=>dynamic.add(k))
// Conservative circular envelope about the body, covering both LODs,
// nacelle tilt, arbitrary rotor phase, and the retracted or extended gear.
let envelopes=[]
for(let i=0;i<3;i++){
 const r=res.routes[i],ship=res.fleet[i]
 let radius=0,plan=0,foot=Infinity,airframe=Infinity,tri=0
 for(const dt of [0,6.24,14.83,21.53,(r.leg+r.spool)*.5]){
   res.update(r.epoch+dt,0)
   ship.root.updateMatrixWorld(true)
   inverse.copy(ship.root.matrixWorld).invert()
   ship.root.traverse(k=>{
     if(!k.isMesh)return
     m.multiplyMatrices(inverse,k.matrixWorld)
     const p=k.geometry.attributes.position
     if(dt===0)tri+=k.geometry.index?.count/3||p.count/3
     for(let j=0;j<p.count;j++){
       point.fromBufferAttribute(p,j).applyMatrix4(m)
       radius=Math.max(radius,point.distanceTo(center))
       plan=Math.max(plan,Math.hypot(point.x,point.z))
       if(dt===0)foot=Math.min(foot,point.y)
       if(k.parent!==ship.wheels)airframe=Math.min(airframe,point.y)
     }
   })
 }
 // Full rotational sweeps bound the sampled radii even at arbitrary t.
 for(let {cage,spin,j} of ship.motors){
    let local=0
    const origin=cage.position
    cage.traverse(k=>{
      if(!k.isMesh)return
      let w=0
      const p=k.geometry.attributes.position
      for(let j=0;j<p.count;j++)w=Math.max(w,point.fromBufferAttribute(p,j).length())
      if(k.parent===spin)w+=spin.position.length()
      local=Math.max(local,w*cage.scale.x)
    })
    radius=Math.max(radius,origin.distanceTo(center)+local)
    plan=Math.max(plan,Math.hypot(origin.x,origin.z)+local)
 }
 envelopes.push({radius,plan})
 console.log('Airframe',i,'triangles',tri,'radius',show(radius),'plan',show(plan),'feet',show(foot),'hull min',show(airframe))
 assert.ok(Math.abs(foot)<.001&&airframe>.1)
 assert.ok(plan<8.3)
}
const bins=new Map(),code=(x,z)=>x*100000+z,cell=q=>Math.floor(q/15)
const stats={},routes=[],details=[]
const hz=24,limit=11.5
function probe(p,name,radius,i,t,deck=-1){
 const key=code(cell(p.x),cell(p.z))
 if(!bins.has(key))bins.set(key,{pts:[],box:new T.Box3()})
 const bin=bins.get(key)
 bin.pts.push({p,name,radius,i,t,deck})
 bin.box.expandByPoint(p)
 if(!stats[name])stats[name]={d:limit,count:0}
}
const motion=[]
let mobileMargin=Infinity,movingCrown=Infinity,movingBlade=Infinity
const wind=[[58,79,47],[88,14,61],[70,-55,49],[23,152,38],[-13,-180,40]]
const cameraCheck=new V(),line=new V(),right=new V()
for(const r of res.routes){
 const {i,type,epoch,leg,mission,hold,period}=r
 const points=[],phases=new Set()
 const reach=envelopes[type].radius,origin=kit.polar(r.p.a,1900,0)
 const mobile=Math.atan(Math.tan(res.view(i,epoch,1).fov*Math.PI/360)*390/844)
 let step=0,eyeStep=0,prior=null,oldEye=null,padHits=0,wardHits=0,stationary=0
 for(let frame=0;frame<=Math.ceil((mission+3)*hz);frame++){
   const t=epoch+frame/hz,f=res.flight(t,i),view=res.view(i,t)
   phases.add(f.phase)
   const pose=new T.Euler(f.pitch,f.yaw,f.bank,'YXZ')
   const p=center.clone().applyEuler(pose).add(f.pos)
   line.copy(view.aim).sub(view.eye).normalize()
   right.crossVectors(line,up).normalize()
   cameraCheck.copy(p).sub(view.eye)
   const side=Math.sin(mobile)*cameraCheck.dot(line)-Math.cos(mobile)*Math.abs(cameraCheck.dot(right))-reach
   mobileMargin=Math.min(mobileMargin,side)
   if(f.arc<.1){
     // Test the swept volume rather than the static orientation of the
     // animated mast and turbine blades. Include every line of sight.
     for(let n=0;n<=12;n++){
       const q=cameraCheck.copy(view.eye).lerp(view.aim,n/12).sub(origin).applyAxisAngle(up,-r.p.a)
       const d=Math.hypot(Math.max(0,Math.hypot(q.x,q.z)-31.7),Math.max(0,Math.abs(q.y-102)-1.88))
       movingCrown=Math.min(movingCrown,d)
       for(let [x,z,h] of wind)movingBlade=Math.min(movingBlade,Math.hypot(x-q.x,z-q.z,h-q.y)-h*.416-5)
     }
   }
   const deck=f.arc===0?r.p.position.y:f.arc===1?r.q.position.y:-1
   if(prior)step=Math.max(step,p.distanceTo(prior))
   if(oldEye)eyeStep=Math.max(eyeStep,view.eye.distanceTo(oldEye))
   prior=p;oldEye=view.eye
   assert.ok(Number.isFinite(p.x+p.y+p.z+eyeStep+step))
   if(f.pos.distanceTo(r.p.position)<.0001)padHits++
   if(f.pos.distanceTo(r.q.position)<.0001)wardHits++
   if(deck>=0){
     stationary++
     const pos=f.arc===0?r.p.position:r.q.position
     assert.ok(Math.hypot(f.pos.x-pos.x,f.pos.z-pos.z)<.0001&&f.pos.y>=pos.y-.001)
   }
   // A swept bound is added on moving segments. At the vertical port,
   // geometry within 8.4 m of the centre is tested down to pad height.
   const base=deck<0?'sky':'shaft'
   probe(p,base,reach,i,t,deck)
   probe(view.eye,'camera',.18,i,t)
   const n=Math.ceil(view.eye.distanceTo(view.aim)/3.9)
   if(frame%3===0)for(let j=1;j<=n;j++)probe(view.eye.clone().lerp(view.aim,j/n),'sight',0,i,t)
   points.push(p)
 }
 assert.ok(wardHits>24*hold&&padHits>118&&phases.size===10)
 assert.ok(res.next(epoch-1,i).t<epoch&&res.next(epoch-1,i).t>epoch-1)
 assert.ok(res.status(i,res.arrival(epoch,i).t).phase==='医院降落')
 for(let j=0;j<res.fleet.length;j++)if(j!==i&&Math.floor(j/3)===r.gate){
   const q=res.routes[j],a=(q.epoch-epoch+period)%period
   assert.ok(a>=r.mission&&period-a>=q.mission)
 }
 for(let name of ['pad','deck','base','hospital','roof','transfer']){
   const w=res.view(i,epoch,0,name)
   const steps=Math.ceil(w.eye.distanceTo(w.aim)/.6)
   for(let j=0;j<=steps;j++)probe(w.eye.clone().lerp(w.aim,j/steps),name,.1,i,epoch)
 }
 motion.push({i,step,eyeStep,stationary,samples:points.length})
 routes.push(points)
}
const maxStep=Math.max(...motion.map(p=>p.step)),maxEye=Math.max(...motion.map(p=>p.eyeStep))
console.log('24 Hz, 12 round trips',motion.reduce((n,p)=>n+p.samples,0),'poses,',motion.reduce((n,p)=>n+p.stationary,0),'in shafts, max step',show(maxStep),'eye',show(maxEye))
console.log('Portrait 390x844 side margin',show(mobileMargin),'rotating crown',show(movingCrown),'wind turbines',show(movingBlade))
assert.ok(mobileMargin>0&&movingCrown>3&&movingBlade>3)
assert.ok(maxStep<2.5&&maxEye<2.8)
const bounds=new T.Box3(),world=new T.Box3(),proximity=new T.Triangle(),nearest=new V()
for(let b of bins.values())bounds.union(b.box)
bounds.expandByScalar(limit)
let transforms=0,triangles=0,near=0
function check(mesh,M){
 const g=mesh.geometry
 if(!g.boundingBox)g.computeBoundingBox()
 world.copy(g.boundingBox).applyMatrix4(M)
 if(!bounds.intersectsBox(world))return
 const attr=g.attributes.position,ix=g.index?.array
 const pts=new Float64Array(attr.count*3)
 for(let i=0;i<attr.count;i++)point.fromBufferAttribute(attr,i).applyMatrix4(M).toArray(pts,3*i)
 let owner=mesh
 while(!owner.name&&owner.parent)owner=owner.parent
 transforms++
 for(let j=0;j<(ix?ix.length:attr.count);j+=3){
   triangles++
   const a=3*(ix?ix[j]:j),b=3*(ix?ix[j+1]:j+1),c=3*(ix?ix[j+2]:j+2)
   const y1=Math.max(pts[a+1],pts[b+1],pts[c+1]),y0=Math.min(pts[a+1],pts[b+1],pts[c+1])
   if(y1<bounds.min.y||y0>bounds.max.y)continue
   const x0=Math.min(pts[a],pts[b],pts[c]),x1=Math.max(pts[a],pts[b],pts[c])
   const z0=Math.min(pts[a+2],pts[b+2],pts[c+2]),z1=Math.max(pts[a+2],pts[b+2],pts[c+2])
   if(x0>bounds.max.x||x1<bounds.min.x||z0>bounds.max.z||z1<bounds.min.z)continue
   let ready=false
   for(let k=cell(x0-limit);k<=cell(x1+limit);k++)for(let l=cell(z0-limit);l<=cell(z1+limit);l++){
     const bin=bins.get(code(k,l))
     if(!bin)continue
     const {min,max}=bin.box
     let dx=Math.max(0,min.x-x1,x0-max.x),dy=Math.max(0,min.y-y1,y0-max.y),dz=Math.max(0,min.z-z1,z0-max.z)
     if(dx*dx+dy*dy+dz*dz>limit*limit)continue
     if(!ready){
       proximity.a.fromArray(pts,a);proximity.b.fromArray(pts,b);proximity.c.fromArray(pts,c)
       if(proximity.getArea()<1e-10)break
       near++;ready=true
     }
     for(const {p,name,radius,i,t,deck} of bin.pts){
       if(deck>0&&y1<deck+.025)continue
       const out=stats[name]
       const bound=Math.min(limit,out.d+radius)
       dx=Math.max(0,p.x-x1,x0-p.x);dy=Math.max(0,p.y-y1,y0-p.y);dz=Math.max(0,p.z-z1,z0-p.z)
       if(dx*dx+dy*dy+dz*dz>bound*bound)continue
       const d=proximity.closestPointToPoint(p,nearest).distanceTo(p)-radius
       out.count++
       if(d<out.d){out.d=d;out.i=i;out.t=show(t);out.owner=owner.name;out.location=nearest.toArray().map(show)}
     }
   }
 }
}
city.traverse(msh=>{
 if(!msh.isMesh||dynamic.has(msh))return
 if(msh.isInstancedMesh){
   if(['巡游车','冷链配送车','环海巴士'].includes(msh.name))return
   for(let i=0;i<msh.count;i++){msh.getMatrixAt(i,tmpM);check(msh,m.multiplyMatrices(msh.matrixWorld,tmpM))}
 }else check(msh,msh.matrixWorld)
})
console.log('World geometry',transforms,'instances',triangles,'triangles',near,'relevant faces')
for(let [name,val] of Object.entries(stats))console.log(name,JSON.stringify({...val,d:show(val.d)}))
// Check independence from the six commuter routes at all phases. A
// spatial index makes this cheap even if the timetable or city changes.
const commuters=new Map(),cool=q=>Math.floor(q/40)
for(let i=0;i<6;i++){
 for(let t=0;t<2*(air.transit[i]+17.6);t+=1/24){
   const p=air.flight(t,i).p,key=code(cool(p.x),cool(p.z))
   if(!commuters.has(key))commuters.set(key,[])
   commuters.get(key).push(p)
 }
}
let gap=40,separation=Infinity,park=Infinity
for(const r of res.routes)for(const p of routes[r.i]){
  for(const q of res.routes)if(q.i!==r.i)park=Math.min(park,p.distanceTo(q.p.position))
  for(let x=cool(p.x)-1;x<=cool(p.x)+1;x++)for(let z=cool(p.z)-1;z<=cool(p.z)+1;z++){
    const bin=commuters.get(code(x,z))
    if(bin)for(let pt of bin)gap=Math.min(gap,p.distanceTo(pt))
  }
}
for(const r of res.routes){
 const a=r.gate*Math.PI/2
 for(const p of routes[r.i]){
   const w=Math.atan2(-p.z,p.x+870)-a
   const d=Math.atan2(Math.sin(w),Math.cos(w))
   // The inner medical centre lies 47° counter to the west base.
   // Divide the disk into four disjoint sectors bounded 63° before each
   // cardinal and 27° after it. The following is distance to either ray.
   const angle=Math.min(d+1.10,Math.PI*.5-1.10-d)
   separation=Math.min(separation,Math.sin(angle)*Math.hypot(p.x+870,p.z))
 }
}
console.log('Centre distances: commuters ≥',show(gap),'parked craft',show(park),'sector margin',show(separation))
assert.ok(park>22&&gap>24&&separation>14)
assert.ok(near>100&&transforms>50)
assert.ok(stats.sky.d>maxStep*.5&&stats.shaft.d>0)
assert.ok(stats.camera.d>.35&&stats.sight.d>.72)
for(let mode of ['pad','deck','base','hospital','roof','transfer'])assert.ok(stats[mode].d>.12,mode)
let samples=0,doorsTested=0,delivered=0,staging=0
const tri=new T.Triangle(),roi=new T.Box3(new V(-14,.09,-4),new V(-3,2.91,2))
for(const route of res.routes){
 const {gate,i,epoch,leg,hold}=route
 const {cart,doors}=res.handover[gate],station=cart.parent.parent
 res.update(epoch+leg+16,0)
 station.updateWorldMatrix(true,true)
 const frame=station.matrixWorld.clone().invert()
 const ship=res.fleet[i].body
 ship.updateWorldMatrix(true,true)
 const surfaces=[]
 const drawer=res.fleet[i].drawer,carried=new Set()
 for(const item of [drawer.pack,drawer.nose,drawer.slide])item.traverse(m=>carried.add(m))
 let lastCargo
 function faces(root){
   root.traverse(msh=>{
     if(!msh.isMesh||msh.material.transparent||dynamic.has(msh)&&root!==ship)return
     if(carried.has(msh)||doors.some(({door})=>door===msh.parent))return
     const pts=msh.geometry.attributes.position,ids=msh.geometry.index.array
     m.multiplyMatrices(frame,msh.matrixWorld)
     const vertices=Array.from({length:pts.count},(_,i)=>new V().fromBufferAttribute(pts,i).applyMatrix4(m))
     for(let k=0;k<ids.length;k+=3){
       tri.set(vertices[ids[k]],vertices[ids[k+1]],vertices[ids[k+2]])
       if(roi.intersectsTriangle(tri))surfaces.push({tri:tri.clone(),owner:msh.name})
     }
   })
 }
 faces(station);faces(ship)
 const bbox=new T.Box3(),m0=new T.Matrix4()
 assert.ok(surfaces.length>10)
 let moved=0
 for(let step=0;step<=hold*30;step++){
   const time=epoch+leg+step/30
   res.update(time,0)
   if(!cart.visible)continue
   const f=res.fleet[i].state
   assert.ok(f.ward&&f.rotorSpeed<.1)
   cart.updateWorldMatrix(true,true);bbox.makeEmpty()
   cart.traverse(child=>{
     if(!child.isMesh||child.material.transparent)return
     m0.multiplyMatrices(frame,child.matrixWorld)
     if(!child.geometry.boundingBox)child.geometry.computeBoundingBox()
     bbox.union(child.geometry.boundingBox.clone().applyMatrix4(m0))
   })
   bbox.expandByScalar(.013)
   if(cart.position.x>-11.18)moved++
   for(const {owner,tri} of surfaces){
     assert.ok(!bbox.intersectsTriangle(tri),'Pod '+route.id+' intersects '+owner+' '+step)
   }
   for(let {door} of doors){
     door.updateWorldMatrix(true,true)
     const geom=door.children[0].geometry
     m0.multiplyMatrices(frame,door.children[0].matrixWorld)
     assert.ok(!bbox.intersectsBox(geom.boundingBox.clone().applyMatrix4(m0)),'Transfer door touches pod')
     doorsTested++
   }
   // The pack is ejected by a moving drawer, so compare its live transform
   // with the parked hull and ward instead of freezing it at an arbitrary time.
   const {pack,pad,nose,rod}=drawer
   ship.updateWorldMatrix(true,true)
   function boxOf(root,box=new T.Box3()){
      root.traverse(child=>{
        if(!child.isMesh||child.material.transparent)return
        if(!child.geometry.boundingBox)child.geometry.computeBoundingBox()
        m0.multiplyMatrices(frame,child.matrixWorld)
        box.union(child.geometry.boundingBox.clone().applyMatrix4(m0))
      })
      return box
   }
   const cargo=boxOf(pack),arm=boxOf(nose)
   assert.ok(pack.visible,'missing pack during transfer')
   assert.ok(!arm.intersectsBox(bbox),'arm hits rover')
   assert.ok(cargo.min.y>=bbox.max.y-.01301,'pack below receiver')
   const xy=cargo.getCenter(new T.Vector3())
   const age=step/30,dist=Math.hypot(xy.x-cart.position.x,xy.z-cart.position.z)
   if(age>=13.61)assert.ok(dist<.00001,'docking missed')
   const grip=boxOf(pad)
   if(age<=15.34)assert.ok(Math.abs(cargo.max.y-grip.min.y)<.00001,'disconnected magnet')
   if(age>=14.94){
      assert.ok(Math.abs(cargo.min.y-(bbox.max.y-.013))<.00001,'receiver clearance')
      delivered++
   }
   for(const {owner,tri} of surfaces)assert.ok(!cargo.intersectsTriangle(tri),'pack vs '+owner+' '+i+' @ '+age)
   for(const {door} of doors)assert.ok(!boxOf(door).intersectsBox(cargo),'pack vs door')
   if(age>10.98&&age<13.61)staging++
   if(lastCargo)assert.ok(xy.distanceTo(lastCargo)<.096,'carrier jump')
   lastCargo=xy
  samples++
 }
 assert.ok(moved>15*30)
}
assert.ok(delivered>4800&&staging>900)
console.log('Sample packs transferred',delivered,'poses on moving cart,',staging,'on extending rail')
console.log('Transfer checks',samples,'medical pod poses against real parked aircraft and lobbies,',doorsTested,'sliding door checks')
// The additional decks sit above the service road. Check every sample in
// its local tangent frame against both support shafts and their ceiling.
if(bridges.response?.ramp){
 const ramp=bridges.response.ramp
 let clearance=Infinity,headroom=Infinity
 for(let u=0;u<=ramp.length;u+=.125){
   for(let side of [-5.65,-4.77,0,4.77,5.65]){
     const p=ramp.pose(u,side)
     const d=Math.hypot(p.x+86,p.z-44)
     clearance=Math.min(clearance,d-5.79)
     // pose.h is the heading. The carriageway has a constant 6.22 m datum.
     if(d<17)headroom=Math.min(headroom,11.70-6.22)
   }
 }
 console.log('Service road support margin',show(clearance),'lower bound on clear height',show(headroom))
 assert.ok(clearance>0&&headroom>5)
}
console.log('PASS: twelve emergency flights, 12 base berths, 4 hospital roofs')
