// Azure Heart. The fit-out is shared, the vestibules and ends vary by car.
function makeCoach(T,cars,{local,stamp,box,rod,disk,plaque,decal,ao,onTop,flush,unlit,emblem,ticket,map,number,sign,pitch,wallPieces,warning}){
  const room=new T.Group(),pi=Math.PI,H=pi/2,swings=[];
  const car=cars[1];
  const sun={value:new T.Vector3()},dusk={value:0},night={value:0};
  const sides=[-1,1],silk=0xd6bc91,cream=0xf1deba,teal=0x116068,lagoon=0x103d49,edge=0x0b2231,
    mahogany=0x623124,honey=0x9b5533,oak=0x80442b,claret=0x3b211c,gold=0xd99b51,brass=0x955724,
    oxblood=0x782b2e,linen=0xe9be87;
  let seed=4604;
  function random(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
  // A stationary, seamless material sample. R follows the cut through
  // growing timber, G holds the cross weave, B the nap and A the pores.
  // One linear texture can be sampled at different physical scales.
  function finishTile(){
    const size=512,rgba=new Uint8ClampedArray(size*size*4);
    const knots=Float32Array.from({length:65536},()=>random()-.5);
    function field(s,t,w,h){
      const x=s*w,y=t*h,i=Math.floor(x),j=Math.floor(y);
      let a=x-i,b=y-j;
      a*=a*(3-2*a);b*=b*(3-2*b);
      const l=i&(w-1),r=(i+1)&(w-1),u=(j&(h-1))*256,v=((j+1)&(h-1))*256;
      return ((1-a)*knots[l+u]+a*knots[r+u])*(1-b)+((1-a)*knots[l+v]+a*knots[r+v])*b
    }
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const k=(j*size+i)*4,s=i/size,t=j/size;
      const swirl=field(s,t,2,4),drift=field(s,t,4,8),nap=field(s,t,32,32);
      const cut=t+.052*swirl+.013*drift+.0037*field(s,t,8,32);
      const grain=field(s,cut,4,32),summer=field(s,cut,8,128),vein=field(s,cut,32,256);
      const ring=Math.sin(Math.PI*2*(cut*28+grain*.32+.13*summer));
      const nick=random()-.5,threads=((i&2)^(j&2))?1:-1;
      rgba[k]=131+52*grain+39*summer+45*vein+18*ring-25*Math.max(0,ring-.61)+19*nick;
      rgba[k+1]=127+threads*(((i&1)===0?27:4)+((j&1)===0?23:5))+65*nick+43*nap;
      rgba[k+2]=126+50*drift+85*nap+59*field(s,t,128,128)+35*nick;
      rgba[k+3]=132+154*nick+58*vein+36*field(s,t,256,128);
    }
    const tex=new T.DataTexture(new Uint8Array(rgba.buffer),size,size);
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;
    tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;
    tex.anisotropy=4;tex.needsUpdate=true;return tex
  }
  const grainMap=finishTile();
  seed=4604;

  const clock={value:0},passage={value:0},rain={value:0},sway={value:0};
  // These integers survive the bake into a single glazed batch. A colour
  // change on the teacups, jams or a journal pen cannot change its finish.
  const serving={SAUCER:1,CUP:2,DISH:3,TEA:4,COFFEE:5,BISCUIT:6,JAM:7,SUGAR:8,GILT:9};
  const plates=globalThis.stock||{};
  const finishes={
    cherry:{value:plates.wood||grainMap},cherryN:{value:plates.woodN||grainMap},
    fabric:{value:plates.wool||grainMap},fabricN:{value:plates.woolN||grainMap},
    brushed:{value:plates.brushed||grainMap},brushedN:{value:plates.brushedN||grainMap},
    fingerprint:{value:plates.smut||grainMap},
    photograph:{value:plates.wood&&plates.wool&&plates.brushed?1:0}
  };
  const fixtureZ=[-6,-4.49,-3,-1.5,0,1.5,3,4.49,6];
  function interior(kind,print=null,stationery=false){
    return new T.ShaderMaterial({
      vertexColors:true,defines:{SURFACE:kind,STATIONERY:stationery?1:0,...(kind===5?serving:{})},
      uniforms:{...finishes,rain,sun,dusk,clock,night,passage,sway,grainMap:{value:grainMap},thread:{value:print}},
      vertexShader:`
        varying vec3 pos,normalC,base,ray;
        #if SURFACE==7
          uniform float clock;
        #endif
        #if SURFACE==4||SURFACE==5||SURFACE==7
          varying vec2 stitch;
        #endif
        void main(){
          pos=position;normalC=normal;base=color;
          if(position.y<.15)pos+=vec3(.561,3.316,0.);
          #if SURFACE==4||SURFACE==5||SURFACE==7
            stitch=uv;
          #endif
          #if SURFACE==7
            // A negative U stores the index of a swinging strap. The
            // exterior batch follows the same pivot and pendulum phase.
            if(uv.x<-.5){
              float j=-1.-uv.x;
              float swing=.048*sin(clock*2.19+j*.39)+.023*cos(clock*3.39+j*.1)+.013*sin(clock*2.73+j*.23);
              vec2 pivot=vec2(sign(pos.x)*.561,3.316);
              mat2 turn=mat2(cos(swing),sin(swing),-sin(swing),cos(swing));
              pos.xy=pivot+turn*(pos.xy-pivot);
              normalC.xy=turn*normalC.xy;
            }
            vec4 view=modelViewMatrix*vec4(pos,1.);
          #else
            vec4 view=modelViewMatrix*vec4(position,1.);
          #endif
          ray=(-view.xyz)*mat3(modelViewMatrix);
          gl_Position=projectionMatrix*view;
        }`,
      fragmentShader:`
        varying vec3 pos,normalC,base,ray;
        uniform vec3 sun;
        uniform float dusk,clock,night,passage;
        uniform sampler2D grainMap,cherry,cherryN,fabric,fabricN,brushed,brushedN,fingerprint;
        uniform float rain,photograph;
        #if SURFACE==4||SURFACE==7
          varying vec2 stitch;
          uniform sampler2D thread;
        #elif SURFACE==5
          varying vec2 stitch;
          uniform float sway;
          vec3 specks(vec2 q){
            vec3 j=fract(q.xyx*vec3(.103,.127,.091));
            j+=dot(j,j.zyx+13.37);
            return fract((j.xxy+j.yzz)*j.zyx);
          }
          // Probe the bowl and shoulder of the teacup, or the pair of
          // shortbreads, along a ray in the plate's own reference frame.
          float blocked(vec2 p,mat2 align,vec3 light,bool cup,float soft){
            vec2 slope=align*light.xz/max(.12,light.y);
            vec2 pair=p+.009*slope,offset=vec2(.027,.004);
            float gap=cup?min(length(p+.032*slope)-.048,length(p+.078*slope)-.055):
              min(length(pair-offset),length(pair+offset))-.023;
            return (1.-smoothstep(-soft,soft,gap))*smoothstep(.04,.21,light.y);
          }
        #endif
        // The plate normals are in the artist's aligned material frame.
        // Recover that frame from the procedural metre UVs, preserving
        // orientation at a curved seat edge and the end grain of the trim.
        vec3 fibre(vec3 p,vec3 n,vec2 sheet,vec2 detail){
          vec3 dx=dFdx(p),dy=dFdy(p);
          vec2 a=dFdx(sheet),b=dFdy(sheet);
          vec3 u=cross(dy,n),v=cross(n,dx);
          vec3 t=u*a.x+v*b.x,s=u*a.y+v*b.y;
          float scale=inversesqrt(max(1.e-18,max(dot(t,t),dot(s,s))));
          return normalize(n+(t*detail.x+s*detail.y)*scale);
        }
        vec2 timberUV(vec3 p,vec3 n,float bay){
          float u=abs(p.x);
          bool flatTop=abs(n.y)>.558;
          bool table=p.y>1.925&&p.y<2.012&&u>.389&&u<1.38&&bay<.241;
          bool mullion=u>1.31&&p.y>2.21&&p.y<3.207;
          vec2 uv=flatTop?(table?p.xz:p.zx):vec2(abs(n.z)>.58?p.x:p.z,p.y);
          if(mullion)uv=uv.yx;
          // Offset the veneer once for each piece cut from a different flitch.
          float sampleID=floor((p.z+.75)/1.5)+12.*sign(p.x);
          if(flatTop&&p.y<1.36)sampleID=floor((p.x+1.5)*9.);
          if(u>1.29&&!mullion)sampleID=floor(p.y*9.)-5.;
          uv+=fract(sampleID*vec2(.398,-.763))*.81;
          return uv*vec2(.891,1.021);
        }
        vec2 clothUV(vec3 p,vec3 n){
          return (abs(n.y)>.585?p.xz:vec2(abs(n.x)>.74?p.z:p.x,p.y))*vec2(4.354,4.62);
        }
        float pane(vec2 uv){
          uv.y=abs(uv.y);float x=uv.y;
          float b=x<3.87 ? abs(mod(x+.75,1.5)-.75)-.625 :
                 x<5.68 ? abs(abs(x-4.77)-.382)-.245 : abs(x-6.62)-.708;
          float top=x<3.87?3.207:x<5.68?3.19:3.25;
          float cut=x<3.87?abs(uv.x-3.02)-.024:.5;
          float glass=(1.-smoothstep(-.038,.038,max(b,max(2.18-uv.x,uv.x-top))))*smoothstep(-.021,.025,cut);
          if(sun.x<0.&&passage>.001&&x>3.87&&x<5.68){
            float u=abs(x-4.77),offset=.805*passage;
            float open=1.-smoothstep(-.038,.038,max(u-min(.76,offset),max(1.29-uv.x,uv.x-3.256)));
            float moving=max(abs(u-.382-offset)-.246,max(2.23-uv.x,uv.x-3.17));
            glass=max(open,1.-smoothstep(-.038,.038,moving));
          }
          return glass;
        }
        float fall(float x){return 1./(1.+x*x);}
        // Interpolate irradiance between the two closest ceiling lights.
        // Their reflections stay fixed to the actual fittings.
        float dome(vec3 offset,vec3 n) {
          float h=max(0.,offset.y-.075);
          float radius=.46+1.15*offset.x*offset.x+1.93*offset.z*offset.z+.46*h*h;
          return (.32+.74*max(dot(normalize(offset),n),0.))/radius;
        }
        // Reflect the moving eye ray into the actual sash and lamp layout.
        // No cube camera or off-screen mirror is needed in any carriage.
        vec3 reflected(vec3 r,vec3 p,float blur){
          float run=(1.44-sign(r.x)*p.x)/max(.035,abs(r.x));
          vec2 hit=p.yz+run*r.yz;
          float z=abs(hit.y);
          float x=z<3.87?abs(mod(z+.75,1.5)-.75)-.625:
                  z<5.68?abs(abs(z-4.77)-.382)-.245:abs(z-6.62)-.708;
          float f=blur*(1.+min(run,2.));
          float edge=max(x,abs(hit.x-2.68)-.49);
          float windowLight=(1.-smoothstep(-f,f,edge))*smoothstep(.08,.3,abs(r.x));
          float top=smoothstep(2.21,3.15,hit.x);
          vec3 port=mix(vec3(.51,.71,.72),vec3(1.12,1.35,1.62),top);
          port=mix(port,vec3(.79,.435,.29)+top*vec3(.31,.32,.51),dusk);
          port=mix(port,mix(vec3(.049,.41,.49),vec3(.24,.34,.67),top),night);
          float reach=(3.30-p.y)/max(.06,r.y);
          vec2 high=p.xz+r.xz*reach;
          float lz=max(abs(high.y)-6.,abs(mod(high.y+.75,1.5)-.75));
          float spot=length(vec2(high.x,lz))-(.098+.41*blur);
          float lamp=(1.-smoothstep(-.07,blur*2.3+.052,spot))*smoothstep(.02,.24,r.y);
          float strip=fall((abs(high.x)-.85)/(blur+.02))*smoothstep(.0,.32,r.y);
          vec3 cabin=mix(vec3(.043,.019,.012),vec3(.26,.169,.111),smoothstep(-.4,.82,r.y));
          cabin*=.8+.2*smoothstep(.09,.7,abs(r.z));
          return cabin+port*windowLight+vec3(1.,.629,.289)*(2.36*lamp+.33*strip);
        }
        void main(){
          vec3 n=normalize(normalC),v=normalize(ray),p=pos;
          vec3 dye=base,spec=vec3(0.);
          float u=abs(p.x),z=abs(p.z);
          float end=1.-smoothstep(7.12,7.65,z);
          float aisle=1.-smoothstep(.19,.6,u);
          float floorAO=mix(.19,1.,smoothstep(1.24,1.83,p.y)+aisle*(1.-smoothstep(1.24,1.83,p.y)));
          float dz=abs(mod(z+.75,1.5)-.75);
          float bay=z<3.88?dz:abs(z-6.62);
          vec3 cleanN=n;
          vec2 varnishUV=timberUV(p,n,bay);
          vec2 yarn=clothUV(p,n);
          vec2 toolMarks=vec2(abs(n.z)>.64?p.x:p.z,abs(n.y)>.77?p.x:p.y)*vec2(2.84,3.98);
          #if SURFACE==1
            vec2 grit=texture2D(cherryN,varnishUV).rg-.502;
            n=fibre(p,n,varnishUV,grit*2.17*photograph);
          #elif SURFACE==2||SURFACE==6
            vec2 wool=texture2D(fabricN,yarn).rg-.502;
            n=fibre(p,n,yarn,wool*1.16*photograph);
          #elif SURFACE==3
            vec2 brush=texture2D(brushedN,toolMarks).rg-.502;
            n=fibre(p,n,toolMarks,brush*2.75*photograph);
          #elif SURFACE==5
            float tag=floor(stitch.x+.5);
            int finish=int(tag);
            vec2 q=(stitch-vec2(tag,0.))*4.;
            float radial=length(q);
            float pixel=max(.00004,.56*length(fwidth(p.xz)));
            vec2 dx=dFdx(p.xz),du=dFdx(q);
            vec2 turn=vec2(dot(dx,du),dx.x*du.y-dx.y*du.x);
            turn*=inversesqrt(max(1.e-24,dot(turn,turn)));
            mat2 align=mat2(turn,vec2(-turn.y,turn.x));
            vec3 pastry=p*6.04;
            vec3 weight=n*n;
            vec2 pores=texture2D(grainMap,pastry.xz).ab-.5;
            if(finish==BISCUIT){
              // Follow the round sides as well as the top. Projecting the
              // grain from a single face drags it into streaks at the edge.
              vec2 yz=texture2D(grainMap,pastry.yz).ab-.5;
              vec2 xy=texture2D(grainMap,pastry.xy).ab-.5;
              vec2 amount=vec2(.94,1.51);
              n=normalize(weight.x*fibre(p,n,pastry.yz,yz*amount)+
                weight.y*fibre(p,n,pastry.xz,pores*amount)+
                weight.z*fibre(p,n,pastry.xy,xy*amount));
              pores=weight.x*yz+weight.y*pores+weight.z*xy;
            }else if(finish==JAM)n=fibre(p,n,pastry.xz,pores*vec2(.074,.39));
          #endif
          float shade=floorAO*(.59+.41*end)*(.651+.349*(1.-smoothstep(1.14,1.48,u)));
          float underRail=smoothstep(.82,1.33,u)*(1.-smoothstep(.09,.41,abs(p.y-3.09)));
          shade*=1.-.46*underRail;
          float wallAO=smoothstep(1.13,1.39,u)*(1.-smoothstep(.03,.29,abs(p.y-2.135)));
          shade*=1.-.383*wallAO;
          float marble=smoothstep(1.76,2.033,p.y)*(1.-smoothstep(2.089,2.25,p.y));
          float ledge=smoothstep(1.04,1.35,u);
          shade*=1.-.217*marble*ledge;
          float fixture=clamp(p.z/1.5,-4.,4.);
          float lo=min(3.,floor(fixture)),hi=lo+1.;
          float blend=smoothstep(.232,.768,fixture-lo);
          vec3 a=vec3(-p.x,3.307-p.y,1.5*lo-p.z+.0001);
          vec3 b=a+vec3(0.,0.,1.5);
          if(abs(lo)==3.)a.z-=.01*sign(lo);
          if(abs(hi)==3.)b.z-=.01*sign(hi);
          vec3 toLamp=normalize(blend<.5?a:b);
          float ceiling=smoothstep(2.99,3.58,p.y);
          float down=mix(dome(a,n),dome(b,n),blend);
          float up=.48*ceiling*fall((u+.35*min(abs(a.z),abs(b.z)))*1.73);
          float spill=.104*max(night,dusk)*smoothstep(1.48,2.21,p.y)*(.53+.47*fall((u-.74)*1.32));
          vec3 tungsten=vec3(1.,.629,.341)*(.106+down*(.83-.43*ceiling)+up+spill);
          float water=cos(p.x*10.+clock*1.2+sin(14.*z+clock*.93))+sin(7.*p.z-clock*.73);
          vec3 sky=mix(vec3(.528,.654,.801),vec3(.421,.34,.372),dusk);
          sky=mix(sky,vec3(.041,.113,.246),night);
          sky*=1.-.16*rain;
          float openSky=.37+.46*smoothstep(1.55,2.76,p.y)+.236*n.y;
          openSky+=.22*max(-sign(p.x)*n.x,0.)+.14*max(0.,n.y)*smoothstep(.33,1.26,u);
          float column=1.-smoothstep(.23,.73,bay);
          vec3 windowDir=normalize(vec3(sign(p.x)*(1.59-u),2.81-p.y,.75-mod(p.z+.75,1.5)));
          openSky+=.46*max(0.,dot(windowDir,n))*(.22+.78*column)*smoothstep(1.27,2.29,p.y);
          vec3 light=sky*max(.12,openSky)*(1.-.35*ceiling);
          light+=tungsten*mix(.53,1.089,max(dusk,night));
          light+=vec3(.027,.091,.131)*(.56+.21*water)*(.31+.64*ceiling);
          light+=vec3(.091,.044,.022)*max(0.,-n.y+.29);
          float reach=(1.47-sign(sun.x)*p.x)/max(.025,abs(sun.x));
          vec2 crossing=p.yz+reach*sun.yz;
          float stripe=pane(crossing)*smoothstep(.07,.27,abs(sun.x));
          // The rack intercepts high sunlight and the folded curtains shade
          // the sides of each bay. Rain softens the shaft on a dark day.
          float beamBay=abs(mod(crossing.y+.75,1.5)-.75);
          float shadow=1.-smoothstep(.454,.64,beamBay);
          if(abs(crossing.y)>3.87)shadow=1.;
          stripe*=shadow*(1.-.87*rain)*mix(1.,.13,smoothstep(2.981,3.037,crossing.x));
          float incidence=max(0.,dot(n,sun));
          float stop=smoothstep(1.5,1.84,p.y);
          vec3 sunInk=mix(vec3(1.18,1.018,.832),vec3(1.88,.765,.262),dusk);
          sunInk=mix(sunInk,vec3(.111,.239,.49),night);
          light+=sunInk*stripe*(.076+1.352*incidence)*(.59+.41*stop)*(1.-underRail*.51);
          float rim=1.-clamp(dot(v,n),0.,1.);
          float fresnel=rim*rim*rim*rim;
          vec3 r=reflect(-v,n);
          #if SURFACE==0
            float fleck=texture2D(grainMap,vec2(p.x+p.z,p.y+p.z)*2.1).a;
            float enamel=texture2D(brushed,toolMarks*.571).g-.584;
            float salt=texture2D(fingerprint,toolMarks*vec2(.612,.209)).r-.137;
            dye*=.93+.12*fleck+(.612*enamel-.413*salt)*photograph;
            spec+=vec3(.72,.52,.29)*(.12*fresnel+.1*pow(max(0.,dot(r,toLamp)),21.));
            if(p.y<3.3)spec+=reflected(r,p,.21)*(.019+.088*fresnel);
          #elif SURFACE==1
            bool flatTop=abs(cleanN.y)>.558;
            bool table=p.y>1.925&&p.y<2.012&&u>.389&&u<1.38&&bay<.241;
            vec2 uv=varnishUV;
            vec4 tree=texture2D(grainMap,uv*vec2(.809,1.51));
            vec4 pores=texture2D(grainMap,uv*vec2(1.64,3.73)+.316);
            float grain=.43+tree.r*.98+(pores.r-.5)*.48+(pores.a-.5)*.156;
            vec3 veneer=texture2D(cherry,uv).rgb;
            float soil=texture2D(fingerprint,uv*vec2(1.82,.893)).r-.137;
            float fig=clamp(dot(veneer,vec3(.53,.395,.075))/.146,.356,1.94);
            float warm=clamp((veneer.r-veneer.g)*3.96+.698,.74,1.32);
            vec3 fibres=vec3(1.04*fig*warm,.879*fig+.094,.82*fig+.145);
            dye*=mix(vec3(grain,.949*grain+.03,.92*grain+.05),fibres,photograph*.872);
            if(table&&flatTop){
              float inset=min(.453-abs(u-.892),.194-bay);
              float border=1.-smoothstep(.004,.008,abs(inset+.009));
              dye*=1.-.57*border;
              shade*=.53+.47*(1.-smoothstep(1.24,1.387,u));
              shade*=1.-.106*fall((inset-.014)*117.);
            }
            float varnish=clamp(.75+.367*(pores.r-.5)+.177*(tree.b-.5)-1.27*soil,.25,1.);
            float rough=table?.028+.052*tree.b:.107+.063*tree.b;
            if(flatTop&&p.y<1.36){
              float edge=abs(mod(p.x+.088,.176)-.088);
              float stepWear=.983+.267*fall((u-.168)*11.);
              dye*=stepWear*(.738+.262*smoothstep(.002,.012,edge));
              varnish*=.76+.324*smoothstep(.18,.41,u);
              rough+=.13*abs(soil);
            }
            vec3 env=reflected(r,p,rough);
            spec+=env*(.054+.385*fresnel)*varnish*(p.y<1.4?.727:1.);
            spec+=vec3(.95,.715,.512)*(.066*pow(max(0.,dot(r,toLamp)),44.)+.51*stripe*pow(max(0.,dot(r,sun)),64.));
          #elif SURFACE==2
            vec2 cloth=yarn*.226;
            vec4 linen=texture2D(grainMap,cloth*2.34);
            vec4 pile=texture2D(grainMap,cloth*vec2(1.07,1.96));
            float weave=.98+.442*(linen.g-.5)+.54*(pile.b-.5)+.324*(pile.g-.5);
            vec3 cotton=texture2D(fabric,yarn).rgb;
            float floss=clamp(dot(cotton,vec3(.183,.571,.246))/.14,.28,1.91);
            float nap=texture2D(fingerprint,cloth*vec2(2.8,.92)).r-.137;
            weave*=mix(1.,(.216+.791*floss)*(1.-nap*1.09),photograph);
            dye*=weave;
            float rail=abs(.432-abs(u-.868));
            if(p.y>1.816&&p.y<2.23&&bay>.481&&bay<.697){
              float piping=fall(rail*303.);
              float needle=1.-smoothstep(.24,.5,abs(fract(p.y*101.)-.5));
              dye*=1.+.18*piping*(.35+.65*needle);
              float diag=abs(abs(u-.868)+.376*abs(p.y-1.978)-.46);
              dye*=1.-.078*fall(diag*110.);
            }
            if(p.y>1.806&&p.y<2.25&&u<1.34&&u>.391&&bay>.469&&bay<.68){
              vec2 tuft=vec2(mod(u-.868+.0775,.155)-.0775,p.y-1.956);
              float dim=length(tuft);
              float fold=length(vec2(abs(tuft.x)-abs(tuft.y)*.81,tuft.y*.24));
              float fan=fall(fold*84.)*fall(dim*11.);
              float seam=abs(.412-abs(u-.868));
              shade*=1.-.55*fall(dim*46.)-.135*fan-.13*fall(72.*seam);
              shade*=.71+.29*smoothstep(1.82,1.952,p.y);
              shade*=1.-.365*fall((p.y-2.105)*44.);
              dye*=1.+.16*fall(170.*seam)-.15*fall((seam-.011)*186.);
            }else if(p.y<1.8){
              shade*=.59+.41*smoothstep(.03,.215,.526-bay);
              shade*=.71+.29*smoothstep(.196,.355,bay);
            }
            spec+=vec3(.13,.373,.405)*(.143*rim*rim+.056*max(n.y,0.))*weave;
          #elif SURFACE==3
            vec4 metal=texture2D(grainMap,vec2(p.x+p.z,p.y+.31*p.z)*4.1);
            float oil=(texture2D(fingerprint,toolMarks*.52).r-.137)*photograph;
            float tool=(texture2D(brushed,toolMarks).g-.584)*photograph;
            float rough=metal.a*.061+.023+max(0.,oil)*.29;
            vec3 env=reflected(r,p,rough);
            dye*=(.17+.118*metal.r)*(1.+4.18*tool-.266*oil);
            float shine=pow(max(0.,dot(r,sun)),144.)*stripe+pow(max(0.,dot(r,toLamp)),95.);
            vec3 alloy=mix(vec3(.88,.592,.282),vec3(1.,.881,.628),rim*rim);
            spec+=alloy*(env*(.53+.36*fresnel)+shine*1.041)*(.81+.39*metal.a+tool*2.441-oil*.537);
          #elif SURFACE==4
            dye*=texture2D(thread,stitch).rgb;
            #if STATIONERY==1
              vec2 paperUV=abs(n.y)>.65?p.xz:vec2(p.x+p.z,p.y);
              float paper=texture2D(grainMap,paperUV*4.2).a;
              dye*=.87+.18*paper;
              light+=vec3(.095,.088,.075);
              if(p.y>3.3){light=mix(light,vec3(1.,.91,.71),.61);shade=mix(shade,1.,.52);}
              else if(p.y>2.24){light=mix(light,vec3(.8,.75,.62),.35);shade=mix(shade,1.,.32);}
              vec3 bright=max(light-.83,vec3(0.));
              light-=bright*bright/(.42+bright);
            #else
            if(p.y<3.) {

              vec4 hand=texture2D(grainMap,p.xy*2.2);
              float warp=texture2D(fabric,p.xy*4.16).g-.133;
              dye*=(.93+.41*(hand.g-.5)+.25*(hand.b-.5))*(1.+2.31*warp*photograph);
              float hem=abs(mod(p.x+.868+.2165,.433)-.2165);
              if(p.x>0.)hem=abs(mod(p.x-.868+.2165,.433)-.2165);
              float pleat=sin(118.*p.x+3.*p.y+sin(p.z*3.1));
              dye*=1.+.043*pleat+.035*sin(241.*p.x+11.*p.y);
              shade*=1.-.096*fall((hem-.024)*190.);
              light+=vec3(.075,.062,.044);
              vec3 bright=max(light-.7,vec3(0.));
              light-=bright*bright/(.47+bright);
            }else{
              light=mix(light,vec3(1.,.91,.71),.54);shade=mix(shade,1.,.57);
            }
            #endif
          #elif SURFACE==5
            if(finish==TEA||finish==COFFEE){
              // At rest the reflected sash settles. Oscillation is strongest
              // across the free surface, falling to zero at the wetted rim.
              vec2 wave=vec2(cos(102.*p.x+86.*p.z+clock*3.18),sin(111.*p.x-143.*p.z-clock*4.13));
              vec2 tilt=vec2(.012*sin(clock*2.39+p.z),.026*cos(clock*3.8+p.x))+.014*wave;
              tilt*=sway*(1.-smoothstep(.038,.05,radial));
              vec3 liquid=reflect(-v,normalize(n+vec3(tilt.x,0.,tilt.y)));
              float lip=smoothstep(.044,.05,radial);
              float brew=texture2D(grainMap,p.xz*1.87+.038*tilt).b;
              float lightWell=smoothstep(.015,.047,radial+.003*(brew-.5));
              dye*=mix(vec3(.71,.53,.48),vec3(1.19,1.02,.83),lightWell);
              float foam=finish==COFFEE?smoothstep(.040,.048,radial+.023*(brew-.5)):0.;
              dye=mix(dye,vec3(.414,.211,.079)*(.74+.54*brew),foam*.77);
              vec2 through=q+align*liquid.xz*(2.098-p.y)/max(.05,liquid.y);
              float clearRim=1.-smoothstep(.047,.053,length(through));
              vec3 port=mix(vec3(.21,.105,.051),reflected(liquid,p,.009),clearRim);
              float run=(1.44-sign(liquid.x)*p.x)/max(.08,abs(liquid.x));
              float sill=fall((p.y+run*liquid.y-2.219)*196.);
              port+=clearRim*sky*(2.71*sill);
              spec+=port*(.052+.36*fresnel)*(1.-.61*foam);
              shade*=1.-.21*smoothstep(.036,.052,length(q+align*windowDir.xz*.018));
              spec+=vec3(1.,.77,.45)*pow(max(dot(liquid,toLamp),0.),184.);
              spec+=vec3(.158,.063,.014)*lip*lightWell;
              // Broken clusters of tiny bubbles trapped against the china.
              // The dark contact ring and the catchlight disappear together
              // once the bubbles are smaller than the pixel footprint.
              vec2 cells=q*423.+tilt*1.14;
              vec3 sizes=specks(floor(cells)+vec2(73.,19.));
              vec2 bead=fract(cells)-.5-(sizes.xy-.5)*.34;
              float rad=.096+.211*sizes.z;
              float aa=clamp(pixel*354.,.035,.38);
              float gather=smoothstep(.041,.048,radial+.036*(brew-.53))*(1.-smoothstep(.0488,.05,radial));
              float clump=smoothstep(.42,.6,texture2D(grainMap,p.xz*.93).b);
              float show=smoothstep(sizes.y-.06,sizes.y+.06,gather*(.05+.66*clump+.61*foam));
              show*=smoothstep(0.,.21,gather)*(1.-smoothstep(.00056,.0017,pixel));
              float contours=(1.-smoothstep(.028,.07+aa,abs(length(bead)-rad)))*show;
              float dotLight=1.-smoothstep(.045,aa+.095,length(bead+vec2(.47,.49)*rad));
              dye*=1.-.6*contours;
              spec+=vec3(1.,.85,.63)*(.18*contours+.95*show*dotLight);
            }else if(finish==BISCUIT){
              // The inner edge catches warm bounce from the filling. The
              // contact ring under the crust remains matte, even at sunset.
              float baked=smoothstep(.016,.024,radial)+.52*(1.-smoothstep(.010,.013,radial));
              vec3 grain=pastry*.41;
              vec2 grit=weight.x*texture2D(grainMap,grain.yz).ba+weight.y*texture2D(grainMap,grain.xz).ba
                +weight.z*texture2D(grainMap,grain.xy).ba-.5;
              float flour=clamp(1.07+pores.x*.93+pores.y*1.23+grit.x*1.06+grit.y*.54,.34,1.79);
              vec3 pockets=pastry*63.+.11*grit.xyy;
              vec3 seeds=specks(floor(pockets.xy)+floor(pockets.z)*vec2(.51,1.92));
              vec3 spot=fract(pockets)-.5-(seeds-.5)*.57;
              float pit=length(spot*vec3(.88,1.14,1.))-.173;
              flour*=1.-.57*(1.-smoothstep(-.022,.032+pixel*361.,pit))*(1.-smoothstep(.00019,.00082,pixel));
              dye*=flour*mix(vec3(1.19,1.29,1.14),vec3(.84,.54,.36),baked);
              shade*=.24+.76*smoothstep(2.010,2.018,p.y);
              shade*=.56+.44*smoothstep(.009,.0117,radial);
              spec+=vec3(.04,.031,.017)*pow(max(0.,dot(r,windowDir)),8.);
            }else if(finish==SUGAR){
              spec+=reflected(r,p,.075)*.105;
              dye*=.94+pores.y;
            }else if(finish==JAM){
              float edge=smoothstep(.0066,.0108,radial);
              float pulp=texture2D(grainMap,p.xz*4.33).b-.5;
              dye*=vec3(1.13,1.03,.86)*(1.+1.13*pulp+.32*pores.x-.43*edge);
              float vein=texture2D(grainMap,p.xz*vec2(2.81,10.6)+pulp*.028).b;
              dye+=vec3(.096,.031,.008)*smoothstep(.574,.743,vein)*(1.-edge);
              spec+=sunInk*stripe*1.85*pow(max(0.,dot(r,sun)),147.);
              spec+=reflected(r,p,.031)*(.048+.42*fresnel);
              spec+=vec3(1.,.81,.51)*pow(max(0.,dot(r,toLamp)),107.);
              spec+=sky*.62*pow(max(0.,dot(r,windowDir)),81.);
              shade*=.53+.47*smoothstep(2.020,2.023,p.y);
            }else if(finish==GILT){
              float line=pow(max(0.,dot(r,toLamp)),91.)+stripe*pow(max(0.,dot(r,sun)),127.);
              float foil=texture2D(grainMap,vec2(q.x+q.y,p.y)*6.13).a-.5;
              dye*=.52+.103*foil;
              spec+=vec3(1.,.753,.398)*(reflected(r,p,.039)*(.58+.37*fresnel)+1.42*line);
            }else{
              spec+=reflected(r,p,.041)*(.067+.47*fresnel);
              spec+=vec3(1.,.81,.58)*pow(max(dot(r,toLamp),0.),136.);
              if((finish==DISH||finish==SAUCER)&&n.y>.04){
                bool cup=finish==SAUCER;
                float dry=blocked(q,align,sun,cup,.0015+pixel);
                float fill=blocked(q,align,windowDir,cup,cup?.028:.009);
                float bounce=blocked(q,align,toLamp,cup,cup?.011:.0046);
                light=max(.22*light,light-sunInk*stripe*incidence*dry*1.27
                  -.40*sky*fill-.52*tungsten*bounce);
                spec*=1.-.74*blocked(q,align,r,cup,.0054);
              }
              vec3 bright=max(light-.72,vec3(0.));
              light-=bright*bright/(.61+bright);
              dye*=.922+.12*texture2D(grainMap,vec2(p.x+p.z,p.y)*5.).b;
              if(finish==DISH){
                vec2 offset=vec2(.027,.004);
                float d=min(length(q-offset),length(q+offset));
                shade*=(.10+.90*smoothstep(.021,.029,d))*(.88+.12*smoothstep(.022,.043,d));
              }else if(finish==SAUCER){
                shade*=(.25+.75*smoothstep(.032,.041,radial))*(.83+.17*smoothstep(.033,.064,radial));
              }else if(finish==CUP){
                // The handle has two actual glaze joins. Along the bottom
                // of the bowl, the reflected saucer gives way to dark wood.
                float joint=min(length(vec3(q.x-.053,q.y,p.y-2.083)),length(vec3(q.x-.045,q.y,p.y-2.034)));
                shade*=(.64+.36*smoothstep(.0039,.014,joint))*(.27+.73*smoothstep(2.012,2.039,p.y));
                shade*=.78+.22*smoothstep(-.47,.72,dot(n,windowDir));
                vec2 lower=q+align*r.xz*max(0.,p.y-2.012)/max(-r.y,.04);
                vec3 tableTone=mix(vec3(.91,.77,.59),vec3(.28,.11,.043),smoothstep(.074,.09,length(lower)));
                spec+=tableTone*(.027+.14*fresnel)*smoothstep(.05,.64,-r.y);
                if(n.y<.25&&dot(n.xz,n.xz)>.41&&p.y>2.084&&radial<.0515)
                  shade*=.49+.51*smoothstep(2.084,2.097,p.y);
              }
            }
          #elif SURFACE==6
            bool rear=z>7.29&&u<1.296;
            bool napkin=p.y<2.024;
            vec2 cloth=vec2(rear?p.x:p.z,p.y);
            float weave=texture2D(grainMap,cloth*3.76).g;
            float yarnGlow=clamp(texture2D(fabric,cloth.yx*3.58).g/.133,.476,1.74);
            dye*=mix(1.,.561+.438*yarnGlow,photograph);
            float face=napkin?.85:rear?abs(n.z):abs(n.x);
            float hem=abs(p.y-2.29);
            dye*=1.-.11*fall(hem*172.);
            if(!napkin)dye*=.919+.081*fall((p.y-2.305)*76.);
            dye*=(.58+.69*weave)*(.49+.54*face);
            if(!napkin)light+=vec3(1.,.752,.43)*(.16+.189*face)*(1.-.81*night);
            shade*=1.-.33*fall((p.y-2.58)*18.);
          #elif SURFACE==7
            // One draw from outside, with the occupied room's sun apertures,
            // lamp and shadow model. Use the averaged colour of the fibres.
            vec3 cotton=texture2D(thread,stitch).rgb;
            bool curtain=base.g>.369&&p.y>2.25&&p.y<3.20&&u>1.268;
            if(stitch.x>0.){
              dye*=cotton*vec3(1.083,1.048,1.017);
              float hem=abs(mod(u-.8625+.2165,.433)-.2165);
              shade*=1.-.18*smoothstep(.153,.182,hem);
              light+=vec3(.075,.062,.044);
              vec3 bright=max(light-.7,vec3(0.));
              light-=bright*bright/(.47+bright);
            }else if(curtain){
              float face=abs(n.x);
              dye*=.49+.54*face;
              light+=vec3(1.,.752,.43)*(.16+.189*face)*(1.-.81*night);
              shade*=1.-.33*fall((p.y-2.58)*18.);
            }else if(base.g>base.r){
              if(p.y<1.80)shade*=.57+.43*smoothstep(.025,.221,.531-bay);
              else if(p.y<2.245&&bay>.48&&bay<.68&&u>.381&&u<1.34){
                vec2 button=vec2(mod(u-.868+.0775,.155)-.0775,p.y-1.956);
                shade*=1.-.49*fall(length(button)*43.)-.29*fall((p.y-2.102)*46.);
                shade*=.72+.28*smoothstep(1.82,1.962,p.y);
              }
              spec+=vec3(.13,.373,.405)*(.143*rim*rim+.056*max(n.y,0.));
            }else if(p.y>=2.249&&p.y<=2.338&&u<=.616&&u>=.374){
              dye*=.24;
              spec+=vec3(.93,.737,.516)*reflected(r,p,.072)*(.51+.33*fresnel);
            }else if(base.r>.075){
              bool table=p.y>1.925&&p.y<2.012&&u>.389&&u<1.38&&bay<.241;
              if(table)shade*=.53+.47*(1.-smoothstep(1.24,1.387,u));
              vec3 env=reflected(r,p,table?.069:.13);
              spec+=env*(.043+.31*fresnel)*(.65+.35*smoothstep(1.44,1.84,p.y));
              spec+=vec3(.95,.715,.512)*.066*pow(max(0.,dot(r,toLamp)),44.);
            }
          #endif
          gl_FragColor=vec4(max(vec3(0.),(dye*light+spec)*shade),1.);
          #if SURFACE==7
            if(stitch.y<0.)gl_FragColor.rgb=base;
          #endif

          #include <colorspace_fragment>
        }`
    })
  }
  const shell=interior(0),wood=interior(1),velvet=interior(2),metal=interior(3);
  const glaze=interior(5),drape=interior(6);
  const shapes=new Map();
  // Only the exposed patch of each backrest needs extra vertices. Its
  // boundary coincides with the bevel, and the button is sewn into a recess.
  function tuftBack(geo,w,h,d,r){
    const {position,normal}=geo.attributes;
    const p=Array.from(position.array),n=Array.from(normal.array),idx=[];
    for(let j=0;j<geo.index.count;j+=3){
      const a=geo.index.getX(j),b=geo.index.getX(j+1),c=geo.index.getX(j+2);
      if(Math.min(normal.getZ(a),normal.getZ(b),normal.getZ(c))<.999)idx.push(a,b,c)
    }
    const X=[-w/2+r],Y=[-h/2+r,-.112,-.091,-.073,-.055,-.031,.019,.077,h/2-r];
    for(let i=-2;i<=2;i++){
      if(i!==-2)X.push(.155*(i-.5));
      for(const off of [-.024,0,.024])X.push(.155*i+off)
    }

    X.push(w/2-r);
    const height=(x,y)=>{
      const px=x-.155*Math.round(x/.155),py=y+.073;
      const gather=Math.exp(-1350*(px*px+py*py));
      const crease=Math.exp(-5550*(Math.abs(px)-.83*Math.abs(py))**2-356*py*py);
      const swell=.0037*Math.exp(-110*py*py)*(1-.61*Math.cos(px*40.54));
      const edge=Math.min(1,Math.max(0,16*Math.min(w/2-r-Math.abs(x),h/2-r-Math.abs(y))));
      return d/2+edge*(swell-.0133*gather-.0025*crease)
    };
    for(let j=0;j<Y.length;j++)for(let i=0;i<X.length;i++){
      const k=p.length/3,x=X[i],y=Y[j],m=X.length;
      p.push(x,y,height(x,y));
      const dir=new T.Vector3(height(x-.003,y)-height(x+.003,y),height(x,y-.003)-height(x,y+.003),.006).normalize();
      n.push(dir.x,dir.y,dir.z);
      if(i&&j)idx.push(k-m-1,k-m,k,k-m-1,k,k-1)
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));geo.setIndex(idx)
  }
  function soft(x,y,z,w,h,d,r,col,m=velvet,rx=0,tuft=false){
    const key=[w,h,d,r,tuft].join('/');
    let geo=shapes.get(key);
    if(!geo){
      geo=new T.BoxGeometry(2,2,2,3,3,3);
      const {position:a,normal:b}=geo.attributes;
      const point=new T.Vector3(),n=new T.Vector3();
      for(let i=0;i<a.count;i++){
        point.fromBufferAttribute(a,i);
        n.set(...point.toArray().map(q=>Math.abs(q)>.9?Math.sign(q):0)).normalize();
        point.set(Math.sign(point.x)*(w/2-r),Math.sign(point.y)*(h/2-r),Math.sign(point.z)*(d/2-r)).addScaledVector(n,r);
        a.setXYZ(i,point.x,point.y,point.z);b.setXYZ(i,n.x,n.y,n.z)
      }
      if(tuft)tuftBack(geo,w,h,d,r);
      shapes.set(key,geo)
    }
    stamp(geo,new T.Matrix4().makeRotationX(rx).setPosition(x,y,z),col,m)
  }
  // The cloth is gathered through a narrow tie. It hangs from the sash
  // valance, leaving the opening and the forward luggage rack unobstructed.
  function curtain(u,d,narrow=1){
    const key='fold'+d;
    let cloth=shapes.get(key);
    if(!cloth){
      cloth=new T.BufferGeometry();
      const p=[],idx=[],levels=[[2.268,1],[2.284,.992],[2.436,.72],[2.545,.41],[2.582,.38],[2.621,.39],[2.755,.68],[2.94,.91],[3.161,1],[3.19,1]];
      const steps=16;
      for(let j=0;j<levels.length;j++)for(let i=0;i<=steps;i++){
        const [y,w]=levels[j],a=i/steps-.5;
        const wave=Math.cos(8*pi*a+.31*Math.cos(y*14.+a*2.9));
        const puff=.014*Math.sin((y-2.573)*6.1);
        const x=-d*(.002+.042*w)+a*(.036+.097*w);
        const z=.12+(.006+.013*w)*wave+puff+.01*Math.cos(a*5.8);
        p.push(x,y+(j<2?.011*wave:0),z);
        const k=p.length/3-1,m=steps+1;
        if(i&&j)idx.push(k-m-1,k-m,k,k-m-1,k,k-1)
      }
      cloth.setAttribute('position',new T.Float32BufferAttribute(p,3));
      cloth.setIndex(idx);cloth.computeVertexNormals();shapes.set(key,cloth)
    }
    stamp(cloth,new T.Matrix4().makeScale(narrow,1,1).setPosition(u,0,0),0xe9b879,drape);
    const x=u-.018*d*narrow;
    soft(x,2.582,.132,.092,.051,.05,.015,oxblood,velvet);
    for(const y of [2.567,2.597])box(x,y,.156,.076,.0035,.003,gold,metal);
    disk(x,2.582,.157,.013,.006,gold,metal,12);
    disk(x,2.582,.161,.008,.005,0x245963,glaze,10);
    box(u-.037*d*narrow,3.193,.106,.153*narrow,.023,.087,mahogany,wood)
  }

  // Oak floor and brass thresholds. The stained lower panels, sash frames
  // and doors line up with the very same exterior window apertures.
  box(0,1.25,0,2.985,.04,15.1,claret,wood);
  for(let i=-8;i<=8;i++)box(i*.176,1.27,0,.172,.016,15.1,[oak,0x945335,0x864a31,0x793f28][(i+8)%4],wood);
  for(const s of sides){
    for(let x of [.319,.347])box(s*x,1.279,0,.011,.004,15,brass,metal);
    for(const z of [-5.62,-3.88,3.88,5.62])box(s*.905,1.281,z,1.14,.005,.034,gold,metal);
    local(1.45*s,0,0,-s*H,()=>{
      const board=(x,y,z,w,h,d,col,m)=>{
        wallPieces(s,x-w/2,x+w/2,(a,b)=>box((a+b)/2,y,z,b-a,h,d,col,m))
      };
      board(0,1.72,0,15.04,.925,.094,mahogany,wood);
      for(let j=-16;j<=16;j++){
        let x=j*.454;
        board(x,1.703,.05,.441,.646,.014,oak,wood);
        board(x,1.683,.066,.396,.538,.018,mahogany,wood)
      }
      for(const [y,h,d,col,m] of [[1.33,.09,.074,claret,wood],[2.068,.083,.084,honey,wood],[2.116,.032,.081,brass,metal],[2.138,.049,.083,mahogany,wood],[2.16,.019,.081,honey,wood]]){
        board(0,y,d*.5,15.02,h,d,col,m)
      }
      board(0,3.38,0,15.04,.355,.126,cream,shell);
      board(0,3.24,.083,15.04,.081,.068,oak,wood);
      board(0,3.198,.079,15.04,.014,.055,brass,metal);
      for(const i of [-1,1]){
        box(i*7.39,2.71,0,.243,1.18,.139,oak,wood);
        box(i*5.71,2.71,0,.389,1.18,.139,oak,wood)
      }
      for(let j=-3;j<=3;j++){
        let x=Math.abs(j)===3?Math.sign(j)*6.62:j*1.5,w=Math.abs(j)===3?1.417:1.25;
        for(const d of sides){
          let u=x+d*(w*.5+.058);
          box(u,2.67,0,.127,1.046,.15,oak,wood);
          box(u-d*.056,2.67,.068,.025,1.046,.032,honey,wood);
          box(u-d*.069,2.67,.065,.018,1.046,.021,claret,wood);
          box(u-d*.056,3.109,.103,.039,.09,.014,gold,metal);
          curtain(u,d)

        }
        for(const [y,h,d,col,m] of [[2.188,.041,.068,claret,wood],[2.209,.016,.041,gold,metal],[3.015,.042,.066,mahogany,wood],[3.032,.012,.052,gold,metal],[3.175,.044,.061,claret,wood]]){
          box(x,y,y<2.3?.049:.057,w,h,d,col,m)
        }
        box(x,2.996,.116,.167,.028,.037,gold,metal);
        box(x,2.971,.126,.124,.037,.034,brass,metal);
        for(const d of sides)disk(x+d*.049,2.972,.149,.009,.008,gold,metal,8);
        // The shallow sill stops between facing backs. Its projecting lip
        // used to run through the window seat upholstery at either end.
        // Leather pull over a brushed brass socket. Seatback clearance
        // is preserved at both ends of the short sill.
        soft(x,2.172,.104,1.036,.025,.126,.008,0xc78d57,wood);
        soft(x,2.152,.164,1.036,.035,.027,.008,mahogany,wood);
        for(const k of sides){
          const a=x+k*.483;
          box(x+k*.509,2.152,.117,.018,.035,.073,mahogany,wood);
          box(a,2.181,.118,.023,.008,.091,brass,metal);
          box(a,2.162,.165,.023,.039,.011,brass,metal);
          rod([a,2.183,.148],[a,2.188,.148],.005,gold,metal,8);
          // A recessed finger grip and slotted fixings.
          const u=x+.231*k;
          box(u,2.202,.059,.094,.027,.016,brass,metal);
          for(let d of sides){
            const h=u+d*.036;
            disk(h,2.202,.07,.006,.009,gold,metal,8);
            box(h,2.202,.075,.006,.001,.001,claret,wood,0,.4);
            rod([u+d*.029,2.202,.071],[u+d*.029,2.202,.097],.005,brass,metal,8)
          }
          rod([u-.032,2.202,.095],[u+.032,2.202,.095],.006,gold,metal,10)
        }
        box(x,2.153,.18,.973,.004,.004,brass,metal);
        rod([x-.512,2.221,.042],[x+.512,2.221,.042],.006,edge,shell);
      }
      for(const i of sides){
        const x=i*4.77;
        // Centre weather strip seals the two far-side doors against sunlight.
        if(s>0)box(x,2.286,.133,.027,2.012,.03,edge,shell);
        for(const d of sides){
          if(s>0){
            const a=x+.382*d;
            box(a,1.74,.15,.757,.935,.065,0x285159,shell);
            box(a,1.732,.184,.595,.664,.014,lagoon,shell);
            box(a,1.725,.195,.537,.606,.019,teal,shell);
            for(const h of sides){
              box(a+.312*h,2.699,.15,.126,1.124,.07,lagoon,shell);
              box(a+.252*h,2.707,.186,.021,1.035,.021,gold,metal)
            }
            box(a,2.204,.15,.757,.082,.07,lagoon,shell);
            box(a,3.261,.15,.757,.126,.07,lagoon,shell);
            for(const y of [2.239,3.195])box(a,y,.188,.52,.021,.023,gold,metal);
            box(a-.28*d,1.869,.205,.076,.296,.026,edge,shell);
            rod([a-.28*d,1.75,.231],[a-.28*d,1.99,.231],.015,gold,metal);
            box(a-.28*d,2.091,.199,.107,.036,.011,0xf49e43,unlit);
            box(a,2.105,.199,.298,.074,.01,brass,metal);
            if(warning)decal(a,2.105,.209,.279,.058,warning);
            for(const k of sides){
              disk(a-.28*d,1.87+k*.109,.229,.024,.027,brass,metal,10);
              box(a+.29*k,1.336,.198,.009,.045,.016,gold,metal)
            }
            box(a,1.355,.195,.652,.108,.031,brass,metal);
            box(a,1.358,.212,.624,.084,.004,0xb0905a,metal);
            for(let j=-3;j<=3;j++)box(a+j*.071,1.372,.215,.028,.011,.002,edge,shell);
          }
          box(x+d*.865,2.302,.092,.176,2.05,.112,mahogany,wood);
          box(x+d*.84,2.302,.152,.032,2.05,.013,honey,wood);
          rod([x+d*.876,1.287,.275],[x+d*.876,3.299,.275],.024,gold,metal);
          for(const y of [1.32,2.129,2.746,3.272])rod([x+d*.876,y,.281],[x+d*.876,y,.128],.025,brass,metal)
        }
        // A shallow timber valance brings all three plates forward of the
        // arched ceiling and keeps the live boarding lamp visible below.
        box(x,3.304,.094,1.56,.092,.219,mahogany,wood);
        if(s<0){
          box(x,3.519,.024,1.563,.078,.156,cream,shell);
          box(x,3.296,.209,.765,.069,.022,edge,shell);
          box(x,3.296,.225,.687,.026,.014,gold,metal)
        }
        box(x,3.333,.272,1.55,.031,.142,oak,wood);
        box(x,3.378,.352,1.56,.131,.021,mahogany,wood);
        box(x,3.321,.365,1.54,.007,.006,gold,metal);
        box(x,1.296,.112,1.543,.031,.268,brass,metal);
        for(const a of [-.564,0,.564])box(x+a,3.381,.367,a?.318:.702,.113,.011,brass,metal);
        for(const a of [-.746,-.378,.378,.746])disk(x+a,3.381,.369,.009,.011,gold,metal,8);
        decal(x,3.381,.375,.686,.101,sign)
      }
    })
  }
  // Vaulted roof with bent ribs and individual frosted bowl lamps.
  box(0,3.557,0,2.176,.068,15.01,cream,shell);
  for(const s of sides){
    for(const [x,y,w,roll] of [[1.118,3.5,.27,.26],[1.325,3.415,.221,.58],[1.423,3.313,.131,1.24]]){
      box(s*x,y,0,w,.083,15.02,silk,shell,-s*roll)
    }
    for(const x of [.282,.318,.842,.912])box(x*s,3.521,0,.019,.018,15,brass,metal);
    box(s*.959,3.494,0,.072,.058,15,oak,wood)
  }
  for(const z of fixtureZ){
    box(0,3.495,z,2.211,.051,.056,oak,wood);
    for(let s of sides)box(s*1.243,3.418,z,.348,.057,.055,oak,wood,-s*.402);
    const lamp=(a,b,r,col,m)=>rod([0,a,z],[0,b,z],r,col,m,24);
    lamp(3.515,3.444,.221,mahogany,wood);
    lamp(3.447,3.427,.197,gold,metal);
    lamp(3.448,3.363,.143,brass,metal);
    lamp(3.38,3.345,.188,gold,metal);
    const glass=new T.SphereGeometry(1,20,10);
    stamp(glass,new T.Matrix4().makeScale(.168,.115,.168).setPosition(0,3.345,z),0xfffbdc,unlit);
    lamp(3.244,3.214,.053,brass,metal);
    lamp(3.218,3.205,.026,gold,metal)
  }
  // Facing banquettes. Each double back sits against a window mullion.
  const bays=[-6.62,-3,-1.5,0,1.5,3,6.62];
  const button=new T.SphereGeometry(1,8,4);
  const cap=new T.SphereGeometry(.016,8,6);
  for(const z of bays)for(const s of sides){
    for(const d of sides)local(s*.868,0,z-.636*d,d>0?0:pi,()=>{
      const wall=d*s;
      box(0,1.471,.19,.864,.356,.419,edge,shell);
      box(0,1.463,.195,.868,.284,.382,mahogany,wood);
      box(0,1.623,.195,1.009,.079,.499,claret,wood);
      box(0,1.595,.197,1.014,.015,.505,honey,wood);
      for(const k of sides){
        box(k*.458,1.523,.134,.059,.277,.373,mahogany,wood);
        box(k*.458,1.381,.134,.065,.046,.382,gold,metal)
      }
      soft(0,1.883,-.038,.98,.738,.092,.032,mahogany,wood,-.065);
      soft(0,1.988,.017,.954,.501,.123,.048,lagoon,velvet,-.116);
      soft(0,2.023,.044,.904,.422,.117,.043,teal,velvet,-.116,true);
      soft(0,1.709,.192,.955,.139,.48,.049,teal);
      soft(0,1.694,.196,.963,.016,.483,.007,0x52afa4);
      soft(0,2.23,-.036,.993,.069,.145,.022,honey,wood);
      for(let j=-2;j<=2;j++){
        stamp(button,new T.Matrix4().makeScale(.014,.014,.0084).setPosition(j*.155,1.956,.098),0x155566,velvet)
      }
      const x=-wall*.504;
      box(x,1.871,.025,.042,.631,.092,oak,wood,0,-.1);
      box(x+wall*.006,2.191,-.011,.061,.03,.106,brass,metal);
      box(x,1.762,.31,.04,.301,.073,honey,wood);
      // Finish the armrest 13 mm before the lip of the dining table.
      soft(x,1.923,.152,.077,.076,.466,.023,honey,wood);
      box(x,1.902,.151,.08,.016,.43,brass,metal);
      for(const j of sides){
        const px=x+j*.095+wall*.131;
        rod([px,2.249,-.06],[px,2.324,-.06],.016,gold,metal);
        stamp(cap,new T.Matrix4().makeTranslation(px,2.324,-.06),gold,metal)
      }
      rod([x-.095+wall*.131,2.324,-.06],[x+.095+wall*.131,2.324,-.06],.016,gold,metal);
      ao(0,1.282,.156,1.389,.957)
    });
    // Full-width dining tables, aligned with the .993 m bench top rails.
    // The inner edge sits outside the armrests to keep the aisle clear.
    soft(s*.892,1.984,z,.993,.04,.476,.018,honey,wood);
    soft(s*.892,1.962,z,.985,.016,.469,.007,brass,metal);
    soft(s*.892,1.944,z,.975,.029,.459,.012,mahogany,wood);
    for(const d of sides){
      box(s*.892,2.0041,z+d*.198,.9107,.0008,.0033,gold,metal);
      box(s*.892+d*.457,2.0041,z,.0033,.0008,.399,gold,metal);
      rod([s*1.349,1.704,z+d*.12],[s*.96,1.943,z+d*.12],.019,brass,metal)
    }
    rod([s*.631,1.289,z],[s*.631,1.935,z],.034,brass,metal);
    rod([s*.631,1.278,z],[s*.631,1.298,z],.097,gold,metal);
    box(s*.631,1.906,z,.08,.056,.324,brass,metal)
  }
  // Hand-illustrated souvenir posters of the route, painted into one atlas.
  const sheet=document.createElement('canvas');sheet.width=2048;sheet.height=1024;
  const c=sheet.getContext('2d');
  function poster(id){
    const night=id===1,ink=night?'#172d5a':'#0e4755',sun=night?'#f5d6a2':'#fff2bf';
    const block=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    const circle=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*pi);c.fill()};
    function text(str,x,y,size,col,font='serif'){
      c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';
      c.font='bold '+size+'px "SimSun","Yu Mincho",'+font;c.fillText(str,x,y)
    }
    c.save();c.translate(640*id,0);
    block(0,0,640,1024,'#fae8bc');
    const sky=c.createLinearGradient(0,26,0,680);
    sky.addColorStop(0,night?'#344471':'#ed6040');sky.addColorStop(1,night?'#c29097':'#fed482');
    block(22,22,596,685,sky);
    circle(430,395,132,sun);
    for(let i=0;i<64;i++)block(36+560*random(),200+290*random(),random()*6,4,sun);
    for(let i=0;i<3;i++){
      const x=118+i*47,y=294+i*48;
      c.strokeStyle=ink;c.lineWidth=6;c.beginPath();c.moveTo(x-29,y-12);c.quadraticCurveTo(x,y-13,x+3,y+6);c.quadraticCurveTo(x+33,y-16,x+54,y-6);c.stroke()
    }
    for(let i=0;i<37;i++){
      const x=36+552*random(),h=25+83*random();
      block(x,560-h,18,h,ink);
      block(x+5,560-h-16,3,27,ink)
    }
    if(night){
      c.strokeStyle=sun;c.lineWidth=6;c.beginPath();c.ellipse(289,352,245,61,-.43,0,pi*2);c.stroke();
      block(160,354,19,216,ink); block(167,233,6,230,ink);
      for(let r of [22,38,56,75])block(170-r,344+r*.8,2*r,7,ink)
    }else{
      block(230,367,24,208,ink);
      for(let j=0;j<58;j++){
        const a=2*pi*random(),r=random();
        circle(244+141*Math.cos(a)*r,409+55*Math.sin(a)*r,4+34*random(),ink)
      }
    }
    block(22,552,596,242,ink);
    for(let i=0;i<64;i++)block(38+497*random(),562+210*random(),11+67*random(),3,random()>.44?'#46949b':sun);
    c.fillStyle=sun;c.beginPath();c.moveTo(368,673);c.lineTo(372,579);c.lineTo(309,676);c.fill();
    c.beginPath();c.moveTo(378,675);c.lineTo(378,605);c.lineTo(421,675);c.fill();
    block(309,682,108,8,sun);
    text(night?'星 环 观 测 站':'源 之 大 树',320,133,night?76:94,sun);
    text('海 上 急 行',320,878,79,ink);
    text('AZURE HEART     /     4604',320,967,34,ink);
    c.restore();
    return [640*id+1,1,638,1022]
  }
  const posters=[poster(0),poster(1)];
  const labels=['01   客 室','02   客 室','03   客 室','04   客 室','驾 驶 室','观 景 窗'];
  for(let i=0;i<labels.length;i++){
    c.fillStyle=i===4?'#163d6b':'#194850';c.fillRect(1280,i*166,768,166);
    c.fillStyle='#fff4cf';c.font='bold 121px "SimSun","Microsoft YaHei",serif';
    c.textAlign='center';c.textBaseline='middle';c.fillText(labels[i],1664,i*166+84)
  }
  const art=new T.CanvasTexture(sheet);art.colorSpace=T.SRGBColorSpace;art.anisotropy=4;
  const posterMat=interior(4,art,true);
  const label=(y,z,id)=>plaque(0,y,z,.547,.142,0,cream,posterMat,[1282,166*id+1,764,163]);
  // Magazine pockets on only the outward-facing vestibule seats. The
  // bottom and side gussets bridge the angle of the recessed backboard.
  for(const s of sides)for(const end of sides)for(const inner of [true,false]){
    const toward=inner?end:-end;
    local(s*.753,0,end*(inner?3.636:5.984),toward>0?0:pi,()=>{
      const hide=inner?0x51271d:0x213842;
      box(0,1.866,.105,.489,.035,.074,claret,wood);
      for(const d of sides){
        box(d*.23,1.966,.112,.025,.201,.073,hide,shell);
        box(d*.23,2.05,.115,.026,.008,.075,brass,metal)
      }
      const id=s===toward?0:1,x=id?-.042:.046;
      box(x,2.029,.115,.19,.291,.012,cream,shell);
      plaque(x,2.03,.1215,.186,.288,0,cream,posterMat,posters[id]);
      box(x+(id?.149:-.149),2.008,.111,.092,.249,.008,linen,shell);
      for(let j=0;j<4;j++)box(x+(id?.149:-.149),2.091-j*.013,.116,.072-j*.005,.003,.002,mahogany,wood);
      soft(0,1.965,.147,.494,.201,.025,.009,hide,shell);
      soft(0,2.055,.15,.505,.027,.028,.011,0x874a29,shell);
      for(const y of [2.062,1.881])box(0,y,.162,.456,.002,.006,brass,metal);
      for(const d of sides)for(const y of [1.894,2.051])disk(d*.226,y,.163,.008,.006,gold,metal,8)
    })
  }
  // Build a half-gangway. The opposite half belongs to the adjacent car.
  // Their recessed rubber liners overlap by 70 mm to accommodate the bend.
  function gangway(){
    box(0,3.412,-.015,2.936,.292,.056,mahogany,wood);
    for(const d of sides){
      box(d*.967,2.277,-.015,1.008,2.089,.056,mahogany,wood);
      for(let j=0;j<6;j++)box(d*(.586+j*.154),2.39,.021,.143,2.226,.036,oak,wood);
      box(d*.514,2.274,.037,.063,2.065,.058,claret,wood);
      box(d*.479,2.274,.054,.012,2.065,.033,gold,metal);
      box(d*1.334,2.862,.078,.086,1.12,.113,honey,wood);
      // Leave the wall behind the end bench flush. The route map is in
      // the cab and the framed artwork clears the oak handrail below.
      const x=d*.934;
      box(x,2.765,.069,.608,.944,.046,claret,wood);
      box(x,2.765,.098,.584,.922,.018,gold,metal);
      plaque(x,2.765,.11,.554,.89,0,cream,posterMat,posters[d>0?1:0])
    }
    box(0,3.299,.071,1.058,.059,.092,claret,wood);
    box(0,3.419,.077,.566,.176,.043,gold,metal);
    box(0,1.259,-.32,1.159,.053,.703,edge,shell);
    box(0,1.287,-.315,1.041,.013,.682,0x334d55,shell);
    box(0,1.296,.022,1.031,.016,.083,gold,metal);
    box(0,3.306,-.32,1.14,.124,.696,0x263e47,shell);
    for(const d of sides){
      box(.575*d,2.27,-.318,.141,2.047,.697,0x203640,shell);
      rod([.45*d,2.083,-.002],[.45*d,2.083,-.652],.016,gold,metal);
      for(let j=0;j<5;j++){
        const a=-j*.118-.068;
        box(.502*d,2.258,a,.051,1.963,.056,0x385362,shell);
        box(.444*d,1.294,a,.063,.004,.046,brass,metal)
      }
      for(let j=0;j<3;j++)rod([.447*d,2.083,-.089-j*.215],[.558*d,2.083,-.089-j*.215],.016,brass,metal)
    }
    for(let j=0;j<5;j++){
      box(0,3.249,-.068-j*.118,1.008,.045,.052,0x385362,shell);
      box(0,1.296,-.069-j*.118,.809,.005,.023,0x61767a,shell)
    }
    box(0,3.224,-.312,.622,.035,.078,gold,metal);
    box(0,3.203,-.312,.566,.013,.061,0xffedb8,unlit);
    box(0,3.23,-.054,1.019,.043,.055,brass,metal)
  }
  // Canted brass rack supports, leather luggage and individual buckles.
  const luggage=[];
  for(const s of sides){
    for(const z of [-3.794,3.794])box(1.405*s,2.646,z,.084,1.226,.106,mahogany,wood);
    for(const [z,l] of [[0,7.53],[-6.589,1.588],[6.589,1.588]]){
      for(let j=0;j<8;j++){
        const x=s*(.894+j*.058);
        rod([x,3.023,z-l*.5],[x,3.023,z+l*.5],j===0?.022:.009,j===0?gold:brass,metal);
      }
      box(s*.904,3.04,z,.037,.078,l,mahogany,wood);
      rod([s*.897,3.088,z-l*.5],[s*.897,3.088,z+l*.5],.013,gold,metal);
      for(let i=0;i<Math.round(l/.14);i++){
        const a=z-l/2+.04+i*.14;
        rod([.891*s,3.011,a],[1.327*s,3.011,a],.005,brass,metal,5)
      }
    }
    for(const z of [-7.301,-5.813,-3.709,-2.25,-.75,.75,2.25,3.709,5.813,7.301]){
      box(s*1.125,3.002,z,.562,.043,.043,gold,metal);
      rod([s*.856,2.989,z],[s*.968,3.492,z],.016,brass,metal);
      box(s*.911,3.001,z,.04,.093,.084,brass,metal)
    }
    for(const z of [-6.45,-3.137,-1.586,.116,1.614,3.142,6.45]){
      if(random()<.37)continue;
      const x=1.119*s,b=3.158,a=random(),col=a<.38?0xae4422:a<.73?0x1c5a58:0x673127;
      luggage.push([x,b,z,col]);
      soft(x,b,z,.326,.235,.629,.036,col,wood);
      box(x,b+.016,z,.331,.014,.631,brass,metal);
      for(const k of sides){
        soft(x,b,z+k*.191,.339,.239,.045,.017,0x603025,wood);
        box(x-.166*s,b+.026,z+k*.191,.017,.058,.071,gold,metal);
        box(x-.177*s,b+.026,z+k*.191,.013,.036,.046,claret,wood);
        box(x-.191*s,b+.019,z+k*.191,.011,.011,.058,gold,metal);
        box(x-.181*s,b-.06,z+k*.066,.043,.017,.024,brass,metal)
      }
      rod([x-.199*s,b-.057,z-.072],[x-.199*s,b-.057,z+.072],.013,gold,metal);
      local(x-.165*s,b+.06,z,-s*H,()=>decal(0,0,.003,.096,.056,ticket))
    }
    rod([s*.561,3.316,-7.26],[s*.561,3.316,7.26],.017,brass,metal);
    for(let i=-3;i<=3;i++){
      const z=i*2.26;
      rod([s*.561,3.313,z],[s*.561,3.514,z],.013,gold,metal);
      rod([s*.561,3.483,z],[s*.561,3.518,z],.038,brass,metal);
      rod([s*.561,3.316,z-.029],[s*.561,3.316,z+.029],.025,gold,metal)
    }
  }
  flush(room);
  // Tableware is arranged separately in each carriage. The foot, biscuit
  // ring and meniscus share the same datum as the polished tabletop.
  const top=2.004;
  const teaSteam=new T.ShaderMaterial({
    uniforms:{clock,sway,night,grainMap:{value:grainMap}},transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`
      attribute float phase;
      varying vec3 v;
      void main(){
        v=vec3(uv,phase);
        vec4 eye=modelViewMatrix*vec4(0.,position.y,0.,1.);
        eye.x+=position.x;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec3 v;
      uniform float clock,sway,night;
      uniform sampler2D grainMap;
      void main(){
        float h=v.y,t=clock*2.61+v.z;
        float q=h*10.8-t;
        float x=v.x-.5+(.013+.094*h)*sin(q)+.049*cos(q*.73+.43)+sway*.079*h*sin(t*.76-h*2.7);
        float w=texture2D(grainMap,vec2(x*.18,h*.24-t*.021)).b-.48;
        float strand=(x+.19*w)/(.068+.13*h);
        float twist=(x-.073-.091*sin(q+.8)+.093*w)/(.032+.053*h);
        float wisps=.69+.15*sin(h*29.-t*1.55+x*7.)+.14*sin(q-18.*x)+.81*w;
        float vapor=(.117*exp(-strand*strand)+.079*exp(-twist*twist))*max(wisps,0.);
        vapor*=smoothstep(0.,.13,h)*(1.-smoothstep(.26,1.,h));
        gl_FragColor=vec4(mix(vec3(.91,.95,1.),vec3(.69,.58,.46),night),vapor);
      }`
  });
  const crockery=interior(5),cuts=[];
  function setPiece(g,mat,col,finish=0){
    stamp(g,mat,col,crockery);
    cuts.push([g.attributes.position,finish])
  }
  // stamp bakes transforms, appending vertices in source order. Preserve
  // the local XZ before each plate is turned. A quarter scale keeps even
  // the unit sphere used for sugar inside its own integer finish interval.
  function markSettings(target){
    const {uv}=target.children.find(o=>o.material===crockery).geometry.attributes;
    let i=0;
    for(const [p,id] of cuts)for(let j=0;j<p.count;j++,i++)
      uv.setXY(i,id+p.getX(j)*.25,p.getZ(j)*.25);
    cuts.length=0
  }
  // A hand-pressed rim and a softer gel surface. Preserve the flat base,
  // the shared axis at the centre and the wrap seam in the smooth normals.
  function shapeCrust(g,rows,steps,d,jelly){
    const {position:p,normal:n}=g.attributes;
    for(let i=0;i<p.count;i++){
      const a=Math.floor(i/rows)*2*pi/steps,x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const r=Math.hypot(x,z),u=Math.min(1,r/.008),v=Math.min(1,Math.max(0,(y-.006)/.006));
      const fold=Math.sin(3*a+d)+.63*Math.cos(7*a+3*d)+.37*Math.sin(13*a-2*d+263*y);
      const s=1.+(jelly?.028:.021)*fold;
      const h=(jelly?.00023*u*u:.00053)*u*v*(Math.sin(4*a+d+r*478)+.45*Math.cos(11*a+2*d));
      p.setXYZ(i,x*s,y+h,z*s)
    }
    g.computeVertexNormals();
    const seam=new T.Vector3(),other=new T.Vector3();
    for(let j=0;j<rows;j++){
      const last=steps*rows+j;
      if(p.getZ(j)===0){
        for(let i=j;i<p.count;i+=rows)n.setXYZ(i,0,j?1:-1,0);
      }else{
        seam.fromBufferAttribute(n,j).add(other.fromBufferAttribute(n,last)).normalize();
        for(let i of [j,last])n.setXYZ(i,seam.x,seam.y,seam.z)
      }
    }
  }
  function lathe(path,col,finish,segments=56,variant=0){
    const key=segments+'-'+variant+'-'+path.join(':');
    let geo=shapes.get(key);
    if(!geo){
      geo=new T.LatheGeometry(path.map(([r,y])=>new T.Vector2(.001*r,.001*y)),segments);
      if(variant)shapeCrust(geo,path.length,segments,variant,finish===serving.JAM);
      shapes.set(key,geo)
    }
    setPiece(geo,new T.Matrix4(),col,finish);
    // Return the exact rim vertices for the scatter of sugar crystals.
    return geo.attributes.position
  }
  // Record just the silhouette and position of each setting for the
  // exterior view. This keeps every cup on its own table through a cut.
  const service=cars.map(()=>[]);
  let tray;
  function tea(target,x,z,angle,col,coffee=false){
    tray.push(['cup',x,z,angle,col]);
    const porcelain=0xffecd2;
    ao(x-.024*Math.sign(x),top+.00057,z+.008,.267,.219);
    local(x,top,z,angle,()=>{
      ao(0,.00075,0,.278,.278);
      ao(0,.00088,0,.197,.197);
      lathe([[0,.8],[38,0],[44,.2],[46,2],[66,5],[80,10],[82,13],[80,15],[77,15],[58,10],[40,8],[0,8]],porcelain,serving.SAUCER);
      lathe([[81.92,13],[81.07,14.2],[80.4,14.8]],gold,serving.GILT);
      lathe([[69,13.2],[68,12.95],[66,12.4],[65,12.14]],col,serving.SAUCER);
      lathe([[0,8.4],[29,8],[32.4,8],[32.8,8.6],[32.8,10.9],[31.8,11.8],[32.3,13.1],[37,17],[43,25],[48,38],[52,57],[54,81],[55,88],[55.5,91],[55,93],[53.3,94],[51,92],[50,83],[48,62],[0,61]],porcelain,serving.CUP);
      lathe([[54.9,87],[55.55,90.4],[55.46,91.6]],gold,serving.GILT);
      lathe([[48,37.7],[49.22,43.3],[50.41,48.4],[51.4,53.8]],col,serving.CUP);
      lathe([[51.67,54.7],[52.05,56.2]],gold,serving.GILT);
      lathe([[42,23.4],[43.52,25.67]],gold,serving.GILT);
      lathe([[50.2,82],[49.5,81],[48.1,80.38],[45,80.03],[42,80],[0,80]],coffee?0x4d2113:0x863a16,coffee?serving.COFFEE:serving.TEA);
      const handle=new T.CatmullRomCurve3([[.05,.078,0],[.069,.082,0],[.083,.075,0],[.084,.060,0],[.075,.044,0],[.058,.033,0],[.044,.029,0]].map(q=>new T.Vector3(...q)));
      setPiece(new T.TubeGeometry(handle,28,.0051,18,false),new T.Matrix4(),porcelain,serving.CUP);
    });
    const plume=new T.PlaneGeometry(.123,.157);
    plume.setAttribute('phase',new T.BufferAttribute(new Float32Array(4).fill(x*6.1+z*3.77),1));
    const steam=new T.Mesh(plume,teaSteam);
    steam.position.set(x,top+.080+.157/2,z);target.add(steam)
  }

  // Two jam thumbprints on a shallow, rimmed china side plate.
  function shortbread(x,z,angle){
    tray.push(['plate',x,z,angle]);
    ao(x-.016*Math.sign(x),top+.00057,z+.004,.216,.19);
    local(x,top,z,angle,()=>{
      ao(0,.00078,0,.231,.231);ao(0,.0009,0,.165,.165);
      lathe([[0,.4],[41,0],[45,1],[62,5],[71,11],[69,13],[66,12],[57,6],[0,6]],0xffefd8,serving.DISH);
      lathe([[70.96,11.11],[70,12.25],[69,13.24]],gold,serving.GILT);
      lathe([[63,10.23],[61,8.84]],teal,serving.DISH);
      for(let [u,v,r] of [[4,35,.92],[7,34,.55],[6,37,.49],[13,29,1.18],[-4,-34,.87],[-3,-36,.54],[-42,24,.62]]){
        const crumb=new T.Matrix4().makeScale(.0012*r,.00062*r,.00082*r);
        setPiece(button,crumb.setPosition(.001*u,.00616,.001*v),0xcd8347,serving.SUGAR)
      }
      for(const d of sides)local(.027*d,0,.004*d,0,()=>{
        const rim=[[0,6],[20.8,6],[22.4,6.73],[24,9.9],[23.8,14],[21.8,16.4],[18.4,18.4],[15.1,19.18],[12.3,18.9],[10.7,18.2],[9.1,15.8],[8.7,14.3],[0,14.3]];
        const crust=lathe(rim,0xd98442,serving.BISCUIT,42,d);
        lathe([[9.64,15],[10.7,16.5],[10.1,17.43],[9.3,18.52],[7.8,19.34],[4.8,19.78],[2.6,19.93],[0,20]],d<0?0x9e2920:0xcd5e16,serving.JAM,36,d);
        // Scatter coarse sugar on vertices of the actual baked surface.
        for(let j=0;j<14;j++){
          const span=(j*13+3*d+42)%42,slot=6+(j*j+span+2*d+3)%3;
          const at=span*rim.length+slot,r=.00072+.00049*Math.cos(j*8.7+d);
          if(r<.00033)continue;
          setPiece(button,new T.Matrix4().makeScale(r,.77*r,1.23*r).setPosition(crust.getX(at),crust.getY(at)-.09*r,crust.getZ(at)),j%3?0xffdb95:0xc77a32,serving.SUGAR)
        }
      })
    })
  }
  // A pressed tea spoon and a folded linen napkin on the breakfast table.
  // Dimensions are in metres. Only this service setting is laid for tea.
  function teaspoon(x,z,angle){
    local(x,top,z,angle,()=>{
      ao(.004,.00066,-.016,.113,.214);
      soft(0,.00179,0,.067,.0035,.166,.0017,0xeacdae,drape);
      box(-.014,.00394,.0001,.032,.0012,.165,0xffeac5,drape);
      for(let k of sides)box(0,.00451,.075*k,.064,.00068,.00183,teal,drape);
      const vessel=new T.LatheGeometry([[0,.00396],[.004,.00441],[.009,.00627],[.014,.01037],
        [.0157,.0126],[.0152,.01386],[.0136,.01124],[.009,.00702],[0,.00508]].map(([r,y])=>new T.Vector2(r,y)),21);
      stamp(vessel,new T.Matrix4().makeScale(1,1,1.49).setPosition(.003,0,-.043),gold,metal);
      soft(.003,.011,.017,.0065,.0027,.084,.0012,gold,metal,.027);
      soft(.003,.008,.061,.0109,.0037,.027,.0015,gold,metal,.21);
      rod([.003,.01264,-.019],[.003,.0073,.07],.00086,0xeae1bb,metal,6)
    })
  }
  const ring=new T.TorusGeometry(.061,.011,8,30);
  const hooks=[],phaseOffset=[];
  // Six small groups share a pivot line but have independent pendulum phases.
  for(let i=0;i<6;i++){
    const hook=new T.Group(),s=i%2?1:-1;
    for(let j=-10+Math.floor(i/2);j<=10;j+=3){
      const z=j*.682;
      // Keep the full width of both entrances free of hanging hand straps.
      if(Math.abs(Math.abs(z)-4.77)<.81)continue;
      hooks.push([i,s,z]);
      box(0,-.118,z,.036,.245,.015,0xc4814b,shell);
      box(0,-.115,z+.008,.018,.232,.006,0xffda9a,shell);
      for(const y of [-.034,-.214])box(0,y,z,.043,.018,.029,gold,metal);
      box(0,-.242,z,.054,.022,.029,brass,metal);
      stamp(ring,new T.Matrix4().makeTranslation(0,-.301,z),cream,shell)
    }
    flush(hook);hook.position.set(s*.561,3.316,0);room.add(hook);swings.push(hook)
  }
  // Reuse the seats, racks and interior finishes, with shortened forward
  // geometry where the driver's cabin occupies the first two metres.
  const rooms=cars.map((carriage,i)=>{
    const o=i===1?room:room.clone();
    phaseOffset[i]=i===1?0:swings.length;
    o.name='蔚蓝之心 · 0'+(i+1)+' 客室';carriage.add(o);
    if(i!==1){
      for(const child of o.children)if(child.isGroup)swings.push(child)
    }
    return o
  });
  // Leave a 1.36 m clear gangway in front of the driver's partition,
  // measured to the actual brass handles rather than the panel surface.
  const bulkhead=-5.726,doorZ=bulkhead-pitch;
  rooms[0].traverse(obj=>{
    if(!obj.isMesh)return;
    const geo=obj.geometry,p=geo.attributes.position,index=geo.index;
    let changed=false;
    for(let i=0;i<p.count;i++)if(p.getZ(i)<bulkhead){changed=true;break}
    if(!changed)return;
    const indices=[];
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
      if(Math.max(p.getZ(a),p.getZ(b),p.getZ(c))>bulkhead)indices.push(a,b,c)
    }
    const cropped=geo.clone(),points=cropped.attributes.position;
    for(let i=0;i<points.count;i++)if(points.getZ(i)<bulkhead)points.setZ(i,bulkhead);
    cropped.setIndex(indices);cropped.computeBoundingSphere();obj.geometry=cropped
  });
  // Tickets, pocket journals and a copper-nib pen tell a different small
  // story in each car. The printed matter receives the same light as the
  // wood below it. The lettering faces the seat where it was set down.
  const papers=document.createElement('canvas');papers.width=1024;papers.height=512;
  const print=papers.getContext('2d');print.scale(.5,.5);
  function type(text,x,y,h,color){
    print.fillStyle=color;print.textAlign='center';print.textBaseline='middle';
    print.font='bold '+h+'px Cambria, "SimSun", "Microsoft YaHei", serif';print.fillText(text,x,y)
  }
  function rule(x,y,w,h,col){print.fillStyle=col;print.fillRect(x,y,w,h)}
  function roundel(x,y,r,col){
    print.strokeStyle=col;print.lineWidth=5;
    print.beginPath();print.arc(x,y,r,0,2*pi);print.stroke()
  }
  const marine='#153950',ivory='#f6dda7',carmine='#a13e2e';
  for(let i=0;i<2;i++){
    print.save();print.translate(0,i*512);
    rule(0,0,1024,512,'#fff2cc');rule(0,0,1024,105,i?carmine:marine);
    type('蔚 蓝 之 心     •     4604',376,55,60,ivory);
    type('AZURE',899,55,43,ivory);
    type(i?'北 汐   →   西 岬':'青 叶   →   星 砂',391,221,81,marine);
    rule(51,300,658,5,marine);
    type('海上急行      08 / 12     14 : 52',371,372,48,marine);
    type('S U M M E R     E X P R E S S',382,453,35,marine);
    for(let y=115;y<510;y+=31)rule(769,y,5,16,marine);
    roundel(897,250,83,carmine);roundel(897,250,75,carmine);
    type(i?'北汐':'青叶',897,248,48,carmine);
    type(i?'05391':'04476',897,412,44,marine);
    print.restore()
  }
  for(let i=0;i<2;i++){
    print.save();print.translate(1024+512*i,0);
    const goldLeaf='#eaba72';
    rule(0,0,512,1024,i?'#63282a':'#16494c');
    print.strokeStyle=goldLeaf;print.lineWidth=4;print.strokeRect(30,37,452,950);
    print.lineWidth=2;print.strokeRect(42,50,428,924);
    type(i?'夜 航':'海 岸',256,198,90,ivory);
    type(i?'N O C T U R N E':'J O U R N A L',256,300,35,goldLeaf);
    roundel(257,557,127,goldLeaf);roundel(257,557,110,goldLeaf);
    for(let j=0;j<8;j++){
      print.save();print.translate(257,557);print.rotate(j*pi/4);
      print.fillStyle=goldLeaf;print.beginPath();print.moveTo(-15,0);
      print.lineTo(0,j%2?-52:-94);print.lineTo(15,0);print.fill();print.restore()
    }
    type('4 6 0 4',256,888,49,goldLeaf);
    print.restore()
  }
  const paperMap=new T.CanvasTexture(papers);
  paperMap.colorSpace=T.SRGBColorSpace;paperMap.anisotropy=8;
  const paper=interior(4,paperMap,true);
  function fare(x,z,yaw,id=0){
    tray.push(['ticket',x,z,yaw]);
    local(x,top,z,yaw,()=>{
      ao(0,.00061,0,.24,.115);
      box(0,.00055,0,.171,.0011,.084,linen,shell);
      onTop(0,.00128,0,0,()=>plaque(0,0,0,.171,.084,.004,0xffffff,paper,[2,512*id+2,1020,508]))
    })
  }
  function journal(x,z,yaw,id=0){
    tray.push(['journal',x,z,yaw,id?oxblood:lagoon]);
    local(x,top,z,yaw,()=>{
      const binding=id?oxblood:lagoon;
      ao(.003,.00089,.002,.239,.323);
      ao(-.022,.00094,.015,.184,.296);
      soft(0,.013,0,.149,.026,.215,.006,binding,shell);
      soft(.004,.014,-.001,.144,.019,.207,.003,0xe7cea5,shell);
      soft(.002,.025,0,.147,.005,.214,.002,binding,shell);
      soft(-.071,.014,0,.011,.027,.216,.005,binding,shell);
      onTop(.006,.02762,0,0,()=>plaque(0,0,0,.135,.211,.004,0xffffff,paper,[1026+512*id,3,508,1018]));
      box(.018,.014,.115,.013,.001,.026,0xba3e26,velvet);
      local(.054,.02773,.007,.116,()=>{
        ao(.002,.00025,0,.027,.183);
        rod([0,.0064,-.063],[0,.0064,.069],.0064,edge,glaze,12);
        rod([0,.0064,-.072],[0,.0064,-.018],.0071,binding,glaze,12);
        for(const a of [-.071,-.025,-.019,.066])
          rod([0,.0064,a],[0,.0064,a+.0026],.00735,gold,metal,12);
        box(0,.0137,-.046,.003,.0019,.042,gold,metal)
      })
    })
  }
  for(const [index,target] of rooms.entries()){
    tray=service[index];
    if(index===1){
      tea(target,-1.191,.074,-.81,teal);
      teaspoon(-1.256,-.092,.121);
      fare(-1.008,.069,pi-.31);
      shortbread(-1.131,-.104,.31);
      journal(-.776,-.049,2.04);
      tea(target,1.171,2.946,1.19,oxblood,true);
      fare(.968,2.901,pi+.24,1);
      journal(.811,-1.536,-.91,1);
    }else if(index===0){
      tea(target,1.18,-2.969,.82,teal);
      fare(-.876,1.47,.37);
      journal(1.072,3.031,-.34,1);
    }else if(index===2){
      journal(-.962,-3.04,.21,1);
      shortbread(-.861,1.571,-.71);
      tea(target,-1.074,1.445,1.89,oxblood,true);
      fare(.784,-6.583,-1.29,1);
    }else{
      tea(target,-1.146,6.665,2.16,teal);
      journal(-.827,6.621,pi-.24);
      fare(.861,.014,-.38);
      journal(1.017,-3.002,pi+.21,1)
    }
    flush(target);
    markSettings(target)
  }
  // The two linen covers on each bench turn over the timber cap. The
  // woven hems, numbered threads and door plates share one small atlas.
  const needle=document.createElement('canvas');needle.width=1536;needle.height=768;
  const ink=needle.getContext('2d');
  ink.scale(.75,.75);ink.textAlign='center';ink.textBaseline='middle';
  ink.fillStyle='#fff3d6';ink.fillRect(0,0,2048,1024);
  for(let n=0;n<56;n++){
    const id=String(1+(n>>2)).padStart(2,'0')+'ABCD'[n%4];
    ink.save();ink.translate(256*(n%8)+128,128*(n>>3));
    for(const [top,h,color] of [[103,2,'#a3713b'],[108,7,'#247578'],[119,2,'#72a296']]){
      ink.fillStyle=color;ink.fillRect(-128,top,256,h)
    }
    for(const hand of sides){
      ink.fillStyle='#d3ba93';
      for(let j=4;j<105;j+=7)ink.fillRect(116*hand-1,j,2,4)
      for(let j=0;j<3;j++){
        ink.fillStyle=j===1?'#b2793e':'#427d78';
        ink.fillRect((hand>0?62:-103+8*j),55+j*7,41-8*j,3.5)
      }
    }
    ink.font='bold 51px Cambria, "Times New Roman", serif';
    ink.fillStyle='#ceac79';ink.fillText(id,.8,66);
    ink.fillStyle='#0f4351';ink.fillText(id,0,64);
    ink.restore()
  }
  for(let i=0;i<6;i++){
    ink.save();ink.translate(i*336,896);
    ink.fillStyle='#103d4b';ink.fillRect(0,0,336,128);
    ink.strokeStyle='#efc777';ink.lineWidth=3;ink.strokeRect(11,10,314,108);
    ink.fillStyle='#fff5d5';
    ink.font='bold '+(i<4?86:61)+'px Cambria, SimSun, "Microsoft YaHei", serif';
    ink.fillText(i<4?'0'+(i+1)+' 车':'01–'+(i===4?12:14)+' 排',168,67);
    ink.restore()
  }
  const stitchMap=new T.CanvasTexture(needle);
  stitchMap.colorSpace=T.SRGBColorSpace;stitchMap.anisotropy=8;
  const stitchMat=interior(4,stitchMap);stitchMat.side=T.DoubleSide;
  const profile=[
    // height, distance from the backboard, vertical pixel on the cloth
    [2.104,.0995,124],[2.109,.100,119],[2.121,.0975,110],
    [2.196,.088,55],[2.213,.081,43],[2.227,.0685,31],
    [2.244,.0525,19],[2.258,.036,11],[2.267,.02,5],
    [2.269,.002,4],[2.268,-.018,4],[2.2647,-.027,4]
  ];
  const across=[0,.022,.048,.5,.952,.978,1];
  rooms.forEach((room,car)=>{
    const positions=[],colors=[],uvs=[],indices=[];
    function vertex(x,y,z,u,v,value=1){
      positions.push(x,y,z);colors.push(value,value,value);
      uvs.push(u/2048,1-v/1024)
    }
    const quad=(a,w)=>indices.push(a,a+1,a+w,a+1,a+w+1,a+w);
    // Keep the order of makeSeating().sea, including the short first
    // carriage. Each facing pair restarts on its own side of the table.
    let n=0;
    for(const bay of bays){
      if(!car&&bay<bulkhead)continue;
      for(const d of [1,-1])for(const letter of 'ABCD'){
        const x=(letter<'C'?-1:1)*(letter==='A'||letter==='D'?1.079:.646);
        const first=positions.length/3;
        profile.forEach(([y,z,v],j)=>across.forEach((u,i)=>{
          const hem=i===0||i===across.length-1,fold=j>=7;
          const depth=fold?z:z+(hem?-.003:(i===3?.0015:0));
          const w=.365-(j===0?.012:0);
          vertex(x+d*(u-.5)*w,y+(hem&&j===0?.005:0),bay+d*(depth-.636),
            n%8*256+5+246*u,(n>>3)*128+v,hem?.69:(i===1||i===5?.924:1));
          if(i&&j)quad(first+(j-1)*across.length+i-1,across.length)
        }));
        n++
      }
    }
    for(const s of sides)for(const k of sides)for(const a of [-.564,.564]){
      const plate=a<0?car:n===48?4:5,first=positions.length/3;
      for(const b of sides)for(const h of sides)
        vertex(s*(1.45-.375),3.381+.05*b,s*(4.77*k+a+.151*h),336*plate+168+164*h,960-60*b);
      quad(first,2)
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
    const covers=new T.Mesh(geo,stitchMat);
    covers.name='蔚蓝之心 · 绣签与车号';room.add(covers)
  });
  // A single open vestibule, shared by all six facing partitions. End
  // bulkheads are deliberately different from the three through passages.
  const halfPass=new T.Group();
  local(0,0,7.442,pi,gangway);
  flush(halfPass);
  for(let index=0;index<4;index++)for(const d of sides){
    const to=index+d;
    if(to<0||to>3)continue;
    const vestibule=halfPass.clone();
    vestibule.name='连廊 · 0'+(index+1)+' → 0'+(to+1);
    vestibule.rotation.y=d>0?0:pi;
    local(0,0,7.442,pi,()=>label(3.419,.105,to));
    flush(vestibule);rooms[index].add(vestibule)
  }
  // The last carriage ends in a genuine rear observation window.
  local(0,0,7.465,pi,()=>{
    box(0,1.707,-.026,2.91,.883,.132,mahogany,wood);
    box(0,2.141,.03,2.729,.105,.095,honey,wood);
    box(0,2.182,.04,2.634,.029,.113,gold,metal);
    box(0,3.406,-.034,2.916,.286,.138,mahogany,wood);
    box(0,3.272,.035,2.646,.047,.147,honey,wood);
    box(0,3.231,.029,2.611,.032,.118,gold,metal);
    box(0,3.417,.079,.601,.166,.035,gold,metal);
    label(3.417,.104,5);
    for(const d of sides){
      box(d*1.341,2.651,-.018,.249,1.249,.176,oak,wood);
      box(d*1.215,2.661,.034,.038,1.241,.10,brass,metal);
      curtain(d*1.247,d,.62);

      box(d*.427,1.745,.053,.042,.669,.06,oak,wood)
    }
    decal(0,1.725,.049,.375,.375,emblem,.187)
  });
  flush(rooms[3]);

  // Brass-trimmed two-sided door pocket. There is a clear opening from the
  // threshold up to the transom, and a flush sill to the cab's lower floor.
  local(0,0,bulkhead,0,()=>{
    box(0,3.381,0,2.978,.336,.31,mahogany,wood);
    box(0,1.235,0,1.19,.084,.399,brass,metal);
    box(0,1.267,-.118,1.086,.029,.172,0xc69a5f,metal);
    for(const d of sides){
      const x=d*.981;
      box(x,2.227,.124,1.023,2.042,.077,oak,wood);
      box(x,2.227,-.124,1.023,2.042,.077,0x24527c,shell);
      box(d*.485,2.225,.168,.085,2.018,.079,claret,wood);
      box(d*.45,2.225,.193,.022,2.018,.061,gold,metal);
      box(d*.486,2.237,-.157,.083,2.011,.053,0x10345d,shell);
      box(d*.453,2.221,-.18,.026,2.026,.03,gold,metal);
      box(x,2.641,.173,.562,.926,.044,mahogany,wood);
      box(x,2.641,.204,.531,.872,.031,gold,metal);
      plaque(x,2.641,.223,.51,.843,0,cream,posterMat,posters[d<0?0:1]);
      box(x,1.685,.167,.664,.739,.024,mahogany,wood);
      box(x,1.685,.178,.614,.689,.026,oak,wood);
      rod([d*.584,1.477,.23],[d*.584,2.47,.23],.016,gold,metal);
      for(const y of [1.5,2.452])rod([d*.584,y,.167],[d*.584,y,.233],.016,brass,metal)
    }
    box(0,3.223,.182,1.069,.054,.078,claret,wood);
    box(0,3.372,.168,.628,.207,.065,gold,metal);
    label(3.372,.206,4);
    local(0,0,-.175,pi,()=>{
      box(0,3.372,.013,.636,.199,.039,0x152e4c,shell);
      label(3.372,.041,0);
      box(.951,2.751,.026,.744,.341,.054,gold,metal);
      decal(.951,2.751,.059,.706,.294,map);
      box(-.951,2.802,.034,.54,.727,.081,0x122e53,shell);
      decal(-.951,2.836,.079,.391,.391,emblem,.195);
      decal(-.951,2.563,.081,.242,.088,number)
    })
  });
  const cabWall=new T.Group();cabWall.name="驾驶室 · 双面隔墙";
  flush(cabWall);rooms[0].add(cabWall);
  const door=new T.Group(),frost=new T.MeshBasicMaterial({color:0xaeecff,transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false});
  door.name='驾驶室 · 推拉门';door.position.z=bulkhead;
  box(0,1.728,0,.953,.923,.072,lagoon,shell);
  box(0,3.114,0,.953,.249,.074,lagoon,shell);
  for(const d of sides){
    box(d*.396,2.588,0,.161,.924,.072,lagoon,shell);
    box(d*.317,2.589,0,.019,.861,.077,brass,metal);
    local(0,0,.039*d,d>0?0:pi,()=>{
      box(0,1.715,.007,.74,.685,.028,edge,shell);
      box(0,1.715,.023,.7,.645,.023,teal,shell);
      box(0,2.179,.009,.661,.037,.017,gold,metal);
      box(0,2.985,.009,.661,.037,.017,gold,metal);
      decal(0,1.748,.038,.31,.31,emblem,.155);
      for(let j=0;j<3;j++)box(0,3.048+j*.047,.006,.449,.013,.011,gold,metal);
      const x=-.383*d;
      box(x,2.035,.013,.071,.319,.018,edge,shell);
      rod([x,1.91,.046],[x,2.163,.046],.016,gold,metal);
      for(const y of [1.909,2.161])rod([x,y,.017],[x,y,.045],.017,gold,metal)
    })
  }
  plaque(0,2.586,0,.639,.811,.006,cream,frost);
  flush(door);cabWall.add(door);

  let opening=false,doorFraction=0,since=0,origin=0;
  function animateDoor(){
    const t=Math.min(1,Math.max(0,(performance.now()-since)/565));
    doorFraction=origin+((opening?1:0)-origin)*t*t*(3-2*t);
    door.position.x=.96*doorFraction
  }
  function setDoor(open,walkZ=Infinity,instant=false){
    // Keep the sliding panel out of the walking camera and its exit route.
    if(!open&&walkZ<=doorZ+.36)return false;
    animateDoor();
    if(opening!==!!open||instant){
      opening=!!open;since=performance.now();origin=instant?Number(opening):doorFraction;
      animateDoor()
    }
    return true
  }
  const axis=new T.Vector3(0,1,0);
  function update(t,k,moonlight=0,moon,occupied=true){
    clock.value=t;
    // The service brakes and accelerates continuously around station calls.
    sway.value=typeof rolling==='number'?rolling:1;
    dusk.value=k;night.value=moonlight;
    const sky=car.parent?.userData?.skyCycle;
    rain.value=car.parent?.userData?.weather?.rain?.value||0;
    if(sky?.light)sun.value.copy(sky.light);
    else{
      sun.value.set(.65-.23*k,.85-.73*k,.42-1.24*k).normalize();
      if(moon&&moonlight>0)sun.value.lerp(moon,moonlight).normalize()
    }
    sun.value.applyAxisAngle(axis,-car.rotation.y);
    if(!occupied)return;
    animateDoor();
    for(let i=0;i<swings.length;i++){
      swings[i].rotation.z=.048*Math.sin(t*2.19+i*.39)+.023*Math.cos(t*3.39+i*.1);
      // The shared rail is parallel to Z. Swing about this rail so the
      // straps remain attached, including those at the carriage ends.
      swings[i].rotation.z+=.013*Math.sin(t*2.73+i*.23)
    }
  }
  return {room,rooms,cabWall,door,bays,fixtureZ,service,luggage,hooks,phaseOffset,coverProfile:profile,saloon:interior(7,stitchMap),bulkhead,update,glimmer:amount=>passage.value=amount,car:1,x:0,y:2.56,z:4.68,doorZ,setDoor,
    get doorProgress(){return doorFraction},
    get doorOpen(){return opening},
    get minZ(){return doorZ+(opening&&doorFraction>.96?-1.05:.48)},
    maxZ:2*pitch+6.93,maxX:.24,yaw:0,pitch:-.08,fov:68,
    seat:{x:-.525,y:2.46,z:.16,yaw:1.42,pitch:-.079,fov:78}}
}
