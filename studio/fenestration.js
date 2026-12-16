// The exterior panes, the anodized rainscreen, and the space BEHIND the
// glazing are three independent layers. All distances are in scene metres.
// This shader is shared by the inner and outer city and the reflection pass.
function quayGlazing(){
 const env=`
 // Eight strips of cylindrical HDR-compensated city probes. Sky pixels were
 // rendered as transparent to leave the current weather free to move.
 vec3 districtReflection(vec3 p,vec3 ray,float rough){
  ray*=inversesqrt(max(.00000001,dot(ray,ray)));
  vec2 rel=p.xz+vec2(870.,0.);
  float radius=max(length(rel),.01);
  vec2 radial=rel/radius;
  float bearing=dot(ray.xz,radial);
  float across=dot(ray.xz,vec2(-radial.y,radial.x));
  float azimuth=atan(bearing,abs(across)<.000001?.000001:across)*.15915494;
  float altitude=atan(ray.y,max(.0001,length(ray.xz)));
  // Distant quay when looking across the bay. Bend nearer, street-facing
  // rays at one city-block depth, preserving a level horizon high up.
  // Near the response piers and aquatic centres, the occluders and their
  // reflections come from captures of those venues in their local axes.
  float offshore=smoothstep(1480.,1720.,radius);
  float poolDistance=min(distance(rel,vec2(-130.068,508.117)),distance(rel,vec2(-914.522,-605.853)));
  float aquatics=1.-smoothstep(42.,87.,poolDistance);
  float local=max(offshore,aquatics);
  float stationHeight=atan(ray.y+.022*(p.y-20.21)*length(ray.xz),max(.0001,length(ray.xz)));
  float poolHeight=atan(ray.y+.02*(p.y-11.23)*length(ray.xz),max(.0001,length(ray.xz)));
  float exposure=smoothstep(.02,.49,bearing*(radius<870.?1.:-1.));
  float coast=max(.15,smoothstep(488.,650.,radius)*(1.-smoothstep(960.,1150.,radius)));
  float bay=max(coast*(.13+exposure*.87),smoothstep(46.,137.,p.y)*.91);
  vec2 openUV=vec2(azimuth+.0032,altitude+.471239+.00265*(p.y-30.));
  vec2 townUV=vec2(azimuth-.012,atan(ray.y+.018*(p.y-21.)*length(ray.xz),max(.0001,length(ray.xz)))+.471239);
  openUV.y*=.686187;townUV.y*=.686187;
  float pole=1.-smoothstep(.97,1.,abs(ray.y));
  float localY=(mix(stationHeight,poolHeight,aquatics)+.471239)*.686187;
  vec2 dx=dFdx(openUV),dy=dFdy(openUV);
  dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
  dx.y*=.125;dy.y*=.125;
  // Filter physical glass roughness in addition to the camera footprint.
  dx=dx*rough+vec2(sign(dx.x+.00000001)*rough*.00024,0.);
  dy=dy*rough+vec2(0.,sign(dy.y+.00000001)*rough*.00017);
  vec2 farUV=vec2(openUV.x,.875+clamp(openUV.y,.018,.982)*.125);
  vec2 nearUV=vec2(townUV.x,.625+clamp(townUV.y,.018,.982)*.125);
  vec2 venueUV=vec2(azimuth,(aquatics>0.?.125:.375)+clamp(localY,.018,.982)*.125);
  float night=uDistrictNight;
  float evening=clamp(uDistrictTwilight-night,0.,1.);
  vec4 skyline=vec4(0.);
  if(local<1.){
   vec4 a=textureGrad(uDistrictStrip,farUV,dx,dy);
   vec4 b=textureGrad(uDistrictStrip,nearUV,dx,dy);
   skyline=mix(b,a,bay);
   if(uDistrictTwilight>.015){
    vec4 c=textureGrad(uDistrictStrip,farUV-vec2(0.,.125),dx,dy);
    vec4 d=textureGrad(uDistrictStrip,nearUV-vec2(0.,.125),dx,dy);
    skyline=mix(skyline,mix(d,c,bay),night+evening*.39);
   }
  }
  if(local>0.){
    vec4 capture=textureGrad(uDistrictStrip,venueUV,dx,dy);
    if(uDistrictTwilight>.015){
      vec4 dusk=textureGrad(uDistrictStrip,venueUV-vec2(0.,.125),dx,dy);
      capture=mix(capture,dusk,night+evening*.39);
    }
    skyline=mix(skyline,capture,local);
  }
  float cut=mix(mix(townUV.y,openUV.y,bay),localY,local);
  // Outside the vertical sweep, turn toward the reflected ground and
  // weather. Clamping here would stretch the last row across the glass.
  float envAlpha=skyline.a*pole*smoothstep(-.018,.075,cut)*(1.-smoothstep(.875,1.,cut));
  envAlpha*=1.-.64*smoothstep(.074,.436,altitude)*smoothstep(19.,64.,p.y);
  vec3 city=skyline.rgb*skyline.rgb*(1.56-.56*night);
  city*=mix(vec3(1.11,1.15,1.23),vec3(1.23,.74,.64),evening);
  vec3 sunlit=mix(vec3(.85,.93,1.),vec3(1.1,.48,.22),evening);
  float up=smoothstep(-.025,.6,ray.y);
  vec3 horizon=mix(sunlit,mix(vec3(.066,.235,.54),vec3(.16,.076,.177),evening),up);
  horizon=mix(horizon,mix(vec3(.021,.047,.124),vec3(.004,.009,.032),up),night);
  if(rough<2.1&&ray.y>-.07){
   vec2 uvSky=vec2((atan(ray.x,abs(ray.z)<.000001?.000001:-ray.z)+.0027*uDistrictTime)*.15915494,clamp(altitude*.63662,.005,.995));
   vec3 c=textureGrad(uDistrictSkyA,uvSky+vec2(uDistrictSkyBlend.x,0.),dx*vec2(-1.,3.72),dy*vec2(-1.,3.72)).rgb;
   vec3 d=textureGrad(uDistrictSkyB,uvSky+vec2(uDistrictSkyBlend.y,0.),dx*vec2(-1.,3.72),dy*vec2(-1.,3.72)).rgb;
   vec3 light=max(vec3(0.),exp2((mix(c,d,uDistrictSkyBlend.z)-.56)/.112)-.03125);
   horizon=mix(horizon,light/(.51+light*.55)*mix(vec3(.83,1.04,1.22),vec3(.027,.061,.143),night),.79);
  }
  vec3 lower=mix(vec3(.054,.073,.091),vec3(.015,.163,.244),bay);
  lower=mix(lower,vec3(.099,.133,.166),offshore);
  lower=mix(lower,vec3(.06,.209,.241),aquatics);
  lower*=1.-night*.88;
  horizon=mix(lower,horizon,smoothstep(-.09,.003,ray.y));
  float reflection=clamp(dot(uDistrictSun,ray),0.,1.);
  horizon+=sunlit*(pow(reflection,116.)*.81+pow(reflection,1570.)*3.2)*(1.-night)*(1.-smoothstep(.38,.962,uDistrictWet));
  return mix(horizon,city,envAlpha);
 }
 `
 const windowShader=`
 // Hash a stable floor, room or individual insulated glazing unit. Widths
 // are integrated analytically so seals and mullions survive subpixel scale.
 vec3 quayRand(vec2 seed){
  vec3 a=fract(vec3(seed.xyx)*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yxz+33.33);
  return fract((a.xxy+a.yzz)*a.zyx);
 }
 float quayLine(float d,float h,float w){
  float r=max(.0003,w*.54);
  return clamp((min(h,d+r)-max(-h,d-r))/(r+r),0.,1.);
 }
 uniform highp sampler2D uBuildingSet;
 // Resolve the nearest façade at the ray's world-space position. Glass
 // over a seafront can see the far shoreline instead: a miss changes
 // nothing. Quantised half extents use 7 bits each, the row uses 10.
 vec3 quayNeighbours(vec3 p,vec3 ray,int site,vec3 env,float distanceToEye){
  float nearest=143.;
  int neighbour=0;
  vec2 center=vec2(0.),face=vec2(1.,0.);
  float roof=0.,edgeDistance=0.;
  for(int j=0;j<8;j++){
   vec4 box=texelFetch(uBuildingSet,ivec2(j,site),0);
   if(box.w<1.)continue;
   vec2 delta=box.xy-p.xz;
   if(dot(delta,ray.xz)<-.1)continue;
   int code=int(box.w);
   vec2 dims=vec2(float((code>>7)&127),float(code&127))/6.;
   vec2 along=box.xy+vec2(870.,0.);
   along*=inversesqrt(max(.0001,dot(along,along)));
   vec2 across=vec2(-along.y,along.x);
   vec2 target=vec2(dot(delta,along),dot(delta,across));
   vec2 travel=vec2(dot(ray.xz,along),dot(ray.xz,across));
   vec2 side=mix(vec2(-1.),vec2(1.),step(vec2(0.),travel));
   vec2 inv=side/max(vec2(.00005),abs(travel));
   vec2 inbound=(target-side*dims)*inv;
   vec2 outbound=(target+side*dims)*inv;
   float lo=max(inbound.x,inbound.y);
   float hi=min(outbound.x,outbound.y);
   float elevation=p.y+lo*ray.y;
   if(lo<.3||hi<lo||lo>nearest||elevation<6.12||elevation>box.z)continue;
   nearest=lo;
   neighbour=code>>14;
   center=box.xy;
   face=inbound.x>inbound.y?-along*side.x:-across*side.y;
   roof=box.z;
   edgeDistance=min(hi-lo,min(elevation-6.12,roof-elevation));
  }
  if(neighbour==0)return env;
  vec3 hit=p+nearest*ray;
  vec4 style=texelFetch(uBuildingSet,ivec2(12,neighbour),0);
  vec2 st=vec2(dot(hit.xz-center,vec2(-face.y,face.x))*.49261,(hit.y-style.w)*.295);
  vec3 key=quayRand(vec2(floor(st.x*.5),floor(st.y))+float(neighbour)*.02);
  vec2 edge=.5-abs(fract(st)-.5);
  float footprint=min(1.,.0036*(nearest+distanceToEye));
  float day=1.-uDistrictNight;
  vec3 finish=mix(vec3(.22,.37,.49),vec3(.98,.83,.71),style.r*.75);
  finish*=mix(.024,.115+.193*max(0.,dot(face,uDistrictSun.xz)),day);
  vec3 windows=style.rgb*mix(vec3(.038,.046,.058),vec3(.004,.008,.017),uDistrictNight);
  windows*=.7+.68*key.x;
  float lamp=smoothstep(.56,.66,key.z)*smoothstep(.14,.95,uDistrictTwilight);
  windows+=lamp*mix(vec3(.14,.26,.34),vec3(.51,.235,.081),key.x);
  float floorBand=quayLine(edge.y,.088,footprint*.55);
  float verticalBar=quayLine(edge.x,.026,footprint);
  vec3 result=mix(windows,finish,max(floorBand,verticalBar));
  float cornice=1.-smoothstep(.4,.86,abs(roof-hit.y-1.26));
  result=mix(result,mix(vec3(.18,.3,.38),vec3(.24,.9,1.),uDistrictTwilight),cornice);
  for(int i=0;i<2;i++){
   vec4 plate=texelFetch(uBuildingSet,ivec2(8+2*i,neighbour),0);
   vec4 layoutWall=texelFetch(uBuildingSet,ivec2(9+2*i,neighbour),0);
   if(layoutWall.z<.01)continue;
   float facing=dot(ray.xz,layoutWall.xy);
   if(facing>-.04)continue;
   float k=dot(plate.xy-p.xz,layoutWall.xy)/facing;
   if(k<.1||abs(k-nearest)>15.)continue;
   vec3 local=p+ray*k;
   vec2 imageAt=vec2(.5-dot(local.xz-plate.xy,vec2(-layoutWall.y,layoutWall.x))/layoutWall.z,
                      1.-(local.y-plate.z)/layoutWall.w);
   if(max(abs(imageAt.x-.5),abs(imageAt.y-.5))>.5)continue;
   float id=plate.w;
   vec2 pos,size;
   if(id<7.5){
     pos=vec2(id*256.,0.);size=vec2(256.,640.);
   }else if(id<23.5){
     pos=vec2(128.*(id-8.),640.);size=vec2(128.,896.);
   }else{
     pos=vec2(512.*mod(id,4.),1536.+128.*floor((id-24.)*.25));size=vec2(512.,128.);
   }
   vec2 ad=(pos+4.+imageAt*(size-8.))/2048.;
   vec3 signColor=textureLod(uDistrictAd,vec2(ad.x,1.-ad.y),1.45+2.7*footprint).rgb;
   result=mix(result,signColor*mix(.54,1.34,uDistrictTwilight),.97);
  }
  float range=(1.-smoothstep(64.,130.,nearest))*(1.-smoothstep(214.,390.,distanceToEye));
  float aa=smoothstep(.0,max(.4,footprint*1.17),edgeDistance);
  return mix(env,result,range*aa*.91);
 }
 vec3 quaySuite(vec3 eyeLocal,vec2 uv,float span,vec3 seed,float kind,float coarse){
  // The plate is a finite box, viewed through a clear front aperture.
  // Perspective changes the visibility of the ceiling and side walls.
  vec2 q=vec2(uv.x/span,uv.y);
  vec2 q0=(fract(q)-vec2(.5,.51))*vec2(2.,2.34);
  vec2 slope=-eyeLocal.xy/max(.034,eyeLocal.z)*vec2(3.63/span,2.71);
  vec2 boundary=(1.-sign(slope)*q0)/max(abs(slope),vec2(.0001));
  float depth=clamp(min(boundary.x,boundary.y),0.,1.);
  vec2 path=.5+.5*(q0+depth*slope)/(1.+depth);
  float roomID=mod(7.*floor(q.x)+5.*floor(q.y)+floor(seed.y*3.),18.)+18.*kind;
  vec2 cell=vec2(mod(roomID,6.),5.-floor(roomID/6.));
  if(seed.x>.5)path.x=1.-path.x;
  vec2 probe=(cell+(.013021+.973958*clamp(path,0.,1.)))/6.;
  vec4 value=textureGrad(uDistrictRooms,probe,.092*dFdx(q),.092*dFdy(q));
  vec3 room=value.rgb*value.rgb;
  room=room/max(vec3(.1),1.-.87*room);
  // The HDR photographs distinguish exterior daylight from indoor lamps.
  // Darken only openings in the back walls at night, keeping luminaires
  // and furniture lit in the warm occupied apartments.
  float night=smoothstep(.24,.94,uDistrictTwilight);
  float exterior=smoothstep(.31,.83,1.-value.a)*night;
  room*=mix(vec3(1.),vec3(.001,.003,.006),exterior);
  room+=exterior*vec3(.001,.006,.021);
  // A pair of recessed linear lights is only visible when the traced ray
  // actually meets a commercial suite's ceiling, never on a vertical wall.
  vec2 hit=q0+depth*slope;
  float ceiling=smoothstep(.97,.999,hit.y);
  float fixture=1.-smoothstep(.015,.039,abs(abs(hit.x)-.436));
  fixture*=smoothstep(.14,.159,depth)*(1.-smoothstep(.84,.867,depth));
  room+=vec3(.72,.84,1.17)*fixture*ceiling*(1.-kind)*(.12+night);
  float rim=1.-smoothstep(.66,.998,max(abs(q0.x),abs(q0.y)));
  room*=.56+.44*rim;
  // Retractable translucent blinds close to the glass, with an independent
  // parallax plane slightly behind the mullion.
  vec2 screen=q0+slope*.047;
  float shade=step(.48,seed.z)*smoothstep(1.-3.78*(seed.z-.48),1.03-3.78*(seed.z-.48),screen.y);
  float fins=cos(screen.y*89.)*(1.-smoothstep(.007,.042,fwidth(q.y)));
  room=mix(room,vec3(.53,.5,.45)*(.84+.19*fins)+room*.12,shade);
  float privacy=kind*smoothstep(.47+seed.x*.41,.58+seed.x*.41,abs(screen.x));
  float linen=.67+.35*cos(screen.x*42.)*(1.-smoothstep(.014,.067,fwidth(q.x)));
  room=mix(room,vec3(.59,.54,.49)*linen+room*.19,privacy*.75);
  return mix(room,vec3(.30,.288,.255),coarse);
 }
 void districtGlass(vec3 p,vec3 n,vec3 eye,vec2 uv,float style,inout vec3 albedo,inout vec3 emission){
  vec3 wn=districtWorld(n);
  if(abs(wn.y)>.79){
   albedo*=.19;
   return;
  }
  vec3 worldView=districtWorld(eye);
  vec3 tangent=normalize(vec3(-wn.z,0.,wn.x));
  vec3 vertical=cross(tangent,wn);
  vec2 gx=dFdx(uv),gy=dFdy(uv);
  vec3 edgeU=dFdx(p)*gy.y-dFdy(p)*gx.y;
  float parity=sign(dot(edgeU,tangent)*(gx.x*gy.y-gy.x*gx.y));
  float facing=clamp(dot(wn,worldView),0.,1.);
  vec3 viewLocal=vec3(dot(tangent,worldView)*parity,dot(vertical,worldView),facing);
  vec2 width=max(abs(gx)+abs(gy),vec2(.00001));
  float coarse=smoothstep(.32,1.13,max(width.x,width.y));
  float middle=1.-smoothstep(.14,.61,max(width.x,width.y));
  vec2 pane=fract(uv),edge=min(pane,1.-pane);
  float housing=step(4.5,style);
  float capped=step(3.5,style)-housing;
  float flush=step(2.5,style)-step(3.5,style);
  // Packed whole-pane offsets identify one building through all setback
  // tiers. A house style remains continuous on adjacent exterior faces.
  vec2 building=floor(uv/vec2(48.,128.));
  vec3 spec=quayRand(building+vec2(13.,7.));
  float span=2.+flush;
  vec3 suite=quayRand(floor(uv/vec2(span,1.))+vec2(style*9.,4.));
  vec3 unit=quayRand(floor(uv)+vec2(style*13.,12.));
  vec3 floorKey=quayRand(vec2(floor(uv.y)+19.,style*23.+building.x));
  vec3 weather=texture2D(uDistrictSteel,vec2(dot(p.xz,tangent.xz)*.089,p.y*.052)).rgb;
  vec2 glassBow=(pane-.5)*(unit.z*.024-.008)+(unit.xy-.5)*.0076;
  glassBow+=.0032*(weather.gb-.5);
  vec3 bounce=normalize(wn+(tangent*glassBow.x*parity+vertical*glassBow.y)*middle);
  vec3 ray=reflect(-worldView,bounce);
  vec3 environment=districtReflection(p,ray,1.06);
  float distanceToEye=length(eye);
  int site=int(building.x)+32*int(building.y);
  if(site>0&&site<1024&&distanceToEye<390.)
    environment=quayNeighbours(p,ray,site,environment,distanceToEye);
  // Different grades of low-emissivity glass: blue tint, warm smoke and
  // neutral silver. Preserve the existing colour assigned to each tower.
  float chroma=clamp(1.8*(albedo.r-albedo.b)+.47,0.,1.);
  float cool=clamp(.6+1.94*(albedo.g-albedo.r),0.,1.);
  float bright=smoothstep(.14,.96,albedo.g*.68+albedo.b*.32);
  float bronze=step(.77,spec.z);
  vec3 coating=mix(vec3(.27,.66,1.08),vec3(.8,.94,1.12),.64*chroma+.24*spec.x);
  coating=mix(coating,vec3(1.07,.72,.44),bronze);
  coating=mix(coating,vec3(.31,.93,.83),step(.77,spec.y)*.69);
  coating.g+=.096*cool;
  float reflectance=.26+.132*bright+.091*flush+.152*spec.y;
  reflectance*=mix(.79,1.24,spec.x);
  reflectance=mix(reflectance,.29+.064*flush,uDistrictNight*.89);
  reflectance+=.68*pow(1.-facing,3.72);
  reflectance*=1.+(.13*(unit.y-.5)+.065*(floorKey.y-.5))*(1.-coarse);
  vec3 reflection=environment*coating*reflectance;
  float dirt=.78+.43*weather.g;
  reflection*=dirt;
  vec3 inside=quaySuite(viewLocal,uv,span,suite,housing,coarse);
  float occupied=smoothstep(.51,.62,suite.x*.66+floorKey.y*.34);
  float officeTemp=mix(.23,.77,floorKey.x)+.5*(suite.z-.5);
  vec3 lamps=mix(vec3(.46,.77,1.),vec3(1.25,.65,.28),clamp(officeTemp+housing*.33,0.,1.));
  float electric=smoothstep(.1,.97,uDistrictTwilight);
  vec3 daylight=vec3(.74,.87,.96)*(.036+.053*suite.z);
  vec3 interiorLight=mix(daylight,vec3(.006,.012,.027)+occupied*lamps*(.405+.51*suite.y),electric);
  vec3 transmitted=inside*interiorLight*(.21+.79*facing);
  // Shadow gap and glass edges are distinct from the proud aluminium caps.
  vec2 sight=viewLocal.xy/max(.13,viewLocal.z);
  vec2 bevel=(vec2(.031,.016)+capped*vec2(.046,.022)+spec.y*vec2(.021,.01))*middle;
  vec2 inset=pane-sight*bevel;
  vec2 signedEdge=pane-step(.5,pane);
  float major=1.-step(.5,mod(floor(uv.x+.5),3.));
  float fin=major*step(.28,spec.z);
  float postWidth=.014+.014*capped+.027*housing-.008*flush+.022*fin;
  float headWidth=.051+.065*housing-.036*flush+.04*spec.y;
  float lineX=quayLine(edge.x,postWidth,width.x);
  float lineY=quayLine(edge.y,headWidth,width.y);
  vec2 recessEdge=min(inset,1.-inset);
  float sideX=1.-smoothstep(postWidth-.54*width.x,postWidth+.54*width.x,recessEdge.x);
  float sideY=1.-smoothstep(headWidth-.54*width.y,headWidth+.54*width.y,recessEdge.y);
  float jamb=max(sideX,sideY)*middle;
  float gap=max(quayLine(edge.x,postWidth+.011,width.x),quayLine(edge.y,headWidth+.015,width.y));
  float sill=quayLine(edge.y-headWidth,.013,width.y);
  float offset=quayLine(edge.x-postWidth,.008,width.x);
  float transom=quayLine(pane.y-.754,.011,width.y)*(1.-flush);
  float secondary=quayLine(pane.x-.5,.011,width.x)*max(housing,capped);
  float utility=9.+floor(6.*spec.z);
  float grille=step(18.,p.y)*step(utility-1.,mod(floor(uv.y)+2.,utility))*(1.-coarse);
  float bayCount=4.+floor(5.*spec.x);
  float vault=step(.76,spec.x)*step(bayCount-1.,mod(floor(uv.x)+1.,bayCount));
  grille=max(grille,vault*.9*(1.-coarse));
  float stripes=.52+.46*cos(pane.y*106.814)*(1.-smoothstep(.018,.11,width.y));
  float mullion=max(max(lineX,lineY),max(transom,secondary));
  float closed=max(mullion,jamb);
  float ribs=max(sill,offset);
  float cover=clamp(1.-max(max(gap*.81,closed),grille*.94),0.,1.);
  float occludeX=smoothstep(.008,.086,recessEdge.x-postWidth);
  float occludeY=smoothstep(.005,.105,recessEdge.y-headWidth);
  float shade=mix(1.,occludeX*occludeY,middle);
  float chamfer=quayLine(signedEdge.x-postWidth+.006,.007,width.x)
              +quayLine(signedEdge.y-headWidth+.009,.008,width.y);
  float topLight=quayLine(signedEdge.y-.66*headWidth,.18*headWidth,width.y);
  vec3 glassBase=coating*(.009+.005*bright)*dirt;
  vec3 metal=mix(vec3(.051,.061,.074),vec3(.45,.47,.48),min(1.,capped*.64+housing*.37+.48*spec.x));
  metal=mix(metal,vec3(.43,.277,.158),step(.83,spec.y)*.76);
  metal=mix(metal,vec3(.024,.037,.054),flush);
  vec3 cap=metal*(.7+.63*weather.r)*dirt;
  vec3 panel=mix(metal*.55,cap,max(lineX,sill));
  panel*=1.-.58*quayLine(edge.y,.012,width.y);
  panel*=1.-.76*(1.-mullion)*jamb;
  panel*=1.+fin*lineX*.31;
  panel+=metal*(topLight*.65+.76*chamfer)*middle;
  panel=mix(panel,vec3(.034,.053,.069)*(.53+stripes*1.08),grille*(1.-lineX));
  albedo=mix(glassBase*(.29+.71*shade),panel,max(grille,closed));
  albedo+=cap*ribs*.126*middle;
  albedo*=1.-.53*middle*max(0.,gap-closed);
  albedo*=.73+.27*smoothstep(4.,52.,p.y);
  float frameSpecular=.056+.098*ribs*middle;
  emission+=transmitted*cover*(.47+.53*shade)+reflection*mix(frameSpecular,.71+.29*shade,cover);
  emission+=environment*(.046+.092*max(secondary,transom))*mullion*middle;
  emission+=vec3(.079,.113,.142)*(chamfer+.36*topLight)*middle*(1.-uDistrictNight);
 }
 `
 const metal=`
 void districtPanel(vec3 p,vec3 n,inout vec3 albedo,inout vec3 emission){
  vec3 wn=districtWorld(n);
  vec2 uv=abs(wn.y)>.7?p.xz:vec2(dot(p.xz,vec2(wn.z,-wn.x)),p.y);
  vec3 metal=texture2D(uDistrictSteel,uv/vec2(12.8,14.4)).rgb;
  vec3 runoff=texture2D(uDistrictSteel,uv/vec2(7.91,26.34)).rgb;
  float panel=metal.r*1.43+.098;
  float weather=.48+metal.g*.64+runoff.g*.4;
  float ao=.64+.36*smoothstep(5.8,47.,p.y);
  albedo*=panel*weather*ao;
  vec3 view=cameraPosition-p;
  view*=inversesqrt(max(.00001,dot(view,view)));
  float glancing=pow(clamp(1.-abs(dot(wn,view)),0.,1.),3.);
  vec3 halfway=view+uDistrictSun;
  float sunlight=clamp(dot(wn,halfway)*inversesqrt(max(.0001,dot(halfway,halfway))),0.,1.);
  float rough=mix(9.,32.,metal.g);
  albedo+=vec3(.132,.145,.17)*pow(sunlight,rough)*metal.r*(1.-uDistrictNight);
  emission+=vec3(.035,.063,.096)*glancing*metal.r*ao*(1.-.84*uDistrictNight);
  emission+=vec3(.004,.011,.02)*uDistrictTwilight*metal.r*ao;
 }
 `
 return {env,windowShader,metal}
}

// The four glazing strips in skyline.webp supply distant haze and reflected
// façades well outside the block. Inside each precinct the actual neighbouring
// towers are close enough to show strong parallax. Register their local
// footprints, roof heights, low podiums, tint and two main poster faces in a
// nearest-filtered floating point texture. Eight OBBs fit in eight texels.
// Physical strips are registered by the same builder as the visible lamp.
// Analytic closest points preserve the colour all along long lightboxes, even
// at grazing angles. Unlike a screen halo this also works behind the viewer.
function quaySpillShader(){return `
 vec3 quayTint(vec3 v,vec3 n,vec3 reflected,vec3 color,float falloff,float film){
   float r2=dot(v,v);
   float near=1.-smoothstep(5.,32.,r2);
   vec3 L=v*inversesqrt(max(.00001,r2));
   float incidence=max(.0,dot(n,L));
   float spec=max(.0,dot(reflected,L));
   float lobe=spec*spec; lobe*=lobe;lobe*=lobe; lobe*=lobe;
   // A satin finish has a wide highlight. Water narrows the core lobe.
   float shine=lobe*(.082+film*.088)+lobe*lobe*lobe*(.106+film*.401);
   return color*(near*(.086+.44*incidence)+shine)*falloff;
 }
 vec3 quaySpill(vec3 p,vec3 n,vec3 view,int site,float film){
   vec3 energy=vec3(0.);
   vec3 reflected=reflect(-view,n);
   // Up to three strips on each structure. Keep the guide light under the
   // parapet ahead of any tall service lights or the edge of the rooftop.
   for(int i=14;i<23;i+=3){
     vec4 origin=texelFetch(uBuildingSet,ivec2(i,site),0);
     if(origin.w==0.)break;
     vec4 line=texelFetch(uBuildingSet,ivec2(i+1,site),0);
     vec3 dp=origin.xyz-p;
     vec3 v=dp-line.xyz*clamp(dot(dp,line.xyz)*line.w,-1.,0.);
     float r2=dot(v,v);
     if(r2>31.)continue;
     vec4 strip=texelFetch(uBuildingSet,ivec2(i+2,site),0);
     float s=origin.w/(origin.w+r2);
     energy+=quayTint(v,n,reflected,strip.rgb,s*strip.a,film);
   }
   // Edge spill from each of the two largest actual advertising panels.
   for(int i=0;i<2;i++){
     vec4 frame=texelFetch(uBuildingSet,ivec2(9+2*i,site),0);
     if(frame.z<.1)break;
     vec4 poster=texelFetch(uBuildingSet,ivec2(8+2*i,site),0);
     vec3 D=vec3(frame.x,0.,frame.y);
     vec3 X=vec3(-D.z,0.,D.x);
     vec3 v=poster.xzy-p;
     vec4 lamp=texelFetch(uBuildingSet,ivec2(23+i,site),0);
     v+=.364*D;
     v.xz+=clamp(-v.y,0.,frame.w)*lamp.a*D.xz;
     float dist=dot(v,D);
     if(dist< -4.75||dist>1.92)continue;
     v.y+=clamp(-v.y,0.,frame.w);
     v-=X*clamp(dot(v,X),-.5*frame.z,.5*frame.z);
     float r2=dot(v,v);
     if(r2<21.){
       float power=(1.-smoothstep(.57,1.92,dist))*.246/(1.+.94*r2);
       energy+=quayTint(v,n,reflected,lamp.rgb,power,film);
     }
   }
   return energy;
 }
`}
function quayStructures(T,scene){
 const lamps=new Map(),twilight={value:0}
 function emitter(id,a,b,color,radius,power){
   if(id<0||a.distanceToSquared(b)<.004)return
   if(!lamps.has(id))lamps.set(id,[])
   lamps.get(id).push({a,b,radius,power,color:new T.Color(color)})
 }
 const buildings=[],signs=[],seenSigns=new WeakSet()
 const rows=1024,width=25
 const data=new Float32Array(width*rows*4)
 const blocks=new T.DataTexture(data,width,rows,T.RGBAFormat,T.FloatType)
 blocks.name='街区 · 相邻立面与灯箱'
 blocks.magFilter=blocks.minFilter=T.NearestFilter
 blocks.generateMipmaps=false;blocks.needsUpdate=true
 const write=(y,x,u,v,w,h)=>{const i=4*(y*width+x);data[i]=u;data[i+1]=v;data[i+2]=w;data[i+3]=h}
 let ready=false,trim=null,rooftop=null
 const plants=[]
 function equipment(P,id,x,y,z,w,d,design,seedam){
  if(id===40||design===4||design===7||design===8||design===9||seedam%3===1)return
  const site=P(x,y,z)
  const X=P(x+w,y,z).sub(site),Z=P(x,y,z+d).sub(site)
  const matrix=new T.Matrix4().makeBasis(X,new T.Vector3(0,1,0),Z).setPosition(site)
  plants.push({x:site.x,y:site.y,z:site.z,matrix,id})
 }

 function glazed(bot,top,id,kind,tint){
  if(id<0||id+1>=rows||bot.length!==top.length||bot.length<3)return
  let rec=buildings[id]
  if(!rec){
   // The rectangular podium in the survey is 2.30 x 2.40 m larger
   // than the main tower footprint. Use its centroid for all setbacks.
   let x=0,z=0
   for(const p of bot){x+=p.x/bot.length;z+=p.z/bot.length}
   const angle=Math.atan2(z,x+870)
   let u=Math.cos(angle),v=Math.sin(angle),a=0,b=0
   for(const p of bot){
    a=Math.max(a,Math.abs((p.x-x)*u+(p.z-z)*v))
    b=Math.max(b,Math.abs((p.z-z)*u-(p.x-x)*v))
   }
   rec=buildings[id]={x,z,id,u,v,a:Math.max(1,a-1.15),b:Math.max(1,b-1.2),roof:0,
     podium:top[0].y,tone:new T.Color(tint),walls:[],signs:[]}
  }
  for(const p of top)rec.roof=Math.max(rec.roof,p.y)
  rec.walls.push({bot,top,kind})
 }
 function sign(origin,normal,w,h,id,color=0xffffff,lean=0){
  if(seenSigns.has(origin)||w*h<14)return
  seenSigns.add(origin)
  signs.push({x:origin.x,y:origin.y,z:origin.z,nx:normal.x,nz:normal.z,w,h,id,color:new T.Color(color),lean})
 }
 function commit(){
  const list=buildings.filter(Boolean)
  for(const q of signs){
   let best=null,score=Infinity
   for(const b of list){
    const x=q.x-b.x,z=q.z-b.z,ds=x*x+z*z
    if(ds>950||q.y>b.roof+3)continue
    const dx=Math.abs(x*b.u+z*b.v),dz=Math.abs(z*b.u-x*b.v)
    const along=Math.abs(q.nx*b.u+q.nz*b.v)>.68
    const gap=along?Math.abs(dx-b.a):Math.abs(dz-b.b)
    const offset=along?dz:dx
    if(offset>(along?b.b:b.a)+2||gap>=13)continue
    const error=gap+.36*offset
    if(error<score){score=error;best=b}
   }
   if(best)best.signs.push(q)
  }
  for(const b of list){
   const row=b.id+1
   b.signs.sort((p,q)=>q.h*q.w-p.h*p.w)
   for(let i=0;i<Math.min(2,b.signs.length);i++){
    const q=b.signs[i]
    write(row,8+2*i,q.x,q.z,q.y,q.id)
    write(row,9+2*i,q.nx,q.nz,q.w,q.h)
    write(row,23+i,q.color.r,q.color.g,q.color.b,q.lean)
   }
   write(row,12,b.tone.r,b.tone.g,b.tone.b,b.podium)
   write(row,13,b.x,b.z,b.a,b.b)
   const near=lamps.get(b.id)||[]
   for(let i=0;i<Math.min(near.length,3);i++){
    const {a,b:to,radius,power,color}=near[i],delta=to.clone().sub(a)
    write(row,14+i*3,a.x,a.y,a.z,radius*radius)
    write(row,15+i*3,delta.x,delta.y,delta.z,1/delta.lengthSq())
    write(row,16+i*3,color.r,color.g,color.b,power)
   }
   const dist=q=>(b.x-q.x)**2+(b.z-q.z)**2
   const close=list.filter(q=>q!==b&&dist(q)<132*132).sort((q,r)=>dist(q)-dist(r))
   for(let i=0;i<Math.min(close.length,8);i++){
    const q=close[i]
    const box=16384*(q.id+1)+128*Math.min(127,Math.round(q.a*6))+Math.min(127,Math.round(q.b*6))
    write(row,i,q.x,q.z,q.roof,box)
   }
  }
  blocks.needsUpdate=true
  trim=quayJoinery(T,scene,buildings,blocks,twilight)
  if(plants.length)rooftop=quayEquipment(T,scene,plants)
  ready=true
 }
 function update(cam,t){
   if(!ready&&buildings.length)commit()
   if(trim)trim(cam)
   if(rooftop)rooftop(cam,t)
 }
 return {glazed,sign,blocks,update,equipment,emitter,twilight}
}

// The frame extrusions are real geometry in the near and middle distance.
// Every rail is evaluated in the same two triangles as the glazed panel,
// including the diagonal seam of the tapering commercial towers. This keeps
// their depth correct even as the widths of the two successive floors change.
function quayJoinery(T,scene,buildings,blocks,twilight){
 const limit=6800
 const section=[[-.5,-.09],[-.5,.48],[-.43,.66],[.43,.66],[.5,.48],[.5,-.09]]
 const finish=[.347,1.34,.96,.71,.27]
 const attr=[],index=[],rgb=[]
 for(let i=0;i<section.length-1;i++){
  const [x,z]=section[i],[u,v]=section[i+1],n=attr.length/3
  attr.push(x,-.5,z,x,.5,z,u,.5,v,u,-.5,v)
  index.push(n,n+1,n+2,n,n+2,n+3)
  for(let j=0;j<4;j++)rgb.push(finish[i],finish[i],finish[i])
 }
 // Clockwise X/Z profile, viewed from underneath. Reverse winding to
 // direct the broad cap normal outwards, toward local positive Z.
 for(let i=0;i<index.length;i+=3){let v=index[i+1];index[i+1]=index[i+2];index[i+2]=v}
 const rail=new T.BufferGeometry()
 rail.setAttribute('position',new T.Float32BufferAttribute(attr,3))
 rail.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 rail.setIndex(index)
 rail.computeVertexNormals()
 const anodized=new T.MeshLambertMaterial({vertexColors:true})
 anodized.name='建筑 · 氟碳铝骨架'
 const owners=new T.InstancedBufferAttribute(new Uint16Array(limit),1)
 owners.setUsage(T.DynamicDrawUsage)
 rail.setAttribute('facadeLot',owners)
 anodized.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{uBuildingSet:{value:blocks},uLampHour:twilight,
     uWetTrim:scene.userData.weather?.wet||{value:.37}})
   s.vertexShader='attribute float facadeLot; flat varying int parcelID;\n'+s.vertexShader
   s.fragmentShader='flat varying int parcelID; uniform highp sampler2D uBuildingSet; uniform float uLampHour,uWetTrim;\n'+quaySpillShader()+s.fragmentShader
   // Pull the outer edge back to the pane over a long, smooth LOD band.
   s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    parcelID=int(facadeLot+.5);
    float range=distance(cameraPosition,instanceMatrix[3].xyz);
    transformed.xz*=1.-smoothstep(110.,260.,range);
   `)
   s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    vec3 viewDir=vViewPosition*inversesqrt(max(.0001,dot(vViewPosition,vViewPosition)));
    float glint=pow(clamp(1.-abs(dot(normal,viewDir)),0.,1.),3.);
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(.12,.175,.24)*glint;
    float meters=length(vViewPosition);
    if(meters<145.&&uLampHour>.016){
     vec3 dir=(vec4(viewDir,0.)*viewMatrix).xyz;
     vec3 wN=(vec4(normal,0.)*viewMatrix).xyz;
     vec3 irradiance=quaySpill(cameraPosition-dir*meters,wN,dir,parcelID,uWetTrim);
     totalEmissiveRadiance+=irradiance*mix(vec3(.18),diffuseColor.rgb,.62)
       *(1.-smoothstep(89.,145.,meters))*uLampHour;
    }
   `)
 }
 const joins=new T.InstancedMesh(rail,anodized,limit)
 joins.name='内外湾 · 建筑立梃与压条'
 joins.instanceMatrix.setUsage(T.DynamicDrawUsage)
 joins.frustumCulled=false;joins.count=0
 const seed=new T.Color(0xc0ced1)
 joins.setColorAt(0,seed)
 joins.instanceColor.setUsage(T.DynamicDrawUsage)
 joins.visible=false
 scene.add(joins)
 const tones=[0x748893,0x8ca3ac,0x717f86,0x9d9989,0x5a6569,0xb1bdc1,0x878983,0x697481]
 const paints=tones.map(c=>new T.Color(c))
 const vector=T.Vector3,ca=new vector(),cb=new vector(),cc=new vector(),cd=new vector()
 const x=new vector(),y=new vector(),z=new vector(),u=new vector(),v=new vector()
 function prepare(b){
  const output=[]
  const color=paints[b.id%paints.length]
  for(const {bot,top,kind} of b.walls){
   for(let i=0;i<bot.length;i++){
    const j=(i+1)%bot.length
    const a=bot[i],h=top[i],c=top[j],d=bot[j]
    const length=a.distanceTo(d),height=h.y-a.y
    if(height<4.8||length<3.6)continue
    const nx=Math.max(1,Math.round(length/2.03))
    const ny=Math.max(1,Math.round(height/3.39))
    const face=[a.x,a.y,a.z,0,0,0],pieces=[]
    const left=ca.subVectors(h,a),right=cb.subVectors(c,a),lower=cc.subVectors(d,a)
    const N1=left.clone().cross(right).normalize()
    const N2=right.clone().cross(lower).normalize()
    if(N1.lengthSq()<.9||N2.lengthSq()<.9)continue
    face[3]=N1.x;face[4]=N1.y;face[5]=N1.z
    const dot=N1.dot(N2),plain=dot>.99999&&cd.subVectors(c,h).sub(lower).lengthSq()<.00016
    const at=(p,U,V)=>U<V?p.copy(a).addScaledVector(left,V-U).addScaledVector(right,U):
                               p.copy(a).addScaledVector(right,V).addScaledVector(lower,U-V)
    const bar=(start,end,out,width,depth)=>{
     y.subVectors(end,start)
     const long=y.length()
     if(long<.037)return
     y.multiplyScalar(1/long)
     x.crossVectors(y,out).normalize()
     z.crossVectors(x,y).normalize()
     x.multiplyScalar(width);y.multiplyScalar(long+.006);z.multiplyScalar(depth)
     pieces.push(x.x,x.y,x.z,0,y.x,y.y,y.z,0,z.x,z.y,z.z,0,
       (start.x+end.x)*.5,(start.y+end.y)*.5,(start.z+end.z)*.5,1)
    }
    // A vertical cap can project 9.9 cm. Actual sign trays project at
    // least 27 cm and hide any mullions underneath them. At the podium
    // the caps remain narrow enough to clear the awnings and door trims.
    const light=kind===3
    const count=light?3:kind===4?1:2
    for(let k=1;k<nx;k++){
     const f=k/nx
     if(k%count!==0)continue
     const width=light?.057:kind===4?.103:.089
     const depth=height<12?.086:light?.104:.149
     if(plain)bar(at(u,f,0),at(v,f,1),N1,width,depth)
     else{
      bar(at(u,f,0),at(v,f,f),N2,width,depth)
      bar(at(u,f,f),at(v,f,1),N1,width,depth)
     }
    }
    for(let k=1;k<ny;k++){
     if(light&&k%2!==0)continue
     const f=k/ny
     const width=light?.064:kind===4?.111:.083
     const depth=light?.062:.098
     if(plain)bar(at(u,0,f),at(v,1,f),N1,width,depth)
     else{
      bar(at(u,0,f),at(v,f,f),N1,width,depth)
      bar(at(u,f,f),at(v,1,f),N2,width,depth)
     }
    }
    if(pieces.length)output.push({face,buffer:new Float32Array(pieces),color})
   }
  }
  b.sections=output
 }
 const last=new vector(Infinity,Infinity,Infinity)
 const current=[]
 function update(cam){
  const gaze=cam.position
  if(last.distanceToSquared(gaze)<121)return
  last.copy(gaze)
  current.length=0
  for(const b of buildings){
    if(!b)continue
    const delta=(gaze.x-b.x)**2+(gaze.z-b.z)**2+Math.max(0,gaze.y-b.roof)**2
    if(delta>296*296)continue
    b.distance=delta;current.push(b)
  }
  current.sort((a,b)=>a.distance-b.distance)
  let count=0
  const matrices=joins.instanceMatrix.array,colors=joins.instanceColor.array
  for(const b of current){
   if(!b.sections)prepare(b)
   for(const {face,buffer,color} of b.sections){
    if((gaze.x-face[0])*face[3]+(gaze.y-face[1])*face[4]+(gaze.z-face[2])*face[5]<-14)continue
    const parts=buffer.length/16
    if(count+parts>limit)break
    matrices.set(buffer,count*16)
    owners.array.fill(b.id+1,count,count+parts)
    for(let k=0;k<parts;k++)color.toArray(colors,3*(count++))
   }
   if(count>=limit)break
  }
  joins.count=count;joins.visible=count>0
  joins.instanceMatrix.needsUpdate=true
  joins.instanceColor.needsUpdate=owners.needsUpdate=true
 }
 return update
}

// Small rooftop plant, registered only on the original service plinths.
// Use the existing survey frame for the real roof width, setbacks and angle.
// Tapered crowns, green roofs, and all postal landing points stay clear.
function quayEquipment(T,scene,targets){
 const geo=new T.BufferGeometry(),unit=new T.BoxGeometry(1,1,1)
 const positions=[],normals=[],colors=[],fan=[]
 const paint=new Map()
 const dark=0x1a2930,black=0x0b131a,alloy=0x798990,tin=0xabb3b2
 const lip=0xdad7c7,safety=0xf3ac3d,frame=0x485663
 function vertex(x,y,z,nx,ny,nz,col,cx=0,cz=0,speed=0){
  positions.push(x,y,z);normals.push(nx,ny,nz)
  if(!paint.has(col))paint.set(col,new T.Color(col))
  const c=paint.get(col)
  colors.push(c.r,c.g,c.b)
  fan.push(cx,cz,speed)
 }
 function box(x,y,z,w,h,d,col){
  const p=unit.attributes.position,n=unit.attributes.normal
  for(const id of unit.index.array){
   const nx=n.getX(id),ny=n.getY(id),nz=n.getZ(id)
   vertex(x+p.getX(id)*w,y+p.getY(id)*h,z+p.getZ(id)*d,nx,ny,nz,col)
  }
 }
 // A shallow cylindrical rim and a turning five-bladed impeller. Bearings
 // and the protective cross-bracing are stationary in the same draw call.
 function vent(x,z,turn){
  const wheel=(r,t)=>[x+Math.cos(t)*.028*r,z+Math.sin(t)*.021*r]
  const top=(r,t,y,col,speed=0)=>{
    const [u,v]=wheel(r,t)
    vertex(u,y,v,0,1,0,col,x,z,speed)
  }
  for(let j=0;j<18;j++){
   const a=j*Math.PI/9,b=(j+1)*Math.PI/9
   top(0,0,3.873,black);top(1,b,3.873,black);top(1,a,3.873,black)
   top(.86,a,3.998,tin);top(1,b,3.998,tin);top(1,a,3.998,tin)
   top(.86,a,3.998,tin);top(.86,b,3.998,tin);top(1,b,3.998,tin)
   top(0,0,3.989,lip);top(.17,b,3.989,lip);top(.17,a,3.989,lip)
   const wall=(t,y)=>{
    const [u,v]=wheel(1,t)
    vertex(u,y,v,Math.cos(t),0,Math.sin(t),frame)
   }
   wall(a,3.787);wall(a,3.998);wall(b,3.998)
   wall(a,3.787);wall(b,3.998);wall(b,3.787)
  }
  for(let i=0;i<5;i++){
   const a=i*Math.PI*.4
   top(.09,a,3.929,alloy,turn);top(.81,a+.49,3.929,tin,turn);top(.77,a+.13,3.929,alloy,turn)
   top(.09,a,3.929,alloy,turn);top(.27,a+.64,3.929,frame,turn);top(.81,a+.49,3.929,tin,turn)
  }
  for(const k of [-1,0,1]){
    const chord=Math.sqrt(1-.226* k*k)
    box(x,4.008,z+.0096*k,.055*chord,.022,.0010,frame)
    box(x+.0125*k,4.021,z,.00123,.021,.041*chord,frame)
  }
 }
 for(const i of [-1,0,1]){
  const x=.096*i
  // Fill the six-centimetre joint between the main slab and louvre cassettes.
  box(x,3.443,0,.073,.087,.294,frame)
  for(const k of [-1,1])vent(x,.084*k,(i+2.9)*k*1.67)
  if(i!==0){
   box(x,3.802,0,.043,.027,.068,dark)
   for(let m=-2;m<=2;m++)box(x,3.823,m*.011,.042,.021,.004,tin)
  }
 }
 // Perimeter service railing with a gap at the access ladder.
 for(const s of [-1,1]){
  for(const k of [-2,-1,0,1,2]){
   if(k!==0||s>0)box(.173*s,3.795,k*.085,.0028,.79,.0023,alloy)
   else for(const mark of [-1,1])box(-.173,3.795,mark*.0235,.0028,.79,.0023,alloy)
   if(Math.abs(k)<2)box(k*.0865,3.795,.17*s,.0028,.79,.0023,alloy)
  }
  for(let y of [3.78,4.17]){
   box(0,y,.17*s,.348,.054,.0026,y>4?safety:tin)
   if(s>0)box(.173,y,0,.0027,.054,.343,y>4?safety:tin)
   else for(let k of [-1,1])box(-.173,y,k*.097,.0027,.054,.147,y>4?safety:tin)
  }
  // Air intake faces, daylight baffles and colour-coded maintenance plates.
  for(const k of [-1,1]){
   box(s*.1915,1.676,k*.087,.0039,1.071,.134,dark)
   for(let r=0;r<7;r++)box(s*.1941,1.23+r*.147,k*.087,.0032,.046,.13,r===6?tin:alloy)
   box(s*.196,1.883,k*.127,.0012,.147,.021,safety)
  }
  box(s*.18,3.474,0,.008,.077,.341,frame)
  // Light guides sit behind gasketted metal strips on the service belt.
  for(const h of [2.351,2.646,2.951]){
   box(s*.1965,h,0,.0034,h===2.646?.057:.11,.408,dark)
   box(0,h,s*.205,.396,h===2.646?.057:.11,.0032,dark)
  }
  for(let i=-3;i<=3;i++){
   box(s*.1968,2.65,i*.0674,.0043,.74,.0039,frame)
   box(i*.064,2.65,s*.2053,.0049,.74,.0038,frame)
  }
 }
 for(let k of [-1,1]){
  box(-.203,2.65,k*.014,.0025,3.055,.0023,alloy)
  box(-.189,4.14,k*.014,.029,.05,.0023,safety)
  box(-.174,4.14,k*.0188,.0028,.05,.011,safety)
  for(let y of [1.3,3.15])box(-.197,y,k*.014,.012,.052,.0024,frame)
 }
 for(let j=0;j<10;j++)box(-.203,1.271+.282*j,0,.0019,.042,.029,j>7?safety:tin)
 // Paired thermal lines with rolled elbows and service clamps are fitted
 // entirely into the clear channel between the existing three plinths.
 for(const k of [-1,1]){
  const cx=k*.048
  const knots=[[3.39,-.133,0,-1],[3.59,-.133,0,-1],[3.68,-.131,.7,-.7],
    [3.713,-.126,1,0],[3.713,.126,1,0],[3.68,.131,.7,.7],[3.59,.133,0,1],[3.39,.133,0,1]]
  function knot(i,j){
   const a=j*Math.PI*.25,t=knots[i],u=Math.cos(a),v=Math.sin(a)
   vertex(cx+u*.0045,t[0]+v*.083*t[2],t[1]+v*.00332*t[3],u,v*t[2],v*t[3],k>0?alloy:tin)
  }
  for(let j=0;j<8;j++)for(let i=0;i<knots.length-1;i++){
   knot(i,j);knot(i,j+1);knot(i+1,j+1)
   knot(i,j);knot(i+1,j+1);knot(i+1,j)
  }
  for(let j=-1;j<2;j++){
   box(cx,3.531,j*.092,.0093,.245,.0133,frame)
   box(cx,3.721,j*.092,.0098,.168,.0038,j===0?safety:dark)
  }
 }
 unit.dispose()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('fanHub',new T.Float32BufferAttribute(fan,3))
 const clock={value:0},material=new T.MeshLambertMaterial({vertexColors:true})
 material.name='屋面 · 通风与维护'
 material.onBeforeCompile=s=>{
  s.uniforms.uVentClock=clock
  s.vertexShader='uniform float uVentClock; attribute vec3 fanHub;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   if(abs(fanHub.z)>.01){
    vec2 d=(transformed.xz-fanHub.xy)/vec2(.028,.021);
    float a=uVentClock*fanHub.z;
    transformed.xz=fanHub.xy+vec2(.028,.021)*(mat2(cos(a),sin(a),-sin(a),cos(a))*d);
   }
  `)
 }
 const cap=36,mesh=new T.InstancedMesh(geo,material,cap)
 mesh.name='内外湾 · 天台冷却与检修'
 mesh.frustumCulled=false;mesh.visible=false;mesh.count=0
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 const last=new T.Vector3(Infinity,Infinity,Infinity),near=[]
 return (cam,t)=>{
  clock.value=t
  const gaze=cam.position
  if(last.distanceToSquared(gaze)<36)return
  last.copy(gaze)
  near.length=0
  for(const q of targets){
   if(gaze.y<q.y-11)continue
   const d=(q.x-gaze.x)**2+(q.y-gaze.y)**2+(q.z-gaze.z)**2
   if(d<162*162){q.d=d;near.push(q)}
  }
  near.sort((a,b)=>a.d-b.d)
  mesh.count=Math.min(cap,near.length);mesh.visible=mesh.count>0
  for(let i=0;i<mesh.count;i++)mesh.setMatrixAt(i,near[i].matrix)
  mesh.instanceMatrix.needsUpdate=true
 }
}
