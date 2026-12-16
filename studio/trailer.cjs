// Bay Passage. The camera takes actual in-world positions and retains an audio
// cue sheet at render time. No two-dimensional frames are used as scenery.
function choreograph(){
 const cuts=[0,5.4,10.4,15.2,20.2,24.2,28.6,32,35.2,42.8,46.4,49.7,52.1,55.4,59.8,63.2,66.6,70.4,74.2,77.4,80.8,84.3,88.3,91.6,95.4,99.4,103.6,107.6,111.4,115,120]
 const ease=t=>(t=clamp(t,0,1),t*t*(3-2*t))
 let current=-1,voice='',power=0
 const signal=audio.vehicle
 audio.vehicle=(a='',b=0)=>{voice=a;power=b;signal(a,b)}
 window.cuts=cuts
 window.mixCues=[]
 window.take=(u,fps)=>{
  const cut=Math.min(cuts.length-2,cuts.findLastIndex(c=>c<=u))
  const start=cuts[cut],age=u-start,f=age/(cuts[cut+1]-start),sw=ease(f)
  let detailView=null
  const enter=cut!==current
  current=cut
  if(enter){
    callAt=null;rolling=1;changeMode(3,true);rate=1
    weather.set([21,22,27].includes(cut)?2:[3,4,7,10,11,14,15,16].includes(cut)?0:1,true)
  }
  t=u;s=-116+age*11.8;hour=12
  const move=d=>{zoom=dolly=d}
  const look=(x,y=0)=>{pan=dragYaw=x;tilt=dragPitch=y}
  const filmAt=(id,phase)=>{if(enter)changeMode(2,true);film=sequence.indexOf(id)*12+phase}
  const place=(eye,aim,fov)=>{
    flyPos.copy(eye);cam.position.copy(eye);cam.lookAt(aim);fieldLens=fov
    const ang=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
    freePitch=ang.x;freeYaw=ang.y
  }
  const wildlifeAt=(id,atTime,elapsed)=>{
    if(enter){
      t=atTime;watchNature(id,id==='pod'?{scale:.764,lift:.926,fov:23}:undefined)
      if(id==='head')whale.head(t,cam.aspect)
    }
    t=atTime+elapsed
  }
  if(cut===0){
    if(enter)changeMode(0,true)
    t=age*.666667;s=-88+t*11.8;hour=18.8+.068*sw;move(1.01-.092*f)
  }else if(cut===1){
    if(enter){seaSubject='head';fieldView='head';whale.head(0,cam.aspect)}
    t=3.6+age*1.17;hour=18.87+.21*sw;move(.976+.085*sw)
  }else if(cut===2||cut===3){
    const q=u-10.4
    wildlifeAt('dive',0,q*.798)
    hour=4.1+ease((q-2.8)/5.62)*6.71
    move(1.047-.153*(q/9.8));look(.031-.103*ease(q/9.8),-.035+.11*ease(q/9.8))
  }else if(cut===4){
    wildlifeAt('turtle',0,.12+age*.869);hour=10.82+.13*f;move(1.023-.075*sw)
  }else if(cut===5){
    wildlifeAt('manta',0,age*.769);hour=11.73;move(1.12-.084*sw)
  }else if(cut===6){
    wildlifeAt('flyingfish',14,.904+age*.637);hour=12.6;move(.729-.079*sw)
  }else if(cut===7){
    wildlifeAt('pod',13,1.028+.804*age)
    fieldLens=25.3-2.1*f;hour=12.63
    look(.154-.317*f,.018-.016*sw)
  }else if(cut===8){
    wildlifeAt('head',10.69,.49+age*1.235)
    hour=12.86;move(1.03-.073*f)
  }else if(cut===9){
    wildlifeAt('gull',376.151,age*.567);hour=13.25;move(.777-.123*sw)
  }else if(cut===10){
    hour=13.37;t=6.4+age
    s=-156+age*11.8
    place(at(s+15.2+1.74*f,4.36+2.34*f,4.43+1.68*sw),at(s+6.23-1.29*f,0,5.3),44-4.6*sw)
  }else if(cut===11){
    hour=13.42;t=9.7+age
    s=-117.06+age*11.8
    place(at(s+5.92+1.17*sw,4.47-.31*f,4.135-.266*f),at(s+5.33+.401*f,1.034,4.11-.024*f),46.4-3.37*f)
  }else if(cut===12){
    hour=13.6;t=12.1+age
    s=-88.74+age*11.8
    if(enter){changeMode(1,true);seating.select(1,'07B',true)}
    detailView=()=>{
      const car=train.cars[1]
      const local=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(car.quaternion).add(car.position)
      cam.position.copy(local(-.82-.075*f,2.349+.022*sw,.206-.124*f))
      cam.lookAt(local(-1.122,2.035+.035*sw,-.055+.061*sw))
      cam.fov=45.52-4.44*f;cam.near=.028
      cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
    }
  }else if(cut===13){
    hour=13.47;filmAt(8,1+f*9.27)
  }else if(cut===14){
    t=15.09+age*3.4;hour=13.72
    if(enter)voyage.go('metro',0)
    move(.97+.05*sw)
  }else if(cut===15){
    t=11.24+age*1.37;hour=14.62
    if(enter){voyage.go('rider',0);seating.select(2,'07B',true)}
    look(.29-.56*sw,-.04+.066*sw);move(.94+.09*f)
  }else if(cut===16){
    hour=15.2;filmAt(17,.71+9.58*f)
  }else if(cut===17){
    t=28.33+age*1.57;hour=15.77
    if(enter)voyage.go('post',0)
    move(1.073-.124*sw)
  }else if(cut>=18&&cut<=20){
    const route=rescue.routes[0]
    t=route.epoch+route.period+(cut===18?-3.03+age:cut===19?1.25+age*1.52:route.leg-2.53+age*.986)
    hour=[16.45,16.9,17.21][cut-18]
    if(enter)voyage.dispatch.showAir(0,['base','follow','hospital'][cut-18])
    move(cut===20?1.136-.165*sw:1.012-.085*sw)
  }else if(cut===21){
    t=15.77+age*.85;hour=18.68+.15*f
    if(enter)seeLightStreet(0)
    move(1.07-.21*sw);look(.12-.154*sw,.014+.073*sw)
  }else if(cut===22){
    t=19.17+age*.84;hour=18.83
    if(enter)seeLightStreet(1)
    move(1.032-.159*sw);look(-.066+.135*sw,.019)
  }else if(cut===23){
    hour=18.27+.42*sw;t=128+age
    filmAt(29,2+2*age);move(1.064-.124*sw)
  }else if(cut===24){
    hour=18.7+.21*f;t=4.66+(f-.5)*5.72
    const p=guardians.view(7,.366*(f-.5),t,'close')
    place(p.eye,p.aim,p.fov*(1.051-.114*f))
  }else if(cut===25){
    hour=19.2;s=-767+age*11.8;t=52+age
    if(enter){changeMode(1,true);seating.select(0,'07B',true)}
    look(-.11+.28*sw,-.073+.099*sw);move(1.032-.126*f)
  }else if(cut===26){
    hour=19.31;s=-171+age*11.8;t=74+age
    place(at(s-12.13+4.6*f,7.92,6.93-.9*sw),at(s-2.35+3.83*f,0,5.419),38.7+5.6*f)
  }else if(cut===27){
    hour=20.16;t=10.1+age
    filmAt(6,.71+1.56*age);move(.94+.11*sw)
  }else if(cut===28){
    hour=21.9;t=27.88+age
    filmAt(9,5.1+age*.89);move(.92+.082*f)
  }else{
    hour=22.47;s=-122+age*11.8;t=33.9+age
    if(enter)changeMode(0,true)
    move(.967+.088*f);look(0,.008)
  }
  frame=Math.round(u*fps)
  if(detailView){
    const normal=drive
    try{drive=dt=>{normal(dt);detailView()};draw(0,true)}
    finally{drive=normal}
  }else draw(0,true)
  // Capture rather than guess the real focal position and vehicle state.
  const urban=voyage.commuter,view=urban?7:cut===11||cut===10||cut===26?0:mode
  window.mixCues[frame]={cut,t,eye:cam.position.toArray(),q:cam.quaternion.toArray(),view,
    speed:urban?city.ring(t,voyage.trip.index).speed/18:rolling,
    rain:weather.rain.value,diving:underSea(),voice,power,dusk:sky.night(hour)}
 }
 window.titleCard=(ctx,u)=>{
  ctx.save()
  const r=ctx.canvas.width/1920
  ctx.scale(r,r)
  if(u<5.3){
    ctx.globalAlpha=ease((u-.15)/.824)*ease((5.15-u)/1.19)
    const wash=ctx.createRadialGradient(30,20,0,30,20,856)
    wash.addColorStop(0,'#031325af');wash.addColorStop(1,'#03132500')
    ctx.fillStyle=wash;ctx.fillRect(0,0,900,900)
    ctx.translate(132+7*ease(u/5.2),136-8*ease(u/5.2))
    ctx.shadowColor='#011526be';ctx.shadowBlur=13;ctx.shadowOffsetY=2
    const title=(str,y,gap,x=0)=>{
      for(const c of str){ctx.fillText(c,x,y);x+=ctx.measureText(c).width+gap}
    }
    ctx.fillStyle='#90f6f2'
    ctx.font='650 21px "Segoe UI",sans-serif';title('AZURE HEART   /   4604',0,5.12,4)
    ctx.fillStyle='#f3fdff'
    ctx.font='700 90px "Microsoft YaHei",sans-serif';title('海湾纪行',111,16)
    ctx.font='500 22px "Microsoft YaHei",sans-serif'
    ctx.fillStyle='#dcae84';ctx.fillRect(4,153,58,2)
    ctx.fillStyle='#e0f5f7';title('海上都市  ·  蔚蓝之心',162,4.7,86)
  }
  if(u>118.37){
    ctx.globalAlpha=ease((u-118.37)/1.63)
    ctx.fillStyle='#030b16';ctx.fillRect(0,0,1920,1080)
  }
  ctx.restore()
 }
}
if(require.main===module){
 const fs=require('fs'),{pathToFileURL}=require('url')
 if(!process.argv[2])require('./build.cjs')
 require('./browser.cjs')(async page=>{
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   await page.context().setOffline(true)
   await page.setViewportSize({width:1440,height:810})
   await page.addInitScript(()=>{window.requestAnimationFrame=()=>0})
   await page.goto(pathToFileURL(process.argv[2]||'海上都市.html').href,{timeout:120000})
   await page.evaluate(choreograph)
   const shots=await page.evaluate(async()=>{
     await stockReady
     await Promise.all(scene.userData.envSkies.map(s=>s.image?.decode?.()))
     paused=true;quality=1;resize();cycleTime=false
     const c=document.createElement('canvas')
     c.width=1440;c.height=810
     const g=c.getContext('2d')
     const shots=[]
     for(let i=0;i<cuts.length-1;i++){
       for(let f of [.15,.51,.91]){
         const age=cuts[i]+(cuts[i+1]-cuts[i])*f
         take(age,30)
         if(renderer.getContext().getError()!==0)throw Error('WebGL error on '+i)
         g.drawImage(canvas,0,0);titleCard(g,age)
         shots.push(c.toDataURL('image/jpeg',.9).split(',')[1])
       }
     }
     return shots
   })
   shots.forEach((s,i)=>fs.writeFileSync('studio/review/cut'+i+'.jpg',Buffer.from(s,'base64')))
   if(errors.length)throw Error(errors.join(' / '))
   console.log('Rendered',shots.length,'test frames')
 })
}
module.exports=choreograph
