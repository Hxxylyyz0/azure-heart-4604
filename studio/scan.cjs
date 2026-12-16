// Inspect scene radiance before and after the bloom passes. Retain a small
// sample of bad coordinates rather than comparing compressed screenshots.
const fs=require('fs'),path=require('path')
const {pathToFileURL}=require('url')
const {frames:shots,expose:grab}=require('./still.cjs')
const coverage=process.argv.includes('--extended')
const selection=process.argv.slice(3).filter(q=>q!=='--extended')
require('./browser.cjs')(async p=>{
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.context().setOffline(true)
  await p.setViewportSize({width:1920,height:1080})
  await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
  await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
  console.log(await p.evaluate(async()=>{
    await stockReady;await Promise.all(scene.userData.envSkies.map(s=>s.image?.decode?.()))
    globalThis._samples=0;paused=true;cycleTime=false;quality=1;resize()
    const gl=renderer.getContext()
    const render=renderer.render.bind(renderer)
    globalThis.inspect=[]
    globalThis.meta=()=>{
      const mats=Array.from(renderer.info.programs,pr=>[pr.name,gl.getProgramParameter(pr.program,gl.ACTIVE_UNIFORMS),pr.getUniforms().seq.filter(o=>[35678,35680,35682,36289,36292].includes(o.type)).map(q=>q.id)])
      mats.sort((a,b)=>b[2].length-a[2].length)
      return [scene.userData.coasts,gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),mats.length,mats.slice(0,2)]
    }
    renderer.render=(sc,cam)=>{
      const rt=renderer.getRenderTarget()
      render(sc,cam)
      if(!rt||rt.texture.type!==T.HalfFloatType)return
      const w=rt.width,h=rt.height
      let total=0,bad=0,examples=[],hi=0,min=65000
      const buf=new Uint16Array(w*h*4)
      const half=Float32Array.from({length:65536},(_,i)=>T.DataUtils.fromHalfFloat(i))
      renderer.readRenderTargetPixels(rt,0,0,w,h,buf)
      for(let j=0;j<buf.length;j+=4){
        const r=half[buf[j]],g=half[buf[j+1]],b=half[buf[j+2]],sum=r+g+b
        if(!Number.isFinite(sum)){
          bad++;if(examples.length<3)examples.push([j/4%w,h-1-Math.floor(j/4/w),r,g,b])
        }else {total+=sum;hi=Math.max(hi,r,g,b);min=Math.min(min,r,g,b)}
      }
      inspect.push([w,h,Math.round(total/(w*h)*1000),+min.toFixed(3),+hi.toFixed(2),bad,...examples])
    }
    return meta()
  }))
  let failed=0,inspected=0,texels=0
  async function collect(tag,width){
    const log=await p.evaluate(()=>inspect.splice(0))
    console.log(tag,JSON.stringify(log))
    if(!log.length||log.some(q=>q[5])||!log.some(q=>q[0]===width&&q[2]>0))failed++
    inspected++
    for(const row of log)texels+=row[0]*row[1]
  }
  for(const q of shots.filter(q=>!selection.length||selection.includes(q[0]))){
     await p.evaluate(grab,q)
     await collect(q[0],1920)
  }
  if(coverage){
     // Enter each edit through the same camera functions used by the encoder.
     // These are 1080p lighting buffers, preceding compression and title cards.
     await p.evaluate(require('./trailer.cjs'))
     const stops=await p.evaluate(()=>cuts)
     for(let i=1;i<stops.length;i++){
       for(const f of [.15,.51,.91]){
         await p.evaluate(t=>take(t,30),stops[i-1]+(stops[i]-stops[i-1])*f)
         await collect('clip'+i+'_'+Math.round(f*100),1920)
       }
     }
     console.log('Checked 90 full HD film poses')
     // Remove the interactive pixel-budget listener while it still has
     // its original identity. A late resize event would cap the buffer
     // after the 4K override and silently change the scene being sampled.
     await p.evaluate(()=>removeEventListener('resize',resize))
     await p.setViewportSize({width:3840,height:2160})
     await p.evaluate(()=>{
       quality=.95
       resize=()=>{cam.aspect=innerWidth/innerHeight;renderer.setPixelRatio(1);renderer.setSize(innerWidth,innerHeight,false)}
       resize()
     })
     for(const {id,view} of require('./photography.cjs')){
       await p.evaluate(grab,view)
       await collect('print_'+id,3840)
     }
     console.log('Checked 32 native 4K viewpoints')
  }
  console.log(await p.evaluate(meta=>globalThis.meta()))
  if(failed||errors.length||!inspected||selection.some(id=>!shots.some(q=>q[0]===id)))throw Error(JSON.stringify({failed,errors,inspected}))
  console.log('All inspected buffers finite',inspected,'views',texels,'texels')
})
