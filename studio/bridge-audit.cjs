// node studio/bridge-audit.cjs
// Static world audit for bridge decks, exits, crossings and transfers. Geometry
// is rebuilt in Node. Canvas text is stubbed but sign planes and all structure
// keep their actual size, orientation and Three.js scene transforms.
// The probes test physical continuity separately from obstruction: surface
// samples detect missing floors, 3-D clipping catches even thin vertical faces.
const fs=require('node:fs'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js')
process.chdir(__dirname)
const gradient={addColorStop(){}}
global.document={createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return gradient},createRadialGradient(){return gradient},measureText(s){return {width:s.length*20}}},{get(t,p){return t[p]??(()=>{})}})
}}}}
const code=['world','seaway','pier','ferry','city','network','rim','scree','islands','baybus','crossings','lifts','rescue'].map(k=>fs.readFileSync(k+'.js','utf8')).join('\n')
const api=new Function(code+';return {makeRescue,makeLifts,makeCity,makeNetwork,makeIslands,makePiers,makeFerries,marineStudio,makeCrossings,railway,wharves}')()
const scene=new T.Scene(),kit=api.marineStudio(T,scene)
const built=(tag,f)=>{
 const g=new T.Group()
 g.userData.audit=tag;scene.add(g)
 return f(g)
}
built('city',g=>api.makeCity(T,g))
const net=built('network',g=>api.makeNetwork(T,g))
const islands=built('islands',g=>api.makeIslands(T,g,kit))
built('station',g=>api.makePiers(T,g))
const moving=new Set()
const rescue=built('clinic',g=>api.makeRescue(T,g,kit,net))
// The dynamic contact shadow is a sibling of the vehicle. Before the first
// update all twelve quads sit at world origin. They have no physical surface.
for(const {root,shade} of rescue.fleet){
 assert.ok(shade.isMesh&&shade.material.transparent&&!shade.material.depthWrite)
 assert.ok(shade.material.uniforms?.ambientMap&&shade.material.uniforms?.sunVP)
 moving.add(root);moving.add(shade)
}
console.log('Moving rescue vehicles and verified shadow overlays',rescue.fleet.length)
built('ferry',g=>{
 api.makeFerries(T,g,{surface:()=>0})
 for(const bay of g.children)moving.add(bay.children[0])
})
built('rail',g=>api.railway(g))
const bridges=api.makeCrossings(T,scene,kit,net)
const lifts=api.makeLifts(T,kit,bridges)
moving.add(bridges.response.vehicle)
for(const m of [...islands.crew.fleet,...islands.crew.cars,...bridges.shuttles.fleet.map(({root})=>root)])moving.add(m)
scene.updateMatrixWorld(true)
assert.equal(bridges.links.length,6)
assert.equal(bridges.watchways.length,4)
assert.equal(bridges.docks.length,4)
const colors=[0x465669,0x39465c,0x37465b].map(x=>new T.Color(x))
const pi=Math.PI,tau=2*pi,C=Math.cos,S=Math.sin
const v=new T.Vector3(),m0=new T.Matrix4(),m1=new T.Matrix4(),box=new T.Box3()
const counts={},source=[],groups={},minima={},examples=new Map()
const AABB=(lo,hi)=>new T.Box3(new T.Vector3(...lo),new T.Vector3(...hi))
function collect(root,tag='crossing',parentName=''){
 if(moving.has(root))return
 tag=root.userData.audit||tag
 const name=root.name||parentName||tag
 if(root.isMesh){
   const g=root.geometry;if(!g.boundingBox)g.computeBoundingBox()
   const add=matrix=>{
     box.copy(g.boundingBox).applyMatrix4(matrix)
     if(box.max.y<1.45||box.min.y>64)return
     if(tag==='rail'&&box.max.y<3.26)return
     source.push({tag,name,g,m:matrix.clone(),bounds:box.clone()})
     groups[tag]=(groups[tag]||0)+1
   }
   if(root.isInstancedMesh){
     if(tag==='rail')for(let j=0;j<root.count;j++){
       root.getMatrixAt(j,m0);add(m1.multiplyMatrices(root.matrixWorld,m0))
     }
   }else if(tag!=='rail')add(root.matrixWorld) // Ignore map-only track outline
 }
 for(const child of root.children)collect(child,tag,name)
}
collect(scene)
let imported=0
const painted=(color,idx)=>color&&colors.some(c=>Math.abs(color.getX(idx)-c.r)+Math.abs(color.getY(idx)-c.g)+Math.abs(color.getZ(idx)-c.b)<.006)
const key=(x,z)=>x*1000+z
const spacing=3
function zone(name,a,x0,x1,z0,z1){
 const R=new T.Matrix4().makeRotationY(a).setPosition(-870,0,0),inv=R.clone().invert()
 const bounds=AABB([x0,1.4,z0],[x1,64,z1]),world=bounds.clone().applyMatrix4(R)
 const triangles=[],cells=new Map()
 for(const record of source){
   if(!record.bounds.intersectsBox(world))continue
   const {tag,name:owner,g,m}=record
   const matrix=m1.multiplyMatrices(inv,m)
   if(!box.copy(g.boundingBox).applyMatrix4(matrix).intersectsBox(bounds))continue
   const {position:p,color}=g.attributes,idx=g.index
   const points=new Float64Array(3*p.count)
   for(let j=0;j<p.count;j++)v.fromBufferAttribute(p,j).applyMatrix4(matrix).toArray(points,3*j)
   for(let k=0;k<(idx?idx.count:p.count);k+=3){
     const i=3*(idx?idx.getX(k):k),j=3*(idx?idx.getX(k+1):k+1),l=3*(idx?idx.getX(k+2):k+2)
     const x=points[i],y=points[i+1],z=points[i+2],u=points[j],h=points[j+1],w=points[j+2],d=points[l],f=points[l+1],e=points[l+2]
     const loX=Math.min(x,u,d),hiX=Math.max(x,u,d)
     if(hiX<x0||loX>x1)continue
     const loZ=Math.min(z,w,e),hiZ=Math.max(z,w,e)
     if(hiZ<z0||loZ>z1)continue
     const loY=Math.min(y,h,f),hiY=Math.max(y,h,f)
     if(hiY<1.4||loY>64)continue
     const det=(u-x)*(e-z)-(w-z)*(d-x)
     const tri={tag,owner,loX,loY,loZ,hiX,hiY,hiZ,x,y,z,dx:u-x,dy:h-y,dz:w-z,ex:d-x,ey:f-y,ez:e-z,
       paved:!!(painted(color,i/3)||painted(color,j/3)||painted(color,l/3)),
       inv:Math.abs(det)<1e-10?0:1/det,stamp:0}
     triangles.push(tri)
     imported++
     for(let p=Math.floor((Math.max(loX,x0)-.001)/spacing);p<=Math.floor((Math.min(hiX,x1)+.001)/spacing);p++)
       for(let q=Math.floor((Math.max(loZ,z0)-.001)/spacing);q<=Math.floor((Math.min(hiZ,z1)+.001)/spacing);q++){
         const n=key(p,q);if(!cells.has(n))cells.set(n,[])
         cells.get(n).push(tri)
       }
   }
 }
 return {name,a,triangles,cells,inv}
}
let seen=1
function over(zone,x0,x1,z0,z1,y0,y1,cb){
 seen++
 for(let i=Math.floor(x0/spacing);i<=Math.floor(x1/spacing);i++)for(let j=Math.floor(z0/spacing);j<=Math.floor(z1/spacing);j++)
 for(const p of zone.cells.get(key(i,j))||[]){
   if(p.stamp===seen)continue
   p.stamp=seen
   if(p.loX>x1||p.hiX<x0||p.loZ>z1||p.hiZ<z0||p.loY>y1||p.hiY<y0)continue
   cb(p)
 }
}
const fmt=x=>typeof x==='number'?+x.toFixed(4):x
function problem(cat,zone,kind,coords){
 const k=cat+'/'+zone.name+'/'+kind,why=examples.get(k)||{n:0,at:[]}
 if(why.at.length<2)why.at.push(coords.map(fmt).join(','))
 why.n++;examples.set(k,why)
}
function count(cat){return counts[cat]??={samples:0,missing:0,segments:0,triangles:0,blocked:0}}
function floor(zone,cat,x,y,z,road,below,above){
 const w=count(cat);w.samples++
 let found=false,near=-999
 for(const p of zone.cells.get(key(Math.floor(x/spacing),Math.floor(z/spacing)))||[]){
   if(!p.inv||p.loY>y+above||p.hiY<y-below||road&&!p.paved)continue
   const u=((x-p.x)*p.ez-(z-p.z)*p.ex)*p.inv,v=(p.dx*(z-p.z)-p.dz*(x-p.x))*p.inv
   if(u<-.000001||v<-.000001||u+v>1.000001)continue
   const h=p.y+u*p.dy+v*p.ey
   if(h>near)near=h
   if(h>y-below&&h<y+above){found=true;break}
 }
 if(!found){
   w.missing++;problem(cat,zone,'no surface',[x,y,z,near])
 }
}
const vertices=p=>[[p.x,p.y,p.z],[p.x+p.dx,p.y+p.dy,p.z+p.dz],[p.x+p.ex,p.y+p.ey,p.z+p.ez]]
function clip(poly,fn){
 const out=[]
 if(poly.length===0)return out
 let prev=poly.at(-1),u=fn(...prev)
 for(const p of poly){
   const d=fn(...p)
   if((d>=0)!==(u>=0)){
     const a=u/(u-d)
     out.push([prev[0]+a*(p[0]-prev[0]),prev[1]+a*(p[1]-prev[1]),prev[2]+a*(p[2]-prev[2])])
   }
   if(d>=0)out.push(p)
   prev=p;u=d
 }
 return out
}
function check(zone,cat,A,B,width,options={}){
 const {road=false,lower=.12,height=3.58,below=.075,above=.07,tick=.21,stride=.44,head=8}=options
 const [x,y,z]=A,[u,h,w]=B,L=Math.hypot(u-x,w-z)
 if(L<.00001)return
 const cx=(u-x)/L,cz=(w-z)/L
 const stat=count(cat)
 const sections=Math.max(1,Math.ceil(L/tick)),half=Math.ceil(width/stride)
 for(let j=0;j<=sections;j++)for(let k=-half;k<=half;k++){
   const a=j/sections,b=k*width/half
   floor(zone,cat,x+(u-x)*a-b*cz,y+(h-y)*a,z+(w-z)*a+b*cx,road,below,above)
 }
 stat.segments++
 const xmin=Math.min(x,u)-Math.abs(cz)*width,xmax=Math.max(x,u)+Math.abs(cz)*width
 const zmin=Math.min(z,w)-Math.abs(cx)*width,zmax=Math.max(z,w)+Math.abs(cx)*width
 const along=(a,b,d)=>(a-x)*cx+(d-z)*cz
 const cross=(a,b,d)=>(d-z)*cx-(a-x)*cz
 const high=(a,b,d)=>b-y-(h-y)*along(a,b,d)/L
 over(zone,xmin,xmax,zmin,zmax,Math.min(h,y)+lower,Math.max(h,y)+head,p=>{
   stat.triangles++
   let poly=vertices(p)
   for(const f of [along,(...p)=>L-along(...p),(...p)=>width+cross(...p),(...p)=>width-cross(...p),(...p)=>high(...p)-lower]){
     poly=clip(poly,f)
     if(!poly.length)return
   }
   let point=poly[0],dist=high(...point)
   for(let q of poly)if(high(...q)<dist){point=q;dist=high(...q)}
   const near=minima[cat]||{gap:Infinity}
   if(dist<near.gap)minima[cat]={gap:dist,name:p.owner,zone:zone.name,point}
   if(dist<height){
     stat.blocked++;problem(cat,zone,'blocked by '+p.tag+'/'+p.owner,[...point,dist])
   }
 })
}
const point=v=>[v.x,v.y,v.z]
function sweep(zone,cat,lo,hi,step,fn,r,opts){
 const N=Math.ceil((hi-lo)/step)
 let a=fn(lo)
 for(let i=1;i<=N;i++){
   const b=fn(lo+(hi-lo)*i/N)
   check(zone,cat,a,b,r,opts)
   a=b
 }
}
// Evaluate a conservative separation between the tetrahedral overhead
// assembly and the underside of the deck. The two extrema need not coincide.
const overhead=[]
function railCross(zone,zmid,w){
 let bottom=Infinity,top=-Infinity,n=0,r=0
 over(zone,865.9,873.4,zmid-w,zmid+w,3.3,23,p=>{
   if(p.tag==='rail'){top=Math.max(top,p.hiY);r++;return}
   if(p.tag!=='crossing'||!['行车桥面','跨海步道'].includes(p.owner))return
   let poly=vertices(p)
   for(const f of [(x,y,z)=>x-866.59,(x,y,z)=>872.22-x,(x,y,z)=>z-zmid+w,(x,y,z)=>zmid+w-z]){
      poly=clip(poly,f)
      if(!poly.length)return
   }
   n++
   for(let q of poly)bottom=Math.min(bottom,q[1])
 })
 overhead.push({name:zone.name,top:fmt(top),bottom:fmt(bottom),gap:fmt(bottom-top),railTriangles:r,deckTriangles:n})
 if(!r||!n||bottom-top<.35)problem('rail',zone,'overhead',[top,bottom])
}
const level={road:true},people={height:1.90,lower:.12,head:5,stride:.28,tick:.17}
const steps={...people,lower:.26,below:.15,above:.229,tick:.111}
// Mesh-to-mesh checks outside of the paved and pedestrian corridors.
const registry={},ray=new T.Ray(),tar=new T.Vector3(),dir=new T.Vector3()
const solids=p=>p.vectors||(p.vectors=vertices(p).map(p=>new T.Vector3(...p)))
function cuts(p,q){
 const A=solids(p),B=solids(q)
 for(let k=0;k<3;k++){
   dir.subVectors(A[(k+1)%3],A[k])
   const len=dir.length()
   if(len<.00001)continue
   ray.set(A[k],dir.normalize())
   if(!ray.intersectTriangle(B[0],B[1],B[2],false,tar))continue
   const d=tar.distanceTo(A[k])
   if(d>.0007&&d<len-.0007)return true
 }
 return false
}
function contact(z,matches,decide){
 const hit=[]
 for(const p of z.triangles){
   if(!matches(p))continue
   over(z,p.loX,p.hiX,p.loZ,p.hiZ,p.loY,p.hiY,q=>{
     if(p===q)return
     const kind=decide(p,q)
     if(!kind)return
     const obj=registry[kind]??={pairs:0,hits:0}
     obj.pairs++
     if(cuts(p,q)||cuts(q,p)){
       const x=+tar.x.toFixed(4),y=+tar.y.toFixed(4),d=+tar.z.toFixed(4)
       const row={x,y,d,p:p.owner,q:q.owner}
       obj.hits++;hit.push(row)
       const vals=[x,y,d]
       problem("mesh crossing",z,kind+" "+p.owner+" / "+q.owner,vals)
       if(!obj.loc)obj.loc=row
       if(!obj.range)obj.range=vals.map(x=>[x,x])
       vals.forEach((v,j)=>{obj.range[j][0]=Math.min(obj.range[j][0],v);obj.range[j][1]=Math.max(obj.range[j][1],v)})
     }
   })
 }
 if(hit.length){
   const sums={}
   for(const p of hit){let x=p.p+' / '+p.q,k=sums[x]??=[];if(!k.some(a=>Math.abs(a-p.x)<.5))k.push(+p.x.toFixed(2))}
   console.log(z.name,Object.entries(sums).map(x=>x[0]+' @ '+x[1].slice(0,15)))
 }
}

for(const {a,name,height,start,end} of bridges.links){
 const z=zone(name,a,548.5,1053.85,-8,8)
 sweep(z,'road deck',start,end,2.89,x=>[x,height(x),0],4.16,level)
 for(const [x0,x1] of [[549,start],[end,1053.5]])sweep(z,'city approaches',x0,x1,6,x=>[x,6.22,0],4.16,level)
 for(const seam of [start,end])sweep(z,'road seams',seam-.52,seam+.52,.22,x=>[x,6.22,0],4.28,{...level,tick:.025,stride:.16})
 railCross(z,0,4.78)
 contact(z,p=>p.tag==='crossing',(p,q)=>{
   if(q.tag==='network'&&p.hiY>6.32&&q.hiY>6.32)return 'visible deck / existing'
   if(q.tag==='rail')return 'rail / bridge'
   if(q.tag==='islands')return 'cliff / bridge'
   if(q.tag==='crossing'&&q.hiY>height(q.x)+1.7&&p.hiY>height(p.x)+1.7&&/拱/.test(p.owner)&&/护栏|桥名牌|指引/.test(q.owner))return 'lights-sign / vault'
 })
}
for(const {a,name,start,end,gate,landing} of bridges.watchways){
 const z=zone(name,a,1182,1879,-23,23)
 contact(z,p=>p.tag==='crossing',(p,q)=>{
   if(q.tag==='network'&&p.hiY>6.32&&q.hiY>6.32)return 'emergency deck / existing'
   if(q.tag==='islands'&&p.hiX<1834.22)return 'emergency deck / cliff'
 })
 sweep(z,'response road',1194.5,end,8,x=>[x,6.22,0],4.16,level)
 sweep(z,'turning bay inlet',end-.21,end+3.2,1,x=>[x,6.22,0],4.16,level)
 sweep(z,'response seam',start-.52,start+.52,.22,x=>[x,6.22,0],4.28,{...level,tick:.025,stride:.16})
 sweep(z,'turning bay',0,tau,.054,t=>[gate+7.34*C(t),6.235,7.34*S(t)],3.22,level)
 check(z,'response lift approach',[gate+9.7,6.19,0],[1824.11,6.19,0],1.21,people)
 check(z,'response high landing',[1830.2,landing,0],[1855,landing,0],1.56,{...people,lower:.15,above:.15})
}
for(const D of bridges.docks){
 const {a,s,name,walk,x0,x1,stepY,curve,len}=D
 const z=zone(name,a,853,1007,-49,78)
 sweep(z,'walking bridge',x0,x1,.91,x=>point(walk(x)),2.46,people)
 const outward=x=>[x*C(D.street-a),6.22,-x*S(D.street-a)]
 sweep(z,'outer entrance',981,1003,1.1,outward,2.39,{...people,below:.096})
 sweep(z,'upper platform',863.77,866.26,.51,x=>[x,12.87,22.6],1.49,people)
 sweep(z,'stairs',.28,19.51,.18,t=>[863.91,stepY(t),t],1.52,steps)
 sweep(z,'shelter crossing',19.42,23.1,.37,t=>[863.91,12.87,t],1.52,people)
 // Follow the aisle between the planters and the stair, then turn towards
 // the lift. This is wider than the door and independent of the camera line.
 sweep(z,'lower lift access',.32,20.35,.29,t=>{
   const u=Math.max(0,Math.min(1,(t-16.2)/3.27))
   return [860.34-.393*u*u*(3-2*u),4.12,t]
 },1.48,people)
 check(z,'lift threshold',[859.947,4.12,20.34],[859.947,4.12,20.518],1.036,people)
 sweep(z,'camera walk',0,len,.25,t=>{
   const p=curve.getPointAt(t/len).applyMatrix4(z.inv)
   return [p.x,p.y-1.665,p.z]
 },.396,steps)
 railCross(z,22.6,3.15)
 contact(z,p=>p.tag==='crossing',(p,q)=>{
   if(q.tag==='network'&&p.hiY>6.32&&q.hiY>6.32)return 'visible skywalk / existing'
   if(q.tag==='rail')return 'rail / walking bridge'
   if(q.tag==='islands')return 'cliff / deck'
   if(q.tag==='station'&&p.loZ>.26&&p.hiY>4.25&&q.hiY>4.25)return 'platform / deck'
 })
 const p=zone(name+' · 月台',s/870,642,873,-39,39)
 sweep(p,'platform',-33,34.94,.69,t=>[865.65*C(t/870),4.12,865.65*S(t/870)],1.128,people)
 check(p,'ferry link',[844.08,1.65,0],[845.83,1.65,0],1.79,people)
 sweep(p,'ferry slope',845.87,858.03,.5,x=>[x,1.65+2.47*(x-845.87)/12.12,0],1.79,{...people,lower:.15,above:.107,below:.113})
 check(p,'ferry connection',[858.05,4.12,0],[865.24,4.12,0],1.77,people)
 sweep(p,'inner promenade',644,652,.41,x=>[x,6.16,0],1.71,people)
 sweep(p,'inner slope',652,675.3,.5,x=>[x,6.16-2.86*(x-652)/23.3,0],1.71,{...people,below:.089})
 sweep(p,'inner stairs',675.3,681.94,.16,x=>[x,1.65+1.65*(681.94-x)/6.64,0],1.64,steps)
 check(p,'inner quay',[681.95,1.65,0],[684.94,1.65,0],1.61,people)
}
// Test lower and upper levels separately. Door leaves terminate a route.
function stationCheck(name,a){
 const z=zone(name,a,1792,2023,-132,122)
 const route=bridges.response.route(Math.round(a/pi*2))
 // Probe the full body rectangle including front and rear overhang while
 // steering around each of the three bends. The envelope includes both mirrors.
 for(let d=route.front;d<route.length+48;d+=.47){
   const {x,z:q,dx,dz}=route.local(d)
   const end=t=>[1900+x+t*dx,6.22,q+t*dz]
   check(z,'support vehicle sweep',end(-2.85),end(2.85),1.48,{...level,height:3.36,tick:.39,stride:.4})
 }
 sweep(z,'tracking camera',route.front,route.length+45,.44,d=>{
   const p=route.local(d)
   return [1900+p.x+1.35*p.dz,6.22,p.z-1.35*p.dx]
 },.37,{...level,height:4.57,tick:.4,stride:.36})
 const road=bridges.response.ramp
 sweep(z,'station bypass',0,road.length,.54,d=>{
   const p=road.pose(d)
   return [1900+p.x,6.22,p.z]
 },4.39,{...level,height:4.61,tick:.19,stride:.29})
 contact(z,p=>/^(双向联络道|臂架、护栏及灯槽)/.test(p.owner),(p,q)=>{
   if(q.tag==='clinic')return 'station bypass / rescue landing'
   if(q.tag==='islands'&&p.loZ>13.6)return 'station bypass / rocks and apron'
 })
 for(let j=-17;j<=17;j+=.5){
   const dx=Math.sqrt(17.35**2-(Math.abs(j)+.25)**2)
   check(z,'landing circle',[1855-dx,17.67,j],[1855+dx,17.67,j],.25,{...people,height:5.11,head:7.5,tick:.42})
 }
 const upper=25.47
 function deck(name,x,q,X,Q,h=upper,w=1.8,opts=people){
   check(z,name,[1900+x,h,q],[1900+X,h,Q],w,opts)
 }
 deck('H pad approach',-45,0,-26.53,0,17.67,1.28)
 deck('front transfer',-21.75,0,-20.06,0,upper,1.35)
 deck('rear walk',20.06,0,40.87,0)
 sweep(z,'response rear road',1962.3,2020,6,x=>[x,6.22,0],4.16,level)
 sweep(z,'response rear circle',0,tau,.056,t=>[1958+5.99*C(t),6.235,5.99*S(t)],2.484,level)
 deck('rear lift',49.03,0,54.81,0,6.194,1.51)
 for(let s of [-1,1]){
   deck('upper transfer',0,20.05*s,0,34*s)
   deck('upper transfer',0,34*s,12,34*s)
   deck('outer transfer',12,34*s,12,s>0?89:-73.64)
   deck('lift to apron',12,46.2*s,16.31,46.2*s,upper,1.32)
   deck('apron',-60.92,46.2*s,16.31,46.2*s,5.15,1.279)
 }
 deck('upper north',12,89,16.31,89,upper,1.31)
 deck('lower north',-8.83,89,16.31,89,11.34,1.27)
 deck('lower south',12,-97.31,12,-78.34,14.34,1.27)
}
for(const {name,a} of bridges.watchways)stationCheck(name,a)
for(const [name,a,end,finish] of [['钢铁森林',165,1363,1376.57],['星环站',255,1309,1325.72]]){
 const extent=a===255?127:162
 const z=zone(name,a*pi/180,1193,1414,-extent,extent)
 check(z,'island feed',[1194.5,6.22,0],[end-4.31,6.22,0],4.16,level)
 sweep(z,'island circle',0,tau,.056,t=>[end+5.99*C(t),6.235,5.99*S(t)],2.484,level)
 check(z,'inner cover',[end+3.69,6.184,0],[finish-.63,6.184,0],2.43,people)
 if(a===165){
   const fromBlock=(x,y,v)=>[1385+x*.63,.92*y,.83*v]
   for(const [x,v,edge,alongZ] of [[-132,112,-98,false],[-56,182,154,true],[-149,-84,-70,false],[-132,-112,-98,false]]){
     const p=fromBlock(x,4.25,v)
     const lo=fromBlock(alongZ?x:x+16.75,4.25,alongZ?v-12.65:v)
     const hi=fromBlock(alongZ?x:edge,5.605,alongZ?edge:v)
     const lip=fromBlock(alongZ?x:edge+4.12,5.605,alongZ?edge-4.12:v)
     const width=alongZ?1.311:1.68
     check(z,'cargo quay',p,lo,width,people)
     check(z,'cargo ramp',lo,hi,width,people)
     check(z,'apron seam',hi,lip,width,people)
   }
 }
 if(a===255){
   const datum=6.146
   const walk=(x,q,X,Q)=>check(z,'star pier',[1356+x,datum,q],[1356+X,datum,Q],1.39,people)
   for(let s of [-1,1]){
     walk(0,s*30.78,0,s*63.42)
     walk(0,s*50,-39.69,s*50)
     walk(18.56,s*82,33.695,s*82)
     walk(0,s*100.57,0,s*110.685)
   }
 }
}

// Infer district foundations directly from the two triangles on each cap.
// Coordinates are measured in the land object's local space. Test the
// underlying wider quay skirt too, not just the visible top plate.
const harbor=scene.getObjectByName("莫缇 · 钢铁森林"),pads=new Map(),blocks=new Map()
for(const m of harbor.children)if(m.isMesh){
 const P=m.geometry.attributes.position,I=m.geometry.index
 for(let i=0;i<(I?I.count:P.count);i+=3){
   const a=I?I.getX(i):i,y=P.getY(a)
   const quay=Math.abs(y-4)<.0002
   if(!quay&&Math.abs(y-5.605)>.0002)continue
   const b=I?I.getX(i+1):i+1,c=I?I.getX(i+2):i+2
   if(Math.abs(P.getY(b)-y)+Math.abs(P.getY(c)-y)>.0002)continue
   const xs=[a,b,c].map(k=>P.getX(k)),zs=[a,b,c].map(k=>P.getZ(k))
   const w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs)
   if(Math.abs(w-(quay?35:28))+Math.abs(d-(quay?26:28))>.001)continue
   const x=Math.min(...xs)+w/2,v=Math.min(...zs)+d/2
   ;(quay?pads:blocks).set([x,v].join(),{x,v,w,d})
 }
}
assert.equal(pads.size,4)
assert.ok(blocks.size>45,'No steel district foundations')
let gap=Infinity
for(const p of pads.values())for(const q of [...pads.values(),...blocks.values()]){
 if(p===q)continue
 const dx=Math.abs(p.x-q.x)-(p.w+q.w)*.5,dz=Math.abs(p.v-q.v)-(p.d+q.d)*.5
 assert.ok(dx>.001||dz>.001,'Harbor overlap '+JSON.stringify([p,q]))
 gap=Math.min(gap,Math.hypot(Math.max(0,dx)*.63,Math.max(0,dz)*.83))
}
console.log('Cargo quays',pads.size,'blocks',blocks.size,'minimum open water',fmt(gap))

// Compare the outer dial in its own coordinates with the top of the actual
// dome and conservatively bound all moving nested rings by their sweep radii.
const lab=scene.getObjectByName('索拉里斯 · 星之所向')
const dial=lab.children.find(m=>m.isGroup&&m.rotation.y===-1.05)
assert.ok(dial,'Star ring was not included')
let dome=-Infinity,frameMin=Infinity,rotorBound=0
for(const m of lab.children)if(m.isMesh){
 const p=m.geometry.attributes.position
 for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(m.matrix)
   if(Math.hypot(v.x,v.z)<32.2)dome=Math.max(dome,v.y)
 }
}
for(const m of dial.children){
 if(m.isMesh){
   const p=m.geometry.attributes.position
   for(let i=0;i<p.count;i++)frameMin=Math.min(frameMin,p.getY(i)+dial.position.y)
 }else if(m.isGroup)for(const n of m.children)if(n.isMesh){
   const p=n.geometry.attributes.position
   for(let i=0;i<p.count;i++)rotorBound=Math.max(rotorBound,v.fromBufferAttribute(p,i).length())
 }
}
const orbitClearance=Math.min(frameMin,dial.position.y-rotorBound-1.42)-dome
console.log('Dome',fmt(dome),'outer dial',fmt(frameMin),'moving envelope',fmt(rotorBound+1.42),'gap',fmt(orbitClearance))
assert.ok(Number.isFinite(orbitClearance)&&orbitClearance>.61&&rotorBound>0)

console.log('Static meshes',groups,'selected triangles',imported)
console.table(counts)
console.table(registry)
console.log('Total checks',Object.values(counts).reduce((s,d)=>{for(let [k,v] of Object.entries(d))s[k]=(s[k]||0)+v;return s},{}))
console.table(overhead)
console.table(Object.entries(minima).map(([cat,p])=>({cat,minimum:fmt(p.gap),zone:p.zone,name:p.name,position:p.point.map(fmt).join(',')})))
for(let [k,v] of examples)console.log(k,v.n,v.at)
assert.equal(overhead.length,10)
assert.equal(examples.size,0,'Bridge or transfer clearance failure')
