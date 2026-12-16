// Follow the real 4604 timetable through a station, a pause, a camera switch
// and the end of the ring. Optionally save detail plates for art review.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const folder=process.argv[3]&&path.join(__dirname,'review',process.argv[3])
if(folder)fs.mkdirSync(folder,{recursive:true})
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,210))})
 await p.context().setOffline(true)
 await p.setViewportSize({width:1440,height:810})
 await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 const data=await p.evaluate(async()=>{
   await stockReady;await Promise.all(scene.userData.envSkies.map(q=>q.image?.decode?.()))
   paused=true;quality=1;resize();cycleTime=false;t=11.527;hour=14.27
   callAt=null;rolling=1;weather.set(0,true)
   s=wharves[0]+railMotion.stopMark-3.82
   voyage.go('lineside',2)
   const lead=train.cars[0]
   const batches=['远','近'].map(k=>lead.getObjectByName('蔚蓝之心 · 轮对'+k+'景'))
   const gl=renderer.getContext(),a=new T.Matrix4()
   const all=[]
   const record=stage=>{
     draw(0,true)
     const sets=[]
     for(const bin of batches)for(let k=0;k<bin.count;k++){
       bin.getMatrixAt(k,a)
       sets.push([a.elements[14],Math.atan2(-a.elements[9],a.elements[5])])
     }
     sets.sort((a,b)=>a[0]-b[0])
     if(gl.getError()||gl.isContextLost())throw Error('WebGL '+stage)
     all.push({stage,time:t,s,vel:rolling,angle:sets.map(row=>row[1]),near:batches[1].count})
   }
   function next(n,label){
     for(let j=0;j<n;j++){service(.05);t+=.05}
     record(label)
   }
   record('start')
   next(14,'brake1');next(20,'brake2');next(16,'stop')
   next(23,'dwell1');next(31,'dwell2');record('paused')
   changeMode(0,true);record('switch')
   voyage.go('lineside',2);record('back')
   next(87,'depart1');next(13,'depart2')
   next(52,'depart3');next(134,'travel')
   callAt=null;s=L+stops[0].s-.197
   record('last');next(1,'first')
   return {all,L}
 })
 let worst=0,holds=0,spin=0
 let prev
 for(const row of data.all){
   assert.equal(row.angle.length,16)
   if(prev&&row.stage!=='last'){
     const dr=(row.s-prev.s)*2160/870
     for(let k=0;k<16;k++){
       const diff=row.angle[k]-prev.angle[k]+dr
       const err=Math.abs(Math.atan2(Math.sin(diff),Math.cos(diff)))
       assert.ok(err<1.1e-6,row.stage+' angle error '+err)
       worst=Math.max(worst,err)
       if(dr===0){assert.equal(prev.angle[k],row.angle[k]);holds++}
       else spin++
     }
   }
   prev=row
 }
 assert.ok(holds>=80&&spin>=100)
 for(const row of data.all.filter(q=>['stop','dwell1','dwell2','paused','switch','back'].includes(q.stage)))assert.equal(row.vel,0)
 const shots=[
  ['nose',0,14.78,0,0],['badge',1,14.77,0,0],['bogie',2,14.77,0,0],
  ['sunset',2,18.44,1,0],['nocturne',2,22.21,2,0],
  ['contact',[[2.89,3.377,-5.29],[.752,3.524,-5.29],42],12.81,0,0],
  ['inside',[[.172,3.529,-7.055],[.647,3.417,-6.314],48],16.82,0,0],
  ['outside',[[1.52,3.379,-5.595],[.755,3.492,-6.331],40],13.15,0,0],
  ['rake',[[2.721,3.423,-7.24],[.755,3.526,-5.923],43],17.72,0,0],
  ['station',2,15.23,1,438]
 ]
 for(let k=0;k<12;k++)shots.push(['rotation'+String(k).padStart(2,'0'),[[1.462,3.363,-5.649],[.765,3.459,-6.358],36],15.82,0,k*870/2160*Math.PI/6])
 const frames=folder?shots:shots.filter(row=>['badge','bogie','contact','sunset','nocturne','inside'].includes(row[0]))
 for(const [name,view,time,rain,pos] of frames){
   const shot=await p.evaluate(([view,h,r,position,write])=>{
     t=19.13401;s=position;hour=h;weather.set(r,true);rolling=1;callAt=null
     if(typeof view==='number')voyage.go('lineside',view)
     else{
       const [x,y,f]=view
       changeMode(3,true)
       flyPos.copy(at(s-x[2],x[0],x[1]));cam.position.copy(flyPos);cam.lookAt(at(s-y[2],y[0],y[1]))
       const e=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
       freePitch=e.x;freeYaw=e.y;fieldLens=f
     }
     if(write)optics.photo.capture(()=>draw(0,true),5,false);else draw(0,true)
     const gl=renderer.getContext()
     if(gl.getError()||gl.isContextLost())throw Error('Lost frame')
     return write?canvas.toDataURL('image/jpeg',.969).split(',')[1]:''
   },[view,time,rain,pos,!!folder])
   if(folder)fs.writeFileSync(path.join(folder,name+'.jpg'),Buffer.from(shot,'base64'))
 }
 assert.deepEqual(errors,[])
 console.log('4604',data.all.length,'schedule frames,',holds,'parked checks,',spin,'rolling checks, max phase error',worst.toExponential(3),'rad,',frames.length,'detail frames.')
})
