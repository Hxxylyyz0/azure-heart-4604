// Measure the mirrored eye against every visible patch of side glass. Include
// near-clipped panes, diagonal views, tilted saloons and both platform sides.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const T=require('./three.min.js')
const make=Function(fs.readFileSync(path.join(__dirname,'silvering.js'),'utf8')+';return silverWindow')()
const car=new T.Group(),room=new T.Group(),eye=new T.PerspectiveCamera(56,16/9,.12,10500)
const train={glass:{uniforms:{indoor:{value:1}}},coach:{rooms:[room]},cars:[car]}
const before=new T.Color(0x526800),hold=new T.WebGLRenderTarget(1,2)
let dest=hold,alpha=.34,w=0,h=0,draws=0,failure=false
const rgba=before.clone()
const renderer={extensions:{has:()=>true},info:{render:{calls:1,triangles:2}},autoClear:false,shadowMap:{autoUpdate:true},
 getDrawingBufferSize:s=>s.set(w,h),getRenderTarget:()=>dest,setRenderTarget:d=>dest=d,
 getClearColor:c=>c.copy(rgba),getClearAlpha:()=>alpha,setClearColor:(c,a)=>{rgba.set(c);alpha=a},
 render:(root,mirror)=>{
   assert.equal(root,room)
   if(failure)throw Error('CANCEL')
   assert.ok([true,false].includes(dest.scissorTest)&&dest.scissorTest)
   assert.ok(Math.abs(mirror.matrixWorld.determinant()-1)<1e-9)
   draws++
 }}
const bounce=make(T,renderer,train),gl=train.glass.uniforms
const v=new T.Vector3(),clip=new T.Vector3(),surface=new T.Vector3(),angle=new T.Quaternion(),camera=new T.Matrix4()
let jitter=81977,count=0,acc=0,peak=0,outside=0,atEdge=0,both=0,skip=0
const rng=()=>{jitter=Math.imul(1664525,jitter)+1013904223|0;return (jitter>>>0)/4294967296}
function checkState(){
 assert.equal(dest,hold)
 assert.equal(renderer.autoClear,false)
 assert.ok(renderer.shadowMap.autoUpdate&&rgba.equals(before)&&alpha===.34)
}
for(let i=0;i<3584;i++){
 const a=6.283*rng()
 car.position.set(870*(Math.cos(a)-1),3.2,-870*Math.sin(a))
 car.rotation.set(0,a,.002*Math.sin(i*.217),'YXZ')
 car.updateMatrixWorld(true)
 const dist=rng()*1.16
 const x=(i%2===0?-1:1)*dist,z=rng()*14-7
 eye.position.set(x,1.8+rng()*1.17,z).applyMatrix4(car.matrixWorld)
 angle.setFromEuler(new T.Euler((rng()-.5)*1.53,Math.PI*2*rng(),.08*(rng()-.5),'YXZ'))
 eye.quaternion.multiplyQuaternions(car.quaternion,angle)
 ;[w,h]=[[1440,810],[3840,2160],[390,837],[812,320],[810,810],[731,500]][i%6]
 eye.aspect=w/h;eye.fov=28+78*rng();eye.updateProjectionMatrix();eye.updateMatrixWorld()
 camera.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
 bounce.update(eye,(i%3)?.89:1)
 checkState()
 if(bounce.surfaces===2)both++
 if(!bounce.surfaces)skip++
 for(const card of bounce.cards){
   const {side,matrix,target}=card
   const active=gl.paneReach.value.getComponent(side<0?0:1)
   for(let j=0;j<44;j++){
     const y=2.15+.983*rng(),end=14.58*rng()-7.29
     surface.set(side*1.546,y,end).applyMatrix4(car.matrixWorld)
     clip.copy(surface).applyMatrix4(camera)
     if(Math.abs(clip.x)>.999||Math.abs(clip.y)>.999||Math.abs(clip.z)>1)continue
     count++
     if(!active){outside++;continue}
     v.copy(surface).applyMatrix4(matrix)
     const drift=Math.hypot((v.x+.958*clip.x)*w*.5,(v.y-.958*clip.y)*h*.5)
     peak=Math.max(peak,drift);acc+=drift
     if(Math.max(Math.abs(clip.x),Math.abs(clip.y))>.923)atEdge++
     const px=(v.x+1)*.5*target.width,py=(v.y+1)*.5*target.height,r=target.scissor
     if(px<r.x+1||py<r.y+1||px>r.x+r.z-1||py>r.y+r.w-1)outside++
   }
 }
}
console.log({count,draws,both,skip,atEdge,peak,mean:acc/count,outside})
assert.ok(count>18000&&atEdge>1000&&both>0&&skip>0&&peak<.000001)
assert.equal(outside,0)
failure=true
eye.position.set(0,2.5,0).applyMatrix4(car.matrixWorld)
eye.lookAt(new T.Vector3(1,2.5,0).applyMatrix4(car.matrixWorld));eye.updateMatrixWorld()
assert.throws(()=>bounce.update(eye),/CANCEL/)
checkState()
gl.indoor.value=0;bounce.update(eye)
assert.ok(!bounce.surfaces&&!bounce.calls&&!bounce.pixels)
console.log('No reflection work outside the train. Render state restored after interruption.')
