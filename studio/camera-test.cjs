// Probe the real unsteered camera paths against the meshes in the travel corridors.
// Run from the project root with node studio/camera-test.cjs.
const fs=require('node:fs'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js')
process.chdir(__dirname)
const gradient={addColorStop(){}}
global.document={createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return gradient},createRadialGradient(){return gradient}},{get(t,p){return t[p]??(()=>{})}})
}}}}
const code=['world','weather','koi','seaway','city','network','pier','ferry','baybus','crossings','lifts','rim','scree','islands','sentinels'].map(k=>fs.readFileSync(k+'.js','utf8')).join('\n')
const main=fs.readFileSync('main.js','utf8'),parts=(a,b)=>main.slice(main.indexOf(a),main.indexOf(b,main.indexOf(a)))
const cameras=parts('const sequence=','// The cartographic')+'\n'+parts('function followRail','function limitFree')
const pitch=fs.readFileSync('train.js','utf8').match(/pitch=([.0-9]+)/)[1]
const api=new Function('T',code+'\n'+`
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(50.5,16/9,.16,10500)
 const train={pitch:${pitch}},studio=marineStudio(T,scene),city=makeCity(T,scene)
 const network=makeNetwork(T,scene),bridges=makeCrossings(T,scene,studio,network)
 const lifts=makeLifts(T,studio,bridges),islands=makeIslands(T,scene,studio)
 const guardians=makeSentinels(T,scene,studio),piers=makePiers(T,scene),rail=railway(scene)
 const expo=new T.Scene(),weather=makeWeather(T,expo),lightStreet=makeLightStreet(T,expo)
 let t=0,s=0,film=0,pan=0,tilt=0
 ${cameras}
 return {scene,cam,city,bridges,islands,lifts,wharves,sequence,L,lightStreet,
 follow(dist,narrow){
   s=dist;followRail(narrow,0,0);return cam.position
 },
 cinema(dist,shot,dt,aspect){
   s=dist;t=dt;cam.aspect=aspect;film=12*sequence.indexOf(shot)+dt
   setFilm();return cam.position
 }}
`)(T)
const {cam,city,bridges,islands,scene,wharves,L}=api
scene.updateMatrixWorld(true)
const cells=new Map(),numbers={},errors=new Map(),nearest=new Map(),gap=.224
const unit=4,key=(a,b,c)=>a+2048*b+131072*c
let samples=0,faces=0,tests=0
const probe=(p,name,u)=>{
 assert.ok(Number.isFinite(p.x+p.y+p.z),name+' '+u)
 samples++;numbers[name]=(numbers[name]||0)+1
 const id=key(Math.floor(p.x/unit),Math.floor(p.y/unit),Math.floor(p.z/unit))
 if(!cells.has(id))cells.set(id,[])
 cells.get(id).push({x:p.x,y:p.y,z:p.z,name,u})
}
const rail=L/6
for(let s=0;s<L;s+=.33)for(let n of [0,.25,.5,.75,1])probe(api.follow(s,n),'follow'+n,s)
for(let i=0;i<6;i++)for(let j=0;j<52*30;j++){
 const t=j/30
 probe(city.ring(t,i).eye,'metro'+i,t)
 probe(bridges.bus(t,i).eye,'bus'+i,t)
}
for(const d of bridges.docks)for(let j=0;j<720;j++)probe(d.stroll(j/720).eye,'stairs'+d.i,j/720)
for(let i=0;i<4;i++){
 for(let j=0;j<1024;j++){
   const t=(i*1024+j)/4096*Math.PI*2/.0084
   probe(islands.patrol(t,0,0).eye,'patrol',t)
   probe(islands.patrol(t,0,1).eye,'patrol-mobile',t)
 }
}
for(let id=0;id<3;id++)for(let j=0;j<18000;j++){
 const t=j*.066
 probe(islands.patrolRoad(t,id,0).eye,'fleet'+id,t)
}
for(let shot of [0,1,2,4,6]){
 for(const aspect of [1.778,.5]){
  const points=[...wharves.map(s=>s-25),...Array.from({length:6},(_,i)=>i*rail)]
  for(let j=0;j<=10;j++){
    let dt=j*1.197
    const p=api.cinema(0,shot,dt,aspect)
    let offset=Math.atan2(-p.z,p.x+870)*870
    for(let c of points)for(let k=-45;k<45;k+=.789){
      const s=c+k-offset
      probe(api.cinema(s,shot,dt,aspect),'film'+shot,[s,dt,aspect])
    }
  }
 }
}
for(let shot of [8,11,13,14,15,16,29,30])for(let j=0;j<241;j++){
 let dt=j*.04972;probe(api.cinema(0,shot,dt,1.778),'film'+shot,dt)
}
for(let i=0;i<3;i++)for(let j=0;j<2401;j++)for(let n of [0,.25,.5,.75,1]){
 const t=j/10,pose=api.lightStreet.pose(i,t,n)
 probe(pose.eye,'city-projection'+i,t)
}
const v=new T.Vector3(),samp=new T.Vector3(),q=new T.Vector3(),tri=new T.Triangle(),bb=new T.Box3(),broad=.435
function processMesh(mesh,mat,title){
 const g=mesh.geometry,p=g.attributes.position,id=g.index
 const coords=new Float64Array(p.count*3)
 for(let i=0;i<p.count;i++)v.fromBufferAttribute(p,i).applyMatrix4(mat).toArray(coords,3*i)
 for(let i=0;i<(id?id.count:p.count);i+=3){
  const p0=id?id.getX(i):i,p1=id?id.getX(i+1):i+1,p2=id?id.getX(i+2):i+2
  tri.a.fromArray(coords,3*p0);tri.b.fromArray(coords,3*p1);tri.c.fromArray(coords,3*p2)
  bb.setFromPoints([tri.a,tri.b,tri.c]).expandByScalar(broad)
  const lo=bb.min,hi=bb.max
  if(hi.y<1.1||lo.y>165)continue
  const a0=Math.floor(lo.x/unit),a1=Math.floor(hi.x/unit),b0=Math.floor(lo.y/unit),b1=Math.floor(hi.y/unit),c0=Math.floor(lo.z/unit),c1=Math.floor(hi.z/unit)
  if((a1-a0+1)*(b1-b0+1)*(c1-c0+1)>45000)continue
  faces++
  for(let x=a0;x<=a1;x++)for(let y=b0;y<=b1;y++)for(let z=c0;z<=c1;z++){
    const list=cells.get(key(x,y,z))
    if(!list)continue
    for(const p of list){
      if(!bb.containsPoint(p))continue
      tests++
      samp.copy(p);const d=tri.closestPointToPoint(samp,q).distanceTo(samp)
      if(d<(nearest.get(p.name)?.distance??1e8))nearest.set(p.name,{title,distance:d,at:p.u,pos:[p.x,p.y,p.z]})
      if(d<gap)errors.set(p.name,(errors.get(p.name)||0)+1)
    }
  }
 }
}
const moving=new Set([...islands.crew.fleet,...islands.crew.cars,...bridges.shuttles.fleet.map(({root})=>root)])
const m=new T.Matrix4(),t=new T.Matrix4()
function visit(r,title='track'){
 if(moving.has(r)||/^(青穹环线 · 双向高铁|环城电巴 · |巡游车|冷链配送车|环海巴士)/.test(r.name))return
 if(r.isMesh){
   if(r.isInstancedMesh){
     for(let i=0;i<r.count;i++){r.getMatrixAt(i,m);processMesh(r,t.multiplyMatrices(r.matrixWorld,m),r.name||title)}
   }else processMesh(r,r.matrixWorld,r.name||title)
 }
 for(const child of r.children)visit(child,r.name||title)
}
visit(scene)
console.log({samples,faces,tests,errors:[...errors]})
for(const [k,e] of nearest)console.log(k,e.title,e.distance.toFixed(3),e.at,e.pos.map(x=>x.toFixed(2)))
assert.equal(errors.size,0)
