// Each source photograph is de-lit at bake time. The two parallel arrays
// sample the same texel footprint on all 24 layers, including the last mip.
// No exported UVs are required on the procedurally extruded causeways.
function makeFinishes(T,scene,weather){
 const sky=scene.userData.skyCycle
 const plates=globalThis.stock
 if(!plates.surfaces||!plates.relief)return ()=>{}
 const u={bayPhoto:{value:plates.surfaces},bayNormal:{value:plates.relief},
    bayTrain:{value:0},bayWet:weather.wet,bayRain:weather.rain,bayTime:weather.time,baySun:{value:sky.light},
    bayLamp:{value:new T.Vector4()},bayLens:{value:new T.Vector3()},bayFlux:{value:0},
    bayTint:{value:new T.Vector3(.9,.9,.9)},bayDark:{value:0}}
 const setup=`
 varying vec3 baySpace,bayOriginN;
 uniform highp sampler2DArray bayPhoto,bayNormal;
 uniform float bayWet,bayDark,bayTime,bayTrain;
 uniform vec3 baySun,bayTint;
 vec2 bayPlanar(vec3 p,vec3 n){
   vec3 a=abs(n);
   return a.y>max(a.x,a.z)?p.xz:(a.x>a.z?p.zy:p.xy);
 }
 // Derivative frame in view space also covers mirrored and curved meshes.
 // Equalise the two axes separately for instanced and non-uniform panels.
 vec3 bayPerturb(vec3 N,vec3 pos,vec2 uv,vec2 bend){
   vec3 dx=dFdx(pos),dy=dFdy(pos);
   vec2 sx=dFdx(uv),sy=dFdy(uv);
   vec3 a=cross(dy,N),b=cross(N,dx);
   vec3 t=a*sx.x+b*sy.x,s=a*sx.y+b*sy.y;
   t*=inversesqrt(max(dot(t,t),1.e-16));s*=inversesqrt(max(dot(s,s),1.e-16));
   vec3 result=N+t*bend.x+s*bend.y;
   float den=dot(result,result);
   return den>.02&&den<25.?result*inversesqrt(den):N;
 }
 float baySkyLobe(vec3 N,vec3 V,vec3 L,float rough){
   float nl=max(0.,dot(N,L)),nv=max(.02,dot(N,V));
   vec3 sumLight=L+V;
   vec3 halfVector=sumLight*inversesqrt(max(.0001,dot(sumLight,sumLight)));
   float nh=clamp(dot(N,halfVector),0.,1.);
   float a=rough*rough,k=.5*a;
   float vis=.25/(nv*(1.-k)+k)*(nl/max(.01,nl*(1.-k)+k));
   float den=nh*nh*(a*a-1.)+1.;
   return min(6.,vis*a*a/(3.141593*den*den));
 }
 `
 const choose={
   railmetal:`
     // World-up is retained when the piece follows the circular roadbed.
     loc=bayPlanar(baySpace,bayOriginN);
     id=14.;span=pp.y>3.02?.163:.381;
     if(pp.y<2.21)base*=.69;
     if(pp.y>3.009){
       float nut=abs(abs(abs(baySpace.x)-.755)-.132);
       float lip=length(vec2(nut,baySpace.z));
       float wash=1.-smoothstep(.032,.045,lip);
       float hole=1.-smoothstep(.011,.017,lip);
       if(baySpace.y<3.0645)base*=1.-.63*wash;
       else if(baySpace.y<3.094)base*=1.-.49*hole;
       base*=.73+.27*smoothstep(3.024,3.079,pp.y);
       if(pp.y>3.092&&lip<.014){id=6.;span=.064;}
     }
   `,
   rail:`
    vec2 ring=pp.xz+vec2(870.,0.);
    float chain=atan(-ring.y,ring.x)*870.,side=length(ring)-870.;
    vec2 sideN=normalize(ring);
    bool alongTrack=abs(dot(sideN,bn.xz))>.61;
    loc=horizontal?vec2(chain,side):vec2(alongTrack?chain:side,pp.y);
    if(baySpace.y>2.){
      loc=vec2(chain,side);id=7.;span=.856798;
    }else if(pp.y<2.278){
      id=pp.y>1.90?2.:4.;span=2.55;
      vec2 pile=vec2(side,mod(chain+7.59218,15.18436)-7.59218);
      if(!horizontal&&pp.y<1.94)loc.x=1.1*atan(pile.y,pile.x)+floor(chain*.066+.5)*1.75;
      base*=mix(.67,1.,smoothstep(1.61,2.14,pp.y));
      if(!horizontal&&pp.y<1.91){
        float band=min(abs(pp.y-.50),abs(pp.y-1.71));
        float pin=abs(1.26*atan(pile.y,max(.5,pile.x)));
        base*=1.-.47*(1.-smoothstep(.009,.073,band));
        if(side>0.)base*=.53+.47*smoothstep(.119,.267,pin);
      }
    }else if(pp.y<2.855){
      id=pp.y<2.69?2.:(abs(side)>1.63?4.:7.);span=id==7.?.856798:2.61;
      if(pp.y<2.69&&pp.y>2.42){
       float tooth=abs(fract(chain*.39514)-.5);
       base*=.86+.14*smoothstep(.004,.017,tooth);
      }
    }else if(pp.y<2.863){id=7.;span=.856798;}
    else if(pp.y<2.987&&base.r>base.b*1.15){id=8.;span=1.37;loc=loc.yx+floor(chain*1.44885879+.5)*.1549;
       float wing=abs(abs(side)-.755);
       float abut=abs(fract(chain*1.44885879+.5)-.5)*.690198;
       float footprint=length(max(vec2(0.),vec2(wing-.177,abut-.086)));
       float socket=1.-smoothstep(0.,.059,footprint);
       float grain=1.-smoothstep(0.,.017,footprint);
       base*=1.-(.32*socket+.36*grain)*smoothstep(2.9,2.982,pp.y);}
    else if(pp.y<3.162){id=14.;span=1.04;}
    else if(pp.y<3.211&&abs(abs(side)-.755)<.092){
      id=6.;span=.68;
      float t=abs(abs(side)-.755);
      base*=.73+.51*(1.-smoothstep(.022,.064,t));
    }
    else {id=15.;span=1.12;}
    // The axles travel on chords, but the rail follows an arc. Keep the
    // projected contact patch on the outer foot, including the seam at PI.
    if(pp.y>2.792&&pp.y<3.213){
      float along=mod(bayTrain-chain+2733.18561,5466.37122)-2733.18561;
      float car=clamp(floor((along+8.05)/16.1),0.,3.);
      float fwd=abs(along-16.1*car);
      float across=abs(side-fwd*fwd*.000575);
      float shoulder=1.-smoothstep(1.,2.4,across);
      float cabin=shoulder*(1.-smoothstep(6.6,9.7,fwd));
      float truck=(1.-smoothstep(.61,2.19,abs(fwd-5.29)))*(1.-smoothstep(.97,1.66,across));
      float rim=1.-smoothstep(.01,.39,length(vec2(abs(fwd-5.29)-1.03,(across-.719)*1.89)));
      base*=(1.-.43*cabin)*(1.-.512*truck)*(1.-.79*rim);
      float railGap=abs(abs(side)-.755);
      if(pp.y<2.997)base*=.69+.31*smoothstep(.036,.235,railGap);
      if(id==7.){
        float bedStep=abs(fract(chain*1.44885879+.5)-.5)*.690198;
        float toe=length(max(vec2(0.),vec2(abs(side)-1.204,bedStep-.12)));
        base*=.44+.56*smoothstep(.0,.158,toe);
        base*=.64+.36*(1.-smoothstep(1.51,1.66,abs(side)));
      }
    }
    `,
   busseat:`
     id=8.;span=.683;
     loc=bayPlanar(baySpace,bayOriginN);
   `,
   resin:`
     id=5.;span=.374;
     loc=bayPlanar(baySpace,bayOriginN);
   `,
   chrome:`
     id=6.;span=.426;
     loc=bayPlanar(baySpace,bayOriginN);
   `,
   pier:`
    if(horizontal&&pp.y>4.096&&pp.y<4.176){
      loc=vec2(atan(-pp.z,pp.x+870.)*870.,length(pp.xz+vec2(870.,0.))-870.);
    }
    id=horizontal&&pp.y>2.8?(base.r>base.b*1.3?8.:3.):(pp.y<2.61?4.:15.);
    if(pp.y>4.126&&pp.y<4.139&&base.r>.41&&base.b<.18){id=3.;}
    span=id==15.?1.52:2.1;
    if(horizontal&&abs(pp.y-4.537)<.0015&&base.r>base.g){id=7.;span=.56;}
    `,
   network:`
    bool lane=pv.z>5.5&&pv.z<7.5,asphalt=abs(pv.z-.125)<.001,bench=abs(pv.z-.285)<.001;
    bool studded=abs(pv.z-.363)<.001,roadPaint=abs(pv.z-.187)<.001;
    keepSurface=abs(pv.z)<.001||lane||asphalt||bench||studded||roadPaint;
    if(bench){id=8.;span=1.33;loc=bayPlanar(pp,bn).yx;}
    else if(abs(pv.z-.296)<.001){keepSurface=true;id=8.;span=1.33;loc=pv.xy;}
    else if(lane||asphalt||roadPaint||studded){
      id=0.;loc=pp.xz;span=2.83;
      float tire=abs(fract((abs(pv.y)-.25)*.293)-.5);
      if(lane)base*=1.-.136*(1.-smoothstep(.029,.14,abs(tire-.206)));
    }else if(horizontal&&pp.y<7.4){
      id=green?10.:13.;span=green?2.4:2.17;
    }else if(pp.y<8.2) {id=pp.y<4.8?4.:2.;span=2.9;}
    else {id=horizontal?3.:5.;span=3.9;}
    `,
   core:`
    float radius=length(baySpace.xz);
    keepSurface=!(radius>246.&&radius<360.&&baySpace.y>10.2);
    if(baySpace.y>6.171&&baySpace.y<6.249&&radius>115.){id=1.;span=3.4;}
    else if(radius<109.&&baySpace.y<6.73){
      id=green?9.:13.;span=green?2.15:1.64;
    }else if(radius>210.&&radius<231.&&pp.y>12.){
      float trainSide=abs(radius-221.);
      if(horizontal&&baySpace.y>20.74&&baySpace.y<20.833){
       loc=vec2(atan(-pp.z,pp.x+870.)*221.,trainSide-3.37);
       id=3.;span=2.46;
      }else if(baySpace.y>19.91&&baySpace.y<20.12&&trainSide<2.81){
       loc=vec2(atan(-pp.z,pp.x+870.)*221.,trainSide);
       id=horizontal?6.:14.;span=1.;
      }else if(horizontal&&pp.y>25.207&&pp.y<26.139&&radius>210.44&&radius<230.001){
        float th=mod(atan(baySpace.x,baySpace.z),1.0471975512)-.5235987756;
        loc=vec2(th*221.,trainSide-3.96);
        id=base.b>base.r*1.136?5.:15.;span=3.121;
      }else if(baySpace.y>20.815){
       loc=bayPlanar(baySpace,bayOriginN);
       id=base.r>base.b*1.6?8.:15.;span=1.7;
      }else {id=2.;span=2.96;}
    }
    else if(pp.y<7.) {id=horizontal?(green?10.:3.):4.;span=2.5;}
    else if(green){id=9.;span=2.4;}
    else {id=horizontal?3.:5.;span=3.88;}
    `,
   plaza:`
    id=green?10.:3.;span=green?2.11:3.5;
    `,
   quay:`
    keepSurface=vLayer<.001;
    vec3 checkRoad=abs(vColor.rgb-vec3(.039,.061,.106));
    if(vLayer<-.5){
      id=lum>.09?5.:15.;span=1.48;loc=bayPlanar(baySpace,bayOriginN);
    }else if(horizontal&&max(max(checkRoad.x,checkRoad.y),checkRoad.z)<.009){
      id=0.;loc=pp.xz;span=2.83;
    }else if(pp.y<5.9) {id=pp.y<2.7?4.:2.;span=2.7;}
    else if(horizontal&&green){id=9.;span=2.3;}
    else if(horizontal&&pp.y<10.7&&lum>.19){id=3.;span=3.45;}
    else {id=lum>.42?5.:15.;span=lum>.42?2.6:1.61;}
    `,
   crag:`
    // Blend fracture planes in world units. A wet fringe climbs the visible
    // rock face while the run-up is high, and stays dark between waves.
    vec3 faceBay=cross(dFdx(-vViewPosition),dFdy(-vViewPosition));
    faceBay*=inversesqrt(max(.0000000001,dot(faceBay,faceBay)));
    normal=normalize(normal+.84*faceBay);
    bn=inverseTransformDirection(normal,viewMatrix);
    vec3 tri=pow(abs(bn),vec3(3.5));
    tri/=max(dot(tri,vec3(1.)),.0001);
    // Tilted vertical sheets continue across the big shell and each fallen
    // slab. Matching coordinates drive displacement in the coastal mesh.
    vec3 pCliff=baySpace;
    float stratum=(pCliff.y+.196*pCliff.x-.082*pCliff.z)*.085;
    vec3 a4=vec3(.071*pCliff.z+.018*pCliff.y,stratum,20.);
    vec3 c4=vec3(.071*pCliff.x-.013*pCliff.y,stratum,20.);
    vec3 b4=vec3(pCliff.xz*vec2(.079,.068),21.);
    vec3 sheets=texture(bayPhoto,a4).rgb*tri.x+texture(bayPhoto,b4).rgb*tri.y+texture(bayPhoto,c4).rgb*tri.z;
    vec3 na4=texture(bayNormal,a4).rgb,nb4=texture(bayNormal,b4).rgb,nc4=texture(bayNormal,c4).rgb;
    float cleavage=1.-smoothstep(.235,.479,sheets.g);
    vec3 secondUnit=texture(bayPhoto,vec3((pCliff.xz+vec2(-.326,.864)*pCliff.y)*.0924,23.)).rgb;
    vec3 block=vec3(.221*pCliff.x+.121*pCliff.z,.063*pCliff.z-stratum*2.86,22.);
    vec3 silt=texture(bayPhoto,block).rgb;
    vec3 st3=pp*vec3(.321,.398,.321);
    st3.y+=st3.x*.16-st3.z*.071;
    vec3 a3=vec3(st3.zy,16.),b3=vec3(st3.xz,16.),c3=vec3(st3.xy,16.);
    vec3 outcrop=texture(bayPhoto,a3).rgb*tri.x+texture(bayPhoto,b3).rgb*tri.y+texture(bayPhoto,c3).rgb*tri.z;
    vec3 na=texture(bayNormal,a3).rgb,nb=texture(bayNormal,b3).rgb,nc=texture(bayNormal,c3).rgb;
    vec3 sand=texture(bayPhoto,vec3(pp.xz*.47,18.)).rgb;
    vec3 garden=texture(bayPhoto,vec3(pp.xz*.508+pp.yy*.15,17.)).rgb;
    vec3 erosion=texture(bayPhoto,vec3(st3.xz*.288+st3.yy*.115,11.)).rgb;
    float tide=.235+.079*cos(pp.z*.71+bayTime*2.)+.072*sin(pp.x*.86+bayTime*1.08);
    float waterline=pp.y-tide+.359*(outcrop.g-.48)+.5*(sand.g-.5)+.831*(erosion.g-.5);
    float slick=1.-smoothstep(.023,1.36,waterline-.29*cleavage);
    float salt=1.-smoothstep(.033,.124,abs(waterline-.784));
    float chips=tri.y*(1.-smoothstep(.51,1.42,waterline));
    float lichen=smoothstep(.385,.741,erosion.g+.33*(garden.g-.5)+.28*cleavage+.451*(bn.y-.456));
    lichen*=.856*smoothstep(.52,2.059,waterline);
    float cut=(1.-smoothstep(.17,.897,waterline))*(1.-smoothstep(.022,.139,abs(waterline-.286)));
    vec3 fracture=texture(bayPhoto,vec3(st3.xz*.213+vec2(st3.y*.18,st3.y*.63),11.)).rgb;
    vec3 relief=mix(sheets,silt,.37*(1.-smoothstep(.91,3.73,waterline)));
    vec3 mineral=clamp(.853*relief+.216*secondUnit+.331*silt+.304*outcrop+.179*fracture+.117*erosion,.16,1.86);
    vec3 stone=(green?vec3(.182,.168,.154):base)*pow(mineral,vec3(1.56))*
                 (.927-.19*cleavage+.161*erosion.y)*
                    clamp(pow(outcrop*2.,vec3(.69)),vec3(.21),vec3(1.91));
    stone=mix(stone,vec3(.182,.142,.108)*sand*2.55,.61*chips);
    stone=mix(stone,vec3(.194,.221,.086)*garden*garden*3.74*mineral,lichen*(1.-.27*cleavage));
    if(green&&bn.y>.45){
      vec3 grass=texture(bayPhoto,vec3(pp.xz*.327,9.)).rgb;
      stone=mix(stone,base*grass*2.15*mineral,smoothstep(.45,.921,bn.y));
    }
    float wrack=1.-smoothstep(.08,.53,abs(waterline-.687+.34*(fracture.r-.5)));
    stone*=mix(vec3(1.),vec3(.267,.317,.237),slick);
    stone=mix(stone,vec3(.058,.074,.027)*garden*mineral,wrack*smoothstep(.43,.65,garden.r+.23*cleavage)*.826);
    stone+=vec3(.083,.073,.062)*salt+vec3(.15,.161,.151)*cut*sand.x;
    float splash=max(slick,bayWet*max(.46,bn.y));
    vec3 n0=bayPerturb(normal,-vViewPosition,a3.xy,na.xy*1.86-.93);
    vec3 n1=bayPerturb(normal,-vViewPosition,b3.xy,nb.xy*1.86-.93);
    vec3 n2=bayPerturb(normal,-vViewPosition,c3.xy,nc.xy*1.86-.93);
    float fade=1.-smoothstep(152.,384.,rangeEye);
    vec3 m0=bayPerturb(normal,-vViewPosition,a4.xy,na4.xy*2.18-1.09);
    vec3 m1=bayPerturb(normal,-vViewPosition,b4.xy,nb4.xy*1.88-.94);
    vec3 m2=bayPerturb(normal,-vViewPosition,c4.xy,nc4.xy*2.18-1.09);
    vec3 ridges=tri.x*m0+tri.y*m1+tri.z*m2;
    vec3 grain=tri.x*n0+tri.y*n1+tri.z*n2;
    vec3 facies=ridges+(grain-normal)*(.65+.15*slick)*(1.-smoothstep(77.,157.,rangeEye));
    normal=normalize(mix(normal,facies,fade*(1.-.367*splash)));
    vec3 sn=inverseTransformDirection(normal,viewMatrix);
    vec3 sv=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
    float rgh=mix(dot(vec3(na4.z,nb4.z,nc4.z),tri),.18+.19*garden.g,splash);
    float facing=pow(max(.0,1.-dot(normal,normalize(vViewPosition))),4.);
    vec3 env=mix(vec3(.071,.135,.143),vec3(.301,.467,.537),smoothstep(-.06,.63,reflect(-sv,sn).y));
    totalEmissiveRadiance+=fade*(.067+.38*facing)*splash*(env*(1.-.87*bayDark)+bayTint*baySkyLobe(sn,sv,baySun,rgh));
    diffuseColor.rgb=mix(base*.864,stone*(1.-.22*bayWet),fade);
    keepSurface=false;
    `,
   island:`
    if(horizontal&&abs(pp.y-6.223)<.016&&lum<.178){id=0.;span=3.05;}
    else if(pp.y<1.83&&!green){id=4.;span=2.58;}
    else if(green){id=10.;span=1.85;}
    else if(pp.y<7.3) {id=horizontal?3.:4.;span=2.99;}
    else {id=horizontal?5.:15.;span=2.45;}
    `,
   wood:`
    id=12.;span=pp.y>23.?6.1:2.36;
    loc=bayPlanar(baySpace,bayOriginN);
    `,
   stone:`
    id=green?9.:11.;span=1.86;loc=bayPlanar(baySpace,bayOriginN);
    `,
   subway:`
    loc=bayPlanar(baySpace,bayOriginN);
    id=(baySpace.y<20.827&&baySpace.y>20.806)?8.:15.;span=1.84;
    `,
   air:`
    keepSurface=vLit<.001;
    loc=bayPlanar(baySpace,bayOriginN);
    id=lum>.086?5.:15.;span=1.36;
    `,
   paint:`
    loc=bayPlanar(baySpace,bayOriginN);
    id=(lum>.18||base.b>base.r*1.23)?5.:15.;
    span=1.86;
    `
 }
 const used=new Set()
 let finalCoat=false
 function coat(m,role){
   if(!m||used.has(m)||!choose[role])return
   // Crossings derive a second material from the seaway callback. Both
   // receive their own final surface once that derivative exists.
   if(role==='quay'&&!finalCoat)return
   used.add(m)
   let key=m.customProgramCacheKey(),build=m.onBeforeCompile
   m.customProgramCacheKey=()=>key+'|seaside:2:'+role
   const glassLab=typeof districtSkins!=='undefined'&&districtSkins.get(scene)
   const craft=role==='quay'||role==='air'
   const precip=!!weather.awnings&&['core','plaza','network','quay','pier'].includes(role)
   const body=`
    {
     float rangeEye=length(vViewPosition);
     if(rangeEye<385.){
       vec3 pp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
       vec3 bn=inverseTransformDirection(normal,viewMatrix);
       vec2 loc=bayPlanar(pp,bn);
       bool keepSurface=true,horizontal=abs(bn.y)>.67;
       vec3 base=max(vec3(0.),diffuseColor.rgb);
       float lum=dot(base,vec3(.25,.65,.1));
       bool green=base.g>base.r*1.15&&base.g>base.b*1.17;
       float id=2.,span=3.;
       ${choose[role]}
       if(keepSurface){
         float vis=1.-smoothstep(194.,383.,rangeEye);
         float paint=float(id==5.||id==15.),metal=float(id==6.||id==14.);
         float nature=float(id>8.5&&id<12.5);
         float pavement=float(id<1.5),walk=float(id==3.||id==13.);
         float wet=clamp(bayWet*max(.14,bn.y),0.,1.);
         // The fine scan is laid in metres. A larger, uncorrelated exposure
         // breaks the grid across long walls and overhangs.
         vec2 st=loc/span;
         vec3 rgb=texture(bayPhoto,vec3(st,id)).rgb;
         vec3 relief=texture(bayNormal,vec3(st,id)).rgb;
         vec2 uv2=mat2(.862,-.507,.507,.862)*loc;
         vec3 stain=texture(bayPhoto,vec3(uv2*.106+vec2(.32,.15),id<1.5?1.:(paint+metal>.5?5.:(nature>.5?10.:4.)))).rgb;
         float exposure=clamp(stain.g*2.-1.,-.72,.7);
         vec3 patina=clamp(2.*rgb,.28,1.7);
         ${role==='rail'?`
         if(!horizontal&&pp.y>2.284&&pp.y<2.838&&abs(side)>1.747){
           // Runoff stays under the real joint brackets and the elbow plate.
           float u=mod(chain+7.59218,15.18436)-7.59218;
           float y=2.776-pp.y;
           float aa=min(.045,.45*fwidth(chain));
           float jitter=(rgb.r-.5)*.041+exposure*.021;
           float line=abs(abs(u-.345099)-.249);
           float lower=1.-smoothstep(.05,.239,abs(y-.335));
           float higher=(1.-smoothstep(.003,.176,abs(y-.18)));
           float stripe=1.-smoothstep(.007,.098+aa,line+.022*exposure+jitter);
           float pair=1.-smoothstep(.026,.107+aa,abs(u-.345099)+jitter);
           float outlet=side>0.?1.-smoothstep(.038,.17+aa,abs(u-1.146+jitter)):0.;
           float dirt=clamp((stripe*lower+pair*higher)*.81+outlet*.84,0.,1.)*(.66+.71*exposure);
           base*=mix(vec3(1.),vec3(.754,.502,.341),dirt);
           base*=.76+.24*smoothstep(.109,.23,abs(y-.017));
           base*=.687+.313*smoothstep(.017,.079+aa,abs(y-.316));
           wet=max(wet,bayWet*(.16+.71*dirt));
           base*=1.-.157*wet;
         }
         if(id==7.){
           vec3 ballast=texture(bayBallast,vec2(chain,side)/.856798).rgb;
           float high=dot(ballast,vec3(.299,.587,.114));
           vec3 gravel=texture(bayBallast,vec2(chain,side)*.7513210934+vec2(.461,.328)).rgb;
           float luma=dot(gravel,vec3(.299,.587,.114));
           float dust=gravel.r-luma;
           float wear=min(.38,.27*(1.-smoothstep(.02,.263,abs(abs(side)-.755)))+.11*(1.-high));
           base*=mix(vec3(.851,.906,.957),vec3(1.25,.749,.526),wear);
           base*=clamp(.59+high*.932+dust*.783,.27,1.57)*(1.-.24*wet);
           base+=vec3(.015,.011,.007)*smoothstep(.072,.162,dust);
           relief.b=clamp(relief.b+(gravel.b-luma)*.334,.422,.974);
         }
         `:''}
         float extent=1.29+walk*.22+pavement*.21-paint*.27+metal*.03;
         patina=pow(patina,vec3(extent))*(1.+exposure*(.28+.43*pavement+.38*nature+.31*walk));
         float soak=smoothstep(.08,.38,bayWet*.53+exposure*.75+.18*(1.-relief.b));
         float flood=soak*wet;
         ${precip?'float drains=0.;':''}
         base*=patina*(1.-(.26*pavement+.118*walk+.09*nature)*flood);
         ${role==='railmetal'?`
         float rust=clamp(.62-.576*rgb.g+exposure*.427,.0,1.);
         base*=mix(vec3(1.14,1.166,1.182),vec3(1.238,.76,.54),rust);
         base*=clamp(.874+.47*rgb.g-.28*flood,.46,1.4);
         relief.b=clamp(.273+rust*.41+.167*relief.b,.27,.97);
         `:''}
         if(pavement>.5){
           float chips=1.-smoothstep(.26,.52,rgb.r);
           base=mix(base*.91,vec3(.044,.05,.055),.28*chips*smoothstep(.17,.49,lum));
         }
         ${['rail','quay','pier','island','network','core'].includes(role)?`
         if(pp.y<2.97){
           float level=pp.y+.31*exposure+.16*(relief.b-.5);
           float wrack=1.-smoothstep(.4,1.26,level);
           float salt=1.-smoothstep(.01,.15,abs(level-.78));
           base*=mix(vec3(1.),vec3(.33,.373,.276),wrack);
           base+=vec3(.055,.062,.041)*salt;
           flood=max(flood,wrack);
         }`:''}
          ${role==='core'?`
          if(horizontal&&pp.y>25.207&&pp.y<26.139&&radius>210.44&&radius<230.001){
            // Anodised aluminium lap joints at the real 24 structural bays.
            // Deposits collect on the return side of the eaves. The three
            // raised roof sheets have an independent run-off pattern.
            float a=loc.x;
            float over=radius<221.?6.44:4.93;
            float bay=a*(24./56.5);
            float course=loc.y*3./over;
            vec2 uv=vec2(bay,course);
            vec2 widths=clamp(fwidth(uv),.0005,.54);
            vec2 gap=(.5-abs(fract(uv)-.5));
            float unitNoise=fract(dot(floor(uv),vec2(.65417,.143161)));
            float ridge=(1.-smoothstep(.019,.033+widths.x,gap.x))*(1.-smoothstep(.055,.26,widths.x));
            float shoulder=1.-smoothstep(.012,.028+widths.y,gap.y);
            float glaze=smoothstep(.079,.1,fract(course))*(1.-smoothstep(.79,.801,fract(course)));
            float ribPhase=fract(bay*14.);
            float lineAA=1.-smoothstep(.23,.69,14.*widths.x);
            float rolls=(1.-smoothstep(.014,.042+widths.x*10.,abs(ribPhase-.5)))*lineAA;
            float boltD=length(vec2(2.354*(gap.x-.076),abs(.5-fract(4.*course))*.446));
            float bolt=(1.-smoothstep(.016,.022+.82*length(widths),boltD))*(1.-smoothstep(.014,.079,max(widths.x,widths.y)));
            float down=fract(course);
            float streak=texture(bayPhoto,vec3(.283*a,loc.y*.084,14.)).g;
            float edge=smoothstep(.651,.964,down+.132*(streak-.5))+.21*(1.-smoothstep(.0,.25,down));
            float dirt=clamp((.66-streak)*1.82,.0,.79)*(.15+edge);
            vec3 clean=base*vec3(.949,1.01,1.026);
            clean*=.953+.084*unitNoise-.334*ridge-.137*shoulder-.45*bolt;
            clean*=1.-.146*rolls*glaze;
            clean*=1.-vec3(.42,.45,.446)*dirt;
            base=clean;
            relief.rg+=vec2(sign(ribPhase-.5)*rolls*glaze*.156,shoulder*sign(down-.5)*.091);
            relief.b=mix(.56,.29,glaze)+dirt*.21;
            flood=max(flood,bayWet*smoothstep(.51,.89,down+streak*.32-.11)*.631);
          }`:''}
         ${role==='pier'||role==='core'?`
         if(horizontal&&((pp.y>20.774&&pp.y<20.828)||(pp.y>4.106&&pp.y<4.161))&&rangeEye<85.){
           float nearBand=1.-smoothstep(28.,78.,rangeEye);
           float onStripe=step(.57,vColor.r)*step(vColor.b,.187)*step(.26,vColor.g);
           // Six stagger-free rows on pre-cast half-metre paving. Each edge
           // plate ends in clear space between studs, even on curved decks.
           vec2 along=vec2(loc.x,loc.y-${role==='pier'? '(-2.7595)':'.543'});
           vec2 steps=vec2(.06,${role==='pier'?'.056':'.062'});
           vec2 tile=mix(loc*vec2(1.33333,1.997),vec2(along.x/.36,.5),onStripe);
           vec2 edgeDist=.5-abs(fract(tile)-.5);
           vec2 sizeAA=clamp(fwidth(tile),vec2(.0017),vec2(.19));
           vec2 cut=(1.-smoothstep(vec2(.001),vec2(.008)+sizeAA,edgeDist))*(1.-smoothstep(vec2(.075),vec2(.193),sizeAA));
           float joint=max(cut.x,cut.y);
           float padCorner=fract(dot(floor(tile),vec2(.2168,.1047)));
           vec2 studPos=along/steps-vec2(.5);
           vec2 blister=fract(studPos+.5)-.5;
           vec2 softAA=fwidth(studPos);
           float wide=max(softAA.x,softAA.y),thin=min(softAA.x,softAA.y);
           float d=length(blister);
           float projection=dot(abs(blister/max(d,.001)),softAA);
           float softness=.036+.247*min(.73,projection);
           float tactile=1.-smoothstep(.211-softness,.211+softness,d);
           float dots=onStripe*(1.-smoothstep(.146,.74,.59*wide+.41*thin));
           base*=mix(vec3(1.),1.-vec3(.431*joint+.1*padCorner),nearBand);
           float crown=1.-smoothstep(.118-softness,.118+softness,d);
           float rim=1.-smoothstep(.218,.31+softness,d);
           float bank=max(0.,tactile-crown);
           vec2 drift=blister+vec2(.028,-.045);
           float foot=1.-smoothstep(.153,.307+softness,length(drift));
           base*=1.+dots*(.167*crown+.079*tactile
              +bank*dot(blister,vec2(2.33,-2.21))-.34*(rim-tactile)-.366*(foot-tactile));
           base=mix(base,base*vec3(.975,.971,1.021),dots);
           relief.rg+=blister*dots*(2.58*bank+.362*crown);
           relief.b=mix(relief.b,.391,dots*tactile);
         }`:''}
         ${role==='pier'?`
         if(horizontal&&pp.y>4.105&&pp.y<4.16&&rangeEye<126.){
           float x=loc.y;
           float z=870.*abs(atan(baySpace.z,870.+baySpace.x));
           float fade=1.-smoothstep(76.,126.,rangeEye);
           float nearer=min(abs(z-9.175),abs(z-19.175));
           vec2 roofPool=vec2((x+8.22)*.41,nearer*.323);
           vec2 rackPool=vec2((x+8.326)*1.14,(z-16.388)*.756);
           vec2 pierPool=vec2((x+5.336)*.425,min(abs(z-26.3),baySpace.z>0.?20.:abs(z-33.39))*.45);
           vec2 vend=max(vec2(0.),abs(vec2(x+8.925,z-16.388))-vec2(.322,.921));
           float chair=min(abs(z-6.449),min(abs(z-13.649),abs(z-21.541)));
           vec2 bench=max(vec2(0.),vec2(abs(x+9.5)-.167,chair-1.483));
           vec2 bed=max(vec2(0.),vec2(abs(x+10.36)-.386,
             min(min(abs(z-3.92),abs(z-10.059)),min(abs(z-17.6),min(abs(z-25.93),abs(z-31.188))))-1.477));
           vec2 bags=max(vec2(0.),abs(vec2(x+9.111,z-8.499))-vec2(.105,.184));
           vec2 bagsB=max(vec2(0.),abs(vec2(x+9.421,z-9.117))-vec2(.105,.184));
           float backpack=exp2(-38.*min(dot(bags,bags),dot(bagsB,bagsB)));
           vec2 contactA=abs(vec2(x+9.111,z-8.499))-vec2(.119,.191);
           vec2 contactB=abs(vec2(x+9.421,z-9.117))-vec2(.119,.191);
           float caster=exp2(-547.*min(dot(contactA,contactA),dot(contactB,contactB)));
           base*=1.-.73*caster*fade;
           float underChair=exp2(-6.*dot(bench,bench));
           float occluded=max(.57*backpack,max(.33*underChair,max(.75*exp2(-26.*dot(vend,vend)),.67*exp2(-17.*dot(bed,bed)))));
           base*=1.-fade*occluded;
           float beam=exp2(-dot(roofPool,roofPool));
           float pierLight=exp2(-dot(pierPool,pierPool));
           float vending=exp2(-dot(rackPool,rackPool))*smoothstep(-8.9,-8.42,x);
           vec3 illumination=beam*vec3(.32,.25,.144)+pierLight*vec3(.089,.213,.325)+vending*vec3(.115,.296,.331);
           totalEmissiveRadiance+=base*illumination*fade*(.226+.68*bayDark+.16*flood);
         }`:''}
         ${role==='network'?`
         if(roadPaint){
           float grit=smoothstep(.568,.69,rgb.g+.055*(relief.r-.5));
           base*=.994-.147*grit;
           relief.rg=mix(vec2(.5),relief.rg,.56);
         }
         if(studded&&horizontal){
           vec2 dotPos=fract(pp.xz*19.23)-.5;
           float radial=length(dotPos);
           float disc=1.-smoothstep(.178,.245,radial);
           float tint=1.-smoothstep(6.,12.,rangeEye);
           base*=1.+tint*(.179*disc+disc*dot(dotPos,vec2(1.,-.73))-.291*disc*smoothstep(.151,.182,radial));
           relief.rg+=.841*disc*dotPos*tint;
         }
         if(lane&&rangeEye<72.){
           // One drain for every 24 metres of unobstructed kerb. Use the
           // measured position along the lane, continuous across sector seams.
           bool wide=pv.z>6.9;
           bool junction=min(abs(pv.z-6.21),min(abs(pv.z-6.63),abs(pv.z-7.21)))<.031;
           float inset=(wide?8.12:4.77)-abs(pv.y);
           float border=1.-smoothstep(.024,.74,inset);
           float limit=1.-smoothstep(41.,72.,rangeEye);
           float frequency=1.-smoothstep(.014,.042,fwidth(pv.x));
           if(inset<1.21&&!junction){
             float run=mod(pv.x+7.524,24.)-12.;
             vec2 q=vec2(run,inset-.294);
             float aa=clamp(fwidth(pv.y)+fwidth(pv.x),.0022,.16);
             float puddle=smoothstep(-.19,.13,.19+.74*border+.27*(rgb.r-.41)+exposure*.52-1.55*inset);
             float pool=puddle*wet;
             flood=max(flood,pool*.89);
             base*=1.-border*limit*(.19+wet*.36);
             vec2 edge=abs(q)-vec2(.46,.184);
             float outside=max(edge.x,edge.y);
             float plate=limit*(1.-smoothstep(-.5*aa,.5*aa,outside));
             if(plate>.001){
               float a=1.-smoothstep(-.047-aa*.5,-.047+aa*.5,outside);
               float t=.5-abs(fract((q.x+.388)*18.)-.5);
               float slot=(1.-smoothstep(.147,.32,t))*a;
               slot*=smoothstep(.015,.032,abs(q.y));
               float rib=mix(.26*a,slot,frequency);
               vec2 delta=abs(q)-vec2(.429,.152);
               float cap=1.-smoothstep(.009,.013+aa,length(delta));
               float seam=smoothstep(-.015-aa,-.011,outside);
               vec3 steel=mix(vec3(.102,.122,.137),vec3(.255,.144,.083),clamp(.69+exposure*.76-rgb.r*.93,.0,1.));
               base=mix(base,steel*(.61+.72*rgb.g)*(1.-.976*rib-.75*seam)+vec3(.166*cap),plate);
               relief.rg=mix(relief.rg,vec2(.5)+.045*(rgb.rg-.5),plate);
               relief.b=mix(relief.b,.49+.31*rib,plate);
               ${precip?'drains=plate;':''}
               totalEmissiveRadiance*=1.-plate*(.21+.673*slot);
             }
           }
         }`:''}
         ${role==='busseat'?`
         base=diffuseColor.rgb;
         vec2 twill=loc*vec2(2.84,2.88);
         vec3 wool=texture2D(bayWool,twill).rgb;
         base*=clamp(.555+dot(wool,vec3(.31,.41,.64)),.538,1.56);
         vec2 strip=abs(fract((loc+vec2(.113*loc.y,.241*loc.x))*vec2(24.,53.))-.5);
         float fleck=(1.-smoothstep(.039,.227,length(strip*vec2(1.43,.62))))*(1.-smoothstep(2.,5.,rangeEye));
         base=mix(base,vec3(.328,.542,.436),fleck*.316);
         relief.rg=texture2D(bayFibre,twill).rg;
         relief.b=.813;flood=0.;
         totalEmissiveRadiance+=base*vec3(.191,.116,.084)*(.58+.79*bayDark);
         `:''}
         ${role==='subway'?`
         if(baySpace.y>21.15&&baySpace.y<21.56){
           vec2 twill=loc*vec2(1.84,1.77);
           vec3 fibre=texture2D(bayWool,twill).rgb;
           vec2 weave=texture2D(bayFibre,twill).rg-.5;
           base*=clamp(.717+dot(fibre,vec3(.26,.32,.39)),.62,1.47);
           relief.rg+=weave*.51;
           relief.b=.77;
           base*=.848+.152*smoothstep(21.191,21.31,baySpace.y);
         }else if(id==8.){
           vec3 cherry=texture2D(bayWood,loc*vec2(.31,.67)).rgb;
           base*=clamp(vec3(.68)+cherry*vec3(.79,1.14,1.24),.72,1.39);
         }`:''}
         ${craft&&glassLab?`
         if(${role==='quay'?'vLayer<-.5':'true'}&&rangeEye<124.){
           vec2 block=loc*vec2(.738,1.14);
           vec2 edge=.5-abs(fract(block)-.5);
           vec2 aa=clamp(fwidth(block),.001,.82);
           vec2 seam=1.-smoothstep(vec2(.0011),vec2(.0045)+aa,edge);
           float bodyGap=max(seam.x,seam.y);
           float row=fract(loc.y*8.7)-.5;
           float stud=length(vec2((edge.x-.022)*1.4,row*.12));
           float fast=1.-smoothstep(.0018,.0053+aa.x,stud);
           float narrow=1.-smoothstep(.008,.026,aa.x+aa.y);
           base*=1.-narrow*(bodyGap*.37+fast*.49);
           relief.rg+=narrow*.057*sign(fract(block)-.5)*seam;
         }`:''}
         diffuseColor.rgb=max(vec3(0.),mix(diffuseColor.rgb,base,vis));
         vec2 slope=relief.rg*2.-1.;
         float bump=.57+.27*nature+.45*float(id==7.)-.38*paint-.26*metal;
         ${role==='wood'?'bump=.28;':''}
         ${role==='resin'?'bump=.42;relief.b=.68;':''}
         normal=bayPerturb(normal,-vViewPosition,st,slope*(vis*bump*(1.-flood*.74)));
         ${precip?`
         if(bayRain>.002&&bn.y>.794&&rangeEye<26.1&&pavement+walk>.5){
           // Waves live on the wet-film normal. There is no raised overlay
           // on kerbs or drain grilles. Keep a faint pinprick on moist pavers.
           float water=bayRain*(.29+.71*flood)*(1.-drains)*(1.-smoothstep(14.,26.,rangeEye));
           vec3 hit=rainRings(pp,bayTime,water);
           vec3 ripple=vec3(hit.x,.0,hit.y);
           normal=normalize(normal+.279*(viewMatrix*vec4(ripple,0.)).xyz);
           vec3 scatter=mix(vec3(.39,.54,.67),vec3(.142,.228,.365),bayDark);
           float shine=hit.z*(.101+.548*flood)+.096*abs(hit.x+hit.y);
           totalEmissiveRadiance+=scatter*shine*(.54+.28*bayDark);
           totalEmissiveRadiance*=1.+(.149+.145*bayDark)*hit.x;
         }`:''}
         vec3 eye=normalize(vViewPosition);
         vec3 n=inverseTransformDirection(normal,viewMatrix);
         vec3 viewDir=inverseTransformDirection(eye,viewMatrix);
         vec3 ref=reflect(-viewDir,n);
         float rough=clamp(relief.b-flood*.31,.135,.99);
         float grazing=pow(clamp(1.-dot(normal,eye),0.,1.),5.);
         float fres=mix(.033+.14*metal,1.,grazing)*(1.-.68*rough);
         vec3 sky=mix(vec3(.043,.064,.087),vec3(.43,.54,.69),smoothstep(-.15,.52,ref.y));
         sky*=mix(vec3(1.),vec3(.074,.113,.21),bayDark);
         float glint=baySkyLobe(n,viewDir,baySun,rough);
         vec3 direct=glint*bayTint*(.95+.32*metal);
         ${craft&&glassLab?`
         if(${role==='quay'?'vLayer<-.5':'true'}&&rangeEye<185.){
           vec3 sampleRef=reflect(-viewDir,bn);
           vec3 env=districtReflection(pp,sampleRef,2.31);
           float fade=1.-smoothstep(91.,185.,rangeEye);
           vec3 bounced=districtLight(pp);
           float clearcoat=${role==='quay'?'float(vLayer<-1.5)':'0.'};
           if(clearcoat>.5){
             // A high-gloss lacquer sits over the pigment. Its broader second
             // lobe rises when wet and picks up light from nearby billboards.
             float film=.64+.36*bayWet;
             vec3 rim=reflect(-viewDir,normalize(mix(bn,n,.12)));
             vec3 varnish=districtReflection(pp,rim,1.43);
             vec3 streetGlow=districtLight(pp+rim*7.1);
             float layer=(.137+grazing*.39)*film;
             vec3 coloured=streetGlow*vec3(.9,.831,1.2)+bounced*.67;
             totalEmissiveRadiance+=fade*(layer*varnish+coloured*(.109+.18*bayWet));
             diffuseColor.rgb*=1.-.16*bayWet;
           }
           totalEmissiveRadiance+=fade*(env*(.043+.13*grazing)+bounced*.09)*(.54+.49*paint);
         }`:''}
         totalEmissiveRadiance+=vis*fres*(direct+sky*(.13+.65*metal+.45*paint+.78*flood))*(1.-.61*nature);
         ${role==='rail'?`
         // The lamp line is tangent to the carriage, not to the curved bed.
         // Project in the cab frame so a long arc drifts gently out of the
         // two beams, even where the ring's polar coordinate changes sign.
         if(bayFlux>.001&&pp.y>2.822&&pp.y<3.233&&abs(side)<1.91){
           vec2 delta=pp.xz-bayLamp.xy;
           float forward=dot(delta,vec2(bayLamp.w,-bayLamp.z));
           if(forward>1.7&&forward<54.){
             float across=dot(delta,bayLamp.zw);
             float down=bayLens.y+sign(across)*bayLens.z-pp.y;
             float rise=down/max(1.7,forward);
             float reach=(rise-.158)/.124;
             float response=.81*exp2(-.986*reach*reach)+.19*exp2(-.193*reach*reach);
             response*=smoothstep(1.7,4.9,forward)*(1.-smoothstep(33.,54.,forward));
             float width=.39+.102*forward;
             vec2 offset=vec2(across)-vec2(1.,-1.)*(bayLens.x-forward*.017);
             vec2 cone=exp2(-1.18*offset*offset/(width*width));
             float energy=bayFlux*vis*response/(.94+.004*forward*forward);
             vec2 toLamp=sign(across)*bayLens.x*bayLamp.zw-delta;
             vec3 sourceDir=normalize(vec3(toLamp.x,down,toLamp.y));
             vec3 faceNormal=normalize(mix(bn,n,.43));
             float lambert=max(.0,dot(faceNormal,sourceDir));
             float diffuse=(.055+2.78*lambert)*dot(cone,vec2(.825));
             float cosine=max(0.,dot(reflect(-viewDir,faceNormal),sourceDir));
             float reflected=pow(cosine,mix(183.,37.,rough));
             float finish=.054+.72*metal+flood*(.68+.35*(1.-rough));
             float gleam=reflected*finish*max(cone.x,cone.y)*(.21+1.51*grazing);
             float trackEdge=1.-smoothstep(1.59,1.91,abs(side));
             // At this shallow incidence a sleeper occludes the part
             // of the gravel immediately beyond it. Soften its penumbra
             // with increasing range, until neighbouring shadows merge.
             float ground=1.;
             if(pp.y<2.966&&id==7.&&abs(side)<1.24){
               float toe=mod(chain-.119,.690198);
               float extent=clamp((2.974-pp.y)*forward/down,.0,.69);
               float soft=.044+.007*forward;
               float sleeperShade=1.-smoothstep(extent-soft,extent+soft,toe);
               ground-=sleeperShade*.624*(1.-smoothstep(1.141,1.24,abs(side)));
             }
             vec3 paintLight=ground*(diffuse*base+gleam*smoothstep(.012,.22,lambert));
             totalEmissiveRadiance+=energy*trackEdge*paintLight*vec3(1.,.791,.552);
           }
         }`:''}
       }
     }
    }
   `
   m.onBeforeCompile=function(p,r){
     build.call(this,p,r)
     if(role==='network'&&!p.fragmentShader.includes('vec3 pv'))return
     if(role==='air'&&glassLab){
       glassLab.attach(p,['reflection'])
       p.fragmentShader=p.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
       if(abs(vLit-.15)<.0001){
         vec3 plane=normalize(vViewPosition);
         vec3 reflected=districtWorld(reflect(-plane,normal));
         vec3 pos=cameraPosition-districtWorld(plane)*length(vViewPosition);
         vec3 sampleRef=districtReflection(pos,reflected,1.01);
         float grazing=pow(max(0.,1.-abs(dot(plane,normal))),3.);
         diffuseColor.rgb*=.186;
         totalEmissiveRadiance+=sampleRef*(.294+.51*grazing);
       }`)
     }
     if(role==='subway'||role==='busseat'){
       p.uniforms.bayWood={value:plates.wood};p.uniforms.bayWool={value:plates.wool}
       p.uniforms.bayFibre={value:plates.woolN}
       p.fragmentShader='uniform sampler2D bayWood,bayWool,bayFibre;\n'+p.fragmentShader
     }
     if(role==='rail'){
       p.uniforms.bayBallast={value:plates.ballast}
       const source='uniform sampler2D bayBallast;\n'
       p.fragmentShader='uniform vec4 bayLamp; uniform vec3 bayLens; uniform float bayFlux;\n'+source+p.fragmentShader
       p.vertexShader=source+p.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        #ifdef USE_INSTANCING
        if(position.y>2.){
          vec3 pile=(instanceMatrix*vec4(transformed,1.)).xyz;
          vec2 ring=pile.xz+vec2(870.,0.);
          float chain=870.*atan(-ring.y,ring.x),side=length(ring)-870.;
          float weight=1.-smoothstep(4.4,7.89,distance(pile,cameraPosition));
          float slope=1.-smoothstep(1.395,1.651,abs(side));
          float slee=abs(fract(chain*1.44885879+.5)-.5)*.690198;
          float toe=length(max(vec2(0.),vec2(abs(side)-1.204,slee-.119)));
          vec3 stamp=textureLod(bayBallast,vec2(chain,side)/.856798,2.63).rgb;
          float height=dot(stamp,vec3(.299,.587,.114));
          transformed.y=2.846+weight*slope*(.024+.063*height+.013*(1.-smoothstep(.01,.145,toe)));
        }
        #endif`)
     }
     Object.assign(p.uniforms,u)
     if(precip){
       Object.assign(p.uniforms,weather.awnings.uniforms)
       p.fragmentShader='uniform float bayRain;\n'+weather.awnings.glsl+weather.awnings.splash+'\n'+p.fragmentShader
     }
     p.vertexShader='varying vec3 baySpace,bayOriginN;\n'+p.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n baySpace=position;bayOriginN=normal;')
     p.fragmentShader=setup+p.fragmentShader.replace(/#include <lights_(?:lambert|phong)_fragment>/,q=>body+q)
   }
 }
 function install(finished=false){
   finalCoat=finished
   scene.traverse(o=>{
     if(!o.material)return
     if(Array.isArray(o.material)){for(let m of o.material)coat(m,m.userData.coast)}
     else coat(o.material,o.material.userData.coast)
   })
   scene.userData.coasts=Array.from(used,m=>m.userData.coast)
 }
 install()
 function update(s,roll=0){
   u.bayTrain.value=s%5466.371217
   let k=sky.warmth,n=sky.night,r=weather.rain.value
   u.bayDark.value=n
   const a=s/870,c=Math.cos(a),z=-Math.sin(a)
   // Transform the actual pair of lens centres with the lead car's suspension.
   const up=Math.cos(roll),sway=Math.sin(roll),offset=-1.609*sway
   u.bayLamp.value.set(870*(c-1)+offset*c+7.918*z,(870+offset)*z-7.918*c,c,z)
   u.bayLens.value.set(1.066*up,3.2+1.609*up,1.066*sway)
   u.bayFlux.value=1.032*n*n+.293*r
   u.bayTint.value.set(1.38,1.24-.57*k,1.11-.78*k).multiplyScalar((1-.91*n)*(1-.84*r))
 }
 update.install=install
 return update
}
