// A compact HDR pipeline. Lighting remains linear up to the final display
// transform. Light scatter and anamorphic streaks are evaluated at reduced
// resolution. Screen-space contact shading is derived from the eye depth,
// avoiding a second set of draw calls for normals.
function makeOptics(T,renderer,scene,cam,weather,tidalField){
 const hdr=renderer.capabilities.isWebGL2&&renderer.extensions.has('EXT_color_buffer_float')
 const dimensions=new T.Vector2(),night={value:0},warm={value:0},clock={value:0}
 const texel={value:new T.Vector2()},clip={value:new T.Vector2()},wet={value:0},nearLens={value:0}
 const main=new T.WebGLRenderTarget(4,4,{
  type:hdr?T.HalfFloatType:T.UnsignedByteType,
  colorSpace:hdr?T.LinearSRGBColorSpace:T.SRGBColorSpace,
  depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)
 })
 const fullSamples=renderer.capabilities.isWebGL2?Math.min(4,renderer.capabilities.maxSamples):0
 main.samples=fullSamples
 const level=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:hdr?T.HalfFloatType:T.UnsignedByteType})
 const seed=level(),middle=level(),far=level(),wide=level()
 const vertexShader=`varying vec2 uv0;
 void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const tri=new T.BufferGeometry()
 tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const screen=new T.Mesh(tri)
 screen.frustumCulled=false
 const stage=new T.Scene();stage.add(screen)
 const pass=(uniforms,fragmentShader)=>new T.ShaderMaterial({
   uniforms,vertexShader,fragmentShader:'varying vec2 uv0;\n'+fragmentShader,
   depthTest:false,depthWrite:false,toneMapped:false
 })
 const source={value:main.texture}
 const glow=pass({source,texel,night,warm},`
  uniform sampler2D source;
  uniform vec2 texel;
  uniform float night,warm;
  vec3 catchLight(vec2 p){
   vec3 c=max(texture2D(source,p).rgb,vec3(.0));
   float peak=max(max(c.r,c.g),c.b);
   float sat=peak-min(min(c.r,c.g),c.b);
   float neon=smoothstep(.17,.8,sat);
   float threshold=.811-.327*night-.148*warm-.132*neon;
   float weight=smoothstep(threshold-.13,threshold+.26,peak);
   return min(c,vec3(4.6))*weight*(.62+.77*neon);
  }
  void main(){
    vec2 s=texel*.92;
    vec3 spot=catchLight(uv0+s)+catchLight(uv0-s)+catchLight(uv0+s*vec2(1.,-1.))+catchLight(uv0+s*vec2(-1.,1.));
    gl_FragColor=vec4(spot*.25,1.);
  }`)
 const shrink=pass({u:{value:null},pixel:{value:new T.Vector2()}},`
 uniform sampler2D u;
 uniform vec2 pixel;
 void main(){
   vec2 d=pixel;
   vec3 b=texture2D(u,uv0).rgb*4.;
   b+=texture2D(u,uv0+d).rgb+texture2D(u,uv0-d).rgb;
   b+=texture2D(u,uv0+vec2(d.x,-d.y)).rgb+texture2D(u,uv0+vec2(-d.x,d.y)).rgb;
   gl_FragColor=vec4(b*.125,1.);
 }`)
 const spread=pass({ch:{value:seed.texture},mid:{value:middle.texture},farMap:{value:far.texture},pixel:{value:new T.Vector2()},night,warm},`
  uniform sampler2D ch,mid,farMap;
  uniform vec2 pixel;
  uniform float night,warm;
  vec3 blend4(sampler2D tex,vec2 s){
   return (texture2D(tex,uv0+s*vec2(.352,1.)).rgb+texture2D(tex,uv0-s*vec2(.352,1.)).rgb+
     texture2D(tex,uv0+s*vec2(-1.,.352)).rgb+texture2D(tex,uv0-s*vec2(-1.,.352)).rgb)*.25;
  }
  void main(){
   vec3 small=blend4(ch,pixel*.92);
   vec3 halo=blend4(mid,pixel*2.36)+blend4(farMap,pixel*5.8);
   vec3 flare=vec3(0.);
   for(int i=0;i<4;i++){
    float offset=(.87+float(i)*float(i)*.94);
    vec2 shift=vec2(offset*pixel.x,0.);
    vec3 led=texture2D(ch,uv0+shift).rgb+texture2D(ch,uv0-shift).rgb;
    flare+=led/(1.5+offset);
   }
   vec3 streak=flare*vec3(.087,.11,.156)*(.315+.32*warm+.45*night);
   gl_FragColor=vec4(.57*small+.215*halo+streak,1.);
  }`)
 const citySun=districtSun(T,renderer,scene,cam)
 const leafSun=canopyProjection(T,renderer,scene)
 const common={...leafSun.uniforms,...citySun.uniforms,source,texel,night,warm,clock,clip,wet,nearLens,
    depthField:{value:main.depthTexture},bloom:{value:wide.texture},seed:{value:seed.texture},
    cloudsheet:{value:scene.userData.envSkies[0]},causticField:{value:tidalField},
    diving:{value:0},basis:{value:new T.Matrix3()},keyLight:{value:new T.Vector3()},eyeCoord:{value:new T.Vector3()},halfView:{value:new T.Vector2()},projectionScale:{value:1},high:{value:0},inside:{value:0},aa:{value:1}}
 const shade=coastalOcclusion(T,pass,common,hdr)
 const stable=temporalLens(T,scene,cam,pass,main,common,hdr)
 const finish=pass(common,`
 uniform sampler2D source,depthField,bloom,seed,cloudsheet,causticField;
 uniform sampler2D crownField;
 uniform mat4 crownClip;
 uniform vec3 crownFacing;
 uniform float crownStrength;
 uniform float night,warm,clock,wet,nearLens,projectionScale,high,inside,aa;
 uniform vec2 clip,texel,halfView;
 uniform mat3 basis;
 uniform vec3 keyLight,eyeCoord;
 uniform float diving;
 float crownOcclusion(vec3 pos, float range){
   if(crownStrength<=.0001)return 0.;
   vec3 p=(crownClip*vec4(pos,1.)).xyz*.5+.5;
   if(max(abs(p.x-.5),abs(p.y-.5))>.497||p.z<.05)return 0.;
   // R is filtered foliage coverage. G holds the leading depth times R.
   // Divide only after filtering to keep clear sky out of the height.
   vec2 leading=textureLod(crownField,p.xy,2.21).rg;
   float distanceToLeaf=1040.*(p.z-1.+leading.g/max(.001,leading.r));
   if(distanceToLeaf<0.)return 0.;
   float spread=1.1+.00872*distanceToLeaf+.00053*range;
   float mip=clamp(log2(spread*1.85),.53,4.82);
   // The map is cached at sub-degree intervals. Shear the receiver by the
   // residual solar angle to keep the shadow travelling continuously.
   vec3 correction=(keyLight-crownFacing)*distanceToLeaf;
   float shake=.284*smoothstep(87.,258.,distanceToLeaf);
   correction.xz+=shake*vec2(sin(.046*pos.x+.024*pos.z+clock*1.19),cos(.049*pos.z+1.33*clock));
   vec2 at=p.xy+.5*(crownClip*vec4(correction,0.)).xy;
   vec2 canopy=textureLod(crownField,at,mip).rg;
   float dt=1040.*(p.z-1.+canopy.g/max(.001,canopy.r));
   float shade=canopy.r*smoothstep(5.,43.,dt)*(1.-smoothstep(722.,1054.,dt));
   return shade*crownStrength*(1.-smoothstep(174.,311.,pos.y));
 }

 uniform highp sampler2DShadow sunField;
 uniform mat4 sunClip;
 uniform vec2 sunPixel;
 uniform float sunInfluence;
 float groundShadow(vec2 center,float z){
    if(sunInfluence<.001||z>790.)return 0.;
    vec3 proj=(sunClip*vec4(vec3(center*halfView,-1.)*z,1.)).xyz;
    float edge=max(abs(proj.x),abs(proj.y));
    if(edge>=.99||abs(proj.z)>.99)return 0.;
    vec3 p=proj*.5+.5;
    float nearEnd=p.z-.62*sunPixel.y-(z*.00000033);
    vec2 stepSize=vec2(sunPixel.x);
    float light=.25*(texture(sunField,vec3(p.xy+stepSize*vec2(.73,.39),nearEnd))+
       texture(sunField,vec3(p.xy+stepSize*vec2(-.39,.73),nearEnd))+
       texture(sunField,vec3(p.xy+stepSize*vec2(-.73,-.39),nearEnd))+
       texture(sunField,vec3(p.xy+stepSize*vec2(.39,-.73),nearEnd)));
    return (1.-light)*(1.-smoothstep(.67,.99,edge))*sunInfluence*(1.-smoothstep(330.,790.,z));
 }
 float luma(vec3 v){return dot(v,vec3(.263,.65,.087));}
 float eyeZ(vec2 p){
   float d=texture2D(depthField,p).x;
   return (clip.x*clip.y)/(clip.y-d*(clip.y-clip.x));
 }
 ${shade.filter}
 vec3 edgeSoft(vec3 c){
   vec2 offset=texel*.74;
   vec3 e=texture2D(source,uv0+vec2(offset.x,0.)).rgb;
   vec3 w=texture2D(source,uv0-vec2(offset.x,0.)).rgb;
   vec3 n=texture2D(source,uv0+vec2(0.,offset.y)).rgb;
   vec3 s=texture2D(source,uv0-vec2(0.,offset.y)).rgb;
   vec3 avg=(e+w+n+s)*.25;
   vec2 gr=vec2(luma(n-s),luma(e-w));
   float strength=max(abs(gr.x),abs(gr.y));
   vec2 dir=gr/max(.025,strength);
   vec3 border=.5*(texture2D(source,uv0+dir*offset*.58).rgb+texture2D(source,uv0-dir*offset*.58).rgb);
   float jag=smoothstep(.04,.42,strength);
   float line=smoothstep(.05,.46,abs(luma(c-avg)));
   c=mix(c,border,aa*.59*jag);
   return mix(c,avg,.16*aa*line);
 }
 float grain(vec2 p){
   return fract(52.982*.999*fract(dot(p,vec2(.06711056,.00583715))));
 }
 void main(){
   vec3 c=max(texture2D(source,uv0).rgb,vec3(.0));
   if(aa>.02)c=edgeSoft(c);
   vec2 center=uv0*2.-1.;
   float r2=dot(center,center);
   float z=eyeZ(uv0);
   vec3 worldRay=basis*vec3(center*halfView,-1.);
   if(diving>.5){
     // The local water volume handles directional scattering.
     float len=min(25.,z*sqrt(1.+dot(center*halfView,center*halfView)));
     // Optical depth is bounded by the visible surface. This extra segment of
     // the light column crosses the fish as well as the negative space.
     vec3 viewR=normalize(worldRay);
     vec3 sunIn=-refract(-normalize(keyLight),vec3(0.,1.,0.),.747);
     float reach=clamp((eyeCoord.y+viewR.y*len*.7)*-.23,.0,1.);
     vec3 scattering=mix(vec3(.006,.162,.201),vec3(.004,.022,.052),night);
     scattering=mix(scattering,scattering*vec3(.56,.42,.61),reach*.83);
     float depth=1.-smoothstep(.85*clip.y,.993*clip.y,z);
     vec3 absorb=exp(-vec3(.157,.061,.045)*max(.0,len-.79));
     vec3 reef=c*vec3(1.18,1.187,1.204)*absorb+scattering*(1.-absorb);
     c=mix(c,reef,depth);
     if(night<.97){
       vec2 slope=sunIn.xz/max(.21,sunIn.y);
       vec2 inlet=eyeCoord.xz-slope*eyeCoord.y;
       vec2 drift=viewR.xz-slope*viewR.y;
       float dist=min(13.4,min(len,-eyeCoord.y/max(.073,viewR.y)));
       float illumination=0.,phase=max(.0,dot(viewR,sunIn));
       mat2 turn=mat2(.8,.6,-.6,.8);
       for(int i=0;i<6;i++){
         float f=(float(i)+.33)/6.;
         vec2 spot=inlet+drift*f*f*dist;
         vec4 q=textureLod(causticField,(turn*spot-vec2(.37,.68)*clock)/29.31,1.5+1.41*f);
         illumination+=smoothstep(.442,.79,.58*q.a+.86*q.b)*(1.-f*.71);
       }
       c+=vec3(.027,.077,.08)*illumination*(.169+.32*phase)*smoothstep(.34,5.7,dist)*(1.-.94*night)*(1.-.78*wet);
     }
   }
   // The image plane and the shadow camera are driven from one sun vector.
   // Diffuse shadows keep a portion of the blue vault, unlike metal glints.
   float shadow=groundShadow(center,z);

   float mist=clamp(.94*wet+.08*warm,0.,1.);
   if(inside+diving<.5&&z<1860.){
     vec3 p=worldRay*z+eyeCoord;
     vec3 trunk=vec3(-870.,329.,2.)-p;
     float crownFade=1.-smoothstep(1130.,1860.,z);
     // Only the lower park and the oldest boughs see reduced skylight.
     // Keep the cool high-angle bounce even when a low sun clears the crown.
     float shelter=(1.-smoothstep(1700.,30470.,dot(trunk.xz,trunk.xz)))*
           smoothstep(180.,299.,trunk.y)*(.96-.8*night)*crownFade;
     c*=1.-vec3(.194,.148,.078)*shelter*(1.-smoothstep(.53,1.14,luma(c)));
     shadow=max(shadow,crownOcclusion(p,z)*crownFade);
   }
   // Lift a fragment towards the sun until the ray meets the drifting
   // cloud sheet above the tree. Mip filtering integrates the penumbra.
   if(diving+inside<.5&&night<.16&&warm<.98&&keyLight.y>.108&&z<4380.){
     vec3 p=eyeCoord+worldRay*z;
     float crossing=(984.-p.y)/max(.08,keyLight.y);
     vec3 hit=normalize(p+vec3(870.,0.,0.)+keyLight*crossing);
     float a=atan(hit.x+.000001,-hit.z),v=asin(clamp(hit.y,0.,.99999));
     float flow=.0027*clock+.011*sin(a*3.+v*9.+clock*.034)+.005*sin(7.*a+13.*v-clock*.045);
     float loft=(.005*sin(4.*a+v*13.-clock*.041)+.0025*sin(11.*a+v*7.+.087*clock))*sin(v*2.);
     vec2 skyCoord=vec2((a+flow)*.15915494+.219,clamp((v+loft)*.63661977,.001,.999));
     vec3 cloud=textureLod(cloudsheet,skyCoord,4.17).rgb;
     float cut=(1.-smoothstep(.036,.165,cloud.b-cloud.r))*(.83+.17*smoothstep(.381,.667,cloud.g));
     float lowSun=smoothstep(.12,.39,keyLight.y)*(1.-warm*.85);
     float cloudShade=cut*lowSun*(1.-.973*wet)*(1.-smoothstep(1600.,4040.,z));
     cloudShade*=smoothstep(2.,9.,z)*(1.-.79*shadow)*(1.-smoothstep(.52,1.58,luma(c)));
     c*=1.-vec3(.352,.292,.218)*cloudShade;
   }
   c=max(c,vec3(0.));
   float lightness=luma(c);
   float shade=shadow*(1.-smoothstep(.42,1.6,lightness));
   float contact=bayContact(z);
   c*=mix(vec3(.958,.967,.989),vec3(1.),contact)*contact;
   c*=1.-vec3(.666,.548,.413)*shade;
   // Aerial perspective changes with the view-to-sun angle. Leave the
   // sky itself unattenuated. The city haze becomes cooler in open shade.
   float angle=max(0.,dot(normalize(worldRay),keyLight));
   float forward=pow(angle,7.);
   float distanceFog=(1.-diving)*smoothstep(22.,630.,z)*(1.-smoothstep(1310.,3100.,z));
   vec3 aerial=mix(vec3(.234,.338,.431),vec3(.013,.028,.072),night);
   aerial=mix(aerial,vec3(.656,.40,.23),forward*(.18+.67*warm)*(1.-night));
   c=mix(c,aerial,distanceFog*(.038+.118*mist+.097*forward)*(1.-high)*(1.-inside));
   vec3 scatter=texture2D(bloom,uv0).rgb;
   vec3 core=texture2D(seed,uv0).rgb;
   vec3 back=scatter*(.087+.17*night+.081*warm+.154*wet);
   vec3 film=c;
   film+=back+core*(.029+.041*night);
   film*=mix(vec3(1.),vec3(1.061,1.038,1.018),nearLens);
   float v=luma(film);
   // Characteristic curve fitted to middle grey. Preserve saturated signage
   // while rolling off cloud highlights without a hard per-channel clamp.
   float toe=1.-smoothstep(.009,.164,v);
   vec3 neutral=mix(vec3(1.018,1.,.99),vec3(.971,1.,1.024),toe);
   film*=neutral;
   film*=mix(1.085,1.132,night)+.044*warm;
   film*=1.-min(.297,pow(r2,1.3)*(.085+.012*warm));
   float exposure=luma(film);
   float chroma=1.005+.049*night-.083*inside-.057*diving-.047*smoothstep(.732,2.48,exposure);
   film=max(vec3(.0),mix(vec3(exposure),film,chroma));
   vec3 hi=max(film-.32,vec3(.0));
   vec3 outColor=min(vec3(.32),film)+.744*hi/(hi+vec3(.721));
   outColor=pow(outColor,vec3(1.087,1.085,1.074));
   c=outColor+vec3(.00114,.00161,.0021)*toe;
   float dither=grain(gl_FragCoord.xy+floor(clock*23.)*.26)-.5;
   c+=dither*(.0012+.004*min(.8,v));
   gl_FragColor=vec4(max(c,vec3(.0)),1.);
   #include <colorspace_fragment>
 }`)
 function draw(mat,where){
   screen.material=mat
   renderer.setRenderTarget(where)
   renderer.render(stage,ortho)
 }
 function reduce(src,dst,radius){
   shrink.uniforms.u.value=src.texture
   shrink.uniforms.pixel.value.set(radius/src.width,radius/src.height)
   draw(shrink,dst)
 }
 const stats={calls:0,triangles:0}
 const photo=photoBack(T,renderer,cam,pass,common,finish,draw,hdr)
 function render(target,clockTime,quality,car=false){
   if(!renderer.capabilities.isWebGL2||!optics.enabled){renderer.render(target,cam);return}
   const below=target!==scene
   renderer.getDrawingBufferSize(dimensions)
   const w=dimensions.x,h=dimensions.y
   // If cadence drops, trade hardware samples for edge-aware reconstruction
   // before discarding pixels. Photos and paused high-resolution views opt back in.
   const samples=quality>.966?fullSamples:0
   if(main.samples!==samples){
     main.samples=samples
     if(main.width===w&&main.height===h)main.dispose()
   }
   if(main.width!==w||main.height!==h){
     main.setSize(w,h);texel.value.set(1/w,1/h)
     for(const [x,f] of [[seed,4],[wide,4],[middle,8],[far,16]])x.setSize(Math.max(1,Math.ceil(w/f)),Math.max(1,Math.ceil(h/f)))
     spread.uniforms.pixel.value.set(1/seed.width,1/seed.height)
   }
   const sky=scene.userData.skyCycle
   clock.value=clockTime;night.value=below?.42:sky.night;warm.value=below?.35:sky.warmth
   wet.value=below?0:weather.rain.value
   nearLens.value=car||below?1:0
   common.inside.value=below?1:0
   common.diving.value=cam.layers.isEnabled(7)?1:0
   common.halfView.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5])
   citySun.update(sky,quality,wet.value,below||common.diving.value||car)
   leafSun.update(sky,wet.value,below||common.diving.value,cam)
   common.basis.value.setFromMatrix4(cam.matrixWorld)
   common.eyeCoord.value.copy(cam.position);common.keyLight.value.copy(sky.light)
   common.high.value=clamp((cam.position.y-96)/450,0,1)
   common.projectionScale.value=.5*Math.abs(cam.projectionMatrix.elements[5])*h
   clip.value.set(cam.near,cam.far)
   const continuous=hdr&&stable.enabled&&scene.userData.temporalFrame&&!photo.samples
   common.aa.value=photo.samples?.048:main.samples?.23:continuous?.405:1.
   source.value=main.texture
   const old=renderer.getRenderTarget()
   try{
     const renderEye=()=>{
     renderer.setRenderTarget(main)
     renderer.render(target,cam)
     stats.calls=renderer.info.render.calls;stats.triangles=renderer.info.render.triangles
     }
     const renderFrame=()=>{
       if(continuous)stable.render(w,h,clockTime,renderEye,draw,source)
       else{stable.reset();renderEye()}
     shade.render(draw,w,h,quality,common.diving.value,below||car)
   draw(glow,seed);reduce(seed,middle,.92);reduce(middle,far,1.13)
     draw(spread,wide)
     }
     if(photo.samples>1)photo.expose(renderFrame,old,w,h)
     else{renderFrame();draw(finish,old)}
   }finally{renderer.setRenderTarget(old)}
 }
 function warmStart(){
   if(!renderer.capabilities.isWebGL2)return
   // Submit the independent programs in advance. The driver can schedule
   // compilation in parallel with the remaining image decodes.
   const rt=renderer.getRenderTarget()
   const trial=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:main.texture.type})
   const old=screen.material
   try{
     renderer.setRenderTarget(trial)
     renderer.compile(scene,cam)
     for(const mat of [glow,shrink,spread,stable.material]){
       screen.material=mat;renderer.compile(stage,ortho)
     }
     renderer.setRenderTarget(null)
     screen.material=finish;renderer.compile(stage,ortho)
   }finally{
     screen.material=old;renderer.setRenderTarget(rt);trial.dispose()
   }
 }
 const optics={enabled:true,render,photo,hdr,stats,citySun,leafSun,shade,stable,warm:warmStart}
 return optics
}

// Close-range cast shadows for the city. Use the same geometry and world
// transforms as the eye pass, sharing existing buffers and drawing no glass
// billboards or moving vehicles into the cached architectural silhouettes.
// Decoupled from the train's moving key light to keep the rail shadows sharp.
function districtSun(T,renderer,scene,cam){
 const stage=new T.Scene(),sun=new T.OrthographicCamera(-1,1,1,-1,1,1231)
 const depth=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false,polygonOffset:true,
   polygonOffsetFactor:1.86,polygonOffsetUnits:3})
 const area=2048,texture=new T.DepthTexture(area,area,T.UnsignedIntType)
 texture.compareFunction=T.LessEqualCompare
 texture.minFilter=texture.magFilter=T.LinearFilter
 const rt=new T.WebGLRenderTarget(area,area,{depthTexture:texture,format:T.RedFormat})
 rt.texture.generateMipmaps=false
 const models=[]
 stage.matrixWorldAutoUpdate=false
 scene.traverse(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh||mesh.isSkinnedMesh||mesh.material.transparent||!mesh.geometry?.attributes?.position)return
  const name=mesh.name
  const zone=mesh.material.userData?.coast
   if(mesh.userData.travels)return
   // The view may have split the canopy into a shell and a near detail
   // child. Both are covered by one alpha-tested draw on the solar camera.
   if(mesh.parent?.userData.leafShadows)return
   const foliage=mesh.userData.leafShadows
   const casts=zone==='pier'||zone==='island'||zone==='crag'||zone==='quay'||zone==='wood'||zone==='stone'||mesh.userData.sunCast
   if(!foliage&&!casts&&mesh.userData.tier===undefined&&!/^(中枢区 · [01236]$|中枢 · 街面细节|主桥拱肋 · |桥台 · |站前小径 · |岛上连廊 · )/.test(name))return
  const material=foliage?depth.clone():depth
  if(foliage){material.map=mesh.material.map;material.alphaTest=.472}
  const m=new T.Mesh(foliage?.geometry||mesh.geometry,material)
  m.matrixWorld=mesh.matrixWorld
  m.matrixAutoUpdate=m.matrixWorldAutoUpdate=false
  m.frustumCulled=mesh.frustumCulled
  stage.add(m);models.push([mesh,m])
 })
 const forward=new T.Vector3(),focus=new T.Vector3(),center=new T.Vector3()
 const facing=new T.Vector3(),lightView=new T.Matrix4()
 let lastSpan=0,refreshes=0
 const uniforms={sunField:{value:null},sunClip:{value:new T.Matrix4()},sunInfluence:{value:0},sunPixel:{value:new T.Vector2(1/area,0)}}
 const api={uniforms,enabled:true,get refreshes(){return refreshes},parts:models.length,update}
 function update(sky,quality,wet,inactive){
  const key=sky.light,h=cam.position.y
  uniforms.sunInfluence.value=0
  if(!uniforms.sunField.value){
   const previous=renderer.getRenderTarget()
   try{renderer.setRenderTarget(rt);renderer.clear();uniforms.sunField.value=texture}
   finally{renderer.setRenderTarget(previous)}
  }
  if(!api.enabled||inactive||sky.night>.36||h>356||key.y<.086||quality<.60)return
  cam.getWorldDirection(forward)
  // Aim at planted terraces nearby. At other heights keep the ordinary
  // ground intersection and the full extent of the city shadow field.
  const terrace=scene.userData.roofFocus?.(cam.position,forward)||0
  const ground=clamp((h-6)/Math.max(.073,-forward.y),38,227)
  const dist=ground-terrace*(ground-38)
  focus.copy(cam.position).addScaledVector(forward,dist)
  focus.y=clamp(focus.y,11,156+terrace*72)
  const radial=Math.hypot(focus.x+870,focus.z)
  if(radial>2360)return
  const height=h-terrace*Math.max(0,h-30)
  const span=Math.floor(clamp(90+.794*height+.19*dist,96,363)/36+.5)*36
  const sunChange=facing.distanceToSquared(key)
  const retry=lastSpan!==span||sunChange>.000023||center.distanceToSquared(focus)>span*span*.032
  if(retry){
   center.copy(focus);facing.copy(key);lastSpan=span;refreshes++
   sun.left=sun.bottom=-span;sun.right=sun.top=span
   sun.position.copy(center).addScaledVector(key,724)
   sun.lookAt(center);sun.updateMatrixWorld();sun.updateProjectionMatrix()
   lightView.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse)
   uniforms.sunPixel.value.y=span*2/(area*1230)
   for(const [orig,part] of models){
    const foliage=orig.userData.leafShadows
    if(foliage)foliage.update(lightView,orig.matrixWorld)
    part.geometry=foliage?.geometry||orig.geometry
    part.visible=orig.visible&&orig.parent.visible&&orig.parent.parent?.visible!==false
   }
   const previous=renderer.getRenderTarget()
   try{renderer.setRenderTarget(rt);renderer.render(stage,sun)}
   finally{renderer.setRenderTarget(previous)}
   uniforms.sunField.value=texture
  }
  uniforms.sunInfluence.value=clamp((key.y-.086)*4.45,0,1)*(1-.59*wet)*clamp((356-h)/120,0,1)
  uniforms.sunClip.value.multiplyMatrices(lightView,cam.matrixWorld)
 }
 return api
}

// A single orthographic image follows the true branching and leaf atlas of
// the Source Tree. Its scale and origin remain independent of camera travel.
// The source buffers and leaf UVs are shared with the main pass. This small
// projection only changes when the sun moves, never on camera motion.
function canopyProjection(T,renderer,scene){
 const tree=scene.children.find(m=>m.name==='源之大树 · 斯布林蒂')
 const leaves=tree?.children.find(m=>m.userData?.liveClusters>0)
 const facing=new T.Vector3(),matrix=new T.Matrix4()
 const uniforms={crownStrength:{value:0},crownField:{value:null},
   crownClip:{value:matrix},crownFacing:{value:facing}}
 const stage=new T.Scene(),span=272,origin=new T.Vector3(-870,261,0)
 const view=new T.OrthographicCamera(-span,span,span,-span,1,1041)
 const buffer=new T.WebGLRenderTarget(1024,1024,{format:T.RGFormat,type:T.UnsignedByteType,depthBuffer:false,
    generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter})
 let refreshes=0
 const saved=new T.Color()
 if(leaves){
   tree.updateWorldMatrix(true,true)
   const style={transparent:true,forceSinglePass:true,side:T.DoubleSide,depthWrite:false,depthTest:false,
     blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor}
   const canopy=new T.ShaderMaterial({...style,uniforms:{...leaves.material.uniforms,
     forestWind:{value:0},forestTime:{value:0}},
     vertexShader:leaves.material.vertexShader,
     fragmentShader:`
       uniform sampler2D groveMap;
       varying vec2 st;
       void main(){
         float a=texture2D(groveMap,st).a;
         float cover=smoothstep(.118,.529,a);
         gl_FragColor=vec4(cover,(1.-gl_FragCoord.z)*cover,0.,1.);
       }`})
   const wood=new T.ShaderMaterial({...style,
     vertexShader:`
       void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
     fragmentShader:`
       void main(){gl_FragColor=vec4(1.,1.-gl_FragCoord.z,0.,1.);}`})
   for(const part of tree.children){
     if(part!==leaves&&part.material?.userData?.coast!=='wood'&&part.name!=='源之大树 · 支脉')continue
     const mesh=new T.Mesh(part.geometry,part===leaves?canopy:wood)
     mesh.matrix.copy(part.matrixWorld);mesh.matrixAutoUpdate=false;mesh.frustumCulled=false
     stage.add(mesh)
   }
 }
 const api={enabled:true,uniforms,parts:stage.children.length,clusters:leaves?.geometry.instanceCount||0,
   get refreshes(){return refreshes},update}
 function update(sky,rain,inactive,cam){
   const key=sky.light
   uniforms.crownStrength.value=0
   if(!api.enabled||inactive||!leaves||sky.night>.87||key.y<=.056||
      cam.position.distanceToSquared(origin)>2870*2870)return
   if(facing.distanceToSquared(key)>.000009||!refreshes){
     facing.copy(key)
     view.position.copy(origin).addScaledVector(key,417)
     view.lookAt(origin);view.updateMatrixWorld()
     matrix.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
     const current=renderer.getRenderTarget(),a=renderer.getClearAlpha()
     renderer.getClearColor(saved)
     try{
       renderer.setRenderTarget(buffer);renderer.setClearColor(0,0)
       renderer.clear();renderer.render(stage,view)
     }finally{
       renderer.setClearColor(saved,a);renderer.setRenderTarget(current)
     }
     refreshes++;uniforms.crownField.value=buffer.texture
   }
   uniforms.crownStrength.value=.591*(1.-.79*rain)*(1.-sky.night)*clamp((key.y-.056)*5.1,0,1)
 }
 return api
}
// Queue immutable programs as each stretch of coast reaches the scene.
// Materials that still need photographic coats wait for makeFinishes.
// A one pixel offscreen target matches the linear daylight render path.
function layLight(T,renderer,scene,cam){
 let trial
 const seen=new WeakSet()
 return (stage,viaductReady=false)=>{
   if(!renderer.capabilities.isWebGL2)return
   if(stage===true){trial?.dispose();trial=null;return}
   if(stage?.install)stage.install(viaductReady)
   const old=renderer.getRenderTarget()
   trial??=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
   const patch={traverseVisible(){},traverse(visit){
      scene.traverse(obj=>{
        const m=obj.material
        if(!m||(!viaductReady&&m.userData?.coast==='quay')||(!stage&&m.userData?.coast)||Array.isArray(m)||seen.has(obj))return
        seen.add(obj)
        visit(obj)
      })
   }}
   try{
     renderer.setRenderTarget(trial)
     renderer.compile(patch,cam,scene)
     renderer.getContext().flush()
   }finally{renderer.setRenderTarget(old)}
 }
}

