// Exercise every chart target against the same page a visitor opens offline.
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
if(!process.argv[2])require('./build.cjs')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.waitForFunction(()=>window.ready===true,null,{timeout:41000})
 await p.waitForTimeout(735)
 const key=k=>p.keyboard.press(k)
 const photo=async name=>{
  await p.waitForTimeout(315)
  await p.screenshot({path:'studio/review/atlas-'+name+'.jpg',quality:94})
 }
 await key('g');await p.locator('#openAtlas').click()
 assert.equal(await p.locator('#atlas').isVisible(),true)
 const move=()=>p.locator('#atlasTrain').getAttribute('transform')
 const x=await move()
 await photo('main')
 assert.notEqual(x,await move())
 await p.locator('#atlasBack').click()
 assert.equal(await p.locator('#guide').isVisible(),true)
 await key('g');await key('p');await key('j')
 const clockAudit=await p.evaluate(()=>{
   const clock=scene.getObjectByName('青穹学园 · 校钟')
   const dials=[clock.getObjectByName('时针'),clock.getObjectByName('分针')]
   const initial=hour
   let err=0
   for(const h of [0,6.5,12,13.25,17.75,22.5,23.95]){
     hour=h;draw(0)
     err=Math.max(err,Math.abs(dials[0].rotation.z+h*Math.PI/6),Math.abs(dials[1].rotation.z+h*2*Math.PI))
   }
   hour=initial;draw(0)
   return err
 })
 assert.ok(clockAudit<1e-8)
 console.log('Academy clock, 7 world times, largest angular error',clockAudit)
 let total=0
 const tags=['sea','tree','civic','offshore','emergency']
 for(let [width,height] of [[1440,900],[390,844],[320,710],[800,400],[1024,648],[768,768],[1366,768],[1180,820],[670,390]]){
   await p.setViewportSize({width,height})
   for(let i=0;i<5;i++){
    await p.locator('#atlasTabs button').nth(i).click()
    if(width===1440||width===390||width===670&&i===2)await photo(tags[i]+width)
    const report=await p.evaluate(()=>{
      const rect=el=>el.getBoundingClientRect(),box=rect($('atlasMap'))
      const keys=Array.from(document.querySelectorAll('[data-point]'))
      const errors=[]
      for(let el of [$('atlas'),$('atlasIndex'),$('atlasBody'),$('atlasTabs'),...document.querySelectorAll('.atlasGroup button')])
        if(el.scrollWidth>el.clientWidth+2)errors.push(el.id||el.textContent)
      keys.forEach((item,k)=>{
        const p=rect(item)
        if(p.left<box.left||p.right>box.right||p.top<box.top||p.bottom>box.bottom)errors.push('outside '+k)
        for(const prev of keys.slice(0,k)){
           const q=rect(prev)
           if(Math.min(q.right,p.right)-Math.max(p.left,q.left)>1.1&&Math.min(q.bottom,p.bottom)-Math.max(p.top,q.top)>1.1)errors.push('over '+k+' '+prev.dataset.point)
        }
      })
      return {errors,length:keys.length,buttons:document.querySelectorAll('.atlasGroup button').length}
    })
    if(report.errors.length)console.log('Check',width,height,i,JSON.stringify(report))
    errors.push(...report.errors)
    assert.equal(report.length,report.buttons)
    assert.equal(report.length,[10,12,17,14,12][i])
   }
 }
 await p.setViewportSize({width:1440,height:900})
 for(let i=0;i<5;i++){
   await p.locator('#atlasTabs button').nth(i).click()
   const count=await p.locator('.atlasGroup button').count()
   for(let n=0;n<count;n++){
     const el=p.locator(n%2?'[data-point]':'.atlasGroup button').nth(n)
     await el.click({timeout:4000})
     const place=await p.evaluate(()=>{draw(0);return [voyage.trip?.kind||'orbit',voyage.trip?.index,cam.position.toArray(),$('atlas').open,orbitCar]})
     if(!place[2].every(Number.isFinite)||place[3])throw Error(JSON.stringify([i,n,place]))
     const expected=i===0?(n<4?'pier':'bridge'):i===1?(n<6?'stationWide':'gate'):i===2?(n<1?'stadium':n<5?'school':n<9?'hospital':n<15?'park':'pool'):i===3?(n<4?'causeway':n<12?'open':n===12?'fleet':'orbit'):(n<8?'rescue':'response')
     assert.equal(place[0],expected)
     const starts=[[0,4],[0,6],[0,1,5,9,15],[0,4,12,13],[0,4,8]][i]
     const id=n-starts.filter(k=>k<=n).at(-1)
     assert.equal(expected==='orbit'?place[4]:expected==='rescue'?Math.floor(place[1]/3):place[1],id,expected+' at '+n)
     total++
     await key('j')
   }
 }
 await key('Escape');assert.equal(await p.locator('#atlas').isVisible(),false)
 console.log('Atlas checks',total,'destinations, 45 panel sizes, issues',JSON.stringify(errors))
 assert.deepEqual(errors,[])
})
