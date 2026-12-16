// Check the bounds and reachable controls of the live HUD at common viewport widths.
const {pathToFileURL}=require('url'),assert=require('node:assert/strict')
if(!process.argv[2])require('./build.cjs')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
   const raf=requestAnimationFrame.bind(window)
   window.requestAnimationFrame=fn=>window.ready&&fn.name==='animate'?-1:raf(fn)
 })
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.waitForFunction(()=>window.ready===true)
 await p.waitForTimeout(850)
 const sizes=[[1920,1080],[1440,900],[1366,768],[1350,768],[1280,720],[1160,670],[1090,728],[1030,730],[935,620],[910,528],[830,536],[800,600],[774,520],[720,900],[665,690],[740,360],[667,375],[568,320],[480,320],[430,931],[393,852],[355,820],[320,690]]
 sizes.push([1536,864],[1221,728],[1200,794],[1124,680],[1110,860],[969,698],[960,540],[901,550],[899,659],[821,611],[820,655],[781,551],[750,414],[640,368],[580,329],[520,339],[430,720],[375,653],[360,640])
 sizes.push([568,306],[600,320],[560,340],[720,320],[960,350],[360,800],[1024,768],[1136,640])
 sizes.push([912,403],[1280,435],[1024,400],[1390,498],[601,341],[1182,520],[1440,310],[970,510],[428,926],[344,620])
 // Exercise both sides of the floating strip's breakpoints.
 for(const width of [1360,1361,1362,1364,1365,1367,1368,1370,1376,1380,1400,1420,1500,1634,1790,1921,2200,2560,3440,3840])sizes.push([width,Math.round(width*9/16)])
 sizes.push([1361,519],[1361,520],[1361,521],[1361,522],[2400,340],[960,380],[790,528],[820,520],[700,470],[901,521],[1334,750],[384,832])
 let issues=[],checks=0
 for(const [width,height] of sizes){
   await p.setViewportSize({width,height})
   const report=await p.evaluate(()=>{
    paused=true
    const entries=['train','cabin','metro','platform','gate','campus','station','bridge','pier','path','fleet','open','stadium','railPatrol','ship','post','rider','chosen','sat','response','rescue','base','ward','sentinelClose','dive','head','lightStreet']
    const found=new Map(),flag=k=>found.set(k,(found.get(k)||0)+1)
    for(const kind of entries){
      if(kind==='train'||kind==='cabin')changeMode(+(kind==='cabin'),true)
      else if(kind==='chosen'){voyage.go('rider',5);seating.select(3,'06A',true)}
      else if(kind==='sat'){changeMode(1,true);seating.select(1,'07B',true)}
      else if(['dive','head'].includes(kind))watchNature(kind)
      else voyage.go(kind)
      drive(0);voyage.nearby()
      const rects=['signature','tools','guideToggle','natureToggle','views','route','playback','dock','interact','pad'].map(id=>{
        const el=document.getElementById(id),box=el.getBoundingClientRect()
        const {left,top,right,bottom,width,height}=box
        return {id,left,top,right,bottom,width,height}
      }).filter(r=>r.width>0&&r.height>0)
      for(const a of rects){
        if(a.left<-.6||a.right>innerWidth+.6||a.top<-.6||a.bottom>innerHeight+.6)flag('out '+a.id)
        for(const b of rects){
          if(a.id>=b.id)continue
          const w=Math.min(a.right,b.right)-Math.max(a.left,b.left)
          const h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)
          if(w>2&&h>2)flag([kind,a.id,b.id,Math.round(w),Math.round(h)].join(' '))
        }
      }
      const strip=document.getElementById('views')
      if(strip.clientWidth&&strip.scrollWidth-strip.clientWidth>8&&getComputedStyle(strip).overflowX==='visible')flag('strip overflow '+kind)
    }
    if(!voyage.isOpen)voyage.toggle()
    const pane=document.getElementById('guide')
    if(pane.scrollWidth>pane.clientWidth+.5)flag('guide width')
    if(pane.getBoundingClientRect().bottom>innerHeight+1)flag('guide height')
    pane.close()
    return {found:[...found],checks:entries.length}
   })
   if(report.found.length)issues.push([width,height,...report.found])
   checks+=report.checks
 }
 console.log('HUD checks',checks,'sizes',sizes.length,'failures',JSON.stringify(issues))
 assert.deepEqual(errors,[]);assert.equal(issues.length,0)
})
