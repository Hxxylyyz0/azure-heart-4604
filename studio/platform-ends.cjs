// Test installed, merged meshes, in station arc coordinates. The station
// is repeated at six angles, on two different radii. All dimensions in m.
const assert=require('node:assert/strict'),fs=require('node:fs')
process.chdir(__dirname)
const T=global.THREE=require('./three.min.js')
const gradient={addColorStop(){}}
global.document={createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return gradient},createRadialGradient(){return gradient}},{get(t,p){return t[p]??(()=>{})}})
}}}}
const makeCity=new Function(fs.readFileSync('world.js','utf8')+fs.readFileSync('city.js','utf8')+';return makeCity')()
const scene=new T.Scene(),city=makeCity(T,scene),root=scene.children[0],V=T.Vector3
const pi=Math.PI,tau=2*pi,deck=20.78
const stats={ends:0,endRays:0,tactile:0,rearRays:0,passage:0,stairs:0,landings:0,approach:0,stairPanes:0,stairDots:0,lifts:0,footings:0,signs:0,names:0,trackGap:0}
const areas=Array.from({length:6},()=>new Map())
const forecourt=[]
const glass=new Set()
const ray=new T.Ray(new V(),new V()),down=new V(0,-1,0),point=new V()
const key=(u,v)=>u*2048+v
let cost=0
root.traverse(o=>{
 if(!o.isMesh)return
 const g=o.geometry
 cost+=g.index.count/3*(o.isInstancedMesh?o.count:1)
 if(!/^中枢区 · |^C0. · 站台器物/.test(o.name))return
 const p=g.attributes.position,idx=g.index.array
 if(!p)return
 assert.ok(p.array.every(Number.isFinite),o.name+' position')
 for(const key of ['normal','color','uv']){
   const attr=g.attributes[key]
   if(!attr)continue
   assert.equal(attr.count,p.count,o.name+' '+key+' length')
   assert.ok(attr.array.every(Number.isFinite),o.name+' '+key+' values')
 }
 const toV=i=>new V().fromBufferAttribute(p,i)
 for(let j=0;j<idx.length;j+=3){
   const i=idx[j],sx=p.getX(i),sz=p.getZ(i)
   const r=Math.hypot(sx,sz)
   if(r<205||r>232){
     // Top of plaza is a fan from the city centre to the sea wall. Its
     // vertices are outside our narrow station-centred spatial index.
     if((r<.01||Math.abs(r-391.7)<.01)&&
        Math.abs(p.getY(i)-6.12)<.001&&Math.abs(p.getY(idx[j+1])-6.12)<.001&&Math.abs(p.getY(idx[j+2])-6.12)<.001)
        forecourt.push([toV(i),toV(idx[j+1]),toV(idx[j+2])])
     continue
   }
   const A=toV(i),B=toV(idx[j+1]),C=toV(idx[j+2])
   if(Math.min(A.y,B.y,C.y)>25.3)continue
   const t={A,B,C,material:o.material}
   const d=(Math.floor(Math.atan2(sx,sz)*3/pi)+6)%6
   const u=(d+.5)*pi/3
   const x=v=>Math.floor((v.x*Math.cos(u)-v.z*Math.sin(u))/2)
   const z=v=>Math.floor((v.x*Math.sin(u)+v.z*Math.cos(u))/2)
   if(Math.min(x(A),x(B),x(C))>19||Math.max(x(A),x(B),x(C))< -23)continue
   const bank=areas[d]
   for(let X=Math.min(x(A),x(B),x(C));X<=Math.max(x(A),x(B),x(C));X++)for(let Z=Math.min(z(A),z(B),z(C));Z<=Math.max(z(A),z(B),z(C));Z++){
     const cell=key(X,Z)
     if(!bank.has(cell))bank.set(cell,[])
     bank.get(cell).push(t)
   }
   if(o.material.transparent&&o.material.opacity===.168)glass.add(o.material)
 }
})
assert.equal(glass.size,1)
assert.equal(forecourt.length,180)
assert.ok(cost<=890118)
let maxDeckError=0,maxLandingStep=0,failures=[]
for(let i=0;i<6;i++){
 const a=(i+.5)*pi/3,c=Math.cos(a),s=Math.sin(a)
 const vec=(x,r,y)=>new V(r*Math.sin(a+x/221),y,r*Math.cos(a+x/221))
 const tangent=(x,d)=>new V(d*Math.cos(a+x/221),0,-d*Math.sin(a+x/221))
 const radial=(x,d)=>vec(x,d,0)
 const bank=areas[i]
 function hit(p,axis,range,throughGlass=false){
   ray.set(p,axis)
   const q=p.clone().addScaledVector(axis,range)
   const x=v=>Math.floor((v.x*c-v.z*s)/2),z=v=>Math.floor((v.x*s+v.z*c)/2)
   let closest=range,chosen
   for(let u=Math.min(x(p),x(q));u<=Math.max(x(p),x(q));u++)for(let v=Math.min(z(p),z(q));v<=Math.max(z(p),z(q));v++){
     for(let t of bank.get(key(u,v))||[]){
       if(throughGlass&&glass.has(t.material))continue
       if(!ray.intersectTriangle(t.A,t.B,t.C,false,point))continue
       const d=point.distanceTo(p)
       if(d<=closest){closest=d;chosen=t}
     }
   }
   return chosen?{distance:closest,face:chosen}:undefined
 }
 function check(k,v,...ctx){
   if(!v)failures.push([i,k,...ctx])
   else stats[k]++
 }
 for(const side of [-1,1]){
   const front=221+side*3.37,back=side<0?210.6:229.89,width=Math.abs(back-front)
   for(const end of [-1,1]){
     stats.ends++
     const x=end*31.884
     for(let u=.187;u<width-.113;u+=.039){
        const r=front+side*u
        for(let h of [.092,.381,1.14]){
          const result=hit(vec(x,r,deck+h),tangent(x,end),.54)
          check('endRays',result&&result.distance>.17,side,end,u,h,result?.distance)
        }
     }
     for(let u=.37;u<width-1.59;u+=.067){
       const p=vec(end*31.61,front+side*u,deck+.2)
       const probe=hit(p,down,.31)
       check('tactile',probe&&Math.abs(probe.distance-.172)<.001,side,end,u,probe?.distance)
     }
     const center=front+side*(.184+(width-.289)/(side===1?4:5)*1.5)
     const sign=hit(vec(end*31.88,center,deck+.81),tangent(end*31.88,end),.66)
     check('signs',sign?.face.material.map?.image?.width===512,side,end,sign?.face.material.map?.image?.width)
     const name=hit(vec(end*32.64,center,deck+.81),tangent(end*32.64,-end),.66,true)
     check('names',name?.face.material.map?.image?.width===2048,side,end,name?.face.material.map?.image?.width)
     // The end rail must not overhang the white platform edge or train.
     for(let h=.04;h<1.213;h+=.02){
       const obstacle=hit(vec(end*31.89,front+side*.099,deck+h),tangent(end*31.89,end),.76)
       check('trackGap',!obstacle,side,end,h,obstacle?.distance)
     }
   }
   for(let n=-422;n<=422;n++){
     const x=n*.076
     if(side<0&&x>-8.61&&x< -4.18)continue
     const origin=back+side*.266
     for(let h of [.063,.48,1.15]){
       const out=hit(vec(x,origin,deck+h),radial(x,-side),.53)
       check('rearRays',out&&out.distance<=.463,side,x,h,out?.distance)
     }
   }
   for(let m of [-22.42,22.42]){
     // A sealed spandrel faces the thin kerb. Only the platform face has doors.
     for(let u of [-.054,0,.054]){
       const backWall=hit(vec(m+u,back-side*.202,deck+.566),radial(m+u,-side),.45)
       const frontDoor=hit(vec(m+.56+u,back-side*3.931,deck+.566),radial(m+u,side),.86)
       check('lifts',backWall&&Math.abs(backWall.distance-.066)<.003&&frontDoor&&Math.abs(frontDoor.distance-.459)<.009,side,m,backWall?.distance,frontDoor?.distance)
     }
   }
   // Through corridor and boarding face remain continuous.
   for(let j=-173;j<=173;j++){
     const x=j*.179
     for(let u of [.91,1.57]){
       const p=vec(x,front+side*u,deck+1.92)
       const floor=hit(p,down,2.13)
       if(floor)maxDeckError=Math.max(maxDeckError,Math.abs(floor.distance-1.92))
       check('passage',floor&&Math.abs(floor.distance-1.92)<.009,side,x,u,floor?.distance)
     }
   }
 }
 // Descend from the surveyed platform notch, not the generator's bottom
 // origin. Check headroom, full clear width and the two glazing strips.
 const step=(deck-6.12)/79
 let x=-8.65,y=deck
 function floorAt(x,y,kind){
   for(let r of [206.93,207.26,208.4,209.61,209.89]){
     const p=vec(x,r,y+2.18)
     const floor=hit(p,down,2.31)
     check(kind,floor&&Math.abs(floor.distance-2.18)<.003,x,r,floor?.distance)
   }
   for(let side of [-1,1]){
     const rail=hit(vec(x,208.4+side*1.52,y+.69),radial(x,side),.39)
     check('stairPanes',rail&&rail.distance<.198&&rail.distance>.119,x,side,rail?.distance)
   }
 }
 for(let j=0;j<79;j++){
   if(j&&j%16===0){
     for(let t=.12;t<1.58;t+=.14)floorAt(x-t,y,'landings')
     x-=1.58
   }
   floorAt(x-.143,y,'stairs')
   x-=.2865;y-=step
 }
 for(let u=.08;u<2.57;u+=.145)for(let r=206.91;r<209.91;r+=.13){
   const obstacle=hit(vec(x-u,r,y+2.17),down,2.138)
   const grounded=forecourt.some(abc=>ray.intersectTriangle(...abc,false,point)&&Math.abs(point.y-y)<.001)
   check('approach',grounded&&!obstacle,x-u,r,obstacle?.distance)
 }
 for(const [chain,h] of [[x-.59,y],[-8.06,deck]])for(let r=206.91;r<209.91;r+=.04){
   const dots=hit(vec(chain,r,h+.61),down,.771)
   check('stairDots',dots&&Math.abs(dots.distance-.582)<.001,chain,r,dots?.distance)
 }
 for(let x of [-7.91,-6.56,-5.49])for(let r=206.99;r<212.78;r+=.037){
   const p=vec(x,r,deck+1.1)
   const floor=hit(p,down,1.3)
   if(floor)maxLandingStep=Math.max(maxLandingStep,Math.abs(floor.distance-1.1))
   check('footings',floor&&Math.abs(floor.distance-1.1)<.046,x,r,floor?.distance)
 }
}
const totalTests=Object.values(stats).reduce((a,b)=>a+b)-stats.ends
console.log({stats,totalTests,cost,maxDeckError,maxLandingStep})
if(failures.length){
 const rows=new Map()
 for(let [i,k,...v] of failures){if(!rows.has(k))rows.set(k,[]);rows.get(k).push([i,...v])}
 for(let [k,values] of rows)console.log(k,values.length,JSON.stringify(values.slice(0,4)))
}
assert.equal(failures.length,0)
assert.equal(stats.ends,24)
assert.equal(stats.signs,24)
assert.equal(stats.names,24)
console.log('All stations pass both platform directions, end rails, glass and lift clearances.')
