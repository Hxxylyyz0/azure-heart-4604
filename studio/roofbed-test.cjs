// Run under Node to inspect actual roof bed clearances and select close-up views.
const fs=require('node:fs'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js')
const g={addColorStop(){}}
global.document={createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return g},createRadialGradient(){return g}},{get(t,p){return t[p]??(()=>{})}})
}}}}
const read=k=>fs.readFileSync(__dirname+'/'+k+'.js','utf-8')
const log={towers:[],beds:[],spray:[],plants:[],roofTrees:0}
const src=read('network')
 .replace('if((seedam%3===1||design===7)&&design!==9){','$&log.towers.push({id,design,roof,P,tx,tz,w,d,face,mail:postRoofs.has(id)});')
 .replace(/function roofBed\([^\n]+\{/, '$&log.beds.push({building,P,x,y,z,w,d,cut});')
 .replace(/function roofCrown\([^\n]+\{/, '$&log.spray.push({building,x,y,z,w,h});')
 .replace(/function tree\([^\n]+\{/, '$&log.plants.push({P,x,y,z,h,kind});')
const grove=read('urban-grove').replace(/function addRoofPlant\([^\n]+\{/,'$&if(!shrub)log.roofTrees++;')
const scene=new T.Scene()
const build=new Function('T','scene','log','globalThis',[read('world'),read('flora'),grove,src,'return makeNetwork(T,scene)'].join('\n'))
const net=build(T,scene,log,{stock:{canopies:{},surfaces:{}}})
const {towers,beds,plants}=log
assert.equal(net.landmarks.length,17)
assert.equal(log.roofTrees,log.spray.length)
// Test the generated masks in their actual projection, not just the
// distance helper. Street trees keep their original independent mesh.
const group=scene.children.find(m=>m.userData.roofShade),roof=group.userData.roofShade
assert.equal(roof.trees,log.roofTrees)
assert.ok(roof.triangles<130000&&roof.bytes<2*1024*1024)
assert.equal(group.children.filter(m=>m.name==='屋顶树投影').length,roof.parts)
let vertices=0,triangles=0,roots=[]
for(let m of group.children){
 if(m.name!=='屋顶树投影')continue
 assert.ok(m.userData.sunCast&&m.layers.isEnabled(29)&&!m.layers.isEnabled(0))
 const {position:p}=m.geometry.attributes,indices=m.geometry.index.array
 assert.ok(p.array.every(Number.isFinite))
 assert.ok(indices.every(i=>i<p.count))
 assert.ok(indices instanceof Uint16Array)
 const a=new T.Vector3(),b=a.clone(),c=a.clone()
 for(let i=0;i<indices.length;i+=3){
   a.fromBufferAttribute(p,indices[i]);b.fromBufferAttribute(p,indices[i+1]);c.fromBufferAttribute(p,indices[i+2])
   assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-10)
 }
 for(let i=0;i+3<p.count;i++){
   if(p.getY(i)!==p.getY(i+1)||p.getY(i+2)<p.getY(i)+1||p.getY(i+2)!==p.getY(i+3))continue
   roots.push(a.fromBufferAttribute(p,i).add(b.fromBufferAttribute(p,i+1)).multiplyScalar(.5).clone())
 }
 vertices+=p.count;triangles+=indices.length/3
}
assert.equal(roof.triangles,triangles)
assert.equal(roots.length,2*log.roofTrees)
const orbit=new Function('return '+read('world').match(/function orbit\(h,moon,out\)\{[\s\S]+?\n \}/)[0])()
const projection=new Function('clamp',read('lumen')+';return districtSun')((x,a,b)=>Math.max(a,Math.min(b,x)))
const probe=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.1,1700),worldPoint=new T.Vector3()
const field=projection(T,{getRenderTarget(){return null},setRenderTarget(){},clear(){},render(){}},probe,cam)
const coverage={tests:0,previousFade:0,previousOutside:0,fade:0,outside:0,peak:0}
let contact=0
for(const {P,tx,tz,roof:h,face,id} of towers){
 const centers=log.spray.filter(t=>t.building===id).map(f=>P(f.x,f.y,f.z))
 for(const p of centers){
   let n=0
   for(const r of roots)if(p.distanceToSquared(r)<1e-6){n++;contact=Math.max(contact,p.distanceTo(r))}
   assert.equal(n,2)
 }
 for(const [eye,aim,hour] of [
   [P(tx+face*12,h+11.23,tz+13.79),P(tx,h+1.81,tz),12.41],
   [P(tx+face*4.87,h+3.44,tz+10.14),P(tx,h+2.17,tz+5),15.3],
   [P(tx+face*8.7,h+3.81,tz+1.48),P(tx+face*2.56,h+2.03,tz),17.72]
 ]){
   cam.position.copy(eye);cam.lookAt(aim);cam.updateMatrixWorld()
   const key=orbit(hour,false,new T.Vector3())
   for(const after of [false,true]){
     probe.userData.roofFocus=after?scene.userData.roofFocus:null
     field.update({light:key,night:0},1,0,false)
     for(const p of centers){
       worldPoint.copy(p).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(field.uniforms.sunClip.value)
       const edge=Math.max(Math.abs(worldPoint.x),Math.abs(worldPoint.y))
       if(after){
         coverage.tests++
         if(edge>.67)coverage.fade++
         if(edge>=.99)coverage.outside++
         coverage.peak=Math.max(coverage.peak,edge)
       }else{
         if(edge>.67)coverage.previousFade++
         if(edge>=.99)coverage.previousOutside++
       }
     }
   }
   for(let y of [1.51,8,13,260,530]){
     const q=new T.Vector3(eye.x,y,eye.z)
     assert.equal(scene.userData.roofFocus(q,cam.getWorldDirection(new T.Vector3())),0)
   }
 }
}
assert.ok(coverage.peak<.57&&coverage.outside===0)
assert.equal(coverage.tests,3*log.roofTrees)
// Approach the planters at one metre intervals without resetting
// the sun camera. This exercises the cached shadow map under flight.
if(require.main===module){
 let fade=0,maxEdge=0,samples=0,peakStep=0,closest=100,total=0
 for(let roof of towers){
  const {P,tx,tz,roof:h,face}=roof
  const points=log.spray.filter(t=>t.building===roof.id).map(f=>P(f.x,f.y,f.z))
  for(let a of [.24,2.38,4.45]){
    const center=P(tx,h+2.25,tz),direction=orbit(15.96,false,new T.Vector3())
    let previous=0
    for(let i=104;i>=6;i--){
      const e=P(tx+i*face*Math.cos(a),h+3.4+.119*i,tz+i*Math.sin(a))
      cam.position.copy(e);cam.lookAt(center);cam.updateMatrixWorld()
      const focus=scene.userData.roofFocus(e,cam.getWorldDirection(new T.Vector3()))
      if(i<104)peakStep=Math.max(peakStep,Math.abs(focus-previous));previous=focus;total++
      field.update({light:direction,night:0},1,0,false)
      if(i>27)continue
      closest=Math.min(closest,focus)
      for(const pt of points){
        const pixel=pt.clone().applyMatrix4(cam.matrixWorldInverse).applyMatrix4(field.uniforms.sunClip.value)
        const edge=Math.max(Math.abs(pixel.x),Math.abs(pixel.y))
        samples++
        maxEdge=Math.max(maxEdge,edge)
        if(edge>.67)fade++
      }
    }
  }
 }
 assert.equal(fade,0)
 assert.ok(peakStep<.17&&closest>.95)
 console.log({geometry:roof,coverage,vertices,maxRootErrorMm:contact*1000,
  flight:{frames:total,nearRoots:samples,maxEdge,peakStep,minimumWeight:closest}})
}
const shade=require('node:crypto').createHash('sha256')
scene.traverse(obj=>{if(obj.name==='行道树投影')shade.update(obj.geometry.attributes.position.array)})
assert.ok(towers.length>=200&&towers.every(t=>!t.mail),'Postal berths stay clear')
let vent=100,core=100,cap=100,minimum=100,chamfer=100
for(const t of towers){
 const {id,design,tx,tz,w,d}=t
 const all=beds.filter(p=>p.building===id)
 assert.equal(all.length,design===7?3:2)
 const flowers=log.spray.filter(p=>p.building===id)
 assert.equal(flowers.length,design===7?8:5)
 for(const {x,y,z,w:W,d:D,cut} of all){
  const group=flowers.filter(f=>Math.abs(f.z-z)<D/2-.2&&Math.abs(f.x-x)<W/2-.2)
  assert.ok(group.length===2||group.length===3)
  // 1.24 and .64 bound the vertical and radial extents of all tree LODs.
  for(const f of group){
   assert.ok(Math.abs(f.y-y-.61)<.002&&f.y+f.h*1.24<t.roof+6.11,id+' height')
   const clearance=Math.max(Math.abs(f.x-tx)-w*.135,Math.abs(f.z-tz)-d*.145)
   assert.ok(clearance>.64*f.w+.11,id+' canopy versus service core')
  }
  if(design===7&&Math.abs(x-tx)>w*.3)continue
  if(design!==3)vent=Math.min(vent,.21*w-Math.abs(x-tx)-W/2)
  if(design===3)chamfer=Math.min(chamfer,(.235*w+.305*d-.135*Math.min(w,d)-(Math.abs(x-tx)+Math.abs(z-tz)+(W+D)*.5-cut))/Math.SQRT2)
  core=Math.min(core,Math.abs(z-tz)-D/2-.135*d)
  cap=Math.min(cap,Math.abs(z-tz)-D/2-.145*d)
  minimum=Math.min(minimum,D/2-cut,W/2-cut)
 }
}
assert.ok(vent>.04&&core>.04&&cap>.04&&minimum>.04&&chamfer>.04)
const wards=[...new Set(beds.filter(b=>b.building===-1).map(b=>b.P))]
assert.equal(wards.length,3)
for(const P of wards){
 const soil=beds.filter(b=>b.P===P),trees=plants.filter(t=>t.P===P&&t.y>17&&t.z<0)
 assert.equal(soil.length,4)
 assert.equal(trees.length,6)
 for(const t of trees)assert.equal(soil.filter(b=>Math.abs(t.x-b.x)<b.w*.5-.97&&Math.abs(t.z-b.z)<b.d*.5-.97&&Math.abs(t.y-b.y-.61)<.001).length,1)
 for(const b of soil){
  assert.ok(b.z+b.d*.5<=-10&&Math.abs(b.x-2)+b.w*.5<9.72,'Stay inside deck and clear of transfers')
  assert.ok(Math.abs(b.z+21)-b.d*.5>3.29,'Keep the central walkway clear')
  for(const x of [-7.73,11.72])assert.ok(Math.abs(b.x-x)-b.w/2-.384>1.20,'Bench approach')
  for(const c of soil)if(b!==c)assert.ok(Math.max(Math.abs(b.x-c.x)-(b.w+c.w)*.5,Math.abs(b.z-c.z)-(b.d+c.d)*.5)>.4)
 }
}
if(require.main===module){
 console.log({towers:towers.length,wards:wards.length,beds:beds.length,vent,core,cap,minimum,chamfer,
  roofTrees:log.roofTrees,originalTrees:plants.length,treeShadow:shade.digest('hex').slice(0,16)})
}
module.exports=log
