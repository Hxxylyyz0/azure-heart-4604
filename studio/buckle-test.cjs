// node studio/buckle-test.cjs — check the actual, merged passenger fittings.
const fs=require('node:fs'),assert=require('node:assert/strict')
process.chdir(__dirname)
const T=global.THREE=require('./three.min.js')
global.document={createElement(){return {getContext(){return new Proxy({},{get(){return ()=>{}}})}}}}
const body=['seaway','baybus'].map(q=>fs.readFileSync(q+'.js','utf8')).join('\n')
const {marineStudio,makeBayBus}=new Function(body+';return {marineStudio,makeBayBus}')()
const scene=new T.Scene(),factory=makeBayBus(T,scene,marineStudio(T,scene))
const fleet=Array.from({length:6},(_,i)=>factory(scene,i,'青穹'))
const hardware=rig=>rig.high.getObjectByName('巴士 · 座舱织带与翻板')
const mesh=hardware(fleet[0]),g=mesh.geometry,{uv,position:p,inlay}=g.attributes
for(const rig of fleet){
  assert.equal(hardware(rig).geometry,g);assert.equal(hardware(rig).material,mesh.material)
  for(const d of [1,17,2]){
    rig.tick(0,d,0,0,false,0,0,0)
    assert.equal(hardware(rig).visible,d<16)
  }
}
assert.ok(g.index.count/3<25000)
for(const n of uv.array)assert.ok(n>=0&&n<=1)
// Check whole triangles against a continuous 53 cm aisle and four wheel wells.
const V=T.Vector3,tri=new T.Triangle(),free=[new T.Box3(new V(-3,.62,-.075),new V(1.55,2.329,.455))]
for(const x of [-2.123,2.123])for(const z of [-.81,.81])
  free.push(new T.Box3(new V(x-.562,.45,z-.239),new V(x+.562,.932,z+.239)))
for(const name of ['接驳车 · 座舱及扶手','巴士 · 缝线软座',mesh.name]){
  const {index,attributes}=fleet[0].high.getObjectByName(name).geometry
  for(let j=0;j<index.count;j+=3){
    tri.setFromAttributeAndIndices(attributes.position,...index.array.subarray(j,j+3))
    for(const box of free)assert.ok(!box.intersectsTriangle(tri),name+' aisle or wheel well')
  }
}
const probe=new T.Raycaster(),cloth=fleet[0].high.getObjectByName('巴士 · 缝线软座')
const count=id=>inlay.array.filter(n=>n===-id).length
assert.equal(count(120),3*4)
assert.equal(count(121),11*4)
assert.equal(count(130),8*4)
assert.equal(count(131),14*4)
for(let i=0;i<p.count;i++)if(inlay.getX(i)===-130){
  assert.ok(uv.getX(i+1)>uv.getX(i)&&uv.getY(i+2)>uv.getY(i),'STOP faces use the full atlas cell')
  i+=3
}
for(let i=101;i<=105;i++)assert.equal(count(i),14*4)
const firstTag=(origin,dir)=>{
  probe.set(new T.Vector3(...origin),new T.Vector3(...dir))
  return -inlay.getX(probe.intersectObject(mesh,false)[0].face.a)
}
let total=0
for(const x of [-2.554,-1.637,-.719,.211,1.124]){
  for(const z of x<.7?[-.758,-.319,.697]:[-.758,-.319]){
    const side=z<-.55?-1:1
    assert.equal(firstTag([x-.52,1.295,z],[1,0,0]),total<3?120:121,'panel')
    assert.equal(firstTag([x-.52,1.447,z],[1,0,0]),201+total++,'number plate')
    assert.equal(firstTag([x-.001,1.24,z-side*.175],[0,-1,0]),131,'release cap')
    for(const h of [.14,.31,.421]){
      const u=z+side*(.152-.039*(h-.05)/.455)
      probe.set(new T.Vector3(x+.087,1.002+h,u),new T.Vector3(-1,0,0))
      const face=probe.intersectObjects([mesh,cloth],false)
      assert.equal(face[0].object,mesh)
      const gap=face.find(q=>q.object===cloth).distance-face[0].distance
      assert.ok(gap>.005&&gap<.017,'webbing contact')
    }
  }
}
console.log({seats:total,panels:count(121)/4,plates:count(120)/4,triangles:g.index.count/3,shared:fleet.length})
