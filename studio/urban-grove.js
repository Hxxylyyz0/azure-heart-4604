// District planting in metres. Geometry is shared by all stems of one species.
// Branch, leaf, shore and flower colours come from the source tree's weather.
function makeUrbanGrove(T,scene,lightMap){
 if(!globalThis.stock?.canopies||!globalThis.stock?.surfaces||typeof bayBotany!=='function')return
 const sky=bayBotany(T,scene),V=T.Vector3,pi=Math.PI,tau=pi*2,c=Math.cos,s=Math.sin
 const v=(x=0,y=0,z=0)=>new V(x,y,z),Y=v(0,1,0),shift=(p,a,r,h)=>v(p.x+r*c(a),p.y+h,p.z+r*s(a))
 const sites=new WeakMap(),venues=[],trees=[],patches=[]
 const gardenTrees=[],shadeForms=Array.from({length:6},()=>[])
 const root=new T.Group();root.name='滨海城区 · 城市林地';scene.add(root)
 const rnd=rng(7785408),rr=(a,b)=>a+(b-a)*rnd()
 const plantMat=new T.ShaderMaterial({
  vertexColors:true,side:T.DoubleSide,
  uniforms:{...sky.u,branchPhoto:{value:globalThis.stock.canopies},
    barkScan:{value:globalThis.stock.surfaces},shadeGrid:lightMap,
    hazeColour:{value:scene.fog?.color||new T.Color(0xbad8ed)},groveHaze:{value:.00062}},
  vertexShader:`
   uniform float forestTime,forestWind;
   attribute vec2 species;
   centroid varying vec4 palette;
   centroid varying vec3 point,face;
   varying vec2 st;
   void main(){
     vec4 p=instanceMatrix*vec4(position,1.);
     float t=forestTime;
     float a=dot(p.xz,vec2(.65,.82))+p.y*.227;
     float swell=.71*sin(1.476*t+a)+.21*sin(2.32*t+2.41*a)+.124*cos(4.61*t-p.z*2.7);
     p.xyz+=vec3(1.,-.037,-.44)*swell*species.y*(.38+.62*forestWind);
     p=modelMatrix*p;
     point=p.xyz; face=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
     palette=vec4(color,species.x);
     #ifdef USE_INSTANCING_COLOR
      palette.rgb*=instanceColor;
     #endif
     st=uv;
     gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:`
   uniform sampler2D branchPhoto,shadeGrid;
   uniform highp sampler2DArray barkScan;
   uniform vec3 forestSun,forestKey,forestFill,hazeColour;
   uniform float forestNight,forestWet,forestGlow,groveHaze;
   centroid varying vec4 palette;
   centroid varying vec3 point,face;
   varying vec2 st;
   void main(){
     float id=palette.w,range=distance(cameraPosition,point);
     vec3 view=normalize(cameraPosition-point),n=normalize(face);
     vec3 material=palette.rgb;
     vec3 hue=vec3(0.);
     vec3 shade=texture2D(shadeGrid,(point.xz+vec2(2270.,1400.))/2800.).rgb;
     float sunView=mix(1.,shade.r,.39+.61*smoothstep(88.,258.,range))*shade.g*shade.b;
     float sky=.47+.53*sunView;
     float wet=forestWet;
     if(id<-.5){
       if(id> -1.5){
         vec3 ring=texture(barkScan,vec3(st,12.)).rgb;
         float stripe=sin(63.*st.x+1.6*sin(4.*st.y))*.084+.046*sin(143.*st.x+.46*st.y);
         float gain=1.+stripe*(1.-smoothstep(.008,.031,fwidth(st.x)));
         float bloom=texture(barkScan,vec3(st*vec2(1.31,.327)+vec2(point.y*.043,.328),10.)).g;
         float lichens=smoothstep(.563,.714,bloom+.093*ring.g);
         material*=mix(vec3(1.),vec3(.82,1.26,.78),lichens);
         float chip=smoothstep(.56,.71,ring.r);
         n=normalize(n+vec3(.07,-.15,.11)*(chip*.98+gain-.7));
         material*=pow(clamp(1.98*ring,.16,1.74),vec3(1.62))*gain*(1.-wet*.36);
       }else if(id> -2.5){
         float vein=sin(29.*st.x+2.1*sin(st.y*4.)+st.x*st.y*42.);
         material*=.76+.24*st.y+.081*abs(st.x)+.057*vein-.097*exp(-abs(st.x)*26.);
         hue+=material*(.097+.133*forestNight);
       }
       hue+=material*(forestFill*(.61+.23*n.y)+forestKey*sky*max(0.,dot(n,forestSun)));
     }else{
       float twin=1.-step(.45,abs(id-4.));
       vec2 tile=vec2(mod(id,4.),3.-floor(.25*id));
       vec4 raw=texture2D(branchPhoto,(tile+vec2(1.+twin,1.)*clamp(st,.008,.992))*.25);
       if(raw.a<.385-.206*smoothstep(62.,405.,range))discard;
       // Remove exposed stem ends at the thin lower rim of a broadleaf card.
       if(id<2.5&&st.y<.37&&raw.g<.93*raw.r&&raw.g<.324)discard;
       vec3 photo=pow(max(raw.rgb,vec3(.018)),vec3(2.1));
       if(abs(id-2.)<.4)photo=mix(photo,vec3(dot(photo,vec3(.37,.48,.15))),.29);
       else photo=mix(photo,vec3(dot(photo,vec3(.37,.50,.13))),.126);
       material*=photo;
       float nl=dot(n,forestSun);
       float front=smoothstep(-.26,.97,nl);
       float glow=pow(max(0.,-dot(view,forestSun)),3.5);
       float pearl=pow(max(0.,dot(reflect(-forestSun,n),view)),17.);
       float ig=clamp(.77+.21*st.y+.18*n.y,.48,1.13);
       hue+=material*(forestFill*ig+forestKey*sky*(.12+.89*front+.14*abs(nl)));
       hue+=material*forestKey*(.05+.56*glow)*vec3(1.07,1.,.64)*sky;
       hue+=forestKey*(pearl*(.019+.13*wet))*sky;
       hue*=1.-.11*wet;
     }
     float haze=1.-exp(-pow(range*groveHaze,2.));
     gl_FragColor=vec4(mix(hue,hazeColour,.92*haze),1.);
     #include <colorspace_fragment>
   }`
 })
 function kit(){
   const P=[],N=[],A=[],C=[],K=[],I=[]
   const tone=new T.Color()
   function dot(p,n,u,t,id,col,g=1,bend=0){
     tone.set(col)
     P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);A.push(u,t)
     C.push(tone.r*g,tone.g*g,tone.b*g)
     K.push(id,bend)
     return P.length/3-1
   }
   function quad(a,b,c,d){I.push(a,b,d,d,b,c)}
   function wood(path,radii,col,sides=6){
     let start=P.length/3,len=0
     const X=v(.23,.073,1.),Z=v(),axis=v(),off=v(),pt=v()
     for(let j=0;j<path.length;j++){
       const p=path[j]
       if(j)len+=p.distanceTo(path[j-1])
       axis.subVectors(path[Math.min(j+1,path.length-1)],path[Math.max(j-1,0)]).normalize()
       Z.crossVectors(axis,X).normalize();X.crossVectors(Z,axis).normalize()
       for(let k=0;k<=sides;k++){
         const a=k*tau/sides
         off.copy(X).multiplyScalar(c(a)).addScaledVector(Z,s(a))
         const w=radii[j]*(1.+.082*c(3*a+j*.54)+.091*s(2*a+.77)+.061*c(5.*a+.7*j))
         pt.copy(p).addScaledVector(off,w)
         const id=dot(pt,off,k/sides,len*3.4,-1,col,.46+.54*Math.min(1.,pt.y*5.))
         if(j&&k)quad(id-sides-2,id-sides-1,id,id-1)
       }
     }
   }
   function bough(p,w,h,a,lean,tile,col,light,normal,fold=0,wind=.044){
     const axis=v(c(a),0,s(a)),ahead=v(-s(a),0,c(a)),top=v(-s(a)*s(lean),c(lean),c(a)*s(lean))
     const steps=fold?2:1
     for(let j=0;j<=steps;j++)for(let i=0;i<=steps;i++){
       const u=i/steps,t=j/steps
       const span=(u-.5)*w
       const q=p.clone().addScaledVector(axis,span).addScaledVector(top,(t-.50)*h)
       q.addScaledVector(ahead,fold*w*(.077-.124*Math.abs(2*u-1)+.061*s(pi*t)))
       const n=normal.clone().addScaledVector(axis,(u-.5)*1.21).addScaledVector(top,(t-.5)*.68).normalize()
       const ix=dot(q,n,u,tile<3?.161+t*.835:t,tile,col,light*(.64+.42*t),wind*(.26+.71*t))
       if(i&&j)quad(ix-steps-2,ix-steps-1,ix,ix-1)
     }
   }
   function finish(){
     const g=new T.BufferGeometry()
     for(let [name,a,size] of [['position',P,3],['normal',N,3],['uv',A,2],['color',C,3],['species',K,2]])
       g.setAttribute(name,new T.Float32BufferAttribute(a,size))
     g.setIndex(I);g.computeBoundingSphere()
     return g
   }
   return {dot,wood,bough,quad,finish,triangle:(a,b,c)=>I.push(a,b,c)}
 }
 function treeForm(kind,lod){
   const {dot,wood,bough,quad,finish}=kit()
   const rand=rng(8561+kind*6183),r=(a,b)=>a+(b-a)*rand()
   const pine=kind===1,palm=kind===3,cherry=kind===2,willow=kind===5
   const bark=palm?0x88715a:pine?0x675342:cherry?0x654e4b:0x675747
   const leaf=cherry?0xf6d3ec:pine?0xbdcca9:kind===4?0xff9961:willow?0xd4cdad:0xc4c5ad
   const tip=pine?.946:palm?.725:cherry?.668:.723
   function stalk(t){
     const f=t/tip
     const irregular=(palm||pine)?.39:1.
     const bow=.017*s(f*5.2)+.006*s(f*17.34)
     return v((palm?.064:.026)*f*f+irregular*(.024*s(7.6*t)+.0047*s(21.*t)),t,(pine?.006:.031)*s(f*3.71)*f+bow*irregular)
   }
   const peak=stalk(tip)
   if(lod===2&&!palm){
     wood([v(),peak],[.028,.012],bark,3)
     {
       const p=v(.0,pine?.556:.682,0.)
       for(let i=0;i<3;i++)bough(p,pine?.513:cherry?.964:.896,pine?1.04:.753,i*1.05,.068*s(3.*i),pine?3:cherry?2:i%2,leaf,1.47,v(c(i),.73,s(i)).normalize())
     }
     return finish()
   }
   const n=lod===2?1:lod?4:11,W=palm?.022:pine?.023:cherry?.024:.027
   const trunk=[],wid=[]
   for(let j=0;j<=n;j++){
     const t=j/n
     trunk.push(stalk(t*tip));wid.push(W*(1.-t*.64+.72*Math.exp(-t*20)))
   }
   wood(trunk,wid,bark,lod?5:9)
   if(!lod)for(let j=0;j<5;j++){
     const a=j*2.4+.2,p=shift(v(),a,.046,.019),q=shift(v(),a,.095,-.001)
     wood([stalk(.118),p,q],[W*.86,W*.76,.0027],bark,5)
   }
   if(palm){
     const fronds=lod===2?7:lod?10:17,samples=lod===2?2:lod?4:8
     for(let j=0;j<fronds;j++){
       const a=j*2.39996,age=(j+.5)/fronds,len=.258+.166*age
       const t=v(-s(a),0,c(a))
       for(let i=0;i<=samples;i++){
         const u=i/samples,d=u*len
         const b=shift(peak,a,d,(.46-.21*age)*u-(.21+.24*age)*u*u)
         const N=v(c(a)*(.27+.58*u),.82-u*.38,s(a)*(.27+.58*u)).normalize()
         const steps=lod?1:2
         for(let k=0;k<=steps;k++){
           const x=2*k/steps-1,w=(.078+.017*age)*x
           const p=b.clone().addScaledVector(t,w)
           p.y-=Math.abs(w)*(.47+.29*u)
           const ix=dot(p,N,1.-u,k/steps,4,0xc3e59a,1.01-.52*age+.49*u,.125*u*u)
           if(i&&k)quad(ix-steps-2,ix-steps-1,ix,ix-1)
         }
       }
     }
     return finish()
   }
   if(pine){
     const levels=lod?4:8
     for(let j=0;j<levels;j++){
       const f=(j+.4)/levels,angle=j*2.3999
       const a=stalk(.226+.617*f)
       if(!lod&&j%2===0){
         const r=.239-.142*f
         shadeForms[kind].push([a,r,.192,r*.94,angle])
       }
       for(let k=0;k<(lod?3:5);k++){
         const b=angle+k*2.391,r0=.138*(1-f)+.031,pt=shift(a,b,r0,.054+.017*s(j+k)),n=v(c(b),.39,s(b)).normalize()
         if(!lod)wood([a,pt],[.007,.0018],bark,4)
         bough(pt,(.132+.165*(1.-f))*(lod?1.54:1),.338*(lod?1.33:1),b+pi*.5,.14+.07*c(b),3,leaf,1.31+.39*f,n,!lod)
         if(!lod&&k%2===0)bough(shift(pt,b,.049*(1.-f),-.015),.161,.137,b+1.72,.44,10,leaf,1.21,n)
       }
     }
     bough(stalk(.869),.203,.337,.13,.08,3,leaf,1.79,Y)
     if(!lod)shadeForms[kind].push([stalk(.869),.094,.123,.098,.47])
     return finish()
   }
   const limbs=cherry?7:willow?8:7
   for(let i=0;i<limbs;i++){
     const a=i*2.39996+r(-.26,.26),rise=i/(limbs-1)
     const reach=(cherry?.272:willow?.278:.235)*r(.87,1.04)*(1.-rise*.5)
     const foot=stalk(.288+rise*.267),joint=shift(foot,a+.27+r(-.26,.26),reach*r(.43,.56),r(.124,.179))
     const elbow=shift(joint,a-.45,reach*.34,.079+.036*rise)
     const tip=shift(elbow,a+.15,reach*.14,.019+.039*rise)
     const span=cherry?.37:willow?.384:.397
     const normal=v(c(a),.44+.46*rise,s(a)).normalize()
     if(lod)wood([foot,elbow],[.012,.004],bark,4)
     else{
       const knee=shift(foot,a-.073,reach*.15,.069)
       wood([foot,knee,joint,elbow,tip],[.0158,.0126,.0094,.0056,.0027],bark,7)
       const t=shift(joint,a+1.61,.059,.061)
       const q=shift(t,a+1.85,.049,.051)
       wood([joint,t,q],[.006,.0034,.0012],bark,5)
       bough(q,.166,.131,a+1.79,.11,cherry?2:i%2,leaf,1.1,normal,0)
     }
     if(willow){
       for(let j=0;j<(lod?1:3);j++){
         const u=a-.62+j*.62
         const center=shift(tip,u,.071,-.086+.048*s(j+a))
         bough(center,.184,.31+.089*c(j*2.3+a),u+pi*.5,.166,12,leaf,1.39,normal,!lod,.078)
       }
     }
     for(let b=0;b<(lod?1:3);b++){
       const len=(.077+.024*s(i+b*3.1))*(lod?.66:1.)
       const turn=a+(lod?-.29:b-1)*1.42
       const tip2=shift(tip,turn,len,.042+.064*c(b*2.13))
       if(!lod)wood([elbow,tip2],[.0047,.0013],bark,4)
       const wr=(lod?.557:span)*(.91+.057*c(b+i))
       if(!lod&&b===1)shadeForms[kind].push([tip2,wr*.527,willow?.211:.159,wr*.459,turn])
       const light=1.11+rise*.31+.17*c(i*1.76+b)
       const palette=kind===4?i%2?0xff9659:0xf9b665:leaf
       const tex=cherry?2:(i+b)%2
       bough(tip2,wr,wr*.91,turn+.71,-.4+.21*s(i),tex,palette,light,normal,!lod)
       bough(tip2,wr*.94,wr*.91,turn+2.02,.37,tex,palette,light*.98,normal,!lod)
       if(lod)bough(elbow,wr*.727,wr*.602,turn+1.58,1.03,tex,palette,light*.94,normal,0)
       if(!lod){
         const shoulder=shift(tip2,turn,.077,.041)
         bough(shoulder,.183,.196,turn+1.44,.04,cherry?2:b===1?0:9,palette,light*.97,normal,0,.064)
         bough(tip2,wr*.83,wr*.87,turn,.69,tex,palette,light*.79,normal,0)
       }
     }
   }
   if(!lod)shadeForms[kind].push([shift(peak,.1,.016,.082),.197,.162,.187,.51])
   for(let j=0;j<(lod?4:9);j++){
     const a=j*2.39996,top=shift(peak,a,.091,.064+.069*s(j))
     bough(top,.413,.36,a,.28*c(j),cherry?2:j%2,leaf,1.53,Y,!lod)
   }
   return finish()
 }

 // Smaller shrubs keep their own palettes. Flowers are folded around the
 // stamens, with colour concentrated at the tips and a pale petal throat.
 const petal=[0xfbc36b,0xf5b7cf,0xe26f95,0xf8f5e9,0xb4a1f8]
 function perennial(type,lod){
   const {bough,dot,wood,triangle,finish}=kit()
   const flower=type>1,fern=type===1
   const rand=rng(453+type*247),r=(a,b)=>a+(b-a)*rand()
   const baseColour=flower?0x94bf82:fern?0x92a872:0x799679
   const n=lod?3:fern?6:7
   for(let i=0;i<n;i++){
     const a=i*2.399,level=r(.28,.48)
     const p=shift(v(),a,lod?.04:rain(i),level)
     function rain(i){return .118+.093*c(i*3.42)}
     const width=(lod?1.21:.82)*(fern?.94:1.)
     const tex=fern?(i%3===0?11:14):i%3===0?0:i%2?8:9
     bough(p,width,(lod?1.17:.94)*(flower?.87:1.),a+1.68,fern?.47:-.23,tex,baseColour,r(1.17,1.55),v(c(a),.87,s(a)).normalize(),!lod,.034)
   }
   if(flower){
     const tone=petal[type-2]
     if(lod){
       for(let j=0;j<3;j++)bough(shift(v(),j*2.4,.168,.671),.68,.54,j*1.34,.41,2,tone,1.31,Y,0,.029)
     }else{
       const count=type===3?9:13
       for(let j=0;j<count;j++){
         const a=j*2.39996,R=.358*Math.sqrt((j+.13)/count)
         const center=shift(v(),a,R,.71+.13*c(j*1.73)+.11*(1.-R))
         const n=v(.61*c(a),.69+r(.06,.36),.54*s(a)).normalize()
         const X=v(n.z,0,-n.x).normalize(),Z=X.clone().cross(n).normalize()
         const size=r(.049,.088),p=(angle,scale,bend)=>center.clone().addScaledVector(X,c(angle)*size*scale).addScaledVector(Z,s(angle)*size*scale).addScaledVector(n,bend*size)
         const core=dot(center,n,.0,.0,-2,0xb95d11,.99,.012)
         wood([shift(v(),a,R*.49,.26),center],[.008,.004],0x669052,3)
         for(let k=0;k<6;k++){
           const theta=k*tau/6+.07*s(j)+.12
           const b=dot(p(theta-.47,.68,.17),n,-.63,.69,-2,tone,1.03,.012)
           const m=dot(p(theta,1.,.39),n,0.,1.,-2,tone,1.21,.012)
           const d=dot(p(theta+.47,.71,.137),n,.63,.71,-2,tone,.89,.012)
           const l=dot(p(theta-.285,.942,.317),n,-.38,.946,-2,tone,1.138,.012)
           const u=dot(p(theta+.265,.923,.364),n,.38,.922,-2,tone,1.028,.012)
           triangle(core,b,l);triangle(core,l,m);triangle(core,m,u);triangle(core,u,d)
         }
       }
     }
   }
   return finish()
 }
 const contacts=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,
   vertexShader:`varying vec2 u;varying float opacity;
     void main(){
       vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
       u=uv*2.-1.;opacity=1.-smoothstep(82.,172.,distance(cameraPosition,world.xyz));
       gl_Position=projectionMatrix*viewMatrix*world;
     }`,
   fragmentShader:`varying vec2 u;varying float opacity;
     void main(){
       float q=dot(u,u);
       float shade=(.34*exp(-q*6.)+.21*exp(-q*22.))*(1.-smoothstep(.63,1.,q));
       gl_FragColor=vec4(.005,.014,.009,opacity*shade);
     }`
 })
 const stamp=new T.Object3D(),shadeInk=new T.Color()
 const prototypes=[]
 function prototype(form,distance,material=plantMat){
   const levels=distance.map((limit,i)=>({size:limit*limit,mesh:null,geometry:form(i)}))
   const basket={levels,plants:[],material}
   prototypes.push(basket)
   return basket.plants
 }
 const grove=Array.from({length:6},(_,id)=>prototype(lod=>treeForm(id,lod),[54,161,727]))
 const mixes=Array.from({length:7},(_,id)=>prototype(lod=>perennial(id,lod),[33,156]))
 const print=prototype(()=>new T.PlaneGeometry(1,1).rotateX(-pi/2),[178],contacts)
 function place(bucket,p,yaw,w,height,d,tint){
   stamp.position.copy(p);stamp.scale.set(w,height,d);stamp.rotation.set(0,yaw,0);stamp.updateMatrix()
   const raw=new Float32Array(19)
   stamp.matrix.toArray(raw);raw[16]=tint.r;raw[17]=tint.g;raw[18]=tint.b
   bucket.push(raw)
 }
 function contact(p,w,d,spin=0,boost=.016){
   const shadow=p.clone();shadow.y+=boost
   place(print,shadow,spin,w,1,d,shadeInk.set(0xffffff))
 }
 function nursery(p,scale,type,yScale=1,shadow=false){
   const angle=rr(0,tau),w=scale*rr(.94,1.14)
   const hue=rr(.87,1.27)
   const color=shadeInk.setRGB(hue*rr(.89,1.24),hue,rr(.79,1.27))
   place(mixes[type],p,angle,w,scale*yScale,scale,color)
   if(shadow)contact(p,scale*2.17,scale*2.07,angle,.026)
 }
 // A camera can move freely between the outer and inner districts. Bin
 // instances in a 96 m grid. Repack only when crossing a two metre interval.
 const groups=[]
 function grow(){
   const block=96
   for(let bundle of prototypes){
     if(!bundle.plants.length)continue
     const cells=new Map()
     for(let sc of bundle.plants){
       const x=Math.floor(sc[12]/block),z=Math.floor(sc[14]/block),index=x*2048+z
       if(!cells.has(index))cells.set(index,{x:(x+.5)*block,z:(z+.5)*block,entries:[]})
       cells.get(index).entries.push(sc)
     }
     const reach=Math.sqrt(bundle.levels.at(-1).size)
     groups.push({cells:Array.from(cells.values()),levels:bundle.levels,span:(reach+69)**2})
     for(let [i,level] of bundle.levels.entries()){
       // Upper bound for any visitor in a grid cell. Count every neighbouring
       // bin that might be reached from that cell, even diagonally.
       let max=bundle.plants.length
       if(level.size<190*190){
         const side=Math.ceil(Math.sqrt(level.size)/block),cap=new Map()
         max=0
         for(let [key,cell] of cells.entries())for(let dx=-side;dx<=side;dx++)for(let dz=-side;dz<=side;dz++){
           const code=key+2048*dx+dz,n=(cap.get(code)||0)+cell.entries.length
           cap.set(code,n)
           if(n>max)max=n
         }
       }
       const mesh=level.mesh=new T.InstancedMesh(level.geometry,bundle.material,max)
       mesh.boundingSphere=new T.Sphere(v(),Math.sqrt(level.size)+12.)
       mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
       mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage)
       mesh.name=bundle.material===contacts?'枝下阴影':'街区植被 · '+(i+1)
       mesh.frustumCulled=false
       mesh.visible=false;mesh.count=0
       if(bundle.material===contacts)mesh.renderOrder=1
       root.add(mesh)
     }
     bundle.plants.length=0
   }
 }
 function drawPlants(eye){
   const x=eye.x,y=eye.y,z=eye.z
   for(let {cells,levels,span} of groups){
     for(let {mesh} of levels)mesh.count=0
     for(let cell of cells){
       const ax=cell.x-x,az=cell.z-z
       if(ax*ax+az*az>span)continue
       for(let plant of cell.entries){
         const dx=plant[12]-x,dy=plant[13]-y,dz=plant[14]-z,d=dx*dx+dy*dy+dz*dz
         for(let {mesh,size} of levels){
           if(d>=size)continue
           const k=mesh.count++
           const transforms=mesh.instanceMatrix.array,palette=mesh.instanceColor.array
           for(let j=0;j<16;j++)transforms[k*16+j]=plant[j]
           palette[k*3]=plant[16];palette[k*3+1]=plant[17];palette[k*3+2]=plant[18]
           break
         }
       }
     }
     for(let {mesh} of levels){
       mesh.visible=mesh.count>0
       if(mesh.visible){
         const m=mesh.instanceMatrix,col=mesh.instanceColor
         if(m.clearUpdateRanges){m.clearUpdateRanges();col.clearUpdateRanges()}
         m.addUpdateRange?.(0,mesh.count*16);col.addUpdateRange?.(0,mesh.count*3)
         m.needsUpdate=col.needsUpdate=true
         mesh.boundingSphere.center.copy(eye)
       }
     }
   }
 }
 // The district depth atlas is built before the first frame. A few open
 // lobes per tree project broken shadows, with no rectangular leaf shadows.
 function shadowBranches(){
   const shadow=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
   const blocks=new Map()
   const seed=new T.IcosahedronGeometry(1).attributes.position
   for(const {p,h,kind,w} of trees){
     const key=Math.floor(p.x/351)*2048+Math.floor(p.z/351)
     if(!blocks.has(key))blocks.set(key,[])
     const verts=blocks.get(key),pine=kind===1,palm=kind===3
     function hull(x,y,z,X,H,Z){
       for(let i=0;i<seed.count;i++)verts.push(p.x+x+X*seed.getX(i),p.y+y+H*seed.getY(i),p.z+z+Z*seed.getZ(i))
     }
     const yaw=p.x*.102+p.z*.353
     for(let i=0;i<(pine?2:3);i++){
       const a=i*2.4+yaw,d=pine?0:(palm?.14:.176)*w,W=(pine?.211-i*.04:palm?.136:.207)*w
       hull(c(a)*d,h*((pine?.48:.604)+i*(pine?.22:.072)),s(a)*d,W,(pine?.308:palm?.126:.188)*h,W*.87)
     }
     const r=.017*h
     verts.push(p.x-r,p.y,p.z,p.x+r,p.y,p.z,p.x,p.y+h*.67,p.z)
     verts.push(p.x,p.y,p.z-r,p.x,p.y,p.z+r,p.x,p.y+h*.67,p.z)
   }
   for(let verts of blocks.values()){
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
     const o=new T.Mesh(g,shadow)
     o.name='行道树投影';o.userData.sunCast=true;o.layers.set(29)
     root.add(o)
   }
 }

 // Building and clinic gardens use the same directional depth field as
 // the streets. Match the branching points and rotation of each real tree,
 // rather than projecting rectangular alpha cards into the depth texture.
 // An indexed, faceted canopy keeps gaps between the branches in low light.
 function shadeRoofs(){
   const blocks=new Map(),shadow=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
   const near=[],picked=new Set()
   function remember(p){
     const key=Math.floor(p.x/6)*10000000+Math.floor(p.z/6)*1000+Math.floor(p.y/3)
     if(picked.has(key))return
     picked.add(key)
     near.push(p.x,p.y,p.z)
   }
   for(const {p,w,h,angle,kind,shrub} of gardenTrees){
     const key=Math.floor(p.x/351)*2048+Math.floor(p.z/351)
     if(!blocks.has(key))blocks.set(key,{pos:[],index:[]})
     const {pos,index}=blocks.get(key)
     const a=w*c(angle),b=w*s(angle)
     function point(x,y,z){
       const j=pos.length/3
       pos.push(p.x+x*a+z*b,p.y+h*y,p.z-x*b+z*a)
       return j
     }
     function tuft(p,W,H,D,turn){
       const hi=point(p.x,p.y+H,p.z),lo=point(p.x,p.y-H,p.z),start=lo+1
       // Slightly skew the four corners so adjacent leaf clusters have
       // distinct profiles even when seen directly from the sun.
       for(let k=0;k<4;k++){
         const az=turn+k*pi*.5
         const q=point(p.x+W*c(az),p.y+(k%2?.094:-.071)*H,p.z+D*s(az))
         const next=k===3?start:q+1
         index.push(hi,next,q,lo,q,next)
       }
     }
     if(shrub){
       tuft(v(0,.42,0),.407,.36,.39,angle)
       continue
     }
     remember(p)
     const stem=(x,z)=>{
       const i=point(-x,0,-z)
       point(x,0,z);point(x*.52,.64,z*.52);point(-x*.52,.64,-z*.52)
       index.push(i,i+1,i+2,i+2,i+3,i)
     }
     stem(.038,0);stem(0,.038)
     for(const [q,r,height,d,turn] of shadeForms[kind])tuft(q,r,height,d,turn)
   }
   // The clinic's original 18 trees already belong to the street shadow
   // meshes. Include their roots as receivers but never cast them twice.
   for(const {p} of trees)if(p.y>14)remember(p)
   let triangles=0,bytes=0
   for(const {pos,index} of blocks.values()){
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
     g.setIndex(index);g.computeBoundingSphere()
     const o=new T.Mesh(g,shadow)
     o.name='屋顶树投影';o.userData.sunCast=true;o.layers.set(29)
     root.add(o)
     triangles+=index.length/3
     bytes+=g.index.array.byteLength+g.attributes.position.array.byteLength
   }
   root.userData.roofShade={trees:gardenTrees.filter(g=>!g.shrub).length,shrubs:gardenTrees.filter(g=>g.shrub).length,
     receivers:near.length/3,parts:blocks.size,triangles,bytes}
   gardenTrees.length=0
   const samples=new Float32Array(near)
   // Keep the original shadow range on the ground and in high aerial
   // views. The influence falls gradually between 28 and 58 m away. A
   // camera below the garden or looking away favours the usual target.
   scene.userData.roofFocus=(eye,forward)=>{
     if(eye.y<14||eye.y>238)return 0
     let closest=58*58
     for(let j=0;j<samples.length;j+=3){
       const y=samples[j+1]-eye.y
       if(y>4||y< -58)continue
       const x=samples[j]-eye.x,z=samples[j+2]-eye.z
       const d=x*x+y*y+z*z
       if(d>=closest)continue
       const along=Math.max(0,x*forward.x+y*forward.y+z*forward.z)
       closest=Math.min(closest,d+1.18*(d-along*along)+214*Math.max(0,y)**2)
     }
     const k=Math.min(1,(58-Math.sqrt(Math.max(0,closest)))/30)
     return k*k*(3-2*k)
   }
 }
 function begin(P,kind,id,Y,sector){
   const site={P,kind,id,Y,sector}
   sites.set(P,site);venues.push(site)
 }
 function addTree(P,x,y,z,h,kind=0){
   const site=sites.get(P),p=P(x,y,z),park=site?.kind==='park'&&y<6.52
   const wide=park&&Math.abs(x)>3&&Math.abs(z)>4
   const height=(kind===1?.907:1.)*h*(wide?rr(1.08,1.23):rr(.958,1.029))
   let spread=h*(wide?rr(1.01,1.18):site?rr(.795,.97):rr(.774,.933))
   if(kind===1)spread*=.983
   if(kind===2&&site?.kind==='school')spread*=1.07
   if(site?.kind==='school'&&x< -31)spread=Math.min(spread,5.52)
   if(!site&&y>7)spread=Math.min(spread,4.84)
   const pigment=rr(.76,1.22)
   const tint=shadeInk.setRGB(rr(.91,1.27)*pigment,pigment,rr(.86,1.23)*pigment)
   place(grove[kind],p,rr(0,tau),spread,height,spread,tint)
   trees.push({p,h:height,kind,w:spread})
   const soil=p.clone()
   if(park&&y<6.32)soil.y+=.018
   contact(soil,1.67+h*.42,1.68+h*.34,rr(0,tau))
   if(y>9.)return true
   if(site&&kind!==1&&kind!==3)leafFall(site,x,y,z,h,kind)
   const species=kind===2?1:kind===3?0:1
   const thick=park?10:site?7:4
   for(let j=0;j<thick;j++){
     const a=j*2.4+x*.74+z*.81,d=rr(.27,park?.86:.66)
     const q=shift(soil,a,d,-.015)
     nursery(q,rr(.41,park?1.03:.73),j%3?species:0,rr(.53,.83),j===0)
   }
   return true
 }
 function addBed(P,x,y,z,width,d,hue=9,style=0){
   const site=sites.get(P)
   if(style===1&&(!site||y>7.673||width>3.12))return false
   const species=hue===10?3:hue===14?4:hue===15?6:hue===11?2:0
   const strip=style===0,n=strip?Math.ceil(d/.58):Math.max(3,Math.ceil(width*1.43))
   const bottom=strip?y+.119:site?.kind==='park'&&Math.abs(z)<43?site.Y+.017:Math.abs(z)>43?6.59:y-.21
   const size=strip?.88:.94
   for(let j=0;j<n;j++){
     const f=(j+.5)/n-.5
     const u=(strip?rr(-.09,.09):f*width*.833),q=strip?f*d:rr(-.19,.19)
     const spot=P(x+u,bottom-.017,z+q)
     const pick=(j%5===0&&species>1)?0:species
     nursery(spot,size*rr(.74,1.16),pick,rr(.74,1.11),true)
     if(j%2||strip)nursery(P(x+u+(strip?(j%2?.24:-.21):.21),bottom-.01,z+q-.11),rr(.46,.7),1,.83)
   }
   return true
 }
 // A dark, weathered coping separates slab paving from the planted beds.
 // The clipped corners follow the dimensions of the cast concrete plinth.
 // Fallen petals sit just above the turf. Pigment and density vary by species.
 const dropMat=new T.ShaderMaterial({
   vertexColors:true,side:T.DoubleSide,uniforms:sky.u,
   vertexShader:`
     uniform vec3 forestFill,forestSun,forestKey;
     centroid varying vec3 tint;
     void main(){
       vec3 p=position;
       tint=color*(forestFill+forestKey*max(.12,forestSun.y)*.76);
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:`
     centroid varying vec3 tint;
     void main(){
       gl_FragColor=vec4(tint,1.);
       #include <colorspace_fragment>
     }`
 })
 function leafFall(site,x,y,z,h,form){
   const flower=form===2
   const seed=rng(5071+Math.abs(Math.round(x*61+z*147)))
   const ink=new T.Color(),{P,sector}=site,park=site.kind==='park'
   const count=flower?51:22
   const bank=site.litter||(site.litter={pt:[],ink:[],indices:[]})
   const top=park?site.Y+.029:y+.012
   for(let j=0;j<count;j++){
     const a=seed()*tau,r=(.19+.81*Math.sqrt(seed()))*(park?2.19:1.62)
     const xx=x+c(a)*r,zz=z+s(a)*r
     if(park&&!room(xx,zz,sector,.088))continue
     if(!park&&r>1.49)continue
     const petal=flower&&seed()<.77
     const length=petal?.026+.023*seed():.032+.026*seed()
     const t=seed()*tau,tilt=seed()*.17
     const p=(q,d,l)=>P(xx+length*(q*c(t)-d*s(t)),top+length*l,zz+length*(q*s(t)+d*c(t)))
     const tip=p(1,0,tilt),base=p(-1,0,.0),ridge=p(-.15,0,.136)
     const A=p(petal?.38:-.15,petal?.64:.42,.04),B=p(petal?.28:-.07,petal?-.7:-.36,.019)
     const tint=petal?(seed()<.42?0xe4b1bc:0xe8d4d9):form===4?0xb16e41:seed()<.61?0x7a6b32:0x556833
     ink.set(tint).multiplyScalar(.66+.53*seed())
     const k0=bank.pt.length/3
     bank.indices.push(k0,k0+1,k0+2,k0+1,k0+3,k0+2,k0+3,k0+4,k0+2,k0+4,k0,k0+2)
     for(let pt of [base,A,ridge,tip,B]){
       bank.pt.push(pt.x,pt.y,pt.z)
       const k=pt===ridge?.78:1.
       bank.ink.push(k*ink.r,k*ink.g,k*ink.b)
     }
   }
 }
 function floorSkin(site){
   const bank=site.litter
   if(!bank?.pt.length)return
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(bank.pt,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(bank.ink,3))
   geo.setIndex(bank.indices)
   const group=new T.Mesh(geo,dropMat)
   group.name='风吹落叶与花瓣';root.add(group)
   patches.push({group,base:site.P(0,6.5,0),range:97*97})
   site.litter=null
 }
 function clippedBed(site,x,y,z,w,d){
   const P=site.P
   if(!site.edges)site.edges=[]
   const verts=site.edges
   function edge(offset,bump){
     const X=w*.5-offset,Z=d*.5-offset,k=.68-.586*offset
     return [[-X+k,-Z],[X-k,-Z],[X,-Z+k],[X,Z-k],[X-k,Z],[-X+k,Z],[-X,Z-k],[-X,-Z+k]].map(q=>P(x+q[0],y+bump,z+q[1]))
   }
   const outside=edge(-.022,-.086),lip=edge(-.022,.067),face=edge(-.009,.078),inner=edge(.143,.078),wall=edge(.149,-.001),base=edge(.144,.006)
   function tri(a,b,c,d){
     for(let p of [a,b,c])verts.push(p.x,p.y,p.z,d)
   }
   function rim(a,b,id){
     for(let j=0;j<8;j++){
       let k=(j+1)%8
       tri(a[j],a[k],b[k],id);tri(a[j],b[k],b[j],id)
     }
   }
   rim(outside,lip,.47);rim(lip,face,.78);rim(face,inner,1.);rim(inner,wall,.35)
   for(let j=1;j<7;j++)tri(base[0],base[j],base[j+1],0.)
 }
 const surfaceMat=new T.ShaderMaterial({
   uniforms:{...sky.u,scan:{value:globalThis.stock.surfaces}},
   side:T.DoubleSide,
   vertexShader:`
     attribute float styleCode;
     varying float stone;
     varying vec3 point;
     void main(){stone=styleCode;point=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
   `,
   fragmentShader:`
     uniform highp sampler2DArray scan;
     uniform vec3 forestSun,forestFill,forestKey;
     varying vec3 point;
     varying float stone;
     void main(){
       vec3 base;
       if(stone>.01){
         vec3 dust=texture(scan,vec3(point.xz*.576+point.y*.39,4.)).rgb;
         base=vec3(.246,.224,.182)*stone*(.25+dust*1.52);
       }else{
         vec3 grass=texture(scan,vec3(point.xz*.562,9.)).rgb;
         vec3 soil=texture(scan,vec3(point.xz*.143,10.)).rgb;
         float green=smoothstep(.38,.56,soil.g);
         base=mix(vec3(.084,.062,.029),vec3(.075,.149,.049),green)*pow(clamp(grass*2.,.33,1.66),vec3(2.));
       }
       vec3 rgb=base*(forestFill+forestKey*max(.16,forestSun.y));
       gl_FragColor=vec4(rgb,1.);
       #include <colorspace_fragment>
     }`
 })
 function beds(site){
   let vertices=site.edges
   if(!vertices?.length)return
   const attr=new T.InterleavedBuffer(new Float32Array(vertices),4),geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.InterleavedBufferAttribute(attr,3,0))
   geo.setAttribute('styleCode',new T.InterleavedBufferAttribute(attr,1,3))
   const group=new T.Mesh(geo,surfaceMat)
   group.name='花池 · 石沿与腐殖土';root.add(group)
   patches.push({group,base:site.P(0,6.5,0)})
   site.edges=null
 }
 function addTurf(P,x,y,z,w,d){
   clippedBed(sites.get(P),x,y,z,w,d)
   const n=Math.floor(Math.min(85,w*d*1.75)),angle=rr(0,tau)
   for(let j=0;j<n;j++){
     const a=j*2.39996+angle,l=rr(.46,1.004)
     const dx=c(a)*(w/2-.42)*l,dz=s(a)*(d/2-.42)*l
     let type=j%5===0?rr(0,1)<.5?3:5:j%3===0?0:1
     nursery(P(x+dx,y-.012,z+dz),rr(.457,.89),type,rr(.55,.92),j%3===0)
   }
 }

 // Keep the public footpaths, bridge, cafe terraces and crossing gaps clear.
 // Both the lawn and the reed margin follow the same eccentric pond profile.
 function room(x,z,sector,extra=0){
   const dx=Math.abs(x),dz=Math.abs(z)
   if(dx>37.64-extra||dz>42.67-extra||dx+dz>76.42-extra*1.5)return false
   if(dx<2.21+extra||dz<2.73+extra)return false
   if(x*z>0&&dz>24.88-extra&&dx>4.95-extra)return false
   if(x*z>0&&dx>26.6-extra&&dx<31.85+extra&&dz<16.44+extra)return false
   if(x>31.1-extra&&z>3.36-extra&&z<14.32+extra)return false
   if(x>27.93-extra&&Math.abs(z)<3.34+extra)return false
   const ph=sector*1.16
   const aa=Math.atan2(-z/22.6,x/18.87)
   const bank=1.+.08*c(4*aa+ph)+.058*s(3*aa+.7*ph)
   if(Math.hypot(x/18.87,z/22.6)<1.106*bank+.018+extra/18.7)return false
   const beta=Math.atan2(-z/29.81,x/25.34)
   const ax=25.34+1.22*s(beta*3),az=29.81+1.42*s(beta*2)
   const ring=Math.hypot(x/ax,z/az)
   if(Math.abs(ring-1.)<.089+extra/24.2)return false
   return true
 }
 const lawn=new T.ShaderMaterial({uniforms:{...sky.u,relief:{value:globalThis.stock.surfaces},shadeGrid:lightMap},
   transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
   vertexShader:`
    varying vec2 st;varying vec3 point;
    void main(){st=uv;point=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
   `,
   fragmentShader:`
    uniform highp sampler2DArray relief;
    uniform float forestWet,forestNight,forestGlow;
    uniform sampler2D shadeGrid;
    uniform vec3 forestKey,forestFill,forestSun;
    varying vec2 st;varying vec3 point;
    void main(){
      float d=length(point-cameraPosition);
      vec2 skew=mat2(.788,.616,-.616,.788)*st;
      vec3 turf=texture(relief,vec3(st*.496,9.)).rgb;
      vec3 fieldPatch=texture(relief,vec3(skew*.083,10.)).rgb;
      vec3 over=texture(relief,vec3(skew*.035+vec2(.37,.21),9.)).rgb;
      vec3 shade=texture2D(shadeGrid,(point.xz+vec2(2270.,1400.))/2800.).rgb;
      float exposure=mix(1.,shade.r,.29+.71*smoothstep(88.,258.,distance(point,cameraPosition)))*shade.g*shade.b;
      float side=atan(-st.y*.85,st.x+.0001);
      float ring=length(st/vec2(25.34+1.22*sin(3.*side),29.81+1.42*sin(2.*side)));
      float border=1.-smoothstep(.074,.139+.13*fieldPatch.g,abs(ring-1.));
      float worn=smoothstep(.47,.73,fieldPatch.r+.076*border+.061*(over.b-.42));
      float moisture=.96+.66*(over.g-.52)+.63*(fieldPatch.g-.52);
      vec3 tone=mix(vec3(.062,.164,.032),vec3(.23,.247,.071),worn);
      vec3 rgb=tone*pow(clamp(turf*2.,.22,1.68),vec3(1.61))*moisture;
      vec3 fine=texture(relief,vec3(st*1.688,9.)).rgb;
      rgb*=.22+1.54*fine;
      float blade=texture(relief,vec3(4.183*skew,9.)).r;
      rgb*=1.0+.81*(blade-.5);
      rgb*=forestFill+forestKey*(.39+.52*exposure)*max(.19,forestSun.y);
      rgb*=1.-forestWet*.28;
      gl_FragColor=vec4(rgb,.74*(1.-smoothstep(91.,161.,d)));
      #include <colorspace_fragment>
    }`
 })
 const grass=new T.ShaderMaterial({uniforms:{...sky.u,leafMap:{value:globalThis.stock.canopies},shadeGrid:lightMap},
   side:T.DoubleSide,
   vertexShader:`
    attribute vec4 tufts,hue;
    varying vec2 st;
    centroid varying vec3 tint;
    varying float range;
    uniform float forestTime,forestWind;
    void main(){
      vec3 p=tufts.xyz;
      float H=tufts.w,wind=.12*sin(forestTime*1.67+.75*p.x+.92*p.z)+.05*cos(forestTime*3.12+.39*p.z);
      p.xz+=hue.xy*position.x*H*2.72+vec2(.848,-.426)*uv.y*H*wind*forestWind;
      p.y+=uv.y*H;
      range=distance(p,cameraPosition);
      tint=vec3(hue.z,hue.w,.77)*(.79+.36*uv.y);
      st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`
    uniform sampler2D leafMap,shadeGrid;
    uniform vec3 forestKey,forestSun,forestFill;
    varying vec2 st;
    centroid varying vec3 tint;
    varying float range;
    void main(){
      vec4 g=texture2D(leafMap,(vec2(2.01,2.01)+st*.978)*.25);
      if(g.a<.36+.66*smoothstep(43.,96.,range))discard;
      vec3 rgb=pow(g.rgb,vec3(1.92))*tint*(forestFill*.76+forestKey*(.26+.54*forestSun.y));
      gl_FragColor=vec4(rgb,1.);
      #include <colorspace_fragment>
    }`
 })
 function park(site){
   const {P,Y,sector,id}=site,plots=new T.Group(),base=P(0,Y,0)
   plots.name='潮池 · 草坡与野花';root.add(plots)
   const top=Y+.016,points=[],chart=[]
   const corners=[[34.19,43],[38,39.19],[38,-39.19],[34.19,-43],[-34.19,-43],[-38,-39.19],[-38,39.19],[-34.19,43]]
   for(let i=0;i<8;i++){
     for(let [x,z] of [[0,0],corners[i],corners[(i+1)%8]]){
       points.push(...P(x,top+.008,z).toArray());chart.push(x,z)
     }
   }
   const ground=new T.BufferGeometry()
   ground.setAttribute('position',new T.Float32BufferAttribute(points,3));ground.setAttribute('uv',new T.Float32BufferAttribute(chart,2))
   const turf=new T.Mesh(ground,lawn);turf.renderOrder=-2;plots.add(turf)
   const tuft=[],tint=[]
   for(let j=0;j<24320;j++){
     const x=rr(-37.5,37.5),z=rr(-42.5,42.5)
     if(!room(x,z,sector))continue
     const a=x*.51+z*.35+sector*.44
     const fieldPatch=.64+.179*s(x*.94+z*1.12)+.21*c(z*.84-x*.32)+.12*c(a)
     if(fieldPatch<.29)continue
     const angle=rr(0,tau),h=rr(.18,.337)*fieldPatch
     const p=P(x,top-.033,z)
     for(let k=0;k<2;k++){
       const turn=angle+k*1.61
       tuft.push(p.x,p.y,p.z,h)
       tint.push(c(turn),s(turn),1.05+.42*c(a),.87+.27*fieldPatch)
     }
   }
   if(tuft.length){
     const g=new T.InstancedBufferGeometry(),base=new T.PlaneGeometry(1,1)
     g.setAttribute('position',base.attributes.position);g.setAttribute('uv',base.attributes.uv);g.index=base.index
     g.setAttribute('tufts',new T.InstancedBufferAttribute(new Float32Array(tuft),4))
     g.setAttribute('hue',new T.InstancedBufferAttribute(new Float32Array(tint),4))
     g.instanceCount=tuft.length/4
     g.boundingSphere=new T.Sphere(P(0,Y,0),58)
     const blades=new T.Mesh(g,grass);blades.name='草尖与苔痕';plots.add(blades)
   }
   patches.push({group:plots,base})
   // Ungroomed pockets come in drifts on the bank. There is a break at
   // each path mouth and the line of sight down the bridge stays open.
   const palette=[5,6,2,3,5,4,6],ph=sector*1.16
   for(let i=0;i<52;i++){
     const a=i*tau/52
     if(s(4.7*a+id)+.48*c(9.*a-id)>.61)continue
     const hue=palette[(sector+Math.floor(i/4))%palette.length]
     for(let j=0;j<17;j++){
       const b=a+rr(-.111,.114),k=1.106*(1+.08*c(4*b+ph)+.058*s(3*b+.7*ph))+rr(.036,.099)
       const x=18.87*c(b)*k,z=-22.6*s(b)*k
       const scale=rr(.49,1.15)
       if(!room(x,z,sector,scale*.46))continue
       const type=j%5===1?hue:j%3===0?0:1
       nursery(P(x,top-.009,z),scale,type,rr(.58,1.03),j%4===1)
     }
   }
   for(let side of [-1,1])for(let k of [-1,1]){
     for(let j=0;j<7;j++){
       const x=(34.43+1.33*c(j*2.94+id))*side,z=k*(15.36+j*3.513)
       if(z>0&&side>0&&j>3||z<0&&side<0&&j>3)continue
       if(!room(x,z,sector,.56))continue
       const hue=palette[(sector+j)%palette.length]
       for(let f=0;f<14;f++){
         const a=f*2.39996,d=Math.sqrt((f+.5)/14)
         nursery(P(x+.86*c(a)*d,top+.009,z+1.126*s(a)*d),rr(.51,.896),f%3===1?hue:1,rr(.49,.93),f%6===0)
       }
     }
   }
   for(let j=0;j<108;j++){
     const x=rr(-36.,36.),z=rr(-41.,41.)
     if(Math.abs(x)<30.1&&Math.abs(z)<33.5||!room(x,z,sector,1.06))continue
     for(let i=0;i<11;i++){
       const a=i*2.39996,r=.72*Math.sqrt(i/11)
       nursery(P(x+c(a)*r,top-.016,z+s(a)*r),rr(.33,.79),i===2?palette[j%7]:i%3?1:0,rr(.51,.91),i===0)
     }
   }
 }
 const last=v(1e6,1e6,1e6)
 function finish(){
   for(let site of venues){
     if(site.kind==='park')park(site);else if(site.edges)beds(site)
     floorSkin(site)
   }
   root.userData.samples={trees:trees.length,meadows:venues.filter(s=>s.kind==='park').length,shrubs:mixes.reduce((n,p)=>n+p.length,0)}
   shadowBranches()
   shadeRoofs()
   grow()
 }
 function update(t,cam){
   const eye=cam.position
   plantMat.uniforms.groveHaze.value=scene.fog?.density||.00062
   for(const p of patches){
     const dist=eye.distanceToSquared(p.base)
     p.group.visible=dist<(p.range||223*223)
     if(p.group.children[1])p.group.children[1].visible=dist<158*158
   }
   if(eye.distanceToSquared(last)<2.65)return
   last.copy(eye);drawPlants(eye)
 }
 // The roof planting has its own seed. Share the visual bins, but keep
 // depth proxies separate so the street layout and its light atlas stay fixed.
 const roofSeed=rng(621115)
 function addRoofPlant(p,w,h,type,shrub=false){
   const angle=tau*roofSeed(),t=.86+.37*roofSeed()
   place(shrub?mixes[type]:grove[type],p,angle,w,h,w,shadeInk.setRGB(t*(.91+.27*roofSeed()),t,.84+.28*roofSeed()))
   if(!shrub||h>.76)gardenTrees.push({p,w,h,angle,kind:type,shrub})
   contact(p,w*2.06,w*1.94,angle)
 }
 return {begin,addTree,addBed,addTurf,addRoofPlant,roofShade:contact,finish,update}
}
