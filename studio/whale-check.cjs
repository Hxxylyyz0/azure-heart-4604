// Project actual points of the deformed model into the observation camera.
// Coverage is sampled at random-access timestamps as well as on a full dive.
const fs=require('node:fs'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js')
process.chdir(__dirname)
const names=['weather','world','seaway','ferry','scree','islands','garden','reserves','life','wildlife','ocean','whale']
const code=names.map(k=>fs.readFileSync(k+'.js','utf8')).join('\n').replace(' update.waters=n=>',
 ' update.probe={whales,place,period,spine,absolute,frames,close,spineCount};update.waters=n=>')
const api=new Function(code+';return {sailboats,makeWildlife,makeWhale,makeOcean,makeWeather}')()
const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,16/9,.16,10500)
const weather=api.makeWeather(T,scene),ocean=api.makeOcean(T,scene,{},cam)
api.sailboats(scene,ocean);api.makeWildlife(T,scene,ocean)
const whalesAt=api.makeWhale(T,scene,ocean)
const {whales,place,period,spine,absolute,frames,close,spineCount}=whalesAt.probe
const entries=new Set(),cuts=new Set(),aspects=[16/9,4/3,390/844]
let minHeight=Infinity,lowest=Infinity,top=0,side=0,miss=0,exposed=0,points=0,scope=0
function project(i,x,y,z){
 const f=frames[i]
 return absolute(f[0]+x*f[3]+y*f[6]+z*f[9],f[1]+x*f[4]+y*f[7]+z*f[10],f[2]+x*f[5]+y*f[8]+z*f[11])
}
function pose(t,aspect,checkEntry){
 const shot=whalesAt.head(t,aspect),n=Number(shot.cut.split('/')[1]),w=whales[shot.id]
 const {start,tempo}=period(w,n),u=(t-start)*tempo
 place(w,n);spine(u,t);cuts.add(shot.cut)
 cam.aspect=aspect;cam.fov=shot.fov;cam.position.copy(shot.eye);cam.lookAt(shot.aim)
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 if(checkEntry){
   assert.ok(shot.remaining>9&&shot.veil===0)
   entries.add(shot.id)
   const nose=project(5,0,.25,.02),eye=project(50,0,.02,-.026)
   minHeight=Math.min(minHeight,nose.y)
   lowest=Math.min(lowest,eye.y)
   nose.project(cam);eye.project(cam)
   top=Math.max(top,nose.y);side=Math.max(side,Math.abs(nose.x),Math.abs(eye.x))
   assert.ok(Math.abs(nose.x)<1&&Math.abs(eye.x)<1&&nose.y<1&&eye.y>-.7,'Off frame at '+t)
 }
 const {xyz,row,residual}=close
 for(let i=0;i<row.length;i+=31){
   const p=project(row[i],xyz[3*i],xyz[3*i+1],residual[i])
   assert.ok(Number.isFinite(p.y))
   if(p.y<0)continue
   const d=Math.hypot(p.x-w.water[0],p.z-w.water[1])
   scope=Math.max(scope,d)
   assert.ok(d<35,'Outside reserve '+d+' / '+w.id)
   p.project(cam)
   if(row[i]>=spineCount&&aspect>1.7&&u<12.42){
     if(Math.abs(p.x)>1||Math.abs(p.y)>1)miss++
     exposed++
   }
   points++
 }
}
for(let j=0;j<1536;j++){
 const t=j*65.1773
 whalesAt.resetHead();weather.set(j%3,true);pose(t,aspects[j%3],true)
}
for(let j=0;j<360;j++)pose(j/12,16/9,false)
assert.equal(miss,0,'wide entry pectoral framing')
console.log({entries:entries.size,cuts:cuts.size,minHeight,lowest,top,side,scope,miss,exposed,points})
assert.ok(minHeight>10&&lowest>1.42)
const total=exposed
for(let j=0;j<3072;j++){
  const t=j*65.1773
  whalesAt.resetHead();weather.set(j%3,true);pose(t,[16/9,1.708,2.22][j%3],true)
}
assert.equal(miss,0)
console.log('Extended wide views',3072,'exposed pectoral points',exposed-total,'out of frame',miss)
const sizes=whales.map(w=>+(17.07*w.bodyScale).toFixed(2))
console.log('Approximate nose to tip length in neutral pose',Math.min(...sizes),Math.max(...sizes),'opening',sizes[34])
