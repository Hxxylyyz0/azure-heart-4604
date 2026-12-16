// Render the eight guide illustrations from the real meshes, offline.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
require('./build.cjs')
require('./browser.cjs')(async p=>{
 await p.setViewportSize({width:512,height:320})
 await p.goto(pathToFileURL(path.join(__dirname,'..','海上都市.html')).href,{timeout:90000})
 await p.waitForFunction(()=>window.ready,null,{timeout:65000})
 await p.evaluate(async()=>{await stockReady;await Promise.all(scene.userData.envSkies.map(q=>q.image?.decode?.()));paused=true;cycleTime=false;quality=1;resize();clean(true)})
 const shots=[
   [0,8.81,11.3,'wide',.054,.86],
   [1,11.3,9.5,'wide',-.061,.81],
   [2,33.22,21.4,'close',-.17,1.04],
   [3,15.1,12.1,'close',.1,1.062],
   [4,27.8,14.7,'wide',-.012,.86],
   [5,36.88,21.2,'wide',.208,.83],
   [6,12.25,12,'close',-.05,1.102],
   [7,4.66,17.48,'close',-.03,1.08]
 ]
 for(const row of shots){
   const [id,data]=await p.evaluate(([id,atTime,clock,lens,angle,wide])=>{
     t=atTime;hour=clock
     const v=guardians.view(id,angle,t,lens)
     if(lens==='wide')v.aim.y+=9
     overlook(v.eye,v.aim,1,true);fieldLens=v.fov*wide
     optics.photo.capture(()=>draw(0,true),5,false)
     return [id,canvas.toDataURL('image/webp',.846)]
   },row)
   if(!data.startsWith('data:image/webp;base64,'))throw Error('WebP encoder unavailable')
   fs.writeFileSync(path.join(__dirname,'view-'+id+'.webp'),Buffer.from(data.split(',')[1],'base64'))
   console.log('Plate '+(id+1)+' at '+row.slice(1,3).join(' / '),Math.floor(.75*data.length),'bytes')
 }
 delete require.cache[require.resolve('./build.cjs')]
 require('./build.cjs')
})
