// Probe the actual triangle surfaces on both sides of every public crossing.
// No navmesh, physics engine or saved bounds are used for these measurements.
process.chdir(__dirname)
const assert=require('node:assert/strict'),fs=require('node:fs'),T=global.THREE=require('./three.min.js')
global.document={createElement(){return {getContext(){return new Proxy({},{get(){return ()=>{}}})}}}}
const scene=new T.Scene()
const net=new Function(fs.readFileSync('world.js','utf8')+'\n'+fs.readFileSync('network.js','utf8')+';return makeNetwork')()(T,scene)
const grid=new Map(),paint=[]
const cell=(i,j)=>i*4096+j,layer=(x,z)=>grid.get(cell(Math.floor(x/7),Math.floor(z/7)))||[]
const same=(a,b)=>Math.abs(a-b)<.0001
let faces=0
scene.traverse(m=>{
 if(m.isInstancedMesh||m.userData.tier===undefined||!m.geometry)return
 const g=m.geometry,{position:p,panel:t}=g.attributes
 if(!t)return
 const I=g.index.array
 for(let i=0;i<I.length;i+=3){
   const a=I[i],b=I[i+1],c=I[i+2],A=p.getY(a),B=p.getY(b),C=p.getY(c)
   if(Math.max(A,B,C)<6.11||Math.min(A,B,C)>8.415)continue
   const x=p.getX(a),z=p.getZ(a),xx=p.getX(b),zz=p.getZ(b),xxx=p.getX(c),zzz=p.getZ(c)
   const dx=xx-x,dz=zz-z,ex=xxx-x,ez=zzz-z,D=dx*ez-ex*dz
   if(Math.abs(D)<.000001)continue
   const item={x,z,y:A,dx,dz,dy:B-A,ex,ez,ey:C-A,r:1/D,tag:t.getZ(a),name:m.name}
   if(same(item.tag,.187)&&A<6.51){paint.push(item);continue}
   if(same(item.tag,.363))continue
   faces++
   for(let u=Math.floor(Math.min(x,xx,xxx)/7);u<=Math.floor(Math.max(x,xx,xxx)/7);u++){
    for(let v=Math.floor(Math.min(z,zz,zzz)/7);v<=Math.floor(Math.max(z,zz,zzz)/7);v++){
      const k=cell(u,v)
      let row=grid.get(k)
      if(!row)grid.set(k,row=[])
      row.push(item)
    }
   }
 }
})
function highest(x,z,top=6.51){
 let height=-Infinity
 for(let t of layer(x,z)){
   const u=x-t.x,v=z-t.z,a=(u*t.ez-v*t.ex)*t.r,b=(v*t.dx-u*t.dz)*t.r
   if(a<-.000013||b<-.000013||a+b>1.000013)continue
   const h=t.y+a*t.dy+b*t.ey
   if(h<=top&&h>height)height=h
 }
 return height
}
let bridgeChecks=0,errorPeak=0,peak=0,steps=0,maxStep=0,curbs=0,bad=0
const issues=[]
function mark(err){
  bad++
  if(issues.length<11&&!issues.some(q=>q[0]===err[0]&&Math.abs(q.at(-1)-err.at(-1))<.0008))issues.push(err)
}
for(let t of paint){
 for(let [a,b] of [[.28,.36],[.92,.046],[.026,.944],[.021,.018]]){
   const x=t.x+t.dx*a+t.ex*b,z=t.z+t.dz*a+t.ez*b,y=t.y+t.dy*a+t.ey*b,h=highest(x,z,y+.0003)
   const d=y-h
   if(d>.0064||d<.0006)mark(['paint',t.name,x,y,z,d])
   peak=Math.max(d,peak)
 }
}
for(const site of net.landmarks){
 const side=site.r>870?-1:1,u=side*Math.cos(site.a),v=side*Math.sin(site.a)
 const Z=site.kind==='school'?19.71:site.kind==='pool'?-18.2:0
 if(site.kind==='park'){
    for(let z of [-1.29,-.63,0,.63,1.29])for(let i=0;i<=520;i++){
      const a=i/260-1,x=24.83*a,w=z+Math.sin(a*Math.PI)*1.61
      const y=highest(site.position.x+x*u+w*v,site.position.z-x*v+w*u,8.414)
      const A=Math.floor(i/20)/13-1,B=A+1/13
      const expect=6.36+1.81*(1-A*A+(A*A-B*B)*(i%20)/20)
      const err=Math.abs(expect-y)
      if(!Number.isFinite(err)||err>.0006)mark(['timber',site.name,x,w,y,expect,err])
      errorPeak=Math.max(errorPeak,err);bridgeChecks++
    }
 }
 const walk=(lo,hi,z)=>{
   let prev=0
   for(let x=lo;x<=hi;x+=.041){
     // The deck has raised side stringers and rails. Walk between them,
     // then follow the flare to the full width of the street crossing.
     const span=site.kind==='park'?Math.min(1,.81+.19*(x-24.811)/1.4):1,w=z*span
     const y=highest(site.position.x+x*u+w*v,site.position.z-x*v+w*u)
     if(y<6.132||!Number.isFinite(y))mark(['void',site.name,x,z,y])
     if(prev){
        const d=Math.abs(y-prev)
        if(d>.013)mark(['step',site.name,x,z,prev,y,d])
        maxStep=Math.max(maxStep,d)
     }
     prev=y;steps++
   }
   curbs++
 }
 for(let n of [-1.77,-.83,.07,.92,1.731])walk(({hospital:-7.37,park:24.811,school:-4.53,pool:33.98})[site.kind]??37.52,site.r>870?56.43:57.31,Z+n)
 if(site.kind==='hospital')for(let z of [-34,-32,32,34])walk(26.195,50.871,z)
}
console.log({sites:net.landmarks.length,faces,paintTriangles:paint.length,inkTests:paint.length*4,peak,curbs,steps,maxStep,bridgeChecks,errorPeak,bad,issues})
assert(net.landmarks.length===17&&paint.length>1900&&curbs===101&&steps>=100000&&bridgeChecks===15630)
assert.equal(bad,0)
