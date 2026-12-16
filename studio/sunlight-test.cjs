// Validate the projection with a single known 34 m tower at the centre of
// an otherwise empty atlas. Read back the actual GPU output, not just uniforms.
// Also exercise street lighting, foot shadows and the network after a time jump.
const {pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.context().setOffline(true)
 await p.setViewportSize({width:1376,height:774})
 await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.evaluate(async()=>{await stockReady;await Promise.all(scene.userData.envSkies.map(x=>x.image?.decode?.()));paused=true;cycleTime=false;quality=1;resize();body.classList.add('clean')})
 const output=await p.evaluate(()=>{
   const test=districtDaylight(T,scene),origin=(x,y,z)=>new T.Vector3(-870+x,y,z)
   test.record(origin,0,34,0,14,14,false);test.finish()
   const measure=[]
   const prior=renderer.setRenderTarget
   let onto
   renderer.setRenderTarget=function(target,...args){if(target?.texture===test.map)onto=target;return prior.call(this,target,...args)}
   try{
    const w=336,v=new Uint8Array(w*w*4),scale=2800/2048
    for(const [h,wx] of [[7,0],[8.5,0],[10,0],[12,0],[14,0],[16,0],[17.5,0],[18,0],[22,0],[12,2]]){
     weather.set(wx,true)
     sky(4,0,s,h,cam)
     test.render(renderer)
     renderer.readRenderTargetPixels(onto,1024-w/2,1024-w/2,w,w,v)
     let low=255,count=0,x=0,z=0,b=0
     for(let i=0;i<w*w;i++){
       const n=v[4*i]
       if(n<low)low=n
       if(n<252){
         count++
         x+=(i%w+.5-w*.5)*scale;z+=(Math.floor(i/w)+.5-w*.5)*scale
       }
       b+=v[4*i+1]<242
     }
     const sun=scene.userData.skyCycle.sun.clone()
     let e=0
     if(count){
       e=Math.hypot(2*x/count+34*sun.x/Math.max(.198,sun.y),2*z/count+34*sun.z/Math.max(.198,sun.y))
     }
     const before=test.stats.writes
     test.render(renderer)
     measure.push({h,wx,e:+e.toFixed(4),x:+(x/Math.max(1,count)).toFixed(3),z:+(z/Math.max(1,count)).toFixed(3),count,low,contact:b,writes:test.stats.writes-before})
    }
   }finally{renderer.setRenderTarget=prior}
   const feet=scene.children.filter(o=>o.name?.startsWith('建筑足影 · '))
   let strips=0,inv=0,errors=0
   for(const m of feet){
     const g=m.geometry,p=g.attributes.position
     for(const attr of Object.values(g.attributes))for(let v of attr.array)if(!Number.isFinite(v))errors++
     for(let i=0;i<g.index.count;i+=6){
       strips++
       const j=g.index.getX(i),a=new T.Vector3().fromBufferAttribute(p,j),b=new T.Vector3().fromBufferAttribute(p,j+1)
       if(a.distanceTo(b)<.01||a.distanceTo(b)>2.7||a.y!==b.y||a.y<6.1||a.y>6.39)inv++
     }
   }
   const audit={...network.daylight.stats,groups:feet.length,bases:network.footprints.count,strips,inv,errors,gl:renderer.getContext().getError()}
   return {measure,audit}
 })
 console.log('Solar projection and 34 m tower error in metres',JSON.stringify(output.measure))
 console.log('Street footprint geometry',output.audit)
 const {audit,measure}=output
 assert.equal(audit.errors+audit.gl+audit.inv,0)
 assert.equal(audit.groups,30)
 assert.ok(audit.bases>650&&audit.towers>500&&audit.strips>3500)
 for(const r of measure){
   assert.equal(r.writes,0)
   assert.equal(r.contact,measure[0].contact)
   if(r.h===22)assert.equal(r.count,0)
   else {assert(r.count>0);assert(r.e<2.04,JSON.stringify(r))}
 }
 assert.ok(measure[0].x<0&&measure[6].x>0)
 assert.ok(measure[9].low>measure[3].low+50)
 const prints=[
  ['school','school',0,[41,34,41],[-3,1,3],61,12.26],
  ['dawn','hospital',0,[63,42,28],[1,5,2],56,7.86],
  ['noon','hospital',0,[63,42,28],[1,5,2],56,12.72],
  ['dusk','hospital',0,[63,42,28],[1,5,2],56,16.72],
  ['night','hospital',0,[63,42,28],[1,5,2],56,21.76],
  ['rainy','hospital',0,[63,42,28],[1,5,2],56,14.5,2],
  ['pole','park',0,[27.3,1.01,-4.7],[24.58,.53,-3.41],47,13.82],
  ['stroll','park',0,[28.76,1.52,-4.5],[16,3,2.4],56,9.71],
  ['map','park',0,[46.7,1.53,8.07],[44.67,1.53,7.78],49,12.11],
  ['mapback','park',0,[43.11,1.58,6.9],[44.67,1.54,7.78],57,8.36],
  ['polebase','park',0,[43.5,.59,6.77],[44.72,.132,7.79],51,10.48,2],
  ['shelter','park',0,[46.312,1.61,8.81],[43.3,1.86,14.61],66,13.18],
  ['rainstop','park',0,[44.8,1.56,17.37],[42.45,1.72,12.53],59,19.04,2],
  ['poster','park',0,[43.985,1.64,17.69],[42.024,1.612,18.34],53,12.12],
  ['chairs','park',0,[43.56,1.16,12.21],[42.84,.47,16.35],59,17.46],
  ['storefront','shop',0,[5.49,1.6,1.64],[.32,1.91,-.33],63,18.72],
  ['cafe','shop',1,[5.59,1.66,-3.15],[.29,1.99,.49],57,13.11],
  ['drain','park',0,[46.168,.325,16.88],[46.82,-.05,15.663],47,11.23,2],
  ['dry','park',0,[46.068,1.09,16.74],[46.82,-.05,15.663],51,14.91],
  ['park','park',0,[23.99,1.41,3.76],[27.69,.68,6.52],53,13.81],
  ['seat','school',0,[-7.88,1.35,-6.04],[-10,.56,-9.9],53,11],
  ['post','school',0,[-5.821,1.65,-12.63],[-10,1.91,-16],46,16.2],
  ['bench','hospital',0,[19.81,.88,4.393],[17.42,.52,6.47],52,14.92],
  ['rain','hospital',0,[19.81,.88,4.393],[17.42,.52,6.47],52,18.9,2],
  ['front','hospital',0,[35.16,1.65,3.18],[15,2,7],56,10.12],
  ['door','hospital',0,[35.16,1.65,3.18],[15,2,7],56,18.89,2],
  ['bay','school',0,[33.8,2.54,31.06],[3,1,24],59,12.49],
  ['lane','park',0,[50.1,2,11.59],[51.44,.06,-9.46],57,11.39],
  ['gutter','park',0,[47.46,.67,16.88],[47.39,.112,14.42],51,10.58],
  ['wetroads','park',0,[49,1.26,13.59],[52,.61,-16.13],56,18.96,2]
 ]
 const folder=path.join(__dirname,'review',process.argv[3]||'sunlight')
 fs.mkdirSync(folder,{recursive:true})
 let checked=0
 for(const row of prints){
   if(process.argv.length>4&&!process.argv.slice(4).includes(row[0]))continue
   const data=await p.evaluate(([name,kind,i,e,a,fov,h,w])=>{
    changeMode(3,true);t=13.35;s=-138;hour=h;callAt=null;weather.set(w||0,true)
    const shop=kind==='shop'?network.frontages.filter(q=>q.entry)[i]:null
    const v=shop||network.landmarks.filter(q=>q.kind===kind)[i],dir=shop?shop.face:v.r>700?-1:1
    const origin=shop?new T.Vector3((v.r+dir*(v.w/2+1.16))*Math.cos(v.a)-870,6.14,-(v.r+dir*(v.w/2+1.16))*Math.sin(v.a)):v.position
    const point=([x,y,z])=>new T.Vector3(x*dir,y,z*dir).applyAxisAngle(new T.Vector3(0,1,0),v.a).add(origin)
    overlook(point(e),point(a),1,true);fieldLens=fov
    optics.photo.capture(()=>draw(0,true),4,false)
    return {img:canvas.toDataURL('image/jpeg',.967).split(',')[1],code:renderer.getContext().getError(),stats:network.daylight.stats}
   },row)
   fs.writeFileSync(path.join(folder,row[0]+'.jpg'),Buffer.from(data.img,'base64'))
   assert.equal(data.code,0)
   console.log(++checked,row[0],data.stats.writes,data.stats.shift.map(x=>x.toFixed(4)).join(','))
 }
 assert.deepEqual(errors,[])
 console.log('Validated sun projection, contact shadows and lighting in',checked,'street views.')
})
