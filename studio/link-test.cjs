// node studio/link-test.cjs
// Rebuild the source meshes under Node, apply all Three.js scene transforms,
// then probe the actual deck triangles for pavement and 3.4 m of clear headroom.
const fs=require('node:fs'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js')
process.chdir(__dirname)
const gradient={addColorStop(){}}
global.document={createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return gradient},createRadialGradient(){return gradient}},{get(t,p){return t[p]??(()=>{})}})
}}}}
const body=['world','seaway','city','network','rim','scree','islands'].map(k=>fs.readFileSync(k+'.js','utf8')).join('\n')
const {makeCity,makeNetwork,makeIslands}=new Function(body+';return {makeCity,makeNetwork,makeIslands}')()
const scene=new T.Scene()
makeCity(T,scene);makeNetwork(T,scene);makeIslands(T,scene)
scene.updateMatrixWorld(true)
const cells=new Map(),step=8,key=(i,j)=>i*10000+j
const asphalt=[0x465669,0x39465c].map(c=>new T.Color(c))
function source(m){return m.name||m.parent&&source(m.parent)||'unnamed'}
let triangles=0
scene.traverse(mesh=>{
 if(!mesh.isMesh||mesh.isInstancedMesh)return // exclude mobile traffic and trams
 const geo=mesh.geometry,g=geo.attributes.position,idx=geo.index
 const col=geo.attributes.color,v=new T.Vector3(),pts=new Float64Array(g.count*3)
 for(let i=0;i<g.count;i++)v.fromBufferAttribute(g,i).applyMatrix4(mesh.matrixWorld).toArray(pts,3*i)
 const name=source(mesh)
 for(let i=0;i<(idx?idx.count:g.count);i+=3){
  const a=3*(idx?idx.getX(i):i),b=3*(idx?idx.getX(i+1):i+1),c=3*(idx?idx.getX(i+2):i+2)
  const ay=pts[a+1],by=pts[b+1],cy=pts[c+1]
  if(Math.max(ay,by,cy)<6.16||Math.min(ay,by,cy)>9.62)continue
  const x=pts[a],z=pts[a+2],u=pts[b],w=pts[b+2],p=pts[c],q=pts[c+2]
  const det=(u-x)*(q-z)-(w-z)*(p-x)
  if(Math.abs(det)<1e-8)continue
  // A road triangle may have a darker first vertex from baked ambient occlusion.
  // At least one corner has the undimmed asphalt colour.
  const paved=col&&asphalt.some(t=>[a,b,c].some(k=>
    Math.abs(col.getX(k/3)-t.r)+Math.abs(col.getY(k/3)-t.g)+Math.abs(col.getZ(k/3)-t.b)<.009))
  const tri={x,z,dx:u-x,dz:w-z,ex:p-x,ez:q-z,inv:1/det,y:ay,dy:by-ay,ey:cy-ay,paved,name}
  triangles++
  for(let j=Math.floor(Math.min(x,u,p)/step);j<=Math.floor(Math.max(x,u,p)/step);j++)for(let k=Math.floor(Math.min(z,w,q)/step);k<=Math.floor(Math.max(z,w,q)/step);k++){
   const n=key(j,k);if(!cells.has(n))cells.set(n,[])
   cells.get(n).push(tri)
  }
 }
})
const stats={},failures=new Map()
function inspect(route,x,z,label){
 let surface=-Infinity,object=-Infinity,obstacle
 for(const m of cells.get(key(Math.floor(x/step),Math.floor(z/step)))||[]){
  const u=((x-m.x)*m.ez-(z-m.z)*m.ex)*m.inv
  const v=(m.dx*(z-m.z)-m.dz*(x-m.x))*m.inv
  if(u<-.00004||v<-.00004||u+v>1.00004)continue
  let y=m.y+u*m.dy+v*m.ey
  if(m.paved&&Math.abs(y-6.22)<.056)surface=Math.max(surface,y)
  if(y>object&&y<=9.62){object=y;obstacle=m.name}
 }
 const stat=stats[route]??={samples:0,missing:0,blocked:0}
 stat.samples++
 if(surface===-Infinity)stat.missing++
 if(object>6.33)stat.blocked++
 if(surface===-Infinity||object>6.33){
  let k=route+'/'+(surface===-Infinity?'missing':'blocked')+'/'+obstacle
  let set=failures.get(k)||[]
  if(set.length<4)set.push(label.map(x=>+x.toFixed(2)).join(' ')+' @'+object.toFixed(3))
  failures.set(k,set)
 }
}
const pi=Math.PI,tau=2*pi,cos=Math.cos,sin=Math.sin
function spoke(name,angle,lo,hi){
 const a=angle*pi/180
 for(let r=lo;r<=hi+.0001;r+=.25)for(let z of [-4.2,-3.25,-2.1,-.83,0,.83,2.1,3.25,4.2]){
  inspect(name,-870+r*cos(a)+z*sin(a),-r*sin(a)+z*cos(a),[angle,r,z])
 }
}
function circle(name,r,widths){
 const n=Math.ceil(r*tau/.32)
 for(let i=0;i<n;i++){
  const a=tau*i/n
  for(let d of widths)inspect(name,-870+(r+d)*cos(a),-(r+d)*sin(a),[r,a*180/pi,d])
 }
}
function turningBay(name,angle,hub){
 const a=angle*pi/180
 for(let i=0;i<180;i++){
  const t=i*tau/180
  for(let r of [4.51,5.91,7.22]){
   const D=hub+r*cos(t),z=r*sin(t)
   inspect(name,-870+D*cos(a)+z*sin(a),-D*sin(a)+z*cos(a),[angle,hub,r,i*2])
  }
 }
}
for(let i=0;i<6;i++)spoke('core links',60*i,123,428)
for(let r of [123,237,368])circle('core orbital',r,[-4.52,-2,0,2,4.52])
for(let [a,bay] of [[165,1363],[255,1309]]){
 spoke('district bridges',a,1194.5,bay-5)
 turningBay('district bays',a,bay)
}
for(let i=0;i<4;i++){
 spoke('response links',90*i,1963,2020)
 turningBay('response bays',90*i,1958)
}
circle('external orbital',2020,[-6.71,-5.3,-3.58,-1.82,0,1.82,3.58,5.3,6.71])
console.log('Static deck triangles',triangles)
console.table(stats)
for(let [key,examples] of failures)console.error(key,examples)
assert.equal(failures.size,0,'Static road clearance check failed')
