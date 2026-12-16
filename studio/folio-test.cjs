// Real layouts, keyboard navigation, URL state and deterministic re-entry, entirely offline.
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const layoutOnly=process.argv[2]==='--fit'
const sets=[[1440,810],[320,568],[365,735],[370,740],[390,844],[410,880],[451,779],[665,660],[666,795],[768,1024],[880,790],[881,740],[1024,577],[844,390],[568,320],[640,375],[518,369],[976,487],[1370,835],[938,589],[939,552],[630,357],[483,323],[411,311]]
const sample=require('./still.cjs'),prints=require('./photography.cjs')
const regions=[['精选',prints.map((_,k)=>k+1)],...require('./album.cjs').regions]
async function layouts(p){
 const failures=[],keys=[]
 let checks=0
 for(const [width,height] of sets){
   await p.setViewportSize({width,height})
   const r=await p.evaluate(groups=>{
     const root=document.querySelector('#folio'),strip=document.querySelector('#folioStrip')
     const tabs=[...root.querySelectorAll('nav button')]
     const box=e=>e.getBoundingClientRect(),fits=(a,b)=>a.x>=b.x-.5&&a.right<=b.right+.5&&a.top>=b.top-.5&&a.bottom<=b.bottom+.5
     const lost=[],links=[],header=root.querySelector('header')
     const note=(c,s)=>{if(!c&&lost.length<8)lost.push(s)}
     note(tabs.length===groups.length,'group count')
     note(box(root).bottom<=innerHeight&&box(root).x>=0,'viewport')
     note(fits(box(header),box(root))&&box(header.querySelector('button')).left>box(header.querySelector('small')).right,'header')
     note(tabs.every(e=>e.offsetWidth>=e.scrollWidth&&fits(box(e),box(root))),'tabs')
     let min=2000
     tabs.forEach((b,i)=>{
       b.click()
       const cards=[...strip.children],rows=groups[i][1]
       note(b.textContent===groups[i][0]&&b.getAttribute('aria-pressed')==='true'&&rows.length===cards.length,'group '+i)
       note(strip.clientWidth===strip.scrollWidth&&strip.clientHeight>90,'strip '+strip.clientHeight)
       cards.forEach((card,j)=>{
         const t=card.firstChild,b=t.firstChild,d=t.lastChild,k=box(d),l=box(b),gap=k.width?k.left-l.right:100
         const suffix='#'+(i?'scene':'print')+'='+rows[j]
         note(card.hash===suffix&&card.getAttribute('aria-label').startsWith(b.textContent)&&/^[0-2][0-9]:[0-5][0-9]$/.test(d.textContent),suffix+' address')
         note(box(card).height>43&&Math.abs(box(card).width/box(card).height-16/9)<.02,suffix+' geometry')
         note(l.height<parseFloat(getComputedStyle(b).fontSize)*1.98&&fits(l,box(card))&&gap>=4,suffix+' '+b.textContent+' '+Math.round(gap))
         if(i===0&&j===0)note(getComputedStyle(card).backgroundImage.length>100000,'missing contact sheet')
         const before=cards[j-1]
         if(before&&box(before).left>box(card).left)note(box(card).top-box(before).bottom>=5,suffix+' row overlap')
         links.push(card.hash)
         min=Math.min(min,gap)
       })
     })
     tabs[0].click()
     strip.scrollTop=0
     return {lost,links,min}
   },regions)
   if(r.lost.length)failures.push([width,height,...r.lost.slice(0,3)])
   keys.push(Math.round(r.min))
   assert.equal(new Set(r.links).size,113)
   checks+=r.links.length
   if([1440,390,568].includes(width)){
     await p.screenshot({path:__dirname+'/review/'+(layoutOnly?'folioUI':'folio-')+width+'.jpg',quality:92})
   }
 }
 console.log(sets.length+' viewports, '+checks+' measured, minimum gaps',keys.join(','))
 console.log('Failures',JSON.stringify(failures))
 if(!layoutOnly)assert.equal(failures.length,0)
}
async function activation(p){
 const tap=key=>p.keyboard.press(key)
 const modal=()=>p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.id))
 await tap('Escape')
 await p.waitForFunction(()=>!$('folio').open)
 assert.deepEqual(await modal(),[])
 await tap('g')
 await p.waitForSelector('#guide[open]')
 for(const size of [[1440,810],[320,560],[390,844],[568,320],[882,487],[960,540]]){
   await p.setViewportSize({width:size[0],height:size[1]})
   const info=await p.evaluate(()=>{
     const rect=id=>$(id).getBoundingClientRect()
     const a=rect('toFolio'),b=rect('guideClose')
     const m=document.createRange();m.selectNodeContents($('guideHeading'))
     const h=m.getBoundingClientRect(),s=rect('tripStatus')
     return [Math.max(a.left-s.right,a.top-s.bottom),Math.max(a.top-b.bottom,b.left-a.right),rect('guide').right-a.right,Math.max(a.left-h.right,a.top-h.bottom)]
   })
   assert.ok(Math.min(...info)>3,JSON.stringify([size,info]))
 }
 await p.click('#toFolio')
 assert.deepEqual(await modal(),['guide','folio'])
 await tap('Escape')
 await p.waitForFunction(()=>!$('folio').open)
 assert.deepEqual(await modal(),['guide'])
 await p.click('#toFolio')
 await tap('ArrowRight')
 assert.equal(await p.evaluate(()=>document.activeElement.textContent),regions[1][0])
 await tap('ArrowLeft')
 await p.locator('#folioStrip a').first().focus()
 for(const [key,n] of [['ArrowRight',2],['ArrowDown',6],['ArrowLeft',5],['End',32],['Home',1]]){
   await tap(key)
   const r=await p.evaluate(()=>{
     const el=document.activeElement,r=el.getBoundingClientRect(),s=$('folioStrip').getBoundingClientRect()
     return [el.hash,r.top>=s.top-1&&r.bottom<=s.bottom+1]
   })
   assert.deepEqual(r,['#print='+n,true])
 }
 const open=()=>p.waitForSelector('#folio[open]')
 const view=async(suffix,first=false)=>{
    const match=/^#(scene|print)=(\d+)$/.exec(suffix)
    const id=Number(match[2]),i=match[1]==='print'?0:regions.findIndex((group,k)=>k>0&&group[1].includes(id))
    const name=(i===0?prints:sample)[id-1].file.slice(3,-4)
    const shot=(i===0?prints[id-1].view:sample.frames[id-1])
    if(!first)await tap('Shift+g')
    await open()
    await p.locator('#folioTopics button').nth(i).click()
    const link=p.locator('#folioStrip a[href="'+suffix+'"]')
    assert.equal(await link.locator('b').textContent(),name)
    const same=await p.evaluate(s=>location.hash===s,suffix)
    assert.equal(await link.getAttribute('aria-current'),same?'location':null)
    await link.click()
    await p.waitForFunction(n=>albumArrival===n&&paused&&!$('folio').open,name,{timeout:7000})
    assert.deepEqual(await modal(),[])
    const pose=await p.evaluate(async()=>{
       for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
       return [hour,weather.index,t,s,cam.fov,...cam.position.toArray(),...cam.quaternion.toArray(),renderer.getContext().getError()]
    })
    assert.ok(pose.every(Number.isFinite))
    assert.equal(pose[0],shot[3]);assert.equal(pose.at(-1),0)
    return pose
 }
 let counts=0
 const read=new Map()
 for(const suf of ['#print=7','#scene=62','#scene=7','#scene=14','#print=3','#print=13','#print=7','#print=7','#scene=62','#print=13','#scene=7']){
   const res=await view(suf,counts++===0)
   if(read.has(suf)){
     const ref=read.get(suf)
     const delta=Math.max(...ref.map((v,i)=>Math.abs(res[i]-v)))
     assert.ok(delta<.00001,suf+' inconsistent re-entry '+delta+' '+JSON.stringify([ref,res]))
   }else read.set(suf,res)
   await tap('p')
   await p.waitForFunction(t0=>!paused&&t>t0+.15,res[2])
 }
 await tap('1')
 await p.waitForFunction(()=>mode===0&&!paused)
 await tap('Shift+g');await open()
 await tap('Shift+g');await p.waitForFunction(()=>!$('folio').open)
 assert.deepEqual(await modal(),[])
 console.log(counts+' live selections and resumes, stable whale, rain and coach views. Guide, focus, Escape and arrows OK.')
}
require('./browser.cjs')(async p=>{
 const pageErrors=[],remotes=[]
 p.on('pageerror',e=>pageErrors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))remotes.push(r.url())})
 await p.context().setOffline(true)
 await p.goto(pathToFileURL(layoutOnly?__dirname+'/review/fitting.html':process.argv[2]||'海上都市.html').href+(layoutOnly?'':'#scene=12'))
 if(!layoutOnly)await p.waitForFunction(()=>window.ready===true&&paused,null,{timeout:120000})
 if(!layoutOnly)await p.keyboard.press('Shift+g')
 await p.waitForSelector('#folio[open]',{timeout:5000})
 await layouts(p)
 if(!layoutOnly)await activation(p)
 assert.deepEqual(pageErrors,[]);assert.deepEqual(remotes,[])
}).catch(e=>{console.error(e);process.exitCode=1})
