// 游光长街 · an in-world, light-only exhibit in the inner waterfront.
// Local -Z runs along the road. Every fin follows the same travelling wave as
// its attachment to the spine. All light is rendered from real 3-D surfaces.
function makeLightStreet(T,scene,origin=5.487){
 const V=T.Vector3,{cos,sin,sqrt,pow,PI}=Math,rand=rng(410275),tau=2*PI
 const root=new T.Group(),rad=576
 root.name='游光长街 · 鳞光展演';scene.add(root)
 const point=(p,d,y)=>at(R*(origin+p/rad),rad+d-R,y)
 const location=point(0,0,0),sky=scene.userData.skyCycle
 const timer={value:0},night={value:0},wet=scene.userData.weather.wet
 const common={timer,night,wet}
 // Construct a single shared lattice. Longitude is arc length along the
 // meridian. Each fin is a pair of curved sail surfaces with its own rays.
 const position=[],charts=[],indices=[]
 function grid(m,n,region,fn){
   const off=position.length/3
   for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
    const u=i/m,v=j/n,[x,y,z,p=u,q=v]=fn(u,v)
    position.push(x,y,z);charts.push(p,q,region)
    if(i&&j){const k=off+i*(n+1)+j;indices.push(k-1,k,k-2-n,k,k-1-n,k-2-n)}
   }
 }
 const profile=(u,theta)=>{
    const arc=pow(Math.max(0,sin(PI*pow(u,.74))),.54)
    const w=(.106-.067*u)*arc+.0153+.005*pow(u,3)
    const h=(.135-.082*u)*arc+.015+.0084*pow(u,3)
    return [w*sin(theta),cos(theta)*h+.006*sin(u*4.6)-.021*pow(1-u,9),-.476+.788*u]
 }
 grid(48,36,0,(u,v)=>[...profile(u,v*tau),u,v])
 for(const end of [0,1]){
  grid(1,26,0,(u,v)=>{
    const [x,y,z]=profile(end,v*tau),[,h0]=profile(end,PI*.5)
    return [x*u,(y-h0)*u+h0,z+(end?1:-1)*.004*(1-u),end,v]
  })
 }
 // Iris, light reflection, gill plate, mouth seam, paired barbels.
 for(const side of [-1,1]){
  const [a,b,c]=profile(.115,1.38)
  for(const [k,r,off] of [[2,.0151,.001],[1,.0112,.004],[4,.0028,.015]]){
    grid(9,16,k,(u,v)=>{
      const d=r*sin(PI*u)
      return [side*(a+off+.74*r*cos(PI*u)),b+d*cos(v*tau)+(k===4?.005:0),c+d*sin(v*tau)-(k===4?.005:0)]
    })
  }
  grid(18,1,5,(u,v)=>{
    const [x,y,z]=profile(.178+.052*sin(u*PI)+.004*v,.435+2.42*u)
    return [side*x*1.014,y*1.023,z]
  })
  grid(10,1,1,(u,v)=>{
    const [x,y,z]=profile(.067*u,1.89+.045*v-.114*u)
    return [side*x*1.026,y*1.023,z-.0009]
  })
  grid(15,5,4,(u,v)=>{
    const r=.0031*(1.09-u)
    return [side*(.026+.112*u+.036*sin(PI*u)+r*cos(tau*v)),-.026-.044*u-.034*sin(u*PI)+r*sin(tau*v),-.462+.175*u*u]
  })
  for(const rear of [false,true]){
   grid(14,21,3,(u,v)=>{
     const [x,y,z]=profile((rear?.535:.192)+v*(rear?.141:.104),rear?2.548:1.925)
     const f=.79+.32*sin(PI*v)-.038*cos(13*tau*v)
     const wing=(rear?.092:.174)*f*u
     return [side*(x*.95+wing*(1.24-.39*u)),y-.42*wing-.032*u+.051*sin(PI*v)*u,z+(.42+.83*v)*wing+.018*u*u]
   })
  }
 }
 grid(11,29,3,(u,v)=>{
    const [x,y,z]=profile(.274+v*.397,.007)
    return [x+.026*u*sin(7*v),y-.015+(.07+.064*pow(1-v,3)-.007*sin(87*v))*u*pow(sin(PI*v),.38),z+.106*u]
 })
 // Forked tails have a scalloped trailing edge and two long tapered points.
 for(const d of [-1,1]){
   grid(18,26,3,(u,v)=>{
    const ray=.196+.17*sin(1.59*v)+.086*pow(v,3)-.004*cos(11*tau*v)+.038*sin(PI*v)
    return [.017*u*sin(PI*u+v*3.34)*d,d*(v*(.024+.181*pow(u,.96))-.004*u),.266+ray*u*(1-.084*v*v)]
   })
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(position,3))
 geom.setAttribute('chart',new T.Float32BufferAttribute(charts,3))
 geom.setIndex(indices);geom.computeBoundingSphere();geom.boundingSphere.radius+=.24
 const vertexShader=`
   uniform float timer;
   uniform float phase;
   attribute vec3 chart;
   varying vec3 patchInfo,worldPt;
   void main(){
     patchInfo=chart;
     float u=clamp(position.z+.476,0.,1.14);
     float f=timer*2.36+phase;
     float amp=.012+.153*u*u;
     float k=f-6.85*u;
     vec3 p=position;
     if(chart.z>2.5&&chart.z<3.5){
       float side=sign(position.x);
       p.y+=.071*chart.x*side*abs(p.x)*3.3*sin(f-2.7*chart.y+side*.22);
       p.x+=.012*chart.x*cos(10.*u+3.*chart.y-f);
     }
     p.x+=amp*sin(k);
     p.z-=.068*pow(u,3.)*(1.+.57*cos(2.*k));
     p.y+=.014*cos(k*.89);
     vec4 v=modelMatrix*vec4(p,1.);
     worldPt=v.xyz;
     gl_Position=projectionMatrix*viewMatrix*v;
   }`
 const fragmentShader=`
   uniform float timer,night,phase,visibility;
   uniform vec3 ink;
   varying vec3 patchInfo,worldPt;
   float H(vec2 p){vec3 r=fract(p.xyx*vec3(.1031,.0937,.1171));r+=dot(r,r.yzx+31.34);return fract((r.x+r.y)*r.z);}
   float noise2(vec2 p){
     vec2 a=floor(p),v=fract(p);v=v*v*(3.-2.*v);
     return mix(mix(H(a),H(a+vec2(1.,0.)),v.x),mix(H(a+vec2(0.,1.)),H(a+1.),v.x),v.y);
   }
   void main(){
     if(visibility<.004)discard;
     vec3 n=normalize(cross(dFdx(worldPt),dFdy(worldPt)));
     vec3 V=normalize(cameraPosition-worldPt);
     float edge=pow(clamp(1.-abs(dot(n,V)),0.,1.),2.);
     float x=patchInfo.x,y=patchInfo.y,kind=patchInfo.z;
     float h=worldPt.y*.373+timer*.49;
     float density=.26+.74*night;
     float bright=.86+.14*cos(1.7*timer+phase);
     float screen=worldPt.y*25.1-timer*4.;
     float mask=1.-smoothstep(.26,.65,fwidth(screen));
     float lines=mix(1.,.776+.224*sin(screen*6.2831853),mask);
     float sweep=pow(max(0.,1.-2.*abs(fract(h*.237)-.5)),29.);
     vec3 pearl=vec3(.77,.947,1.);
     vec3 col;
     float alpha;
     if(kind<.5){
       float g=sin(y*6.2831853);
       vec2 p=vec2(x*8.4+phase,g*1.21+cos(y*6.2831853));
       float dye=smoothstep(.49,.58,.69*noise2(p)+.31*noise2(p*2.48));
       dye=max(dye,.82*(1.-smoothstep(.035,.106,abs(x-.06)))*smoothstep(.45,.93,cos(y*6.2831853)));
       vec2 uv=vec2(x*33.,y*32.);
       vec2 q=fract(uv)-.5;
       q.x+=.5*mod(floor(uv.y),2.);
       q.x=fract(q.x+.5)-.5;
       float d=length(vec2((q.x+.26)*.91,q.y))-.503;
       float aa=max(.022,fwidth(d));
       float scales=(1.-smoothstep(.031,.031+aa,abs(d)))*(1.-smoothstep(.12,.83,fwidth(uv.y)));
       scales*=smoothstep(.17,.26,x)*(1.-smoothstep(.76,.937,x));
       col=mix(ink,pearl,dye*.77)*(.227+.215*abs(n.y)+.354*scales);
       col+=pearl*(.093*scales+.194*edge)+ink*(1.03*edge+.36*sweep);
       alpha=.932+.037*scales;
     }else if(kind<1.5){col=vec3(.004,.015,.049);alpha=.99;}
     else if(kind<2.5){col=vec3(1.,.424,.024)*1.56;alpha=1.;}
     else if(kind<3.5){
       float rib=pow(.5+.5*cos(y*6.2831853*17.),8.);
       float lace=pow(x,4.);
       col=mix(ink,.42*ink+.77*pearl,lace)*(.389+rib*.39+.71*lace+.36*edge);
       alpha=.336+.37*rib+.21*lace;
     }else{col=mix(ink,pearl,.65)*1.45;alpha=.90;}
     col*=lines*bright*(.93+.28*density);
     col+=sweep*ink*.292;
     gl_FragColor=vec4(col,alpha*visibility);
     #include <colorspace_fragment>
   }`
 const fish=[]
 const palette=[0xff470c,0x1798ff,0x47ffdc,0xff4575,0x99dcff]
 for(let i=0;i<12;i++){
   const material=new T.ShaderMaterial({
     uniforms:{...common,ink:{value:new T.Color(palette[i<2?i:(i+1)%5])},phase:{value:i*.81},visibility:{value:1}},
     transparent:true,depthWrite:true,side:T.DoubleSide,vertexShader,fragmentShader
   })
   const m=new T.Mesh(geom,material)
   m.scale.setScalar(i===0?13.06:i===1?8.1:1.23+rand()*1.52)
   m.renderOrder=6;root.add(m);fish.push(m)
 }
 // The street has its own shallow films of rainwater. Use the same active
 // camera and real signage as the eye pass, including both animated koi.
 // Outside this block the secondary target is not rendered.
 const mirror=new T.PerspectiveCamera(),matrix=new T.Matrix4(),dim=new T.Vector2(),ready={value:0}
 const map=new T.WebGLRenderTarget(2,2,{minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 const poolGeom=new T.PlaneGeometry(9.45,104,4,128)
 const pts=poolGeom.attributes.position
 for(let i=0;i<pts.count;i++){
   const v=point(pts.getY(i),pts.getX(i),6.265)
   pts.setXYZ(i,v.x,v.y,v.z)
 }
 const pool=new T.Mesh(poolGeom,new T.ShaderMaterial({
  uniforms:{...common,...scene.userData.weather.awnings?.uniforms,refView:{value:matrix},backdrop:{value:map.texture},ready,rain:scene.userData.weather.rain},
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
    varying vec2 st;
    varying vec4 proj;
    varying vec3 eyeRay;
    uniform mat4 refView;
    void main(){
      st=uv;vec4 p=modelMatrix*vec4(position,1.);
      eyeRay=cameraPosition-p.xyz;
      proj=refView*p;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
  fragmentShader:`
    varying vec2 st;
    varying vec4 proj;
    varying vec3 eyeRay;
    ${scene.userData.weather.awnings?.glsl||''}
    ${scene.userData.weather.awnings?.splash||'vec3 rainRings(vec3 p,float t,float s){ return vec3(0.); }'}
    uniform mat4 refView;
    uniform float timer,wet,night,rain,ready;
    uniform sampler2D backdrop;
    float hash21(vec2 p){
      vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1077,.1171));
      h+=dot(h,h.zxy+31.);
      return fract((h.x+h.y)*h.z);
    }
    float bias2(vec2 p){
      vec2 u=floor(p),v=fract(p);v=v*v*(3.-2.*v);
      return mix(mix(hash21(u),hash21(u+vec2(1.,0.)),v.x),
                 mix(hash21(u+vec2(0.,1.)),hash21(u+1.),v.x),v.y);
    }

    void main(){
      vec2 p=st-.5;
      float u=p.y*104.,v=p.x*9.45;
      float y=sin(timer*.236)*4.3;
      vec3 glow=vec3(1.,.14,.023)*exp(-.003*(u-y)*(u-y))+
             vec3(.047,.47,1.)*exp(-.0037*(u+12.+y)*(u+12.+y));
      float fringe=(1.-smoothstep(.41,.498,abs(p.x)))*(1.-smoothstep(.33,.49,abs(p.y)));
      vec2 coord=vec2(v,u);
      float noise=bias2(coord*vec2(.84,.29))*.56+bias2(coord*vec2(2.6,.76))*.28+.16*bias2(coord*7.5);
      float puddle=smoothstep(.53-.18*wet,.69-.17*wet,noise);
      float grain=bias2(coord*vec2(29.,18.))-.5;
      vec2 shift=vec2(.0037*grain+.0033*(noise-.5),.024*grain+.024*(bias2(coord*vec2(17.1,5.7))-.5));
      shift*=1.-.85*puddle;
      float amt=rain*wet*(.36+.61*puddle)*(1.-smoothstep(14.,26.,length(eyeRay)));
      vec3 wave=rainRings(cameraPosition-eyeRay,timer,amt);
      if(amt>.002){
        vec3 tilt=normalize(vec3(wave.x*.231,1.,wave.y*.231));
        vec3 deflect=reflect(-eyeRay,tilt)-reflect(-eyeRay,vec3(.0,1.,.0));
        vec4 stepUV=refView*vec4(deflect*.71,.0);
        vec2 rayDelta=stepUV.xy-proj.xy/max(.001,proj.w)*stepUV.w;
        shift+=clamp(rayDelta/max(.01,proj.w)*.5,-.035,.035);
      }
      vec2 uv=.5+.5*proj.xy/max(.001,proj.w)+shift;
      vec2 stepD=vec2(.00081,.0039)*(1.-.73*puddle);
      vec3 refl=texture2D(backdrop,uv).rgb*.50+.25*(texture2D(backdrop,uv+stepD).rgb+texture2D(backdrop,uv-stepD).rgb);
      float edge=max(abs(uv.x-.5),abs(uv.y-.5));
      float fresnel=pow(clamp(1.-normalize(eyeRay).y,0.,1.),2.);
      float energy=ready*wet*(.08+.54*fresnel)*(.33+.68*puddle)*(1.-smoothstep(.44,.503,edge));
      float band=exp(-.372*abs(v-1.21*sin(timer*.31)+.4*noise));
      refl*=1.+wave.x*.43+.31*wave.z;
      gl_FragColor=vec4(refl*energy+glow*band*(.004+.063*wet)*(.36+.64*night),fringe);
    }`
 }))
 pool.renderOrder=1;pool.material.forceSinglePass=true;root.add(pool)
 const normal=new V(),aim=new V(),cap=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4()
 // Only the projected rain film can sample the street mirror. Keep its
 // full pixel grid and clip rasterization to a padded rectangle. All eyes
 // (including a shifted aperture) use this same refView for their lookup.
 const filmClip=new T.Matrix4(),sx=new Float64Array(pts.count),sy=new Float64Array(pts.count)
 const reject=new Uint8Array(pts.count)
 // A shallow moving camera can resample the last street projection for
 // one live frame. The projective matrix travels with the rendered map;
 // water ripples, light spill and view-dependent Fresnel stay live.
 const lastFilm={eye:new V(),angle:new T.Quaternion(),projection:new T.Matrix4(),
   sun:new V(),offset:new T.Matrix4(),ready:false,pending:false}
 pool.onAfterRender=()=>{
   // Only reuse a render that was actually completed and seen.
   if(lastFilm.pending&&ready.value){
     lastFilm.pending=false
     lastFilm.ready=true
   }
 }
 function reuseFilm(){
   const prev=lastFilm
   const allowed=scene.userData.temporalFrame===true&&scene.userData.liveBudget<.82
   const valid=allowed&&prev.ready
   prev.pending=prev.ready=false
   if(!allowed)return false
   const now=timer.value,elapsed=now-prev.time,rain=scene.userData.weather.rain.value
   const eye=mirror.position,lens=mirror.projectionMatrix.elements
   // Near the ground, even a small translation can move a highlight.
   // Bound the parallax in mirror texels at the nearest reflector.
   const focal=.5*map.height*Math.abs(lens[5])
   const drift=Math.min(.12,1.65*(6.265-eye.y)/Math.max(1,focal))
   if(valid&&elapsed>0&&elapsed<=.085&&map.width===prev.w&&map.height===prev.h&&
      prev.x===lens[0]&&prev.y===lens[5]&&prev.u===lens[8]&&prev.v===lens[9]&&
      Math.abs(prev.angle.dot(mirror.quaternion))>.9999875&&eye.distanceToSquared(prev.eye)<=drift*drift&&
      (rain>.002)===(prev.rain>.002)&&Math.abs(rain-prev.rain)<.025&&Math.abs(wet.value-prev.wet)<.025&&
      Math.abs(night.value-prev.night)<.012&&(!sky?.sun||prev.sun.distanceToSquared(sky.sun)<.0002)){
     // Approximate the depth of the reflected facade at the light strip.
     // Reproject the pavement toward that layer, compensating translation
     // of the virtual eye while the retained projective view handles turns.
     const weight=9.2/(15.465-prev.eye.y)
     // Keep the translated projection inside the existing scissor guard.
     // Its maximum angular extent bounds the minimum positive clip w.
     const x=1.11+Math.abs(prev.u),y=1.16+Math.abs(prev.v)
     const near=(6.265-eye.y)/Math.hypot(1,x/prev.x,y/prev.y)
     const shift=weight*prev.eye.distanceTo(eye)
     if(near<=shift||.5*(prev.x+x)*shift/(near-shift)>.008+1/map.width||
        .5*(prev.y+y)*shift/(near-shift)>.009+1/map.height)return false
     prev.offset.makeTranslation((prev.eye.x-eye.x)*weight,(prev.eye.y-eye.y)*weight,(prev.eye.z-eye.z)*weight)
     matrix.multiplyMatrices(prev.projection,prev.offset)
     ready.value=1
     return true
   }
   prev.eye.copy(eye);prev.angle.copy(mirror.quaternion);prev.projection.copy(matrix)
   if(sky?.sun)prev.sun.copy(sky.sun)
   prev.time=now;prev.w=map.width;prev.h=map.height
   prev.x=lens[0];prev.y=lens[5];prev.u=lens[8];prev.v=lens[9]
   prev.rain=rain;prev.wet=wet.value;prev.night=night.value;prev.pending=true
   return false
 }
 function cropMirror(){
  if(reuseFilm())return false
  const p=pts.array,faces=poolGeom.index.array
  const m=filmClip.multiplyMatrices(matrix,pool.matrixWorld).elements
  // Noise can displace the taps by .0035 / .024 UV. Rain adds .035
  // on both axes, then the filter adds .00081 / .0039. Include the
  // .003 falloff beyond the texture edge and a conservative numeric guard.
  const shift=scene.userData.weather.rain.value>.002?.035:0
  const xPad=.016+shift,yPad=.041+shift
  const xmax=1+2*xPad,ymax=1+2*yPad
  for(let i=0,j=0;i<pts.count;i++,j+=3){
    const x=p[j],y=p[j+1],z=p[j+2]
    const w=m[3]*x+m[7]*y+m[11]*z+m[15]
    const f=1/Math.max(.001,w)
    const u=sx[i]=(m[0]*x+m[4]*y+m[8]*z+m[12])*f
    const v=sy[i]=(m[1]*x+m[5]*y+m[9]*z+m[13])*f
    reject[i]=(u<-xmax?1:u>xmax?2:0)|(v<-ymax?4:v>ymax?8:0)|(w<.064?16:0)
  }
  let loX=Infinity,loY=Infinity,hiX=-Infinity,hiY=-Infinity
  for(let j=0;j<faces.length;j+=3){
    const a=faces[j],b=faces[j+1],c=faces[j+2]
    if(reject[a]&reject[b]&reject[c]&15)continue
    // The homogeneous projection of a triangle with positive w is
    // bounded by its three projected vertices. Retain the whole map
    // for surviving triangles straddling the virtual near plane.
    if((reject[a]|reject[b]|reject[c])&16){map.scissorTest=false;return true}
    loX=Math.min(loX,sx[a],sx[b],sx[c]);hiX=Math.max(hiX,sx[a],sx[b],sx[c])
    loY=Math.min(loY,sy[a],sy[b],sy[c]);hiY=Math.max(hiY,sy[a],sy[b],sy[c])
  }
  if(hiX<loX)return false
  const w=map.width,h=map.height
  const x0=Math.max(0,Math.floor((loX*.5+.5-xPad)*w)-2)
  const x1=Math.min(w,Math.ceil((hiX*.5+.5+xPad)*w)+2)
  const y0=Math.max(0,Math.floor((loY*.5+.5-yPad)*h)-2)
  const y1=Math.min(h,Math.ceil((hiY*.5+.5+yPad)*h)+2)
  if(x1<=x0||y1<=y0)return false
  map.scissor.set(x0,y0,x1-x0,y1-y0)
  map.scissorTest=true
  return true
 }
 // The cropped volume is also a conservative mesh test. Keep the camera,
 // depth and viewport identical, so no samples shift at sub-pixel edges.
 const region=new T.Frustum(),rectView=new T.Matrix4(),bounds=new T.Sphere(),hidden=[]
 function omitOutside(m){
  if(!m.isMesh||!m.frustumCulled||m.children.length||!mirror.layers.test(m.layers))return
  if(m.isInstancedMesh||m.isSkinnedMesh||m.isBatchedMesh||m.boundingSphere!==undefined)return
  if(m.geometry.morphAttributes.position||!m.geometry.boundingSphere||!m.material)return
  if(m.material.isShaderMaterial||m.material.displacementMap||Array.isArray(m.material))return
  bounds.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld)
  // The custom panel shader animates small fish in bounded pond orbits.
  // Other architectural motion is sub-metre (foliage, flags).
  bounds.radius+=m.geometry.hasAttribute('panel')?10:1
  if(!region.intersectsSphere(bounds)){hidden.push(m);m.visible=false}
 }
 function cullMirror(){
  if(!map.scissorTest)return
  const {x,y,z:w,w:h}=map.scissor,W=map.width,H=map.height
  // Map the scissor to [-1, 1] while preserving the oblique depth row.
  rectView.set(W/w,0,0,(W-2*x)/w-1,0,H/h,0,(H-2*y)/h-1,0,0,1,0,0,0,0,1)
  rectView.multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse)
  region.setFromProjectionMatrix(rectView)
  scene.traverseVisible(omitOutside)
 }
 function reflect(renderer,cam,ocean){
  ready.value=0
  if(!root.visible||cam.position.y<6.36||cam.position.y>60||cam.position.distanceToSquared(location)>98*98)return
  const p=cam.position
  mirror.copy(cam,false)
  mirror.near=.064;mirror.far=325;mirror.updateProjectionMatrix()
  mirror.position.y=12.53-p.y
  cam.getWorldDirection(normal);normal.y*=-1
  if(normal.y<-.56)return
  mirror.up.setFromMatrixColumn(cam.matrixWorld,1);mirror.up.y*=-1
  mirror.lookAt(aim.copy(mirror.position).add(normal))
  mirror.updateMatrixWorld(true)
  const projection=mirror.projectionMatrix
  matrix.multiplyMatrices(projection,mirror.matrixWorldInverse)
  cap.setComponents(0,1,0,-6.286).applyMatrix4(mirror.matrixWorldInverse)
  clip.set(cap.normal.x,cap.normal.y,cap.normal.z,cap.constant)
  const m=projection.elements
  q.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14])
  const d=clip.dot(q)
  if(d<=.002)return
  clip.multiplyScalar(2/d)
  m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w
  mirror.projectionMatrixInverse.copy(projection).invert()
  renderer.getDrawingBufferSize(dim)
  const scale=Math.min(.54,746/Math.max(dim.x,dim.y))
  map.setSize(Math.max(1,Math.round(scale*dim.x)),Math.max(1,Math.round(scale*dim.y)))
  if(!cropMirror())return
  const previous=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate,vis=ocean.mesh.visible
  pool.visible=false;ocean.mesh.visible=false;renderer.shadowMap.autoUpdate=false
  try{
    if(!renderer.shadowMap.needsUpdate)cullMirror()
    renderer.setRenderTarget(map);renderer.render(scene,mirror);ready.value=1
  }finally{
    for(const m of hidden)m.visible=true
    hidden.length=0
    renderer.setRenderTarget(previous);renderer.shadowMap.autoUpdate=auto
    pool.visible=true;ocean.mesh.visible=vis
  }
 }
 const lights=new T.BufferGeometry(),xyz=[],seeds=[]
 for(let i=0;i<840;i++){
   const v=point((rand()-.55)*54,(rand()-.5)*9,9.5+18*rand())
   xyz.push(v.x,v.y,v.z);seeds.push(rand(),rand())
 }
 lights.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 lights.setAttribute('seed',new T.Float32BufferAttribute(seeds,2))
 const dust=new T.Points(lights,new T.ShaderMaterial({
  uniforms:common,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`
    attribute vec2 seed;
    uniform float timer;
    varying float bright,hue;
    void main(){
       float progress=fract(timer*(.088+.023*seed.y)+seed.x);
       bright=sin(progress*3.14159);hue=seed.y;
       vec3 p=position+vec3(.25*sin(seed.y*16.+timer),progress*3.6,0.);
       vec4 v=viewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*v;
       gl_PointSize=clamp((31.+33.*seed.y)/max(1.,-v.z),1.,8.);
    }`,
  fragmentShader:`
    varying float bright,hue;
    void main(){
     float r=length(gl_PointCoord-.5)*2.;
     float w=exp(-r*r*4.)*bright*bright;
     gl_FragColor=vec4(mix(vec3(.12,.68,1.),vec3(1.,.46,.09),hue),w*.76);
    }`
 }))
 dust.renderOrder=7;root.add(dust)
 root.traverse(m=>m.layers.set(1))
 // Route stays above traffic. The two large silhouettes move at different
 // depths. The smaller school flows through the gap between them.
 function agent(i,t){
   if(i===0)return [3.95*sin(t*.218),.81*cos(t*.305),17.67+.92*sin(t*.287+.3),.406+.214*cos(t*.199),.049*sin(.6*t),1]
   if(i===1)return [-14+4.6*cos(.217*t),-1.26*sin(.283*t),24.2+2.07*cos(t*.38),PI+.17*cos(.49*t),.1*sin(.67*t),1]
   const slot=(i-2)%5,band=i>=7,phase=.66*slot+1.7*band
   const s=((t*(band?2.52:2.78)+slot*6.51+31+band*1.86)%64+64)%64-32
   return [band?-s:s,(band?2.23:-1.56)+1.06*sin(t*.69+phase),band?21.8+1.8*sin(phase+.48*t):13.15+.85*sin(.65*t+1.26*i),band?PI:0,.205*cos(.65*t+.73*i),clamp((32-Math.abs(s))/5,0,1)*clamp((Math.abs((band?-s:s)-21)-4)/6,0,1)]
 }
 function update(t,cam){
   root.visible=cam.position.distanceToSquared(location)<218*218
   if(!root.visible)return
   timer.value=t;night.value=sky?.night||0
   for(let i=0;i<fish.length;i++){
     const [u,d,y,heading,dip,strength]=agent(i,t),m=fish[i]
     m.position.copy(point(u,d,y))
     m.rotation.set(dip,origin+u/rad+heading,.139*sin(.54*t+i),'YXZ')
     m.material.uniforms.visibility.value=strength
   }
 }
 function pose(i,t,narrow=0){
   const [u,d,h,yaw]=agent(0,t)
   if(i===1){
     const off=sin(yaw)*11.6+.91
     return {eye:point(u+off+10.8*narrow,11.39,17.831+.71*sin(.341*t)),aim:point(u-1.04,d+.36,h),fov:65+37*narrow}
   }
   if(i===2)return {eye:point(-31+1.6*sin(t*.21),-8.31,41.13+.91*sin(.31*t)),aim:point(-4,.25,15.97),fov:57+14*narrow}
   return {eye:point(22.42+6.96*narrow,4.98,10.12+.42*sin(t*.28)),aim:point(-4.11,.2,16.19),fov:55+19*narrow}
 }
 return {root,update,reflect,agent,point,pose,names:['游光长街','锦鲤近观','云端列队']}
}
