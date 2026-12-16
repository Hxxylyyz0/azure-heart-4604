// Compare the optical corridor with moving geometry using the same world poses.
const fs=require('node:fs'),assert=require('node:assert/strict')
process.chdir(__dirname)
const T=global.THREE=require('./three.min.js')
const make=new Function(['world','weather','koi'].map(k=>fs.readFileSync(k+'.js','utf8')).join('\n')+';return (scene)=>{makeWeather(THREE,scene);return makeLightStreet(THREE,scene)}')()
const street=make(new T.Scene()),cam=new T.PerspectiveCamera(55,1.78,.16,10500)
const {point,pose,root}=street
const v=new T.Vector3(),eye=point(0,5,10),pi=Math.PI
const {position:g,chart}=root.children[0].geometry.attributes
const control=[]
const axes=[1.778,1.35,1.14,.92,.75,.612,.46,.4]
for(let i=0;i<g.count;i++){
 if(chart.getZ(i)!==0&&i%4>0)continue
 if(chart.getZ(i)===0&&i%73>1)continue
 control.push(i)
}
const camOutput=[]
const {abs,cos,sin}=Math
for(const aspect of axes){
 const narrow=Math.min(1,Math.max(0,(1.38-aspect)/.89))
 const frames=[0,1,2].map(()=>({max:0,top:0,near:999,miss:0,points:0,yMin:999,rMin:Infinity,rMax:0,when:0}))
 for(let n=0;n<900;n++){
   const t=n*.3313
   street.update(t,{position:eye})
   root.updateMatrixWorld(true)
   for(let i=0;i<frames.length;i++){
     const spec=pose(i,t,narrow)
     cam.position.copy(spec.eye);cam.lookAt(spec.aim)
     cam.aspect=aspect;cam.fov=spec.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
     const out=frames[i]
     for(const j of control){
       v.fromBufferAttribute(g,j)
       const u=Math.max(0,Math.min(1.14,v.z+.476)),f=t*2.36,k=f-6.85*u
       if(chart.getZ(j)===3){
         const side=Math.sign(v.x)
         v.y+=.071*chart.getX(j)*side*abs(v.x)*3.3*sin(f-2.7*chart.getY(j)+side*.22)
         v.x+=.012*chart.getX(j)*cos(10*u+3*chart.getY(j)-f)
       }
       v.x+=(.012+.153*u*u)*sin(k)
       v.z-=.068*u*u*u*(1+.57*cos(2*k))
       v.y+=.014*cos(k*.89)
       v.applyMatrix4(root.children[0].matrixWorld)
       out.near=Math.min(out.near,v.distanceTo(cam.position))
       out.yMin=Math.min(out.yMin,v.y)
       let r=Math.hypot(v.x+870,v.z)
       out.rMin=Math.min(out.rMin,r);out.rMax=Math.max(out.rMax,r)
       v.project(cam)
       if(abs(v.x)>out.max){out.max=abs(v.x);out.when=t}
       out.top=Math.max(out.top,abs(v.y));out.points++
       if(abs(v.x)>1||abs(v.y)>1)out.miss++
     }
   }
 }
 let [first,second,third]=frames
 console.log(aspect,frames.map(x=>[+x.max.toFixed(3),+x.top.toFixed(3),+x.near.toFixed(2),x.miss,+x.when.toFixed(1)]))
 camOutput.push(...frames)
}
const body=camOutput[0]
console.log({geometryVertices:g.count,control:control.length,yMin:body.yMin,inside:body.rMin,outside:body.rMax,projections:camOutput.reduce((s,v)=>s+v.points,0)})
assert.ok(camOutput.every(x=>Number.isFinite(x.max+x.top)&&x.near>1.3))
assert.ok(body.yMin>10&&body.rMin>567&&body.rMax<585)
assert.ok(camOutput.every(x=>x.miss===0))
