// Seek the actual, offline video. Every navigation target is a saved camera.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const {pathToFileURL,fileURLToPath}=require('node:url')
const kit=require('./screening.cjs')
const draft=process.argv.includes('--preview')
const file=path.resolve(draft?'studio/review/放映室预览.html':process.argv[2]||path.join('发行',kit.page))
const movie=draft?path.join(__dirname,'review','4604-proof.mp4'):path.join(path.dirname(file),kit.movie)
const digest=crypto.createHash('sha256').update(fs.readFileSync(movie)).digest('hex')
const cue=kit.arrange()
const root=path.join(__dirname,'review')
const stamp=draft?'proof-form':'screening'
require('./browser.cjs')(async p=>{
 const errors=[],external=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url().slice(0,100))})
 await p.goto(pathToFileURL(file).href)
 await p.waitForFunction(()=>document.querySelector('video')?.readyState>=1||document.querySelector('video')?.error,{},{timeout:15000})
 const state=await p.evaluate(async()=>{
  await Promise.all([...document.images].map(i=>i.decode()))
  return [reel.digest,film.duration,film.videoWidth,film.videoHeight,film.error?.message||'',film.textTracks[0].cues.length,film.textTracks[0].cues[29].endTime,cards.length,cues.length,film.paused,film.currentSrc]
 })
 assert.deepEqual(state.slice(0,-1),[digest,draft?2:120,1920,1080,'',30,draft?2:120,6,30,true])
 assert.equal(fileURLToPath(state.at(-1)),movie)
 console.log('Offline playback source SHA-256',digest)
 await p.waitForTimeout(1100)
 const take=async n=>p.screenshot({type:'jpeg',quality:93,path:path.join(root,stamp+'-'+n+'.jpg')})
 let records=0
 for(const [width,height] of [[1440,900],[390,844],[568,320],[320,568],[412,891],[844,390],[659,730],[768,1024],[971,644],[1366,768],[1280,720],[1536,864],[1920,1080],[2400,1400]]){
   await p.setViewportSize({width,height})
   const layout=await p.evaluate(()=>{
     const failures=[],box=el=>el.getBoundingClientRect()
     if(document.documentElement.scrollWidth>innerWidth+1)failures.push('body overflow')
     const v=box(film)
     if(Math.abs(v.width/v.height-16/9)>.02||v.top<0||v.left<-.3||v.right>innerWidth+.3)failures.push(['stage',v.left,v.top,v.width,v.height])
     if(v.bottom>box(byId('current')).top+1)failures.push('overlap')
     if(innerWidth>970&&v.right>=box(byId('book')).left)failures.push('side overlap')
     for(const node of document.querySelectorAll('button,h2,.name,.jump,nav,.brand,.group')){
       if(node.scrollWidth>node.clientWidth+2&&node.clientWidth>0)failures.push(['overflow',node.textContent.slice(0,20)])
     }
     let max=0
     for(let i=0;i<cues.length;i++){
       display(i)
       const c=box(cues[i]),b=box(strip),f=box(byId('go')),h=box(byId('current'))
       if(c.left<b.left-.4||c.right>b.right+.4||h.right>f.left+.2)failures.push('clipped '+i)
       max=Math.max(max,Math.round(box(document.querySelector('.info')).height))
     }
     display(0)
     return {failures,w:Math.round(v.width),h:Math.round(v.height),max}
   })
   console.log(width,height,JSON.stringify(layout))
   if([1440,390,568,1366,320,971].includes(width))await take(width)
   assert.deepEqual(layout.failures,[])
   records+=cue.length
 }
 console.log(records,'viewport and cue pairs passed')
 await p.setViewportSize({width:1440,height:900})
 const links=await p.evaluate(()=>cues.map((b,i)=>{
   display(i)
   return [byId('go').href,byId('photo').href,byId('title').textContent,cards.findIndex(el=>el.hasAttribute('aria-current'))]
 }))
 for(const [i,[destination,album,caption,index]] of links.entries()){
   assert.equal(caption,cue[i].title)
   assert.equal(index,cue[i].chapter)
   for(const [where,suffix] of [[destination,'海上都市.html'],[album,'观景图册.html']]){
     assert.equal(new URL(where).hash,'#'+cue[i].target)
     assert.ok(fileURLToPath(where).endsWith(suffix)&&fs.existsSync(fileURLToPath(where)))
   }
 }
 const seek=async (i,selector)=>{
   await p.locator(selector).click()
   await p.waitForFunction(([n,t])=>!film.seeking&&film.readyState>=2&&now===n&&Math.abs(film.currentTime-t)<.008,[i,(draft?i/15:cue[i].at)+1/66],{timeout:5000})
 }
 for(const [i,[n]] of kit.chapters.entries())await seek(n,'.part:nth-child('+(i+1)+')')
 for(const [i] of cue.entries())await seek(i,'.shot:nth-child('+(i+1)+')')
 await seek(28,'#prev');await seek(29,'#next')
 await p.keyboard.press('ArrowLeft')
 await p.waitForFunction(()=>now===28&&!film.seeking)
 await p.evaluate(()=>{location.hash='shot=11'})
 await p.waitForFunction(()=>now===10&&!film.seeking)
 await p.locator('#again').click()
 await p.waitForFunction(()=>now>10||film.ended)
 await p.evaluate(()=>{film.pause();document.activeElement.blur()})
 if(!draft){
   await p.keyboard.press('Space')
   await p.waitForFunction(()=>!film.paused)
   await p.keyboard.press('Space')
   await p.waitForFunction(()=>film.paused)
   await p.evaluate(()=>{location.hash='shot=18'})
   await p.waitForFunction(()=>now===17&&!film.seeking)
   await take('air')
   // Separate file: resources have opaque origins. Compare a screenshot of
   // the real, locally playing element with the displayed WebP thumbnail.
   // This uses the browser's compositor and never reads a tainted canvas.
   const sharp=require('sharp')
   const rgb=b=>sharp(b).resize(96,54,{fit:'fill'}).removeAlpha().toColourspace('srgb').raw().toBuffer()
   const filmBox=p.locator('#film')
   const deviations=[]
   await p.mouse.move(1,1)
   await p.evaluate(()=>{film.controls=false})
   for(const [i,s] of cue.entries()){
     const poster=await p.evaluate(async ([i,t])=>{
       const image=cues[i].querySelector('img')
       await image.decode()
       await new Promise((resolve,reject)=>{
         const timer=setTimeout(()=>reject(Error('Preview did not seek at '+t)),10000)
         film.addEventListener('seeked',()=>{clearTimeout(timer);resolve()},{once:true})
         film.currentTime=t
       })
       await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
       if(Math.abs(film.currentTime-t)>.003||film.readyState<2)throw Error('Frame not available at '+t)
       return image.currentSrc
     },[i,s.instant])
     assert.ok(poster.startsWith('data:image/webp;base64,'))
     const a=await rgb(await filmBox.screenshot()),b=await rgb(Buffer.from(poster.split(',')[1],'base64'))
     assert.equal(a.length,96*54*3)
     assert.equal(a.length,b.length)
     let delta=0
     for(let k=0;k<a.length;k++)delta+=Math.abs(a[k]-b[k])
     deviations.push(+(delta/a.length).toFixed(2))
   }
   await p.evaluate(()=>{film.controls=true})
   console.log('Per-shot preview difference (0...255)',deviations.join(' '))
   assert.ok(Math.max(...deviations)<7)
 }
 assert.deepEqual(errors,[])
 assert.deepEqual(external,[])
 console.log('PASS 30 seeks, 60 photo and camera links, 6 chapters, 30 text cues. No network requests.')
}).catch(e=>{console.error(e);process.exitCode=1})
