// Verify all seven live lenses via real keyboard/buttons on a networkless copy.
const {pathToFileURL}=require('url'),assert=require('node:assert/strict'),fs=require('node:fs')
const url=pathToFileURL(process.argv[2]||'海上都市.html')
require('./browser.cjs')(async page=>{
 const errors=[]
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('pageerror',e=>errors.push(String(e)))
 await page.context().setOffline(true)
 await page.goto(url.href)
 const read=x=>page.evaluate(x),key=x=>page.keyboard.press(x),click=x=>page.locator(x).first().click()
 const snap=async name=>{
   await page.waitForTimeout(525)
   await page.screenshot({path:__dirname+'/review/field-'+name+'.jpg',quality:94})
 }
 await page.waitForFunction(()=>window.ready===true)
 await key('p');await page.waitForTimeout(780)
 await read(()=>{t=0;s=-88;cycleTime=false;hour=18.8;changeMode(0,true);draw(0,true)})
 await snap('front')
 const freeze=()=>read(()=>[paused,t,s,hour])
 const frozen=await freeze()
 assert(frozen[0])
 await click('#natureToggle')
 await snap('head')
 assert.equal(await read("fieldView"),'head')
 for(const id of ['manta','turtle','flyingfish','pod','gull','dive','head']){
   await key('ArrowRight')
   const [here,pos,fov,err]=await read(()=>{draw(0);return [fieldView,cam.position.toArray(),cam.fov,renderer.getContext().getError()]})
   assert.equal(here,id);assert(pos.every(Number.isFinite)&&fov>=22&&fov<=104);assert.equal(err,0)
   assert.deepEqual(await freeze(),frozen)
   console.log(id,pos.map(x=>x.toFixed(2)),fov.toFixed(2))
 }
 await click('#views [data-lens=dive]')
 await read(()=>draw(0,true))
 assert(await read('cam.position.y<0&&lagoon.root.visible'))
 await snap('sub')
 for(let i of [0,1,2,-1]){
   if(i%2)await key('x')
   else await click('#poolLens')
   const view=await read(()=>{
     draw(0,true)
     const list=wildlife.tidePools
     return [lagoon.pool,cam.fov,cam.position.y,lagoon.root.visible,list.length,renderer.getContext().getError(),seaPhase]
   })
   console.log('Benthic view',view)
   assert.equal(view[0],i);assert.equal(view[4],3);assert.equal(view[5],0)
   assert.ok(view[2]<-1.32&&view[2]>-4.0&&view[3])
   assert.deepEqual(await freeze(),frozen)
   if(i>=0){assert.ok(view[1]<30&&view[1]>=8);assert.equal(view[6],['海葵','海星','海胆'][i])}
 }
 await key('x')
 await page.keyboard.down('w');await page.waitForTimeout(380);await page.keyboard.up('w')
 assert(await read("swimming&&cam.position.y<0&&flyPos.y<0"))
 await read(()=>{for(const code of ['KeyA','KeyW','Space','KeyS','KeyD','KeyQ']){
    buttons.add(code);for(let n=0;n<113;n++){drive(.12);if(cam.position.y>-1.3||cam.position.y< -4.3)throw Error('dive depth')}
    buttons.clear()
 }})
 await click('#views [data-lens=dive]');assert(!await read("swimming"))
 await key('n');assert.equal(await read('fieldView'),'head')
 await click('#natureToggle');assert(await read("!fieldView&&mode===0"))
 await click('#light')
 await click('#weather button:last-child')
 await snap('storm')
 assert(await read('weather.index===2&&weather.rain.value===1'))
 await key('c');assert(await read('weather.index===0&&weather.rain.value===0'))
 await key('c');assert(await read('weather.index===1'))
 await click('#light')
 await key('p');await page.waitForTimeout(250);assert((await freeze())[1]>frozen[1])
 await key('n');await page.waitForTimeout(590);await key('1')
 await page.setViewportSize({width:390,height:844})
 await read(()=>{t=0;hour=19;s=-88;paused=true;draw(0,true)})
 await snap('small')
 await click('#natureToggle')
 await page.waitForTimeout(1440);await snap('tall')
 for(const id of ['manta','turtle','flyingfish','pod','gull','dive']){
   const lens=page.locator('#views [data-lens='+id+']')
   await lens.click()
   assert.equal(await read('fieldView'),id)
 }
 await page.waitForTimeout(1650);await snap('sub-tall')
 await click('#poolLens')
 await snap('anemone-tall')
 await key('x')
 assert.equal(await read('lagoon.pool'),1)
 await key('1');await key('7');assert(await read("voyage.trip.kind==='metro'"))
 await key('b');assert(await read('seating.open'))
 await key('Escape');await key('1')
 await page.setViewportSize({width:844,height:390})
 await click('#natureToggle')
 await snap('wide')
 await click('#light');await snap('weather-wide')
  const testPanel=()=>page.evaluate(()=>{
    const a=$('views'),b=$('hours'),p=a.getBoundingClientRect(),q=b.getBoundingClientRect()
    return getComputedStyle(a).visibility==='hidden'||p.right<=q.left||q.top>=p.bottom
  })
  assert(await testPanel())
  await click('#views [data-lens=dive]')
  assert(await read("fieldView==='dive'&&$('hours').hidden"))
  for(const [width,height] of [[800,450],[1024,600],[1410,445],[720,386],[568,320],[320,568],[390,844]]){
    await page.setViewportSize({width,height});await click('#light')
    assert(await testPanel(),'panel overlaps lenses '+width)
    await click('#light')
    assert(await page.locator('#views [data-lens=dive]').isVisible())
    assert(await read(()=>{
      const p=$('poolLens').getBoundingClientRect(),q=$('views').getBoundingClientRect()
      return p.width>21&&p.left>=q.left-.5&&p.right<=q.right+1&&p.right<=innerWidth+.5
    }),'macro control outside '+width)
  }
  await page.setViewportSize({width:844,height:390});await click('#light')
 await click('#weather button:first-child')
 assert.deepEqual(errors,[])
 console.log('PASS · all lenses, modal changes, paused time, rain transitions, dive boundaries, touch-sized layouts, return to rail')
}).catch(e=>{console.error(e);process.exitCode=1})
