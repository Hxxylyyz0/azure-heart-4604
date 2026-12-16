// Compare both underwater-refraction meshes with the same camera and clock.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),sharp=require('sharp')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.context().setOffline(true)
 await p.setViewportSize({width:1440,height:810})
 await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.evaluate(async()=>{await stockReady;await Promise.all(scene.userData.envSkies.map(x=>x.image?.decode?.()));cycleTime=false;paused=false;body.classList.add('clean')})
 for(const name of ['manta','turtle','dive']){
  const samples={lo:[],hi:[]},out={}
  for(const mode of ['lo','hi','hi','lo']){
   const {photo,...r}=await p.evaluate(async ([n,mode])=>{
     changeMode(0,true)
     t=0;s=-88;quality=.74;hour=12.3;resize();weather.set(1,true);watchNature(n)
     const gl=renderer.getContext(),px=new Uint8Array(4),measure={}
     const fence=()=>gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
     const next=renderer.render.bind(renderer),update=wildlife.update
     let detail='?'
     wildlife.update=(...args)=>{
        update(...args)
        const bank=wildlife.group.getObjectByName('礁湖').getObjectByName('珊瑚浅滩 · 鹿角珊瑚、桌珊瑚与管海绵'),low=wildlife.group.getObjectByName('透水礁岸')
        if(mode==='hi'&&low?.visible){bank.visible=true;low.visible=false}
        detail=low?.visible?'lo':bank?.visible?'hi':'none'
     }
     renderer.render=(sc,c)=>{next(sc,c)
       if(sc===scene){
         const id=c===cam?'eye':c.layers.isEnabled(6)?'refract':'mirror'
         const a=measure[id]??=[0,0,0];a[0]++;a[1]+=renderer.info.render.calls;a[2]+=renderer.info.render.triangles
       }}
     const step=()=>{service(.04);t+=.04;frame++;draw(.04,false)}
     let k=10;while(k--)step()
     fence()
     for(let a in measure)delete measure[a]
     const count=42,beg=performance.now()
     for(let i=0;i<count;i++)step()
     fence()
     const elapsed=performance.now()-beg
     for(let v of Object.values(measure)){
       v[1]=Math.round(v[1]/v[0]);v[2]=Math.round(v[2]/(1000*v[0]))
     }
     renderer.render=next;wildlife.update=update
     const photo=canvas.toDataURL('image/png').split(',')[1]
     return {photo,n,mode,detail,ms:+(elapsed/count).toFixed(2),measure,e:gl.getError()}
   },[name,mode])
   const folder=path.join(__dirname,'review','coral'+(mode==='hi'?'Hi':'Lo'))
   fs.mkdirSync(folder,{recursive:true})
   const buf=Buffer.from(photo,'base64')
   out[mode]=await sharp(buf).removeAlpha().raw().toBuffer()
   await sharp(buf).jpeg({quality:96}).toFile(path.join(folder,name+'.jpg'))
   assert.equal(r.e,0);assert.equal(r.detail,name==='dive'?'hi':mode)
   samples[mode].push(r.ms);console.log(r.n,r.mode,r.detail,r.ms,r.measure)
  }
  let avg=0,mse=0,count=0
  for(let i=0;i<out.lo.length;i++){let v=Math.abs(out.lo[i]-out.hi[i]);avg+=v;mse+=v*v;if(v>20)count++}
  const L=out.lo.length
  console.log(name,JSON.stringify({msHi:(samples.hi[0]+samples.hi[1])/2,msLo:(samples.lo[0]+samples.lo[1])/2,mae:avg/L,rmse:Math.sqrt(mse/L),above20:count/L}))
 }
 assert.deepEqual(errors,[])
})
