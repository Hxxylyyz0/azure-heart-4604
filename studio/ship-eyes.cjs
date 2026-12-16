// Passenger eye continuity, headroom, sight lines and boarding across every route.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js')
const ct=new Proxy({createLinearGradient(){return {addColorStop(){}}},createRadialGradient(){return {addColorStop(){}}},measureText(s){return {width:s.length*20}}},{get(t,p){return t[p]??(()=>{})}})
global.document={createElement(){return {getContext(){return ct}}}}
const src=['world','ocean','pier','ferry'].map(name=>fs.readFileSync(path.join(__dirname,name+'.js'),'utf8')).join('\n')
const api=new Function(src.replace(' update.pose=(t,i)=>',' update.audit={pose,craft,mould}; update.pose=(t,i)=>')+';return {makeFerries,makeOcean,makePiers,wharves}')()
const V=T.Vector3,S=new T.Scene(),ocean=api.makeOcean(T,S,{},{}),tick=api.makeFerries(T,S,ocean)
const {craft,pose,mould}=tick.audit
const names=['deck','saloon','berth','citydeck']
const ends={deck:1,citydeck:-1},boardFrames=Array.from({length:4},()=>[0,0])
const opened=Array.from({length:4},()=>[0,0])
const signals={closed:0,changing:0,board:0}
const ray=new T.Raycaster(),cam={position:new V(),fov:58}
const minSight={},minRadius={},maxRate={},maxStep={},drift={},locals={},state=new Set()
const asText=n=>Number(n.toFixed(6))
let count=0,rays=0,glass=0,visibleSignals=0
function radius(root,eye){
 const tr=new T.Triangle(),q=new V()
 let radius=100
 root.traverseVisible(o=>{
   if(!o.isMesh)return
   const geo=o.geometry,v=geo.attributes.position,is=geo.index.array
   const p=eye.clone().applyMatrix4(o.matrixWorld.clone().invert())
   for(let i=0;i<is.length;i+=3){
     tr.a.fromBufferAttribute(v,is[i])
     tr.b.fromBufferAttribute(v,is[i+1])
     tr.c.fromBufferAttribute(v,is[i+2])
     tr.closestPointToPoint(p,q)
     if(q.distanceTo(p)<radius)radius=q.distanceTo(p)
   }
 })
 return radius
}
function shoot(root,origin,dir){
 ray.set(origin,dir)
 const solids=[]
 root.traverseVisible(o=>{if(o.isMesh)solids.push(o)})
 const hits=ray.intersectObjects(solids,false)
 rays++
 const solid=hits.find(e=>!e.object.material.transparent)
 return {wall:solid?.distance??1e4,
         pane:hits.find(e=>e.object.material.transparent)?.distance??1e4,
         ink:solid?.object.geometry.attributes.hullInk?.getX(solid.face.a)}
}
// Intersect the near rectangle (expanded by a centimetre for sub-pixel
// exposures) against every visible triangle. Very wide monitors see farther
// from the optical axis, even at the same nominal camera near distance.
let plates=0,angles=0,unobstructed=0
function capturePlane(root,q,aspect,radius,view){
 const camera=new T.PerspectiveCamera(q.fov,aspect,.16,10500)
 camera.position.copy(q.eye)
 camera.lookAt(q.aim)
 camera.updateMatrixWorld()
 const h=.16*Math.tan(q.fov*Math.PI/360),w=aspect*h
 plates++
 if(radius<=Math.hypot(w+.01,h+.01,.17)){
   const box=new T.Box3(new V(-w-.01,-h-.01,-.17),new V(w+.01,h+.01,.001))
   const tri=new T.Triangle()
   root.traverseVisible(o=>{
     if(!o.isMesh)return
     const geo=o.geometry,v=geo.attributes.position,is=geo.index.array
     const matrix=new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld)
     for(let i=0;i<is.length;i+=3){
       tri.a.fromBufferAttribute(v,is[i]).applyMatrix4(matrix)
       tri.b.fromBufferAttribute(v,is[i+1]).applyMatrix4(matrix)
       tri.c.fromBufferAttribute(v,is[i+2]).applyMatrix4(matrix)
       if(box.intersectsTriangle(tri))throw Error('near clipping '+view+' '+aspect+' '+o.name)
     }
   })
 }
 if(view==='berth'&&(aspect===16/9||aspect===9/16)){
   for(let y of [-.26,0,.26])for(let x of [-.42,-.21,.21,.42]){
     const dir=new V(x,y,.5).unproject(camera).sub(q.eye).normalize()
     const hit=shoot(root,q.eye,dir)
     angles++
     if(hit.wall>20&&hit.pane<2.)unobstructed++
   }
 }
}
for(const [i,f] of craft.entries()){
 const previous={}
 const {vessel}=f
 for(let j=0;j<=60*76;j++){
   const t=j/60,p=pose(t,i),narrow=j%2
   const shots=names.map(view=>tick.onboard(t,i,view,narrow))
   cam.position.copy(shots[0].eye);cam.fov=shots[0].fov
   tick(t,0,cam)
   f.bay.updateMatrixWorld(true)
   assert(vessel.children[0].visible&&vessel.children[2].visible&&!vessel.children[1].visible)
   const lights=vessel.children[0].material.userData.dockLights
   for(const [k,arm] of vessel.children[2].children.slice(-2).entries()){
     const [ramp,rail,left,right]=arm.children
     const endSign=new V(1,0,0).transformDirection(right.matrixWorld)
     const onRail=endSign.x*lights.x+endSign.z*lights.y>0
     assert.equal(onRail,k===0)
     const lamp=onRail?lights.z:lights.w
     assert.equal(lamp===1,right.position.z===.827&&left.position.z===-.827&&rail.position.x===1.156)
     if(right.position.z>0)assert(lamp>.48)
     if(Math.abs(ramp.rotation.z-Math.PI/2)<.00001)assert.equal(lamp,0)
     assert(lamp===0||p.dir===(k===0?1:-1))
     signals[lamp===1?'board':lamp>0?'changing':'closed']++
   }
   const inverse=vessel.matrixWorld.clone().invert()
   for(const [c,view] of names.entries()){
     count++
     const shot=shots[c]
     const local=shot.eye.clone().applyMatrix4(inverse)
     const dir=shot.aim.clone().sub(shot.eye).normalize()
     if(!locals[view])locals[view]=local
     drift[view]=Math.max(drift[view]||0,local.distanceTo(locals[view]))
     assert(shot.drive===p.sp&&p.sp>=0&&p.sp<=1)
     assert(shot.state===shots[0].state&&typeof shot.state==='string')
     assert(shot.fov>=50&&shot.fov<=86)
     state.add(shot.state)
     if(j){
       const old=previous[view]
       maxStep[view]=Math.max(maxStep[view]||0,old.eye.distanceTo(shot.eye)*60)
       maxRate[view]=Math.max(maxRate[view]||0,old.dir.angleTo(dir)*60*180/Math.PI)
     }
     previous[view]={eye:shot.eye,dir}
     // Same geometry is shared by all four routes. At a stop also inspect
     // the folded plate, open doors, and moving boarding equipment.
     if(i===0&&(j%900===0||[78,257,344,395,2018,2073,2175,2269,2342,2406].includes(j))){
       const r=radius(vessel,shot.eye)
       minRadius[view]=Math.min(minRadius[view]??1e3,r)
       for(const aspect of [9/19.5,9/16,4/3,16/9,21/9,32/9]){
         const fit=Math.min(1,Math.max(0,(1.38-aspect)/.89))
         capturePlane(vessel,tick.onboard(t,i,view,fit),aspect,r,view)
       }
     }
     if(i===0&&j%18===0){
       const h=shoot(vessel,shot.eye,dir)
       minSight[view]=Math.min(minSight[view]??1e4,h.wall)
       if(view==='berth'){
         assert(h.pane<.99&&h.pane>.41,JSON.stringify(h))
         assert(h.wall>42,'seat sightline '+JSON.stringify(h))
         glass++
       }
       if(view==='saloon')assert(h.wall>9.65,'aisle sightline '+JSON.stringify(h))
     }
     // The two decks use opposite clocks. Trace the centre ray through the
     // active doorway and project the actual sill and lintel while it opens.
     if(ends[view]===p.dir&&p.elapsed>2.207&&p.elapsed<6.872&&j%12===0){
       const k=p.dir>0?0:1,arm=vessel.children[2].children.slice(-2)[k]
       const [ramp,guard,left,right]=arm.children
       assert(Math.abs(ramp.rotation.z)<.12&&guard.position.x>1.155)
       assert(right.position.z>0&&left.position.z<0)
       assert(k?shot.state.startsWith('内城码头 · '):shot.state.includes('站 · '),shot.state)
       // Require the exposed trim of the fixed light and one moving light
       // to stay visible, not just the uniform driving the paint.
       const lamps=[
         [14,new V(5.633,3.456,1.973).applyMatrix4(arm.matrixWorld)],
         [15,new V(5.523,3.594,.405).applyMatrix4(right.matrixWorld)]
       ]
       for(const [id,point] of lamps){
         const hit=shoot(vessel,shot.eye,point.clone().sub(shot.eye).normalize())
         assert.equal(hit.ink,id,'gate lamp occluded on '+view+' line '+(i+1))
         visibleSignals++
       }
       for(let aspect of [9/19.5,16/9]){
         const v=tick.onboard(t,i,view,aspect<1?1:0)
         const vfit=new T.PerspectiveCamera(v.fov,aspect,.035,10500)
         vfit.position.copy(v.eye);vfit.lookAt(v.aim);vfit.updateMatrixWorld()
         for(const [,point] of lamps){
           const pos=point.clone().project(vfit)
           assert(Math.max(Math.abs(pos.x),Math.abs(pos.y),Math.abs(pos.z))<1,'gate lamp out of frame '+view)
         }
         for(let h of [1.78,3.59]){
           const corner=new V(5.523,h,0).applyMatrix4(arm.matrixWorld).project(vfit)
           assert(Math.max(Math.abs(corner.x),Math.abs(corner.y),Math.abs(corner.z))<1,`${view} missed open door on line ${i+1}`)
         }
       }
       boardFrames[i][k]++
       if(p.elapsed>3.01&&p.elapsed<6.017){
         const h=shoot(vessel,shot.eye,dir)
         assert(h.wall>2.44,'open doors '+view+' '+JSON.stringify(h))
         assert(right.position.z>.826&&left.position.z<-.826)
         opened[i][k]++
       }
     }
     if(j===360||j===1289||j===3840){
       const repeat=tick.onboard(t,i,view,narrow)
       assert(shot.eye.equals(repeat.eye)&&shot.aim.equals(repeat.aim),'exposure pose changed')
     }
   }
 }
}
console.log('Seat passages',count,'rays',rays,'window rays',glass,'unique states',state.size)
for(let v of names){
  console.log(v,'min eye radius',asText(minRadius[v]),'centre ray',minSight[v]>=1e4?'clear':asText(minSight[v]),
    'local drift',drift[v].toExponential(2),'max m/s',asText(maxStep[v]),'max deg/s',asText(maxRate[v]))
}
for(let v of names){
 assert(minRadius[v]>.29)
 assert(minSight[v]>1.47)
 assert(maxRate[v]<27)
 assert(maxStep[v]<8.4)
 assert(drift[v]<.000001)
}
console.log('near planes',plates,'clear off-axis window samples',unobstructed,'/',angles)
assert.equal(unobstructed,angles)
assert(boardFrames.flat().every(n=>n>=22)&&opened.flat().every(n=>n>=14))
console.log('Both landing clocks, rail/city pairs',boardFrames,'open-centre rays',opened)
assert(signals.board>1200&&signals.changing>1700)
console.log('Gate lamp/geometry matches',signals,'visible lamp faces',visibleSignals)
console.log('PASS continuous onboard views')
