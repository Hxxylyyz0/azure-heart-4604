// Trackside photographic angles on a moving train and at fixed chainages.
// No renderer overrides, routing through keyboard / actual trip buttons.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const dir=process.argv[3]&&path.join(__dirname,'review',process.argv[3])
if(dir)fs.mkdirSync(dir,{recursive:true})
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280))})
 await p.context().setOffline(true)
 await p.setViewportSize({width:1360,height:765})
 // Run the ordinary first frame, including disposal of the loading UI.
 // Thereafter advance the simulation with explicit sampled poses only.
 await p.addInitScript(()=>{
   const native=requestAnimationFrame.bind(window)
   window.requestAnimationFrame=fn=>window.ready&&fn.name==='animate'?0:native(fn)
 })
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.waitForFunction(()=>window.ready===true&&!document.getElementById('boot'),null,{timeout:90000})
 const key=k=>p.keyboard.press(k),click=q=>p.locator(q).first().click()
 const arcs=await p.evaluate(async()=>{
    await stockReady;await Promise.all(scene.userData.envSkies.map(q=>q.image?.decode?.()))
    resize();quality=1;resize();paused=true;cycleTime=false;hour=15.72
    return [-88,...wharves.map(q=>q+railMotion.stopMark),L/2-.009,L-.001,2*L/6-5]
 })
 const state=()=>p.evaluate(()=>[mode,voyage.trip?.index,voyage.trip?.kind,voyage.trip?.locked])
 let shots=0,angle=0,near=100
 for(const [j,arc] of arcs.entries()){
   await p.evaluate(([j,arc])=>{s=arc;t=17.4+j*.74;hour=[14.79,18.55,12.85,10.41,21.3,15.1,16.7,13.52][j];weather.set([0,1,0,0,2,0,2,1][j],true);changeMode(0,true)},[j,arc])
   for(let i=0;i<6;i++){
     await key('ArrowRight')
     assert.deepEqual(await state(),[3,i,'lineside',true])
     const shot=await p.evaluate(([arc,i,photo,j])=>{
        const x=voyage.trip,poses=[],imgs=[]
        const eye=()=>[cam.position.toArray(),cam.quaternion.toArray()]
        const pass=i<3?[arc,arc+.215]:[arc,x.mark-4,x.mark+21.724]
        for(let k=0;k<pass.length;k++){
          s=pass[k]
          const take=photo&&(k===0||j<2)
          if(take)optics.photo.capture(()=>draw(0,true),4,false);else draw(0,true)
          if(take)imgs.push(canvas.toDataURL('image/jpeg',.96).split(',')[1])
          const seam=Math.abs(Math.hypot(cam.position.x+870,cam.position.z)-870)
          const alpha=Math.hypot(...cam.quaternion.toArray())
          const ray=cam.getWorldDirection(new T.Vector3())
          const aim=cam.position.clone().addScaledVector(ray,9)
          if(!Number.isFinite(aim.length())||Math.abs(1-alpha)>1e-6)throw Error('Camera orientation')
          const gl=renderer.getContext()
          if(gl.getError()||gl.isContextLost())throw Error('WebGL state')
          poses.push({eye:eye(),seam,ship:s})
        }
        s=arc
        const repeat=(x.mark/(i===3?step/22:step))
        return {poses,imgs,mark:x.mark,round:Math.abs(repeat-Math.round(repeat)),label:x.label}
     },[arc,i,!!dir,j])
     assert.ok(shot.round<1e-7)
     shots+=shot.poses.length
     const [first,last]=[shot.poses[0],shot.poses.at(-1)]
     const d=Math.hypot(...first.eye[0].map((v,k)=>v-last.eye[0][k]))
     if(i<3){assert.ok(d>.2149&&d<.2162);angle++}
     else{
       assert.ok(d<1e-6);assert.deepEqual(first.eye[1],last.eye[1])
       near=Math.min(near,first.seam)
       assert.ok(first.seam>2,shot.label+' '+first.seam)
     }
     if(dir)shot.imgs.forEach((img,k)=>fs.writeFileSync(path.join(dir,j+'-'+i+'-'+k+'.jpg'),Buffer.from(img,'base64')))
   }
 }
 await p.setViewportSize({width:390,height:844})
 await key('1');await key('ArrowLeft')
 assert.deepEqual(await state(),[3,5,'lineside',true])
 await click('#views button:nth-of-type(7)')
 assert.deepEqual(await state(),[3,5,'lineside',true])
 await key('1');await key('g');await click('#districts button:nth-child(3)');await click('[data-dest=lineside]')
 assert.deepEqual(await state(),[3,0,'lineside',true])
 await p.keyboard.down('w')
 await p.evaluate(()=>draw(.03,true))
 await p.keyboard.up('w')
 assert.deepEqual(await state(),[3,0,'lineside',false])
 await key('1');assert.equal((await state())[0],0)
 const details=await p.evaluate(()=>{
   const face=scene.getObjectByName('潮标 · 水尺'),wet=scene.getObjectByName('海桥 · 泄水')
   const matrix=new T.Matrix4(),point=new T.Vector3(),base=new T.Vector3(1.389,.736,0)
   let error=0,meters=0
   const water=scene.userData.weather
   cam.fov=73;cam.aspect=1.67;cam.updateProjectionMatrix()
   for(let i=0;i<360;i++){
     const u=i*step
     cam.position.copy(at(u,4.886,1.19));cam.lookAt(at(u,1.388,.74));track(cam)
     let d=Infinity
     for(let j=0;j<face.count;j++){
       face.getMatrixAt(j,matrix)
       const r=point.copy(base).applyMatrix4(matrix).distanceTo(at(u,1.389,.736))
       d=Math.min(d,r)
     }
     if(!face.visible||d>.0003)throw Error('Tide gauge anchor '+i+' '+d)
     error=Math.max(error,d);meters++
   }
   water.set(0,true);track(cam)
   if(wet.visible)throw Error('Runoff during clear skies')
   water.set(2,true);track(cam)
   if(!wet.visible||!wet.count)throw Error('Rain does not reach the scupper')
   scene.userData.temporalFrame=false
   const u=ocean.mesh.material.uniforms.uMirror.value
   const signature=()=>u.toArray().map(x=>x.toFixed(7)).join('/')
   const paint=skip=>{ocean.update(t,k,s,skip,hour);return signature()}
   let prev=paint(false),changes=0
   const check=()=>{
     const cut=paint(true),ref=paint(false)
     if(prev===cut||cut!==ref)throw Error('Stale reflection projection '+changes)
     changes++;prev=ref
   }
   for(const fov of [61,45.36,33,81.5]){cam.fov=fov;cam.updateProjectionMatrix();check()}
   cam.aspect=.72;cam.updateProjectionMatrix();check()
   cam.setViewOffset(1130,960,10,-21,1126,918);check()
   cam.setViewOffset(1130,960,-28,10,1126,918);check()
   cam.clearViewOffset();check()
   return {meters,maximumErrorMm:Math.round(error*1e6)*.001,projectionChanges:changes,gl:renderer.getContext().getError()}
 })
 assert.equal(details.gl,0);assert.equal(details.meters,360);assert.equal(details.projectionChanges,8)
 console.log('Tide gauges, runoff and zoomed reflections',details)
 assert.deepEqual(errors,[])
 console.log('Passed',shots,'trackside frames at',arcs.length,'locations.',angle,'follow pairs. Closest stationary lens',near.toFixed(3),'m off axis. Portrait, guide and manual control passed.')
})
