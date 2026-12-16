// Short-range contact shading from the resolved depth. A half-size pass
// reconstructs a locally continuous tangent plane from the nearer of the two
// neighbours on each axis. The reconstruction pass rejects disocclusions.
function coastalOcclusion(T,pass,inputs,hdr){
 const rt=new T.WebGLRenderTarget(2,2,{depthBuffer:false,
   type:hdr?T.HalfFloatType:T.UnsignedByteType,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const pixel={value:new T.Vector2()},budget={value:1}
 const shader=pass({depthField:inputs.depthField,clip:inputs.clip,texel:inputs.texel,
    halfView:inputs.halfView,projectionScale:inputs.projectionScale,aoBudget:budget},`
  uniform highp sampler2D depthField;
  uniform vec2 clip,texel,halfView;
  uniform float projectionScale,aoBudget;
  float distTo(vec2 uv){
    float raw=textureLod(depthField,uv,0.).x;
    return (clip.x*clip.y)/max(clip.x,clip.y-raw*(clip.y-clip.x));
  }
  vec3 surfaceRay(vec2 p){return vec3((p*2.-1.)*halfView,-1.);}
  vec3 diffTo(vec2 p,vec2 delta,float z,vec3 view){
    float sampleDepth=distTo(p+delta);
    return (sampleDepth-z)*view+vec3(delta*halfView*2.*sampleDepth,0.);
  }
  vec3 closer(vec3 minusD,vec3 plusD){
    return abs(minusD.z)<abs(plusD.z)?-minusD:plusD;
  }
  float occlusion(vec2 uv,vec2 delta,vec3 N,vec3 view,float z,float invR2,float bias){
    vec2 snap=sign(delta)*floor(abs(delta)+.5)*texel;
    vec3 d=diffTo(uv,snap,z,view);
    float sq=dot(d,d);
    float integral=(dot(N,d)-bias)*inversesqrt(max(sq,.00000015));
    float w=max(0.,1.-sq*invR2);
    return max(integral-.047,0.)*w*w;
  }
  void main(){
    vec2 p=(floor(uv0/texel)+.5)*texel;
    vec3 view=surfaceRay(p);
    float z=distTo(p);
    if(z>905.||aoBudget==0.){
      gl_FragColor=vec4(0.,min(z,64000.),0.,1.);return;
    }
    vec2 sx=vec2(texel.x,0.),sy=vec2(0.,texel.y);
    vec3 dx=closer(diffTo(p,-sx,z,view),diffTo(p,sx,z,view));
    vec3 dy=closer(diffTo(p,-sy,z,view),diffTo(p,sy,z,view));
    vec3 n=cross(dx,dy);
    n*=inversesqrt(max(1.e-24,dot(n,n)));
    float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float phi=seed*.923;
    vec2 axis=vec2(cos(phi),sin(phi));
    float world=clamp(.238+z*.078,.192,8.85);
    float screen=clamp(world*projectionScale/z,4.3,56.);
    float radius=screen*z/projectionScale;
    float k=1./max(radius*radius,.000001);
    float bias=.17*z/projectionScale+.00026;
    float small=max(1.51,screen*(.084+.046*seed));
    float mid=screen*(.314-.111*seed);
    float large=screen*(.527+.154*seed);
    float total=0.;
    for(int i=0;i<4;i++){
      float w=occlusion(p,axis*small,n,view,z,k*3.5,bias)+occlusion(p,-axis*small,n,view,z,k*3.5,bias);
      w+=occlusion(p,axis*mid,n,view,z,k,bias)+occlusion(p,-axis*mid,n,view,z,k,bias);
      if(aoBudget>.74) w+=occlusion(p,axis*large,n,view,z,k,bias)+occlusion(p,-axis*large,n,view,z,k,bias);
      total+=w;axis=mat2(.707107,.707107,-.707107,.707107)*axis;
    }
    float a=total*(aoBudget>.74?.096:.121)*(1.-smoothstep(232.,892.,z));
    gl_FragColor=vec4(clamp(a,0.,.74),z,0.,1.);
  }`)
 const filter=`
  uniform sampler2D bayOcclusion;
  uniform vec2 bayPixel;
  uniform float bayWeight;
  vec2 bayMix(vec2 st,float z,float radius,float weight){
    vec2 a=texture2D(bayOcclusion,st).xy;
    float w=weight*(1.-smoothstep(.42,1.,abs(a.y-z)*radius));
    return vec2(a.x*w,w);
  }
  float bayContact(float z){
    if(bayWeight<.01||z>896.)return 1.;
    vec2 point=uv0/bayPixel-.5;
    vec2 t=fract(point);
    vec2 st=(floor(point)+.5)*bayPixel;
    float r=1./(.004+z*(5.27/projectionScale+.0026));
    vec2 w=.12+.76*t;
    vec2 v=bayMix(st,z,r,(1.-w.x)*(1.-w.y));
    v+=bayMix(st+vec2(bayPixel.x,0.),z,r,w.x*(1.-w.y));
    v+=bayMix(st+vec2(0.,bayPixel.y),z,r,(1.-w.x)*w.y);
    v+=bayMix(st+bayPixel,z,r,w.x*w.y);
    float a=v.x/(.068+v.y);
    return max(.38,1.-bayWeight*a);
  }
 `
 const gain={value:1}
 Object.assign(inputs,{bayOcclusion:{value:rt.texture},bayPixel:pixel,bayWeight:gain})
 const api={enabled:true,filter,render(draw,w,h,scale,diving,inside){
   const factor=scale>.73?2:3
   const rw=Math.ceil(w/factor),rh=Math.ceil(h/factor)
   if(rt.width!==rw||rt.height!==rh)rt.setSize(rw,rh)
   pixel.value.set(1/rw,1/rh)
   budget.value=api.enabled&&hdr?scale:0
   gain.value=budget.value>0?(diving?.45:(inside?.84:.94)):0
   if(gain.value>0)draw(shader,rt)
 }}
 return api
}
