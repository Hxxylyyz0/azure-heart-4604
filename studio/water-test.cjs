// Repeat the vertex shader's unsmoothed near-field orbital displacement,
// compare it to the inverse waterline used by hulls, fins, and spray.
// This measures the analytic field, not raster interpolation or distant LOD.
const fs=require('node:fs'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js')
process.chdir(__dirname)
const builder=new Function(['world','weather','ocean'].map(id=>fs.readFileSync(id+'.js','utf8')).join('\n')+';return {rng,makeWeather,makeOcean}')
const {rng,makeWeather,makeOcean}=builder(),scene=new T.Scene(),weather=makeWeather(T,scene),cam=new T.PerspectiveCamera()
const ocean=makeOcean(T,scene,{},cam)
const wind=weather.wind,shader=ocean.mesh.material.vertexShader
const packets=Array.from(shader.matchAll(/rollWave\(vec2\(([^)]+)\),(.+?),p,t,range,/g),s=>(s[1]+','+s[2]).split(',').map(Number))
assert.equal(packets.length,9)
for(const [nx,nz,k,w,a] of packets){
 assert.ok(Math.abs(nx*nx+nz*nz-1)<1e-9&&Math.abs(w*w-9.81*k)<1e-9&&a>0)
}
let rms=0,total=0
for(let state=0;state<3;state++){
 weather.set(state,true);weather.tick(-140);weather.tick(0)
 assert.equal(wind.value,[.55,1,1.22][state])
 let y2=0,err2=0,largest=0,speed=0,crest=-Infinity,trough=Infinity,random=rng(7411),differences=[]
 const positions=22000
 for(let j=0;j<positions;j++){
   const az=random()*2*Math.PI,radius=559+random()*1640,t=random()*600
   let x=radius*Math.cos(az)-870,z=radius*Math.sin(az)
   const q=Math.max(0,Math.min(1,(radius-1195)/156))
   const fetch=(.2+.7*wind.value)*(1+.246*q*q*(3-2*q))
   let u=x,v=z,y=0
   for(const [nx,nz,k,w,a,ph] of packets){
     const f=(x*nx+z*nz)*k-t*w+ph,d=1.45*a*fetch*Math.cos(f)
     u+=nx*d;v+=nz*d;y+=a*fetch*Math.sin(f)
   }
   const water=ocean.surface(u,v,t),err=Math.abs(water-y)
   assert.ok(Number.isFinite(err))
   largest=Math.max(largest,err);err2+=err*err;differences.push(err)
   speed+=(ocean.surface(u,v,t+.05)-water)**2/.0025
   y2+=water*water;crest=Math.max(crest,water);trough=Math.min(trough,water)
   assert.equal(ocean.surface(u,v,t),water)
 }
 total+=positions
 const value=Math.sqrt(y2/positions),error=Math.sqrt(err2/positions)
 differences.sort((a,b)=>a-b)
 const p99=differences[Math.floor(.99*positions)]
 console.log(['晴空','海风','阵雨'][state],{samples:positions,trough,crest,rmsMetres:value,rmsMetresPerSec:Math.sqrt(speed/positions),reconstructionRms:error,reconstructionP99:p99,reconstructionMax:largest})
 assert.ok(value>rms&&crest>0&&trough<0&&speed/positions>.035)
 rms=value
 assert.ok(error<.0001&&p99<.0004&&largest<.012)
}
for(const pair of [[0,1],[1,2],[2,1],[1,0],[2,0],[0,2]]){
 const [a,b]=pair
 weather.tick(0);weather.set(a,true);weather.set(b)
 let old=wind.value
 for(let i=0;i<=180;i++){
  weather.tick(i/60);assert.ok((b-a)*(wind.value-old)>=-1e-10)
  assert.ok(Math.abs(wind.value-old)<.009);old=wind.value
  assert.ok(weather.rain.value>=0&&weather.rain.value<=1)
 }
 assert.equal(+(wind.value.toFixed(3)),[.55,1,1.22][b])
}
console.log('Verified '+total+' analytic waterline positions, 9 wave packets, 6 changes of weather, stable when paused.')
