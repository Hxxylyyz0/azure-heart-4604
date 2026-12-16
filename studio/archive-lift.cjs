// From the project directory: node studio/archive-lift.cjs
// Optional offline plates: node studio/archive-lift.cjs 海上都市.html folder
const path=require('node:path'),{pathToFileURL}=require('node:url')
const survey=process.argv[2]==='sight'
const file=!survey&&process.argv[2]&&path.resolve(process.argv[2])
process.chdir(__dirname)
const T=require('./three.min.js'),fs=require('node:fs'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync(name+'.js','utf8')
const blank=new Proxy({},{get:(_,k)=>k==='width'||k==='height'?1:()=>blank})
const source=['world','heartwood','relay'].map(read).join('\n;\n')+'\nreturn {makeArchive,makeRelay,heartPalette}'
const studio=new Function('THREE','document','Path2D','globalThis',source)(T,{getElementById:()=>null,createElement:()=>blank},class {},{stock:{canopies:new T.Texture(),surfaces:new T.DataArrayTexture(),brushed:new T.Texture(),cetacea:new T.Texture()}})

const archive=studio.makeArchive(T),scene=archive.scene
scene.updateMatrixWorld(true)
const gallery=scene.children.find(o=>o.userData.catalogue)
const hall=scene.getObjectByName('环廊 · 自动存取车')
assert.ok(hall&&gallery)
const [rails,rig,tray,drive,clamp,block]=hall.children
const pose=new T.Matrix4(),V=new T.Vector3()
const stats={drawCalls:hall.children.length,triangles:0,sharedBytes:0,structuralChecks:0,doorCrests:0,
 samples:0,dollyChecks:0,pulls:0,drawers:new Set(),maxGripError:0,shelfClearance:Infinity,peakSpeed:0}
for(const mesh of hall.children){
   const geom=mesh.geometry
   geom.computeBoundingBox()
   stats.triangles+=geom.index.count*(mesh.count||1)/3
   for(const a of Object.values(geom.attributes))stats.sharedBytes+=a.array.byteLength
   stats.sharedBytes+=geom.index.array.byteLength
   if(mesh===rails)continue
   assert.equal(mesh.count,6)
   stats.sharedBytes+=mesh.instanceMatrix.array.byteLength+mesh.instanceColor.array.byteLength
}
assert.ok(stats.triangles<32000&&stats.drawCalls<=6)

// Clip each triangle of the built interior to the complete radial sweeps
// of the wheel housings and lifting platform. An arc may not touch any
// crossing even if the original triangle's three vertices are outside it.
const band=[[10.605,11.25],[11.25,14.8],[14.8,15.619]]
const vtx=Array.from({length:10},()=>new T.Vector3())
let rigHi=0,rigLo=1e6,gateGap=Infinity
const rail=rails.geometry.attributes.position
for(let k=0;k<rail.count;k++){
  const p=V.fromBufferAttribute(rail,k)
  gateGap=Math.min(gateGap,Math.abs(Math.sin(3*Math.atan2(p.z,p.x)))/3)
}
assert.ok(gateGap>.05)
scene.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||o.parent===hall)return
  const g=o.geometry,P=g.attributes.position,indices=g.index
  if(!g.boundingSphere)g.computeBoundingSphere()
  const S=g.boundingSphere.clone().applyMatrix4(o.matrixWorld)
  if(S.center.y+S.radius<10.59||S.center.y-S.radius>15.63||Math.hypot(S.center.x,S.center.z)+S.radius<31.55)return
  for(let a=0;a<(indices?.count||P.count);a+=3){
    let low=1e6,high=-1e6
    for(let j=0;j<3;j++){
      const p=vtx[j].fromBufferAttribute(P,indices?indices.getX(a+j):a+j).applyMatrix4(o.matrixWorld)
      low=Math.min(low,p.y);high=Math.max(high,p.y)
    }
    for(let k=0;k<band.length;k++){
      const [bottom,top]=band[k]
      if(high<bottom||low>top)continue
      let near=1e6,far=0,d=0
      for(let j=0;j<3;j++){
        const A=vtx[j],B=vtx[(j+1)%3]
        if(A.y>=bottom&&A.y<=top)vtx[3+d++].copy(A)
        for(const y of [bottom,top]){
           if((A.y-y)*(B.y-y)<0)vtx[3+d++].lerpVectors(A,B,(y-A.y)/(B.y-A.y))
        }
      }
      for(let i=0;i<d;i++)for(let j=i;j<d;j++){
        const A=vtx[3+i],B=vtx[3+j],dx=B.x-A.x,dz=B.z-A.z
        const w=Math.max(0,Math.min(1,-(A.x*dx+A.z*dz)/(dx*dx+dz*dz||1)))
        near=Math.min(near,Math.hypot(A.x+w*dx,A.z+w*dz))
        far=Math.max(far,Math.hypot(B.x,B.z))
      }
      stats.structuralChecks++
      if(far<33.61){rigHi=Math.max(rigHi,far);continue}
      if(near>(k===1?34.58:34.065)){rigLo=Math.min(rigLo,near);continue}
      // A crest only fits inside the deliberate gap at each sector end.
      stats.doorCrests++
      for(let j=0;j<d;j++){
        const v=vtx[3+j]
        assert.ok(Math.abs(Math.sin(3*Math.atan2(v.z,v.x)))/3<gateGap-.02)
      }
    }
  }
})
assert.ok(stats.structuralChecks>0&&rigHi<33.61&&rigLo>34.065)

// Independent measurements from actual stored volume and pull matrices.
const rods=[],boxes=[],axes=[],span=Math.PI/60
for(const m of gallery.children){
   if(!m.isInstancedMesh)continue
   const hardware=m.material.vertexColors
   for(let i=0;i<m.count;i++){
     m.getMatrixAt(i,pose)
     const e=pose.elements,X=e[12],Z=e[14],Y=e[13],h=e[5]
     if(Y<10.7||Y>14.91)continue
     const serial=Math.floor(((Math.atan2(-Z,X)+Math.PI*2)%(Math.PI*2))/span)
     const a=span*(serial+.5),C=Math.cos(a),S=Math.sin(a)
     const x=X*S+Z*C,r=X*C-Z*S,w=Math.hypot(e[0],e[2]),d=Math.hypot(e[8],e[10])
     const rec={m,i,X,Y,Z,a,x,r,h,w,d,S,C,serial}
     const id=m.instanceColor.getX(i)
     if(hardware){
       if(Math.abs(h-.028)<1e-6||Math.abs(h-.012)<1e-6)rods.push(rec)
     }else if(id>=101&&id<=103&&Y>11.32&&Math.abs(x)<.22&&serial%20>=2&&serial%20<=17){
       const seat=Y-h*.5
       const index=Math.floor(serial/20)
       if(w>.49||x*(serial%2?1:-1)>0){
          boxes.push({...rec,seat,index,id})
       }
     }
     if(Math.abs(e[1])<1e-6)axes.push(r-d/2)
   }
}
const lip=Math.min(...axes)
assert.ok(lip>34.58&&boxes.length>30)
for(const b of boxes){
   b.clips=rods.filter(q=>q.serial===b.serial&&Math.abs(q.x-b.x)<.0001&&
     Math.abs(q.Y-(b.seat+b.h*.398))<.015&&Math.abs(q.r-(b.r-.24))<.075)
   assert.equal(b.clips.length,2)
   b.clip=b.clips.reduce((a,q)=>a.r-a.d/2<q.r-q.d/2?a:q)
   assert.ok(b.h<.567&&Math.abs(b.x)+b.w/2<.49)
}
const movers=[rig,tray,drive,clamp,block]
const data=movers.map(m=>m.instanceMatrix.array)
const [mast,lift,shaft,head,unit]=data
const lights=rig.material.uniforms
const scanned=new Set()
const last=new Array(6).fill(null)
const along=(q,k)=>{const a=q.m.instanceMatrix.array,i=q.i*16+12;return k?
  (a[i]-q.X)*q.S+(a[i+2]-q.Z)*q.C:(q.X-a[i])*q.C+(a[i+2]-q.Z)*q.S}
const gap=(a,b,c,d)=>Math.hypot(a-c,b-d)
const inside=rig.geometry.boundingBox,bed=tray.geometry.boundingBox
const rates=[11.2,14.14],wheel=inside.min.y
assert.ok(Math.abs(wheel-10.693)<.00001&&Math.abs(inside.max.y-15.617)<.00001)
function measure(t){
   archive.update(t)
   for(let j=0;j<6;j++){
      const i=j*16,Y=lift[i+13],X=mast[i+12],Z=mast[i+14],C=X/34.05,S=-Z/34.05
      const a=Math.atan2(-Z,X),stop=Math.abs(Math.sin(3*a))/3
      assert.ok(Math.abs(Math.hypot(X,Z)-34.05)<.000006&&stop>.125)
      const lamp=lights.reading.value[j],axis=lights.stageRail.value[j]
      for(const wide of [false,true]){
         const q=archive.observe(t,j,wide)
         assert.equal(q.index,j)
         assert.ok(q.eye.distanceTo(archive.clamp(q.eye.clone()))<.000001,'reader constrained '+[t,j,wide,q.eye.toArray(),archive.clamp(q.eye.clone()).toArray(),q.index,q.stage])
         assert.ok(q.aim.distanceTo(new T.Vector3(X,Y,Z))<1.37)
         const unrolled=q.eye.clone().normalize().dot(q.aim.clone().normalize())
         assert.ok(unrolled>.951)
         stats.dollyChecks++
      }
      assert.ok(lamp.w>.078&&lamp.w<=1.00001)
      assert.ok(Math.abs(lamp.y-Y-.371)<.000005&&Math.abs(axis.z-Y)<.000005)
      assert.ok(Math.abs(lamp.x*C-lamp.z*S-34.396)<.00001&&Math.abs(lamp.x*S+lamp.z*C-axis.w)<.00001)
      assert.ok(Math.abs(axis.x-C)+Math.abs(axis.y-S)<.000005)
      // Outer and inner extents of the rig, motor, landing and rails.
      assert.ok(stop-.8/34>.052+gateGap-.01)
      assert.ok(34.05-inside.max.z>33.61&&34.05+inside.max.x**2/68<34.065)
      assert.ok(34.05-block.geometry.boundingBox.max.z>33.61)
      assert.ok(Y>rates[0]&&Y<rates[1]&&Y+bed.max.y<14.8&&Y+bed.min.y>11.25)
      const front=Math.hypot(X-C*bed.min.z+S*bed.max.x,Z+S*bed.min.z+C*bed.max.x)
      stats.shelfClearance=Math.min(stats.shelfClearance,lip-front)
      assert.ok(front<lip-.024)
      // The moving screw remains between the head and the indexing motor.
      const dz=shaft[i+10]*S-shaft[i+8]*C
      assert.ok(dz>.06)
      assert.ok(Math.abs((shaft[i+14]-head[i+14])*S-(shaft[i+12]-head[i+12])*C-.068)<.00001)
      assert.ok(gap(shaft[i+12]+shaft[i+8],shaft[i+14]+shaft[i+10],unit[i+12]-.29*C,unit[i+14]+.29*S)<.00001)
      assert.ok(Math.abs(Y-unit[i+13])<1e-6)
      const q=last[j]
      if(q)stats.peakSpeed=Math.max(stats.peakSpeed,Math.hypot(X-q.X,Y-q.Y,Z-q.Z)/(t-q.t))
      last[j]={X,Y,Z,t}
      stats.samples++
   }
   for(const b of boxes){
      const dist=along(b)
      assert.ok(dist>-.00001&&dist<.68501&&Math.abs(along(b,true))<.000005)
      for(const q of b.clips)assert.ok(Math.abs(along(q)-dist)<.000008&&Math.abs(along(q,true))<.000005)
      if(dist<.0001)continue
      const j=b.index*16,face=b.clip.r-b.clip.d/2-dist
      const x=head[j+12],z=head[j+14]
      const delta=gap(x,z,b.C*face+b.S*b.x,-b.S*face+b.C*b.x)
      stats.maxGripError=Math.max(stats.maxGripError,delta)
      assert.ok(delta<.000012&&Math.abs(lift[j+13]-b.seat)<.00001)
      assert.ok(Math.abs(head[j+13]-b.clip.Y)<.013)
      assert.ok(Math.abs(mast[j+12]-b.C*34.05)<.00001)
      if(dist>.6849){
        assert.ok(b.r+b.d/2-dist<34.05-bed.min.z-.022)
        const shadow=lights.stageBox.value[b.index]
        if(!b.time)b.time=t
        assert.ok(Math.abs(shadow.x-(34.05-b.r+b.d/2+dist))<.00001)
        assert.ok(Math.abs(shadow.y-b.w/2)+Math.abs(shadow.z-b.h)<.000005)
        if(Math.abs(shadow.w-b.x)<.05)scanned.add(b)
        stats.drawers.add(b)
      }
      stats.pulls++
   }
}
for(let j=0;j<=10400;j++)measure(j/40)
assert.equal(stats.drawers.size,boxes.length)
assert.equal(scanned.size,boxes.length)
// Confirm that at least one permitted free-camera position has a clear
// ray to each moving identification plate, including the crane's bars.
const visible=[]
scene.traverse(o=>{if(o.isMesh&&!o.material.transparent&&o.parent!==gallery)visible.push(o)})
stats.labels=0;stats.cameraLabels=0;stats.pages=0
for(const b of boxes){
   archive.update(b.time)
   scene.updateMatrixWorld(true)
   const r=b.r-b.d*.5-along(b)
   const label=new T.Vector3(b.C*r+b.S*b.x,b.seat+.69*b.h,-b.S*r+b.C*b.x)
   const lock=archive.observe(b.time,b.index)
   const direct=p=>!new T.Raycaster(p,label.clone().sub(p).normalize(),.035,p.distanceTo(label)-.007).intersectObjects(visible,false).length
   if(direct(lock.eye))stats.cameraLabels++
   let blocked=0
   const center=label.clone()
   for(const f of [-.153,.153])for(const y of [-.073,.073]){
      label.copy(center).addScaledVector(new T.Vector3(b.S,0,b.C),f*b.w)
      label.y+=b.h*y
      if(direct(lock.eye))stats.pages++
      else blocked++
      if(blocked&&survey){
        const m=new T.Raycaster(lock.eye,label.clone().sub(lock.eye).normalize(),.035,lock.eye.distanceTo(label)-.007).intersectObjects(visible,false)[0]
        console.log('At edge',b.serial,(m?.object?.name||'arc').slice(0,11),m?.distance.toFixed(3),[-.103,.091,-.19,.19,-.227,.228].map(u=>{const a=b.a+u;return direct(new T.Vector3(27.056*Math.cos(a),lock.eye.y,-27.056*Math.sin(a)))?'O':'-'}).join(''))
      }
   }
   label.copy(center)
   if(!survey)assert.equal(blocked,0,'unreadable edge '+b.serial+' / '+b.seat)
   if(survey){
     const hits=[]
     for(let n=-11;n<=11;n++){
       const a=b.a+.022*n
       const eye=new T.Vector3(27.056*Math.cos(a),lock.eye.y,-27.056*Math.sin(a))
       hits.push(direct(eye)?'o':'-')
     }
     console.log(b.serial,Math.round(b.seat*100),b.time,b.index,hits.join(''),direct(lock.eye))
   }
   let seen=false
   for(const off of [0,.079,-.079,.16,-.16,.24,-.24,.31,-.31]){
      const a=b.a+off
      const eye=archive.clamp(new T.Vector3(26.94*Math.cos(a),label.y+.21,-26.94*Math.sin(a)))
      const ray=new T.Raycaster(eye,label.clone().sub(eye).normalize(),.035,eye.distanceTo(label)-.007)
      if(!ray.intersectObjects(visible,false).length){seen=true;break}
   }
   assert.ok(seen,'hidden label at bay '+b.serial+' / '+b.seat)
   stats.labels++
}
assert.equal(stats.cameraLabels,boxes.length)
assert.equal(stats.pages,4*stats.cameraLabels)
assert.ok(stats.peakSpeed<2.64)
for(const b of boxes)for(const q of [b,...b.clips])assert.ok(q.m.instanceMatrix.updateRanges.length<=1)
archive.update(0)
for(const b of boxes)for(const q of [b,...b.clips])assert.ok(along(q)===0&&along(q,true)===0)
const snapshot=()=>[...data,...movers.map(m=>m.instanceColor.array),...boxes.map(q=>[along(q)])].map(a=>a.slice())
archive.update(7.58)
const sample=snapshot()
archive.update(7.58)
assert.deepEqual(sample,snapshot())
archive.update(134.2)
archive.update(7.58)
assert.deepEqual(sample,snapshot())
const byLabel={}
for(const [i,name] of ['4450','4604','4600'].entries())byLabel[name]=boxes.filter(b=>b.id===101+i).length
assert.ok(Object.values(byLabel).every(n=>n>0))
console.log('Archive carousel',JSON.stringify({...stats,drawers:stats.drawers.size,scans:scanned.size,byLabel,
 perSector:Array.from({length:6},(_,j)=>boxes.filter(q=>q.index===j).length),repeatable:true}))

// The same free camera and lens exposed to visitors are used for these
// optional plates. The app and all decoded assets come from one local HTML.
if(file){
   assert.ok(file.endsWith('.html')&&fs.existsSync(file))
   const tag=process.argv[3]||'archive-lift'
   assert.match(tag,/^[A-Za-z0-9_-]+$/)
   const target=path.join(__dirname,'review',tag)
   fs.mkdirSync(target,{recursive:true})
   require('./browser.cjs')(async page=>{
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      await page.context().setOffline(true)
      await page.setViewportSize({width:1440,height:810})
      await page.addInitScript(()=>{window.requestAnimationFrame=()=>0})
      await page.goto(pathToFileURL(file).href,{timeout:120000})
      await page.evaluate(async()=>{
         await stockReady
         paused=true;cycleTime=false;quality=1;resize()
         body.classList.add('clean')
         changeMode(3,true)
         voyage.descend(0)
      })
      const shots=[
        ['reading',7.58,0,27.02,12.62,-.067,12.39,15.5],
        ['hoist',7.58,0,26.79,12.65,-.132,13.08,43],
        ['slide',7.58,0,27.01,13.47,-.225,12.29,14],
        ['rack',5.67,0,26.92,11.91,-.108,12.31,14],
        ['press',6.35,0,27.02,12.84,-.145,12.31,14],
        ['travel',13.75,0,27.01,12.02,-.218,12.85,39],
        ['lamp',19.53,1,27.04,13.15,.138,13.17,38],
        ['cover',8.95,5,26.81,12.95,.084,13.07,19],
        ['portal',15.75,4,26.32,9.42,-.079,13.62,49],
        ['travel2',29.98,2,25.42,10.45,.141,13.07,36],
        ['gallery',37.23,0,21.41,8.65,-.043,12.79,37],
        ['arrival',16.37,0,25.82,11.35,.219,12.81,42],
        ['attic',3.86,0,26.71,13.42,-.125,15.07,16.5],
        ['axle',30.13,0,26.94,11.32,.113,10.97,17],
        ['library',37.49,0,27.06,12.72,-.137,11.77,22],
        ['bearing',37.49,0,26.72,13.23,-.083,13.12,42],
        ['ready',34.32,0,27.01,12.83,-.158,11.78,22],
        ['extend',35.47,0,27.01,12.83,-.158,11.78,22],
        ['half',36.16,0,27.01,12.83,-.158,11.78,22],
        ['open',37.49,0,27.01,12.83,-.158,11.78,22],
        ['return',38.88,0,27.01,12.83,-.158,11.78,22],
        ['idle',41.04,0,27.01,12.83,-.158,11.78,22],
        ['glass',52.96,0,26.91,12.75,-.175,13.76,23],
        ['scan',80.04,4,27.01,12.99,.027,13.42,24],
        ['reading2',7.58,0,27.02,12.62,-.067,12.39,15.5]
      ]
      const captures=[]
      for(const args of shots){
         const [tag]=args
         const picture=await page.evaluate(([,clock,index,r,y,f,alt,lens])=>{
           t=clock
           voyage.archive.update(t,cam)
           const m=voyage.archive.scene.getObjectByName('环廊 · 自动存取车').children[1]
           const e=m.instanceMatrix.array
           const a=Math.atan2(-e[index*16+14],e[index*16+12])
           const v=(r,y,phi)=>new T.Vector3(r*Math.cos(phi),y,-r*Math.sin(phi))
           const goal=v(34.05,alt,a)
           flyPos.copy(v(r,y,a+f))
           voyage.archive.clamp(flyPos)
           cam.position.copy(flyPos);cam.lookAt(goal)
           const ang=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
           freePitch=ang.x;freeYaw=ang.y;fieldLens=lens
           optics.photo.capture(()=>draw(0,true),7,false)
           if(renderer.getContext().isContextLost())throw Error('context lost')
           return canvas.toDataURL('image/jpeg',.966).split(',')[1]
         },args)
         const bytes=Buffer.from(picture,'base64')
         assert.ok(bytes.length>21000,tag+' incomplete')
         fs.writeFileSync(path.join(target,tag+'.jpg'),bytes)
         console.log(tag,bytes.length)
         captures.push(bytes)
      }
      assert.deepEqual(errors,[])
      console.log('Views',captures.length,'repeat bytes identical',captures[0].equals(captures.at(-1)))
   }).catch(e=>{console.error(e);process.exitCode=1})
}
