// Public controls and shortcut checks on the actual single-file build.
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
if(!process.argv[2])require('./build.cjs')
require('./browser.cjs')(async p=>{
  const errors=[],requests=[]
  p.on('pageerror',err=>errors.push(String(err)))
  p.on('console',msg=>{if(msg.type()==='error') errors.push(msg.text().slice(0,220))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href,{timeout:100000})
  await p.waitForFunction(()=>window.ready===true,null,{timeout:80000})
  const press=k=>p.keyboard.press(k),click=q=>p.locator(q).click()
  const shot=async name=>{
    await p.waitForTimeout(520)
    await p.screenshot({path:'studio/review/explore-'+name+'.jpg',quality:95})
  }
  await press('p')
  await p.evaluate(()=>{t=0;hour=12;cycleTime=false;s=-105;draw(0)})
  await press('b');assert.equal(await p.locator('#ticketTitle').textContent(),'蔚蓝之心')
  await click('#seatCars [data-car="0"]');await click('#berth [data-id="03C"]')
  assert(await p.evaluate(()=>seating.current().id==='03C'&&seating.car()===0))
  await press('z');await press('7');await press('b')
  assert.equal(await p.locator('#ticketTitle').textContent(),'中枢高铁')
  await click('#seatCars [data-car="5"]');await click('#berth [data-id="07B"]')
  assert(await p.evaluate(()=>seating.current().id==='07B'&&seating.car()===5))
  await press('z')
  assert(await p.evaluate(()=>voyage.trip.kind==='rider'&&voyage.trip.seat===null))
  await press('3');await press('ArrowLeft')
  assert(await p.evaluate(()=>film===12*(sequence.length-1)))
  await press('ArrowRight');assert(await p.evaluate(()=>film===0))
  await press('b');assert(await p.evaluate(()=>mode===1&&seating.open))
  await press('Escape');await p.waitForFunction(()=>!seating.open)
  await press('Shift+/');await shot('manual')
  assert.deepEqual(await p.locator('.manual div dd b').allTextContents(),["蔚蓝之心","中枢高铁","选座和起身","驾驶室","环线摄影","看风景","自由探索","空中交通","空地救援","沿途停留","查路线","海洋观察","游光长街","街边漫步","环境","取景簿","留影"])
  await press('/');assert(await p.evaluate(()=>!voyage.isOpen))
  await press('6');await click('#views button:has-text("空中邮路")')
  const travels=[]
  for(let j=0;j<7;j++){
    if(j%2||j===6)await click('#views button:has-text("下一艘")')
    else if(j)await press('u')
    const q=await p.evaluate(i=>{
      t=[31,0,18,0,74,65,55][i];draw(0)
      const v=post.follow(t,mailIndex)
      return [mailIndex,v.id,v.destination,$('place').textContent,cam.position.distanceTo(v.position),$('flightState').textContent]
    },j)
    assert.equal(q[0],j);assert.equal(q[2],q[3]);assert(q[4]<.05);assert(q[5].startsWith(q[1]))
    travels.push(q[1]+' → '+q[2])
    if([0,3,4].includes(j))await shot('post'+j)
  }
  await press('u');assert(await p.evaluate(()=>mailIndex===0))
  await click('#views button:has-text("通勤航线")')
  assert(await p.evaluate(()=>mode===5&&mailIndex===-1))
  await press('g');await p.locator('#districts button').nth(2).click()
  await shot('ports');await click('[data-dest=post]')
  assert(await p.evaluate(()=>mailIndex===0))
  await press('m');await press('p')
  assert(await p.evaluate(()=>$('sound').getAttribute('aria-label').includes('关闭声音')&&!paused))
  for(const key of ['u','v','r','0','7','2']){
    await press(key);await p.waitForTimeout(375)
    if(key==='2'){
      await press('b');await click('#berth [data-id="02B"]');await press('z')
    }
  }
  await press('p');await press('m')
  const motion=await p.evaluate(()=>{
    changeMode(2,true)
    let count=0
    for(let i=0;i<sequence.length;i++)for(let j=0;j<=20;j++){
      t=41+i*12+j*.598;film=t-41;drive(0)
      if(![...cam.matrixWorld.elements,cam.fov].every(Number.isFinite)||(underSea()?cam.position.y>=-1:cam.position.y<=0))throw Error('Camera '+i+' '+j)
      count++
    }
    return count
  })
  assert.equal(motion,651)
  await press('u')
  for(const [w,h] of [[320,642],[390,844],[768,552],[1050,360],[1280,720]]){
    await p.setViewportSize({width:w,height:h})
    await press('g');await click('#controlsLink')
    if(w===390)await shot('keys-390')
    assert(await p.evaluate(()=>{const g=$('guide');return g.clientWidth>=g.scrollWidth-1&&g.getBoundingClientRect().bottom<innerHeight}))
    await click('#controlsLink')
    assert(await p.evaluate(()=>$('guideHeading').textContent==='城市导览'))
    await click('#guideClose');await p.evaluate(()=>{t=31;draw(0)})
    if(w===390)await shot('post-390')
    assert(await p.evaluate(()=>Math.abs($('views').getBoundingClientRect().left)>0))
  }
  console.log('Public travel shortcuts, 651 film poses, both direct charts, audio, 5 help layouts passed')
  console.log('Seven postal routes:',travels.join(' | '))
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
  console.log('No external requests or page errors')
})
