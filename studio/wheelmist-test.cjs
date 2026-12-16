// Contact and direction test. Uses live road and bus timetables without a GPU.
process.chdir(__dirname)
const fs=require('node:fs'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js')
const grad={addColorStop(){}}
global.document={createElement(){return {getContext(){return new Proxy({
  createLinearGradient(){return grad},createRadialGradient(){return grad},measureText(s){return {width:s.length*20}}
},{get(o,k){return o[k]??(()=>{})}})}}}}
const src=k=>fs.readFileSync(k+'.js','utf8')
const body=['world','ferry','network','scree','rim','chassis','islands','seaway','baybus','crossings'].map(src).join('\n')
const {makeNetwork,marineStudio,makeCrossings,makeIslands}=new Function(body+';return {makeNetwork,marineStudio,makeCrossings,makeIslands}')()
const scene=new T.Scene(),kit=marineStudio(T,scene),net=makeNetwork(T,scene)
const weather=scene.userData.weather={rain:{value:1},wet:{value:1}}
scene.userData.skyCycle={night:.2,warmth:.5}
const islands=makeIslands(T,scene,kit)
const bridges=makeCrossings(T,scene,kit,net),voyage={trip:null}
const motors=new Function('districtSkins','bridges','voyage',src('motors')+';return nearRoadVehicles')(
  new Map([[scene,{attach(){}}]]),bridges,voyage)(T,scene,kit,net)
const cloud=scene.getObjectByName('雨幕 · 车轮飞水'),tyre=cloud.geometry.attributes.tyre
const m=new T.Matrix4(),p=new T.Vector3(),u=new T.Vector3(),back=new T.Vector3(),Q=new T.Vector3()
const cam={position:new T.Vector3()}
let maxTilt=0,maxOffset=0,maxSpeed=0,contact=0,sleep=0,patrol=0,peak=0,spans=0,cars=0,vans=0
assert.equal(cloud.geometry.index.count,216*6);assert.equal(cloud.material.depthWrite,false)
assert.equal(cloud.material.depthTest,true);assert.equal(cloud.layers.mask,2)
const bytes=Object.values(cloud.geometry.attributes).reduce((a,v)=>a+v.array.byteLength,cloud.instanceMatrix.array.byteLength+cloud.geometry.index.array.byteLength)
function check(i,pos,dir,v){
  cloud.getMatrixAt(i,m)
  p.setFromMatrixPosition(m)
  const distance=p.distanceTo(pos)
  assert(distance<.00032,'wheel offset '+distance+' m')
  maxOffset=Math.max(distance,maxOffset)
  back.setFromMatrixColumn(m,2)
  const tilt=back.angleTo(dir.clone().negate())
  maxTilt=Math.max(maxTilt,tilt)
  assert(tilt<.55,'wrong way, angle '+tilt)
  assert(Math.abs(v-Math.abs(tyre.getX(i)))<.0001,'wrong speed')
  maxSpeed=Math.max(v,maxSpeed)
  assert(Math.abs(m.determinant()-1)<.0001,'frame')
  contact++
}
function pose(t){
  net(t,.4,cam,14)
  motors(t,cam)
  peak=Math.max(peak,cloud.count)
  assert.equal(cloud.count>0,cloud.visible)
  assert.equal(cloud.material.uniforms.clock.value,t)
  assert.ok(cloud.count<tyre.count)
  for(let i=0;i<cloud.count;i++){
    assert.ok(Math.abs(tyre.getX(i))>1.1,'stationary tyre')
    assert.ok(tyre.getW(i)>=0&&tyre.getW(i)<1)
  }
}
for(const kind of [0,1,2,3,4,5]){
  const step=net.flow.filter(k=>k.kind===kind)
  for(let n=0;n<32;n++){
    const run=step[(49*n+kind*7)%step.length],t=13.806*n
    const a=run.a+t*run.v
    net.follow(a,run,cam.position)
    const forward=net.follow(a+run.j*.0008,run,Q).sub(cam.position).normalize().clone()
    cam.position.y+=.43
    pose(t)
    const near=scene.getObjectByName('车轮 · 近景')
    let found=0
    for(let i=0;i<cloud.count;i++){
      if(Math.abs(tyre.getW(i)-(((net.flow.indexOf(run)+1201)*53+54*Math.sign(tyre.getX(i))+(tyre.getY(i)>0?17:0))%131)/131)>.00001)continue
      cloud.getMatrixAt(i,m);p.setFromMatrixPosition(m)
      if(p.distanceTo(cam.position)>4.61)continue
      if(Math.abs(tyre.getZ(i)-[.335,.335,.335,.335,.361,.415][kind])>.00001)continue
      const above=new T.Vector3().setFromMatrixColumn(m,1)
      let minimum=Infinity
      for(let j=0;j<near.count;j++){
        near.getMatrixAt(j,m);u.setFromMatrixPosition(m)
        u.addScaledVector(above,-tyre.getZ(i))
        if(u.distanceTo(p)<minimum){minimum=u.distanceTo(p);Q.copy(u)}
      }
      check(i,Q,forward.clone(),Math.abs(run.v)*run.r)
      found++;cars++
    }
    assert.equal(found,4,'car contacts '+kind+','+n)
  }
}
const {fleet,odometer}=bridges.shuttles
for(const bus of fleet){
  const {a,near,sample,clock}=bus
  clock(850)
  const stops=bus.events.filter(k=>k.wait>3.3).map(k=>(k.at+k.end)*.5)
  for(const t of [...Array.from({length:101},(_,i)=>i*1.42),...stops]){
    const {p:pos,dir}=sample(t)
    cam.position.copy(kit.polar(a,pos.x,pos.y,pos.z))
    cam.position.y+=1.62
    bridges.update(t,cam);bus.root.updateWorldMatrix(true,true)
    const v=(odometer(clock(t+.078))-odometer(clock(t-.078)))/.156
    const forward=dir.clone().applyAxisAngle(new T.Vector3(0,1,0),a)
    pose(t)
    const ids=[]
    for(let i=0;i<cloud.count;i++)if(Math.abs(tyre.getZ(i)-.432)<.00001)ids.push(i)
    assert.equal(ids.length,v>1.1?4:0)
    if(!ids.length)sleep++
    ids.forEach((index,j)=>{
      const wheel=near.wheels[j]
      assert.equal(Math.sign(tyre.getX(index)),Math.sign(wheel.position.z))
      check(index,u.set(0,-.432,0).applyMatrix4(wheel.matrixWorld),forward,v)
      spans++
    })
  }
  bus.root.visible=false
}
for(const t of [0,19.348,59.71,258.1,971])for(let i=0;i<56;i++){
  const {a,r,d}=islands.crew.roadPose(t,i)
  cam.position.copy(kit.polar(a,r,7.8,0))
  islands.update(t,cam)
  const car=islands.crew.cars[i]
  car.updateWorldMatrix(true,true)
  pose(t)
  const heading=new T.Vector3(-Math.sin(a)*d,0,-Math.cos(a)*d)
  const hubs=car.getObjectByName('近景饰件').children.filter(k=>k.name==='滚动车轮')
  assert.equal(hubs.length,i%3===1?3:2)
  const v=Math.hypot(car.position.x,car.position.z)*Math.abs(islands.crew.roadPose(t+1,i).a-a)
  let found=0
  for(let j=0;j<cloud.count;j++){
    if(Math.abs(tyre.getZ(j)-.463)>.00001)continue
    cloud.getMatrixAt(j,m);p.setFromMatrixPosition(m)
    if(p.distanceTo(cam.position)>4.1)continue
    const h=hubs[found%hubs.length]
    const axis=new T.Vector3(Math.sign(tyre.getX(j))*1.064,-.463,h.position.z)
    axis.y+=h.position.y
    check(j,axis.applyMatrix4(car.matrixWorld),heading,v);patrol++;found++
  }
  assert.equal(found,hubs.length*2)
}
islands.crew.cars.forEach(c=>{c.visible=false})
const {vehicle,drive,trip}=bridges.response
voyage.trip={kind:'response'}
for(let f=0;f<4;f++){
  const route=trip(f,0),tyres=vehicle.children.filter(x=>/^海岬 · [前后]桥/.test(x.name))
  assert.equal(tyres.length,4)
  for(let i=0;i<=125;i++){
    const t=route.duration*i/120,st=route.sample(t)
    voyage.trip.drive=st.speed/17
    drive(st,'chase',t);vehicle.updateWorldMatrix(true,true)
    cam.position.copy(st.position);cam.position.y+=1.53
    pose(t)
    const ids=[]
    for(let j=0;j<cloud.count;j++)if(Math.abs(tyre.getZ(j)-.467)<.00001)ids.push(j)
    assert.equal(ids.length,4)
    ids.forEach((index,j)=>{
      const wheel=tyres[j]
      assert.equal(Math.sign(tyre.getX(index)),Math.sign(wheel.position.x))
      check(index,u.set(0,-.467,0).applyMatrix4(wheel.matrixWorld),st.forward,st.speed)
      vans++
    })
  }
}
function snapshot(){
  return [cloud.count,...cloud.instanceMatrix.array.subarray(0,16*cloud.count),...tyre.array.subarray(0,4*cloud.count)]
}
pose(36);const before=snapshot()
pose(36);assert.deepEqual(snapshot(),before)
weather.rain.value=0
pose(36);assert.equal(cloud.count,0)
weather.rain.value=.42;weather.wet.value=.84
pose(36);assert.equal(cloud.material.uniforms.density.value,.42*.84)
weather.rain.value=weather.wet.value=1
pose(36);assert.deepEqual(snapshot(),before)
cam.position.y=89;pose(36);assert.equal(cloud.count,0)
// Sample the deterministic particle launch set. With peak road speed,
// the useful spray must stay near a contact, well below the glass.
const drift=cloud.geometry.attributes.drift
let traces=0,maxY=0,maxRun=0,maxWidth=0
for(const aft of [0,1])for(let id=0;id<drift.count;id+=4){
 const [x,y,z,w]=[drift.getX(id),drift.getY(id),drift.getZ(id),drift.getW(id)]
 assert([x,y,z,w].every(v=>v>=0&&v<1))
 const rise=(.42+1.57*y)*(aft?1:.68)
 const period=rise*2/9.81
 const puff=cloud.geometry.attributes.position.getZ(id)
 for(const pulse of [0,1])for(let k=0;k<=96;k++){
   const age=period*k/96
   const lift=.018+age*(rise+puff*(.026+.338*w)-4.905*age)
   const offset=Math.abs(.467*(.516*pulse-.19)+age*((puff?-1.64:-.58)+(puff?3.72:2.55)*z+.36*pulse))
   const run=.467*.29+age*(.54+.49*w)*20
   assert(lift>.01799&&lift<.319)
   assert(offset>=.0&&offset<1.15)
   assert(run>0&&run<8.81)
   maxY=Math.max(maxY,lift);maxRun=Math.max(maxRun,run);maxWidth=Math.max(maxWidth,offset)
   traces++
 }
}
console.log({traces,maxY,maxRun,maxWidth})
console.log({cars,spans,vans,patrol,sleep,contact,maxTilt,maxOffset,maxSpeed,peak,bytes})
assert(sleep>0&&cars>500&&spans>1500&&vans>1500)
