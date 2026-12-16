// Compile local reflection probes from this city itself. Eight rectilinear
// views are reprojected to cylindrical bearings, one strip per light state.
// Run node studio/rail-probes.cjs from the release directory then rebuild.
const fs=require('node:fs'),{pathToFileURL}=require('node:url')
require('./browser.cjs')(async p=>{
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.setViewportSize({width:560,height:830})
  await p.context().setOffline(true)
  await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
  await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
  await p.evaluate(async()=>{await stockReady})
  const data=await p.evaluate(()=>{
    const w=3072,h=512,n=8,fov=Math.PI/n
    const pic=document.createElement('canvas');pic.width=w;pic.height=h*3
    const ctx=pic.getContext('2d'),out=ctx.createImageData(w,h*3)
    const pane=document.createElement('canvas');pane.width=560;pane.height=830
    const source=pane.getContext('2d',{willReadFrequently:true})
    paused=true;t=31.1;s=-152;cycleTime=false;quality=1;resize();changeMode(3,true)
    body.classList.add('clean')
    for(const car of train.cars)car.visible=false
    const f=Math.tan(fov)
    const eye=at(s,22,11.3),angles=[12,18.68,22]
    for(const [j,hr] of angles.entries()){
      hour=hr
      for(let i=0;i<n;i++){
        const yaw=((i+.5)/n-.5)*Math.PI*2
        const dir=new T.Vector3(Math.sin(yaw),0,-Math.cos(yaw))
        overlook(eye,eye.clone().addScaledVector(dir,240),1,true)
        fieldLens=2*Math.atan(f/cam.aspect)*180/Math.PI-19*clamp((1.38-cam.aspect)/.89,0,1)
        optics.photo.capture(()=>draw(0,true),4,false)
        source.drawImage(canvas,0,0,560,830)
        const src=source.getImageData(0,0,560,830).data
        for(let x=0;x<w/n;x++){
          const a=((x+.5)*n/w*2-1)*fov
          const sx=280+Math.tan(a)*280/f-.5,xx=Math.floor(sx),u=sx-xx
          for(let y=0;y<h;y++){
            const b=.547*(1-2*(y+.5)/h),sy=clamp(415-Math.tan(b)*280/(f*Math.cos(a))-.5,.001,828.999)
            const yy=Math.floor(sy),v=sy-yy
            const k=((j*h+y)*w+x+i*w/n)*4,a0=(yy*560+xx)*4,b0=a0+2240
            for(let c=0;c<3;c++){
              out.data[k+c]=((1-u)*src[a0+c]+u*src[a0+c+4])*(1-v)+((1-u)*src[b0+c]+u*src[b0+c+4])*v
            }
            out.data[k+3]=255
          }
        }
      }
    }
    ctx.putImageData(out,0,0)
    return [pic.toDataURL('image/webp',.88),pic.toDataURL('image/jpeg',.92)]
  })
  if(errors.length)throw Error(errors.join('\n'))
  for(const [i,name] of ['shores.webp','review/shore-probe.jpg'].entries()){
    const buffer=Buffer.from(data[i].split(',')[1],'base64')
    if(buffer.length<40000)throw Error('Reflection texture missing')
    fs.writeFileSync(__dirname+'/'+name,buffer)
    console.log(name,buffer.length)
  }
}).catch(e=>{console.error(e);process.exitCode=1})
