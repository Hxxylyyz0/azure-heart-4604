// Download real souvenir PNGs with the keyboard and button. Validate the
// route on both sides of each stop and all six central rail services.
const fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
if(!process.argv[2])require('./build.cjs')
require('./browser.cjs')(async p=>{
 const errors=[],requests=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
 p.setDefaultTimeout(15000)
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href,{timeout:100000})
 await p.waitForFunction(()=>window.ready,null,{timeout:90000})
 await p.evaluate(()=>{if(!paused)$('play').click();cycleTime=false;quality=1})
 const test=async (name,w,h,car,id,service,at,light,byKey)=>{
    await p.setViewportSize({width:w,height:h})
    const d=await p.evaluate(([car,id,index,moment,light])=>{
      changeMode(3,true);hour=light;t=moment;s=-156;rolling=1;callAt=null
      if(index===-1)changeMode(1,true)
      else voyage.go('rider',index)
      if(!seating.select(car,id,true))throw Error('invalid seat '+car+' '+id)
      resize();draw(0,true)
      return seating.ticketData()
    },[car,id,service,at,light])
    assert.equal(d.car,'0'+(car+1));assert.equal(d.seat,id)
    assert.equal(d.run,service<0?'4604':'M0'+(service+1))
    assert.ok(await p.isVisible('#keepsake'))
    await p.waitForTimeout(350)
    await p.screenshot({path:__dirname+'/review/print-ui-'+name+'.jpg',quality:93})
    const [file]=await Promise.all([p.waitForEvent('download'),byKey?p.keyboard.press('y'):p.locator('#keepsake').click()])
    const fn=file.suggestedFilename(),out=__dirname+'/review/pass-'+name+'.png'
    assert.ok(fn.includes(d.run)&&fn.includes(d.car+'车'+d.seat)&&fn.includes(d.names[d.index])&&fn.endsWith('.png'),fn)
    await file.saveAs(out)
    const image=fs.readFileSync(out)
    assert.ok(image.length>150000)
    const dims=[image.readUInt32BE(16),image.readUInt32BE(20)]
    assert.deepEqual(dims,w<h?[1280,2000]:[2000,1000])
    console.log(name,fn,dims,image.length)
    await p.keyboard.press('z')
    assert.equal(await p.locator('#keepsake').count(),0)
 }
 await test('sea',1706,960,1,'07B',-1,1.75,11.2,true)
 await test('express',1706,960,2,'07B',0,11.65,14.4,false)
 await test('dusk',390,844,3,'14D',-1,9.46,17.65,false)
 await test('reverse',430,932,0,'04A',3,29,22,true)
 const checks=await p.evaluate(()=>{
   let checks=0
   changeMode(1,true);seating.select(0,'01A',true)
   for(const [index,stop] of wharves.entries())for(let age of [-4,1,8]){
     s=stop+railMotion.stopMark;callAt={index,goal:s,clock:age}
     const d=seating.ticketData()
     if(d.stopped!==(age===1)||d.index!==((index+Number(age===8))%4))throw Error('stop '+index+' '+age)
     checks++
   }
   callAt=null
   for(let i=0;i<6;i++){
     voyage.go('rider',i);seating.select(3,'05A',true)
     for(t=0;t<158;t+=.2){
       const q=city.ring(t,i),d=seating.ticketData()
       if(d.index!==q.station||d.dir!==q.dir||d.names[d.index]!==q.name||d.stopped!==(q.distance===0))throw Error('line '+i)
       checks++
     }
   }
   return checks
 })
 assert.deepEqual(requests,[])
 assert.deepEqual(errors,[])
 console.log('Window photos and souvenir exports passed,',checks,'station states')
})
