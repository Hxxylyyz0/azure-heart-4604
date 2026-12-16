// Review the motion of all three mobile handoff configurations.
const fs=require('node:fs'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
if(!process.argv[2])require('./build.cjs')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.setViewportSize({width:1120,height:630})
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>0})
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href,{timeout:100000})
 await p.evaluate(()=>{paused=true;cycleTime=false;quality=1;resize();body.classList.add('clean')})
 const phases=[10.98,12.3,13.67,15.2,18.9,'exit']
 for(let i=0;i<3;i++)for(let j=0;j<phases.length;j++){
   const jpeg=await p.evaluate(([i,age])=>{
    const v=rescue.routes[i]
    t=v.epoch+v.period+v.leg+(age==='exit'?v.hold-9.1:age);hour=11.6
    voyage.dispatch.showAir(i,'transfer')
    draw(0,true)
    return canvas.toDataURL('image/jpeg',.94).split(',')[1]
   },[i,phases[j]])
   const frame=Buffer.from(jpeg,'base64')
   fs.writeFileSync(__dirname+'/review/arm-'+i+j+'.jpg',frame)
   assert.ok(frame.length>16500)
 }
 assert.deepEqual(errors,[])
 console.log(3*phases.length,'still frames · three aircraft, six transfer phases each')
})
