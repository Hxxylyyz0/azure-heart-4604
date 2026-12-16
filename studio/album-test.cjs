// Usage from the release folder: node studio/album-test.cjs [实景/观景图册.html]
// An optional --fixture run tests the layout with staged files, without issuing
// the release checks for the photographic prints.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const frames=require('./still.cjs'),plates=require('./photography.cjs')
const fixture=process.argv.includes('--fixture')
const file=path.resolve(process.argv[2]||'发行/实景/观景图册.html')
const output=path.join(__dirname,'review',...(fixture?['folio',process.argv[4]||'layout']:[]))
if(fixture)assert.ok(output.startsWith(path.join(__dirname,'review','folio')+path.sep))
fs.mkdirSync(output,{recursive:true})
require('./browser.cjs')(async page=>{
 const errors=[],network=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
 await page.context().setOffline(true)
 const url=pathToFileURL(file).href
 await page.goto(url)
 assert.deepEqual(await page.locator('header a').evaluateAll(a=>a.map(e=>e.getAttribute('href'))),[
   ...(fs.existsSync(path.resolve(path.dirname(file),'../海湾纪行·实机巡游.mp4'))?['../海湾纪行·实机巡游.mp4']:[]),'../海上都市.html'
 ])
 const capture=async name=>{
   await page.evaluate(async()=>{await document.querySelector('#photo').decode();window.scrollTo(0,0)})
   await page.screenshot({path:path.join(output,name+'.jpg'),quality:94})
 }
 const load=()=>page.evaluate(async()=>{
   const photo=document.querySelector('#photo')
   await photo.decode()
   return [decodeURIComponent(photo.src).split('/').pop(),photo.naturalWidth,photo.naturalHeight]
 })
 const checkSheet=await page.evaluate(async()=>{
   const src=getComputedStyle(document.querySelector('#reel button')).backgroundImage.slice(5,-2)
   const tiles=new Image()
   tiles.src=src
   await tiles.decode()
   return [tiles.naturalWidth,tiles.naturalHeight]
 })
 assert.deepEqual(checkSheet,[9*288,13*162])
 const audit=async (which,all=true)=>page.evaluate(([which,all])=>{
   const problems=[]
   const rect=id=>document.querySelector(id).getBoundingClientRect()
   const collides=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5
   const walk=all?sequence:pages.map(p=>p[2][0])
   for(const n of walk){
     show(n,false)
     const name=rect('h1'),marker=rect('#marker'),count=rect('.count'),next=rect('.line'),direct=rect('#direct'),photo=rect('#mainImage')
     const shoot=document.querySelector('#direct'),raw=document.querySelector('#raw'),im=document.querySelector('#photo')
     const target=(which?'#print=':'#scene=')+n
     const slug=which?'../摄影/'+prints[n-1].file:files[n-1]
     const tab=rect('nav button[aria-pressed=true]'),thumb=rect('#reel button[aria-current=true]')
     const reasons=[]
     const picture=which?prints[n-1].text:hints[n]
     if(roll!==which||!picture||im.alt.length<15||document.querySelector('#visual').textContent!==im.alt)reasons.push('Hint')
     if(shoot.getAttribute('href')!=='../海上都市.html'+target||!document.querySelector('#resume').textContent.includes('P'))reasons.push('Camera')
     if(raw.href!==im.src||decodeURIComponent(raw.getAttribute('href'))!==slug||!raw.textContent.includes(which?'3840':'1920'))reasons.push('Source')
     if(collides(name,next)||collides(marker,count)||collides(direct,next)||collides(photo,name)||collides(direct,photo))reasons.push('Overlap')
     if(document.documentElement.scrollWidth>innerWidth+1||next.right>innerWidth+.5||photo.width<205||direct.width<80)reasons.push('Viewport')
     if(direct.bottom>innerHeight+1)reasons.push('Camera link below first viewport '+direct.bottom)
     if((which&&innerWidth>=320||innerWidth>=550)&&document.querySelector('nav').scrollWidth>document.querySelector('nav').clientWidth+1)reasons.push('Unnecessary chapter scrolling')
     if(photo.height<100||Math.abs(photo.width/photo.height-16/9)>.02)reasons.push('Image')
     if(tab.left<-.9||tab.right>innerWidth+.9||thumb.left<-.9||thumb.right>innerWidth+.9)reasons.push('Selection '+[tab.left,tab.right,thumb.left,thumb.right].join('/'))
     const sprite=document.querySelector('#reel button[aria-current=true]')
     if(sprite.tabIndex!==0||document.querySelectorAll('#reel button[tabindex="0"]').length!==1)reasons.push('Focus')
     const [x,y]=sprite.style.backgroundPosition.split(' ').map(parseFloat)
     const slot=Math.round(x*(columns-1)/100)+Math.round(y*(rows-1)/100)*columns
     if(slot!==n-1+which*81)reasons.push('Thumbnail')
     if(reasons.length)problems.push([innerWidth,which,n,reasons])
   }
   return [problems.slice(0,6),walk.length]
 },[which,all])
 assert.equal(await page.locator('nav button').count(),7)
 const seen=[new Set(),new Set()]
 let probes=0,checks=[0,0]
 const sizes=[[1440,900],[1024,768],[390,844],[320,568],[844,390],[640,360],[568,320],[978,430],[1920,1080]]
 for(const [width,height] of sizes){
   await page.setViewportSize({width,height})
   for(const which of [0,1]){
     await page.locator(which?'#prints':'#scenes').click()
     const n=await page.locator('nav button').count()
     assert.equal(n,which?5:7)
     for(let i=0;i<n;i++){
       await page.locator('nav button').nth(i).click()
       const [,w,h]=await load()
       assert.equal(w,which?3840:1920)
       assert.equal(h,which?2160:1080)
       if(!which)probes++
       if(width===1440&&(!which||i===0)){
         const items=page.locator('#reel button'),length=await items.count()
         if(which)assert.equal(length,32)
         for(let j=0;j<length;j++){
           await items.nth(j).evaluate(e=>e.click())
           const [file,nw,nh]=await load()
           assert.equal(nw,w);assert.equal(nh,h)
           seen[which].add(file)
         }
       }
     }
     const [issues,count]=await audit(which)
     assert.deepEqual(issues,[])
     checks[which]+=count
     await page.locator('nav button').nth(which?3:0).click()
     if(fixture||[1440,390,844].includes(width))await capture((which?'album-print-':'album-')+width)
   }
 }
 assert.deepEqual(checks,[729,288])
 assert.equal(await page.evaluate(()=>new Set([...visual,...prints.map(q=>q.text)]).size),113)
 for(const [q,files] of [frames,plates].entries()){
   assert.equal(seen[q].size,files.length)
   for(const {file} of files)assert(seen[q].has(file))
 }
 // Adjacent breakpoints, common notebook sizes and wide monitors.
 const extra=[[549,844],[550,330],[550,481],[667,375],[667,533],[668,375],[812,520],[834,700],[850,1180],[851,660],[1366,768],[1280,720],[1536,864],[2560,1440]]
 for(const [width,height] of extra){
   await page.setViewportSize({width,height})
   for(const which of [0,1]){
     await page.locator(which?'#prints':'#scenes').click()
     const [issues]=await audit(which,false)
     assert.deepEqual(issues,[])
     if(fixture&&[550,668,851,1280,1366].includes(width)){
       await page.locator('nav button').nth(which?3:0).click()
       await capture((which?'album-print-':'album-')+width)
     }
   }
 }
 await page.setViewportSize({width:1440,height:900})
 await page.locator('#scenes').click()
 await page.locator('nav button').first().click()
 await page.locator('#mainImage').click()
 assert(await page.locator('dialog').isVisible())
 await page.keyboard.press('ArrowRight');assert.equal(await page.locator('h1').innerText(),'鲸跃长空')
 await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('h1').innerText(),'鲸之歌')
 await page.keyboard.press('Escape');assert.equal(await page.locator('dialog').isVisible(),false)
 await page.setViewportSize({width:390,height:844})
 const swipe=async(selector,dx,dy=0)=>{
   await page.locator(selector).evaluate((e,[dx,dy])=>{
     const fire=(kind,x,y)=>{
       const pt=new Touch({identifier:1,target:e,clientX:x,clientY:y})
       e.dispatchEvent(new TouchEvent(kind,{touches:kind==='touchstart'?[pt]:[],changedTouches:[pt],bubbles:true}))
     }
     fire('touchstart',185,117);fire('touchend',185+dx,117+dy)
   },[dx,dy])
 }
 await swipe('#photo',-125)
 assert.equal(await page.locator('h1').innerText(),'鲸跃长空')
 await page.waitForTimeout(480)
 await page.locator('#mainImage').click()
 await swipe('#max',125)
 assert.equal(await page.locator('h1').innerText(),'鲸之歌')
 await page.locator('#close').click()
 assert(!await page.locator('dialog').isVisible())
 const at=async (roll,n)=>{
   const list=roll?plates:frames
   assert.equal((await load())[0],list[n-1].file)
   assert.equal(await page.locator('#direct').getAttribute('href'),'../海上都市.html#'+(roll?'print=':'scene=')+n)
   assert.equal(await page.locator('#rolls [aria-pressed=true]').count(),1)
   assert.equal(await page.locator('nav [aria-pressed=true]').count(),1)
   assert.equal(await page.locator('#reel [aria-current=true]').count(),1)
 }
 await page.locator('#prints').click()
 await page.locator('nav button').first().click()
 await swipe('#photo',125)
 await at(1,32)
 await swipe('#photo',-110,244)
 await at(1,32)
 await swipe('#photo',-115)
 await at(1,1)
 await page.locator('#reel button').nth(23).click()
 await at(1,24)
 await page.locator('#scenes').click()
 await at(0,60)
 await page.locator('#prints').click()
 await at(1,24)
 await page.waitForTimeout(410)
 await page.locator('#mainImage').click()
 await page.locator('#pixel').click()
 await page.evaluate(async()=>document.querySelector('#max').decode())
 assert.equal(await page.locator('#max').getAttribute('alt'),await page.locator('#photo').getAttribute('alt'))
 const position=()=>page.evaluate(()=>{
   const pane=document.querySelector('#pane')
   const box=document.querySelector('#max').getBoundingClientRect()
   return [pane.scrollLeft,pane.scrollTop,box.width,box.height]
 })
 const a=await position()
 assert.deepEqual(a.slice(2),[3840,2160])
 assert(a[0]>1400&&a[1]>500)
 await swipe('#max',-155)
 await at(1,24)
 await page.keyboard.press('Shift+ArrowRight')
 assert((await position())[0]>a[0])
 await page.setViewportSize({width:1440,height:900})
 await page.locator('#pixel').click()
 await page.locator('#pixel').click()
 const b=await position()
 await page.mouse.move(604,373)
 await page.mouse.down()
 await page.mouse.move(438,313,{steps:6})
 await page.mouse.up()
 const c=await position()
 assert(c[0]-b[0]>140&&c[1]-b[1]>52)
 assert(await page.locator('dialog').isVisible())
 await page.keyboard.press('ArrowRight')
 await at(1,25)
 await page.evaluate(async()=>document.querySelector('#max').decode())
 if(fixture)await capture('album-detail')
 await page.locator('#pixel').click()
 await page.keyboard.press('Escape')
 assert(await page.locator('#mainImage').evaluate(e=>e===document.activeElement))
 const visit=async (hash,roll,n)=>{
   await page.goto(url+hash)
   await page.reload()
   await at(roll,n)
 }
 await visit('#1',0,1)
 // Return from the actual local JPEG. Confirm both positions, the focused
 // control and the address survive even when the viewer has to reload.
 await page.locator('#prints').focus()
 await page.keyboard.press('Enter')
 await page.keyboard.press('ArrowRight')
 await at(1,2)
 const origin=page.url()
 const source=await page.locator('#raw').evaluate(e=>e.href)
 await page.locator('#raw').focus()
 await Promise.all([page.waitForURL(source),page.keyboard.press('Enter')])
 assert.equal(page.url(),source)
 await page.goBack()
 await page.waitForFunction(()=>document.activeElement===document.querySelector('#raw'),undefined,{timeout:5000})
 assert.equal(page.url(),origin)
 await at(1,2)
 await page.locator('#scenes').click()
 await at(0,1)
 // The strip has a single tab stop. Tab once, then cross a chapter boundary.
 await page.locator('#raw').focus()
 await page.keyboard.press('Tab')
 const onActive=()=>page.evaluate(()=>document.activeElement===document.querySelector('#reel button[aria-current=true]'))
 assert(await onActive())
 await page.keyboard.press('End')
 await at(0,58)
 await page.keyboard.press('ArrowRight')
 await at(0,70)
 assert(await onActive())
 await page.locator('#mainImage').focus()
 await page.keyboard.press('Enter')
 await page.locator('dialog[open]').waitFor({state:'visible'})
 await page.keyboard.press('Escape')
 assert(await page.locator('#mainImage').evaluate(e=>e===document.activeElement))
 await visit('#81',0,81)
 await page.emulateMedia({forcedColors:'active'})
 assert.deepEqual((await audit(0,false))[0],[])
 await page.locator('#prints').click()
 assert.deepEqual((await audit(1,false))[0],[])
 await page.locator('#reel button').last().focus()
 await page.keyboard.press('Home');await at(1,1)
 await page.keyboard.press('End');await at(1,32)
 if(fixture)await capture('album-contrast')
 await page.emulateMedia({forcedColors:'none'})
 await visit('#print=23',1,23)
 assert.equal(await page.locator('#direct').getAttribute('href'),'../海上都市.html#print=23')
 await page.keyboard.press('ArrowRight')
 await at(1,24)
 assert.equal(new URL(page.url()).hash,'#print=24')
 await page.reload();await at(1,24)
 await visit('#print=999',1,1)
 await visit('#undefined',0,60)
 // A real mobile viewport lets Edge arbitrate gestures between horizontal
 // page turns, a scrolling filmstrip and the native-size photo's scrollport.
 const phone=await page.context().browser().newContext({
   isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2,offline:true
 })
 try{
   await phone.route(/^https?:/,route=>{network.push(route.request().url());return route.abort()})
   const pad=await phone.newPage()
   pad.on('pageerror',e=>errors.push(e.message))
   await pad.goto(url+'#print=24')
   await pad.bringToFront()
   await pad.locator('#photo').evaluate(el=>el.decode())
   const session=await phone.newCDPSession(pad)
   const tap=async selector=>{
     const b=await pad.locator(selector).boundingBox()
     await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:0}]})
     await pad.waitForTimeout(70)
     await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   }
   const slide=async (x,y,dx)=>{
     const send=(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:0}]})
     await send('touchStart',x)
     for(let i=1;i<=10;i++){await pad.waitForTimeout(22);await send('touchMove',x+dx*i/10)}
     await pad.waitForTimeout(84)
     await send('touchEnd')
   }
   const frame=await pad.locator('#mainImage').boundingBox()
   await slide(265,frame.y+frame.height/2,-135)
   await pad.waitForFunction(()=>location.hash==='#print=25',undefined,{timeout:4500})
   assert(!await pad.locator('dialog').isVisible())
   await pad.waitForTimeout(410)
   await tap('#mainImage')
   await pad.locator('dialog[open] #max[src]').waitFor({state:'visible',timeout:4500})
   await pad.locator('#max').evaluate(el=>el.decode())
   await slide(90,405,160)
   await pad.waitForFunction(()=>location.hash==='#print=24',undefined,{timeout:4500})
   await pad.locator('#max').evaluate(el=>el.decode())
   await pad.waitForTimeout(410)
   await tap('#pixel')
   await pad.locator('dialog.detail').waitFor({state:'visible',timeout:4500})
   const x=await pad.locator('#pane').evaluate(el=>el.scrollLeft)
   await slide(250,384,-111)
   await pad.waitForFunction(x=>document.querySelector('#pane').scrollLeft>x+35,x,{timeout:4500})
   assert.equal(new URL(pad.url()).hash,'#print=24')
   assert(await pad.locator('dialog').isVisible())
   await tap('#close')
   await pad.locator('dialog').waitFor({state:'hidden',timeout:4500})
   await tap('#mainImage')
   await pad.locator('dialog[open] #max[src]').waitFor({state:'visible',timeout:4500})
   await tap('#max')
   await pad.locator('dialog').waitFor({state:'hidden',timeout:4500})
   assert.equal(new URL(pad.url()).hash,'#print=24')
   await tap('#scenes')
   await pad.waitForFunction(()=>location.hash==='#60',undefined,{timeout:4500})
   await session.detach()
 }finally{await phone.close()}
 assert.deepEqual(errors,[]);assert.deepEqual(network,[])
 console.log('PASS 729 caption layouts, 81 scene hints, simulated mobile swipes on preview and enlarged view.')
 console.log('PASS',probes,'chapter and viewport pairs,',seen[0].size,'offline images at 1920×1080, previous, next, zoom and escape.')
 console.log(fixture?'LAYOUT FIXTURES ONLY, 288 print layouts, 113 camera links.':'PASS 288 print layouts, 32 native prints, 113 camera links.')
 console.log('PASS',extra.length,'additional breakpoints, chapter memory, legacy links and 4K detail panning by pointer and keyboard.')
 console.log('PASS 113 distinct Chinese image descriptions, synchronized on the page and in the viewer.')
 console.log('PASS raw image round trip, single tab stop, cross-chapter focus and return focus after Escape.')
 console.log('PASS mobile Edge touch emulation at 2× density. Swiping changes frames, dragging at native size only pans.')
})
