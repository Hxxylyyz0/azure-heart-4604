// Native WebGL opening frames. Embedded only behind the loading title.
const fs=require('fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.context().setOffline(true)
 await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.evaluate(async()=>{await stockReady;await Promise.all(scene.userData.envSkies.map(x=>x.image?.decode?.()))})
 for(const [name,width,height] of [['bay',1664,936],['bay-tall',736,1504]]){
   await p.setViewportSize({width,height})
   const url=await p.evaluate(()=>{
    paused=true;hour=18.8;cycleTime=false;quality=1;resize()
    changeMode(0,true);t=0;s=-88;frame=0;optics.photo.capture(()=>draw(0,true),8,false)
    return canvas.toDataURL('image/webp',.915)
   })
   assert(url.startsWith('data:image/webp;base64,'))
   const buf=Buffer.from(url.split(',')[1],'base64')
   assert(buf.length>23000)
   fs.writeFileSync(__dirname+'/'+name+'.webp',buf)
   console.log(name,width,height,buf.length)
 }
 assert.deepEqual(errors,[])
})
