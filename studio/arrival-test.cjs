// Compare the platform countdown with the exact simulated arrival, independently
// of refresh rate, time of day, travel direction on the map and loop boundary.
const fs=require('fs'), path=require('path'), assert=require('node:assert/strict')
const load=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
const source=load('main.js')
const shim=load('world.js').split('\n')[0]+'\n'+load('ferry.js').match(/^const wharves=.*$/m)[0]
const begin=source.indexOf('const railMotion='),end=source.indexOf('document.addEventListener',begin)
const init=new Function(shim+`
 const stops=[{s:-102}],mode=4,clamp=(q,a,b)=>Math.max(a,Math.min(q,b))
 let s=-102,rolling=1,rate=1,callAt=null,now=0
 const events=[],audio={arrival(){events.push([callAt.index,now-callAt.clock/rate])}}
 `+source.slice(begin,end)+`
 return {events,wharves,L,get now(){return now},get call(){return callAt},get pos(){return s},
  get rate(){return rate},set rate(n){rate=n},step(dt){now+=dt;service(dt*rate)},eta:arrivalIn}
`)
let probes=0,peak=0,events=0
for(const playback of [.5,1,2,4]){
 const rail=init()
 rail.rate=playback
 const predictions=[]
 let prev=-102,frames=0
 while(rail.now*playback<1800){
   // Vary the rendered frame time. Test the maximum clamped frame as well.
   const dt=[1/60,.084,1/30,1/120,.046][frames++%5]
   rail.step(dt)
   const d=(rail.pos-prev+rail.L)%rail.L
   assert.ok(d<=11.801*dt*playback+1e-6,'speed discontinuity '+d)
   prev=rail.pos
   if(rail.now*playback>1200)continue
   for(let n=0;n<4;n++){
     const eta=rail.eta(n)
     if(!eta)assert.ok(rail.call&&rail.call.index===n&&rail.call.clock>=0&&rail.call.clock<6.1)
     else predictions.push([n,rail.now,rail.now+eta])
   }
 }
 for(const [n,stamp,target] of predictions){
   const next=rail.events.find(([i,at])=>n===i&&at>stamp)
   assert.ok(next)
   const diff=Math.abs(next[1]-target)
   peak=Math.max(peak,diff)
   assert.ok(diff<.00001,JSON.stringify({playback,n,stamp,target,next,diff}))
   probes++
 }
 events+=rail.events.length
}
console.log('PASS 4 stops × 4 playback rates including seam.',{probes,events,peak})
