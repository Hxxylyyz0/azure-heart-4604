// Geometry-only check for every central parcel in city.js. The test collects
// generated positions before mesh batching, including eaves, ivy and masts.
const T=global.THREE=require('./three.min.js'),fs=require('node:fs'),assert=require('node:assert/strict')
process.chdir(__dirname)
const gradient={addColorStop(){}}
global.document={createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return gradient},createRadialGradient(){return gradient}},{get(t,p){return t[p]??(()=>{})}})
}}}}
function hull(pts){
 const seq=pts.sort((p,q)=>p[0]-q[0]||p[1]-q[1])
 function half(e){
  let a=[]
  for(let x of e){
   while(a.length>=2){let l=a.at(-1),m=a.at(-2)
    if((l[0]-m[0])*(x[1]-m[1])>(l[1]-m[1])*(x[0]-m[0]))break
    a.pop()
   }
   a.push(x)
  }
  a.pop();return a
 }
 return half(seq).concat(half(seq.reverse()))
}

function sat(a,b){
 const [x,z]=a.mean,[u,v]=b.mean
 let r=Math.hypot(x-u,z-v)
 if(r-a.radius-b.radius>30)return r-a.radius-b.radius
 let D=-Infinity
 function axis(pts){
  for(let i=0;i<pts.length;i++){
   let p=pts[i],q=pts[(i+1)%pts.length],nx=p[1]-q[1],nz=q[0]-p[0],f=Math.hypot(nx,nz)
   if(f<.00001)continue
   let Amin=Infinity,Amax=-Infinity,Bmin=Infinity,Bmax=-Infinity
   for(let [x,y] of a.H){let d=x*nx+y*nz;Amin=Math.min(Amin,d);Amax=Math.max(Amax,d)}
   for(let [x,y] of b.H){let d=x*nx+y*nz;Bmin=Math.min(Bmin,d);Bmax=Math.max(Bmax,d)}
   D=Math.max(D,(Amin-Bmax)/f,(Bmin-Amax)/f)
  }
 }
 axis(a.H);axis(b.H);return D
}

const lots=[]
let active=false,extraLot=null
function begin(x,z,radius){
 active=true
 lots.push({x,z,limit:radius,kind:'park',points:[]})
}
function capture(x,y,z,m){
 if(active||extraLot)(extraLot||lots.at(-1)).points.push([Math.fround(x),Math.fround(z),Math.fround(y),m])
}

// Instrument only this in-memory copy. Independently rotating displays are
// tested using their swept circles, not a single instant in their animation.
const moving=new Map()
function collectSpin(group,center){
  let radius=0,low=Infinity,high=-Infinity
  group.traverse(obj=>{
    if(!obj.isMesh)return
    const p=obj.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      radius=Math.max(radius,Math.hypot(p.getX(i),p.getZ(i)))
      low=Math.min(low,p.getY(i));high=Math.max(high,p.getY(i))
    }
  })
  const bound=radius/Math.cos(Math.PI/72)
  for(let j=0;j<72;j++){
    const angle=2*Math.PI*j/72,x=center.x+bound*Math.sin(angle),z=center.z+bound*Math.cos(angle)
    for(let y of [low-1,high+1])lots.at(-1).points.push([x,z,y+center.y,-1])
  }
  moving.set(group.name,{radius,low,high,altitude:center.y})
  active=true
}
const src=fs.readFileSync('city.js','utf8').replace(/\r\n/g,'\n')
 .replace('envelopes.push({x,z,radius:clearance,kind})','begin(x,z,clearance);lots.at(-1).kind=kind;envelopes.push({x,z,radius:clearance,kind})')
 .replace('    fn()\n    site()\n  }','    fn();finishLot()\n    site()\n  }')
 .replace('const origin=pt(x,y,z),angle=yaw','finishLot();const origin=pt(x,y,z),angle=yaw')
 .replace('root.add(part);rotors.push','collectSpin(part,origin);root.add(part);rotors.push')
 .replace('envelopes.push({x,z,radius:clearance,kind:"housing"})','begin(x,z,clearance);envelopes.push({x,z,radius:clearance,kind:"housing"})')
 .replace('  // Flowering medians','  finishLot();\n  // Flowering medians')
 .replace('b.p.push(v.x,v.y,v.z);','capture(v.x,v.y,v.z,mat); b.p.push(v.x,v.y,v.z);')
 .replace('function block(y,w,d,h,type){',"function block(y,w,d,h,type){lots.at(-1).kind='block-'+type;")
 .replace('place(...frame);fn(owner)','place(...frame);captureMore(owner);fn(owner);captureMore(null)')
const build=new Function('lots','begin','capture','finishLot','collectSpin','captureMore',fs.readFileSync('world.js','utf8')+src+';return makeCity')(lots,begin,capture,()=>{active=false},collectSpin,i=>{extraLot=Number.isInteger(i)?lots[i]:null})
const scene=new T.Scene(),city=build(T,scene)
assert.equal(scene.children[0].userData.envelopes.length,lots.length)
assert.equal(lots.filter(o=>o.kind==='aegis').length,3)
assert.equal(lots.filter(o=>o.kind.startsWith('campus-')).length,6)
assert.ok(lots.some(o=>o.kind.startsWith('block-')))
const PI=Math.PI
for(const lot of lots){
 const {x,z,points}=lot
 assert.ok(points.length>0&&points.every(p=>p.every(Number.isFinite)))
 lot.mean=[x,z]
 lot.H=hull(points.slice())
 lot.radius=Math.max(...lot.H.map(p=>Math.hypot(p[0]-x,p[1]-z)))
 lot.inner=Infinity;lot.outer=0;lot.radialGap=Infinity
 // Projection along the parcel axis underestimates the inner radius, keeping
 // every point of a facade clear even between two endpoints of a wall.
 const a=Math.atan2(x,z)
 for(let [u,v] of lot.H){
   lot.inner=Math.min(lot.inner,u*Math.sin(a)+v*Math.cos(a))
   lot.outer=Math.max(lot.outer,Math.hypot(u,v))
   const angle=Math.atan2(u,v),step=Math.hypot(x,z)>237?PI/6:PI/3
   const r=Math.sin(angle-Math.round(angle/step)*step)*Math.hypot(u,v)
   lot.radialGap=Math.min(lot.radialGap,Math.abs(r)-6.22)
 }
}
const counts={},worst={}
let nearest=Infinity,pair,parkGap=Infinity,overlaps=0,tests=0,campusGap=Infinity,railGap=Infinity,roadGap=Infinity
for(let i=0;i<lots.length;i++){
 const A=lots[i],k=A.kind
 counts[k]=(counts[k]||0)+1
 worst[k]=Math.max(worst[k]??-100,A.radius-A.limit)
 const campus=Math.hypot(A.x,A.z)<237
 const streetGap=Math.min(A.radialGap,A.inner-(campus?123:237)-6.56,(campus?237:368)-6.56-A.outer)
 if(streetGap<=0)console.log('Street overlap',i,k,A.inner,A.outer,A.radialGap)
 if(campus)railGap=Math.min(railGap,206.45-A.outer)
 roadGap=Math.min(roadGap,streetGap)
 for(let j=0;j<i;j++){
  const B=lots[j],gap=sat(A,B)
  tests++
  if(A.kind==='park'||B.kind==='park')parkGap=Math.min(parkGap,gap)
  if(campus)campusGap=Math.min(campusGap,gap)
  if(gap<=0){overlaps++;console.log('Projected overlap',A.kind,i,B.kind,j,gap)}
  if(gap<nearest){nearest=gap;pair=[i,j,A.kind,B.kind]}
 }
}
console.log({counts,tests,nearest,pair,campusGap,parkGap,roadGap,railGap,overlaps,rotors:moving.size,worstRadiusExcess:worst})
assert.equal(overlaps,0)
assert.ok(roadGap>0&&railGap>0&&parkGap>0)

// Inspect the actual static and swept kinetic sculpture vertices, including
// surface glyphs, from the three camera bookmarks used in the gallery.
const art=lots.filter(o=>o.kind==='aegis')
assert.equal(new Set(city.sentinels).size,3)
for(let i=0;i<3;i++){
  const name=city.sentinels[i],lot=art[i]
  assert.ok(lot.radius<17.4,name+' body outside its reserved site')
  const members=[...moving.keys()].filter(k=>k.startsWith(name+' · '))
  assert.ok(members.length>=3,name+' lacks independently moving pieces')
  const main=city.view('sentinel',i),detail=city.view('sentinelClose',i)
  assert.ok(main.name===name&&detail.name===name)
  const cam=new T.PerspectiveCamera(main.fov,1.6,.08,1000)
  cam.position.copy(main.eye)
  cam.lookAt(main.aim);cam.updateMatrixWorld(true)
  let left=1,right=-1,bottom=1,top=-1
  const cursor=new T.Vector3()
  for(const [x,z,y,mat] of lot.points){
    if(mat===-1)continue
    cursor.set(-870+z,y,-x).project(cam)
    left=Math.min(cursor.x,left);right=Math.max(cursor.x,right)
    top=Math.max(top,cursor.y);bottom=Math.min(bottom,cursor.y)
  }
  for(const member of members){
    const body=scene.getObjectByName(member)
    city.update(.13,0,0,cam)
    const angle=body.rotation.y,above=body.position.y
    city.update(2.86,.91,.87,cam)
    assert.ok(Math.abs(angle-body.rotation.y)+Math.abs(above-body.position.y)>.002,member+' static')
  }
  for(let j=0;j<17;j++){
    city.update(j*1.17,.54,.54,cam)
    for(const member of members){
      const object=scene.getObjectByName(member)
      object.updateWorldMatrix(true,true)
      object.traverse(o=>{
        if(!o.isMesh)return
        const pos=o.geometry.attributes.position
        for(let j=0;j<pos.count;j++){
          cursor.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld).project(cam)
          left=Math.min(cursor.x,left);right=Math.max(cursor.x,right)
          top=Math.max(top,cursor.y);bottom=Math.min(bottom,cursor.y)
        }
      })
    }
  }
  assert.ok(left>-.93&&right<.93&&bottom>-.93&&top<.93,name+' clipped at its bookmark')
  console.log(name,{left,right,bottom,top,radius:lot.radius})
}

// Even with fixed, non-overlapping parcels, moving parts of an ornament
// require their own clearance. Spherical and cylindrical shells enclose the
// entire rotation, including poses between the sampled review frames.
function ornament(name,visit){
 const o=scene.getObjectByName(name),data=moving.get(name)
 assert.ok(o&&data)
 const tri=new T.Triangle()
 o.traverse(mesh=>{
   if(!mesh.isMesh)return
   const p=mesh.geometry.attributes.position,ix=mesh.geometry.index.array
   for(let k=0;k<ix.length;k+=3){
     tri.a.fromBufferAttribute(p,ix[k]);tri.b.fromBufferAttribute(p,ix[k+1]);tri.c.fromBufferAttribute(p,ix[k+2])
     visit(tri,data.altitude)
   }
 })
}
const origin3=new T.Vector3(),nearPoint=new T.Vector3()
const orbits=['苍穹','游星 0','游星 1'].map(title=>{
 let inner=Infinity,outer=0
 ornament('循星天仪 · '+title,tri=>{
   inner=Math.min(inner,tri.closestPointToPoint(origin3,nearPoint).length())
   outer=Math.max(outer,tri.a.length(),tri.b.length(),tri.c.length())
 })
 return {inner,outer}
})
const shells=[orbits[1].inner-orbits[0].outer,orbits[2].inner-orbits[1].outer]
assert.ok(Math.min(...shells)>.13)
const tide=['露珠','潮环','潮眼'].map(title=>moving.get('潮汐明镜 · '+title))
for(let i=1;i<3;i++)assert.ok(tide[i].altitude+tide[i].low-tide[i-1].altitude-tide[i-1].high>2)
// Within each horizontal slice, a face's maximum radius and minimum lateral
// offset occur at a boundary vertex after trimming at the two slice planes.
function radialLimit(title,lower,upper,side){
 let value=side?Infinity:0
 ornament('青羽之庭 · '+title,(face,level)=>{
   for(let [p,q] of [[face.a,face.b],[face.b,face.c],[face.c,face.a]]){
     if(p.y>q.y)[p,q]=[q,p]
     const l=Math.max(lower-level,p.y),h=Math.min(upper-level,q.y)
     if(l>h)continue
     for(const f of (p.y===q.y?[0,1]:[(l-p.y)/(q.y-p.y),(h-p.y)/(q.y-p.y)])){
       const x=p.x+f*(q.x-p.x),z=p.z+f*(q.z-p.z)
       value=side?Math.min(value,side*x):Math.max(value,Math.hypot(x,z))
     }
   }
 })
 return value
}
let wing=Infinity
for(let y=55;y<76;y+=.25){
 const outer=radialLimit('灵芽',y,y+.25,0)
 if(!outer)continue
 for(const d of [-1,1]){
   const inner=radialLimit('凤羽 '+d,y-.61,y+.86,d)
   wing=Math.min(wing,inner-outer)
 }
}
assert.ok(wing>.1,'wing sweep intersects the seed')
console.log('Kinetic clearances',{shells,wing})

// Check clearances and moving door apertures on actual triangle meshes.
const express=scene.getObjectByName('青穹环线 · 双向高铁')
assert.equal(express.children.length,6)
const root=scene.children[0]

// A footprint includes chord sag; vertex-only tests can miss an edge that
// cuts across the inner boundary of a curved alignment.
function edgeMin(x,z,u,v){
  const dx=u-x,dz=v-z,t=Math.max(0,Math.min(1,-(x*dx+z*dz)/(dx*dx+dz*dz||1)))
  return Math.hypot(x+dx*t,z+dz*t)
}
function bounds(p,i,j,k){
  const x=p.getX(i),z=p.getZ(i),u=p.getX(j),v=p.getZ(j),a=p.getX(k),b=p.getZ(k)
  const m=x*v-z*u,n=u*b-v*a,l=a*z-b*x
  const inside=(m>0&&n>0&&l>0)||(m<0&&n<0&&l<0)
  const lo=inside?0:Math.min(edgeMin(x,z,u,v),edgeMin(u,v,a,b),edgeMin(a,b,x,z))
  return [lo,Math.max(Math.hypot(x,z),Math.hypot(u,v),Math.hypot(a,b))]
}
function forTriangles(o,fn){
  const p=o.geometry.attributes.position,id=o.geometry.index.array
  for(let j=0;j<id.length;j+=3)fn(p,id[j],id[j+1],id[j+2])
}

const ranges=[]
for(let i=0;i<6;i++){
 let lo=Infinity,hi=-Infinity,low=Infinity,high=-Infinity
 const r=city.ring(0,i).r,train=express.children[i]
 train.traverse(obj=>{
   if(!obj.isMesh)return
   const p=obj.geometry.attributes.position
   forTriangles(obj,(attr,i,j,k)=>{
     const [a,b]=bounds(attr,i,j,k)
     lo=Math.min(lo,a-r);hi=Math.max(hi,b-r)
   })
   for(let j=0;j<p.count;j++){
     let u=Math.hypot(p.getX(j),p.getZ(j))-r
     lo=Math.min(lo,u);hi=Math.max(hi,u)
     low=Math.min(low,p.getY(j));high=Math.max(high,p.getY(j))
   }
 })
 assert.ok(low>20.07&&high<24)
 ranges.push([r+lo-.018,r+hi+.018])
}
console.log('swept annuli of both high speed lines',ranges[0],ranges[3])
assert.ok(ranges[0][1]<ranges[3][0])

const touches=[],targets=[]
let triangleTests=0,smallest=Infinity
root.traverse(obj=>{
 if(!obj.isMesh||obj.isInstancedMesh||(!obj.name.startsWith('中枢区')&&!obj.name.startsWith('C0')))return
 const positions=[],face=obj.geometry.attributes.position
 forTriangles(obj,(p,i,j,k)=>{
   if(Math.max(p.getY(i),p.getY(j),p.getY(k))<20.083||Math.min(p.getY(i),p.getY(j),p.getY(k))>23.54)return
   const [a,b]=bounds(p,i,j,k)
   if(a>230.6||b<206)return
   triangleTests++
   for(let [lo,hi] of [ranges[0],ranges[3]]){
     const g=Math.max(a-hi,lo-b)
     smallest=Math.min(smallest,g)
     if(g<=0)touches.push([obj.name,a,b])
   }
 })
 // A compact set of actual triangles for ray tests on pedestrian circulation.
 const id=obj.geometry.index.array
 for(let j=0;j<id.length;j+=3){
   let hit=false
   for(let k=0;k<3;k++){
     const i=id[j+k],x=face.getX(i),z=face.getZ(i)
     if(Math.abs(Math.hypot(x,z)-221)<17&&face.getY(i)>=20.67&&face.getY(i)<22.95){hit=true;break}
   }
   if(hit)positions.push(id[j],id[j+1],id[j+2])
 }
 if(positions.length){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',face);geo.setIndex(positions)
   const proxy=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}))
   proxy.rotation.y=PI/2;proxy.position.x=-870;proxy.updateMatrixWorld(true)
   targets.push(proxy)
 }
})
if(touches.length)console.error(touches.length,touches.slice(0,7))
assert.equal(touches.length,0)
console.log('Station triangle tests',triangleTests,'clearance beyond swept train incl safety margin',smallest)
const down=new T.Vector3(0,-1,0),misses=[]
let covered=0
for(let j=0;j<6;j++)for(let side of [-1,1]){
  const at=(j+.5)*PI/3
  for(let x=-29.5;x<=29.5;x+=.5){
    const r=221+side*4.96,b=at+x/221
    const pos=new T.Vector3(-870+r*Math.cos(b),22.72,-r*Math.sin(b))
    const ray=new T.Raycaster(pos,down,0,2.09)
    const hits=ray.intersectObjects(targets)
    if(hits.length&&Math.abs(hits[0].point.y-20.78)<.061)covered++
    else misses.push([j,side,x,hits[0]?.point.y])
  }
}
if(misses.length)console.error(misses.length,misses.slice(0,10))
assert.equal(misses.length,0)
console.log('clear pedestrian strip on all 12 platform faces',covered)
const visited=Array.from({length:6},()=>new Set()),states=new Set()
let openCount=0,closedCount=0,minSpeed=999,maxSpeed=0
const tick=1/30
for(let i=0;i<6;i++){
 let last=city.ring(0,i)
 for(let step=1;step<=156*30;step++){
   const m=city.ring(step*tick,i),dx=(m.rot-last.rot)*m.r
   states.add(m.state)
   maxSpeed=Math.max(maxSpeed,m.speed);minSpeed=Math.min(minSpeed,m.speed)
   assert.ok(Math.abs(m.speed-last.speed)<5*tick)
   assert.ok(Math.abs(dx*tick**-1-m.speed*m.dir)<.088)
   assert.ok(m.open>=0&&m.open<=1)
   assert.ok(m.speed===0||m.open===0)
   if(m.open>.999){
     visited[i].add(m.station)
     assert.ok(Math.abs(Math.sin((m.rot-(m.station+.5)*PI/3)/2))<1e-6)
   }
   last=m
 }
 assert.equal(visited[i].size,6)
 for(let k=0;k<6;k++)for(let phase of [3,6.67]){
    const t=k*26+phase-2.61-(i>=3?12.33:0),pack=express.children[i]
    const state=city.ring(t,i)
    city.update(t,.47,.02)
    pack.updateWorldMatrix(true,true)
    assert.equal(state.open,phase===3?1:0)
    for(let car=-2.5;car<=2.5;car++)for(let offset of [-.48,0,.48]){
      const a=state.rot+(9.82*car+offset)/state.r,r=state.r+state.side*2.11
      const origin=new T.Vector3(-870+r*Math.cos(a),21.92,-r*Math.sin(a))
      const dir=new T.Vector3(-state.side*Math.cos(a),0,state.side*Math.sin(a))
      const ray=new T.Raycaster(origin,dir,0,1.15)
      const hits=ray.intersectObject(pack,true)
      if(phase===3){
        assert.equal(hits.length,0,'open doorway obstructed '+[i,k,car,offset]);openCount++
      }else if(offset!==0){
        assert.ok(hits.length>0,'no sliding door '+[i,k,car,offset]);closedCount++
      }
    }
 }
}
console.log({minSpeed,maxSpeed,states:[...states],openCount,closedCount})
assert.equal(states.size,6)
assert.ok(minSpeed===0&&maxSpeed<19&&maxSpeed>15)

// Static city mesh budget. Include all LOD groups, all tram bodies, door
// leaves and the expanded triangle counts of instances, including the buses.
const baseline=830118,limit=60000,info={all:0,core:0,close:0}
const cityFloor=root.getObjectByName('中枢区 · 6').geometry.attributes.position
const perimeter=[]
for(let i=0;i<cityFloor.count;i++){
 const u=cityFloor.getX(i),v=cityFloor.getZ(i)
 if(cityFloor.getY(i)>6.115&&Math.hypot(u,v)>390)perimeter.push([u,v])
}
const floorHull=hull(perimeter)
let floorInradius=Infinity
for(let i=0;i<floorHull.length;i++){
 const a=floorHull[i],b=floorHull[(i+1)%floorHull.length]
 floorInradius=Math.min(floorInradius,edgeMin(...a,...b))
}
assert.ok(floorInradius>391)
const cell=4,grid=new Map(),key=(x,z)=>1000*x+z
root.traverse(mesh=>{
 if(!mesh.isMesh)return
 const geometry=mesh.geometry,indices=geometry.index
 const n=(indices?indices.count:geometry.attributes.position.count)/3*(mesh.isInstancedMesh?mesh.count:1)
 info.all+=n
 if(mesh.name==='中枢区 · 0')info.core=n
 if(/^(E\d+ · 候车廊|庭院街)/.test(mesh.name))info.close+=n
 if(!/^(中枢区 · |E\d+ · 候车廊|庭院街)/.test(mesh.name))return
 const offsets=mesh.userData.parts
 assert.ok(offsets&&offsets[0]===0&&offsets.every((v,i)=>v<indices.count&&v%3===0&&(!i||v>offsets[i-1])))
 // The height interval is stricter than the actual clearance demand. Even
 // projected vertical surfaces are included in the two-dimensional index.
 forTriangles(mesh,(p,i,j,k)=>{
   if(Math.max(p.getY(i),p.getY(j),p.getY(k))<6.383||Math.min(p.getY(i),p.getY(j),p.getY(k))>8.414)return
   const x=p.getX(i),z=p.getZ(i),u=p.getX(j),v=p.getZ(j),a=p.getX(k),b=p.getZ(k)
   if(Math.max(x*x+z*z,u*u+v*v,a*a+b*b)<243*243)return
   const tri=[x,z,u,v,a,b]
   for(let X=Math.floor((Math.min(x,u,a)-.81)/cell);X<=Math.floor((Math.max(x,u,a)+.81)/cell);X++)
   for(let Z=Math.floor((Math.min(z,v,b)-.81)/cell);Z<=Math.floor((Math.max(z,v,b)+.81)/cell);Z++){
      const id=key(X,Z)
      if(!grid.has(id))grid.set(id,[])
      grid.get(id).push(tri)
   }
 })
})
console.log('All detail meshes included',info,'delta',info.all-baseline)
assert.ok(info.all<=baseline+limit)
const failures=[],routes={}
function pointClearance(type,X,Z){
 routes[type]=(routes[type]||0)+1
 assert.ok(Math.hypot(X,Z)<floorInradius)
 for(let [x,z,u,v,a,b] of grid.get(key(Math.floor(X/cell),Math.floor(Z/cell)))||[]){
   x-=X;z-=Z;u-=X;v-=Z;a-=X;b-=Z
   const m=x*v-z*u,n=u*b-v*a,l=a*z-b*x
   const inside=(m>0&&n>0&&l>0)||(m<0&&n<0&&l<0)
   const dist=inside?0:Math.min(edgeMin(x,z,u,v),edgeMin(u,v,a,b),edgeMin(a,b,x,z))
   if(dist<.751){
     failures.push([type,Math.atan2(X,Z)*180/PI,Math.hypot(X,Z),dist])
     return
   }
 }
}
function inspectFootpath(type,angle,x,z,u,v){
 const count=Math.ceil(Math.hypot(x-u,z-v)/.343)
 for(let j=0;j<=count;j++){
   const X=x+(u-x)*j/count,Z=z+(v-z)*j/count
   pointClearance(type,Math.cos(angle)*X+Math.sin(angle)*Z,-Math.sin(angle)*X+Math.cos(angle)*Z)
 }
}
for(let r of [249.13,284.45,322.57,357.81,384.6]){
 const n=Math.ceil(PI*2*r/.338)
 for(let j=0;j<n;j++)pointClearance('brick promenades',r*Math.sin(j*2*PI/n),r*Math.cos(j*2*PI/n))
}
for(let j=0;j<12;j++){
 const a=j*PI/6
 for(let d of [-1,1]){
   inspectFootpath('pavement',a,8.76*d,245,8.76*d,360)
   inspectFootpath('service paths',a,32.23*d,247,32.23*d,356.29)
   for(let [k,r] of [265,304,341].entries()){
     if((j*3+k+(d<0?2:0))%4>=2)inspectFootpath('courtyard',a,d*8.76,r-.91,d*32.23,r-.91)
     else inspectFootpath('store entrances',a,d*8.76,r-.91,d*14.17,r-.91)
   }
 }
 inspectFootpath('mid-block walks',a+PI/12,0,249.13,0,322.57)
}
for(let l of lots)if(l.kind.startsWith('block-')||l.kind==='park'){
 const r=Math.hypot(l.x,l.z),a=Math.atan2(l.x,l.z),z=r<280?284.45:r<330?322.57:357.81
 inspectFootpath('tower approaches',a,0,r+13.63,0,z)
}
if(failures.length)console.error('Failed pedestrian checks',failures.length,failures.slice(0,8))
console.log('Pedestrian traces',routes,Object.values(routes).reduce((p,q)=>p+q,0))
assert.equal(failures.length,0)
const buses=root.children.filter(g=>g.name.startsWith('环城电巴 · '))
assert.equal(buses.length,6)
const calls=buses.map(()=>new Set()),A=new T.Box3()
buses[0].traverse(mesh=>{if(mesh.isMesh)A.union(new T.Box3().setFromBufferAttribute(mesh.geometry.attributes.position))})
let minGap=Infinity
for(let j=0;j<=2330;j++){
 const time=j*.1,station=Math.floor(time/19.4)
 city.update(time,0)
 buses.forEach((bus,i)=>{
   const angle=Math.atan2(bus.position.x,bus.position.z)
   const r=Math.hypot(bus.position.x,bus.position.z)
   const outer=Math.hypot(r+A.max.z,Math.max(A.max.x,-A.min.x))
   const gap=243.18-outer
   assert.ok(gap>0&&r+A.min.z>237.1)
   minGap=Math.min(minGap,gap)
   if(time-station*19.4<4.09){
     assert.ok(Math.abs(r-241.74)<.0001)
     const stop=(station+2*i)%12
     assert.ok(Math.abs(Math.sin((angle-(stop+.5)*PI/6-.042)/2))<1e-6)
     calls[i].add(stop)
   }
 })
}
assert.ok(calls.every(group=>group.size===12))
console.log('all 6 electric shuttles visited all 12 shelters, minimum curb clearance',minGap)




