// Public facilities in their own local axes. All dimensions are in metres.
// Arrays, printed panels and moulded seats are shared between districts.
const venueKits=new WeakMap()
function civicOutdoor(T,scene,clock,lights,P,kind,id,Y,sector,shadeMap){
 const bank=globalThis.stock
 if(!bank?.surfaces||!bank?.relief||typeof districtSkins==='undefined')return null
 const skin=districtSkins.get(scene)
 if(!skin)return null
 const V=T.Vector3,pi=Math.PI,tau=pi*2,c=Math.cos,s=Math.sin
 const shell=0xebe9df,blue=0x255b88,ice=0xc0d2d6,ink=0x142735,iron=0x324856,slate=0x68818b
 const mint=0x28868a,teal=0x135659,orange=0xf18d38,red=0xc23d39,tan=0xa7623e
 const base=0,lawn=1,pitch=2,rubber=3,water=4,soil=5,ply=6,stone=7,mesh=8,rope=9,lamp=10,flag=11,paper=24
 let seed=(id+79)*24839
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pt=(x,y,z)=>new V(x,y,z)
 let kit=venueKits.get(scene)
 if(!kit){
   const map=document.createElement('canvas'),ctx=map.getContext('2d')
   map.width=1024;map.height=1024
   const catalog=[
    ['青叶海风体育场','AOBA   /   TIDAL STADIUM','#123255'],
    ['海岸城市联赛','BAY LEAGUE   ·   SUMMER','#113653'],
    ['蔚蓝之心','AZURE HEART    4604','#1664a3'],
    ['潮汐体育','TIDE   /   SPORT','#077d84'],
    ['星湾传递','STARLINE   EXPRESS','#d46b31'],
    ['青叶主场','HOME     STAND','#115293'],
    ['西岬客席','VISITOR     STAND','#a34627'],
    ['草坪养护','GROUNDS CREW','#2e6343'],
    ['潮生水庭','TIDAL   GARDEN   /   MAP','#285c53'],
    ['海滨步道','COASTAL   WALK','#705439'],
    ['1.35 m','深水池','#0e5574'],
    ['0.80 m','教学池','#126459'],
    ['器材室','EQUIPMENT','#135956'],
    ['球员通道','LOCKER ROOM','#1d2d42'],
    ['24h 急诊','EMERGENCY','#c14135'],
    ['海上都市','OCEAN   CITY','#0a658c']
   ]
   for(let k=0;k<16;k++)catalog.push(['SECTION',('0'+(k+1)).slice(-2),['#0d4a88','#0a6d6c','#af5139','#142f46'][k>>2]])
    catalog[28]=['急救中心','AMBULANCE','#be362e']
    catalog[29]=['医疗转运','PATIENT TRANSFER','#127673']
    catalog[30]=['无障碍通道','ACCESSIBLE','#175d97']
    catalog[31]=['海   120','BAY   006','#164595']
   for(const [i,[txt,sub,bg]] of catalog.entries()){
     ctx.save();ctx.translate((i%2)*512,Math.floor(i/2)*64)
     ctx.fillStyle=bg;ctx.fillRect(0,0,512,64)
     ctx.fillStyle='#ffcc6a';ctx.fillRect(10,10,5,44)
     ctx.fillStyle='#fffdeb';ctx.textAlign='center';ctx.textBaseline='middle'
     ctx.font='700 38px Microsoft YaHei,sans-serif';ctx.fillText(txt,155,33,263)
     ctx.fillStyle='#e3f4ff';ctx.font='600 19px Segoe UI,sans-serif';ctx.fillText(sub,392,32,206)
     if(i>=16&&i<28){
       ctx.fillStyle=bg;ctx.fillRect(0,0,512,64)
       ctx.fillStyle='#fffce9';ctx.font='700 58px Segoe UI';ctx.save()
       ctx.translate(254,32);ctx.scale(3.4,1);ctx.fillText(sub,0,-1,100);ctx.restore()
     }
     ctx.restore()
   }
   const sign=new T.CanvasTexture(map);sign.colorSpace=T.SRGBColorSpace;sign.anisotropy=4
   const lamina=nymphaeaPrint(T)
   const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
   mat.customProgramCacheKey=()=> 'tidalCivic4'
   mat.onBeforeCompile=p=>{
    skin.attach(p,['reflection'])
    Object.assign(p.uniforms,{vDeck:{value:bank.surfaces},vRelief:{value:bank.relief},
       vMenu:{value:sign},vLamina:{value:lamina},vTick:clock,vNight:lights,vGroundShadow:shadeMap})
    p.vertexShader='uniform float vTick;attribute vec3 venueType;varying vec3 venueMark,venuePos;flat varying vec2 venueAxis;\n'+p.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     venueMark=venueType;venuePos=position;
     venueAxis=normalize(modelMatrix[0].xz);
     if(venueMark.z>19.5&&venueMark.z<21.5){
       float lift=sin(position.z*1.211+position.x*.674+vTick*2.28);
       transformed.y+=.00086*lift;
       if(venueMark.z>20.7)transformed.y+=.00145*lift*venueMark.x*venueMark.x;
       // The refracted koi use a depth band up to 10 mm above the interface.
       // Reserve the next band for the plant along the same sightline. This
       // leaves every projected contour and its physical waterline unchanged.
       vec3 sight=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix)-transformed;
       if(sight.y>.012)transformed+=sight*(.0108/max(.083,sight.y));
     }
     if(abs(venueMark.z-15.)<.1){
       transformed.y+=.011*sin(1.471*position.z+position.x*2.714+vTick*1.79);
       transformed.x+=.021*sin(.664*position.z+position.x*2.317+vTick*1.36);
     }
     if(abs(venueMark.z-11.)<.1){
       transformed.z+=venueMark.x*.16*sin(vTick*3.3+venueMark.x*6.83+position.x*.8);
       transformed.y+=venueMark.x*.047*sin(vTick*4.7+venueMark.x*7.53);
     }
    `)
   p.fragmentShader='uniform highp sampler2DArray vDeck,vRelief; uniform sampler2D vMenu,vLamina,vGroundShadow;uniform float vTick,vNight;varying vec3 venueMark,venuePos;flat varying vec2 venueAxis;\n'+p.fragmentShader.replace('#include <lights_lambert_fragment>',`
      {
       float task=venueMark.z,range=length(vViewPosition);
       float night=smoothstep(.05,1.,vNight);
       vec3 pos=venuePos;
       vec2 uv=venueMark.xy;
       vec3 wp=cameraPosition-districtWorld(vViewPosition)*range;
       vec3 lightColor=districtLight(wp);
       if(task>23.5){
         if(!gl_FrontFacing)uv.x=1.-uv.x;
         float i=floor(task-23.5);
         bool stencil=i>=32.;
         if(stencil)i-=16.;
         vec2 tile=vec2(mod(i,2.),15.-floor(i*.5));
         vec3 label=texture2D(vMenu,(tile+mix(vec2(.012,.038),vec2(.988,.962),uv))*vec2(.5,.0625)).rgb;
         diffuseColor.rgb=label*.551;
         if(stencil){
           if(label.r<.39) discard;
           diffuseColor.rgb=vec3(.79,.745,.673)*label.r;
         }else totalEmissiveRadiance+=label*(.435+.39*night);
        }else if(task>21.5){
          vec3 t=pos*1.119;
          float layer=20.+floor((task-22.)*4.+.1);
          vec3 weights=abs(normalize(cross(dFdx(pos),dFdy(pos))));
          weights=weights*weights;
          vec3 rock=texture(vDeck,vec3(t.yz,layer)).rgb*weights.x+texture(vDeck,vec3(t.xz,layer)).rgb*weights.y+texture(vDeck,vec3(t.xy,layer)).rgb*weights.z;
          vec2 relief=texture(vRelief,vec3(t.xz+t.y*.552,layer)).rg-.5;
          float water=smoothstep(6.354,6.577,pos.y+.033*relief.x);
          float moss=smoothstep(.43,.67,texture(vDeck,vec3(t.xz*.593,9.)).r+.11*weights.y+.41*relief.y-.11*(1.-water));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.149,.202,.046),moss)*(.418+.481*water)*pow(max(.001+rock*1.887,vec3(.028)),vec3(1.53));
          totalEmissiveRadiance+=vec3(.05,.103,.136)*(1.-water)*(.84-.73*night);
       }else if(task>19.5){
          vec3 eye=districtWorld(vViewPosition),n=districtWorld(normal);
          float fres=pow(1.-clamp(dot(n,eye),0.,1.),3.);
          float daylight=(1.-.966*night)*(1.-.46*uDistrictTwilight);
          if(task<20.3){
            // The veins and their shallow furrows are separate channels of a
            // mipmapped print. Its Cartesian chart is continuous at the stalk.
            float r=length(uv);
            vec2 rib=texture2D(vLamina,uv*.485+.5).rg;
            float tissue=texture(vDeck,vec3(pos.xz*.827,4.)).g-.5;
            float patina=texture(vDeck,vec3(pos.xz*.316,17.)).g-.5;
            vec2 pore=texture(vRelief,vec3(pos.xz*2.76,4.)).rg-.5;
            float veins=pow(rib.r,.693)*smoothstep(.008,.15,r);
            float edge=smoothstep(.971,1.007,r+.047*tissue);
            float speck=patina+.52*tissue+.42*pore.x;
            float spots=smoothstep(.173,.316,speck+.044*smoothstep(.73,1.,r));
            float light=.737+.212*r+.76*tissue+.64*patina-.275*rib.g;
            diffuseColor.rgb*=light;
            diffuseColor.rgb+=vec3(.092,.117,.016)*veins;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.284,.145,.029),.65*spots+.32*edge);
            diffuseColor.rgb+=vec3(.097,.059,.003)*edge;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.057,.017),.65*smoothstep(1.008,1.044,r));
            float canopy=task>20.035?.34+.66*smoothstep(.118,.584,r+.033*tissue):.79+.21*smoothstep(.02,.35,r);
            diffuseColor.rgb*=canopy;
            vec2 fold=.023*sin(pos.xz*27.+1.95*cos(18.73*pos.zx))+.16*pore;
            vec3 wax=normalize(n+vec3(fold.x,0.,fold.y));
            float shine=pow(max(.0,dot(uDistrictSun,reflect(-eye,wax))),61.);
            float coat=pow(1.-clamp(dot(eye,wax),0.,1.),3.);
            vec3 glaze=vec3(.119,.183,.228)*coat*(.49+.42*patina+.13*rib.g)+vec3(.21,.197,.143)*shine;
            totalEmissiveRadiance+=glaze*canopy*daylight;
          }else if(task<20.5){
            // Look through the drop into a magnified patch of the same blade.
            // Sky reflection is weak at normal incidence and builds at the rim.
            vec3 ray=reflect(-eye,n);
            vec3 through=refract(-eye,n,.7502);
            float bead=pow(max(0.,dot(ray,uDistrictSun)),102.);
            float caustic=smoothstep(-.087,.376,-ray.y);
            float gleam=smoothstep(.53,.97,ray.y);
            float rib=texture2D(vLamina,.5+uv*.485).r;
            vec3 leaf=diffuseColor.rgb+vec3(.092,.117,.016)*pow(rib,.693);
            vec3 lens=leaf*(.681-.142*through.y+.52*caustic-.181*gleam)*(1.-.73*fres);
            diffuseColor.rgb*=.154;
            totalEmissiveRadiance+=daylight*(lens+vec3(.42,.614,.773)*gleam*(.257+.75*fres)
              +vec3(.133,.118,.033)*caustic+vec3(2.32,2.17,1.95)*bead);
          }else if(task<20.7){
            float tip=smoothstep(.18,.91,uv.x);
            diffuseColor.rgb*=mix(vec3(.51,.65,.42),vec3(1.,.74,.61),tip);
            totalEmissiveRadiance+=daylight*vec3(.044,.058,.014)*(.61+.76*tip+.46*fres);
          }else if(task<21.2){
            float u=uv.x,side=abs(uv.y*2.-1.);
            float silk=texture2D(vLamina,uv).b;
            float thin=smoothstep(.74,1.,max(side,u));
            float back=max(.0,-dot(n,uDistrictSun));
            float base=smoothstep(.035,.785,u+.069*side);
            vec3 wash=mix(vec3(.76,.191,.122),vec3(1.,.997,.974),base);
            diffuseColor.rgb*=wash*(.914+.217*silk+.086*side);
            // Warm forward scatter through a petal thinned at its margin.
            vec3 scatter=vec3(1.,.872,.821)*(.132+.362*back+.121*fres+.198*thin);
            totalEmissiveRadiance+=diffuseColor.rgb*scatter*daylight*(.36+.64*smoothstep(.05,.57,u));
          }else{
            float pollen=smoothstep(.55,.79,uv.x);
            diffuseColor.rgb*=mix(vec3(.59,.255,.104),vec3(1.,1.,.81),pollen);
            totalEmissiveRadiance+=vec3(.349,.159,.015)*pollen*daylight;
          }
       }else if(task>15.5){
         // Sputtered translucent enamel over a hammered metal substrate.
         // In a moving reflection each curved leaf catches a different
         // slice of the skyline and has a narrow rolled rim of bare brass.
         bool gold=task<16.5;
         bool globe=task>18.5;
         vec3 eye=districtWorld(vViewPosition);
         vec3 n=districtWorld(normal);
         float v=clamp(dot(eye,n),.0,1.);
         vec2 model=pos.xz+pos.y*vec2(.356,.579);
         vec3 wear=texture(vDeck,vec3(model*1.328,5.)).rgb;
         vec2 dent=texture(vRelief,vec3(model*2.684,14.)).rg-.5;
         n=normalize(n+vec3(dent.x,wear.b-.58,dent.y)*.066);
         vec3 axis=reflect(-eye,n);
         float rim=pow(1.-v,3.);
         vec3 env=districtReflection(wp,axis,gold?1.19:.623);
         float alignment=max(.0,dot(axis,uDistrictSun));
         float sun=pow(alignment,92.);
         vec3 metal=max(vec3(.014),diffuseColor.rgb);
         vec3 glaze=normalize(.212+metal)*1.32;
         vec3 reflection=mix(env,env*glaze,.71);
         float band=exp2(-96.33*(axis.y+.11)*(axis.y+.11));
         float etch=.0;
         if(!gold&&!globe){
           float line=abs(uv.y-.5);
           float d=uv.x*10.5+sin(line*5.)*.429;
           float veining=abs(fract(d+.315*sin(uv.x*4.1+uv.y*5.))-.5);
           float fade=1.-smoothstep(.069,.29,fwidth(d));
           etch=(1.-smoothstep(.006,.05,veining))*fade;
           metal*=mix(.53,1.,smoothstep(.018,.66,uv.x))*(1.+.33*etch);
           metal=mix(metal,vec3(.776,.417,.153),smoothstep(.472,.498,line));
         }
         if(globe){
           float w=cos(uv.x*6.28319+vTick*.047);
           float lat=abs(fract(uv.y*12.)-.5);
           float lon=abs(fract(uv.x*24.+w*.6)-.5);
           float fade=1.-smoothstep(.083,.517,fwidth(uv.y)*13.);
           float chart=(1.-smoothstep(.009,.029,min(lat,lon)))*fade;
           float point=sin(uv.y*99.+1.71*w+vTick*.83);
           float fil=pow(max(.0,point),16.);
           totalEmissiveRadiance+=vec3(.38,.829,.752)*(.025+.102*night)*(.29+1.51*fil+.672*chart);
         }
         vec3 lightFilm=vec3(1.378,1.21,.963)*sun*(1.-night);
         totalEmissiveRadiance+=reflection*(.41+.56*rim)+glaze*lightFilm*(.72+.21*wear.g);
         totalEmissiveRadiance+=glaze*(.027*band+.035*rim)+metal*(.074+.11*night)+etch*vec3(.048,.061,.039);
         float upLight=night*(.57-.38*n.y)*exp(-.56*max(.0,pos.y-7.2));
         totalEmissiveRadiance+=upLight*glaze*(.38+.45*metal)*vec3(.738,.966,1.);
         diffuseColor.rgb=metal*(.341+.199*wear.g);
       }else if(task>14.5){
         float s=uv.x*14.,w=abs(fract(s)-.5);
         float rough=clamp(1.-fwidth(s)*.81,0.,1.);
         float edge=smoothstep(.32,.49,w);
         float under=1.-smoothstep(.13,.411,.5-abs(uv.y-.5));
         diffuseColor.rgb*=1.-.26*under+rough*.081-rough*.436*edge;
         totalEmissiveRadiance+=vec3(.09,.102,.107)*rough*(1.-smoothstep(.051,.134,abs(uv.y-.479)))*(1.-edge);
       }else if(task>11.5){
         // Skylight under the covered drop-off, with lacquer, stainless trims
         // and tinted laminated windows catching the real city reflection.
         vec3 v=districtWorld(vViewPosition);
         vec3 n=districtWorld(normal);
         vec3 r=reflect(-v,n);
         float glass=1.-step(.25,abs(task-13.));
         float metal=step(13.5,task);
         vec3 env=districtReflection(wp,r,1.38-glass*.81);
         float graze=pow(clamp(1.-dot(v,n),0.,1.),3.);
         vec3 grime=texture(vDeck,vec3(venuePos.zy*vec2(1.31,.92),5.)).rgb;
         float dust=1.-smoothstep(6.54,7.51,wp.y);
         float mark=(.74+.27*grime.y)+dust*(grime.x-.61)*.26;
         float bright=clamp(dot(diffuseColor.rgb,vec3(.29,.56,.15)),.018,.89);
         float bay=1.-smoothstep(9.96,10.81,wp.y);
         vec3 fill=mix(vec3(.269,.296,.325),vec3(.198,.244,.277),night);
         fill+=.081*(.5+.5*sin(venuePos.z*2.302))*vec3(1.,.92,.813);
         diffuseColor.rgb*=mix(1.,mark,1.-glass*.88);
         totalEmissiveRadiance+=diffuseColor.rgb*fill*(.69+.31*bay)
                +env*((.051+.046*metal+.24*glass+.16*graze)*(.241+.83*bright+.52*glass))
                + glass*(.046+.145*graze)*vec3(.433,.757,1.);
         // Skylight from the two inset luminaires along the length of each canopy.
         float ridge=pow(clamp(.82+.18*cos(7.97*r.y+1.122*r.z),0.,1.),13.);
         totalEmissiveRadiance+=vec3(.905,.955,1.)*(glass*.167+.086*metal*bright)*ridge;
       }else if(task>10.5){
         diffuseColor.rgb*=.79+.18*sin(vTick*3.3+venueMark.x*6.83+pos.x*.8);
       }else if(task>9.5){
         totalEmissiveRadiance+=diffuseColor.rgb*(.45+.88*night);
       }else if(task>7.5){
         vec2 net=uv;
         if(task<8.5)net=vec2(uv.x+uv.y,uv.x-uv.y);
         vec2 f=max(fwidth(net),vec2(.0001));
         vec2 u=.5-abs(fract(net)-.5);
         vec2 strand=1.-smoothstep(vec2(.039)-f*.36,vec2(.064)+f*.36,u);
         float alpha=max(strand.x,strand.y);
         float attenuation=1.-smoothstep(.31,1.34,max(f.x,f.y));
         if(attenuation*alpha<.40)discard;
         diffuseColor.rgb*=.6+.4*alpha;
       }else if(task>3.5&&task<4.5){
        vec2 p=pos.xz;
        float pond=step(4.12,task);
        vec2 st=p*vec2(1.73,1.26)+vec2(.18*vTick,.04*vTick);
        vec2 t=sin(st+cos(st.yx*1.87+vTick*.58))*.531+cos(st.yx*2.74-vTick*.421)*.41;
        vec2 rip=texture(vRelief,vec3(p*.463+t*.043,11.)).rg-.5;
        vec2 shift=mix(.044,.068,pond)*t+.126*rip;
        vec2 basin=p-vec2(2.41,-10.86);
        float radius=length(basin);
        mat2 toWorld=mat2(venueAxis,vec2(-venueAxis.y,venueAxis.x));
        float lather=0.,caustic=0.,waterline=0.;
        if(pond>.5&&radius<8.25){
          // Fold into the closest of the nine impact cells. The normal ripples
          // travel out over the same metre scale as the droplets hitting below.
          float a=atan(basin.y,basin.x+.00001);
          float index=floor(.5+a*1.43239449);
          vec2 X=vec2(cos(index*.6981317),sin(index*.6981317));
          vec2 q=basin-X*4.02;
          float d=length(q);
          waterline=1.-smoothstep(4.33,4.56,radius);
          vec2 whorl=texture(vRelief,vec3(q*.638-t*.081+vec2(vTick*.028,-vTick*.106),2.)).rg-.5;
          vec2 froth=texture(vRelief,vec3(q*.92+t*.09+whorl*.05,19.)).rg-.5;
          vec2 flecks=texture(vDeck,vec3(q*1.29+whorl*.059+.031*t-vec2(vTick*.11,.094*vTick),21.)).rg-.5;
          float noise=.531*dot(whorl+froth,vec2(2.,1.2))+2.18*(flecks.x+flecks.y);
          float swirl=sin(q.x*18.51-1.722*vTick+cos(7.33*q.y+1.72*vTick))*sin(21.342*q.y+index*47.69+1.265*vTick);
          float u=d*27.1-8.46*vTick+sin(vTick*1.93+index*3.71)+t.x+noise*3.518;
          float level=(1.-smoothstep(.097,1.32,d))*waterline;
          float front=sin(u)*.58+.43*cos(1.78*u-.71);
          shift+=.085*(front*.75+t.y+.49*noise+.23*swirl)*level*q/(d+.052);
          float air=clamp(.386+.431*noise+.26*swirl+.13*cos(55.*q.y+36.*d-11.12*vTick+7.904*t.y+noise*5.41),0.,1.);
          float white=smoothstep(.28,.69,air+.115*front);
          lather=mix(air,white,.47)*(.9+.1*front)*(1.-smoothstep(.068,max(.22,.598+.28*noise),d));
          lather=(lather+.073*level*max(.0,front)+.12*white*level+.3*exp2(-52.*d*d))*waterline;
          shift+=whorl*level*.43;
          caustic=pow(clamp(.68+.23*sin(16.*p.x+t.y*2.1)+.168*cos(13.*p.y+2.03*t.x),.0,1.),4.);
        }
        // The ceramic racing marks are under the water column. Use the
        // disturbed normal for both their parallax and their refraction,
        // before adding reflections and the caustic highlight.
        vec3 ray=districtWorld(vViewPosition);
        vec2 bed=p-((ray.xz*toWorld)*(1.14+.47*abs(ray.y)))+shift*.812+.073*t;
        vec2 tess=bed*3.24;
        if(pond<.5&&p.x<14.){
          float x=abs(mod(bed.x+13.5,2.5)-1.25),z=abs(bed.y);
          float aa=max(.019,min(.125,fwidth(bed.x)+fwidth(bed.y)));
          float dr=max(x-.112,z-23.);
          float crossbar=max(x-.712,abs(z-23.)-.13);
          float tile=1.-smoothstep(-aa,aa,min(dr,crossbar));
          tile*=1.-smoothstep(11.61,12.42,abs(bed.x+1.));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.009,.037,.124),tile*.873);
        }
        if(pond<.5&&p.x>=14.&&task>4.013){
          vec2 shallow=mix(p,bed,.473);
          float dist=abs(mod(shallow.x-25.+1.595,3.19)-1.595);
          float edge=max(dist-.075,abs(shallow.y-12.)-10.);
          float line=(1.-smoothstep(-.06,.06,edge))*(1.-smoothstep(3.6,4.2,abs(shallow.x-25.)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.721,.74),line*.773);
        }
        vec2 aa=min(vec2(.22),fwidth(tess)*.527);
        vec2 grout=(1.-smoothstep(.012-aa,.021+aa,abs(fract(tess)-.5)))*(1.-smoothstep(.08,.392,aa));
        vec2 tilt=toWorld*shift;
        vec3 sn=normalize(vec3(tilt.x,1.,tilt.y));
        vec3 view=districtWorld(vViewPosition);
        vec3 ref=reflect(-view,sn);
        vec3 env=districtReflection(wp,ref,1.58);
        float fresnel=.076+.821*pow(1.-clamp(dot(view,sn),0.,1.),3.);
        float glint=pow(max(0.,dot(uDistrictSun,ref)),181.)*(1.-smoothstep(.4,.96,uDistrictWet));
        float foam=1.-smoothstep(.075,.173,abs(sin(st.x*2.137+st.y+t.x+t.y+vTick*.53)-sin(st.y*1.421-st.x*.977-t.y)));
        diffuseColor.rgb*=.727+(.11*grout.x+.11*grout.y+.159*foam)*(1.-pond)+pond*.15*sin(12.31*t.x+st.y);
        totalEmissiveRadiance+=mix(vec3(.008,.094,.094),vec3(.001,.169,.252),night)*(.241+.411*foam)*(1.-.72*pond)
                          +env*(fresnel+.066+.177*pond)+glint*vec3(1.,.92,.69)*(1.-night);
        if(pond>.5){
          float rayLight=exp2(-4.81*abs(radius-3.74+shift.x));
          vec3 spot=vec3(.019,.162,.25)*(.17+.81*night)*(.42+.58*caustic);
          totalEmissiveRadiance+=spot*waterline*(.32+.86*rayLight)
            +lather*mix(vec3(.47,.71,.842),vec3(.083,.359,.511),night);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.753,.73),lather*.684);
          float shore=length((p-vec2(-3.14,12.15))/vec2(6.63,4.37)+shift*.2);
          float undercut=.442+.558*smoothstep(.866,1.017+.037*foam,shore);
          if(task>4.33){
            // A narrow meniscus follows the real rim and ends at either side
            // of the sinus. Keep the view of the water through the cleft clear.
            float under=uv.x+shift.x*.036;
            float fade=(1.-smoothstep(9.,21.,range))*smoothstep(.0,.028,min(uv.y,1.-uv.y));
            float curl=1.-smoothstep(.002,.013,abs(under-1.014));
            undercut*=1.-.295*(1.-smoothstep(.974,1.062,under))*fade;
            totalEmissiveRadiance+=curl*fade*vec3(.045,.085,.083)*(.46+.47*t.x)*(1.-.86*night);
          }
          diffuseColor.rgb*=undercut;totalEmissiveRadiance*=undercut;
        }
       }else if(task>.5&&range<510.){
        float fade=1.-smoothstep(297.,510.,range);
        float layer=task<2.5?10.:(task<3.5?0.:(task<5.5?17.:(task<6.5?8.:19.)));
        vec2 st=task<5.5?pos.xz:uv;
        vec3 surface=texture(vDeck,vec3(st*(task<2.5?.512:task<3.5?.439:task<5.5?1.31:.392),layer)).rgb;
        vec3 stain=texture(vDeck,vec3(st*.062,task<2.5?9.:4.)).rgb;
        float grain=clamp(.44+surface.g*.91+.22*stain.g,.53,1.41);
        if(task<2.5){
          float dry=smoothstep(.44,.731,stain.r+.068*sin(pos.x*.793+pos.z*.284));
          float wear=0.;
          if(task>1.5){
            vec2 marks=vec2(pos.x,abs(pos.z)-36.02);
            wear=1.-smoothstep(.83,3.49,length(marks*vec2(.74,1.01))+surface.r);
            wear+=.45*(1.-smoothstep(.19,.89,length(pos.xz)-surface.g));
            wear+=.44*(1.-smoothstep(.5,.91,length(vec2(pos.x,abs(pos.z)-31.4))+.54*surface.g));
          }else{
            vec2 edge=vec2(38.,43.)-abs(pos.xz);
            wear=.39*(1.-smoothstep(.07,.94,min(edge.x,edge.y)+surface.g-.49));
          }
          vec3 grass=mix(diffuseColor.rgb,vec3(.249,.292,.081),dry*.34);
          grass=mix(grass,vec3(.238,.142,.059),clamp(wear,.0,.799));
          diffuseColor.rgb=mix(diffuseColor.rgb,grass*pow(grain,1.76),fade);
        }else{
          diffuseColor.rgb*=1.+(grain-1.)*fade;
          if(task<3.5)diffuseColor.rgb*=1.-.21*uDistrictWet;
        }
       }
       if(wp.y<9.&&task<8.&&abs(task-4.)>.02){
         vec3 mapValue=texture2D(vGroundShadow,(wp.xz+vec2(2270.,1400.))/2800.).rgb;
         float blocked=1.-mix(1.,mapValue.r,.23+.77*smoothstep(72.,249.,distance(wp,cameraPosition)))*mapValue.g*mapValue.b;
         diffuseColor.rgb*=1.-blocked*vec3(.766,.631,.47)*(1.-smoothstep(7.1,9.,wp.y));
       }
       totalEmissiveRadiance+=lightColor*(.056+.55*diffuseColor.rgb);
      }
      #include <lights_lambert_fragment>
    `)
   }
   const seat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:35,specular:0x203443,emissive:0x101a24})
   seat.customProgramCacheKey=()=> 'shells2'
   seat.onBeforeCompile=p=>{
     p.vertexShader='varying vec3 chair;\n'+p.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        chair=position;
      `)
     p.fragmentShader='varying vec3 chair;\n'+p.fragmentShader.replace('#include <lights_phong_fragment>',`
       {
        float d=length(vViewPosition);
        if(d<36.){
         float blend=1.-smoothstep(15.,36.,d);
         float t=abs(chair.x);
         float rise=smoothstep(.31,.43,chair.y);
         float broad=step(.13,chair.z);
         float lip=smoothstep(.135,.165,t);
         float worn=.15*lip+.11*smoothstep(.712,.772,chair.y);
         float ridges=.5+.5*cos(164.*(chair.z+chair.x*.13));
         float low=(1.-rise)*step(.307,chair.y)*.102;
         diffuseColor.rgb*=1.+blend*(worn-ridges*low);
         // The mould has shallow channels, two drainage slots and two plugs.
         if(broad>.5&&chair.y>.440){
           float flare=smoothstep(.51,.735,chair.y);
           vec2 u=vec2(abs(t-.101)-.023+flare*.004,abs(chair.y-.64)-.03);
           float slot=1.-smoothstep(.003,.012,length(max(u,0.)));
           float rivet=1.-smoothstep(.009,.014,length(vec2(t-.125,chair.y-.487)));
           diffuseColor.rgb*=1.-slot*.37*blend;
           totalEmissiveRadiance+=blend*(rivet*vec3(.129,.148,.147)+.013*lip);
         }
        }
       }
       #include <lights_phong_fragment>
     `)
   }
   kit={mat,seat,prototypes:[]};venueKits.set(scene,kit)
 }
 const origin=P(0,0,0),east=P(1,0,0).sub(origin)
 const yaw=Math.atan2(-east.z,east.x)
 const colorCache=new Map()
 function layer(){
   let p=[],n=[],col=[],uv=[],ix=[]
   const a1=new V(),a2=new V(),nm=new V()
   function panel(a,b,c,d,tint,tag=base,w=1,h=1,ao=1,u=0,v=0){
     if(!colorCache.has(tint))colorCache.set(tint,new T.Color(tint))
     const rgb=colorCache.get(tint)
     nm.crossVectors(a1.subVectors(b,a),a2.subVectors(c,a)).normalize()
     if(nm.lengthSq()<.01)return
     const first=p.length/3
     const add=(q,x,y,k)=>{
       p.push(q.x,q.y,q.z);n.push(Math.round(nm.x*127),Math.round(nm.y*127),Math.round(nm.z*127))
       col.push(Math.round(255*k*rgb.r),Math.round(255*k*rgb.g),Math.round(255*k*rgb.b))
       uv.push(x,y,tag)
     }
     add(a,u,v,ao);add(b,u+w,v,ao);add(c,u+w,v+h,1)
     ix.push(first,first+1,first+2)
     if(d){add(d,u,v+h,1);ix.push(first,first+2,first+3)}
   }
   // A curved sheet shares vertices across adjacent quads. Each point carries
   // its own smooth normal and chart, including at the two edges of a cleft.
   function curvedVertex(q,rgb,tag){
     if(q.index!==undefined)return q.index
     q.index=p.length/3
     p.push(q.x,q.y,q.z)
     n.push(Math.round(q.n.x*127),Math.round(q.n.y*127),Math.round(q.n.z*127))
     col.push(Math.round(rgb.r*255),Math.round(rgb.g*255),Math.round(rgb.b*255))
     uv.push(q.u,q.v,tag)
     return q.index
   }
   function curvedPanel(a,b,c,d,tint,tag){
     if(!colorCache.has(tint))colorCache.set(tint,new T.Color(tint))
     const rgb=colorCache.get(tint)
     const i=curvedVertex(a,rgb,tag),j=curvedVertex(b,rgb,tag),k=curvedVertex(c,rgb,tag),l=curvedVertex(d,rgb,tag)
     ix.push(i,j,k,i,k,l)
   }
   function rectangle(x,y,z,w,d,col,mode){
     panel(pt(x-w/2,y,z+d/2),pt(x+w/2,y,z+d/2),pt(x+w/2,y,z-d/2),pt(x-w/2,y,z-d/2),col,mode,w,d)
   }
   function box(x,y,z,w,h,d,tint,mode,under=false){
     const q=(j,k,m)=>pt(x+j*w/2,y+k*h,z+m*d/2)
     for(const f of [-1,1]){
       panel(q(-f,0,f),q(f,0,f),q(f,1,f),q(-f,1,f),tint,mode,w,h,.67)
       panel(q(f,0,f),q(f,0,-f),q(f,1,-f),q(f,1,f),tint,mode,d,h,.67)
     }
     panel(q(-1,1,1),q(1,1,1),q(1,1,-1),q(-1,1,-1),tint,mode,w,d)
     if(under)panel(q(-1,0,-1),q(1,0,-1),q(1,0,1),q(-1,0,1),tint,mode,w,d,.6)
   }
   function beam(a,b,w,tint,mode,height=w){
     const dir=b.clone().sub(a),u=pt(-dir.z,0,dir.x)
     if(dir.lengthSq()<1e-7)return
     if(u.lengthSq()<.00000001)u.set(1,0,0)
     u.normalize().multiplyScalar(w*.5)
     const v=dir.clone().cross(u).normalize().multiplyScalar(height*.5)
     const q=(a,m,n)=>a.clone().addScaledVector(u,m).addScaledVector(v,n)
     for(const f of [-1,1]){
       panel(q(a,f,-f),q(b,f,-f),q(b,f,f),q(a,f,f),tint,mode,dir.length(),height)
       panel(q(a,f,f),q(b,f,f),q(b,-f,f),q(a,-f,f),tint,mode,dir.length(),w)
     }
   }
   function finish(){
     if(!ix.length)return
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(p,3))
     g.setAttribute('normal',new T.Int8BufferAttribute(n,3,true))
     g.setAttribute('color',new T.Uint8BufferAttribute(col,3,true))
     g.setAttribute('venueType',new T.Float32BufferAttribute(uv,3))
     g.setIndex(ix);g.computeBoundingSphere()
     p=n=col=uv=ix=null
     return g
   }
   return {panel,curvedPanel,rectangle,beam,box,finish}
 }
 const fixed=layer(),near=layer(),seats=[]
 function prototype(detail){
    if(kit.prototypes[detail])return kit.prototypes[detail]
    const l=layer()
    const profile=detail?
      [[.302,-.21],[.378,-.181],[.352,.088],[.392,.138],[.737,.202],[.783,.19]]:
      [[.361,-.186],[.363,.136],[.779,.203]]
    const across=detail?[-1,-.71,.71,1]:[-1,1]
    const point=(k,u)=>{
      const [h,z]=profile[k],a=Math.abs(u)>.9?.018:0
      return pt(u*(k===profile.length-1?.188:.22),h+a*(k===profile.length-1?-1:1),z-a)
    }
    for(let j=0;j<profile.length-1;j++)for(let i=1;i<across.length;i++){
      const a=across[i-1],b=across[i]
      l.panel(point(j,a),point(j,b),point(j+1,b),point(j+1,a),j===0&&detail?0x999fa3:0xf9f9f9,0,1,1,.89)
    }
    if(detail){
      for(let x of [-.124,.124])l.panel(pt(x-.029,0,-.021),pt(x+.029,0,-.021),pt(x+.029,.365,.112),pt(x-.029,.365,.112),0x52626b)
      l.panel(pt(-.195,.291,-.124),pt(.195,.291,-.124),pt(.195,.32,.15),pt(-.195,.32,.15),0x4c575d)
    }
    const g=l.finish()
    g.deleteAttribute('venueType')
    kit.prototypes[detail]=g;return g
 }
 function seatSet(center,tangent,col,scale=1){
   const t=tangent.clone().normalize()
   seats.push({m:new T.Matrix4().makeBasis(t.multiplyScalar(scale),pt(0,1,0),pt(-t.z/scale,0,t.x/scale)).setPosition(center),
    color:new T.Color(col).multiplyScalar(.82+.19*rng())})
 }
 function physicalSeats(detail){
    const group=new T.InstancedMesh(prototype(detail),kit.seat,seats.length)
    group.name=kind==='stadium'?'海风体育场 · 模压座椅':'弦月泳场 · 模压座椅'
    for(let i=0;i<seats.length;i++){
       group.setMatrixAt(i,seats[i].m);group.setColorAt(i,seats[i].color)
    }
    group.computeBoundingSphere()
    group.receiveShadow=group.castShadow=true
    return group
 }
 const attach=(first,far,name,max)=>{
   const levels=new T.LOD()
   levels.name='海岸设施 · '+name+' '+id
   levels.position.copy(origin);levels.rotation.y=yaw
   levels.addLevel(first,0)
   if(far)levels.addLevel(far,127,.074)
   levels.addLevel(new T.Group(),max,.062)
   if(max>1200){
     // Extend the view above the skyline to retain ground surfaces on the map.
     levels.update=function(camera){
       this.levels[1].distance=1770+Math.max(0,camera.position.y-160)*2.2
       T.LOD.prototype.update.call(this,camera)
     }
   }
   scene.add(levels)
 }
 function finish(){
   for(const [layer,span,title] of [[fixed,1480,'露天场地'],[near,228,'近景街具']]){
     const g=layer.finish()
     if(!g)continue
     const m=new T.Mesh(g,kit.mat)
     m.name=title+' · '+id;m.receiveShadow=true
     m.userData.sunCast=true
     attach(m,null,title,span)
   }
   if(seats.length)attach(physicalSeats(1),physicalSeats(0),'分区座椅',652)
 }
 const post=(x,z,y,h,w,tint)=>near.box(x,y,z,w,h,w,tint)
 function root(x,z,y,h,form){
   if(y>9.1)return
   const width=Math.min(.99,.31+.061*h),g=y+.018
   function e(i,r,u){
     const a=i*tau/12,r0=r*(.973+.078*s(a*3+x)+.035*c(z+a*4))
     return pt(x+width*c(a)*r0,g+u,z+width*s(a)*r0)
   }
   const age=form===2||form===4
   for(let i=0;i<12;i++){
     near.panel(pt(x,g+.026,z),e(i+1,1,.004),e(i,1,.004),null,i%3?0x6e583d:0x67503a,soil)
     near.panel(e(i,1,.004),e(i+1,1,.004),e(i+1,1.17,-.014),e(i,1.17,-.014),0x6c783b,lawn)
     const q=e(i+.42,.76+rng()*.84,.022)
     const length=.17+rng()*.194
     near.panel(pt(q.x-.044,q.y,q.z),pt(q.x+.052,q.y,q.z),pt(q.x+length*s(i),q.y+length,q.z+length*c(i)),null,age?0x8fa244:0x639147)
     if(age){
       const a=e(i+.228,.605+rng()*.784,.029)
       near.panel(a,pt(a.x+.036,a.y,a.z+.056),pt(a.x+.098,a.y+.013,a.z+.04),pt(a.x+.057,a.y+.006,a.z-.031),form===2?0xf2cec7:0xc67b38)
     }
   }
 }
 function stadium(){
    // Straight stretches and semicircular ends use exactly the original
    // 68 spans of the stadium skin. Build flat treads before placing seats.
    const track=(j,d,y)=>{
      j=(j+68)%68
      const section=Math.floor(j/17),p=(j%17)/17
      if(section===0)return pt(d,y,31-62*p)
      if(section===2)return pt(-d,y,-31+62*p)
      const a=section===1?pi*p:pi*(1+p)
      return pt(c(a)*d,y,(section===1?-31:31)-s(a)*d)
    }
    const row=(j,d,y,u)=>track(j,d,y).lerp(track(j+1,d,y),u)
    const trim=[0x357a9c,0x2184a2,0x26588b,0x448abe,0x26799f,0x497ba6,0x196a99]
    
    for(let j=0;j<68;j++){
      const block=Math.floor(j/17),part=j%17
      const passage=part===2||part===8||part===14
      const rows=13,steps=passage?rows*3:rows
      const start=passage?Y+.079:7.41
      const depth=8.91/steps,rise=(14.879-start)/steps
      const sectionTint=trim[(block+Math.floor(part/3))%trim.length]
      for(let k=0;k<steps;k++){
        const r=27+k*depth,h=start+k*rise,y=h+rise
        const slab=passage?0xc6cede:0x778696
        fixed.panel(track(j,r,h),track(j+1,r,h),track(j+1,r,y),track(j,r,y),passage?0x9ca2ab:0x344355,stone,4,rise,.51)
        fixed.panel(track(j,r,y),track(j+1,r,y),track(j+1,r+depth,y),track(j,r+depth,y),slab,stone,4,depth,.47)
        if(passage){
          near.panel(row(j,r,y+.013,.012),row(j,r,y+.013,.988),row(j,r+.052,y+.013,.988),row(j,r+.052,y+.013,.012),
                     k%3?0x757d83:0xe1ad52)
          // Three stair treads line up in plan with each row of seats. Only
          // the stands have a raised plinth, so close the variable cheeks
          // and bring each public aisle down to the track apron.
          if(k<steps-1)for(let u of [0,1]){
             const h2=7.41+(Math.floor(k/3)+1)*7.469/rows
             fixed.panel(row(j,r,y,u),row(j,r+depth,y,u),row(j,r+depth,h2,u),row(j,r,h2,u),0x586473,stone,depth,h2-y,.48)
          }
          if(k%3===0)for(const u of [.05,.95])near.beam(row(j,r+.12,y+.016,u-.033),row(j,r+.12,y+.016,u+.033),.023,0xffdfa1,lamp)
          continue
        }
        const a=row(j,r+.373,y,.0),b=row(j,r+.373,y,1)
        const t=b.clone().sub(a),w=t.length()
        const n=Math.floor((w-.23)/.505)
        for(let m=0;m<n;m++){
          const p=a.clone().addScaledVector(t,(m+.5)/n)
          const band=k===3||k===9
          const color=band?(k===9?0xe9b346:0x96bdc5):rng()<.097?0x598bb5:sectionTint
          seatSet(p,t,color)
        }
      }
      if(passage){
        const number=block*3+[2,8,14].indexOf(part)+1
        const nearRail=(u,f)=>row(j,27.12+8.68*f,Y+.274+8.288*f,u)
        // Flush landing to the track. A stripe across the bottom doubles as
        // the section marker seen from the infield.
        fixed.panel(track(j,26.43,start),track(j+1,26.43,start),track(j+1,27,start),track(j,27,start),0x8193a0,stone,3.64,.57)
        near.panel(row(j,26.57,start+.009,.12),row(j,26.57,start+.009,.88),row(j,26.68,start+.009,.88),row(j,26.68,start+.009,.12),0xe0b64b)
        for(let u of [.07,.93]){
          const upper=f=>nearRail(u,f).add(pt(0,.925,0))
          near.beam(upper(0),upper(1),.057,shell)
          near.beam(upper(0).add(pt(0,-.49,0)),upper(1).add(pt(0,-.49,0)),.037,slate)
          for(let k=0;k<=6;k++){
            let p=upper(k/6)
            near.beam(p,p.clone().add(pt(0,-1.014,0)),.057,iron)
          }
        }
        for(const u of [.29,.71]){
          near.beam(row(j,35.91,14.88,u),row(j,35.91,16.21,u),.065,iron)
        }
        near.panel(row(j,35.85,15.49,.27),row(j,35.85,15.49,.73),row(j,35.85,16.21,.73),row(j,35.85,16.21,.27),shell,paper+15+number)
      }
      // Guard rail with openings at aisles. The roof is braced to the fascia,
      // not to the stairs or the last row of spectators.
      const high=k=>19.95+1.51*c((k-8.5)*tau/34)+.42*c(k*tau/4.25)
      if(j%34<23||j%34>27){
        const truss=(u,y=.0)=>track(j,24+12.95*u,high(j)-1.94*u-.21-y)
        near.beam(truss(0,.42),truss(1,.5),.083,iron)
        for(let k=0;k<6;k++)near.beam(truss(k/6,k%2?.426:0),truss((k+1)/6,k%2?0:.426),.067,slate)
        if(part%2===0)for(let k=0;k<2;k++){
          const a=truss(.11+.59*k,.52)
          near.box(a.x,a.y-.23,a.z,.532,.245,.462,slate)
          near.box(a.x,a.y-.264,a.z,.431,.045,.383,0xffe5bc,lamp,true)
        }
      }
      for(const [r,y] of [[35.951,14.905],[26.944,7.41]]){
        if(r<30&&passage)continue
        const height=r<30?.791:1.01
        for(const k of [.44,height])near.beam(track(j,r,y+k),track(j+1,r,y+k),k===height?.061:.028,k===height?ice:iron)
        for(let u of [.03,.51]){
          const a=row(j,r,y,u)
          near.beam(a,a.clone().add(pt(0,height,0)),.051,iron)
        }
      }
      if(!passage)near.panel(track(j,26.935,6.47),track(j+1,26.935,6.47),track(j+1,26.935,7.211),track(j,26.935,7.211),shell,paper+[0,1,2,3,4,15][j%6])
    }
    // Opposing dugouts leave a continuous 1.4 m run-off along the touchlines.
    for(let d of [-1,1])for(let z0 of [-8.81,8.81]){
      const at=(x,y,z)=>pt(d*x,Y+y,z0+z*d)
      for(let n=0;n<6;n++){
        const q=(j,t)=>at(20.7+.953*c(t),1.23+1.1*s(t),j*4.22)
        const a=(n-1)*pi*.108,b=a+pi*.108
        near.panel(q(-1,a),q(1,a),q(1,b),q(-1,b),n===5?0xe4e6df:d>0?0x175b85:0x96412f,base)
        for(let k of [-1,1])near.beam(q(k,a),q(k,b),.078,ice)
      }
      for(let z of [-4.22,.0,4.22]){
        near.beam(at(21.604,.078,z),at(21.604,1.23,z),.087,iron)
        near.beam(at(21.60,1.22,z),at(21.05,2.247,z),.063,iron)
      }
      near.beam(at(21.578,.83,-4.22),at(21.578,.83,4.22),.061,iron)
      near.beam(at(20.576,2.322,-4.22),at(20.576,2.322,4.22),.09,shell)
      near.box(20.82*d,Y+.06,z0,1.779,.048,8.536,0x333d44,rubber)
      near.panel(at(20.46,2.122,-2.26),at(20.46,2.122,2.26),at(20.46,2.47,2.26),at(20.46,2.47,-2.26),shell,paper+(z0>0?5:6))
      for(let k of [-1,1])near.beam(at(20.46,2.272,2.23*k),at(20.8,2.314,2.23*k),.057,shell)
      near.beam(at(20.99,.386,-3.622),at(20.99,.386,3.622),.081,iron)
      // Subtle ground contact beneath the moulded benches.
      near.rectangle(20.98*d,Y+.111,z0,.731,7.774,0x1a2934,rubber)
      for(let j=-6;j<=6;j++)seatSet(at(20.98,.108,.583*j),pt(0,0,-d),d>0?0x3882c7:0xbf573b)
      const a=at(20.77,.108,4.83)
      near.box(a.x,a.y,a.z,.692,.432,.481,d>0?blue:red)
      near.box(a.x,a.y+.432,a.z,.721,.094,.511,ice)
      for(let k of [-1,1])near.box(a.x+.193*k,a.y+.526,a.z,.088,.169,.088,0xeef3de)
    }
    for(let d of [-1,1]){
      const a=(x,y,z)=>pt(x,Y+y,d*z)
      near.panel(a(-3.24,.153,40.32),a(3.24,.153,40.32),a(3.24,2.294,38.5),a(-3.24,2.294,38.5),shell,rope,58,26)
      near.beam(a(-3.24,.14,40.32),a(3.24,.14,40.32),.044,ice)
      for(let side of [-1,1]){
       const x=3.24*side
       near.panel(a(x,.141,38.50),a(x,.141,40.32),a(x,2.293,38.50),null,shell,rope,16,19)
       near.beam(a(x,.142,38.50),a(x,.142,40.32),.052,ice)
       const X=side*18.23
       near.beam(a(X,.09,38.72),a(X,1.632,38.72),.037,shell)
       near.panel(a(X,1.229,38.72),a(X+side*.604,1.229,38.72),a(X+side*.604,1.632,38.72),a(X,1.632,38.72),d>0?orange:red,flag)
      }
      // Layered equipment carts behind the goal lines, clear of the track.
      const x=-5*d,z=47*d,h=Y+.064
      near.box(x,h+.157,z,1.16,.531,1.97,0x24775f)
      near.box(x,h+.688,z,1.21,.143,2.024,0xf2c658)
      for(let j of [-1,1])for(let k of [-1,1]){
        const side=(i,r,f)=>pt(x+j*(.476+f),h+.188+r*s(i*pi/6),z+.669*k+r*c(i*pi/6))
        for(let m=0;m<12;m++){
          near.panel(side(m,.189,-.086),side(m+1,.189,-.086),side(m+1,.189,.086),side(m,.189,.086),ink)
          near.panel(side(m,.189,.086),side(m+1,.189,.086),side(m+1,.081,.09),side(m,.081,.09),iron)
          near.panel(side(0,0,.101),side(m,.084,.101),side(m+1,.084,.101),null,ice)
        }
      }
      for(let k of [-1,1]){
        near.box(x+.453*k,h+.378,z-.983*d,.113,.184,.041,0xffb869,lamp)
        near.box(x+.424*k,h+.359,z+.991*d,.24,.156,.042,0xee5532,lamp)
        near.panel(pt(x+k*.59,h+.313,z-.646),pt(x+k*.59,h+.313,z+.646),pt(x+k*.59,h+.62,z+.646),pt(x+k*.59,h+.62,z-.646),shell,paper+7)
      }
      for(let j=0;j<7;j++)near.box(x,h+.838,z-.805+.115*j,.787,.038,.042,ink)
      near.beam(pt(x-.39,h+.817,z),pt(x-.39,h+1.22,z+.963*d),.073,slate)
      near.beam(pt(x+.39,h+.817,z),pt(x+.39,h+1.22,z+.963*d),.073,slate)
      near.beam(pt(x-.39,h+1.22,z+.963*d),pt(x+.39,h+1.22,z+.963*d),.073,ink)
      for(let i=0;i<3;i++){
        const q=pt(x+1.12+.12*i,h,z+.52*i-.47)
        near.box(q.x,q.y,q.z,.33,.047,.33,ink)
        for(let t=0;t<8;t++){
          const v=(n,r,u)=>pt(q.x+r*c(n*pi/4),q.y+u,q.z+r*s(n*pi/4))
          near.panel(v(t,.14,.047),v(t+1,.14,.047),v(t+1,.022,.467),v(t,.022,.467),0xf67129)
          near.panel(v(t,.092,.225),v(t+1,.092,.225),v(t+1,.071,.298),v(t,.071,.298),shell)
        }
      }
    }
    for(let j=0;j<68;j++){
       const place=(u,v,b)=>row(j,22.48+v,Y+.08+b,u)
       near.panel(place(0,0,0),place(1,0,0),place(1,0,.073),place(0,0,.073),slate)
       near.panel(place(.007,0,.073),place(.993,0,.073),place(.993,.069,.073),place(.007,.069,.073),shell)
    }
    // Applied lane numbers, relay take-over lines and staggered starts.
    for(let d of [-1,1]){
      const u=(x,z,h=.128)=>pt(d*x,Y+h,d*z)
      for(let lane=0;lane<5;lane++){
        const x=22.941+.755*lane,z=24.413-2.376*lane
        near.panel(u(x-.242,z+.93),u(x+.242,z+.93),u(x+.242,z+.14),u(x-.242,z+.14),shell,paper+32+lane)
        near.rectangle(x*d,Y+.131,z*d,.66,.091,shell)
        near.rectangle(x*d,Y+.129,-21*d,.66,.099,shell)
        for(let k of [-1,1]){
          near.panel(u(x+.034*k,-5.83),u(x+.28*k,-5.33),u(x+.28*k,-5.17),u(x+.034*k,-5.67),0xf2b642)
        }
      }
      const max=Math.acos(3.7/5.7)
      for(let j=0;j<32;j++){
        const p=(i,r)=>u(s(-max+i*max/16)*r,31.4-c(-max+i*max/16)*r,.149)
        near.panel(p(j,5.682),p(j,5.821),p(j+1,5.821),p(j+1,5.682),shell)
      }
      for(let e of [-1,1])for(let j=0;j<10;j++){
        const p=(i,r)=>u(e*(18-c(i*pi/20)*r),38.5-s(i*pi/20)*r,.151)
        near.panel(p(j,.831),p(j,.951),p(j+1,.951),p(j+1,.831),shell)
      }
    }
    for(let n=-6;n<6;n++)fixed.rectangle(0,Y+.094,(n+.5)*79/12,37,79/12,n%2?0x479049:0x57994e,pitch)
    for(let j=0;j<68;j++)fixed.panel(track(j,22.52,Y+.08),track(j,26.43,Y+.08),track(j+1,26.43,Y+.08),track(j+1,22.52,Y+.08),0xb14e39,rubber)
 }
 function school(){
   const red=id===5?0x13766b:id===6?orange:id===7?0x815b79:0x943e32
   for(let q=0;q<2;q++){
     if(q===0&&(id===6||id===7))continue
     const x=q?21.4:1.75,z=.58
     const tint=q===0?0x387785:id%2?0x668544:0x9c5540
     const deck=Y+.085
     fixed.rectangle(x,deck+.008,z,17.04,31.95,tint,rubber)
     if(id===5&&q===1)near.panel(pt(x-6,deck+.079,z),pt(x+6,deck+.079,z),pt(x+6,deck+1.011,z),pt(x-6,deck+1.011,z),ink,rope,119,11)
     // The two entrances are set into side panels. Fine woven wire fades
     // out at a distance but the rails keep the enclosure legible.
     const fence=(x,z,dx,dz,length,n,h)=>{
       const p=(v,y)=>pt(x+v*dx,deck+y,z+v*dz)
       for(let i=0;i<=n;i++){
          const k=i*length/n
          near.beam(p(k,0),p(k,h+.04),.071,teal)
          const v=p(k,0);post(v.x,v.z,Y,.311,.181,iron)
       }
       near.panel(p(0,.122),p(length,.122),p(length,h),p(0,h),0x134a47,mesh,length*8,h*8)
       near.beam(p(0,h),p(length,h),.058,teal)
       near.beam(p(0,.121),p(length,.121),.071,teal)
       if(h>3)near.beam(p(0,1.895),p(length,1.895),.039,teal)
     }
     for(let d of [-1,1]){
       fence(x-8.5,z+15.814*d,1,0,17,7,3.73)
       for(let k of [-1,1])fence(x+8.5*d,z+1.437*k,0,k,14.275,6,2.387)
       if(id===5&&q===1)continue
       const back=z+13.04*d
       near.box(x,Y+3.107,back-.105*d,.756,.055,.067,red)
       near.box(x,Y+3.654,back-.105*d,.756,.045,.067,red)
       for(let f of [-1,1])near.box(x+f*.355,Y+3.149,back-.105*d,.039,.506,.067,red)
       const postZ=z+14.91*d
       near.box(x,Y+.093,postZ,.493,.349,.492,0x15404b)
       near.box(x,Y+.438,postZ,.37,1.55,.378,tint)
       for(let k=0;k<12;k++){
         const ring=(n,r,h)=>pt(x+r*c(n*pi/6),Y+h,z+d*12.64+r*s(n*pi/6))
         near.panel(ring(k,.173,2.84),ring(k+1,.173,2.84),ring(k+1,.273,3.153),ring(k,.273,3.153),shell,mesh,1,3)
       }
       // Short corner arcs and free-throw markings.
       for(let j=0;j<22;j++){
         const ring=(i,r)=>pt(x+c(i*pi/22)*r,Y+.152,z+(12.64-s(i*pi/22)*r)*d)
         near.panel(ring(j,6.71),ring(j,6.787),ring(j+1,6.787),ring(j+1,6.71),shell)
       }
       for(let f of [-1,1]){
         near.rectangle(x+f*6.748,Y+.152,z+13.306*d,.081,1.36,shell)
         for(let j=0;j<4;j++)near.rectangle(x+f*2.64,Y+.152,z+d*(9.334+j*.914),.371,.086,shell)
       }
     }
   }
   // High clerestory blinds and roof strips above the clock-tower foyer.
   for(let d of [-1,1]){
     for(let k=0;k<11;k++){
       const x=-13.73+3.286*k,z=30.25+7.344*d
       near.box(x,Y+9,z,.131,2.421,.142,iron)
       near.box(x,Y+.19,z,.194,8.726,.148,ice)
       near.box(x,Y+2.62,z,2.597,3.651,.102,blue)
       near.box(x,Y+2.76,z+.071*d,2.376,3.369,.076,0x438191)
       for(let j=0;j<3;j++)near.box(x,Y+3.38+.893*j,z+.114*d,2.45,.056,.043,slate)
       near.box(x,Y+2.584,z+.164*d,2.771,.149,.36,ice,0,true)
     }
     for(let j=0;j<2;j++)near.box(3,Y+9.93+j*.718,30.25+7.268*d,36.336,.068,.076,iron)
   }
   const y=Y+4.1*(id===6?3:4)+.73
   for(let i=0;i<5;i++){
     const x=-28.82+i*1.88
     for(let j=0;j<6;j++){
       const z=-12.47+j*4.98
       near.box(x,y,z,1.354,.225,3.713,slate)
       const p=(u,v)=>pt(x+u*1.603,y+.49+.33*u,z+v*4.715)
       near.panel(p(-.5,-.5),p(.5,-.5),p(.5,.5),p(-.5,.5),0x234965)
       for(let k=-2;k<=2;k++)near.beam(p(-.5,k*.241),p(.5,k*.241),.037,slate)
       for(let k of [-.5,0,.5])near.beam(p(k,-.5),p(k,.5),.046,ice)
     }
   }
   // Equipment locker between the classroom and court access.
   const X=13.42,Z=-17.86
   near.box(X,Y,Z,5.15,2.157,1.745,0x336461)
   near.box(X,Y+2.157,Z,5.36,.135,1.962,ice,0,true)
   for(let j=0;j<8;j++){
     const x=X-2.201+.634*j
     near.box(x,Y+.103,Z+.881,.581,1.984,.108,j%2?teal:mint)
     near.box(x+.211,Y+.951,Z+.986,.057,.226,.06,ice)
     for(let k=0;k<3;k++)near.box(x,Y+1.701+.057*k,Z+.949,.31,.017,.021,ink)
   }
   near.panel(pt(X-1.41,Y+1.677,Z+.991),pt(X+1.41,Y+1.677,Z+.991),pt(X+1.41,Y+2.156,Z+.991),pt(X-1.41,Y+2.156,Z+.991),shell,paper+12)
   for(let j=0;j<2;j++){
     const x=18.36+j*2.57
     near.box(x,Y,-17.767,2.27,.173,1.34,teal)
     for(let s of [-1,1])for(let k of [-1,1])post(x+s*1.089,-17.767+k*.639,Y+.17,.767,.07,iron)
     for(let d of [-1,1]){
       near.box(x,Y+.894,-17.767+d*.637,2.19,.067,.071,iron)
       near.panel(pt(x-1.087,Y+.173,-17.767+d*.637),pt(x+1.087,Y+.173,-17.767+d*.637),pt(x+1.087,Y+.895,-17.767+d*.637),pt(x-1.087,Y+.895,-17.767+d*.637),slate,mesh,16,6)
     }
     for(let k=0;k<5;k++){
       const q=x-.867+.415*k,h=.14+.012*k
       near.box(q,Y+.173,-17.601,.305,.047,.305,ink)
       for(let i=0;i<6;i++){
         const con=(j,r,y)=>pt(q+r*c(j*pi/3),Y+y,-17.601+r*s(j*pi/3))
         near.panel(con(i,.14,.217),con(i+1,.14,.217),con(i+1,.024,h+.47),con(i,.024,h+.47),orange)
       }
     }
   }
 }
 function park(){
   springGardens(T,clock,lights,skin,kit,near,attach,id,Y)
   promenadeShoal(T,id,Y,skin,kit,clock,lights,attach)
   pondBotany(T,near,id,sector,Y)
   gardenIslet(T,fixed,near,id,Y)
   if([32,33,35,36].includes(id)){
     const pair=[true,false].map(fine=>{
       const m=new T.Mesh(tidalMetalwork(T,id,Y,fine),kit.mat)
       m.name=(id===32||id===36?'潮汐星仪':'青珐琅 · 睡莲')+' '+id
       m.userData.sunCast=true;m.receiveShadow=true
       return m
     })
     attach(...pair,'庭院雕塑',562)
   }
   const phase=sector*1.16,tone=sector%2?0x176560:0x276b5f
   const p=(angle,r,h)=>{
      const d=r*(1+.08*c(4*angle+phase)+.058*s(3*angle+.7*phase))
      return pt(18.87*c(angle)*d,Y+h,-22.6*s(angle)*d)
   }
   const lawnEdge=[[34.19,43],[38,39.19],[38,-39.19],[34.19,-43],[-34.19,-43],[-38,-39.19],[-38,39.19],[-34.19,43]]
   for(let i=0;i<8;i++){
     const a=lawnEdge[i],b=lawnEdge[(i+1)%8]
     fixed.panel(pt(0,Y+.016,0),pt(a[0],Y+.016,a[1]),pt(b[0],Y+.016,b[1]),null,0x679644,lawn)
     const start=pt(a[0],Y+.034,a[1]),end=pt(b[0],Y+.034,b[1])
     if(i%2)for(let edge of [0,.54])near.beam(start.clone().lerp(end,edge),start.clone().lerp(end,edge+.46),.174,0xb4b3a4,stone,.079)
     else near.beam(start,end,.177,0xb4b3a4,stone,.079)
   }
   for(let i=0;i<52;i++){
     const a=tau*i/52,b=tau*(i+1)/52
     fixed.panel(pt(0,Y+.081,0),p(a,1.015,.081),p(b,1.015,.081),null,tone,water+.24)
     // Cattails gather in patches; keep clear of the footbridge and fountain.
     if(i%26<2||i%26>23||s(a*7+id)-c(a*2)>.61)continue
     for(let j=0;j<6;j++){
       const rad=a+(b-a)*rng(),g=p(rad,.938+.052*rng(),.069)
       const w=.023+.051*rng(),h=.35+rng()*.617
       for(let n=0;n<5;n++){
         const theta=n*1.349+.22*rng(),dx=c(theta)*w,dz=s(theta)*w
         near.panel(pt(g.x-dx,g.y,g.z-dz),pt(g.x+dx,g.y,g.z+dz),pt(g.x+dz*3.47,g.y+h*(.54+.137*n),g.z-3.47*dx),null,n%2?0x8ba04c:0x49713e,0,1,1,.36)
       }
       if(j%2)continue
       if(i%3!==0){
         const g=p(rad,.819+.096*rng(),.092),r=.129+.267*rng()
         const at=(i,r,h)=>pt(g.x+r*c(i*pi*.222+rad),g.y+h,g.z+r*s(i*pi*.222+rad))
         for(let k=0;k<8;k++){
           near.panel(g,at(k,r,.021),at(k+1,r,.023),null,k%2?0x519556:0x468850)
           if(i%5===0&&j===2)near.panel(at(k,.021,.014),at(k+1,.027,.018),at(k+.47,.091,.148),null,k%2?0xf8ece2:0xeb8dab)
         }
       }
       post(g.x,g.z,g.y,h+.16,.023,0x759535)
       post(g.x,g.z,g.y+h+.13,.244,.052,id===35?0xe39fad:0x854727)
     }
   }
   for(let d of [-1,1]){
     // Slatted seats are independently weathered.
     for(let k=0;k<3;k++)for(let j=0;j<6;j++){
       const x=27.72*d,z=d*(6.58+k*3.37)
       near.box(x-.341+j*.137,Y+.48,z,.119,.031,3.112,j%2?0xaa6940:0xcf8c5b,ply)
       near.box(x+.271*d,Y+.507+j*.062,z,.024,.054,3.107,j%2?0xb37147:0x9b5c3a,ply)
     }
     for(let j=0;j<2;j++){
       const x=(29.42+j*.781)*d,z=5.47*d
       post(x,z,Y+.019,.865,.693,j?teal:iron)
       near.box(x,Y+.829,z,.76,.071,.748,ice)
       near.box(x,Y+.861,z,.446,.045,.264,ink)
       near.box(x-.362*d,Y+.609,z,.051,.151,.537,j?0x51b4a5:0xe3aa53)
     }
     // A set of low irregular beds softens each otherwise rectilinear edge.
     for(let side of [-1,1])for(let k=0;k<7;k++){
       const x=(34.43+1.33*c(k*2.94+id))*d,z=side*(15.36+k*3.513)
       if(z>0&&d>0&&k>3||z<0&&d<0&&k>3)continue
       const hue=[0xd85071,0xf3ad47,0xd078a1,0xfcf4e6,0x9180cf][(k+sector)%5]
       const ring=(j,y,r=.92)=>pt(x+.983*r*c(j*tau/11),Y+y,z+1.347*r*s(j*tau/11))
       for(let j=0;j<11;j++){
         near.panel(pt(x,Y+.042,z),ring(j,.038),ring(j+1,.038),null,0x66593f,soil)
         const q=ring(j,.044,.55+.51*rng())
         const b=ring(j+.54,.049,.23+.63*rng()),off=.167+.106*rng()
         const flower=(n,f=.0,h=0)=>pt(b.x+f*c(n*tau/5),b.y+off+h,b.z+f*s(n*tau/5))
         for(let n=0;n<5;n++){
           near.panel(pt(b.x,b.y,b.z),flower(n,.313,-.031),flower(n+1,.306,-.028),null,n%2?0x487641:0x679b53,0,1,1,.35)
           if(n%2||j%2)continue
           const l=flower(n+.5,.117,.033+.146*rng())
           near.panel(l,pt(l.x-.079,l.y+.049,l.z-.043),pt(l.x+.025,l.y+.073,l.z-.127),pt(l.x+.073,l.y+.031,l.z+.067),hue)
         }
         if(!(j%2))near.panel(pt(b.x-.024,b.y,b.z),pt(b.x+.053,b.y,b.z),flower(0,.089,.153),null,0x587343)
         for(let n=0;n<2;n++){
           const h=.206+rng()*.354
           near.panel(pt(q.x-.083,q.y,q.z),pt(q.x+.086,q.y,q.z),pt(q.x+(.5-rng())*.324,q.y+h,q.z+(.5-rng())*.413),null,n?0x7aab49:0x497333)
         }
       }
     }
   }
 }

 function swimming(){
    // Half-submerged segmented floats. The shell is lightweight; individual
    // ridges are filtered in the material when the camera steps away.
    if(!kit.floats){
      const f=layer()
      for(let j=0;j<11;j++){
        const x=-13.5+j*2.5,accent=j<3||j>7?0x365795:0xf8cd32
        const q=(a,i)=>pt(x+.089*c(a*pi/6),Y+.419+.089*s(a*pi/6),2.5*i)
        for(let i=-10;i<10;i++){
           const col=i<-8||i>=8?0xfe6c3a:i%2?0xeaeae4:accent
           for(let k=0;k<6;k++){
             f.panel(q(k,i),q(k,i+1),q(k+1,i+1),q(k+1,i),col,15,2.5,.167,.982,2.5*i,k/6)
           }
        }
      }
      kit.floats=f.finish()
    }
    const ropes=new T.Mesh(kit.floats,kit.mat)
    ropes.name='泳道分隔浮标 · '+id
    ropes.receiveShadow=true
    attach(ropes,null,'泳道浮标',778)
    fixed.rectangle(-1,Y+.397,0,25,50,0x08859d,water)
    fixed.rectangle(25,Y+.36,12,13.23,23.07,0x29aec6,water+(id===4?.048:0))
    const accent=id===4?0xd97e4e:0x16859d
    for(let d of [-1,1]){
      for(let k=0;k<10;k++){
        const x=-20.41-k*1.13,y=Y+7.19+.46*k
        for(let j=0;j<44;j++){
          seatSet(pt(x,y,d*(1.62+.621*j)),pt(0,0,1),k%3?0x286d9e:accent)
        }
      }
      const a=(k,z)=>pt(-19.93-k*1.13,Y+7.19+.46*k,z)
      for(let z of [29.106*d,.516*d]){
        for(let k=0;k<10;k++){
          const p=a(k,z)
          near.beam(p,p.clone().add(pt(0,1.024,0)),.057,iron)
        }
        for(let v of [.59,1.028])near.beam(a(0,z).add(pt(0,v,0)),a(9,z).add(pt(0,v,0)),.049,ice)
      }
      for(let j=0;j<10;j++){
        const x=-12.25+2.5*j
        near.panel(pt(x-d*.229,Y+.443,d*25.378),pt(x+d*.229,Y+.443,d*25.378),pt(x+d*.229,Y+.819,d*25.378),pt(x-d*.229,Y+.819,d*25.378),shell,paper+16+j)
        near.box(x,Y+.47,d*26.17,.602,.135,.286,slate)
        near.beam(pt(x-.227,Y+.463,d*25.939),pt(x-.227,Y+.457,d*26.261),.051,slate)
        near.beam(pt(x+.227,Y+.463,d*25.939),pt(x+.227,Y+.457,d*26.261),.051,slate)
        near.box(x,Y+.307,d*26.232,.627,.155,.053,iron)
      }
      near.rectangle(-1,Y+.334,d*26.93,24.83,.162,slate,stone)
      for(let k=0;k<68;k++)near.rectangle(-13.2+.363*k,Y+.346,d*26.93,.063,.179,ink)
      for(let q of [-1,1]){
        const x=-1+12.985*q,z=22.481*d
        for(let side of [-1,1]){
          const arc=t=>pt(x+.432*q*c(t),Y+.396+.627*s(t),z+side*.344)
          for(let m=0;m<7;m++)near.beam(arc(m*pi/7),arc((m+1)*pi/7),.046,shell)
        }
        near.box(x+.433*q,Y+.312,z,.107,.19,.817,slate)
      }
      // Two elevated rescue stations flank the four timber deck benches.
      // Keep a clear route between the 1.35 m pool and the first support.
      for(const z0 of [2.47,7.06]){
        const x0=14.75,z=z0*d
        for(let u of [-1,1]){
          near.box(x0,Y+.316,z+u*1.177,.741,.313,.118,0x577481,14)
          near.box(x0+.33,Y+.626,z+u*1.177,.091,.514,.097,slate,14)
          near.box(x0,Y+.309,z+u*1.177,.826,.052,.196,iron)
        }
        for(let k=0;k<5;k++){
          near.box(x0-.329+k*.154,Y+.643,z,.139,.058,3.11,k%2?0xa86541:0xbc744d,ply,true)
          if(k<3)near.box(x0+.264,Y+.778+k*.121,z,.061,.106,3.113,k%2?0xb06e42:0x995b3c,ply,true)
        }
      }
      {
       const x=14.077,z=d*14.33
       near.box(x,Y+.317,z,1.42,.093,2.16,0xb2b4ad)
       for(let s of [-1,1])for(let t of [-1,1])near.box(x+.47*s,Y+.416,z+.454*t,.084,1.372,.089,ice)
       near.box(x,Y+1.781,z,1.264,.209,1.167,0x306999)
       near.box(x+.483,Y+1.945,z,.156,.826,1.189,accent)
       for(let n=0;n<4;n++)near.box(x-.476,Y+.637+n*.288,z,.188,.065,1.13,shell)
       {
         const a=(m,r)=>pt(x-.711,Y+1.228+r*s(m*pi/12),z+r*c(m*pi/12))
         for(let m=0;m<24;m++)near.panel(a(m,.371),a(m,.269),a(m+1,.269),a(m+1,.371),m%6<2?shell:orange)
       }
      }
      // Flush tile lines and the sole near edge of the shallow teaching basin.
      near.rectangle(25+6.88*d,Y+.285,12,.14,23.47,slate)
      for(let k=0;k<5;k++)near.rectangle(25+7.55*d,Y+.296,5+3.678*k,.695,2.145,0xd49b68,ply)
    }
    for(let j=-1;j<=1;j++){
      const x=11.95,z=16.33*j
      near.box(x,Y+.309,z,.077,.379,1.83,blue,base,true)
      near.panel(pt(x+.044,Y+.308,z+.86),pt(x+.044,Y+.308,z-.86),pt(x+.044,Y+.656,z-.86),pt(x+.044,Y+.656,z+.86),shell,paper+10)
    }
 }
 // An emergency ambulance and a patient shuttle share one geometry across all
 // four clinics. Vehicle coordinates face -Z, front wheels are steered straight.
 function vans(){
   if(kit.vans)return kit.vans
   const g=layer(),coat=12,tinted=13,trim=14,glass=0x123044,gasket=0x1b2532,
     nickel=0xc1cdd1,clinicBlue=0x0079c9,white=0xf3f6f4
   for(let d of [-1,1]){
     const spot=(x,y,z)=>pt(21.09+d*x,Y+.118+y,d*(21+z))
     const line=(a,b,w,col=iron,type=trim,h=w)=>g.beam(a,b,w,col,type,h)
     const block=(x,y,z,w,h,l,col=white,mode=coat)=>g.box(21.09+d*x,Y+.118+y,d*(21+z),w,h,l,col,mode,true)
     const panel=(a,b,c,e,col=white,tag=coat,ao=.8)=>g.panel(a,b,c,e,col,tag,1,1,ao)
     const stripe=d>0?0xcf2823:0x097d7c
     const rescue=d>0?0xe52f1c:0x2aaca3
     const edge=d>0?0xffd64f:0x89d8c2
     const top=d>0?2.584:2.462
     // An octagonal section with a chamfered nose, angled windscreen, and
     // a double fillet on the high roof. Coordinates are ordered rear first.
     function loop([y,x,v,b,r]){
       return [[x-r,b],[-x+r,b],[-x,b-r],[-x,v+r],[-x+r,v],
              [x-r,v],[x,v+r],[x,b-r]].map(([a,z])=>spot(a,y,z))
     }
     function coach(levels,cap){
       let last
       for(const item of levels){
         const A=loop(item),wall=item[5]
         if(last)for(let k=0;k<8;k++){
           const f=(k+1)%8
           panel(last[k],last[f],A[f],A[k],wall,item[6]||coat,item[7]||.99)
         }
         last=A
       }
       if(cap){
         const mid=last[0].clone().lerp(last[4],.5)
         for(let i=0;i<8;i++)panel(mid,last[i],last[(i+1)%8],null,cap)
       }
     }
     // Shadow beneath the running boards, wheel wells and chassis.
     g.rectangle(21.09,Y+.123,d*21,2.22,5.384,0x24313d)
     coach([[.235,.985,-2.721,2.753,.236],
            [.322,1.096,-2.83,2.82,.19,iron,trim,.65],
            [.438,1.125,-2.846,2.815,.18,white,coat,.55],
            [.746,1.125,-2.85,2.817,.182,white],
            [.804,1.127,-2.85,2.817,.18,stripe],
            [.853,1.126,-2.824,2.818,.181,white],
            [1.018,1.125,-2.792,2.817,.18,stripe],
            [1.121,1.104,-2.631,2.814,.186,white]],white)
     coach([[1.117,1.105,-2.636,-.764,.166],
            [1.231,1.091,-2.43,-.754,.159,white],
            [2.081,1.039,-1.861,-.75,.132,glass,tinted],
            [2.145,1.04,-1.85,-.75,.14,white],
            [2.241,.974,-1.753,-.748,.122,white],
            [top-.088,.923,-1.352,-.751,.081,white]],white)
     coach([[1.118,1.111,-1.018,2.812,.149],
            [2.137,1.111,-1.012,2.81,.145,white,coat,.92],
            [top-.157,1.087,-1.293,2.781,.124,white],
            [top-.066,1.052,-1.312,2.741,.116,white],
            [top,.964,-1.265,2.687,.089,white]],white)
     // Condenser on a separate sprung mounting, slats, two light bars.
     block(0,top,.486,1.306,.085,1.138,slate)
     block(0,top+.073,.486,1.401,.127,1.251,white)
     for(let i=0;i<7;i++)block(0,top+.201,.196+i*.095,1.065,.018,.048,iron,trim)
     block(0,top,-.941,1.603,.056,.28,gasket,trim)
     block(0,top+.051,-.947,1.537,.121,.26,0xceeeff)
     block(0,.261,2.894,1.93,.106,.254,gasket,trim)
     block(0,.363,-2.85,1.162,.436,.081,gasket,trim)
     for(let j=0;j<4;j++)block(0,.397+j*.11,-2.899,1.083,.021,.024,j===3?nickel:slate,trim)
     block(0,.829,-2.823,.954,.061,.082,white)
     block(0,.465,-2.929,.528,.18,.041,blue)
     panel(spot(-.252,.481,-2.957),spot(.252,.481,-2.957),spot(.252,.628,-2.957),spot(-.252,.628,-2.957),shell,paper+31)
     block(0,.24,-2.848,1.606,.082,.096,gasket,trim)
     block(0,.648,2.832,.028,1.677,.032,slate)
     for(const u of [-1,1]){
       const at=(x,y,z)=>spot(u*x,y,z)
       block(u*.556,top+.052,-.954,.513,.126,.27,d>0?rescue:clinicBlue,lamp)
       block(u*.841,.576,-2.833,.45,.174,.086,iron,trim)
       block(u*.811,.651,-2.885,.344,.059,.026,0xfce7ad,lamp)
       block(u*.97,.608,-2.873,.076,.138,.031,0xffaa34,lamp)
       block(u*.69,.422,-2.892,.106,.069,.021,nickel,trim)
       block(u*.81,.332,2.778,.186,.648,.102,gasket,trim)
       for(let j=0;j<3;j++)block(u*.81,.377+j*.186,2.84,.139,.159,.039,[0xff4e2c,0xe2e6dc,0xff9934][j],j===0?lamp:trim)
       // Rear loading doors, edge seals, inner glazing, hinges and steps.
       block(u*.417,1.309,2.807,.719,.731,.044,gasket,trim)
       block(u*.417,1.371,2.838,.62,.606,.023,glass,tinted)
       block(u*.14,1.099,2.836,.173,.079,.036,iron,trim)
       block(u*.863,.381,2.821,.027,1.888,.029,slate,trim)
       for(let y of [.653,1.912])block(u*.864,y,2.843,.077,.149,.032,nickel,trim)
       // Door rails on the cab and rear body; the cab has a sloped A-pillar.
       const trimLine=(x,y,z,h,r=.021,col=iron)=>line(at(x,y,z),at(x,h,z),r,col)
       for(let z of [-1.046,-.636,.711,2.367])trimLine(1.133,.442,z,1.133,.016)
       trimLine(1.121,1.127,-.66,2.129,.013,slate)
       trimLine(1.12,1.122,.711,2.13,.013,slate)
       trimLine(1.12,1.126,2.388,2.133,.016,slate)
       line(at(1.134,.549,.723),at(1.134,.549,2.372),.026,iron)
       line(at(1.124,2.123,-.672),at(1.124,2.123,2.41),.034,iron)
       line(at(1.128,2.148,-.687),at(1.128,2.148,2.453),.021,nickel)
       line(at(1.087,1.215,-2.263),at(1.026,2.083,-1.753),.075,white,coat)
       line(at(1.083,1.231,-1.862),at(1.038,2.069,-1.73),.025,gasket)
       line(at(1.09,1.205,-1.117),at(1.043,2.071,-1.113),.052,gasket)
       line(at(1.102,1.241,-2.254),at(1.102,1.241,-1.072),.042,gasket)
       line(at(1.094,1.234,-2.199),at(1.319,1.383,-2.215),.054,gasket)
       block(1.337*u,1.351,-2.214,.161,.354,.156,gasket,trim)
       block(1.337*u,1.387,-2.121,.122,.246,.029,nickel,tinted)
       block(1.082*u,1.122,-1.328,.115,.066,.237,iron,trim)
       block(1.131*u,1.127,.94,.074,.066,.23,iron,trim)
       line(at(1.136,.608,-1.151),at(1.136,.608,1.118),.044,edge,coat)
       block(1.121*u,1.378,1.56,.032,.66,1.414,gasket)
       block(1.143*u,1.416,1.56,.018,.575,1.337,glass,tinted)
       line(at(1.159,1.456,.916),at(1.159,1.456,2.199),.022,ice)
       // Reflective medical stripes and the service insignia.
       block(1.119*u,1.285,-.033,.039,.769,.245,stripe)
       block(1.127*u,1.541,-.033,.047,.245,.766,stripe)
       panel(at(1.124,1.103,1.014),at(1.124,1.103,2.237),at(1.124,1.311,2.237),at(1.124,1.311,1.014),white,paper+(d>0?28:29))
       for(let z of [-.772,.037,.872,2.28])block(1.112*u,2.291,z,.062,.066,.122,0xffba42,lamp)
       for(let m=0;m<10;m++){
         if(m===0||m===9)continue
         block(1.136*u,.797,m*.478-2.178,.021,.167,.205,edge)
       }
       // Front fog lamps and wiper blades sit on the outer face of the glass.
       line(at(.148,1.286,-2.424),at(.559,1.404,-2.338),.024,gasket)
       line(at(.091,1.389,-2.343),at(.839,1.432,-2.318),.032,gasket)
       // The two raised arches are concentric with the tyres. The rim, spokes
       // and hub sit on separate lips so the metallic highlights move at a walk.
       for(let z of [-1.776,1.805]){
         const wheel=(i,r,x)=>at(x,.378+r*s(i*tau/20),z+r*c(i*tau/20))
         const band=(i,a,b,r,h,col,mode=trim)=>panel(wheel(i,a,r),wheel(i+1,a,r),wheel(i+1,b,h),wheel(i,b,h),col,mode)
         for(let i=0;i<20;i++){
           band(i,.374,.374,.934,1.17,0x232834)
           band(i,.374,.335,1.17,1.213,0x15191f)
           band(i,.335,.236,1.213,1.211,0x1d2128)
           band(i,.236,.195,1.211,1.214,0xbfc8ca)
           band(i,.195,.073,1.214,1.209,i%2?nickel:iron)
           panel(wheel(i,.074,1.226),wheel(i+1,.074,1.226),wheel(i,.0,1.226),null,nickel,trim)
           if(i<10){
             band(i,.391,.461,1.176,1.166,gasket)
             band(i,.461,.461,1.166,1.119,nickel)
           }else if(i===10||i===19){
             const v=i===10?-1:1
             block(1.162*u,.219,z+.424*v,.069,.164,.08,gasket,trim)
           }
         }
       }
     }
   }
   return kit.vans=g.finish()
 }
 function hospital(){
   const vansMesh=new T.Mesh(vans(),kit.mat)
   vansMesh.name='急救与门诊转运 · '+id
   vansMesh.receiveShadow=vansMesh.castShadow=true
   attach(vansMesh,null,'门诊转运',254)
   for(let d of [-1,1]){
      const z=d*21
      for(let u of [-1,1]){
        // Recessed ceiling bays. Lights and brackets never hang below 3.7 m.
        for(let j=0;j<9;j++){
          const x=17.14+.916*j
          near.box(x,Y+4.135,z+3.51*u,.108,.115,6.861,0x3a4c54,14,true)
        }
        near.box(20.777,Y+4.064,z+3.975*u,7.83,.076,.457,ink,14,true)
        near.box(20.777,Y+4.025,z+3.975*u,7.681,.046,.278,0xfff8dc,lamp,true)
        near.box(20.777,Y+4.052,z+6.887*u,8.06,.143,.163,slate,14,true)
        const x=24.618,v=z+6.805*u
        near.box(x,Y+.11,v,.414,.43,.42,iron)
        for(let k=0;k<3;k++)near.box(x,Y+.412+k*.191,v,.379,.082,.371,0xffc55d)
        near.box(x,Y+1.463,v,.356,.292,.38,0x1e3941)
        near.box(x+.187,Y+1.496,v,.041,.206,.261,d===1?0xe36d52:mint,lamp)
        near.beam(pt(x,Y+3.149,v),pt(x,Y+4.159,v-.962*u),.128,slate,14)
        near.beam(pt(x,Y+3.312,v),pt(x-.947,Y+4.155,v),.106,iron,14)
        // Directional curb markings: yellow hatching by the off-loading side.
        const x0=21.09,z0=z+3.621*u
        for(let k=0;k<7;k++){
          const x=x0-1.787+.486*k
          near.panel(pt(x,Y+.136,z0),pt(x+.096,Y+.136,z0),pt(x+.482,Y+.136,z0+.522*u),pt(x+.386,Y+.136,z0+.522*u),0xcaaa4c)
        }
        near.rectangle(x0-.157,Y+.14,z0+.62*u,4.278,.076,0xf4c546)
      }
      // Sterile supply lockers and an unoccupied wheeled transport chair.
      for(let n=0;n<3;n++){
        const x=17.031+.628*n,v=z+5.906*d
        near.box(x,Y+.115,v,.589,1.741,.657,0xd7e4e4)
        near.box(x,Y+.298,v-.334*d,.487,1.221,.033,0x7b9697)
        near.box(x+.155,Y+.865,v-.377*d,.043,.218,.055,iron)
        for(let k=0;k<3;k++)near.box(x,Y+1.586+k*.061,v-.338*d,.343,.017,.038,slate)
      }
      const x=20.006,b=Y+.113,v=z+5.124*d
      for(let j of [-1,1]){
        const q=x+.344*j
        const ring=(i,r)=>pt(q,b+.295+r*s(i*pi/8),v+.246*d+r*c(i*pi/8))
        for(let i=0;i<16;i++){
          near.panel(ring(i,.295),ring(i+1,.295),ring(i+1,.253),ring(i,.253),ink)
          if(i%2===0)near.beam(ring(0,0),ring(i,.251),.012,ice)
        }
        near.beam(pt(q,b+.295,v+.246*d),pt(q,b+1.057,v+.365*d),.045,ice,14)
        near.beam(pt(q,b+1.057,v+.365*d),pt(q,b+1.057,v+.519*d),.052,ink)
        near.beam(pt(q,b+.461,v+.203*d),pt(q,b+.137,v-.312*d),.041,slate,14)
        near.box(q,b,v-.327*d,.097,.139,.158,ink)
      }
      near.box(x,b+.427,v,.695,.07,.543,blue,14,true)
      near.box(x,b+.501,v+.319*d,.656,.463,.086,blue,14,true)
      near.box(x,b+.134,v-.45*d,.701,.062,.301,iron,14,true)
   }

   // All equipment sits beneath the existing canopy, on the pedestrian
   // side of the drop-off. The air transfer apron remains clear.
   for(let d of [-1,1]){
     const centerZ=21*d
     for(let k of [-1,1]){
       const z=centerZ+6.05*k
       near.beam(pt(15.343,Y+3.86,z),pt(24.557,Y+3.86,z),.101,slate)
       near.box(20.92,Y+3.773,z,5.141,.096,.173,0xfff0dc,lamp,true)
       near.box(24.562,Y+.127,z+.754*k,.427,.627,.43,ink)
       near.box(24.562,Y+.767,z+.754*k,.404,.119,.384,0xfaa03f)
     }
     for(let j=0;j<4;j++){
       const x=19.234+j*1.579
       near.box(x,Y+4.671,centerZ,1.426,.043,12.461,0x578297)
       for(let f=0;f<=5;f++)near.box(x,Y+4.72,centerZ-6.23+f*2.487,1.443,.077,.064,ice)
     }
     // Painted curb marks are outside both the vehicle channel and the door path.
     for(let k of [-1,1]){
       const z=centerZ+3.217*k
       near.rectangle(21.453,Y+.135,z,4.633,.093,shell)
       near.rectangle(23.812,Y+.131,z-.28*k,.104,.64,0xf0b538)
     }
     for(let j=0;j<2;j++){
       const x=18.46+.872*j,z=centerZ-5.41*d
       near.box(x,Y+.116,z,.628,.957,.582,d>0?red:mint)
       near.box(x,Y+1.073,z,.686,.091,.665,shell)
       near.box(x,Y+.85,z-.304*d,.42,.107,.037,ice)
     }
   }
   for(let j of [-1,1]){
     const x=3.551,z=j*2.85
     for(let i=0;i<5;i++){
       const p=x+2.672*i
       near.box(p,Y,z,.229,.865,.229,slate)
       near.box(p,Y+.865,z,.224,.114,.224,0xe3f3fa,lamp)
     }
   }
 }
 if(kind==='stadium')stadium()
 if(kind==='school')school()
 if(kind==='park')park()
 if(kind==='pool')swimming()
 if(kind==='hospital')hospital()
 return {root,finish}
}
// Water gardens. Parametric geometry is authored in metres in the same
// handed local frame as the basin. The stream axis, mist, and ripple cells
// share outlets. No billboard represents an entire arc.
function springGardens(T,clock,lights,skin,kit,near,attach,id,Y){
 const tau=2*Math.PI,s=Math.sin,c=Math.cos,V=T.Vector3
 const star=id===32||id===36,lily=id===33||id===35
 const lengthQ=4.02,start=star?2.44:lily?1.38:id===3?.89:1.24
 const maxHeight=star?1.31:lily?1.83:id===3?4.03:3.1
 const surface=Y+.081
 let state=id*107+727
 const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 const at=(r,h,a)=>new V(2.41+r*c(a),surface+h,-10.86+r*s(a))
 function ring(radius,z,r2,z2,c1,tag=7,N=72){
  for(let i=0;i<N;i++){
   const u=i*tau/N,v=(i+1)*tau/N
   near.panel(at(radius,z,u),at(radius,z,v),at(r2,z2,v),at(r2,z2,u),c1,tag,1,1,.78)
  }
 }
 const tile=star?0x597081:lily?0xcfc0a7:0x9eafae
 ring(4.67,-.025,4.67,.143,0x465766)
 ring(4.67,.143,4.629,.171,tile)
 ring(4.629,.171,4.447,.171,tile)
 ring(4.447,.171,4.412,.139,0x7e8c87)
 ring(4.412,.139,4.412,-.018,0x203443)
 ring(4.413,.067,4.413,.079,0xa9e8cd,10)
 ring(start+.168,-.02,start+.168,.053,0x243533,7,54)
 ring(start+.168,.053,start-.168,.053,0x5d726f,7,54)
 ring(start-.168,.053,start-.168,-.01,0x2e363d,7,54)
 if(!lily&&!star){
  ring(.58,.003,.537,.147,0x556363,7,32)
  ring(.537,.147,.45,.212,0xa18157,14,32)
  ring(.45,.212,.02,.234,0x59696b,7,32)
 }
 // Each brass outlet shares its tangent with the water at t = 0.
 function outlet(a,peak){
   const d=at(start,.21,a)
   const u=new V(-s(a),0,c(a)),ax=new V(c(a)*(lengthQ-start),peak*4-.21,s(a)*(lengthQ-start)).normalize()
   const v=ax.clone().cross(u).normalize()
   const p=(i,r,z)=>d.clone().addScaledVector(ax,z).addScaledVector(u,c(tau*i/12)*r).addScaledVector(v,s(tau*i/12)*r)
   for(let i=0;i<12;i++){
    const bead=(r,y,R,w,tint,role)=>near.panel(p(i,r,y),p(i+1,r,y),p(i+1,R,w),p(i,R,w),tint,role)
    bead(.11,-.266,.11,-.103,0x53616d,14)
    bead(.11,-.103,.076,-.087,0x99adad,14)
    bead(.076,-.087,.072,-.024,0xb6894b,14)
    bead(.072,-.024,.064,0,0xdac090,14)
    bead(.064,0,.04,0,0xada77a,14)
    bead(.04,0,.022,-.011,0xa5edfc,10)
   }
 }
 const geometry=new T.BufferGeometry(),P=[],N=[],Q=[],idx=[],droplets=[],seeds=[],tints=[]
 const sectors=9,arcs=54,sides=7
 for(let i=0;i<sectors;i++){
   const a=i*tau/sectors
   const peak=maxHeight*(.943+.057*c(i*4.18879+id*.312))
   const speed=1/Math.sqrt(8*peak/9.81),phase=rand()*73.
   outlet(a,peak)
   const sign=new V(-s(a),0,c(a)),origin=P.length/3
   for(let j=0;j<=arcs;j++){
     const f=j/arcs
     const axis=new V(c(a)*(lengthQ-start),4*peak*(1-2*f)-.21,s(a)*(lengthQ-start)).normalize()
     const cross=axis.clone().cross(sign).normalize()
     const point=at(start+(lengthQ-start)*f,.21*(1-f)+4*peak*f*(1-f),a)
     for(let k=0;k<sides;k++){
       const angle=tau*k/sides,r=sign.clone().multiplyScalar(c(angle)).addScaledVector(cross,s(angle))
       N.push(r.x,r.y,r.z);P.push(point.x,point.y,point.z)
       Q.push(f,phase,speed,angle)
       if(j===0)continue
       const x=origin+(j-1)*sides+k,b=origin+(j-1)*sides+(k+1)%sides
       idx.push(x,b,x+sides,b,b+sides,x+sides)
     }
   }
   for(let k=0;k<153;k++){
    const drop=k<74,scale=rand()**1.65
    droplets.push(start,peak,a)
    seeds.push(rand(),drop?scale+.001:-scale-.001,rand()*tau,speed)
    tints.push(.49+.51*rand(),.011+.034*rand()**2,phase)
   }
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(P,3))
 geometry.setAttribute('normal',new T.Float32BufferAttribute(N,3))
 geometry.setAttribute('currentPath',new T.Float32BufferAttribute(Q,4))
 geometry.setIndex(idx)
 geometry.boundingSphere=new T.Sphere(at(0,1.87,0),6.162)
 const mist=new T.BufferGeometry()
 mist.setAttribute('position',new T.Float32BufferAttribute(droplets,3))
 mist.setAttribute('seed',new T.Float32BufferAttribute(seeds,4))
 mist.setAttribute('chroma',new T.Float32BufferAttribute(tints,3))
 mist.boundingSphere=geometry.boundingSphere
 const uniforms={waterTime:clock,waterNight:lights}
 if(!kit.jet){
  // A finite, uneven stream of refracting water. Reflected sky and narrow
  // highlights alternate with a view of the basin through the jet.
  kit.jet=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.FrontSide})
  kit.jet.customProgramCacheKey=()=>'fountainSheets1'
  kit.jet.onBeforeCompile=p=>{
   skin.attach(p,['reflection'])
   Object.assign(p.uniforms,uniforms)
   p.vertexShader='attribute vec4 currentPath;uniform float waterTime;varying vec3 jetN,jetWorld;varying vec4 jetPhase;\n'+p.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float f=currentPath.x,h=currentPath.y;
    float u=f-waterTime*currentPath.z;
    float ripple=sin(u*83.+h)+.7*sin(u*161.-h+currentPath.w*2.);
    float bulge=sin(14.243*u+7.151*h);
    float t=f*(1.-f);
    float width=.034+.04*t+(.0021+.012*f)*ripple+.0041*bulge;
    vec3 drift=vec3(sin(9.*u+h),.3*cos(h*3.1+waterTime*2.32),sin(12.87*u-h));
    transformed+=normal*width+drift*t*.063;
    jetPhase=vec4(u,h,f,bulge);
    jetN=mat3(modelMatrix)*normal;
    jetWorld=(modelMatrix*vec4(transformed,1.)).xyz;
   `)
   p.fragmentShader='uniform float waterTime,waterNight; varying vec3 jetN,jetWorld;varying vec4 jetPhase;\n'+p.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 dir=cameraPosition-jetWorld;
    float distanceToEye=max(.04,length(dir));
    dir/=distanceToEye;
    float t=jetPhase.x,h=jetPhase.y,f=jetPhase.z;
    vec3 roughness=sin(jetN.zxy*4.+jetN*1.3+t*vec3(463.,641.,504.)+h*vec3(.23,.53,.161));
    vec3 N=normalize(jetN+(.034+.162*f)*roughness
      +(.028+.13*f)*vec3(sin(202.*t+3.*h),sin(139.1*t+1.24*h),sin(207.4*t-h)));
    vec3 ref=reflect(-dir,N);
    vec3 reflected=districtReflection(jetWorld,ref,2.34);
    float spec=pow(max(0.,dot(ref,uDistrictSun)),96.);
    float edge=pow(1.-clamp(dot(N,dir),0.,1.),2.);
    float wave=.5+.5*cos(t*57.+h+.87*cos(178.2*t-h));
    float broken=smoothstep(.164,.943,f);
    float mist=broken*wave*wave*clamp(.9+roughness.y*.358,0.,1.);
    float gaps=1.-.86*broken*smoothstep(.21,.82,-jetPhase.w+.36*roughness.z-.38*wave);
    float night=clamp(waterNight,0.,1.);
    vec3 liquid=mix(vec3(.21,.517,.661),vec3(.024,.208,.344),night);
    vec3 tint=mix(vec3(.67,.83,.91),vec3(.31,.89,1.02),night);
    vec3 scatter=tint*(.106+.671*mist+.298*edge+.051*wave);
    float foot=exp2(-7.01*f)+exp2(-8.7*(1.-f));
    diffuseColor.rgb=liquid*.39+reflected*(.42+edge*.76)+scatter+
                   (1.-night)*spec*1.643+foot*night*vec3(.031,.429,.584);
    diffuseColor.a=(.54+.237*edge+.246*mist)*gaps*(1.-smoothstep(109.,187.,distanceToEye));
   `)
  }
  kit.spray=new T.PointsMaterial({color:0xffffff,size:1,transparent:true,depthWrite:false,sizeAttenuation:true})
  kit.spray.customProgramCacheKey=()=>'fountainDrops1'
  kit.spray.onBeforeCompile=p=>{
    Object.assign(p.uniforms,uniforms)
    p.vertexShader='attribute vec4 seed;attribute vec3 chroma;uniform float waterTime;varying vec3 dropK;\n'+p.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float begin=position.x,peak=position.y,angle=position.z;
     vec2 axis=vec2(cos(angle),sin(angle));
     float age,scatter,alpha;
     float energy=abs(seed.y);
     vec2 off=vec2(cos(seed.z),sin(seed.z));
     float H,r,thickness;
     if(seed.y>0.){
       // Close droplets follow the falling side of the jet. A lighter
       // component separates into spray before the falling arc reaches the pool.
       age=fract(seed.x+waterTime*seed.w);
       r=mix(begin,4.02,age);
       H=.21*(1.-age)+4.*peak*age*(1.-age);
       scatter=(.036+(.019+.208*energy)*age)*smoothstep(.09,.57,age);
       H+=.09*energy*sin(seed.z)*age*(1.-age*age);
       thickness=chroma.y*(1.-.251*age);
       alpha=smoothstep(.03,.53,age)*(.5+.5*chroma.x);
     }else{
       float hop=(.07+energy*.59)*(.72+.36*chroma.x);
       float airtime=sqrt(8.*hop/9.81);
       age=fract(seed.x+waterTime/airtime);
       H=4.*hop*age*(1.-age);
       r=4.02;
       // Limit the outgoing radial velocity to the clearance inside the rim.
       // Set the launch speed once, rather than clamping a moving particle.
       float outward=max(.0,dot(axis,off));
       float freeThrow=(4.357*4.357-4.02*4.02);
       float run=freeThrow/(sqrt(freeThrow+16.1604*outward*outward)+4.02*outward);
       scatter=age*min(.243+.717*energy,run);
       thickness=chroma.y*(.77+.35*chroma.x);
       alpha=(1.-smoothstep(.61,1.,age))*.81;
     }
     transformed=vec3(2.41,6.351,-10.86);
     transformed.xz+=r*axis+off*scatter;
     transformed.y+=H;
     dropK=vec3(chroma.x*(.83+.17*sin(seed.z+27.*age)),alpha,thickness);
    `).replace('#include <clipping_planes_vertex>',`
     #include <clipping_planes_vertex>
     float pixels=gl_PointSize*dropK.z*projectionMatrix[1][1];
     dropK.y*=min(1.,pixels*pixels)*(1.-smoothstep(58.,129.,-mvPosition.z));
     gl_PointSize=clamp(pixels,1.,38.);
    `)
    p.fragmentShader='uniform float waterNight;varying vec3 dropK;\n'+p.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 r=gl_PointCoord-.5;
      float h=1.-smoothstep(.011,.24,dot(r,r));
      vec2 rim=r+vec2(.13,.096);
      float fleck=1.-smoothstep(.001,.059,dot(rim,rim));
      diffuseColor.rgb=mix(vec3(.77,.935,1.),vec3(.19,.45,.696),waterNight)
         *(.45+.96*dropK.x+fleck*.46);
      diffuseColor.a=h*dropK.y;
    `)
  }
 }
 const flow=new T.Mesh(geometry,kit.jet),drops=new T.Points(mist,kit.spray)
 flow.name='池畔 · 泉流 '+id;drops.name='池畔 · 水沫 '+id
 flow.renderOrder=1;drops.renderOrder=2
 const system=new T.Group()
 system.add(flow,drops)
 attach(system,null,'喷泉',191)
}


// Two pairs of small municipal artworks. Split their topology at machined
// seams, retaining smooth normals across each lathe and double-curved petal.
// Coarser meshes share the profile and drainage clearances.
function tidalMetalwork(T,id,Y,fine=true){
 const V=T.Vector3,pi=Math.PI,tau=2*pi,c=Math.cos,s=Math.sin,abs=Math.abs
 const star=id===32||id===36
 const pos=[],norm=[],ink=[],st=[],idx=[]
 const bronze=0xcd9757,brass=0xf3c888,amber=0xffc879,oxide=0x367567,dark=0x285661
 const cast=16,pearl=17,glaze=18,glass=19
 const local=(r,h,a)=>new V(2.41+r*c(a),Y+.081+h,-10.86+r*s(a))
 const center=h=>local(0,h,0)
 const mag=new V(),A=new V(),B=new V(),color=new T.Color()
 function grid(U,W,at,tint,tag=cast,wrapU=false,wrapV=false,tone){
   const start=pos.length/3,points=[]
   for(let j=0;j<=W;j++)for(let i=0;i<=U;i++)points.push(at(i/U,j/W))
   const get=(i,j)=>points[(j<0?wrapV?W-1:0:j>W?wrapV?1:W:j)*(U+1)+(i<0?wrapU?U-1:0:i>U?wrapU?1:U:i)]
   color.set(tint)
   for(let j=0;j<=W;j++)for(let i=0;i<=U;i++){
     const p=get(i,j),a=A.subVectors(get(i+1,j),get(i-1,j)),b=B.subVectors(get(i,j+1),get(i,j-1))
     mag.crossVectors(a,b).normalize()
     if(mag.lengthSq()<.7)mag.set(0,1,0)
     const brightness=tone?tone(i/U,j/W):1
     const channel=v=>Math.round(Math.max(0,Math.min(255,255*v*brightness)))
     pos.push(p.x,p.y,p.z);norm.push(Math.round(mag.x*127),Math.round(mag.y*127),Math.round(mag.z*127))
     ink.push(channel(color.r),channel(color.g),channel(color.b))
     st.push(i/U,j/W,tag)
     if(i<U&&j<W){
       const k=start+j*(U+1)+i
       idx.push(k,k+1,k+U+2,k,k+U+2,k+U+1)
     }
   }
 }
 function lathe(points,tint,tag=cast){
   for(let j=1;j<points.length;j++){
     const [ra,y]=points[j-1],[rb,z]=points[j]
     grid(fine?48:16,1,(u,v)=>local(v?rb:ra,v?z:y,tau*u),points[j][2]||tint,tag,true)
   }
 }
 function orb(p,r,ry,tint,tag=cast,big=false){
   const m=big?(fine?56:24):(fine?10:6)
   grid(m,m/2,(u,v)=>{
     const a=pi*(v-.5)*.9999,b=u*tau
     return new V(p.x+r*c(a)*c(b),p.y+ry*s(a),p.z+r*c(a)*s(b))
   },tint,tag,true,false,(u,v)=>.493+.507*s(v*pi*.55))
 }
 function coax(a,b,r,tint,tag=cast,n=fine?10:5){
   const B=b.clone().sub(a).normalize(),D=abs(B.y)<.9?new V(0,1,0):new V(1,0,0)
   const X=D.cross(B).normalize().multiplyScalar(r),Z=B.clone().cross(X)
   grid(n,1,(u,v)=>(v?b:a).clone().addScaledVector(X,c(tau*u)).addScaledVector(Z,s(tau*u)),tint,tag,true)
 }
 function belt(O,X,Y,R,r,tint,tag=cast,span=tau,from=0){
   const Z=X.clone().cross(Y).normalize()
   grid(fine?96:36,fine?8:5,(u,v)=>{
     const a=from+span*u,b=tau*v,rho=R+r*c(b)
     return O.clone().addScaledVector(X,c(a)*rho).addScaledVector(Y,s(a)*rho).addScaledVector(Z,r*s(b))
   },tint,tag,span===tau,true)
 }
 const up=new V(0,1,0)
 lathe([[.913,-.039],[.913,.128],[.838,.174,bronze],[.782,.174,brass],[.746,.221],
   [.644,.324],[.612,.36,brass],[.609,.41],[.661,.426,amber],[.651,.486]],dark)
 if(!star){
   // Tapered flutes, scalloped collar and two rows of vitreous enamel.
   lathe([[.641,.471],[.428,.718],[.284,1.473],[.452,1.9],[.738,2.137,bronze],[.42,2.171]],oxide)
   if(fine)for(let j=0;j<9;j++){
     const a=tau*j/9
     const h=[.498,.718,1.463,1.905,2.089],r=[.617,.427,.282,.454,.661]
     for(let i=1;i<h.length;i++)coax(local(r[i-1],h[i-1],a),local(r[i],h[i],a),.018,brass,cast,5)
   }
   const field=id===33?[0xf1bf92,0xffb697,0xe48b96,0xe4789a]:[0x81adbd,0x87c6c5,0x6cbfcb,0x739fca]
   for(let row=0;row<4;row++){
     const number=[11,9,8,7][row],reach=[3.267,2.757,1.925,1.167][row],lift=[.894,1.824,2.621,2.827][row]
     for(let j=0;j<number;j++){
       const yaw=j*tau/number+row*.376+id*.273,scale=.94+.06*s(2.98*j+row*6.1+id*.91)
       const hue=field[row]
       const petal=(u,v)=>{
         const edge=2*v-1
         const cut=Math.sin(pi*(.003+.993*u))
         const blade=Math.pow(cut,.726)*(1.33-.439*u)
         const r=.481-.071*row+(reach*scale-.366)*u
         const twist=.047*u+.087*s(pi*u)
         const arc=yaw+twist+pi/number*blade*edge*.978
         const cup=edge*edge*cut*(.286-.033*row)
         const y=2.106+row*.151+lift*scale*(.11*u+.89*u*u)+cup+
               u*(.149*c(j*3.17+row)+.083*edge)-.052*s(u*tau)
         return local(r,y,arc)
       }
       grid(fine?17:7,fine?10:4,petal,hue,pearl,false,false,
         (u,v)=>(.47+.513*u)*(.81+.21*abs(v*2-1))*(.95+.05*c(j)))
       if(fine){
         // Rolled edges have an actual return, visible against a bright sky.
         for(let e of [0,1])for(let i=0;i<14;i++)coax(petal(i/14,e),petal((i+1)/14,e),.012,brass,cast,4)
       }
     }
   }
   orb(center(2.64),.472,.417,bronze)
   for(let j=0;j<16;j++){
     let a=j*pi/8
     let r=.466+.073*(j%2),base=local(.267,2.73,a),tip=local(r,3.496+.17*c(j*2.73),a+.096)
     coax(base,tip,.023,brass,cast,6)
     orb(tip,.081,.143,j%2?amber:brass)
     if(fine)orb(tip.clone().addScaledVector(up,.097),.054,.064,0xffefb6,10)
   }
   orb(center(3.16),.329,.487,0x70d8c2,glass)
 }else{
   const y=4.536,O=center(y)
   const tilt=id===32?.97:1.91
   const beam=a=>new V(c(a),0,s(a))
   lathe([[.651,.472],[.505,.603],[.447,.624,bronze],[.419,.705,brass],[.224,.821]],oxide)
   coax(center(.727),center(3.176),.107,brass)
   coax(center(y+1.38),center(y+3.762),.073,brass)
   for(let k=0;k<3;k++){
     const a=tilt+k*1.123,x=beam(a),N=x.clone().cross(up),r=[3.711,3.224,2.738][k]
     const width=[.119,.089,.057][k],hue=[bronze,id===32?0x398695:0x586da1,brass][k]
     belt(O,x,up,r,width,hue,k===1?glaze:cast)
     if(fine){
       for(let sign of [-1,1]){
         const mid=O.clone().addScaledVector(N,sign*width*.895)
         belt(mid,x,up,r-.044,.021,brass)
         belt(mid,x,up,r+.044,.021,brass)
         if(k===0)belt(mid,x,up,r,.019,0x9fdbbf,10)
       }
       for(let j=0;j<48;j++){
         const u=tau*j/48,major=j%4===0
         const step=d=>O.clone().addScaledVector(x,(r-d)*c(u)).addScaledVector(up,(r-d)*s(u))
         coax(step(width*.67),step(width+(major?.188:.091)),major?.021:.014,major?brass:bronze,cast,4)
       }
     }
     for(let sg of [-1,1])orb(center(y+sg*r),width*1.74,width*1.51,brass)
     for(let n=0;n<3;n++){
       const u=(.147+.3333*n+.068*k)*tau
       const p=O.clone().addScaledVector(x,c(u)*r).addScaledVector(up,s(u)*r)
       const rho=[.241,.159,.218][(n+k)%3]
       orb(p,rho,rho,n===0?0x4bcac1:n===1?0xeca370:0xe4c596,n===1?cast:glass)
     }
   }
   const x=beam(tilt+.74),B=x.clone().cross(up),h=x.clone().multiplyScalar(.41).addScaledVector(up,.91209).normalize()
   const equator=h.clone().cross(B).normalize()
   orb(O,1.647,1.647,id===32?0x0d6176:0x354b85,glass,true)
   for(let sign of [-1,1]){
     const base=O.clone().addScaledVector(h,1.627*sign)
     coax(base,O.clone().addScaledVector(h,1.932*sign),.082,brass)
     orb(base,.154,.147,bronze)
   }
   belt(O,B,equator,1.659,.043,brass)
   belt(O,B,h,1.9,.054,bronze)
   if(fine){
     for(let k of [-2,-1,1,2]){
       const theta=k*.414
       belt(O.clone().addScaledVector(h,1.647*s(theta)),B,equator,1.647*c(theta),.014,brass)
     }
     for(let k=0;k<5;k++){
       const rad=B.clone().multiplyScalar(c(k*pi/5)).addScaledVector(equator,s(k*pi/5))
       belt(O,rad,h,1.649,.011,0x8cb3b6)
     }
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Int8BufferAttribute(norm,3,true))
 g.setAttribute('color',new T.Uint8BufferAttribute(ink,3,true))
 g.setAttribute('venueType',new T.Float32BufferAttribute(st,3))
 g.setIndex(idx);g.computeBoundingSphere()
 return g
}

// A family of scaled koi below the pond. Their curved spines, dorsal rays,
// asymmetric pectorals, iris rings and forked caudal fins share one set of
// rings. The forward ray is refracted onto the water before the depth test:
// the pond is inlaid in a solid roof and has no true transparent floor.
function promenadeShoal(T,id,Y,skin,kit,clock,night,attach){
 const V=T.Vector3,tau=Math.PI*2,c=Math.cos,s=Math.sin
 if(!kit.carp){
   const g=new T.BufferGeometry(),xyz=[],uv=[],indices=[]
   function cells(m,n,patch,tag,wrap=false){
     const count=wrap?n:n+1,beg=xyz.length/3
     for(let i=0;i<=m;i++)for(let j=0;j<count;j++){
       const a=i/m,b=j/n,p=patch(a,b)
       xyz.push(p.x,p.y,p.z);uv.push(a,b,tag)
       if(i<m&&j<n){
         const q=beg+i*count+j,r=beg+i*count+(j+1)%count
         indices.push(q,r,q+count,r,r+count,q+count)
       }
     }
   }
   const shape=[[.009,.008,.011],[.043,.042,.004],[.065,.069,.006],[.082,.091,.012],[.099,.107,.015],
    [.105,.115,.014],[.105,.114,.016],[.099,.106,.018],[.091,.094,.018],[.077,.081,.017],
    [.064,.064,.015],[.049,.052,.014],[.035,.041,.017],[.023,.034,.022],[.02,.027,.025]]
   cells(shape.length-1,14,(u,v)=>{
     const [w,h,spine]=shape[Math.round(u*(shape.length-1))]
     return new V(.445-.752*u,spine+h*c(tau*v),w*s(tau*v))
   },0,true)
   for(let side of [-1,1]){
     // Narrow upper edge, longer lower lobe. The trailing rays fan out
     // from a single peduncle instead of pivoting around the whole body.
     cells(8,6,(u,v)=>new V(-.287-u*(.09+.134*v+.031*s(v*3.14)),
       .024+side*(.026*v+(.01+.093*v)*u),(.021*s(Math.PI*u)+.009*v)*u),1)
     for(let j=0;j<2;j++){
       const x=j?-.047:.231,width=j?.096:.158
       cells(6,6,(u,v)=>new V(x-u*(width+.076*v)-.068*v,-.019-.049*u+.015*s(3.14*v)-.033*v,
          side*((j?.048:.074)+width*u*(.6+.38*s(2.34*v))+.016*s(3.14*u))),j?2:3)
     }
     // Flush sockets, bright irises, pupil and a tiny corneal glint.
     for(let j=0;j<3;j++){
       const r=[.0203,.0123,.0046][j]
       cells(6,10,(a,b)=>{
         let h=.999*(a-.5)*Math.PI
         return new V(.326+(.022*j*.31)+r*c(h)*s(b*tau),
           .049+.0051*j+r*s(h),side*(.052+.00834*j+r*c(h)*c(b*tau)))
       },4+j,true)
     }
     cells(6,2,(u,v)=>new V(.419-.07*u,-.008-.026*u+.006*v,side*(.014+.03*u)),7)
   }
   cells(12,3,(u,v)=>{
     const x=.155-.365*u-.057*u*v
     const top=.115-.082*u*u
     return new V(x,top+.075*v*s(Math.PI*u)-.023*(1-v),-.005+.023*v*s(u*4.91))
   },8)
   // One common vertex buffer; a park has its own phases and schooling speed.
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   g.setAttribute('fishType',new T.Float32BufferAttribute(uv,3))
   g.setIndex(indices);g.computeVertexNormals()
   const mat=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:true})
   mat.forceSinglePass=true
   mat.customProgramCacheKey=()=>'koiShallows1'
   mat.onBeforeCompile=p=>{
     skin.attach(p,['reflection'])
     Object.assign(p.uniforms,{swimTime:clock,pondLevel:{value:Y+.081},quietNight:night})
     p.vertexShader=`
       uniform float swimTime,pondLevel;
       attribute vec4 run,school;
       attribute vec3 fishType;
       varying vec3 features,surfacePoint,bodyNormal,fishLocal;
       varying vec4 pigment;
       vec2 pondTrack(float phase,float orbit,float kind){
         float r=orbit+.143*sin(2.*phase+kind)+.098*cos(4.*phase-kind);
         return vec2(7.254,10.126)+vec2(r*cos(phase),r*sin(phase));
       }
     `+p.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       float seed=school.x,beat=swimTime*school.w+seed;
       float phase=run.x+run.z*swimTime+.133*sin(.389*swimTime+seed)+.08*sin(.262*swimTime+1.32*seed);
       vec2 pivot=pondTrack(phase,run.y,seed);
       vec2 along=sign(run.z)*normalize(pondTrack(phase+.003,run.y,seed)-pondTrack(phase-.003,run.y,seed));
       vec2 across=vec2(-along.y,along.x);
       float back=clamp((.391-position.x)*1.121,.0,1.);
       float action=.87+.12*cos(swimTime*.96+seed);
       float bend=back*back*.184*action;
       float wave=beat-3.74*back;
       transformed.z+=bend*sin(wave);
       if(fishType.z>=2.&&fishType.z<=3.)transformed.y+=.032*sin(beat*.923+position.z)*fishType.x;
       if(fishType.z>7.5)transformed.z+=.022*cos(wave)*fishType.y;
       float depth=school.z+.053*sin(.816*swimTime+1.637*seed)-transformed.y*run.w;
       vec2 xz=pivot+(along*transformed.x+across*transformed.z)*run.w;
       vec3 localEye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);
       vec2 where=xz;
       // Iterative air/water interface (Snell, refractive index 1.333).
       for(int i=0;i<2;i++){
         vec3 eye=localEye-vec3(where.x,pondLevel,where.y);
         vec2 incident=eye.xz/max(.01,length(eye))*.7502;
         where=xz+incident*depth*inversesqrt(max(.08,1.-dot(incident,incident)));
       }
       vec2 pWave=where*vec2(1.73,1.26)+vec2(.18*swimTime,.04*swimTime);
       vec2 w1=sin(pWave+cos(pWave.yx*1.87+swimTime*.58))*.531+cos(pWave.yx*2.74-swimTime*.421)*.41;
       where+=depth*(w1*.026+.013*sin(8.1*pWave.yx+.87*swimTime));
       transformed=vec3(where.x,pondLevel+.002+.012*(.694-depth),where.y);
       surfacePoint=(modelMatrix*vec4(transformed,1.)).xyz;
       features=fishType;fishLocal=position;
       pigment=vec4(seed,school.y,depth,position.z);
       vec3 fn=normal;
       fn.x-=normal.z*action*.157*back*(3.74*back*cos(wave)-2.*sin(wave));
       vec2 tip=normalize(along*fn.x+across*fn.z+vec2(.0000001));
       bodyNormal=mat3(modelMatrix)*vec3(tip.x*length(fn.xz),fn.y,tip.y*length(fn.xz));
     `)
     p.fragmentShader=`
       uniform float swimTime,quietNight;
       varying vec3 features,surfacePoint,bodyNormal,fishLocal;
       varying vec4 pigment;
     `+p.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec3 V=normalize(cameraPosition-surfacePoint);
       if(V.y<.012)discard;
       vec3 n=normalize(bodyNormal);
       if(n.y<-.37)n=-n;
       vec2 q=fishLocal.xz;
       float a=features.x,v=features.y,part=features.z,id=pigment.x,k=pigment.y;
       float tint=sin(17.9*q.x+5.87*q.y+id)+.65*sin(34.14*q.y-13.5*q.x+1.58*id)+.35*sin(49.6*q.x+id*2.83);
       float third=cos(38.6*q.x+id+14.1*q.y)+.51*cos(49.17*q.y+id*1.97-21.82*q.x);
       vec3 scales=mix(vec3(.878,.809,.633),vec3(1.01,.154,.026),smoothstep(-.09,.04,tint));
       if(k>1.5)scales=vec3(.965,.488,.073)*(.86+.104*tint);
       if(k>2.5)scales=mix(vec3(.057,.072,.094),vec3(.785,.755,.693),smoothstep(-.71,-.56,third));
       if(k>.5&&k<1.5)scales=mix(scales,vec3(.018,.033,.041),smoothstep(.666,.83,third));
       float matte=.0;
       if(part<.5){
         vec2 tile=vec2(fishLocal.x*42.,fishLocal.z*58.);
         float grain=max(fwidth(tile.x),fwidth(tile.y));
         tile.x+=.5*mod(floor(tile.y),2.);
         vec2 bead=fract(tile)-.5;
         float band=1.-smoothstep(.017,.073,abs(length(bead)-.427));
         matte=band*(1.-smoothstep(.14,.64,grain));
         scales*=1.-.173*matte;
       }else if(part<3.5||part>7.6){
         float vein=pow(.5+.5*sin((v+.1*a)*61.31),4.);
         scales=mix(scales,vec3(.807,.647,.456),.52+.21*vein);
         scales*=.72+.19*vein;
       }else if(part>6.6)scales=vec3(.28,.128,.057);
       else if(part>5.5)scales=vec3(.927,1.06,1.22);
       else if(part>4.5)scales=vec3(.008,.015,.023);
       else scales=vec3(.896,.531,.192);
       float depth=clamp(pigment.z,.025,.718);
       float fringe=.5+.5*sin(34.6*q.x-7.1*q.y+id+swimTime*2.18);
       float glint=pow(max(0.,dot(reflect(-uDistrictSun,n),V)),17.);
       vec3 water=vec3(.036,.151,.127);
       float night=clamp(quietNight,0.,1.);
       float shade=.49+.24*max(0.,n.y)+.17*max(.0,dot(n,uDistrictSun));
       vec3 fish=scales*(shade+.076*fringe)+glint*(.117+.37*matte);
       fish=mix(water,fish,exp(-vec3(1.46,.551,.452)*depth));
       fish*=mix(vec3(.98,1.,1.),vec3(.238,.421,.498),night);
       float side=1.-smoothstep(.13,.63,V.y);
       vec3 ref=districtReflection(surfacePoint,reflect(-V,vec3(.0,1.,0.)),2.315);
       diffuseColor.rgb=fish+ref*(.066+.21*side);
       float fade=1.-smoothstep(47.,82.,length(cameraPosition-surfacePoint));
       diffuseColor.a=fade*smoothstep(.012,.31,V.y)*(.926-.32*side);
     `)
   }
   kit.carp={g,mat}
 }
 const g=new T.InstancedBufferGeometry()
 g.setIndex(kit.carp.g.index)
 for(let [k,v] of Object.entries(kit.carp.g.attributes))g.setAttribute(k,v)
 const path=[],seeds=[]
 let i=0
 for(let lane=0;lane<4;lane++){
   const r=.831+.861*lane,count=lane===3?4:lane===0?1:2
   const sign=(id+lane)%3===0?-1:1
   for(let k=0;k<count;k++,i++){
     const seed=(id*11.82+i*1.278)%tau
     path.push(k*tau/count+id*.677+lane*2.11,r,sign*(.392+.056*lane)/r,.658+.121*(i%3))
     seeds.push(seed,(i+id)%4,.221+.052*(i%3),5.14+.47*(i%4))
   }
 }
 g.instanceCount=path.length/4
 g.setAttribute('run',new T.InstancedBufferAttribute(new Float32Array(path),4))
 g.setAttribute('school',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
 g.boundingSphere=new T.Sphere(new V(7.254,Y+.081,10.126),5.21)
 const school=new T.Mesh(g,kit.carp.mat)
 school.name='荷塘 · 锦鲤 '+id;school.renderOrder=-1
 attach(school,null,'荷塘',109)
}
// One reusable, linear RGB print. Red is the branching venation of a blade,
// green its recessed shoulders, blue the longitudinal striae of a petal.
function nymphaeaPrint(T){
 const size=768,C=size*.5,R=size*.485,canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 const g=canvas.getContext('2d'),tau=2*Math.PI
 let seed=379721
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 g.fillStyle='#000';g.fillRect(0,0,size,size)
 g.globalCompositeOperation='lighter';g.lineCap='round'
 function shoot(x,y,left,right,depth){
   const a=left+(right-left)*(.36+.28*rnd())
   const run=depth===3?.945+.063*rnd():depth===0?.295+.196*rnd():.271+.216*rnd()
   const X=x+(R*Math.cos(a)-x)*run,Y=y+(R*Math.sin(a)-y)*run
   const dx=X-x,dy=Y-y,bow=(rnd()-.5)*.173
   const cx=x+.46*dx+bow*dy,cy=y+.46*dy-bow*dx
   const w=[2.8,1.63,.99,.62][depth]*(.789+.42*rnd())
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(cx,cy,X,Y)
   g.strokeStyle='#002a00';g.lineWidth=w*2.56;g.stroke()
   g.strokeStyle=['#e70000','#c60000','#980000','#760000'][depth];g.lineWidth=w;g.stroke()
   if(depth<3){
     const cut=left+(right-left)*(.37+.26*rnd())
     shoot(X,Y,left,cut,depth+1)
     shoot(X,Y,cut,right,depth+1)
   }
   // Stagger smaller, curved laterals between successive bifurcations.
   const branches=depth===0?6:depth===1?5:3
   for(let i=0;i<branches;i++){
     const u=(i+.21+.64*rnd())/branches,v=1-u
     const px=v*v*x+2*v*u*cx+u*u*X,py=v*v*y+2*v*u*cy+u*u*Y
     const bend=(i%2?1:-1)*(.19+.35*rnd()),k=.145+.24*rnd()
     g.beginPath();g.moveTo(px,py)
     g.quadraticCurveTo(px+k*dx*.61-bend*dy*.27,py+k*dy*.61+bend*dx*.27,
       px+k*dx-bend*dy,py+k*dy+bend*dx)
     g.lineWidth=.28+w*.31;g.strokeStyle='#660c00';g.stroke()
   }
 }
 g.translate(C,C)
 let angle=.054
 for(let i=0;i<14;i++){
   const next=i===13?tau-.054:(i+1+(rnd()-.5)*.37)*tau/14
   shoot(0,0,angle,next,0);angle=next
 }
 g.translate(-C,-C)
 for(let i=0;i<104;i++){
   const y=(rnd()-.5)*size,dy=(rnd()-.5)*41
   g.beginPath();g.moveTo(0,C+y*.97)
   g.bezierCurveTo(size*.33,C+y+dy,size*.83,C+y*1.17-dy,size,C+y*.79)
   g.strokeStyle=i%9?'#00004d':'#00009e'
   g.lineWidth=i%9?1.25+3.1*rnd():3.6+4.5*rnd();g.stroke()
 }
 const map=new T.CanvasTexture(canvas)
 map.name='睡莲 · 掌状叶脉与花瓣纹理';map.anisotropy=4;map.flipY=false
 return map
}

// Nymphaea. Geometry, contact darkening and wet highlights follow one contour.
function pondBotany(T,b,id,sector,Y){
 const cos=Math.cos,sin=Math.sin,tau=Math.PI*2,pt=(x,y,z)=>new T.Vector3(x,y,z)
 let state=id*771+33
 const rng=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296),pads=[]
 const water=Y+.081,quad=b.curvedPanel||b.panel
 // Sample a parametric sheet once, then take centred tangents across its grid.
 // The open boundaries are intentional, especially at the split in a blade.
 function sheet(stations,N,point,tint,tag){
   const rows=stations.map(u=>Array.from({length:N+1},(_,j)=>{
     const v=j/N,q=point(u,v)
     q.u??=u;q.v??=v
     return q
   }))
   const cross=new T.Vector3()
   for(let i=0;i<rows.length;i++)for(let j=0;j<=N;j++){
     const row=rows[i],q=row[j]
     if(!q.n){
       const tangent=new T.Vector3().subVectors((rows[i+1]||row)[j],(rows[i-1]||row)[j])
       cross.subVectors(row[j+1]||q,row[j-1]||q)
       q.n=tangent.cross(cross).normalize()
     }
     if(i&&j)quad(rows[i-1][j-1],row[j-1],q,rows[i-1][j],tint,tag)
   }
 }
 function leaf(x,z,r,bud){
   const a0=rng()*tau,base=water+.0041+.0012*rng(),phase=sector*1.16
   const a=Math.atan2(-z/22.6,x/18.87)
   if(Math.hypot(x/18.87,z/22.6)+r/18.3>.94*(1+.08*cos(4*a+phase)+.058*sin(3*a+.7*phase)))return
   if(Math.hypot((x+3.14)/(6.78+r),(z-12.15)/(4.52+r))<1||Math.hypot(x-2.41,z+10.86)<4.36+r)return
   if(pads.some(p=>Math.hypot(p.x-x,p.z-z)<(p.r+r)*1.033))return
   pads.push({x,z,r,bud})
   const tint=[0x498248,0x32683f,0x678d45,0x568946,0x437945,0x39724b][Math.floor(rng()*6)]
   const close=Math.hypot(x-7.254,z-10.126)<3.65
   const N=close?(bud?80:44):(bud?36:26)
   const split=.123+.037*cos(2.56*a0),twist=.08*sin(1.65*a0)
   const blemish=Math.round(N*(.41+.217*sin(a0*3.41)))
   const point=(u,v)=>{
     // Round the lobes on either side of the sinus, then curl only short
     // stretches of the rim. Most of the blade rests within 6 mm of the water.
     const t=v-.51*sin(tau*v)/tau,gap=split*(.34+.66*u*u)
     const corner=Math.exp(-56*Math.min(t,1-t)),lip=u**8
     const a=.5*gap+t*(tau-gap)+twist*(1-u)+.033*u*u*corner*(1-2*t)
     const p=a0+a
     const scar=Math.max(0,1-Math.abs(v*N-blemish))*(.51+.49*sin(a0*1.84))*u**4
     const d=r*u*(.979+.014*cos(7*p+a0)+.024*cos(3*p-.37*a0)+.007*sin(13*p)-.116*corner*u*u-.055*scar)
     const curl=Math.max(0,.29+.55*sin(3*p+a0)+.37*cos(5*p)+.23*sin(11*p))
     const ripple=.00094*sin(5*p-.36*a0)+.00066*cos(2*p+a0)
     const q=pt(x+cos(p)*d,base+u*ripple+r*lip*(.002+.022*curl*curl),z-sin(p)*d*.944)
     const chart=a+.064*sin(a*3+a0)*u+.105*twist
     q.u=(u+.048*scar)*cos(chart);q.v=(u+.048*scar)*sin(chart)
     return q
   }
   const rings=close?(bud?[.002,.28,.61,.82,.941,1]:[.002,.42,.78,.931,1]):[.002,.753,1]
   sheet(rings,N,point,tint,bud?20.1:20)
   const up=pt(0,1,0)
   sheet([.87,1.083],N,(f,v)=>{
     const q=point(1,v)
     q.x=x+(q.x-x)*f;q.z=z+(q.z-z)*f;q.y=water+.00097
     q.u=f;q.v=v;q.n=up
     return q
   },sector%2?0x176560:0x276b5f,4.4)
   if(close){
     // Beads share the blade's displacement. Pairs of tiny satellite drops
     // collect close to the larger ones, well short of the upturned edge.
     for(let i=0;i<(bud?8:4);i++){
       const j=i>>1,off=i%2,theta=a0+j*2.393
       const at=point(.627+.122*cos(theta)+off*.043,.5+.303*sin(theta)+off*.009)
       const rad=(off?.00188:.00471)*(1+.39*cos(i*2.739+a0))
       const aspect=1+.137*sin(theta*3.65),rise=.727+.108*cos(1.91*theta)
       sheet([.013,.6,1.19,1.81],off?6:8,(u,v)=>{
         const dx=cos(v*tau)*sin(u)*aspect,dz=-sin(v*tau)*sin(u)/aspect,dy=cos(u)
         const q=pt(at.x+rad*dx,at.y+rad*(.116+rise*dy),at.z+rad*dz)
         q.n=pt(dx/(aspect*aspect),dy/rise,dz*aspect*aspect).normalize()
         q.u=at.u+.61*rad/r*(cos(a0)*dx-sin(a0)*dz)
         q.v=at.v-.61*rad/r*(sin(a0)*dx+cos(a0)*dz)
         return q
       },tint,20.4)
     }
   }
   if(!bud)return
   const R=r*(.381+.194*rng()),h=base+.029+.026*rng(),bloom=id===35||rng()>.59
   // Keep the original placement sequence independent of inner petal counts.
   const opening=Array.from({length:15},rng)
   // A curved peduncle rises through the cleft, below the four spreading sepals.
   sheet([0,.36,.64,.83,1],10,(u,v)=>{
     const d=R*(.039+.113*u**3),lean=R*.131*(1-u)**2
     return pt(x+cos(v*tau)*d+cos(a0)*lean,base-.004+(h-base+.008)*u,z-sin(v*tau)*d-sin(a0)*lean)
   },0x96a455,20.6)
   for(let j=0;j<4;j++){
     const a=a0+j*tau/4+.31
     sheet([0,.21,.46,.7,.91,1],4,(u,v)=>{
       const d=R*(.045+.647*u),w=R*(v-.5)*(.038+.315*sin(Math.PI*u))
       const y=h+R*(-.068+.069*u+.147*u*u+.09*(v-.5)**2)
       return pt(x+cos(a)*d-sin(a)*w,y,z-sin(a)*d-cos(a)*w)
     },j%2?0xad995d:0xad8754,20.6)
   }
   const stations=close?[0,.073,.16,.258,.365,.48,.594,.702,.803,.89,.952,.984,1]:[0,.166,.36,.57,.771,.922,1]
   for(let layer=0;layer<3;layer++){
     const M=8-layer,k=[1,.757,.492][layer]
     for(let i=0;i<M;i++){
       const form=opening[(i+layer*8)%15],p=a0+i*2.39996+layer*.926
       const a=a0+(i+.47*layer)*tau/M+.068*sin(p)
       const pitch=[.23,.431,.384][layer]+[.19,.213,.121][layer]*form
       const reach=k*(.922+.054*cos(1.7*p)),width=[.314,.244,.159][layer]*(1+.102*sin(p))
       const shade=bloom?[0xf68fa9,0xffc2cc,0xffead7]:[0xffbdc9,0xffe5e2,0xfff4dc]
       const petal=(u,v)=>{
         const t=v*2-1,blade=Math.max(0,sin(Math.PI*u**(.93+.129*form)))**(.56+.142*form)
         const w=width*t*(.015+blade)+.041*k*sin(p)*u*u
         const d=.072+reach*(u+.07*sin(Math.PI*u))-.026*t*t*blade
         const cup=(.083*t*t+.041*t*sin(p+u*4.73))*blade*k
         const y=layer*.019+pitch*(u*(.46+.54*u)) + cup + .034*k*cos(p)*u**5
         return pt(x+R*(cos(a)*d-sin(a)*w),h+R*y,z-R*(sin(a)*d+cos(a)*w))
       }
       sheet(stations,close?6:4,petal,shade[layer],21)
     }
   }
   // Golden filaments spread from a compact centre and end in pollen sacs.
   const filaments=close?29:17
   for(let j=0;j<filaments;j++){
     const p=a0+j*2.39996,l=.023+.211*Math.sqrt(j/(filaments-1)),height=.465-.176*l+.023*sin(2.1*p)
     sheet([0,.59,.826,.947,1],3,(u,v)=>{
       const d=l*(.28+.72*u**1.56),a=p+tau*v,w=.011+.015*sin(u*Math.PI)**2+.008*sin(u*3.5*Math.PI)**2
       const f=w*(u===1?.17:1)
       return pt(x+R*(d*cos(p)+f*cos(a)),h+R*height*u,z-R*(d*sin(p)+f*sin(a)))
     },j%3?0xffbc24:0xffdf46,21.3)
   }
 }
 for(let side of [-1,1])for(let j=0;j<10;j++){
   const z=(5+j*1.29)*side,x=side*(12.65-j*.693)+sin(j)*1.66
   leaf(x,z,.357+.153*rng(),j%3===1)
   for(let m=0;m<3;m++){
     const q=rng()*tau,d=.616+.577*rng()
     leaf(x+cos(q)*d,z+sin(q)*d,.179+.192*rng(),false)
   }
 }
 return pads
}

function gardenIslet(T,top,close,id,Y){
 const s=Math.sin,c=Math.cos,tau=2*Math.PI
 let seed=id*491+15
 const R=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),P=(x,y,z)=>new T.Vector3(x,y,z)
 const edge=a=>.904+.041*s(3*a+id)+.054*s(5*a+.74)+.025*c(11*a+.617*id)
 const island=(a,f,h)=>P(-3.14+6.63*f*c(a)*edge(a),Y+h,12.15-4.37*f*s(a)*edge(a))
 for(let i=0;i<74;i++){
   const a=i*tau/74,b=(i+1)*tau/74
   top.panel(island(a,0,.121),island(a,.87,.121),island(b,.87,.121),null,0x6c963c,1)
   top.panel(island(a,.87,.121),island(a,.975,.116),island(b,.975,.116),island(b,.87,.121),0x778f44,1)
   top.panel(island(a,.975,.116),island(a,1.04,.059),island(b,1.04,.059),island(b,.975,.116),0x917658,5)
 }
 function crag(a,f,r,h,far){
   const p=island(a,Math.min(f,(1.005-r/4.045)/edge(a)),.041)
   const n=6+(R()*3|0),phi=R()*tau,k=.549+.554*R()
   const shape=[.377,.687,.914].map(()=>R()),roll=R()*.38
   const form=(i,l)=>{
     const q=phi+i*tau/n
     const v=[.77,1,.784,.422][l]*(.946+.145*s(3*q+phi)+.054*s(5*q))
     const d=Rvector(i,l),x=r*c(q)*v,z=r*s(q)*v*k
     const lift=h*([0,.411,.839,1][l]+d*.094+roll*.47*c(q))
     return P(p.x+x+roll*r*l*.278,p.y+lift,p.z+z)
   }
   function Rvector(i,l){return s((i%n)*2.111+shape[0]*11+l*1.317)}
   const b=far?top:close,tone=[0xb6b7aa,0x8a867e,0xafa593,0x707479][R()*4|0],tag=22+(R()*4|0)*.25
   for(let i=0;i<n;i++){
     for(let j=0;j<3;j++)b.panel(form(i,j),form(i,j+1),form(i+1,j+1),form(i+1,j),tone,tag,1,1,j===0?.493:.871)
     if(i&&i<n-1)b.panel(form(0,3),form(i+1,3),form(i,3),null,tone,tag)
   }
 }
 // Coves of washed rock frame the two existing blossom trees. Intertidal
 // stones and roots share the same elliptic bound as the koi swim test.
 for(let j=0;j<83;j++){
   const a=(j+R()*.417)*tau/83
   const bank=.5+.5*s(7*a+id+.63*c(a*3))
   const scale=.231+.267*R()+.221*bank
   crag(a,.956+.061*R(),scale,scale*(.574+.864*R()),true)
   if(R()<.8)crag(a+.04,1.011+.064*R(),.099+R()*.191,.105+.136*R(),false)
   if(bank<.49)continue
   const tone=[0x62923e,0x7baa5f,0x658454,0xb8be66][R()*4|0]
   for(let k=0;k<4;k++){
     const p=island(a+.107*R()-.057,.735+.145*R(),.116)
     for(let i=0;i<6;i++){
       const t=i*2.399+R()*.573,w=.021+.033*R(),d=.106+.289*R(),h=.243+.473*R()
       const point=(u,v)=>P(p.x+c(t)*u*u*d+w*s(t)*v,p.y+h*u,p.z+s(t)*u*u*d-w*c(t)*v)
       close.panel(point(0,-.73),point(0,.73),point(.57,1),point(.57,-1),tone,0,1,1,.6)
       close.panel(point(.57,-1),point(.57,1),point(1,0),null,tone)
     }
     if((k+j)%3!==0)continue
     const h=.482+.416*R(),e=p.clone().add(P(.069,h,.068))
     close.beam(p,e,.014,0x6b9f51)
     for(let n=0;n<5;n++){
       const a=n*tau/5,m=n%2?.091:.073
       const tip=(w,u,y)=>P(e.x+m*(w*c(a)-u*s(a)),e.y+m*y,e.z+m*(w*s(a)+u*c(a)))
       close.panel(e,tip(.75,-.53,.273),tip(1,0,.12),tip(.79,.56,.273),k%2?0x9675c5:0xe5d7fa)
       close.panel(e,tip(.11,-.25,.77),tip(.361,0,.879),null,0xffdb61)
     }
   }
 }
}

