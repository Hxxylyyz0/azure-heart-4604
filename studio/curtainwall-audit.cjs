// Survey the original glazing quads, independent of camera and network.
// Optional 'dump' writes a list of exterior faces for reproducible QA views.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js'), V=T.Vector3
const gradient={addColorStop(){}}
global.document={createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return gradient},createRadialGradient(){return gradient}},{get(t,p){return t[p]??(()=>{})}})
}}}}
const source=file=>fs.readFileSync(path.join(__dirname,file+'.js'),'utf8')
const scene=new T.Scene()
const d=path.join(__dirname,'review','curtain')
let input=source('network')
if(!input.includes('skin?.glazed?.'))input=input.replace('const glazing=kind>=2&&kind<=5','const glazing=kind>=2&&kind<=5; if(glazing&&building>=0)skin?.glazed?.(bot,top,building,kind,tint)')
const frames=[],towers=[],faces=[]
const props=[],structure=new Function('T','scene',source('fenestration')+'\nreturn quayStructures(T,scene);')(T,scene)
const mock={
 equipment(P,id,x,y,z,w,d,design,seedam){
  structure.equipment(P,id,x,y,z,w,d,design,seedam)
  if(id===40||design===4||design===7||design===8||design===9||seedam%3===1)return
  props.push({id,w,d,center:P(x,y,z).toArray(),eye:P(x-11,y+9,z+7).toArray()})
 },
 registerBleed(){},
 update(){},
 emitter:structure.emitter,
 bleed(P,D,w,h,id,lean){structure.sign(P,D,w,h,id,0xe777af,lean)},
 glazed(bot,top,id,kind,tint){
   structure.glazed(bot,top,id,kind,tint)
   frames.push({bot,top,id,kind,tint})
   for(let i=0;i<bot.length;i++){
     const j=(i+1)%bot.length
     const a=bot[i],b=top[i],c=top[j],d=bot[j]
     const axis=b.clone().sub(a).cross(c.clone().sub(a)).normalize()
     const ctr=a.clone().add(b).add(c).add(d).multiplyScalar(.25)
     faces.push({id,kind,C:ctr.toArray(),N:axis.toArray(),a:a.toArray(),b:b.toArray(),c:c.toArray(),d:d.toArray(),width:a.distanceTo(d),height:b.y-a.y})
   }
 }
}
new Function('T','scene','citySkin','towers',source('world')+'\n'+source('city')+'\n'+input.replace('const pr=(X,Y,Z,W,D,C,T)=>','towers.push({id,a,r,w,d,H,h,y,design,glass,face,wpos:P(0,y+h*.5,0).toArray()});const pr=(X,Y,Z,W,D,C,T)=>')+'\nmakeNetwork(T,scene);')(T,scene,()=>mock,towers)
const area=faces.reduce((s,f)=>s+f.width*f.height,0)
console.log({towers:towers.length,frames:frames.length,faces:faces.length,area:Math.round(area),height:Math.max(...faces.map(f=>f.height)),width:Math.max(...faces.map(f=>f.width))})
if(process.argv.includes('dump')){
 fs.mkdirSync(d,{recursive:true})
 fs.writeFileSync(path.join(d,'facades.json'),JSON.stringify({towers,faces},(k,v)=>typeof v==='number'?Math.round(v*10000)/10000:v))
 console.log(towers.slice(0,25).map(q=>[q.id,...q.wpos.map(Math.round),q.design,q.glass]))
}
const camera={position:new V()}
const qaEyes=props.map(q=>q.eye)
const bands=new Map()
let n=0,peakRails=0,peakPlants=0
for(const eye of qaEyes){
 camera.position.set(...eye)
 structure.update(camera,n++)
 const rails=scene.getObjectByName('内外湾 · 建筑立梃与压条')
 const plants=scene.getObjectByName('内外湾 · 天台冷却与检修')
 assert(rails&&plants,'missing structure mesh')
 peakRails=Math.max(peakRails,rails.count)
 peakPlants=Math.max(peakPlants,plants.count)
 if(n===1)console.log('template triangles',plants.geometry.attributes.position.count/3)
 for(const mesh of [rails,plants]){
  const m=mesh.instanceMatrix.array
  assert(mesh.count<=m.length/16)
  if(n%4===0)for(let j=0;j<mesh.count*16;j++)assert(Number.isFinite(m[j]),'invalid structure matrix')
 }
}
const map=structure.blocks.image
let sites=0,posters=0,lamps=0,indexed=0,owners=0,street=0,service=0
for(let i=1;i<map.height;i++){
 if(!(map.data[(i*map.width+13)*4+2]>0))continue
 sites++
 const row=4*i*map.width
 for(let slot=0;slot<8;slot++){
   const id=map.data[row+4*slot+3]>>14
   if(id)assert(id!==i&&id<=towers.length,'self or missing tower')
 }
 for(const slot of [9,11])if(map.data[row+4*slot+2]>0)posters++
 for(let j=0;j<3;j++){
   const q=row+4*(14+3*j),d=map.data
   if(d[q+3]===0){assert(j!==0,'missing fascia');break}
   lamps++
   assert.ok(d[q+7]>0&&d[q+11]>0)
   assert.ok(Math.abs((d[q+4]**2+d[q+5]**2+d[q+6]**2)*d[q+7]-1)<.00001)
   if(j===0){
    const t=towers[i-1]
    assert.ok(Math.abs(d[q+1]-t.y+1.505)<.0001)
    assert.ok(Math.abs(Math.hypot(d[q+4],d[q+6])-t.d-2.19)<.0001)
    const r=t.r+t.face*(t.w*.5+1.531)
    assert.ok(Math.hypot(d[q]+.5*d[q+4]-r*Math.cos(t.a)+870,d[q+2]+.5*d[q+6]+r*Math.sin(t.a))<.0002)
    street++
   }else service++
 }
}
assert.equal(sites,towers.length)
assert.equal(street,sites)
scene.traverse(o=>{
 const a=o.geometry?.attributes?.facadeLot
 if(!a||a.isInstancedBufferAttribute)return
 const g=o.geometry,i=g.index?.array
 assert.equal(a.count,g.attributes.position.count)
 indexed+=a.count
 for(let k=0;k<i.length;k+=3){
   const b=a.array[i[k]]
   assert.ok(b===a.array[i[k+1]]&&b===a.array[i[k+2]]&&b<=street)
   if(b)owners++
 }
})
assert(indexed>1e5&&owners>1e5)
console.log({street,service,lamps,indexed,ownedFaces:owners})
console.log({sites,posters,plants:props.length,peakRails,peakPlants})
console.log(props.slice(0,7))
