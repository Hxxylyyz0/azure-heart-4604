const R=870,TAU=Math.PI*2,L=TAU*R,step=L/360;
function at(s,x=0,y=0){let a=s/R;return new THREE.Vector3((R+x)*Math.cos(a)-R,y,-(R+x)*Math.sin(a))}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,r)=>a+(b-a)*r;
function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
function skyWorld(scene){
 const T=THREE
 const skies=([/*SKY_MAPS*/][0]||[]).map(raw=>{
  const map=new T.TextureLoader().load('data:image/webp;base64,'+raw)
  map.wrapS=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter
  return map
 })
 scene.userData.envSkies=skies
 scene.userData.envAngles=[.219,.974,.473,.137]
 // Each reflective layer borrows the same two active skies. At night
 // the amber glow is gradually replaced by the cool illuminated dome.
 scene.userData.skyExposure=(a,b,c)=>{
   const u=scene.userData.skyCycle,angle=scene.userData.envAngles
   const night=u.night,warm=u.warmth,rain=scene.userData.weather?.rain.value||0
   const dusk=u.morning>.001?2:1
   let ia=0,ib=dusk,ratio=warm
   if(night>.001&&warm>.99){ia=dusk;ib=2;ratio=night}
   if(rain>.06){ia=warm>.65?dusk:0;ib=3;ratio=rain}
   a.value=skies[ia];b.value=skies[ib];c.value.set(angle[ia],angle[ib],ratio)
 }
 // The solar clock is independent of the slowly translating cloud layer.
 // One low atmosphere for the celestial dome, island silhouettes and water.
 // The forward lobe greys towards the rain front. Below the line of sight
 // we see less of this layer at height, especially from the city overview.
 const marineLight=scene.userData.marineLight=`
  #define SEA_HAZE
  vec3 horizonRadiance(vec3 direction,vec3 sunRay,float evening,float dawn,float dark,float wet){
   float lowSun=clamp(evening+dawn,.0,1.);
   float facing=max(0.,dot(direction,sunRay));
   float halo=facing*facing;halo*=halo;
   float glow=halo*halo;
   vec3 cool=vec3(.721,.833,.894)+halo*vec3(.189,.151,.111);
   vec3 late=mix(vec3(.77,.67,.674),vec3(.949,.576,.356),.19+.68*halo)+glow*vec3(.193,.133,.084);
   vec3 early=mix(vec3(.771,.732,.761),vec3(1.,.781,.578),.31+.63*halo)+glow*vec3(.108,.058,.061);
   vec3 light=cool*(1.-lowSun)+late*evening+early*dawn;
   light=mix(light,vec3(.613,.68,.744)+vec3(.143,.058,.034)*lowSun*(.42+.53*glow),.83*wet);
   vec3 nightAir=vec3(.119,.188,.271)+wet*vec3(.047,.026,.021);
   return mix(light,nightAir,dark);
  }`
 // Lunar albedo and fixed stars are sampled on the sphere, not screen space.
 const uniforms={tex:{value:skies[0]},golden:{value:skies[1]},twilight:{value:skies[2]},rain:scene.userData.weather?.rain||{value:0},luna:{value:globalThis.stock?.moon||skies[0]},atlasStars:{value:globalThis.stock?.stars||skies[0]},squall:{value:skies[3]},uT:{value:0},dusk:{value:0},morning:{value:0},night:{value:0},sidereal:{value:0},sun:{value:new T.Vector3()},moon:{value:new T.Vector3()}}
 const sky=new T.Mesh(new T.SphereGeometry(1,48,30),new T.ShaderMaterial({uniforms,side:T.BackSide,depthWrite:false,vertexShader:`
  varying vec3 ray;
  void main(){
   ray=position;
   vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
   gl_Position=p.xyww;
  }`,fragmentShader:`
  uniform sampler2D tex,luna,golden,twilight,squall,atlasStars;
  uniform float rain;
  uniform vec3 sun,moon;
  uniform float uT,dusk,morning,night,sidereal;
  varying vec3 ray;
  #ifdef LANDSCAPE
    varying vec3 islandP,islandN;
    uniform highp sampler2DArray roughCountry;
  #endif
  const float TAU=6.28318530718;
  ${marineLight}
  // The celestial pole is inclined. Convert the local ray into right
  // ascension and declination, with a continuous mip footprint at 0 h.
  vec3 starfield(vec3 rd,float extinction){
    vec3 eq=vec3(rd.x,.581*rd.y+.8139*rd.z,.8139*rd.y-.581*rd.z);
    eq=normalize(eq);
    float asc=atan(eq.z,eq.x)+sidereal;
    vec2 st=vec2(.5-asc/TAU,.5+asin(clamp(eq.y,-1.,1.))/3.141593);
    vec2 dx=dFdx(st),dy=dFdy(st);
    dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
    vec3 source=textureGrad(atlasStars,st,dx*.82,dy*.82).rgb;
    float pulse=.93+.07*sin(uT*2.54+1851.*eq.x+253.*eq.y);
    return source*vec3(.94,1.,1.13)*extinction*pulse;
  }
  vec3 radiance(sampler2D map,vec2 uv){
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
    vec3 l=textureGrad(map,uv,dx,dy).rgb;
    return max(vec3(0.),exp2((l-.56)/.112)-.03125);
  }
  vec3 exposeSky(vec3 linearValue,float gain){
    vec3 s=max(linearValue*gain,vec3(.0001));
    return pow(s/(.82+s),vec3(.46));
  }
  void main(){
   vec3 rd=normalize(ray);
   #ifdef LANDSCAPE
    if(islandP.y<.064)discard;
   #endif
   float pixel=max(length(dFdx(rd)),length(dFdy(rd)));
   float h=max(0.,rd.y),a=atan(rd.x,-rd.z);
   float v=asin(min(h,.99999));
   float q=length(rd-sun),m=length(rd-moon);
   float incidence=max(0.,dot(rd,sun)),glare=pow(incidence,9.);
   float warm=dusk+morning,moonlit=max(0.,dot(rd,moon));
   float d=pow(h,.61);
   // The upper and lower decks drift independently. Angular motion slows at
   // the horizon. Large turbulent eddies deform the lower cloud silhouettes.
   float flow=.0027*uT+.011*sin(a*3.+v*9.+uT*.034)+.005*sin(7.*a+13.*v-uT*.045);
   float loft=(.005*sin(4.*a+v*13.-uT*.041)+.0025*sin(11.*a+v*7.+.087*uT))*sin(v*2.);
   vec2 uv=vec2((a+flow)/TAU,clamp((v+loft)*.63661977,.001,.999));
   vec3 daylight=radiance(tex,uv+vec2(.219,0.));
   vec3 amber=radiance(golden,uv+vec2(.974,0.));
   vec3 after=radiance(twilight,uv+vec2(.473-flow*.061,0.));
   vec3 lowDeck=radiance(squall,uv+vec2(.137+flow*.091,0.));
   vec3 lum=vec3(.2126,.7152,.0722);
   float depth=dot(amber,lum);
   float clear=smoothstep(.31,.83,1.-daylight.r/max(.02,daylight.b));
   float sunFacing=.19+.81*pow(max(0.,dot(normalize(rd.xz+vec2(.000001)),normalize(sun.xz))),3.);
   vec3 day=exposeSky(daylight*vec3(.94,1.025,1.06),1.44);
   float cobalt=clear*(.201+.328*d)*(1.-.52*glare);
   day=mix(day,vec3(.095,.424,.827),cobalt);
   day*=1.+vec3(-.052,-.021,.047)*clear;
   float contrast=.8+.2*smoothstep(.12,1.56,dot(daylight,lum));
   day*=mix(contrast,1.,.21+clear*.79);
   day=mix(day,vec3(.752,.833,.888),.26*exp(-h*9.));
   day+=vec3(.065,.059,.053)*glare;
   // Radiance is compressed smoothly away from the sun so that the specular
   // disk follows the city's clock even when the cloud deck moves past it.
   float whites=smoothstep(1.14,4.,dot(daylight,lum));
   day+=vec3(.176,.161,.145)*whites*(.22+.78*sunFacing);
   vec3 gold=exposeSky(amber*vec3(1.15,1.09,.938),1.19);
   vec3 late=mix(gold*vec3(1.036,.93,.894),gold*vec3(.56,.765,1.),smoothstep(.0,.71,h));
   float edge=exp(-v*4.25)*sunFacing;
   late+=vec3(.46,.126,.029)*edge+vec3(.18,.052,.018)*glare;
   late+=vec3(.125,.062,.037)*smoothstep(1.45,4.1,depth)*sunFacing;
   vec3 early=exposeSky(after,.98)*mix(vec3(1.,.927,.879),vec3(.646,.85,1.08),d);
   early+=vec3(.28,.125,.042)*exp(-v*3.1)*(.52+glare);
   vec3 col=day*(1.-warm)+late*dusk+early*morning;
   float blueHour=smoothstep(-.21,.08,sun.y)*(1.-smoothstep(.04,.25,sun.y));
   col=mix(col,col*mix(vec3(.87,.82,.99),vec3(.37,.61,.95),smoothstep(.0,.49,h)),.69*blueHour);
   // The sunlit caps and blue undersides belong to the moving cumulus, even
   // when the clear sky has acquired a different sunset colour. Infer optical
   // thickness from red extinction relative to the local clear-sky blue.
   float vapour=daylight.r/max(.02,daylight.b)+.154*smoothstep(.04,.43,h);
   float cumulus=smoothstep(.57,.916,vapour)*smoothstep(.022,.157,h);
   float amberMist=smoothstep(.38,.97,amber.r/max(.02,amber.b)+.094*d);
   float thick=smoothstep(.72,3.72,dot(daylight,lum));
   float coral=smoothstep(-.123,.035,sun.y)*(.23+.77*sunFacing);
   vec3 lowEdge=vec3(.31,.366,.494)+vec3(.264,.114,.056)*coral;
   vec3 crest=mix(vec3(.855,.691,.719),vec3(1.14,.817,.58),coral);
   vec3 cumulusLight=mix(lowEdge,crest,sqrt(thick))+.038*day;
   float cover=warm*cumulus*(.63-.31*glare)*(.86*dusk+.66*morning);
   col=mix(col,cumulusLight,cover);
   vec3 nightBase=.64*exposeSky(amber,.024)+.36*exposeSky(after,.022);
   vec3 midnight=nightBase*vec3(.352,.565,.81);
   midnight+=vec3(.016,.044,.09)+vec3(.085,.118,.155)*exp(-h*3.8);
   midnight+=vec3(.037,.068,.089)*pow(moonlit,6.);
   midnight+=vec3(.178,.071,.039)*pow(.5+.5*cos(4.*a+1.2),4.)*exp(-5.*h);
   float fade=smoothstep(.04,.18,-sun.y);
   float extinction=fade*fade*(1.-smoothstep(.09,.75,rain));
   float skyCover=clamp(.135*(1.-clear)+.696*cumulus+.46*amberMist+.085*depth+.81*rain,0.,1.);
   midnight+=cumulus*(.16+.84*thick)*vec3(.051,.023,.038);
   float cloudLight=clamp(.13+.18*depth,0.,1.);
   vec3 cloud=vec3(skyCover,cloudLight,0.);
   if(extinction>.00001){
     float exitance=smoothstep(.023,.39,h)*(1.-skyCover)*(1.-.68*pow(moonlit,9.))*extinction;
     vec3 stars=starfield(rd,exitance);
     midnight=sqrt(midnight*midnight+.89*stars);
     // A short meteor passes occasionally, with its trail aligned to its path.
     float sweep=mod(uT,31.)-6.;
     float segment=floor(uT/31.);
     vec2 uv=vec2(a+2.52-1.71*segment,v-.56);
     uv.x=mod(uv.x+3.14159,TAU)-3.14159;
     uv=mat2(.89,.456,-.456,.89)*uv;
     float trail=.52*sweep-uv.x;
     midnight+=exitance*vec3(.6,.86,1.)*exp(-abs(uv.y)*576.-abs(trail)*12.)*smoothstep(-.008,0.,trail)
       *smoothstep(-.35,.02,sweep)*(1.-smoothstep(.36,.69,sweep));
   }
   col=mix(col,midnight,night);
   // Moist aerosols scatter the urban light back onto the lower cloud deck.
   vec3 lowSky=mix(vec3(.604,.679,.722),vec3(.097,.158,.225),night);
   vec3 storm=mix(lowSky*exposeSky(lowDeck,1.52),lowSky,.23);
   storm*=mix(vec3(.93,.939,.962),vec3(.614,.703,.82),smoothstep(.0,.65,h));
   storm+=vec3(.23,.092,.044)*warm*(1.-night)*exp(-5.*h)*sunFacing;
   col=mix(col,storm,rain*(.57+.25*skyCover));
   vec3 haze=mix(vec3(.73,.871,.958),vec3(.95,.613,.415),dusk+.45*morning);
   col=mix(col,mix(haze,vec3(.115,.218,.291),night),.54*exp(-h*23.));
   vec3 marine=horizonRadiance(rd,sun,dusk,morning,night,rain);
   float rimHeight=h*(19.-5.*rain);
   float band=exp(-rimHeight*rimHeight);
   col=mix(col,marine,band*(.93+.053*rain+.052*smoothstep(91.,800.,cameraPosition.y)*(1.-rain)));
   // Scatter sunlight on the edges of the rising cumulus. The shafts are
   // attached to the moving sun, independent of camera position or roll.
   #ifndef LANDSCAPE
   if(q<1.6){
     vec3 axis=normalize(cross(sun,vec3(0.,1.,0.)));
     vec2 uv=vec2(dot(rd,axis),dot(rd,cross(axis,sun)));
     float theta=atan(uv.y,uv.x);
     float beam=pow(.5+.5*cos(12.*theta),14.)+.42*pow(.5+.5*cos(theta*36.),7.);
     float flare=exp(-q*4.)*.18+exp(-q*14.)*.38+beam*.039*exp(-q*8.);
     float radius=.0079+.0041*warm;
     vec3 tint=mix(vec3(1.,1.,.92),vec3(1.,.72,.314),dusk+.43*morning);
     float vis=smoothstep(-.046,.014,sun.y)*(1.-.83*rain);
     // Model the eye adapting to the bright disc. This keeps its outline
     // legible against sunlit clouds without a darker yellow centre.
     float adapt=vis*warm*exp(-max(q-radius,0.)*10.);
     vec3 glow=tint*(flare*(1.-.22*cloud.r)+.18*cloudLight*exp(-q*5.));
     col+=vis*(glow+vec3(1.,.714,.414)*.32*exp(-q*12.));
     col=mix(col,min(col,vec3(1.,.814,.57)+beam*.065),.88*adapt);
     float disc=1.-smoothstep(radius-pixel,radius+pixel,q);
     col=mix(col,vec3(1.,1.,.985)-warm*vec3(0.,.008,.041),disc*vis);col+=disc*vis*vec3(2.55,1.96,1.71);
   }
   if(night>.001&&m<1.28){
     vec3 axis=normalize(cross(moon,vec3(0.,1.,0.)));
     const float diameter=.0183;
     vec2 pos=vec2(dot(rd,axis),dot(rd,cross(axis,moon)))/diameter;
     float a2=dot(pos,pos);
     float rim=sqrt(max(0.,1.-a2));
     vec2 lunarCoord=vec2(.5+atan(-pos.x,max(.0001,rim))/TAU,.5+asin(clamp(pos.y,-1.,1.))/3.141593);
     vec3 albedo=texture2D(luna,lunarCoord).rgb;
     float lit=smoothstep(-.03,.19,rim-.296*pos.x+.084*pos.y);
     vec3 stone=pow(albedo,vec3(2.04))*vec3(1.38,1.51,1.66)*(.88+.27*rim);
     stone=mix(vec3(.207,.305,.444),stone,lit);
     float vis=smoothstep(.34,.76,night)*smoothstep(-.065,.06,moon.y)*(1.-.86*rain)*(1.-.58*cumulus);
     col+=vis*vec3(.41,.69,1.)*(.128*exp(-m*7.)+.196*exp(-m*33.));
     col=mix(col,stone,vis*(1.-smoothstep(diameter-pixel,diameter+pixel,m)));
   }
   #else
    // Rayleigh-dominated skylight falls over the distant headlands.
    // Ambient mist is strongest in the straits. The last rays light the
    // shoulders of the ridges while the valleys disappear into the haze.
    vec3 ridgeNormal=normalize(islandN);
    float range=length(islandP-cameraPosition);
    float height=islandP.y;
    float inland=smoothstep(.0,95.,height);
    vec2 ridgeUV=islandP.xz+vec2(.21,-.34)*height;
    vec3 roche=texture(roughCountry,vec3(ridgeUV/493.,11.)).rgb-.5;
    vec3 moss=texture(roughCountry,vec3(mat2(.85,.526,-.526,.85)*ridgeUV/242.,17.)).rgb-.5;
    float fine=roche.g+.72*moss.r;
    ridgeNormal=normalize(ridgeNormal+vec3(.98*roche.r+.25*moss.g,.03,.85*moss.b));
    float light=max(0.,dot(sun,ridgeNormal));
    float slope=clamp(ridgeNormal.y+fine*.4,.0,1.);
    vec3 woods=mix(vec3(.157,.199,.235),vec3(.093,.234,.188),smoothstep(.48,.893,slope));
    vec3 sunlit=mix(vec3(.167,.184,.127),vec3(.437,.203,.108),warm);
    vec3 terrain=woods+sunlit*(light*.72+.19*fine)*(1.-.76*rain);
    terrain*=max(.1,1.+fine*.86);
    // Dark wet rock and narrow pockets of beach where the bank flattens.
    // Breakers cover only a fraction of a pixel at the farther headlands.
    float strand=clamp(.63*smoothstep(.54,.95,slope)+.37+2.7*moss.g-1.25*roche.r,.0,1.);
    float beach=1.-smoothstep(1.,5.+7.*strand,height+9.*moss.x);
    vec3 shingle=mix(vec3(.18,.221,.21),vec3(.473,.432,.309),strand);
    shingle*=mix(.51,1.02,smoothstep(.77,3.,height))*(1.+fine*.95)*(.62+.53*light);
    terrain=mix(terrain,shingle,beach);
    float swash=.5+.5*sin(dot(ridgeUV,vec2(.072,.105))+16.*moss.g-1.12*uT);
    float foamDepth=mix(.63,1.66,strand)*(.86+.52*rain+.58*swash);
    float feather=clamp(.63*fwidth(islandP.y),.49,14.);
    float foam=(1.-smoothstep(foamDepth-feather,foamDepth+feather,height))*min(1.,foamDepth*1.55/feather);
    terrain=mix(terrain,vec3(.615,.712,.773),foam*(.34+.32*swash+.19*strand)*(1.-.34*rain));
    float humidity=(1.-.22*inland)*(.000173+.00031*rain);
    float transmission=exp(-humidity*range);
    float steep=smoothstep(.036,.40,-rd.y)*smoothstep(105.,1010.,cameraPosition.y);
    vec3 seaTone=mix(vec3(.083,.262,.369),vec3(.046,.116,.202),night);
    vec3 veil=mix(marine,seaTone,steep*.895);
    vec3 scattering=veil*mix(vec3(.714,.845,.915),vec3(.928,.97,.996),glare);
    scattering=mix(scattering,veil,.32+.35*rain);
    scattering*=1.-.23*night*(1.-glare);
    terrain=mix(terrain,vec3(.034,.058,.104)+vec3(.041,.061,.091)*moonlit*(.42+.55*inland),night);
    float distanceHaze=smoothstep(3440.,13200.,range)*.806+rain*.25;
    float floe=(.105-.069*steep)*(1.-smoothstep(5.,51.,height));
    vec3 relief=mix(scattering,terrain,transmission);
    col=mix(relief,veil,clamp(distanceHaze+floe,.01,.936));
   #endif



   gl_FragColor=vec4(pow(max(col,vec3(0.)),vec3(2.2)),1.);
   #include <colorspace_fragment>
  }`}))
 sky.frustumCulled=false;sky.renderOrder=9990;scene.add(sky)
 if(typeof tidalRelief!=='undefined')makeHeadlands(T,scene,sky.material,tidalRelief)
 const hemi=new T.HemisphereLight(0xe7f7ff,0x9cb4e0,1.95),light=new T.DirectionalLight(0xfff1d1,2.1)
 scene.add(hemi,light,light.target)
 light.castShadow=true
 light.shadow.mapSize.set(1536,1536)
 Object.assign(light.shadow.camera,{left:-51,right:51,top:50,bottom:-50,near:3,far:190})
 light.shadow.camera.updateProjectionMatrix()
 light.shadow.bias=-.00020
 light.shadow.normalBias=.032
 scene.fog=new T.FogExp2(0xb5e9ff,.00108)
 // Daylight and moonlight share one local horizon and one weather clock.
 const rgb=values=>values.map(n=>new T.Color(n))
 const day=rgb([0xd8ecff,0x888e9a,0xfff3df,0xaabdd0])
 const sunrise=rgb([0xc6dbfb,0x7e878f,0xffbf78,0xe3caba])
 const sunset=rgb([0xadbfd8,0x856d76,0xffa35e,0xd8a792])
 const midnight=rgb([0x7ca6c8,0x3e4658,0xa7c9f7,0x152a44])
 const dest=[hemi.color,hemi.groundColor,light.color,scene.fog.color]
 const targetDir=new T.Vector3()
 const look=new T.Vector3(),sideAxis=new T.Vector3(),upAxis=new T.Vector3()
 const smooth=(a,b,t)=>{let u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)}
 const hour24=h=>((h%24)+24)%24
 const night=h=>smooth(6.07,7.62,Math.abs(hour24(h)-12))
 const warmth=h=>smooth(2.2,5.25,Math.abs(hour24(h)-12))
 function orbit(h,moon,out){
   const u=(h-(moon?0:12))*Math.PI/12
   const latitude=moon?.605:.787,season=moon?-.018:.144
   const az=moon?-1.752:.774
   const e=Math.sin(u),n=Math.cos(u)*Math.cos(latitude)
   return out.set(n*Math.sin(az)-e*Math.cos(az),Math.cos(u)*Math.sin(latitude)+season,
     n*Math.cos(az)+e*Math.sin(az)).normalize()
 }
 function direction(h,out=new T.Vector3()){
   const st=smooth(6.69,7.02,Math.abs(hour24(h)-12))
   const p=orbit(h,false,out).lerp(orbit(h,true,targetDir),st)
   p.y=Math.max(.054,p.y)
   return p.normalize()
 }
 const cycle=scene.userData.skyCycle={light:new T.Vector3(),sun:uniforms.sun.value,moon:uniforms.moon.value,night:0,warmth:0,morning:0}
 function update(t,k,s,hour,cam){
   const h=hour24(Number.isFinite(hour)?hour:12+5.75*k),n=night(h),w=warmth(h)
   uniforms.uT.value=t;uniforms.night.value=n;uniforms.sidereal.value=TAU*h/24
   uniforms.dusk.value=h>12?w:0;uniforms.morning.value=h<12?w:0
   cycle.night=n;cycle.warmth=w;cycle.morning=uniforms.morning.value*(1-n)
   orbit(h,false,uniforms.sun.value);orbit(h,true,uniforms.moon.value)
   direction(h,cycle.light)
   light.position.copy(cycle.light)
   light.target.position.copy(at(s-24,0,4))
   // The near shadow frustum follows the subject on foot and aboard a vehicle.
   // Snap in light space so the road texture does not swim on slow dolly shots.
   if(cam?.isCamera){
     const focus=light.target.position
     if(cam.position.distanceToSquared(focus)>45*45){
       cam.getWorldDirection(look)
       focus.copy(cam.position).addScaledVector(look,Math.min(66,17+Math.max(0,cam.position.y-13)*.83))
     }
     sideAxis.set(cycle.light.z,0,-cycle.light.x).normalize()
     upAxis.crossVectors(cycle.light,sideAxis)
     const snap=(axis,pitch)=>{const u=axis.dot(focus);focus.addScaledVector(axis,Math.round(u/pitch)*pitch-u)}
     snap(sideAxis,102/1536);snap(upAxis,100/1536)
   }
   light.position.multiplyScalar(90).add(light.target.position)
   for(let i=0;i<dest.length;i++)dest[i].lerpColors(day[i],(h>12?sunset:sunrise)[i],w).lerp(midnight[i],n)
   const rain=uniforms.rain.value
   hemi.intensity=mix(1.061+.058*w,.474,n)*(1+.41*rain)
   light.intensity=mix(3.464+.047*Math.sin(t*.12)-.218*w,.528,n)*(1-.68*Math.sin(Math.PI*n)**4)*(1-.82*rain)
 }
 update.direction=direction;update.night=night;update.warmth=warmth
 return update
}
// Group identical pieces of track by section for frustum and distance culling.
function railway(scene){
 const T=THREE,a=new T.Object3D(),v=new T.Vector3(),up=new T.Vector3(0,1,0)
 const mat=new T.MeshLambertMaterial({flatShading:true}),cube=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,12)
 mat.userData.coast='rail'
 // Project each cable onto a camera-facing ribbon with subpixel coverage.
 // The bounding solid and contact positions are shared with rail clearance
 // checks. A wire thinner than one sensor pixel should fade, not break up.
 const strand=cube.clone(),viewport=new T.Vector4()
 strand.setDrawRange(24,6)
 const conductor=new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
   uniforms:{resolution:{value:new T.Vector2(1440,810)},haze:{value:new T.Color()},density:{value:0},strength:{value:1}},
   vertexShader:`
     uniform vec2 resolution;
     varying vec3 band;
     varying vec3 copper;
     void main(){
       mat4 m=modelViewMatrix*instanceMatrix;
       vec3 axis=m[1].xyz;
       vec3 p=m[3].xyz+axis*position.y;
       vec4 clip=projectionMatrix*vec4(p,1.);
       vec2 dir=-p.z*axis.xy+p.xy*axis.z;
       vec2 n=vec2(-dir.y,dir.x)/max(.00001,length(dir));
       float rx=.25*resolution.y*projectionMatrix[1][1]*length(m[0].xyz)/max(.07,-p.z);
       float edge=position.x*2.*(rx+.95);
       clip.xy+=2.*n*edge*max(.00001,clip.w)/resolution;
       band=vec3(edge,rx,1.)*max(.001,clip.w);
       copper=instanceColor;
       gl_Position=clip;
     }`,
   fragmentShader:`
     uniform vec3 haze;
     uniform float density,strength;
     varying vec3 band;
     varying vec3 copper;
     void main(){
       vec2 span=band.xy/max(.0001,band.z);
       float side=abs(span.x);
       float alpha=clamp(span.y+.5-side,.0,1.)-clamp(.5-span.y-side,.0,1.);
       float fog=1.-exp(-density*density*band.z*band.z);
       gl_FragColor=vec4(mix(copper*strength,haze,fog),alpha*.976);
       #include <colorspace_fragment>
     }`
 })
 const pieces=new Map()
 function place(g,x,y,z,w,h,d,tint,tilt=0){
  a.position.set(x,y,z);a.scale.set(w,h,d);a.rotation.set(0,0,tilt);a.updateMatrix()
  if(!pieces.has(g))pieces.set(g,[])
  pieces.get(g).push([a.matrix.clone(),tint])
 }
 function box(...params){place(cube,...params)}
 function post(...params){place(round,...params)}
 function beam(p,q,r,c){
  let m=p.clone().lerp(q,.5)
  a.position.copy(m);a.scale.set(r,q.distanceTo(p),r)
  a.quaternion.setFromUnitVectors(up,v.subVectors(q,p).normalize());a.updateMatrix()
  if(!pieces.has(strand))pieces.set(strand,[])
  pieces.get(strand).push([a.matrix.clone(),c])
 }
 function flush(){
  const group=new T.Group()
  for(const [g,list] of pieces){
   const mesh=new T.InstancedMesh(g,g===strand?conductor:mat,list.length)
   mesh.castShadow=true;mesh.receiveShadow=true
   if(g===strand){
    mesh.castShadow=mesh.receiveShadow=false
    mesh.name='环线 · 架空接触网'
    mesh.layers.set(1)
    mesh.onBeforeRender=r=>{
      r.getCurrentViewport(viewport)
      const u=conductor.uniforms
      u.resolution.value.set(viewport.z,viewport.w)
      u.haze.value.copy(scene.fog.color);u.density.value=scene.fog.density
      u.strength.value=1.13-.79*(scene.userData.skyCycle?.night||0)
    }
   }
   list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))})
   group.add(mesh)
  }
  pieces.clear()
  return group
 }
 let off=0
 function line(s,x,y,dy,w,d,c,tilt=0){
  let mid=at(s,x,y)
  a.position.copy(mid);a.scale.set(w,dy,d)
  a.rotation.set(0,s/R,tilt,'YXZ');a.updateMatrix()
  if(!pieces.has(cube))pieces.set(cube,[])
  pieces.get(cube).push([a.matrix.clone(),c])
 }
 // Give the two platform-side masts beside boarding thresholds extra clearance.
 // Use one chainage per mast both for the supports and for both adjacent spans.
 function mast(i){return i*step-((i===21||i===291)?1.65:0)}
 function split(i){
  const s=step*i
  a.position.copy(at(s,0,1));a.rotation.set(0,s/R,0);a.scale.set(2.5,3.25,1.90);a.updateMatrix()
  if(!pieces.has(round))pieces.set(round,[])
  pieces.get(round).push([a.matrix.clone(),0xb3b7b2])
  for(let [w,y,h,c] of [[2.66,.12,.41,0x576f78],[2.58,.40,.17,0x95a4a4],[2.65,1.88,.16,0x828d90],[3.34,2.07,.30,0xc5c6ba],[3.53,2.25,.10,0x627383]])line(s,0,y,h,w,2.08,c)
  for(let j=0;j<3;j++){
    let z=s+(j+.5)*step/3
    line(z,0,2.52,.47,3.66,step/3+.025,0xb3bdbe)
    line(z,0,2.77,.18,3.5,step/3+.022,0x646371)
    for(let l of [-1,1]){
     line(z,1.76*l,2.73,.21,.21,step/3+.025,0xe3dfca)
     line(z,1.83*l,2.46,.052,.045,step/3+.026,0x617786)
     line(z,1.65*l,2.23,.13,.19,step/3+.026,0x476173)
     line(z,.755*l,3.027,.031,.176,step/3+.027,0x473633)
     line(z,.755*l,3.098,.136,.062,step/3+.026,0x503936)
     line(z,.755*l,3.185,.044,.124,step/3+.027,0xb5bec0)
    }
  }
  if(i%3===0){
   const p=mast(i),span=mast(i+3)-p
   const m=new T.Matrix4().makeRotationY(p/R).setPosition(at(p))
   function on(x,y,z,w,h,d,c,theta=0){
    box(x,y,z,w,h,d,c,theta);pieces.get(cube).at(-1)[0].premultiply(m)
   }
   function pin(x,y,w,h,tint,theta=0){
    post(x,y,0,w,h,w,tint,theta)
    pieces.get(round).at(-1)[0].premultiply(m)
   }
   function tie(x0,y0,x1,y1,w,d,tint){
    const dx=x1-x0,dy=y1-y0
    on((x0+x1)*.5,(y0+y1)*.5,0,Math.hypot(dx,dy),w,d,tint,Math.atan2(dy,dx))
   }
   const x=-2.12
   on(x+.49,2.52,0,1.66,.29,1.12,0x959da0)
   on(x,2.96,0,.54,.84,.62,0xaaadaa)
   on(x,6.58,0,.19,7.08,.20,0x686b70)
   on(x,10.13,0,.225,.07,.225,0xebdbb6)
   on(x,4.16,0,.208,.77,.22,0x313949)
   for(let q=0;q<3;q++)on(x,3.94+q*.21,0,.217,.09,.231,0xffbd4e)
   on(x,5.1,0,.32,.47,.25,0xf9efda)
   on(x+.10,5.1,0,.16,.22,.274,0x283846)
   on(-.95,8.88,0,2.85,.08,.083,0x58606a)
   // The diagonal lands on the inboard half of the crosspiece, outside
   // the swept tips of both roof collectors, including carriage sway.
   tie(x,7.73,-1.196,8.88,.078,.077,0x737583)
   tie(x,9.883,-.068,8.88,.05,.05,0x4e5760)
   // Both ends of each bracket now share the physical cable coordinates.
   // The lower face of the registration clip stays above the sliding strip.
   tie(-.273,8.88,0,8.487,.053,.054,0x445261)
   on(-.273,8.88,0,.109,.126,.129,0x384554)
   on(0,8.48,0,.119,.061,.154,0x4f4850)
   on(0,8.484,0,.132,.022,.086,0xbd9258)
   for(let dx=0;dx<4;dx++){
    pin(-1.87+dx*.082,8.88,.216,.044,0xafdece,Math.PI/2)
    pin(0,9.034+dx*.068,.165,.043,0xb6cfe0)
   }
   pin(0,9.115,.056,.47,0x495465)
   pin(0,9.342,.119,.096,0x3c454f)
   on(-2.32,9.64,0,.78,.06,.06,0x525062)
   pin(-2.63,9.697,.109,.123,0x4b5d6e)
   pin(-2.63,9.693,.149,.039,0xb6cfe0)
   for(let j=0;j<6;j++){
    let wire=(f)=>at(p+span*f,0,9.35-.45*Math.sin(Math.PI*f))
    let f=j/6,l=(j+1)/6
    beam(at(p+span*f,0,8.45),at(p+span*l,0,8.45),.025,0x413946)
    beam(wire(f),wire(l),.023,0x46404b)
    if(j)beam(wire(f),at(p+span*f,0,8.45),.012,0x46404b)
    beam(at(p+span*f,-2.63,9.72-.81*Math.sin(f*Math.PI)),at(p+span*l,-2.63,9.72-.81*Math.sin(l*Math.PI)),.023,0x404358)
   }
  }
 }
 const sections=[]
 for(let i=0;i<360;i+=12){
  for(let j=i;j<i+12;j++)split(j)
  let basic=flush()
  for(let j=i;j<i+12;j++)for(let k=0;k<22;k++){
   let s=step*(j+k/22)
   line(s,0,2.92,.13,2.41,.244,k%3?0x806e61:0x736257)
   for(let f of [-1,1])line(s,.757*f,2.993,.054,.356,.178,0x433d40)
  }
  let close=flush(),center=at((i+6)*step)
  sections.push({basic,close,center});scene.add(basic,close)
 }
 const fittings=typeof railFinishings==='function'?railFinishings(T,scene,mat):null
 const guide=new T.Mesh(new T.RingGeometry(R-3.8,R+3.8,640),new T.MeshBasicMaterial({color:0xffdc85,side:T.DoubleSide,transparent:true,opacity:.92,fog:false}))
 guide.position.set(-R,4.2,0);guide.rotation.x=-Math.PI/2;scene.add(guide)
 return function(cam){
  if(fittings)fittings(cam)
  guide.visible=cam.position.y>735;guide.material.opacity=.89*clamp((cam.position.y-735)/600,0,1)
  for(let part of sections){
   let d=part.center.distanceTo(cam.position)
   part.close.visible=d<223;part.basic.visible=cam.position.y<1480&&(cam.position.y>280||d<1440+clamp(cam.position.y-80,0,230)*4.8)
  }
 }
}
