// Check the real cab through its front glass, both sides of the saloon LOD,
// and the independent far silhouette. All results are from the local scene.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const out=path.join(__dirname,'review',process.argv[3]||'windshield')
const prints=require('./photography.cjs')
const size=Number(process.argv[4])||1440
fs.mkdirSync(out,{recursive:true})
require('./browser.cjs')(async page=>{
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await page.setViewportSize({width:size,height:Math.round(size*9/16)})
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>0})
  await page.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
  const ground=await page.evaluate(async()=>{
    await stockReady;await Promise.all(scene.userData.envSkies.map(u=>u.image?.decode?.()))
    paused=true;cycleTime=false;quality=1;resize();s=-66;t=4.3;hour=15.38
    const c=train.cars[0],coach=train.coach,room=coach.rooms[0],actual=coach.cabWall
    const outside=c.getObjectByName('驾驶室 · 车外透视'),distant=c.getObjectByName('驾驶室 · 远景玻璃与舱壁')
    const chair=c.getObjectByName('驾驶室 · 司控台')
    const door=outside.getObjectByName('驾驶室 · 推拉门')
    const V=(x,y,z)=>new T.Vector3(x,y,z)
    const camera=cam.clone(),ray=new T.Raycaster()
    ray.layers.enable(1)
    const world=(x,y,z)=>c.localToWorld(V(x,y,z))
    const samples={poses:0,through:0,jambs:0,failed:0,moved:0,meshPairs:0}
    actual.traverse(q=>{if(q.isMesh)samples.meshPairs++})
    draw(0,true)
    for(const d of [7.99,12,15.49,15.51,18,57,97,134.99,135.01,315]){
      for(const opened of [false,true,false]){
        coach.setDoor(opened,Infinity,true)
        camera.position.copy(world(0,0,-d))
        camera.lookAt(world(0,2.56,0));camera.updateMatrixWorld(true)
        train.update(t,.2,.06,camera);c.updateMatrixWorld(true)
        samples.poses++
        if([room,outside,distant].filter(q=>q.visible).length!==1||chair.visible===distant.visible)throw Error('Duplicate or missing cab at '+d)
        if(outside.visible&&Math.abs(door.position.x-(opened?.96:0))>.0001)throw Error('Exterior door out of step')
        if(opened&&outside.visible)samples.moved++
        const subject=room.visible?actual:outside.visible?outside:distant
        const hit=(x,y)=>{
          const pos=world(x,y,-7.33)
          ray.set(pos,world(x,y,-5.46).sub(pos).normalize())
          ray.far=1.99
          return ray.intersectObject(subject,true).some(q=>!q.object.material.transparent)
        }
        for(let u=-6;u<=6;u++)for(let v=0;v<12;v++){
          if(hit(u*.047,2.22+v*.066))samples.failed++
          samples.through++
        }
        for(const x of [-.69,.69,-1.13,1.13])for(let v=0;v<10;v++){
          if(!hit(x,2.225+v*.077))samples.failed++
          samples.jambs++
        }
      }
    }
    coach.setDoor(false,Infinity,true)
    const pivot=c.getObjectByName('驾驶室 · 吊架转轴'),guard=c.getObjectByName('驾驶室 · 黄铜护圈')
    const rotor=c.getObjectByName('驾驶室 · 搪瓷扇叶')
    const extent=new T.Box3(),nearby=cam.clone(),mat=new T.Matrix4(),tmp=new T.Vector3()
    nearby.position.copy(world(0,2.5,-6.8))
    train.setInside('cab')
    let minAngle=Infinity,maxAngle=-Infinity,step=0
    const angles=[]
    for(let i=0;i<241;i++){
      train.update(i/24,0,0,nearby)
      pivot.updateMatrixWorld(true)
      const ang=pivot.rotation.y
      minAngle=Math.min(minAngle,ang);maxAngle=Math.max(maxAngle,ang)
      if(!guard.visible||!pivot.visible||!rotor.visible)throw Error('Missing cabin detail')
      if(i>0)step=Math.max(step,Math.abs(rotor.rotation.z-angles.at(-1)))
      angles.push(rotor.rotation.z)
      guard.traverse(o=>{
        if(!o.isMesh)return
        mat.copy(c.matrixWorld).invert().multiply(o.matrixWorld)
        const p=o.geometry.attributes.position
        for(let v=0;v<p.count;v++)extent.expandByPoint(tmp.fromBufferAttribute(p,v).applyMatrix4(mat))
      })
    }
    train.update(10,0,0,nearby)
    if(rotor.rotation.z!==angles.at(-1))throw Error('Paused ventilation moved')
    if(angles.at(-1)-angles[0]<100||step>1||maxAngle-minAngle<.5)throw Error('Ventilation motion')
    const limits=new T.Box3(V(-1.35,2.935,-7.01),V(-.55,3.423,-5.96))
    if(!limits.containsBox(extent))throw Error('Fan out of bounds '+JSON.stringify(extent))
    samples.sweep={bounds:[extent.min.toArray(),extent.max.toArray()],positions:angles.length,angle:maxAngle-minAngle}
    train.setInside(false)
    return samples
  })
  console.log('Cab wall and swing checks',JSON.stringify(ground))
  assert.equal(ground.poses,30);assert.equal(ground.failed,0);assert(ground.moved>0)
  const pictures=[
    ['day',0,13.27,32,.12,false],['near',0,13.27,15.42,0,false],
    ['other',0,13.27,15.59,0,false],['entry',0,13.27,15.59,0,true],
    ['late',0,18.71,23,.34,false],['lamp',0,21.74,24,-.46,false],
    ['close',0,16.49,10.09,.46,false],
    ['breeze',0,12.86,0,1.24,false],['fan',0,15.8,0,5.21,false],['seat',0,13.14,0,3.24,false],
    ['run',prints[22].view],['view',prints[11].view],['train',prints[1].view],
    ['driver',['pilot','pilot',0,18.16,8.4]],['back',['pilot','pilot',0,12.01,8.4]]
  ]
  for(const pose of pictures){
    const result=await page.evaluate(([id,view,light,distance,x,open])=>{
      if(view){
        frameVisit(view)
        if(id==='back'){pan=dragYaw=Math.PI;tilt=dragPitch=.016}
      }else{
        s=-136;t=6.49;hour=light;callAt=null;rolling=1;weather.set(0,true)
        const local=(x,y,z)=>new T.Vector3(x,y,z).applyAxisAngle(new T.Vector3(0,1,0),s/R).add(at(s,0,3.2))
        if(distance===0){
          t=x
          const focus=id==='seat'?[.816,2.236,-6.061]:[-.978,3.177,-6.143]
          const eye=id==='fan'?[-.059,2.677,-7.044]:id==='seat'?[.124,2.571,-7.009]:[.16,2.565,-6.737]
          overlook(local(...eye),local(...focus),1,true)
          fieldLens=id==='breeze'?41:id==='fan'?18.5:44
        }else{
        const z=-Math.sqrt(distance*distance-x*x-2.66*2.66)
        overlook(local(x,2.66,z),local(0,2.68,-7.1),1,true)
        fieldLens=360/Math.PI*Math.atan(1.12/(-z-7.44))
        }
      }
      train.coach.setDoor(!!open,Infinity,true)
      optics.photo.capture(()=>draw(0,true),5,false)
      const c=train.cars[0]
      return [canvas.toDataURL('image/jpeg',.984).split(',')[1],renderer.getContext().getError(),cam.position.distanceTo(c.position),train.coach.rooms[0].visible]
    },pose)
    assert.equal(result[1],0)
    const bytes=Buffer.from(result[0],'base64')
    assert(bytes.length>16000)
    console.log(pose[0],Math.round(result[2]*100)/100,result[3],bytes.length)
    fs.writeFileSync(path.join(out,pose[0]+'.jpg'),bytes)
  }
  assert.deepEqual(errors,[])
  console.log('PASS',pictures.length,'pictures, door and glazing')
}).catch(e=>{console.error(e);process.exitCode=1})
