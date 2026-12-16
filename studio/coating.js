// The enamel is shaded in train-local coordinates, keeping the stipple in
// place while the reflection migrates across neighbouring cars. The light
// field is baked from the rendered city, not an external background plate.
function glazeRail(T,scene,glass,paint,skin){
 const weather=scene.userData.weather,sky=scene.userData.skyCycle
 const tape=new T.TextureLoader().load('data:image/webp;base64,__SHORE__')
 tape.wrapS=T.RepeatWrapping;tape.minFilter=T.LinearMipmapLinearFilter
 tape.anisotropy=4
 const stock=globalThis.stock||{}
 const common={
   railSmut:{value:stock.smut||tape},railMill:{value:stock.brushed||tape},railMillN:{value:stock.brushedN||tape},
   railEnamel:{value:stock.coat||tape},railEnamelN:{value:stock.coatN||tape},
   railShore:{value:tape},railClock:weather.time,wetLevel:weather.wet,rainLevel:weather.rain,
   sunPos:{value:sky.light},duskValue:glass.uniforms.sunset,darkness:glass.uniforms.moonlight
 }
 const code=`
 uniform sampler2D railShore,railSmut,railMill,railMillN,railEnamel,railEnamelN;
 uniform float wetLevel,rainLevel,railClock,duskValue,darkness;
 uniform vec3 sunPos;
 const float PI_RAIL=3.14159265359;
 float railTex(vec2 uv){
   vec3 p=fract(vec3(uv.xyx)*vec3(.1137,.1099,.0793));
   p+=dot(p,p.yzx+19.13);
   return fract((p.x+p.y)*p.z);
 }
 vec3 specularRail(vec3 pos,vec3 dir,float focus,float offset){
   float az=atan(dir.x,-dir.z)/6.28318530718;
   float heading=atan(-pos.z,pos.x+870.);
   vec2 coord=vec2(.5+az+heading/6.28318530718+.038*sin(heading*3.),
                    clamp(.5+asin(clamp(dir.y,-.999,.999))*.872+offset,.066,.934)/3.);
   vec3 day=texture2D(railShore,coord+vec2(0.,.66666667),focus).rgb;
   vec3 sun=texture2D(railShore,coord+vec2(0.,.33333333),focus).rgb;
   vec3 moon=texture2D(railShore,coord,focus).rgb;
   return mix(mix(day,sun,duskValue),moon,darkness);
 }
 // The windows are continuous through the saloon. Reflect an analytical
 // section of the carriage on the inner face, so a seat's lamp and the
 // opposite sash move by parallax as the observer changes position.
 vec3 condensate(vec2 metric, float speed){
   vec2 grid=metric*vec2(46.,29.);
   float strip=railTex(vec2(floor(grid.x),54.));
   grid.y+=railClock*(.28+4.*pow(strip,7.))*speed;
   vec2 cell=floor(grid);
   float n=railTex(cell),wet=smoothstep(.52,.83,n);
   vec2 p=fract(grid)-vec2(.18+.64*fract(n*37.),.16+.6*fract(n*57.1));
   float d=dot(p,p),m=1.-smoothstep(.019,.029,d);
   float tail=(1.-smoothstep(.0,.05,abs(p.x)))*smoothstep(.09,.151,p.y)*(.52-p.y);
   return vec3((p*m+vec2(tail*.09,0.))*wet,(m+tail)*wet);
 }
 vec3 reverseSaloon(vec3 orig,vec3 r){
   vec3 a=orig+r*(2.894/max(.06,abs(r.x)));
   float pane=abs(fract((a.z+.75)/1.5)-.5);
   float rim=1.-smoothstep(.35,.437,pane);
   float cloth=smoothstep(.3,.46,pane);
   float opening=rim*(1.-smoothstep(.46,.54,abs(a.y-2.69)));
   float sash=(1.-smoothstep(.01,.024,abs(a.y-3.015)));
   vec3 shade=mix(vec3(.125,.063,.034),vec3(.46,.308,.164)*(.74+.22*sin(81.*a.z)),cloth);
   shade=mix(shade,mix(vec3(.69,.872,1.),vec3(.02,.048,.09),darkness),opening*(1.-sash));
   shade=mix(shade,vec3(.027,.101,.113),1.-smoothstep(1.98,2.28,a.y));
   vec3 c=orig+r*((3.51-orig.y)/max(.02,r.y));
   float span=abs(fract(c.z/1.5+.5)-.5)*1.5;
   float d=length(vec2(c.x,span));
   vec3 top=vec3(.364,.238,.121)*(.65+.35*smoothstep(.038,.093,.75-span));
   top+=vec3(1.,.69,.42)*(.07*exp(-2.*d)+1.35*(1.-smoothstep(.11,.17,d)));
   float rack=smoothstep(.958,1.01,abs(c.x));
   top*=1.-rack*(.33+.38*step(.56,fract(c.z*16.)));
   shade=mix(shade,top,smoothstep(3.28,3.42,a.y));
   return min(shade,vec3(1.65))*smoothstep(.035,.163,abs(r.x));
 }`
 Object.assign(glass.uniforms,common,{indoor:{value:0}})
 glass.transparent=true;glass.side=T.DoubleSide;glass.forceSinglePass=true;glass.depthWrite=false
 glass.vertexShader=`
  varying vec3 wp,wn,lp,ln,ray;
  varying vec2 tc;
  void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    wp=p.xyz;wn=mat3(modelMatrix)*normal;tc=uv;
    lp=position;ln=normal;ray=(cameraPosition-wp)*mat3(modelMatrix);
    gl_Position=projectionMatrix*viewMatrix*p;
  }`
 glass.fragmentShader=code+`
  varying vec3 wp,wn,lp,ln,ray;
  varying vec2 tc;
  uniform float indoor;
  uniform sampler2D paneL,paneR;
  uniform mat4 paneLProject,paneRProject;
  uniform vec3 paneReach;
  uniform vec4 paneCar;
  void main(){
    vec3 look=normalize(cameraPosition-wp),nor=normalize(wn);
    bool inner=dot(look,nor)<0.;
    bool nose=abs(ln.z)>.7&&abs(lp.z)>7.;
    float fresnel=pow(max(0.,1.-abs(dot(look,nor))),4.0);
    float dist=length(cameraPosition-wp);
    float close=1.-smoothstep(9.,31.,dist);
    vec2 sheet=vec2(abs(ln.z)>.62?lp.x:lp.z,lp.y);
    float dust=texture2D(railSmut,sheet*vec2(.73,.89)).r-.137;
    vec3 bend=vec3(0.);
    if(rainLevel>.006&&close>.01){
      float wet=rainLevel*close;
      if(nose) {
        vec2 point=vec2(1.113-abs(lp.x),lp.y-2.036);
        float angle=atan(point.y,point.x),reach=length(point);
        float swept=smoothstep(.135,.23,angle)*(1.-smoothstep(1.285,1.4,angle))*smoothstep(.11,.2,reach)*(1.-smoothstep(1.,1.088,reach));
        float arc=1.-smoothstep(.0,.24,abs(angle-.186-.57*(1.-cos(railClock*4.36))));
        wet*=1.-swept*(.69+.29*arc+.012*sin(reach*885.));
      }
      bend=(condensate(sheet,1.)+.53*condensate(sheet*1.97+11.,.52))*wet;
    }
    float bow=sin(tc.x*8.+sin(tc.y*3.))*.00194+sin(lp.y*4.)*.00065+close*dust*.013;
    vec3 rayWorld=reflect(-look,nor);
    rayWorld.y+=.057+bow-.043*(.5-tc.y)+bend.y*1.62;
    rayWorld.xz+=vec2(nor.z,-nor.x)*(bow+bend.x*1.57+(tc.x-.5)*.022);
    vec3 ref=specularRail(wp,normalize(rayWorld),.14,.031);
    vec3 ghost=specularRail(wp,normalize(rayWorld+vec3(.007,-.012,.006)),1.34,.031);
    ref=ref*.922+ghost*.078;
    float rim=1.-smoothstep(.0,.047,min(min(tc.x,tc.y),min(1.-tc.x,1.-tc.y)));
    float oxide=close*smoothstep(.034,.226,dust)*(.56+rim);
    float water=clamp(.79*bend.z+.17*length(bend.xy),0.,1.);
    float edge=.091*rim+.092*oxide;
    float hot=pow(max(0.,dot(sunPos,normalize(rayWorld))),198.);
    vec3 mirror=ref*ref*vec3(.7,.929,.99);
    float outshine=.64-.22*duskValue-.148*darkness;
    float alpha=outshine+(1.-outshine)*fresnel+edge;
    vec3 tint=vec3(.003,.018,.026)*(1.-.838*darkness);
    vec3 light=tint+mirror*(.26+.689*fresnel+.172*water);
    light+=vec3(1.,.865,.719)*hot*(.31+.21*oxide)*(1.-rainLevel)*(1.-darkness);
    if(inner){
      float strength=(.067+.061*darkness+.159*fresnel)*indoor;
      light=vec3(.001,.004,.007)*(1.-darkness);
      if(!nose&&indoor>.01){
        vec3 bounce=reflect(-normalize(ray),normalize(ln));
        bounce+=vec3(0.,.21*bend.y,.25*bend.x);
        vec3 backing=reverseSaloon(lp,bounce)*(.302+.505*darkness);
        float carWindow=1.-smoothstep(7.43,7.69,abs(dot(vec4(wp,1.),paneCar)));
        float lowered=1.-smoothstep(.009,.044,abs(abs(lp.x)-1.546));
        float live=(lp.x<0.?paneReach.x:paneReach.y)*paneReach.z*carWindow*lowered;
        if(live>.001){
          vec4 clip=(lp.x<0.?paneLProject:paneRProject)*vec4(wp,1.);
          vec2 uv=vec2(.5)+clip.xy*(.5/max(.023,clip.w));
          // Secondary reflection in the laminated outer sheet, most visible
          // on a lamp rim. Rain moves the second glint more than the first.
          vec2 correction=bow*vec2(sign(lp.x)*.27,-.14)+bend.xy*vec2(.017,.025);
          uv+=correction;
          vec2 ghostUV=uv+correction*.91+vec2(.0023*sign(lp.x),-.0016);
          vec4 a,b;
          if(lp.x<0.){a=texture2D(paneL,uv);b=texture2D(paneL,ghostUV);}
          else{a=texture2D(paneR,uv);b=texture2D(paneR,ghostUV);}
          vec4 room=a*.894+b*.106;
          vec2 inside=min(uv,1.-uv);
          float coverage=live*smoothstep(.002,.016,min(inside.x,inside.y));
          vec3 roomLight=room.rgb*vec3(.998,.937,.886)*(.89+.39*darkness);
          roomLight=roomLight/(1.+.257*max(roomLight-.44,0.));
          backing=backing*(1.-coverage*clamp(room.a,0.,1.))+roomLight*coverage;
        }
        light+=backing*strength;
      }
      alpha=.053+strength*.68+edge*.5;
      if(nose)alpha*=.62;
    }
    light*=1.-.279*rim;
    light+=water*(.017+mirror*.228);
    light+=vec3(.81,.93,1.)*max(0.,.138*bend.y+.065*bend.x)*close;
    // The drop's lower edge catches the sky, the upper edge is darker.
    float meniscus=clamp(length(bend.xy)*4.,0.,1.);
    light+=vec3(.74,.89,.98)*max(0.,bend.y*.223-.106*bend.x)*water;
    alpha=clamp(alpha+.259*water+.209*meniscus,.013,.965);
    gl_FragColor=vec4(light/alpha,alpha);
    #include <colorspace_fragment>
  }`
 for(const mat of [paint,skin]){
   mat.customProgramCacheKey=()=> 'coastal-enamel-v6'
   mat.onBeforeCompile=sh=>{
     Object.assign(sh.uniforms,common)
     const vary='varying vec3 railWorld,railLocal,railLocalNormal; varying float railFinish;\n'
     sh.vertexShader='attribute float railGrade;\n'+vary+sh.vertexShader
     sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       railLocal=position;
       railFinish=railGrade;
       railLocalNormal=normal;
       railWorld=(modelMatrix*vec4(transformed,1.)).xyz;`)
     sh.fragmentShader=code+vary+sh.fragmentShader
     sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 co=abs(normalize(railLocalNormal));
       vec2 sheet=co.y>.65?railLocal.xz:vec2(co.z>.62?railLocal.x:railLocal.z,railLocal.y);
       float fade=1.-smoothstep(17.,86.,length(vViewPosition));
       float chrome=smoothstep(.39,1.,railFinish);
       float rubber=1.-smoothstep(-.88,-.64,railFinish);
       float roof=smoothstep(3.73,3.92,railLocal.y);
       float axle=1.-smoothstep(.59,1.23,railLocal.y);
       float tailDust=1.-smoothstep(.68,1.58,railLocal.y);
       float belt=abs(railLocal.y-1.943);
       float panels=min(abs(railLocal.y-3.696),min(belt,abs(railLocal.y-.959)));
       float dirt=0.,macro=0.,drizzleTrail=0.;
       vec2 relief=vec2(0.);
       if(fade>.01){
         vec2 sheetUV=sheet*vec2(.612,.706)+vec2(.085,.32);
         macro=texture2D(railSmut,sheetUV*vec2(.7,.31)).r-.137;
         drizzleTrail=texture2D(railSmut,sheetUV*vec2(4.13,.48)).r-.137;
         vec2 peelUV=sheetUV*vec2(.56,.36);
         float chip=texture2D(railEnamel,peelUV).g-.247;
         vec2 machineUV=sheetUV*vec2(1.97,3.44);
         float cut=texture2D(railMill,machineUV).g-.584;
         vec2 enamelN=texture2D(railEnamelN,peelUV).rg-.502;
         vec2 millN=texture2D(railMillN,machineUV).rg-.502;
         float polish=mix(.019,.082,roof+axle*.5);
         float stipple=railTex(floor(sheet*506.))-.5;
         dirt=mix(chip*(.83+roof),cut*2.584,chrome)
               -macro*(.48+axle+.39*roof)-drizzleTrail*(.27+tailDust*.85)+polish*stipple;
         relief=mix(enamelN*.466,millN*2.37,chrome)+vec2(.003*stipple,.095*drizzleTrail);
         relief=(relief+vec2(sin(sheet.x*5.+.6*sheet.y),cos(sheet.y*8.))*.0032)*fade;
       }
       float ripple=sin(sheet.y*97.+.431*sin(sheet.x*33.));
       vec3 rn=normalize(vec3(vec4(normal,0.)*viewMatrix));
       vec3 eye=normalize(cameraPosition-railWorld);
       vec3 tangent=normalize(cross(rn,abs(rn.y)>.92?vec3(0.,0.,1.):vec3(0.,1.,0.)));
       vec3 fineN=normalize(rn+relief.x*tangent+relief.y*cross(rn,tangent));
       float edge=pow(max(0.,1.-abs(dot(fineN,eye))),4.26);
       vec3 reflection=reflect(-eye,fineN);
       float humidity=wetLevel*(1.-axle*.72);
       float roughness=.32+.19*roof+.19*axle-.122*chrome-.13*humidity+.31*rubber+max(macro,.0)*.35;
       vec3 street=specularRail(railWorld,reflection,clamp(roughness*6.,.39,4.06),0.);
       vec3 coatLight=street*street;
       float falloff=exp(-panels*61.);
       float seam=1.-.145*falloff-.14*axle;
       float glasscoat=.049+.104*edge+.046*humidity;
       float burnish=mix(glasscoat,.184+.209*chrome+.302*edge,chrome);
       float upward=smoothstep(-.65,.21,rn.y);
       float ao=seam*(1.-.212*tailDust)*(1.-.24*(1.-upward));
       float varnish=burnish*(1.-.79*rubber)*(1.-.62*axle)*(1.-.39*roof);
       vec3 energy=diffuseColor.rgb;
       float shine=pow(max(0.,dot(sunPos,reflection)),1./max(.0003,.156*roughness*roughness));
       vec3 metalColor=mix(vec3(1.),vec3(.56)+.62*energy,chrome);
       outgoingLight*=ao*(1.+fade*(dirt+.011*ripple))*(1.-.355*chrome-.086*humidity);
       outgoingLight+=coatLight*varnish*upward*ao*metalColor*(.71+.47*duskValue+.326*humidity);
       outgoingLight+=vec3(1.,.879,.746)*(.24+.56*humidity+.41*chrome)*shine*ao*
          smoothstep(.01,.21,dot(sunPos,rn))*(1.-.975*darkness)*(1.-.89*rainLevel)*(1.-rubber);
       outgoingLight+=vec3(.011,.021,.026)*(.11+.37*chrome)*tailDust;
       outgoingLight+=vec3(.008,.041,.087)*pow(max(0.,1.-abs(railLocal.y-1.89)*6.),3.)*darkness;
       #include <opaque_fragment>`)
   }
 }
}
