// Verify that the runoff starts exactly on the deformed mesh on both
// gaits. Exercise nonmonotone seeks, repeated stills, wave states and LOD.
// node studio/flipper-physics.cjs [--stress]
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const T=global.THREE=require('./three.min.js')
process.chdir(__dirname)
const names=['weather','world','seaway','ferry','scree','islands','garden','reserves','life','wildlife','ocean','whale']
const code=names.map(k=>fs.readFileSync(k+'.js','utf8')).join('\n').replace(' update.waters=n=>',
` update.audit={whales,period,close,fallStride,capacity,posture:()=>fly,
 partial:(w,n,u,t,part)=>{
   place(w,n);skeleton.fill(NaN);spine(u,t,part)
   const saved=skeleton.slice()
   spine(u,t)
   const rim=part<0?close.fins:close.flukes
   for(const id of rim){
     const j=12*close.row[id]
     for(let i=j;i<j+12;i++)if(saved[i]!==skeleton[i])return false
   }
   return true
 },pose:(w,n,u,t,tempo,dist)=>{
   place(w,n)
   const model=w.model||(w.model=assemble(w)),{rig}=model
   spine(u,t);rig.image.data.set(skeleton)
   if(model.film)model.film.mesh.visible=false
   if(model.shock)model.shock.mesh.visible=false
   used=0;dust=model.pos;sizes=model.size;serial++
   near=dist<188;medium=dist<391;waveWeight=fade(315,92,dist)
   blow(u,t,tempo,model);ribbons(model,u,t,tempo)
   if(medium)foamEdge(u,t)
   if(near){backwash(model,u,t,tempo,rig.image.data);rivulets(u,t,tempo,rig.image.data)}
   splash(u,t,impactAt,false);splash(u,t,17.96,true)
   const before=used,init=performance.now()
   if(near)runoff(model,u,t,tempo,rig.image.data,dist)
   const ms=performance.now()-init
   return {model,before,used,ms,current:rig.image.data,spineDiff:skeleton.some((x,i)=>x!==rig.image.data[i]),tail:u>14.6}
 }};update.waters=n=>`)
const api=new Function(code+';return {sailboats,makeWildlife,makeWhale,makeOcean,makeWeather}')()
const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,16/9,.16,10500)
const weather=api.makeWeather(T,scene),ocean=api.makeOcean(T,scene,{},cam)
api.sailboats(scene,ocean);api.makeWildlife(T,scene,ocean)
const output=api.makeWhale(T,scene,ocean),audit=output.audit
const {whales,period,close,fallStride,capacity,pose}=audit
for(const t of [0,10.69,11.71,899,1909]){
 output.resetHead(true)
 const original=output.head(t,16/9)
 output.resetHead()
 output.head(t+.25,16/9)
 output.resetHead(true)
 output.resetHead() // watchNature restores its default interactive mode
 assert.deepEqual(output.head(t,16/9),original,'Gallery framing after an interrupted shot')
}
assert.equal(close.fins.length,140);assert.equal(close.flukes.length,198)
const timestamps=[],dist=35,flags=new Set()
let peak=0,peakDrops=0,shown=0,dry=0,errors=0,finite=0,anchored=0,seeks=0,gaps=0,wet=0
function check(w,n,u,wind,range,sample=false){
 const {start,tempo}=period(w,n),t=start+u/tempo
 weather.set(wind,true)
 const {model,before,used,ms,current,spineDiff,tail}=pose(w,n,u,t,tempo,range)
 assert.ok(!spineDiff,'Disturbed bone data')
 assert.ok(used<capacity,'Point budget reached '+used+' '+w.id+' '+u)
 if(range>=134){
    assert.equal(used,before);assert.ok(!model.film?.mesh.visible);dry++;return
 }
 peak=Math.max(peak,used);peakDrops=Math.max(peakDrops,used-before)
 const film=model.film
 if(!film?.mesh.visible)return
 shown++;timestamps.push(ms)
 const tag=(tail?'tail':'fin')+(audit.posture()?'Breach':'Spyhop')
 flags.add(tag)
 const list=tail?close.flukes:close.fins,cols=list.length>>1
 const xyz=film.xyz.array,flow=film.flow.array
 assert.equal(film.mesh.geometry.drawRange.count,12*(cols-1)*(fallStride-1))
 for(let i=0;i<list.length;i++){
  const id=list[i],index=(i%cols*2+(i>=cols?1:0))*fallStride
  for(let j=0;j<3;j++){
    const q=close.row[id]*12+j
    const p=current[q]+close.xyz[id*3]*current[q+3]+close.xyz[id*3+1]*current[q+6]+close.residual[id]*current[q+9]
    errors=Math.max(errors,w.bodyScale*Math.abs(p-xyz[3*index+j]))
  }
  anchored++
  for(let j=0;j<fallStride;j++){
   const l=(index+j)*3,f=(index+j)*4
   const sum=xyz[l]+xyz[l+1]+xyz[l+2]+flow[f]+flow[f+1]+flow[f+2]+flow[f+3]
   finite++
   assert.ok(Number.isFinite(sum))
   if(j&&flow[f+3]>.15){
    wet++
    if(xyz[l+1]>xyz[l-2]+.016)gaps++
   }
  }
 }
 if(!sample)return
 const sum=crypto.createHash('sha256')
 for(const [data,n] of [[xyz,list.length*fallStride*3],[flow,list.length*fallStride*4],[model.pos.array.subarray(before*3),(used-before)*3],[model.size.array.subarray(before*4),(used-before)*4]])sum.update(data.subarray(0,n))
 return sum.digest('hex')
}
for(const w of whales){
 for(const [j,u] of [8.43,9.26,10.41,10.68,11.51,12.06,14.1,15.94,16.47,17.2,18.05,18.91].entries())check(w,j%3-1,u,(w.id+j)%3,dist)
 for(const d of [137,205,483])check(w,0,10.76,1,d)
}
for(let i=0;i<192;i++){
 const w=whales[(i*23)%whales.length],u=(i%2?16:10.12)+(i%11)*.113
 const a=check(w,0,u,1,dist,true)
 check(w,8,15.83,2,dist);check(w,-2,9.5,0,dist)
 const b=check(w,0,u,1,dist,true)
 if(a){assert.equal(a,b);seeks++}
}
for(let j=0;j<288;j++)check(whales[j%57<30?34:2],0,8.42+j*.0314,1,dist)
// The wet surface should be continuous between normal display frames.
// A partly evaluated skeleton must reproduce the exact attachment points.
let maxStep=0,transitions=0
for(let j=0;j<68;j++){
 const w=whales[(7*j)%whales.length],n=(j%3)-1,u=j%2?15.8+.041*(j%19):9.57+.083*(j%21)
 const {start,tempo}=period(w,n),t=start+u/tempo,dt=1/120
 assert.ok(audit.partial(w,n,u,t,u>14.6?1:-1))
 const {model}=pose(w,n,u,t,tempo,dist)
 const {mesh,xyz,flow}=model.film
 if(!mesh.visible)continue
 const p=xyz.array.slice(),v=flow.array.slice()
 pose(w,n,u+dt*tempo,t+dt,tempo,dist)
 if(!mesh.visible)continue
 const len=fallStride*(u>14.6?close.flukes:close.fins).length
 for(let i=0;i<len;i++){
   if(Math.min(v[i*4+3],flow.array[i*4+3])<.1)continue
   const k=i*3,q=xyz.array
   const speed=Math.hypot(q[k]-p[k],q[k+1]-p[k+1],q[k+2]-p[k+2])*w.bodyScale/dt
   maxStep=Math.max(maxStep,speed);transitions++
 }
}
assert.ok(transitions>5000&&maxStep<45,'Discontinuous water surface at '+maxStep+' m/s')
console.log('Motion samples',transitions,'max attached speed',maxStep.toFixed(3),'m/s')
// A paused close-up reuses its buffers, and returns to the same pose
// after changing distance or the camera direction.
output.resetHead(true)
output.head(10.69,16/9)
const frame=output.head(12.76,16/9),view=(k,offset=0)=>{
 cam.position.copy(frame.eye).sub(frame.aim).multiplyScalar(k).add(frame.aim)
 cam.position.x+=offset;cam.fov=frame.fov;cam.lookAt(frame.aim)
 cam.updateProjectionMatrix();cam.updateMatrixWorld();output(12.76,cam)
}
view(1)
const film=whales[frame.id].model.film
assert.ok(film.mesh.visible)
const version=film.xyz.version,held=film.xyz.array.slice()
view(1,.5)
assert.equal(film.xyz.version,version)
view(8)
assert.ok(!film.mesh.visible)
view(1)
assert.ok(film.mesh.visible)
assert.deepEqual(film.xyz.array,held)
if(process.argv.includes('--stress')){
 for(let i=0;i<2514;i++){
  const w=whales[(i*129791)%whales.length],u=8.55+(i*.46215083%1)*3.18,n=(i%11)-5
  weather.set(i%3,true)
  const {start,tempo}=period(w,n),{used,before}=pose(w,n,u,start+u/tempo,tempo,dist)
  assert.ok(used<capacity,'Particle budget reached')
  peak=Math.max(peak,used);peakDrops=Math.max(peakDrops,used-before)
 }
}
assert.equal(flags.size,4);assert.ok(errors<.00002)
assert.ok(seeks>105);assert.ok(gaps<wet*.02)
timestamps.sort((a,b)=>a-b)
console.log('Exposed mesh',Array.from(flags),{shown,anchored,maxErrorMetres:errors,finite,wet,gaps})
console.log('Random seeks',seeks,'distant / no new particles',dry,'peak',peak,'budget',capacity,'peak runoff',peakDrops)
console.log('CPU ms, median and P95',timestamps[timestamps.length>>1].toFixed(3),timestamps[Math.floor(timestamps.length*.95)].toFixed(3))

