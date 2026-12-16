// Test the actual ferry envelope, moving boarding ramps and the corridor at both berths.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js')
const ct=new Proxy({createLinearGradient(){return {addColorStop(){}}},createRadialGradient(){return {addColorStop(){}}},measureText(s){return {width:s.length*20}}},{get(t,p){return t[p]??(()=>{})}})
global.document={createElement(){return {getContext(){return ct}}}}
const src=['world','ocean','pier','ferry'].map(name=>fs.readFileSync(path.join(__dirname,name+'.js'),'utf8')).join('\n')
const api=new Function(src.replace(' update.pose=(t,i)=>',' update.audit={pose,craft,mould}; update.pose=(t,i)=>')+';return {makeFerries,makeOcean,makePiers,wharves}')()
const V=T.Vector3,S=new T.Scene(),ocean=api.makeOcean(T,S,{},{}),tick=api.makeFerries(T,S,ocean)
const {craft,pose,mould}=tick.audit
const pier=S.children.slice()
api.makePiers(T,S);S.updateMatrixWorld(true)
const berths=S.children.filter(o=>!pier.includes(o))
const ray=new T.Raycaster(),pos=new V(),eye={position:new V(),fov:55}
const words=x=>Number(x.toFixed(6))
const inside=(p,q)=>p>q-.001&&p<q+.001
function inspections(root,box,frame){
  const tr=new T.Triangle(),hits=[]
  root.traverseVisible(o=>{
    if(!o.isMesh)return
    const g=o.geometry,v=g.attributes.position,is=g.index.array
    const m=new T.Matrix4().multiplyMatrices(frame,o.matrixWorld)
    for(let k=0;k<is.length;k+=3){
      tr.a.fromBufferAttribute(v,is[k]).applyMatrix4(m)
      tr.b.fromBufferAttribute(v,is[k+1]).applyMatrix4(m)
      tr.c.fromBufferAttribute(v,is[k+2]).applyMatrix4(m)
      if(box.intersectsTriangle(tr))hits.push([o.name||o.parent.name,tr.a.toArray().map(words)])
    }
  })
  return hits
}
function decks(xs,root,sign,start,end){
 let missing=[],step=0,minimum=99,maximum=-99
 const frame=root.matrixWorld.clone().invert()
 for(const z of [-.45,0,.45]){
  let old=null
  for(let j=0;j<=124;j++){
    const p=new V(sign*(start+j*(end-start)/124),2.011,z)
    ray.set(p.applyMatrix4(root.matrixWorld),new V(0,-1,0))
    let hits=ray.intersectObjects(xs,true).filter(o=>o.object.isMesh)
    if(!hits.length){missing.push([j,z]);continue}
    let y=hits[0].point.applyMatrix4(frame).y
    if(y<1.63||y>1.783)missing.push([j,z,words(y)])
    // Distinguish a steep but continuous tread from an actual gap.
    if(old!==null&&Math.abs(y-old)>.032){
      let hi=old
      const startX=start+(j-1)*(end-start)/124
      for(let n=1;n<9;n++){
        const sgn=sign*(startX+(end-start)*n/992)
        const spot=new V(sgn,2.011,z).applyMatrix4(root.matrixWorld)
        ray.set(spot,new V(0,-1,0))
        const result=ray.intersectObjects(xs,true).find(o=>o.object.isMesh)
        if(!result){missing.push([j,z,n]);continue}
        const h=result.point.applyMatrix4(frame).y
        if(h<1.63||h>1.783)missing.push([j,z,n,words(h)])
        step=Math.max(step,Math.abs(h-hi));hi=h
      }
    }else if(old!==null)step=Math.max(step,Math.abs(y-old))
    old=y;minimum=Math.min(minimum,y);maximum=Math.max(maximum,y)
  }
 }
 return {missing,step,minimum,maximum}
}
const resources=new Set()
let zeros=0,normalCount=0,degenerate=0,error=0,bytes=0
for(const x of craft) x.vessel.traverse(m=>{
 if(!m.isMesh||resources.has(m.geometry))return
 resources.add(m.geometry)
 const g=m.geometry
 for(const a of Object.values(g.attributes)){
   bytes+=a.array.byteLength
   for(let q of a.array)if(!Number.isFinite(q))throw Error(m.name+' invalid vertex')
 }
 bytes+=g.index.array.byteLength
 if(g.attributes.normal){
   const a=g.attributes.normal
   for(let j=0;j<a.count;j++){normalCount++;if(pos.fromBufferAttribute(a,j).lengthSq()<.001)zeros++}
 }
})
console.log('Geometry buffers',resources.size,'MiB',words(bytes/1048576),'normals',normalCount,'zero',zeros)
for(const [name,g] of Object.entries(mould))if(g.index?.count)console.log(name,g.index.count/3)
assert(craft.length===4)
let poses=0,open=0,moving=0,contacts=0,minRail=99,worst=0,drift=0,passes=0,baseGap=0
for(const [i,f] of craft.entries()){
 const {bay,vessel}=f,[body,proxy,boarding]=vessel.children
 const ends=boarding.children.slice(-2)
 let tested=[false,false],near=0,far=0
 for(let j=0;j<=4560;j++){
    const t=j/60
    eye.position.copy(tick.pose(t,i))
    tick(t,0,eye)
    let p=pose(t,i);poses++
    const port=p.dir===1?0:1
    assert(bay.visible&&boarding.visible&&!proxy.visible)
    vessel.updateWorldMatrix(true,true)
    for(let k=0;k<2;k++){
      const end=ends[k],[leaf,arms,left,right]=end.children
      const gate=left.position.z<-.000001
      const folded=inside(leaf.rotation.z,Math.PI*.5)
      assert(inside(left.position.z,-right.position.z))
      const atRest=k===port&&p.elapsed<=9.
      if(!atRest){
        assert(!gate&&folded&&arms.position.x<.001)
        moving++
        continue
      }
      if(gate){
        assert(inside(arms.position.x,1.156)&&!folded)
        open++
      }
      if(!folded){
        assert(Math.abs(vessel.position.y)<1e-7&&Math.abs(vessel.rotation.z)<1e-7)
        // Check every ramp vertex against the actual strip, decking and steps.
        const plate=leaf.geometry.attributes.position
        for(let j=0;j<plate.count;j++){
          pos.fromBufferAttribute(plate,j).applyMatrix4(leaf.matrix)
          const x=vessel.position.x+pos.x*p.dir
          let deck=-1
          if(port)deck=x< -185?1.65:-1
          else if(x>=-29.835)deck=Math.abs(x+29.407)<.0405?1.684:1.666
          if(pos.y<deck-.000001)console.log('Contact',x,pos.toArray(),deck,j)
          assert(pos.y>=deck-.000001)
        }
        for(const z of [-.748,0,.748]){
          pos.set(8.186+(port?.0245:-.0245),1.662,z).applyMatrix4(leaf.matrix)
          let x=vessel.position.x+pos.x*p.dir
          if(port?x< -185:x> -29.985){
             const floor=port?1.65:x>=-29.4475?1.684:1.666
             minRail=Math.min(minRail,pos.y-floor)
             assert(pos.y>=floor-.000001)
             if(gate){
               contacts++
               worst=Math.max(worst,Math.abs(pos.y-floor))
               assert(Math.abs(pos.y-floor)<1.e-6)
             }
          }
        }
      }
    }
    if(!tested[port]&&p.elapsed>3.1&&p.elapsed<5.9){
      const frame=vessel.matrixWorld.clone().invert()
      const span=p.dir===1?[-5.032,8.183]:[-8.183,5.032]
      const corridor=new T.Box3(new V(span[0],1.773,-.59),new V(span[1],3.563,.59))
      const hits=inspections(vessel,corridor,frame)
      if(hits.length)console.log('Corridor hits',hits.length,hits.slice(0,5))
      assert.equal(hits.length,0)
      const summary=decks([bay,...berths],vessel,p.dir,4.933,8.92)
      if(summary.missing.length)console.log('No floor',summary.missing.length,summary.missing.slice(0,5))
      assert.equal(summary.missing.length,0);assert(summary.step<.044,JSON.stringify(summary))
      const clip=gate=>{let tri=0,calls=0;gate.traverseVisible(m=>{if(m.isMesh){calls++;tri+=m.geometry.index.count/3}});return [tri,calls]}
      const complexity=clip(vessel)
      console.log('Berth',i,port,'floor',words(summary.minimum),words(summary.maximum),'step',words(summary.step),'close triangles/draws',complexity)
      tested[port]=true;passes++
    }
 }
 assert(tested.every(Boolean))
 eye.position.set(-870,0,0);tick(9,0,eye)
 assert(proxy.visible&&!boarding.visible&&!body.visible)
}
assert(contacts>3000)
console.log('PASS',JSON.stringify({passes,poses,open,moving,contacts,minRail:words(minRail),worst:words(worst)}))
