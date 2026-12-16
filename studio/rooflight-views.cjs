// Run from the project root with: node studio/rooflight-views.cjs 海上都市.html
// A single frame at a fixed hour can be rendered three ways: original,
// corrected field only, and corrected field with the planted silhouettes.
const {pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {towers,spray}=require('./roofbed-test.cjs')
const gallery=process.argv[3]||''
if(gallery)assert.ok(/^roofshade[\w-]+$/.test(gallery))
const dir=path.join(__dirname,'review',gallery)
if(gallery)fs.mkdirSync(dir,{recursive:true})
const options=process.argv.slice(4)
const photos=[
 ['deck',[11,21,-22],[-3,19,-21],55,16.57,0],
 ['morning',[11,21,-22],[-3,19,-21],55,9.73,0],
 ['clinic3',[20,28,-34.6],[1,18.6,-21],50,15.1,3],
 ['garden',[20,31,-37],[1,18.81,-20],54,11.8,0],
 ['street',[35,7.92,3.18],[10,8.5,8.34],61,13,0],
 ['arrival',null,null,null,18.8,-1]
]
for(let id of [1,4,10,17,34,37,64,278]){
 const roof=towers.find(k=>k.id===id)
 if(!roof)continue
 const {P,tx,tz,face,roof:h}=roof
 const point=(x,y,z)=>P(tx+face*x,h+y,tz+z).toArray()
 photos.push(
  ['roof'+id+'a',point(12,11.23,13.79),point(0,1.81,0),52,12.41],
  ['roof'+id+'b',point(4.87,3.44,10.14),point(0,2.17,5),55,15.3],
  ['roof'+id+'c',point(8.7,3.81,1.48),point(2.56,2.03,0),58,17.72],
  ['roof'+id+'d',point(8.6,9.8,12.11),point(2,1.73,1),52,8.16],
  ['roof'+id+'e',point(9.7,13.2,13.83),point(1.4,1.59,1.66),50,16.01],
  ['roof'+id+'f',point(9.7,13.2,13.83),point(1.4,1.59,1.66),50,21.6],
  ...[8.54,11.7,14.29,16.18].map((hour,n)=>['roof'+id+'g'+n,point(-5.44,4.3,10.7),point(-.65,1.68,6.17),52,hour]),
  ...[8.54,11.7,14.29,16.18].map((hour,n)=>['roof'+id+'h'+n,point(5.22,5.43,11.25),point(9.8,1.26,4.36),57,hour])
 )
}
const focus=towers.find(b=>b.id===10),pine=spray.filter(b=>b.building===10)[6]
const base=focus.P(pine.x,pine.y,pine.z).toArray()
require('./browser.cjs')(async page=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.context().setOffline(true)
 await page.setViewportSize({width:1248,height:702})
 await page.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await page.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await page.evaluate(async()=>{
   await stockReady;await Promise.all(scene.userData.envSkies.map(i=>i.image?.decode?.()))
   paused=true;cycleTime=false;quality=1;resize();body.classList.add('clean')
 })
 // Extract one real pine. Test the depth field on a horizontal receiver
 // rather than measuring the centroid of a garden in another tower's shade.
 const examined=await page.evaluate(([pos,h])=>{
   const sunOnly=new T.Scene(),view=new T.PerspectiveCamera(55,1,.1,1800)
   const home=new T.Vector3(...pos),origin=new T.Vector3(),end=new T.Vector3()
   view.position.copy(home).add(new T.Vector3(1,19,.1))
   view.lookAt(home);view.updateMatrixWorld()
   let found=0
   scene.traverse(m=>{
     if(m.name!=='屋顶树投影')return
     const {position:p}=m.geometry.attributes,ix=m.geometry.index.array
     for(let i=0;i+131<ix.length;i+=3){
       const j=ix[i]
       if(ix[i+1]!==j+1||ix[i+2]!==j+2||ix[i+6]!==j+4||ix[i+7]!==j+5||p.getY(j)!==p.getY(j+1))continue
       if(Math.abs(p.getY(j+2)-home.y-h*.64)>.0001)continue
       origin.fromBufferAttribute(p,j).add(end.fromBufferAttribute(p,j+1)).multiplyScalar(.5)
       if(origin.distanceTo(home)>.0002)continue
       const g=new T.BufferGeometry()
       g.setAttribute('position',p)
       g.setIndex(Array.from(ix.slice(i,i+132)))
       const probe=new T.Mesh(g,m.material)
       probe.userData.sunCast=true;probe.frustumCulled=false
       sunOnly.add(probe);found++
     }
   })
   if(found!==1)throw Error('Pine not found in garden mesh '+found)
   sunOnly.userData.roofFocus=scene.userData.roofFocus
   const projection=districtSun(T,renderer,sunOnly,view)
   const stage=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,.1,2)
   const transform=new T.Matrix4()
   const plate=new T.ShaderMaterial({
     uniforms:{...projection.uniforms,mat:{value:transform},base:{value:home}},
     depthWrite:false,depthTest:false,
     vertexShader:'varying vec2 offset;void main(){offset=position.xy*16.;gl_Position=vec4(position.xy,.5,1.);}',
     fragmentShader:`
       uniform highp sampler2DShadow sunField;
       uniform vec2 sunPixel;
       uniform vec3 base;
       uniform mat4 mat;
       varying vec2 offset;
       void main(){
         vec3 pt=base+vec3(offset.x,0.,offset.y);
         vec3 q=(mat*vec4(pt,1.)).xyz*.5+.5;
         q.z-=.62*sunPixel.y;
         float occlusion=1.-texture(sunField,q);
         gl_FragColor=vec4(vec3(occlusion),1.);
       }`
   })
   const card=new T.Mesh(new T.PlaneGeometry(2,2),plate);card.frustumCulled=false;stage.add(card)
   const n=768,rt=new T.WebGLRenderTarget(n,n,{depthBuffer:false})
   const previous=renderer.getRenderTarget(),rgba=new Uint8Array(n*n*4)
   const rows=[]
   try{
     for(let hour of [8.5,12.41,16.2,17.51]){
       const light=sky.direction(hour)
       projection.update({light,night:0},1,0,false)
       transform.multiplyMatrices(projection.uniforms.sunClip.value,view.matrixWorldInverse)
       renderer.setRenderTarget(rt);renderer.render(stage,ortho)
       renderer.readRenderTargetPixels(rt,0,0,n,n,rgba)
       let sum=0,x=0,z=0,peak=0,near=20,far=0
       for(let i=0;i<n*n;i++){
         const value=rgba[4*i]/255
         if(value<.05)continue
         const dx=(i%n+.5-n/2)*32/n,dz=(Math.floor(i/n)+.5-n/2)*32/n,d=Math.hypot(dx,dz)
         x+=value*dx;z+=value*dz;sum+=value;peak=Math.max(peak,value)
         if(value>.31){near=Math.min(near,d);far=Math.max(far,d)}
       }
       const cos=-(x*light.x+z*light.z)/(Math.hypot(x,z)*Math.hypot(light.x,light.z))
       rows.push({hour,x:x/sum,z:z/sum,cos,near,far,peak,area:sum*(32/n)**2})
     }
   }finally{renderer.setRenderTarget(previous);plate.dispose();rt.dispose()}
   return {rows,refreshes:projection.refreshes,gl:renderer.getContext().getError()}
 },[base,pine.h])
 console.log('Solar direction on the actual pine',JSON.stringify(examined))
 const rows=options.length?photos.filter(row=>options.includes(row[0])):photos.filter(row=>['roof10a','roof10b','roof10e','roof10f','street','arrival','clinic3','deck'].includes(row[0]))
 const all=[]
 for(let shot of rows){
   const result=await page.evaluate(([name,e,a,l,h,clinic,save])=>{
     t=clinic>=0?4.53:2.74;s=-134;hour=h;callAt=null;rolling=1
     changeMode(3,true);weather.set(0,true)
     if(clinic===-1){changeMode(0,true);s=stops[0].s+14;t=0}
     else{
       let locate=p=>new T.Vector3(...p)
       if(clinic!==null){
         const k=network.landmarks.filter(q=>q.kind==='hospital')[clinic]
         const j=k.r>870?-1:1,X=j*Math.cos(k.a),Z=j*Math.sin(k.a)
         locate=([x,y,z])=>new T.Vector3(k.position.x+x*X+z*Z,y,k.position.z-x*Z+z*X)
       }
       overlook(locate(e),locate(a),1,true);fieldLens=l
     }
     const canopy=scene.children.find(o=>o.userData.roofShade)
     const trees=canopy.children.filter(m=>m.name==='屋顶树投影')
     const sunlight=optics.citySun,focus=scene.userData.roofFocus,gl=renderer.getContext()
     const files={},res=[]
     // Render once to establish the view and get rid of any prior frame's
     // lens or billboard selection. Refill the shadow atlas for each state.
     draw(0,true)
     for(let state of ['before','field','after']){
       scene.userData.roofFocus=state==='before'?null:focus
       trees.forEach(m=>m.visible=state==='after')
       sunlight.update({light:new T.Vector3(.883,.455,.097).normalize(),night:0},1,0,false)
       const age=sunlight.refreshes
       if(save)optics.photo.capture(()=>draw(0,true),3,false)
       else draw(0,true)
       if(hour>=7&&hour<18.8&&sunlight.refreshes===age)throw Error('Solar camera not updated for '+name)
       const bytes=new Uint8Array(canvas.width*canvas.height*4)
       gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
       res.push(bytes)
       if(save)files[state]=canvas.toDataURL('image/jpeg',.968).split(',')[1]
     }
     const delta=(v,w)=>{
       let count=0,gain=0,loss=0,peak=0,up=0
       for(let i=1;i<w.length;i+=4){
         const d=v[i]-w[i]
         if(d>6)count++
         if(d< -6)up++
         if(d>0)loss+=d
         else gain-=d
         peak=Math.max(peak,d)
       }
       return {count,up,peak,loss,gain}
     }
     return {name,files,full:delta(res[0],res[2]),mask:delta(res[1],res[2]),
       influence:focus(cam.position,cam.getWorldDirection(new T.Vector3())),gl:gl.getError()}
   },[...shot.slice(0,5),shot[5]??null,!!gallery])
   for(let [state,image] of Object.entries(result.files))fs.writeFileSync(path.join(dir,shot[0]+'-'+state+'.jpg'),Buffer.from(image,'base64'))
   delete result.files;all.push(result)
   console.log('Frame',JSON.stringify(result))
 }
 const cost=await page.evaluate(async([x,y,z])=>{
   changeMode(3,true);t=3.81;s=-134;hour=12.1;callAt=null
   const origin=new T.Vector3(x,y,z)
   overlook(new T.Vector3(7,10,8).add(origin),origin,1,true);fieldLens=53;weather.set(0,true)
   draw(0,true)
   const canopy=scene.children.find(m=>m.userData.roofShade)
   const trees=canopy.children.filter(m=>m.name==='屋顶树投影')
   const sun=optics.citySun,gl=renderer.getContext(),ex=gl.getExtension('EXT_disjoint_timer_query_webgl2')
   const measured=[]
   const prior=renderer.info.autoReset
   renderer.info.autoReset=false
   try{
     for(let k=0;k<=6;k++){
       const light=sky.direction(11.1+.36*k)
       for(let after of k%2?[true,false]:[false,true]){
         trees.forEach(m=>m.visible=after)
         sun.update({light:sky.direction(15.4),night:0},1,0,false)
         renderer.info.reset()
         const q=ex&&gl.createQuery()
         if(q)gl.beginQuery(ex.TIME_ELAPSED_EXT,q)
         const elapsed=performance.now()
         sun.update({light,night:0},1,0,false)
         const cpu=performance.now()-elapsed
         if(q)gl.endQuery(ex.TIME_ELAPSED_EXT)
         const {calls,triangles}=renderer.info.render
         measured.push({k,after,cpu,calls,triangles,q})
       }
     }
     if(ex){
       const last=measured.at(-1).q
       let n=0
       do{await new Promise(resolve=>setTimeout(resolve,18))}while(++n<140&&!gl.getQueryParameter(last,gl.QUERY_RESULT_AVAILABLE))
       const valid=!gl.getParameter(ex.GPU_DISJOINT_EXT)
       for(let row of measured){
         if(valid&&gl.getQueryParameter(row.q,gl.QUERY_RESULT_AVAILABLE))row.gpu=gl.getQueryParameter(row.q,gl.QUERY_RESULT)*.000001
         gl.deleteQuery(row.q);delete row.q
       }
     }
   }finally{renderer.info.autoReset=prior;trees.forEach(m=>m.visible=true)}
   const summarize=after=>{
     const items=measured.filter(q=>q.k>0&&q.after===after)
     const avg=key=>items.reduce((a,b)=>a+b[key],0)/items.length
     const sorted=items.map(k=>k.gpu).sort((a,b)=>a-b)
     return {calls:avg('calls'),triangles:avg('triangles'),cpu:avg('cpu'),gpuMedian:(sorted[2]+sorted[3])*.5}
   }
   return {before:summarize(false),after:summarize(true),gl:gl.getError()}
 },base)
 console.log('Additional cost per update',JSON.stringify(cost))
 assert.deepEqual(errors,[])
 assert.equal(examined.gl+cost.gl,0)
 assert.equal(examined.refreshes,4)
 for(const row of examined.rows){
   assert.ok(row.area>.89&&row.peak>.79&&row.cos>.995&&row.near<.32,JSON.stringify(row))
 }
 assert.ok(cost.after.triangles>cost.before.triangles&&cost.after.calls-cost.before.calls<18)
 for(const row of all){
   assert.equal(row.gl,0)
   if(['street','arrival'].includes(row.name))assert.equal(row.influence,0)
   if(row.name.startsWith('roof'))assert.ok(row.influence>.93)
   if(row.name==='roof10f')assert.equal(row.full.peak,0)
 }
 if(!options.length||all.filter(row=>row.name.startsWith('roof')).length>=3)assert.ok(all.some(row=>row.mask.count>350))
 console.log('Validated',all.length,'trios in the local renderer and',examined.rows.length,'solar angles.')
})
