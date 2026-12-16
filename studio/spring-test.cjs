// The water, jets and spray all use metres. Test the stored vertex attributes
// independently so the hand-authored stages cannot quietly drift apart.
process.chdir(__dirname)
const fs=require('node:fs'),assert=require('node:assert/strict'),T=require('./three.min.js')
const water=new Function(fs.readFileSync('sports.js','utf8')+';return springGardens')()
let paths=0,points=0,samples=0,min=100,max=0,risers=0,plates=0
const Y=6.27,kit={}
for(const id of [3,32,33,34,35,36]){
 let jet
 const layer={panel(a,b,c,d,tint,tag){
   for(let p of [a,b,c,d])if(p)assert(Number.isFinite(p.x+p.y+p.z))
   if(tag===10&&Math.abs(a.y-Y-.148)<.013)plates++
 }}
 water(T,{value:39.2},{value:.75},{},kit,layer,(m,f,name,dist)=>{if(name==='喷泉'){jet=m;assert(dist>100)}},id,Y)
 const [stream,drops]=jet.children
 assert(stream.isMesh&&drops.isPoints&&stream.renderOrder<drops.renderOrder)
 const {position:p,normal:n,currentPath:q}=stream.geometry.attributes
 const {position:d,seed,chroma}=drops.geometry.attributes
 assert.equal(p.count,9*55*7);assert.equal(d.count,9*153);assert.equal(n.count,p.count)
 for(let j=0;j<9;j++){
   let off=j*55*7,o=j*153
   const h=d.getY(o),start=d.getX(o),theta=d.getZ(o)
   const expected=Math.sqrt(9.81/(8*h))
   let last=-1
   for(let k=0;k<55;k++){
     let i=off+7*k,r=k/54
     const v=new T.Vector3().fromBufferAttribute(p,i)
     assert.ok(Math.abs(q.getZ(i)-expected)<1e-6)
     assert(Math.abs(q.getX(i)-r)<1e-6)
     assert(Math.abs(v.y-Y-.081-.21*(1-r)-4*h*r*(1-r))<2e-6)
     const rad=Math.hypot(v.x-2.41,v.z+10.86)
     assert(Math.abs(rad-start-(4.02-start)*r)<2e-6&&rad>last)
     last=rad
     for(let k=0;k<7;k++){
       const m=new T.Vector3().fromBufferAttribute(n,i+k)
       assert(Math.abs(m.length()-1)<1e-6)
       const dir=new T.Vector3((4.02-start)*Math.cos(theta),4*h*(1-2*r)-.21,(4.02-start)*Math.sin(theta)).normalize()
       assert(Math.abs(m.dot(dir))<2e-6)
       points++
     }
   }
   for(let k=0;k<153;k++){
     const i=o+k,E=Math.abs(seed.getY(i)),out=Math.max(0,Math.cos(seed.getZ(i)-theta)),radius=4.02
     assert(Math.abs(seed.getW(i)-expected)<1e-6&&E>0)
     const limit=Math.sqrt(4.357**2-radius**2+(radius*out)**2)-radius*out
     let mist=seed.getY(i)<0
     for(let t=0;t<=20;t++){
       const a=t*.05
       const f=Math.min(1,Math.max(0,(a-.09)/.48))
       const spread=mist?a*Math.min(.243+.717*E,limit):(.036+(.019+.208*E)*a)*f*f*(3-2*f)
       const center=mist?radius:start+(radius-start)*a
       const r=Math.hypot(center*Math.cos(theta)+spread*Math.cos(seed.getZ(i)),center*Math.sin(theta)+spread*Math.sin(seed.getZ(i)))
       const hop=(.07+E*.59)*(.72+.36*chroma.getX(i))
       const y=mist?4*hop*a*(1-a):.21*(1-a)+4*h*a*(1-a)+.09*E*Math.sin(seed.getZ(i))*a*(1-a*a)
       min=Math.min(min,4.412-r-.57*chroma.getY(i))
       assert(y>=-1e-6&&Math.abs(y)<4.42)
       if(t===20)assert(Math.abs(y)<1e-6)
       max=Math.max(max,y)
       samples++
     }
     if(mist)risers++
   }
   paths++
 }
}
assert(min>.02&&max>3.6&&plates>400&&risers===79*54)
console.log({gardens:6,paths,points,risers,samples,peak_m:max,margin_mm:min*1000})
const {tidalMetalwork,pondBotany,promenadeShoal}=new Function(fs.readFileSync('sports.js','utf8')+';return {tidalMetalwork,pondBotany,promenadeShoal}')()
let room=Infinity,carved=0
for(let id of [32,33,35,36])for(let fine of [true,false]){
 const g=tidalMetalwork(T,id,Y,fine),p=g.getAttribute('position'),star=id===32||id===36,start=star?2.44:1.38,peak=star?1.31:1.83
 assert(g.index.count>1900)
 for(let j=0;j<p.count;j++){
   const r=Math.hypot(p.getX(j)-2.41,p.getZ(j)+10.86),a=(r-start)/(4.02-start)
   if(a<0||a>1)continue
   const b=p.getY(j)-Y-.081-(.21*(1-a)+4*peak*a*(1-a))
   assert(Number.isFinite(b))
   room=Math.min(room,b);carved++
 }
}
assert(room>.48&&carved>4800)
console.log({carved,jetMargin:room})

const S=Math.sin,C=Math.cos
let fishTrials=0,plantCount=0,petals=0,closest=99,dry=90,waterDepth=4.8,nearest=55
const V=(x,z)=>({x,z})
const shore=(x,z,phase)=>{
  const a=Math.atan2(-z/22.6,x/18.87)
  return 18.87*(1+.08*C(4*a+phase)+.058*S(3*a+.7*phase)-Math.hypot(x/18.87,z/22.6))
}
for(const [id,sector] of [[3,3],[32,5],[33,1],[34,7],[35,15],[36,19]]){
 let shoal
 const phase=sector*1.16
 const pads=pondBotany(T,{panel(a,b,c,d,tint,tag){if(tag===21)petals++;for(let p of [a,b,c,d])if(p)assert(Number.isFinite(p.x+p.y+p.z))},beam(){}},id,sector,Y)
 plantCount+=pads.length
 for(const p of pads)assert(shore(p.x,p.z,phase)>p.r)
 promenadeShoal(T,id,Y,{},kit,{}, {},m=>shoal=m.geometry)
 const {run,school,position}=shoal.attributes
 assert.equal(shoal.instanceCount,9)
 const head=position.array.reduce((h,v,i)=>i%3===1?Math.max(h,v):h,0)
 for(let t=0;t<360;t+=.25){
   const all=[]
   for(let j=0;j<run.count;j++){
     const seed=school.getX(j),size=run.getW(j),omega=run.getZ(j)
     const angle=run.getX(j)+omega*t+.133*S(.389*t+seed)+.08*S(.262*t+1.32*seed)
     const rad=a=>run.getY(j)+.143*S(2*a+seed)+.098*C(4*a-seed)
     const path=a=>V(7.254+rad(a)*C(a),10.126+rad(a)*S(a))
     const center=path(angle),q=path(angle+.003),p=path(angle-.003)
     const k=Math.sign(omega)*size/Math.hypot(q.x-p.x,q.z-p.z),dx=(q.x-p.x)*k,dz=(q.z-p.z)*k
     const seq=[]
     for(let dl of [-.5,-.21,0,.21,.446]){
       const x=center.x+dl*dx,z=center.z+dl*dz
       const d=Math.hypot((x+3.14)/6.63,(z-12.15)/4.37)
       closest=Math.min(closest,(d-1)*4.37)
       dry=Math.min(dry,shore(x,z,phase))
       seq.push(V(x,z))
     }
     for(let q of all)for(let a of q)for(let b of seq)nearest=Math.min(nearest,Math.hypot(a.x-b.x,a.z-b.z))
     all.push(seq)
     waterDepth=Math.min(waterDepth,school.getZ(j)+.053*S(.816*t+1.637*seed)-head*size)
     fishTrials++
   }
 }
}
console.log({fishTrials,plantCount,petals,closest,dry,waterDepth,nearest})
assert(closest>.21&&dry>.25&&waterDepth>.027&&nearest>.12)

