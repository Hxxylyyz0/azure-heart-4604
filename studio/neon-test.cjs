// New public controls, visual variation over time, render passes and weather.
const fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
require('./browser.cjs')(async p=>{
 const errors=[],outside=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('request',r=>{if(/https?:/.test(r.url().slice(0,9)))outside.push(r.url().slice(0,88))})
 await p.context().setOffline(true)
 await p.setViewportSize({width:1280,height:720})
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.waitForFunction(()=>window.ready===true,null,{timeout:100000})
 const key=k=>p.keyboard.press(k),click=q=>p.locator(q).first().click()
 await key('p')
 await p.waitForTimeout(800)
 const state=()=>p.evaluate(()=>[streetIndex,mode,paused,t,s,hour,weather.index,fieldView])
 const saved=await state()
 assert.equal(saved[2],true)
 const still=async id=>{
    await p.waitForTimeout(425)
    await p.screenshot({path:__dirname+'/review/neon-'+id+'.jpg',quality:94})
 }
 await key('i')
 assert.deepEqual((await state()).slice(0,2),[0,3])
 await key('c');assert.equal((await state())[6],2)
 await still('street')
 await key('ArrowRight');assert.equal((await state())[0],1)
 await still('near')
 await key('i');assert.equal((await state())[0],2)
 await still('above')
 await key('ArrowRight');await key('ArrowLeft')
 assert.equal((await state())[0],2)
 assert.deepEqual((await state()).slice(2,6),saved.slice(2,6))
 await p.keyboard.down('w');await p.waitForTimeout(290);await p.keyboard.up('w')
 assert.equal((await state())[0],-1)
 await key('g');await click('#districts button:nth-child(2)')
 assert.equal(await p.locator('#destinations button').count(),7)
 await click('[data-dest=lightStreet]');assert.equal((await state())[0],0)
 await key('n');assert.equal((await state())[7],'head')
 await p.setViewportSize({width:390,height:844})
 await key('i')
 for(let i=0;i<3;i++){
    await click('#views button:nth-child('+(i+1)+')')
    assert.equal((await state())[0],i)
    await still('phone'+i)
 }
 await key('1');await click('#light')
 await click('#times button:nth-child(4)')
 assert.equal((await state())[5],22)
 await key('i');await still('night')
 await key('1')
 await p.setViewportSize({width:944,height:536})
 const data=await p.evaluate(()=>{
   const gl=renderer.getContext(),out=[]
   const check=()=>{if(gl.getError()!==gl.NO_ERROR)throw Error('Graphics error')}
   paused=true;cycleTime=false;quality=1;resize()
   const w=canvas.width,h=canvas.height
   const image=()=>{draw(0,true);const d=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,d);check();return d}
   const change=(a,b)=>{
    let score=0,max=0,n=0
    for(let j=0;j<h*.34;j+=2)for(let i=Math.floor(.08*w);i<w*.89;i+=2){
      const k=4*(j*w+i),d=(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2]))/3
      score+=d;max=Math.max(max,d);n++
    }
    return [+(score/n).toFixed(3),+max.toFixed(1)]
   }
   for(const hr of [7,12,17+2/3,22])for(let sky=0;sky<3;sky++){
     t=3;hour=hr;weather.set(sky,true)
     const u=149
     overlook(at(u,47,3.58),at(u+33,-174,7.5),1,true)
     fieldLens=55;image()
     const base=image(),fixed=image();t+=.492;const next=image()
     const same=change(base,fixed),moving=change(base,next)
     if(same[0]>.42||moving[0]<1.25||moving[1]<22)throw Error('Optical motion '+[hr,sky,same,moving])
     out.push([hr,sky,same[0],moving[0]])
   }
   const glass=[]
   for(let weatherId=0;weatherId<3;weatherId++){
     weather.set(weatherId,true)
     for(const name of ['manta','turtle','dive']){
       t=0;watchNature(name);t=1.56;image()
       if(name!=='dive'&&!ocean.refracting)throw Error('Missing refraction '+name)
       if(name==='dive'&&!underSea())throw Error('Dive status')
       if(!cam.layers.isEnabled(0)||!cam.layers.isEnabled(1)||cam.layers.isEnabled(7))throw Error('Leaked underwater mask')
       glass.push(name)
     }
   }
   const adaptive=[]
   for(const q of [1,.95,.81,.66,.79,.95,1]){
     quality=q;resize();changeMode(0,true);image()
     adaptive.push([q,canvas.width,canvas.height,optics.stats.calls])
   }
   return {out,glass,adaptive}
 })
 console.log('hour, weather, paused mean difference and mean difference after 492 ms (8-bit RGB, water crop)',JSON.stringify(data.out))
 console.log('Refraction and water mask samples',data.glass.length)
 console.log('Quality transitions',JSON.stringify(data.adaptive))
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
 console.log('Passed: keyboard, guide, real projection gallery, mode changes, 3 compact controls, all 12 light/weather states, water effects, MSAA transitions, offline.')
}).catch(e=>{console.error(e);process.exitCode=1})
