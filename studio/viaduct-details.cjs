// node studio/viaduct-details.cjs
// Check support registration, shared UV buffers, cable clearances and the
// material callback chain. Run bridge-audit.cjs separately for route coverage.
const fs=require('node:fs'),assert=require('node:assert/strict')
const T=global.THREE=require('./three.min.js')
process.chdir(__dirname)
const gradient={addColorStop(){}}
global.document={createElement(){return {getContext(){
 return new Proxy({createLinearGradient(){return gradient},createRadialGradient(){return gradient},measureText(s){return {width:s.length*20}}},{get(t,p){return t[p]??(()=>{})}})
}}}}
const files=['world','surfaces','seaway','ferry','network','baybus','crossings']
const source=files.map(k=>fs.readFileSync(k+'.js','utf8')).join('\n')
const api=new Function(source+';return {makeFinishes,makeNetwork,marineStudio,makeCrossings}')()
const scene=new T.Scene(),kit=api.marineStudio(T,scene),net=api.makeNetwork(T,scene)
globalThis.stock={coat:{},smut:{},sand:{},water:{},surfaces:{},relief:{}}
const bridges=api.makeCrossings(T,scene,kit,net)
scene.userData.skyCycle={light:new T.Vector3(0,.7,0)}
// The first pass leaves the seaway callback untouched while the bridge
// derives its surface. Then the bridge and final lighting passes both
// request the ready material, exactly as they do in the staged page.
const finishes=api.makeFinishes(T,scene,{wet:{value:0},rain:{value:0},time:{value:0}})
finishes.install(true)
finishes.install(true)
const charts=new Set(),paints=new Set(),cuts=[]
const supports=[649,683,713,749,787,824,851,889,918,946,975]
const outer=Array.from({length:17},(_,i)=>1225+i*35)
let shift=0,ribShift=0,count=0,bytes=0,registered=0
let drains=0,minDrainGap=Infinity
scene.traverse(o=>{
 const attrs=o.geometry?.attributes
 if(o.name==='桥拱吊索'){
   const p=attrs.position
   let minRoad=Infinity
   for(let j=0;j<p.count;j++){
     const dist=p.getY(j)-bridges.roadHeight(p.getX(j))
     if(dist<1.2&&dist>-.7)minRoad=Math.min(minRoad,Math.abs(p.getZ(j)))
   }
   assert.ok(minRoad>4.5&&isFinite(minRoad),o.parent.name+' cable clearance')
   cuts.push(minRoad)
 }
 if(!attrs?.girder)return
 count++
 const u=attrs.girder,p=attrs.position,n=attrs.normal
 charts.add(u)
 paints.add(o.material)
 assert.equal(p.count,u.count)
 assert.ok(u.array.every(Number.isFinite))
 if(u.getW(0)<0)return
 const xs=u.getW(0)<1.5?supports:outer,hits=new Set()
 for(let j=0;j<u.count;j++){
   if(n.getY(j)>-.85||Math.abs(u.getZ(j)-1.13)>.018)continue
   assert.ok(Math.abs(u.getZ(j)-1.13)<.0001)
   if(p.getZ(j)>-4.76||j+1>=p.count||p.getX(j+1)<=p.getX(j))continue
   // Locate both grate edges analytically on either side of each carriageway.
   // Compare them in the same frame as the 286 mm interlocking expansion seal.
   const start=u.getX(j),end=u.getX(j+1)
   for(const limit of [1.14-.434,1.14+.434]){
     const edge=Math.ceil(start-limit/5.4)+limit/5.4
     if(edge>=end)continue
     const mix=(edge-start)/(end-start)
     const seam=u.getY(j)+(u.getY(j+1)-u.getY(j))*mix
     minDrainGap=Math.min(minDrainGap,Math.abs(seam-Math.round(seam))*34-.143)
     if(limit<1.14)drains+=2
   }
   const left=u.getY(j),right=u.getY(j+1),site=Math.ceil(left)
   if(site<0||site>right||site>=xs.length)continue
   const s=(site-left)/(right-left)
   const centre=p.getX(j)+(p.getX(j+1)-p.getX(j))*s
   const m=u.getX(j)+(u.getX(j+1)-u.getX(j))*s
   shift=Math.max(shift,Math.abs(centre-xs[site]))
   ribShift=Math.max(ribShift,Math.abs(m-Math.round(m))*5.4)
   hits.add(site)
 }
 assert.equal(hits.size,xs.length,o.parent.name+' bearing count')
 registered+=hits.size
})
for(const u of charts)bytes+=u.array.byteLength
assert.equal(count,20)
assert.equal(registered,supports.length*6+outer.length*4)
assert.equal(cuts.length,4)
assert.equal(charts.size,4)
assert.equal(paints.size,1)
assert.ok(shift<.0005&&ribShift<.0005)
assert.ok(drains>1000&&minDrainGap>.40)
const sh={...T.ShaderLib.lambert,uniforms:{}}
for(const m of paints)m.onBeforeCompile(sh)
for(const name of ['quayTime','viaductSea','viaductWet','bayWet','bayPhoto'])assert.ok(sh.uniforms[name])
for(const tag of ['vec3 viaductSkin(','float quayTime','void main()'])assert.equal(sh.fragmentShader.split(tag).length,2)
console.log({buffers:charts.size,bytes,registered,drains,minDrainGap,shiftMM:shift*1000,ribShiftMM:ribShift*1000,minAnchorZ:Math.min(...cuts)})
