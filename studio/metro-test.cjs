// Geometry and motion tests for both directions of the six-car high-speed loop.
const T=global.THREE=require('./three.min.js'),fs=require('node:fs'),assert=require('node:assert/strict')
process.chdir(__dirname)
const gradient={addColorStop(){}}
global.document={createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return gradient},createRadialGradient(){return gradient}},{get(t,p){return t[p]??(()=>{})}})
}}}}

const makeCity=new Function(fs.readFileSync('world.js','utf8')+fs.readFileSync('city.js','utf8')+';return makeCity')()
const scene=new T.Scene(),city=makeCity(T,scene),m=city.metro
const core=scene.children[0],sets=scene.getObjectByName('青穹环线 · 双向高铁').children
const up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0)
const details=core.children.filter(i=>i.name.startsWith('青穹座舱 · '))
const unique=new Set(),stationMesh=[]
assert.equal(m.cars,6)
assert.equal(sets.length,6)
assert.equal(details.length,2)
const count={seats:0,sitRays:0,doors:0,platforms:0,doorRays:0,aisle:0,thresholds:0,geometry:0}
function ray(P,D,max,targets){
  return new T.Raycaster(P,D,0,max).intersectObjects(targets,true)[0]
}
function stage(t,i,pose){
  city.update(t,.6,.3,{position:pose.eye})
  scene.updateMatrixWorld(true)
  const detail=scene.getObjectByName('青穹座舱 · '+pose.side)
  assert.ok(detail&&detail.visible)
  assert.ok(Math.abs(detail.rotation.y-pose.rot)<1e-8)
  assert.ok(Math.abs(sets[i].rotation.y-pose.rot)<1e-8)
  return [sets[i],detail]
}
// Only the actual platform triangles are used, including near-LOD markers.
function addStation(mesh){
  const g=mesh.geometry,p=g.attributes.position,ii=g.index.array,out=[]
  for(let i=0;i<ii.length;i+=3){
    const j=ii[i],k=ii[i+1],l=ii[i+2]
    if(Math.max(p.getY(j),p.getY(k),p.getY(l))<20.74||Math.min(p.getY(j),p.getY(k),p.getY(l))>22.63)continue
    const r=Math.hypot(p.getX(j),p.getZ(j))
    if(r<206||r>233)continue
    out.push(j,k,l)
  }
  if(!out.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',p)
  geo.setIndex(out)
  const proxy=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}))
  proxy.matrixAutoUpdate=false
  proxy.matrix.copy(mesh.matrixWorld)
  proxy.updateMatrixWorld(true)
  stationMesh.push(proxy)
}
scene.updateMatrixWorld(true)
core.traverse(o=>{if(o.isMesh&&/^(中枢区 · |C0\d · 站台器物)/.test(o.name))addStation(o)})
assert.ok(stationMesh.length)
for(let i=0;i<6;i++){
 const t=9.97+i*.5,targets=stage(t,i,m.view(t,i))
 for(let car=0;car<6;car++){
   const seats=m.seats(car)
   assert.equal(seats.length,16)
   assert.equal(m.car(m.center(car)),car)
   assert.equal((new Set(seats.map(k=>k.id))).size,16)
   for(let seat of seats){
     const v=m.sit(t,i,car,seat.id),hit=m.hit(t,i,car,seat.id)
     assert.equal(v.car,car);assert.equal(v.seat,seat.id)
     assert.equal(m.car(v.s),car)
     assert.equal(seat.id,String(seat.row).padStart(2,'0')+seat.side)
     assert.ok(Math.abs(v.forward.clone().cross(up).dot(v.right)-1)<1e-8)
     assert.ok(Math.abs(hit.forward.clone().cross(up).dot(hit.right)-1)<1e-8)
     assert.ok(Math.abs(v.eye.distanceTo(hit.center)-.75929)<.004)
     assert.ok(v.aim.clone().sub(v.eye).normalize().dot(hit.forward)>.99)
     assert.ok(hit.w>.49&&hit.d>.47&&hit.h>.13)
     unique.add(v.eye.toArray().map(p=>p.toFixed(4)).join(','))
     const p=ray(v.eye,down,.86,targets)
     assert.ok(p&&Math.abs(p.point.y-21.304)<.004,'seat pad '+[i,car,v.seat,p?.point.y])
     const toWindow=v.aim.clone().sub(v.eye).normalize()
     const h=ray(v.eye,toWindow,2.24,targets)
     assert.ok(h&&h.distance>2.03&&h.object.name.endsWith(' · 8'),'window blocked '+[i,car,v.seat,h?.object.name,h?.distance])
     const outside=hit.center.clone().addScaledVector(hit.forward,.77).addScaledVector(up,1.123)
     const picked=ray(outside,hit.center.clone().sub(outside).normalize(),1.8,targets)
     assert.ok(picked&&Math.abs(picked.point.y-21.304)<.012,'seat surface unreachable '+[i,car,v.seat,picked?.point.y])
     const back=hit.back.center.clone().addScaledVector(hit.forward,.1)
     const pad=ray(back,hit.forward.clone().negate(),.12,targets[1].children.filter(o=>o.name.endsWith(" · 0")))
     assert.ok(pad&&Math.abs(pad.distance-(.1-hit.back.d/2))<.002)
     count.seats++
     count.sitRays+=4
   }
 }
}
assert.equal(unique.size,576)
// Walk the full length at both movement limits. Include the exact seams.
for(const i of [0,3]){
 const t=6.32,targets=stage(t,i,m.view(t,i))
 const probes=[]
 let pos=m.walk(-60,0)
 while(true){
   probes.push(pos.s)
   const next=m.walk(pos.s,0,.249)
   if(next.s===pos.s)break
   pos=next
 }
 for(let j=0;j<5;j++){
   for(const d of [0,-.25,.25,-.435,.435])probes.push(m.center(j)-m.pitch/2+d)
   count.thresholds++
 }
 probes.sort((a,b)=>a-b)
 for(const dx of [-1,0,1]){
   let last=null
   for(const s of probes){
     const v=m.view(t,i,s,dx)
     const ground=ray(v.eye,down,1.69,targets)
     assert.ok(ground&&Math.abs(ground.point.y-20.813)<.029,'aisle '+[i,s,v.x,ground?.point.y])
     assert.ok(!ray(v.eye,up,.191,targets),'ceiling obstruction '+[i,s,v.x])
     if(last){
       assert.ok(Math.abs(last.car-v.car)<=1)
       assert.ok(last.eye.distanceTo(v.eye)<.568)
     }
     last=v
     count.aisle++
   }
 }
}
// Check every boarding point on every platform, in both directions.
for(let i=0;i<6;i++){
  for(let k=0;k<6;k++){
    const t=k*26+3-2.61-(i>=3?12.33:0)
    const v=m.door(t,i,2,0),props=stage(t,i,v)
    assert.equal(v.open,1)
    const targets=props.concat(stationMesh)
    for(let car=0;car<6;car++){
      const a=m.door(t,i,car,0),b=m.door(t,i,car,1)
      const p=m.platform(a.station,i,car)
      assert.ok(p.eye.distanceTo(a.eye)<1e-6)
      assert.ok(m.view(t,i,m.center(car),0).eye.distanceTo(b.eye)<1e-6)
      assert.ok(a.eye.distanceTo(b.eye)>3.42)
      for(const sign of [-1,0,1]){
        const from=a.eye.clone().addScaledVector(a.forward,.454*sign)
        const to=b.eye.clone().addScaledVector(b.forward,.454*sign)
        const under=ray(from,down,1.69,stationMesh)
        assert.ok(under&&Math.abs(under.point.y-20.78)<.062,'platform '+[i,k,car,sign,under?.point.y])
        for(const y of [20.955,21.977,22.53]){
          const o=from.clone();o.y=y
          const block=ray(o,a.right,from.distanceTo(to),targets)
          assert.ok(!block,'obstructed threshold '+[i,k,car,sign,y,block?.object.name,block?.distance])
          count.doorRays++
        }
      }
      count.doors++
    }
    count.platforms++
  }
}
city.update(0,.0,.0,{position:new T.Vector3(-870,22,0)})
assert.ok(details.every(o=>!o.visible))
core.traverse(o=>{
 if(!o.isMesh)return
 const mesh=o.geometry
 count.geometry+=mesh.index.count/3*(o.isInstancedMesh?o.count:1)
})
assert.ok(count.geometry<=890118)
console.log(count)
