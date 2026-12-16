function makeOcean(THREE, scene, renderer, camera) {
  // A periodic directional wave spectrum. R/G carry slopes, B carries height
  // and A records where rays refracted by the waves meet on a shallow bed.
  function waveTile() {
    const n=512, count=n*n, tau=2*Math.PI;
    const x=new Float32Array(count), y=new Float32Array(count), h=new Float32Array(count);
    const flux=new Float32Array(count), data=new Uint8Array(count*4);
    let seed=0x1162;
    function rnd() { seed=Math.imul(seed,1664525)+1013904223|0; return (seed>>>0)/4294967296; }
    let ex=0,ey=0,eh=0;
    for(let k=0;k<48;k++){
      const freq=3.5*Math.pow(10,k/48), angle=(rnd()-.5)*2.44;
      const fx=Math.round(freq*Math.sin(angle)*.76), fy=Math.round(freq*Math.cos(angle));
      const amp=(.4+rnd())/Math.pow(freq,.94), ax=amp*fx, ay=amp*fy;
      const phase=tau*rnd(), cs=Math.cos(tau*fx/n), sn=Math.sin(tau*fx/n);
      ex+=ax*ax*.5; ey+=ay*ay*.5; eh+=amp*amp*.5;
      for(let j=0,idx=0;j<n;j++){
        let a=phase+tau*fy*j/n, c=Math.cos(a), s=Math.sin(a);
        for(let i=0;i<n;i++,idx++){
          h[idx]+=amp*s; x[idx]+=ax*c; y[idx]+=ay*c;
          let u=c*cs-s*sn; s=s*cs+c*sn; c=u;
        }
      }
    }
    ex=1/Math.sqrt(ex); ey=1/Math.sqrt(ey); eh=1/Math.sqrt(eh);
    for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
      let px=i+5*x[k]*ex, py=j+5*y[k]*ey;
      const u=Math.floor(px), v=Math.floor(py);
      px-=u; py-=v;
      const a=(v&511)*n,b=((v+1)&511)*n,l=u&511,r=(u+1)&511;
      flux[a+l]+=(1-px)*(1-py); flux[a+r]+=px*(1-py);
      flux[b+l]+=(1-px)*py; flux[b+r]+=px*py;
    }
    const clamp=v=>Math.min(255,Math.max(0,v));
    for(let i=0;i<count;i++){
      const a=(i+n)&(count-1),b=(i-n)&(count-1);
      const f=(flux[i]*2+flux[a]+flux[b]+flux[(i+1)&(count-1)]+flux[(i-1)&(count-1)])/6;
      data[4*i]=clamp(128+43*x[i]*ex);
      data[4*i+1]=clamp(128+43*y[i]*ey);
      data[4*i+2]=clamp(128+44*h[i]*eh);
      data[4*i+3]=clamp((f-.55)*86);
    }
    const tex=new THREE.DataTexture(data,n,n);
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.magFilter=THREE.LinearFilter;
    tex.minFilter=THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps=true;
    tex.needsUpdate=true;
    return tex;
  }
  // Pack the foam life cycle into an octave-filtered, tileable texture:
  // filaments, bubble interiors and the slow drift of remnant foam banks.
  function foamField(){
    const s=512,rgba=new Uint8Array(s*s*4),rnd=rng(957144)
    const n=new Float32Array(256*256),centers=new Float32Array(64*64*2)
    for(let i=0;i<n.length;i++)n[i]=rnd()
    for(let i=0;i<centers.length;i++)centers[i]=rnd()*.82+.09
    const smooth=f=>f*f*(3-2*f),clamp=v=>Math.min(255,Math.max(0,Math.round(v*255)))
    function noise(x,y,mask){
      const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b)
      const i=(b&mask)*256,j=((b+1)&mask)*256,k=a&mask,l=(a+1)&mask
      return ((1-u)*n[i+k]+u*n[i+l])*(1-v)+((1-u)*n[j+k]+u*n[j+l])*v
    }
    let q=0
    for(let y=0;y<s;y++)for(let x=0;x<s;x++){
      const a=x/s,b=y/s
      const u=a+.061*(noise(8*a,8*b,7)-.5)+.013*(noise(32*b,32*a,31)-.5)
      const v=b+.063*(noise(8*a+3.5,8*b,7)-.5)+.015*(noise(32*b,32*a+4,31)-.5)
      const px=u*64,py=v*64,ix=Math.floor(px),iy=Math.floor(py)
      let a1=10,a2=10
      for(let j=iy-1;j<=iy+1;j++)for(let i=ix-1;i<=ix+1;i++){
        const k=((i&63)+((j&63)<<6))*2
        const dx=px-i-centers[k],dy=py-j-centers[k+1],d=dx*dx+dy*dy
        if(d<a1){a2=a1;a1=d}else if(d<a2)a2=d
      }
      const sand=noise(u*16,v*16,15)*.41+noise(32*u,32*v,31)*.26+noise(64*u,64*v,63)*.18+noise(128*u,128*v,127)*.11+noise(256*u,256*v,255)*.04
      const lace=Math.exp(-9.4*(Math.sqrt(a2)-Math.sqrt(a1)))
      rgba[q++]=clamp(sand*1.48-.23)
      rgba[q++]=clamp(lace*.72+.28*rnd())
      rgba[q++]=clamp(.52*noise(4*u,4*v,3)+.29*noise(8*v,8*u,7)+.19*sand)
      rgba[q++]=255
    }
    const tex=new THREE.DataTexture(rgba,s,s)
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.magFilter=THREE.LinearFilter
    tex.minFilter=THREE.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
    return tex
  }
  // Long propagation from the strait meets a short reflected wind sea.
  // All periods obey the same dispersion relation on CPU and GPU.
  const wind=scene.userData?.weather?.wind||{value:1}
  const rain=scene.userData?.weather?.rain||{value:0}
  function exposure(x,z){
    const q=Math.min(1,Math.max(0,(Math.hypot(x+870,z)-1195)/156))
    return (.2+.7*wind.value)*(1+.246*q*q*(3-2*q))
  }
  const waves=[
    [40.6,.154,.58,3.11],
    [23.9,.226,.19,2.71],
    [16.4,.201,-.66,.47],
    [10.8,.148,.84,1.26],
    [7.15,.124,.09,3.89],
    [5.26,.081,-1.21,1.83],
    [3.91,.055,.38,5.66],
    [3.08,.036,.13,1.32],
    [2.46,.026,-.37,.93]
  ].map(([lambda,a,angle,phase])=>{
    const k=2*Math.PI/lambda,x=Math.sin(angle),z=Math.cos(angle);
    return {lambda,a,phase,k,x,z,w:Math.sqrt(9.81*k)};
  });
  function surface(x,z,t=uniforms.uTime.value){
    // Invert the horizontal orbit in world metres. A single fixed-point
    // prediction is followed by damped Newton updates, since a narrow, steep
    // crest can move by more than the width of a flipper. Re-evaluate fetch
    // at the unshifted point just as the GPU does, including in the strait.
    let u=x,v=z,height=0;
    for(let pass=0;pass<5;pass++){
      const f=exposure(u,v)
      let dx=u-x,dz=v-z,xx=1,xz=0,zz=1
      height=0
      for(let j=0;j<waves.length;j++){
        const m=waves[j],a=m.k*(u*m.x+v*m.z)-m.w*t+m.phase
        const h=m.a*f*Math.sin(a),q=1.45*m.a*f*Math.cos(a),b=1.45*h*m.k
        height+=h;dx+=m.x*q;dz+=m.z*q
        xx-=b*m.x*m.x;xz-=b*m.x*m.z;zz-=b*m.z*m.z
      }
      if(dx*dx+dz*dz<.00000036)break
      if(!pass){u-=dx;v-=dz;continue}
      const inv=1/Math.max(.082,xx*zz-xz*xz)
      u-=(zz*dx-xz*dz)*inv;v-=(xx*dz-xz*dx)*inv
    }
    return height;
  }
  // Analytic tangents give the long waves continuous normals and a local
  // compression field: the slope turns over first at the compressed crests.
  const waveSource=`
    uniform float uWind;
    void rollWave(vec2 v, float k, float w, float a, float phase, float cutoff,
                  vec2 p, float t, float range, inout vec3 shift, inout vec3 slope){
      float u=k*dot(v,p)-t*w+phase;
      float weight=1.-smoothstep(cutoff*.52,cutoff,range);
      float fetch=(.2+.7*uWind)*(1.+.246*smoothstep(1195.,1351.,length(p+vec2(870.,0.))));
      float dy=sin(u)*a*fetch,dx=cos(u)*a*fetch;
      shift+=vec3(v.x*dx*1.45,dy,v.y*dx*1.45)*weight;
      slope+=vec3(v*dx,dy)*k*(1.-smoothstep(cutoff*.61,cutoff*1.12,range));
    }
    vec3 swellAt(vec2 p,float t,float range,out vec3 slope){
      slope=vec3(0.);
      vec3 shift=vec3(0.);
      ${waves.map(m=>'rollWave(vec2('+m.x+','+m.z+'),'+m.k+','+m.w+','+m.a+','+m.phase+','+(17*m.lambda).toFixed(3)+',p,t,range,shift,slope);').join('\n')}
      slope.xy/=max(.52,1.-1.22*slope.z);
      return vec3(p.x,0.,p.y)+shift;
    }`;
  // Dense near the camera, logarithmic out to the horizon.
  const geo=new THREE.BufferGeometry(), positions=[], faces=[];
  const sectors=256;
  for(let j=0;j<=202;j++){
    const r= j<=191 ? 6*(Math.exp(j*.027)-1) : 1036*Math.pow(1.61,j-191);
    for(let i=0;i<sectors;i++){
      let a=2*Math.PI*i/sectors;
      positions.push(r*Math.cos(a),0,-r*Math.sin(a));
      if(j){
        const p=j*sectors+i,q=j*sectors+(i+1)%sectors;
        faces.push(p-sectors,p,q,p-sectors,q,q-sectors);
      }
    }
  }
  geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  // The patch is centred on the camera. Retain the full inner disc, then
  // submit only the visible azimuth of the outer rings. Rotate in integral
  // sector steps to keep the world-space sampling lattice fixed while panning.
  const apron=44,edge=apron*sectors*6;
  const order=new Uint16Array(faces.length)
  order.set(faces.slice(0,edge))
  let start=edge
  for(let first=0;first<sectors;first+=8)for(let j=apron;j<202;j++){
    const i=(j*sectors+first)*6
    for(let k=0;k<48;k++)order[start++]=faces[i+k]
  }
  geo.setIndex(new THREE.BufferAttribute(order,1))
  const sweep={value:new THREE.Vector2(1,0)}
  function oceanSector(){
    const p=camera.projectionMatrix.elements,v=camera.matrixWorld.elements
    let n=sectors,theta=0
    if(scene.userData.temporalFrame&&Math.abs(v[1])<.004&&camera.isPerspectiveCamera){
      const width=(1+Math.abs(p[8]))/p[0],height=(1+Math.abs(p[9]))/p[5]
      const forward=Math.hypot(v[8],v[10])-Math.abs(v[9])*height-width*.005
      if(forward>.02){
        // The swell can shift crest coordinates by under two metres in
        // the strongest sea. Pad the cone by this displacement at the apron.
        const half=Math.atan2(width+.01,forward)+.184
        n=Math.min(sectors,8*Math.ceil((half*sectors/Math.PI+2)/8))
        theta=(Math.round(Math.atan2(v[10],-v[8])*sectors/(2*Math.PI))-n*.5)*(2*Math.PI/sectors)
      }
    }
    sweep.value.set(Math.cos(theta),Math.sin(theta))
    geo.setDrawRange(0,edge+n*6*(202-apron))
  }
  const target=new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
  // Depth of the mirrored pixel resolves the parallax of ripples. A ray
  // brushing a piling hardly bends its reflected foot, while the far skyline
  // can break into slivers even on a calm day.
  target.texture.generateMipmaps=true;
  target.texture.minFilter=THREE.LinearMipmapLinearFilter;
  target.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);
  if(renderer.capabilities?.isWebGL2 && renderer.extensions?.has('EXT_color_buffer_float'))target.texture.type=THREE.HalfFloatType;
  else if(THREE.SRGBColorSpace)target.texture.colorSpace=THREE.SRGBColorSpace;
  const mirror=new THREE.PerspectiveCamera(), vp=new THREE.Matrix4();
  // Near-water optical pass. Only organisms and submerged reef structures
  // participate. The city, sky and opaque ocean are never drawn a second
  // time here. A depth comparison determines where refraction is occluded.
  const dive=new THREE.PerspectiveCamera(),surveyLayer=6
  const pool=new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter})
  pool.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType)
  if(THREE.SRGBColorSpace)pool.texture.colorSpace=THREE.SRGBColorSpace
  const reefs=[],watch=[]
  function register(...roots){
    scene.traverse(m=>{if(m.isLight)m.layers.enable(surveyLayer)})
    for(const root of roots.filter(Boolean)){
      watch.push(root)
    }
  }
  const alternate=[]
  function proxies(enable){
    if(enable){
      if((scene.userData.liveBudget??1)>.958)return
      for(const m of reefs){
        const g=m.userData.waterShape
        if(g&&m.geometry!==g){alternate.push(m,m.geometry);m.geometry=g}
      }
    }else{
      for(let i=0;i<alternate.length;i+=2)alternate[i].geometry=alternate[i+1]
      alternate.length=0
    }
  }
  function gather(){
    reefs.length=0
    for(const root of watch){
      if(!root.visible)continue
      root.traverseVisible(m=>{if(m.isMesh&&!m.material?.transparent){
        m.layers.enable(surveyLayer)
        reefs.push(m)
      }})
    }
  }
  const looking=new THREE.Frustum(),search=new THREE.Matrix4(),testCenter=new THREE.Vector3()
  function hasReef(){
    if(camera.position.y>136)return false
    gather();if(!reefs.length)return false
    looking.setFromProjectionMatrix(search.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const m of reefs){
      if(!m.visible)continue
      let parent=m.parent
      while(parent&&parent.visible)parent=parent.parent
      if(parent)continue
      if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere()
      const bounds=m.geometry.boundingSphere
      if(!bounds)continue
      testCenter.copy(bounds.center).applyMatrix4(m.matrixWorld)
      const limit=124+Math.min(100,bounds.radius*m.matrixWorld.getMaxScaleOnAxis())
      if(camera.position.distanceToSquared(testCenter)>limit*limit)continue
      if(!m.frustumCulled||looking.intersectsObject(m))return true
    }
    return false
  }
  function refractPass(){
    uniforms.uBath.value=0
    if(!renderer.capabilities.isWebGL2||!hasReef())return
    const scale=Math.min((scene.userData.liveBudget??1)<.8?.654:.82,1550/Math.max(size.x,size.y))
    const w=Math.max(4,Math.round(size.x*scale)),h=Math.max(4,Math.round(size.y*scale))
    if(pool.width!==w||pool.height!==h)pool.setSize(w,h)
    dive.copy(camera,false);dive.layers.set(surveyLayer)
    const previous=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate
    try{
      renderer.shadowMap.autoUpdate=false
      renderer.setRenderTarget(pool);if(!renderer.autoClear)renderer.clear()
      proxies(true)
      renderer.render(scene,dive)
      uniforms.uBath.value=1
      uniforms.uView.value.set(size.x,size.y,camera.near,camera.far)
    }finally{proxies(false);renderer.setRenderTarget(previous);renderer.shadowMap.autoUpdate=auto}
  }
  // Actual ferry course, speed and orientation drive the wake pattern.
  let ferrySource=null
  const sterns=Array.from({length:4},()=>new THREE.Vector4(0,0,1,0))
  const speed=new THREE.Vector4()
  function driveWakes(t){
    if(!ferrySource)return
    for(let j=0;j<4;j++){
      const p=ferrySource.pose(t,j),b=ferrySource.pose(t-.32,j)
      const d=Math.hypot(p.x-b.x,p.z-b.z)
      speed.setComponent(j,Math.min(1,d*.45))
      sterns[j].set(p.x,p.z,(p.x-b.x)/Math.max(.01,d),(p.z-b.z)/Math.max(.01,d))
    }
  }
  const maps=globalThis.stock||{},ripples=waveTile();
  if(maps.waterline){
    maps.waterline.anisotropy=1;
    maps.waterline.generateMipmaps=false;
    maps.waterline.minFilter=THREE.LinearFilter;
  }
  const uniforms={
    uSea:{value:maps.water||ripples},uWaterline:{value:maps.waterline||null},
    uSand:{value:maps.sand||ripples},
    uVirtual:{value:new THREE.Vector4()},uMirrorDepth:{value:target.depthTexture},
    uWind:wind,uRain:rain,uFoam:{value:maps.foam||foamField()},uFerry:{value:sterns},uSpeed:{value:speed},
    uBath:{value:0},uView:{value:new THREE.Vector4()},uBed:{value:pool.texture},uDepth:{value:pool.depthTexture},
    uTime:{value:0},uDusk:{value:0},uNight:{value:0},uMorning:{value:0},uTrain:{value:new THREE.Vector2()},
    uWaves:{value:ripples},uReflect:{value:target.texture},uPlanar:{value:1},
    uMirror:{value:vp},uSun:{value:new THREE.Vector3()},
    uSweep:sweep,uSolar:{value:new THREE.Vector3()},uLunar:{value:new THREE.Vector3()}
  };
  const material=new THREE.ShaderMaterial({
    defines:maps.waterline?{COAST_MASK:1}:{},
    uniforms,extensions:{derivatives:true},
    vertexShader:`
      uniform mat4 uMirror;
      uniform vec2 uSweep;
      uniform float uTime;
      varying vec3 worldP;
      varying vec3 swell;
      varying vec4 proj;
      ${waveSource}
      void main(){
        vec2 p=vec2(dot(position.xz,uSweep),dot(position.xz,vec2(-uSweep.y,uSweep.x)))+cameraPosition.xz;
        worldP=swellAt(p,uTime,length(position.xz),swell);
        proj=uMirror*vec4(worldP.x,0.,worldP.z,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);
        gl_Position.z=min(gl_Position.z,gl_Position.w*.9999998);
      }`,
    fragmentShader:`
      uniform float uTime,uDusk,uNight,uMorning;
      uniform sampler2D uWaves,uReflect,uSea,uSand,uWaterline,uMirrorDepth;
      uniform mat4 uMirror;
      uniform vec4 uVirtual;
      uniform float uPlanar;
      uniform vec3 uSun,uSolar,uLunar;
      uniform vec2 uTrain;
      varying vec3 worldP;
      varying vec3 swell;
      varying vec4 proj;

      uniform sampler2D uBed,uDepth;
      uniform vec4 uView,uFerry[4],uSpeed;
      uniform float uBath,uRain,uWind;
      ${scene.userData.marineLight||''}
      float bedDepth(vec2 uv){
        float rec=texture2D(uDepth,uv).r;
        return uView.z*uView.w/(uView.w-rec*(uView.w-uView.z));
      }
      // Match the visible water column against the nearer of two bent rays.
      // At a silhouette we return to the undistorted sample without pulling
      // an animal above the sea line or through air.
      vec3 throughWater(vec3 color,vec3 V,vec3 N,vec2 slope,float range,inout float froth,float lace,float sun){
        vec2 pixel=gl_FragCoord.xy/uView.xy;
        float z=1./gl_FragCoord.w;
        float normal=clamp(dot(V,N),0.,1.);
        vec2 bend=(viewMatrix*vec4(slope.x,0.,slope.y,0.)).xy;
        vec2 refr=vec2(bend.x,bend.y-.11*(1.-normal))*vec2(uView.y/uView.x,1.);
        float hit=bedDepth(pixel)-z;
        // A thin ring of entrained bubbles appears at actual breaches. The
        // unbent depth sample anchors contact to the flank, even in cross-seas.
        float fringe=1.-smoothstep(.034,.57,abs(hit));
        float bubbles=smoothstep(.28,.87,lace+.17*dot(slope,vec2(.75,.24)));
        froth=max(froth,fringe*(.12+.46*bubbles)*(1.-smoothstep(69.,122.,range)));
        float ray=clamp(.55+max(hit,0.)*.47,0.,2.1);
        vec2 alt=clamp(pixel-refr*min(.096,.48*ray/max(4.,z)),vec2(.0005),vec2(.9995));
        float sampleDepth=bedDepth(alt)-z;
        float resort=1.-smoothstep(-.04,.24,sampleDepth);
        vec2 uv=mix(alt,pixel,resort);
        float thickness=bedDepth(uv)-z;
        float fade=smoothstep(-.042,.048,thickness)*(1.-smoothstep(8.,16.,thickness));
        if(fade<.001)return color;
        vec4 sampleBed=texture2D(uBed,uv);
    // Let the shoal fade out along the seabed's broken, deeper edge.
    fade*=sampleBed.a;
    vec3 bed=sqrt(max(vec3(0.),sampleBed.rgb));
        vec3 transmittance=exp(-vec3(.293,.102,.075)*max(0.,thickness));
        vec3 scatter=mix(vec3(.014,.29,.344),vec3(.015,.072,.128),uNight);
        vec3 under=bed*transmittance+scatter*(1.-transmittance);
        under+=smoothstep(.28,1.05,lace)*vec3(.14,.28,.217)*(.8-.63*uNight)*(.13+bed)*sun;
        float clarity=(.31+.61*smoothstep(.03,.58,normal))*(1.-.94*froth);
        clarity*=1.-smoothstep(54.,122.,range);
        return mix(color,under,clarity*fade);
      }
      // Rain impacts are transient. A fresh location and impulse is chosen
      // each time a dissipated ring leaves its small patch of surface.
      vec3 rainHash(vec2 id){
        vec3 h=fract(id.xyx*vec3(.1031,.11369,.13787));
        h+=dot(h,h.yzx+19.19);
        return fract((h.xxy+h.yzz)*h.zyx);
      }
      vec2 rainScratch(vec2 p,float t){
        vec2 id=floor(p),q=fract(p);
        vec3 random=rainHash(id);
        float epoch=t*(1.36+.96*random.z)+18.7*random.x;
        float age=fract(epoch);
        vec3 impact=rainHash(id+mod(floor(epoch),1021.)*vec2(.571,1.315));
        q-=.242+.516*impact.xy;
        float radius=length(q);
        float d=radius-(.149+.094*impact.z)*sqrt(age);
        float ring=cos(d*93.)*exp(-d*d*792.)+.27*exp(-pow(abs(d+.055)*37.,2.));
        float fade=smoothstep(.0,.042,age)*(1.-smoothstep(.05,.87,age));
        return q/max(.033,radius)*(ring*fade)*(.29+.84*impact.z)*(1.-smoothstep(.183,.241,radius));
      }
      uniform sampler2D uFoam;
      // The atlas records real, static sea-level intersections on the viaduct,
      // quays, sea walls, islets and bridge piers in 16 m tiles. Bilinear
      // distance sampling uses a one-texel overlap even across page edges.
      float shoreDistance(vec2 fromCenter){
        float distanceToEdge=5.;
        #ifdef COAST_MASK
        vec2 cell=fromCenter/16.+136.;
        if(max(abs(cell.x-136.),abs(cell.y-136.))<136.){
          vec3 page=floor(textureLod(uWaterline,(floor(cell)+.5)/2048.,0.).rgb*255.+.5);
          if(page.x<64.){
            vec2 coord=(page.xy*32.+1.+fract(cell)*30.)/2048.;
            vec3 d=textureLod(uWaterline,coord,0.).rgb;
            distanceToEdge=(page.z<.5?d.r:(page.z<1.5?d.g:d.b))*(4.1*255./252.);
          }
        }
        #endif
        return distanceToEdge;
      }
      // A single overflowing reflected emissive fragment would otherwise
      // contaminate an entire mip level through the half-float pyramid.
      bool invalidLight(vec3 x){
        // Check the IEEE exponent directly, including on ANGLE/D3D drivers
        // that elide isnan() for textures compiled with relaxed arithmetic.
        return any(equal(floatBitsToUint(x)&uvec3(0x7f800000u),uvec3(0x7f800000u)));
      }
      vec3 reflectionAt(vec2 uv,float level){
        vec3 light=textureLod(uReflect,uv,level).rgb;
        if(invalidLight(light))return vec3(.036,.081,.132)*(1.-.8*uNight);
        return clamp(light,vec3(0.),vec3(7.5));
      }
      // Finite source plus unresolved wind ripples form a short, anisotropic
      // sun or moon path. A wider secondary lobe fills the gaps at grazing angles.
      float luster(vec3 V,vec3 N,vec3 source,float sigma){
        vec3 L=normalize(vec3(source.x,max(.013,source.y),source.z));
        vec3 H=(V+L)*inversesqrt(max(.00001,dot(V+L,V+L)));
        float nh=clamp(dot(N,H),0.,1.);
        float vh=clamp(dot(V,H),0.,1.);
        float gloss=.021+.979*pow(max(.0,1.-vh),5.);
        float incidence=clamp(dot(N,V),.08,1.);
        float darkening=smoothstep(-.094,.014,source.y);
        float k=(1.-nh)/(sigma*sigma);
        float narrow=exp(-k)*(.0025/(sigma*sigma));
        float wide=exp((nh-1.)*105.);
        return (narrow+.09*wide)*(.5+2.*gloss)*darkening/(.38+.62*incidence);
      }
      void main(){
        vec3 V=cameraPosition-worldP;
        float dist=length(V);
        V/=max(.001,dist);
        float up=clamp(V.y,0.,1.);
        vec2 p=worldP.xz;
        float t=uTime;
        vec2 fromCenter=p+vec2(870.,0.);
        float radial=length(fromCenter)-870.;
        float nearLine=abs(radial);
        mat2 turn=mat2(.8,.6,-.6,.8);
        // The large waves carry their short, faster-changing capillaries.
        // The three bands share a wind direction but travel at their own deep
        // water phase speed. UV rotations are taken back out of the gradients.
        mat2 broad=mat2(.96,.28,-.28,.96);
        mat2 slosh=mat2(.945,-.327,.327,.945);
        vec2 drift=p-.45*swell.xy;
        float footprint=max(length(dFdx(p)),length(dFdy(p)));
        vec4 a=texture2D(uSea,(broad*drift-vec2(.14,1.93)*t)/38.7);
        vec4 b=texture2D(uSea,(slosh*drift-vec2(-.12,1.1)*t+(a.rg-.5)*.17)/13.17);
        vec4 c=texture2D(uSea,(turn*drift-vec2(-.12,.59)*t+(b.rg-.5)*.053)/3.78);
        vec4 capillary=texture2D(uSea,(drift-vec2(.016,.297)*t+(c.rg-.5)*.015)/1.13);
        vec4 bed=texture2D(uWaves,(p+2.*(a.rg-.5)+vec2(.17,-.55)*t)/336.);
        vec2 smallSlope=((c.rg-.5)*turn)*.128+(capillary.rg-.5)*.092;
        vec2 chop=((a.rg-.5)*broad)*vec2(.179,.274)+((b.rg-.5)*slosh)*vec2(.138,.194)+smallSlope;
        float outerDetail=smoothstep(48.,155.,dist);
        // The 336 m field drifts slowly relative to the 119 m wave field.
        // It stretches the gust fronts, breaking up repetition outside the
        // harbour. Preserve sheltered water and the analytic animal poses.
        float blueWater=smoothstep(1207.,1364.,radial+870.);
        float force=smoothstep(.59,1.247,uWind);
        float openWind=force*(.18+.82*blueWater);
        float squall=smoothstep(-.19,.289,(bed.r-.5)*.956+(bed.b-.5)*.716+.29*(bed.g-.5));
        float capHeight=.5;
        if(outerDetail>.001){
          vec2 sweep=p-vec2(.67,3.21)*t+openWind*vec2(6.34,2.54)*(bed.rg-.5);
          vec3 longWave=texture2D(uSea,sweep/119.1).rgb;
          vec2 chopFar=longWave.rg-.5;
          capHeight=longWave.b;
          chop+=outerDetail*vec2(.189,.264)*chopFar;
        }
        float rainDrop=0.;
        if(uRain>.01&&dist<36.){
          vec2 rainP=p+.079*(a.rg-.5)+.021*(c.rg-.5);
          vec2 drop=rainScratch(rainP*1.65,t)+rainScratch(turn*rainP*2.45+3.,t*.83);
          rainDrop=uRain*(1.-smoothstep(6.,36.,dist));
          chop+=drop*.156*rainDrop;
          rainDrop*=length(drop);
        }
        float windScale=.41+.62*uWind;
        float gustBand=openWind*(squall-.438)*outerDetail;
        windScale*=1.+.383*gustBand;
        chop*=windScale;
        float shore=dist<210.?shoreDistance(fromCenter):5.;
        float contact=(1.-smoothstep(.08,2.55,shore))*(1.-smoothstep(92.,210.,dist));
        // Derive a shore normal from the distance atlas. The reflected train
        // of short waves travels back into the bay as a crest hits a wall.
        vec2 rx=dFdx(p),ry=dFdy(p);
        vec2 normalD=vec2(ry.y,-ry.x)*dFdx(shore)+vec2(-rx.y,rx.x)*dFdy(shore);
        float det=rx.x*ry.y-ry.x*rx.y;
        vec2 wall=normalD*(sign(det)/max(.000001,abs(det)));
        wall/=max(1.,length(wall));
        float bounceWave=cos(8.23*shore-8.96*t+.85*a.b+1.1*b.b-.83*swell.z);
        chop+=wall*bounceWave*contact*(.033+.056*uWind)*(1.-smoothstep(.14,.36,footprint));
        vec2 dn=swell.xy+chop;
        vec3 N=normalize(vec3(-dn.x,1.,-dn.y));
        float nv=clamp(dot(N,V),.0,1.);
        float closeSea=smoothstep(.08,.74,up);
        float crest=swell.z+.16*(a.b-.5)+.073*(b.b-.5);
        float face=dot(dn,V.xz);

        // Water-column colour. Short red attenuation length, cooler blue-green
        // backscatter over the harbour channel, and sand only in the shallows.
        float shoal=1.-smoothstep(3.,46.,nearLine+10.*(bed.r-.5));
        float shallow=clamp(.13+.52*shoal+.29*(bed.b-.5)+.08*contact,0.,1.);
        float column=(15.-11.*shallow+worldP.y+1.8*(bed.r-.5))*(1.35-.48*closeSea);
        vec3 transmittance=exp(-vec3(.412,.19,.171)*column);
        vec3 bottom=vec3(.195,.292,.229);
        vec4 laceTile=texture2D(uWaves,(turn*p+dn*.59+vec2(-.26,-.58)*t)/18.4);
        float lightNet=laceTile.a*(.46+.56*a.b)+.45*b.b;
        if(shoal>.015 && closeSea>.02 && dist<117.){
          vec2 sandUV=(p+dn*column*.29)/3.;
          vec3 grain=texture2D(uSand,sandUV).rgb;
          vec3 stain=texture2D(uSand,(turn*sandUV)/5.6).rgb;
          float visibility=closeSea*(1.-smoothstep(58.,117.,dist));
          bottom*=1.+visibility*(.76*(grain-.45)+.46*(stain-.45)+.53*(lightNet-.42));
        }
        vec3 body=mix(vec3(.0019,.027,.056),vec3(.003,.078,.094),shallow);
        vec3 blue=sqrt(max(vec3(.00001),mix(body,bottom,transmittance)));
        float incident=dot(uSun.xz,dn);
        float transmitted=smoothstep(.03,.34,crest+.32*face-.24*incident);
        blue*=.94+.21*worldP.y+.49*face-.28*incident+.126*(a.b-.5);
        blue+=vec3(.002,.147,.143)*transmitted;
        blue*=mix(vec3(1.),vec3(.85,.52,.55),uDusk);
        blue*=mix(vec3(1.),vec3(.47,.57,.74),uNight);
        blue*=1.-.38*contact;

        // The train and viaduct project separate moving silhouettes on the water.
        vec2 drop=uSun.xz/max(.08,uSun.y);
        float waveOffset=.28*(a.b-.5)+.15*(b.g-.5);
        float deck=abs(length(fromCenter+(2.72-worldP.y)*drop)-870.+waveOffset);
        float shadow=.52*(1.-smoothstep(1.7,2.15,deck))+.25*(1.-smoothstep(1.,4.2,nearLine));
        vec2 carPos=fromCenter+drop*(4.9-worldP.y);
        vec2 tangent=vec2(uTrain.y,-uTrain.x);
        float along=dot(carPos,tangent)+24.;
        float crossTrack=length(carPos)-870.;
        float car=abs(crossTrack+waveOffset)-abs(dot(drop,uTrain))*1.72;
        shadow+=.61*(1.-smoothstep(1.39,1.95,car))*(1.-smoothstep(31.,33.,abs(along)))
          *step(0.,dot(fromCenter,uTrain));
        shadow=clamp(shadow,0.,1.)*(1.-.61*uNight);
        blue*=mix(vec3(1.),vec3(.28,.5,.69),shadow);

        // Project the reflected direction back into the planar view. The
        // inverse oblique projection recovers the virtual depth in metres.
        vec2 origin=proj.xy/max(.01,proj.w);
        vec2 baseUV=origin*.5+.5;
        float depth=texture2D(uMirrorDepth,clamp(baseUV,.001,.999)).r;
        float inverseDepth=dot(vec4(origin,2.*depth-1.,1.),uVirtual);
        float travel=depth>=.999997?1.:clamp(1.-proj.w*inverseDepth,0.,1.);
        vec3 reference=normalize(vec3(-V.x*dist,cameraPosition.y,-V.z*dist));
        // Integrate unresolved capillaries into a rough specular footprint.
        // The source glitter still sees the full-bandwidth geometric normal.
        float unresolved=.38+.39*smoothstep(.004,.098,footprint)+.08*uNight;
        vec2 lowPass=dn-smallSlope*(unresolved*windScale);
        vec3 reflected=reflect(-V,normalize(vec3(-lowPass.x,1.,-lowPass.y)));
        reflected.y=abs(reflected.y);
        vec3 variation=(reflected-reference)*dist*(.09+.47*travel);
        variation.y+=worldP.y*(.91-.54*travel);
        vec4 projection=proj+uMirror*vec4(variation,0.);
        vec2 uv=projection.xy/max(.01,projection.w)*.5+.5;
        vec2 edge=min(uv,1.-uv);
        float inside=smoothstep(0.,.052,min(edge.x,edge.y))*step(.01,projection.w);
        vec2 slant=(viewMatrix*vec4(dn.x,0.,dn.y,0.)).xz;
        // A rough footprint suppresses subpixel shimmer without blurring
        // stationary bridge contact. Derivatives are taken before branching.
        vec2 res=vec2(textureSize(uReflect,0));
        float span=max(length(dFdx(uv)*res),length(dFdy(uv)*res));
        float lod=clamp(log2(.207*span+1.)+unresolved*(.81+.26*uNight),.0,4.29);
        // The distant shelf is made of many unresolved wave facets. Broaden
        // the specular lobe there in angular units, independent of output size.
        float fan=blueWater*smoothstep(418.,1690.,dist)*(1.-smoothstep(.053,.226,up));
        float fetchMip=clamp(log2(max(res.y,64.)*(.016+.035*uWind+.011*uRain)),1.,6.61);
        lod=mix(lod,max(lod,fetchMip),fan*(.72+.28*force));
        vec3 refl=reflectionAt(clamp(uv,.001,.999),lod);
        vec3 sky=mix(vec3(.612,.771,.865),vec3(.886,.461,.335),uDusk);
        sky=mix(sky,vec3(.994,.756,.561),.77*uMorning);
        sky=mix(sky,vec3(.086,.157,.256),uNight);
        vec3 fallback=mix(sky*sky,reflectionAt(clamp(baseUV,.002,.998),max(2.7,fan*fetchMip)),.953*uPlanar);
        refl=mix(fallback,refl,inside*uPlanar*(1.-.096*unresolved));
        float skyAngle=1.-clamp(mix(nv,up,.19)+.053*uWind,.0,1.);
        float fr=.021+.96*pow(skyAngle,5.);
        fr+=.012+.026*uRain+.013*outerDetail;
        // Preserve real radiance of bright windows in the evening. A short
        // secondary lobe reflects the glow left by unresolved cross-waves.
        if(uDusk>.001||uNight>.001){
          float shaft=.005+travel*(.021+.053*(1.-up));
          vec3 l1=reflectionAt(clamp(uv+vec2(slant.x*.012,shaft*(.5+chop.y)),.002,.998),max(fan*fetchMip,min(3.45,lod+.61)));
          vec3 l2=reflectionAt(clamp(uv-vec2(slant.x*.009,shaft*.74),.002,.998),max(fan*fetchMip,min(3.57,lod+.77)));
          vec3 ribbons=max(max(l1,l2)-.079,vec3(0.))+.52*max(vec3(0.),refl-.13);
          float flick=.24+.66*smoothstep(-.11,.28,face+.22*(b.b-.5));
          refl+=ribbons*(.64*uDusk+.79*uNight)*inside*uPlanar*flick;
          fr+=.126*uDusk+.051*uNight;
        }
        vec3 water=sqrt(max(vec3(.0),mix(blue*blue,refl,clamp(fr,.0,.95))));
        float horizon=smoothstep(260.,2600.,dist);
        water=mix(water,sky*vec3(.79,.897,.966),horizon*.65);
        // Density of the slick follows the trajectory of the crest. A second
        // phase advects the shredded backwash instead of switching it off.
        vec2 windDir=vec2(.29,.957);
        float rolling=dot(swell.xy+.43*chop,windDir);
        vec2 surfP=(p-.56*swell.xy-vec2(.255,.72)*t);
        vec3 surfaceFoam=texture2D(uFoam,(surfP+(a.rg-.5)*.64)/8.74).rgb;
        vec3 residue=texture2D(uFoam,(turn*surfP+vec2(.29,.26)*t+(b.rg-.5)*.39)/18.27).rgb;
        float turbulence=.46*surfaceFoam.r+.28*residue.g+.26*residue.b;
        float bubbles=clamp(.39*surfaceFoam.r+.51*surfaceFoam.g+.36*residue.r+.16*c.b,0.,1.);
        float breaking=crest+.046*(c.b-.5)+.042*(laceTile.g-.5)+.104*(turbulence-.5);
        float breaker=smoothstep(.157,.319,breaking+.047*(uWind-1.));
        float curl=rolling+.021+.087*(b.b-.5)+.056*(c.g-.5)+.082*(surfaceFoam.r-.5);
        float line=1.-smoothstep(.003,.019+min(.045,fwidth(curl)),abs(curl));
        float lip=breaker*(.17+.86*line)*(1.-smoothstep(.054,.118,abs(curl)));
        float churning=smoothstep(.012,.128,rolling)*(1.-smoothstep(.16,.36,rolling));
        float froth=churning*smoothstep(.118,.29,breaking)*smoothstep(.39,.81,turbulence+.27*surfaceFoam.g);
        float foam=clamp(lip*(.27+.91*bubbles)+froth*.61,0.,1.)*(.23+.66*uWind);
        foam*=1.-smoothstep(112.,360.,dist);
        // A broken windward edge leads a looser, darker patch of spindrift.
        // Mip loss is gradual, so a distant crest can fade into the water
        // instead of flickering between white and dark on each pixel.
        float coarse=smoothstep(.17,2.95,footprint);
        float oceanBand=smoothstep(131.,311.,dist)*(1.-smoothstep(753.,1390.,dist));
        float curlWidth=.029+.036*coarse+min(.063,.351*fwidth(capHeight));
        float exposure=.814-.096*coarse+.054*(.66-squall)-.028*uRain;
        float ridgeWave=capHeight+.139*(a.b-.5)+.081*(a.g-.5)+.033*(b.b-.5);
        float whiteCap=smoothstep(exposure-curlWidth,exposure+curlWidth,ridgeWave);
        float shred=smoothstep(.356,.694,bubbles+.324*(a.b-.5)+.22*(bed.g-.5));
        float depthFade=1.-.56*coarse;
        float windSpray=openWind*oceanBand*(.24+.76*squall)*depthFade*(1.-.486*uNight);
        foam=max(foam,windSpray*whiteCap*(.32+.48*shred));
        water+=gustBand*(1.-.74*uNight)*(1.-.83*shadow)*oceanBand*vec3(.011,.037,.039);
        // Long remnants slide slowly out of an aerated cap.
        float fall=smoothstep(.51,.74,surfaceFoam.b+.045*(b.b-.5));
        float husk=smoothstep(.47,.71,residue.b+.16*(c.b-.5))*(.13+.53*residue.g);
        foam=max(foam,(fall*husk+.058*pow(bubbles,3.))*(.064+.57*smoothstep(.109,.329,crest))*(1.-smoothstep(39.,169.,dist)));
        // Kelvin arms and the entrained air spread out behind a running ferry.
        // Sample the live vessel and a trailing position to preserve turns.
        float biolume=.0;
        if(dist<300.){
          for(int j=0;j<4;j++){
            vec2 delta=p-uFerry[j].xy,heading=uFerry[j].zw;
            float behind=-dot(delta,heading);
            if(behind<-6.||behind>57.||uSpeed[j]<.01)continue;
            float crossWake=abs(dot(delta,vec2(-heading.y,heading.x))+.37*(residue.g-.5));
            float width=max(.75,1.56+.232*behind);
            float bow=abs(crossWake-width-.19*sin(behind*.55+t*.91));
            float life=(1.-smoothstep(13.,57.,behind))*smoothstep(-6.,0.,behind)*uSpeed[j];
            float aerated=(1.-smoothstep(.065,.56+.053*behind,bow))*(.44+.82*bubbles);
            float stern=(1.-smoothstep(.08,width,crossWake))*smoothstep(1.9,6.4,behind);
            float spread=life*(aerated+stern*(surfaceFoam.r*.4+residue.g*.63));
            foam=max(foam,clamp(spread,0.,1.));biolume+=spread;
          }
        }
        // A broken run-up and its slower return wash at real footprints.
        // The strongest foam follows crests hitting a wall, not its outline.
        if(contact>.0001){
          vec3 frothMap=texture2D(uFoam,(p+.13*dn+vec2(-.07,-.24)*t)/3.3).rgb;
          float turbulenceNear=.42*frothMap.r+.31*frothMap.g+.31*surfaceFoam.g+.27*residue.g;
          float impact=smoothstep(-.16,.36,worldP.y+.67*crest+.17*(a.b-.5));
          float path=shore+.26*(b.b-.5)+.22*(c.g-.5)+.37*(residue.r-.5)-.15*impact;
          float collar=1.-smoothstep(.053,.36+.39*impact+.29*uWind,path);
          float bounce=.5+.5*bounceWave;
          float wash=contact*(.31+.47*impact)*smoothstep(.68,1.,bounce)*smoothstep(.43,.86,bubbles);
          float frothNear=smoothstep(.215,.731,turbulenceNear+.12*impact);
          float aerated=collar*(.13+.88*frothNear)*(.39+.65*impact);
          float spray=(aerated+.48*wash)*(.47+.52*uWind)*(1.-smoothstep(92.,210.,dist));
          water+=vec3(.014,.054,.048)*contact*impact*(1.-.76*uDusk);
          foam=max(foam,clamp(spray,0.,1.));
        }
        // Semi-translucent shallows are placed below the foam and the sun path.
        if(uBath>.5&&dist<122.)water=throughWater(water,V,N,dn,dist,foam,lightNet,1.-shadow);
        vec3 milk=mix(vec3(.773,.897,.921),vec3(.956,.643,.51),.70*uDusk);
        milk=mix(milk,vec3(.158,.33,.446),uNight);
        vec3 aeration=mix(vec3(.041,.179,.167),vec3(.001,.074,.114),uNight);
        water+=aeration*min(foam*.91,.46)*(1.-.74*shadow);
        water=mix(water,milk*mix(vec3(1.),vec3(.43,.68,.78),shadow),foam*(.74+.19*surfaceFoam.g));
        // Patches of plankton light up only in the disturbed shallow water.
        float preGlow=smoothstep(.1,.58,foam+biolume)*smoothstep(.39,.66,surfaceFoam.b+.22*(a.g-.5));
        float luminescence=preGlow*(.21+.79*bubbles)*uNight;
        water+=vec3(.012,.201,.263)*luminescence*(1.-smoothstep(27.,98.,dist));
        // Sunlight is directional. As subpixel waves disappear into the
        // texture filter, they broaden the highlight rather than flickering.
        float lunar=smoothstep(.34,.64,uNight);
        float sigma=.025+.026*uWind+.051*smoothstep(.012,.81,footprint);
        float glitter=0.;
        if(lunar<1.)glitter+=(1.-lunar)*luster(V,N,uSolar,sigma);
        if(lunar>0.)glitter+=lunar*luster(V,N,uLunar,sigma);
        // Occlude the source streak where a reflected quay or ship would
        // stand in front of the sun. A soft secondary lobe survives in shadow.
        if(glitter>.003 && uPlanar>.001){
          float blocker=textureLod(uMirrorDepth,clamp(uv,.001,.999),0.).r;
          float occult=(1.-smoothstep(.99992,.999999,blocker))*inside*uPlanar;
          glitter*=1.-.63*occult;
        }
        vec3 gleam=mix(vec3(1.,.991,.934),vec3(1.,.625,.356),uDusk);
        gleam=mix(gleam,vec3(.367,.561,.765),uNight);
        water+=gleam*glitter*(1.42-.83*uNight)*(1.-shadow*.936)*(1.-.88*uRain)*(1.-.57*foam);
        water+=rainDrop*mix(vec3(.116,.137,.154),vec3(.062,.127,.161),uNight)*(.21+.93*b.b);
        // At flight height, broad sand bars and reef shelves take over from micro-wave detail.
        float aerial=smoothstep(120.,810.,cameraPosition.y)*smoothstep(.05,.42,up);
        if(aerial>.001){
          vec3 shelf=texture2D(uWaves,turn*p/5460.+vec2(t*.000023,.12)).rgb;
          vec3 ridge=texture2D(uWaves,p/1394.+shelf.rg*.066).rgb;
          float n=(shelf.z-.5)+.36*(ridge.b-.5)+.18*(a.b-.5);
          float r=length(fromCenter);
          vec2 pos=abs(fromCenter);
          float outpost=length(vec2(max(pos.x,pos.y)-1900.,min(pos.x,pos.y)*.66));
          float dSea=min(min(abs(r-665.),abs(abs(r-1082.5)-125.)),outpost-74.);
          float shelfShore=(1.-smoothstep(-10.,155.,dSea+98.*n));
          float azure=smoothstep(-.27,.58,n+.21*shelfShore);
          vec3 pigment=mix(vec3(.038,.162,.26),vec3(.035,.389,.442),azure);
          pigment=mix(pigment,vec3(.131,.497,.483),shelfShore*.48);
          pigment+=vec3(.055,.082,.091)*(ridge.y-.5)+.058*max(0.,ridge.r-.34);
          pigment*=mix(vec3(1.),vec3(.71,.6,.75),uDusk);
          pigment*=mix(vec3(1.),vec3(.38,.53,.73),uNight);
          pigment+=mix(vec3(.60,.36,.19),vec3(.029,.112,.237),uNight)*uDusk*pow(max(0.,dot(normalize(V+uSun),vec3(0.,1.,0.))),6.);
          float occl=length(fromCenter+drop*27.);
          float silhouettes=min(abs(occl)-665.,abs(occl-1082.5)-125.);
          pigment*=.72+.28*smoothstep(-10.,33.,min(silhouettes,outpost-68.)+19.*n);
          water=mix(water,pigment*(1.-.29*shadow)+.51*gleam*glitter,.92*aerial);
        }
        #ifdef SEA_HAZE
        if(dist>1600.){
          // Horizontal optical depth in the maritime boundary layer. Retain
          // more of the banks and reflected cloud deck looking down on them.
          float evening=uDusk+.36*uMorning*(1.-uNight);
          float dawn=uMorning>.0001?evening:0.;
          vec3 air=horizonRadiance(-V,uSolar,evening-dawn,dawn,uNight,uRain);
          float falloff=smoothstep(.02,.42,up)*smoothstep(130.,1100.,cameraPosition.y);
          float dry=1.-uRain;
          float path=(dist-1600.)*(.000173+.00018*uRain)*(1.-.766*falloff);
          float moisture=1.-exp(-path);
          float dip=sqrt(.000000314*max(.0,cameraPosition.y));
          float rim=smoothstep(.2*dip,.007+.009*uRain+dip,up);
          vec3 grazing=mix(vec3(.962,.977,.989),vec3(.996),smoothstep(80.,640.,cameraPosition.y));
          air*=mix(grazing,vec3(.858,.928,.976),rim*dry);
          water=mix(water,air,moisture*(1.-.32*falloff));
        }
        #endif
        if(invalidLight(water))water=blue;
        water=clamp(water,0.,2.1);
        gl_FragColor=vec4(pow(water,vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(geo,material);
  mesh.frustumCulled=false;
  mesh.name="潮汐";
  // Shade only visible water and sky. Both are depth-tested after the city
  // rather than running the ocean and the atmosphere under every building.
  mesh.renderOrder=902;
  scene.add(mesh);
  // Brief pinpricks of sunlight on the wave crests. The lattice wraps around
  // the eye so the glints stay anchored to the sea during a tracking shot.
  const sparkGeo=new THREE.BufferGeometry();
  const coords=new Float32Array(1260*3);
  let randomSeed=0x1162;
  for(let i=0;i<coords.length;i++){
    randomSeed=(Math.imul(1664525,randomSeed)+1013904223)>>>0;
    coords[i]=randomSeed/4294967296;
  }
  sparkGeo.setAttribute('position',new THREE.BufferAttribute(coords,3));
  const sparks=new THREE.Points(sparkGeo,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    uniforms:{uTime:uniforms.uTime,uDusk:uniforms.uDusk,uWind:wind},
    vertexShader:`
     uniform float uTime,uDusk;
     varying float intensity;
      ${waveSource}
     void main(){
       vec2 p=mod(position.xy*122.-cameraPosition.xz,122.)-61.;
       vec2 sea=p+cameraPosition.xz;
       float distanceToEye=length(vec3(p,cameraPosition.y));
       float fade=1.-smoothstep(39.,61.,distanceToEye);
       float blink=max(0.,sin(uTime*(2.6+position.z*1.52)+position.x*71.));
       intensity=.31*pow(blink,22.)*fade*(1.-.83*uDusk)*smoothstep(2.,6.,abs(length(sea+vec2(870.,0.))-870.));
       vec3 slope;
       vec3 point=swellAt(sea,uTime,distanceToEye,slope);
       point.y+=.064;
       intensity*=smoothstep(-.17,.089,slope.z);
       gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
       gl_PointSize=mix(2.,14.,position.z)*intensity+1.;
     }`,
    fragmentShader:`
     varying float intensity;
     void main(){
       vec2 p=abs(gl_PointCoord*2.-1.);
       float star=pow(max(0.,1.-sqrt(p.x)-sqrt(p.y)),1.7);
       float glow=pow(max(0.,1.-length(p)),5.);
       gl_FragColor=vec4(vec3(1.,1.,.92),intensity*(1.26*star+glow*.34));
     }`
  }));
  sparks.frustumCulled=false;
  scene.add(sparks);
  const view=new THREE.Vector3(),dir=new THREE.Vector3(),size=new THREE.Vector2();
  const plane=new THREE.Plane(),clip=new THREE.Vector4(),q=new THREE.Vector4();
  // The opaque quay, carriage floor or a block of buildings may completely
  // hide the sea. Ask the GPU after the depth test, never wait for a pending
  // query. A fresh camera angle, still exposure or resurfacing renews both
  // optical passes immediately. The visible surface always keeps drawing.
  const context=renderer.capabilities?.isWebGL2?renderer.getContext?.():null
  const queries=[],poolQueries=[]
  let active=null,cover=null,allowQuery=false
  const watchWater=!!context?.createQuery&&context.ANY_SAMPLES_PASSED!==undefined
  function covered(budget){
    allowQuery=watchWater&&scene.userData.temporalFrame&&budget<.959
    if(!allowQuery){if(cover)poolQueries.push(cover);cover=null;return false}
    const gl=context
    while(queries.length&&gl.getQueryParameter(queries[0].q,gl.QUERY_RESULT_AVAILABLE)){
      const state=queries.shift()
      if(cover)poolQueries.push(cover)
      if(gl.getQueryParameter(state.q,gl.QUERY_RESULT)){cover=null;poolQueries.push(state)}
      else cover=state
    }
    return cover&&camera.position.distanceToSquared(cover.position)<2.89&&
       Math.abs(camera.quaternion.dot(cover.angle))>.99986&&Math.abs(camera.fov-cover.fov)<.54&&
       Math.abs(camera.aspect/cover.aspect-1)<.0025&&Math.abs(camera.zoom-cover.zoom)<.001
  }
  if(watchWater){
    mesh.onBeforeRender=(r,s,c)=>{
      if(c!==camera||!allowQuery||active||queries.length>=5)return
      const state=poolQueries.pop()||{q:context.createQuery(),position:new THREE.Vector3(),angle:new THREE.Quaternion()}
      if(!state.q)return
      state.position.copy(camera.position);state.angle.copy(camera.quaternion);state.fov=camera.fov
      state.aspect=camera.aspect;state.zoom=camera.zoom
      context.beginQuery(context.ANY_SAMPLES_PASSED,state.q);active=state
    }
    mesh.onAfterRender=()=>{
      if(!active)return
      context.endQuery(context.ANY_SAMPLES_PASSED)
      queries.push(active);active=null
    }
  }
  let first=true;
  function update(t,sunset,s,skipReflection=false,hour) {
    uniforms.uTime.value=t;
    const cycle=scene.userData.skyCycle;
    if(cycle&&cycle.light.lengthSq()>.1){
      uniforms.uNight.value=cycle.night;
      uniforms.uMorning.value=cycle.morning;
      uniforms.uDusk.value=cycle.warmth-.36*cycle.morning*(1.-cycle.night);
      uniforms.uSun.value.copy(cycle.light);
      uniforms.uSolar.value.copy(cycle.sun);
      uniforms.uLunar.value.copy(cycle.moon);
    }else{
      uniforms.uDusk.value=sunset;
      uniforms.uSun.value.set(.65-.23*sunset,.85-.73*sunset,.42-1.24*sunset).normalize();
      uniforms.uSolar.value.copy(uniforms.uSun.value);
    }
    uniforms.uTrain.value.set(Math.cos(s/870),-Math.sin(s/870));
    // No nearby water is visible from deep inside the central island. Keep
    // distant waves alive, fade reflections gradually at the island's edge.
    const p=camera.position,r=Math.hypot(p.x+870,p.z)
    const planar=Math.min(1,Math.max(0,(r-319)/49,(p.y-31)/47))*Math.min(1,Math.max(0,(2150-p.y)/610))
    uniforms.uPlanar.value=planar
    camera.updateMatrixWorld(true);oceanSector()
    driveWakes(t);uniforms.uBath.value=0
    if(planar===0){allowQuery=false;first=true;return}
    renderer.getDrawingBufferSize(size);
    const budget=scene.userData.liveBudget??1
    if(covered(budget)&&!first){return}
    const scale=Math.min(budget<.64?.39:budget<.8?.49:.57,1100/Math.max(size.x,size.y));
    const w=Math.max(8,Math.round(size.x*scale)), h=Math.max(8,Math.round(size.y*scale));
    reefs.length=0
    refractPass()
    view.setFromMatrixPosition(camera.matrixWorld);
    view.y*=-1;
    dir.setFromMatrixColumn(camera.matrixWorld,2).negate();
    dir.y*=-1;
    // A zoom can leave the eye and gaze unchanged. Compare projected corner
    // rays with the last rendered mirror, in texels. The oblique clipping
    // plane below only changes the depth row. A subpixel jitter is reusable.
    const p0=camera.projectionMatrix.elements,p1=mirror.projectionMatrix.elements;
    if(!first && skipReflection && target.width===w && target.height===h &&
       w*(Math.abs(p0[0]/p1[0]-1)+Math.abs(p0[8]-p1[8]))<2 &&
       h*(Math.abs(p0[5]/p1[5]-1)+Math.abs(p0[9]-p1[9]))<2 &&
       view.distanceToSquared(mirror.position)<9 && mirror.getWorldDirection(plane.normal).dot(dir)>.9985) return;
    first=false;
    if(target.width!==w||target.height!==h)target.setSize(w,h);
    mirror.position.copy(view);
    mirror.near=camera.near;
    mirror.far=camera.far;
    mirror.layers.set(0);
    mirror.up.setFromMatrixColumn(camera.matrixWorld,1);
    mirror.up.y*=-1;
    mirror.lookAt(view.add(dir));
    mirror.updateMatrixWorld(true);
    const proj=mirror.projectionMatrix.copy(camera.projectionMatrix);
    vp.multiplyMatrices(proj,mirror.matrixWorldInverse);

    // Use the ocean as the mirror camera's near plane to exclude submerged parts.
    plane.setComponents(0,1,0,.045).applyMatrix4(mirror.matrixWorldInverse);
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const m=proj.elements;
    q.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
    clip.multiplyScalar(2/clip.dot(q));
    m[2]=clip.x; m[6]=clip.y; m[10]=clip.z+1; m[14]=clip.w;
    mirror.projectionMatrixInverse.copy(proj).invert();
    const inv=mirror.projectionMatrixInverse.elements;
    uniforms.uVirtual.value.set(inv[3],inv[7],inv[11],inv[15]);
    const previous=renderer.getRenderTarget();
    const shadowState=renderer.shadowMap.autoUpdate, visible=mesh.visible;
    mesh.visible=false;sparks.visible=false;
    renderer.shadowMap.autoUpdate=false;
    try{
      renderer.setRenderTarget(target);
      if(!renderer.autoClear) renderer.clear();
      proxies(true)
      renderer.render(scene,mirror);
    } finally {
      proxies(false)
      renderer.setRenderTarget(previous);
      renderer.shadowMap.autoUpdate=shadowState;
      mesh.visible=visible;sparks.visible=true;
    }
  }
  return {mesh,update,surface,register,waveSource,prepareDive:gather,waveTile:uniforms.uWaves.value,attachFerries(fn){ferrySource=fn},get refracting(){return uniforms.uBath.value>.5}};
}
