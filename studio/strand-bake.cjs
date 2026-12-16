// Prepare diffuse sky visibility for undercut rocks; executed only at build time.
// For updates, run node studio/strand-bake.cjs. No image or network inputs.
const fs=require('node:fs'),assert=require('node:assert/strict')
process.chdir(__dirname)
const T=global.THREE=require('./three.min.js')
const grad={addColorStop(){}}
global.document={createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return grad},createRadialGradient(){return grad},measureText(s){return {width:s.length*20}}},{get(o,k){return o[k]??(()=>{})}})
}}}}
const body=['world','seaway','scree','islands','rim','baybus','crossings'].map(k=>fs.readFileSync(k+'.js','utf8')).join('\n')

const {marineStudio,makeIslands}=new Function(body+';return {marineStudio,makeIslands}')()
const scene=new T.Scene()
makeIslands(T,scene,marineStudio(T,scene))
const rays=40
function exposure(mesh){
 const g=mesh.geometry,count=g.attributes.position.count
 const p=g.attributes.position.array,n=g.attributes.normal.array,idx=g.index.array
 const depth=new Float32Array(count),x=new Float32Array(count),y=new Float32Array(count)
 const visible=new Float32Array(count),weights=new Float32Array(count)
 const grid=4.16,cell=1/grid
 for(let s=0;s<rays;s++){
   // Equal solid angles from the sky hemisphere and lower ambient band.
   const a=s*2.39996323,dy=(s+.5)/rays*1.155-.155,h=Math.sqrt(1-dy*dy)
   const c=Math.cos(a),b=Math.sin(a)
   let x0=1e5,y0=x0,x1=-x0,y1=x1
   for(let i=0,k=0;i<count;i++,k+=3){
     let z=c*p[k]+b*p[k+2]
     x[i]=grid*(-b*p[k]+c*p[k+2]);y[i]=grid*(h*p[k+1]-dy*z)
     depth[i]=h*z+dy*p[k+1]
     if(x[i]<x0)x0=x[i]; if(x[i]>x1)x1=x[i]
     if(y[i]<y0)y0=y[i]; if(y[i]>y1)y1=y[i]
   }
   const W=Math.ceil(x1-x0)+3,H=Math.ceil(y1-y0)+3
   const field=new Float32Array(W*H).fill(-1e5)
   for(let j=0;j<count;j++){x[j]+=1-x0;y[j]+=1-y0}
   for(let j=0;j<idx.length;j+=3){
     const i=idx[j],u=idx[j+1],v=idx[j+2]
     const xA=x[i],yA=y[i],xB=x[u],yB=y[u],xC=x[v],yC=y[v]
     const xb=xB-xA,yb=yB-yA,xc=xC-xA,yc=yC-yA
     const det=xb*yc-xc*yb
     if(Math.abs(det)<1e-6)continue
     const m=1/det,dx=yc*m,ex=-yb*m
     const lo=Math.ceil(Math.min(xA,xB,xC)),hi=Math.floor(Math.max(xA,xB,xC))
     const ylo=Math.ceil(Math.min(yA,yB,yC)),yhi=Math.floor(Math.max(yA,yB,yC))
     const z0=depth[i],zu=depth[u]-z0,zv=depth[v]-z0
     for(let yy=ylo;yy<=yhi;yy++){
       let du=dx*(lo-xA)-xc*m*(yy-yA),dv=ex*(lo-xA)+xb*m*(yy-yA)
       for(let xx=lo,q=yy*W+xx;xx<=hi;xx++,q++,du+=dx,dv+=ex){
         if(du<0||dv<0||du+dv>1)continue
         const z=z0+zu*du+zv*dv
         if(z>field[q])field[q]=z
       }
     }
   }
   for(let i=0,k=0;i<count;i++,k+=3){
     const nl=h*(c*n[k]+b*n[k+2])+dy*n[k+1]
     if(nl<=0)continue
     const q=Math.round(x[i])+W*Math.round(y[i])
     const block=field[q]-depth[i]-.032-cell*.61/(.245+nl)
     const weight=nl*(.863+.137*dy)
     weights[i]+=weight
     if(block>0)visible[i]+=weight*Math.min(1,block*5.2)
   }
 }
 // Four bits resolve gradual occlusion changes after vertex interpolation.
 const packed=Buffer.alloc(Math.ceil(count/2))
 let average=0,deep=0
 for(let i=0;i<count;i++){
   const occlusion=weights[i]>0?visible[i]/weights[i]:.5
   assert.ok(Number.isFinite(occlusion))
   const value=Math.min(15,Math.max(0,Math.round(15*occlusion)))
   packed[i>>1]|=value<<((i&1)*4)
   average+=occlusion;if(occlusion>.8)deep++
 }
 assert(average>count*.125&&average<count*.97)
 console.log(mesh.parent.name,count,(average/count).toFixed(4),deep)
 return packed.toString('base64')
}
const rows=[]
let vertices=0
scene.traverse(m=>{
 if(m.material?.userData.coast!=='crag')return
 const g=m.geometry,p=g.attributes.position
 let hash=p.count
 for(let i=0;i<p.array.length;i+=23)hash=Math.imul(hash^Math.round(p.array[i]*64),16777619)
 vertices+=p.count
 rows.push([p.count,hash,exposure(m)])
})
assert.equal(rows.length,12)
const content='// Solid angle visibility per vertex. See strand-bake.cjs.\nconst strandShadows='+JSON.stringify(rows)+'\n'
const file='strandlight.js'
if(process.argv[2]==='audit')assert.equal(content===fs.readFileSync(file,'utf8'),true,'Outdated coast lighting archive')
else fs.writeFileSync(file,content)
console.log('Shorelight',rows.length,'regions,',vertices,'vertices,',rays*vertices,'illumination samples,',Buffer.byteLength(content),'bytes.')
