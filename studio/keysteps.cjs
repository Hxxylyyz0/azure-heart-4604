// All paired keyboard events are posted synchronously *between* rendering
// callbacks. No synthetic clock, state mutations, or manual calls to draw().
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
async function test(page,baseline=false){
 const list=await page.evaluate(async()=>{
   const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
   const press=(code,down,repeat=false)=>{
     const key=code==='Space'?' ':code.startsWith('Key')?code.slice(3).toLowerCase():code.startsWith('Digit')?code.slice(5):code
     document.body.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key,code,repeat,bubbles:true,cancelable:true}))
   }
   function hit(code){
     const before=frame
     press(code,true);press(code,false)
     if(before!==frame||buttons.has(code))throw Error('Unexpected key state '+code)
   }
   const log=[]
   const read=()=>mode===3?flyPos.y:walkZ
   async function tap(code,sign,value=read){
     const before=value(),stamp=frame
     hit(code)
     const immediate=value()
     await next();await next()
     const after=value()
     await next()
     log.push({code,sign,before,immediate,after,rest:value(),frames:frame-stamp})
   }
   if(!paused)hit('KeyP')
   hit('Digit2')
   await next()
   if(!paused||mode!==1||seatMode!==0)throw Error('Not in coach aisle')
   const time=t
   await tap('KeyW',-1)
   await tap('KeyS',1)
   await tap('ArrowUp',-1)
   await tap('ArrowDown',1)
   await tap('KeyA',-1,()=>walkX)
   await tap('KeyD',1,()=>walkX)
   const cabin={down:walkZ}
   press('KeyW',true);await next()
   cabin.first=walkZ
   press('KeyW',true,true);await next();await next()
   cabin.again=walkZ
   press('KeyW',false);await next();await next()
   cabin.stop=walkZ
   hit('KeyW')
   hit('Digit1');hit('Digit2')
   await next();await next()
   cabin.switched=walkZ===train.coach.z
   hit('KeyW')
   window.dispatchEvent(new Event('blur'))
   await next();await next()
   cabin.reset=walkZ===train.coach.z
   hit('Digit4');await next()
   await tap('Space',1)
   await tap('KeyQ',-1)
   await tap('KeyE',1)
   hit('Digit2')
   await next()
   return {log,cabin,still:t===time,held:[...buttons]}
 })
 const {log,cabin,still,held}=list
 console.log('Keyboard timeline (signed differences)',JSON.stringify(log.map(row=>[row.code,+(row.after-row.before).toFixed(6),+(row.rest-row.after).toFixed(6),row.frames])))
 console.log('Held / release / switch / blur',JSON.stringify(cabin))
 assert.deepEqual(held,[])
 assert.equal(log.length,9)
 assert.ok(still&&cabin.switched&&cabin.reset)
 assert.ok(cabin.first<cabin.down&&cabin.again<cabin.first&&cabin.stop===cabin.again)
 for(const row of log){
   assert.equal(row.immediate,row.before)
   assert.equal(row.rest,row.after)
   if(baseline)assert.equal(row.before,row.after)
   else assert.ok(row.sign*(row.after-row.before)>0,row.code+' tap was not integrated')
 }
 console.log(baseline?'Reproduced 9 missing short steps on reference.':'PASS 9 between-frame taps, held walk, no coasting, reset and view change')
 if(!baseline)await intervals(page)
}

async function intervals(p){
 const result=await p.evaluate(()=>{
   const durations=[.001,1/144,1/60,1/36,1/20,.084]
   const axes=[[1,'KeyW',-1],[1,'KeyS',1],[1,'ArrowUp',-1],[1,'ArrowDown',1],[1,'KeyA',-1],[1,'KeyD',1],[3,'Space',1],[3,'KeyE',1],[3,'KeyQ',-1]]
   let total=0,missed=0,drifted=0,taps=0,largest=0
   for(const [view,code,dir] of axes){
     changeMode(view,true)
     const current=()=>view===3?flyPos.y:/Key[AD]/.test(code)?walkX:walkZ
     const event={code,repeat:false}
     for(const step of durations){
       for(const held of [0,1,2,3,8,40]){
         walkX=0;walkZ=train.coach.z
         if(view===3)flyPos.y=250
         const start=current()
         pressControl(event)
         for(let i=0;i<held;i++)moveViewer(step)
         releaseControl(event)
         moveViewer(0)
         moveViewer(step)
         const end=current()
         if((end-start)*dir<=0)missed++
         if(!held){
           taps++
           const rate=view===3?31:/Key[AD]/.test(code)?1:1.92
           largest=Math.max(largest,Math.abs((end-start)-dir*rate*step))
         }
         moveViewer(step);moveViewer(step)
         if(current()!==end||buttons.size||moveTaps.size||movePressed.size)drifted++
         total++
       }
     }
   }
   changeMode(1,true)
   return {total,missed,drifted,taps,largest}
 })
 console.log('Stepped camera integration',JSON.stringify(result))
 assert.equal(result.total,324)
 assert.equal(result.taps,54)
 assert.equal(result.missed,0)
 assert.equal(result.drifted,0)
 assert.ok(result.largest<1.e-9)
}
module.exports=test
if(require.main===module)require('./browser.cjs')(async p=>{
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'海上都市.html')).href)
  await p.waitForFunction(()=>window.ready===true,undefined,{timeout:120000})
  await test(p,process.argv.includes('--reference'))
  assert.deepEqual(errors,[])
}).catch(e=>{console.error(e);process.exitCode=1})
