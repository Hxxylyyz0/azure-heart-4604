// CPU check of material IDs, cup fill levels and the biscuit / jam seam.
// No files are written. Run node studio/confit-audit.cjs from the project root.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const T=require('./three.min.js'),noop=()=>{},grad={addColorStop:noop}
const ctx=new Proxy({createLinearGradient:()=>grad,createRadialGradient:()=>grad},{get:(o,k)=>o[k]??noop})
const doc={createElement:()=>({getContext:()=>ctx}),getElementById:()=>({addEventListener:noop})}
const code=['coach','train'].map(n=>fs.readFileSync(path.join(__dirname,n+'.js'),'utf8')).join('\n')
const {train,speed}=new Function('T','document','let rolling=0;\n'+code+'\nreturn {train:makeTrain(T),speed:x=>rolling=x}')(T,doc)
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),.001,.24)
const tag=x=>Math.floor(x+.5),rgb=new T.Color()
const tally={cars:0,cups:0,coffee:0,tea:0,jams:new Set(),biscuits:0,faces:0,plainVerts:0,rays:0}
for(const [i,room] of train.coach.rooms.entries()){
  room.updateWorldMatrix(true,true)
  const batches=room.children.filter(o=>o.material?.defines?.SURFACE===5)
  const [crockery,...others]=batches.filter(o=>o.geometry.attributes.uv.array.some(x=>x!==0))
  assert.ok(crockery&&!others.length)
  const {geometry:g,material:m}=crockery
  const {position:p,uv,normal:n,color}=g.attributes
  const {SAUCER,CUP,DISH,TEA,COFFEE,BISCUIT,JAM,SUGAR,GILT}=m.defines
  const expected=new Set([SAUCER,CUP,GILT])
  assert.equal(new Set([0,SAUCER,CUP,DISH,TEA,COFFEE,BISCUIT,JAM,SUGAR,GILT]).size,10)
  const seen=new Set()
  for(let j=0;j<p.count;j++){
    const id=tag(uv.getX(j))
    seen.add(id)
    const length=Math.hypot(n.getX(j),n.getY(j),n.getZ(j))
    assert.ok(Number.isFinite(length)&&length>.9&&length<1.1,'normal '+[i,id,j,length])
    assert.ok(Math.abs(id-uv.getX(j))<=.25&&Math.abs(uv.getY(j))<=.25)
    if(id===JAM)tally.jams.add(rgb.fromBufferAttribute(color,j).getHexString())
    if(id===TEA||id===COFFEE)assert.ok(p.getY(j)>2.08398&&p.getY(j)<2.08602)
    if(id===JAM)assert.ok(p.getY(j)>2.017&&p.getY(j)<2.025)
  }
  for(let j=0;j<g.index.count;j+=3){
    const id=tag(uv.getX(g.index.getX(j)))
    assert.equal(tag(uv.getX(g.index.getX(j+1))),id)
    assert.equal(tag(uv.getX(g.index.getX(j+2))),id)
    tally.faces++
  }
  for(const b of batches)if(b!==crockery){
    const v=b.geometry.attributes.uv
    assert.ok(v.array.every(x=>x===0),'Non-service item marked as food')
    tally.plainVerts+=v.count
  }
  const probe=(x,z,r,a,ids)=>{
    ray.ray.origin.set(x+r*Math.cos(a),2.161,z+r*Math.sin(a))
    const hit=ray.intersectObject(crockery,false)[0]
    assert.ok(hit,'surface gap '+[i,x,z,a,r])
    const id=tag(hit.uv.x)
    assert.ok(ids.includes(id),'wrong finish '+[i,id,x,z,a,r,ids])
    if(id!==SUGAR)assert.ok(Math.abs(4*Math.hypot(hit.uv.x-id,hit.uv.y)-r)<.000012)
    tally.rays++
  }
  for(const [type,x,z,yaw] of train.coach.service[i]){
    if(type==='ticket'||type==='journal')continue
    if(type==='cup'){
      const coffee=i===2||i===1&&x>0
      expected.add(coffee?COFFEE:TEA)
      for(let j=0;j<24;j++)for(let r of [.0005,.014,.041,.045,.0489])
        probe(x,z,r,(j+.377)*Math.PI/12,[coffee?COFFEE:TEA])
      tally.cups++
      tally[coffee?'coffee':'tea']++
    }else{
      assert.equal(type,'plate')
      for(const id of [DISH,BISCUIT,JAM,SUGAR])expected.add(id)
      const bx=.027*Math.cos(yaw)+.004*Math.sin(yaw)
      const bz=.004*Math.cos(yaw)-.027*Math.sin(yaw)
      for(let sign of [-1,1]){
        for(let j=0;j<40;j++){
          const angle=(j+.281)*Math.PI/20
          for(let radius of [.0007,.0067,.0087,.0094,.0099,.0104,.0111,.0119,.013,.019,.021]){
            const ids=radius<.009?[JAM]:radius>.011?[BISCUIT,SUGAR]:[BISCUIT,SUGAR,JAM]
            probe(x+sign*bx,z+sign*bz,radius,angle,ids)
          }
        }
        tally.biscuits++
      }
      probe(x,z,.002,yaw,[DISH])
    }
  }
  assert.deepEqual(seen,expected)
  for(const value of [0,.31,.75,1,.81,0]){
    speed(value);train.coach.update(5.11,0)
    assert.equal(m.uniforms.sway.value,value)
  }
  tally.cars++
}
assert.equal(tally.cars,4)
assert.equal(tally.cups,5)
assert.equal(tally.coffee,2)
assert.equal(tally.biscuits,4)
assert.equal(tally.jams.size,2)
assert.ok(tally.plainVerts>0)
// Negative control. Force both drinks, the two jams, glaze colours and
// crust to the same neutral grey in a second, entirely in-memory build.
const grey=code.replace(/0x(?:d98442|9e2920|cd5e16|4d2113|863a16|782b2e|116068|ffecd2|ffefd8|ffdb95|c77a32|cd8347)\b/ig,'0x777777')
const control=new Function('T','document',grey+'\nreturn makeTrain(T)')(T,doc)
const finishes=(model,i)=>model.coach.rooms[i].children.filter(o=>o.material?.defines?.SURFACE===5).map(o=>o.geometry.attributes)
let checked=0,repainted=0
for(let i=0;i<train.cars.length;i++){
  const before=finishes(train,i),after=finishes(control,i)
  assert.equal(before.length,after.length)
  for(let j=0;j<before.length;j++){
    const a=before[j],b=after[j]
    assert.deepEqual(a.uv.array,b.uv.array)
    assert.deepEqual(a.position.array,b.position.array)
    checked+=a.uv.count
    for(let k=0;k<a.color.count;k++)if(a.color.getY(k)!==b.color.getY(k))repainted++
  }
}
assert.ok(repainted>checked/2)
console.log({...tally,checked,repainted})
