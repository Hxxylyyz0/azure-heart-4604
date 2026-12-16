// node studio/bypass-test.cjs
// Geometric tests for the road parts and their openings live in bridge-audit.cjs.
// Here we replay timed journeys, using the *actual* patrol poses and vehicle
// dimensions. The extent test is intentionally stricter than a wheel-point test.
const fs=require('node:fs'),assert=require('node:assert/strict')
process.chdir(__dirname)
const T=global.THREE=require('./three.min.js')
const grad={addColorStop(){}}
global.document={createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return grad},createRadialGradient(){return grad},measureText(s){return {width:s.length*20}}},{get(o,k){return o[k]??(()=>{})}})
}}}}
const body=['world','seaway','scree','islands','rim','baybus','crossings'].map(k=>fs.readFileSync(k+'.js','utf8')).join('\n')
const {marineStudio,makeIslands,makeResponseRoad}=new Function(body+';return {marineStudio,makeIslands,makeResponseRoad}')()
const scene=new T.Scene(),kit=marineStudio(T,scene)
const watchways=Array.from({length:4},(_,i)=>({a:i*Math.PI*.5,name:'东北西南'[i]+'响应站'}))
const {crew}=makeIslands(T,scene,kit)
const system=makeResponseRoad(T,scene,kit,watchways)
const {vehicle}=system
function box(object){
 const copy=object.clone();copy.position.set(0,0,0);copy.rotation.set(0,0,0)
 const b=new T.Box3().setFromObject(copy,true)
 return {L:Math.max(b.max.z,-b.min.z),W:Math.max(b.max.x,-b.min.x),H:b.max.y}
}
assert(!vehicle.visible,'Ordinary traffic would see a support car')
const car=box(vehicle),patrol=crew.cars.map(box)
assert(car.W<1.48&&car.L<2.85&&car.H<3.36)
assert.equal(crew.cars.length,56)
const C=Math.cos,S=Math.sin,abs=Math.abs,PI=Math.PI
function clearance(pos,fwd,p,t,i){
 const {r,a,d}=p,x=-870+r*C(a)-pos.x,z=-r*S(a)-pos.z
 const broad=Math.max(abs(x),abs(z))-8
 if(broad>36)return broad
 const dx=-d*S(a),dz=-d*C(a)
 const cos=abs(fwd.x*dx+fwd.z*dz),sin=abs(fwd.x*dz-fwd.z*dx)
 const target=patrol[i]
 return Math.max(
   abs(fwd.x*x+fwd.z*z)-car.L-target.L*cos-target.W*sin,
   abs(fwd.x*z-fwd.z*x)-car.W-target.W*cos-target.L*sin,
   abs(dx*x+dz*z)-target.L-car.L*cos-car.W*sin,
   abs(dx*z-dz*x)-target.W-car.W*cos-car.L*sin)
}
const totals=[]
let pairTests=0,starts=0
for(let station=0;station<4;station++){
 const r=system.route(station)
 let minClear=Infinity,maxDelay=0,minAhead=Infinity,minSpeed=Infinity,maxAccel=0
 const trip=system.trip(station,12.1,crew.roadPose)
 const repeated=trip.sample(27.56127)
 trip.sample(8.01);trip.sample(133933.6)
 assert.deepEqual(trip.sample(27.56127).position,repeated.position,'Seeking changed a past pose')
 assert.equal(r.pose(0).position.distanceTo(kit.polar(r.a,1209,6.22,2.1))<1e-5,true)
 for(let d=-11;d<r.length+55;d+=.071){
   const c=r.pose(d),y=r.pose(d+.0002).position.sub(r.pose(d-.0002).position)
   const f=new T.Vector3(-S(c.yaw),0,-C(c.yaw))
   assert(abs(y.length()-.0004)<1e-6,'Position jump at '+d)
   assert(y.normalize().distanceTo(f)<.0001,'Heading jump at '+d)
   assert(c.forward.distanceTo(f)<.00001)
 }
 const phases=new Set()
 for(let j=0;j<=450;j++){
   const s=trip.sample(trip.startTime+(trip.duration+6)*j/450)
   phases.add(s.phase)
   for(const view of ['cab','roof','chase','aerial']){
     const {eye,aim,fov}=system.drive(s,view,s.elapsed,j%2)
     assert(vehicle.visible)
     assert(eye.distanceTo(aim)>5&&fov>=40&&fov<85,'Bad camera')
     const inside=vehicle.worldToLocal(eye.clone())
     if(view==='cab')assert(inside.z<-.255&&inside.z>-1.2&&inside.y>1.71&&inside.y<2.12)
     if(view==='chase')assert(inside.z>6&&inside.y>3&&inside.y<4.56)
     if(view==='aerial')assert(inside.y>60&&inside.y<185&&eye.distanceTo(s.position)<224)
      if(view==='roof')assert(inside.z<-1.3&&inside.y>2.61)
   }
 }
 assert.equal(phases.size,6)
 system.drive(null)
 assert(!vehicle.visible)
 const n=384
 // Cover a complete dispatch/patrol phase interval with a different launch
 // phase at each station, then repeatedly inspect the crossover in time.
 for(let j=0;j<n;j++){
   const start=(station+.172+j+.023*j*j/n)*2*PI/(14*.00671*n)
   const path=system.trip(station,start,crew.roadPose)
   const at=start+path.duration
   maxDelay=Math.max(maxDelay,path.delay);starts++
   assert(abs(path.sample(at).distance-r.length)<1e-6)
   for(let u=-4.9;u<=15;u+=.087){
     const t=at+u,{position,forward}=path.sample(t)
     for(let i=0;i<patrol.length;i++){
       const p=crew.roadPose(t,i)
       const gap=clearance(position,forward,p,t,i)
       minClear=Math.min(minClear,gap);pairTests++
       if(p.r===r.rad)minAhead=Math.min(minAhead,gap)
       assert(gap>.22,'Overlapping vehicle envelopes at '+[station,j,i,t,gap])
     }
   }
   if(j%17===0||path.delay>8){
     const dt=.034
     let last=path.sample(start)
     for(let t=start+dt;t<at+4.8;t+=dt){
       const s=path.sample(t)
       minSpeed=Math.min(minSpeed,s.speed)
       maxAccel=Math.max(maxAccel,abs(last.speed-s.speed)/dt)
       assert(s.distance>last.distance,'Stopped or reversed')
       assert(abs((s.distance-last.distance)/dt-(last.speed+s.speed)/2)<.004,'Time warp')
       last=s
     }
   }
 }
 // Once on the outer patrol circuit, all cars sharing this lane have
 // identical angular speed. Recheck over several complete revolutions.
 for(let t=trip.startTime+trip.duration+4;t<2300;t+=.33){
   const {position,forward}=trip.sample(t)
   assert(abs(Math.hypot(position.x+870,position.z)-r.rad)<.00001)
   for(let i=0;i<patrol.length;i++){
     const p=crew.roadPose(t,i)
     const gap=clearance(position,forward,p,t,i)
     assert(gap>.22)
     minClear=Math.min(minClear,gap);pairTests++
   }
 }
 assert(maxDelay>6&&minSpeed>4.1&&minAhead>22&&maxAccel<5.5,JSON.stringify({maxDelay,minSpeed,minAhead,maxAccel,minClear}))
 totals.push({station:r.name,metres:r.length,arrival:trip.duration,delay:maxDelay,minClear,minAhead,minSpeed,maxAccel})
}
console.log({car,pairTests,starts});console.table(totals)
