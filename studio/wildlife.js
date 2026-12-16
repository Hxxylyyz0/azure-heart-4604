// The shallow bank. Each site has its own clock phase, fixed position and
// orientation. Looking at a site never starts a jump or resets a stroke.
function makeWildlife(T,scene,ocean){
 const V=T.Vector3,pi=Math.PI,tau=pi*2,{sin,cos,sqrt,abs,exp,pow,hypot}=Math
 const unit=x=>Math.max(0,Math.min(1,x)),mix=(a,b,x)=>a+(b-a)*x
 const ease=(a,b,x)=>{x=unit((x-a)/(b-a));return x*x*(3-2*x)}
 const centered=(x,span)=>x-span*Math.floor(x/span+.5)
 const vec=(...p)=>new V(...p)
 let seed=513949
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const range=(a,b)=>mix(a,b,random()),pick=a=>a[Math.floor(random()*a.length)]
 const group=new T.Group()
 group.name='珊瑚浅滩 · 洄游带'
 scene.add(group)
 const sites=[]
 // The larger clearance also covers both ends of the flight corridor.
 for(const [u,d] of [[135,-35],[486,34],[980,-35],[1500,36],[1920,-33],[2300,35],
                      [2850,35],[3250,-33],[3739,-32],[4250,36],[4820,37],[5290,-32]]){
   const a=u/870,x=(870+d)*cos(a)-870,z=-(870+d)*sin(a)
   if(typeof marineLife!=='undefined'){
     if(!marineLife.clear(x,z,27))continue
     marineLife.rocks.push([x+870,z,26.7])
   }
   const angle=a+pi/2,c=cos(angle),s=sin(angle)
   sites.push({id:sites.length,u,d,origin:vec(x,0,z),angle,
     world:(l,y,w)=>vec(x+c*l+s*w,y,z-s*l+c*w),
     height:(l,w,t)=>ocean.surface(x+c*l+s*w,z-s*l+c*w,t)})
 }
 const period={manta:37.6,turtle:31.7,flyingfish:8.69}
 const cue={manta:1.65,turtle:1.85,flyingfish:1.62},offset={manta:0,turtle:5,flyingfish:3}
 const epoch=(kind,site)=>cue[kind]+period[kind]*((site.id*5+offset[kind])%sites.length)/sites.length
 const ageOf=(kind,site,t)=>centered(t-epoch(kind,site),period[kind])
 // Keep the flight chart independent of the artwork. The sound source
 // must be locatable even before the camera has visited the first reef.
 const lanes=[],cross=(l,age)=>l.z+.065*sin(age*1.31+l.phase)
 seed=0x9c136d1c
 for(let j=0;j<11;j++)for(let i=0;i<5;i++){
   if((i*5+j*3)%9<1)continue
   const speed=range(6.36,7.18),begin=range(-7.63,-1.39),length=range(9.16,10.31)
   lanes.push({offset:(j-5)*.548+.069*(i-2)**2+range(-.072,.083),z:-16.88+(i-2)*1.022,
     speed,begin:begin/speed,end:(begin+length)/speed,height:range(.79,1.33),
     size:range(.83,1.05),phase:range(0,tau)})
 }
 seed=513949
 // Three channels on the same seamless tile hold sand ripples, the
 // interrupted seams in a reptile's scales, and the moving pool of light.
 const details=!!(globalThis.stock?.scutes&&globalThis.stock?.cetacea)
 const U={shellField:{value:globalThis.stock?.scutes||null},marineSpeck:{value:globalThis.stock?.cetacea||null},
   refractedLight:{value:ocean.waveTile||null},tidal:{value:globalThis.stock?.tidal||null},reliefOfBank:{value:null},tideContour:{value:null},bankX:{value:vec(1,0,0)},bankZ:{value:vec(0,0,1)},
   time:{value:0},dark:{value:0},sun:{value:vec(.36,.84,.39).normalize()},tile:{value:null},
   waterView:{value:0},fadeBed:{value:0},sunLocal:{value:vec()},shadeRay:{value:new T.Vector4()},shadeTurtle:{value:new T.Vector4()}}
 function texture(){
   const n=192,m=12,px=new Uint8Array(4*n*n)
   const cells=Array.from({length:m*m},()=>[range(.14,.86),range(.15,.85),random()])
   for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){
     const x=i/n*m,y=j/n*m,X=Math.floor(x),Y=Math.floor(y)
     let r=9,s=9,q=.5
     for(let b=Y-1;b<=Y+1;b++)for(let a=X-1;a<=X+1;a++){
       const p=cells[(b+m)%m*m+(a+m)%m],d=(p[0]+a-x)**2+(p[1]+b-y)**2
       if(d<r){s=r;r=d;q=p[2]}else if(d<s)s=d
     }
     const gap=sqrt(s)-sqrt(r),u=i/n*tau,v=j/n*tau
     const ridge=sin(10*u+2*sin(v*3)+.77*cos(5*u+v*7))
     px[k]=255*unit(.50+.16*ridge+.14*sin(v*4+u*5+.7*cos(3*v))+.20*(random()-.5)+.1*(q-.5))
     px[k+1]=255*ease(.038,.135,gap)*(.63+.37*q)
     px[k+2]=255*pow(1-ease(.003,.19,gap),1.85)
     px[k+3]=255*random()
   }
   const tex=new T.DataTexture(px,n,n)
   tex.wrapS=tex.wrapT=T.RepeatWrapping
   tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
   tex.generateMipmaps=true;tex.needsUpdate=true
   return tex
 }
 const pigment=new T.Color()
 function surface(reefBank=false){
   // The reef is built at first sight. Avoid several million boxed numbers
   // and array resizes during the first dive. Keep positions double precision
   // until colonies have been seated on the sampled rock face.
   let cap=420000,cells=635000*3
   let pos=reefBank?new Float64Array(cap*3):[],col=reefBank?new Float32Array(cap*3):[],
       tags=reefBank?new Float32Array(cap*3):[],indices=reefBank?new Uint32Array(cells):[]
   let n=0,ix=0,cover=reefBank,coarse=[]
   function grow(a,len){const b=new a.constructor(len);b.set(a);return b}
   function vertex(x,y,z,c,light=1,id=0,u=0,v=0){
     pigment.set(c)
     if(reefBank){
       if(n>=cap){
         cap=Math.ceil(cap*1.25)
         pos=grow(pos,cap*3);col=grow(col,cap*3);tags=grow(tags,cap*3)
       }
       const k=n*3
       pos[k]=x;pos[k+1]=y;pos[k+2]=z
       col[k]=pigment.r*light;col[k+1]=pigment.g*light;col[k+2]=pigment.b*light
       tags[k]=id;tags[k+1]=u;tags[k+2]=v
       return n++
     }
     pos.push(x,y,z);col.push(pigment.r*light,pigment.g*light,pigment.b*light)
     tags.push(id,u,v)
     return pos.length/3-1
   }
   function grid(rows,cols,fn){
     const start=reefBank?n:pos.length/3
     if(reefBank&&ix+rows*cols*6>cells){
       cells=Math.max(ix+rows*cols*6,Math.ceil(cells*1.25));indices=grow(indices,cells)
     }
     for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
       const a=vertex(...fn(i/rows,j/cols,i,j))
       if(!i||!j)continue
       if(reefBank){
         indices[ix++]=a-cols-2;indices[ix++]=a-cols-1;indices[ix++]=a
         indices[ix++]=a-cols-2;indices[ix++]=a;indices[ix++]=a-1
       }else indices.push(a-cols-2,a-cols-1,a,a-cols-2,a,a-1)
     }
     // The rippling surface is a low-pass filter. Keep the footprint and
     // seams of every rock in the refracted image, with fewer interior cells.
     if(cover){
       const sy=rows>=18?3:rows>=4?2:1,sx=cols>=20?3:cols>=8?2:1
       for(let i=0;i<rows;i+=sy)for(let j=0;j<cols;j+=sx){
         const a=start+i*(cols+1)+j,b=a+Math.min(cols-j,sx),d=a+Math.min(rows-i,sy)*(cols+1),c=d+b-a
         coarse.push(a,b,c,a,c,d)
       }
     }
     return start
   }
   function oval(x,y,z,rx,ry,rz,c,id=0,steps=10,rings=6,tilt=0){
     grid(rings,steps,(u,v)=>{
       const a=pi*(u-.5),b=tau*v,X=cos(a)*sin(b),Y=sin(a),Z=cos(a)*cos(b)
       const h=ry*Y*cos(tilt)-rz*Z*sin(tilt),w=rz*Z*cos(tilt)+ry*Y*sin(tilt)
       return [x+rx*X,y+h,z+w,c,.9+.1*Y,id,rx*X+.3*h,w+.42*h]
     })
   }
   function line(path,color,id=0,steps=6){
     const up=vec(0,1,0)
     let A,B
     grid(path.length-1,steps,(u,v,i,j)=>{
       const [x,y,z,r,shade=1,weight=u]=path[i],a=v*tau
       if(!j){
         const p=path[Math.max(0,i-1)],q=path[Math.min(path.length-1,i+1)]
         const d=vec(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize()
         A=vec().crossVectors(d,abs(d.y)>.94?vec(0,0,1):up).normalize()
         B=vec().crossVectors(A,d).normalize()
       }
       const l=r*cos(a),w=r*sin(a)
       return [x+l*A.x+w*B.x,y+l*A.y+w*B.y,z+l*A.z+w*B.z,color,shade,id,weight,v]
     })
   }
   function mesh(name,mat,dynamic=false){
     const geo=new T.BufferGeometry()
     geo.setAttribute('position',new T.Float32BufferAttribute(reefBank?pos.subarray(0,3*n):pos,3))
     geo.setAttribute('color',reefBank?new T.BufferAttribute(col.subarray(0,n*3),3):new T.Float32BufferAttribute(col,3))
     geo.setAttribute('skin',reefBank?new T.BufferAttribute(tags.subarray(0,n*3),3):new T.Float32BufferAttribute(tags,3))
     geo.setIndex(reefBank?new T.BufferAttribute(indices.subarray(0,ix),1):indices);geo.computeVertexNormals();geo.computeBoundingSphere()
     if(dynamic){
       geo.attributes.position.setUsage(T.DynamicDrawUsage)
       geo.attributes.normal.setUsage(T.DynamicDrawUsage)
       geo.boundingSphere.radius*=1.31
     }
     const obj=new T.Mesh(geo,mat);obj.name=name
     return obj
   }
   return {grid,vertex,line,oval,mesh,get count(){return reefBank?n:pos.length/3},
     get raw(){return reefBank?{pos:pos.subarray(0,n*3),tags:tags.subarray(0,n*3),indices:indices.subarray(0,ix)}:{pos,tags,indices}},
     diverOnly(){cover=false},shallowIndex(){return new T.Uint32BufferAttribute(coarse,1)}}
 }
 // A monotone profile through measured silhouette stations. Rounding the
 // leading edges of fins matters most during a turn toward the viewer.
 function profile(points,t){
   let i=0
   while(i<points.length-2&&points[i+1][0]<t)i++
   const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)]
   const span=c[0]-b[0],f=unit((t-b[0])/span),g=1-f,res=[]
   for(let k=1;k<b.length;k++){
     const l=(c[k]-a[k])*span/(c[0]-a[0]),r=(d[k]-b[k])*span/(d[0]-b[0])
     res.push(b[k]*g*g*(1+2*f)+c[k]*f*f*(1+2*g)+g*f*(l*g-r*f))
   }
   return res
 }

 // Every marking is tied to the rest surface, while the travelling
 // caustics are projected in world coordinates across the whole reef.
 function wetMaterial(bank=false,membrane=false){
   const mat=new T.ShaderMaterial({
     side:T.DoubleSide,vertexColors:true,uniforms:U,transparent:membrane,depthWrite:!membrane,forceSinglePass:membrane,
     defines:bank?(U.tidal.value?{REEF_BANK:1,LITTORAL_SCAN:1}:{REEF_BANK:1}):details?(membrane?{FOIL_DETAIL:1,FIN_SILK:1}:{FOIL_DETAIL:1}):{},
     vertexShader:`
       attribute vec3 skin;
       uniform float time,fadeBed;
       centroid varying vec3 wPos,wNormal,base,mark,rest;
       #ifdef REEF_BANK
         attribute float falloff;
         varying float offshore;
       #endif
       void main(){
         vec3 p=position;
         rest=position;
         #ifdef REEF_BANK
           offshore=falloff;
           p.y-=14.*fadeBed;
           if(skin.x>14.5&&skin.x<15.5){
              float phase=time*1.93+4.7*p.z+2.23*p.x;
              p.xz+=skin.y*skin.y*vec2(.021+.028*sin(phase)+.007*cos(p.x*26.+time*2.9),.018*cos(phase+.62));
           }
           if(skin.x>8.5&&skin.x<9.5){
             float phase=time*1.49+dot(p.xz,vec2(.88,.42));
             p.xz+=skin.y*skin.y*vec2(.10+.13*sin(phase),.061*cos(phase*1.17));
           }
           if(skin.x>12.5&&skin.x<13.5){
             p.z+=skin.y*skin.y*(.09*sin(time*1.25+p.z)+.041*cos(time*.71+3.*p.x));
           }
         #endif
         vec3 n=normal;
         #ifdef USE_INSTANCING
           if(skin.x>14.5){
             float size=length(instanceMatrix[0].xyz);
             float phase=time*(10.3+3.*size)+size*29.-p.z*11.;
             p.x+=.046*smoothstep(-.024,.244,p.z)*sin(phase);
           }
           p=(instanceMatrix*vec4(p,1.)).xyz;
           n=mat3(instanceMatrix)*n;
         #endif
         wPos=(modelMatrix*vec4(p,1.)).xyz;
         vec3 direction=mat3(modelMatrix)*n;
         wNormal=direction*inversesqrt(max(1e-16,dot(direction,direction)));
         base=color;mark=skin;
         gl_Position=projectionMatrix*viewMatrix*vec4(wPos,1.);
       }`,
     fragmentShader:`
       uniform float time,dark,waterView;
       uniform vec3 sun,sunLocal;
       uniform vec4 shadeRay,shadeTurtle;
       uniform sampler2D tile,refractedLight;
       #ifdef FOIL_DETAIL
        uniform sampler2D shellField,marineSpeck;
       #endif
       centroid varying vec3 wPos,wNormal,base,mark,rest;
       float sat(float n){return clamp(n,0.,1.);}
       #ifdef REEF_BANK
         varying float offshore;
         uniform vec3 bankX,bankZ;
         #ifdef LITTORAL_SCAN
           uniform highp sampler2DArray tidal;
           uniform sampler2D reliefOfBank,tideContour;
           // Triplanar tangent-space relief, in the local basis of each reef.
           // The texture coordinates are attached to the resting surface.
           float altitude(vec2 xz){
             return texture2D(reliefOfBank,.5+xz/39.).r*7.2-8.12;
           }
           float reliefCM(vec2 p,float h){
             return texture2D(tideContour,p).r*2.87-6.62-h;
           }
           float visibility(vec3 light){
             vec2 slope=light.xz*.744/sqrt(max(.31,1.-.554*dot(light.xz,light.xz)));
             vec2 p=rest.xz;
             float h=rest.y;
             float occ=.41*smoothstep(.019,.084,altitude(p+.052*slope)-h)+
                       .47*smoothstep(.046,.173,altitude(p+.091*slope)-h)+
                       .63*smoothstep(.121,.328,altitude(p+.26*slope)-h)+
                       .58*smoothstep(.315,.542,altitude(p+.48*slope)-h)+
                       .46*smoothstep(.601,.93,altitude(p+.844*slope)-h);
             vec2 small=.5+(p-vec2(-1.57,6.82))/11.5;
             if(max(abs(small.x-.5),abs(small.y-.5))<.45&&h< -4.061&&h> -6.072){
               float cap=reliefCM(small+.00136*slope,h);
               float lip=reliefCM(small+.00275*slope,h);
               float arm=reliefCM(small+.00546*slope,h);
               float soft=.58*smoothstep(.004,.026,cap)+.55*smoothstep(.019,.046,lip)+.54*smoothstep(.033,.087,arm);
               occ=max(occ,soft);
             }
             return 1.-.871*smoothstep(.085,1.01,occ);
           }
           void relief(vec3 p,vec3 normal,float map,out vec3 dye,out vec3 outward,out float pits){
             vec3 w=normal*normal;
             w=w*w*w;
             w/=max(.0001,w.x+w.y+w.z);
             vec3 a=texture(tidal,vec3(p.zy,map)).rgb;
             vec3 b=texture(tidal,vec3(p.xz,map)).rgb;
             vec3 d=texture(tidal,vec3(p.xy,map)).rgb;
             vec3 i=texture(tidal,vec3(p.zy,map+4.)).rgb-.5;
             vec3 j=texture(tidal,vec3(p.xz,map+4.)).rgb-.5;
             vec3 k=texture(tidal,vec3(p.xy,map+4.)).rgb-.5;
             pits=dot(vec3(i.z,j.z,k.z),w);
             dye=2.*(w.x*a+w.y*b+w.z*d);
             vec3 q=vec3(0.,i.y,i.x)*w.x+vec3(j.x,0.,j.y)*w.y+vec3(k.x,k.y,0.)*w.z;
             outward=q-normal*dot(q,normal);
           }
         #endif
         vec2 drop(vec4 body){
           vec2 d=rest.xz-body.xz+sunLocal.xz*(body.y-rest.y)/max(.42,sunLocal.y);
           float c=cos(body.w),s=sin(body.w);
           return mat2(c,s,-s,c)*d;
         }
       #endif
       void main(){
         if(waterView>.5&&wPos.y>.01)discard;
         vec3 V=normalize(cameraPosition-wPos);
         float normalPower=dot(wNormal,wNormal);
         vec3 N=normalPower>1e-15?wNormal*inversesqrt(normalPower):vec3(0.,1.,0.);
         if(dot(N,V)<0.)N=-N;
         float e=1.-sat(dot(N,V));
         float lit=sat(dot(N,sun));
         float edge=e*e*e;
         float sparkle=sat(dot(N,normalize(sun+V)));
         float depth=max(.0,-wPos.y),under=1.-smoothstep(-.37,.14,wPos.y);
         vec2 ground=wPos.xz+vec2(-.14,.26)*wPos.y;
         vec2 ca=ground*.183+vec2(.047,-.06)*time;
         ca+=vec2(sin(ca.x*3.+ca.y*.32+time*.8),cos(ca.y*4.+time*1.04))*.055;
         float lace=texture2D(tile,ca).b*.68+texture2D(tile,ground*.224-vec2(.07,.05)*time+.16*ca.yx).b*.44;
         if(waterView>.5){
           vec3 keyThroughWater=-refract(-normalize(sun),vec3(0.,1.,0.),.747);
           vec2 caPos=wPos.xz-wPos.y*keyThroughWater.xz/max(.24,keyThroughWater.y);
           mat2 angle=mat2(.8,.6,-.6,.8);
           vec4 rayFlux=texture2D(refractedLight,(angle*caPos-vec2(.37,.68)*time)/29.31);
           vec4 wavelets=texture2D(refractedLight,(caPos+vec2(.14,-.28)*time)/10.83+.008*rayFlux.xy);
           float focus=.688*rayFlux.a+.224*wavelets.a;
           lace=.177*lace+.87*focus*focus+.19*rayFlux.b;
         }
         vec3 c=base;
         vec2 uv=mark.yz;
         float type=mark.x,spec=.22,bloom=0.;
         #ifdef REEF_BANK
           vec2 stone=ground+wPos.y*.53;
           vec4 freckles=texture2D(tile,stone*.78);
           vec4 grain=texture2D(tile,stone*1.86+.019*freckles.rg);
           c*=.49+freckles.r*.47+grain.a*.23+grain.r*.31;
           if(type<6.5){
             float pore=smoothstep(.34,.68,freckles.g+grain.b*.22);
             c*=.53+.55*grain.r+.43*pore;
             c+=vec3(.074,.075,.023)*smoothstep(.53,.75,grain.r)*sat(N.y);
             spec=.01;
           }else if(type<7.5){
             vec4 dune=texture2D(tile,ground*.078+.02*freckles.rg);
             float sand=sin(15.*ground.x+3.24*ground.y+3.81*dune.r);
             c*=.45+.95*dune.r+.135*grain.g+.137*sand;
             spec=.018;
           }else{
             bloom=smoothstep(.68,1.,uv.x)*(.29+.71*freckles.b);
             spec=.047;
             if(type<8.5){
               float lip=smoothstep(.79,.98,uv.x+.048*grain.r);
               c*=.83+.17*sin(uv.y*227.+grain.r*2.4)+.28*grain.a;
               c+=vec3(.56,.35,.16)*lip*(.55+.45*grain.a);
             }else if(type<9.5){
               c*=.66+.47*sin(3.1416*uv.y)+.16*grain.g;
             }else if(type<10.5){
               // The valleys meander across each bulb at a different angle.
               vec2 q=rest.xz*12.+rest.y*vec2(4.34,8.76);
               q+=.72*sin(q.yx*2.74+sin(q*1.79));
               float w=sin(q.x*5.72+sin(q.y*1.83)*2.17+grain.r);
               float r=smoothstep(-.95,-.23,w+.44*cos(q.y*4.28));
               c*=.38+.47*r+.55*grain.r;
               c+=vec3(.087,.081,.034)*smoothstep(.64,.87,w);
               bloom=.31*grain.g*(1.-r);
             }else if(type<11.5){
               c*=.61+.53*grain.g+.43*freckles.r;
             }else if(type<12.5){
               c+=vec3(.74,.59,.41)*smoothstep(.71,1.,uv.x)*(.62+.38*grain.r);
             }else if(type<13.5){
               c+=vec3(.42,.14,.08)*grain.g;
               bloom+=.18*grain.b;
             }else if(type<14.5){
               c=base*(.71+.46*grain.r);
               spec=.015;
             }else if(type<15.5){
               float tip=smoothstep(.68,.94,uv.x);
               c=base*(1.08+.157*freckles.r)+vec3(.28,.31,.18)*tip;
               bloom=tip*.64;spec=.065;
             }else{
               c=base*1.41+vec3(.082,.034,.117)*smoothstep(.68,1.,uv.x)+vec3(.106,.103,.029)*smoothstep(.978,1.,uv.x);
               spec=.166;bloom=.0;
             }
           }
          #ifdef LITTORAL_SCAN
            if(waterView>.5){
              vec3 n0=normalize(vec3(dot(N,bankX),N.y,dot(N,bankZ)));
              vec3 colorPrint,tangent;
              float height;
              vec3 samplePoint=rest+vec3(.324,-.49,.072);
              float id=type<6.5?0.:type<7.5?1.:3.;
              float scale=type<6.5?.724:type<7.5?.716:type<8.5?2.36:type<10.5?1.57:3.81;
              relief(samplePoint*scale,n0,id,colorPrint,tangent,height);
              if(type<7.5){
                vec3 frost,second;
                float cavity;
                relief(samplePoint*vec3(.371,.613,.437)+.98,n0,2.,frost,second,cavity);
                float rough=smoothstep(.66,1.38,frost.g+.64*cavity+.17*n0.y);
                float blend=type<6.5?.22+.13*rough:.19+.59*rough;
                colorPrint=mix(colorPrint,frost,blend);
                tangent=mix(tangent,second,blend);
                height=mix(height,cavity,blend);
                float weed=smoothstep(.71,1.24,frost.g-.55*cavity+.22*n0.y);
                vec3 patina=mix(vec3(.81,.55,.39),vec3(.58,.82,.37),weed);
                float ridge=sin(23.*rest.x-4.22*rest.z+2.*frost.g);
                if(type<6.5){
                  c=base*.46+patina*(.071+.19*sat(base.g+.4*n0.y));
                  c*=.71+.38*sat(uv.x)+.18*weed;
                }else{
                  c=base*vec3(1.21,1.03,.88)*(.986+.067*ridge);
                }
                vec3 sandPrint=texture(tidal,vec3(rest.xz*3.165,1.)).rgb;
                c*=max(.09,1.+1.42*height)*mix(colorPrint,colorPrint*colorPrint,.61)*(.53+.961*sandPrint);
              }else{
                // Bright calcium ridges, darker mouths, individual rays on the lip.
                float pores=clamp(.14+.77*colorPrint.g+.99*height,.18,1.78);
                if(type>8.5&&type<9.5){
                  tangent=vec3(0.);
                  c=base*(.52+.71*sin(3.14159*uv.y)+.09*sin(uv.y*21.7));
                }else{
                  c*=pores;
                  c+=vec3(.154,.121,.082)*smoothstep(1.26,1.69,pores)*sat(uv.x);
                  if(type>10.5&&type<11.5)c*=.65+.52*uv.x;
                  if(type>13.5)c=mix(c,c/max(.37,pores),type<14.5?.65:.85);
                  spec=.027;
                }
              }
              vec3 disturbance=bankX*tangent.x+vec3(0.,tangent.y,0.)+bankZ*tangent.z;
              N=normalize(N+disturbance*(type<7.5?1.74:1.17));
              float vis=visibility(sunLocal);
              vec3 localKey=-refract(-normalize(sun),vec3(0.,1.,0.),.747);
              lit=sat(dot(N,localKey))*vis;
              sparkle=sat(dot(N,normalize(localKey+V)))*vis;
              lace*=.26+1.12*vis;
              c*=.38+.73*vis;
              if(type>13.5){
                float grains=texture(tidal,vec3((rest.xz+rest.y*vec2(.47,.69))*5.61,2.)).g;
                c*=.72+.53*grains;
                if(type<14.5)c*=.67+.588*smoothstep(.16,.83,grains);
                if(type>14.5&&type<15.5)c+=vec3(.19,.091,.027)*edge;
              }
            }
          #endif
           vec2 ray=drop(shadeRay),turtle=drop(shadeTurtle);
           float reach=length(ray*vec2(.314,1.21));
           float canopy=1.-smoothstep(.41,1.19,min(reach,length(ray*vec2(1.,.72))));
           float scutes=1.-smoothstep(.58,1.41,length(turtle*vec2(1.63,1.27)));
           c*=1.-(.56-.29*dark)*max(scutes,canopy);
         #else
           #ifdef FOIL_DETAIL
          // The anatomical coordinates attached to each fin remain in bind
          // space. Only diffuse caustics are sampled in moving water space.
          vec2 plane=rest.xz+rest.y*vec2(.342,.727);
          if(type>.5&&type<3.5)plane=uv;
          vec3 plate=texture2D(marineSpeck,plane*.857).rgb;
          vec3 fibre=texture2D(marineSpeck,plane*4.21+vec2(.16,.27)).rgb;
          vec3 salts=texture2D(marineSpeck,plane*10.17+vec2(.31,.46)).rgb;
          float speckle=fibre.r*.69+.3*salts.r;
          float relief=.00072*(fibre.b+salts.b-.989);
          float wet=.31+.43*plate.r;
          float film=1.;
          if(type>.5&&type<1.5){
            // A dark, mottled back with pale shoulder chevrons, a chipped
            // white margin and small scattered crescents of healed tissue.
            float x=abs(uv.x)+.18*(plate.r-.5)+.077*(fibre.r-.5);
            float y=uv.y+.32*(plate.r-.5)+.15*(fibre.r-.5);
            float root=.54+.169*cos(2.73*y);
            float cap=smoothstep(root-.03,root+.07,x)*(1.-smoothstep(1.62,2.16,x));
            cap*=smoothstep(-1.47,-.98,y);
            cap*=1.-smoothstep(-.17,.019,y-.58*(x-1.22)+.22*sin(2.23*x));
            float tear=abs(x-1.55+.72*(y+.02))+.13*abs(y+.19);
            cap*=1.-.96*(1.-smoothstep(.12,.22,tear))*smoothstep(-.54,-.06,y);
            float trail=1.-smoothstep(.0,.031,abs(y-.53+.105*(x-1.86)));
            float scar=smoothstep(.21,.66,plate.g+.21*fibre.g);
            float crumb=smoothstep(.59,.78,fibre.r+.16*salts.g)*smoothstep(1.6,3.1,x);
            c=mix(vec3(.0062,.0117,.018),vec3(.033,.056,.066),sat(plate.r*.92+speckle*.55-.29));
            c=mix(c,vec3(.55,.58,.55),cap*(.72+.46*(fibre.r-.5)));
            c+=vec3(.086,.115,.113)*(scar+.4*crumb+.14*trail);
            c*=.55+.81*fibre.r+.38*(salts.b-.39);
            spec=.52;wet=.66+.32*plate.r;
            relief=.0034*(fibre.b-.5)+.0015*(salts.b-.5);
          }else if(type>1.5&&type<2.5){
            float x=abs(uv.x);
            float abdomen=smoothstep(-.6,.02,uv.y)*(1.-smoothstep(.61,1.43,x));
            float rosette=smoothstep(.629,.678,fibre.r+.13*(salts.r-.43)+.19*(plate.r-.49));
            float rail=smoothstep(2.45,3.64,x+.14*speckle);
            c=mix(c,vec3(.009,.021,.019),sat(1.11*rosette*abdomen+rail*.83));
            c*=.607+.51*plate.r+.307*speckle;
            c+=vec3(.029,.03,.024)*plate.g;
            spec=.35;wet=.58+.27*speckle;
            relief=.0031*(fibre.b-.5)+.0012*(salts.b-.5);
          }else if(type>2.5&&type<3.5){
            // Fine pale skin showing through between individual scales.
            vec2 q=uv*vec2(1.128,1.27)+.0036*(salts.rg-.51);
            float tileHeight=texture2D(shellField,q).g;
            float keratin=smoothstep(.076,.574,tileHeight+.244*(speckle-.35));
            vec3 seam=vec3(.54,.444,.281)*(.51+fibre.r*.52+salts.b*.44);
            vec3 olive=base*mix(.256,1.25,tileHeight);
            olive*=.48+.56*fibre.r+.61*salts.r+.22*(plate.r-.5);
            olive+=vec3(.094,.052,.013)*smoothstep(.47,.78,speckle)*(.4+.8*plate.r);
            c=mix(seam,olive,keratin);
            c*=1.-.35*(1.-smoothstep(.044,.39,abs(tileHeight-.38)));
            float bare=smoothstep(3.012,3.401,type+.128*(salts.r-.5));
            vec3 jaw=base*(.531+.51*fibre.r+.31*salts.r+.029*sin(216.*plane.y+fibre.r*2.));
            c=mix(c,jaw,bare);
            relief=.00103*tileHeight*(1.-bare)+.00028*(salts.b-.5);
            spec=.29;wet=.49+.32*salts.r;
          }else if(type>3.5&&type<4.5){
            // The rim is paler and thinner. Directional amber striations
            // radiate from the core of each individual carapace plate.
            float radius=uv.x;
            float radial=smoothstep(.11,.42,radius);
            float phi=uv.y+2.84*(type-4.)+.024*(fibre.r-.5)+.064*(plate.r-.5);
            float pitch=radius*.813+.053+.014*(salts.r-.58)+.12*(type-4.)+.073*(fibre.r-.5);
            float rings=texture2D(shellField,vec2(phi,pitch)).r;
            float streak=texture2D(shellField,vec2(phi*2.,pitch*.66+.17)).r;
            float clast=mix(.45*plate.r+.55*fibre.r,.58*rings+.25*streak+.17*fibre.r,radial);
            float amber=smoothstep(.348,.728,clast+.23*(plate.r-.5)+.1*(salts.r-.5));
            float horn=smoothstep(.84,.984,radius+.018*(salts.r-.5));
            float cut=smoothstep(.98,1.,radius);
            c=mix(base*vec3(.396,.422,.419),base*vec3(1.73,1.37,1.02),amber);
            c+=vec3(.43,.199,.053)*smoothstep(.51,.79,clast)*radial;
            c*=.634+.67*speckle+.17*plate.r;
            c=mix(c,vec3(.43,.244,.081),.43*horn);
            c*=1.-.438*cut;
            relief=.00126*(clast-.5)-.0017*horn+.00071*(fibre.b-.5);
            spec=.42;wet=.611+.26*clast;
          }else if(type>4.5&&type<5.5){
            // Iridescent fins. Pale rays fork towards the far edge.
            float a=63.*uv.y+1.46*uv.x+.63*(fibre.r-.5);
            float rib=pow(sat(cos(a)),8.);
            float fork=pow(sat(cos(a*2.-.32*uv.x)),14.)*smoothstep(.36,.94,uv.x);
            float rim=smoothstep(.91,.99,uv.x);
            vec3 membrane=mix(vec3(.048,.078,.11),vec3(.204,.286,.29),.66*speckle+.33*edge);
            c=mix(c,membrane,.54);
            c*=.37+.65*fibre.r+.33*salts.b;
            c+=vec3(.149,.193,.213)*(rib+.34*fork+.43*edge);
            c+=vec3(.119,.124,.138)*rim*(.61+.73*salts.r);
            c+=vec3(.044,.083,.089)*(.5+.5*sin(uv.x*23.+12.*speckle+19.*e));
            spec=.72;wet=.59+.34*plate.r;
            relief=.00068*rib+.00032*fork;
          }else if(type>5.5&&type<6.5){
            // A polished wet cornea with reflected sky and a dark rim.
            spec=.97;wet=.89;
            c+=vec3(.032,.039,.043)*edge;
            c*=.87+.22*salts.r;
            relief=.000004;
          }else if(type>10.5){
            float ang=atan(rest.x+.000006,rest.y+.000003)*.1591549;
            vec2 sc=vec2(ang,(rest.z+.18)*4.65);
            float scale=texture2D(shellField,sc).b;
            float flank=1.-smoothstep(.032,.049,abs(rest.y));
            float belly=smoothstep(-.05,.036,-rest.y);
            float rim=smoothstep(.47,.76,scale);
            float layer=smoothstep(-.21,-.11,rest.z);
            float tint=smoothstep(.08,.31,e+.095*(salts.b-.5));
            float wave=.24+.44*flank+.32*layer;
            scale=mix(.61,scale,layer);
            c*=.64+.32*fibre.r+.18*salts.r+.28*(scale-.21);
            c+=vec3(.061,.128,.154)*rim*(.46+.76*edge)*wave;
            c+=vec3(.075,.159,.136)*tint*flank*scale*.48;
            c*=1.-.27*(1.-smoothstep(.22,.47,scale))*layer;
            if(type<14.5){
              float arch=rest.z+.167-.17*rest.y-.013*cos(57.*rest.y);
              float gill=1.-smoothstep(.001,.0047,abs(arch));
              float strip=.5+.5*sin(248.*rest.y+2.3*plate.r+1.49*rest.z);
              c*=1.-.51*gill;
              c+=vec3(.011,.053,.063)*strip*flank;
              c+=vec3(.048,.112,.086)*smoothstep(.49,.69,fibre.r)*smoothstep(.002,.031,rest.y);
            }
            spec=.77;wet=.64+.27*flank;
            relief=.00072*(scale-.51)*wave;
          }else if(type>6.5&&type<7.5){
            // Asymmetric markings along the rolled cephalic fins.
            float lead=smoothstep(.861,.991,uv.y+fibre.r*.09-.05);
            float side=smoothstep(.07,.32,uv.x)*(1.-smoothstep(.57,1.,uv.x));
            c*=.43+.857*plate.r+.416*(speckle-.22);
            c+=vec3(.115,.128,.112)*(lead*(.44+.42*side)+.21*plate.g+.09*fibre.g);
            c+=vec3(.024,.028,.031)*pow(sat(sin(59.*uv.y+4.*uv.x+fibre.r)),4.);
            spec=.47;wet=.71;
            relief=.0013*(fibre.r-.5)+.001*(salts.b-.5);
          }else if(type>7.5&&type<8.5){
            float fringe=smoothstep(.24,.99,uv.x);
            float comb=pow(sat(sin(412.*uv.y+1.31*fibre.r)),4.)*fringe;
            c*=.56+.45*salts.r+.24*plate.r+.68*comb;
            film=.09+.27*fringe;
            spec=.082;wet=.122;
            relief=.0015*comb;
          }else{
            c*=.669+.38*fibre.r+.23*salts.b;
          }
          // Curvature from surface derivatives perturbs the highlight as it
          // travels over a wet back. Reject singular projected triangles.
          vec3 dx=dFdx(wPos),dy=dFdy(wPos),rx=cross(dy,N),ry=cross(N,dx);
          float det=dot(dx,rx);
          vec3 grad=sign(det)*(dFdx(relief)*rx+dFdy(relief)*ry)/max(.000000001,abs(det));
          float g2=dot(grad,grad);
          if(g2>0.&&g2<.36)N=normalize(N-grad);
          e=1.-sat(dot(N,V));
          lit=sat(dot(N,sun));edge=e*e*e;
          sparkle=sat(dot(N,normalize(sun+V)));
           #else
           if(type>.5&&type<1.5){
             // Two pale epaulettes and their narrow, irregular trailing hook.
             float u=abs(uv.x),v=uv.y;
             vec4 pore=texture2D(tile,uv*.54);
             float x=u+(pore.r-.5)*.077;
             float y=v+(pore.r-.5)*.19;
             float root=.64+.156*cos(2.78*y);
             float cap=smoothstep(root-.06,root+.12,x)*(1.-smoothstep(1.78,2.16,x));
             cap*=smoothstep(-1.53,-1.21,y);
             cap*=1.-smoothstep(-.17,.04,y-.59*(x-1.22)+.22*sin(2.23*x));
             float tail=abs(x-1.55+.72*(y+.02))+.13*abs(y+.19);
             cap*=1.-.96*(1.-smoothstep(.12,.22,tail))*smoothstep(-.54,-.06,y);
             float spot=smoothstep(.77,.87,pore.r)*smoothstep(.23,1.2,u);
             c=mix(c,vec3(.50,.66,.71),cap*(.87-.36*pore.a));
             c+=vec3(.13,.24,.28)*spot;
             c*=.76+.48*texture2D(tile,uv*3.).r;
             spec=.52;
           }else if(type>1.5&&type<2.5){
             vec4 spots=texture2D(tile,uv*.34);
             c*=1.-.86*smoothstep(.75,.91,spots.r)*smoothstep(-.24,.18,uv.y);
           }else if(type>2.5&&type<3.5){
             vec4 fleck=texture2D(tile,uv*4.8);
             vec4 scales=texture2D(tile,uv*1.39+.006*fleck.rg);
             vec3 horn=vec3(.59,.47,.26)*(.81+.16*fleck.r+.12*fleck.a);
             c=mix(horn,base*(.58+.77*scales.r),smoothstep(.036,.51,scales.g));
             c*=.63+.29*scales.g+.19*fleck.a+.21*fleck.r;
             c+=vec3(.12,.075,.015)*smoothstep(.65,.82,scales.r);
           }else if(type>3.5&&type<4.5){
             float rad=uv.x,phi=uv.y*6.283185;
             vec4 grain=texture2D(tile,vec2(rad*.69,uv.y*1.17));
             vec4 fleck=texture2D(tile,vec2(cos(phi),sin(phi))*rad*.26);
             float r=rad+.029*sin(7.*phi)+.083*grain.r;
             float stria=sin(r*98.+3.44*sin(4.*phi));
             float ray=sin(14.*phi+8.7*grain.r+sin(r*5.));
             float old=smoothstep(.85,.99,rad);
             c*=.44+.48*grain.r+.25*grain.a+.114*stria+.09*ray+.29*fleck.g;
             c+=vec3(.26,.134,.03)*pow(sat(ray),2.)*(.59-.34*rad);
             c=mix(c,vec3(.57,.36,.113),.46*old);
             spec=.32;
           }else if(type>4.5&&type<5.5){
             float rib=pow(sat(cos(57.*uv.y+1.37*uv.x)),6.);
             c+=vec3(.16,.20,.23)*(rib+.24*edge);
             spec=.63;
           }else if(type>5.5&&type<6.5){
             spec=.63;
             c+=vec3(.032,.049,.06)*edge;
           }else if(type>14.5){
             c*=.74+.26*texture2D(tile,uv*1.8).g+.18*texture2D(tile,uv*.84).r;
             c+=vec3(.11,.22,.24)*edge;
             spec=.47;
           }else if(type>10.5){
             float scale=texture2D(tile,uv*3.8).g;
             c+=vec3(.12,.17,.21)*scale;
             spec=.94;
           }
          #endif
         #endif
         vec3 deep=vec3(.008,.090,.103);
         vec3 key=mix(vec3(1.,.93,.78),vec3(.46,.72,1.),dark);
         vec3 fill=mix(vec3(.42,.55,.64),vec3(.071,.155,.23),dark);
         vec3 tint=mix(vec3(.35,.68,.86),vec3(.06,.80,.96),dark);
         vec3 outc=c*(fill*(.83+.26*N.y)+key*lit*(1.-.6*dark));
         outc*=mix(vec3(1.),vec3(.74,.96,1.),under);
         outc+=c*(.43+1.34*lit)*lace*under*(1.-.69*dark);
        #ifdef FOIL_DETAIL
          vec3 rd=reflect(-V,N);
          vec3 sky=mix(vec3(.026,.109,.113),vec3(.683,.872,.971),smoothstep(-.42,.29,rd.y));
          sky*=mix(vec3(1.),vec3(.057,.107,.163),dark);
          #ifdef BAY_COAT
            sky=mix(sky,districtReflection(wPos,rd,1.94-.83*wet),.836);
          #endif
          vec3 submerged=mix(vec3(.019,.09,.07),vec3(.166,.329,.319),smoothstep(.14,.57,rd.y));
          submerged*=mix(vec3(1.),vec3(.076,.109,.183),dark)*(.58+.47*lace);
          sky=mix(sky,submerged,under);
          float fres=.026+.84*pow(e,4.72);
          float dry=1.-.78*under;
          float strength=wet*film*mix(.38,1.,dry);
          float streak=pow(sparkle,113.+128.*wet);
          outc+=key*spec*(.17*pow(sparkle,31.)+.94*streak)*(.41+.74*dry)*film;
          outc=mix(outc,sky,sat(fres*strength));
          outc+=tint*edge*spec*.114*film;
        #else
          outc+=key*spec*(pow(sparkle,65.)+.21*pow(sparkle,14.))*(1.-.65*under);
          outc+=tint*edge*spec*(.66-.16*under);
        #endif
         outc+=tint*dark*(.038+.4*bloom)*(.62+.38*sin(wPos.x*1.4+time));
         outc+=c*dark*(.22+.9*bloom);
         outc=mix(outc,deep*(1.-.77*dark),min(.82,.028*depth+.11*under));
         // The surface pass carries optical coverage in the fourth channel.
         // No alpha blending or depth sorting for the reef itself. In a dive
         // the diver can still approach every colony at the edge of the bank.
         float cover=1.;
         #ifdef FIN_SILK
           float strut=pow(sat(cos(63.*uv.y+1.46*uv.x+.63*(fibre.r-.5))),5.);
           cover=sat(.458+.217*speckle+.369*strut+.202*edge+.186*abs(uv.y-.46));
         #endif
         #ifdef REEF_BANK
           if(waterView<.5){
             float loss=smoothstep(.0,1.,offshore+.14*(freckles.r-.5)+.055*(grain.g-.49));
             cover=1.-loss;
             outc=mix(outc,deep*(1.-.77*dark),.62*loss);
           }
         #endif
         gl_FragColor=vec4(outc,cover);
         #include <colorspace_fragment>
       }`
   })
   if(!bank&&details)mat.onBeforeCompile=source=>{
     const districts=typeof districtSkins==='undefined'?null:districtSkins.get(scene)
     if(districts){
       districts.attach(source,['reflection'])
       source.fragmentShader='#define BAY_COAT\n'+source.fragmentShader
     }
   }
   return mat
 }
 const skin=wetMaterial(),benthos=wetMaterial(true)

 // A continuous foil through the chest, head and both pectoral fins.
 // The two short cephalic lobes are rolled inwards along their free edge.
 function mantaModel(){
   const m=surface(),midnight=0x132435,pale=0xe2e6df
   const section=[
     [0,-1.48,1.53,.371,.00],[.4,-1.47,1.50,.358,.004],[.66,-1.42,1.45,.315,.013],
     [.85,-1.24,1.28,.258,.019],[1.03,-1.02,1.04,.21,.036],[1.29,-.88,.811,.175,.04],
     [1.76,-.69,.58,.125,.035],[2.36,-.37,.384,.093,.031],[2.96,-.027,.346,.063,.022],
     [3.48,.231,.40,.034,.014],[3.79,.431,.445,.007,.021]]
   m.grid(94,32,(u,v)=>{
     const x=(u-.5)*7.58,a=abs(x),q=tau*v,f=(1-cos(q))*.5
     const [bow,aft,h,level]=profile(section,a),z=mix(bow,aft,f)
     const Y=sin(q),y=level+h*Y*(1-.32*f)+h*.19*sin(pi*f)
     const edge=ease(.05,.26,-Y)*(1-ease(2.56,3.71,a))
     // Recess the mouth behind the upper lip, then turn the lower surface
     // gently out into it. The eye remains outboard of the cephalic lobe.
     const radius=(a/.654)**2+((y+.036)/.15)**2
     const hollow=.288*(1-ease(.42,1.52,radius))*(1-ease(.1,.18,f))
     return [x,y,z+hollow,Y>=0?midnight:new T.Color(0x1a2f3a).lerp(pigment.set(pale),edge),
       .66+.46*abs(Y),Y>=0?1:2,x,z]
   })
   const mouth=(r,a)=>{
     const x=r*cos(a),y=r*sin(a)
     const z=-1.532+.178*(1-r*r)+.081*x*x+.017*y
     return [.623*x,-.034+.119*y-.018*x*x,z]
   }
   // Concentric rows behind the aperture represent the shaded tissue.
   m.grid(16,84,(u,v)=>{
     const [x,y,z]=mouth(u,v*tau)
     const slit=.5+.5*cos(54*u+1.17*sin(v*14))
     return [x,y,z-.0041*slit,0x38242d,.063+.62*u**3+.091*slit,8,u,v]
   })
   // The exterior of the lips curves continuously into the main chest.
   // Let the last ring finish well inside the body volume so the seam
   // stays closed in a steep top-down view and at full extension.
   m.grid(14,84,(u,v)=>{
     const a=tau*v,n=sin(a),[x,y,z]=mouth(1,a)
     const x1=x*(1+.092*u)
     const y1=y+n*(.115*sin(pi*u*.89)+.006*u)
     const z1=z+.568*u
     const upper=n>-.07
     const tone=upper?0x28343c:0xcbd3c6
     return [x1,y1,z1,tone,.68+.38*sqrt(u),0]
   })
   for(const b of [-1,1]){
     const lip=[],interior=[]
     for(let i=0;i<=48;i++){
       const a=b*pi*i/48,s=abs(sin(a))
       const [x,y,z]=mouth(1,a),[ix,iy,iz]=mouth(.901,a)
       lip.push([x,y,z,.009+.017*s,.77+.26*s])
       interior.push([ix,iy,iz,.005+.005*s,.46+.32*s])
     }
     m.line(lip,b===1?0x455464:0xcac4ad,0,10)
     m.line(interior,b===1?0x271b20:0x625259,0,8)
     function cephalic(u,v){
       const angle=(v-.5)*(1.52+3.34*sqrt(u))-.81*u
       const r=(.277-.134*u)*sqrt(1-u**7)
       const x=.569+.39*u-.21*u*u+r*sin(angle)
       const y=-.163+.397*u-.086*u*u+r*(1-cos(angle))+.016*sin(7*u)
       const z=-1.087-.974*u-(.212*sin(v*pi)-.059*v)*sqrt(1-u)
       return [b*x,y,z]
     }
     m.grid(34,31,(u,v)=>{
       const tint=v<.131?0xd3d7ce:v<.19?0x78868a:v>.93?0x687278:0x273236
       return [...cephalic(u,v),tint,.55+.36*v+.27*sqrt(u),7,u,v]
     })
     for(const v of [0,1]){
       const margin=[]
       for(let i=0;i<=34;i++){
         const u=i/34
         margin.push([...cephalic(u,v),.003+.009*sin(pi*u)**.42])
       }
       m.line(margin,v===0?0xbac6c3:0x444948,0,6)
     }
     m.oval(.805*b,.038,-1.12,.146,.125,.215,0x243038,0,24,13)
     m.oval(.921*b,.051,-1.158,.056,.075,.097,0x1b2428,0,23,13)
     m.oval(.94*b,.053,-1.152,.045,.064,.076,0x746042,6,23,13)
     m.oval(.964*b,.057,-1.164,.027,.048,.057,0x061320,6,23,13)
     m.oval(.987*b,.076,-1.18,.006,.008,.009,0xdcecf1,6)
     for(let j=0;j<5;j++){
       const curve=[],lower=[]
       for(let i=0;i<=18;i++){
         const r=i/18,x=.18+r*(.59-j*.031),z=-.862+j*.197+.118*sin(r*pi)-.047*r
         const [bow,aft,h,lev]=profile(section,x),f=unit((z-bow)/(aft-bow))
         const y=lev-h*sqrt(1-(1-2*f)**2)*(1-.32*f)+h*.19*sin(pi*f)
         curve.push([b*x,y+.004,z,.004+.017*sin(r*pi)])
         lower.push([b*x,y-.007,z+.023,.003+.008*sin(r*pi)])
       }
       m.line(curve,0x343c41,0,7)
       m.line(lower,0xb1bdbe,0,6)
     }
     m.oval(b*.234,-.014,1.398,.20,.045,.28,0x132331)
   }
   m.grid(12,10,(u,v)=>{
     const q=v*tau,h=1-u
     return [.068*cos(q)*h,.118+.453*u,1.043+.375*(1-h*h)+sin(q)*(.34*h+.003),midnight,.74+.23*abs(cos(q))]
   })
   const tail=[]
   for(let i=0;i<=45;i++){
     const f=i/45
     tail.push([0,-.024-.172*f,1.263+3.25*f,.009+.081*exp(-5.2*f)])
   }
   m.line(tail,0x1b2934,0,7)
   const mesh=m.mesh('大洋蝠鲼 · 胸鳍与头鳍',skin,true)
   const rest=mesh.geometry.attributes.position.array.slice()
   const span=72,X=new Float32Array(span+1),Y=new Float32Array(span+1)
   const stride=(3.79-.81)/span,tip=new V()
   function beat(t,age,id,pitch){
     const pos=mesh.geometry.attributes.position,phase=1.6*t+id+.22*sin(.57*t+.32*id)
     const thrust=1-ease(.24,1.54,abs(age)),launch=1-ease(.1,1.35,abs(age+.19))
     // Arc length stays fixed as the stroke travels to each tip. The
     // trailing edge turns slightly later than the leading edge.
     X[0]=.81;Y[0]=0
     for(let i=1;i<=span;i++){
       const q=(i-.5)/span
       const free=.013+.13*q+(.56+.29*q)*sin(phase-2.35*q)
       const kick=.25+.59*sin(-1.6+3.52*age-1.51*q)+.27*q
       const theta=mix(free,kick,launch)*ease(0,.29,q)
       X[i]=X[i-1]+stride*cos(theta)
       Y[i]=Y[i-1]+stride*sin(theta)
     }
     for(let k=0,i=0;i<pos.count;i++,k+=3){
       let x=rest[k],y=rest[k+1],z=rest[k+2]
       if(abs(x)>.81&&z>-.99){
         const s=Math.sign(x),u=Math.min(span-.0001,(abs(x)-.81)/stride)
         const j=Math.trunc(u),q=u/span
         x=s*mix(X[j],X[j+1],u-j)
         y+=mix(Y[j],Y[j+1],u-j)+.096*sin(pi*q)*cos(phase-1.5*q)*(z+.22)
         z+=.092*sin(phase-2.19*q)*q*q
       }else if(z>1.32){
         const u=(z-1.32)/3.2,q=u*u
         // The whip lags the turn instead of swinging at the full pitch
         // of the chest. Integrate a curved centreline at fixed arc length.
         const bend=thrust*(1.63*pitch-.981*exp(-age*age/.196))+.17*sin(.88*t-u*3.4)
         const phi=bend*u
         x+=q*.64*sin(t*1.46-u*3.47+id)
         if(abs(phi)>.0001){
           y+=(z-1.32)*(1-cos(phi))/phi
           z=1.32+(z-1.32)*sin(phi)/phi
         }
       }
       pos.setXYZ(i,x,y,z)
     }
     pos.needsUpdate=true;mesh.geometry.computeVertexNormals()
     tip.set(X[span],Y[span],.44)
   }
   return {mesh,beat,tip}
 }
 function rayRoute(age,site){
   const r=tau*age/period.manta
   const a=r+.149*sin(2*r)+.076*sin(5*r)
   const x=13.36*sin(a),z=7.45*cos(a)
   const vx=13.36*cos(a),vz=-7.45*sin(a)
   const speed=tau/period.manta*(1+.298*cos(2*r)+.38*cos(5*r))*hypot(vx,vz)
   return {a,r,x,z,speed,yaw:Math.atan2(-vx,-vz)}
 }
 function rayPose(t,site,age){
   const p=rayRoute(age,site)
   const {x,z,speed}=p,h=.615+.038*sin(site.id*2.23)
   const fly=abs(age),sign=Math.sign(age),phase=t*1.6+site.id
   const low=1-ease(1.05,2.02,fly),sea=site.height(x,z,t)
   let y=-.82+.227*sin(.46*t+site.id)+.118*cos(phase+.92)+.59*sea-.41*low
   let slope=.105*cos(.46*t+site.id)-.189*sin(phase+.92)
   if(fly<h+.53){
     const s=rayRoute(-h,site),e=rayRoute(h,site)
     const y0=site.height(s.x,s.z,t-age-h),y1=site.height(e.x,e.z,t-age+h)
     const origin=age<0?y0:y1,drift=(y1-y0)/(2*h)
     if(fly<=h){
       y=mix(y0,y1,.5+.5*age/h)+4.905*(h*h-age*age)
       slope=-9.81*age+drift
     }else{
       const k=1-(fly-h)/.53,rate=9.81*h-drift*sign
       const exponent=Math.max(1.61,.53*rate/Math.max(.18,origin-y))
       slope=-sign*rate*pow(k,exponent-1)+slope*(1-pow(k,exponent))
       y=mix(y,origin,pow(k,exponent))
     }
   }
   const bank=.112*sin(2*p.a+site.id)*ease(.5,1.7,fly)
   const roll=bank-.34*cos(age*2.56+.2)*(1-ease(.39,1.1,fly))
   const pitch=.88*Math.atan2(slope,speed)+.039*sin(phase)
   return {...p,y,roll,pitch,h}
 }

 // A green turtle carapace has five vertebral shields, four costal pairs
 // and a narrow skirt of marginal scutes. The joins are shallow valleys.
 function carapace(){
   const shell=surface(),dark=0x352a19,ivory=0xe3c68c
   const shellPoint=(x,z,h)=>{
     const r=x*x+z*z
     return [.55*x*(1-.18*z),.016+.346*pow(Math.max(0,1-r),.67)-.064*z+h,.739*z]
   }
   shell.grid(32,76,(u,v)=>[...shellPoint(u*sin(tau*v),-u*cos(tau*v),0),dark])
   shell.grid(11,48,(u,v)=>{
     const r=cos(u*pi*.5),z=-r*cos(v*tau)
     return [.55*r*sin(v*tau)*(1-.18*z),.016-.22*sin(u*pi*.5)-.064*z,.739*z,u>.16?ivory:0xc39050]
   })
   const colors=[0x725629,0x695729,0x593f19,0x705726,0x544a21,0x64562a]
   function plate(polygon,c,rim=false){
     const len=polygon.length
     let x0=0,z0=0
     for(const p of polygon){x0+=p[0]/len;z0+=p[1]/len}
     shell.grid(rim?7:13,len*4,(u,v,i,j)=>{
       const k=Math.floor(j/4),q=(j%4)/4,p=polygon[k%len],w=polygon[(k+1)%len]
       const radius=u*(rim?.945:.98)
       const x=mix(x0,mix(p[0],w[0],q),radius),z=mix(z0,mix(p[1],w[1],q),radius)
       const h=(rim?.017:.027)*(.45+.55*sqrt(1-u))+.002
       return [...shellPoint(x,z,h),c,.78+.26*(1-u),4+.177*sin(13.19*x0+7.46*z0),u,v]
     })
   }
   const neck=[-.904,-.63,-.223,.204,.59,.903]
   const joint=(i,f=1)=>[f*[.152,.263,.302,.293,.224,.096][i],neck[i]]
   const outer=i=>[.884*sin(pi*i/5),-.89*cos(pi*i/5)]
   const corner=(i,f=1)=>[f*[.278,.415,.429,.363,.24][i],(neck[i]+neck[i+1])*.5]
   for(let i=0;i<5;i++){
     plate([joint(i),corner(i),joint(i+1),joint(i+1,-1),corner(i,-1),joint(i,-1)],pick(colors))
   }
   for(const b of [-1,1]){
     for(let i=0;i<4;i++){
       const A=outer(i+1),B=outer(i+2)
       const points=[corner(i),joint(i+1),corner(i+1)]
       if(i===3)points.push(joint(5))
       points.push(B,outer(i+1.5),A)
       if(i===0)points.push(outer(.5),joint(0))
       if(i===3)points.splice(5,0,outer(4.5))
       plate(points.map(([x,z])=>[x*b,z]),pick(colors))
     }
     const edge=(i,r)=>[b*r*sin(pi*i/12),-r*cos(pi*i/12)]
     for(let i=0;i<12;i++)plate([edge(i,.881),edge(i+.5,.881),edge(i+1,.881),
       edge(i+1,.995),edge(i+.52,1),edge(i,.995)],pick([0x977135,0x755025,0x81501e]),true)
     shell.oval(b*.321,-.035,-.353,.182,.147,.164,0x65703a,3)
     shell.oval(b*.214,-.103,.431,.168,.094,.155,0x65703a,3)
   }
   shell.line([[0,-.071,.49,.093],[0,-.144,.684,.059],[0,-.20,.798,.008]],0xa58e55)
   return shell.mesh('绿海龟 · 盾片与腹甲',skin)
 }
 function turtleHead(){
   const m=surface(),olive=0x51542a
   m.grid(37,28,(u,v)=>{
     const a=v*tau,z=.14-.565*u
     const r=.135+.061*exp(-4.6*u)-.024*sin(u*pi)+.0047*cos(u*61)
     return [r*cos(a),-.046+.082*u+.965*r*sin(a),z,sin(a)<-.19?0xd4bc8e:0x777047,
       .85+.12*cos(u*61),sin(a)<-.19?3.42:3,r*cos(a)+.06*sin(a),z]
   })
   const head=[[0,.093,.074,0],[.24,.168,.141,.026],[.44,.178,.16,.038],[.76,.134,.114,.022],[.94,.082,.071,.011],[.982,.046,.046,.003],[1,.001,.002,-.004]]
   m.grid(37,42,(u,v)=>{
     const z=-.238-.454*u,a=tau*v,[rx,ry,h]=profile(head,u)
     const x=rx*cos(a),y=ry*sin(a)
     const scale=sin(a)>-.26&&u<.92-.018*abs(cos(a))
     const mouth=ease(.875-.042*abs(cos(a)),.966-.038*abs(cos(a)),u)+ease(-.176,-.41,sin(a))
     return [x,h+y,z,scale?olive:u>.79?0x806b48:0xe2c595,.74+.27*(.5+.5*sin(a)),3+.42*unit(mouth),
       x+cos(a)*(.17-y)*.621,z+.218*y]
   })
   m.oval(0,-.047,-.516,.128,.058,.151,0xefdbaf,0,14,9)
   for(const b of [-1,1]){
     // The orbital rim follows the curvature of the skull. Recessed
     // pupils and a thin ring of lid tissue stop the eye floating in air.
     m.grid(10,42,(u,v)=>{
       const a=tau*v,r=.63+.712*u
       const y=.06+.045*r*sin(a),z=-.513+.061*r*cos(a)
       const [rx,ry,h]=profile(head,(-.238-z)/.454)
       const skin=rx*sqrt(Math.max(.004,1-((y-h)/ry)**2))
       const crease=.0019*cos(11*u+.58*cos(a*5))
       const x=mix(.17-.004*sin(a),skin-.004,ease(.38,1,u))+crease
       const tone=u<.13?0x3f3628:u<.64?0x675b39:0x696238
       return [b*x,y,z,tone,.68+.19*sin(a)+.19*sin(8*u),3.42,x+y,z+.29*y]
     })
     m.grid(6,42,(u,v)=>{
       const a=tau*v,r=.662*u
       const x=.17-.0043*sin(a)*u
       return [b*x,.06+.045*r*sin(a),-.513+.061*r*cos(a),0x241e17,.86+.09*cos(a),0]
     })
     m.oval(.139*b,.059,-.503,.035,.037,.05,0x3f3429,0,29,18)
     m.oval(.152*b,.062,-.511,.024,.029,.034,0x7d5f38,6,25,14)
     m.oval(.156*b,.063,-.514,.022,.025,.029,0x0b1516,6,25,14)
     m.oval(.176*b,.07,-.523,.0025,.003,.003,0xebfcff,6,10,8)
     const snout=.938,[rx,ry,h]=profile(head,snout)
     const nose=h+ry*sqrt(1-(.032/rx)**2),zNose=-.238-.454*snout
     m.oval(.032*b,nose-.001,zNose,.014,.006,.018,0x615133,0,18,8,-.693)
     m.oval(.032*b,nose+.0038,zNose-.002,.0083,.004,.012,0x1d1d14,0,16,8,-.693)
     m.line([[.131*b,-.016,-.541,.0005],[.135*b,-.015,-.56,.0027],[.125*b,-.012,-.583,.0044],[.104*b,-.01,-.628,.005],
       [.075*b,-.012,-.663,.004],[.049*b,-.018,-.678,.004],[0,-.027,-.691,.003]],0x473420)
   }
   return m.mesh('绿海龟 · 呼吸',skin)
 }
 function paddle(front){
   const m=surface()
   const path=front?[[0,.149,.103,0],[.124,.168,.081,-.013],[.369,.224,.052,.041],
     [.609,.166,.035,.169],[.885,.078,.019,.38],[1,.004,.006,.491]]:
     [[0,.12,.074,0],[.24,.15,.047,.058],[.65,.158,.032,.174],[.92,.086,.012,.276],[1,.007,.004,.316]]
   m.grid(front?34:19,27,(u,v)=>{
     const a=tau*v,[r,h,z]=profile(path,u)
     const x=u*(front?.945:.287),Z=z+cos(a)*r
     const y=sin(a)*h-.073*u+.083*u*u+.017*cos(a)
     return [x,y,Z,sin(a)<-.12?0xd5bf92:0x444525,.67+.33*u,sin(a)<-.12?3.42:3,x,Z]
   })
   return m.mesh(front?'绿海龟 · 前鳍肢':'绿海龟 · 后鳍肢',skin)
 }
 function turtleModel(){
   const root=new T.Group(),head=turtleHead(),fore=paddle(true),hind=paddle(false),limbs=[]
   head.position.set(0,-.009,-.465)
   root.name='浅湾绿海龟'
   root.add(carapace(),head)
   for(const b of [-1,1]){
     const arm=fore.clone(),foot=hind.clone()
     arm.position.set(.369*b,-.044,-.377)
     foot.position.set(.229*b,-.096,.453)
     arm.scale.x=foot.scale.x=b
     root.add(arm,foot)
     limbs.push({arm,foot,b})
   }
   function stroke(q){
     const {reach,phase,look}=q
     head.rotation.set(.039+.265*reach+.032*sin(phase-.64),look,.037*sin(phase*.58),'YXZ')
     head.position.z=-.47-.043*reach
     for(const {arm,foot,b} of limbs){
       const a=phase+.063*b+.26*look*b
       const beat=sin(a+.19*sin(a))
       const drive=1-.56*reach
       arm.rotation.set(-.44*cos(a)*drive-.12,b*(.024+.41*cos(a-.21)*drive),
         b*(-.09+.669*beat*drive-.19*reach),'YZX')
       foot.rotation.set(.17+.28*sin(a*.78),b*(-.15+.29*cos(a*.87)),b*(-.33+.18*sin(a-.75)),'YXZ')
     }
   }
   return {root,stroke}
 }
 function turtlePose(t,site,age){
   const a=tau*age/period.turtle,x=3.18*sin(a),z=1.68*cos(a)
   const yaw=Math.atan2(-3.18*cos(a),1.68*sin(a))
   const phase=2.36*t+site.id*2.31+.19*sin(a*4)
   const reach=1-ease(1.32,4.34,abs(age)),look=.131*sin(.863*t)+.081*cos(a*3)
   const u=-sin(yaw),v=-cos(yaw)
   let y=-1.51+.257*sin(.53*t)+.048*cos(phase),pitch=.067*sin(.66*t),roll=.076*sin(phase*.73)
   const nx=x+1.109*u,nz=z+1.109*v
   if(reach>0){
     const sea=site.height(x,z,t),water=site.height(nx,nz,t)
     const angle=Math.atan2(water-sea+.196,1.12)
     pitch=mix(pitch,.78*angle+.055,reach)
     const lift=.109+.072*(1-ease(.69,1.42,abs(age)))+.025*cos(phase)
     const cheek=.186+.023*sin(phase-.64)
     y=mix(y,water+lift-cheek-1.09*sin(pitch),reach)
     const side=site.height(x+v*.44,z-u*.44,t)-site.height(x-v*.44,z+u*.44,t)
     roll=mix(roll,-.61*side,reach)
   }
   return {x,y,z,nx,nz,reach,a,look,yaw,roll,pitch,phase}
 }

 function instances(model,n){
   const mesh=new T.InstancedMesh(model.geometry,model.material,n)
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.frustumCulled=false;mesh.name=model.name
   return mesh
 }
 // Four-winged flying fish. The extended lower caudal lobe is the last
 // contact with the water during takeoff. The fins fold back on entry.
 function wingedSchool(){
   const body=surface(),wings=surface(),tail=surface()
   const section=[[0,.005,.004],[.105,.044,.036],[.26,.052,.047],[.43,.045,.044],[.7,.032,.03],[.93,.009,.012],[1,.011,.015]]
   body.grid(26,18,(u,v)=>{
     const [r,h]=profile(section,u),a=v*tau,x=r*cos(a),y=h*sin(a)
     const c=sin(a)>.31?0x173240:sin(a)>.01?0x4b8695:sin(a)>-.28?0xd3efef:0xe5ede2
     return [x,y,.52*u-.296,c,.86+.14*cos(u*pi),11,x+y,u*.52]
   })
   for(const b of [-1,1]){
     body.oval(b*.042,.006,-.218,.010,.016,.016,0x9d9966,6,14,8)
     body.oval(b*.046,.007,-.22,.009,.013,.013,0x071a2a,6,14,8)
     body.oval(b*.054,.011,-.225,.002,.002,.002,0xf6ffff,6,4,3)
     body.line([[b*.006,-.008,-.291,.002],[b*.026,-.01,-.272,.003],[b*.036,-.012,-.25,.002]],0x0f3341,0,4)
     body.grid(8,10,(u,v)=>[b*(.02+.137*u*(1-.27*v)),-.022-.008*u-.026*sin(pi*v)*u,
       .058+u*.153+.052*v*(1-u*.73),v>.68?0x64a8ad:0x124655,.93,5,u,v])
     tail.grid(8,13,(u,v)=>{
       const z=(b===1?.098:.131)*u+.043*v*(1-.78*u)+.012*v
       return [.002*cos(v*pi),b*u*(b===1?.083:.129),z-.015,b===1?0x20637d:0x19425d,.89+.21*v,5,u,v]
     })
   }
   body.grid(4,4,(u,v)=>[0,.016+.053*u*(1.-.982*v),.082+.086*v+u*.043,0x184357])
   // Folded rays of the pectoral membrane. A brighter leading spar and
   // indigo trailing edge remain legible when the fish bank in formation.
   wings.grid(13,32,(u,v)=>{
     const x=.366*u*(1+.036*sin(pi*v)-.19*v*v-.37*v**5)-.0067*pow(sin(10*pi*v),2)*u**5
     const z=.137*u+.123*u*u+.098*v*pow(u,.64)+.037*(1-u)*v+.041*v*u*(1-u)
     const y=.049*u+.021*sin(pi*v)*u-.05*u*u+.027*sin(pi*u)+.0019*sin(v*20*pi)*u
     const c=v<.08?0xb9eef1:v>.88?0x123649:v>.76?0x378c99:v>.26?0x1e4e6f:0x498aab
     return [x,y,z,c,.72+.29*u,5,u,v]
   })
   const count=lanes.length,fish=instances(body.mesh('飞鱼 · 银蓝鱼群',skin),count)
   const fins=instances(wings.mesh('飞鱼 · 掠水翼膜',wetMaterial(false,true)),2*count),tails=instances(tail.mesh('飞鱼 · 下尾叶',skin),count)
   const rig=new T.Object3D(),appendage=new T.Object3D()
   function pose(mesh,j,x,y,z,b,u,v,w){
     appendage.position.set(x,y,z);appendage.scale.x=b
     appendage.rotation.set(u,v,w,'YXZ');appendage.updateMatrix()
     mesh.setMatrixAt(j,appendage.matrix.premultiply(rig.matrix))
   }
   function segment(site,l,epoch){
     const wind=scene.userData.weather?.wind.value
     if(l.last===site&&abs(l.epoch-epoch)<1e-6&&l.wind===wind)return
     const height=a=>site.height(l.speed*a,cross(l,a),epoch+a)
     l.epoch=epoch;l.last=site;l.wind=wind
     l.launch=height(l.begin);l.land=height(l.end)
     let lift=l.height
     for(let j=1;j<=8;j++){
       const f=j/9,clear=height(mix(l.begin,l.end,f))+.15
       lift=Math.max(lift,(clear-mix(l.launch,l.land,f))/(4*f*(1-f)))
     }
     l.lift=lift
   }
   function update(t,site,age,splash,detail){
     let used=0
     for(const l of lanes){
       const {speed,phase,size,begin,end}=l
       const a=centered(age-l.offset,period.flyingfish)
       if(a<begin-.66||a>end+1.2)continue
       segment(site,l,t-a)
       if(detail){
         splash(begin*speed,cross(l,begin),a-begin,.177,phase,false)
         splash(end*speed,cross(l,end),a-end,.232,phase,true)
       }
       if(a>end+.67)continue
       const x=a*speed,z=cross(l,a),f=(a-begin)/(end-begin)
       const slope=(l.land-l.launch+4*l.lift*(1-2*f))/(end-begin)
       const submerged=Math.max(0,begin-a,a-end)
       const y=mix(l.launch,l.land,f)+4*l.lift*f*(1-f)-3.99*submerged**2
       const flight=ease(-.017,.146,a-begin)*(1-ease(-.246,.014,a-end))
       const yaw=-pi/2-.012*cos(1.31*a+phase),pitch=Math.atan2(slope,speed)*(1-.31*flight)
       const bank=.31*sin(3.1*a+phase)*flight+.094*sin(phase+.6)
       rig.position.set(x,y,z);rig.rotation.set(pitch,yaw,bank,'YXZ')
       rig.scale.setScalar(size);rig.updateMatrix();fish.setMatrixAt(used,rig.matrix)
       for(let k=0;k<2;k++){
         const b=k===0?-1:1
         pose(fins,2*used+k,.038*b,.012,-.148,b,-.104,b*(-1.032*(1-flight)+.097*flight),
           b*(.089+.081*sin(phase+2*a)+.071*(1-flight)*cos(43*a)))
       }
       pose(tails,used,0,0,.218,1,0,sin(56*a+phase)*(.71-.63*flight),0)
       used++
     }
     fish.count=tails.count=used;fins.count=2*used
     for(const m of [fish,fins,tails]){m.visible=used>0;m.instanceMatrix.needsUpdate=true}
   }
   return {fish,fins,tails,update,lanes}
 }
 // A scalloped seaward rim and a deeper tidal channel. Fade at their
 // shallower shoulders too, where a grazing view sees a silhouette long
 // before the optical depth of the water column would hide the sand.
 const rimAt=(x,z)=>hypot(x,z)+.62*sin(.41*x+.52*z)+.43*cos(.48*x-.21*z)
 const channelAt=(x,z)=>-z+.46*cos(.56*x)+.22*sin(.71*x-.64*z)
 function bankDepth(x,z){
   const d=hypot(x*.638,z),r=rimAt(x,z),q=channelAt(x,z)
   const shelf=1-ease(2.66,4.53,d),lip=ease(11.8,14.15,d)*(1-ease(16.2,20,d))*(1-ease(6,10,q))
   const ridge=exp(-((abs(x)-4.9)**2)/4.1-z*z*.31)
   const sand=.152*sin(.81*x+.42*z)+.091*cos(1.73*z-.51*x)+.064*cos(x*4.73+z*2.31)*sin(x*2.17-z*4.76)
   const ripples=ease(8,13.5,r)*(.165*sin(.77*x-.41*z)+.21*cos(.34*x+.81*z))
   return -5.78+sand+1.89*shelf+.62*ridge+.82*lip+ripples-6.6*ease(15.95,24,r)-4.3*ease(10.37,15.34,q)
 }
 // Conservative height samples for the free-swimming camera. First cover
 // every triangle, including the rims and branch tips, then spread each
 // peak over the neighbouring sand to make the depth limit continuous.
 const floorN=352,floorScale=7
 let ridgeMap,keepers=[]
 // Project the actual coral heads, flutes, ledges and fans onto the horizontal
 // plane. Scan-convert triangles rather than stamping bounding discs. The R8
 // elevation field is shared by all sites and follows the solar ephemeris.
 function bankLight(geo,substrate=false,macro=false){
   const n=1024,s=n/(macro?11.5:39),top=substrate?new Float32Array(n*n):new Uint8Array(n*n)
   const pos=geo.attributes.position.array,idx=geo.index.array
   const half=n/2-.5,ox=half+(macro?1.57*s:0),oz=half-(macro?6.82*s:0),skin=geo.attributes.skin.array
   for(let i=0;i<idx.length;i+=3){
     const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3
     if(substrate&&skin[a]>7.5)continue
     const x=pos[a]*s+ox,y=pos[a+2]*s+oz
     if(macro&&(x< -157||x>n+157||y< -157||y>n+157))continue
     const u=(pos[b]-pos[a])*s,v=(pos[b+2]-pos[a+2])*s
     const r=(pos[c]-pos[a])*s,t=(pos[c+2]-pos[a+2])*s
     const det=u*t-v*r
     if(abs(det)<.0001)continue
     const x0=Math.max(0,Math.ceil(x+Math.min(0,u,r))),x1=Math.min(n-1,Math.floor(x+Math.max(0,u,r)))
     const y0=Math.max(0,Math.ceil(y+Math.min(0,v,t))),y1=Math.min(n-1,Math.floor(y+Math.max(0,v,t)))
     const z=pos[a+1],B=pos[b+1]-z,C=pos[c+1]-z
     for(let j=y0;j<=y1;j++)for(let k=x0;k<=x1;k++){
       const l=((k-x)*t-(j-y)*r)/det,m=((j-y)*u-(k-x)*v)/det
       if(l<0||m<0||l+m>1)continue
       const p=j*n+k,h=(z+B*l+C*m+(macro?6.62:8.12))*(macro?88.85:35.417)
       if(h>top[p])top[p]=substrate?h:Math.min(255,h+.5)
     }
   }
   if(substrate)return top
   const field=new T.DataTexture(top,n,n,T.RedFormat)
   field.magFilter=field.minFilter=T.LinearFilter
   field.needsUpdate=true
   if(macro)U.tideContour.value=field
   else U.reliefOfBank.value=field
 }
 function survey(geo){
   const n=floorN,s=floorScale,h=n/2,grade=.85/s
   const top=ridgeMap=new Float32Array(n*n).fill(-50)
   const pos=geo.attributes.position.array,idx=geo.index.array
   for(let j=0;j<idx.length;j+=3){
     const a=idx[j]*3,b=idx[j+1]*3,c=idx[j+2]*3
     const y=Math.max(pos[a+1],pos[b+1],pos[c+1])
     const x0=Math.floor(s*Math.min(pos[a],pos[b],pos[c])+h),x1=Math.floor(s*Math.max(pos[a],pos[b],pos[c])+h)
     const z0=Math.floor(s*Math.min(pos[a+2],pos[b+2],pos[c+2])+h),z1=Math.floor(s*Math.max(pos[a+2],pos[b+2],pos[c+2])+h)
     for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)top[z*n+x]=Math.max(top[z*n+x],y)
   }
   for(let i=n+1;i<top.length;i++)top[i]=Math.max(top[i],top[i-1]-grade,top[i-n]-grade)
   for(let i=top.length-n-2;i>=0;i--)top[i]=Math.max(top[i],top[i+1]-grade,top[i+n]-grade)
 }
 function floor(x,z){
   const n=floorN,q=ridgeMap
   if(!q||abs(x)>23||abs(z)>23)return bankDepth(x,z)+1.08
   const a=x*floorScale+n/2-.5,b=z*floorScale+n/2-.5
   const i=Math.floor(a),j=Math.floor(b),k=i+j*n
   return .124+mix(mix(q[k],q[k+1],a-i),mix(q[k+n],q[k+n+1],a-i),b-j)
 }
 function coralGarden(){
   seed=0xa8fdda23
   const reef=surface(true)
   const stone=[0x8e7144,0x755631,0x3f5e48,0xb08361,0x73583e]
   const flower=[0xff7952,0xd93c2a,0xffb239,0xfbe7ce,0x80bd4a,0xbe719e,0xea5d5f]
   const green=[0x92a038,0x516328,0x73a547,0x5d8831,0x234d35]
   const nx=102,nz=96,groundShade=new Float32Array((nx+1)*(nz+1)).fill(1)
   reef.grid(nx,nz,(u,v)=>{
     const x=(u-.5)*47,z=(v-.5)*45.5,y=bankDepth(x,z)
     const hue=.47+.24*sin(2*x+z)+.25*cos(x-.63*z)
     const c=new T.Color(0x627359).lerp(pigment.set(0xc7bc8f),hue)
     return [x,y,z,c,Math.max(.037,1-.63*ease(1.7,5.88,-y)),7]
   })
   const tideSpots=[[-1.36,6.53],[2.23,7.22],[-5.61,5.34]]
   function slab(x,y,z,w,h,c,small=false){
     const skew=range(-.39,.39),p=range(0,6)
     if(tideSpots.some(([a,b])=>hypot(a-x,b-z)<.72+w*1.27))return
     // Sink the skirt into the slope and darken its footprint on the sand.
     const r=Math.ceil(w*3.8+1),i0=Math.round((x/47+.5)*nx),j0=Math.round((z/45.5+.5)*nz)
     for(let i=Math.max(0,i0-r);i<=Math.min(nx,i0+r);i++)for(let j=Math.max(0,j0-r);j<=Math.min(nz,j0+r);j++){
       const d=hypot((i/nx-.5)*47-x,(j/nz-.5)*45.5-z)/(w+.044),k=i*(nz+1)+j
       groundShade[k]=Math.min(groundShade[k],.18+.82*ease(.44,1.59,d))
     }
     reef.grid(small?4:9,small?8:21,(u,v)=>{
       const a=tau*v,wear=.042*sin(9*a+p+u*15.)+.063*sin(5*a-p-13*u)+.027*cos(19*a+4*u)
       const shelf=.067*sin(u*18.+p+sin(3*a))
       const r=w*(.81+.127*sin(4*a+p)+.113*sin(3*a+u)+wear+shelf)*sqrt(1-u**4)
       const dy=u===0?-.72*w:h*(u+.12*sin(3*a+u)*sin(u*pi)+.056*sin(7*a+p+6*u)*sin(u*pi))
       return [x+r*cos(a)+u*w*skew,y+dy,z+r*.86*sin(a),
         c,.18+.77*u+.18*sin(7*a+p),6,u,v]
     })
   }
   function plate(x,y,z,w,c){
     const q=range(0,6)
     reef.line([[x,y-w*.33,z,w*.152,.51],[x,y+w*.35,z,w*.098,.63],[x+w*.13,y+w*.56,z,.014,.88]],c,8,5)
     for(let i=0;i<3;i++){
       const s=w*(1-i*.24),h=y+w*(.2+.19*i)
       reef.grid(5,35,(u,v)=>{
         const a=tau*v,r=u*s*(.86+.084*sin(a*5+q)+.081*cos(a*8)+.044*sin(15*a+3*u+q))
         const H=u===0?-.34:-.12+.216*u*u+.066*sin(a*6+q)*u+.027*cos(a*14+5*u)*u
         return [x+r*cos(a)+s*i*.122,h+s*H,z+r*sin(a)*.88,
           c,.48+.47*u+.146*i,8,u,v]
       })
     }
   }
   function sponge(x,y,z,w,c){
     const atlas=[[-.38,.76,.28],[-.11,.84,.33],[.06,.88,.42],[.26,.87,.55],
       [.48,.81,.60],[.69,.96,.73],[.86,1.07,.86],[.966,1.06,1.03],
       [1,.996,1.32],[.99,.92,.87],[.962,.84,.52],[.874,.82,.31],
       [.687,.746,.18],[.23,.61,.054],[.14,.018,.022]]
     const muted=new T.Color(c).lerp(new T.Color(0xb87553),.22)
     for(let i=0;i<5;i++){
       const a=i*2.4,b=w*range(.147,.263),h=w*range(.45,1.124)
       reef.grid(atlas.length-1,23,(u,v,j)=>{
         const [height,width,light]=atlas[j]
         const k=tau*v
         const r=b*width*(1+.044*sin(4*k+a-height)+.026*sin(9*k-height*3.+a))
         const d=(.168+.32*height)*w
         return [x+d*cos(a)+r*cos(k),y+(height+.029*sin(3*k+a)+.018*cos(5*k+1.4*a))*h,
           z+d*sin(a)+r*sin(k),muted,light,11,1-abs(u-.57)*1.745,v]
       })
     }
   }
   function branch(x,y,z,w,c){
     const angle=range(0,tau)
     for(let i=0;i<7;i++){
       const a=angle+i*2.399,dx=w*cos(a),dz=w*sin(a),h=w*range(.54,.94)
       const stalk=[[x,y,z,w*.108,.33],[x+dx*.19,y+h*.35,z+dz*.19,w*.071,.54],
         [x+dx*.46,y+h*.53,z+dz*.46,w*.055,.89],[x+dx*.54,y+h,z+dz*.54,w*.028,1.5],
         [x+dx*.54,y+h+.018,z+dz*.54,.002,2.4]]
       reef.line(stalk,c,12,6)
       // Forking bottlebrush tips. Each joins an existing stalk centreline.
       for(let j=0;j<4;j++){
         const k=j<2?1:2,P=stalk[k],Q=stalk[k+1],f=.13+.34*(j%2)
         const X=mix(P[0],Q[0],f),Y=mix(P[1],Q[1],f),Z=mix(P[2],Q[2],f)
         const phi=a+2.4*j+.56*sin(a*3+j),vx=cos(phi)*w,vz=sin(phi)*w,t=.106+.045*cos(13*a+j)
         reef.line([[X,Y,Z,w*.04,.53],[X+.13*vx,Y+.087*h,Z+.13*vz,.024*w,.92],
           [X+.166*vx,Y+t*w+.033*h,Z+.166*vz,.013*w,1.4],
           [X+.167*vx,Y+t*w+.056*h,Z+.167*vz,.002*w,2]],c,12,4)
       }
       if(i%2===0)continue
       for(let j=0;j<2;j++){
         const p=stalk[j+1],b=a+(j?-1:1)*.85,k=.21+.08*j
         const X=p[0]+w*k*cos(b),Z=p[2]+w*k*sin(b)
         reef.line([[p[0],p[1],p[2],w*.053,.73],[X,p[1]+h*.18,Z,w*.043,1.08],
           [X,p[1]+h*.43,Z,w*.029,1.64],[X,p[1]+h*.47,Z,.002,2.33]],c,12,4)
       }
     }
   }
   function grass(x,y,z,w){
     for(let k=0;k<13;k++){
       const a=k*2.39,c=pick(green),h=w*range(.49,1.07),s=sin(a),q=cos(a)
       reef.grid(6,1,(u,v)=>{
         const d=(.18+.32*u*u+sin(2*a+u*8.)*.046*u)*w,b=.043*w*(2*v-1)*(1-.92*u*u)
         return [x+q*d+s*b,y+h*u,z+s*d-q*b,c,.21+.86*u,9,u,v]
       })
     }
   }
   function brain(x,y,z,w,c){
     const q=range(0,tau),ochre=new T.Color(c).lerp(pigment.set(q<3?0xc98536:0x8f9658),.47)
     reef.grid(12,26,(u,v)=>{
       const a=tau*v,r=w*cos(u*pi*.5)*(.81+.114*sin(7*a+q+1.22*u)+.085*cos(3*a-q))
       const h=w*((.47+.12*sin(q))*sin(u*pi*.5)+.155*sin(4*a+q)*(1-u)-.29*(1-u)**4)
       return [x+r*cos(a)+.11*w*u,y+h,z+r*(.84+.16*cos(q))*sin(a),ochre,.33+.97*u,10,u,v]
     })
   }
   // Folded leaves of foliose coral rise in an overlapping spiral.
   function cluster(x,y,z,w,c){
     const angle=range(0,tau)
     reef.line([[x,y-w*.64,z,w*.091,.33],[x,y,z,w*.159,.46],[x,y+w*.24,z,.01,.78]],c,8,7)
     for(let j=0;j<8;j++){
       const a=angle+j*2.4,q=cos(a),s=sin(a),h=w*(.47+.035*j)
       reef.grid(7,19,(u,v)=>{
         const phi=pi*(v-.5),r=w*u*(.84-.051*j)
         const d=r*(.16+.69*cos(phi)),b=.68*r*sin(phi)
         const y0=h*(u*u*(.79-.23*cos(phi))+.1*u*sin(5*phi)-.19*(1-u))
         return [x+d*q+b*s,y+y0,z+d*s-b*q,c,.28+u*.85,8,u,v]
       })
     }
   }
   // The mesh follows individual forks and connecting veins of a sea fan.
   function fan(x,y,z,w,c){
     const q=range(-.71,.71),X=cos(q),Z=sin(q),offset=range(0,tau)
     const p=(a,h,r)=>[x+X*a*w,y+h*w,z+Z*a*w+.096*w*sin(7*a+offset)*h,r*w,.63+.94*h,Math.max(0,h)]
     function fork(a,h,heading,len,width,level){
       const u=a+len*.44*sin(heading),v=h+len*.47*cos(heading)
       const step=heading+range(-.21,.21),A=a+len*sin(step),H=h+len*cos(step)
       reef.line([p(a,h,width),p(u,v,.86*width),p(A,H,width*(level?.73:.11))],c,13,4)
       if(!level)return
       const next=len*range(.58,.84),diameter=width*.742
       fork(A,H,step*.71+range(-.19,.13),next,diameter,level-1)
       for(const side of [-1,1])if(level>=3||random()>.28){
         fork(u,v,step*.62+side*range(.38,.89),next*1.14,diameter*.87,level-1)
       }
     }
     fork(0,-.12,.05,.413,.046,4)
   }
   // Grow the colonies on top of whichever ledge actually faces the surface.
   // The same raster used for solar occlusion gives roots their seat. Keep
   // centres apart and reject sites where a new fan would be engulfed.
   const occupied=[],beds=[]
   function grow(type,x,y,z,w,c){
     const first=reef.count
     type(x,y,z,w,c)
     const footprint=type===fan?.55:type===plate?.873:type===brain?.811:type===sponge?.717:type===cluster?.596:.55
     beds.push({first,last:reef.count,type,x,y,z,w,r:w*footprint})
   }
   function settle(){
     const {pos,tags,indices}=reef.raw
     const height=bankLight({attributes:{position:{array:pos},skin:{array:tags}},index:{array:indices}},true)
     function here(x,z){
       const X=(x/39+.5)*1024-.5,Z=(z/39+.5)*1024-.5
       const i=Math.floor(X),j=Math.floor(Z),k=j*1024+i
       return mix(mix(height[k],height[k+1],X-i),mix(height[k+1024],height[k+1025],X-i),Z-j)/35.417-8.12
     }
     function free(x,z,r){
       for(let j=0;j<occupied.length;j++){
         const q=occupied[j],d=r+q.r
         if((q.x-x)**2+(q.z-z)**2<d*d)return false
       }
       return true
     }
     function pickSite(x,z,r,live=false){
       let best=99,spot=null
       for(let n=0;n<(live?100:57);n++){
         const a=n*2.39996,d=(live?.12:.207)*sqrt(n)
         const X=x+cos(a)*d,Z=z+sin(a)*d
         if(!live&&tideSpots.some(([a,b])=>hypot(a-X,b-Z)<.83+r))continue
         if(!free(X,Z,r*.982))continue
         const y0=here(X,Z)
         if(y0< -7.93||y0> -2.78)continue
         let low=y0,high=y0
         for(let i=0;i<(live?20:8);i++){
           const t=i*(live?.1:.25)*pi,h=here(X+r*(live?1.14:.887)*cos(t),Z+r*(live?1.14:.887)*sin(t))
           low=Math.min(low,h);high=Math.max(high,h)
         }
         const cost=(high-y0)*1.8+(y0-low)*.67+d*(live?.13:.134)
         if(cost<best){best=cost;spot={x:X,y:y0,z:Z,r}}
         if(best<.036)break
       }
       if(spot)occupied.push(spot)
       return spot
     }
     beds.sort((a,b)=>b.r-a.r)
     for(const b of beds){
       const {first,last,x,y,z,type,w,r}=b
       let place=pickSite(x,z,r),scale=1
       if(!place){scale=.714;place=pickSite(x,z,r*scale)}
       if(!place){scale=.45;place=pickSite(x,z,r*scale)}
       if(!place)place={x,y:here(x,z),z}
       const dx=place.x,dz=place.z
       const floor=place.y+(type===cluster?.072*w:type===plate?.114*w:type===grass?-.036:-.017)
       let peak=0
       for(let k=first;k<last;k++)peak=Math.max(peak,pos[3*k+1]-y)
       const safe=abs(dx)<4.65&&abs(dz)<3.02? -2.69 : -2.44
       scale=Math.min(scale,Math.max(.23,(safe-floor)/Math.max(peak,.0001)))
       for(let j=first;j<last;j++){
         const k=j*3
         const ax=dx+(pos[k]-x)*scale,az=dz+(pos[k+2]-z)*scale
         let u=floor+(pos[k+1]-y)*scale
         const root=unit((.29-(u-floor)/w)/.27)
         if(root>.0&&type!==plate&&type!==cluster){
           const H=here(ax,az)
           if(u<floor+.014)u=Math.min(u,H-.046)
           else if(type===sponge||type===brain)u+=root*Math.min(0,H-floor)*.57
         }
         pos[k]=ax;pos[k+1]=u;pos[k+2]=az
       }
     }
     return {here,pickSite}
   }
   // Staggered heads sit on the bottom at the same sampled elevation as
   // the sand. Leave a trough around the central nursery for the ray tips.
   for(let i=0;i<117;i++){
     const a=i*2.4+range(-.16,.16)
     const core=i<39,outer=i>76
     const r=core?range(1.22,3.34):outer?range(12.72,15.52):range(4.72,10.42)
     const x=(core?1.55:outer?1.18:1.24)*r*cos(a),z=r*sin(a)
     if(z<-11.8)continue
     const w=range(.41,core?.86:1.27),h=w*range(.38,.69),y=bankDepth(x,z)-.17
     slab(x,y,z,w,h,pick(stone))
     const shape=pick([branch,grass,plate,brain,sponge,plate,grass])
     const rise=core?Math.min(.673,w*.86):w*.76
     grow(shape,x,y+h*.78,z,rise,pick(flower))
     if(i%3!==0)continue
     const X=x+w*.69,Z=z-w*.42
     grow(grass,X,bankDepth(X,Z)-.081,Z,range(.38,.72))
   }
   // An irregular spur along the light-facing side of the nursery. Tiny
   // lower colonies bridge the gaps between the larger coral heads.
   for(let i=0;i<19;i++){
     const x=-6.91+.776*i+range(-.12,.12),z=3.52+.29*sin(i*1.23)+range(-.12,.24)
     const w=range(.68,1.04),y=bankDepth(x,z)-.14
     const H=range(.72,1.19),h=Math.min(H,-3.53-y)
     slab(x,y,z,w,h,pick(stone))
     const top=y+.83*h
     if(i%4===1)grow(fan,x,top,z,.88,pick([0xe83a23,0xf07d2a,0xf44876]))
     else grow(pick([brain,branch,plate,sponge]),x,top,z,w*.77,pick(flower))
     for(let j=0;j<4;j++){
       const a=range(.11,3.03),d=w*range(.47,1.23)
       const X=x+d*cos(a),Z=z+d*sin(a),s=range(.23,.54),b=bankDepth(X,Z)-.12
       const h0=Math.max(.14,Math.min(-3.92-b,.33+1.32*s))
       slab(X,b,Z,s*1.24,h0,pick(stone))
       const type=pick([cluster,grass,plate,branch,grass,brain])
       grow(type,X,b+h0*.81,Z,s*1.18,pick(flower))
     }
   }
   // Low, eroded pillows of broken coral bridging the large outcrops. Use a
   // separate seed stream so animal timings and the undersea flight chart stay
   // exactly the same as the higher-resolution colony meshes change.
   const backup=seed
   seed=0x6d53aa0
   for(let i=0;i<535;i++){
     const a=range(0,tau),r=i<211?range(2.1,8.3):range(5.1,15.7)
     const x=1.19*r*cos(a),z=r*sin(a)
     if(channelAt(x,z)>11||rimAt(x,z)>17.6)continue
     const w=range(.12,.46),y=bankDepth(x,z)-.061
     const h=Math.min(-3.65-y,w*range(.36,.86))
     if(h<.045)continue
     slab(x,y,z,w,h,pick(stone),true)
     if(i%4===0&&y+h< -4.9)grow(grass,x,y+h*.43,z,w*.94)
   }
   seed=backup
   // Small living tide pools. These patches share the reef draw call.
   // Sea-star arms hug the actual rock. Each tube of an anemone has a
   // separate taper, phase and tip. Urchin spines emerge from a round test.
   function star(X,y,Z,w,here,index){
     const shade=pick([0xe85223,0xb33e2f,0xe15e1d,0xe25229]),phi=range(0,tau)
     const drift=range(-.14,.18),ridges=Array.from({length:5},()=>[range(.855,1.071),range(-.105,.086)])
     // Give every arm a rounded cross-section and a slightly turned tip.
     // The angular spacing contracts at each arm to keep the tips smooth.
     const sample=(sector,q,u)=>{
       const [size,bend]=ridges[sector%5]
       const a=(sector+q)*tau/5+phi+u*drift+u*u*bend*(1-2*abs(q))
       const arc=.5+.5*cos(tau*q),stretch=pow(arc,4.75)
       const r=w*u*(.263+(size-.263)*stretch)
       const x=X+cos(a)*r,z=Z+sin(a)*r
       const rock=here(x,z)
       const base=mix(y,rock,.86)
       const h=.019+.207*sqrt(Math.max(0,1-u*u))*(1-.47*u)+.043*stretch*u*u
       return [x,base+w*h,z]
     }
     reef.grid(16,140,(u,v)=>{
       const p=v*5,sector=Math.floor(p+.5),t=p-sector,q=t*(.52+1.92*t*t)
       const [x,y0,z]=sample(sector,q,u)
       const y=y0-w*.153*pow(u,24)
       return [x,y,z,shade,.68+(.27+.15*cos(q*tau*2))*u+.27*cos(q*tau),14,u,p]
     })
     for(let i=0;i<5;i++)for(let j=0;j<8;j++){
       const u=.156+.106*j
       const [x,h,z]=sample(i,0,u)
       const b=w*(.032-.0014*j)
       reef.oval(x,h,z,b,b*.66,b,0xf4b98b,14,8,5)
       if(j>5)continue
       for(const d of [-.077,.077]){
         const [x,h,z]=sample(i,d,u+.052)
         reef.oval(x,h,z,b*.52,b*.43,b*.53,0xed955b,14,6,3)
       }
     }
   }
   function urchin(X,y,Z,w,here){
     const shade=pick([0x5c4168,0x62284c,0x563351,0x24586c]),n=175
     reef.oval(X,y+.23*w,Z,w*.588,w*.509,w*.588,0x312a4f,16,24,18)
     for(let i=0;i<n;i++){
       const a=2.4*i,k=.97*(i+.1)/n,r=sqrt(1-k*k),h=range(.73,1.09)
       reef.line([[X+.382*w*r*cos(a),y+w*(.206+.31*k),Z+.382*w*r*sin(a),.039*w,.45],
        [X+.579*w*r*cos(a),y+w*(.23+.524*k),Z+.579*w*r*sin(a),.026*w,1.86],
        [X+h*w*r*cos(a),y+w*(.28+k*h),Z+h*w*r*sin(a),.004*w,3.26]],shade,16,4)
     }
   }
   function anemone(X,y,Z,w,here){
     const hue=pick([0xec7a56,0xa75d91,0x86ad58,0xf58935])
     reef.oval(X,y+.079*w,Z,.61*w,.33*w,.61*w,hue,15,15,8)
     for(let i=0;i<99;i++){
       const a=2.39996*i,r=sqrt(i/99)
       const height=w*(1.05-.52*r)*range(.64,1.24)
       const stem=[]
       for(let j=0;j<=9;j++){
         const u=[0,.19,.33,.49,.69,.81,.897,.946,.989,1][j],k=w*(.39*r+.521*u*r+.074*sin(6*u+i))
         const l=a+.21*sin(4*u+a)
         stem.push([X+k*cos(l),y+w*.154+height*u,Z+k*sin(l),
           w*[.055,.052,.044,.039,.036,.049,.053,.046,.028,.002][j],.16+.76*u+.37*u*u,u])
       }
       reef.line(stem,hue,15,7)
     }
   }
   function livingPools(){
     const {here,pickSite}=settle()
     keepers=[]
     seed=0x3f13bc0
     for(let i=0;i<12;i++){
       const [a,b]=[...tideSpots,[5.47,1.13],[-5.17,1.53],[1.5,7.5],[3.7,-3.8],[-7.6,-4.61],[8.92,-1.76],[-3.13,-4.26],[5.91,-6.1],[9.48,6.71]][i]
       const targets=i===0?[anemone,star,urchin,urchin]:i===1?[star,urchin,star]:i===2?[urchin,urchin,star]:pick([[star,urchin],[anemone,urchin],[urchin,urchin,star],[anemone,star]])
       for(let j=0;j<targets.length;j++){
         const type=targets[j]
         const w=(type===star?.227:type===anemone?.22:.17)*range(.69,1.09)
         const x=a+j*.174*cos(j*i+1),z=b+j*.175*sin(j*i+1)
         const p=pickSite(x,z,w*1.15,true)
         if(!p)continue
         type(p.x,p.y,p.z,w,here,i)
         if(i<3&&!j)keepers[i]=[p.x,p.y+(type===star?.08:.36)*w,p.z]
       }
     }
     seed=backup
   }
   reef.diverOnly()
   livingPools()
   const mesh=reef.mesh('珊瑚浅滩 · 鹿角珊瑚、桌珊瑚与管海绵',benthos)
   // The refraction pass and the swimming camera share layer 6. These
   // permanently submerged meshes never need to appear in the mirror.
   if(ocean.prepareDive)mesh.layers.set(6)
   const pos=mesh.geometry.attributes.position
   const falloff=new Float32Array(pos.count)
   for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),z=pos.getZ(i)
     falloff[i]=Math.max((rimAt(x,z)-9.07)/6.35,(channelAt(x,z)-6.66)/3.46)
   }
   mesh.geometry.setAttribute('falloff',new T.BufferAttribute(falloff,1))
   const tint=mesh.geometry.attributes.color.array
   for(let i=0;i<groundShade.length;i++){
     const ao=groundShade[i]
     tint[3*i]*=ao;tint[3*i+1]*=ao;tint[3*i+2]*=.18+.82*ao
   }
   survey(mesh.geometry)
   if(U.tidal.value){bankLight(mesh.geometry);bankLight(mesh.geometry,false,true)}
   const proxy=new T.BufferGeometry()
   for(const [key,attr] of Object.entries(mesh.geometry.attributes))proxy.setAttribute(key,attr)
   proxy.setIndex(reef.shallowIndex());proxy.boundingSphere=mesh.geometry.boundingSphere
   bankLite=new T.Mesh(proxy,benthos);bankLite.name='透水礁岸';bankLite.layers.mask=mesh.layers.mask
   return mesh
 }

 function nursery(){
   const rig=new T.Object3D(),schools=[]
   for(let k=0;k<3;k++){
     const m=surface(),c=[0xffbd23,0x228ab5,0xf27036][k]
     m.grid(21,16,(u,v)=>{
       const a=tau*v,r=pow(Math.max(0,sin(pi*u)),.73)*(.84+.31*(1-u))
       const x=.041*r*cos(a),y=(k===0?.116:.076)*r*sin(a)
       const stripe=k===0&&(abs(u-.25)<.071||abs(u-.658)<.076)
       const tint=stripe?0x0a2126:k===1&&sin(a)>.15?0x13528c:c
       return [x,y,.338*(u-.5),tint,.81+.331*sin(a),15,u,v]
     })
     for(const b of [-1,1]){
       m.oval(b*.028,.014,-.096,.01,.015,.014,0x0c1313,6,12,7)
       m.grid(6,6,(u,v)=>[0,b*.083*u,.129+.066*v+.04*u,
         k===1?0xf4bb22:c,.87+.31*v,15,u,v])
     }
     if(k===0)m.line([[0,.081,-.062,.018],[0,.15,.035,.014],[0,.173,.173,.004]],0xfff7d4,0,4)
     const n=k===0?6:k===1?16:11
     const shape=instances(m.mesh(['蝴蝶鱼','蓝刺尾鱼','拟花鮨'][k],skin),n)
     if(ocean.prepareDive)shape.layers.set(6)
     schools.push(shape)
   }
   function update(t,id){
     for(let k=0;k<schools.length;k++){
       const m=schools[k],s=k===0?1:-1
       for(let i=0;i<m.count;i++){
         const phase=t*(.419+.056*k)+id+i*(k===0?.554:k===1?.362:.86)+2.32*k,w=i*2.34
         const beat=t*(10.7+i*.4)+w,rate=.25*sin(phase*1.5)+.12*sin(beat)
         const u=sin(phase),v=cos(phase)
         // A low school in the middle of the nursery, with two larger
         // schools above the flanking coral ridges. None cross a flipper.
         const x=k===2?1.04*u:s*(6.06+1.12*u+.094*sin(w))
         const z=k===2?.304*v:1.23*v+.12*sin(w)
         const y=k===2?(i<6?-2.01:-2.45)+.091*sin(phase*1.56+w): -1.57+.28*sin(w)+.143*sin(phase*2)
         const swim=Math.atan2((k===2?-1.04:-1.12*s)*v,(k===2?.304:1.23)*u)
         const pitch=k===2?.12*cos(phase*1.56+w):.13*cos(phase*2)
         rig.position.set(x,y,z)
         rig.rotation.set(.071*cos(beat*.42)+pitch,swim+.43*rate,.16*sin(w+.68*t),'YXZ')
         rig.scale.setScalar((k===0?1.04:k===1?.71:.62)+.14*sin(w))
         rig.updateMatrix();m.setMatrixAt(i,rig.matrix)
       }
       m.instanceMatrix.needsUpdate=true
     }
   }
   return {schools,update}
 }
 function sprayModel(){
   seed=0x6d9fdc13
   const max=2600,points=new T.BufferGeometry(),wash=new T.BufferGeometry()
   const coords=new T.Float32BufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage)
   const attr=new T.Float32BufferAttribute(new Float32Array(max*2),2).setUsage(T.DynamicDrawUsage)
   const velocity=new T.Float32BufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage)
   points.setAttribute('position',coords);points.setAttribute('drop',attr);points.setAttribute('drift',velocity)
   const halfHeight={value:540},viewport=new T.Vector4()
   const dots=new T.Points(points,new T.ShaderMaterial({
     uniforms:{...U,halfHeight},transparent:true,depthWrite:false,
     vertexShader:`
       attribute vec2 drop;
       attribute vec3 drift;
       uniform float halfHeight;
       varying vec2 axis;
       varying float alpha,bead,stretch;
       void main(){
         vec4 p=modelViewMatrix*vec4(position,1.);
         gl_Position=projectionMatrix*p;
         float px=halfHeight*projectionMatrix[1][1]/max(.35,-p.z);
         float size=abs(drop.x)*px*1.49;
         vec3 motion=mat3(modelViewMatrix)*drift;
         vec2 v=(motion.xy+p.xy*motion.z/max(.35,-p.z))*vec2(1.,-1.);
         float speed=length(v);
         axis=v/max(.0001,speed);
         if(speed<.0001)axis=vec2(0.,1.);
         float major=max(1.,size)+min(.0117*px*speed,max(size,1.)*4.12);
         gl_PointSize=clamp(major,1.,69.);
         stretch=major/max(1.,size);
         alpha=drop.y*min(1.,size)/sqrt(stretch);
         bead=step(drop.x,0.);
       }`,
     fragmentShader:`
       uniform float dark;
       varying vec2 axis;
       varying float alpha,bead,stretch;
       void main(){
         vec2 coord=gl_PointCoord*2.-1.;
         vec2 p=vec2(dot(coord,vec2(axis.y,-axis.x))*stretch,dot(coord,axis));
         float r=length(p);
         if(r>1.)discard;
         float highlight=1.-smoothstep(.051,.468,length(p+vec2(.191,.302)));
         float edge=smoothstep(.21,.717,r);
         float film=mix(.55+.33*edge,.039+.85*edge,bead);
         vec3 water=mix(vec3(.49,.814,.94),vec3(1.),.374+.626*highlight);
         water=mix(water,vec3(.091,.38,.59)+highlight*.34,dark);
         float mist=1.-smoothstep(.39,.97,r);
         gl_FragColor=vec4(water,clamp(alpha*(film+.716*highlight)*mist,0.,1.));
         #include <colorspace_fragment>
       }`
   }))
   dots.onBeforeRender=renderer=>{
     renderer.getCurrentViewport(viewport)
     halfHeight.value=.5*viewport.w
     dots.material.uniformsNeedUpdate=true
   }
   dots.frustumCulled=false;dots.name='离水飞沫';dots.renderOrder=18
   const surf=new T.Float32BufferAttribute(new Float32Array(8800*3),3).setUsage(T.DynamicDrawUsage)
   const color=new T.Float32BufferAttribute(new Float32Array(8800*4),4).setUsage(T.DynamicDrawUsage)
   wash.setAttribute('position',surf);wash.setAttribute('foam',color)
   const lace=new T.Mesh(wash,new T.ShaderMaterial({
     uniforms:{...U,reefFroth:ocean.mesh?.material?.uniforms?.uFoam||U.tile},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
     vertexShader:`
       attribute vec4 foam;
       varying vec4 froth;
       varying vec2 sea;
       void main(){
         froth=foam;
         vec4 p=modelMatrix*vec4(position,1.);
         sea=p.xz;
         gl_Position=projectionMatrix*viewMatrix*p;
       }`,
     fragmentShader:`
       uniform sampler2D tile,reefFroth;
       uniform float dark,time;
       varying vec4 froth;
       varying vec2 sea;
       void main(){
         vec4 salt=texture2D(tile,sea*1.67-vec2(.071,.21)*time);
         vec4 net=texture2D(tile,sea*.77+vec2(.094,-.13)*time+salt.rg*.044);
         // Clusters of bright cell walls with clear water between them.
         float d=abs(froth.x+(salt.r-.5)*.48+(net.r-.5)*.47);
         float rim=1.-smoothstep(.025,.34,d);
         vec3 foam=texture2D(reefFroth,sea*.811+vec2(.08,-.031)*time+net.rg*.02).rgb;
         float air=smoothstep(.26,.774,net.b*.18+.23*salt.b+.51*foam.r+.72*foam.g);
         float gaps=smoothstep(.31,.64,.88*froth.y+.36*net.r-.14*salt.g);
         float glow=(.087+.91*air+.221*rim)*gaps;
         float fade=froth.w*(.19+.81*froth.y)*(1.-smoothstep(.34,.93,d));
         vec3 bubbles=mix(vec3(.63,.9,.96),vec3(.03,.58,.81),dark);
         gl_FragColor=vec4(bubbles,glow*fade);
         #include <colorspace_fragment>
       }`
   }))
   lace.frustumCulled=false;lace.name='波环与泡沫';lace.renderOrder=17
   let pt=0,idx=0,t,site
   const seeds=Array.from({length:580},()=>[random(),random(),random(),random()])
   function ripple(x,z,age,radius,width,opacity,phase,stretch=1,weight=0){
     const n=weight>0?78:weight<0?48:32
     if(idx+6*n>=surf.count||opacity<.018)return
     let prev
     for(let i=0;i<=n;i++){
       const a=i*tau/n,c=cos(a),s=sin(a),flow=7*a+phase+age*2.59
       const lumps=.43*cos(3*a+1.27*phase+age)+.34*sin(flow)+.21*sin(12*a+age+.74*phase)
       const wave=ease(.23,.89,.46+lumps+(weight>0?.23:0))
       const r=radius+Math.min(radius*.32,width)*(.91*cos(3*a+age)+.36*sin(flow)+.2*sin(13*a+phase))
       const X=x+c*r*stretch,Z=z+s*r
       const y=site.height(X,Z,t)+.011,w=width*(.51+.87*wave)
       const now=[X,y,Z,w*c,w*s,wave]
       if(i&&wave+prev[5]>.02){
         for(let j=0;j<6;j++){
           const p=j===0||j===1||j===5?prev:now
           const b=j===0||j===4||j===5?-1:1
           surf.setXYZ(idx,p[0]+p[3]*b,p[1],p[2]+p[4]*b)
           color.setXYZW(idx++,b,p[5],age,opacity)
         }
         // Surface beads share the local wave height with the moving arc.
         // Their offsets remain attached to it through pauses and rewinds.
         if(weight<=0&&wave>.08&&pt<max){
           const [a,b,d,g]=seeds[412+i]
           const along=(a-.5)*Math.min(.054,r*.17),side=(b-.5)*Math.min(.075,w*2.7)
           coords.setXYZ(pt,X+c*side-s*along,y,Z+s*side+c*along)
           velocity.setXYZ(pt,0,0,0)
           attr.setXY(pt++,-(.0036+.0081*d*d),opacity*wave*(.68+.79*g))
         }
       }
       prev=now
     }
   }
   function splash(x,z,age,size,phase,entry){
     const large=size>.7,span=large?2.24:.81
     if(age<0||age>span)return
     const life=age/span,foam=ease(0,.06,age)*(1-ease(.03,.95,life))
     const r=size*(.15+1.73*sqrt(life))
     // Carry the light fish wakes in the direction of flight.
     const drift=large?0:age*(entry?.49:.29)
     ripple(x+drift,z,age,r,size*(.077+.111*foam),foam*(large?.96:.83),phase,large?.88:1.39,large?1:0)
     if(large)ripple(x,z,age,r*.69,size*.156,foam*.79,1.65+phase,.82,1)
     if(age>(large?1.57:.61))return
     const count=large?511:24
     for(let j=0;j<count&&pt<max;j++){
       const [a,b,c,d]=seeds[j],dt=age-c*(large?.29:.081)
       if(dt<0)continue
       const A=a*tau+phase,rad=(.29+.94*b)*size*(large?.95:.48)
       const X=x+cos(A)*rad*.61,Z=z+sin(A)*rad*(large?1.63:.81)
       const speed=(entry?1.18:1)*sqrt(size)
       const up=(.81+3.34*d)*speed,old=dt/(.207*up+.038)
       if(old>1)continue
       const y=site.height(X,Z,t-dt)+dt*(up-4.905*dt)
       const reach=dt*(.51+1.67*(1-d))*speed
       coords.setXYZ(pt,X+cos(A)*reach+dt*(entry?.32:.97),y,Z+sin(A)*reach)
       const push=(.51+1.67*(1-d))*speed
       velocity.setXYZ(pt,cos(A)*push+(entry?.32:.97),up-9.81*dt,sin(A)*push)
       attr.setXY(pt++,speed*(.0036+.011*c),(.44+.51*d)*(1-ease(.53,1,old)))
     }
   }
   // Find the surface intersection on the deformed wing itself. Even a
   // quiet, near-surface stroke leaves a small wake at the exposed tip.
   const tip=new V(),root=new V(),wet=new V()
   function skim(mesh,age,h){
     const p=mesh.geometry.attributes.position
     mesh.updateMatrix()
     for(const b of [-1,1]){
       const edge=b<0?0:94
       tip.fromBufferAttribute(p,edge*33+8).applyMatrix4(mesh.matrix)
       let d=tip.y-site.height(tip.x,tip.z,t)
       if(d<-.078)continue
       const strength=ease(-.078,.138,d)
       for(let j=3;j<49;j+=3){
         root.fromBufferAttribute(p,(edge-b*j)*33+8).applyMatrix4(mesh.matrix)
         const gap=root.y-site.height(root.x,root.z,t)
         if(gap<0){
           wet.copy(tip).lerp(root,unit(d/Math.max(.0001,d-gap)))
           ripple(wet.x,wet.z,t,.217,.059,.66*strength,.58*b,1.28)
           for(let k=0;k<19&&pt<max;k++){
             const [a,c,g,f]=seeds[k+67]
             const fly=((t*3.9+c)%1+1)%1
             const x=wet.x+(a-.5)*.48-.26*fly,z=wet.z+(g-.5)*.19
             const y=site.height(x,z,t)+.049+(1-fly)*fly*(.26+.23*f)
             coords.setXYZ(pt,x,y,z)
             velocity.setXYZ(pt,-.26*3.9,(1-2*fly)*(.26+.23*f)*3.9,0)
             attr.setXY(pt++,.008+.006*f,.36*strength*sin(pi*fly))
           }
           break
         }
         tip.copy(root);d=gap
       }
     }
     if(abs(age)>h)return
     // A thin sheet spills off the trailing edges, separating into drops.
     for(let i=0;i<176&&pt<max;i++){
       const [a,c,g,f]=seeds[i]
       const row=Math.round(a*92)+1
       tip.fromBufferAttribute(p,row*33+16).applyMatrix4(mesh.matrix)
       const dt=((t*2.05+f)%1+1)%1
       const x=tip.x-(.18+c*.55)*dt,z=tip.z+.097*sin(i*2.4)
       const y=tip.y-dt*(.06+g*.5+dt*.76)
       if(y<-.38)continue
       coords.setXYZ(pt,x,y,z)
       velocity.setXYZ(pt,-(.18+c*.55)*2.05,-(.06+g*.5+dt*1.52)*2.05,0)
       attr.setXY(pt++,.005+.011*g,(.61+.33*c)*sin(pi*dt)*ease(h,h-.14,abs(age)))
     }
   }
   function begin(time,s){pt=idx=0;t=time;site=s}
   function end(){
     points.setDrawRange(0,pt);wash.setDrawRange(0,idx)
     dots.visible=pt>0;lace.visible=idx>0
     if(pt){coords.needsUpdate=true;attr.needsUpdate=true;velocity.needsUpdate=true}
     if(idx){surf.needsUpdate=true;color.needsUpdate=true}
   }
   return {dots,lace,ripple,splash,skim,begin,end}
 }

 const stage=new T.Group(),visitors=new T.Group(),rayPosition=vec(),turtlePosition=vec()
 stage.name='礁湖';visitors.name='掠浪'
 group.add(stage,visitors)
 let ray,turtle,school,nurseryFish,splash,bank,bankLite,offshore
 function prepare(){
   if(ray)return
   U.tile.value=texture()
   ray=mantaModel();turtle=turtleModel();school=wingedSchool()
   nurseryFish=nursery();splash=sprayModel()
   stage.add(ray.mesh,turtle.root,school.fish,school.fins,school.tails,
     ...nurseryFish.schools,splash.dots,splash.lace)
 }
 function rayAt(model,p,t,age,site){
   const mesh=model.mesh
   mesh.position.set(p.x,p.y,p.z)
   mesh.rotation.set(p.pitch,p.yaw,p.roll,'YXZ')
   mesh.scale.setScalar(.955+.044*cos(site.id*3.11))
   model.beat(t,age,site.id,p.pitch)
 }
 const frustum=new T.Frustum(),view=new T.Matrix4(),envelope=new T.Sphere(vec(),29)
 function update(t,cam,k=0){
   let near=null,range2=88**2,far=null
   const canCull=cam.projectionMatrix&&cam.matrixWorldInverse
   if(canCull)frustum.setFromProjectionMatrix(view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   for(const site of sites){
     const r=cam.position.distanceToSquared(site.origin)
     if(r>=266**2)continue
     envelope.center.copy(site.origin)
     if(canCull&&!frustum.intersectsSphere(envelope))continue
     if(r<range2){near=site;range2=r}
     if(r>=88**2&&r<266**2&&abs(ageOf('manta',site,t))<1.05)far=site
   }
   visitors.visible=!!far;stage.visible=!!near;group.visible=!!(near||far)
   if(!group.visible)return
   prepare()
   U.time.value=t;U.dark.value=k;U.waterView.value=cam.position.y<-.86?1:0
   if(scene.userData.skyCycle?.light?.lengthSq()>.1)U.sun.value.copy(scene.userData.skyCycle.light)
   if(far){
     if(!offshore){offshore=mantaModel();visitors.add(offshore.mesh)}
     visitors.position.copy(far.origin);visitors.rotation.y=far.angle
     const age=ageOf('manta',far,t)
     rayAt(offshore,rayPose(t,far,age),t,age,far)
   }
   if(!near)return
   stage.position.copy(near.origin);stage.rotation.y=near.angle
   const close=range2<51**2
   U.fadeBed.value=ease(35,50,sqrt(range2))
   if(close&&!bank){bank=coralGarden();stage.add(bank,bankLite)}
   if(bank){
     const filtered=Boolean(scene.userData.temporalFrame&&cam.position.y>-.86)
     bank.visible=close&&!filtered;bankLite.visible=close&&filtered
   }
   const a=ageOf('manta',near,t),b=ageOf('turtle',near,t)
   const p=rayPose(t,near,a),q=turtlePose(t,near,b)
   U.shadeRay.value.set(p.x,p.y,p.z,p.yaw)
   U.shadeTurtle.value.set(q.x,q.y,q.z,q.yaw)
   const c=cos(near.angle),s=sin(near.angle),sun=U.sun.value
   U.sunLocal.value.set(c*sun.x-s*sun.z,sun.y,s*sun.x+c*sun.z)
   U.bankX.value.set(c,0,-s);U.bankZ.value.set(s,0,c)
   rayAt(ray,p,t,a,near)
   turtle.root.position.set(q.x,q.y,q.z)
   rayPosition.copy(ray.mesh.position);turtlePosition.copy(turtle.root.position)
   turtle.root.rotation.set(q.pitch,q.yaw,q.roll,'YXZ')
   turtle.stroke(q)
   for(const mesh of nurseryFish.schools)mesh.visible=close
   if(close)nurseryFish.update(t,near.id)
   splash.begin(t,near)
   if(close)splash.skim(ray.mesh,a,p.h)
   if(a>-p.h-.18&&a<p.h+2.31){
     const entry=rayRoute(-p.h,near),fall=rayRoute(p.h,near)
     splash.splash(entry.x,entry.z,a+p.h+.066,1.17,.771,false)
     splash.splash(fall.x,fall.z,a-p.h+.092,1.55,1.43,true)
   }
   if(close&&abs(b)<2.74){
     const f=(1-ease(1.29,2.74,abs(b)))
     for(let j=0;j<2;j++){
       const u=((t*.83+j*.5)%1+1)%1,past=turtlePose(t-u,near,b-u)
       const breath=f*ease(0,.08,u)*(1-ease(.14,1,u))
       splash.ripple(past.nx,past.nz,u,.082+.586*u,.013+.012*u,.44*breath,j+2.14,1.18,-1)
     }
     const h=near.height(q.x,q.z,t)
     const meet=ease(-.057,.051,q.y+.385-h)
     if(meet>0)splash.ripple(q.x,q.z,t,.445,.022,.34*f*meet,1.51,1.23,-1)
   }
   school.update(t,near,ageOf('flyingfish',near,t),splash.splash,close)
   splash.end()
 }
 // The camera slides on a larger arc than either animal. It does not
 // inherit the pitch of a dive, flutter of fins or height of each wave.
 function track(shot,t,aspect=16/9){
   const {kind,index}=shot,site=sites[index]
   const age=ageOf(kind,site,t)
   let eye,aim,fov
   if(kind==='manta'){
     const p=rayRoute(age,site),a=p.r+.082*sin(2*p.r)
     const c=cos(a),s=sin(a),jump=exp(-age*age/2.18)
     const head=5.41+.38*sin(.183*t+.43)+1.01*jump,side=3.37+.63*sin(.227*t+index)-.80*jump
     const h=6.04+.38*cos(.222*t+index)+.35*jump
     aim=site.world(p.x+.17*c,-.568+2.118*exp(-((age+.088)**2)/.73),p.z-.13*s)
     eye=site.world(p.x+head*c+side*s,h,p.z-head*s+side*c)
     fov=39.25+3.59*jump
   }else if(kind==='turtle'){
     const p=turtlePose(t,site,age),c=cos(p.a),s=sin(p.a)
     const lift=1-ease(1,4.6,abs(age))
     const head=2.22+.39*cos(.31*t),side=1.39+.22*sin(.39*t)
     eye=site.world(p.x+head*c+side*s,2.83+.28*sin(.42*t)-.43*lift,p.z-head*s+side*c)
     aim=site.world(p.x+.266*c,-1.19+1.016*lift,p.z-.17*s)
     fov=39.35
   }else{
     const f=tau*age/period.flyingfish,pass=1-ease(3.23,5.25,abs(age))
     eye=site.world(1.88+1.47*sin(f),1.74+.115*cos(.75*t),-21.29-.25*cos(.34*t))
     aim=site.world(1.06*sin(f),.96*pass+.39*(1-pass),-16.78)
     fov=34.4
   }
   if(kind!=='flyingfish'&&aspect<.84){
     const fit=1+(kind==='manta'?.494:.426)*ease(.84,.445,aspect)
     eye.sub(aim).multiplyScalar(fit).add(aim)
     fov+=Math.min(8,Math.max(0,.462-aspect)*99)
   }
   return {kind,index,eye,aim,fov}
 }
 function observe(kind,t){
   if(!(kind in period))return
   const lead={manta:2.14,turtle:1.54,flyingfish:1.82}[kind]
   let index=0,score=Infinity
   for(const site of sites){
     const d=abs(ageOf(kind,site,t+lead))
     if(d<score){score=d;index=site.id}
   }
   return track({kind,index},t)
 }
 // Keep the impact times shared with the splash geometry. Four leading
 // fish carry the sound of a wave without stacking the whole shoal.
 const anchors=[]
 for(const site of sites){
   const h=.615+.038*sin(site.id*2.23)
   function impact(kind,at,name,gain,x,z){
     anchors.push({site,start:epoch(kind,site)+at,repeat:period[kind],name,gain,x,z})
   }
   const up=rayRoute(-h,site),down=rayRoute(h,site)
   impact('manta',-h-.066,'up',.95,up.x,up.z)
   impact('manta',h-.092,'down',1,down.x,down.z)
   for(const index of [1,16,32,lanes.length-2]){
     const l=lanes[index]
     impact('flyingfish',l.offset+l.begin,'up',.221,l.speed*l.begin,cross(l,l.begin))
     impact('flyingfish',l.offset+l.end,'down',.127,l.speed*l.end,cross(l,l.end))
   }
 }
 function sounds(prev,t,emit){
   if(!Number.isFinite(prev)||!Number.isFinite(t)||t<=prev)return
   for(const a of anchors){
     const {site,start,repeat,x,z}=a
     let i=Math.floor((prev-start)/repeat)
     for(let stamp=start+i*repeat;stamp<=t;stamp=start+(++i)*repeat){
       if(stamp>prev)emit(a.name,site.world(x,site.height(x,z,stamp),z),a.gain)
     }
   }
 }
 return {group,sites,update,observe,track,sounds,bed:bankDepth,floor,rayPosition,turtlePosition,
   get tidePools(){return keepers},get rayMesh(){return ray?.mesh},get turtleRoot(){return turtle?.root}}
}
