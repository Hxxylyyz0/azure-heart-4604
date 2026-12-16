// 座头鲸的姿态、呼吸与声音共享世界时钟。观鲸镜头只选择已经浮出水面的个体。
function makeWhale(T,scene,ocean){
 const tau=Math.PI*2,{sin,cos,sqrt,exp,abs,min,max,floor}=Math;
 const V=T.Vector3,population=new T.Group();
 population.name='潮汐 · 座头鲸群';scene.add(population);
 let seed=4604;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const unit=x=>max(0,min(1,x)),fade=(a,b,x)=>{let h=unit((x-a)/(b-a));return h*h*(3-2*h)};
 const pulse=(a,b,c,d,x)=>fade(a,b,x)*(1-fade(c,d,x));
 const lerp=(a,b,u)=>a+(b-a)*u,fract=x=>x-floor(x);
 function sample(table,x,out){
   const last=table.length-1;let i=0;
   while(i<last-1&&table[i+1][0]<x)i++;
   const a=table[max(0,i-1)],b=table[i],c=table[i+1],d=table[min(i+2,last)];
   const span=c[0]-b[0],u=unit((x-b[0])/span),v=1-u;
   for(let j=1;j<b.length;j++){
     const l=(c[j]-a[j])*span/(c[0]-a[0]),r=(d[j]-b[j])*span/(d[0]-b[0]);
     out[j-1]=lerp(b[j],c[j],u*u*(3-2*u))+l*u*v*v-r*u*u*v;
   }
   return out;
 }

 // Each transverse section is measured relative to the lip, whose height
 // follows the curve of the mandible. The lower jaw wraps around the upper.
 const shape=[
  [-8.48,.001,.001,.001,.27],[-8.42,.44,.14,.19,.24],[-8.23,.81,.26,.39,.18],
  [-7.84,1.12,.42,.69,.12],[-7.19,1.39,.55,1.03,.054],[-6.11,1.65,.74,1.39,.03],
  [-5.25,1.79,.95,1.58,.11],[-4.66,1.87,1.24,1.79,.24],[-4.19,1.94,1.48,1.97,.28],
  [-3.65,2.03,1.76,2.05,.19],[-2.62,2.13,1.91,2.12,.08],[-1.27,2.16,2.07,2.15,.04],
  [.4,1.99,2.12,2.06,.01],[1.95,1.58,1.91,1.77,-.03],[3.26,1.11,1.66,1.29,-.09],
  [4.24,.75,1.21,.9,-.12],[5.43,.47,.85,.58,-.097],[6.44,.38,.57,.42,-.039],
  [7.22,.68,.22,.18,.01],[7.67,.02,.015,.01,0]
 ];
 const form=[];
 let skinSeed=8501;
 const detail=()=>((skinSeed=(Math.imul(skinSeed,1664525)+1013904223)>>>0)/4294967296);
 const serration=(u,s)=>7.62+1.14*(1-exp(-u*11))-.61*u+(.039*sin(92*u+.57*s+1.61*cos(23*u))+.023*sin(176*u+1.2*s)+.012*cos(257*u))*sin(u*Math.PI);
 function contour(z,s,v,section){
   const [w,h,b,y]=section;
   const lip=pulse(-8.48,-8.14,-4.57,-4.06,z),thickness=v>=0?h:b;
   const valley=exp(-v*v*930),ridge=exp(-((abs(v)-.089)**2)*146);
   const jaw=lip*(.062*ridge-.088*valley+.047*fade(.02,-.22,v));
   const keel=fade(2.3,5.68,z)*(1-fade(6.68,7.58,z));
   const crown=.065*exp(-s*s*55)*max(v,0)*pulse(-8.23,-7.68,-5.17,-3.93,z);
   // The ventral grooves are physically recessed at the jaw. Their spacing
   // is preserved when a whale banks and each edge catches the low sun.
   let tuck=0;
   if(v<-.12&&z<1.1){
     const th=Math.atan2(s,-v);
     const fan=th*47+.573*sin(th*5.1-.87)+.223*sin(z*.871+2.43)+.07*sin(th*27-z*1.36);
     const spread=pulse(-8.385,-7.52,-3.46,1.07,z)*fade(.14,.574,-v);
     tuck=.037*(.5+.5*cos(fan))**2.53*spread;
   }
   return [(w+jaw-tuck)*s*(1-.28*keel*abs(v)),y+(thickness-tuck)*v+crown,z];
 }
 function bodyAt(z,a){return contour(z,sin(a),cos(a),sample(shape,z,form))}
 const shoulder=-2.65,spineCount=181,wingCount=51,rigCount=spineCount+2*wingCount;
 // One bind pose and two index densities. Bones are shared between the eye
 // and reflection passes. The two fins articulate about separate shoulders.
 function build(near){
   const xyz=[],rgb=[],indices=[],marks=[],bones=[],row=[],residual=[],fins=[],flukes=[],tint=new T.Color();
   function grid(rows,cols,reverse,fn,angles=null,fin=0){
     const start=xyz.length/3;
     for(let j=0;j<=rows;j++)for(let i=0;i<cols;i++){
       const u=j/rows,a=angles?angles[i]:i*tau/cols;
       const [x,y,z,color,kind=3,q=0,r=0]=fn(u,a);
       xyz.push(x,y,z);tint.set(color);rgb.push(tint.r,tint.g,tint.b);marks.push(kind,q,r);
       const index=fin?spineCount+(fin>0?wingCount:0)+Math.round(u*(wingCount-1)):90+Math.round(10*z);
       const dz=z-(fin?shoulder:(index-90)*.1);
       // The trailing lip of a raised pectoral fin points down. When the
       // tail lifts into a dive, the opposite (leading) lip is lower.
       if(near&&kind===1&&i===floor(cols*.75))fins.push(start+j*cols+i);
       if(near&&kind===2&&i===Math.ceil(cols*.25))flukes.push(start+j*cols+i);
       row.push(index);residual.push(dz);bones.push((index+.5)/rigCount,dz);
       if(j<rows){
         const l=start+j*cols+i,b=start+j*cols+(i+1)%cols;
         if(reverse)indices.push(l,b,l+cols,b,b+cols,l+cols);
         else indices.push(l,l+cols,b,b,l+cols,b+cols);
       }
     }
   }
   function bead(x,y,z,w,h,d,c,k=3,count=6){
     grid(count,2*count,false,(u,a)=>{
       const b=(u-.5)*Math.PI;
       return [x+w*sin(a)*cos(b),y+h*cos(a)*cos(b),z+d*sin(b),c,k];
     });
   }
   const angles=Array.from({length:near?96:28},(_,i)=>i*tau/(near?96:28));
   if(near)for(let i=24;i<72;i++)for(let j=1;j<3;j++)angles.push(tau*(i+j/3)/96);
   for(const a of [.25*tau,.75*tau])for(const k of (near?[.018,.044]:[.062]))angles.push(a+k,a-k);
   angles.sort((a,b)=>a-b);
   grid(near?139:49,angles.length,false,(u,a)=>{
     // More sections around the rostrum, fewer around the caudal stock.
     const z=-8.48+16.15*u*(.25+.75*u);
     return [...bodyAt(z,a),0xffffff,0,sin(a),cos(a)];
   },angles);
   for(const side of [-1,1]){
     const ink=0x0b1821;
     // The eye and surrounding folds lie on the actual curved cheek. A soft
     // palpebral opening replaces an independent circular socket; the pupil
     // sits below the brow, partially shaded even in full sun.
     const z=-4.006,angle=side*1.696;
     const lids=[[0,.0,.0,.058],[.36,.044,.024,.055],[.75,.093,.046,.045],
        [1.,.132,.058,.036],[1.09,.138,.065,.045],[1.33,.157,.081,.054],
        [1.58,.189,.093,.029],[1.93,.229,.113,.037],[2.24,.255,.136,.019],
        [2.65,.307,.166,.026],[3.03,.348,.2,.012],[3.48,.392,.235,.005],
        [4.,.43,.26,-.035]];
     grid(near?lids.length-1:5,near?36:16,side<0,(u,a)=>{
       const [r,w,h,lift]=lids[Math.round(u*(lids.length-1))];
       const q=sin(a),v=cos(a);
       const dz=q*w,dy=v*h*(.59+.41*abs(v))-.14*dz-.11*abs(dz);
       const theta=angle-side*dy*.509;
       const [X,Y]=bodyAt(z+dz,theta);
       const fold=lift*(.913+.244*v+.081*sin(a*3+u*17))+.0026*cos(a*5+u*9);
       return [X+side*fold,Y,z+dz,0x162022,4.25+.09*theta,r*q,r*v];
     });
     if(near){
       // Raised, paired nares. Compressed at rest, they open as the spray
       // starts. These use an independent profile from the eyelids.
       const [bx,by,bz]=bodyAt(-3.72,side*.102);
       grid(8,20,true,(u,a)=>{
         const r=u*1.34,dz=.306*r*sin(a),dx=.113*r*cos(a)+side*.19*dz;
         const [X,Y]=bodyAt(bz+dz,side*.102+dx*.055);
         const ring=.089*exp(-((r-.79)**2)*12)+.009-.067*fade(.9,1.34,r);
         return [bx+dx,Y+ring,bz+dz,0x1b2226,5.5,r*cos(a),r*sin(a)];
       });
       // Tubercles are low asymmetric growths on the skin. Small colonies
       // of ribbed shells cluster around old growths and along the chin.
       function growth(cz,rad,size,shade,old){
         const [x0,y0]=bodyAt(cz,rad);
         const reach=1/max(.43,Math.hypot(x0,y0-.1));
         const [dx,dy]=[sin(rad),cos(rad)];
         const bias=detail()-.5;
         function spot(x,y,z){
           const rz=cz+size*y;
           const [X,Y]=bodyAt(rz,rad-x*size*reach);
           const crown=Math.max(-.33,.798-.634*(x*x+y*y)+.085*x*bias);
           return [X+size*dx*(crown+z),Y+size*dy*(crown+z),rz];
         }
         grid(5,12,false,(u,a)=>{
           const r=u*1.37*(.99+.093*sin(3*a+bias*3)+.057*cos(a*5));
           return [...spot(r*cos(a),1.117*r*sin(a),0),shade,3.12,u,bias];
         });
         if(!old)return;
         const count=1+floor(2.97*detail());
         for(let k=0;k<count;k++){
           const turn=k*tau/count+detail()*.38;
           const dist=k===0?.09:.54+.1*detail();
           const r=(k===0?.423:.272)*(.79+.57*detail());
           const focus=detail()*tau;
           const px=dist*cos(turn),py=dist*sin(turn);
           const levels=[[.985,-.18],[.942,.15],[.689,.71],[.554,.816],[.376,.69],[.31,.29],[.02,.18]];
           grid(levels.length-1,12,true,(u,a)=>{
             const [wide,high]=levels[Math.round(u*(levels.length-1))];
             const radius=wide*r*(.939+.109*cos(6*a)+.03*sin(3*a+focus));
             const top=high*r*(.928+.127*cos(a*3+focus)+.214*sin(a));
             const position=spot(px+radius*cos(a),py+radius*sin(a),top);
             return [...position,u>.61?0x33271e:u>.21?0xc4b8a0:0x8b775a,3.75,u,cos(a*6)];
           });
         }
       }
       for(const [n,a,begin,end] of [[11,1.23,-8.31,-4.72],[8,.68,-8.18,-5.03],
               [8,1.84,-8.32,-5.59],[side===1?9:0,.015,-8.19,-4.55]]){
         for(let j=0;j<n;j++){
           const p=lerp(begin,end,(j+.27*random())/n),rad=side*(a+.096*(random()-.5));
           const size=.081+.073*random();
           const colony=random()<.36;
           growth(p,rad,size,a>1.7?0x636b6f:0x293136,colony||a>1.72&&j<5);
         }
       }
       for(let i=0;i<22;i++){
         const line=i/22,angle=1.63+.93*detail();
         growth(-8.33+line*1.63+detail()*.16,side*angle,.039+.061*detail(),0x8a8a81,true)
       }
     }
     // Long tapered pectorals. Leading edge tubercles grow smaller towards
     // the hooked tip. Both surfaces have independent pigmentation.
     grid(near?69:22,near?18:8,side<0,(u,a)=>{
       const s=sin(a),v=cos(a),taper=sqrt(max(0,1-u**4.15));
       const chord=(.60+.275*sin(4.5*u)-.112*u)*taper;
       const bead=.12*(.5+.5*cos((u+.24*u*u)*tau*9.2))**1.8*max(s,0)*(1-.7*u);
       return [side*(1.71+4.59*u),-.452-.42*sin(3.4*u)+.28*v*chord+.38*u**5,
         shoulder+2.45*u+1.28*u*u-s*chord-bead*taper,0xffffff,1,u,v];
     },null,side);
     grid(near?98:25,near?18:8,side<0,(u,a)=>{
       const front=5.72+2.43*u**2.21;
       const rear=serration(u,side);
       const v=cos(a),q=.5-.5*sin(a);
       return [side*3.66*u,(.28-.18*u)*v*(1-u**6)+.665*u**3-.21*sin(u*Math.PI),
         lerp(front,rear,q),0xffffff,2,u,v];
     });
   }
   grid(near?22:9,near?18:8,true,(u,a)=>[
     .312*sin(a)*(1-u)**.79,1.04+1.25*u,3.24+.81*u*u+.94*cos(a)*(1-u)**1.71,0x203749
   ]);
   const geo=new T.BufferGeometry();
   for(const [k,v,m] of [['position',xyz,3],['color',rgb,3],['surfaceID',marks,3],['vertebra',bones,2]])
     geo.setAttribute(k,new T.Float32BufferAttribute(v,m));
   geo.setIndex(indices);geo.computeVertexNormals();
   return {geo,fins,flukes,xyz:geo.attributes.position.array,row:new Uint16Array(row),residual:new Float32Array(residual)};
 }
 const close=build(true),distant=build(false);

 // Four reproducible channels hold mottling, pores, freckles and scars.
 // Sampling in bind coordinates keeps the markings attached through a roll.
 function pigment(){
   const n=256,data=new Uint8Array(n*n*4),r=new Float32Array(n*n);
   for(let i=0;i<r.length;i++)r[i]=random();
   function noise(x,y,tile){
     const px=x*tile/n,py=y*tile/n,X=floor(px),Y=floor(py),U=(X+1)%tile,V=(Y+1)%tile;
     const u=fade(0,1,px-X),v=fade(0,1,py-Y);
     return lerp(lerp(r[X+n*Y],r[U+n*Y],u),lerp(r[X+n*V],r[U+n*V],u),v);
   }
   for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){
     const a=noise(i,j,4),b=noise(i,j,8),c=noise(i,j,16),d=noise(i,j,32),e=noise(i,j,64);
     data[k]=(a*.32+b*.27+c*.21+d*.12+e*.08)*255;
     data[k+1]=(.18*d+.31*e+.51*random())*255;
   }
   for(let j=0;j<852;j++){
     const x=random()*n,y=random()*n,w=.48+random()**3*1.71,d=sqrt(random());
     for(let i=-3;i<=3;i++)for(let l=-3;l<=3;l++){
       const X=floor(x)+i,Y=floor(y)+l,h=4*((X&255)+n*(Y&255))+2;
       data[h]=max(data[h],255*d*(1-fade(.17*w,1.28*w,Math.hypot((X-x)*.81,Y-y))));
     }
   }
   for(let j=0;j<24;j++){
     const x=random()*n,y=random()*n,tilt=random()-.5,width=7+floor(random()*26);
     for(let i=0;i<width;i++){
       const Y=y+i*(tilt+.004*i)+.29*random(),h=255*sin(i/width*Math.PI)**.75;
       for(let k=0;k<=1;k++){
         const a=4*((floor(x+i)&255)+n*((floor(Y)+k)&255))+3;
         data[a]=max(data[a],(k?fract(Y):1-fract(Y))*h);
       }
     }
   }
   const tex=new T.DataTexture(data,n,n);
   tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
   tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.needsUpdate=true;
   return tex;
 }
 const ink={value:pigment()},night={value:0},warm={value:0},clock={value:0};
 const skies=scene.userData.envSkies||[];
 const dayMap={value:skies[0]||null},goldMap={value:skies[1]||null};
 const vertexPars=`
   attribute vec3 surfaceID;
   attribute vec2 vertebra;
   uniform highp sampler2D uBones;
   centroid varying vec3 vMark,vRest;
   varying float vScale;
 `;
 const vertexRig=`
   vRest=position;vMark=surfaceID;vScale=length(modelMatrix[0].xyz);
   vec4 b0=texture2D(uBones,vec2(.16666667,vertebra.x));
   vec4 b1=texture2D(uBones,vec2(.5,vertebra.x));
   vec4 b2=texture2D(uBones,vec2(.83333333,vertebra.x));
   mat3 basis=mat3(b0.w,b1.x,b1.y,b1.z,b1.w,b2.x,b2.y,b2.z,b2.w);
   vec3 objectNormal=basis*normal;
 `;
 const fragPars=`
   centroid varying vec3 vMark,vRest;
   varying float vScale;
   uniform sampler2D uPigment,uSkyDay,uSkyGold,uHide;
   uniform float uDark,uWarm,uSecond,uPattern,uExhale;
 `;
 const markings=`
   float part=vMark.x;
   float z=vRest.z;
   float s=vMark.y,v=vMark.z;
   bool lidSurface=part>3.99&&part<4.8;
   float theta=lidSurface?(part-4.25)/.09:atan(s+1.e-6,v);
   vec2 uv=part<.5?vec2(z,theta*1.911):vRest.zx+vRest.y*vec2(.61,.21);
   uv+=vec2(uPattern,uPattern*.44);
   // Keep pores, pigmentation and healed scars in the undistorted bind
   // surface. The ventral seam falls at integral repeats of the skin atlas.
   vec2 field=part<.5||lidSurface?vec2(z*.147,theta*.31830989):uv*.161;
   field+=vec2(uPattern*.773,uPattern*.342);
   vec3 skin=texture2D(uHide,field).rgb;
   vec3 soft=texture2D(uHide,field*vec2(2.29,3.)+vec2(.39,.012)).rgb;
   vec3 speck=texture2D(uHide,field*vec2(8.53,11.)+.249).rgb;
   vec4 m=texture2D(uPigment,field*vec2(1.02,1.));
   vec4 p=texture2D(uPigment,field*vec2(2.41,3.)+vec2(.54,.31));
   vec4 g=texture2D(uPigment,field*vec2(12.,13.));
   float mottles=clamp(.31*m.r+.12*p.r+.4*skin.r+.17*soft.r,0.,1.);
   float scars=clamp(skin.g*1.27+.56*soft.g+.36*m.a+.13*p.a,0.,1.);
   float salt=m.b*.76+p.b*.21;
   float mask=0.,ventral=0.,creases=0.,seam=0.,groove=0.,lichen=0.;
   float iris=0.,wetEye=0.,calcium=0.,folds=0.;
   vec3 flesh=diffuseColor.rgb;
   float pores=(speck.b-.5)*.36+(soft.b-.5)*.43+(skin.b-.5)*.21;
   float tone=smoothstep(.262,.772,mottles);
   vec3 dark=mix(vec3(.009,.016,.022),vec3(.049,.076,.094),tone);
   vec3 ivory=mix(vec3(.318,.349,.346),vec3(.877,.917,.9),tone);
   float ageMark=sin(uPattern*1.57+.137);
   float pepper=smoothstep(.055,.39,salt);
   float freckles=smoothstep(.015,.17,max(.0,soft.g+.61*speck.g-.03));
   float flex=.26*skin.r+.47*soft.r+.17*speck.r+.1*m.r;
   float shoulderShadow=0.;
   if(part<.5){
     float width=.316+.369*smoothstep(-4.25,1.56,z)+.148*smoothstep(.28,5.36,z);
     float border=-v-width+.071*ageMark+(m.r-.5)*.46+(flex-.5)*.84+(p.r-.5)*.32+(g.g-.5)*.088;
     // The belly countershading breaks into slate speckles as the body
     // narrows. A continuous pale keel reads as a stripe on a lifted fluke.
     float stock=smoothstep(1.63,4.89,z+.63*(soft.r-.5)+.39*(m.r-.5));
     float frecklesOnStock=smoothstep(.54,.773,.48*skin.r+.31*m.r+.21*speck.r);
     ventral=smoothstep(-.033,.048,border)*mix(1.,.022+.276*frecklesOnStock,stock);
     float chin=(1.-smoothstep(-3.46,1.07,z))*smoothstep(-8.385,-7.52,z);
     float th=atan(s+.00001,-v);
     float phase=th*47.+.573*sin(th*5.1-.87)+.223*sin(z*.871+2.43)+.07*sin(th*27.-z*1.36);
     float rib=.5+.5*cos(phase+.176*(soft.b-.5));
     float aa=1.-smoothstep(1.,3.32,fwidth(phase));
     creases=pow(max(rib,0.),4.7)*aa*chin*smoothstep(.14,.574,-v);
     groove=creases*(.424+.187*flex);
     float lip=1.-smoothstep(-4.49,-4.11,z);
     seam=lip*(1.-smoothstep(.012,.041,abs(v)));
     float rim=lip*(1.-smoothstep(.029,.162,abs(v+.076)));
     float edge=pow(max(0.,1.-smoothstep(.026,.32,abs(border))),1.39);
     float cap=smoothstep(.47,.696,skin.r*.61+flex*.39);
     lichen=clamp(.53*edge*(1.-.87*stock)+.49*rim+.948*(1.-smoothstep(-8.32,-5.8,z))*smoothstep(.24,.82,-v),0.,1.);
     float vein=smoothstep(.36,.68,m.r)*smoothstep(.0,.22,v+.07);
     flesh=mix(dark*(.68+.36*max(0.,v)+.38*vein),ivory,ventral);
     float speckle=clamp(.29*freckles+.83*pepper+.297*cap,0.,.91);
     flesh=mix(flesh,dark,speckle*ventral*(.49+.47*edge));
     flesh=mix(flesh,ivory,((.043+.73*lichen+.047*cap)*speckle+.11*rim)*(1.-ventral));
     flesh=mix(flesh,vec3(.103,.087,.067),lichen*.33*smoothstep(.46,.64,mottles));
     flesh*=1.-groove;
     flesh=mix(flesh,vec3(.0012,.0017,.0025),seam);
     shoulderShadow=(1.-smoothstep(.05,.673,abs(v+.25)))*(1.-smoothstep(.36,1.63,abs(z+2.31)));
     float neck=(1.-smoothstep(-4.67,-4.13,z))*(1.-smoothstep(.0,.13,abs(v-.042)));
     flesh*=1.-.41*shoulderShadow-.43*neck;
     mask=1.;
   }else if(part<2.5){
     float wing=1.-step(1.5,part);
     float root=smoothstep(.042,.291+(m.r-.41)*.26,s);
     float elbow=smoothstep(.022,.279,s);
     float edge=1.-smoothstep(.852,.997,s);
     float wingMargin=smoothstep(.132,.49,abs(v)+flex*.617-.169);
     float whiteWing=elbow*(.27+.73*edge)*mix(.72,1.,wingMargin)*smoothstep(.071,.386,mottles+.19*(1.-max(0.,v)));
     float whiteTail=smoothstep(-.07,.21,-v+.137*(m.r-.49))*root*edge;
     float rear=7.62+1.14*(1.-exp(-s*11.))-.61*s;
     float blade=smoothstep(.097,.36,min(rear-z,z-5.72-2.43*pow(max(.0,s),2.21))+(soft.r-.43)*.27);
     float pattern=.5+.5*sin(14.81*s+uPattern*1.31+1.31*z+4.1*skin.r);
     float flukeMask=smoothstep(.31,.59,flex+(mottles-.51)*.44+.17*ageMark+pattern*.195-.077);
     whiteTail*=blade*(.07+.93*flukeMask);
     ventral=mix(whiteTail,whiteWing,wing);
     flesh=mix(dark,ivory,ventral);
     flesh=mix(flesh,dark,clamp(.81*pepper+.56*freckles,0.,.91)*ventral);
     flesh*=mix(.42,1.,elbow);
     lichen=wing<.5?(1.-blade)*.74:(1.-wingMargin)*.47;
     mask=1.;
   }else if(part>5.25){
     float slit=length(vec2(s*mix(4.61,1.39,uExhale),v*1.08));
     float breath=1.-smoothstep(.529,.718,slit);
     flesh=mix(dark*.84,vec3(.001,.001,.0018),breath);
     seam=breath;
   }else if(part>3.99&&part<4.8){
     float r=length(vec2(s,v));
     float tu=length(vec2((s+.127)*1.62,(v-.061)*.943));
     float pupil=1.-smoothstep(.627,.713,tu);
     float recess=smoothstep(.932,1.13,r);
     float ray=cos(37.*atan(v+.0001,s+.116)+soft.r*2.);
     iris=1.-smoothstep(.797,.94,tu);
     vec3 globe=mix(vec3(.005,.011,.012),vec3(.271,.158,.066)*(.84+.21*ray),iris*(1.-pupil));
     globe=mix(globe,vec3(.00063,.001,.0021),pupil);
     float shadow=smoothstep(.072,.89,v);
     globe*=1.-.81*shadow;
     float wrinkle=sin(r*9.45+.34*v+1.27*(speck.b-.5));
     folds=mix(.0,wrinkle,smoothstep(1.33,1.86,r));
     vec3 lid=dark*(mix(.839,.763,smoothstep(1.33,3.41,r))+.109*folds)*smoothstep(.755,1.308,r);
     lid=mix(lid,ivory,.084*pepper*smoothstep(1.28,2.3,r));
     flesh=mix(globe,lid,recess);
     flesh=mix(flesh,ivory,.08*pepper*smoothstep(1.9,3.21,r));
     wetEye=1.-recess;
     mask=.68*recess;
   }else if(part>3.46){
     calcium=1.;
     flesh*=.69+.21*v+.26*skin.r;
   }else if(part>3.05){
     flesh=mix(flesh,dark*.96,.47*s+.11);
     flesh*=.71+.41*soft.r;
   }else flesh=dark*.82;
   flesh=mix(flesh,vec3(.493,.518,.527),clamp(scars*(.267+.73*lichen+.147*ventral)*mask*(1.-seam),0.,1.));
   float worn=clamp(pepper*(.106+.56*lichen)+freckles*(.06+.34*lichen),0.,.84);
   flesh=mix(flesh,vec3(.221,.219,.184),worn*mask*(1.-ventral));
   float stria=.26*(g.r-.5)+.35*(soft.r-.5)+.24*(speck.r-.5)+.35*pores;
   diffuseColor.rgb=max(vec3(.00017),flesh*(1.+mask*stria));
   float runoff=texture2D(uHide,field*vec2(2.,16.)+vec2(-.081*uSecond,.071*soft.r)).r;
   float track=smoothstep(.528,.812,runoff+.172*(skin.b-.5));
   float grain=(.0189*(skin.b-.5)+.0041*(soft.b-.5)+.00083*(speck.b-.5)+.0121*(m.r-.5)+
       .0038*salt+.0021*scars+.002*track+.0022*folds)*(.63+.37*mask)*(1.-.998*wetEye);
 `;
 const textureNormal=`
   vec3 vx=dFdx(-vViewPosition),vy=dFdy(-vViewPosition);
   vec3 ru=cross(vy,normal),rv=cross(normal,vx);
   float det=dot(vx,ru);
   vec3 slope=sign(det)*vScale*(dFdx(grain)*ru+dFdy(grain)*rv)/max(.00000001,abs(det));
   float den=dot(slope,slope);
   if(den>0.&&den<.96)normal=normalize(normal-slope*.79);
 `;
 const wetCoating=`
   #include <lights_phong_fragment>
   float layer=clamp(.364+.62*track+.83*(skin.b-.5)+.397*(soft.r-.49)-.592*creases+.29*wetEye,0.,1.);
   float crust=1.-.81*calcium;
   float wetMask=(1.-.83*seam)*(1.-.64*groove)*crust;
   material.specularColor=vec3(.0167,.0185,.02)*(1.+1.39*layer+.54*wetEye)*wetMask;
   material.specularShininess=123.+319.*layer+92.*wetEye;
 `;
 const iridescence=`
   float cosE=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   vec3 nW=inverseTransformDirection(normal,viewMatrix);
   float profile=pow(1.-cosE,3.39);
   vec3 rd=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   vec2 envUv=vec2((atan(rd.x,-rd.z)+.0049*uSecond)*.15915494,
                    clamp(asin(clamp(rd.y,0.,.9999))*.63662,.002,.998));
   vec3 cloudA=texture2D(uSkyDay,envUv+vec2(.219,0.),1.).rgb;
   vec3 cloudB=texture2D(uSkyGold,envUv+vec2(.938,0.),1.).rgb;
   vec3 radiance=max(vec3(0.),exp2((mix(cloudA,cloudB,uWarm)-.56)/.112)-.03125);
   vec3 mirror=radiance/(vec3(.851)+radiance);
   vec3 skyColor=mix(vec3(.93,.979,1.062),vec3(.193,.297,.395),uDark);
   skyColor=mix(skyColor,skyColor*vec3(1.285,.973,.723),uWarm*(1.-uDark));
   float horizon=smoothstep(-.12,.14,rd.y);
   vec3 seaTone=mix(vec3(.009,.069,.081),vec3(.014,.032,.044),uDark);
   vec3 env=mix(seaTone*(.79+.47*soft.r),mirror*skyColor,horizon);
   env+=skyColor*exp(-31.*abs(rd.y))*.32;
   #ifdef CETACEA_BAY
     vec3 pier=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
     vec3 land=districtReflection(pier,rd,1.61-.39*layer);
     env=mix(env,land,(.47+.13*uDark)*smoothstep(-.36,.097,rd.y));
   #endif
   float fres=(.045+.651*profile)*(.818+.438*layer);
   float clear=(.81+.19*layer)*(1.-.275*ventral)*wetMask;
   vec3 film=env*fres*clear;
   // A thin skin of water on the exposed animal catches a narrow sky band.
   // Runoff, ridges and barnacle beds split the glint as the body bends.
   float streak=clamp(.26+.51*track+.4*layer-.27*creases,0.,1.);
   float lobe=exp(-20.*abs(rd.y-.068-.088*nW.y));
   vec3 glisten=mix(skyColor,env,.42)*(.18+.82*streak);
   film+=glisten*(lobe*(.033+.17*profile)+.029*profile+.011*track)*clear*(1.-wetEye);
   film+=mix(vec3(.004,.022,.028),vec3(.002,.008,.013),uDark)*(1.-smoothstep(-.96,-.13,nW.y))*(.38+.72*layer);
   float glancing=pow(1.-cosE,1.93);
   vec3 skyBounce=mix(vec3(.031,.047,.068),vec3(.009,.026,.043),uDark);
   vec3 surfBounce=mix(vec3(.028,.075,.088),vec3(.021,.044,.076),uDark);
   vec3 glassBounce=mix(vec3(.017,.073,.121),vec3(.152,.067,.16),smoothstep(-.371,.68,nW.x+.21*nW.z));
   vec3 bounce=mix(surfBounce,skyBounce,smoothstep(-.411,.434,nW.y));
   film+=(.26+.41*layer+.43*ventral)*(.61+soft.r*.62)*bounce*(.54+.24*glancing);
   film+=glassBounce*glancing*(.17+.753*uDark)*(.63+.62*layer);
   film+=vec3(.026,.073,.092)*uDark*(.39+.71*ventral)*(.41+.39*m.r);
   film*=1.-.95*seam;
   film*=1.-.61*wetEye;
   float glint=smoothstep(.72,.951,dot(normalize(rd+vec3(.0001)),normalize(vec3(.14,.71,.53))));
   film+=wetEye*mix(skyColor*.002,skyColor*.297,glint*glint);
   outgoingLight+=film+flesh*(vec3(.051,.078,.097)+uDark*vec3(.056,.107,.143));
   #include <opaque_fragment>
 `;
 function coat(rig,phase){
   const wet=new T.MeshPhongMaterial({vertexColors:true,specular:0x8198ae,shininess:67});
   wet.userData.breath={value:0};
   wet.onBeforeCompile=source=>{
     const facade=typeof districtSkins==='undefined'?null:districtSkins.get(scene);
     if(facade){facade.attach(source,['reflection']);source.fragmentShader='#define CETACEA_BAY\n'+source.fragmentShader}
     Object.assign(source.uniforms,{uBones:{value:rig},uPattern:{value:phase},uPigment:ink,
       uExhale:wet.userData.breath,uHide:{value:globalThis.stock?.cetacea||ink.value},
       uSkyDay:dayMap,uSkyGold:goldMap,uWarm:warm,uDark:night,uSecond:clock});
     source.vertexShader=vertexPars+source.vertexShader
       .replace('#include <beginnormal_vertex>',vertexRig)
       .replace('#include <begin_vertex>','vec3 transformed=b0.xyz+basis*vec3(position.xy,vertebra.y);');
     source.fragmentShader=fragPars+source.fragmentShader
       .replace('#include <color_fragment>','#include <color_fragment>\n'+markings)
       .replace('#include <normal_fragment_maps>',textureNormal)
       .replace('#include <lights_phong_fragment>',wetCoating)
       .replace('#include <opaque_fragment>',iridescence);
   };
   return wet;
 }

 // Time, sideways and vertical travel, fore/aft displacement, yaw, pitches
 // at the neck, back, peduncle and flukes, then roll. The head is at -Z.
 const watch=[
   [5.8,-.48,-10.6,3.47,-.11,-.44,-.38,-.29,-.15,.02],
   [7.1,-.37,-7.96,2.92,-.09,-.59,-.57,-.36,-.49,.01],
   [7.94,-.29,-4.12,2.53,-.07,-.71,-.64,-.52,-.48,.01],
   [8.62,-.21,-2.11,2.21,-.04,-.827,-.751,-.78,-.45,.03],
   [9.45,-.13,-.36,1.89,-.01,-.958,-.858,-.94,-.83,.047],
   [10.36,-.04,.49,1.56,.05,-1.074,-.928,-.98,-1.02,.108],
   [11.47,.065,.41,1.25,.113,-1.012,-.881,-1.08,-1.12,.18],
   [12.23,.167,.15,.98,.167,-.902,-.776,-1.007,-1.03,.246],
   [12.92,.269,-.11,.63,.19,-.626,-.539,-.89,-1.03,.244],
   [13.63,.39,-.45,.13,.19,-.194,-.201,-.57,-.81,.18],
   [14.25,.491,-.72,-.22,.18,.131,.056,-.136,-.32,.102],
   [14.81,.585,-.79,-.67,.19,.363,.258,.148,-.02,.048],
   [15.52,.669,-1.46,-1.16,.21,.71,.573,.565,.44,.021],
   [16.48,.75,-3.18,-1.72,.218,1.017,.951,1.163,1.14,.04],
   [17.29,.797,-5.15,-2.02,.23,1.146,1.113,1.281,1.332,.163],
   [18.49,.864,-8.88,-2.27,.245,1.261,1.198,1.289,1.019,.245],
   [20.2,.887,-14,-2.53,.24,1.28,1.32,1.27,1.05,.18]
 ];
 // The second gait turns on its flank as the centre of mass crests, then
 // folds the pectorals back before re-entry and a shorter, faster dive.
 const breach=[
   [5.8,-.52,-12.7,3.54,-.13,-.41,-.53,-.71,-.86,.18],
   [7.3,-.41,-7.55,2.91,-.08,-.61,-.74,-.88,-.82,.15],
   [8.15,-.33,-4.28,2.34,-.04,-.748,-.884,-.81,-.59,.071],
   [8.91,-.23,-1.49,1.91,.019,-.861,-.938,-.91,-.92,.02],
   [9.66,-.09,.584,1.41,.067,-.948,-.921,-.89,-.82,.119],
   [10.34,.14,1.87,.992,.134,-.878,-.792,-.86,-.95,.314],
   [10.96,.431,2.35,.56,.186,-.769,-.644,-.79,-.84,.673],
   [11.49,.67,2.19,.19,.25,-.622,-.522,-.69,-.84,1.054],
   [12.07,.907,1.33,-.26,.315,-.426,-.27,-.61,-.84,1.39],
   [12.6,1.18,-.043,-.64,.34,-.145,-.044,-.428,-.81,1.49],
   [13.21,1.329,-1.043,-.98,.326,.167,.126,-.138,-.462,1.227],
   [14.07,1.405,-1.15,-1.41,.265,.287,.228,.043,-.051,.671],
   [14.97,1.43,-1.281,-1.71,.224,.456,.48,.286,.159,.212],
   [15.85,1.41,-1.98,-1.99,.19,.827,.706,.872,.65,.061],
   [16.68,1.34,-3.68,-2.19,.157,1.085,1.04,1.19,1.33,-.024],
   [17.43,1.21,-5.7,-2.31,.14,1.22,1.28,1.278,1.169,-.15],
   [18.62,.981,-9.04,-2.57,.11,1.305,1.281,1.309,1.128,-.18],
   [20.2,.79,-14.2,-2.83,.08,1.307,1.298,1.393,1.26,-.21]
 ];
 const skeleton=new Float32Array(rigCount*12);
 const frames=Array.from({length:rigCount},(_,i)=>skeleton.subarray(12*i,12*i+12));
 const pose=[];
 let right=1,front=0,worldX=0,worldZ=0,stretch=1,lift=1,heading=0;
 let hand=1,roll=1,fly=false,beat=0,impactAt=0;
 const water=(x,z,t)=>ocean.surface(worldX+right*x+front*z,worldZ+right*z-front*x,t)/stretch;
 function spine(u,t,part=0){
   const [lateral,y,z,turn,nose,back,stock,flukes,bank]=sample(fly?breach:watch,u,pose);
   const x=lateral*hand;
   const sway=water(x,z,t)*.37+water(x,z-2.7,t)*.21+water(x,z+2.7,t)*.21;
   const thrust=pulse(8.31,9.89,11.61,13.68,u),kick=pulse(14.32,15.81,16.27,17.94,u);
   const rise=(lift-1)*thrust,scan=(fly?.012:.072)*sin(1.86*u+beat)*thrust;
   // The stored fin histories need either shoulder-to-centre plus both
   // wings (part -1), or centre-to-tip (part +1). Draws always use part 0.
   const lo=part<0?64:part>0?90:0,hi=part<0?90:spineCount-1;
   for(let i=lo;i<=hi;i++){
     const d=i*.1-9,o=frames[i],tail=fade(2.3,7.15,d);
     const yaw=hand*(turn+.022*d+.022*sin(u*1.38+d*.39))+scan*fade(1,-5,d);
     const pitch=lerp(nose,back,fade(-5.42,.78,d))+(stock-back)*fade(.78,5.42,d)
       +(flukes-stock)*fade(5.42,8.49,d)-.15*rise
       +tail*(.107*kick*lift+.084*sin(2.49*u+beat-d*.54))+.014*thrust*sin(2.51*u+beat);
     const a=cos(yaw),b=sin(yaw),e=cos(pitch),h=sin(pitch);
     const tilt=hand*bank*roll*(1-.33*tail)+.024*sin(2.16*u-.31*d+beat);
     const A=cos(tilt),B=sin(tilt);
     o[3]=a*A-b*h*B;o[4]=e*B;o[5]=-b*A-a*h*B;
     o[6]=-a*B-b*h*A;o[7]=e*A;o[8]=b*B-a*h*A;
     o[9]=b*e;o[10]=h;o[11]=a*e;
   }
   const p=frames[90];p[0]=x;p[1]=y+sway+rise+.08*kick*lift;p[2]=z;
   for(let sign=-1;sign<=1;sign+=2)for(let j=1;j<=(sign<0?90-lo:hi-90);j++){
     const i=90+sign*j,prev=frames[i-sign],o=frames[i];
     for(let k=0;k<3;k++)o[k]=prev[k]+sign*.05*(prev[9+k]+o[9+k]);
   }
   if(part>0)return;
   const base=frames[64];
   for(let side=-1;side<=1;side+=2){
     const start=spineCount+(side>0?wingCount:0);
     const reach=pulse(7.92,10.21,11.76,13.71,u);
     const action=sin(beat+u*1.76+side*.83);
     const sweep=side*(.308*reach-.12+.09*action-.23*fade(13.59,16.39,u));
     const rise=side*(.19*action-.168+.22*reach);
     const C=cos(sweep),S=sin(sweep),pivot=side*1.74;
     for(let j=0;j<wingCount;j++){
       const f=frames[start+j],q=j/(wingCount-1);
       const angle=rise+side*q*q*(.159*sin(2.38*u+beat-1.39*q)-.15),A=cos(angle),B=sin(angle);
       for(let k=0;k<3;k++){
         const X=base[k+3],Y=base[k+6],Z=base[k+9],D=X*C-Z*S;
         f[k+3]=D*A+Y*B;f[k+6]=-D*B+Y*A;f[k+9]=X*S+Z*C;
         f[k]=base[k]+pivot*(X-f[k+3])-.45*(Y-f[k+6])-.05*Z;
       }
     }
   }
 }
 function absolute(x,y,z){
   return new V(worldX+right*x+front*z,y*stretch,worldZ+right*z-front*x);
 }
 const chart=[
   // Nearshore feeding grounds
   [22.86,-45.24,.0484,4,25],[32,-289,.31,12,28],[-181,-635,.74,13,21],
   [-417,-687,1.02,9,14],[-630,-902,1.31,17,37],[-863,-942,1.57,12,10],
   [-1263,-834,2.01,9,20],[-1531,-660,2.34,13,25],[-1715,-363,2.74,8,12],
   [-1667,-190,2.91,11,18],[-1695,35,3.18,7,20],[-1699,431,3.62,14,34],
   [-1560,620,3.87,14,22],[-1223,885,4.33,16,32],[-943,905,4.63,6,25],
   [-562,771,5.09,5,27],[-271,709,5.41,10,23],[-71,474,5.75,10,18],[43,123,6.15,7,20],
   // Sheltered waters of the inner bay
   [-147,-50,.1,37,42],[-340,-226,.8,64,58],[-422,-511,.85,24,38],
   [-641,-386,2.28,69,46],[-816,-537,3.37,42,51],[-1088,-621,2.07,40,32],
   [-1138,-287,2.4,51,60],[-1435,-176,1.18,44,42],[-1592,-36,2.15,27,36],
   [-1370,121,2.99,50,50],[-1426,322,3.11,36,42],[-1048,446,5.7,51,67],
   [-815,681,4.43,24,32],[-585,529,3.87,48,64],[-481,296,5.23,61,55],
   [-71,57,-.83,33,41],
   // Offshore waters, beyond the last inhabited platforms
   [574,-231,1.21,41,39],[208,-1065,2.42,52,54],[-280,-1222,.72,44,64],
   [-679,-1393,4.23,61,42],[-1374,-1243,3.84,38,40],[-1893,-1066,1.09,62,45],
   [-2103,-480,2.97,38,53],[-2321,130,.24,55,40],[-2071,633,5.3,42,41],
   [-1611,1233,2.4,47,53],[-1135,1333,5.58,47,40],[-672,1422,3.63,49,45],
   [-104,1125,2.45,44,50],[436,585,1.37,51,51]
 ];
 // Twenty-four individuals have evenly offset clocks. Every instant falls
 // inside someone's ascent. The other animals drift on individual cycles.
 const order=[34,26,7,42,12,19,40,8,31,3,15,37,1,28,10,45,5,24,14,36,21,16,44,4];
 const whales=chart.map(([x,z,bearing,width,length],id)=>{
   const rad=Math.hypot(x+870,z),newRadius=id>=35?1502:min(908,max(743,rad));
   x=(x+870)*newRadius/rad-870;z*=newRadius/rad;
   for(const s of wharves){
     const a=s/870,dx=x+870,r=dx*cos(a)-z*sin(a),side=z*cos(a)+dx*sin(a);
     if(abs(side)<82&&r>444&&r<871){
       const shift=(side<0?-107:107)-side;
       x+=shift*sin(a);z+=shift*cos(a);
     }
   }
   const slot=order.indexOf(id),phase=random()*tau,interval=slot>=0?50.4:43+35*random();
   const epoch=slot>=0?slot*2.1-9.27/.78:random()*interval;
   const bodyScale=id===34?3.08:slot>=0?2.79+.34*random():2.14+.89*random();
   return {id,x,z,bearing,width,length,interval,epoch,phase,slot,bodyScale,model:null};
 });
 function period(w,n){
   if(w.slot>=0)return {start:w.epoch+w.interval*n,tempo:.78};
   const phase=w.phase;
   const offset=.065*(sin(phase+2.317*n)-sin(phase))+.028*(cos(1.352*n)-1);
   const start=w.epoch+w.interval*(n+offset);
   const tempo=.76+.203*(.5+.5*cos(phase*2+1.73*n));
   return {start,tempo};
 }
 const locate=marineLife.feeding(whales,period,(w,n)=>{
   const base=w.bearing,p=w.phase;
   const drift=w.width*sin(1.468*n)*cos(p+.65*n),surge=w.length*sin(2.137*n);
   return [drift*cos(base)+surge*sin(base),-drift*sin(base)+surge*cos(base)];
 });
 function place(w,n){
   const p=w.phase,opening=w.id===34&&n===0;
   heading=w.bearing+(opening?0:.71*sin(p+2.33*n)+.23*sin(p*.48+.53*n));
   if(w.tideNumber!==n){w.tideNumber=n;w.water=locate(w,n)}
   [worldX,worldZ]=w.water;
   stretch=w.bodyScale;right=stretch*cos(heading);front=stretch*sin(heading);
   beat=p+1.72*n;
   lift=opening?1.15:.82+.38*(.5+.5*cos(p-.81*n));
   hand=opening?1:sin(beat-.447)>0?1:-1;
   roll=.82+.27*cos(p+n*1.53);
   fly=!opening&&((w.slot>=0?w.slot:w.id)+n*7+500000)%5<2;
   impactAt=fly?12.63:13.83;
   return heading;
 }


 // Mist, foam, flying droplets and rivulets share a single draw. Heights
 // at the waterline are interpolated from the same waves as the train bay.
 const capacity=6656,seeds=Array.from({length:3490},()=>Array.from({length:8},random));
 const viewSize=new T.Vector4(),px={value:540};
 const foam=new T.ShaderMaterial({
   depthWrite:false,transparent:true,uniforms:{uHalfHeight:px,uPigment:ink,uDark:night,
     uFroth:ocean.mesh?.material?.uniforms?.uFoam||ink,uClock:clock},
   vertexShader:`
    attribute vec4 plume;
    uniform float uHalfHeight,uClock;
    varying vec4 shade,patchUV;
    varying vec2 axis;
    void main(){
      vec4 pos=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*pos;
      float scale=length(modelMatrix[0].xyz);
      float px=scale*uHalfHeight*projectionMatrix[1][1]/max(.3,-pos.z);
      float size=plume.x*px;
      axis=vec2(0.,1.);
      float fade=1.-smoothstep(250.,890.,-pos.z);
      shade=vec4(plume.y*min(size,1.)*fade,plume.zw,1.);
      patchUV=vec4(0.);
      if(plume.z>=0.&&plume.z<.2){
        // Foam lies across the surface. Foreshorten it at grazing angles
        // and let it fade before it intersects the opaque wave depth.
        vec3 up=modelViewMatrix[1].xyz/scale;
        float facing=abs(dot(up,normalize(pos.xyz)));
        vec2 down=vec2(-up.x,up.y)+vec2((plume.w-.5)*.52,0.);
        if(length(down)>.01)axis=normalize(down);
        shade.w=clamp((.118+.68*facing)*(.48+.89*plume.w),.077,.824);
        patchUV.xy=position.xz*.332+uClock*vec2(.031,-.049);
        patchUV.zw=vec2(modelViewMatrix[0].x,modelViewMatrix[2].x)*(.166*plume.x/scale);
      }else if(plume.z>1.||plume.z<-3.){
        // Use the active view for both the direct and reflected spray.
        vec3 motion=mod(floor(plume.w/vec3(1.,256.,65536.)),256.)-128.;
        vec3 v=mat3(modelViewMatrix)*motion/(16.*scale);
        vec2 dir=(v.xy+pos.xy*v.z/max(.3,-pos.z))*vec2(1.,-1.);
        float speed=length(dir);
        if(speed>.001)axis=dir/speed;
        if(plume.z<-3.){
          // Sunlit condensate streaks gently along its projected drift.
          shade.w=1.+min(1.63,speed*(-plume.z-3.));
        }else{
          // Short segments represent attached water. Their extent covers
          // one sampling interval, independent of the camera shutter.
          float width=max(1.,size);
          bool stream=plume.z>=2.;
          float dt=plume.z-(stream?2.:1.);
          size=width+min(width*(stream?8.4:5.6),px*speed*dt);
          shade.y=max(1.001,size/width);
          if(stream)shade.w=-1.;
        }
        shade.z=shade.w<0.?fract(.21*position.x+.34*position.z+uClock*.127):
          fract(dot(motion,vec3(.2329,.1612,.5867)));
      }
      gl_PointSize=clamp(size,1.,157.);
    }`,
   fragmentShader:`
    uniform sampler2D uPigment,uFroth;
    uniform float uDark;
    varying vec4 shade,patchUV;
    varying vec2 axis;
    void main(){
      vec2 uv=gl_PointCoord*2.-1.;
      float hard=shade.y,seed=shade.z;
      bool foam=hard>=0.&&hard<.2;
      if(foam){
        uv=vec2(dot(uv,vec2(axis.y,-axis.x)),dot(uv,axis)/shade.w+.37);
        uv.y+=.47*(seed-.5)*(3.*uv.x*uv.x-1.);
      }else if(hard>1.||hard<-3.){
        uv=vec2(dot(uv,vec2(axis.y,-axis.x))*(hard>1.?hard:shade.w),dot(uv,axis));
      }
      float radius=length(uv);
      vec4 m=texture2D(uPigment,uv*(foam?.173:.204)+vec2(seed,.33*seed));
      float soft=hard<0.?1.:0.;
      float textureMix=smoothstep(.27,.67,m.r*.71+.29*m.g);
      float rim=radius+(textureMix-.5)*(.188+.419*soft);
      if(soft>.5)rim+=.16*(texture2D(uPigment,uv*.59+seed*.63).g-.5);
      float alpha=shade.x*(1.-smoothstep(clamp(hard,0.,.61),1.,rim));
      vec3 color=mix(vec3(.37,.71,.89),vec3(1.),.34+.32*textureMix+.26*soft);
      if(foam){
        vec2 surface=patchUV.xy+uv.x*patchUV.zw+uv.y*vec2(-patchUV.w,patchUV.z);
        vec3 net=texture2D(uFroth,surface+.012*(m.rg-.5),-.67).rgb;
        vec3 torn=texture2D(uFroth,surface*2.19+.077*net.rg+vec2(.71,.37),-.39).rgb;
        // Two scales of foam share their coordinates between adjacent
        // splats. The eddies, rather than the point boundary, define gaps.
        float bubbles=smoothstep(.23,.631,.36*net.r+.47*net.g+.32*torn.g+.24*m.b);
        float edge=.58*net.r+.32*torn.r+.36*m.r+.17*net.g;
        float lace=smoothstep(.108,.63,edge-.283*radius-.094*abs(uv.x));
        alpha=shade.x*(1.-smoothstep(.20,.98,radius))*(.023+lace*(.169+.871*bubbles));
        color=mix(vec3(.087,.386,.445),vec3(.975,1.,1.),.126+.32*textureMix+.31*bubbles+.245*lace);
      }else if(hard<.29)alpha*=.326+.81*textureMix;
      if(hard<-.37){
        float detail=texture2D(uPigment,uv*.72+seed*.39).r;
        color=mix(vec3(.266,.576,.68),vec3(1.),smoothstep(.061,.735,.51*detail+.64*textureMix));
        alpha*=.407+.896*smoothstep(.172,.81,textureMix+.31*detail);
        if(hard>-1.)alpha*=.19+.981*smoothstep(.313,.715,textureMix*.83+.326*detail);
      }
      if(shade.w<0.){
        // Mostly transparent film with a bright grazing edge. Its narrow
        // dark centre picks up the moving flank behind the falling water.
        float edge=abs(uv.x+.073*(m.g-.5)+.08*uv.y);
        float glint=smoothstep(.243,.609,edge);
        float coverage=(1.-smoothstep(.52,.98,edge))*(1.-smoothstep(.65,.996,abs(uv.y)));
        color=mix(vec3(.129,.312,.424),vec3(.95,.996,1.),.11+.73*glint+.16*textureMix);
        alpha=shade.x*coverage*(.279+.47*glint+.251*textureMix);
      }else if(hard>1.){
        float flash=1.-smoothstep(.05,.58,abs(uv.x+.34));
        color=mix(vec3(.2,.49,.66),vec3(1.),.24+.54*flash+.22*seed);
        alpha*=(.55+.45*flash)*(.63+.37*textureMix);
      }
      color*=mix(vec3(1.067,1.06,1.04),vec3(.186,.375,.561),uDark);
      gl_FragColor=vec4(color,clamp(alpha,0.,1.));
      #include <colorspace_fragment>
    }`
 });
 // A shock front first climbs up the flank, is torn into filaments by
 // the local impulse and falls back as a spreading band of churned water.
 // Position, launch time and gravity are defined in space, not screen UV.
 const ringCols=144,ringRows=8;
 const shockMat=new T.ShaderMaterial({
   uniforms:{uFringe:foam.uniforms.uFroth,uBreakup:ink,uDark:night,uClock:clock},
   transparent:true,side:T.DoubleSide,depthWrite:false,
   vertexShader:`
    attribute vec4 foamShape;
    varying vec4 fringe;
    varying vec3 crestLocal;
    void main(){
      crestLocal=position;
      fringe=foamShape;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
   `,
   fragmentShader:`
    uniform sampler2D uFringe,uBreakup;
    uniform float uDark,uClock;
    varying vec4 fringe;
    varying vec3 crestLocal;
    void main(){
      float y=fringe.y;
      vec2 low=crestLocal.xz*.151+vec2(.029,-.043)*uClock;
      float crest=smoothstep(-.026,.29,y);
      vec2 coord=mix(low,vec2(fringe.x*5.0+.201*crestLocal.x,crestLocal.y*.512-uClock*.573+.136*y),crest);
      vec4 cloud=texture2D(uBreakup,coord*.731);
      vec4 split=texture2D(uBreakup,coord*vec2(3.,1.86));
      vec3 bubbles=texture2D(uFringe,coord*1.32+cloud.rg*.163).rgb;
      vec3 comb=texture2D(uFringe,low*4.36+cloud.gr*.13+vec2(.25,0.)).rgb;
      float torn=.37*cloud.r+.14*split.r+.15*cloud.g+.22*bubbles.r+.21*bubbles.g+.117*comb.r;
      float dissolve=1.-smoothstep(.51,1.039,y);
      float fingers=1.-smoothstep(.34,.85,abs(y-1.));
      float net=smoothstep(.216,.618,torn);
      float tiny=smoothstep(.312,.32+.37*crest,split.g*.49+.51*comb.g);
      float streak=smoothstep(.21,.62,torn*.81+fringe.w*.148+cloud.b*.29-.116*fingers);
      float milk=mix(.69*net+.31*tiny,.37*net+.61*streak,crest);
      float breaking=clamp(milk+.45*bubbles.g+.21*split.r-.09,0.,1.);
      vec3 water=mix(vec3(.049,.247,.31),vec3(.929,.989,1.),breaking);
      water*=mix(vec3(1.15,1.144,1.07),vec3(.176,.346,.526),uDark);
      water*=.77+.53*fringe.w;
      float unease=smoothstep(.21,.813,split.r*.49+.66*cloud.r+.17*bubbles.g);
      float alpha=.71*fringe.z*dissolve*(.03+.97*milk)*(.286+.747*breaking)*(.237+1.47*unease);
      gl_FragColor=vec4(water,clamp(alpha,0.,.91));
      #include <colorspace_fragment>
    }
   `
 });
 shockMat.forceSinglePass=true;
 function shockMesh(root){
   const shape=new T.BufferGeometry(),points=(ringCols+1)*(ringRows+1),indices=[];
   const coords=new T.BufferAttribute(new Float32Array(points*3),3).setUsage(T.DynamicDrawUsage);
   const varying=new T.BufferAttribute(new Float32Array(points*4),4).setUsage(T.DynamicDrawUsage);
   for(let c=0;c<ringCols;c++)for(let j=0;j<ringRows;j++){
     const p=c*(ringRows+1)+j,q=p+ringRows+1;
     indices.push(p,q,p+1,p+1,q,q+1);
   }
   shape.setAttribute('position',coords);shape.setAttribute('foamShape',varying);
   shape.setIndex(indices);
   const mesh=new T.Mesh(shape,shockMat);mesh.frustumCulled=false;
   mesh.name='触浪 · 破碎水帘';root.add(mesh);
   return {coords,varying,mesh};
 }
 const shockPhases=Array.from({length:ringCols+1},(_,i)=>{
   const angle=tau*i/ringCols;
   return [cos(angle),sin(angle),angle,.42*sin(angle*9)+.27*sin(angle*17-.585)+.24*cos(31*angle)+.07*sin(55*angle)];
 });
 function ribbons(model,u,t,tempo){
   const tail=u>16.93,rising=u<11.83;
   const elapsed=(u-(tail?17.94:rising?8.44:impactAt))/tempo;
   const ramp=tail?.81:rising?.995:fly?1.47:1.19;
   const life=pulse(-.21,.359,1.22,3.22,elapsed)*pulse(6.65,7.83,19.02,19.83,u);
   if(model.shock)model.shock.mesh.visible=false;
   if(!medium||life<.002||waveWeight<.006)return;
   const {coords,varying,mesh}=model.shock||(model.shock=shockMesh(model.root));
   mesh.visible=true;
   const originX=hand*(tail?1.47:rising?-.17:fly?.06:-.44);
   const originZ=tail?.82:rising?1.08:fly?-4.14:-4.54;
   const gravity=9.81/stretch,phase=beat+1.11;
   for(let i=0;i<=ringCols;i++){
     const [dx,dz,a,chop]=shockPhases[i];
     const g=.566+.247*cos(a*4+phase)+.189*sin(a*13+phase)+.197*chop;
     const m=.49+.41*chop+.14*sin(a*5+phase);
     const age=elapsed-.18*dz+.179*chop-.39*(1.-g)+.2;
     const amplitude=fade(-.01,.241,age);
     const ahead=max(.013,age);
     const surge=sqrt(ahead)*(.743+.52*g)*ramp;
     const vertical=tail?1.2:rising?1.19:2.29;
     const launch=vertical*ramp*(.641+.83*m+.179*g);
     const height=max(.003,launch*ahead-.5*gravity*ahead*ahead);
     const air=amplitude*(1.-fade(.66,1.92,ahead))*fade(.02,.22,height);
     const sx=(tail?1.76:rising?1.83:1.93)+surge+chop*.16;
     const sz=(tail?.71:rising?2.55:3.27)+surge+chop*.24;
     const x=originX+dx*sx,z=originZ+dz*sz;
     const spread=.529+.147*cos(5*a+phase)+.391*surge;
     const white=fade(-.024,.541,age)*(.53+.62*m)*life*waveWeight;
     const side=sin(phase*3+a*4.0)*.22;
     for(let j=0;j<=ringRows;j++){
       const k=i*(ringRows+1)+j,q=(j-4)*.25;
       const s=j<4?(4-j)*.25:0,h=max(0,q);
       const roll=h*.097*surge-.624-.049*g+.11*h*h;
       const jet=h*(-.811+.144*chop);
       const r=j<4?s*spread+roll:roll+jet;
       const even=sqrt(max(.013,elapsed+.021))*.996*ramp;
       const dr=r+.79*(even-surge)-.146*chop;
       const X=x+dx*dr+side*dz*h,Z=z+dz*dr-side*dx*h;
       const y=sea(X,Z,t)+.037+(j<4?.054*(1.-s):(.043+min(.29,height*.19)*sin(Math.PI*h))*air);
       const opacity=j<4?(.39+.56*g)*(1.-s*s):air*(.737-.53*h);
       coords.setXYZ(k,X,y,Z);
       varying.setXYZW(k,i/ringCols,q,white*opacity,g*(.56+.38*h));
     }
     // The crown tears into short pressure jets. Their centres obey the
     // same ballistic arc as the fine droplets. The denser material falls
     // sooner. Random offsets are fixed to each packet for stable scrubbing.
     if(near&&height>.014&&air>.018&&m>.083){
       const impulse=launch-gravity*ahead;
       const strength=white*air;
       const fan=.27+.29*surge+.074*height;
       const tip=.34*surge+.31*height;
       for(let j=0;j<19;j++){
         const [w,e,r,l,h,n,v,f]=seeds[(1961+i*19+j)%3451];
         const q=.033+.985*w*w;
         const spray=.29+.693*e+.292*air;
         const U=.641*(r-.5)*(.527+q)*fan,V=.789*(l-.5)*(.586+q)*fan;
         const D=tip*q-.573-.189*g;
         const X=x+dx*D+U,Z=z+dz*D+V;
         const Y=sea(X,Z,t)+.027+height*q*spray;
         const vx=dx*(surge/(2*ahead)+.31*q*impulse)+.74*U;
         const vz=dz*(surge/(2*ahead)+.31*q*impulse)+.74*V;
         if(j<8){
           const width=(.271+.498*h+.05*height)*(1.-.296*q);
           point(X,Y,Z,width,(.234+.234*v)*strength*(1.-.58*q),-2.0,f);
         }else if(j<12){
           const width=(.113+.276*v)*(1.-.27*q);
           point(X,Y,Z,width,(.521+.387*h)*strength*(1.-.462*q),-.57,f);
         }else{
           drop(X,Y,Z,.016+.054*e,strength*(.65+.35*n),vx,impulse*q*spray,vz,.021+.036*v);
         }
       }
     }
   }
   coords.needsUpdate=varying.needsUpdate=true;
 }
 function assemble(w){
   const root=new T.Group(),spume=new T.BufferGeometry();
   root.name='座头鲸 '+(w.id+1);root.userData.whaleId=w.id;population.add(root);
   const rig=new T.DataTexture(new Float32Array(skeleton.length),3,rigCount,T.RGBAFormat,T.FloatType);
   const pos=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
   const size=new T.BufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
   spume.setAttribute('position',pos);spume.setAttribute('plume',size);
   const body=new T.Mesh(close.geo,coat(rig,w.phase)),spray=new T.Points(spume,foam);
   body.name='鲸身 · 喉褶与胸鳍';spray.name='呼吸 · 浪花';
   // Smooth bony silhouette for reflected and submerged layers. Use the full
   // relief of the eye and the barnacles on the exposed, visible surface.
   body.userData.waterShape=distant.geo;
   body.frustumCulled=spray.frustumCulled=false;
   spray.onBeforeRender=renderer=>{
     renderer.getCurrentViewport(viewSize);px.value=.5*viewSize.w;foam.uniformsNeedUpdate=true;
   };
   root.add(body,spray);
   return {root,body,spray,spume,pos,size,rig};
 }
 let used,dust,sizes,near,medium,waveWeight;
 function point(x,y,z,d,a,hard,seed){
   if(a<.009||d<.009||used>=capacity)return;
   dust.setXYZ(used,x,y,z);sizes.setXYZW(used,d,a,hard,seed);used++;
 }
 // Three signed velocities fit in one float, reusing the texture seed
 // channel. Motion blur grows with speed, leaving tiny beads at the apex.
 const speedByte=v=>min(255,max(0,Math.round(v*16)+128));
 const packedVelocity=(x,y,z)=>speedByte(x)+256*speedByte(y)+65536*speedByte(z);
 function drop(x,y,z,d,a,vx,vy,vz,shutter=.016){
   const motion=packedVelocity(vx,vy,vz);
   point(x,y,z,d,a,1+shutter,motion);
 }
 const heights=new Float32Array(52*52),stamp=new Uint32Array(52*52);
 let serial=0;
 function seaNode(i,j,t){
   const k=i+52*j;
   if(stamp[k]!==serial){
     heights[k]=water((i-26)*.58,(j-26)*.58,t)*waveWeight;
     stamp[k]=serial;
   }
   return heights[k];
 }
 function sea(x,z,t){
   if(waveWeight<=0)return 0;
   const a=x/.58+26,b=z/.58+26,i=floor(a),j=floor(b);
   if(i<0||i>50||j<0||j>50)return water(x,z,t)*waveWeight;
   return lerp(lerp(seaNode(i,j,t),seaNode(i+1,j,t),a-i),
      lerp(seaNode(i,j+1,t),seaNode(i+1,j+1,t),a-i),b-j);
 }
 const blowAt=9.42;
 function blow(u,t,tempo,model){
   if(u<blowAt||u>blowAt+3.78)return;
   const elapsed=u-blowAt,trace=model.vapour||(model.vapour=new Float32Array(18*4));
   // Each parcel starts where the twin nares actually were at release.
   // Resampling the short exhalation on a coarse grid also keeps the
   // trajectory reproducible after scrubbing backwards or switching views.
   const wind=scene.userData.weather?.wind?.value??1;
   if(model.event!==beat||model.wind!==wind){
     model.event=beat;model.wind=wind;
     for(let j=0;j<18;j++){
       const stamp=1.17*j/17;
       spine(blowAt+stamp,t-(elapsed-stamp)/tempo);
       const f=frames[53];
       trace[j*4]=f[0]+2.*f[6];trace[j*4+1]=f[1]+2.*f[7];
       trace[j*4+2]=f[2]+2.*f[8];trace[j*4+3]=f[6];
     }
     skeleton.set(model.rig.image.data);
   }
   // The exhalation is a short impulse. The jet entrains air quickly,
   // then the same wind as the swell (.29, .957) carries the light mist.
   // A denser fraction of the spray falls ballistically through the fan.
   const gust=wind*(3.39+.51*cos(beat))/stretch;
   const wx=(.29*cos(heading)-.957*sin(heading))*gust;
   const wz=(.29*sin(heading)+.957*cos(heading))*gust;
   for(let i=0;i<924;i+=near?1:medium?2:5){
     const [life,a,b,c,g,h,k,r]=seeds[i],side=(i+(i>>2))%2?1:-1,rad=a*tau;
     const dx=cos(rad)*sqrt(b),dz=sin(rad)*sqrt(b);
     const q=i<202?fract(life+elapsed*(2.71+g*.57)):0;
     const release=i<202?elapsed-q*.319:life*1.114;
     const age=(elapsed-release)/tempo;
     if(release<=0||release>=1.126||age<0||age>3.47)continue;
     const air=pulse(0,.083,.67,1.126,release);
     if(air<.008)continue;
     const pos=release*17/1.17,idx=4*floor(pos),f=fract(pos);
     const bx=lerp(trace[idx],trace[idx+4],f),by=lerp(trace[idx+1],trace[idx+5],f);
     const bz=lerp(trace[idx+2],trace[idx+6],f),lean=lerp(trace[idx+3],trace[idx+7],f);
     const power=.68+.34*pulse(0,.13,.43,.92,release)+.045*cos(19.3*release+beat);
     const drift=age*(1-exp(-age*2.13));
     if(i<202){
       const width=.059+(.32+.23*h)*q**1.37;
       const vx=dx*width+.209*side*q+age*(wx*.53+lean),vz=dz*width+age*(.67+wz*.56);
       const rise=(1.88+.79*g)*power*q*(1.39-.39*q);
       const opacity=(.68-.36*q)*(1-fade(.24,1,q))*air;
       drop(bx+side*.142+vx,by+rise,bz+vz,.025+.114*k*k,opacity,vx*2.48,6.1*power*(1.39-.78*q),vz*2.48,.019);
     }else if(i<702){
       const drag=2.24+.74*c;
       const speed=(1.49+2.87*g+.57*h)*power;
       const reach=1.-exp(-age*drag);
       const roll=.82*age+9.5*release+beat;
       const spread=(.31+1.31*b)*reach*(.36+.77*age);
       const X=bx+side*(.141+.536*reach)+.35*lean+spread*dx+wx*drift+.21*drift*sin(roll);
       const Y=by+speed*reach-.403*age*age+.18*reach*sin(roll+1.71*dx);
       const Z=bz+.374*reach+spread*dz+wz*drift+.23*drift*cos(roll);
       const width=(.216+1.25*unit(age*.93))*(.54+.74*r);
       const opacity=(near?.133:medium?.218:.373)*pulse(.023,.183,.57,2.38,age)*air;
       const axis=packedVelocity(wx+dx*.69+.36*side,speed*drag*(1.-reach)-.806*age,wz+dz*.69);
       point(X,Y,Z,width,opacity*(1.-.48*b),-3.48-.67*k,axis);
     }else{
       const vx=side*.44+dx*.97+wx*.33,vy=(2.31+g*2.91)*power,vz=.35+wz*.38+dz*1.11;
       drop(bx+side*.141+age*vx,by+age*vy-4.905*age*age/stretch,bz+age*vz,
         .011+.047*k*k*k,.862*pulse(0,.07,.83,2.31,age)*air,vx,vy-9.81*age/stretch,vz,.013+.014*h);
     }
   }
 }
 // Find contact on meridians of the bent body. This works when upright,
 // when the broad back rolls almost flat, and again at the tail stock.
 const meridians=Array.from({length:48},(_,j)=>Array.from({length:55},(_,i)=>bodyAt(-8.45+i*.298,j*tau/48)));
 // Pressure at emergence is a sequence of wet cross-sections. Each packet
 // starts on the actual water line of a previous pose. Its speed follows
 // that section of the whale, while gravity keeps the water behind.
 const waterHistory=new Float32Array(skeleton.length);
 const sprays=24,lifeSteps=13,interval=.093;
 function launchLine(cache,index,at,u,tempo){
   const span=.074;
   spine(u-span*tempo,at-span);
   waterHistory.set(skeleton);
   spine(u,at);
   const out=cache.line;
   for(let i=0;i<sprays;i++){
     const arc=meridians[i*2+(index%2)],key=i*7;
     out[key+5]=0;
     let px,py,pz;
     for(let j=0;j<arc.length;j++){
       const [x,y,z]=arc[j],row=90+Math.round(10*z),q=z-(row-90)*.1,f=frames[row];
       const X=f[0]+x*f[3]+y*f[6]+q*f[9],Y=f[1]+x*f[4]+y*f[7]+q*f[10],Z=f[2]+x*f[5]+y*f[8]+q*f[11];
       if(j&&py>=0&&Y<0){
         let d=unit(py/(py-Y));
         const level=water(lerp(px,X,d),lerp(pz,Z,d),at);
         d=unit((py-level)/(py-Y));
         const xx=lerp(px,X,d),zz=lerp(pz,Z,d);
         const l=row*12;
         const v=(Y-waterHistory[l+1]-x*waterHistory[l+4]-y*waterHistory[l+7]-q*waterHistory[l+10])/span;
         const dx=xx-f[0],dz=zz-f[2],r=max(.071,Math.hypot(dx,dz));
         const strength=fade(-.31,1.72,v)*(fly?1.:.687);
         out[key]=xx;out[key+1]=level;out[key+2]=zz;
         out[key+3]=dx/r;out[key+4]=dz/r;out[key+5]=strength;
         out[key+6]=max(.27,min(1.42,.56+.323*v));
         break;
       }
       px=X;py=Y;pz=Z;
     }
   }
   cache.pass=beat;cache.index=index;
 }
 function backwash(model,u,t,tempo,current){
   if(u<=7.52||u>12.43||waveWeight<.04)return;
   if(!model.line)model.line=Array.from({length:lifeSteps},()=>({line:new Float32Array(sprays*7)}));
   const clock=(u-7.52)/(tempo*interval),first=floor(clock);
   const gravity=9.81/stretch,drive=waveWeight*(fly?1.:.86);
   const wind=scene.userData.weather?.wind?.value||0;
   let changed=false;
   for(let k=0;k<lifeSteps&&k<=first;k++){
     const n=first-k,age=(clock-n)*interval,launch=u-age*tempo;
     const wake=pulse(7.52,8.26,fly?10.69:9.52,fly?11.62:10.91,launch)*drive;
     if(wake<.03)continue;
     const cache=model.line[n%lifeSteps];
     if(cache.pass!==beat||cache.index!==n||cache.wind!==wind){
       launchLine(cache,n,t-age,launch,tempo);
       cache.wind=wind;changed=true;
     }
     const p=cache.line;
     for(let i=0;i<sprays;i++){
       const key=i*7,strength=p[key+5]*wake;
       if(strength<.031)continue;
       const x=p[key],y=p[key+1],z=p[key+2],dx=p[key+3],dz=p[key+4];
       const seed=(n*173+i*7)%3483;
       const noise=seeds[seed+5][0],energy=p[key+6]*(.69+.64*noise);
       const light=strength*(.43+.75*noise);
       for(let j=0;j<6;j++){
         const [a,b,c,d,e,h,g,f]=seeds[seed+j];
         const dt=age-a*interval;
         if(dt<=0)continue;
         const exit=fade(0,.068,dt)*(1-fade(.539,1.176,dt));
         const vout=(.26+.913*b)*(.71+.369*energy);
         const yaw=(c-.5)*.869;
         const vx=dx*vout-dz*yaw,vz=dz*vout+dx*yaw;
         const vy=(.647+1.72*d)*energy;
         const H=y+dt*(vy-.5*gravity*dt),X=x+.09*dx+vx*dt,Z=z+.09*dz+vz*dt;
         const base=sea(X,Z,t);
         if(j<2){
           const opacity=exit*light*(.39+.32*e);
           point(X,base+.047,Z,.41+.389*d,opacity,.078,g);
           if(H>base&&h>.26)point(X,H,Z,(.239+.288*h)*(1.-.31*dt),opacity*.514,-1.8,f);
         }else if(H>base){
           const visible=exit*light*fade(.004,.11,H-base);
           if(j===2)point(X,H,Z,.089+.212*c,visible*.47,-.47,h);
           else drop(X,H,Z,.014+.036*e,visible*(.71+.28*g),vx,vy-gravity*dt,vz,.017+.024*f);
         }
       }
     }
   }
   if(changed)skeleton.set(current);
 }
 function foamEdge(u,t){
   const rising=pulse(7.25,8.41,9.07,10.67,u),falling=pulse(impactAt-.56,impactAt,impactAt+.58,impactAt+1.7,u);
   const churn=.12+.64*rising+.85*falling+.29*pulse(14.5,15.3,16.1,17.71,u);
   for(let i=0;i<48;i+=near?1:3){
     const arc=meridians[i];let px,py,pz;
     for(let j=0;j<arc.length;j++){
       const [x,y,z]=arc[j],row=90+Math.round(z*10),f=frames[row],offset=z-(row-90)*.1;
       const Y=f[1]+x*f[4]+y*f[7]+offset*f[10];
       const X=f[0]+x*f[3]+y*f[6]+offset*f[9],Z=f[2]+x*f[5]+y*f[8]+offset*f[11];
       if(j>0&&py*Y<=0&&Math.abs(py-Y)>.00001){
         let q=py/(py-Y);
         const level=sea(lerp(px,X,q),lerp(pz,Z,q),t);
         q=unit((py-level)/(py-Y));
         const a=lerp(px,X,q),b=lerp(pz,Z,q);
         let dx=a-f[0],dz=b-f[2];
         const r=1/max(.24,Math.hypot(dx,dz));dx*=r;dz*=r;
         // At low displacement only a few sectors churn. Let foam gather
         // in pairs of opposing eddies, fade as it stretches and leave
         // water visible between them, particularly around the tail.
         const angle=i*tau/48;
         const wave=sin(4*angle+1.73*u+beat)+.62*cos(9*angle-.931*u)+.41*sin(13*angle+.44*u);
         const aerated=.31+.69*fade(-1.06,1.17,wave);
         const swirl=.24*cos(3*angle+t*.81+beat);
         for(let k=0;k<(near?17:9);k++){
           const [c,d,e,g,h,l,m,p]=seeds[924+i*17+k],rate=.58+.68*c,age=fract(u*rate+g);
           const amp=sin(age*Math.PI),scatter=.12+.7*age;
           const spread=-.064+scatter*(.17+.92*d*d+.31*aerated)+.82*age*churn;
           const side=(swirl+.61*(p-.5))*age;
           const U=a+dx*spread+dz*side+(l-.5)*scatter,W=b+dz*spread-dx*side+(m-.49)*scatter;
           const base=sea(U,W,t)+.032;
           if(k<4){
             const height=churn*(.096+1.13*p*p),speed=rate*(.26+.62*d+.78*churn);
             drop(U,base+4*age*(1-age)*height,W,.012+.058*h*h*h,amp*(.32+.63*e)*aerated,
                 dx*speed,4*(1-2*age)*height*rate,dz*speed,.023);
           }else{
             const curl=k<8?churn*amp*(.016+.11*p*p):0;
             const size=(.139+.142*h+.806*h*h*h)*(.77+.53*age);
             const density=(.26+.67*e)*(.63+.7*churn)*aerated;
             point(U,base+curl+.017,W,size,amp*density*(1-.57*age),.17,p);
           }
         }
       }
       px=X;py=Y;pz=Z;
     }
   }
 }
 // Neighbouring droplets share a launch point and impulse. Prepare both
 // impact patterns once. Only scale, gravity and wave heights vary at run time.
 const crowns=[false,true].map(isTail=>Array.from({length:1420},(_,i)=>{
   const [a,b,c,d,e,h,k,p]=seeds[1834+i];
   const [delay,angle,kick,surge,base,off]=seeds[1740+(i%41)+(isTail?41:0)];
   const spray=i<1130,dir=tau*(spray?angle+.051*(b-.5):b);
   const dx=cos(dir)*(isTail?1.42:1),dz=sin(dir)*(isTail?.65:1.52);
   const radius=spray?.61+.91*base+.47*h:.67+1.3*h;
   const speed=spray?.54+.82*surge+.54*k:.65+1.09*k;
   return {
     start:((spray?.75*delay+.25*a:a)-.28)*(isTail?.73:1.12),
     x:dx*radius,z:dz*radius+(spray?off+.51*p-.755:(p-.5)*1.39),
     vx:dx*speed,vy:spray?.78+2.44*kick+1.11*c:0,vz:dz*speed,c,d,e,h,k
   };
 }));
 function splash(u,t,when,isTail){
   const elapsed=(u-when)/.82;
   if(elapsed<-.32||elapsed>4.06)return;
   const power=isTail?.79:fly?1.65:1.29;
   const bx=hand*(isTail?1.63:fly?-.37:-.51),bz=isTail?.92:fly?-4.83:-4.31;
   const strength=(1-fade(19.26,19.84,u))*(near?1:1.47),gravity=9.81/stretch;
   const pattern=crowns[isTail?1:0];
   for(let i=0;i<pattern.length;i+=near?1:medium?3:8){
     const jet=pattern[i],age=elapsed-jet.start;
     if(age<=0||age>=(i<238?1.71:3.23))continue;
     const {c,d,e,h,k}=jet;
     const X=bx+jet.x+jet.vx*power*age,Z=bz+jet.z+jet.vz*power*age;
     const y=sea(X,Z,t)+.035;
     if(i<238){
       const fog=power*(.52+1.04*c)*(1-exp(-age*3.42))-.68*age;
       point(X,y+max(0,fog),Z,.3+.61*d,.23*strength*pulse(0,.18,.51,1.71,age),-1,h);
       continue;
     }
     const vy=jet.vy*power;
     const rise=age*(vy-.5*gravity*age);
     const life=strength*pulse(0,.094,.57,3.23,age);
     if(rise>.018){
       const sheet=(1-fade(.053,.56+.34*h,age))*(1-k);
       const diameter=.014+.043*d*d+.073*sheet;
       drop(X,y+rise,Z,diameter,life*(.3+.61*e+.09*sheet),
         jet.vx*power,vy-gravity*age,jet.vz*power,.016+.043*sheet);
     }else{
       const churn=1-fade(.23,1.61,age);
       point(X,y+churn*.133*c+.013,Z,.126+.219*d+.659*d*d*d,life*(.34+.51*e),.11,h);
     }
   }
 }
 // Adjacent samples along the moving rim form a strip of falling water.
 // The two wings share a draw, but never a triangle across the body.
 const fallCols=max(close.fins.length,close.flukes.length)/2-1,fallRows=10,fallStride=fallRows+1;
 const fallSamples=Array.from({length:6},()=>new Float32Array(2*(fallCols+1)*3));
 const fallingMat=new T.ShaderMaterial({
   uniforms:{uRipples:ink,uFoam:foam.uniforms.uFroth,uNight:night,uDusk:warm,
     uSkyDay:dayMap,uSkyGold:goldMap,uSecond:clock},
   transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`
    attribute vec4 flow;
    varying vec4 sheet;
    varying vec3 eye;
    void main(){
      sheet=flow;
      vec4 p=modelViewMatrix*vec4(position,1.);
      eye=-p.xyz;
      gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    uniform sampler2D uRipples,uFoam,uSkyDay,uSkyGold;
    uniform float uNight,uDusk,uSecond;
    varying vec4 sheet;
    varying vec3 eye;
    void main(){
      // Texture motion is parameterised by release time. Ripples stretch
      // with the accelerating sheet before the rims separate into beads.
      vec2 st=vec2(sheet.x,sheet.z);
      float age=sheet.y;
      vec3 slow=texture2D(uRipples,st*vec2(2.31,.206)).rgb;
      vec2 uv=st*vec2(10.49,.529)+.099*slow.gr;
      vec3 fast=texture2D(uRipples,uv).rgb;
      vec3 fine=texture2D(uFoam,uv*vec2(1.78,1.06)+.074*fast.gr).rgb;
      // Adjacent lanes separate under strain, leaving finer filaments
      // parallel to gravity and holes through which the sky is visible.
      vec2 bend=vec2(.179*(slow.r-.5)+.081*(fast.r-.5),.043*slow.g);
      vec3 lanes=texture2D(uRipples,st*vec2(19.81,.235)+bend).rgb;
      float strand=.261*slow.r+.469*lanes.r+.249*fast.r+.061*fast.g+.103*fine.g+.027*fine.r;
      float tear=age*(1.31-.62*slow.r)+.136*(.51-slow.r);
      float body=smoothstep(.406+.456*tear,.53+.469*tear,strand);
      float border=1.-smoothstep(.008,.051,abs(strand-.488-.459*tear));
      // Crumpled clear films pick up the same moving sky as the wet back.
      // Their edges and ruptured bubbles scatter white light.
      vec3 n=cross(dFdx(eye),dFdy(eye));
      n=normalize(n/max(.000000001,length(n))+.62*(vec3(slow.g,fast.g,fine.g)-.5));
      vec3 v=normalize(eye);
      float grazing=1.-abs(dot(n,v));
      vec3 r=(vec4(reflect(-v,n),0.)*viewMatrix).xyz;
      vec2 envUv=vec2((atan(r.x,-r.z)+.0049*uSecond)*.15915494,
                      clamp(asin(clamp(r.y,0.,.9999))*.63662,.002,.998));
      vec3 a=texture2D(uSkyDay,envUv+vec2(.219,0.),1.).rgb;
      vec3 b=texture2D(uSkyGold,envUv+vec2(.938,0.),1.).rgb;
      vec3 light=exp2((mix(a,b,uDusk)-.56)/.112);
      vec3 mirror=mix(vec3(.012,.096,.138),light/(light+.421),smoothstep(-.13,.08,r.y));
      float gleam=clamp(.105+.669*border+.357*fine.g+.306*grazing+.32*(slow.g-.51),0.,1.);
      vec3 colour=mix(mirror,vec3(.934,1.,1.),gleam);
      colour*=mix(vec3(1.03,1.098,1.117),vec3(1.22,.942,.837),uDusk);
      colour*=mix(vec3(1.),vec3(.224,.336,.51),uNight);
      float density=.097+.243*gleam+.191*border+.129*grazing;
      gl_FragColor=vec4(colour,clamp(body*sheet.w*density,0.,.854));
      #include <colorspace_fragment>
    }`
 });
 fallingMat.forceSinglePass=true;
 function fallingMesh(root){
   const shape=new T.BufferGeometry(),n=2*(fallCols+1)*fallStride,indices=[];
   const xyz=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
   const flow=new T.BufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);
   for(let i=0;i<2*fallCols;i++)for(let j=0;j<fallRows;j++){
     const p=i*fallStride+j,q=p+2*fallStride;
     indices.push(p,q,p+1,p+1,q,q+1);
   }
   shape.setAttribute('position',xyz);shape.setAttribute('flow',flow);shape.setIndex(indices);
   const mesh=new T.Mesh(shape,fallingMat);
   mesh.frustumCulled=false;mesh.name='鲸鳍 · 飞沫与沥水';root.add(mesh);
   return {mesh,xyz,flow};
 }
 function runoff(model,u,t,tempo,current,distance){
   const tail=u>14.6,gate=fade(134,93,distance)*waveWeight;
   const liftOff=tail?pulse(14.68,15.81,17.28,18.47,u):
     pulse(8.34,9.51,10.84,fly?12.91:13.78,u);
   if(liftOff*gate<.002)return;
   const edge=tail?close.flukes:close.fins,cols=edge.length>>1;
   const {mesh,xyz,flow}=model.film||(model.film=fallingMesh(model.root));
   const dt=.286,gravity=9.81/stretch;
   const wind=(scene.userData.weather?.wind?.value??1)/stretch;
   const wx=(.29*cos(heading)-.957*sin(heading))*wind;
   const wz=(.29*sin(heading)+.957*cos(heading))*wind;
   // Use the same bind vertices as the whale shader, with a short exposure-
   // independent pose history. No particle buffers are integrated forward.
   for(let k=0;k<fallSamples.length;k++){
     if(k)spine(u-k*dt*tempo,t-k*dt,tail?1:-1);
     const next=fallSamples[k],src=k?skeleton:current;
     for(let i=0;i<edge.length;i++){
       const id=edge[i],l=3*id,offset=12*close.row[id];
       const x=close.xyz[l],y=close.xyz[l+1],z=close.residual[id];
       for(let j=0;j<3;j++){
         const a=offset+j;
         next[i*3+j]=src[a]+x*src[a+3]+y*src[a+6]+z*src[a+9];
       }
     }
   }
   skeleton.set(current);
   const flowTime=u/tempo,thinning=liftOff*gate*(tail?.962:fly?.931:.671);
   let visible=false;
   for(let i=0;i<edge.length;i++){
     const right=i>=cols,span=right?i-cols:i,s=span/(cols-1),sign=right?1:-1;
     const offset=i*3,vertex=(span*2+Number(right))*fallStride;
     const [a,b,c,d,e,h,,r]=seeds[693+i];
     const pulsePhase=19.7*s+beat+sign*.51;
     const surge=.59+.26*sin(pulsePhase)+.14*cos(53.1*s+beat);
     const mask=fade(.026,.169,s)*(1.-fade(.968,1.,s))*(tail?1.:.74+.31*s);
     const release=flowTime+(beat%tau)*.24+sign*.57;
     const speed=.536+.298*surge+.153*e;
     const spray=.51+.68*sin(pulsePhase*1.431);
     const kickX=sign*(.092+.107*surge),kickZ=(tail?-.162:.155)+.118*surge;
     const period=.088+.038*r,tick=u/(tempo*period)+7.4*d;
     const base=floor(tick),lag=tick-base,jCount=Math.ceil(1.081/period);
     const active=mask*thinning;
     // Emit film vertices every few centimetres of travel. Beads release
     // from the same moving surface, but keep their own launch timestamps.
     for(let j=0;j<fallStride+(active>.063?jCount:0);j++){
       const wet=j<fallStride,n=j-fallStride;
       const bead=wet?null:seeds[(i*103+(base-n)%331+131)%3487];
       const age=wet?j*.058:(lag+n+.29*bead[0])*period;
       if(!wet&&(age>1.081||age<.072))continue;
       const time=age/dt,cell=floor(time),f=time-cell;
       const p=fallSamples[cell],q=fallSamples[cell+1],prev=fallSamples[max(0,cell-1)],next=fallSamples[cell+2];
       // Hermite interpolation supplies a continuous local velocity even
       // as the shoulder turns over. Gravity acts in world metres.
       const h0=f*f*(3-2*f),h1=f*(1-f)*(1-f),h2=f*f*(f-1);
       const d0=6*f*(1-f),d1=1+f*(3*f-4),d2=f*(3*f-2);
       const mid=offset+1,dy=q[mid]-p[mid],y1=.5*(next[mid]-p[mid]),y0=cell?.5*(q[mid]-prev[mid]):2*dy-y1;
       const launch=p[mid]+h0*dy+h1*y0+h2*y1;
       if(!wet&&launch<=.014)continue;
       const split=wet?0:fade(.073,.459,age);
       const vy=-.79*(d0*dy+d1*y0+d2*y1)/dt-speed-(wet?0:.276*split*bead[5]);
       const Y=launch+age*(vy-.5*age*gravity);
       if(!wet&&Y<-.62)continue;
       const exposed=fade(.014,.297,launch);
       const aerated=.611+.23*sin(7.28*(release-age)+pulsePhase)+.149*sin(16.8*(release-age)+43.1*s+sign);
       const intensity=active*exposed*(.117+.353*surge+.744*aerated)*(.944+.299*e);
       const liftX=wx*(.343+.44*split),liftZ=wz*(.343+.44*split);
       if(!wet&&intensity<=.03)continue;
       const end=offset+2,dx=q[offset]-p[offset],dz=q[end]-p[end];
       const x1=.5*(next[offset]-p[offset]),x0=cell?.5*(q[offset]-prev[offset]):2*dx-x1;
       const z1=.5*(next[end]-p[end]),z0=cell?.5*(q[end]-prev[end]):2*dz-z1;
       const vx=-.82*(d0*dx+d1*x0+d2*x1)/dt+kickX+(wet?0:.647*split*(bead[4]-.5));
       const vz=-.82*(d0*dz+d1*z0+d2*z1)/dt+kickZ+(wet?0:.643*split*(bead[6]-.5));
       const X=p[offset]+h0*dx+h1*x0+h2*x1+age*(vx+.5*age*liftX);
       const Z=p[end]+h0*dz+h1*z0+h2*z1+age*(vz+.5*age*liftZ);
       const clearance=Y<(wet?.42:.2)&&Y>-.62&&intensity>.00001?Y-sea(X,Z,t):Y;
       if(wet){
         const alpha=intensity*fade(.003,.129,clearance)*(1.-fade(.184,.514+.058*h,age))*(tail?1.12:fly?1.01:.84);
         if(alpha>.018)visible=true;
         xyz.setXYZ(vertex+j,X,Y,Z);
         flow.setXYZW(vertex+j,s+sign*.78,age,release-age,alpha);
       }else if(clearance>0){
         const phase=bead[0],w=bead[1],diameter=bead[2],flash=bead[3],delay=bead[7];
         const tearing=fade(.063+.147*delay,.25+.106*a,age);
         const glint=(.149+.77*flash+.218*phase)*(.84+.24*spray);
         const life=intensity*tearing*(1.-fade(.447+.19*c,.942+.13*b,age))*fade(.004,.071,clearance);
         const axisX=vx+age*liftX,axisY=vy-age*gravity,axisZ=vz+age*liftZ;
         const size=.01+.021*diameter**2+.011*(1.-tearing);
         drop(X,Y,Z,size,glint*life,axisX,axisY,axisZ,.017+.022*w);
         if(flash>.824&&age<.591)point(X,Y,Z,.067+.195*phase,.103*life,-.849,w);
       }else if(bead[3]>.478&&age>.153&&intensity>.052){
         const phase=bead[0],w=bead[1];
         // Individual parcels merge into low, dim swell glints at impact.
         const speed=gravity*age-vy;
         const hit=fade(-.52,-.064,clearance)*fade(.35,1.56,speed);
         point(X,Y-clearance+.022,Z,.085+.173*phase,hit*.231*intensity,.157,w);
       }
     }
   }
   mesh.visible=visible;
   if(visible){
     mesh.geometry.setDrawRange(0,(cols-1)*2*fallRows*6);
     const n=cols*2*fallStride;
     xyz.clearUpdateRanges();flow.clearUpdateRanges();
     xyz.addUpdateRange(0,3*n);flow.addUpdateRange(0,4*n);
     xyz.needsUpdate=true;flow.needsUpdate=true;
   }
 }

 function rivulets(u,t,tempo,current){
   const tail=u>14.8;
   const flow=tail?pulse(14.82,15.67,16.72,18.31,u):pulse(7.51,8.55,9.85,12.4,u);
   if(flow<=0)return;
   // Sample a short interval back in time for the velocity of the wet
   // edge. This also works after seeking, without a frame history.
   const dt=.29,gravity=9.81/stretch;
   spine(u-dt*tempo,t-dt);
   for(let i=0;i<(tail?16:12);i++){
     const [a,b,c,d,e,h,k,p]=seeds[3271+i],side=i%2?1:-1;
     const centre=i<2?.947+.042*a:.038+.864*fract(a+.13*sin(beat+i));
     const channels=1+floor((tail?2.36:3.7)*p);
     for(let branch=0;branch<channels;branch++){
       const [s,l,m,r,w,f,g]=seeds[3290+4*i+branch];
       const span=unit(centre+(s-.5)*(tail?.037+.081*c:.024+.058*c));
       let x,y,z;
       if(tail){
         x=side*3.66*span;
         y=.665*span**3-.21*sin(span*Math.PI);
         z=serration(span,side);
       }else [x,y,z]=bodyAt(-8.34+4.32*span,side*(2.04+.83*b+.12*(l-.5)));
       const row=90+Math.round(z*10);
       const old=frames[row],j=12*row,q=z-(row-90)*.1;
       const X=current[j]+x*current[j+3]+y*current[j+6]+q*current[j+9];
       const Y=current[j+1]+x*current[j+4]+y*current[j+7]+q*current[j+10];
       const Z=current[j+2]+x*current[j+5]+y*current[j+8]+q*current[j+11];
       if(Y<.04)continue;
       const vx=(X-old[0]-x*old[3]-y*old[6]-q*old[9])/dt;
       const vy=(Y-old[1]-x*old[4]-y*old[7]-q*old[10])/dt;
       const vz=(Z-old[2]-x*old[5]-y*old[8]-q*old[11])/dt;
       const step=.024+.025*m,clock=u/(tempo*step)+27*d+f;
       const last=floor(clock),limit=min(21*step,.31+.46*e+.21*l);
       for(let n=0;n<22;n++){
         // Thin the film gradually before separating its release times.
         const id=(last-n+4096)%127;
         const [jitter,scatter,glint,thickness,drift]=seeds[3360+id];
         const sample=(clock-last+n-.119*jitter)*step;
         if(sample<0)continue;
         const loose=tail?fade(.033+.076*l,.128+.149*w+.078*l,sample):
           fade(.058+.114*l,.193+.169*w+.086*l,sample);
         const age=sample-.594*loose*jitter*step;
         if(age>limit||Y-age*vy<.01)break;
         const release=u-age*tempo;
         // A stream starts as a coherent film. Surface tension pinches
         // it into beads whose different speeds and widths persist in flight.
         const packet=fade(-.74,.39,sin(release*(8.2+5.7*b)+h*23+f)+.49*sin(release*31+k*17));
         const drain=tail?1-fade(15.91+.85*h,16.62+1.43*c+.21*r,release):1;
         const life=flow*packet*drain*pulse(0,.014,.54*limit,limit,age);
         if(life<.02)continue;
         const lag=.21+.28*age;
         const sweep=tail?.263*sin(release*(12.1+3.27*l)+1.37*i+13.72*f+beat*.5):0;
         const dx=(r-.5)*.265+loose*(scatter-.5)*.524-lag*vx+sweep;
         const dy=-.59-1.14*g-loose*.61*thickness-lag*vy;
         const dz=.11+.52*w+loose*(drift-.5)*.44-lag*vz;
         const U=X+age*dx,W=Z+age*dz,H=Y+age*(dy-.5*gravity*age);
         if(H<.18&&H<sea(U,W,t))continue;
         const visibility=life*(tail?.485:1.);
         if(loose<.89){
           const width=(.013+.021*p+.009*r)*(.59+.58*packet)*(1.-loose*.76)*(tail?.83:1.);
           const tangent=packedVelocity(dx-.28*age*vx,dy-gravity*age-.28*age*vy,dz-.28*age*vz);
           point(U,H,W,width,visibility*(.54+.337*glint)*(1.-loose),2.+min(age*1.65,step*1.18),tangent);
         }
         if(loose>.16){
           const shimmer=visibility*loose*(.205+.58*glint+.176*thickness);
           const width=.009+.018*thickness**3+.007*(1.-loose);
           const ax=dx+(.61-.17*age)*vx,ay=dy+(.61-.17*age)*vy-gravity*age,az=dz+(.61-.17*age)*vz;
           drop(U,H,W,width,shimmer,ax,ay,az,.007+.014*glint);
           if(glint>.64&&thickness>.44){
             const bias=(drift-.5)*.41*loose;
             drop(U+bias*age,H-.117*age,W-.47*bias*age,.011+.004*jitter,
               shimmer*.64,ax+bias,ay-.117,az-.47*bias,.009);
           }
         }
       }
     }
   }
   skeleton.set(current);
 }


 const clip=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Sphere(new V(),49);
 const cycle=(w,t)=>Math.round((t-w.epoch-12)/w.interval);
 function update(t,cam){
   night.value=scene.userData.skyCycle?.night||0;warm.value=scene.userData.skyCycle?.warmth||0;clock.value=t;
   clip.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
   for(const w of whales){
     if(w.model)w.model.root.visible=false;
     const n=cycle(w,t),{start,tempo}=period(w,n),u=(t-start)*tempo;
     if(u<7.5||u>=19.85)continue;
     const angle=place(w,n);
     bounds.center.set(worldX,5,worldZ);
     const distance=bounds.center.distanceTo(cam.position);
     if(distance>1100||!clip.intersectsSphere(bounds))continue;
     const model=w.model||(w.model=assemble(w)),{root,body,spray,rig,spume}=model;
     root.visible=true;root.rotation.y=angle;root.position.set(worldX,0,worldZ);root.scale.setScalar(stretch);
     const lens=max(.72,min(2.1,cam.projectionMatrix.elements[5]*.51));
     near=distance<188*lens;medium=distance<391*lens;
     waveWeight=fade(315,92,distance);
     const wind=scene.userData.weather?.wind?.value??1;
     const detail=near?3:medium?2:distance<885?1:0;
     // Paused views and the album's jittered subframes can share the same
     // world-space pose and drops. Screen orientation stays in the shader.
     if(model.stamp===t&&model.windAtSurface===wind&&model.wave===waveWeight&&model.detail===detail)continue;
     model.stamp=t;model.windAtSurface=wind;model.wave=waveWeight;model.detail=detail;
     body.geometry=near?close.geo:distant.geo;
     body.material.userData.breath.value=pulse(blowAt-.19,blowAt+.12,blowAt+.77,blowAt+1.28,u);
     spine(u,t);rig.image.data.set(skeleton);rig.needsUpdate=true;
     used=0;dust=model.pos;sizes=model.size;serial++;
     if(model.shock)model.shock.mesh.visible=false;
     if(model.film)model.film.mesh.visible=false;
     if(distance<885){
       blow(u,t,tempo,model);
       ribbons(model,u,t,tempo);
       if(medium)foamEdge(u,t);
       if(near){backwash(model,u,t,tempo,rig.image.data);rivulets(u,t,tempo,rig.image.data)}
       splash(u,t,impactAt,false);splash(u,t,17.96,true);
       if(near)runoff(model,u,t,tempo,rig.image.data,distance);
     }
     spray.visible=used>0;spume.setDrawRange(0,used);
     if(used){
       dust.clearUpdateRanges();sizes.clearUpdateRanges();
       dust.addUpdateRange(0,3*used);sizes.addUpdateRange(0,4*used);
       dust.needsUpdate=true;sizes.needsUpdate=true;
     }
   }
 }
 const cues=[['song',7.32,.53],['spout',blowAt,.92],['dive',0,.85],['dive',17.99,.54]];
 update.sounds=function(prev,t,emit){
   if(!Number.isFinite(prev)||!(t>prev))return;
   for(const w of whales)for(let n=cycle(w,prev);n<=cycle(w,t);n++){
     const {start,tempo}=period(w,n);
     for(const [name,phase,gain] of cues){
       if(!phase)place(w,n);
       const u=phase||impactAt,when=start+u/tempo;
       if(when<=prev||when>t||(name==='song'&&(w.id+n)%3!==0))continue;
       place(w,n);spine(u,when);
       const f=frames[name==='spout'?53:name==='song'?90:phase?157:34],h=name==='spout'?1.94:0;
       emit(name,absolute(f[0]+h*f[6],f[1]+h*f[7],f[2]+h*f[8]),gain*stretch/2.99);
     }
   }
 };

 // A new sighting always starts after the eyes clear the waves. No hidden
 // rewind or observer-dependent animation. Repeated time samples are stable.
 function select(t,avoid){
   let best=Infinity,shot;
   for(const w of whales){
     const n=cycle(w,t),{start,tempo}=period(w,n),age=(t-start)*tempo;
     if(age<9.06||age>10.91||18.89-age<=9*tempo)continue;
     const score=abs(age-9.27)+max(0,2.81-w.bodyScale)*1.9+(w.id===avoid?4:0);
     if(score>=best)continue;
     best=score;shot={w,n,start,tempo,entered:t,end:start+18.89/tempo};
   }
   return shot;
 }
 // Set the wide lens once per sighting. Look ahead through the pectoral
 // stroke in the same pose coordinates used by the vertex shader. A single
 // guard margin avoids a zoom pulse as the flippers cut the waterline.
 const finEdges=[];
 for(let i=0;i<close.row.length;i++)if(close.row[i]>=spineCount){
    const stroke=(close.row[i]-spineCount)%wingCount;
    if(stroke>=wingCount-7||i%4===0)finEdges.push(i);
  }
 function frame(shot,t,aspect,follow){
   if(!follow||aspect<=1.48)return rawFrame(shot,t,aspect,follow);
   if(!shot.bounds){
     let hor=0,vert=0;
     const u=new V(),up=new V(),v=new V(),coord=new V();
     for(let k=0;k<=28;k++){
       const elapsed=9.01+k*.125,atTime=shot.start+elapsed/shot.tempo;
       const {eye,aim,fov}=rawFrame(shot,atTime,16/9,true);
       spine(elapsed,atTime);
       v.copy(aim).sub(eye).normalize();u.set(-v.z,0,v.x).normalize();
       up.crossVectors(u,v);
       const scale=Math.tan(fov*Math.PI/360);
       for(const i of finEdges){
         const f=frames[close.row[i]],x=close.xyz[i*3],y=close.xyz[i*3+1],z=close.residual[i];
         const h=(f[1]+x*f[4]+y*f[7]+z*f[10])*stretch;
         if(h<-.67)continue;
         const a=f[0]+x*f[3]+y*f[6]+z*f[9],b=f[2]+x*f[5]+y*f[8]+z*f[11];
         coord.set(worldX+right*a+front*b,max(0,h),worldZ+right*b-front*a).sub(eye);
         const d=scale*coord.dot(v);
         if(d>0){
           hor=max(hor,abs(coord.dot(u))/d);
           vert=max(vert,abs(coord.dot(up))/d);
         }
       }
     }
     shot.bounds=[hor,vert];
   }
   const q=rawFrame(shot,t,aspect,follow);
   const guard=min(.264,max(0,1.054*max(shot.bounds[0]/aspect,shot.bounds[1])-1));
   const weight=guard*fade(1.48,1.7,aspect)*(1-fade(12.48,14.84,(t-shot.start)*shot.tempo));
   q.fov=2*Math.atan(Math.tan(q.fov*Math.PI/360)*(1+weight))*180/Math.PI;
   return q;
 }
 function rawFrame(shot,t,aspect,follow){
   const {w,n,start,tempo,end}=shot,age=(t-start)*tempo;
   place(w,n);
   const turn=follow?fade(11.16,16.92,age):0;
   const fall=fly?12.62:13.83;
   const surface=pulse(fall-1.59,fall+.34,14.95,16.37,age);
   const tail=fade(14.71,16.26,age),sink=fade(16.91,18.63,age);
   const peak=fly?2.17:1.31;
   const focusY=follow?lerp(lerp(peak+2.11,1.04,fade(fall-1.52,fall+.55,age)),2.05-1.76*sink,tail):2.46;
   const focusZ=follow?lerp(lerp(-1.56,-2.77,fade(fall-2.11,fall,age)),2.51-1.58*sink,fade(fall+.1,16.37,age)):-1.04;
   const focusX=hand*(follow?lerp(.14,1.47,tail):0);
   const aim=absolute(focusX,focusY,focusZ);
   // When the camera looks towards the central island, keep the rostrum
   // beside the tree canopy. At the dive this offset eases back to zero.
   const away=Math.atan2(worldZ,worldX+870);
   const angle=Math.atan2(sin(-.43),hand*cos(-.43))-heading-away;
   const delta=Math.atan2(sin(angle),cos(angle));
   const shift=hand*(delta<0?-1:1)*min(.355,max(0,.755-abs(delta)));
   const a=follow?-.51+.186*fade(8.44,11.39,age)+1.61*turn+shift*(1-turn):-.21;
   const distance=follow?34.1-2.54*turn:33.1;
   const eye=absolute(hand*cos(a)*distance/stretch,follow?1.76+1.16*turn:2.39,sin(a)*distance/stretch);
   const look=eye.distanceTo(aim),narrow=unit((1.14-aspect)/.69);
   const full=follow?lerp(12.59+(fly?1.18:0)+2.31*surface,8.73-1.22*sink,tail):14.07;
   const span=follow?lerp(7.21+.39*surface,8.5,tail):9.42;
   const size=max(full,span/max(.29,aspect))*(1+.06*narrow);
   const fov=2*Math.atan(.5*stretch*size/look)*180/Math.PI;
   const phase=age<10.23?'昂首':age<fall-.45?(fly?'侧跃':'窥望'):age<14.85?'落水':age<17.87?'扬尾':'下潜';
   const remaining=max(0,end-t);
   const veil=max(1-fade(0,.48,remaining),shot.cross?1-fade(0,.61,t-shot.entered):0);
   return {eye,aim,fov,id:w.id,phase,remaining,cut:w.id+'/'+n,veil};
 }
 let tracking=null,recent=-1;
 update.group=population;
 update.observe=t=>frame(select(t,-1),t,1.6,false);
 // Live spotting moves to a different animal. A gallery frame can request
 // the same animal and framing, even after another sighting.
 update.resetHead=(replay=false)=>{if(replay)recent=-1;else if(tracking)recent=tracking.w.id;tracking=null};
 update.head=function(t,aspect=1.6){
   if(!tracking||t<tracking.entered||t>=tracking.end){
     const prev=tracking;
     tracking=select(t,prev?.w.id??recent);
     tracking.cross=!!prev&&t>=prev.end&&t-prev.end<.64;recent=-1;
   }
   return frame(tracking,t,aspect,true);
 };
 update.waters=n=>whales.map(w=>{place(w,n);return [worldX,worldZ]});
 // Compile one representative of both whale passes alongside the sea. The
 // first breach reuses these shader programs, leaving the other rigs lazy.
 const leadWhale=whales[order[0]];
 leadWhale.model=assemble(leadWhale);
 leadWhale.model.root.visible=false;
 return update;
}
