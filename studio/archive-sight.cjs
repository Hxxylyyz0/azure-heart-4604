// Dolly visibility while travelling as well as at a drawer. Build a small
// acceleration tree for the static architecture, excluding the trolley,
// shelves and actual drawer. All three rays terminate on its brass frame.
process.chdir(__dirname)

const T=require('./three.min.js'),fs=require('node:fs'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync(name+'.js','utf8')
const blank=new Proxy({},{get:(_,k)=>k==='width'||k==='height'?1:()=>blank})
const source=['world','heartwood','relay'].map(read).join('\n;\n')+'\nreturn {makeArchive,makeRelay,heartPalette}'
const studio=new Function('THREE','document','Path2D','globalThis',source)(T,{getElementById:()=>null,createElement:()=>blank},class {},{stock:{canopies:new T.Texture(),surfaces:new T.DataArrayTexture(),brushed:new T.Texture(),cetacea:new T.Texture()}})

const archive=studio.makeArchive(T),scene=archive.scene
scene.updateMatrixWorld(true)
const gallery=scene.children.find(o=>o.userData.catalogue)
const hall=scene.getObjectByName('环廊 · 自动存取车')
assert.ok(hall&&gallery)
const triangles=[],P=[new T.Vector3(),new T.Vector3(),new T.Vector3()],obb=new T.Box3()
scene.traverse(o=>{
 if(!o.isMesh||o.material.transparent||o.parent===hall||o.parent===gallery||o.isInstancedMesh)return
 const g=o.geometry,pos=g.attributes.position,ii=g.index
 if(!g.boundingBox)g.computeBoundingBox()
 obb.copy(g.boundingBox).applyMatrix4(o.matrixWorld)
 if(obb.max.y<10||obb.min.y>15) return
 for(let k=0;k<(ii?.count??pos.count);k+=3){
    for(let j=0;j<3;j++)P[j].fromBufferAttribute(pos,ii?ii.getX(k+j):k+j).applyMatrix4(o.matrixWorld)
    obb.setFromPoints(P)
    if(obb.max.y<10||obb.min.y>15||P.every(p=>Math.hypot(p.x,p.z)<25))continue
    triangles.push({p:P.map(v=>v.clone()),bounds:obb.clone(),center:obb.getCenter(new T.Vector3()),name:o.name||o.parent.name})
 }
})
function split(ts){
 const box=new T.Box3()
 for(const tr of ts)box.union(tr.bounds)
 if(ts.length<=12)return {box,ts}
 const v=box.getSize(new T.Vector3()),axis=v.x>v.z?v.x>v.y?'x':'y':v.z>v.y?'z':'y'
 const i=ts.length>>1
 ts.sort((l,r)=>l.center[axis]-r.center[axis])
 return {box,left:split(ts.slice(0,i)),right:split(ts.slice(i))}
}
const tree=split(triangles),R=new T.Ray(),pt=new T.Vector3()
let tries=0,hit=0,flat=0
function block(node,dist){
 if(!R.intersectsBox(node.box))return
 if(!node.ts)return block(node.left,dist)||block(node.right,dist)
 for(const q of node.ts){
    if(R.intersectTriangle(...q.p,false,pt)&&R.origin.distanceTo(pt)<dist-.15)return q
 }
}
const debug=process.argv[2]==='audit'
for(let j=0;j<6;j++){
 const counts={},first={}
 for(let k=0;k<=2600;k++){
   const t=k*.1,q=archive.observe(t,j),eye=q.eye,a=q.aim.clone()
   const radial=new T.Vector3(a.x,0,a.z).normalize(),side=new T.Vector3(-radial.z,0,radial.x)
   for(const sign of [-1,0,1]){
     const end=a.clone().addScaledVector(side,sign*.492)
     R.origin.copy(eye);R.direction.copy(end).sub(eye).normalize()
     const h=block(tree,eye.distanceTo(end))
     tries++
     if(!h)continue
     hit++
     if(!sign)flat++
     const id=h.name+' @'+Math.hypot(pt.x,pt.z).toFixed(0)
     counts[id]=(counts[id]||0)+1
     first[id]??=t.toFixed(1)
   }
 }
 if(debug)console.log(j,counts,first)
}
assert.ok(triangles.length>1800)
console.log('Archive dolly, fixed interior',triangles.length,'triangles /',tries,'sight rays /',hit,'obstructions, centre',flat)
if(!debug)assert.equal(hit,0)
// Ascend the rows and approach each arch from both sides. Reapplying
// collision at rest must never drag a released camera around the hall.
let adjusted=0,largest=0,maxRepeat=0
for(let i=0;i<12;i++)for(let dy=0;dy<=25;dy++)for(let j=-16;j<=16;j++){
 const sign=i%2?1:-1,a=(i+.5)*Math.PI/6+sign*j*.012
 const radius=24+2.91*Math.cos(.22*j),y=8.4+.198*dy
 const goal=new T.Vector3(radius*Math.cos(a),y,-radius*Math.sin(a))
 const after=archive.clamp(goal.clone()),change=after.distanceTo(goal)
 if(change>.0001)adjusted++
 largest=Math.max(largest,change);maxRepeat=Math.max(maxRepeat,archive.clamp(after.clone()).distanceTo(after))
}
console.log('Free camera samples 10296, adjustments',adjusted,'largest correction',largest,'settling',maxRepeat)
assert.ok(adjusted>200&&largest<3.2&&maxRepeat<.003)
