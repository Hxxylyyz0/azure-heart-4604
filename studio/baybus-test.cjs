// From the project directory run node studio/baybus-test.cjs.
// Test the moving frame against the actual chord of the deck. The wheel
// envelope is checked at a higher sample rate than the display speed.
const assert=require('node:assert/strict'),fs=require('node:fs')
const T=global.THREE=require('./three.min.js')
process.chdir(__dirname)
global.document={createElement(){return {getContext(){return new Proxy({},{get(){return ()=>{}}})}}}}
const body=['world','ferry','network','seaway','baybus','crossings'].map(q=>fs.readFileSync(q+'.js','utf8')).join('\n')
const {makeNetwork,marineStudio,makeCrossings}=new Function(body+';return {makeNetwork,marineStudio,makeCrossings}')()
const scene=new T.Scene(),kit=marineStudio(T,scene),net=makeNetwork(T,scene),roads=makeCrossings(T,scene,kit,net)
const fleet=roads.shuttles.fleet,TAU=2*Math.PI,c=Math.cos,s=Math.sin,ab=Math.abs,xy=new T.Vector3()

const probe=new T.Raycaster(),q=new T.Vector3(),camera={position:new T.Vector3()}
const mode=['front','side','saloon','road'],shared=new Set()
let meterRays=0,rays=0,runs=0,wheels=0,worst=0,views=0,high=0,points=0,first=null,zero=0
const steer=[Infinity,-Infinity]
for(const [i,{root,a,sample,near}] of fleet.entries()){
  assert.equal(near.wheels.length,4)
  root.position.set(0,0,0);root.rotation.set(0,0,0);root.updateMatrix()
  near.high.updateWorldMatrix(true,true)
  const local=new T.Box3(),origin=new T.Vector3(),inverse=near.high.matrixWorld.clone().invert()
  near.high.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,m=inverse.clone().multiply(o.matrixWorld)
    if(!shared.has(g)){
      shared.add(g)
      for(const name in g.attributes)for(const v of g.attributes[name].array)assert.ok(Number.isFinite(v),o.name)
      for(let k=0;k<n.count;k++)assert.ok(q.fromBufferAttribute(n,k).lengthSq()>.9,o.name)
      const indices=g.index?.array
      if(indices){
        const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
        for(let j=0;j<indices.length;j+=3){
          a.fromBufferAttribute(p,indices[j]);b.fromBufferAttribute(p,indices[j+1]);c.fromBufferAttribute(p,indices[j+2])
          if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-17)zero++
        }
      }
    }
    for(let k=0;k<p.count;k++){
      local.expandByPoint(q.fromBufferAttribute(p,k).applyMatrix4(m));points++
    }
  })
  const extent=local.min.clone().negate().max(local.max)
  if(!i)console.log('Model extent',extent.toArray(),'Degenerate triangles',zero)
  assert.ok(extent.x<=3.422&&extent.z<=1.373&&extent.y<=3.04,'traffic envelope '+extent.toArray())
  let prior=0,lap=0,max=0
  const road=roads.links[i].g.getObjectByName('行车桥面'),pos=road.geometry.getAttribute('position')
  const deck=[]
  for(let k=0;k<pos.count;k+=4){
    const n=road.geometry.attributes.normal
    if(n.getY(k)>.96&&pos.getZ(k)>4.65&&pos.getZ(k+2)<-4.65){
      deck.push([pos.getX(k),pos.getX(k+1),pos.getY(k),pos.getY(k+1)])
    }
  }
  assert.equal(deck.length,87)
  const eyeQ=new T.Quaternion(),ray=new T.Vector3(),originW=new T.Vector3()
  for(let k=0;k<=4800;k++){
    const t=k/30,{p,yaw,dir,u}=sample(t)
    camera.position.copy(kit.polar(a,p.x,p.y,p.z))
    roads.update(t,camera)
    assert.ok(near.high.visible)
    const route=roads.shuttles.odometer(u)
    if(k){
      const ds=route-prior
      assert.ok(ds>=-1e-6&&ds<.46,'movement '+ds)
      max=Math.max(max,ds);lap+=ds
    }
    prior=route
    for(const wheel of near.wheels){
      const center=q.copy(wheel.position).applyQuaternion(root.quaternion).add(root.position)
      let y=6.22,d=0
      for(const [l,r,low,top] of deck)if(center.x>=l&&center.x<r){
        d=(top-low)/(r-l);y=low+(center.x-l)*d;break
      }
      const error=Math.abs((center.y-y)/Math.sqrt(1+d*d)-.432)
      if(error>worst){worst=error;first=[i,t,center.x,y]}
      assert.ok(error<.001,'axle contact '+[i,t,error])
      steer[0]=Math.min(steer[0],wheel.rotation.y);steer[1]=Math.max(steer[1],wheel.rotation.y)
      assert.ok(Math.abs(wheel.children[0].rotation.z+route/.432)<1e-7)
      wheels++
    }
    root.updateWorldMatrix(true,false)
    for(const id of mode){
      const v=roads.bus(t,i,id)
      assert.ok(Number.isFinite(v.eye.x+v.eye.y+v.eye.z+v.aim.x+v.aim.y+v.aim.z+v.speed))
      high=Math.max(high,v.speed)
      const p=q.copy(v.eye).applyMatrix4(inverse.copy(root.matrixWorld).invert())
      const expected=({front:[1.961,-.451],side:[-.699,.689],saloon:[-2.826,.143],road:[3.677,0]})[id]
      assert.ok(Math.abs(p.x-expected[0])<1e-7&&Math.abs(p.z-expected[1])<1e-7,id+' camera drift')
      views++
      if(k%400===0){
        near.high.updateWorldMatrix(true,true)
        if(id==='front'){
          const meter=near.high.getObjectByName('跨海线 · 实时车速')
          for(const [u,h] of [[92,82],[55,66],[119,89],[220,79],[344,79],[282,123],[449,60]]){
            const point=new T.Vector3(u/512-.5,.5-h/144,0).applyMatrix4(meter.matrixWorld)
            probe.set(v.eye,point.clone().sub(v.eye).normalize())
            const hit=probe.intersectObject(near.high,true)[0]
            assert.ok(hit?.object===meter,'Instrument blocked at '+[i,t,u,h,hit?.object?.name])
            meterRays++
          }
        }
        const dir=ray.copy(v.aim).sub(v.eye).normalize()
        probe.set(v.eye,dir)
        const results=probe.intersectObject(near.high,true)
        if(id==='road')assert.ok(!results.length)
        else {
          const hit=results[0]
          assert.ok(hit&&hit.distance>.21,id+' proximity '+hit?.distance)
          if(id!=='saloon')assert.match(hit.object.name,/夹层曲面挡风玻璃/,id+' '+hit.object.name)
        }
        rays++
      }
    }
    runs++
  }
  assert.ok(lap>roads.shuttles.metres,'full lap not covered')
  console.log('B0'+(i+1),Math.round(lap),'metres',Math.round(lap/roads.shuttles.metres*100)+'% of route',Math.round(max*108)+' km/h')
}
console.log({steer,worstMetres:worst,first,wheels,meterRays,rays,runs,views,points,high,zero})
assert.equal(zero,0)
assert.ok(steer[0]<-.04&&steer[1]>.04)
assert.ok(high<=13.4501)
console.log('Four passenger camera positions and wheel contacts verified on six lines.')
