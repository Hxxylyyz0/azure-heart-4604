// Small battery ferries connect the four railway pontoons to the inner promenade.
// The vessel is double-ended, so the boarding doors stay aligned at either quay.
const wharves=[316,1630,3000,4390],placeNames=['青叶','北汐','西岬','星砂']
function makeFerries(T,scene,ocean){
 const craft=[],V=T.Vector3,obj=new T.Object3D(),matrix=obj.matrix
 const quayX=-185,railStop=-37.59,quayStop=quayX+7.9,course=railStop-quayStop
 const cube=new T.BoxGeometry(),drum=new T.CylinderGeometry(1,1,1,12),bulb=new T.SphereGeometry(1,9,6)
 const navy=0x10335a,coast=0x206594,teal=0x45dacf,white=0xfffbed,gold=0xffae28
 const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:45,specular:0x657a84})
 mat.userData.coast='paint'
 const rand=rng(567),sides=[-1,1],{sin,cos,PI,abs}=Math
 const shade=typeof districtSkins!=='undefined'?districtSkins.get(scene):null
 const plates=globalThis.stock||{}
 const route=0x148bad,steel=0xb9c6c5,gasket=0x192633,chrome=0xb5c7ca,rubber=0x19202a
 const timber=0xb97542,deck=0x8599a8,piping=0xec8d22,sailcloth=0x398e9e,headrest=0xe4e9e4,liner=0xe6e2db,aisle=0xad7945,sunCell=0x244866
 const amber=0xffdc94,beam=0xccf9ff,lightRed=0xff5431,lightGreen=0x08deaf
 const jambLED=0xD44A29,doorLED=0xCC4A26
 const paintCode=new Map([[route,1],[rubber,2],[chrome,3],[sailcloth,4],[timber,5],[deck,6],
   [amber,7],[beam,7],[lightRed,7],[lightGreen,7],[sunCell,8],[gasket,9],[steel,10],[headrest,11],[aisle,12],[liner,13],
   [jambLED,14],[doorLED,15]])
 const sheen=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:52,specular:0x50585d})
 // Wet enamel, letterpress vinyl, brushed railings and dry furnishings use
 // separate, locally anchored photo scans. The waterline stays on the hull.
 function finishFor(col,index){
   const m=sheen.clone()
   // xy is the railway bearing in world XZ, zw the two independent gate
   // indicators. Sliding leaves inherit their end's half-turn from the hinge.
   const angle=wharves[index]/R
   const lamps=m.userData.dockLights=new T.Vector4(cos(angle),-sin(angle),0,0)
   if(!shade||!plates.surfaces||!plates.relief)return m
   const live={dockLights:{value:lamps},hullTint:{value:new T.Color(col)},hullDiffuse:{value:plates.surfaces},hullBump:{value:plates.relief},
     cabinWeave:{value:plates.wool},cabinGrain:{value:plates.wood}}
   m.onBeforeCompile=program=>{
     Object.assign(program.uniforms,live)
     program.vertexShader='attribute float hullInk; uniform vec4 dockLights; varying vec3 hullPoint,vesselNormal; varying float coatId,dockLevel;\n'+
       program.vertexShader.replace('#include <begin_vertex>',`
         #include <begin_vertex>
         hullPoint=position;vesselNormal=normal;coatId=hullInk;
         float endAxis=hullInk==15.?dot(modelMatrix[0].xz,dockLights.xy):position.x;
         dockLevel=endAxis>0.?dockLights.z:dockLights.w;
       `)
     program.fragmentShader=`
       uniform vec3 hullTint;
       uniform highp sampler2DArray hullDiffuse,hullBump;
       uniform sampler2D cabinWeave,cabinGrain;
       varying vec3 hullPoint,vesselNormal;
       varying float coatId,dockLevel;
       vec3 landingTint(float level){
         vec3 tint=mix(vec3(.315,.014,.007),vec3(.986,.338,.018),min(1.,level*2.));
         return mix(tint,vec3(.011,.826,.392),smoothstep(.67,.98,level));
       }
       float sailRing(float x,float w,float blur){return 1.-smoothstep(w,w+blur,abs(x));}
     `+program.fragmentShader.replace('#include <emissivemap_fragment>',`
       #include <emissivemap_fragment>
       vec3 p=hullPoint;
       vec3 cardinal=abs(vesselNormal);
       float d=length(vViewPosition);
       vec3 look=vViewPosition/max(d,.0001),base=diffuseColor.rgb;
       float id=floor(coatId+.5);
       if(id==1.)base=hullTint;
       vec3 worldEye=districtWorld(look),pt=cameraPosition-d*worldEye;
       vec3 n=districtWorld(normal);
       bool roof=cardinal.y>max(cardinal.x,cardinal.z);
       vec2 uv=roof?p.xz:(cardinal.z>cardinal.x?p.xy:p.zy);
       float span=(id==3.||id==10.)?1.16:2.44;
       vec2 q=uv/span;
       vec3 layer=vec3(q,id==6.?2.:id==10.?6.:id==5.?8.:id==2.?1.:5.);
       vec3 grain=texture(hullDiffuse,layer).rgb;
       vec3 norm=texture(hullBump,layer).rgb;
       vec3 detail=texture(hullDiffuse,vec3(q*3.48,14.)).rgb;
       float wear=.78*grain.g+.22*detail.g;
       float nearField=1.-smoothstep(32.,105.,d);
       vec3 detailColor=clamp(.21+grain*1.37+.18*detail.g,.34,1.53);
       float slope=(id==2.||id==6.)?.45:.13;
       vec2 residual=(norm.rg-.5)*nearField*slope;
       vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
       vec3 g=cross(dy,normal),r=cross(normal,dx);
       vec3 tangent=g*dFdx(q.x)+r*dFdy(q.x),bi=g*dFdx(q.y)+r*dFdy(q.y);
       normal=normalize(normal+residual.x*tangent*inversesqrt(max(1.e-16,dot(tangent,tangent)))+
                          residual.y*bi*inversesqrt(max(1.e-16,dot(bi,bi))));
       float wet=uDistrictWet,night=uDistrictNight;
       bool interior=abs(p.z)<2.455&&abs(p.x)<5.112&&p.y>1.695&&p.y<3.723;
       bool upper=abs(p.z)<1.62&&abs(p.x)<1.82&&p.y>4.015&&p.y<5.687;
       if(id==5.){
         vec3 veneer=texture2D(cabinGrain,uv*vec2(.62,1.76)).rgb;
         detailColor=.25+veneer*vec3(1.32,1.83,2.16);
       }
       if(id==4.||id==11.){
         vec2 cloth=uv*vec2(1.84,1.51);
         vec3 yarn=texture2D(cabinWeave,cloth).rgb;
         float fleck=dot(yarn,vec3(.32,.47,.21));
         detailColor=vec3(clamp(.173+1.71*fleck,.67,1.29));
         float lip=abs(mod(abs(p.z)-1.452+.289,.578)-.289);
         float piping=1.-smoothstep(.002,.007+min(.04,fwidth(lip)),abs(lip-.21));
         float thread=.58+.42*step(.42,fract((roof?p.x:p.y)*61.));
         float tuft=roof?abs(abs(p.x-1.071*floor(p.x/1.071)-.5355)-.212):abs(p.y-2.486);
         float crossFold=sailRing(tuft,.003,.01);
         float seatEdge=smoothstep(.161,.277,lip);
         float stitch=1.-smoothstep(7.,17.,d);
         detailColor*=1.-(.41*piping*thread+.184*crossFold+.21*seatEdge)*stitch;
         if(id==4.)detailColor*=1.+.17*cos(23.*lip)+.086*cos(26.*p.y);
         specularStrength*=.061;
       }
       if(id==12.){
         vec2 grainUV=uv*vec2(.56,1.7);
         vec3 wood=texture2D(cabinGrain,grainUV).rgb;
         detailColor=vec3(.316)+wood*vec3(1.29,1.61,1.77);
         float seatShade=1.-.38*smoothstep(.41,.96,abs(p.z));
         float stain=fract(sin(floor((p.z+.093)/.186)*144.637)*3942.55);
         detailColor*=seatShade*(.852+.202*stain);
         specularStrength*=.16;
       }
       if(id==13.){
         // Perforated headliner with individual warm panels and soft corners.
         vec2 cell=fract(uv*vec2(.936,1.8)+.5)-.5;
         float shade=smoothstep(.28,.5,abs(cell.x));
         detailColor=(.95+.23*grain)*(.941-.077*shade-.19*smoothstep(.6,2.21,abs(p.z)));
         specularStrength*=.12;
       }
       if(id==2.||id==9.)detailColor*=.66+.51*wear;
       if(id==6.&&nearField>.003){
         vec2 fluting=mat2(.707,-.707,.707,.707)*uv*26.;
         vec2 cell=abs(fract(fluting)-.5);
         float groove=1.-smoothstep(.075,.19,min(cell.x,cell.y));
         float aa=1.-smoothstep(.074,.624,fwidth(fluting.x)+fwidth(fluting.y));
         detailColor*=mix(1.,1.+.24*groove-.078,aa);
       }
       if(id==8.){
         vec2 fields=uv*vec2(8.,6.);
         vec2 seams=abs(fract(fields)-.5);
         vec2 aa=clamp(fwidth(fields),.0001,.6);
         vec2 wires=1.-smoothstep(vec2(.008),vec2(.016)+aa,seams);
         float ribbon=max(wires.x,wires.y)*(1.-smoothstep(.2,.82,max(aa.x,aa.y)));
         base+=vec3(.088,.114,.122)*ribbon;
       }
       if(id==0.||id==1.){
         // At steep viewing angles the fasteners and panel seams fade
         // before the tangent-space scratches on the enamel do.
         vec2 spacing=uv*vec2(.794,2.03)+vec2(.398,.313);
         float aa=clamp(fwidth(spacing.x)+fwidth(spacing.y),.002,.46);
         vec2 edge=.5-abs(fract(spacing)-.5);
         float seam=sailRing(edge.x,.0018,aa);
         float pin=length(vec2(edge.x-.017,.101*(fract(uv.y*7.)-.5)));
         float cap=sailRing(pin,.0043,aa*.41);
         float faint=(1.-smoothstep(.021,.099,aa))*float(!roof);
         detailColor*=1.-faint*(.298*seam+.425*cap);
       }
       base*=mix(vec3(1.),detailColor,nearField);
       if(p.y<1.48){
         float splash=smoothstep(.1,.67,.932-p.y+.47*(wear-.44));
         float salt=sailRing(p.y-.632+.26*(grain.r-.5)+.071*(detail.b-.5),.015,.108);
         base=mix(base,base*vec3(.43,.614,.619),splash);
         base+=salt*.083*vec3(.63,.747,.697);
         wet=max(wet,splash);
       }
       if(interior||upper){
         // The cabin has a roof. Suppress direct overhead light and let
         // the aisle skylight and reading lamps set the local illuminance.
         float opening=smoothstep(.3,2.47,abs(p.z));
         float floorGlow=.65+.35*smoothstep(1.74,2.84,p.y);
         float lamps=.18+.776*uDistrictTwilight;
         float fall=1.-smoothstep(.2,1.047,abs(abs(p.z)-.889));
         float pane=.48+.52*smoothstep(.064,.464,abs(fract(p.x/1.075)-.5));
         float lampGlow=smoothstep(2.21,3.74,p.y);
         float shade=1.-.23*lampGlow*(1.-fall);
         totalEmissiveRadiance+=base*vec3(.91,.708,.5)*(.12+lamps*(.452+.391*fall))*floorGlow*shade;
         base*=.283+.227*opening+.161*pane;
         base*=shade;
         specularStrength*=.474;
         wet=0.;
       }else if(id>=14.){
         // A fine ribbed diffuser, with a small unlit border on either side.
         float row=id==15.?p.z:p.y;
         float bar=sin(row*711.);
         float diffuser=.86+.121*bar*(1.-smoothstep(.001,.009,fwidth(row)));
         base=landingTint(dockLevel)*diffuser;
         totalEmissiveRadiance+=base*(.68+1.11*uDistrictTwilight);
         specularStrength*=.19;
       }else if(id!=7.){
         vec3 reflected=reflect(-worldEye,n);
         float trim=step(2.5,id)*(1.-step(3.5,id))+step(9.5,id);
         float polymer=float(id==9.||id==2.);
         float facing=pow(max(0.,1.-abs(dot(worldEye,n))),4.);
         vec3 env=districtReflection(pt,reflected,1.78);
         float optics=trim*.285+float(id==8.)*.148+(1.-polymer)*(.014+.062*wet+.193*facing);
         totalEmissiveRadiance+=env*optics*(.54+.5*wear);
         float sun=pow(clamp(dot(reflected,uDistrictSun),.0,1.),82.)*(1.-night);
         totalEmissiveRadiance+=vec3(1.,.78,.55)*sun*trim*.68;
         // Cove at the rubber skirt and shadow of the overhanging roof.
         if(p.y<1.36)base*=1.-.64*smoothstep(.864,1.41,p.y);
         if(p.y>3.15&&p.y<3.738)base*=1.-.58*smoothstep(3.15,3.72,p.y);
         if(id==6.&&p.y>1.714&&abs(p.x)<6.82&&roof){
           float threshold=1.-smoothstep(5.53,6.79,abs(p.x));
           float strip=1.-smoothstep(.55,1.04,abs(p.z));
           totalEmissiveRadiance+=landingTint(dockLevel)*threshold*strip*
                 (.041+.088*uDistrictTwilight)*(.73+.44*wear);
         }
         base*=1.-.128*wet;
       }
       if(id==7.)totalEmissiveRadiance+=base*(.575+1.752*uDistrictTwilight);
       diffuseColor.rgb=base;
     `)
     shade.attach(program,['reflection'])
   }
   m.customProgramCacheKey=()=> 'bayFerryV2'
   return m
 }
 // Clear glass without colour bars. The falloff and rain beads are anchored
 // to the door and window surfaces, not the camera.
 function glazing(){
   if(!shade)return new T.MeshPhongMaterial({color:0x255a67,opacity:.34,transparent:true,side:T.DoubleSide,depthWrite:false})
   const program={
     uniforms:{harborRain:scene.userData.weather.rain,hullStreak:{value:plates.smut}},
     vertexShader:`
       varying vec3 sp,sn,local,passenger,paneAxis;
       varying float endPane;
       void main(){
         endPane=abs(normal.x);paneAxis=normal;
         passenger=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz);
         vec4 q=modelMatrix*vec4(position,1.);
         sn=normalize(mat3(modelMatrix)*normal); sp=q.xyz;local=position;
         gl_Position=projectionMatrix*viewMatrix*q;
       }
     `,
     fragmentShader:`
       varying vec3 sp,sn,local,passenger,paneAxis;
       varying float endPane;
       uniform float harborRain;
       uniform sampler2D hullStreak;
       vec3 spray(vec2 coord){
         vec2 cell=floor(coord);
         vec3 seed=fract(cell.xyx*vec3(.0971,.102,.103));
         seed+=dot(seed,seed.yzx+33.33);
         vec2 rnd=fract((seed.xx+seed.yz)*seed.zy);
         vec2 p=fract(coord)-.5-.72*(rnd-.5);
         float slide=fract(.31*uDistrictTime+.19*cell.y+1.2*rnd.x);
         p.y+=.094*slide*slide;
         float radius=.034+.102*rnd.y;
         float bump=(1.-smoothstep(.015,radius,length(p*vec2(.92,.66))))*smoothstep(.27,.65,rnd.x);
         return vec3(p*bump*5.7,bump);
       }
       // A few heavier drops merge into wavering trails as they descend.
       // Co-ordinates remain in the pane, even when the boat pitches.
       vec3 runners(vec2 uv){
         float column=floor(9.*uv.x);
         float phase=fract(sin(3.458*column+1.213)*523.951);
         float tm=uDistrictTime*(.117+.291*phase);
         float y=uv.y*3.4+tm+.0374*sin(tm*11.42)+phase*9.;
         vec2 id=vec2(column,floor(y));
         float val=fract(127.621*sin(dot(id,vec2(8.378,1.761))));
         vec2 p=vec2(fract(uv.x*9.)-.2-.6*val,fract(y)-.27);
         p.x+=.014*sin(93.*uv.y+phase)+.009*sin(223.*uv.y+phase);
         float footprint=length(vec2(p.x,1.57*p.y));
         float radius=.013+val*.036;
         float drop=1.-smoothstep(radius*.68,radius,footprint);
         float wet=1.-smoothstep(.0025,.0093,abs(p.x));
         float trail=smoothstep(.006,.04,p.y)*(1.-smoothstep(.03,.45,p.y))*wet;
         float life=smoothstep(.15,.81,val);
         return vec3(vec2(p.x,p.y*1.6)*drop*13.+vec2(p.x*trail*13.,.0),.74*drop+.257*trail)*life;
       }
       // Keep only the distant waterfront strip in exterior glass.
       // The lower hemisphere is rippling water all the way between stops.
       vec3 bayMirror(vec3 p,vec3 ray){
         vec2 radial=normalize(p.xz+vec2(870.,0.));
         float bearing=dot(ray.xz,radial);
         float across=dot(ray.xz,vec2(-radial.y,radial.x));
         float angle=atan(bearing,abs(across)<.00001?.00001:across)*.15915494;
         float altitude=asin(clamp(ray.y,-.9999,.9999));
         float night=uDistrictNight;
         float mood=clamp(uDistrictTwilight-night,.0,1.);
         float v=clamp((altitude+.471239+.00265*(p.y-30.))*.686187,.018,.982);
         vec2 map=vec2(angle+.0032,.875+.125*v);
         vec2 dx=dFdx(map),dy=dFdy(map);
         dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
         dx=dx*1.17+vec2(sign(dx.x+.0000001)*.000244,0.);
         dy=dy*1.17+vec2(.0,sign(dy.y+.0000001)*.000188);
         vec4 strip=textureGrad(uDistrictStrip,map,dx,dy);
         if(uDistrictTwilight>.007)strip=mix(strip,textureGrad(uDistrictStrip,map-vec2(.0,.125),dx,dy),night+.42*mood);
         vec3 city=strip.rgb*strip.rgb*(1.63-.551*night);
         city*=mix(vec3(1.061,1.127,1.26),vec3(1.272,.733,.639),mood);
         vec2 skyUV=vec2((atan(ray.x,abs(ray.z)<.00001?.00001:-ray.z)+.0027*uDistrictTime)*.15915494,clamp(altitude*.63662,.005,.995));
         vec3 a=textureGrad(uDistrictSkyA,skyUV+vec2(uDistrictSkyBlend.x,0.),dx*vec2(-1.,3.72),dy*vec2(-1.,3.72)).rgb;
         vec3 b=textureGrad(uDistrictSkyB,skyUV+vec2(uDistrictSkyBlend.y,0.),dx*vec2(-1.,3.72),dy*vec2(-1.,3.72)).rgb;
         vec3 light=max(vec3(0.),exp2((mix(a,b,uDistrictSkyBlend.z)-.56)/.112)-.03125);
         vec3 sky=light/(.51+light*.55)*mix(vec3(.83,1.04,1.22),vec3(.027,.061,.143),night);
         float below=1.-smoothstep(-.037,.008,ray.y);
         vec3 sea=mix(vec3(.031,.128,.181),vec3(.006,.021,.051),night);
         float ripple=.5+.5*sin(71.*ray.y+19.*ray.z+6.*sin(37.*ray.y-2.161*uDistrictTime));
         vec3 horizon=mix(sky,city,strip.a*(1.-smoothstep(.871,.978,v)));
         return mix(horizon,sea*(.894+.356*ripple),.919*below);
       }
       // Intersect a reflected ray with the ferry's own passenger room.
       // All the dimensions below correspond to the floor, handrails, lamps
       // and seat rows below. No image of the urban street is used here.
       vec3 cabinMirror(vec3 p,vec3 ray){
         bool upper=p.y>4.;
         vec3 size=upper?vec3(1.88,.71,1.66):vec3(5.54,.971,2.574);
         float mid=upper?4.933:2.691;
         p.y-=mid;
         p=clamp(p,-size+.002,size-.002);
         vec3 boxT=(size-sign(ray)*p)/max(abs(ray),vec3(.0001));
         float t=min(boxT.x,min(boxT.y,boxT.z));
         vec3 hit=p+t*ray;
         float dusk=uDistrictTwilight;
         float day=1.-uDistrictNight;
         float wall=1.-smoothstep(.032,.092,abs(abs(hit.z)-size.z));
         float ceiling=smoothstep(size.y-.027,size.y-.008,hit.y);
         float floorSide=1.-smoothstep(.19,.49,hit.y+.971);
         float moulding=1.-smoothstep(.031,.086,abs(mod(hit.x,1.075)-.5375));
         float leg=1.-smoothstep(.023,.096,abs(abs(hit.z)-.887));
         vec3 tint=mix(vec3(.045,.059,.062),vec3(.216,.153,.101),floorSide);
         tint=mix(tint,vec3(.092,.147,.177),wall*(1.-floorSide)*(.37+.48*day));
         tint*=1.-.59*moulding*wall;
         tint=mix(tint,vec3(.365,.316,.246)*(.68+.51*dusk),ceiling);
         // The front and back seat banks produce soft reflected silhouettes.
         if(!upper){
           float side=abs(p.z)>1.796?sign(p.z):-sign(ray.z);
           float s=(side*1.765-p.z)/(abs(ray.z)>.0001?ray.z:.0001);
           vec3 chair=p+s*ray;
           float repeatX=abs(mod(chair.x,1.071)-.536);
           float seat=(1.-smoothstep(.179,.326,repeatX))*
                      (1.-smoothstep(.272,.359,chair.y))*
                      (1.-smoothstep(4.02,4.319,abs(chair.x)));
           if(s>0.&&s<t){
             vec3 cotton=mix(vec3(.014,.083,.093),vec3(.35,.339,.278),smoothstep(.09,.17,chair.y));
             tint=mix(tint,cotton,seat*.76);
           }
         }
         float bulbs=ceiling*leg*(.53+1.14*dusk);
         return tint*(.644+.251*day)+bulbs*vec3(1.,.772,.472);
       }
       void main(){
         vec3 incident=sp-cameraPosition;
         float d=max(.0001,length(incident)); incident/=d;
         vec3 n=normalize(sn);
         vec2 uv=vec2(endPane>.65?local.z:local.x,local.y);
         float speck=texture2D(hullStreak,uv*.585).r;
         vec3 wet=vec3(0.);
         if(harborRain>.001&&d<31.){
           wet=harborRain*(.792*spray(uv*vec2(42.,37.))+.413*spray(uv*vec2(101.,89.)))*(1.-smoothstep(9.,31.,d));
           if(d<6.)wet+=runners(uv)*harborRain*(1.-smoothstep(2.,6.,d));
         }
         n=normalize(n+vec3(.147*wet.x+.0046*speck,.24*wet.y,.161*wet.x-.0009));
         float edge=1.-min(abs(dot(n,incident)),1.);
         float fres=.063+.91*pow(edge,3.42);
         bool upper=local.y>4.;
         vec3 eye=abs(passenger);
         bool inside=upper?(eye.x<1.889&&eye.z<1.66&&eye.y>4.06&&eye.y<5.704):
            (eye.x<5.555&&eye.z<(abs(local.x)>5.486?3.406:2.579)&&eye.y>1.696&&eye.y<3.731);
         vec3 c;
         float a;
         if(inside){
           vec3 path=normalize(local-passenger);
           vec3 surface=normalize(paneAxis+vec3(.084*wet.x,.173*wet.y,.092*wet.x));
           vec3 ray=reflect(path,surface);
           vec3 reflected=cabinMirror(local,ray);
           float glint=clamp(.039+.47*pow(edge,3.34)+.031*uDistrictTwilight,.029,.292);
           float trace=max(0.,speck-.285)*.069;
           c=reflected+vec3(.004,.009,.012)+trace*.284;
           a=glint+trace*.8;
           float bubble=clamp(.94*wet.z+.66*abs(wet.y),.0,1.);
           float highlight=smoothstep(-.052,.133,-wet.y+.031*wet.x);
           vec3 bead=mix(vec3(.006,.013,.032),vec3(.849,.929,1.),highlight);
           c=mix(c,bead,bubble);
           a=clamp(a+.561*bubble,0.,.85);
         }else{
           vec3 r=reflect(incident,n);
           vec3 env=bayMirror(sp,r);
           vec3 dark=.6*districtLight(sp+7.*r);
           float sun=pow(clamp(dot(r,uDistrictSun),0.,1.),179.)*(1.-uDistrictNight)*(1.-harborRain);
           float crest=1.-smoothstep(-.21,.02,r.y);
           vec3 sea=mix(vec3(.052,.182,.211),vec3(.007,.023,.055),uDistrictNight);
           vec3 view=mix(env,sea,.78*crest);
           c=view*vec3(.724,.821,.861)*(.52+.55*fres)+vec3(.007,.016,.023)+.16*dark;
           c+=.76*sun*vec3(1.,.84,.65)+wet.z*vec3(.12,.14,.19)+.023*speck;
           a=clamp(.449+.45*fres+.032*speck+.19*wet.z-.127*uDistrictTwilight,.22,.94);
         }
         gl_FragColor=vec4(c,a);
         #include <colorspace_fragment>
       }
     `
   }
   shade.attach(program,[])
   return new T.ShaderMaterial({...program,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
 }
 const glass=glazing()

 const cylinders=[6,8,10,12,16].map(n=>new T.CylinderGeometry(1,1,1,n))
 const plane=new T.PlaneGeometry(),ring=new T.TorusGeometry(.35,.084,9,40)
 const cord=new T.TorusGeometry(.444,.012,6,32),up=new V(0,1,0),pole=new V()
 const curved=new Map()
 function polypanel(rows,cols,fn){
   const pos=[],idx=[],stride=cols+1
   for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
     const k=i*stride+j
     pos.push(...fn(i,j,i/rows,j/cols))
     if(i&&j)idx.push(k-stride-1,k-stride,k,k-stride-1,k,k-1)
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
   return g
 }
 function fillet(l,w,h,r,bevel=0,steps=4){
   const key=[l,w,h,r,bevel,steps].join('/')
   if(curved.has(key))return curved.get(key)
   const e=Math.min(bevel,.48*w,.48*h,.48*l,r*.89)
   const levels=e?[[0,-h*.5],[e,-h*.5+e],[e,h*.5-e],[0,h*.5]]:[[0,-h*.5],[0,h*.5]]
   const g=polypanel(levels.length+1,4*(steps+1),(i,j)=>{
     const cover=i===0||i===levels.length+1
     const [extrude,y]=levels[clamp(i-1,0,levels.length-1)]
     const corner=Math.floor(j/(steps+1))%4,angle=(corner+(j%(steps+1))/steps)*PI*.5
     const x=(corner===0||corner===3?1:-1)*(l*.5-r)
     const z=(corner<2?1:-1)*(w*.5-r)
     const radius=r-e+extrude
     return cover?[0,y,0]:[x+radius*cos(angle),y,-z-radius*sin(angle)]
   })
   // The large top and bottom faces must not pull the side normals flat.
   const cols=4*(steps+1)+1,normal=g.attributes.normal
   for(let j=0;j<cols;j++)for(const side of [0,1]){
     const c=side?normal.count-1-j:j
     normal.setXYZ(c,0,side?1:-1,0)
     if(e)normal.setXYZ(c+(side?-cols:cols),0,side?1:-1,0)
   }
   curved.set(key,g)
   return g
 }
 function batch(parent,ink=false){
   const pos=[],norm=[],tint=[],idx=[],tags=[],v=new V(),c=new T.Color(),nm=new T.Matrix3()
   function imprint(col,geo){
     nm.getNormalMatrix(matrix);c.set(col)
     const o=pos.length/3,key=paintCode.get(col)||0
     const {position,normal}=geo.attributes
     for(let i=0;i<position.count;i++){
       v.fromBufferAttribute(position,i).applyMatrix4(matrix)
       pos.push(v.x,v.y,v.z)
       v.fromBufferAttribute(normal,i).applyMatrix3(nm).normalize()
       norm.push(v.x,v.y,v.z)
       tint.push(c.r,c.g,c.b)
       if(ink)tags.push(key)
     }
     const ids=geo.index.array
     for(let i=0;i<ids.length;i++)idx.push(ids[i]+o)
   }
   function stamp(x,y,z,w,h,d,col,geo=cube,ry=0,rx=0,rz=0){
     obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz,'YXZ')
     obj.updateMatrix();imprint(col,geo)
   }
   stamp.bar=(a,b,r,col,j=1)=>{
     pole.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
     const h=pole.length()
     if(h<.000001)return
     obj.quaternion.setFromUnitVectors(up,pole.multiplyScalar(1/h))
     obj.scale.set(r,h,r);obj.position.set((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5)
     obj.updateMatrix();imprint(col,cylinders[j])
   }
   stamp.round=(x,y,z,w,h,d,r,col,edge=.0,j=4,ry=0,rx=0,rz=0)=>{
     stamp(x,y,z,1,1,1,col,fillet(w,d,h,r,edge,j),ry,rx,rz)
   }
   stamp.count=()=>pos.length/3
   function build(material=mat){
     const g=new T.BufferGeometry()
     for(let [key,data] of [['position',pos],['normal',norm],['color',tint]])g.setAttribute(key,new T.Float32BufferAttribute(data,3))
     if(ink)g.setAttribute('hullInk',new T.Uint8BufferAttribute(tags,1))
     g.setIndex(idx)
     const mesh=new T.Mesh(g,material)
     if(parent)parent.add(mesh)
     return mesh
   }
   return [stamp,build]
 }

 // The same mould is reused by all four shuttles. The narrow crests of the
 // bows grow over a pair of tapered demi-hulls, not intersecting solids.
 function demiHulls(b,high){
   const xs=high?[-7.123,-7.04,-6.84,-6.47,-5.72,-4.23,-2.71,-1.25,0,1.25,2.71,4.23,5.72,6.47,6.84,7.04,7.123]:
                 [-7.123,-6.82,-5.67,-3.65,0,3.65,5.67,6.82,7.123]
   const bands=high?[[-.77,.00],[-.71,.39],[-.54,.68],[-.18,.892],[.165,.971],[.261,.99],[.351,1],
     [.72,1.02],[.884,1.018],[.926,1.013],[1.2,1.024],[1.379,.972]]:
     [[-.77,0],[-.46,.78],[.16,.97],[.747,1.02],[1.379,.972]]
   for(let side of sides)for(let face of sides){
     function point(k,j){
       const x=xs[k],[h,f]=bands[j],r=abs(x)/7.123
       const shape=Math.max(.0,1-r**6)
       const z=f*.745*(Math.sqrt(shape)*.932+.068*(1-r))
       const y=h+(1.379-h)*.499*r**6
       return [x,y,side*2.11+face*z]
     }
     const panels=high?[[0,4,0x172332],[4,5,0x8b3027],[5,8,navy],[8,9,0xb5e6e3],[9,11,coast]]:
       [[0,3,navy],[3,4,coast]]
     for(const [a,c,hue] of panels){
       const g=polypanel(c-a,xs.length-1,(u,v)=>point(face>0?v:xs.length-1-v,u+a))
       b(0,0,0,1,1,1,hue,g)
     }
   }
   b.round(0,1.377,0,14.09,.161,5.742,.974,gasket,.036,high?5:2)
   b.round(0,1.511,0,14.344,.203,5.853,.524,white,.04,high?5:2)
   b.round(0,1.531,0,14.399,.125,5.93,.523,rubber,.025,high?5:2)
   b.round(0,1.66,0,14.345,.108,5.878,.514,white,.019,high?5:2)
   for(const e of sides){
     // Overlapping threshold and the non-slip nosing under each hinge.
     if(high){
       b(7.1791*e,1.641,0,.078,.104,1.596,steel)
       b(7.173*e,1.703,0,.026,.020,1.596,piping)
       b(7.177*e,1.684,0,.052,.018,1.592,gasket)
     }
     for(const d of sides)for(const j of [1.285,2.41]){
       b(7.242*e,1.47,d*j,.179,.374,.305,rubber)
       if(high)for(let k of [-1,0,1])b(7.334*e,1.47,d*j+.091*k,.009,.291,.027,0x36404b)
     }
   }
 }
 function frames(front,windows,high){
   const b=front,g=windows
   // Guard panels stop beside the door tracks. The centre 1.66 m is
   // always clear at both ends when the two door leaves have slid back.
   for(const d of sides){
     b(0,1.974,d*2.535,9.786,.539,.199,route)
     b(0,2.251,d*2.532,9.866,.084,.215,white)
     b(0,3.673,d*2.531,9.832,.134,.232,navy)
     if(high){
       b(0,1.78,d*2.638,9.79,.053,.046,chrome)
       b(0,2.277,d*2.642,9.82,.061,.025,gasket)
       b(0,3.628,d*2.641,9.81,.078,.036,gasket)
       b(0,2.306,d*2.619,9.822,.025,.072,chrome)
       b(0,2.24,d*2.407,9.776,.087,.201,timber)
       b(0,2.197,d*2.4,9.746,.044,.176,navy)
       g(0,2.956,d*2.563,9.767,1.345,1,white,plane,d>0?0:PI)
     }else b(0,2.955,d*2.556,9.78,1.359,.025,0x203b51)
     for(let n=0;n<=9;n++){
       const x=(n-4.5)*1.075
       b(x,2.963,d*2.556,.095,1.382,.17,gasket)
       if(high){
         b(x,2.967,d*2.641,.057,1.343,.028,steel)
         b(x,2.958,d*2.44,.081,1.274,.078,white)
         for(let y of [2.371,3.56])b(x,y,d*2.657,.013,.013,.014,gasket,bulb)
       }
     }
     for(const e of sides){
       // Chamfered quarter windows, forward windshields, sliding door pockets.
       const yaw=e*d*PI*.25,sideX=5.096*e,sideZ=2.329*d
       b(sideX,1.973,sideZ,.773,.54,.184,route,cube,yaw)
       b(sideX,2.251,sideZ,.762,.084,.194,white,cube,yaw)
       b(sideX,3.673,sideZ,.773,.131,.192,navy,cube,yaw)
       b(5.355*e,1.971,1.469*d,.168,.532,1.298,route)
       b(5.355*e,2.254,1.469*d,.179,.082,1.298,white)
       b(5.353*e,3.662,1.469*d,.181,.126,1.298,navy)
       b(5.351*e,2.679,.861*d,.204,1.938,.111,gasket)
       b(5.347*e,2.948,2.065*d,.161,1.387,.101,gasket)
       if(high){
         b(5.438*e,2.937,2.066*d,.02,1.357,.056,steel)
         b(5.453*e,2.656,.858*d,.012,1.86,.068,piping)
         b(5.23*e,1.799,.856*d,.067,.149,.061,gasket)
         b(sideX,2.307,sideZ,.73,.035,.101,chrome,cube,yaw)
         g(sideX,2.961,sideZ,.731,1.354,1,white,plane,yaw+(d<0?PI:0))
         g(5.363*e,2.952,1.469*d,1.159,1.343,1,white,plane,e*PI*.5)
         // Hinged wipers and the lower stainless-steel frame at the bow.
         b(5.427*e,2.326,1.47*d,.038,.049,1.123,gasket)
         b(5.418*e,3.602,1.47*d,.069,.036,1.129,gasket)
         b.bar([5.389*e,3.574,d*1.896],[5.388*e,2.904,d*1.406],.012,rubber)
         b.bar([5.392*e,3.051,d*1.85],[5.394*e,2.811,d*1.041],.017,gasket)
         b(5.401*e,3.566,d*1.897,.061,.068,.071,chrome,bulb)
       }else{
         b(sideX,2.952,sideZ,.743,1.375,.025,0x234459,cube,yaw)
         b(5.356*e,2.936,1.467*d,.046,1.392,1.183,0x1e3850)
       }
     }
     b(5.371*d,3.666,0,.326,.096,1.929,gasket)
     if(high){
       b(5.468*d,3.687,0,.252,.1,3.742,white)
       b(5.489*d,1.721,0,.196,.017,3.572,steel)
       b(5.529*d,1.734,0,.013,.009,3.572,gasket)
       b(5.364*d,1.725,0,.029,.018,1.667,gold)
       for(let e of sides){
         b(5.534*d,3.439,e*1.973,.179,.35,.072,steel)
         b(5.61*d,3.456,e*1.973,.049,.213,.065,jambLED)
       }
     }else{
       b(5.43*d,2.654,0,.105,1.911,1.62,0x26465e)
       b(5.523*d,2.663,0,.093,1.877,.071,white)
     }
   }
   b.round(0,3.789,0,11.735,.174,5.82,.712,white,.032,high?5:2)
   b.round(0,3.908,0,11.643,.103,5.773,.708,route,.023,high?5:2)
   if(high){
     b.round(0,3.693,0,11.672,.054,5.732,.718,navy,.013)
     b.round(0,3.972,0,11.493,.045,5.634,.714,0xc1cbcc,.01)
     // The route display is set in an overhanging header above each door.
     for(const e of sides){
       b(5.862*e,3.814,0,.108,.362,2.817,gasket)
       b(5.918*e,3.976,0,.023,.033,2.74,chrome)
       b(5.919*e,3.652,0,.022,.023,2.74,chrome)
       for(let d of sides){
         b(5.918*e,3.814,1.377*d,.021,.346,.037,chrome)
         b(5.782*e,3.753,1.749*d,.184,.131,.414,gasket)
         b(5.884*e,3.758,1.747*d,.066,.073,.352,beam)
       }
     }
   }
 }
 function flybridge(b,g,high){
   // Compact bridge deck with the operator console behind real glazing.
   b.round(0,4.317,0,3.824,.693,3.37,.481,white,.04,high?4:2)
   b.round(0,4.592,0,3.88,.117,3.414,.519,navy,.024,high?4:2)
   b.round(0,5.728,0,4.33,.184,3.78,.634,route,.038,high?5:2)
   b.round(0,5.619,0,4.29,.052,3.736,.606,white,.018,high?4:2)
   if(!high)b(0,5.117,0,3.695,.958,3.167,0x123650)
   else{
     b.round(0,5.84,0,4.091,.055,3.625,.547,white,.014,4)
     b(0,4.73,0,.437,.308,.526,navy)
     b.round(0,5.041,0,.559,.544,.623,.085,gasket,.041,3)
     for(const e of sides){
       g(0,5.13,1.609*e,2.877,.997,1,white,plane,e>0?0:PI)
       g(1.846*e,5.13,0,2.393,1.005,1,white,plane,PI*.5*e)
       b(1.851*e,5.141,0,.121,1.023,.064,gasket)
       b(1.919*e,5.157,0,.031,1.011,.044,steel)
       b(1.393*e,4.757,0,.512,.274,2.204,navy)
       b(1.33*e,4.912,0,.379,.084,2.163,0x253749)
       for(const d of sides){
         const x=1.647*e,z=1.408*d
         g(x,5.13,z,.586,1.006,1,white,plane,e*d*PI*.25+(d<0?PI:0))
         b(1.444*e,5.134,1.611*d,.078,1.004,.113,gasket)
         b(1.846*e,5.134,1.203*d,.124,1.003,.091,gasket)
         b(.454*e,5.122,1.621*d,.068,1.009,.104,gasket)
         b(.454*e,5.122,1.681*d,.041,1.009,.036,steel)
         b(1.421*e,5.139,1.665*d,.057,1.006,.057,steel)
         b(1.91*e,5.147,1.184*d,.038,1.013,.049,steel)
         b(1.363*e,4.981,.615*d,.133,.215,.539,gasket,cube,0,0,-e*.215)
         b(1.293*e,5.,.615*d,.041,.184,.474,0x4f8398,cube,0,0,-e*.215)
         b.bar([1.899*e,5.57,1.143*d],[1.902*e,4.944,.381*d],.01,rubber)
         b.bar([1.911*e,5.051,.976*d],[1.91*e,4.858,.086*d],.015,gasket)
       }
     }
   }
   b(-.413,6.356,0,.066,1.063,.066,navy,drum)
   b(-.413,6.724,0,.114,.103,1.433,white)
   b(.988,6.011,0,.241,.251,.241,white,bulb)
   if(high){
     b(-.413,5.929,0,.175,.153,.178,white,drum)
     b(.988,5.902,0,.296,.091,.296,navy,drum)
     b(-.413,6.89,0,.052,.127,.052,amber,drum)
     for(let s of sides){
       b.bar([-.414,6.711,.647*s],[-.412,7.084,.681*s],.016,gasket)
       b.bar([-.402,6.419,0],[-.412,6.725,.619*s],.018,steel)
       b(-.413,6.817,.636*s,.059,.086,.059,s>0?lightRed:lightGreen,cylinders[1])
       b(.101,5.988,s*1.341,.149,.231,.149,steel,cylinders[2])
       b(.117,6.091,s*1.341,.18,.126,.18,white,bulb)
     }
   }
 }

 function cabin(b){
   b(0,1.724,0,10.579,.019,4.875,0x344651)
   b(0,1.739,0,10.518,.019,1.935,aisle)
   b(0,3.682,0,10.324,.067,4.753,liner)
   for(let j=-5;j<=5;j++){
     if(j<5)b(0,1.75,.186*j+.093,10.463,.003,.004,0x473421)
     for(let i=0;i<7;i++){
       const x=-5.19+1.548*i+.469*((j+5)%3)
       b(x,1.749,j*.186,.007,.003,.18,0x512f16)
     }
   }
   for(let j=-4;j<=4;j++){
     const x=1.072*j
     b(x,3.646,0,.018,.008,4.7,steel)
     if(j%2===0){
       b(x,3.635,0,.171,.043,.171,0x715e4e,cylinders[4])
       b(x,3.616,0,.153,.028,.153,steel,cylinders[4])
       b(x,3.599,0,.117,.011,.117,0x343b3d,cylinders[4])
       for(let q=-3;q<=3;q++)b(x+q*.031,3.591,0,.014,.014,.214-.011*q*q,steel)
     }else{
       b(x,3.625,0,.084,.052,.084,chrome,cylinders[2])
       b(x,3.589,0,.061,.021,.061,amber,cylinders[2])
     }
   }
   for(let s of sides){
     b(0,1.758,s*.952,10.512,.023,.047,steel)
     b(0,1.748,s*1.78,9.029,.036,1.421,gasket)
     b(0,1.959,s*2.342,9.414,.436,.189,0x774b35)
     b(0,2.142,s*2.335,9.351,.097,.234,timber)
     b(0,3.607,s*.883,10.337,.071,.133,white)
     b(0,3.551,s*.883,10.223,.042,.092,amber)
     for(let row=-4;row<=4;row++){
       const x=row*1.074
       b(x,3.558,s*.883,.038,.078,.14,chrome)
       b(x,1.772,s*.952,.162,.036,.054,navy)
       b(x,1.781,s*.944,.126,.026,.051,amber)
       b(x,3.636,s*1.47,.928,.034,.234,0x8e8d85)
       for(let l=-2;l<=2;l++)b(x,3.614,s*1.47+l*.038,.838,.012,.013,0x464b50)
       if(row%2===0){
         b(x,1.796,s*1.072,.054,.085,.054,steel,cylinders[2])
         b(x,3.62,s*1.072,.05,.066,.05,steel,cylinders[2])
       }
     }
     b(0,3.289,s*2.228,9.615,.043,.421,steel)
     b.bar([-4.811,3.331,s*2.024],[4.811,3.331,s*2.024],.016,chrome)
     b.bar([-4.732,3.278,s*1.134],[4.732,3.278,s*1.134],.019,chrome)
     for(let i=0;i<=8;i++){
       const x=1.074*(i-4)
       b.bar([x,3.266,s*1.134],[x,3.624,s*1.134],.013,chrome,0)
       b.bar([x,3.28,s*2.041],[x,3.622,s*2.399],.029,steel,0)
       if(i%2===0)b.bar([x,1.78,s*1.072],[x,3.646,s*1.072],.019,chrome)
       if(i%3===0){
         b.round(x,3.416,s*2.254,.617,.214,.319,.074,i===0?0x895332:navy,.034,2)
         b(x,3.49,s*2.065,.134,.029,.053,steel)
       }
     }
     // Four groups of facing seats, two seats abreast, with clear aisle.
     for(let row=0;row<8;row++){
       const x=(row-3.5)*1.071,d=row%2===1?1:-1
       b(x,1.929,s*1.748,.321,.337,.763,0x24364a)
       b(x,1.894,s*1.748,.326,.286,.608,steel)
       b(x,2.092,s*1.748,.474,.087,1.21,navy)
       for(let v of sides){
         const z=s*(1.741+.289*v)
         b.round(x,2.182,z,.503,.141,.535,.087,sailcloth,.041,2)
         b.round(x+.263*d,2.583,z,.139,.873,.552,.062,sailcloth,.038,2,0,0,-d*.115)
         b.round(x+.301*d,2.915,z,.163,.222,.558,.061,headrest,.021,2,0,0,-d*.115)
         b(x+.227*d,2.829,z,.014,.018,.473,route,cube,0,0,-d*.115)
         // Fold-down tray, hinge and catch on the non-seating side.
         b.round(x+.342*d,2.539,z,.035,.303,.431,.013,0x9caca9,.008,2,0,0,-d*.115)
         b(x+.375*d,2.694,z,.029,.047,.078,gasket,cube,0,0,-d*.115)
         for(const k of sides)b(x+.331*d,2.397,z+k*.169,.049,.039,.054,steel)
         b(x+.219*d,2.892,z,.02,.069,.166,0x183946,cube,0,0,-d*.115)
       }
       for(const z of [1.167,1.739,2.296]){
         b.bar([x+.084*d,2.116,z*s],[x+.061*d,2.402,z*s],.025,chrome,0)
         b.round(x+.036*d,2.411,z*s,.341,.056,.064,.025,timber,.014,2)
       }
     }
     b(4.839*s,1.966,1.585,.34,.485,.72,navy)
     b(4.834*s,2.236,1.582,.38,.068,.751,timber)
     b(4.812*s,2.382,1.668,.218,.222,.216,0x707262)
     b(4.812*s,2.526,1.668,.245,.076,.244,amber,bulb)
     b(4.841*s,2.403,-1.718,.26,1.343,.688,navy)
     b(4.69*s,2.465,-1.716,.058,.954,.521,white)
     b(4.654*s,2.688,-1.716,.034,.351,.415,0x25658b)
     for(let j=0;j<4;j++)b(4.656*s,2.321-j*.038,-1.716,.034,.014,.311,steel)
   }
 }
 function promenade(b,high){
   for(let e of sides)for(let d of sides){
     // Fold the outermost handrail around a radiused corner. Neither side
     // crosses the doorway or the hinged aluminium landing bridge.
     const curve=[[5.152,2.682],[6.562,2.682],[6.758,2.599],[6.842,2.414],[6.842,.937]]
     const upright=(x,z)=>{
       b(x*e,2.214,z*d,.031,1.03,.031,steel,cylinders[1])
       b(x*e,1.766,z*d,.063,.099,.063,gasket,cylinders[1])
     }
     if(high){
       for(const [x,z] of [[5.152,2.682],[6.562,2.682],[6.842,2.414],[6.842,1.692],[6.842,.937]])upright(x,z)
       for(let y of [2.722,2.254,1.946]){
         for(let j=1;j<curve.length;j++){
           const [a,c]=curve[j-1],[u,v]=curve[j]
           b.bar([e*a,y,d*c],[e*u,y,d*v],y>2.6?.032:.014,y>2.6?chrome:steel)
         }
       }
       for(let y of [2.716,2.259]){
         b.bar([e*6.842,y,d*.937],[e*5.668,y,d*.937],y>2.6?.029:.014,chrome)
         b(e*5.668,y,d*.937,.042,.042,.041,steel,bulb)
       }
       b(5.668*e,2.216,d*.937,.024,1.023,.024,steel,cylinders[2])
       for(let z of [.886,1.008])b(7.144*e,2.211,d*z,.067,1.037,.055,navy)
       b(7.144*e,2.681,d*.951,.11,.098,.168,lightGreen)
       b.bar([7.141*e,2.716,d*.945],[6.841*e,2.716,d*.938],.031,chrome)
       b.bar([7.141*e,2.252,d*.945],[6.841*e,2.252,d*.938],.017,steel)
       b.bar([7.136*e,1.823,.886*d],[6.767*e,1.815,.886*d],.028,gold)
       b(6.281*e,1.722,d*1.734,1.228,.027,1.221,deck)
       b(6.196*e,1.724,d*.803,1.415,.017,.062,gold)
       b(6.129*e,1.724,d*.732,1.271,.017,.017,gasket)
       b(6.154*e,1.729,d*.41,1.244,.031,.772,deck)
       // Spherical ends and a coiled line sit on the raised fairlead pad.
       b.round(6.083*e,1.786,2.335*d,.699,.124,.276,.064,steel,.019,3)
       for(let k of sides){
         b((6.087+k*.163)*e,1.941,d*2.34,.05,.208,.05,navy,cylinders[2])
         b((6.087+k*.279)*e,2.041,d*2.34,.05,.046,.046,chrome,bulb)
       }
       b.bar([5.804*e,2.041,d*2.34],[6.368*e,2.041,d*2.34],.037,steel)
       for(let n=0;n<5;n++){
         const radius=.231-.031*n
         for(let j=0;j<16;j++){
           const a=j*PI/8,p=(j+1)*PI/8
           b.bar([e*(6.362+radius*cos(a)),1.759+.0025*n,d*(1.553+radius*sin(a))],
                 [e*(6.362+radius*cos(p)),1.759+.0025*n,d*(1.553+radius*sin(p))],.016,0xba9b64,0)
         }
       }
       b.bar([6.364*e,1.818,2.314*d],[6.587*e,1.771,1.618*d],.016,0xb39265,0)
     }else{
       b(6.842*e,2.214,d*.937,.06,1.03,.06,white)
       b(6.842*e,2.214,d*2.584,.06,1.03,.06,white)
       b(6.842*e,2.724,d*1.76,.062,.062,1.705,white)
       b(6.038*e,2.724,d*2.584,1.665,.062,.051,white)
       if(d>0)b(7.218*e,2.181,0,.056,.936,1.628,navy)
     }
   }
 }
 function details(b){
   for(const d of sides){
     // Beneath the rub rail, the thin boot stripe is interrupted by the
     // fairlead brackets. Wrapped fenders hang from stainless pad-eyes.
     for(let j=-2;j<=2;j++){
       const x=2.15*j
       b(x,1.511,2.966*d,.115,.539,.052,chrome)
       b(x,1.229,3.004*d,.105,.56,.105,rubber,cylinders[3])
       for(let y of [.951,1.51]){
         b(x,y,3.004*d,.099,.059,.097,rubber,bulb)
         b(x,y,3.004*d,.036,.126,.031,0xb4a888,cylinders[0])
       }
       b.bar([x,1.508,3.008*d],[x,1.736,d*2.834],.016,0xc4b587)
       for(let y of [1.022,1.428])b(x,y,3.004*d,.109,.018,.109,0x485261,cylinders[3])
       b(x,1.743,d*2.829,.056,.064,.061,chrome,bulb)
     }
     for(let j=-4;j<=4;j++){
       b(j*1.057,1.627,d*2.922,.473,.026,.034,gasket)
       for(const e of sides)b(j*1.057+.301*e,1.621,d*2.938,.031,.034,.047,steel,cylinders[0],0,PI*.5)
     }
     for(const e of sides){
       // Wrapped tapes and a grab line on each toroidal lifebuoy.
       const x=4.506*e,y=2.752,z=2.789*d
       b(x,y,z,.824,.945,.085,navy)
       b(x,y,z+d*.089,1,1,1,0xf36421,ring)
       b(x,y,z+d*.092,1,1,1,0xe9d4ae,cord)
       for(let n=0;n<4;n++){
         const a=PI*.5*n+.47
         b(x+.347*cos(a),y+.347*sin(a),z+d*.089,.179,.126,.17,white,cube,0,0,a)
         b(x+.344*cos(a),y+.344*sin(a),z+d*.178,.174,.021,.014,steel,cube,0,0,a)
         b(x+.469*cos(a),y+.469*sin(a),z+d*.073,.027,.032,.058,chrome,cylinders[1],0,PI*.5)
       }
       for(const m of sides){
         b(x+.23*m,2.938,d*2.726,.042,1.348,.051,steel)
         for(let h of [2.284,3.587])b(x+.23*m,h,d*2.677,.069,.063,.129,steel)
       }
       for(let i=0;i<2;i++){
         const xx=e*(2.54+1.627*i)
         b.round(xx,4.074,d*1.081,1.484,.142,1.683,.061,steel,.023,2)
         b(xx,4.154,d*1.081,1.381,.041,1.56,sunCell)
         for(let k of sides){
           b(xx+k*.683,4.16,d*1.081,.027,.041,1.585,chrome)
           b(xx,4.16,d*(1.081+.79*k),1.384,.041,.026,chrome)
         }
       }
       b.round(5.161*e,4.197,1.034*d,.514,.415,1.423,.069,white,.025,2)
       for(let j=0;j<14;j++)b(5.428*e,4.223,d*(.426+.095*j),.033,.208,.047,gasket)
       b(5.161*e,4.409,d*1.034,.391,.019,1.242,steel)
       for(let j=0;j<12;j++)b(5.167*e,4.421,d*(.497+.098*j),.281,.019,.051,gasket)
       b(4.79*e,4.061,d*2.071,.131,.181,.131,gasket,cylinders[2])
       b(4.79*e,4.191,d*2.071,.119,.139,.119,e*d<0?lightRed:lightGreen,cylinders[3])
       b(4.79*e,4.277,d*2.071,.135,.049,.135,white,cylinders[3])
       b.bar([5.277*e,3.714,d*2.498],[5.551*e,3.134,d*2.924],.026,chrome)
       b(5.548*e,3.122,2.924*d,.074,.176,.087,navy,bulb)
     }
     for(let i=0;i<9;i++){
       const x=(i-4)*1.075
       b(x,3.538,d*2.603,.957,.07,.059,navy)
       if(i>0&&i<8){
         b(x-.457,3.388,d*2.357,.039,.303,.043,0xc7b999)
         b(x-.459,3.218,d*2.351,.042,.065,.068,timber)
         b(x-.46,3.186,d*2.351,.021,.019,.033,chrome,cylinders[1])
       }
     }
   }
 }

 // All four routes share a painted ceramic sign sheet. Local lettering,
 // hydrographic draught marks and the aisle safety diagram have real UVs.
 function paintedSigns(){
   const sheet=document.createElement('canvas')
   sheet.width=1024;sheet.height=1408
   const c=sheet.getContext('2d')
   const rect=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h)}
   const text=(s,x,y,size,t,w)=>{
     c.font='bold '+size+'px "Microsoft YaHei", "PingFang SC", sans-serif'
     c.textAlign='left';c.fillStyle=t;c.fillText(s,x,y,w)
   }
   const coal='#0e2129',paper='#fffbe9',ochre='#ffb639',cyan='#aafaf8'
   for(let i=0;i<4;i++){
     const v=128*i
     rect(0,v,1024,128,coal)
     rect(12,v+14,157,99,ochre)
     text('F0'+(i+1),21,v+92,73,coal,141)
     text(placeNames[i]+'站',204,v+93,77,paper,274)
     text('⇄',489,v+92,74,cyan,91)
     text('内城码头',613,v+93,77,paper,362)
     for(let y=v+3;y<v+128;y+=4)rect(0,y,1024,1,'rgba(4,12,23,.21)')
     const u=512+i*83
     rect(0,u,1024,83,'#123451')
     rect(0,u+3,1024,2,cyan);rect(0,u+78,1024,2,cyan)
     text(placeNames[i]+'    0'+(i+1),25,u+61,57,paper,276)
     text('海上巴士',357,u+61,55,cyan,274)
     text('BAY   FERRY',691,u+57,46,paper,302)
     rect(316,u+17,3,47,ochre);rect(651,u+17,3,47,ochre)
   }
   rect(0,844,1024,180,coal)
   rect(0,851,616,154,ochre)
   text('当心脚下',31,954,96,coal,553)
   rect(624,851,398,154,paper)
   text('FERRY',647,928,64,coal,346)
   text('登船口',656,984,43,coal,327)
   // Seats 01A–08D and the line diagram beside each entrance.
   for(let row=0;row<8;row++)for(let n=0;n<4;n++){
     const x=row*128,y=1024+48*n
     rect(x,y,128,48,'#153349')
     text('0'+(row+1)+'ABCD'[n],19+x,39+y,42,paper,88)
   }
   for(let n=0;n<4;n++){
     const x=256*n
     rect(x,1216,256,192,'#142b40')
     rect(x,1216,256,48,'#0c8fb2')
     text('F0'+(n+1)+'   海上巴士',x+13,1252,29,paper,230)
     rect(x+32,1282,6,91,cyan)
     rect(x+23,1281,24,24,ochre)
     rect(x+23,1353,24,24,paper)
     text(placeNames[n]+'站',x+74,1307,34,paper,158)
     text('内城码头',x+74,1378,34,paper,158)
   }
   const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   return new T.MeshBasicMaterial({map,side:T.DoubleSide})
 }
 const ceramic=paintedSigns()
 function lettering(i,shore=false){
   const pos=[],indices=[],uv=[]
   function sign(x,y,z,w,h,yaw,left,row,width,height){
     const a=pos.length/3
     for(let [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
       pos.push(x+(u-.5)*w*cos(yaw),y+(v-.5)*h,z-(u-.5)*w*sin(yaw))
       uv.push((left+3+u*(width-6))/1024,1-(row+3+(1-v)*(height-6))/1408)
     }
     indices.push(a,a+1,a+2,a,a+2,a+3)
   }
   for(const e of sides){
     if(shore){
       sign(-5.39+.099*e,4.692,0,3.827,.466,e*PI*.5,0,i*128,1024,128)
       continue
     }
     sign(5.921*e,3.812,0,2.679,.282,e*PI*.5,0,i*128,1024,128)
     sign(0,1.997,2.639*e,3.651,.321,e<0?PI:0,0,512+83*i,1024,83)
     sign(0,4.337,1.69*e,2.853,.226,e<0?PI:0,0,512+83*i,1024,83)
     sign(5.447*e,2.11,1.818*e,.297,.128,e*PI*.5,624,851,398,154)
     sign(5.447*e,2.11,-1.791*e,.352,.102,e*PI*.5,0,851,616,154)
   }
   if(!shore){
     for(const s of sides){
       for(let row=0;row<8;row++){
         const x=(row-3.5)*1.071,d=row%2===1?1:-1
         for(let j=0;j<2;j++){
           const n=s>0?j+2:1-j
           sign(x+.199*d,2.896,s*(1.452+.578*j),.145,.055,-d*PI*.5,128*row,1024+n*48,128,48)
         }
       }
       sign(4.631*s,2.69,-1.716,.398,.309,-s*PI*.5,256*i,1216,256,192)
     }
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setIndex(indices)
   const m=new T.Mesh(g,ceramic);m.name='航线珐琅牌 · '+placeNames[i]
   return m
 }

 // Port and starboard leaves slide on separate guides outside the seal.
 // Build the clear parts separately so the aisle is visible through them.
 function slidingLeaf(d){
   const [b,finish]=batch(null,true),[g,glaze]=batch(null)
   const x=5.523,z=.405*d
   b(x,2.026,z,.064,.574,.802,navy)
   b(x,2.158,z,.071,.169,.798,route)
   b(x,3.547,z,.063,.128,.8,navy)
   b(x,3.594,z,.072,.029,.799,doorLED)
   for(let e of sides){
     b(x,2.898,z+.367*e,.074,1.195,.065,white)
     b(x+.032,2.893,z+.334*e,.024,1.176,.029,gasket)
   }
   b(x,2.887,d*.026,.089,1.45,.043,rubber)
   b(x,2.888,d*.785,.077,1.425,.041,chrome)
   b(x,2.261,z,.068,.036,.759,gold)
   b(x,2.326,z,.078,.038,.719,gasket)
   b(x,3.464,z,.077,.049,.74,gasket)
   b(x,2.878,z,.039,.068,.735,gasket)
   b(x,1.772,z,.086,.06,.784,steel)
   for(const y of [2.222,2.691]){
     b.bar([x,y,d*.069],[5.618,y,d*.069],.019,steel)
     b(5.615,y,d*.069,.023,.025,.023,chrome,bulb)
   }
   b.bar([5.615,2.222,d*.069],[5.615,2.691,d*.069],.017,chrome)
   for(const z0 of [.09,.716])for(const y of [1.86,2.091,3.547]){
     b(5.564,y,z0*d,.018,.016,.016,steel,bulb)
   }
   g(5.521,2.884,z,.677,1.128,1,white,plane,PI*.5)
   return [finish().geometry,glaze().geometry]
 }
 const hingeX=7.211,hingeY=1.699,landingRun=.975,shoe=.037
 function landing(rail){
   const [b,finish]=batch(null,true)
   b(hingeX+.492,hingeY,0,.985,.035,1.642,deck)
   // A chamfered shoe rests on the station's sill or on the city quay.
   b(hingeX+landingRun,hingeY-.0275,0,.049,.019,1.611,rubber)
   b(hingeX+.957,hingeY+.019,0,.049,.011,1.622,gold)
   // The final 18 cm is tapered to leave only a small step at each berth.
   const tip=rail?-.044:-.023, pitch=Math.atan2(tip-.023,.18)
   const wedge=[[.979,.023],[1.159,tip],[1.159,tip-.008],[.998,-.033],[.979,.023]]
   b(hingeX,hingeY,0,1,1,1,steel,polypanel(1,4,(i,j)=>[...wedge[j],(i-.5)*1.603]))
   for(const d of sides)b(hingeX+1.069,hingeY+.5*(tip+.023)+.0014,d*.733,.172,.003,.037,gold,cube,0,0,pitch)
   for(let j=0;j<12;j++)b(hingeX+.073+j*.074,hingeY+.017,0,.017,.012,1.485,0x666f75)
   for(const d of sides){
     b(hingeX+.476,hingeY+.018,d*.793,.961,.029,.05,gold)
     b(hingeX+.491,hingeY-.022,d*.773,.947,.018,.044,chrome)
     b.bar([hingeX+.109,hingeY-.021,d*.722],[hingeX+.868,hingeY-.021,d*.293],.011,steel)
     b.bar([hingeX,hingeY,d*.787],[hingeX,hingeY,d*.944],.054,chrome,3)
     b.bar([hingeX,hingeY,d*.884],[hingeX,hingeY,d*.927],.074,navy,3)
     b(hingeX+.86,hingeY-.026,d*.455,.068,.018,.478,steel)
     for(let j=0;j<5;j++)b(hingeX+.102+.191*j,hingeY+.033,d*.793,.008,.003,.008,gasket,cylinders[0])
   }
   // Reverse face of the closed boarding gate. All ribs clear both landings.
   b(hingeX+.454,hingeY-.023,0,.224,.011,1.535,navy)
   b(hingeX+.457,hingeY-.029,0,.058,.006,1.407,gold)
   for(let j=-4;j<=4;j++)b(hingeX+.747,hingeY-.023,.157*j,.099,.011,.043,piping,cube,.59)
   return finish().geometry
 }
 function gangRails(){
   const [b,finish]=batch(null,true)
   for(let d of sides){
     const z=d*.85
     b.bar([6.934,1.755,z],[6.934,2.706,z],.024,navy,1)
     b(6.934,1.772,z,.032,.036,.032,chrome,cylinders[1])
     b(6.934,2.706,z,.029,.029,.029,chrome,bulb)
     for(let y of [2.704,2.301]){
       b.bar([5.778,y,z],[6.934,y,z],y>2.6?.024:.014,chrome)
       b.bar([6.739,y,z],[6.908,y,z],y>2.6?.027:.017,piping)
     }
   }
   return finish().geometry
 }
 function assemble(){
   const [b,finish]=batch(null,true),[g,glaze]=batch(null),[b2,far]=batch(null,true)
   demiHulls(b,true);frames(b,g,true);flybridge(b,g,true);promenade(b,true);details(b);cabin(b)
   demiHulls(b2,false);frames(b2,null,false);flybridge(b2,null,false);promenade(b2,false)
   return {body:finish().geometry,panes:glaze().geometry,far:far().geometry,
     doors:sides.map(slidingLeaf),bridge:landing(false),railBridge:landing(true),arms:gangRails()}
 }
 const mould=assemble(),halfPi=PI*.5
 function passage(root,sign,paint){
   const end=new T.Group();root.add(end)
   end.name=(sign>0?'海上月台':'内城码头')+' · 登船口'
   end.rotation.y=sign>0?0:PI
   const leaf=new T.Mesh(sign>0?mould.railBridge:mould.bridge,paint),arms=new T.Mesh(mould.arms,paint)
   leaf.name='铰接跳板';arms.name='伸缩扶手'
   end.add(leaf,arms)
   const sliding=mould.doors.map(([frame,pane],j)=>{
     const part=new T.Mesh(frame,paint)
     part.name=j===0?'左客门':'右客门'
     part.add(new T.Mesh(pane,glass));end.add(part)
     return part
   })
   // Rail boarding stripe centre is -29.407 m and 1.684 m above sea level.
   // On the opposite side the pressure shoe lands on the 1.650 m deck.
   const sill=sign>0?1.684:1.65
   // At a slight incline it is the trailing corner of the rubber foot
   // that takes the weight. A negative slope brings the leading edge down.
   const contactRun=landingRun+(sill>hingeY-shoe?-.0245:.0245)
   const angle=Math.asin((sill-hingeY)/Math.hypot(contactRun,shoe))+Math.atan2(shoe,contactRun)
   let last=-1
   return (extension,guard,door)=>{
     const theta=mix(halfPi,angle,extension)
     if(theta!==last){
       const c=cos(theta),s=sin(theta)
       leaf.rotation.z=theta
       leaf.position.set(hingeX*(1-c)+hingeY*s,hingeY*(1-c)-hingeX*s,0)
       last=theta
     }
     arms.position.x=1.156*guard
     sliding[0].position.z=-.827*door;sliding[1].position.z=.827*door
   }
 }
 function transition(u,a,b){
   const r=clamp((u-a)/(b-a),0,1)
   return r*r*(3-2*r)
 }
 function boarding(age){
   const interval=(a,b,c,d)=>transition(age,a,b)*(1-transition(age,c,d))
   return {
     fixed:interval(.03,.722,8.504,8.94),
     lower:interval(.77,1.71,7.374,8.44),
     guard:interval(1.722,2.182,6.89,7.355),
     doors:interval(2.207,3.009,6.017,6.872)
   }
 }
 function launch(root,col,index){
   const paint=finishFor(col,index)
   const shell=new T.Mesh(mould.body,paint),outer=new T.Mesh(mould.far,paint)
   shell.name='双体渡船 · 船壳与客舱';outer.name='海上巴士 · 远景'
   // Keep the first child a conservative stationary envelope for audits.
   root.add(shell,outer)
   const cabin=new T.Group();cabin.name='乘船通道'
   cabin.add(new T.Mesh(mould.panes,glass),lettering(index));root.add(cabin)
   const starboard=passage(cabin,1,paint),port=passage(cabin,-1,paint)
   return (distance,{lower,guard,doors},dir,view)=>{
     // Dwell clock remains authoritative even while detail geometry is culled.
     const threshold=(shell.visible?143:131)*clamp(55/(view||55),.77,1.54)
     outer.visible=distance>threshold*threshold
     shell.visible=cabin.visible=!outer.visible
     const level=doors>=1&&guard>=1&&lower>=1?1:.5*transition(lower,.01,.26)
     paint.userData.dockLights.z=dir===1?level:0
     paint.userData.dockLights.w=dir===-1?level:0
     starboard(dir===1?lower:0,dir===1?guard:0,dir===1?doors:0)
     port(dir===-1?lower:0,dir===-1?guard:0,dir===-1?doors:0)
   }
 }
 // The ocean shader already resolves the long Kelvin wake. Short-lived jets
 // erupt at the two actual water entries and the outflow, then fall back
 // through that surface. Tiny moving beads replace flat discs on the water.
 function foam(){
   const points=[],spray=[]
   for(let d of sides)for(let i=0;i<1198;i++){
     const aft=i>=731,u=rand(),x=aft?6.31+u*.72:-6.78+1.97*u
     const width=aft?1.912+.704*rand():2.346+.424*Math.sqrt(u)+.112*rand()
     const h=rand()
     points.push(x,rand(),d*width)
     spray.push(.38+.86*rand(),(.876+2.844*h*h)*(aft?.69:1),.005+.036*(1-h)*rand())
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(points,3))
   g.setAttribute('brine',new T.Float32BufferAttribute(spray,3))
   g.boundingSphere=new T.Sphere(new V(2.8,.5,0),13.)
   return g
 }
 const spindrift=foam()
 function wash(bay){
   const wake={time:{value:0},pace:{value:0},level:{value:0},pixels:{value:540}}
   const program={
     uniforms:wake,
     vertexShader:`
       uniform float time,pace,level,pixels;
       attribute vec3 brine;
       varying float alpha;
       void main(){
         float aft=step(.0,position.x);
         float speed=pace*(.81+.22*sin(4.3*time+position.x*.81+position.z*.98));
         float jump=brine.y*speed;
         float interval=.064+.222*brine.y;
         float f=fract(position.y+time/interval);
         float age=f*interval;
         vec3 p=vec3(position.x,level,position.z);
         p.x+=age*(4.16+2.1*brine.x)*pace;
         p.y+=age*(jump-4.91*age)+.032+.031*sin(position.z*24.+3.7*time);
         p.z+=sign(p.z)*age*brine.x*speed*(2.02-.624*aft);
         vec4 v=modelViewMatrix*vec4(p,1.);
         float radius=brine.z*pixels*projectionMatrix[1][1]/max(.1,-v.z);
         gl_PointSize=clamp(radius,.782,6.8);
         alpha=.41*smoothstep(.114,.631,pace)*smoothstep(.087,.931,radius)*
           (1.-smoothstep(.54,.949,f))*(1.-smoothstep(45.,108.,-v.z));
         gl_Position=projectionMatrix*v;
       }
     `,
     fragmentShader:`
       varying float alpha;
       void main(){
         vec2 q=2.*gl_PointCoord-1.;
         float mist=max(0.,1.-dot(q,q));
         vec3 c=mix(vec3(.82,.963,1.),vec3(.057,.195,.264),uDistrictNight);
         gl_FragColor=vec4(c,mist*alpha);
         #include <colorspace_fragment>
       }
     `
   }
   if(shade)shade.attach(program,[])
   else program.fragmentShader='const float uDistrictNight=0.;\n'+program.fragmentShader
   const cloud=new T.Points(spindrift,new T.ShaderMaterial({...program,transparent:true,depthWrite:false}))
   cloud.name='船首水花'
   cloud.onBeforeRender=renderer=>{wake.pixels.value=renderer.domElement.height*.5}
   bay.add(cloud)
   cloud.userData.wake=wake
   return cloud
 }
 // The waiting platforms have a single low-cost shell and a shared
 // close-up kit. Each new item is kept outside the central stair and doors.
 function furniture(){
   const [b,finish]=batch(null,true)
   for(const d of sides){
     // Greywashed deck boards, with a free strip for the hinged ramp.
     for(let n=0;n<35;n++){
       const z=(n+.5)*.31*d
       const hue=[0x907861,0x8f7965,0x967e67,0x927e69][n%4]
       const a=n<7?-3.07:-9.602
       b((-1.013+a)*.5,1.653,z,-a-1.013,.009,.298,hue)
       for(const x of [-1.083,a+.079])for(const u of sides){
         b(x,1.658,z+.111*u,.018,.002,.018,steel)
       }
     }
     // Painted wheel guards, drainage slits and an exclusion line beyond the bollards.
     b(-.374,1.653,d*5.991,.427,.012,9.795,steel)
     for(let n=0;n<82;n++)b(-.391,1.662,d*(1.231+n*.118),.272,.007,.022,rubber)
     for(let n=0;n<5;n++){
       const z=d*(n*1.85+1.55)
       for(let sign of sides){
         b(.321,.988,z+sign*.239,.012,.785,.044,rubber)
         b(.328,1.323,z+sign*.239,.013,.14,.071,steel)
       }
       const q=d*(n*1.87+3.05)
       b(-2.21,1.718,q,.221,.099,.219,chrome)
       b(-9.49,1.715,q,.201,.092,.196,chrome)
     }
     for(let z of [2.727,6.107,9.11]){
       for(let j=0;j<6;j++){
         const a=j*PI/3
         b(-1.119+.184*sin(a),1.737,d*z+.184*cos(a),.022,.023,.022,steel,cylinders[0])
       }
     }
     for(let z of [3.028,9.968]){
       // Weld plates, rolled edges, corner braces, conduit and light fixtures.
       for(const x of [-3.128,-7.729]){
         const top=5.124+.067*(x+5.42)
         b(x,1.708,z*d,.411,.137,.364,steel)
         b(x,top-.054,z*d,.264,.176,.263,gasket)
         for(const s of sides){
           b.bar([x,top-.642,z*d],[x+.608*s,top-.112+.047*s,z*d],.046,chrome)
           b(x-.137,1.796,z*d+.119*s,.026,.046,.026,navy,cylinders[0])
         }
         b(x+.087,3.44,z*d,.038,2.819,.041,steel)
       }
       b(-5.39,4.987,z*d,6.956,.161,.119,steel,cube,0,0,.067)
     }
     for(const x of [-3.171,-5.369,-7.687]){
       const y=4.923+.067*(x+5.42)
       b(x,y+.112,d*6.44,.106,.163,7.795,gasket)
       for(let z of [4.896,8.042]){
         b(x,y+.027,d*z,.194,.08,2.592,navy)
         b(x,y-.024,d*z,.157,.049,2.471,amber)
       }
       b(x,y-.092,d*2.917,.122,.327,.121,chrome)
     }
     for(let n=0;n<7;n++){
       const x=-8.359+n*.968
       b(x,5.466+.067*(x+5.42),d*6.457,.926,.053,7.62,sunCell,cube,0,0,.067)
     }
     // Slatted bench seats, angled backs and tubular arms.
     for(let z of [4.71,8.293]){
       for(let j=0;j<5;j++){
         b.round(-7.617-j*.117,2.167,z*d,.106,.056,2.401,.022,timber,.008,1)
         b(-8.081-j*.016,2.251+j*.101,z*d,.043,.089,2.416,timber,cube,0,0,.183)
       }
       for(let f of [-1,0,1]){
         const az=z*d+f*1.173
         b.bar([-7.712,2.134,az],[-7.729,2.402,az],.025,chrome)
         b.bar([-7.729,2.402,az],[-8.147,2.402,az],.026,chrome)
       }
     }
     b(-2.206,2.132,6.803*d,.052,.061,7.595,steel)
     b(-9.49,2.22,6.803*d,.063,.054,7.662,chrome)
     // The rescue ring is fixed to the landward railing.
     b(-2.297,2.195,4.159*d,.087,.86,.882,navy)
     b(-2.391,2.192,4.159*d,1,1,1,piping,ring,-PI*.5)
     b(-2.388,2.192,4.159*d,1,1,1,white,cord,-PI*.5)
     for(let a of sides)for(let h of sides)b(-2.389,2.192+.245*h,4.159*d+.245*a,.176,.184,.141,white,cube,0,h*a*.784)
     for(let f=0;f<5;f++){
       const x=-1.373-f*1.977,z=d*10.836
       b(x,2.181,z,.074,1.084,.074,chrome)
     }
     for(const y of [2.243,2.699])b(-5.317,y,d*10.836,7.991,.069,.071,chrome)
     b(-5.39,4.996,1.656*d,.082,.163,.086,steel)
     b(-5.39,5.038,1.846*d,.126,.111,1.327,navy)
     // Slim stair returns and recessed stainless anti-slip strips.
     for(let n=0;n<11;n++){
       b(-3.326-.6*n,1.804+.15*n,.934*d,.038,.01,1.809,chrome)
       b(-3.19-.6*n,1.774+.15*n,1.717*d,.164,.027,.211,navy)
       b(-3.098-.6*n,1.774+.15*n,1.717*d,.019,.026,.161,amber)
     }
   }
   b(-5.39,4.692,0,.189,.556,3.946,gasket)
   b(-5.39,4.417,0,.207,.037,3.996,steel)
   return finish().geometry
 }
 const fixtures=furniture()
 for(let i=0;i<4;i++){
   const s=wharves[i], bay=new T.Group(),vessel=new T.Group()
   const col=[0x138dae,0xf2693f,0xffba26,0x2387ea][i]
   scene.add(bay);bay.position.copy(at(s));bay.rotation.y=s/R
   bay.name='海上巴士 · '+placeNames[i];bay.add(vessel)
   const connect=launch(vessel,col,i)
   const spray=wash(bay)
   const wharf=new T.Group();bay.add(wharf);wharf.position.set(quayX,0,0)
   const [b,finish]=batch(wharf)
   // The floating deck occupies radii 675.3–685. The low pedestrian link
   // passes beneath the orbital viaduct to the inner promenade at r=648.
   b(-4.86,.85,0,9.58,1.31,21.93,coast);b(-4.85,1.54,0,9.7,.22,22,white)
   b(-4.87,1.188,0,9.64,.184,22.03,navy)
   b(-.789,1.656,0,.194,.011,20.91,gold)
   for(let d of sides){
     for(let z of [2.727,6.107,9.11]){
       b(-1.119,1.689,d*z,.234,.075,.234,steel,drum)
       b(-1.119,1.822,d*z,.123,.235,.123,navy,drum)
       b(-1.119,1.948,d*z,.177,.071,.177,gold,drum)
     }
     b(-1.93,1.657,d*1.117,2.04,.012,.058,gold)
   }
   const run=23.3,rise=2.86,span=Math.hypot(run,rise),tilt=-Math.atan2(rise,run)
   const bridge=(offset,h,width,z,colour)=>b(-9.7-run*.5,4.73+offset,z,span,h,width,colour,cube,0,0,tilt)
   bridge(-.241,.402,4,0,navy)
   bridge(-.061,.121,4,0,white)
   // Reach promenade height before the seawall, then cross it on a flat lip.
   b(-34.989,5.938,0,4.022,.382,4,navy)
   b(-34.989,6.105,0,4.022,.11,4,white)
   for(let j=0;j<4;j++)b(-36.67+j*.21,6.166,0,.108,.012,3.88,gold)
   for(let j=0;j<17;j++){
     const f=(j+.5)/17
     b(-9.7-run*f,3.307+f*rise,0,.067,.011,3.74,0xa5bbc3,cube,0,0,tilt)
   }
   for(let d of [-1,1]){
     for(let j=0;j<5;j++){
       b(.13,1.08,d*(j*1.85+1.55),.39,.99,.77,navy)
       b(-9.49,2.16,d*(j*1.88+3.05),.105,1.081,.105,white)
       b(-2.21,2.11,d*(j*1.87+3.05),.124,.921,.119,coast)
     }
     b(-9.49,2.716,d*6.827,.099,.092,7.776,white)
     b(-2.21,2.594,d*6.823,.129,.088,7.792,white)
     b(-5.42,5.343,d*6.457,7.105,.203,7.979,col,cube,0,0,.067)
     b(-5.42,5.172,d*6.457,7.045,.156,7.952,white,cube,0,0,.067)
     b(-1.842,5.464,d*6.457,.163,.052,7.8,teal)
     for(const z of [3.027,9.967]){
       b(-7.729,3.31,d*z,.147,3.43,.147,white)
       b(-3.128,3.467,d*z,.139,3.738,.141,white)
       b(-7.729,1.879,d*z,.201,.476,.201,navy)
       b(-3.128,1.879,d*z,.201,.476,.201,navy)
     }
     for(const z of [4.71,8.293]){
       b(-7.91,2.091,d*z,.718,.112,2.442,0xd79856)
       b(-8.206,2.365,d*z,.102,.537,2.439,col)
       for(const m of [-1,1])b(-7.912,1.852,d*z+m*.983,.089,.407,.099,navy)
     }
     for(let h of [.45,1.038])bridge(h,.057,.071,d*1.934,h>.5?white:coast)
     bridge(.056,.108,.127,d*1.93,col)
     for(const h of [.45,1.038])b(-34.351,6.16+h,1.934*d,2.701,.057,.071,h>.5?white:coast)
     b(-35.68,6.701,1.934*d,.08,1.084,.08,navy)
     for(let n=0;n<=12;n++)b(-9.7-run*n/12,3.841+rise*n/12,d*1.934,.081,1.084,.081,navy)
     for(let i=0;i<4;i++)b(-3.28-i*2.115,2.19+i*.556,d*1.934,.081,1.14,.084,navy)
     b(-6.405,3.585,d*1.934,6.813,.084,.091,white,cube,0,0,-.254)
   }
   for(let q=0;q<11;q++){
     const h=.15*(q+1);
     b(-3.4-.6*q,1.65+h*.5,0,.602,h,4,q%2?white:0xc4ced7)
     b(-3.153-.6*q,1.656+h,0,.091,.012,3.734,gold)
   }
   for(const f of [.16,.86])b(-9.7-f*run,(2.7+rise*f)*.5,0,.644,3.214+rise*f,.644,coast,drum)
   finish().userData.sunCast=true
   const berth=new T.Group()
   berth.name='内城浮码头 · '+placeNames[i]
   berth.add(new T.Mesh(fixtures,vessel.children[0].material),lettering(i,true))
   wharf.add(berth)
   const hub=new V(quayX-4.81,2.89,0).applyAxisAngle(up,s/R).add(bay.position)
   craft.push({bay,spray,vessel,s,connect,berth,hub})
 }
 const amplitude=3.21
 function stroke(u){
   const ramp=.26
   const accel=x=>ramp*x*x*x*(1-.5*x)/(1-ramp)
   return u<ramp?accel(u/ramp):u>1-ramp?1-accel((1-u)/ramp):(u-ramp*.5)/(1-ramp)
 }
 function pose(t,i){
   const travel=25.2+i*.82,wait=9,leg=travel+wait
   const phase=((t+[2.3,14,26,36][i])%(2*leg)+2*leg)%(2*leg)
   const dir=phase<leg?1:-1
   const u=clamp(((phase%leg)-wait)/travel,0,1),f=dir>0?stroke(u):1-stroke(u)
   const q=clamp(Math.min(u,1-u)/.26,0,1),sp=q*q*(3-2*q)
   const a=f*Math.PI,curve=Math.sin(a)**2
   const z=amplitude*Math.sin(2*a)*curve
   const dz=amplitude*Math.PI*(2*Math.cos(2*a)*curve+Math.sin(2*a)**2)
   return {x:mix(railStop,quayStop,f),z,sp,dir,yaw:Math.atan2(dz,course),elapsed:phase%leg,leg}
 }
 // Preview and renderer may run in either order, including repeated exposure
 // samples at a paused time. Resolve the same unmodified six-axis pose for both.
 function frame(t,i){
   const p=pose(t,i),{bay}=craft[i]
   p.water=new V(p.x,2.61,p.z).applyQuaternion(bay.quaternion).add(bay.position)
   p.boarding=boarding(p.elapsed)
   const roll=(.26+.74*p.sp)*(1-p.boarding.fixed)
   const rock=.27*t+i*2.6
   p.swell=ocean.surface(p.water.x,p.water.z,t)
   p.y=(p.swell*.43+sin(t*1.89+rock)*.034)*roll
   p.bank=sin(t*1.7+i)*.017*roll
   p.trim=.013*roll*sin(t+rock)-p.dir*p.sp*.027
   return p
 }
 function announcement(p,i){
   const rail=placeNames[i]+'站',city='内城码头'
   const here=p.dir>0?rail:city,there=p.dir>0?city:rail,a=p.elapsed
   if(a<2.207)return '靠泊'+here
   if(a<3.009)return here+' · 开门'
   if(a<6.017)return here+' · 上下客'
   if(a<6.872)return here+' · 关门'
   if(a<9)return here+' · 待发'
   return (p.leg-a<4.15?'即将抵达':'前往')+there
 }
 const update=(t,k,cam)=>{
   for(let [i,{bay,vessel,spray,connect,berth,hub}] of craft.entries()){
     bay.visible=cam.position.distanceToSquared(bay.position)<1550*1550
     if(!bay.visible)continue
     berth.visible=cam.position.distanceToSquared(hub)<132*132
     const {x,y,z,dir,sp,yaw,bank,trim,water,swell,boarding:stop}=frame(t,i)
     connect(cam.position.distanceToSquared(water),stop,dir,cam.fov)
     vessel.position.set(x,y,z)
     vessel.rotation.set(bank,yaw,trim,'YXZ')
     spray.visible=sp>.14&&cam.position.distanceToSquared(water)<115*115
     if(spray.visible){
       spray.position.set(x,0,z);spray.scale.x=dir;spray.rotation.y=vessel.rotation.y
       const wake=spray.userData.wake
       wake.time.value=t+3.728*i;wake.pace.value=sp;wake.level.value=.48*swell
     }
   }
 }
 update.pose=(t,i)=>{
   const {x,z}=pose(t,i)
   return new V(x,2.61,z).applyAxisAngle(new V(0,1,0),wharves[i]/R).add(at(wharves[i]))
 }
 update.onboard=(t,i,view='deck',narrow=0)=>{
   const p=frame(t,i),{bay}=craft[i],portrait=clamp(narrow,0,1)
   const attitude=new T.Euler(p.bank,p.yaw,p.trim,'YXZ')
   const origin=new V(p.x,p.y,p.z)
   const world=point=>point.applyEuler(attitude).add(origin).applyQuaternion(bay.quaternion).add(bay.position)
   let eye,aim,fov
   if(view==='saloon'){
     // Slightly off-axis to see through the window of a shut sliding door.
     eye=new V(-4.672,3.193,-.072)
     aim=new V(5.523,3.065,.404)
     fov=65+17*portrait
   }else if(view==='berth'){
     // Seat 03A. Look diagonally across the full pane, avoiding the mullion
     // behind the passenger and the handrail under the luggage rack.
     eye=new V(-1.474,2.958,-1.904)
     aim=new V(1.136,2.26,-8.05)
     fov=60+18*portrait
   }else{
     // Both observation decks are fixed to the hull. Match the yaw of the
     // corresponding passage and use its own continuous berth clock, including
     // the final seconds of the inbound leg. Only the chosen end pans inward.
     const end=view==='citydeck'?-1:1
     const age=p.dir===end?p.elapsed:p.elapsed-p.leg
     const turn=transition(age,-4.95,1.978)*(1-transition(age,7.008,13.67))
     const heading=mix(1.213,-.429,turn),slope=mix(-.096,-.274,turn)
     eye=new V(end*6.421,3.232,-end*1.763)
     aim=eye.clone().addScaledVector(new V(end*sin(heading),slope,end*cos(heading)),5)
     fov=63+14*portrait
   }
   return {eye:world(eye),aim:world(aim),fov,state:announcement(p,i),drive:p.sp}
 }
 return update
}
