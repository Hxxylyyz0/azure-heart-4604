// A finite aperture for photographic stills. One simulation instant, sampled
// from a physical pupil, with every ray converging on the central subject.
// No post-blur across foreground silhouettes, windows or out-of-focus railings.
function photoBack(T,renderer,cam,pass,common,finish,draw,hdr){
 const available=renderer.capabilities.isWebGL2&&hdr
 const probe=new T.WebGLRenderTarget(3,3,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const pixels=new Uint8Array(36)
 const focusPoint={value:new T.Vector2(.5,.5)}
 const rangefinder=pass({focusPoint,depthField:common.depthField,clip:common.clip},`
  uniform sampler2D depthField;
  uniform vec2 clip,focusPoint;
  void main(){
    vec2 p=clamp((gl_FragCoord.xy-1.5)*.011+focusPoint,vec2(.0001),vec2(.9999));
    float z=texture2D(depthField,p).x;
    float depth=clip.x*clip.y/max(clip.x,clip.y-(clip.y-clip.x)*z);
    float q=clamp((log2(depth)+4.)/18.,0.,.999999)*255.;
    gl_FragColor=vec4(floor(q)/255.,fract(q),0.,1.);
  }`)
 const composite=new T.WebGLRenderTarget(1,1,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,
    depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const present=pass({exposure:{value:composite.texture}},`
    uniform sampler2D exposure;
    void main(){
      vec3 col=texture2D(exposure,uv0).rgb;
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`)
 const sampleWeight={value:1}
 const gather=new T.ShaderMaterial({
    uniforms:{...common,sampleWeight},vertexShader:finish.vertexShader,
    fragmentShader:'uniform float sampleWeight;\n'+finish.fragmentShader.replace(
      'gl_FragColor=vec4(max(c,vec3(.0)),1.);','gl_FragColor=vec4(max(c,vec3(.0)),sampleWeight);'),
    transparent:true,depthTest:false,depthWrite:false,toneMapped:false
 })
 function focus(){
   draw(rangefinder,probe)
   renderer.readRenderTargetPixels(probe,0,0,3,3,pixels)
   const z=[]
   for(let i=0;i<36;i+=4)z.push(2**((pixels[i]+pixels[i+1]/255.)*18/255-4))
   const mid=z[4],median=z.sort((a,b)=>a-b)[4]
   return clamp(mid*.125+median*.875,.48,480)
 }
 let exposureStep=null
 const camera={samples:0,aperture:false,last:null,capture,expose,shutter,refine,releasePrint:()=>composite.setSize(1,1)}
 function capture(drawFrame,count=4,aperture=false,focusAt=null){
   const prev=camera.samples,old=camera.aperture,before=focusPoint.value.clone()
   try{
     camera.samples=available?Math.min(32,Math.max(0,Math.floor(count))):0
     camera.aperture=aperture
     focusPoint.value.set(focusAt?.[0]??.5,focusAt?.[1]??.5)
     drawFrame()
   }finally{camera.samples=prev;camera.aperture=old;focusPoint.value.copy(before)}
 }
 // A timed exposure uses the same linear-light buffer as a single photo.
 // The calling camera operator moves *the entire scene* between samples.
 // Reset at each frame. No blending or optical flow across cuts.
 function shutter(drawAt,count=7){
   if(!available)throw Error('Motion capture requires a half-float render target.')
   if(exposureStep!==null||camera.samples)throw Error('Exposure already in progress.')
   if(!Number.isInteger(count)||count<3||!(count&1)||count>31)throw RangeError('Expected an odd sample count in 3..31.')
   const prev=camera.aperture
   try{
     camera.samples=count;camera.aperture=false
     for(let i=0;i<count;i++){
       exposureStep={index:i,recorded:false}
       drawAt((i-(count-1)*.5)/count,i)
       if(!exposureStep.recorded)throw Error('Missing frame at shutter sample '+i)
     }
   }finally{
     exposureStep=null;camera.samples=0;camera.aperture=prev
   }
 }
 // Accumulate one ray per refresh when time is stopped. The first tap
 // clears the old image; changing the view restarts with that tap.
 function refine(drawFrame,index,count){
    const prev=camera.samples,old=camera.aperture
    try{
      camera.samples=count;camera.aperture=false
      exposureStep={index,recorded:false,preview:true}
      drawFrame()
      return exposureStep.recorded
    }finally{
      exposureStep=null;camera.samples=prev;camera.aperture=old
    }
 }
 function expose(renderFrame,destination,w,h){
   const n=camera.samples
   const position=cam.position.clone(),lens=cam.projectionMatrix.clone(),p=lens.elements
   const projection=cam.projectionMatrix.elements
   const dx=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0)
   const dy=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,1)
   const oldAuto=renderer.autoClear,oldShadow=renderer.shadowMap.autoUpdate
   let distance=Infinity
   const fstop=camera.aperture?1.8:Infinity
   const radius=Math.min(.019,cam.getFocalLength()*.0005/fstop)
   composite.setSize(w,h)
   try{
     const first=exposureStep?.index??0,end=exposureStep?first+1:n
     if(exposureStep?.recorded)throw Error('Duplicate exposure')
     for(let i=first;i<end;i++){
       // R2 sequence for subpixel integration, Fermat spiral for the lens.
       const phi=i*2.39996322973,r=radius*Math.sqrt(i/Math.max(1,n-1))
       const u=Math.cos(phi)*r,v=Math.sin(phi)*r
       const j=exposureStep&&!exposureStep.preview?i-(n-1)*.5:i
       const jx=((16.5+.75487766624669*j)%1)-.5,jy=((16.5+.56984029099805*j)%1)-.5
       projection[8]=p[8]-u*p[0]/distance+2*jx/w
       projection[9]=p[9]-v*p[5]/distance+2*jy/h
       cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
       cam.position.copy(position).addScaledVector(dx,u).addScaledVector(dy,v)
       cam.updateMatrixWorld(true);common.eyeCoord.value.copy(cam.position)
       renderFrame()
       if(!i&&!exposureStep){
         if(camera.aperture)distance=focus()
         renderer.shadowMap.autoUpdate=false
       }
       sampleWeight.value=1/(i+1)
       renderer.autoClear=i===0
       draw(gather,composite)
       renderer.autoClear=oldAuto
     }
     if(exposureStep)exposureStep.recorded=true
     if(end<n&&!exposureStep?.preview)return
     draw(present,destination)
     if(exposureStep?.preview)return
     camera.last={samples:n,width:w,height:h,fstop,distance,point:focusPoint.value.toArray()}
   }finally{
     renderer.autoClear=oldAuto;renderer.shadowMap.autoUpdate=oldShadow
     cam.position.copy(position);cam.projectionMatrix.copy(lens)
     cam.projectionMatrixInverse.copy(lens).invert();cam.updateMatrixWorld(true)
     common.eyeCoord.value.copy(position)
   }
 }
 return camera
}
