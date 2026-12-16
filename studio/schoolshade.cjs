// Run from the project root. Optionally save images to a named test folder.
//   node studio/schoolshade.cjs 海上都市.html schoolshadeQA
// The optional box comparison emulates the old solid cards in the light
// pass. It leaves eye geometry, camera, weather, reflections and time fixed.
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const pt=(x,y,z,k=1)=>{const a=(k+.5)*Math.PI/3,c=Math.cos(a),s=Math.sin(a);return [-870+(165+z)*c-x*s,y,-(165+z)*s-x*c]}
const view=(name,e,a,fov,h,weather=1)=>[name,'tour','tripod',h,14.77,{eye:e,aim:a,fov,weather}]
const gallery=process.argv[3]
if(gallery)assert.ok(/^schoolshade[\w-]+$/.test(gallery))
const opts=process.argv.slice(4)
const file=path.resolve(process.argv[2]||'海上都市.html')
assert.ok(file.startsWith(path.dirname(__dirname)+path.sep)&&file.endsWith('.html'))
const frames=[
 ['tram','metro',0,14.2,14.77],
 ['hall','film',13,15.12,1.6,3.9],
 view('walk',pt(8,8.24,26),pt(30,8.86,22),62,14.2),
 view('court',pt(21,18,36),pt(24,7,20),50,14.2),
 view('bridge',pt(-48,14.3,72.3),pt(-68,10,50),57,14.2),
 view('am',pt(21,18,36),pt(24,7,20),50,8.4),
 view('dry',pt(21,18,36),pt(24,7,20),50,14.2,0),
 view('rain',pt(21,18,36),pt(24,7,20),50,8.4,2),
 view('moon',pt(21,18,36),pt(24,7,20),50,21.1),
 view('isle',pt(25,27,39,0),pt(25,8,20,0),54,9.6),
 view('cherry',pt(-13,14,34,2),pt(-25,7.4,21,2),54,14.1)]
const dir=path.join(__dirname,'review',gallery||'')
if(gallery)fs.mkdirSync(dir,{recursive:true})
require('./browser.cjs')(async page=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.context().setOffline(true)
 await page.setViewportSize({width:1360,height:765})
 await page.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await page.goto(pathToFileURL(file).href)
 await page.evaluate(async()=>{
   await stockReady;await Promise.all(scene.userData.envSkies.map(i=>i.image?.decode?.()))
   paused=true;cycleTime=false;quality=1;resize();body.classList.add('clean')
 })
 // Test one tree and one span in the actual orthographic light pass, in
 // metres. A flat horizontal receiver removes other objects' occlusion.
 const probe=await page.evaluate(()=>{
   frameVisit(['test','tour','tripod',14.2,14.77,{eye:[-846,28,-234],aim:[-867,9,-201],fov:56,weather:0}])
   draw(0,true)
   const V=T.Vector3,solar=optics.citySun
   const m=scene.getObjectByName('中枢区 · 5'),bridge=scene.getObjectByName('青穹环线 · 无砟轨道 · 0')
   const leaf=m.userData.leafShadows,trees=[leaf.geometry],home=new V(-886,6.49,-187.61)
   leaf.update(new T.Matrix4().makeScale(.001,.001,.001),new T.Matrix4())
   const position=m.geometry.attributes.position
   const chosen=[],v=new V(),mid=new V(),centre=new V(),coverage=new Uint8Array(position.count/4)
   for(const geo of trees){
     if(geo.attributes.position!==position||geo.index.count%6)throw Error('Leaf buffers differ')
     const index=geo.index.array.subarray(0,geo.drawRange.count)
     for(let i=0;i<index.length;i+=6){
       const j=index[i]
       if(j%4||coverage[j>>2]++)throw Error('Duplicate canopy')
       mid.set(0,0,0)
       for(let k=0;k<4;k++)mid.add(v.fromBufferAttribute(position,j+k))
       mid.multiplyScalar(.25).applyMatrix4(m.matrixWorld)
       if(Math.hypot(mid.x-home.x,mid.z-home.z)<1.86&&mid.y-home.y>1.11){
         chosen.push(...index.subarray(i,i+6));centre.add(mid)
       }
     }
   }
   if(chosen.length<6||coverage.some(n=>n!==1))throw Error('Incomplete canopy coverage')
   centre.multiplyScalar(6/chosen.length)
   const source=new T.BufferGeometry()
   source.setAttribute('position',position);source.setAttribute('uv',trees[0].attributes.uv);source.setIndex(chosen)
   const patch=new T.Scene(),view=new T.OrthographicCamera(-1,1,1,-1,.1,2)
   const origin=new V(),mat=new T.Matrix4()
   const radius=12,n=384,rt=new T.WebGLRenderTarget(n,n,{depthBuffer:false})
   const surface=new T.ShaderMaterial({
      uniforms:{...solar.uniforms,origin:{value:origin},radius:{value:radius},mat:{value:mat}},
      depthWrite:false,depthTest:false,
      vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,.5,1.);}',
      fragmentShader:'uniform highp sampler2DShadow sunField;uniform vec2 sunPixel;uniform vec3 origin;uniform float radius;uniform mat4 mat;varying vec2 v;void main(){vec3 q=(mat*vec4(origin+vec3(v.x,0.,v.y)*radius,1.)).xyz*.5+.5;q.z-=.62*sunPixel.y;gl_FragColor=vec4(vec3(1.-texture(sunField,q)),1.);}'
   })
   const screen=new T.Mesh(new T.PlaneGeometry(2,2),surface)
   screen.frustumCulled=false;patch.add(screen)
   const pixels=new Uint8Array(n*n*4),oldTarget=renderer.getRenderTarget(),render=renderer.render,readings=[]
   try{
     for(const type of ['tree','bridge']){
       let chosenPanel=0
       renderer.render=function(stage,sun){
         if(sun.isOrthographicCamera&&sun.far===1231){
           for(const p of stage.children){
             const keep=type==='tree'?p.geometry===trees[0]:p.geometry===bridge.geometry
             p.visible=keep
             if(keep){chosenPanel++;if(type==='tree')p.geometry=source}
           }
         }
         return render.apply(this,arguments)
       }
       for(const h of [8.5,12,14.2,16.2]){
         const d=sky.direction(h),plant=type==='tree'
         // Halfway between the station roof and a viaduct pier.
         const anchor=plant?centre:new V(-870+221*Math.sin(.28),19.715,-221*Math.cos(.28))
         origin.copy(anchor).addScaledVector(d,-(anchor.y-(plant?home.y:6.16))/d.y)
         const before=chosenPanel
         solar.update({light:d,night:0},1,0,false)
         if(chosenPanel-before!==1)throw Error('Expected exactly one shadow source '+type+' '+chosenPanel)
         mat.copy(solar.uniforms.sunClip.value).multiply(cam.matrixWorldInverse)
         renderer.setRenderTarget(rt);renderer.render(patch,view)
         renderer.readRenderTargetPixels(rt,0,0,n,n,pixels)
         renderer.setRenderTarget(oldTarget)
         let w=0,dx=0,dz=0
         for(let k=0;k<n*n;k++){
           const x=((k%n+.5)/n*2-1)*radius,z=((Math.floor(k/n)+.5)/n*2-1)*radius
           if(!plant&&Math.abs(x)>1)continue
           const alpha=pixels[4*k]/255
           dx+=alpha*x;dz+=alpha*z;w+=alpha
         }
         if(!w)throw Error('No projected '+type+' '+h)
         readings.push({type,h,x:+origin.x.toFixed(3),z:+origin.z.toFixed(3),
           error:+(Math.hypot(plant?dx/w:0,dz/w)).toFixed(3),
           size:+(w*(2*radius/n)**2/(plant?1:2)).toFixed(3)})
       }
     }
   }finally{
     renderer.render=render;renderer.setRenderTarget(oldTarget)
     solar.update({light:sky.direction(9.8),night:0},1,0,false)
     screen.geometry.dispose();surface.dispose();rt.dispose()
   }
   return {cards:coverage.length,treeCards:chosen.length/6,banks:trees.length,readings}
 })
 console.log('Geometry',JSON.stringify(probe))
 assert.equal(probe.banks,1)
 for(const row of probe.readings){
   assert.ok(row.error<.6,'Shadow skew '+JSON.stringify(row))
   if(row.type==='tree')assert.ok(row.size>3&&row.size<21,'Tree cover')
   else assert.ok(row.size>8&&row.size<12,'Span width')
 }
 for(const frame of frames){
   if(opts.length&&!opts.includes(frame[0]))continue
   const result=await page.evaluate(([frame,save])=>{
     frameVisit(frame)
     draw(0,true)
     const name=frame[0],sun=optics.citySun,gl=renderer.getContext(),render=renderer.render
     const m=scene.getObjectByName('中枢区 · 5'),bridge=scene.getObjectByName('青穹环线 · 无砟轨道 · 0')
     const banks=[m.userData.leafShadows.geometry],old=m.children.find(k=>k.name==='中枢 · 街面细节')
     const pixels={},images={}
     let updates=0
     try{
       const cases=['off','on']
       if(save)cases.push('box')
       if(name==='tram'||name==='bridge')cases.push('noguide')
       for(const state of cases){
         renderer.render=function(stage,sensor){
           if(sensor.isOrthographicCamera&&sensor.far===1231){
             updates++
             const span=stage.children.find(c=>c.geometry===bridge.geometry)
             const canopies=stage.children.filter(c=>banks.includes(c.geometry))
             if(canopies.length!==banks.length||stage.children.some(c=>c.geometry===old.geometry))throw Error('Duplicated leaf shade')
             for(const c of canopies){
               if(c.material.map!==m.material.map||c.material.alphaTest<.1)throw Error('Opaque leaf cards')
               if(state==='box'||state==='off')c.visible=false
             }
             if(state==='noguide')span.visible=false
             if(state==='box'&&old.visible){
               const box=new T.Mesh(old.geometry,span.material)
               box.matrixWorld=old.matrixWorld
               box.matrixAutoUpdate=box.matrixWorldAutoUpdate=box.frustumCulled=false
               stage.add(box)
               try{return render.apply(this,arguments)}finally{stage.remove(box)}
             }
           }
           return render.apply(this,arguments)
         }
         sun.update({light:sky.direction(9.8),night:0},1,0,false)
         if(save)optics.photo.capture(()=>draw(0,true),3,false)
         else draw(0,true)
         const data=pixels[state]=new Uint8Array(canvas.width*canvas.height*4)
         gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,data)
         if(save)images[state]=canvas.toDataURL('image/jpeg',.976).split(',')[1]
       }
     }finally{renderer.render=render}
     function delta(a,b){
       let darker=0,lighter=0,peak=0
       for(let i=1;i<b.length;i+=4){
         const d=a[i]-b[i]
         if(d>6)darker++
         if(d< -6)lighter++
         if(d>peak)peak=d
       }
       return {darker,lighter,peak}
     }
     return {name,images,updates,influence:sun.uniforms.sunInfluence.value,
       leaves:delta(pixels.off,pixels.on),guide:pixels.noguide&&delta(pixels.noguide,pixels.on),
       prior:pixels.box&&delta(pixels.box,pixels.on),error:gl.getError()}
   },[frame,!!gallery])
   for(const [tag,jpg] of Object.entries(result.images))fs.writeFileSync(path.join(dir,result.name+'-'+tag+'.jpg'),Buffer.from(jpg,'base64'))
   delete result.images
   console.log('Frame',JSON.stringify(result))
   assert.equal(result.error,0)
   if(['tram','hall','am','rain'].includes(result.name))assert.ok(result.leaves.darker>122,result.name+' missing tree shade')
   if(result.name==='bridge')assert.ok(result.guide.darker>200,'Viaduct shade')
   if(result.name==='moon')assert.equal(result.leaves.darker,0)
 }
 assert.deepEqual(errors,[])
})
