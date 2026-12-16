// Validate the actual staged meshes, not a second copy of the roof plan.
// The supports are tested against every other roof detail, the deck and
// superstructure against the city. Fleet checks use the same radii as our
// orbital sweep. Intentionally joined parts within a kit are excluded.
const assert=require('node:assert/strict')
const {T,V,post,postScene,city,dynamic,r4,print,reach}=require('./post-test.cjs')
const {Box3,Vector3,Triangle,Matrix4,Ray}=T
const v=(x,y,z)=>new Vector3(x,y,z)
const triangle=new Triangle(),m=new Matrix4(),n=new Matrix4(),inv=new Matrix4(),test=new Matrix4()
const a=new V(),b=new V(),c=new V(),center=new V(),tmp=new V()
function bounds(x,y,z,w,h,d){return new Box3(v(x,y,z),v(w,h,d))}
const measures=[],bad=[]
const add=(name,s,hit)=>{if(bad.length<40)bad.push({name,i:s.i,hit})}
for(const r of post.routes){
 const item=post.fleet[r.i]
 const base=r.fish?2.73:8.06
 center.set(0,base,0)
 let beam=0,maxY=-1,minY=Infinity,distance=0,under=0,nearTri=0,farTri=0
 const x=r.fish?-1.851:-2.034,x2=r.fish?-2.611:-2.794
 // Cart moves on the ground, then its cassette rises at the shutter.
 const occupied=[
   ['trolley',bounds(-7.635,.01,-3.535,x,1.595,-1.755)],
   ['cassette',bounds(x2-.703,.61,-3.347,x2+.703,r.fish?2.008:2.288,-1.951)],
   ['lift',bounds(-11.814,.01,-6.72,-7.526,3.87,1.492)],
   ['crates',bounds(-10.81,.01,1.65,-8.479,2.4,6.214)]
 ]
 const issue=new Set()
 const f=post.flight(r.epoch,r.i)
 post.update(r.epoch,0,{position:f.pos})
 item.root.updateMatrixWorld(true)
 inv.copy(item.root.matrixWorld).invert()
 for(let lod of [item.near,item.far]){
   lod.traverse(mesh=>{
     if(!mesh.isMesh)return
     const g=mesh.geometry,p=g.attributes.position,idx=g.index?.array
     const count=idx?idx.length:p.count
     if(lod===item.near)nearTri+=count/3;else farTri+=count/3
     const store=new Float64Array(p.count*3)
     m.multiplyMatrices(inv,mesh.matrixWorld)
     for(let j=0;j<p.count;j++){
       a.fromBufferAttribute(p,j).applyMatrix4(m)
       distance=Math.max(distance,a.distanceTo(center))
       beam=Math.max(beam,Math.abs(a.x));minY=Math.min(minY,a.y);maxY=Math.max(maxY,a.y)
       under=Math.max(under,Math.hypot(a.x,a.z))
       a.toArray(store,j*3)
     }
     if(lod===item.near)for(let j=0;j<count;j+=3){
       const {a,b,c}=triangle
       a.fromArray(store,3*(idx?idx[j]:j));b.fromArray(store,3*(idx?idx[j+1]:j+1));c.fromArray(store,3*(idx?idx[j+2]:j+2))
       if(Math.max(a.z,b.z,c.z)<-7||Math.min(a.x,b.x,c.x)>-1.761)continue
       for(const [label,box] of occupied)if(!issue.has(label)&&box.intersectsTriangle(triangle)){
         issue.add(label);add(label,r,print(triangle.getMidpoint(tmp)))
       }
     }
   })
 }
 // All rotors spin about the local Z axis. The triangle inequality also
 // encloses half-rotated blades between successive frames.
 let tip=0
 for(let rotor of item.rotors){
   let radial=0
   rotor.traverse(k=>{
     if(!k.isMesh)return
     const p=k.geometry.attributes.position
     for(let j=0;j<p.count;j++)radial=Math.max(radial,tmp.fromBufferAttribute(p,j).length())
   })
   tip=Math.max(tip,rotor.position.distanceTo(center)+radial)
   assert.ok(rotor.position.y>1.9+radial)
 }
 for(let j=0;j<=200;j++){
   const t=r.epoch+r.leg*j/200
   post.update(t)
   const {target}=post.follow(t,r.i)
   const actual=center.clone().applyQuaternion(item.root.quaternion).add(item.root.position)
   assert.ok(actual.distanceTo(target)<.00001)
 }
 const limit=Math.max(distance,tip)
 console.log(r.id,'envelope',r4(distance),'turning',r4(limit),'gear',r4(minY),'height',r4(maxY),'triangles',nearTri,farTri)
 if(limit>reach[r.i])add('envelope',r,limit)
 if(minY<-.002||minY>.029)add('gear height',r,minY)
}
const all=post.depots.map(({s,root})=>{
 const floor=s.roof-7.32,check=[],spots=[]
 const clearance=s.fish?11.06:16.06
 check.push(['deck',bounds(-12.065,-2.3,-clearance,12.065,4.076,clearance)])
 for(const i of [-1,1])for(const j of [-1,1]){
   const x=s.w*.262*i,z=s.d*.274*j
   check.push(['foot',bounds(x-.602,floor+.004,z-.598,x+.602,floor+.341,z+.598)])
   check.push(['pillar',bounds(x-.397,floor+.331,z-.396,x+.397,-2.28,z+.396)])
   const X=8.71*i,Z=(s.fish?7.087:11.19)*j
   for(let t=0;t<10;t++){
     const q=v(x,floor+1.084,z),a=q.clone().lerp(v(X,-2.201,Z),t/10),b=q.clone().lerp(v(X,-2.201,Z),(t+1)/10)
     check.push(['brace',new Box3().setFromPoints([a,b]).expandByScalar(.237)])
   }
   for(let a of [-.583,0,.583])for(let b of [-.581,0,.581]){
     spots.push({floor,ray:new Ray(v(x+a,floor+.007,z+b),v(0,-1,0)),hit:false})
   }
 }
 return {s,check,spots,inverse:root.matrixWorld.clone().invert(),issues:new Set(),
   box:bounds(-12.3,floor-.04,-clearance-.3,12.3,4.3,clearance+.3).applyMatrix4(root.matrixWorld)}
})
let tested=0
const box=new Box3()
function scan(mesh,world){
 const g=mesh.geometry,idx=g.index?.array,p=g.attributes.position
 if(!g.boundingBox)g.computeBoundingBox()
 box.copy(g.boundingBox).applyMatrix4(world)
 const near=all.filter(site=>site.box.intersectsBox(box))
 if(!near.length)return
 const store=new Float64Array(p.count*3)
 for(let k=0;k<p.count;k++)a.fromBufferAttribute(p,k).applyMatrix4(world).toArray(store,k*3)
 for(let j=0;j<(idx?idx.length:p.count);j+=3){
   const i=3*(idx?idx[j]:j),l=3*(idx?idx[j+1]:j+1),k=3*(idx?idx[j+2]:j+2)
   const minY=Math.min(store[i+1],store[l+1],store[k+1]),maxY=Math.max(store[i+1],store[l+1],store[k+1])
   const minX=Math.min(store[i],store[l],store[k]),maxX=Math.max(store[i],store[l],store[k])
   const minZ=Math.min(store[i+2],store[l+2],store[k+2]),maxZ=Math.max(store[i+2],store[l+2],store[k+2])
   for(const {s,check,spots,inverse,box,issues} of near){
     if(maxY<box.min.y||minY>box.max.y||maxX<box.min.x||minX>box.max.x||maxZ<box.min.z||minZ>box.max.z)continue
     const {a,b,c}=triangle
     a.fromArray(store,i).applyMatrix4(inverse);b.fromArray(store,l).applyMatrix4(inverse);c.fromArray(store,k).applyMatrix4(inverse)
     if(triangle.getArea()<1e-8)continue
     tested++
     for(const [label,f] of check)if(!issues.has(label)&&f.intersectsTriangle(triangle)){
       add(label,s,[mesh.name,print(triangle.getMidpoint(tmp))]);issues.add(label)
     }
     for(const point of spots)if(!point.hit&&point.ray.intersectTriangle(a,b,c,false,tmp)&&Math.abs(tmp.y-point.floor)<.003)point.hit=true
   }
 }
}
city.traverse(k=>{
 if(!k.isMesh||dynamic.has(k))return
 if(k.isInstancedMesh){for(let j=0;j<k.count;j++){k.getMatrixAt(j,n);scan(k,m.multiplyMatrices(k.matrixWorld,n))}}
 else scan(k,k.matrixWorld)
})
let checks=0
for(const {s,spots} of all){
 checks+=spots.length
 const missing=spots.filter(v=>!v.hit)
 if(missing.length)add('unsupported',s,missing.map(k=>print(k.ray.origin)).slice(0,2))
}
console.log('Tested',tested,'nearby triangles,',checks,'actual roof contacts')
assert.deepEqual(bad,[])
