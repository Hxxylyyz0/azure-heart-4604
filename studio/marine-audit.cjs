// Run node studio/marine-audit.cjs [wildlife cycles]. No browser is required.
// Actual Three.js transforms, mooring tracks, waves, ferry dwell positions,
// dolphin jumps and whale feeding patches are sampled independently of the eye.
// The single-file application contains none of the probes used by this script.
const fs=require('node:fs'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js')
process.chdir(__dirname)
const gradient={addColorStop(){}}
global.document={createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return gradient},createRadialGradient(){return gradient},measureText(s){return {width:s.length*20}}},{get(t,p){return t[p]??(()=>{})}})
}}}}
const cycleCount=Number(process.argv[2]||80)
const names=['weather','world','seaway','pier','ferry','network','rim','scree','islands','baybus','crossings','sentinels','ocean','garden','reserves','life','wildlife','whale','dolphins']
const code=names.map(k=>{
 let src=fs.readFileSync(k+'.js','utf8')
 function probe(token,extra){
   assert.ok(src.includes(token),'probe '+k+' needs updating')
   src=src.replace(token,extra+'\n'+token)
 }
 if(k==='whale')probe(' update.waters=n=>',' update.audit={whales,period,place,spine,frames,close,distant,spineCount,pose:()=>({worldX,worldZ,stretch})}')
 if(k==='dolphins')probe('  update.observe=function(t){','  update.audit={schools,formation}')
 if(k==='life'){
   probe(' return function(t,cam){',' scene.userData.anchors=fleet')
   src=src.replace('distanceTo(cam.position)<760','distanceTo(cam.position)<9999')
 }
 if(k==='ferry')probe(' update.pose=(t,i)=>',' update.audit={craft,pose}')
 return src
}).join('\n')
const api=new Function(code+';return {at,makeNetwork,makeIslands,makePiers,makeFerries,marineStudio,makeCrossings,railway,wharves,makeGarden,makeSentinels,makeOcean,marineLife,sailboats,makeWildlife,makeWhale,makeDolphins}')()
const V=T.Vector3,scene=new T.Scene(),kit=api.marineStudio(T,scene)
const ocean=api.makeOcean(T,new T.Scene(),{},{})
const net=api.makeNetwork(T,scene)
const islands=api.makeIslands(T,scene,kit)
const bridges=api.makeCrossings(T,scene,kit,net)
api.makeGarden(T,scene,ocean);api.makePiers(T,scene);api.makeSentinels(T,scene,kit)
const track=new T.Group();track.name='Railway';scene.add(track);api.railway(track)
const ferries=api.makeFerries(T,scene,ocean),{craft,pose}=ferries.audit
const mobile=new T.Scene(),sails=api.sailboats(mobile,ocean)
api.makeWildlife(T,mobile,ocean)
const whalesAt=api.makeWhale(T,mobile,ocean),dolphinsAt=api.makeDolphins(T,mobile,ocean)
const {whales,period,place,spine,frames,close,distant,spineCount,pose:whalePose}=whalesAt.audit
const {schools,formation}=dolphinsAt.audit
const anchors=mobile.userData.anchors
assert.equal(anchors.length,18);assert.equal(craft.length,4)
const exclude=new Set([...islands.crew.cars,...islands.crew.fleet,...bridges.shuttles.fleet.map(b=>b.root)])
for(const bay of craft){exclude.add(bay.vessel);exclude.add(bay.spray)}
scene.updateMatrixWorld(true)
// Grid cells in metres. Keep vertical faces and bridge undersides.
// Rail sleepers and structural piles are instanced, so unpack their transforms.
const dim=13,cells=new Map(),slices={},bounds=new T.Box3(),id=(i,j)=>i*10000+j
const instance=new T.Matrix4(),world=new T.Matrix4(),vertex=new V()
let triCount=0,stamp=0
const index=x=>Math.floor(x/dim)
function ingest(g,m,name){
 if(!g.boundingBox)g.computeBoundingBox()
 bounds.copy(g.boundingBox).applyMatrix4(m)
 if(bounds.min.y>36||bounds.max.y< -1.9)return
 const {position:p}=g.attributes,idx=g.index,a=new Float64Array(3*p.count)
 for(let i=0;i<p.count;i++)vertex.fromBufferAttribute(p,i).applyMatrix4(m).toArray(a,i*3)
 for(let k=0;k<(idx?idx.count:p.count);k+=3){
   const i=3*(idx?idx.getX(k):k),j=3*(idx?idx.getX(k+1):k+1),l=3*(idx?idx.getX(k+2):k+2)
   const y=a[i+1],v=a[j+1],h=a[l+1],lo=Math.min(y,v,h),hi=Math.max(y,v,h)
   if(lo>36||hi< -1.9)continue
   const x=a[i],z=a[i+2],u=a[j],w=a[j+2],b=a[l],c=a[l+2]
   const left=Math.min(x,u,b),right=Math.max(x,u,b),back=Math.min(z,w,c),front=Math.max(z,w,c)
   const r=Math.hypot((left+right)/2+870,(back+front)/2),pad=Math.hypot(right-left,front-back)/2
   if(r+pad<640||r-pad>1800||(r-pad>968&&r+pad<1180))continue
   const entry={stamp:0,name,left,right,back,front,lo,hi,x,y,z,u,v,w,b,h,c}
   slices[name]=(slices[name]||0)+1;triCount++
   for(let i=index(left);i<=index(right);i++)for(let j=index(back);j<=index(front);j++){
     const key=id(i,j)
     if(!cells.has(key))cells.set(key,[])
     cells.get(key).push(entry)
   }
 }
}
function collect(root,name='Coast',rail=false){
 if(exclude.has(root))return
 name=root.name||name;rail=rail||root===track
 if(root.isMesh){
   if(root.isInstancedMesh&&rail){
     for(let i=0;i<root.count;i++){
       root.getMatrixAt(i,instance);ingest(root.geometry,world.multiplyMatrices(root.matrixWorld,instance),name)
     }
   }else if(!rail&&!root.isInstancedMesh)ingest(root.geometry,root.matrixWorld,name)
 }
 for(const m of root.children)collect(m,name,rail)
}
collect(scene)
console.log('Waterfront static triangles',triCount,'cells',cells.size)
let tests=0
function nearby(x0,x1,y0,y1,z0,z1,f){
 stamp++
 for(let i=index(x0);i<=index(x1);i++)for(let j=index(z0);j<=index(z1);j++){
   const list=cells.get(id(i,j))
   if(!list)continue
   for(const q of list){
     if(q.stamp===stamp)continue
     q.stamp=stamp
     if(q.left>x1||q.right<x0||q.hi<y0||q.lo>y1||q.back>z1||q.front<z0)continue
     tests++
     if(f(q))return q.name
   }
 }
}
const issue=new Map(),fmt=q=>Math.round(q*1000)/1000
function problem(key,...pt){
 const record=issue.get(key)||{n:0,examples:[]}
 record.n++
 if(record.examples.length<2)record.examples.push(pt.map(fmt))
 issue.set(key,record)
}
const tri=new T.Triangle(),inv=new T.Matrix4()
function transformed(q,m){
 tri.a.set(q.x,q.y,q.z).applyMatrix4(m)
 tri.b.set(q.u,q.v,q.w).applyMatrix4(m)
 tri.c.set(q.b,q.h,q.c).applyMatrix4(m)
}
function screen(part,cube){
 const {min:l,max:r}=bounds.copy(cube).applyMatrix4(part.matrixWorld)
 inv.copy(part.matrixWorld).invert()
 return nearby(l.x,r.x,l.y,r.y,l.z,r.z,q=>{
   transformed(q,inv)
   return cube.intersectsTriangle(tri)
 })
}
const eye=new V(-870,0,0),cam={position:eye}
const step=.05,stats={leg:0,waiting:0,sailing:0,dolphin:0,whale:0}
const stopGap=Array.from(craft,()=>[Infinity,Infinity])
const berthTime=Array.from(craft,()=>[0,0])
const travel=Array.from(craft,()=>({p:null,speed:0}))
const hulls=craft.map(b=>{
 const g=b.vessel.children[0].geometry;g.computeBoundingBox()
 return g.boundingBox.clone()
})
for(let k=0;k<=1600;k++){
 const time=k*step
 ferries(time,0,cam)
 for(let [i,bay] of craft.entries()){
   const {x,z,sp}=pose(time,i),m=bay.vessel
   if(!bay.bay.visible)throw Error('ferry not sampled')
   m.updateMatrixWorld(true)
   const cube=hulls[i],hit=screen(m,cube)
   if(hit)problem('ferry '+i+' '+hit,time,x,z)
   const leg=travel[i]
   if(leg.p){
     const speed=m.position.distanceTo(leg.p)/step
     if(speed>8.1)problem('ferry speed '+i,time,speed)
     leg.speed=Math.max(leg.speed,speed)
   }
   leg.p=m.position.clone()
   if(sp===0){
     stats.waiting++
     const shore=x<-120
     berthTime[i][+shore]+=step
     bounds.copy(cube).applyMatrix4(m.matrix)
     const gap=shore?bounds.min.x-(-185+.325):-29.986-bounds.max.x
     stopGap[i][+shore]=Math.min(gap,stopGap[i][+shore])
   }else stats.leg++
 }
}
console.log('Ferry minimum clearance at rail and city quays (m)',stopGap.map(g=>g.map(fmt)))
for(const pair of stopGap)assert.ok(pair.every(g=>g>.08&&g<.35))
for(const pair of berthTime)assert.ok(pair.every(t=>t>8.89))
console.log('Ferry max speed (m/s)',travel.map(p=>fmt(p.speed)))
const moorings=anchors.map(q=>api.at(q.s,q.x))
let swing=0,separation=Infinity,landing=Infinity
for(const [i,p] of moorings.entries()){
 for(let j=0;j<i;j++)separation=Math.min(separation,p.distanceTo(moorings[j]))
 for(const bay of craft){
   const q=p.clone().applyMatrix4(inv.copy(bay.bay.matrixWorld).invert())
   // This is a bounding strip of the entire curved route, not just a frame.
   const dx=Math.max(0,-185-q.x,q.x+29.9),dz=Math.max(0,Math.abs(q.z)-8.1)
   landing=Math.min(landing,Math.hypot(dx,dz))
 }
}
const boatBounds=anchors.map(({boat})=>{
 const p=boat.geometry.attributes.position
 // Only the hull, deck and rigging are solid. The last 80 triangles are foam.
 const b=new T.Box3()
 for(let j=0;j<p.count-3*80;j++)b.expandByPoint(vertex.fromBufferAttribute(p,j))
 return b
})
function sailAt(t){
 sails(t,cam)
 for(let {boat} of anchors)boat.updateMatrixWorld(true)
}
for(let k=0;k<2*Math.PI/.044/step;k++){
 const t=k*step
 sailAt(t)
 for(let [i,{boat}] of anchors.entries()){
   assert.ok(boat.visible)
   const hit=screen(boat,boatBounds[i])
   if(hit)problem('sail '+i+' '+hit,t,boat.position.x,boat.position.z)
   const p=moorings[i],b=boatBounds[i]
   for(let k=0;k<8;k++){
     const u=vertex.set(k&1?b.max.x:b.min.x,k&2?b.max.y:b.min.y,k&4?b.max.z:b.min.z).applyMatrix4(boat.matrixWorld)
     swing=Math.max(swing,Math.hypot(u.x-p.x,u.z-p.z))
   }
   stats.sailing++
 }
}
console.log('Sailboat swing (m)',fmt(swing),'nearest anchors',fmt(separation),'nearest ferry strip',fmt(landing))
assert.ok(swing<21&&separation>2*swing&&landing>swing)
// The visible animal and water are in world space, not screen space.
// First use an envelopment disc for each feeding patch. When that disc
// reaches a quay or reef, tighten it to spheres along the bent whale spine.
function wetNear(x,z,r,lo=-1.42,hi=7.85){
 return nearby(x-r,x+r,lo,hi,z-r,z+r,q=>{
   function edge(a,b,c,d){
     const u=c-a,v=d-b,l=(x-a)*u+(z-b)*v,m=u*u+v*v
     const f=m?Math.max(0,Math.min(1,l/m)):0
     return (x-a-u*f)**2+(z-b-v*f)**2<r*r
   }
   if(edge(q.x,q.z,q.u,q.w)||edge(q.u,q.w,q.b,q.c)||edge(q.b,q.c,q.x,q.z))return true
   const side=(a,b,c,d)=>(x-a)*(d-b)-(z-b)*(c-a)
   const a=side(q.x,q.z,q.u,q.w),b=side(q.u,q.w,q.b,q.c),c=side(q.b,q.c,q.x,q.z)
   return (a>0&&b>0&&c>0)||(a<0&&b<0&&c<0)
 })
}
const closest=(x,z,r)=>moorings.findIndex(v=>(v.x-x)**2+(v.z-z)**2<r*r)
const radius=new Float32Array(frames.length),wingSections=new Map()
for(const {xyz,row,residual} of [close,distant])for(let i=0;i<row.length;i++){
 const j=row[i]
 if(j>=spineCount){
   if(!wingSections.has(j))wingSections.set(j,new T.Box3())
   wingSections.get(j).expandByPoint(vertex.set(xyz[3*i],xyz[3*i+1],residual[i]))
   continue
 }
 radius[j]=Math.max(radius[j],Math.hypot(xyz[3*i],xyz[3*i+1],residual[i]))
}
const swept=[]
for(let j=0;j<spineCount;j+=6){
 const k=Math.min(j+5,spineCount-1)
 swept.push([(j+k)>>1,Math.max(...radius.slice(j,k+1))+.32,0,0,0])
}
// The pectoral bones pivot at the shoulder. Enclose each section in its
// own sphere and transform its *centre* by the same matrix as the GPU.
// Using the shoulder as centre instead sweeps a fictitious 44 m ball.
for(const [j,box] of wingSections){
 const sphere=box.getBoundingSphere(new T.Sphere())
 swept.push([j,sphere.radius+.31,...sphere.center.toArray()])
}
const narrow={dolphin:0,whale:0}
const events=[],leaps=[],variety=whales.map(()=>new Set())
for(let n=0;n<cycleCount;n++){
 for(let w of whales){
   const angle=place(w,n),{worldX:x,worldZ:z,stretch}=whalePose(),{start,tempo}=period(w,n)
   const A=Math.cos(angle)*stretch,B=Math.sin(angle)*stretch
   if(!api.marineLife.clear(x,z,35))problem('whale invalid anchor',w.id,n,x,z)
   events.push({id:w.id,x,z,begin:start+7.5/tempo,end:start+19.85/tempo})
   variety[w.id].add(fmt(x)+','+fmt(z))
   stats.whale++
   const mooring=closest(x,z,35+swing),shore=wetNear(x,z,35,-1.42,36)
   if(mooring<0&&!shore)continue
   narrow.whale++
   let tested=false
   for(let k=0;k<=65&&!tested;k++){
     const u=7.5+k*.19,t=start+u/tempo
     spine(u,t)
     if(mooring>=0)sailAt(t)
     for(const [j,rad,dx,dy,dz] of swept){
       const f=frames[j],r=rad*stretch
       const U=f[0]+dx*f[3]+dy*f[6]+dz*f[9],W=f[2]+dx*f[5]+dy*f[8]+dz*f[11]
       const X=x+U*A+W*B,Z=z+W*A-U*B,Y=(f[1]+dx*f[4]+dy*f[7]+dz*f[10])*stretch
       if(Y+r< -1.42)continue
       const hit=shore&&wetNear(X,Z,r,Y-r,Y+r)
       if(hit){problem('whale '+w.id+' '+hit,t,n,X,Z);tested=true;break}
       if(mooring>=0){
         const boat=anchors[mooring].boat
         const c=vertex.set(X,Y,Z).applyMatrix4(inv.copy(boat.matrixWorld).invert())
         if(boatBounds[mooring].distanceToPoint(c)*boat.scale.x<r){
           problem('whale '+w.id+' sail '+mooring,t,n,X,Z)
           tested=true;break
         }
       }
     }
   }
 }
 for(let h of schools){
   for(const e of formation(h,n)){
     const {x,z}=e.centre,r=e.speed*(e.half+.37)+2.55
     leaps.push(e)
     stats.dolphin++
     const mooring=closest(x,z,r+swing),shore=wetNear(x,z,r)
     if(mooring<0&&!shore)continue
     narrow.dolphin++
     for(let k=-24;k<=24;k++){
       const age=(e.half+.37)*k/24,t=e.apex+age
       const X=x+age*e.speed*e.dir.x,Z=z+age*e.speed*e.dir.z
       const Y=4.905*(e.half**2-age**2)+e.start.y+(e.end.y-e.start.y)*(age/e.half+1)/2
       const margin=2.21*e.scale
       if(Y+margin< -1.1)continue
       const hit=shore&&wetNear(X,Z,margin,Y-margin,Y+margin)
       if(hit){problem('dolphin '+h.index+' '+hit,n,t,X,Z);break}
       if(mooring>=0){
          sailAt(t)
          const boat=anchors[mooring].boat
          const p=vertex.set(X,Y,Z).applyMatrix4(inv.copy(boat.matrixWorld).invert())
          if(boatBounds[mooring].distanceToPoint(p)*boat.scale.x<margin){
            problem('dolphin '+h.index+' sail '+mooring,n,t,X,Z)
            break
          }
       }
     }
   }
 }
}
// Overlap the actual breathing windows with the full pre- and post-breach
// trajectory. Find the minimum separation analytically along each chord.
events.sort((a,b)=>a.begin-b.begin);leaps.sort((a,b)=>a.apex-b.apex)
let pairs=0,nearest=Infinity,pod=Infinity,checks=0,k=0
for(let i=0;i<events.length;i++){
 const a=events[i]
 for(let j=i+1;j<events.length;j++){
   const b=events[j]
   if(b.begin>=a.end)break
   pairs++
   nearest=Math.min(nearest,Math.hypot(a.x-b.x,a.z-b.z))
 }
 while(k<leaps.length&&leaps[k].apex+1.2<a.begin)k++
 for(let j=k;j<leaps.length&&leaps[j].apex-1.2<a.end;j++){
    const e=leaps[j]
    const near=Math.max(-e.half-.37,a.begin-e.apex),far=Math.min(e.half+.37,a.end-e.apex)
    if(far<=near)continue
    checks++
    const X=e.centre.x-a.x,Z=e.centre.z-a.z
    const d=Math.max(near*e.speed,Math.min(far*e.speed,-X*e.dir.x-Z*e.dir.z))
    pod=Math.min(pod,Math.hypot(X+d*e.dir.x,Z+d*e.dir.z))
 }
}
console.log('Concurrent whale pairs',pairs,'closest patches (m)',fmt(nearest))
console.log('Leap vs whale intervals',checks,'closest leap to feeding centre (m)',fmt(pod))
assert.ok(nearest>=70&&pod>=37.55)
assert.ok(variety.every(v=>v.size>cycleCount*.4))
for(let j=0;j<64;j++){
 const t=j*3.37
 for(const [kind,observe] of [['dolphin',dolphinsAt.observe],['whale',whalesAt.observe]]){
   const shot=observe(t)
   if(!shot||wetNear(shot.eye.x,shot.eye.z,.26,shot.eye.y-.31,shot.eye.y+.31))problem(kind+' camera',t)
 }
}
// Seek without rewinding the clock, then stay with that individual until
// the dive. A paused camera must match its previous position exactly.
let minEye=Infinity,headViews=0
for(let j=0;j<384;j++){
 const t=j*173.547,aspect=j%2?16/9:390/844
 whalesAt.resetHead()
 const shot=whalesAt.head(t,aspect),w=whales[shot.id],n=Number(shot.cut.split('/')[1])
 const {start,tempo}=period(w,n)
 place(w,n);spine((t-start)*tempo,t)
 const {stretch}=whalePose(),h=frames[50],eye=(h[1]-Math.abs(h[4])*2.19-.1)*stretch
 minEye=Math.min(minEye,eye)
 assert.ok(shot.remaining>9&&eye>1.42,'Head hidden when entering whale view at '+t)
 for(let k=0;k<=16;k++){
   const time=t+shot.remaining*(k/17),s=whalesAt.head(time,aspect),p=whalesAt.head(time,aspect)
   assert.ok(p.cut===shot.cut&&p.eye.equals(s.eye)&&p.aim.equals(s.aim)&&p.fov===s.fov)
   if(!api.marineLife.clear(s.eye.x,s.eye.z,.31)||wetNear(s.eye.x,s.eye.z,.26,s.eye.y-.31,s.eye.y+.31))
     problem('Whale tracking camera',time,s.eye.x,s.eye.z)
   headViews++
 }
}
console.log('Whale camera samples',headViews,'lowest eye height on entry (m)',fmt(minEye))
console.log('Completed',stats,'narrow phase',narrow,'nearby triangles',tests)
for(const [k,v] of issue)console.log(k,v.n,v.examples)
assert.equal(issue.size,0,'Check intersecting envelopes')
assert.ok(stats.dolphin>cycleCount*20&&stats.whale>=cycleCount*49)
console.log('PASS exterior marine sampling')
