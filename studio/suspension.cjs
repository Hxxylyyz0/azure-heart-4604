// Derive clamp connections from the same instance matrices the GPU receives.
// Independent of the moving-train clearance test in envelopes.cjs.
const T=global.THREE=require('./three.min.js'), fs=require('fs'),path=require('path')
const assert=require('node:assert/strict')
const rail=new Function(fs.readFileSync(path.join(__dirname,'world.js'),'utf8')+';return railway')()
const scene=new T.Scene()
rail(scene)
scene.updateMatrixWorld(true)
const points=new Map(),lines=[],sling=[],V=T.Vector3,color=new T.Color()
const part=new T.Matrix4(),origin=m=>new V().setFromMatrixPosition(m)
const ends=(m,i)=>[-.5,.5].map(s=>origin(m).addScaledVector(new V().setFromMatrixColumn(m,i),s))
scene.traverse(o=>{
 if(!o.isInstancedMesh)return
 const cable=o.name==='环线 · 架空接触网'
 for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,part)
   const m=part.clone().premultiply(o.matrixWorld)
   const p=origin(m)
   if(p.y<6)continue
   o.getColorAt(i,color)
   const dye=color.getHex()
   if(cable){
     const a=ends(m,1),width=new V().setFromMatrixColumn(m,0).length()
     if(width<.017)sling.push(...a)
     else lines.push(...a)
   }else{
    if(!points.has(dye))points.set(dye,[])
    points.get(dye).push({m,p})
   }
 }
})
function resolve(at,code,limit=4){
 const best=points.get(code).filter(x=>x.p.distanceTo(at)<limit)
 assert.equal(best.length,1,code.toString(16)+' by '+at.toArray().toString())
 return best[0]
}
let gap=0,minClear=1,checks=0,maxAxisError=0
function hit(point,obj){
 const h=point.clone().applyMatrix4(obj.m.clone().invert())
 const p=h.clone().clampScalar(-.5,.5).applyMatrix4(obj.m)
 gap=Math.max(gap,point.distanceTo(p));checks++
}
const network=points.get(0x686b70)
assert.equal(network.length,120)
for(let {p} of network){
 const get=c=>resolve(p,c)
 const clip=get(0x4f4850),upper=get(0x3c454f),mast=get(0x686b70),bar=get(0x58606a),feeder=get(0x4b5d6e)
 for(let c of [0x737583,0x4e5760]){
   const [start,end]=ends(get(c).m,0)
   hit(start,mast);hit(end,bar)
 }
 const [start,end]=ends(get(0x445261).m,0)
 hit(start,bar);hit(start,get(0x384554));hit(end,clip)
 hit(get(0xbd9258).p,clip)
 const [a,b]=ends(get(0x495465).m,1)
 hit(a,bar);hit(b,upper)
 const arm=get(0x525062)
 hit(new V(mast.p.x,arm.p.y,mast.p.z),arm)
 hit(ends(feeder.m,1)[0],arm)
 for(const d of points.get(0xafdece).filter(q=>q.p.distanceTo(p)<4))hit(d.p,bar)
 for(const d of points.get(0xb6cfe0).filter(q=>q.p.distanceTo(p)<4))hit(d.p,d.p.distanceTo(feeder.p)<.32?feeder:get(0x495465))
 for(const obj of [clip,upper,feeder]){
   const caps=lines.filter(q=>q.distanceTo(obj.p)<.066)
   assert.equal(caps.length,2,'both wire ends reach each clamp')
   for(const c of caps){
     hit(c,obj)
     maxAxisError=Math.max(maxAxisError,Math.hypot(c.x-obj.p.x,c.z-obj.p.z))
   }
 }
 minClear=Math.min(minClear,ends(clip.m,1)[0].y-8.4375)
}
assert.equal(sling.length,120*5*2)
assert.equal(lines.length,120*6*3*2)
let worst=0
for(const p of sling){
 const ends=lines.filter(x=>x.distanceToSquared(p)<.0001)
 assert.equal(ends.length,2)
 for(const q of ends)worst=Math.max(worst,q.distanceTo(p))
}
assert.ok(worst<.00022&&gap<.00021&&maxAxisError<.00021&&minClear>.0105,{worst,gap,maxAxisError,minClear})
console.log({poles:network.length,runs:lines.length/2,hangers:sling.length/2,checks,maxHangerGapMM:worst*1000,maxMountGapMM:gap*1000,maxAxisErrorMM:maxAxisError*1000,clearMM:minClear*1000})
