// 4604 蔚蓝之心 · 近景与远景客室几何核验
// 在项目目录运行 node studio/coach-distance.cjs 即可。
// 仅用本地 Three.js 和 Node 内置模块，验证模型、座号、灯位和动画参数。
// 不会启动浏览器。画面和光照效果需在 WebGL 实际渲染时另行检查。
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const T=require('./three.min.js'),noop=()=>{},grad={addColorStop:noop}
const context=new Proxy({createLinearGradient:()=>grad,createRadialGradient:()=>grad},
 {get(o,k){return o[k]??noop}})
const fake={createElement(){return {getContext:()=>context}},getElementById(){return {addEventListener:noop}}}
const code=['coach','train'].map(n=>fs.readFileSync(path.join(__dirname,n+'.js'),'utf8')).join('\n')
const train=new Function('T','document',code+'\nreturn makeTrain(T)')(T,fake)
assert.equal(train.cars.length,4)
const roomName='蔚蓝之心 · 绣签与车号',proxyName='蔚蓝之心 · 对侧座椅与吊灯'
const v=()=>new T.Vector3(),normal=v()
const camera=new T.PerspectiveCamera(55,1,.025,220),scene=new T.Scene()
scene.userData.skyCycle={light:new T.Vector3(1,2,3).normalize()}
scene.userData.weather={rain:{value:0}}
for(const [i,c] of train.cars.entries()){
 scene.add(c)
 c.position.set(0,0,train.pitch*i)
}
let corners=0,rays=0,shoulders=0,swingChecks=0,maxError=0,allFaces=0,detailed=0
scene.updateMatrixWorld(true)
function count(o){
 let n=0
 o.traverse(c=>{if(c.isMesh)n+=(c.geometry.index?.count||c.geometry.getAttribute('position').count)/3})
 return n
}
for(const [i,c] of train.cars.entries()){
 const room=train.coach.rooms[i],proxy=c.getObjectByName(proxyName)
 const fine=room.getObjectByName(roomName)
 const card=proxy.children.find(child=>child.material.userData.railInterior&&child.geometry.getAttribute('uv').array.some((v,k)=>k%2===0&&v>0))
 assert.ok(card,`Missing exterior seats on car ${i+1}`)
 const mat=card.material,g=card.geometry,p=g.getAttribute('position'),norm=g.getAttribute('normal'),uv=g.getAttribute('uv')
 const u=fine.geometry.getAttribute('uv'),fineP=fine.geometry.getAttribute('position')
 assert.equal(mat.uniforms.thread.value,fine.material.uniforms.thread.value)
 assert.equal(mat.uniforms.dusk,fine.material.uniforms.dusk)
 assert.equal(mat.uniforms.night,fine.material.uniforms.night)
 assert.equal(mat.uniforms.sun,fine.material.uniforms.sun)
 const ids=new Set()
 for(let j=0;j<p.count;j++){
   if(uv.getX(j)<=0)continue
   // Each atlas cell corresponds to one 12 by 7 vertex patch on the
   // full cover. The exterior model retains eight of its contour points.
   const px=uv.getX(j)*2048,py=(1-uv.getY(j))*1024
   const id=(Math.floor(py/128)*8+Math.floor(px/256)),ray=v().fromBufferAttribute(p,j)
   let best=100
   for(let k=id*84;k<(id+1)*84;k++)
     if(Math.abs(uv.getX(j)-u.getX(k))<.0001&&Math.abs(uv.getY(j)-u.getY(k))<.0001)
       best=Math.min(best,v().fromBufferAttribute(fineP,k).distanceTo(ray))
   maxError=Math.max(best,maxError)
   assert.ok(best<1e-6,JSON.stringify({i,id,best,px,py}))
   ids.add(id);corners++
 }
 for(let j=0;j<g.index.count;j+=3){
   const ia=g.index.getX(j),ib=g.index.getX(j+1),ic=g.index.getX(j+2)
   const a=v().fromBufferAttribute(p,ia),b=v().fromBufferAttribute(p,ib),c=v().fromBufferAttribute(p,ic)
   const face=b.sub(a).cross(c.sub(a)).normalize()
   assert.ok(Number.isFinite(face.y))
   if(uv.getX(ia)>0)assert.ok(normal.fromBufferAttribute(norm,ia).dot(face)>.64)
 }
 assert.equal(ids.size,i?56:48)
 // From the aperture nearest the seat, each visible linen resolves the
 // same number as the walkable carriage despite the triangle reduction.
 for(const id of ids){
    const a=id*84+3*7+3
    const aim=v().fromBufferAttribute(fineP,a).add(v().fromBufferAttribute(fineP,a+1)).add(v().fromBufferAttribute(fineP,a+7)).divideScalar(3)
    const s=Math.sign(aim.x),z=train.coach.bays[Math.floor(id/8)+(i?0:1)]
    const eye=new T.Vector3(1.534*s,2.655,z)
    c.localToWorld(aim);c.localToWorld(eye)
    const cast=new T.Raycaster(eye,aim.sub(eye).normalize())
    const first=cast.intersectObject(card,false)[0]
    const key=hit=>Math.floor(hit.uv.x*8)+8*Math.floor((1-hit.uv.y)*8)
    assert.ok(first&&key(first)===id,JSON.stringify({i,id,tag:first&&key(first),uv:first?.uv,point:first?.point}))
    const actual=cast.intersectObject(fine,false)[0]
    assert.ok(actual&&key(actual)===id,JSON.stringify({i,id,tag:actual&&key(actual),point:actual?.point}))
    rays++
    // The top of the timber rail must sit under the cloth. At high
    // viewpoints either side of the shoulder used to flicker over it.
    for(const depth of [.612,.634,.652]){
      const x=fineP.getX(a),zSeat=z+(id%8<4?-depth:depth)
      const origin=c.localToWorld(new T.Vector3(x,2.43,zSeat))
      const top=new T.Raycaster(origin,new T.Vector3(0,-1,0)).intersectObject(card,false)[0]
      assert.ok(top&&key(top)===id,JSON.stringify({i,id,depth,key:top&&key(top),p:top?.point}))
      shoulders++
    }
 }
 allFaces+=count(proxy);detailed+=count(room)
 for(const dist of [15.49,15.5,15.51,25,50]){
   camera.position.copy(c.position);camera.position.x+=dist
   for(const h of [0,.78,1]){
      scene.userData.weather.rain.value=h
      train.update(17,h,h*.84,camera)
      assert.equal(room.visible,dist<15.5)
      assert.equal(proxy.visible,dist>=15.5)
      assert.equal(mat.uniforms.dusk.value,h)
      assert.equal(mat.uniforms.night.value,h*.84)
      assert.equal(mat.uniforms.rain.value,h)
   }
 }
 assert.equal(proxy.children.length,2)
 const held=proxy.children.find(child=>child!==card).geometry
 const bulbs=held.getAttribute('position')
 const tags=held.getAttribute('uv')
 const lamps=train.coach.fixtureZ.filter(z=>i||z>train.coach.bulkhead)
 const groups=room.children.filter(q=>q.isGroup&&q.position.y===3.316)
 assert.equal(groups.length,6)
 camera.position.copy(c.position);camera.position.x+=15.49
 const indices=new Set()
 for(let j=0;j<tags.count;j++)if(tags.getX(j)<0)indices.add(-1-tags.getX(j))
 assert.equal(indices.size,6)
 for(const time of [0,.628,4.73,17.21,121.5]){
   train.update(time,.897,.72,camera)
   for(const [k,group] of groups.entries()){
     const j=k+train.coach.phaseOffset[i]
     assert.ok(indices.has(j))
     const swing=.048*Math.sin(time*2.19+j*.39)+.023*Math.cos(time*3.39+j*.1)+.013*Math.sin(time*2.73+j*.23)
     assert.ok(Math.abs(group.rotation.z-swing)<.00001)
     swingChecks++
   }
 }
 const present=new Set()
 for(let j=0;j<bulbs.count;j++){
   if(tags.getY(j)>=0)continue
   const lamp=lamps.find(z=>Math.abs(bulbs.getZ(j)-z)<.169)
   assert.ok(lamp!==undefined);present.add(lamp)
 }
 assert.equal(present.size,lamps.length)
 assert.ok(train.coach.service[i].some(([k])=>k==='cup'))
 for(const [kind,x,z] of train.coach.service[i]){
   assert.ok(Math.abs(x)<1.36&&Math.abs(x)>.44)
   assert.ok(train.coach.bays.some(b=>Math.abs(z-b)<.2))
   let lower=Infinity,upper=0
   for(let j=0;j<bulbs.count;j++)if(Math.hypot(bulbs.getZ(j)-z,bulbs.getX(j)-x)<.139){
     const y=bulbs.getY(j)
     lower=Math.min(lower,y);upper=Math.max(upper,y)
   }
   assert.ok(lower>=2.00399&&lower<2.005&&upper<2.099,JSON.stringify({i,kind,x,z,lower,upper}))
 }
}
// When boarding begins, the opened door must reveal the fully fitted
// room even if the camera is beyond the usual changeover distance.
camera.position.set(50,0,0)
for(const slide of [0,.17,.8,1,0]){
  train.boarding(slide)
  train.update(9,.7,.2,camera)
  for(const c of train.cars){
    assert.equal(c.getObjectByName(proxyName).visible,slide===0)
  }
  for(const room of train.coach.rooms)assert.equal(room.visible,slide>0)
}
assert.equal(corners,216*8)
assert.equal(rays,216)
assert.equal(shoulders,216*3)
assert.equal(swingChecks,4*6*5)
console.log({seats:corners/8,corners,rays,shoulders,swingChecks,maxError,allFaces,detailed,proxyRatio:allFaces/detailed})
