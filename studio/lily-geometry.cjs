// CPU-only check of the pond planting, vertex sharing, waterline and notch.
// Run from the project directory with node studio/lily-geometry.cjs.
const T=require('./three.min.js'),fs=require('node:fs'),assert=require('node:assert/strict')
const crypto=require('node:crypto'),src=fs.readFileSync(__dirname+'/sports.js','utf8')
const plant=new Function(src+';return pondBotany')()
const gardens=[[3,3],[32,5],[33,1],[34,7],[35,15],[36,19]],placements=[],Y=6.27
const motion=Number(src.match(/transformed\.y\+=(\.[0-9]+)\*lift;/)[1])
const bias=Number(src.match(/transformed\+=sight\*\((\.[0-9]+)\/max/)[1])
const [,offset,scale,span]=src.match(/pondLevel\+(\.[0-9]+)\+(\.[0-9]+)\*\((\.[0-9]+)-depth\)/)
const koiSurface=Number(offset)+Number(scale)*Number(span)
const eyes=[new T.Vector3(11.154,Y+.755,9.17),new T.Vector3(10.492,Y+3.256,7.64)]
let closest=1,highest=0,count=0,flat=0,triangles=0,vertices=0,petals=0,buds=0,oldVertices=0
let rayDeviation=0,minClearance=1
const histogram={}
for(const [id,sector] of gardens){
 const seen=new Set(),edge=new Set()
 const layout=plant(T,{curvedPanel(a,b,c,d,tint,tag){
   triangles+=2
   const blade=tag===20||tag===20.1
   if(blade){
     const up=(p,q,r)=>(q.z-p.z)*(r.x-p.x)-(q.x-p.x)*(r.z-p.z)
     assert(up(a,b,c)>0&&up(a,c,d)>0)
   }
   if(tag===21)petals++
   if(tag===4.4){
     assert(a.u<1&&b.u>1&&c.u>1&&d.u<1)
     assert(a.v===b.v&&c.v===d.v&&a.v<c.v&&c.v-a.v<.04)
   }
   for(const v of [a,b,c,d]){
     if(seen.has(v))continue
     seen.add(v)
     histogram[tag]=(histogram[tag]||0)+1
     assert(Number.isFinite(v.x+v.y+v.z+v.u+v.v))
     assert(Math.abs(v.n.length()-1)<1e-6)
     if(blade){
       const height=v.y-Y-.081
       closest=Math.min(closest,height-motion)
       highest=Math.max(highest,height+motion)
       if(height<.0075)flat++
       count++
       assert(v.n.y>.39)
       for(const eye of eyes){
         const p=v.clone()
         p.y-=motion
         const sight=eye.clone().sub(p)
         const proxy=p.clone().addScaledVector(sight,bias/Math.max(.083,sight.y))
         minClearance=Math.min(minClearance,proxy.y-Y-.081-koiSurface)
         rayDeviation=Math.max(rayDeviation,sight.normalize().distanceTo(eye.clone().sub(proxy).normalize()))
       }
       if(Math.hypot(v.u,v.v)>.9999)edge.add(v)
     }else if(tag===4.4)assert(Math.abs(v.y-Y-.08197)<1e-6)
   }
 }},id,sector,Y)
 assert(edge.size>layout.length*24)
 vertices+=seen.size;placements.push(layout)
 for(const pad of layout){
   buds+=Number(pad.bud)
   oldVertices+=4*(1+2*(pad.bud?36:21)+(pad.bud?6+15*10+15*4:0))
 }
}
// Reference layout before the curved-sheet work. Round the metre values to
// six decimals to avoid sensitivity to platform-specific libm rounding.
const hash=crypto.createHash('sha256').update(JSON.stringify(placements,(key,x)=>typeof x==='number'?+x.toFixed(6):x)).digest('hex')
console.log({hash,gardens:gardens.length,pads:placements.flat().length,buds,vertices,oldVertices,triangles,petals,histogram,
  rayDeviation,minKoiClearanceMM:1000*minClearance,
  minHeightMM:1000*closest,maxHeightMM:1000*highest,lowLeafPct:100*flat/count})
assert(placements.flat().length===314)
assert.equal(hash,'59028498fe47a2cccb3045e06bb1ec8bf18dcf042d8199a02b17665d1c52c1ee')
assert(closest>.001&&highest<.042&&flat/count>.8)
assert(rayDeviation<1e-12&&minClearance>.001)
assert(vertices<oldVertices*1.4&&triangles<160000)
