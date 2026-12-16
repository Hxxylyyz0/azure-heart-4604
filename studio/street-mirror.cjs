// Run from the project root: node studio/street-mirror.cjs 海上都市.html
// No captures are written by default. "prints" keeps pairs of review JPEGs.
// "bench" repeats a fenced A/B run, including the normal animated view.
// "geometry" instead of the HTML runs only the Node projection test.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),read=f=>fs.readFileSync(f,'utf8')
const dir=__dirname,review=path.join(dir,'review')
const guard='  if(!cropMirror())return'
const args=process.argv.slice(3),bench=args.includes('bench'),shots=args.includes('prints')
async function main(){
 if(process.argv[2]==='geometry')return geometry()
 // Prepare a local test-only switch for the original full-frame mirror. The
 // actual release is never edited. Both passes share one device and one state.
 fs.mkdirSync(review,{recursive:true})
 const page=read(process.argv[2]||'海上都市.html')
 assert.equal(page.split(guard).length,2,'The loaded build does not match the street-mirror test')
 const sample=path.join(review,'street-mirror-'+process.pid+'-'+Date.now()+'.html')
 const full='  if(globalThis.__fullStreet){map.scissorTest=false;map.viewport.set(0,0,map.width,map.height)}else if(!cropMirror())return'
 fs.writeFileSync(sample,page.replace(guard,full),{flag:'wx'})
 try{await require('./browser.cjs')(p=>compare(p,sample))}
 finally{fs.unlinkSync(sample)}
}
async function compare(p,sample){
  const faults=[]
  p.on('pageerror',e=>faults.push(e.message))
  p.on('console',m=>{if(m.type()==='error')faults.push(m.text().slice(0,380))})
  p.on('request',q=>{if(/^https?:/.test(q.url()))faults.push(q.url())})
  await p.context().setOffline(true)
  await p.setViewportSize({width:1440,height:810})
  await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
  await p.goto(pathToFileURL(sample).href)
  const initialQuality=await p.evaluate(async()=>{
    await stockReady
    await Promise.all(scene.userData.envSkies.map(q=>q.image?.decode?.()))
    const initial=quality
    body.classList.add('clean');quality=1;resize();cycleTime=false;paused=true
    const monitor=window.__checkMirror={calls:0,texels:0,total:0,target:null,rect:null,failed:0}
    const real=renderer.render.bind(renderer),original=lightStreet.reflect
    let activate=false
    lightStreet.reflect=(...args)=>{activate=true;try{return original(...args)}finally{activate=false}}
    renderer.render=(sc,view)=>{
      if(activate){
        const map=renderer.getRenderTarget()
        monitor.target=map
        const {width:w,height:h}=map
        const area=map.scissorTest?map.scissor.toArray():[0,0,w,h]
        monitor.rect=area;monitor.calls++
        if(window.__gpuCheck){
          const gl=renderer.getContext()
          const flag=gl.isEnabled(gl.SCISSOR_TEST)
          const viewport=gl.getParameter(gl.SCISSOR_BOX)
          if(flag!==map.scissorTest||flag&&area.some((v,k)=>v!==viewport[k]))monitor.failed++
        }
        monitor.total+=w*h;monitor.texels+=area[2]*area[3]
      }
      const result=real(sc,view)
      if(activate){
        monitor.draws=renderer.info.render.calls
        monitor.triangles=renderer.info.render.triangles
      }
      return result
    }
    return initial
  })
  let tested=0,cut=0,mae=0,max=0,changed=0,pixels=0,mirror=0,touched=0,controlDrift=0
  for(const [width,height] of [[1440,810],[390,844]]){
   await p.setViewportSize({width,height})
   await p.evaluate(()=>{resize()})
   const list=[]
   for(let i=0;i<3;i++)for(const [h,w,time] of [[12.1,0,3.4],[18.2,1,12.36],[21.59,2,46.22],[17.84,2,168.59]]){
     list.push([i,h,w,time,h===17.84])
   }
   list.push([-1,19.97,2,13.41,false,[20.268,8.266,7.783],[2.37,4.34,8.42],51])
   list.push([-2,20.18,2,45.21,false,[7.68,6.48,8.1],[.27,6.28,7.1],37])
   list.push([-3,16.24,2,11.25,false,[12.56,-5.32,7.77],[16.45,-17.2,8.1],41])
   list.push([-4,17.27,2,12.18,false,[-68.59,15.3,31.8],[23.3,1.1,15.34],33])
   for(const entry of list){
    const result=await p.evaluate(([entry,save])=>{
      const [k,h,w,time,lens,eye,aim,fov]=entry
      cycleTime=false;paused=true;t=time;s=-134;hour=h;weather.set(w,true)
      changeMode(3,true)
      if(k>=0)seeLightStreet(k)
      else{overlook(lightStreet.point(...eye),lightStreet.point(...aim),1,true);fieldLens=fov}
      const gl=renderer.getContext(),M=window.__checkMirror
      const snap=()=>lens?optics.photo.capture(()=>draw(0,true),4,true):draw(0,true)
      const read=()=>{
        const frame=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
        gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,frame)
        return frame
      }
      const clear=()=>{M.target=null;M.calls=M.total=M.texels=0;M.rect=null}
      window.__gpuCheck=true
      window.__fullStreet=true
      draw(0,true);draw(0,true);if(lens)snap();clear()
      snap()
      const full=read(),map=M.target
      let lo=765,hi=0
      for(let i=0;i<full.length;i+=232){
        const light=full[i]+full[i+1]+full[i+2]
        lo=Math.min(lo,light);hi=Math.max(hi,light)
      }
      if(hi-lo<18)throw Error('Empty comparison frame')
      const before=M.total
      let raw=save?canvas.toDataURL('image/jpeg',.966).split(',')[1]:null
      // Fill every stale texel purple. Missing a margin will now show up
      // in the actual final image instead of reusing the previous full frame.
      if(map){
        const original=renderer.getRenderTarget(),old=renderer.getClearColor(new T.Color())
        const alpha=renderer.getClearAlpha()
        renderer.setRenderTarget(map);renderer.setClearColor(0xff00f9,1);renderer.clear()
        renderer.setRenderTarget(original);renderer.setClearColor(old,alpha)
      }
      clear();window.__fullStreet=false;snap()
      const trimmed=read()
      let err=0,n=0,max=0
      for(let i=0;i<full.length;i++){
        const d=Math.abs(full[i]-trimmed[i]);if(d){n++;max=Math.max(max,d);err+=d}
      }
      const calls=M.calls,touched=M.texels,rect=M.rect
      const photo=save?canvas.toDataURL('image/jpeg',.966).split(',')[1]:null
      let checkFrame=null
      if(n){
        window.__fullStreet=true;snap();const again=read()
        let drift=0,diff=0
        for(let i=0;i<again.length;i++){if(full[i]!==again[i])drift++;if(trimmed[i]!==again[i])diff++}
        checkFrame={drift,diff}
        // Some GPUs have one-bit jitter between successive renders of
        // one variant. Require three consecutive equal frames across
        // variants, and log any transient separately.
        if(max===1&&n<=4&&(drift===n&&!diff||!drift&&diff===n)){
          if(save)raw=canvas.toDataURL('image/jpeg',.966).split(',')[1]
          window.__fullStreet=false;snap();const confirm=read()
          if(confirm.every((v,i)=>again[i]===v)){
            window.__fullStreet=true;snap();const last=read()
            if(last.every((v,i)=>again[i]===v))checkFrame.stable=n
          }
        }
      }
      if(gl.isEnabled(gl.SCISSOR_TEST))M.failed++
      return {n,max,bytes:full.length,avg:err/full.length,err:gl.getError(),check:M.failed,calls,checkFrame,
        mirror:before,touched,rect,raw,photo}
    },[entry,shots&&entry[2]===2&&!entry[4]])
    const {photo,raw,...resultInfo}=result
    assert.equal(result.err,0)
    assert.equal(result.bytes,width*height*4,'Native pixel density')
    assert.equal(result.check,0,'scissor state leaked or not applied')
    assert.deepEqual(faults,[])
    if(entry[0]>=0){assert.ok(result.mirror>0);assert.equal(result.calls,1);assert.ok(result.touched>0)}
    if(photo){
      const prefix=path.join(review,'street-mirror-'+width+'-'+entry[0])
      fs.writeFileSync(prefix+'.jpg',Buffer.from(photo,'base64'))
      fs.writeFileSync(prefix+'-full.jpg',Buffer.from(raw,'base64'))
    }
    if(result.checkFrame?.stable)controlDrift+=result.checkFrame.stable
    if(result.checkFrame||bench)console.log(width,entry.slice(0,5),JSON.stringify(resultInfo))
    // Preserve raw counts, including isolated one-level rounding in RGBA8.
    assert.ok(result.max<=1&&result.n<=4,'Mirror difference exceeds the per-frame limit')
    if(result.max)changed+=result.n
    mae=Math.max(mae,result.avg);max=Math.max(max,result.max)
    if(result.touched<result.mirror)cut++
    pixels+=result.bytes/4;mirror+=result.mirror;touched+=result.touched
    tested++
   }
  }
  console.log(JSON.stringify({tested,cut,max,mae,changed,pixels,mirror,touched,controlDrift}))
  assert.ok(cut>=tested-4)
  if(bench)await timing(p,initialQuality)
  assert.deepEqual(faults,[])
}
async function timing(p,initialQuality){
 await p.setViewportSize({width:1440,height:810})
 const size=await p.evaluate(q=>{
   quality=q;resize();cycleTime=false;paused=false;window.__gpuCheck=false
   return [canvas.width,canvas.height]
 },initialQuality)
 console.log(JSON.stringify({initialQuality,size}))
 for(let k=0;k<3;k++){
   const result=await p.evaluate(k=>{
     const gl=renderer.getContext(),pixel=new Uint8Array(4),M=window.__checkMirror
     const fence=()=>gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
     const out={}
     const series=[true,false,false,true,false,true,true,false]
     changeMode(3,true);seeLightStreet(k);hour=18.068;weather.set(2,true);s=-134;t=23.215
     const step=()=>{frame++;service(.04);t+=.04;draw(.04,false)}
     for(let n=0;n<7;n++)step()
     fence()
     // Compare identical motion sequences through all eight jitter offsets.
     // A still exposure first clears the temporal history on each take.
     const take=full=>{
       window.__fullStreet=full;frame=108;s=-134;t=23.215
       draw(0,true)
       for(let j=0;j<9;j++)step()
       const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
       gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
       return pixels
     }
     const a=take(true),b=take(false)
     let changed=0,max=0
     for(let i=0;i<a.length;i++)if(a[i]!==b[i]){changed++;max=Math.max(max,Math.abs(a[i]-b[i]))}
     for(const type of ['mirror','trip']){
       const solo=type==='mirror',n=solo?17:11
       const group=out[type]=[[],[]]
       const own=scene.matrixWorldAutoUpdate
       try{
         if(solo){scene.updateMatrixWorld();scene.matrixWorldAutoUpdate=false}
         const expose=solo?()=>lightStreet.reflect(renderer,cam,ocean):step
         for(const raw of series){
            // Repeat the same segment, including its ocean refresh cadence.
            window.__fullStreet=raw;frame=108;s=-134;t=23.215
            expose();expose();fence()
            M.calls=M.total=M.texels=0
            const start=performance.now()
            for(let j=0;j<n;j++)expose()
            fence()
            const ms=(performance.now()-start)/n
            group[raw?0:1].push([+ms.toFixed(3),+(M.texels/M.total).toFixed(4),M.draws,M.triangles])
         }
       }finally{scene.matrixWorldAutoUpdate=own}
     }
     window.__fullStreet=false
     return {out,error:gl.getError(),motion:{changed,max,bytes:a.length}}
   },k)
   assert.equal(result.error,0)
   console.log(JSON.stringify({view:k,motion:result.motion}))
   assert.ok(result.motion.max<=1&&result.motion.changed<=4,'Animated mirror changed')
   for(const [type,groups] of Object.entries(result.out)){
     const mid=values=>{
       const order=values.map(x=>x[0]).sort((a,b)=>a-b)
       return +((order[1]+order[2])/2).toFixed(3)
     }
     const [full,crop]=groups.map(mid)
     console.log(JSON.stringify({view:k,type,full,crop,area:groups[1][0][1],draws:groups.map(g=>g[0].slice(2)),samples:groups.map(g=>g.map(x=>x[0]))}))
   }
 }
}
// The same bound is tested against fragment coordinates from the actual
// indexed water film. No browser or rendering context is used here.
function geometry(){
 const T=require('./three.min.js'),scene=new T.Scene()
 const source=read(path.join(dir,'koi.js'))
 const world=read(path.join(dir,'world.js')).split('function skyWorld')[0]
 scene.userData.weather={rain:{value:1},wet:{value:1}}
 const street=Function('T','THREE','scene',world+'\n'+source+'\nreturn makeLightStreet(T,scene)')(T,T,scene)
 const original=path.join(review,'koi.orig.js')
 if(fs.existsSync(original)){
   const strip=s=>s.replace(/\r/g,'').trim()
   const before=source.substring(0,source.indexOf(' // Only the projected rain film'))
   const after=strip(source.substring(source.indexOf(' function reflect(renderer,cam,ocean){')))
     .replace(guard+'\n','').replace('    if(!renderer.shadowMap.needsUpdate)cullMirror()\n','')
     .replace('    for(const m of hidden)m.visible=true\n    hidden.length=0\n','')
   assert.equal(strip(before+' '+after),strip(read(original)),'Unexpected changes outside the clipping pass')
 }
 const pool=street.root.children.find(m=>m.material?.uniforms?.refView)
 const P=pool.geometry.attributes.position.array,I=pool.geometry.index.array
 const camera=new T.PerspectiveCamera(56,16/9,.16,10500)
 const ocean={mesh:{visible:true}},base={name:'previous'}
 let map=null,draw=false
 const renderer={shadowMap:{autoUpdate:true},getDrawingBufferSize(v){v.set(1411,Math.round(1411/camera.aspect))},
   getRenderTarget(){return base},setRenderTarget(m){if(m!==base)map=m},
   render(s,c){draw=true;assert.notEqual(camera,c)}}
 let frames=0,samples=0,empty=0,whole=0,minimum=1
 const report=[]
 const inspect=(pos,aim,fov,aspect,time,rain,verify)=>{
   frames++;map=null;draw=false
   camera.position.copy(pos);camera.fov=fov;camera.aspect=aspect;camera.lookAt(aim)
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   scene.userData.weather.rain.value=rain
   street.update(time,camera);scene.updateMatrixWorld()
   street.reflect(renderer,camera,ocean)
   assert.ok(ocean.mesh.visible&&pool.visible&&renderer.shadowMap.autoUpdate)
   if(!draw){empty++;return 0}
   if(!map.scissorTest){whole++;return 1}
   const {width:w,height:h}=map
   const [x,y,a,b]=map.scissor.toArray()
   assert.ok(x>=0&&y>=0&&a>0&&b>0&&x+a<=w&&y+b<=h)
   if(verify){
     const m=pool.material.uniforms.refView.value.elements
     const uWidth=.0035+.00081+(rain>0?.035:0)
     const vWidth=.024+.00390+(rain>0?.035:0)
     for(let i=0;i<I.length;i+=3){
       // Use one vertex, edge and centroid of every one of the 1024 faces.
       for(let n=1;n<=3;n++){
         let u=0,v=0,r=0
         for(let f=0;f<n;f++){
           const off=I[i+f]*3,xx=P[off],yy=P[off+1],zz=P[off+2]
           u+=m[0]*xx+m[4]*yy+m[8]*zz+m[12]
           v+=m[1]*xx+m[5]*yy+m[9]*zz+m[13]
           r+=m[3]*xx+m[7]*yy+m[11]*zz+m[15]
         }
         r=Math.max(.001*n,r)
         u=.5+.5*u/r;v=.5+.5*v/r
         if(Math.abs(u-.5)>.503+uWidth||Math.abs(v-.5)>.503+vWidth)continue
         const ax=Math.max(0,(u-uWidth)*w-.5),ay=Math.max(0,(v-vWidth)*h-.5)
         const bx=Math.min(w,(u+uWidth)*w+.5),by=Math.min(h,(v+vWidth)*h+.5)
         assert.ok(ax>=x&&ay>=y&&bx<=x+a&&by<=y+b,'A possible bilinear lookup escaped the scissor')
         samples++
       }
     }
   }
   const area=a*b/(w*h);minimum=Math.min(minimum,area);return area
 }
 for(let i=0;i<3;i++)for(const aspect of [16/9,390/844])for(const rain of [0,1]){
  let sum=0,n=1800
  for(let j=0;j<n;j++){
    const t=j*.2
    const p=street.pose(i,t,Math.max(0,Math.min(1,(1.38-aspect)/.89)))
    sum+=inspect(p.eye,p.aim,Math.min(104,p.fov),aspect,t,rain,j%10===0)
  }
  report.push([i,+aspect.toFixed(3),rain,+(sum/n).toFixed(4)])
 }
 let state=21399
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)*2.3283064365386963e-10)
 for(let i=0;i<7500;i++){
   const p=street.point(rand()*160-80,rand()*77-38,6.368+48*rand()**3)
   const q=street.point(rand()*173-86,rand()*50-25,6.26+14*rand()**3)
   inspect(p,q,18+rand()*88,.34+rand()*2.4,113.5,rand()>.5?1:0,true)
 }
 // Rotated and nonuniformly scaled targets across the street. All points
 // inside the original camera's sample rectangle must retain their owner.
 const cube=new T.BoxGeometry(),mat=new T.MeshBasicMaterial(),targets=[]
 cube.computeBoundingSphere()
 for(let j=0;j<120;j++){
   const m=new T.Mesh(cube,mat)
   m.position.copy(street.point((j%20-10)*6,(Math.floor(j/20)-2.5)*4,6.6+15*rand()**2))
   m.scale.set(1+rand(),.3+9*rand(),1+rand()*2);m.rotation.y=rand()*5
   scene.add(m);targets.push(m)
 }
 let hits=0,omitted=0
 const point=new T.Vector4(),vp=new T.Matrix4(),faces=cube.attributes.position
 renderer.render=(s,c)=>{
   draw=true
   const {x,y,z:w,w:h}=map.scissor
   vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
   for(const m of targets){
     if(!m.visible)omitted++
     for(let j=0;j<faces.count;j++){
       point.set(faces.getX(j),faces.getY(j),faces.getZ(j),1).applyMatrix4(m.matrixWorld).applyMatrix4(vp)
       if(point.w<=0||Math.abs(point.z)>point.w)continue
       const u=(point.x/point.w+1)*map.width/2,v=(point.y/point.w+1)*map.height/2
       if(u>=x&&u<=x+w&&v>=y&&v<=y+h){assert.ok(m.visible);hits++}
     }
   }
 }
 for(let j=0;j<90;j++){
   const p=street.pose(j%3,j*4,0)
   inspect(p.eye,p.aim,p.fov,16/9,j*4,j%2,false)
   assert.ok(targets.every(m=>m.visible))
 }
 // A failed render must not affect the main view or a subsequent capture.
 renderer.render=()=>{assert.ok(targets.some(m=>!m.visible));throw Error('synthetic failure')}
 assert.throws(()=>street.reflect(renderer,camera,ocean),/synthetic failure/)
 assert.ok(targets.every(m=>m.visible)&&ocean.mesh.visible&&pool.visible&&renderer.shadowMap.autoUpdate)
 assert.ok(hits>0&&omitted>0)
 console.log('Mirror footprint',JSON.stringify({frames,samples,empty,whole,minimum,report,hits,omitted}))
 assert.ok(samples>1000000&&empty>0&&whole>0)
}
main().catch(e=>{console.error(e);process.exitCode=1})
