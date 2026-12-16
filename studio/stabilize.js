// World-space temporal reconstruction for live travel. The railway has its
// own motion transform. A train travelling through a curve must not leave its
// windows on the quay. Sky, water and moving objects have different confidence.
function temporalLens(T,scene,cam,pass,main,common,hdr){
 const history=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false}))
 const prev=new T.Matrix4(),proj=new T.Matrix4(),lastEye=new T.Vector3(),lastRotation=new T.Quaternion()
 const u={
   plate:{value:main.texture},oldFrame:{value:null},depthField:common.depthField,clip:common.clip,
   texel:common.texel,basis:common.basis,halfView:common.halfView,eyeCoord:common.eyeCoord,
   oldClip:{value:new T.Matrix4()},baseBlend:{value:0},railBasis:{value:new T.Vector4()}
 }
 const material=pass(u,`
   uniform sampler2D plate,oldFrame,depthField;
   uniform mat4 oldClip;
   uniform mat3 basis;
   uniform vec3 eyeCoord;
   uniform vec4 railBasis;
   uniform vec2 halfView,texel,clip;
   uniform float baseBlend;
   float grey(vec3 c){return dot(c,vec3(.239,.686,.075));}
   vec3 plateAt(vec2 uv){return sqrt(clamp(texture2D(plate,uv).rgb,vec3(.0),vec3(40.)));}
   void main(){
     vec3 c=plateAt(uv0);
     float d=texture2D(depthField,uv0).x;
     float z=clip.x*clip.y/max(.0001,clip.y-d*(clip.y-clip.x));
     vec3 ray=basis*vec3((uv0*2.-1.)*halfView,-1.);
     vec3 p=ray*z+eyeCoord;
     vec2 local=p.xz+vec2(870.,0.);
     float sea=1.-smoothstep(.7,1.6,abs(p.y));
     // At normal focal lengths the two passing cars can occupy most of
     // the image, while the buildings slide behind them.
     if(p.y>3.34&&p.y<8.22){
       float along=dot(local,vec2(railBasis.y,-railBasis.x));
       if(along>-57.3&&along<8.07&&abs(length(local)-870.)<1.638){
          p.xz=mat2(railBasis.z,-railBasis.w,railBasis.w,railBasis.z)*local-vec2(870.,0.);
       }
     }
     vec4 seen=oldClip*vec4(p,1.);
     vec2 uv=.5*seen.xy/max(.00001,seen.w)+.5;
     vec4 past=texture2D(oldFrame,clamp(uv,.0,1.));
     if(seen.w<=0.||max(abs(uv.x-.5),abs(uv.y-.5))>=.5||baseBlend<.001){
       gl_FragColor=vec4(c*c,z);return;
     }
     vec2 dx=vec2(texel.x,0.),dy=vec2(0.,texel.y);
     vec3 a=plateAt(uv0-dx),b=plateAt(uv0+dx),l=plateAt(uv0+dy),r=plateAt(uv0-dy);
     vec3 hi=max(c,max(max(a,b),max(l,r))),lo=min(c,min(min(a,b),min(l,r)));
     vec3 avg=(a+b+l+r)*.25;
     vec3 expand=.012+.065*(hi-lo);
     vec3 old=sqrt(max(vec3(.0),past.rgb));
     // Clip along the colour axis. Independent RGB clipping turns thin
     // amber lettering grey as it moves across a blue window.
     vec3 mid=.5*(hi+lo);
     vec3 frac=abs(old-mid)/(.5*(hi-lo)+expand);
     vec3 keep=mid+(old-mid)/max(1.,max(frac.r,max(frac.g,frac.b)));
     float discontinuity=abs(past.a-seen.w)/max(.12,.028*seen.w);
     float unsteady=smoothstep(.14,.8,abs(grey(old-c)));
     float motion=length((uv0-uv)/texel);
     float trust=mix(.742,.563,smoothstep(1.,16.,motion));
     trust*=1.-.69*smoothstep(.58,3.2,discontinuity);
     trust*=1.-.32*unsteady;
     trust*=1.-.39*sea;
     vec3 filtered=mix(c,keep,trust*baseBlend);
     filtered+=clamp(.156*(c-avg),vec3(-.043),vec3(.043))*(1.-sea*.71);
     gl_FragColor=vec4(max(vec3(.0),filtered)*max(vec3(.0),filtered),z);
   }`)
 let current=0,lastS=0,prior=0,index=0,valid=false
 const offsets=[[1,-3],[-1,3],[3,1],[-3,-1],[1,3],[-1,-3],[-3,1],[3,-1]]
 const api={enabled:true,material,reset(){valid=false},render}
 function render(w,h,stamp,drawScene,draw,output){
   const s=scene.userData.travelPosition??0
   if(!api.enabled||!hdr||!scene.userData.temporalFrame){valid=false;drawScene();return}
   const p=cam.projectionMatrix,e=p.elements,src=history[current],dest=history[1-current]
   const delta=(s-lastS)/870
   const discontinuity=!valid||src.width!==w||src.height!==h||Math.abs(stamp-prior)>.35||
     lastEye.distanceToSquared(cam.position)>74||Math.abs(lastRotation.dot(cam.quaternion))<.993||Math.abs(Math.sin(delta*.5))>.008
   if(discontinuity){index=0;valid=false}
   if(dest.width!==w||dest.height!==h)dest.setSize(w,h)
   u.railBasis.value.set(Math.cos(s/870),-Math.sin(s/870),Math.cos(delta),-Math.sin(delta))
   u.oldClip.value.copy(prev);u.oldFrame.value=valid?src.texture:main.texture
   u.baseBlend.value=valid?1:0
   proj.copy(p)
   try{
     if(valid){
       const q=offsets[index++%8]
       e[8]+=q[0]*.23/w;e[9]+=q[1]*.23/h
       cam.projectionMatrixInverse.copy(p).invert()
     }
     drawScene()
   }finally{
     p.copy(proj);cam.projectionMatrixInverse.copy(p).invert()
   }
   draw(material,dest)
   prev.multiplyMatrices(proj,cam.matrixWorldInverse)
   lastEye.copy(cam.position);lastRotation.copy(cam.quaternion)
   output.value=dest.texture;lastS=s;prior=stamp;current=1-current;valid=true
 }
 return api
}
