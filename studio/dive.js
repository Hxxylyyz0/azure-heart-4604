// A living patch of the same reef seen through the surface. Layer 6 contains
// the ray, turtle, coral and fishes. Layer 7 adds the water ceiling, medusae
// and plankton that are visible only below the interface.
function makeLagoon(T,scene,ocean,wildlife){
 const {sin,cos,PI}=Math,V=T.Vector3,rand=rng(31607),root=new T.Group(),center=new V()
 root.name='潜游 · 珊瑚海沟';root.visible=false
 scene.add(root)
 const maps=globalThis.stock||{},skies=scene.userData.envSkies||[]
 const u={time:{value:0},night:{value:0},sun:{value:new V(0,1,0)},warm:{value:0},
  uWind:scene.userData.weather.wind,storm:scene.userData.weather.rain,
  slope:{value:ocean.waveTile},sea:{value:maps.water||ocean.waveTile},
  bed:{value:maps.sand||ocean.waveTile},envBlend:{value:new V(.219,.974,0)},daylight:{value:skies[0]||null},amber:{value:skies[1]||null}}
 const dome=new T.Mesh(new T.SphereGeometry(1,184,108),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,depthTest:false,uniforms:u,
  vertexShader:`varying vec3 ray,field;
   uniform float time;
   ${ocean.waveSource}
   void main(){
    ray=position;
    // Ray/wave intersection at the very same crest as the surface pass.
    // Work at the angular mesh vertices so the pixel cost remains modest.
    float d=-cameraPosition.y/max(.13,ray.y);
    vec2 p=cameraPosition.xz+ray.xz*d;
    vec3 P=swellAt(p,time,d,field);
    vec2 shift=ray.xz*P.y/max(.21,ray.y)-P.xz+p;
    P=swellAt(p+shift,time,d,field);
    field.z=P.y;
    vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position=q.xyww;
   }`,
  fragmentShader:`
   varying vec3 ray,field;
   uniform sampler2D slope,sea,bed,daylight,amber;
   uniform vec3 sun;
   uniform vec3 envBlend;
   uniform float time,night,storm,warm,uWind;
   vec3 skyThrough(vec3 r){
    float angle=atan(r.x,-r.z);
    float h=asin(clamp(r.y,.001,.99998));
    vec2 uv=vec2((angle+.0027*time)*.15915494,h*.63661977);
    vec3 plate=mix(textureLod(daylight,uv+vec2(envBlend.x,0.),1.95).rgb,
                   textureLod(amber,uv+vec2(envBlend.y,0.),1.95).rgb,envBlend.z);
    vec3 light=max(vec3(.0),exp2((plate-.56)/.112)-.03125);
    return light/(.58+light);
   }
   void main(){
    vec3 v=normalize(ray);
    float t=time;
    float d=(field.z-cameraPosition.y)/max(.09,v.y);
    vec2 p=cameraPosition.xz+v.xz*d;
    mat2 broad=mat2(.96,.28,-.28,.96);
    mat2 slosh=mat2(.945,-.327,.327,.945);
    mat2 turn=mat2(.8,.6,-.6,.8);
    vec2 drift=p-.45*field.xy;
    vec4 a=texture2D(sea,(broad*drift-vec2(.14,1.93)*t)/38.7);
    vec4 b=texture2D(sea,(slosh*drift-vec2(-.12,1.1)*t+(a.rg-.5)*.17)/13.17);
    vec4 c=texture2D(sea,(turn*drift-vec2(-.12,.59)*t+(b.rg-.5)*.053)/3.78);
    vec2 capillary=texture2D(sea,(drift-vec2(.016,.297)*t+(c.rg-.5)*.015)/1.13).rg;
    vec2 chop=((a.rg-.5)*broad)*vec2(.179,.274)+((b.rg-.5)*slosh)*vec2(.138,.194)
             +((c.rg-.5)*turn)*.128+(capillary-.5)*.092;
    vec2 s=field.xy+chop*(.41+.62*uWind);
    vec3 n=normalize(vec3(-s.x,1.,-s.y));
    float up=max(0.,dot(n,v));
    float edge=clamp(.38*fwidth(up),.007,.043);
    float air=smoothstep(.666-edge,.68+edge,up);
    vec3 outgoing=refract(v,-n,1.333);
    vec3 reflected=reflect(v,n);
    vec3 key=normalize(sun);
    float l=clamp(dot(key,outgoing),0.,1.);
    vec3 down=refract(-key,vec3(0.,1.,0.),.75);
    float alignment=max(0.,dot(v,-down));
    vec3 voidBlue=mix(vec3(.0018,.038,.088),vec3(.001,.009,.027),night);
    vec3 lost=mix(vec3(.002,.112,.18),vec3(.001,.026,.053),night);
    vec3 scatter=mix(voidBlue,lost,smoothstep(-.48,.68,v.y));
    vec3 absorb=exp(-vec3(.342,.124,.082)*d);
    // Snell's window transmits the same sky plate and time as the air above.
    // Outside it, the viewer sees a distorted reflection of the sandy reef.
    vec3 sky=scatter;
    if(air>.001){
      vec3 photo=skyThrough(outgoing+vec3(.00001,.00001,.00001));
      sky=photo*vec3(.91,1.19,1.28)*(1.-.96*night);
      sky+=vec3(.018,.042,.064)*night;
      sky+=vec3(1.,.96,.89)*(pow(l,23.)*.51+pow(l,419.)*3.83)*(1.-night*.92);
      sky*=1.-.55*storm;
    }
    float path=(5.7+field.z)/max(.19,-reflected.y);
    vec2 floorP=p+reflected.xz*path;
    vec4 caustic=texture2D(slope,(floorP+vec2(-.39,-.19)*t)/12.56);
    vec3 stone=texture2D(bed,floorP/4.2).rgb;
    float net=caustic.w*.72+caustic.r*.62;
    float light=.37+.93*smoothstep(.31,1.,net);
    vec3 reef=stone*stone*vec3(.51,.99,1.14)*light*(1.-night*.89);
    reef=mix(scatter*.32,reef,exp(-.115*path));
    float face=dot(s,v.xz);
    float rim=smoothstep(.28,.78,up+.14*(a.b-.5));
    // Blue-green caustics in internally reflected waves. The sharp bands
    // follow the same normals that outline the sky through Snell's window.
    float fold=smoothstep(.14,.86,-reflected.y+.37*(a.b-.5)+.21*(b.b-.5));
    vec3 gleam=mix(vec3(.014,.384,.462),vec3(.003,.063,.099),night);
    reef+=gleam*(.49*fold+.27*rim+.09*net+.14*face);
    reef+=vec3(.002,.061,.069)*(caustic.b-.49)*(1.-.89*night);
    // A slight, optically dispersed edge to the transmitted window.
    vec3 passage=smoothstep(vec3(.666-edge),vec3(.68+edge),up+vec3(.0024,0.,-.0022));
    vec3 radiance=mix(reef,sky,passage);
    vec3 color=scatter*(1.-absorb)+radiance*absorb;
    float glitter=smoothstep(.67,.97,a.b+.17*b.b)*smoothstep(.12,.64,v.y);
    color+=vec3(.004,.046,.052)*glitter*(1.-.85*night);
    color+=vec3(.029,.178,.225)*pow(alignment,6.)*(1.-night*.87);
    color=mix(scatter*.84,color,smoothstep(.04,.34,v.y));
    color=mix(voidBlue*.8,color,smoothstep(-1.,-.11,v.y));
    // Integrate sunlight scattered by a short column of suspended matter.
    // All rays project along the refracted key light onto one moving surface
    // field. This keeps the crepuscular rays parallel in world coordinates.
    vec2 axis=down.xz/min(-.3,down.y);
    vec2 inlet=cameraPosition.xz-axis*cameraPosition.y;
    vec2 advance=v.xz-axis*v.y;
    float lengthEye=min(15.,d);
    float rays=0.;
    for(int j=0;j<8;j++){
      float f=(float(j)+.43)/8.;
      float at=f*f*lengthEye;
      vec2 footprint=inlet+advance*at;
      vec4 caustics=textureLod(slope,(turn*footprint-vec2(.37,.68)*t)/29.31,1.34+1.29*f);
      float energy=smoothstep(.493,.886,caustics.w*.46+.98*caustics.b);
      rays+=energy*(1.-.77*f);
    }
    rays*=smoothstep(.43,4.69,lengthEye)*(.175+.42*alignment);
    color+=vec3(.023,.116,.137)*rays*(1.-.91*night)*(1.-.73*storm);
    gl_FragColor=vec4(max(color,vec3(.0)),1.);
    #include <colorspace_fragment>
   }`
 }))
 dome.frustumCulled=false;dome.renderOrder=-1900;root.add(dome)
 // Bell, radial canals, oral arms and filamentous tentacles share a travelling
 // pulse. The arms follow the expansion instead of rotating as a solid body.
 function jellyGeometry(){
  const pos=[],tag=[],index=[]
  function vertex(x,y,z,kind,a,b){
    pos.push(x,y,z);tag.push(kind,a,b)
  }
  function quad(a,b){index.push(a,b,a+1,b,b+1,a+1)}
  for(let y=0;y<=22;y++)for(let i=0;i<=112;i++){
    const a=i*PI*2/112,b=y/22,q=b*1.69
    const r=sin(q)*(1+.044*sin(a*16)*b*b*b+.037*sin(a*8+.14)*b)
    vertex(r*cos(a),cos(q)*.782+.059*sin(a*16+.7)*b**6,r*sin(a),0,a,b)
    if(i<112&&y<22)quad(y*113+i,(y+1)*113+i)
  }
  for(let j=0;j<30;j++){
    const arms=j<6,a=PI*2*(arms?j/6:(j-6)/24)
    const r=arms?.15:.926,reach=arms?1.8+.43*sin(4*j):1.46+1.62*rand(),start=pos.length/3
    for(let k=0;k<=22;k++){
     const u=k/22,q=a+u*(arms?7.:1.)+.09*sin(j+u*22),w=(arms?.145:.012)*(1.01-u*.88)
     const x=cos(a)*(r+.21*u)+sin(q*2.54+1)*u*.12,z=sin(a)*(r+.32*u)+cos(q*3.13+.6)*u*.15
     const y=(arms?.37:-.026)-reach*u
     for(let col=0;col<2;col++){
      let side=col?1:-1
      vertex(x+side*w*cos(q),y+.025*side*sin(u*32),z+side*w*sin(q),arms?1:2,a,u)
     }
     if(k<22)quad(start+k*2,start+(k+1)*2)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('shape',new T.Float32BufferAttribute(tag,3))
  g.setIndex(index)
  return g
 }
 const gleam=new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:u,forceSinglePass:true,
   vertexShader:`
    attribute vec3 shape;
    uniform float time;
    uniform vec3 sun;
    varying vec3 form,tone;
    varying float phase,front,spark,rear;
    void main(){
      form=shape;tone=instanceColor;
      float axis=instanceMatrix[3].x+instanceMatrix[3].z*.716;
      float theta=axis*3.39+time*(1.82+.28*cos(axis));
      vec3 p=position;
      float b=shape.z;
      float delay=shape.x<.5?b*.95:1.+1.65*b;
      phase=.5+.5*sin(theta-delay);
      p.xz*=.86+.153*phase;
      p.y+=.16*phase*(1.-b);
      if(shape.x>.5){
        p.x+=b*(.41*sin(theta*.67-3.7*b)+.51*b);
        p.z+=b*.21*sin(1.31*theta-4.1*b);
      }
      vec4 wp=modelMatrix*instanceMatrix*vec4(p,1.);
      vec3 n=normalize(mat3(modelMatrix*instanceMatrix)*vec3(position.x,position.y*1.51,position.z));
      vec3 eye=normalize(cameraPosition-wp.xyz);
      front=abs(dot(n,eye));
      vec3 key=-refract(-normalize(sun),vec3(0.,1.,0.),.75);
      spark=max(.0,dot(n,normalize(eye+key)));
      rear=max(.0,dot(n,key));
      gl_Position=projectionMatrix*viewMatrix*wp;
    }`,
   fragmentShader:`
    uniform float time,night;
    varying vec3 form,tone;
    varying float phase,front,spark,rear;
    void main(){
      float a=form.y,b=form.z;
      float phaseA=16.*a+.21*sin(19.*b+.16*phase);
      float canals=pow(max(.0,cos(phaseA)),18.)*smoothstep(.1,.69,b);
      float threads=pow(max(.0,cos(phaseA*3.+1.4*sin(29.*b+4.*a))),13.)*b;
      float ripple=cos(112.*b+2.*sin(a*16.+.6*phase));
      float organ=abs(b-.29-.082*sin(4.*a));
      float rim=pow(1.-clamp(front,0.,1.),2.45);
      float border=smoothstep(.887,.997,b)*(.74+.26*sin(32.*a+.7));
      float veins=exp(-organ*53.)+.48*canals+.24*threads+.81*border+rim;
      float opacity=.144+.518*veins+.072*rear;
      float glimmer=.17+.27*phase+.57*veins+.16*rear+.021*ripple;
      float s=clamp(spark,.001,1.);
      float spec=pow(s,69.)*.75+.07*pow(s,16.);
      if(form.x>.5){
        opacity=mix(.45,.61,step(1.5,form.x))*(1.-pow(b,4.));
        glimmer=.42+.31*phase+.29*pow(abs(cos(a*2.+b*13.)),2.)+.116*sin(b*101.+.71);
        spec=0.;
      }
      vec3 gel=mix(tone,vec3(.84,.969,1.),.34-.18*night);
      vec3 color=gel*glimmer*(1.+night*.28)+vec3(.92,1.,1.)*spec*(1.-night*.85);
      gl_FragColor=vec4(max(color,vec3(0.)),clamp(opacity+.19*spec,0.,.94));
      #include <colorspace_fragment>
    }`
 })
 const jellies=new T.InstancedMesh(jellyGeometry(),gleam,21)
 jellies.renderOrder=8;jellies.frustumCulled=false
 const school=[],dummy=new T.Object3D()
 for(let i=0;i<jellies.count;i++){
   const side=i%2?1:-1,j=i%3
     let x=side*(3.25+rand()*6.4),z=4.71+rand()*2.26
     if(i===2){x=2.32;z=5.17}
   if(i>9){z=-7.7+rand()*2.66;x=12*rand()-6}
   const y=-2.06-rand()*.69,r=(i<4?.365:.202)+.147*rand()
   school.push({x,y,z,r})
   jellies.setColorAt(i,new T.Color([0x79efff,0xff9c65,0xab8efe,0x32edc9][i%4]))
 }
 root.add(jellies)
 // Suspended food, a few rising bubbles and a light veil of plankton.
 const dots=new T.BufferGeometry(),r=[]
 for(let i=0;i<3380;i++)r.push(rand()*37-18.5,rand(),rand()*32-16)
 dots.setAttribute('position',new T.Float32BufferAttribute(r,3))
 const dust=new T.Points(dots,new T.ShaderMaterial({
   uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   vertexShader:`
    uniform float time,night;
    varying float opacity,kind;
    void main(){
     vec3 p=position;
     float seed=fract(sin(position.x*.712+position.z*.301)*44.12);
     kind=step(.968,seed);
     p.y=mod(p.y*6.+time*(.038+kind*.34)*(.55+.45*seed),6.)-6.;
     p.x+=sin(time*.35+seed*6.+p.z)*.22;
     p.z+=sin(time*.44+seed*13.+position.x)*.13;
     vec4 eye=modelViewMatrix*vec4(p,1.);
     opacity=(.124+.34*seed)*(1.-smoothstep(4.7,13.,-eye.z))*smoothstep(.24,1.39,-eye.z);
     opacity*=smoothstep(.11,.58,-p.y)*smoothstep(-5.98,-5.44,p.y);
     opacity*=.74+.26*sin(time*1.15+4.*p.x)*sin(.511*time+3.*p.z);
     gl_Position=projectionMatrix*eye;
     gl_PointSize=min(22.,1.+(6.4+23.*kind)/max(.2,-eye.z));
    }`,
   fragmentShader:`
    varying float opacity,kind;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float f=length(p);
      float fleck=1.-smoothstep(.07,1.,f);
      float bubble=(.52+.29*p.y)*exp(-abs(f-.77)*11.);
      bubble+=1.71*exp(-length(p+vec2(.32,.48))*7.)+.48*exp(-length(p-vec2(.36,.49))*4.);
      gl_FragColor=vec4(.59,.93,1.,max(.0,opacity*mix(fleck,bubble,kind)));
    }`
 }))
 dust.frustumCulled=false;dust.renderOrder=17;root.add(dust)
 root.traverse(m=>m.layers.set(7))
 let site=null,stamp=0,pool=-1,inspectTime=0
 const poolNames=['海葵','海星','海胆']
 function examine(t,direct=-2){
   pool=direct===-2?(pool+2)%4-1:direct
   inspectTime=t
 }
 function closeView(t,narrow){
   const q=wildlife.tidePools[pool]
   if(!q)return null
   const [x,y,z]=q,phase=(t-inspectTime)*.164
   const a=[.285,-.13,.18][pool]+.151*sin(phase)
   const d=[1.759,1.49,1.927][pool]
   const aim=site.world(x,y,z)
   const eye=site.world(x+d*sin(a),-3.397+.019*cos(phase*1.611),z+d*cos(a))
   limit(eye)
   return {eye,aim,phase:poolNames[pool],fov:[16.6,17.4,14.96][pool]+13.55*narrow}
 }
 function enter(t,id=0){
   pool=-1
   site=wildlife.sites[id]||wildlife.sites[0];stamp=t
   center.copy(site.origin);root.position.copy(center);root.rotation.y=site.angle
 }
 function pose(t,narrow=0){
   if(pool!==-1){
     const shot=closeView(t,narrow)
     if(shot)return shot
   }
   const s=t-stamp,a=.117*s
   const x=2.32*sin(.739*a),z=8.74+.85*cos(a)
   const eye=site.world(x,-2.95+.18*cos(a*1.81),z)
   const aim=site.world(1.08+2.06*sin(.88*a+.52)+narrow*.62,-1.83+.155*sin(1.61*a),.69+.48*cos(a))
   return {eye,aim,fov:62}
 }
 function limit(p){
   // Soft boundaries keep the diver over the local reef, beneath the waves
   // and above the coral. Coordinates use the moving animal's site basis.
   const a=site.angle,c=cos(a),s=sin(a),d=p.x-center.x,f=p.z-center.z
   const x=clamp(d*c-f*s,-12.3,12.3),z=clamp(d*s+f*c,-10.,10.6)
   const core=clamp((Math.hypot(x*.638,z)-2.84)/1.76,0,1)
   const ground=wildlife.floor?.(x,z)??wildlife.bed?.(x,z)??-5
   const y=clamp(p.y,Math.max(-2.27-1.18*core,ground+.24),-1.43)
   p.copy(site.world(x,y,z))
 }
 function update(t,enabled){
   root.visible=enabled
   if(!enabled)return
   const sky=scene.userData.skyCycle
   u.time.value=t;u.night.value=sky.night;u.warm.value=sky.warmth;u.sun.value.copy(sky.light)
  scene.userData.skyExposure?.(u.daylight,u.amber,u.envBlend)
   for(let i=0;i<school.length;i++){
     const {x,y,z,r}=school[i]
     const a=t*.38+i*.8,b=t*.23+i*2.74
     let X=x+.41*sin(a),Z=z+.24*cos(.81*a)
     const manta=wildlife.rayPosition,turtle=wildlife.turtlePosition
     const influence=(p,limit)=>p?Math.max(0,1-Math.hypot(p.x-X,p.z-Z)/limit):0
     const f=influence(manta,6.95),g=influence(turtle,3.36)
     let level=y+.137*sin(2.4*a)+.144*cos(b)-1.24*f*f*(3-2*f)-.42*g
     // Biological clearance uses both the fin envelope and the reef top.
     const rock=wildlife.floor?.(X,Z)??-5.7
     const breathing=Math.max(.36,Math.min(1,(level-rock-.14)/(3.24*r)))
     level=Math.max(level,rock+.17+1.12*r)
     dummy.position.set(X,level,Z)
     dummy.rotation.set(.213*sin(b),.5*b,.21*cos(a))
     dummy.scale.set(r,r*breathing,r)
     dummy.updateMatrix();jellies.setMatrixAt(i,dummy.matrix)
   }
   jellies.instanceMatrix.needsUpdate=true
 }
 function render(cam,draw){
   ocean.prepareDive()
   const saved=cam.layers.mask
   try{cam.layers.set(6);cam.layers.enable(7);draw()}finally{cam.layers.mask=saved}
 }
 return {root,enter,pose,limit,update,render,examine,poolNames,get pool(){return pool}}
}
