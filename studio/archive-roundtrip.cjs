// From the project folder run node studio/archive-roundtrip.cjs 海上都市.html
// Check all six entrances and all six exits, then sample the live views.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const src=path.resolve(process.argv[2]||'海上都市.html')
const width=1440,height=810,samples=1
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.context().setOffline(true)
 await p.setViewportSize({width,height})
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>0})
 await p.goto(pathToFileURL(src).href,{timeout:100000})
 await p.evaluate(async n=>{await stockReady;await Promise.all(scene.userData.envSkies.map(tex=>tex.image?.decode?.()));paused=true;cycleTime=false;quality=1;resize();body.classList.add('clean');globalThis.__N=n},samples)
 const study=await p.evaluate(()=>{
    paused=true;cycleTime=false;quality=1;resize()
    body.classList.add('clean')
    changeMode(3,true)
    const stats={roundTrips:0,views:0,resourceCounts:[],captures:[],warmup:[]}
    const gl=renderer.getContext(),pixel=new Uint8Array(4*8*8)
    const sample=()=>{
      gl.readPixels(canvas.width/2-4,canvas.height/2-4,8,8,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      if(gl.isContextLost())throw Error("context lost")
      let luma=0
      for(let j=0;j<pixel.length;j+=4)luma+=pixel[j]+pixel[j+1]+pixel[j+2]
      if(luma<5||!Number.isFinite(luma))throw Error("blank frame")
      return Math.round(luma/64)
    }
    let cached
    const geometry=new Set(),materials=new Set()
    const history=[]
    // The six exits first expose different surface districts. Cache every
    // one, including all eight exhibits per gate, before comparing two
    // identical circuits. Keep the first-use counts for independent review.
    for(let round=-1;round<2;round++)for(let i=0;i<6;i++){
       t=i*6.133
       voyage.descend(i)
       if(!voyage.underground||voyage.scene!==voyage.archive.scene)throw Error("not in the vault "+i)
       if(cached&&cached!==voyage.archive)throw Error("duplicated vault")
       cached=voyage.archive
       if(cached.gates.length!==6||cached.views.length!==8)throw Error("unexpected route count")
       draw(0,true);sample()
       const values=[]
       for(let view=0;view<8;view++){
          voyage.exhibit(view);t+=.537
          draw(0,true)
          if(voyage.trip.exhibit!==view||!voyage.underground)throw Error("bad display "+view)
          values.push(sample())
          cached.scene.traverse(o=>{
             if(o.geometry)geometry.add(o.geometry)
             if(o.material)materials.add(o.material)
          })
          if(round>=0)stats.views++
       }
       if(round>=0)stats.captures.push(values)
       const gate=(i+1)%6
       voyage.emerge(gate)
       if(voyage.underground||voyage.scene!==scene)throw Error("bad surface "+gate)
       draw(0,true);sample()
       const live=[renderer.info.memory.geometries,renderer.info.memory.textures]
       if(round<0){
          stats.warmup.push({gate,resources:live,chamber:[geometry.size,materials.size],captures:values})
          continue
       }
       stats.resourceCounts.push(live)
       history.push([geometry.size,materials.size]);stats.roundTrips++
    }
    voyage.descend(0)
    const frameTimes={}
    for(const view of [0,1,2,5]){
       voyage.exhibit(view)
       draw(0,true);sample()
       const start=performance.now()
       for(let j=0;j<16;j++){
         t+=.037
         draw(.016,false)
       }
       sample()
       frameTimes[cached.views[view].name]=Math.round((performance.now()-start)/16*100)/100
    }
    voyage.emerge(0)
    return {...stats,archiveResources:history,millisecondsPerFrame:frameTimes}
 })
 console.log(JSON.stringify(study))
 assert.equal(study.roundTrips,12)
 assert.equal(study.views,96)
 assert.deepEqual(study.archiveResources[5],study.archiveResources[11])
 assert.equal(study.warmup.length,6)
 for(let i=0;i<6;i++){
    assert.equal(study.warmup[i].gate,(i+1)%6)
    assert.equal(study.warmup[i].captures.length,8)
    assert.deepEqual(study.warmup[i].chamber,study.archiveResources[i])
    assert.deepEqual(study.archiveResources[i],study.archiveResources[i+6])
    assert.deepEqual(study.resourceCounts[i],study.resourceCounts[i+6])
    assert.deepEqual(study.captures[i],study.captures[i+6])
 }
 // A complete UI cycle with the six carriages. The moving cameras must
 // remain on the clamp-safe side of the gallery wall and follow the actual
 // clock. The static eight-view checks above deliberately remain unchanged.
 await p.evaluate(()=>{
   t=37.49;voyage.descend(0)
   Array.from($('views').querySelectorAll('button')).find(b=>b.textContent==='自动取档').click()
 })
 const first=await p.evaluate(()=>voyage.trip.index)
 assert.ok(first>=0&&first<6)
 const samplesRead=[]
 for(let step=0;step<6;step++){
   for(let wide=0;wide<2;wide++){
     const pos=await p.evaluate(([wide,step])=>{
       $('views').querySelectorAll('button')[wide].click()
       t=37.49+step*2.32+.26*wide
       draw(0,true)
       const q=voyage.trip,point=voyage.archive.observe(t,q.index,q.wide)
       if(cam.position.distanceTo(point.eye)>.0001)throw Error('Clipped archive rig')
       if(cam.getWorldDirection(new T.Vector3()).angleTo(point.aim.sub(point.eye))>.00001)throw Error('Archive angle')
       return [q.kind,q.locked,q.index,q.wide,renderer.getContext().getError()]
     },[wide,step])
     assert.deepEqual(pos,['reader',true,(first+step)%6,!!wide,0]);samplesRead.push(pos)
   }
   await p.keyboard.press('ArrowRight')
 }
 await p.keyboard.press('ArrowLeft')
 assert.equal(await p.evaluate(()=>voyage.trip.index),(first+5)%6)
 await p.evaluate(()=>$('views').querySelectorAll('button')[3].click())
 assert.equal(await p.evaluate(()=>voyage.trip.exhibit),0)
 await p.keyboard.press('Enter')
 assert.equal(await p.evaluate(()=>voyage.underground),false)
 console.log('Archive dolly',samplesRead.length,'views, reverse, atrium and return passed')
 assert.deepEqual(errors,[])
})
