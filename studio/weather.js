// Wind, swell and mist share a clock. Rendering is a pure function of that
// clock, so a paused scene, a screenshot and a video keyframe all agree.
function makeWeather(T,scene){
 const wind={value:1},rain={value:0},wet={value:.37},time={value:0}
 let index=1,anchor=0,timer=0
 const states=[[.55,0,.065],[1,0,.37],[1.22,1,1]],start=[...states[1]]
 function set(i,now=false){
  if(!Number.isInteger(i)||!states[i])return
  index=i;anchor=timer
  start[0]=wind.value;start[1]=rain.value;start[2]=wet.value
  if(now)anchor=-Infinity
  tick(timer)
 }
 function tick(t){
  timer=time.value=t
  let f=Math.min(1,Math.max(0,(timer-anchor)/2.2))
  f=f*f*(3-2*f)
  const dest=states[index]
  wind.value=mix(start[0],dest[0],f)
  rain.value=mix(start[1],dest[1],f)
  wet.value=mix(start[2],dest[2],f)
 }
 // Rain is fixed to the world, not the screen. Each drop wraps around
 // the camera on a large lattice and fades in before the leading edge.
 const spots=new T.BufferGeometry(),points=[],indices=[]
 const random=rng(63976)
 for(let i=0;i<3150;i++){
   const x=random(),y=random(),z=random(),w=random()
   points.push(x,y,z,x,y,z);indices.push(w,0,w,1)
 }
 spots.setAttribute('position',new T.Float32BufferAttribute(points,3))
 spots.setAttribute('taper',new T.Float32BufferAttribute(indices,2))
 const awnings=roofShelter(T,scene)
 const uniforms={...awnings.uniforms,clock:time,intensity:rain,dark:{value:0},shelter:{value:0}}
 const drops=new T.LineSegments(spots,new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
    ${awnings.glsl}
    uniform float clock,intensity,shelter;
    attribute vec2 taper;
    varying float opacity;
    void main(){
      float k=taper.x,h=taper.y;
      vec3 stride=vec3(.92+.68*k,-9.54-5.63*k,1.77);
      vec3 p=mod(position*29.+clock*stride-cameraPosition+14.5,29.)-14.5;
      p+=stride*.021*h;
      vec3 world=cameraPosition+p;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      float d=length(p);
      float awake=smoothstep(.51,1.09,world.y)*underSky(world,-.069);
      opacity=awake*smoothstep(.91+shelter,2.56+shelter,d)*(1.-smoothstep(10.,14.,d));
      opacity*=intensity*(.02+.204*h)*(.42+.57*k);
    }`,
  fragmentShader:`
   varying float opacity;
   uniform float dark;
   void main(){gl_FragColor=vec4(mix(vec3(.61,.84,1.),vec3(.356,.523,.771),dark),opacity);}`
 }))
 drops.layers.set(1);drops.renderOrder=1000;drops.frustumCulled=false
 drops.name='海上阵雨';drops.visible=false;scene.add(drops)
 function show(cam,indoor){
   drops.visible=rain.value>.002&&cam.position.y<410&&cam.position.y>0
   uniforms.dark.value=scene.userData.skyCycle?.night||0
   uniforms.shelter.value=indoor?2.36:0
 }
 const kit={set,tick,show,awnings,get index(){return index},wind,rain,wet,time}
 scene.userData.weather=kit
 return kit
}

// Local height above a rain receiver. Use only hard surfaces as occluders,
// leaving spaces between trees and between adjacent strips of glass open.
// The map follows a world-aligned grid with a 15 m overlap at its edge.
function roofShelter(T,scene){
 const midpoint=new T.Vector2(1e5,1e5)
 const uniforms={roofLine:{value:null},roofMidpoint:{value:midpoint},roofActive:{value:0}}
 const view=new T.OrthographicCamera(-44,44,44,-44,1,482)
 const stage=new T.Scene(),casters=[]
 const skin=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
 stage.matrixWorldAutoUpdate=false
 let prev=null,refreshes=0
 const glsl=`
   uniform highp sampler2D roofLine;
   uniform vec2 roofMidpoint;
   uniform float roofActive;
   float underSky(vec3 p,float lift){
     if(roofActive<.5)return 1.;
     vec2 d=(p.xz-roofMidpoint)*vec2(1./88.,-1./88.);
     float limit=max(abs(d.x),abs(d.y));
     if(limit>=.49)return 1.;
     float cover=480.-481.*textureLod(roofLine,.5+d,0.).r;
     float skylight=smoothstep(-.04,.087,p.y+lift-cover);
     return mix(skylight,1.,smoothstep(.416,.49,limit));
   }`
 // Two independent point processes, expressed in metres and seconds. Each
 // capillary pulse has an upwind crest, a trailing trough and a short crown.
 const splash=`
   vec3 rainImpact(vec2 m,float time,float footprint){
     vec2 tile=floor(m);
     vec3 s=fract(tile.xyx*vec3(.1031,.11369,.13787));
     s+=dot(s,s.yzx+19.71);
     vec3 seed=fract((s.xxy+s.yzz)*s.zyx);
     float clock=time*(.909+.61*seed.x)+seed.y*3.25;
     float age=fract(clock);
     if(age>=.824)return vec3(0.);
     vec2 change=fract(seed.zy+floor(clock)*vec2(.71991,.29891));
     vec2 q=fract(m)-(.317+.366*change);
     float r=length(q)+.0001;
     float width=.013+.032*age+.52*footprint;
     float size=.68+.32*fract(seed.z+.78*change.y);
     float u=(r-.29*sqrt(age)*size)/width;
     float envelope=(.54+.56*change.x)*smoothstep(.0,.068,age)*(1.-smoothstep(.07,.824,age));
     float cycle=u*exp2(-1.28*u*u)-.31*(u+2.4)*exp2(-1.03*(u+2.4)*(u+2.4));
     float spike=(1.-smoothstep(.014,.117,age))*(1.-smoothstep(.007,.043+footprint,r));
     return vec3(q/r*cycle*envelope,spike+.33*abs(cycle)*envelope);
   }
   vec3 rainRings(vec3 p,float time,float amount){
     vec2 stamp=fwidth(p.xz);
     float footprint=max(stamp.x,stamp.y);
     amount*=1.-smoothstep(.023,.137,footprint);
     if(amount<.001)return vec3(0.);
     amount*=underSky(p,.294);
     if(amount<.001)return vec3(0.);
     mat2 turn=mat2(.827,.5622,-.5622,.827);
     vec3 a=rainImpact(1.972*p.xz,time,1.972*footprint);
     vec3 b=rainImpact(2.317*(turn*p.xz)+.41,time*.919+91.617,2.317*footprint);
     b.xy=b.xy*turn;
     return (a+.73*b)*amount;
   }`
 function render(renderer,camera,rain){
   uniforms.roofActive.value=0
   if(rain<.002||camera.position.y>334||camera.position.y<.15)return
   if(!prev){
     const depth=new T.DepthTexture(704,704,T.UnsignedIntType)
     depth.minFilter=depth.magFilter=T.NearestFilter
     prev=new T.WebGLRenderTarget(704,704,{depthTexture:depth,format:T.RedFormat})
     prev.texture.generateMipmaps=false
     view.up.set(0,0,-1)
     scene.traverse(m=>{
       if(!m.isMesh||m.isInstancedMesh||m.isSkinnedMesh||m.userData.travels||
          m.material.transparent&&!m.material.userData?.shedsRain||!m.geometry.attributes.position)return
       const surface=m.material.userData?.coast
       const solid=m.material.userData?.shedsRain||m.userData.sunCast||['pier','quay','network','core','plaza','stone'].includes(surface)
       if(!solid&&!/^(中枢区 · [01236]$|中枢 · 街面细节|主桥拱肋 · |桥台 · |站前小径 · |岛上连廊 · )/.test(m.name))return
       let mesh=new T.Mesh(m.geometry,skin)
       mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=false
       mesh.matrixWorld=m.matrixWorld
       stage.add(mesh);casters.push([m,mesh])
     })
     uniforms.roofLine.value=depth
   }
   const x=camera.position.x,z=camera.position.z
   if(Math.max(Math.abs(midpoint.x-x),Math.abs(midpoint.y-z))>14.5){
     midpoint.set(Math.round(x/4)*4,Math.round(z/4)*4)
     view.position.set(midpoint.x,481,midpoint.y)
     view.lookAt(midpoint.x,0,midpoint.y);view.updateMatrixWorld()
     for(let [m,v] of casters){
       v.geometry=m.geometry
       v.visible=m.visible&&m.parent?.visible!==false&&m.parent?.parent?.visible!==false
     }
     const current=renderer.getRenderTarget()
     try{
       renderer.setRenderTarget(prev);renderer.clear();renderer.render(stage,view)
       refreshes++
     }finally{renderer.setRenderTarget(current)}
   }
   uniforms.roofActive.value=1
 }
 return {uniforms,glsl,splash,render,get refreshes(){return refreshes},get count(){return casters.length}}
}
