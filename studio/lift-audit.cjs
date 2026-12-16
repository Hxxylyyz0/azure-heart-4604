// Sample both directions of every lift and all four terminal approaches.
// Object-space point-to-triangle tests on a stack of passenger spheres.
const assert=require('node:assert/strict'),fs=require('node:fs')
const T=global.THREE=require('./three.min.js')
process.chdir(__dirname)
global.document={createElement(){return {getContext(){return new Proxy({},{get(){return ()=>{}}})}}}}
const body=['world','ferry','network','seaway','baybus','crossings','lifts'].map(q=>fs.readFileSync(q+'.js','utf8')).join('\n')
const {makeNetwork,marineStudio,makeCrossings,makeLifts}=new Function(body+';return {makeNetwork,marineStudio,makeCrossings,makeLifts}')()
const scene=new T.Scene(),kit=marineStudio(T,scene),net=makeNetwork(T,scene),roads=makeCrossings(T,scene,kit,net)
const lifts=makeLifts(T,kit,roads),temp=new T.Vector3(),testPoint=new T.Vector3(),closest=new T.Vector3()
const box=new T.Box3(),triangle=new T.Triangle(),inverse=new T.Matrix4()
let min=Infinity,samples=0,distTests=0,failures=[],worst
function makeProbe(group){
 const parts=[]
 group.traverse(m=>{
  if(!m.isMesh)return
  const g=m.geometry,v=g.attributes.position,id=g.index
  if(!g.boundingBox)g.computeBoundingBox()
  // Index the static faces of long bridges into 8 m spatial bins.
  const cells=new Map(),mid=new T.Vector3()
  for(let i=0;i<(id?id.count:v.count);i+=3){
    for(let j=0;j<3;j++)triangle[['a','b','c'][j]].fromBufferAttribute(v,id?id.getX(i+j):i+j)
    triangle.getMidpoint(mid)
    const cell=[Math.floor(mid.x/8),Math.floor(mid.y/4),Math.floor(mid.z/8)].join('_')
    let c=cells.get(cell)
    if(!c){c={box:new T.Box3(),ix:[]};cells.set(cell,c)}
    c.ix.push(i);c.box.expandByPoint(triangle.a);c.box.expandByPoint(triangle.b);c.box.expandByPoint(triangle.c)
  }
  parts.push({m,cells:[...cells.values()],g,v,id})
 })
 return (eye,what)=>{
  group.updateMatrixWorld(true);samples++
  for(let {m,cells,g,v,id} of parts){
    const scale=m.scale
    const rad=.319/Math.min(scale.x,scale.y,scale.z)
    inverse.copy(m.matrixWorld).invert()
    temp.copy(eye).applyMatrix4(inverse)
    if(g.boundingBox.distanceToPoint(temp)>rad+1.46)continue
    for(const c of cells){
      if(c.box.distanceToPoint(temp)>rad+1.46)continue
      for(const i of c.ix){
        for(let j=0;j<3;j++)triangle[['a','b','c'][j]].fromBufferAttribute(v,id?id.getX(i+j):i+j).applyMatrix4(m.matrixWorld)
        for(let dy of [-1.246,-.928,-.61,-.292,-.002]){
          testPoint.copy(eye);testPoint.y+=dy
          triangle.closestPointToPoint(testPoint,closest)
          let d=closest.distanceTo(testPoint)
          distTests++
          if(d<min){min=d;worst={what,dy,name:m.name,d,at:closest.toArray()}}
          if(d<.32&&failures.length<9)failures.push({what,dy,name:m.name,d,at:closest.toArray()})
        }
      }
    }
  }
 }
}
for(const q of lifts.all){
 const probe=makeProbe(q.root.parent)
 for(const down of [false,true]){
  const n=Math.ceil(q.seconds*20)
  for(let j=0;j<=n;j++){
   const t=q.seconds*j/n,{eye}=q.pose(t,down)
   probe(eye,[q.name,down?'down':'up',+t.toFixed(2)])
  }
 }
 if(!q.wharf){
   for(let j=0;j<=lifts.duration*20;j++){
     const {eye}=lifts.road(q.i,j/20)
     probe(eye,[q.name,'terminal',j/20])
   }
 }
}
console.log({samples,distTests,min,worst,failures:failures.length})
if(failures.length)console.log(failures.slice(0,2))
assert.equal(failures.length,0,'Passenger space occupied')
