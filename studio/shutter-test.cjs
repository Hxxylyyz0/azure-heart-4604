// Compare a single raster sample and a complete moving exposure in every cut.
// Probe seams, temporal integration, lens rollback, camera stability and sound registration.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const full=process.argv.includes('--full')
const width=full?1920:960,height=width*9/16
const output=path.join(__dirname,'review',full?'shutterLarge':'shutter')
fs.mkdirSync(output,{recursive:true})
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await p.context().setOffline(true)
 await p.setViewportSize({width,height})
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>0})
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.evaluate(require('./trailer.cjs'));await p.evaluate(require('./shutter.cjs'))
 const contract=await p.evaluate(async()=>{
    await stockReady;await Promise.all(scene.userData.envSkies.map(s=>s.image?.decode?.()))
    paused=true;quality=1;cycleTime=false;resize();changeMode(0,true)
    const probe=optics.photo
    const attempts=[
     ()=>probe.shutter(()=>{},6),
     ()=>probe.shutter(()=>{},3),
     ()=>probe.shutter(()=>probe.shutter(()=>{},3),3),
     ()=>probe.shutter((_,k)=>{if(k===1)throw Error('CANCEL');take(0,30)},5)]
    let rolled=0
    for(const run of attempts){
      try{run()}catch(e){
         if(!/Expected an odd sample|Missing frame|Exposure already|CANCEL/.test(e.message))throw e
         if(probe.samples===0&&probe.aperture===false&&renderer.getRenderTarget()===null)rolled++
      }
    }
    window.shutterContext=document.createElement('canvas')
    shutterContext.width=canvas.width;shutterContext.height=canvas.height
    window.shutterPencil=shutterContext.getContext('2d',{willReadFrequently:true})
    return {rolled,cuts,filmStock}
 })
 assert.equal(contract.rolled,4);assert.equal(contract.cuts.length,31)
 console.log('Four exposure rollback paths verified. Buffer',width,height)
 let samples=0,delta=0,started=Date.now(),seams=0
 for(let i=0;i<contract.filmStock.length;i++){
    const pair=await p.evaluate(i=>{
      const g=shutterPencil,c=shutterContext,gl=renderer.getContext()
      const photo=()=>{g.drawImage(canvas,0,0);return c.toDataURL('image/jpeg',.968).split(',')[1]}
      const data=()=>g.getImageData(0,0,c.width,c.height).data
      let n=0
      const first=Math.round(cuts[i]*30),last=Math.round(cuts[i+1]*30)-1,middle=Math.round(first+.51*(last-first))
      n+=exposeAt(first/30,30)
      if(mixCues[first].cut!==i)throw Error('First exposure went past edit')
      take(middle/30,30)
      const raw=photo(),a=data(),ref=mixCues[middle]
      n+=exposeAt(middle/30,30)
      const integrated=photo(),b=data(),actual=mixCues[middle]
      const drift=Math.max(...[...ref.eye,...ref.q,ref.t].map((v,k)=>Math.abs(v-[...actual.eye,...actual.q,actual.t][k])))
      let sum=0,changed=0,mean=0
      for(let j=0;j<a.length;j+=4){
        const d=Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))
        sum+=d;mean+=b[j+1]
        if(d>3)changed++
      }
      n+=exposeAt(last/30,30)
      if(mixCues[last].cut!==i)throw Error('Last exposure went past edit')
      const difference=sum*4/b.length
      return {raw,integrated,report:{i,n,drift,mean:mean*4/b.length,changed:changed*4/b.length,difference,
        gl:gl.getError(),shutter:optics.photo.last.samples,ready:!optics.photo.samples&&renderer.autoClear===true}}
    },i)
    const r=pair.report
    console.log('Shot',r.i+1,'×',r.shutter,'delta',r.difference.toFixed(2),'changed %',(100*r.changed).toFixed(2),'drift',r.drift.toPrecision(3),'mean.g',r.mean.toFixed(3),'GL',r.gl,r.ready)
    samples+=r.n;seams+=2;delta+=r.difference
    for(const key of ['raw','integrated'])fs.writeFileSync(path.join(output,key+i+'.jpg'),Buffer.from(pair[key],'base64'))
    assert.ok(r.gl===0&&r.n===contract.filmStock[i][0]*3&&r.shutter===r.n/3)
    assert.ok(r.mean>1.7&&r.mean<248&&r.difference>.05&&r.difference<38&&r.changed>0&&Number.isFinite(r.drift))
 }
 assert.deepEqual(errors,[])
 const total=contract.filmStock.reduce((s,q,i)=>s+Math.round((contract.cuts[i+1]-contract.cuts[i])*30)*q[0],0)
 console.log('30 exposure pairs,',samples,'samples,',seams,'edit boundaries, mean delta',(delta/30).toFixed(2))
 console.log('Projected count',total,'rasterizations for 3600 video frames. Test elapsed seconds',((Date.now()-started)*.001).toFixed(2))
}).catch(e=>{console.error(e);process.exitCode=1})
