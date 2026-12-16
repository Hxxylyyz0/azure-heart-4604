// Validate actual timed trajectories in the coordinate system of each bridge.
// Cars and buses are oriented rectangles, with mirrors and a longitudinal buffer.
const assert=require('node:assert/strict'),fs=require('node:fs')
const T=global.THREE=require('./three.min.js')
process.chdir(__dirname)
global.document={createElement(){return {getContext(){return new Proxy({},{get(){return ()=>{}}})}}}}
const body=['world','ferry','network','seaway','baybus','crossings'].map(q=>fs.readFileSync(q+'.js','utf8')).join('\n')
const {makeNetwork,marineStudio,makeCrossings}=new Function(body+';return {makeNetwork,marineStudio,makeCrossings}')()
const scene=new T.Scene(),kit=marineStudio(T,scene),net=makeNetwork(T,scene),roads=makeCrossings(T,scene,kit,net)
const fleet=roads.shuttles.fleet,TAU=2*Math.PI,c=Math.cos,s=Math.sin,ab=Math.abs,xy=new T.Vector3()
let probes=0,checks=0,lowest=1e4,collisions=0,closest=null,discontinuities=0,waits=0,ramp=0,high=0
const near=net.flow.filter(k=>k.slip||k.y<10&&k.r<1066&&k.r>557)
const duration=+(process.argv[2]||1000),hz=20
for(let f=0;f<6;f++){
 const bus=fleet[f],{a}=bus,C=c(a),S=s(a)
 let prior,run=0,big=0
 for(let j=0;j<duration*hz;j++){
   probes++
   const t=j/hz,{p,dir,yaw}=bus.sample(t),X=p.x,Z=p.z
   if(prior){
     const step=prior.distanceTo(p)*hz
     if(step>14.55)discontinuities++
     high=Math.max(high,step)
     if(step<.03)run++
     else {big=Math.max(big,run/hz);run=0}
   }
   prior=p
   if(![576,634,988.5,1046.5].some(q=>ab(q-X)<8.1))continue
   for(let k of near){
     if(!k.slip&&ab(X-k.r)>6.7)continue
     const angle=k.a+t*k.v
     if(ab(Math.atan2(s(angle-a),c(angle-a)))>.031)continue
     net.follow(angle,k,xy)
     if(xy.y>10.5)continue
     const dx=(xy.x+870)*C-xy.z*S-X,dz=(xy.x+870)*S+xy.z*C-Z
     if(ab(dx)>7.8||ab(dz)>12.1)continue
     checks++
     const vy=angle-a+Math.PI/2,hh=[2.4,2.4,2.4,2.4,3.075,5.3][k.kind],w=k.kind>3?1.19:.955
     let gap=-1e5
     for(const axis of [yaw,yaw+Math.PI/2,vy,vy+Math.PI/2]){
       const vehicle=ab(c(axis-vy))*hh+ab(s(axis-vy))*w
       const envelope=ab(c(axis-yaw))*3.422+ab(s(axis-yaw))*1.373
       gap=Math.max(gap,ab(dx*c(axis)-dz*s(axis))-vehicle-envelope)
     }
     if(gap<0)collisions++
     if(gap<lowest){lowest=gap;closest={t,f,X,Z,dx,dz,yaw,slip:!!k.slip,type:k.kind,speed:k.v*k.r}}
   }
 }
 const count=bus.events.filter(q=>q.wait>.01).length;waits+=count
 console.log('Line',f+1,'yield events',count,'longest stop',big.toFixed(2),'s')
}
console.log(JSON.stringify({duration,hz,probes,checks,lowest,collisions,closest,discontinuities,waits,high}))
assert.ok(checks>0);assert.equal(collisions,0);assert.equal(discontinuities,0)
