// From littoral, run: node studio/gardener-shade.cjs
// CPU gate for the city's permanent foliage. Check the shared position buffer,
// one solar entry per leaf quad, the species tile and all four UVs against the
// eye pass, plus the count, location and fold angle of the street boughs.
// Project the hedge cards into each cycle court to check bench clearance.
// Run city-test.cjs for clearances and schoolshade.cjs for rendered lighting.
const fs=require('node:fs'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js')
const gradient={addColorStop(){}}
global.document={createElement(){return {getContext(){
  return new Proxy({createLinearGradient(){return gradient},createRadialGradient(){return gradient}},{get(t,p){return t[p]??(()=>{})}})
}}}}
global.stock={canopies:new T.Texture()}
const build=new Function(['world','flora','city'].map(f=>fs.readFileSync(__dirname+'/'+f+'.js','utf8')).join('\n')+';return makeCity')()
const scene=new T.Scene()
build(T,scene)
const leaves=scene.getObjectByName('中枢区 · 5'),sun=leaves.userData.leafShadows
const {position:p,uv,color,normal}=leaves.geometry.attributes
sun.update(new T.Matrix4().makeScale(.001,.001,.001),new T.Matrix4())
const {geometry:g}=sun
assert.equal(g.attributes.position,p)
assert.equal(p.count%4,0)
assert.equal(g.drawRange.count,p.count/4*6)
const solar=g.attributes.uv,seen=new Uint8Array(p.count/4)
const clip=x=>Math.min(.994,Math.max(.006,x))
const point=i=>new T.Vector3().fromBufferAttribute(p,i)
const left=new T.Vector3(),right=new T.Vector3()
let trimmed=0,untouched=0,largestError=0
for(let i=0;i<g.drawRange.count;i+=6){
  const j=g.index.getX(i)
  assert.equal(j%4,0)
  assert.equal(seen[j/4]++,0)
  const tag=Math.floor(uv.getX(j))
  const conifer=color.getZ(j)>color.getY(j)*.84&&color.getX(j)<color.getY(j)*.64
  const blossom=color.getX(j)>.29&&color.getY(j)<.04
  const broadleaf=Number(normal.getX(j)+normal.getZ(j)>=0)
  const tile=tag===15?2:tag>=2?tag:blossom?2:conifer?3:broadleaf
  for(let k=0;k<4;k++){
    const x=uv.getX(j+k)
    const u=clip(tag>=2?(x-tag-.125)/.75:x)+tile%4
    const v=clip(uv.getY(j+k))+3-Math.floor(tile/4)
    largestError=Math.max(largestError,Math.abs(u-solar.getX(j+k)*4),Math.abs(v-solar.getY(j+k)*4))
  }
  if(uv.getY(j+2)>.01){
    assert.ok(Math.abs(uv.getY(j+2)-.191)<.00001)
    const r=Math.hypot(p.getX(j),p.getZ(j))
    assert.ok(r>244&&r<362)
    const [a,b,c,d]=[j,j+1,j+2,j+3].map(point)
    T.Triangle.getNormal(a,c,b,left);T.Triangle.getNormal(c,d,b,right)
    const fold=left.angleTo(right)*180/Math.PI
    assert.ok(fold>8&&fold<50,'unexpected canopy fold '+fold)
    trimmed++
  }else untouched++
}
assert.ok(seen.every(v=>v===1))
assert.equal(trimmed,(36*4+168)*9)
assert.ok(largestError<.0001)
// Include the transparent corners. The seat back reaches 0.339 m behind
// the bench centre. Allow 0.15 m beyond it for wind in the foliage pass.
let courts=0,hedges=0,seatGap=Infinity
for(let i=0;i<12;i++)for(const d of [-1,1])for(const [k,r] of [265,304,341].entries()){
  if((3*i+k+(d<0?2:0))%4!==3)continue
  const c=Math.cos(i*Math.PI/6),s=Math.sin(i*Math.PI/6)
  courts++
  for(let j=0;j<p.count;j+=4){
    if(p.getY(j)>8.2||p.getY(j)<6.1)continue
    const x=d*(p.getX(j)*s+p.getZ(j)*c-r+.91)
    if(Math.abs(x+4.42)>4.)continue
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
    for(let l=j;l<j+4;l++){
      const u=d*(p.getX(l)*s+p.getZ(l)*c-r+.91)
      const v=21.36-d*(p.getX(l)*c-p.getZ(l)*s)
      x0=Math.min(x0,u);x1=Math.max(x1,u);z0=Math.min(z0,v);z1=Math.max(z1,v)
    }
    if(x1< -6.63||x0> -2.21||z1< -4||z0>4.46)continue
    seatGap=Math.min(seatGap,4.013-.339-z1)
    hedges++
  }
}
assert.equal(courts,18)
assert.ok(hedges>=courts*12&&seatGap>.15,JSON.stringify({courts,hedges,seatGap}))
console.log({trimmed,untouched,largestError,atlasPixelError:largestError*512,courts,hedges,seatGap})
