// Test the same playback controls, clock, multipliers and transfer windows
// in the built document, including a paused seek and a 4x door crossing.
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
if(!process.argv[2])require('./build.cjs')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 await p.addInitScript(()=>{
   const raf=requestAnimationFrame.bind(window)
   window.requestAnimationFrame=fn=>window.ready&&fn.name==='animate'?-1:raf(fn)
 })
 await p.setViewportSize({width:800,height:500})
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.waitForFunction(()=>window.ready===true)
 const report=await p.evaluate(()=>{
   const audit=[],close=(a,b,m)=>{if(!(Math.abs(a-b)<1e-5))throw Error(m+' '+a+' '+b)}
   let track=0,boards=0,leaves=0
   for(let k=0;k<4;k++){
     changeMode(2,true)
     t=0;s=-102;callAt=null;hour=9.5;cycleTime=true;last=1000
     paused=false
     const step=.05*rate
     animate(1050)
     close(t,step,'clock')
     close(film,t,'film')
     close(s,-102+11.8*step,'4604')
     close(hour,9.5+step/20,'sun')
     $('play').click()
     animate(1100)
     close(t,step,'pause');close(s,-102+11.8*step,'stopped train')
     seekWorld(8)
     close(t,8,'seek');close(s,-102+11.8*8,'rail and aircraft clocks drift')
     close(hour,9.9,'sky seek')
     $('play').click()
     for(let i=0;i<6;i++){
       // From the platform, board, finish in the aisle, take a seat, then
       // disembark. The door must remain clear during the threshold crossing.
       t=0;voyage.go('station',i)
       const press=()=>voyage.key({code:'Enter',repeat:false})
       press()
       if(voyage.trip?.kind!=='rider'||!voyage.trip.passage)throw Error('not boarding at station '+i)
       function cross(){
         let n=0
         while(voyage.trip?.passage&&n++<140){
           const r=voyage.trip,j=r.passage
           t+=step;drive(.05)
           if(r.passage&&j.clock<j.duration*.83&&city.ring(t,r.index).open<.98)throw Error('early close at '+i+' / '+rate)
           if(!cam.position.toArray().every(Number.isFinite))throw Error('bad pose')
           track++
         }
         if(n>=140)throw Error('crossing timed out')
       }
       cross()
       if(!seating.active()||!seating.select(i,'03B',true))throw Error('seat access')
       boards++
       $('views').querySelectorAll('button').forEach(b=>{if(b.textContent==='去站台')b.click()})
       cross()
       if(voyage.trip.kind!=='station')throw Error('missed platform')
       leaves++
     }
     audit.push(rate)
     $('rate').click()
   }
   return {audit,track,boards,leaves,returnRate:rate}
 })
 console.log(JSON.stringify(report))
 assert.deepEqual(report.audit,[1,2,4,.5]);assert.equal(report.boards,24);assert.equal(report.leaves,24)
 assert.equal(report.returnRate,1);assert.deepEqual(errors,[])
 console.log('Pause, playback, daylight, both trains and 48 timed high-speed door crossings passed')
})
