// From the project root: node studio/boarding-test.cjs [photos]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
async function photos(){
 process.chdir(path.join(__dirname,'..'))
 require('./build.cjs')
 await require('./browser.cjs')(async p=>{
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,700))})
  await p.goto(pathToFileURL('海上都市.html').href)
  await p.waitForFunction(()=>window.ready===true,null,{timeout:60000})
  await p.evaluate(()=>{paused=true;cycleTime=false;changeMode(3,true);document.body.classList.add('clean')})
  const shots=[
    ['closed',0,0,12,-4.78,2.30,5.19,-1.47,2.27,4.77,53],
    ['opening',0,.59,12,-4.78,2.3,5.19,-1.47,2.27,4.77,53],
    ['open',0,1,12,-4.78,2.3,5.19,-1.47,2.27,4.77,53],
    ['night',1,1,22,-4.47,2.32,5.4,-1.42,2.25,4.77,61],
    ['closeup',2,1,12,-2.74,2.51,4.77,-.17,2.37,4.77,78],
    ['enter',0,1,13,-1.41,2.55,4.77,.15,2.46,4.64,80,1],
    ['steplight',3,1,16,-2.57,1.67,4.86,-1.48,1.34,4.71,64],
    ['platform',0,1,17.67,-4.58,2.58,12.68,-1.97,2.34,2.31,61],
    ['seat',3,1,13,.17,2.56,4.77,-1.55,2.38,4.77,78,1],
    ['shut',0,0,13,.17,2.56,4.77,-1.55,2.38,4.77,78,1],
    ['aisle',0,0,13,0,2.56,4.77,0,2.16,-1.97,74,1],
    ['lookback',0,1,22,.07,2.56,4.77,-1.56,2.43,4.77,71,1],
    ['cab',2,1,12,-4.68,2.55,-3.77,-1.41,2.23,-4.77,64,0,0],
    ['partition',2,1,12,-.09,2.54,-4.28,.05,2.38,-5.81,83,1,0],
    ['partition-open',2,1,12,-.09,2.54,-4.28,.05,2.38,-5.81,83,1,0,true],
    ['driver',2,0,12,-.061,2.54,-6.61,.027,2.49,-5.72,90,1,0,true],
    ['cab-seat',2,0,12,-.061,2.54,-6.64,.59,2.09,-5.78,90,1,0],
    ['overview',1,1,12,-12.45,8.08,20,-1.55,2.26,-3,64]
  ]
  for(let [name,...args] of shots){
   const jpeg=await p.evaluate(([station,amount,h,x,y,z,X,Y,Z,fov,inside=0,index=2,openCab=false])=>{
     const v=T.Vector3
     t=4.85;hour=h;s=wharves[station]+24.15
     callAt={index:station,clock:amount,goal:s};rolling=0
     const c=train.cars[index]
     const u=s-index*train.pitch
     c.position.copy(at(u,0,3.2));c.rotation.set(0,u/R,.002*Math.sin(t*3.4-index*.58),'YXZ')
     flyPos.copy(c.localToWorld(new v(x,y,z)))
     cam.position.copy(flyPos);cam.lookAt(c.localToWorld(new v(X,Y,Z)))
     const aa=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
     freePitch=aa.x;freeYaw=aa.y;fieldLens=fov
     draw(0)
     train.setInside(inside?'coach':false);train.boarding(amount)
     train.coach.setDoor(openCab,Infinity,true)
     train.update(t,k,sky.night(hour))
     cam.near=.037;cam.updateProjectionMatrix()
     renderer.render(scene,cam)
     return canvas.toDataURL('image/jpeg',.955).split(',')[1]
   },args)
   fs.writeFileSync(path.join('studio/review','boarding-'+name+'.jpg'),Buffer.from(jpeg,'base64'))
  }
  const transfers=await p.evaluate(()=>{
    const out=[]
    // Step the live boarding and alighting paths instead of substituting a
    // camera model. Each sample includes the platform and train transforms.
    for(const leave of [false,true]){
      paused=false;hour=13;callAt=null
      voyage.board(1,leave)
      for(let i=0;i<=27;i++){
        t+=.16;draw(.16)
        if(![0,3,8,13,16,18,22,26].includes(i))continue
        const car=train.cars[train.access.car]
        const q=car.worldToLocal(cam.position.clone())
        const image=canvas.toDataURL('image/jpeg',.95).split(',')[1]
        out.push({step:(leave?'out':'in')+i,pos:q.toArray(),amount:train.doorAmount,mode,image})
      }
      paused=true
    }
    return out
  })
  for(const {step,pos:[x,y,z],amount,mode,image} of transfers){
    fs.writeFileSync(path.join('studio/review','boarding-'+step+'.jpg'),Buffer.from(image,'base64'))
    if(x>-2.68&&x<-.85){
      assert.ok(amount>=.999,'door remained closed at '+step)
      assert.ok(Math.abs(z-4.77)<.09&&y>2.23&&y<2.85,'off-axis at '+step)
    }
    if(step==='in26')assert.equal(mode,1)
    if(step==='out26')assert.equal(mode,3)
  }
  assert.deepEqual(errors,[])
  console.log('Checked',shots.length,'offline side-door views and',transfers.length,'boarding / alighting frames')
 })
}
if(process.argv.includes('photos'))photos().catch(e=>{console.error(e);process.exitCode=1})
// Intersect the real geometry in the moving coordinate frame of each door.
// Unlike a screen-space test, a continuous clipping prism catches slender
// face plates, lighting fixtures and catenary stanchions between sample rays.
function audit(){
 const T=global.THREE=require('./three.min.js')
 const grad={addColorStop(){}}
 global.document={getElementById(){return {addEventListener(){}}},
   createElement(){return {getContext(){return new Proxy({createLinearGradient(){return grad},createRadialGradient(){return grad}},{get(obj,key){return obj[key]||(()=>{})}})}}}}
 const src=['world','ferry','pier','coach','train'].map(f=>fs.readFileSync(path.join(__dirname,f+'.js'),'utf8')).join('\n')
 const {makeTrain,at,makePiers,wharves,railway}=new Function(src+';return {makeTrain,at,makePiers,wharves,railway}')()
 const scenery=new T.Scene(),train=makeTrain(T),trainScene=new T.Scene()
 const visible=makePiers(T,scenery),track=railway(scenery)
 train.cars.forEach(car=>trainScene.add(car));scenery.updateMatrixWorld(true)
 assert.equal(train.access.car,2);assert.equal(train.access.walkZ,train.pitch+train.access.z)
 const point=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
 const candidates=(obj,inv,region)=>{
   const output=[],triangle=[],v=point(),transform=new T.Matrix4(),local=new T.Matrix4()
   const bounds=new T.Box3(),instanceMat=new T.Matrix4()
   obj.traverseVisible(m=>{
     if(!m.isMesh)return
     const g=m.geometry,p=g.attributes.position,I=g.index
     if(!g.boundingBox)g.computeBoundingBox()
     const descr=m.name||m.parent.name||obj.name||m.material.type
     local.multiplyMatrices(inv,m.matrixWorld)
     for(let index=0;index<(m.isInstancedMesh?m.count:1);index++){
       if(m.isInstancedMesh){
         m.getMatrixAt(index,instanceMat);transform.multiplyMatrices(local,instanceMat)
       }else transform.copy(local)
       bounds.copy(g.boundingBox).applyMatrix4(transform)
       if(!bounds.intersectsBox(region))continue
       const xyz=new Float64Array(p.count*3)
       for(let j=0;j<p.count;j++)v.fromBufferAttribute(p,j).applyMatrix4(transform).toArray(xyz,3*j)
       let n=I?I.count:p.count
       for(let j=0;j<n;j+=3){
         const u=3*(I?I.getX(j):j),v=3*(I?I.getX(j+1):j+1),w=3*(I?I.getX(j+2):j+2)
         if(Math.max(xyz[u],xyz[v],xyz[w])<region.min.x||Math.min(xyz[u],xyz[v],xyz[w])>region.max.x)continue
         if(Math.max(xyz[u+1],xyz[v+1],xyz[w+1])<region.min.y||Math.min(xyz[u+1],xyz[v+1],xyz[w+1])>region.max.y)continue
         if(Math.max(xyz[u+2],xyz[v+2],xyz[w+2])<region.min.z||Math.min(xyz[u+2],xyz[v+2],xyz[w+2])>region.max.z)continue
         const points=[u,v,w].map(h=>[xyz[h],xyz[h+1],xyz[h+2]])
         output.push({points,descr})
       }
     }
   })
   return output
 }
 function hits(faces,xMin,yMin,zMin,xMax,yMax,zMax){
   const halfspaces=[[0,xMin,1],[0,xMax,-1],[1,yMin,1],[1,yMax,-1],[2,zMin,1],[2,zMax,-1]]
   return faces.filter(({points})=>{
     let poly=points
     for(let [axis,d,dir] of halfspaces){
       const keep=[]
       let old=poly.at(-1),e=(old[axis]-d)*dir
       for(const q of poly){
         const t=(q[axis]-d)*dir
         if((e>=0)!==(t>=0))keep.push(q.map((v,j)=>old[j]+e/(e-t)*(v-old[j])))
         if(t>=0)keep.push(q)
         old=q;e=t
       }
       if(!keep.length)return false
       poly=keep
     }
     return true
   })
 }
 function floor(faces,x,z){
   let y=-Infinity
   for(const {points:[a,b,c]} of faces){
     const ax=b[0]-a[0],az=b[2]-a[2],bx=c[0]-a[0],bz=c[2]-a[2]
     const d=ax*bz-bx*az
     if(Math.abs(d)<1e-10)continue
     const u=((x-a[0])*bz-(z-a[2])*bx)/d,v=(ax*(z-a[2])-az*(x-a[0]))/d
     if(u<-.00002||v<-.00002||u+v>1.00002)continue
     const h=a[1]+u*(b[1]-a[1])+v*(c[1]-a[1])
     if(h<1.357)y=Math.max(y,h)
   }
   return y
 }
 const report={stations:0,open:0,closed:0,swept:0,footfalls:0,largestStep:0,cabChecks:0},errors=[]
 const record=(condition,reason,detail=[])=>{if(!condition&&errors.length<10)errors.push({reason,detail:detail.slice(0,2)})}
 const region=new T.Box3(point(-4.55,.81,-6.61),point(.18,3.39,6.61))
 const pair=[-1,1]
 // Opening and closing use the exact same profile. Check every moving
 // barrier against the leaf envelope, including both ends of its travel.
 const speeds=[.001,.04,.095,.153,.19,.24,.33,.46,.55,.66,.78,.9,.97,1]
 for(const u of speeds){
   train.boarding(u)
   trainScene.updateMatrixWorld(true)
   const coach=train.cars[train.access.car]
   const f=new T.Matrix4().copy(coach.matrixWorld).invert()
   const leaves=coach.children.filter(o=>o.name.startsWith('月台侧'))
   const lips=leaves.map(o=>new T.Box3().setFromObject(o,true))
   record(lips[1].min.x>=-1.902,'unexpected projection over platform')
   for(const s of pair){
     const z=s*train.access.z
     // Local front and rear leaves are grouped, so test each half separately.
     let lo=Infinity,hi=-Infinity
     for(const [i,m] of leaves.entries()){
       m.traverseVisible(o=>{
         if(!o.isMesh)return
         const p=o.geometry.attributes.position,g=new T.Matrix4().multiplyMatrices(f,o.matrixWorld)
         const pt=point()
         for(let k=0;k<p.count;k++){
           pt.fromBufferAttribute(p,k).applyMatrix4(g)
           if(Math.abs(pt.z-z)>1.93)continue
           if(!i)hi=Math.max(hi,pt.z);else lo=Math.min(lo,pt.z)
         }
       })
     }
     record(lo-hi>-.001,'door leaves intersect')
     if(u===1)record(lo-hi>=1.58,'door stroke too short')
     report.swept++
   }
 }
 for(const [i,station] of wharves.entries()){
   report.stations++
   const cam={position:at(station,-4,5.52)}
   visible(1.5,0,cam);track(cam)
   const s=station+24.15
   for(let j=0;j<train.cars.length;j++){
     const carriage=train.cars[j],x=s-j*train.pitch
     carriage.position.copy(at(x,0,3.2))
     carriage.rotation.set(0,x/870,0,'YXZ')
   }
   for(const isOpen of [0,1]){
     train.setInside(false);train.boarding(isOpen);train.update(6,0)
     trainScene.updateMatrixWorld(true)
     for(const [j,car] of train.cars.entries()){
       const inv=car.matrixWorld.clone().invert()
       const bodies=candidates(car,inv,region)
       const outside=isOpen?candidates(scenery,inv,region):[]
       for(const d of pair){
         const z=d*train.access.z
         const id='station '+i+', car '+(j+1)+', z '+z
         if(!isOpen){
           const sheet=hits(bodies,-1.66,1.54,z-.035,-1.46,1.795,z+.035)
           record(sheet.length>0,'closed seal missing: '+id)
           report.closed++
           continue
         }
         const clear=hits(bodies,-4.45,1.34,z-.68,.019,3.183,z+.68)
         record(!clear.length,'obstruction in carriage: '+id,clear)
         const swept=hits(outside,-1.92,1.20,z-1.612,-1.36,3.32,z+1.612)
         record(!swept.length,'door envelope overlaps station: '+id,swept)
         const lane=hits(outside,-4.45,.994,z-.66,-1.54,3.13,z+.66)
         record(!lane.length,'platform obstruction: '+id,lane)
         const under=outside.concat(bodies).filter(({points})=>{
           const heights=points.map(q=>q[1])
           return Math.min(...heights)<=1.34&&Math.max(...heights)>=.876
         })
         for(let q=-.54;q<.55;q+=.18){
           let last=0
           for(let k=0;k<=56;k++){
             const x=-2.8+k*.05,h=floor(under,x,z+q)
             record(h>=.89&&h<=1.326,'step missing at '+[x,h,z+q].join(',')+' '+id)
             if(k>0&&last>0)report.largestStep=Math.max(report.largestStep,Math.abs(h-last))
             last=h;report.footfalls++
           }
         }
         report.open++
       }
     }
   }
 }
 // The front vestibule shares a wall with the driver. Its door still has
 // to open from the passenger aisle, admit the camera, and close on return.
 const {coach,cars}=train,front=cars[0],z=coach.doorZ+train.pitch
 train.setInside('coach')
 const cabSpace=new T.Box3(point(-.36,1.31,z-1.12),point(.36,3.18,z+.32))
 for(const u of [0,1])for(const opened of [true,false]){
   train.boarding(u)
   assert.ok(coach.setDoor(opened,Infinity,true))
   train.update(7.7,.1);trainScene.updateMatrixWorld(true)
   const inv=front.matrixWorld.clone().invert(),faces=candidates(front,inv,cabSpace)
   const passage=hits(faces,-.355,1.32,z-1.1,.355,3.17,z+.31)
   record((passage.length===0)===opened,'driver passage obstruction or missing door',passage)
   assert.equal(coach.minZ<coach.doorZ,opened)
   if(opened)assert.equal(coach.setDoor(false,coach.minZ,true),false)
   report.cabChecks++
 }
 report.largestStep=+report.largestStep.toFixed(4)
 console.log(report)
 assert.equal(report.open,32)
 assert.equal(report.closed,32)
 if(errors.length)console.log(JSON.stringify(errors,null,1).slice(0,3500))
 assert.equal(errors.length,0)
 assert.ok(report.largestStep<=.22)
}
if(!process.argv.includes('photos'))audit()
