const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js')
const src=['world','weather','scree','islands','ocean','garden','ferry','life','reserves','wildlife']
 .map(f=>fs.readFileSync(path.join(__dirname,f+'.js'),'utf8')).join('\n')
 .replace('get rayMesh(){',`ageOf,period,state:()=>({ray,turtle,splash,stage,bank,nurseryFish,school}),get rayMesh(){`)
const api=new Function(src+';return {makeOcean,makeWildlife,makeWeather,sailboats,marineLife}')()
const scene=new T.Scene(),weather=api.makeWeather(T,scene),sea=api.makeOcean(T,scene,{},{})
api.sailboats(scene,sea)
const {marineLife}=api,coast=marineLife.rocks.length
const W=api.makeWildlife(T,scene,sea),{sites,ageOf}=W
assert.equal(sites.length,12)
function trace(step){
 const events=[]
 const hear=(name,p,gain)=>{
   assert(['up','down'].includes(name))
   assert(gain>0&&gain<=1)
   assert(p.toArray().every(Number.isFinite))
   events.push([name,p.x,p.y,p.z,gain].join('|'))
 }
 W.sounds(NaN,1,hear);W.sounds(1,1,hear);W.sounds(3,1,hear)
 assert.equal(events.length,0)
 for(let t=0;t<120;t+=step)W.sounds(t,Math.min(120,t+step),hear)
 assert.equal(new Set(events).size,events.length)
 return events.sort()
}
const complete=trace(120)
assert.deepEqual(trace(1/60),complete)
const launch=1.65-.615-.066,land=1.65+.615-.092
for(const [at,gain,name] of [[launch,.95,'up'],[land,1,'down']]){
 let first=0
 W.sounds(at-.01,at+.01,(event,p,v)=>{
   if(v!==gain||event!==name)return
   assert(p.distanceTo(sites[0].origin)<10)
   assert(Math.abs(sea.surface(p.x,p.z,at)-p.y)<1e-9)
   first++
 })
 assert.equal(first,1)
}
console.log('Contact sounds over 120 s at 60 Hz',complete.length,'no duplicates')
const V=T.Vector3,cam=new T.PerspectiveCamera(38,16/9,.16,10500),v=new V(),mat=new T.Matrix4()
const now=()=>performance.now()
const clearance={}
function minimum(name,value,...at){
 if(!clearance[name]||clearance[name].value>value)clearance[name]={value,at}
}
const fmt=x=>Math.round(x*10000)/10000
let count=0,ms=0
function camera(kind,index,t,aspect=16/9){
 const {eye,aim,fov}=W.track({kind,index},t,aspect)
 const d=Math.max(0,Math.min(1,(1.38-aspect)/.89))
 cam.aspect=aspect;cam.fov=fov+19*d
 cam.position.copy(eye).sub(aim).multiplyScalar(1+.32*d).add(aim)
 cam.lookAt(aim);cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 minimum('camera altitude',cam.position.y,t,index,kind)
 const home=sites[index].origin
 const radius=Math.hypot(cam.position.x-home.x,cam.position.z-home.z)
 minimum('camera clearance in reserve',26.7-radius,t,index,kind)
 assert(cam.position.toArray().every(Number.isFinite))
 return {eye,aim,fov}
}
function frame(kind,index,t){
 camera(kind,index,t)
 let start=now()
 W.update(t,cam,scene.userData.skyCycle?.night||0)
 ms+=now()-start;count++
 const {stage}=W.state()
 for(const obj of stage.children)obj.updateMatrixWorld(true)
}
for(const s of sites){
 for(let i=0;i<coast;i++){
   const [x,z,r]=marineLife.rocks[i]
   minimum('shoal vs coast',Math.hypot(s.origin.x+870-x,s.origin.z-z)-r-26.7,s.id,i)
 }
 for(const q of sites)if(q!==s)minimum('reserve spacing',s.origin.distanceTo(q.origin)-53.4,s.id,q.id)
 for(const kind of Object.keys(W.period))for(let i=0;i<80;i++){
   const t=i*1.531
   const shot=W.observe(kind,t)
   assert(Number.isInteger(shot.index))
   assert.deepEqual(W.track(shot,t),shot)
   const due=-ageOf(kind,sites[shot.index],t)
   minimum('lead '+kind,due,t,shot.index)
   minimum('maximum wait '+kind,3.75-due,t,shot.index)
 }
}
frame('manta',0,0)
const {stage,ray,turtle,bank,school,nurseryFish}=W.state()
assert.equal(stage.visible,true)
const shallow=stage.getObjectByName('透水礁岸')
assert.equal(bank.visible,true)
assert.equal(shallow.visible,false)
assert.equal(shallow.layers.mask,bank.layers.mask)
for(const [key,a] of Object.entries(bank.geometry.attributes))assert.equal(a,shallow.geometry.attributes[key])
assert(shallow.geometry.index.count>0&&shallow.geometry.index.count<bank.geometry.index.count*.3)
assert(shallow.geometry.index.array.every(i=>i<bank.geometry.attributes.position.count))
scene.userData.temporalFrame=true
W.update(0,cam)
assert(shallow.visible&&!bank.visible)
const former=cam.position.y
cam.position.y=-1
W.update(0,cam)
assert(bank.visible&&!shallow.visible)
cam.position.y=former
scene.userData.temporalFrame=false
W.update(0,cam)
assert(!shallow.visible&&bank.visible)
console.log('Triangles · bank and through-water surface',bank.geometry.index.count/3,shallow.geometry.index.count/3)
const m=new T.Matrix4(),b=new T.Matrix4(),point=new V(),center=new V()
const N=512,scale=10,top=new Float32Array(N*N).fill(-100)
function raster(geo){
 const p=geo.attributes.position.array,idx=geo.index.array
 for(let j=0;j<idx.length;j+=3){
   const a=idx[j]*3,b=idx[j+1]*3,c=idx[j+2]*3
   const y=Math.max(p[a+1],p[b+1],p[c+1])
   const x0=Math.floor(scale*Math.min(p[a],p[b],p[c])+N/2),x1=Math.floor(scale*Math.max(p[a],p[b],p[c])+N/2)
   const z0=Math.floor(scale*Math.min(p[a+2],p[b+2],p[c+2])+N/2),z1=Math.floor(scale*Math.max(p[a+2],p[b+2],p[c+2])+N/2)
   for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)top[z*N+x]=Math.max(top[z*N+x],y)
 }
}
raster(bank.geometry)
const matrix=new T.Matrix4()
function envelope(mesh,kind,index,t,step=5,near=false){
 const p=mesh.geometry.attributes.position.array
 if(mesh.parent===stage)matrix.copy(mesh.matrix)
 else matrix.multiplyMatrices(turtle.root.matrix,mesh.matrix)
 const e=matrix.elements
 const eq=new T.Matrix4().multiplyMatrices(stage.matrix,matrix)
 const lens=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).multiply(eq)
 let minY=99,minRad=99,border=99
 for(let j=0;j<p.length;j+=step*3){
   const x=p[j],y=p[j+1],z=p[j+2]
   const X=e[0]*x+e[4]*y+e[8]*z+e[12],Y=e[1]*x+e[5]*y+e[9]*z+e[13],Z=e[2]*x+e[6]*y+e[10]*z+e[14]
   minY=Math.min(minY,Y-top[Math.floor(Z*scale+N/2)*N+Math.floor(X*scale+N/2)])
   minRad=Math.min(minRad,26.7-Math.hypot(X,Z))
   if(mesh===ray.mesh&&z>1.82)continue
   if(near){
     point.set(x,y,z).applyMatrix4(lens)
     const gap=1-Math.max(Math.abs(point.x),Math.abs(point.y))
     if(gap<border){
       border=gap
       minimum(kind+' '+(Math.abs(point.x)>Math.abs(point.y)?'x':'y')+' frame '+fmt(cam.aspect),
         gap,index,t,mesh.name,fmt(ageOf(kind,sites[index],t)),fmt(point.x),fmt(point.y),fmt(x),fmt(y),fmt(z))
     }
   }
 }
 minimum(kind+' above bed',minY,index,t)
 minimum(kind+' radius',minRad,index,t)
 if(near)minimum(kind+' frame '+fmt(cam.aspect),border,index,t,mesh.name)
}
function shoals(index,t){
 const all=[]
 for(const schoolMesh of nurseryFish.schools){
   for(let i=0;i<schoolMesh.count;i++){
     schoolMesh.getMatrixAt(i,m)
     const v=new V().setFromMatrixPosition(m)
     const r=m.getMaxScaleOnAxis()*.154
     for(const [other,r2] of all)minimum('reef fish spacing',v.distanceTo(other)-r-r2,index,t)
     minimum('reef fish vs turtle',v.distanceTo(turtle.root.position)-r-1.15,index,t)
     minimum('reef fish vs manta',v.distanceTo(ray.mesh.position)-r-3.78,index,t)
     minimum('reef fish above bed',v.y-r-top[Math.floor(v.z*scale+N/2)*N+Math.floor(v.x*scale+N/2)],index,t)
     all.push([v,r])
   }
 }
 const fish=school.fish,positions=[]
 for(let i=0;i<fish.count;i++){
   fish.getMatrixAt(i,m)
   const v=new V().setFromMatrixPosition(m)
   for(const q of positions)minimum('winged fish spacing',v.distanceTo(q)-.85,index,t)
   positions.push(v)
   minimum('winged fish radius',26.7-v.length()-.48,index,t)
   minimum('winged fish above bed',v.y-.16-top[Math.floor(v.z*scale+N/2)*N+Math.floor(v.x*scale+N/2)],index,t)
 }
 minimum('manta vs turtle',turtle.root.position.distanceTo(ray.mesh.position)-1.39-3.79,index,t)
}
stage.updateMatrix()
const step=Number(process.argv[2]||.45),runs=Number(process.argv[3]||1)
for(let cycle=0;cycle<runs;cycle++){
weather.set((cycle+1)%3,true)
for(const site of sites){
 const {id}=site
 const jump=-ageOf('manta',site,0)+cycle*W.period.manta
 for(let n=0;n<=Math.ceil(W.period.manta/step)+22;n++){
   const t=jump+(n<22?(n-11)*.074:(n-22)*step)
   frame('manta',id,t)
   stage.updateMatrix()
   shoals(id,t)
   for(const aspect of [16/9,390/844]){
     camera('manta',id,t,aspect)
     envelope(ray.mesh,'manta',id,t,5,true)
     camera('turtle',id,t,aspect)
     for(const child of turtle.root.children)envelope(child,'turtle',id,t,9,true)
     camera('flyingfish',id,t,aspect)
   }
 }
}
}
function fingerprint(kind,index,t){
 frame(kind,index,t)
 const {splash,stage,ray,school}=W.state()
 return [stage.position.toArray(),ray.mesh.matrix.toArray(),Array.from(ray.mesh.geometry.attributes.position.array),
   Array.from(school.fish.instanceMatrix.array.slice(0,16*school.fish.count)),splash.dots.geometry.drawRange.count]
}
const A=fingerprint('manta',0,1.72)
frame('turtle',7,608.1);frame('flyingfish',1,33.61)
assert.deepEqual(fingerprint('manta',0,1.72),A)
for(const [name,{value,at}] of Object.entries(clearance))console.log(name,fmt(value),at)
console.log('Average CPU update',fmt(ms/count),'ms',count,'frames')
assert(clearance['shoal vs coast'].value>=0)
assert(clearance['camera altitude'].value>1.45)
assert(clearance['camera clearance in reserve'].value>0)
for(const name of ['manta','turtle','winged fish']){
 assert(clearance[name+' above bed'].value>0,name+' above bed')
 assert(clearance[name+' radius'].value>0,name+' radius')
}
for(const name of ['manta vs turtle','reef fish vs turtle','reef fish vs manta','reef fish spacing','reef fish above bed','winged fish spacing'])assert(clearance[name].value>0,name)
for(const kind of ['manta','turtle'])for(const aspect of [16/9,390/844]){
 assert(clearance[kind+' frame '+fmt(aspect)].value>-.05,kind+' framing')
}
console.log('PASS')
