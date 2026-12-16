// Concentric tidal districts. Metres are measured from the Source Tree, angles
// run east to north. Each precinct owns its own architectural detail levels.
function makeNetwork(T,scene,graphics,firstBlock){
 const V=T.Vector3, C=Math.cos,S=Math.sin,pi=Math.PI
 const skin=typeof citySkin==='function'?citySkin(T,scene):null
 let random=rng(4604)
 const choose=a=>a[Math.floor(random()*a.length)],rand=(a,b)=>a+(b-a)*random()
 const shell=0xf6ffff, ice=0xc8e5ee,navy=0x12365b,slate=0x436986,water=0x0d6a89,marine=0x164368
 const cyan=0x52f9ff,amber=0xffb338,asphalt=0x39465c
 const lights={value:0},clock={value:0},hands={value:new T.Vector4(0,1,0,1)}
 // Original network wayfinding, ferry and market signs share a mipmapped atlas.
 function wayfinding(){
  let e=document.createElement('canvas');e.width=1024;e.height=1024
  let c=e.getContext('2d')
  let names=['北 辰','南 潮','星 港','海 风','蓝 岸','雾 岬','鲸 湾','日 轮','千 帆','浮 光','晴 空','夏 岛','海 猫','浪 花','珊 瑚','长 昼']
  let sub=['NORTH STAR','TIDELINE','ASTRAL PORT','OCEAN RADIO','AZURE COAST','CAPE MIST','WHALE BAY','SOLARIS','SAIL LOFT','LUMINA','SKYLINE','SUMMER ISLE','UMINEKO','SEA GLASS','CORAL','EVERLIGHT']
  for(let i=0;i<16;i++){
   c.save();c.translate(0,i*64)
   c.fillStyle=['#06448a','#126482','#101e48','#913e56','#0b4357','#1d3073'][i%6];c.fillRect(0,0,1024,64)
   c.fillStyle=['#78f4ff','#ffe99a','#a8fadd'][i%3];c.fillRect(9,2,13,58)
   c.fillStyle='#fff';c.font='bold 43px "Microsoft YaHei",sans-serif';c.fillText(names[i],47,49)
   c.font='bold 30px Arial';c.fillText(sub[i],228,44)
   c.fillStyle='#8ffaff';c.fillRect(509,11,114,42);c.fillStyle='#132750'
   c.font='bold 31px Arial';c.fillText('R·'+('0'+(i+1)).slice(-2),525,44)
   c.fillStyle='#fff';c.fillText(i%2?'CITY LINE':'BAY LINE',666,44)
   for(let j=0;j<3;j++){const x=889+j*36;c.fillStyle=j===2?'#fff':'#61f2ff';c.beginPath();c.moveTo(x,10);c.lineTo(x+21,32);c.lineTo(x,54);c.lineTo(x+14,54);c.lineTo(x+35,32);c.lineTo(x+14,10);c.fill()}
   c.restore()
  }
  const map=new T.CanvasTexture(e);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
 }
 // One texture for two cutout types: rounded broadleaf crowns on the
 // left, tapering palm pinnae and their central rib on the right.
 function plantTexture(){
  const e=document.createElement('canvas');e.width=576;e.height=192
  const g=e.getContext('2d'),noise=rng(1626)
  const inks=['#163d43','#145746','#028454','#28a85b','#5ccc63','#95dc67','#c5ef8c','#edffac']
  for(let i=0;i<62;i++){
   let t=noise()*TAU,r=noise()**.58,x=94+C(t)*r*65,y=97+S(t)*r*65
   let rad=noise()*15+14
   for(let j=0;j<62;j++){
    let a=noise()*TAU,d=noise()**.51,u=x+C(a)*d*rad,v=y+S(a)*d*rad
    g.fillStyle=inks[clamp(Math.floor((158-y)/33+(y-v)*.079+(u-x)*.033+noise()*2.75),0,7)]
    g.beginPath();g.ellipse(u,v,randPlant(2,6),randPlant(1.2,4),randPlant(-1,.4),0,TAU);g.fill()
   }
  }
  function randPlant(a,b){return a+(b-a)*noise()}
  g.save()
  g.translate(194,96)
  for(let side of [-1,1])for(let i=0;i<37;i++){
   const u=(i+.28*noise())/37,root=8+u*341
   const reach=randPlant(.84,1.04)*Math.pow(S(pi*u),.73)
   const x=root+Math.min(373-root,28+reach*32+noise()*8)
   const y=side*(reach*77+7)
   g.fillStyle=inks[clamp(Math.floor(3.71+.41*side+noise()*2.63),2,6)]
   g.beginPath();g.moveTo(root-3,0)
   g.quadraticCurveTo(root+1.8,y*.54,x,y)
   g.quadraticCurveTo(root+12,y*.51,root+10,0)
   g.closePath();g.fill()
  }
  g.fillStyle='#bbd46c'
  g.beginPath();g.moveTo(0,-4);g.lineTo(379,0);g.lineTo(0,4);g.fill()
  g.restore()
  const map=new T.CanvasTexture(e);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
 }
 const projected=districtDaylight(T,scene),shadeMap=projected.map,feet=coastalFootprints(T,scene)
 // Project pools of light into one additional map. Switching on the
 // stadium floodlights and street lamps doesn't add any point lights.
 const bulbs=document.createElement('canvas');bulbs.width=1024;bulbs.height=2048
 const spill=bulbs.getContext('2d')
 spill.fillStyle='#000';spill.fillRect(0,0,1024,2048);spill.scale(1024/2800,1024/2800)
 spill.globalCompositeOperation='lighter'
 const shineMap=new T.CanvasTexture(bulbs);shineMap.flipY=false
 skin?.registerBleed(spill,shineMap)
 function glowFloor(p,r=6,warm=1){
  const c=warm>0?'rgba(27,20,10,.59)':'rgba(8,20,28,.56)'
  spill.fillStyle=c
  for(let j=0;j<10;j++){
   const d=r*(1-j*.086)
   spill.beginPath();spill.arc(p.x+2270,p.z+1400,d,0,TAU);spill.fill()
  }
 }
 const cast=projected.record
 // A second, original atlas is used only for institutions and ground-floor
 // shops. Forty bilingual names share a texture and a single draw call.
 const names=[
  ['青叶海风体育场','AOBA   ·   TIDAL STADIUM'],['北汐医科中心','NORTH SEA   ·   MEDICAL CENTER'],
  ['朝雾海洋学园','ASAGIRI  /  MARINE ACADEMY'],['潮生水庭','TIDAL   ·   GARDEN'],['弦月游泳馆','CRESCENT  /  AQUATICS'],
  ['白鹭中学','EGRET  /  SCHOOL'],['晴空小学','SKY  /  PRIMARY SCHOOL'],['星砂艺校','STARLIGHT  /  ARTS'],
  ['东湾综合医院','EAST BAY  /  HOSPITAL'],['西岬医院','CAPE  /  HOSPITAL'],['南区医疗站','SOUTH  /  MEDICAL'],
  ['外海书店','BOOKS'],['蓝岸咖啡','COFFEE'],['潮汐面包房','BAKERY'],['晴日花店','FLORIST'],['海盐冰室','ICE CREAM'],
  ['星光便利店','MARKET'],['夏日餐厅','DINER'],['旅人车站','TRANSIT'],['珊瑚药房','PHARMACY'],
  ['鲸湾邮局','POST'],['南风书屋','BOOKS'],['日光果市','FRESH'],['海上剧场','THEATER'],
  ['急诊　EMERGENCY','24 H'],['门诊　CLINIC','CARE'],['体育馆','GYMNASIUM'],['图书馆　LIBRARY','B'],
  ['青叶  02   ·   01  西岬','FINAL'],['入场　GATE','01'],['湾岸水上乐园','MARINA  /  AQUATICS'],['空港候车处','SHUTTLE'],
  ['流光公园','GLOW  /  PARK'],['朝露公园','MORNING  /  GARDENS'],['白帆公园','SAIL PARK'],['紫阳花公园','HYDRANGEA'],['星砂公园','STARDUST'],
  ['教学楼','CLASSROOMS'],['星港车社','CYCLING'],['海风集市','TIDELINE  /  MARKET']
 ]
 const atlasRows=Math.ceil(names.length/2)
 const civicColors=['#114996','#11717f','#324772','#156745','#0e6491','#246073','#7d5252','#775075','#08858f','#1766a2','#267986','#455c97','#895849','#bf6d42','#9c5e80','#1082a9','#308d82','#cc5344','#154f81','#368665','#b95547','#355f8f','#669342','#724a88','#c64f4e','#216c88','#295775','#347188','#0c2746','#16529b','#196698','#114579']
 function civicAtlas(){
   const cv=document.createElement('canvas');cv.width=1024;cv.height=2944
   const fx=cv.getContext('2d')
   fx.scale(1,16/atlasRows)
   for(let i=0;i<names.length;i++){
     fx.save();fx.translate(512*(i%2),64*Math.floor(i/2))
     const [zh,en]=names[i]
     fx.fillStyle=civicColors[i%civicColors.length];fx.fillRect(0,0,512,64)
     fx.fillStyle='#cffafd';fx.fillRect(0,0,9,64);fx.fillRect(0,60,512,4)
     fx.fillStyle='white';fx.font='bold 41px "Microsoft YaHei", sans-serif';fx.fillText(zh,23,47,330)
     fx.fillStyle='#d2fdff';fx.font='bold '+(en.length>10?17:en.length>5?24:29)+'px Arial'
     if(en.length>10){
       const pair=en.replace('·','/').split('/')
       fx.fillText((pair[0]||'').trim(),365,27,140)
       fx.fillText((pair[1]||'').trim(),365,47,140)
     }else fx.fillText(en,365,43,139)
     fx.restore()
   }
   const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
 }
 const uCivic={value:civicAtlas()}
 const signs={value:wayfinding()},uCrown={value:plantTexture()},uStreetLight={value:shadeMap},mat=new T.MeshLambertMaterial({vertexColors:true})
 mat.userData.coast='network'
 const treeNursery=typeof makeUrbanGrove==='function'?makeUrbanGrove(T,scene,uStreetLight):null
 mat.onBeforeCompile=s=>{
  if(!skin)return
  skin.attach(s,['glass','metal','ad','parcel'])
  Object.assign(s.uniforms,{uDusk:lights,uCity:clock,uSigns:signs,uCrown,uStreetLight,uCivic,uDial:hands})
  s.vertexShader='uniform float uCity; attribute vec3 panel; attribute float facadeLot; flat varying int parcelID; centroid varying vec3 pv, uvWorld;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   pv = panel; parcelID=int(facadeLot+.5);
   if(panel.z<-.1&&panel.z>-.5){
    float t=uCity*1.6+transformed.x*.76+transformed.z*.26;
    transformed+=panel.x*panel.x*vec3(.087*cos(t),.117*sin(t),.053*cos(t+.84));
   }else if(panel.z>21.5&&panel.z<23.){
    // Koi follow short orbits in the middle of each garden pond.
    float t=uCity*(.34+fract(panel.z)*.28);
    vec2 p=transformed.xz-panel.xy;
    float r=1.+.12*sin(t*1.64);
    transformed.xz=panel.xy+mat2(cos(t),sin(t),-sin(t),cos(t))*p*r;
   }else if(panel.z>19.5&&panel.z<20.5){
    float phase=uCity*2.45-4.3*panel.x+.6*transformed.y+.11*transformed.z;
    float flutter=sin(phase)+.29*sin(phase*2.6+1.57*panel.y);
    transformed+=panel.x*vec3(.25*flutter,.11*sin(phase+.3),-.14*flutter);
   }
   uvWorld=transformed;
   #ifdef USE_INSTANCING
    uvWorld=(instanceMatrix*vec4(transformed,1.)).xyz;
   #endif
  `)
  s.fragmentShader='uniform vec4 uDial; uniform float uDusk,uCity; uniform sampler2D uSigns,uCrown,uStreetLight,uCivic; flat varying int parcelID; centroid varying vec3 pv,uvWorld;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   vec2 st=pv.xy;
   float mode=pv.z;
   float dusk=smoothstep(.23,1.,uDusk);
   if(abs(mode-.341)<.0001){
     float rib=st.y*62.;
     float aa=clamp(.52*fwidth(rib),.002,.46);
     float rail=smoothstep(.384-aa,.413+aa,abs(fract(rib)-.5));
     float cut=smoothstep(.485,.497,abs(fract(5.*st.x)-.5));
     vec3 fiber=texture(uDistrictSteel,st*vec2(6.,3.)).rgb;
     float metal=max(rail,cut);
     float rim=1.-max(.0,dot(normal,normalize(vViewPosition)));
     diffuseColor.rgb=mix(diffuseColor.rgb*(.575+.6*fiber),vec3(.185,.223,.236),metal);
     totalEmissiveRadiance+=metal*.17*rim*(1.-dusk);
   }else if(mode>44.5){
     // Continuous parallax through the two doors, two fixed sidelights and
     // transom. A single wall-space aperture avoids a repeated room at each
     // pane. Normal incidence favours the hall, grazing views favour the sky.
     float key=mode-45.;
     float selection=floor(key+.002);
     float span=max(.729,(key-selection)*7.);
     vec3 N=districtWorld(normal),view=districtWorld(vViewPosition);
     vec3 right=vec3(N.z,.0,-N.x);
     float face=max(.031,dot(view,N));
     vec2 walk=vec2(dot(view,right),view.y);
     vec2 q0=(st-.5)*2.;
     vec2 slope=-walk/face*vec2(3.52/span,2.81);
     vec2 boundary=(1.-sign(slope)*q0)/max(abs(slope),vec2(.0001));
     float depth=clamp(min(boundary.x,boundary.y),.0,1.);
     vec2 local=.5+.5*(q0+depth*slope)/(1.+depth);
     vec2 cell=vec2(mod(selection,6.),5.-floor(selection/6.));
     vec2 probe=(cell+(.013021+.973958*clamp(local,0.,1.)))/6.;
     vec4 image=textureGrad(uDistrictRooms,probe,.146*dFdx(st),.146*dFdy(st));
     vec3 interior=image.rgb*image.rgb;
     interior/=max(vec3(.18),1.-.77*interior);
     float behind=smoothstep(.26,.88,1.-image.a)*dusk;
     interior=mix(interior,vec3(.005,.009,.018),behind);
     vec2 q=min(st,1.-st);
     float edge=smoothstep(.001,.034,min(q.x,q.y));
     float kick=smoothstep(.0,.186,st.y);
     float veil=pow(1.-clamp(face,0.,1.),3.);
     vec2 coats=st*vec2(span,1.);
     vec3 wear=texture2D(uDistrictSteel,coats*.681+vec2(.57,.451)).rgb;
     vec3 roomLight=mix(vec3(.824,.919,.998),vec3(.952,.835,.695),dusk);
     vec3 room=interior*(.661+.127*dusk)*roomLight*(.512+.488*edge)*(.74+.26*kick);
     vec3 ray=reflect(-view,N);
     vec3 ref=districtReflection(uvWorld,ray+vec3(.0,.013,.0)*(wear.g-.56),1.317);
     float beam=exp2(-94.*abs(st.y-.82-walk.y*.083))*(1.-smoothstep(.32,.47,abs(st.x-.5)));
     vec3 gloss=mix(vec3(.093,.169,.226),ref,.91);
     float film=.18+.534*veil+.115*uDistrictWet;
     vec3 coat=room*(1.-veil*.73)+gloss*film+beam*vec3(.224,.221,.199);
     diffuseColor.rgb=vec3(.014,.044,.06)*(.88+.33*wear.g);
     totalEmissiveRadiance=coat*(.9+.16*wear.g);
   }else if(mode<-1.5){
    diffuseColor.rgb=vec3(.001,.005,.009);
    vec3 pvEye=normalize(vViewPosition);
    float edge=max(.0,1.-dot(normal,pvEye));
    float angle=edge*edge*edge;
    float glaze=(.043+.416*angle)*(.78+.28*uDistrictWet);
    vec3 exposed=districtPoster(st,-2.-mode);
    vec3 horizon=districtReflection(uvWorld,districtWorld(reflect(-pvEye,normal)),1.73);
    totalEmissiveRadiance=mix(exposed,horizon,glaze);
   }else if(mode<-1.4){
    vec3 view=normalize(vViewPosition);
    float rim=1.-clamp(dot(normal,view),0.,1.);
    vec3 reflected=districtReflection(uvWorld,districtWorld(reflect(-view,normal)),1.72);
    diffuseColor.rgb*=.31;
    totalEmissiveRadiance+=reflected*(.16+.68*rim*rim)+vec3(.006,.013,.025);
   }else if(mode<-1.1){
    // Deep slats in the cooling grilles. Preserve a thicker frame at the
    // expansion joints; fade the closely spaced fins before they shimmer.
    float angle=uvWorld.y*2.83;
    float t=fract(angle);
    float fine=1.-smoothstep(.28,1.05,fwidth(angle));
    float slat=mix(.28,smoothstep(.28,.78,t),fine);
    float frame=1.-smoothstep(.021,.047,min(st.x,1.-st.x));
    float brace=(1.-smoothstep(.01,.046,abs(fract(angle*.071)-.5)));
    float heat=max(frame,brace);
    diffuseColor.rgb*=mix(.051+.31*slat,1.1,heat);
    float amber=step(.68,st.x)*step(st.x,.875)*smoothstep(.935,.975,fract(st.y*7.));
    totalEmissiveRadiance+=amber*vec3(.72,.19,.032)+vec3(.002,.009,.014)*slat;
   }else if(mode<-.5){
    districtPanel(uvWorld,normal,diffuseColor.rgb,totalEmissiveRadiance);
   }else if(mode<-.1){
    vec4 frond=texture2D(uCrown,vec2((1.+2.*st.x)/3.,st.y));
    if(frond.a<.36)discard;
    vec3 green=frond.rgb*diffuseColor.rgb;
    diffuseColor.rgb=green*(.66+.39*st.x);
    totalEmissiveRadiance+=green*mix(.27,.062,dusk);
   }else if(mode>.5 && mode<1.5){
    float travel=fract(st.x*.057-uCity*.36+st.y*.12);
    totalEmissiveRadiance+=diffuseColor.rgb*(.15+dusk*1.23+(.13+.32*dusk)*smoothstep(.7,.94,travel));
   } else if(mode>1.5 && mode<5.5){
    districtGlass(uvWorld,normal,vViewPosition,st,mode,diffuseColor.rgb,totalEmissiveRadiance);
   } else if((mode>5.5 && mode<7.5)||mode==.125){
    bool marked=mode>5.5;
    float crossRoad=st.y,wide=mode>6.9?1.:0.;
    float aa=clamp(fwidth(st.y)*.5,.015,.59);
    float divider=1.-smoothstep(.064-aa,.082+aa,abs(crossRoad-.20));
    float outerLine=1.-smoothstep(.071-aa,.088+aa,abs(crossRoad-(3.95+3.25*wide)));
    float dashes=(1.-smoothstep(.06-aa,.09+aa,abs(crossRoad-3.55)))*wide*step(.57,fract(st.x/8.));
    bool frontage=mode>6.35&&mode<6.85;
    float stripe=max(dashes,outerLine*(1.-step(.11,abs(fract(mode)-(frontage?.42:0.)))));
    if(frontage){
     divider=0.;
     stripe=max(stripe,(1.-smoothstep(.066-aa,.086+aa,abs(crossRoad)))*step(.53,fract(st.x/6.)));
    }
    float guide=1.-smoothstep(.045-aa,.068+aa,abs(crossRoad-(1.97+3.4*wide)));
    vec3 paint=mix(vec3(.82,.90,.94),vec3(1.,.69,.14),divider);
    if(marked)diffuseColor.rgb=mix(diffuseColor.rgb,paint,clamp(divider+stripe,0.,1.));
    if(marked)totalEmissiveRadiance+=vec3(.03,.37,.65)*guide*step(.58,fract(st.x/8.))*dusk;
    // Rain in the tyre grooves. The broken reflection uses the same probe
    // as the curtain walls but with a wider, lower frequency sampling cone.
    vec3 grain=texture2D(uDistrictSteel,uvWorld.xz*.104).rgb;
    vec3 ray=districtWorld(reflect(-normalize(vViewPosition),normal));
    float line=abs(fract((abs(crossRoad)-.25)*.293)-.5);
    float wheel=marked?1.-smoothstep(.045,.16,abs(line-.206)):.243;
    float film=(.21+.46*wheel+.42*grain.g)*(.31+1.51*uDistrictWet);
    vec3 scatter=districtReflection(uvWorld,ray+vec3(grain.b-.5,grain.g-.5,grain.b-.5)*.083,6.);
    float grazing=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.);
    diffuseColor.rgb*=(.52+.71*grain.b)*(1.-.24*uDistrictWet);
    totalEmissiveRadiance+=scatter*grazing*film*.31;
    totalEmissiveRadiance+=vec3(.019,.035,.063)*dusk*film*(.31+grain.b);
    vec3 toward=normalize(districtWorld(vViewPosition));
    vec3 p=uvWorld-vec3(toward.x,0.,toward.z)*(4.1+7.3*grain.b)*grazing;
    totalEmissiveRadiance+=districtLight(p)*grazing*film*(.09+.24*grain.g);
    } else if(mode>21.5){
      totalEmissiveRadiance+=diffuseColor.rgb*(.31+.22*dusk);
    } else if(mode>20.5){
      float d=length(st);
      if(d>1.)discard;
      float a=atan(st.x,st.y)*1.9098593;
      float edge=max(fwidth(d)*.65,.012);
      float number=max(0.,1.-smoothstep(.013,.066,abs(fract(a+.5)-.5)));
      float ticks=number*smoothstep(.78,.83,d);
      float q=length(st-clamp(dot(st,uDial.xy),-.06,.51)*uDial.xy);
      float r=length(st-clamp(dot(st,uDial.zw),-.115,.78)*uDial.zw);
      float hand=max(1.-smoothstep(.036-edge,.036+edge,q),1.-smoothstep(.028-edge,.028+edge,r));
      vec3 enamel=mix(vec3(1.,.94,.75),vec3(.12,.25,.43),ticks);
      enamel=mix(enamel,vec3(.02,.06,.12),hand);
      enamel=mix(enamel,vec3(.82,.16,.056),1.-smoothstep(.056,.078,d));
      diffuseColor.rgb=enamel;
      totalEmissiveRadiance+=enamel*(.18+.54*dusk);
    } else if(mode>19.5){
      float edge=smoothstep(.035,.096,min(st.x,1.-st.x));
      float band=smoothstep(.09,.12,abs(st.y-.5))*(1.-smoothstep(.16,.21,abs(st.y-.5)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.93,.79),.58*band*edge);
      totalEmissiveRadiance+=diffuseColor.rgb*.19;
    } else if(mode>18.5){
      vec2 p=uvWorld.xz;
      float mottle=.5*sin(p.x*.83+p.y*.38)+.25*cos(p.y*.43-p.x*.19)+.25*sin(p.x*2.31+p.y*1.91);
      float tile=fract(15.391*fract(21.99*floor(p.x*4.5)+.29*floor(p.y*5.3)));
      diffuseColor.rgb*=.94+.114*mottle+.12*(tile-.5);
    } else if(mode>17.5){
      vec2 p=uvWorld.xz;
      float t=uCity*.74;
      vec2 swell=vec2(sin(dot(p,vec2(.81,-1.26))-.79*t),cos(dot(p,vec2(-.59,.74))+t));
      vec2 drift=p+swell+sin(.53*p.yx+vec2(t,-.64*t))*.81;
      float w=.48*sin(dot(drift,vec2(1.52,2.37))+.62*t)+.29*cos(2.44*drift.y+.41*t)
        +.23*sin(dot(drift,vec2(5.37,-2.94))-.82*t);
      float shine=smoothstep(.67,.925,w);
      float foam=smoothstep(.9,.98,cos(w*6.82+.82*swell.y));
      diffuseColor.rgb*=.95+.072*w+.12*swell.x;
      totalEmissiveRadiance+=mix(vec3(.04,.19,.23),vec3(.02,.14,.22),dusk)*(.54+.24*w)
           +vec3(.48,.89,1.)*(shine*.49+foam*.054)*(1.-.43*dusk);
    } else if(mode>16.5){
      vec2 p=st;
      float tint=fract(sin(dot(floor(p),vec2(151.1,49.053)))*2255.553);
      float fade=smoothstep(.14,.65,max(fwidth(p.x),fwidth(p.y)));
      vec2 gaps=smoothstep(vec2(.02),vec2(.13),min(fract(p),1.-fract(p)));
      diffuseColor.rgb*=mix(mix(.45,1.21,gaps.x*gaps.y)*(.78+.23*tint),.92,fade);
      totalEmissiveRadiance+=dusk*.36*diffuseColor.rgb;
    } else if(mode>15.5){
      vec3 col=texture2D(uCivic,st).rgb;
      diffuseColor.rgb=col*.54;
      totalEmissiveRadiance+=col*(.49+.63*dusk);
    } else if(mode>8.5){
      vec4 leaf=texture2D(uCrown,vec2(st.x/3.,st.y));
      if(leaf.a<.43)discard;
      vec3 tint=leaf.rgb;
      float value=leaf.g;
      if(mode>9.5&&mode<10.5)tint=mix(vec3(.52,.075,.17),vec3(1.,.78,.8),value);
      else if(mode>10.5&&mode<11.5)tint=mix(vec3(.47,.086,.014),vec3(1.,.79,.14),value);
      else if(mode>11.5&&mode<12.5)tint*=vec3(.55,.66,2.05);
      else if(mode>12.5&&mode<13.5)tint=mix(vec3(.025,.18,.077),vec3(.53,.88,.15),value);
      else if(mode>13.5&&mode<14.5)tint=mix(vec3(.27,.041,.48),vec3(1.,.42,.84),value);
      else if(mode>14.5)tint=mix(vec3(.16,.19,.52),vec3(.67,.92,1.),value);
      diffuseColor.rgb*=tint*.68;
      totalEmissiveRadiance+=tint*mix(.48,.09,dusk);
    } else if(mode>7.5){
      vec3 col=texture2D(uSigns,st).rgb;
      diffuseColor.rgb=col*.54;
      totalEmissiveRadiance+=col*(.58+.76*dusk);
    }
    vec2 tile=(uvWorld.xz+vec2(2270.,1400.))/2800.;
    vec3 occlusion=texture2D(uStreetLight,tile).rgb;
    // The near field is resolved from the real building silhouette.
    // Crossfade to the large-area projection outside the camera cascade.
    float streetD=distance(cameraPosition,uvWorld);
    float farMix=max(smoothstep(72.,249.,streetD),smoothstep(211.,335.,cameraPosition.y));
    float solarMask=(1.-occlusion.r)*(.23+.77*farMix);
    float shade=(1.-smoothstep(7.4,16.5,uvWorld.y))*(1.-(1.-solarMask)*occlusion.g*occlusion.b);
    diffuseColor.rgb*=1.-shade*vec3(.83,.67,.45);
    if(dusk>.005&&uvWorld.y<114.&&mode>-1.5&&mode<44.5){
      vec3 pool=districtLight(uvWorld);
      float lowLight=1.-smoothstep(7.,16.,uvWorld.y);
      totalEmissiveRadiance+=pool*(diffuseColor.rgb*(.39+.58*lowLight)+.044+.042*lowLight);
    }
    #ifdef LIT_PARCEL
   if(parcelID>0&&streetD<145.&&dusk>.005&&mode>-1.5&&abs(mode-1.)>.01){
     float glass=(mode>1.5&&mode<5.5||mode< -1.4)?1.:0.;
     vec3 d=districtWorld(vViewPosition),n=districtWorld(normal);
     vec3 bounce=quaySpill(uvWorld,n,d,parcelID,max(.76*glass,uDistrictWet));
     vec3 receiver=mix(vec3(.106)+.71*diffuseColor.rgb,vec3(.151),glass);
     totalEmissiveRadiance+=bounce*receiver*(1.-smoothstep(89.,145.,streetD))*dusk;
   }
   #endif
   if(abs(mode)<.05&&((uvWorld.y>6.09&&uvWorld.y<6.19)||
       (abs(uvWorld.y-6.27)<.006&&vColor.r>.27&&vColor.b>.22))&&districtWorld(normal).y>.86){
     // Staggered granite slabs. Filter the joints at grazing angles,
     // keeping only the coarse weathering on the far side of a plaza.
     vec2 grid=uvWorld.xz/vec2(1.63,.835);
     vec2 aa=fwidth(grid);
     grid.x+=.5*mod(floor(grid.y),2.);
     vec2 seam=.5-abs(fract(grid)-.5);
     vec2 fade=1.-smoothstep(vec2(.14),vec2(.56),aa);
     vec2 joint=(1.-smoothstep(vec2(.004,.009)-aa*.69,vec2(.012,.025)+aa*.69,seam))*fade;
     float gap=max(joint.x,joint.y);
     vec3 grainSeed=fract(floor(grid).xxy*vec3(.1031,.11369,.13787));
     grainSeed+=dot(grainSeed,grainSeed.zyx+31.32);
     float slab=fract((grainSeed.x+grainSeed.y)*grainSeed.z);
     vec3 grit=texture2D(uDistrictSteel,uvWorld.xz*.144).rgb;
     float luster=(.24+.76*grit.g)*(.29+uDistrictWet);
     float edge=1.-abs(dot(normalize(vViewPosition),normal));
     float rim=edge*edge*luster*(1.-gap);
     diffuseColor.rgb*=(.576+.381*grit.b+.27*slab*fade.y)*(1.-.45*gap-.27*uDistrictWet);
     totalEmissiveRadiance+=rim*vec3(.013,.029,.058)*dusk;
     vec3 ray=districtWorld(normalize(vViewPosition));
     totalEmissiveRadiance+=rim*.64*districtLight(uvWorld-vec3(ray.x,0.,ray.z)*(3.+6.*grit.g));
    }
  `)
 }
 if(typeof bayFlora==='function')bayFlora(T,scene,mat,'network')
 const paint=new Map(),tmp1=new V(),tmp2=new V(),nm=new V()
 function color(v){if(!paint.has(v))paint.set(v,new T.Color(v));return paint.get(v)}
 // Reuse per-tier workspaces. The final BufferAttributes always copy the
 // occupied portion before the next precinct begins.
 const layer=()=>({vertices:0,indices:0,p:new Float32Array(12288),n:new Int8Array(12288),col:new Uint8Array(12288),
   uv:new Float32Array(12288),ind:new Uint32Array(12288),lot:new Uint16Array(4096),
   get pt(){return this.p.subarray(0,this.vertices*3)}})
 function enlarge(l){
   for(const name of ['p','n','col','uv','ind','lot']){
     const a=l[name],b=new a.constructor(a.length*2)
     b.set(a);l[name]=b
   }
 }
 let building=-1,buildingCount=0
 let tiers=[layer(),layer(),layer()],lvl=0,plots=[]
 const batch=()=>{
  const g=new T.BufferGeometry(),l=tiers[lvl],n=l.vertices*3
  g.setAttribute('position',new T.Float32BufferAttribute(l.pt,3))
  g.setAttribute('normal',new T.Int8BufferAttribute(l.n.subarray(0,n),3,true))
  g.setAttribute('color',new T.Uint8BufferAttribute(l.col.subarray(0,n),3,true))
  g.setAttribute('panel',new T.Float32BufferAttribute(l.uv.subarray(0,n),3))
  g.setAttribute('facadeLot',new T.Uint16BufferAttribute(l.lot.subarray(0,l.vertices),1))
  const Index=l.vertices>65535?T.Uint32BufferAttribute:T.Uint16BufferAttribute
  g.setIndex(new Index(l.ind.subarray(0,l.indices),1));g.computeBoundingSphere()
  l.vertices=l.indices=0;return g
 }
 function tri(l,a,b,c){
  const i=l.indices
  if(i===l.ind.length)enlarge(l)
  l.ind[i]=a;l.ind[i+1]=b;l.ind[i+2]=c
  l.indices=i+3
 }
 function addZone(name){
  feet.flush(name)
  for(lvl=0;lvl<3;lvl++){
   if(!tiers[lvl].indices)continue
   let part=new T.Mesh(batch(),mat);part.name=name+' · '+lvl;part.userData.tier=lvl
   part.receiveShadow=true
   plots.push(part);scene.add(part)
   // Link the common district program while the remaining districts are meshed.
   if(plots.length===1)firstBlock?.()
  }
  lvl=0
 }
 function vert(l,p,n,c,ao,u,v,m){
  if(l.vertices===l.lot.length)enlarge(l)
  const q=l.vertices++,i=q*3
  l.p[i]=p.x;l.p[i+1]=p.y;l.p[i+2]=p.z
  l.n[i]=Math.round(n.x*127);l.n[i+1]=Math.round(n.y*127);l.n[i+2]=Math.round(n.z*127)
  l.col[i]=Math.round(c.r*ao*255);l.col[i+1]=Math.round(c.g*ao*255);l.col[i+2]=Math.round(c.b*(.84*ao+.16)*255)
  l.uv[i]=u;l.uv[i+1]=v;l.uv[i+2]=m;l.lot[q]=building+1
 }
 function quad(a,b,c,d,tint,m=0,w=1,h=1,ao=.84,u=0,v=0){
  if(tint===asphalt&&m===0)m=.125
  const l=tiers[lvl],n=l.vertices,co=color(tint)
  nm.crossVectors(tmp1.subVectors(b,a),tmp2.subVectors(c,a))
  if(nm.lengthSq()<1e-20)nm.crossVectors(tmp1.subVectors(c,a),tmp2.subVectors(d,a))
  if(nm.lengthSq()<1e-20)nm.set(0,1,0);else nm.normalize()
  vert(l,a,nm,co,ao,u,v,m);vert(l,b,nm,co,1,u,v+h,m)
  vert(l,c,nm,co,1,u+w,v+h,m);vert(l,d,nm,co,ao,u+w,v,m)
  tri(l,n,n+1,n+2);tri(l,n,n+2,n+3)
 }
 const polar=(a,r,y=0)=>new V(-870+r*C(a),y,-r*S(a))
 function frame(a,r){
  const ca=C(a),sa=S(a)
  return (x,y,z)=>new V(-870+(r+x)*ca+z*sa,y,-(r+x)*sa+z*ca)
 }
 function cap(points,tint,top=true,kind=0){
  if(top&&tint===asphalt&&kind===0)kind=.125
  let l=tiers[lvl],o=l.vertices,c=color(tint)
  nm.set(0,top?1:-1,0)
  for(let p of points)vert(l,p,nm,c,top?1:.57,0,0,kind)
  for(let i=1;i<points.length-1;i++)if(top)tri(l,o,o+i+1,o+i);else tri(l,o,o+i,o+i+1)
 }
 // Perimeter is oriented counterclockwise in the local X,Z plane.
 function prism(bot,top,tint,kind=0,roof=shell,base=false,ao=.67){
  feet.ground(bot,top,building)
  const glazing=kind>=2&&kind<=5
  if(glazing&&building>=0)skin?.glazed?.(bot,top,building,kind,tint)
  for(let i=0;i<bot.length;i++){
   let j=(i+1)%bot.length
   let w=Math.max(1,Math.round(bot[i].distanceTo(bot[j])/(glazing?2.03:2.76))),h=Math.max(1,Math.round((top[i].y-bot[i].y)/3.39))
   const shift=i*17+building*7
   quad(bot[i],top[i],top[j],bot[j],tint,kind===0&&building>=0?-1:kind,w,h,ao,glazing?((shift&15)+48*((building+1)%32)):0,glazing?(((building*11+8)&15)+128*Math.floor((building+1)/32)):0)
  }
  cap(top,roof,true,kind===1||kind===.285||kind===.363?kind:building>=0?-1:0);if(base)cap(bot,tint,false)
 }
 function plan(P,x,y,z,w,d,cut=0,tilt=0){
  const X=w/2,Z=d/2,p=(u,v)=>P(x+u,y+u*tilt,z+v)
  return cut>0?[p(-X+cut,-Z),p(X-cut,-Z),p(X,-Z+cut),p(X,Z-cut),p(X-cut,Z),p(-X+cut,Z),p(-X,Z-cut),p(-X,-Z+cut)]:
     [p(-X,-Z),p(X,-Z),p(X,Z),p(-X,Z)]
 }
 function block(P,x,y,z,w,h,d,co,mode=0,cut=0,top=co,bottom=false){
  prism(plan(P,x,y,z,w,d,cut),plan(P,x,y+h,z,w,d,cut),co,mode,top,bottom,.78)
 }
 // Small cast ribs, luminous rails and supports use a common extruded sweep.
 function bar(a,b,w,h,col,mode=0){
  const dir=b.clone().sub(a).normalize()
  const normal=new V(-dir.z,0,dir.x)
  if(normal.lengthSq()<.0001)normal.set(1,0,0)
  normal.normalize().multiplyScalar(w*.5)
  const up=dir.clone().cross(normal).normalize().multiplyScalar(h*.5)
  let aa=a.clone().add(normal).sub(up),bb=a.clone().add(normal).add(up),cc=a.clone().sub(normal).add(up),dd=a.clone().sub(normal).sub(up)
  const l=b.clone().sub(a),e=aa.clone().add(l),f=bb.clone().add(l),g=cc.clone().add(l),j=dd.clone().add(l)
  quad(aa,bb,f,e,col,mode);quad(bb,cc,g,f,col,mode);quad(cc,dd,j,g,col,mode);quad(dd,aa,e,j,col,mode)
  if(lvl>0){quad(e,f,g,j,col,mode);quad(aa,dd,cc,bb,col,mode)}
 }
 // Arc-length texture coordinates keep line dashes the same length through each bend.
 function strip(a,b,ri,ro,y,h,side,top,style=0,thick=0,sides=0){
  let n=Math.ceil((b-a)*ro/14)
  for(let j=0;j<n;j++){
   const u=mix(a,b,j/n),v=mix(a,b,(j+1)/n),r=(ri+ro)/2
   let p=polar(u,ri,y),q=polar(u,ro,y),e=polar(v,ro,y),f=polar(v,ri,y)
   if(style===6||style===7){
    const A=polar(u,r,y),B=polar(v,r,y),len=(v-u)*r
    quad(p,A,B,f,top,style,len,-(ro-r),1,u*r,ro-r);quad(A,q,e,B,top,style,len,ro-r,1,u*r,0)
   }else quad(p,q,e,f,top,style,(v-u)*r,1,1,u*r)
   if(h>0){
    let P=polar(u,ri,y-h),Q=polar(u,ro,y-h),E=polar(v,ro,y-h),F=polar(v,ri,y-h)
    quad(P,p,f,F,side,sides,(v-u)*ri,1,.66,u*ri)
    quad(E,e,q,Q,side,sides,-(v-u)*ro,1,.66,v*ro)
    if(thick)quad(P,F,E,Q,side)
    if(j===0)quad(P,Q,q,p,side)
    if(j===n-1)quad(E,F,f,e,side)
   }
  }
 }
 const blues=[0x91d2f5,0x91e2ff,0x91d0f7,0xf9faff,0xc1edff,0xb2c9fe,0x91efef,0x80b1da]
 const plum=[0x9dbaee,0xe2d5ff,0x95c4f9,0xbfdeff,0x70aacb,0x97cafd]
 const green=[0x76e7e3,0x87d4ff,0xb4fff3,0xe0fcfd,0xd0f4f6,0x68bfd9]
 const crowns=[0x25eceb,0xff465a,0xffb139,0x50ccff,0xff55a7,0x28f3bc]
 // Indigo cypress, copper cherry, pale plums, willow globes, fan palms and
 // clusters of hydrangeas. One shared canopy alpha texture gives all species
 // irregular silhouettes. Each palm frond follows a separate parabolic arc.
 function spray(P,x,y,z,w,h,hue=9){
  if(treeNursery?.addBed(P,x,y,z,w,h,hue,1))return
  for(let j=0;j<4;j++){
   const a=j*.5*pi+.18,dx=.09*S(a)*w,dz=-.09*C(a)*w
   const point=(u,v)=>P(x+C(a)*u*w*.5+dx,y+(v-.23)*h,z+S(a)*u*w*.5+dz)
   quad(point(-1,0),point(-1,1),point(1,1),point(1,0),shell,hue,1,1,.81)
  }
  const top=(p,q)=>P(x+p*w*.42,y+h*.39+q*.13,z+q*w*.42)
  quad(top(-1,1),top(1,1),top(1,-1),top(-1,-1),shell,hue,1,1,.82)
 }
 function tree(P,x,y,z,h=6,kind=0){
  if(y<10)cast(P,x,h*.75,z,h*.57,h*.57,true)
  if(treeNursery?.addTree(P,x,y,z,h,kind))return
  const bark=kind===3?0x805239:0x584c51
  const size=(kind===1?.046:.061)*h
  if(kind===3){
   prism(plan(P,x,y,z,size*1.16,size*1.16,size*.31),
    plan(P,x,y+h*.69,z,size*.71,size*.71,size*.19),bark,0,bark)
  }else block(P,x,y,z,size,h*.69,size,bark)
  if(kind===3){
   let spring=y+h*.73
   block(P,x,y+h*.637,z,size*.81,h*.114,size*.81,0x94a652,0,size*.21)
   for(let i=0;i<9;i++){
    const a=TAU*i/9+h,t=(i%3)/2,length=(.372+.085*t)*h
    const u=C(a),v=S(a),green=[0xcaf4a1,0xabf2ac,0x79ceaa][i%3]
    const point=(r,q)=>{
     const w=q*h*.113
     const rise=r*(.78-.31*t-.63*r-.056*t*r)*h
     return P(x+u*r*length-v*w,spring+rise+.25*w*S(a),z+v*r*length+u*w)
    }
    for(let j=0;j<3;j++){
     const s=j/3,e=(j+1)/3
     const A=point(s,-1),B=point(s,1),C=point(e,1),D=point(e,-1)
     quad(A,B,C,D,green,-.25,e-s,1,.86,s)
     quad(B,A,D,C,0x7bc88c,-.25,e-s,-1,.8,s,1)
    }
   }
  }else if(kind===1){
   for(let i=0;i<3;i++)spray(P,x,y+h*(.23+.211*i),z,h*(.51-.082*i),h*.46,12)
  }else if(kind===2||kind===4){
   const k=kind===2?10:11
   for(let side of [-1,1]){
    const top=new V(x+side*h*.181,y+h*(.55+side*.069),z+.071*h*side)
    bar(P(x,y+h*.32,z),P(top.x,top.y,top.z),size*.59,size*.64,bark)
    spray(P,top.x,top.y,top.z,h*.63,h*.47,k)
   }
   spray(P,x,y+h*.74,z,h*.52,h*.34,k)
  }else{
   const k=kind===5?13:9
   spray(P,x,y+h*.48,z,h*.86,h*.72,k)
   spray(P,x+h*.095,y+h*.58,z-.08*h,h*.71,h*.47,k)
  }
 }
 function blooms(P,x,y,z,length,hue){
  if(treeNursery?.addBed(P,x,y,z,.96,length,hue)){
   block(P,x,y,z,.94,.119,length,0x4b4937,0,.09,0x554d37)
   // Preserve the layout sequence for neighbouring planters.
   for(let j=0;j<Math.round(length/1.26);j++)floraRand()
   return
  }
  block(P,x,y,z,.96,.46,length,0x2b7052)
  const n=Math.round(length/1.26)
  for(let k=0;k<n;k++){
   let Z=z+((k+.5)/n-.5)*length,w=.83+.28*floraRand()
   const point=(u,v)=>P(x+.58*u,y+.657+v*.136,Z+w*v)
   quad(point(-1,1),point(1,1),point(1,-1),point(-1,-1),shell,hue,1,1,.91)
   for(let side of [-1,1]){
    let a=P(x+side*.5,y+.02,Z-.85*side),b=P(x+side*.50,y+.02,Z+.85*side)
    quad(a,a.clone().add(upFlower),b.clone().add(upFlower),b,shell,hue)
   }
  }
 }
 const upFlower=new V(0,.82,0)
 function sign(P,x,y,z,side,w,h,index){
  let p=(u,v)=>P(x,y+v*h,z+side*(u-.5)*w)
  quad(p(0,0),p(0,1),p(1,1),p(1,0),shell,8,-.988,.056,1,.994,1-(index%16+.955)/16)
 }
 function label(P,x,y,z,w,h,id,side=1){
  const p=(u,v)=>P(x,y+v*h,z+side*(u-.5)*w)
  quad(p(0,0),p(0,1),p(1,1),p(1,0),shell,16,-.492,.91/atlasRows*1024/2944,1,.496+id%2*.5,1-(Math.floor(id/2)+.955)/atlasRows*1024/2944)
 }
 function awning(P,x,y,z,w,id,reach=1.55){
  const tint=[0x37678f,0xc3534a,0xe9923d,0x4da994,0x4c87a5,0xcf7e70][id%6]
  const p=(n,v,b=0)=>P(x+reach*v,y-.46*v-b,z+w*(n/9-.5))
  for(let n=0;n<9;n++){
   const c=n%2?0xfff2cc:tint
   quad(p(n,0),p(n+1,0),p(n+1,1),p(n,1),c)
   quad(p(n,1,.26),p(n,1),p(n+1,1),p(n+1,1,.26),c)
   if(n===0||n===8){
    const j=n?9:0
    bar(p(j,0,.87),p(j,1,.19),.075,.07,marine)
   }
  }
  if(w>3.4){
   block(P,x+.10,y+.01,z,.21,1.25,w,navy)
   label(P,x+.22,y+.05,z,w-.15,1.17,id)
  }
 }
 // A display has a rear tray and four metal returns. Its mounting line can
 // lean with a wind-catcher or an airfoil. The front remains a single quad.
 function lightbox(P,x,y,z,nx,nz,w,h,id,lean=0,reach=.27){
  if(w<1.04||h<1.35)return
  if(skin){
   const origin=P(x,y,z)
   skin.bleed(origin,P(x+nx,y,z+nz).sub(origin),w,h,id,lean*nx)
  }
  const edge=Math.min(.24,w*.043),X=w*.5
  const p=(u,v,d)=>P(x+v*lean+nx*d-nz*u,y+v,z+nz*d+nx*u)
  const a=p(-X,0,reach),b=p(-X,h,reach),c=p(X,h,reach),d=p(X,0,reach)
  const base=(u,v)=>p(u,v,-.398),A=base(-X,0),B=base(-X,h),C=base(X,h),D=base(X,0)
  quad(a,b,c,d,0x122638)
  quad(A,B,b,a,0x34566c);quad(d,c,C,D,0x1f3450)
  quad(b,B,C,c,0x476582);quad(A,a,d,D,0x122436)
  const f=(u,v)=>p(u,v,reach+.069)
  quad(f(-X+edge,edge),f(-X+edge,h-edge),f(X-edge,h-edge),f(X-edge,edge),shell,-2-id,-1,1,1,1,0)
 }
 // Surveyed roofs used by the seven postal services keep their exact
 // elevation, including their lid thickness and access trunk placement.
 const postRoofs=new Set([12,221,251,44,297,361,123,129,150,499,139,570,397,427])
 // The angular opening around the trunk is kept low. The two flanking
 // groups and second row of the outer quays carry the taller silhouettes.
 const harbourHeights=[32,26,47,82,36,74,67,35,39,43,79,79,0,103,0,46,66,96,143,97,35,75,49,41,46]
 function civicHeight(index,r,H){
  if(postRoofs.has(index)||index===40)return H
  if(harbourHeights[index])return harbourHeights[index]
  const band=rng(index*40487+197314)()
  const inland=r===550||r===502||r===1072.5||r===1120.5
  const height=H*(inland?.92+.88*band:1.04+.56*band)
  return Math.max(H,Math.min(161,height))
 }
 const alloyBook=[0x4e687b,0x617485,0xa18e7a,0x809aaa,0x9eb5c0,0xc6c2b5,0x4e5868,0x99b7bd,0x65778c,0x96a0ae,0x484e62,0xa77969]
 const lightBook=[0xff482a,0xff4275,0xffb636,0x3de4e9,0x55fbd2,0x9684ff,0xff44a8,0x39cfff]
 const flagship=new Map([[0,3],[2,8],[3,1],[6,4],[8,10],[11,2],[13,5],[18,0],[19,7],[21,13]])
 const frontages=[]
 // Raised, chamfered planters. Four closed loops form the precast sides,
 // coping and reveal; the planting surface sits 15 cm below the lip.
 function roofBed(P,x,y,z,w,d,soil,finish,cut=.56){
  const ring=(h,r)=>plan(P,x,y+h,z,w-2*r,d-2*r,cut-.586*r)
  const base=ring(0,.055),edge=ring(.76,0),inside=ring(.76,.18),earth=ring(.61,.18)
  const apron=building<0?ring(.014,-.218):null,toe=apron&&ring(.014,.054)
  for(let i=0;i<8;i++){
   const j=(i+1)%8
   if(apron)quad(toe[j],apron[j],apron[i],toe[i],shell,0,1,1,.57)
   quad(base[i],edge[i],edge[j],base[j],finish,0,1,1,.53)
   quad(edge[i],inside[i],inside[j],edge[j],shell,0,1,1,1)
   quad(earth[j],inside[j],inside[i],earth[i],finish,0,1,1,.34)
  }
  cap(earth,soil)
 }
 function roofCrown(P,x,y,z,w,h,seed){
  if(!treeNursery)return spray(P,x,y+.18*h,z,w,h,seed%3?9:13)
  const kind=[0,1,1,0,5,0,2,1,0,1,5][seed%11]
  treeNursery.addRoofPlant(P(x,y,z),w,h,kind)
  for(const j of [-1,1]){
   const a=seed*1.62
   treeNursery.addRoofPlant(P(x+.47*j*C(a),y,z+.44*j*S(a)),.86,.41+.18*S(a+j),seed%7===0?5:1,true)
  }
 }
 function tower(a,r,w,d,H,seedam,tint,light,face,landmark){
  building=buildingCount++
  const variant=rng(Math.imul(building+41,2654435761)),id=building
  const P=frame(a,r),cc=choose(alloyBook),co=choose(tint)
  const b=6.12,podium=H>80?rand(8,13):rand(4,8),y=b+podium,h=civicHeight(id,r,H)-podium
  frontages.push({a,r,w,d,podium,id,face})
  cast(P,0,h+podium,0,w+2.8,d+2.8)
  if(variant()<.58)light=lightBook[Math.floor(variant()*lightBook.length)]
  const cut=Math.min(w,d)*.135
  const design=landmark?8:choose(H<31?[0,0,5,2,6]:H<53?[0,1,5,2,6,7,7,7,7,9]:[0,1,2,3,4,5,6,7,7,8,8,9,8,7,9])
  const glass=choose([2,2,3,4,5])
  const pr=(X,Y,Z,W,D,C,T)=>plan(P,X,Y,Z,W,D,C,T)
  const box=(...args)=>block(P,...args)
  const ledge=(X,Y,Z,W,D,C,t=cc,hh=1.35,kind=0)=>box(X,Y,Z,W,hh,D,t,kind,C,t,true)
  const feature=flagship.get(id),poster=feature??(variant()<.62?Math.floor(variant()*8):8+Math.floor(variant()*16))
  const advert=feature!==undefined||variant()<(r===602||r===1020.5?.64:.43),blade=8+Math.floor(variant()*16)
  const banner=(x,z,nx,nz,lo,span,maxW,art=poster,lean=0,reach=.3)=>{
   const prev=lvl
   // Bridges approach along Z at 23–36 m. Keep the entire frame above
   // the bridge roof, including at buildings without a neighbour yet.
   if(nz!==0&&H>49&&lo<39.4){span-=39.4-lo;lo=39.4}
   let ratio=art<8?2.25:art<24?6.15:.258
   const W=Math.min(maxW,span/ratio),height=W*ratio
   if(height<2.6||W<1.51)return
   const off=(span-height)*.55
   lvl=height>9.5?0:1
   lightbox(P,x+off*lean,lo+off,z,nx,nz,W,height,art,lean,reach)
   lvl=prev
  }
  // Sloping skins have a straight centre seam. Sample both ends of it
  // after applying the local floor tilt, then inset at the two cap bands.
  const slopeBoard=(A,B,W,art=poster)=>{
   const k=(B[0]-A[0])/(B[1]-A[1])
   banner(A[0]+k*.88,0,face,0,A[1]+.88,B[1]-A[1]-3.62,W,art,k,.48)
  }
  // The side keeping the original service spine is opposite the display.
  // Slat and rib endpoints are evaluated from the same wall sections.
  const serviceSeam=(x,Z,Y,width,height,nx,lit)=>{
   const a=(u,v,o)=>P(x+nx*o,Y+v*height,Z+u*width*nx)
   quad(a(-.5,0,.044),a(-.5,1,.044),a(.5,1,.044),a(.5,0,.044),0x8196a7,-1.25)
   bar(a(-.54,0,.105),a(-.54,1,.105),.245,.271,cc)
   if(lit){
    bar(a(.52,.155,.11),a(.52,.81,.11),.176,.173,light,1)
    skin?.emitter?.(id,a(.52,.155,.174),a(.52,.81,.174),light,.62,.95)
   }
  }
  lvl=0
  box(0,b,0,w+2.3,podium,d+2.4,co,3,0,navy)
  lvl=1;ledge(0,y-.78,0,w+3.2,d+3.12,0,cc,1.02)
  lvl=2
  const streetShop=random()<.48,shopEntry=streetShop&&podium>=5.77
  frontages.at(-1).entry=shopEntry
  if(shopEntry){
   // Leave the lower storey open across the actual doorway. A single kerb
   // slab used to continue 78 centimetres up the shop glazing.
   const mouth=1.389,depth=d*.5+1.7
   box(-face*.272,b+.02,0,w+2.856,.82,d+3.4,navy)
   for(let side of [-1,1]){
    box(face*(w*.5+1.428),b+.02,side*(depth+mouth)*.5,.544,.82,depth-mouth,navy)
    box(face*(w*.5+1.29),b+.84,side*1.44,.224,podium-.84,.129,cc)
   }
  }else box(0,b+.02,0,w+3.4,.82,d+3.4,navy)
  for(let i of [-1,1]){
   if(!shopEntry||i!==face)box(i*(w/2+1.28),b,0,.38,podium,d*.19,cc)
   for(let j of [-1,1])box(i*(w/2+.94),b+.62,j*(d/2+.94),1.24,podium-.54,1.05,cc)
  }
  // Slab channel at the roof edge, luminous after dusk; facade signs follow street orientation.
  box(face*(w/2+1.28),y-1.71,0,.5,.41,d+2.2,light,1)
  const frontage=q=>P(face*(w/2+1.531),y-1.505,q*(d*.5+1.095))
  skin?.emitter?.(id,frontage(-1),frontage(1),light,1.243,2.12)
  if(id%3!==1){
   lvl=1
   const side=id%2?1:-1
   const width=Math.min(14.7,w*.75),height=Math.min(width*.25,podium-1.76)
   lightbox(P,0,b+.82,side*(d*.5+1.2),0,side,width,height,blade+16)
   glowFloor(P(0,b,side*(d*.5+3)),8.4,id%2)
   lvl=2
  }
  if(streetShop){
   const shop=(x,y,z)=>P(face*x,y,face*z),X=w/2+1.16
   glowFloor(shop(X+1,b,0),6.6,seedam%2)
   if(podium>=5.77){
    const width=Math.min(11.4,d*.57)
    awning(shop,X,b+3.38,0,width,11+(seedam+Math.floor(r))%13)
    block(shop,X+.087,b+.02,0,.19,2.76,2.758,navy)
    block(shop,X+.321,b+.02,0,.43,.033,2.757,0x6e8287)
    block(shop,X+.279,b+.057,0,.061,.033,2.482,0xc6c9c4)
    for(let side of [-1,1]){
      block(shop,X+.21,b+.084,.638*side,.078,2.431,1.213,0x29768c,-1.47)
      block(shop,X+.281,b+.088,side*1.284,.141,2.53,.069,0x7a898e)
      block(shop,X+.256,b+.135,.63*side,.034,.164,1.243,0x405967)
      block(shop,X+.259,b+1.31,.63*side,.024,.038,1.192,ice)
      block(shop,X+.351,b+.915,.149*side,.041,.528,.041,0xf0ba68)
      for(let y of [.95,1.41])block(shop,X+.304,b+y,.149*side,.11,.034,.034,0xd5b08a)
    }
    block(shop,X+.282,b+2.49,0,.184,.113,2.621,0x354652)
    block(shop,X+.28,b+2.635,0,.152,.043,1.873,0xffe09b,1)
    skin?.emitter?.(id,shop(X+.366,b+2.64,-.931),shop(X+.366,b+2.64,.931),0xffcc7a,.72,.81)

    block(shop,X+.287,b+.09,0,.117,2.439,.048,ice)
   }else{
    box(face*(w/2+1.68),b+2.51,0,.67,1.21,d*.64,navy)
    label(P,face*(w/2+2.04),b+2.55,0,d*.61,1.14,11+seedam%13,face)
   }
  }
  lvl=0
  let tx=0,tz=0,roof=y+h
  if(design===7){
   // Habitat garden stacks are split by ventilated slots. The balconies move
   // towards the lagoon on alternate levels, following the tides below them.
   let levels=clamp(Math.floor(h/17),2,5)
   const stone=choose([0x9c8272,0x85b3ab,0x8495ad,0xc1b8a2])
   const rail=choose([0x48cbbb,0x7c93cd,0xff9170,0x189ac1])
   for(let n=0;n<levels;n++){
    let t=n/levels,X=face*w*(n%2?.11:-.075),Y=y+t*h,Z=d*.12*(.5-(n%2))
    let W=w*(.83-.13*t),D=d*(.88-.15*t),hh=h/levels
    let over=Y+hh-2.21
    lvl=0
    box(X,Y,Z,W,hh,D,co,3,0,cc)
    ledge(X,over,Z,W+4,D+4,0,stone,2.4)
    if(n===(levels>=3?1:0)&&advert){
     const pos=Z+D*.132
     const ad=hh<18?blade+16:poster
     banner(X+face*W*.5,pos,face,0,Y+.46,hh-3.46,D*.51,ad)
    }
    lvl=1
    ledge(X,over-.58,Z,W+3.85,D+3.85,0,n%2?light:rail,.69,n%2?1:0)
    box(X+face*W*.48,Y,Z-D*.3,W*.12,hh-1.9,D*.34,stone)
    box(X+face*W*.54,Y,Z-D*.34,.29,hh-2.2,D*.069,rail)
    if(n%2===0)serviceSeam(X+face*W*.54,Z-D*.247,Y+.37,D*.085,hh-3.25,face,false)
    if(n%2||n===levels-1){
     let edge=X+face*(W*.5+1.13)
     if(n===levels-1){
      roofBed(P,edge,over+2.4,Z,1.71,D+.82,0x455637,stone,.28)
      for(let j=-1;j<2;j++)roofCrown(P,edge,over+3.01,Z+j*D*.31,1.68,2.58,id*8+j+1)
     }else{
      box(edge,over+2.41,Z,1.76,.77,D+.82,0x247e58)
      for(let j=-1;j<2;j++)spray(P,edge,over+3,Z+j*D*.31,4.57,3.37,n%2?13:9)
     }
    }
    tx=X;tz=Z
   }
  }else if(design===8){
   // Wind-catcher pairs with folded cooling vanes and a luminous seam.
   const gloss=choose([0x4cbfbb,0x82d3cf,0xadbfec,0x60ddfb,0xe8d4fb])
   const fx=face*w*.29
   const sections=[[0,0,.86,1,0],[.34,.18,.95,.94,.09],[.7,.54,.68,.81,-.08],[1,1,.38,.49,-.61]]
   const rim=(n,u=0,k=1)=>{
    let [v,b,X,Z,slope]=sections[n]
    return pr(fx*b,y+h*v+u,0,w*X*k,d*Z*k,.10*Math.min(w,d),face*slope)
   }
   if(advert||landmark){
    const n=h>76?1:0
    const data=k=>{
     let [v,off,X,Z,slope]=sections[k]
     return [fx*off+face*w*X*.5,y+h*v+w*X*.5*slope]
    }
    slopeBoard(data(n),data(n+1),d*.49)
   }
   for(let k=0;k<3;k++){
    lvl=0;prism(rim(k),rim(k+1),k===1?gloss:co,4)
    if(k<2){
     lvl=1
     prism(rim(k+1,-1.33,1.06),rim(k+1,.38,1.06),ice,0,shell,true)
     prism(rim(k+1,-2.06,1.035),rim(k+1,-1.37,1.035),light,1,light,true)
    }
   }
   lvl=0
   for(let j of [-1,1]){
    const wing=(n)=>{
     let [v,b,X,Z,slope]=sections[n],end=n===3
     return pr(fx*b+.053*w*face,y+h*v+(end?(j===1?.10:-.045)*h:0),j*d*(end?.19:.44)*Z,w*(end?.286:.54),d*(end?.255:.25),0,end?-.76*face:0)
    }
    for(let k=0;k<3;k++)prism(wing(k),wing(k+1),cc,0,cc)
    lvl=1
    const line=(k,u,o=0)=>{
     const [v,b,X,Z]=sections[k],end=k===3,x=u*w*(end?.286:.54)
     return P(fx*b+.053*w*face+x,y+v*h+(end?(j===1?.10:-.045)*h-.76*face*x:0),
       j*(d*((end?.19:.44)*Z+(end?.1275:.125))+o))
    }
    for(let k=0;k<3;k++){
     const lamp=id%3===1?amber:light
     bar(line(k,.313*face,.04),line(k+1,.313*face,.04),.727,.84,lamp,1)
     const left=face*-.124+.211*j,right=face*-.124-.211*j
     quad(line(k,left,.075),line(k+1,left,.075),line(k+1,right,.075),line(k,right,.075),0x9ab5b8,-1.25)
     bar(line(k,-.398*face,.12),line(k+1,-.398*face,.12),.39,.46,navy)
     if(k===1&&id%2===0)bar(line(k,.174*face,.11),line(k+1,.174*face,.11),.182,.22,lamp,1)
    }
    lvl=0
   }
   prism(rim(3,-.9,1.07),rim(3,1.46,1.07),shell,0,shell,true)
   tx=fx;tz=0
  }else if(design===9){
   // Research observatories have a compact hub underneath two cantilevered decks.
   const ring=(yy,k,tilt=0)=>Array.from({length:12},(_,i)=>P(w*.5*C(i*pi/6)*k,yy+tilt*S(i*pi/6),d*.5*S(i*pi/6)*k))
   let t=roof-h*.29
   prism(ring(y,.83),ring(t,.61),0xd4fff8,3)
   for(let i=0;i<4;i++){
    let theta=(i+.5)*pi/2
    bar(P(.32*w*C(theta),y,.32*d*S(theta)),P(.36*w*C(theta),t+1,.36*d*S(theta)),2.4,2.25,shell)
   }
   const elev=Math.min(4,h*.068)
   prism(ring(t-.2,.57),ring(t+h*.088,1.17,elev),cc,0,cc,true)
   prism(ring(t+h*.088,1.17,elev),ring(roof-3,.94,elev),choose([0xffcfb7,0xd1c4fb,0xb8ffe6]),3)
   prism(ring(roof-3,1.02,elev),ring(roof,1.02,elev),shell,0,shell,true)
   lvl=1
   prism(ring(t+h*.088,1.19,elev),ring(t+h*.088+.98,1.2,elev),light,1)
   prism(ring(roof-.43,1.06,elev),ring(roof+.37,1.06,elev),light,1)
   prism(ring(roof-elev,.63),ring(roof+3,.52),navy,0,slate)
   prism(ring(roof+3,.52),ring(roof+5,.44),ice,0,cc)
   roof+=5
  }else if(design===4){
   // Asymmetric airfoil towers. Two structural blades taper to a luminous crown.
   const bend=rand(-.16,.16)*w,topW=w*rand(.52,.74),topD=d*rand(.52,.79)
   const angle=face*rand(.11,.34)
   const profiles=[[0,0,w,d,0],[h*.43,-bend*.35,w*.98,d*.88,0],[h,bend,topW,topD,angle]]
   const section=(v,dy=0,sc=1)=>pr(v[1],y+v[0]+dy,0,v[2]*sc,v[3]*sc,cut,v[4])
   if(advert){
    const data=k=>{
     let [dy,x,X,Z,slope]=profiles[k]
     return [x+face*X*.5,y+dy+face*X*.5*slope]
    }
    slopeBoard(data(0),data(1),d*.57)
   }
   for(let k=0;k<2;k++)prism(section(profiles[k]),section(profiles[k+1]),co,glass,marine)
   prism(section(profiles[2],-.9,1.09),section(profiles[2],1.3,1.1),cc,0,cc,true)
   tx=bend;roof+=angle*bend
   for(let j of [-1,1]){
    const shaft=(v,k)=>pr(v[1]+v[2]*.11*face,y+v[0]+k, j*v[3]*.451,v[2]*.381,v[3]*.172,0,0)
    for(let k=0;k<2;k++){
     const p=profiles[k],q=profiles[k+1],lift=k?(j===1?h*.052:h*-.073):0
     prism(shaft(p,0),shaft(q,lift),cc,0,cc)
     lvl=1
     bar(P(p[1]+p[2]*.18*face,y+p[0],j*p[3]*.54),
         P(q[1]+q[2]*.18*face,y+q[0]+lift,j*q[3]*.54),1,1,light,1)
     lvl=0
    }
   }
   lvl=1
   const rod=P(bend+face*topW*.525,roof,0),heel=P(-bend*.35+face*w*.495,y+h*.43,0)
   bar(heel,rod,1.7,3.4,cc);bar(P(-bend*.35+face*w*.545,y+h*.43,0),P(bend+face*(topW*.55+.64),roof,0),.75,1.2,light,1)
  }else if(design===3){
   const ring=(y,k)=>Array.from({length:12},(_,i)=>P(w*.5*C(i*pi/6)*k,y,d*.5*S(i*pi/6)*k))
   prism(ring(y,1),ring(roof,.84),co,glass)
   prism(ring(roof-1,.92),ring(roof+.66,.92),cc,0,cc,true)
   lvl=1
   let n=Math.max(2,Math.ceil(h/15))
   for(let k=1;k<n;k++){
    const Y=y+k/n*h,scale=1.08-.16*k/n
    prism(ring(Y-1,scale),ring(Y+.3,scale),k%3?cc:light,k%3?0:1,cc,true)
   }
   box(0,roof+.66,0,w*.47,4,d*.61,co,2,cut,cc)
   roof+=4.66
  }else if(design===5||design===0){
   // Apartments with inset penthouses; deep eaves form sunny roof terraces.
   let count=design===5?3:2
   for(let j=0;j<count;j++){
    let f=j/count,zsign=seedam%2?1:-1
    tx=w*.176*f*face;tz=d*.175*f*zsign
    let W=w*(1-.45*f),D=d*(1-.52*f),Y=y+f*h,F=Y+h/count
    lvl=0;box(tx,Y,tz,W,h/count,D,co,j%2?5:glass,0,cc)
    if(j===0&&advert){
     const art=h/count<12?blade+16:poster
     banner(tx+face*W*.5,tz,face,0,Y+.53,h/count-2.3,D*.8,art)
    }
    if(j===count-1&&h>46&&id%3===2)
     banner(tx,tz-zsign*D*.5,0,-zsign,Y+.42,h/count-2.16,W*.76,blade)
    lvl=1;ledge(tx,F-.76,tz,W+1.62,D+1.61,0,cc,1.26)
    if(j===0)ledge(tx,F-1.52,tz,W+1.2,D+1.12,0,light,.66,1)
    if(id%4!==1)serviceSeam(tx-face*W*.5,tz-D*.28,Y+.59,D*.192,h/count-2.42,-face,id%3===1)
    if(design===5&&id%3!==0){
     for(let k of [-1,1])box(tx+face*W*.504,Y+.28,tz+k*D*.444,.49,h/count-1.22,.47,cc)
    }
    lvl=2
    if(j<count-1){
     box(tx-face*(W*.49-1.09),F+.5,tz,2.12,.66,D*.93,0x376673)
     for(let m=0;m<3;m++)spray(P,tx-face*(W*.49-.64),F+1.29,tz+(m-1)*D*.31,2.31,1.92,seedam%3?9:14)
    }
   }
  }else{
   let round=design===6?cut:0
   box(0,y,0,w,h,d,co,glass,round,cc)
   if(advert){
    if(design===2)banner(face*w*.5,-d*.228,face,0,y+.79,h-3.27,d*.445)
    else if(design===1)banner(face*w*.5,0,face,0,y+.76,h-3.33,d*.711,poster,0,.97)
    else banner(face*w*.5,0,face,0,y+.76,h-3.33,d*.57)
   }
   if(design===1||id%3===0){
    const side=(id%2||design===2)?-1:1
    banner(0,side*d*(design===1?.51:.5),0,side,y+.7,h-3.18,w*(design===6?.61:.77),id%4===1?(id%8):blade,0,design===1?.92:.31)
   }
   if(design===2){
    box(face*w*.46,y,d*.183,w*.17,h+3,d*.309,cc)
    lvl=1;box(face*w*.548,y+3,d*.183,.31,h,d*.123,navy)
    box(face*(w*.548+.18),y+h*.37,d*.183,.23,h*.63,d*.048,light,1)
   skin?.emitter?.(id,P(face*(w*.548+.295),y+h*.37,d*.183),P(face*(w*.548+.295),roof,d*.183),light,.96,1.13)
    serviceSeam(face*w*.545,d*.096,y+.5,d*.066,h-1.52,face,false)
    serviceSeam(face*w*.545,d*.279,y+.5,d*.065,h-1.48,face,id%2===1)
    for(let k of [-1,1])box(w*.22*k,y,d*.49,w*.08,h+2,d*.09,cc)
   }else if(design===6){
    lvl=1
    for(let k of [-1,1])for(let m of [-1,1])
     box(k*(w*.5-cut*.43),y,m*(d*.5-cut*.43),cut*.69,h+2,cut*.69,cc)
    serviceSeam(-face*w*.5,-d*.16,y+2.38,d*.21,h-4.4,-face,true)
   }else{
    lvl=1
    for(let z of [-1,1])box(0,y,d*.46*z,w+1.1,h+1,d*.10,cc)
    for(let k=1;k<h/16;k++)ledge(0,y+k*16,0,w+1.25,d+1.25,0,cc,.85)
    for(let z of [-1,1])serviceSeam(face*w*.5,d*.381*z,y+1.58,d*.036,h-3.7,face,z>0)
   }
   lvl=1
   ledge(0,roof-.84,0,w+1.2,d+1.32,round,cc,1.56)
   ledge(0,roof-1.52,0,w+.92,d+.92,round,light,.58,1)
   if(design!==6&&h>45){
    const Y=roof-6.65
    box(-face*(w*.5+.51),Y,0,1.4,4.5,d*.88,marine)
    lightbox(P,-face*(w*.5+1.21),Y+.09,0,-face,0,d*.849,4.32,blade+16)
   }
  }
  lvl=1
  if(design!==8&&design!==4){
   if((seedam%3===1||design===7)&&design!==9){
    // Two planted strips flank the service core, clear of both vent banks.
    // Seat them on the actual coping height of each family of roofs.
    const deck=roof+(design===7?.19:design===3?0:design===5||design===0?.5:.72)
    for(const side of [-1,1]){
     const n=side===1?3:2,span=w*(design===3?.272:n===3?.38:.29)
     const X=tx+(n===3||design===3?0:face*w*.042),Z=tz+side*d*.209
     roofBed(P,X,deck,Z,span,d*.109,0x4c633c,id%2?ice:0xb8c5bb,.34)
     for(let j=0;j<n;j++){
      const high=1.86+.86*(1+C(id+j*2+side))
      roofCrown(P,X+span*((j+.5)/n-.5),deck+.61,Z,Math.min(span/n*1.08,d*.081),high,id*5+j+(side===1?2:0))
     }
    }
    box(tx,deck,tz,w*.23,roof+5.07-deck,d*.27,water)
    box(tx,roof+5.07,tz,w*.27,1.04,d*.29,shell,0,0,shell,true)
    // Maintenance access faces the aisle between the beds and the vents.
    lvl=2
    const service=(side,x,y,z,W,H,tint,mode=-1)=>{
     const pt=(u,v)=>P(tx+side*(w*.115+x),deck+y+H*v,tz+side*(z+W*u))
     quad(pt(-.5,0),pt(-.5,1),pt(.5,1),pt(.5,0),tint,mode)
    }
    service(face,.016,0,0,1.37,2.43,navy)
    service(face,.038,.04,0,1.16,2.29,0x80938f,0)
    service(face,.049,.87,.414,.142,.232,0x273e46)
    box(tx+face*(w*.115+.08),deck+.968,tz+face*.37,.081,.049,.215,0xfce2a6)
    service(face,.059,2.54,0,.73,.081,0xffd89b,1)
    for(const s of [-1,1])service(s,.019,2.91,0,d*.194,.9,0x92aeaf,-1.25)
    lvl=1
   }else{
    box(tx,roof+.1,tz,w*.38,3.31,d*.39,slate,0,0,ice)
    box(tx,roof+2.34,tz,w*.39,.62,d*.407,light,1)
   }
  }else{
   box(tx,roof-3,tz,w*.126,5.51,d*.134,ice)
   box(tx,roof+2.51,tz,w*.127,.65,d*.135,light,1)
  }
  if(H>64&&random()<.64||landmark){
   let ht=rand(5,13)+(landmark?6:0)
   box(tx,roof+3.29,tz,1.24,ht*.43,1.25,shell)
   box(tx,roof+3.29,tz,.42,ht,.42,ice)
   box(tx,roof+3+ht,tz,1.04,1.33,1.04,0xff6344,1)
   const mast=roof+3.29
   if(id%3){
    box(tx,mast+ht*.34,tz,2.67,.29,.93,navy)
    box(tx+.964,mast+ht*.56,tz,2.43,.26,.59,slate)
    box(tx+1.66,mast+ht*.49,tz,.147,ht*.365,.184,ice)
    box(tx+1.66,mast+ht*.854,tz,.291,.374,.34,0xff3c25,1)
   }
  }
  lvl=2
  if(design!==4&&design!==8&&seedam%3!==1&&design!==7)for(let j=-1;j<=1;j++)box(tx+w*.096*j,roof+3.47,tz,w*.069,.32,d*.29,navy)
  if(design!==4&&design!==3&&design!==8){
   for(let j of [-1,1]){
    let q=tx+j*w*.25
    const foot=design===7?.19:.48
    box(q,roof+foot,tz,w*.08,1.6-foot,d*.44,ice)
    box(q,roof+1.6,tz,w*.063,.12,d*.4,0x28577a)
    for(let i of [-1,0,1])box(q,roof+1.72,tz+d*.108*i,w*.067,.07,.1,ice)
   }
  }
  if(!postRoofs.has(id)&&id!==40)skin?.equipment?.(P,id,tx,roof,tz,w,d,design,seedam)
  building=-1
  lvl=0
 }
 // The same station coordinates drive deck edges, road paint, lane lips and
 // planting exclusions. All radial and orbital roads meet at 6.22 m.
 const roadY=6.22, expressY=14.08, halfRoad=4.77, highWidth=8.12
 const twoWay=[31,89,190,237],mainRadius=5
 const floraRand=rng(25279),greenPick=a=>a[Math.floor(a.length*floraRand())]
 const interchanges=[[],[]]
 function paintLines(P,x,z,w,d,y=roadY+.005,col=shell){
  quad(P(x-w/2,y,z+d/2),P(x+w/2,y,z+d/2),P(x+w/2,y,z-d/2),P(x-w/2,y,z-d/2),col,col===asphalt?.125:.187,1,1,1)
 }
 function roadInk(a,b,w,col=shell){
   const u=new V(a.z-b.z,0,b.x-a.x).normalize().multiplyScalar(w*.5)
   quad(a.clone().add(u),b.clone().add(u),b.clone().sub(u),a.clone().sub(u),col,.187,1,1,1)
 }
 function arrow(P,x,z,dir,y){
  paintLines(P,x,z,.22,2.56,y)
  for(let j of [-1,1])roadInk(P(x,y+.0007,-1.47*dir+z),P(x+.85*j,y+.0007,z-.2*dir),.235)
 }
 function openRail(a,b,r,y){
  const A=polar(a,r,y),B=polar(b,r,y)
  bar(A,B,.47,.82,ice)
  A.y=B.y=y+.385;bar(A,B,.48,.18,cyan,1)
  if(lvl===1){
   lvl=2
   A.y=B.y=y+.86;bar(A,B,.12,.115,navy)
   bar(A,polar(a,r,y+.37),.11,.11,navy)
   bar(B,polar(b,r,y+.37),.11,.11,navy)
   lvl=1
  }
 }
 function expressWorks(a,b,r,f,name,connection){
  const n=Math.ceil((b-a)*r/35)
  for(let i=0;i<n;i++){
   let t=mix(a,b,(i+.5)/n)
   if(f<0)for(let stop of [316,1630,3000,4390]){
    const angle=stop/870,dist=(t-angle)*r
    if(Math.abs(dist)<13)t=angle+Math.sign(dist||1)*13/r
   }
   // The six bridge and four station axes need an unobstructed crossing
   // below the deck. Keep even the diagonal abutments outside this gap.
   if(connection){
    const mid=(a+b)*.5,dist=(t-mid)*r
    if(Math.abs(dist)<16.2)t=mid+Math.sign(dist||1)*16.2/r
   }
   const P=frame(t,r)
   lvl=0
   block(P,0,-1,0,4.3,12.32,3.25,slate)
   lvl=1
   for(let m of [-1,1])bar(P(0,6.32,0),P(m*5.4,12.69,0),1.94,2.21,ice)
   block(P,0,-.76,0,5.46,2.01,4.52,marine)
   block(P,0,1.26,0,5.78,.44,4.78,ice)
   block(P,-f*2.17,2.2,0,.19,4.89,1.42,navy)
   block(P,-f*2.31,2.62,0,.16,3.89,.46,cyan,1)
   for(let j of [-1,1]){
    bar(P(-f*1.1,4,0),P(-f*1.1,11.39,8.5*j),1.31,1.28,slate)
    bar(P(-f*1.2,7,0),P(-f*1.2,11.39,5.85*j),1.38,.73,ice)
   }
   lvl=2
   const x=-7.857*f
   if(Math.abs(t-(a+b)/2)*r>3){
    block(P,x,14.87,0,.24,5.93,.26,navy)
    bar(P(x,20.73,0),P(x*.72,21.74,0),.2,.21,ice)
    block(P,x*.58,21.67,0,2.5,.24,.63,0xfff7db,1)
   }
  }
  lvl=2
  const G=frame((a+b)*.5,r)
  for(let j of [-1,1])block(G,j*7.85,14.87,0,.3,6.4,.39,ice)
  block(G,0,21.19,0,16.15,.34,.79,navy)
  block(G,0,19.46,0,13.26,1.82,.32,marine)
  for(let side of [-1,1]){
   let q=(u,v)=>G(side*(.5-u)*12.84,19.63+1.46*v,side*.171)
   quad(q(0,0),q(0,1),q(1,1),q(1,0),shell,8,-.988,.056,1,.994,1-(name%16+.955)/16)
   arrow(frame((a+b)*.5-.009*side,r),side*5.3,0,side,expressY+.005)
  }
  lvl=0
 }
 // Starting on the curb line, a lane opens to 4.62 metres. Height only
 // changes once the gore is clear. At the other end it tapers into the
 // frontage road. The second ramp is its inbound counterpart.
 function slipLane(mid,sign,f,radius,extent){
  const A=mainRadius+highWidth,B=twoWay[0]-halfRoad,W=4.62
  const angle=t=>mid+sign*mix(extent,14/radius(31),t)
  const ease=t=>t*t*(3-2*t)
  const profile=t=>{
   let slide=clamp((t-.2)/.60,0,1)
   let x=mix(A,B-W,ease(slide))
   const open=u=>1-Math.pow(1-clamp(u,0,1),1.6)
   const grade=u=>u<.15?u*u/.255:u>.85?1-(1-u)*(1-u)/.255:(u-.075)/.85
   let near=x+W*(1-open((1-t)*5)),far=x+W*open(t*5)
   return {angle:angle(t),near,far,y:mix(expressY,roadY,grade(slide))}
  }
  const N=20
  let knots=Array.from({length:N+1},(_,i)=>profile(i/N))
  function point(k,d,dy=0){return polar(k.angle,radius(d),k.y+dy)}
  for(let i=0;i<N;i++){
   const [a,b]=sign>0?[knots[i+1],knots[i]]:[knots[i],knots[i+1]]
   let inner=f>0?'near':'far',outer=f>0?'far':'near'
   let p=point(a,a[inner]),q=point(a,a[outer]),u=point(b,b[outer]),v=point(b,b[inner])
   lvl=0
   // A taper tip needs a triangle with non-coincident first three points.
   if(p.distanceToSquared(q)<.00001)quad(q,u,v,p,asphalt,0,1,1,1)
   else quad(p,q,u,v,asphalt,0,1,1,1)
   let P=point(a,a[inner],-.93),Q=point(a,a[outer],-.93),U=point(b,b[outer],-.93),V0=point(b,b[inner],-.93)
   quad(P,V0,U,Q,slate)
   quad(P,p,v,V0,ice);quad(U,u,q,Q,ice)
   lvl=1
   // Never cross an open taper with a curb or a luminous guide.
   for(let edge of ['near','far']){
    if(edge==='near'?i<4:i>=16)continue
    let a1=point(a,a[edge],.28),a2=point(b,b[edge],.28)
    bar(a1,a2,.31,.67,ice)
    a1.y+=.34;a2.y+=.34;bar(a1,a2,.27,.14,cyan,1)
    if(i>1&&i<18){
     let lateral=edge==='near'?.36:-.36
     bar(point(a,a[edge]+lateral,.024),point(b,b[edge]+lateral,.024),.12,.026,shell)
    }
   }
   if(i===5||i===9||i===13){
    let state=knots[i],r=radius((state.near+state.far)*.5)
    if(state.y>roadY+1.27){
     let p=frame(state.angle,r)
     block(p,0,5.92,0,1.61,state.y-6.76,1.8,slate)
     block(p,0,state.y-1.26,0,3.57,.39,2,ice)
    }
   }
  }
  // Direction arrows sit on the grade, including both climb and descent.
  lvl=1
  const orient=f*sign
  for(let [base,tip] of [[7,8],[12,13]]){
   const lower=knots[orient>0?tip:base],upper=knots[orient>0?base:tip]
   let stroke=(progress,side)=>point(lower,(lower.near+lower.far)*.5+side,.041).lerp(point(upper,(upper.near+upper.far)*.5+side,.041),progress)
   bar(stroke(.1,0),stroke(.88,0),.25,.025,shell)
   for(let m of [-1,1])bar(stroke(.88,0),stroke(.56,m*.74),.24,.024,shell)
  }
  const sorted=(a,b)=>[Math.min(a,b),Math.max(a,b)]
  lvl=0
  return {high:sorted(angle(0),angle(.2)),low:sorted(angle(.8),angle(1)),knots}
 }
 function orbitRoad(mid,da,half,d,f,radius,ramps,exit,connection,hospital){
  const high=d===mainRadius,r=radius(d),a=mid-da*.5,b=mid+da*.5
  const h=high?expressY:roadY,w=high?highWidth:halfRoad
  const apertures=(d===31||high)?ramps.map(p=>p[high?'high':'low']):[]
  const points=[a,b,mid-half,mid+half]
  if(d===89&&hospital!==undefined)for(let side of [-1,1]){
   const gate=[29.88,36.14].map(z=>hospital+side*Math.asin(z/(r+f*w))).sort((p,q)=>p-q)
   points.push(...gate);apertures.push(gate)
  }
  if(!high)points.push(mid-10.8/r,mid+10.8/r)
  for(let ramp of (d===31||high)?ramps:[]){
   for(let i=0;i<=4;i++)points.push(ramp.knots[(high?0:16)+i].angle)
  }
  points.sort((x,y)=>x-y)
  for(let k=1;k<points.length;k++){
   const l=points[k-1],v=points[k],station=(l+v)/2
   if(v-l<1e-8)continue
   const open=apertures.some(([from,to])=>station>from&&station<to)
   const junction=!high&&Math.abs(station-mid)*r<10.79
   const overWater=Math.abs(station-mid)>half
   const n=Math.ceil((v-l)*r/9)
   for(let q=0;q<n;q++){
    const aa=mix(l,v,q/n),bb=mix(l,v,(q+1)/n)
    lvl=0
    // Reuse the same chord endpoints for the central reservation, road edge
    // and crash barrier. This also keeps bridge and island road joins watertight.
    for(let side of [-1,1]){
     lvl=0
     const gap=open&&side===(high||d===89?f:-f)
     let lane=high?7:d===31?6.42:6,kind=junction?0:gap?lane+.21:lane
     let ri=r+Math.min(0,w*side),ro=r+Math.max(0,w*side)
     quad(polar(aa,ri,h),polar(aa,ro,h),polar(bb,ro,h),polar(bb,ri,h),
       asphalt,kind,(bb-aa)*r,w*side,1,aa*r,side<0?w:0)
     if(gap&&d!==89){
      let rr=r+side*(w-.39)
      lvl=2
      bar(polar(mix(aa,bb,.1),rr,h+.024),polar(mix(aa,bb,.61),rr,h+.024),.17,.029,ice)
     }
     if(!gap&&(high||overWater)){
      lvl=1;openRail(aa,bb,r+side*(w-.24),h+.39)
     }
    }
    lvl=0
    const underside=h-(high?.91:overWater?1.53:.14)
    const U=polar(aa,r-w,h),V0=polar(bb,r-w,h),X=polar(aa,r+w,h),Y=polar(bb,r+w,h)
    const u=polar(aa,r-w,underside),v0=polar(bb,r-w,underside),x=polar(aa,r+w,underside),y=polar(bb,r+w,underside)
    quad(u,U,V0,v0,ice);quad(y,Y,X,x,ice)
    if(high||overWater)quad(u,v0,y,x,slate)
   }
  }
  if(high)strip(a,b,r-6.8,r+6.8,13.19,2.08,navy,navy,0,1)
  else{
   lvl=1
   for(let j of [-1,1]){
    let edge=r+j*3.95
    let continuous=(d===31&&!connection&&j===-f)||(d===237&&!exit&&j===f)
    for(let side of [-1,1]){
     roadInk(polar(mid+side*(continuous?0:4.99)/r,edge,roadY+.005),polar(mid+side*10.8/r,edge,roadY+.005),.156)
    }
   }
   for(let side of [-1,1]){
    const P=frame(mid+side*8.44/r,r)
    if(d!==31)paintLines(P,-side*2.12,-side*2,3.56,.31)
    else{
     if(side===-f)paintLines(P,0,-side*2,7.82,.31)
     arrow(frame(mid+side*24/r,r),f*2.09,0,f,roadY+.005)
     arrow(frame(mid+side*50/r,r),-f*2.09,0,f,roadY+.005)
    }
    for(let q=-4;q<=4;q++)paintLines(P,.95*q,0,.43,3.28)
    for(let j of [-1,1]){
     block(P,j*5.41,6.14,0,.27,1.13,.27,navy)
     block(P,j*5.41,7.27,0,.32,.44,.32,amber,1)
    }
    const G=frame(mid+side*da*.5,r)
    block(G,0,-1,0,4.1,5.87,2.31,slate)
    block(G,0,4.31,0,8.84,.51,2.45,ice)
   }
  }
  lvl=0
 }
 // A five-metre-wide circulating lane threads the air-terminal roundabout.
 function approach(P,mid,f,r0,port,exit){
  const end=exit?(f===1?248:245):237,hub=f===1?120:140
  const X=(d,y,z)=>P(d*f,y,z)
  const paved=(d0,d1,w,y,col)=>paintLines(P,(d0+d1)*.5*f,0,d1-d0,w,y,col)
  const bands=port?[[31,hub-16],[hub+16,end]]:[[31,end]]
  for(let [d0,d1] of bands){
   lvl=0
   // Stop at the actual orbital kerb, except where a tangent joins its island.
   let l=d0,r=d1
   for(let d of twoWay){
    if(d<d0||d>d1)continue
    r=d-halfRoad+.075
    if(r>l)paved(l,r,9.54,roadY,asphalt)
    l=d+halfRoad-.075
   }
   if(l<d1)paved(l,d1,9.54,roadY,asphalt)
   lvl=1
   let p=d0+(port&&d0===hub+16?4.3:0)
   for(let d of [...twoWay.filter(x=>x>=d0&&x<=d1),d1+5.6]){
    let q=Math.min(d1-(port&&d1===hub-16?4.3:0),d-5.6)
    if(q-p>0){
     for(let j of [-1,1]){
      let A=p+(twoWay.some(d=>Math.abs(p-d-5.6)<.005)?4.85:0)
      let B=q-(twoWay.some(d=>Math.abs(q-d+5.6)<.005)?4.85:0)
      if(B>A)roadInk(X(A,roadY+.005,.20*j),X(B,roadY+.005,.20*j),.143,amber)
      roadInk(X(p,roadY+.005,3.95*j),X(q,roadY+.005,3.95*j),.138)
     }
    }
    p=d+5.6
   }
   lvl=2
   for(let d of twoWay)for(let side of [-1,1]){
    if(exit&&d===237&&side>0)continue
    const j=d+8.14*side
    if(j-1.6<=d0||j+1.6>=d1)continue
    for(let q=-4;q<=4;q++)paintLines(P,f*j,.94*q,3.22,.42)
    paintLines(P,f*(j+2*side),-side*f*2.09,.33,3.68)
   }
  }
  if(port){
   const F=frame(mid,r0+f*hub)
   const ring=(angle,r,y)=>F(C(angle)*r,y,-S(angle)*r)
   const n=48
   for(let j=0;j<n;j++){
    let a=j*TAU/n,b=(j+1)*TAU/n,closed=Math.abs(S((a+b)*.5))>.28
    lvl=0
    quad(ring(a,13.4,6.245),ring(a,19.9,6.245),ring(b,19.9,6.245),ring(b,13.4,6.245),asphalt,0,1,1,1)
    lvl=1
    bar(ring(a,13.44,6.42),ring(b,13.44,6.42),.27,.42,ice)
    bar(ring(a,14,6.27),ring(b,14,6.27),.16,.04,amber)
    if(closed)bar(ring(a,19.43,6.27),ring(b,19.43,6.27),.16,.04,shell)
    if(j%6===3){
     let m=(a+b)*.5
     for(let r of [15.72,17.41])bar(ring(m-.036,r,6.28),ring(m+.041,16.6,6.28),.29,.035,shell)
    }
   }
  }
  lvl=0
 }
 // The public buildings occupy whole blocks between the middle roads.
 // Their +X facade always faces the lagoon, on either side of the railway.
 const landmarks=[]
 const innerPlaces=[[1,'stadium',0],[-1,'school',2],[1,'hospital',1],[-1,'park',3],[1,'pool',4],[-1,'park',32]]
 const outerPlaces={1:[-1,'park',33],3:[1,'school',5],5:[1,'hospital',8],7:[1,'park',34],10:[-1,'pool',30],13:[-1,'school',6],15:[1,'park',35],17:[1,'hospital',9],19:[-1,'park',36],21:[1,'school',7],23:[-1,'hospital',10]}
 function civicSite(a,r,face,kind,id,sector){
  const F=frame(a,r),P=(x,y,z)=>F(face*x,y,face*z),base=6.14,Y=6.27
  treeNursery?.begin(P,kind,id,Y,sector)
  const venue=typeof civicOutdoor==='function'?civicOutdoor(T,scene,clock,lights,P,kind,id,Y,sector,uStreetLight):null
  const box=(...args)=>block(P,...args),beam=(x,y,z,U,V,W,...args)=>bar(P(x,y,z),P(U,V,W),...args)
  const flat=(x,y,z,w,d,c,m=0)=>quad(...plan(P,x,y,z,w,d).reverse(),c,m,w,d,1)
  const round=(x,y,z,rx,rz,co,n=24,m=0)=>{
    const pts=Array.from({length:n},(_,j)=>P(x+rx*C(TAU*j/n),y,z+rz*S(TAU*j/n)))
    cap(pts,co,true,m)
  }
  const rim=(x,y,z,rx,rz,w,co,n=32,m=0)=>{
    const p=(j,k)=>P(x+(rx+k)*C(TAU*j/n),y,z-(rz+k)*S(TAU*j/n))
    for(let j=0;j<n;j++)quad(p(j,0),p(j,w),p(j+1,w),p(j+1,0),co,m,1,1,1)
  }
  const trunk=(x,z,h=6,k=0,y=Y)=>{
    if(venue)venue.root(x,z,y+(kind==='park'&&y===Y?.038:0),h,k)
    tree(P,x,y,z,h,k)
  }
  const plant=(x,z,w,d,h,k,soil=0x63a66a)=>{
   box(x,Y,z,w,.33,d,ice,0,.68,soil)
   treeNursery?.addTurf(P,x,Y+.33,z,w,d)
   trunk(x,z,h,k,Y+.33)
  }
  const chair=(x,z,side=1,Y=6.27)=>{
   const iron=0x314753
   for(let j of [-1,1]){
     const u=z+j*1.046
     box(x,Y,u,.6,.088,.212,iron,0,.034)
     box(x,Y+.088,u,.149,.269,.128,iron)
     box(x,Y+.345,u,.765,.052,.13,iron)
     box(x-.341*side,Y+.396,u,.069,.491,.091,iron)
     for(const a of [-1,1])box(x+.235*a,Y+.087,u,.046,.017,.052,0x94a8aa,0,.01)
     box(x+.221*side,Y+.486,u,.035,.164,.05,iron)
     box(x-.047*side,Y+.642,u,.519,.052,.085,iron,0,.016)
   }
   for(let k=0;k<5;k++)box(x+side*(k-2)*.159,Y+.397,z,.147,.079,3.12,k%2?0xb0734a:0xca884f,.285,.012)
   for(let k=0;k<3;k++)box(x-.265*side,Y+.521+k*.125,z,.069,.114,3.117,k===1?0xab6039:0xbb7852,.285,.009)
  }
  const lamp=(x,z,h=3.6,Y=6.27)=>{
   glowFloor(P(x,Y,z),5.72)
   box(x,Y,z,.48,.096,.48,0x4d5960,0,.076)
   box(x,Y+.096,z,.328,.114,.328,navy,0,.061)
   for(let i of [-1,1])for(let j of [-1,1])box(x+i*.174,Y+.096,z+j*.174,.046,.019,.046,0x9aa4a7,0,.012)
   box(x,Y+.21,z,.162,h-.21,.162,navy,0,.019)
   box(x,Y+.76,z,.178,.032,.178,0xb88054,0,.018)
   box(x,Y+h-.12,z,.328,.12,.328,navy,0,.045)
   box(x,Y+h,z,.338,.62,.338,0xffe5a3,1,.034)
   for(let i of [-1,1])for(let j of [-1,1])box(x+i*.163,Y+h,z+j*.163,.023,.62,.023,navy)
   box(x,Y+h+.62,z,.57,.09,.57,navy,0,.038)
  }
  function door(x,z,width,canopy=2.83,h=3.36,signId,accent=0x19a8ad,side=1){
   const G=(u,y,v)=>P(side*u,y,side*v)
   const box=(...args)=>block(G,...args)
   const w=width,sideCare=kind==='hospital'&&signId===undefined
   const pane=kind==='school'?(signId===27?7:signId===26?14:(id%2?20:4)):kind==='hospital'?
     [7,4,25,4][(id+(z>0?1:z<0?2:0))%4]:kind==='pool'?8:1
   const frame=kind==='hospital'?0x546675:kind==='school'?0x574441:0x35546a
   const cap=h-.145,w0=w/2-.107
   const bottom=sideCare?.118:.035
   const header=sideCare?(z>0?24:25):signId
   const paneID=45+pane+Math.round(100*(w-.216)/(h-.26))*.01/7
   glowFloor(G(x+canopy,Y,z),6.71)
   box(x+.13,Y,z,.27,h,w,marine)
   // One continuous opening projects the interior correctly as a pedestrian
   // crosses the entrance. The threshold meets either the raised bay or plaza.
   const glass=(s,t)=>G(x+.307,Y+bottom+(cap-bottom)*t,z+w0*s)
   quad(glass(-1,0),glass(-1,1),glass(1,1),glass(1,0),0x4a93af,paneID,-1,1,1,1,0)
   const lip=0xaba89f,pole=kind==='school'?0xdeb462:0xd0ddd9
   const trim=(x0,y0,z0,W,H,D,C,tag=-1)=>box(x+x0,Y+y0,z+z0,W,H,D,C,tag)
   trim(.39,bottom-.013,0,.451,.022,w-.146,lip)
   trim(.566,bottom+.009,0,.031,.006,w-.181,0x3d5464)
   trim(.477,bottom+.009,0,.039,.006,w-.181,0x3d5464)
   trim(.342,bottom,0,.081,.139,w-.183,frame)
   trim(.342,.144+bottom,0,.145,cap-bottom-.144,.069,0x2b3946)
   const run=Math.min(1.274,w*.239),lintel=2.45+bottom
   for(let j of [-1,1]){
    trim(.32,0,j*(w/2-.061),.22,h,.144,frame)
    trim(.424,.131,j*(w/2-.043),.032,h-.227,.027,lip)
    trim(.359,.092,j*run,.111,lintel-.092,.085,frame)
    trim(.415,.112,j*(run-.012),.032,lintel-.116,.022,lip)
    if(kind==='hospital'){
     trim(.327,bottom+1.396,j*(run+w0)*.5,.017,.418,.127,accent)
     trim(.337,bottom+1.542,j*(run+w0)*.5,.017,.127,.418,accent)
    }
    trim(.414,.12,j*.086,.029,lintel-.13,.02,lip)
    const wing=(w0-run)*.47
    trim(.321,bottom+1.154,j*(run-.031)*.5,.017,.074,run-.162,0xe4f2f0)
    trim(.321,bottom+1.154,j*(run+wing+.028),.017,.074,2*wing-.08,0xcbe1da)
    trim(.323,bottom+1.104,j*(run-.031)*.5,.017,.016,run-.162,accent)
    trim(.323,bottom+1.104,j*(run+wing+.028),.017,.016,2*wing-.08,accent)
    // Standoff handles, isolated thermal breaks and a flush access pad.
    trim(.484,bottom+.868,j*.218,.038,.812,.04,pole)
    for(const y1 of [1.521,.995]){
     trim(.396,bottom+y1,j*.218,.183,.041,.041,frame)
     trim(.335,bottom+y1,j*.218,.052,.083,.083,lip)
    }
    box(x+canopy-.22,Y,z+j*(w*.5+.57),.32,h+.18,.32,slate)
    trim(canopy-.218,0,j*(w*.5+.57),.369,.271,.364,frame)
    trim(canopy-.047,.29,j*(w*.5+.57),.022,h-.661,.061,pole)
    trim(canopy-.187,h-.082,j*(w*.5+.57),.438,.082,.439,navy)
    trim(canopy*.58,h-.069,j*w*.273,canopy*.526,.069,.213,frame)
    trim(canopy*.58,h-.094,j*w*.273,canopy*.487,.028,.117,0xfff3da,1)
   }
   trim(.477,.918,-run-.022,.104,.364,.178,0x132534)
   trim(.534,1.102,-run-.022,.017,.098,.132,0x52e9d5,1)
   trim(.337,lintel,0,.208,.147,w-.149,frame)
   trim(.451,lintel+.112,0,.037,.019,w-.211,pole)
   trim(.434,lintel-.04,0,.191,.139,.404,navy)
   trim(.335,cap,0,.211,.145,w-.112,frame)
   const plateH=Math.min(.492,cap-lintel-.22),plateW=3.82*plateH
   if(plateH>.183&&header!==undefined){
    trim(.384,(cap+lintel-plateH)*.5+.041,0,.172,plateH+.043,plateW+.051,frame)
    label(G,x+.478,Y+(cap+lintel-plateH)*.5+.055,z,plateW,plateH,header)
   }
   box(x+canopy*.5,Y+h,z,canopy,.43,w+2.37,shell,0,.18,shell,true)
   trim(canopy+.013,h+.029,0,.07,.362,w+1.767,frame)
   trim(canopy+.05,h+.105,0,.031,.138,w+1.572,accent,1)
   for(let j=1;j<9;j++)trim(canopy*.5,h-.012,(j-4.5)*(w+1.71)/8,canopy-.36,.016,.016,0x526166)
   if(signId!==undefined){
    box(x+.22,Y+h+.44,z,.55,1.51,w+2.22,marine)
    label(G,x+.528,Y+h+.48,z,w+2.06,1.41,signId)
   }
  }
  function plaque(x,z,w=11.8,side=1,signId=id){
   for(let j of [-1,1])box(x,Y,z+j*(w*.5-.45),.29,2.92,.29,navy)
   box(x,Y+.86,z,.49,1.79,w,marine)
   label(P,x+side*.26,Y+.92,z,w-.19,1.62,signId,side)
   label(P,x-side*.26,Y+.92,z,w-.19,1.62,signId,-side)
   box(x,Y+2.66,z,.59,.115,w+.33,cyan,1)
  }
  const wallGlass=0x8fdff7,copper=0xcd8055,cream=0xffefd6
  // The astronomical annex is a small copper drum under interlocking
  // enamel domes. A dark meridian slit separates the two shutters.
  const observatory=(x,y,z,r)=>{
   const profile=(radius,h)=>Array.from({length:28},(_,i)=>P(x+radius*C(i*TAU/28),y+h,z+radius*S(i*TAU/28)))
   prism(profile(r,.01),profile(r,r*.38),0x96e1ee,3,ice)
   prism(profile(r*1.09,r*.38),profile(r*1.09,r*.49),marine,0,ice,true)
   prism(profile(r*1.05,r*.49),profile(r*1.05,r*.54),cyan,1,cyan)
   const point=(a,t,inflate=1)=>P(x+r*inflate*S(a)*C(t),y+r*(.54+inflate*S(t)),z+r*inflate*C(a)*C(t))
   for(let i=0;i<24;i++){
    const a=i*pi/12,b=(i+1)*pi/12,shutter=i===0||i===23
    for(let j=0;j<5;j++){
     const t=j*pi/10,u=(j+1)*pi/10
     quad(point(a,t),point(b,t),point(b,u),point(a,u),shutter?marine:i%4===0?ice:shell)
     if(i===1||i===23||i%6===0)bar(point(a,t,1.004),point(a,u,1.004),.076,.077,shutter?amber:slate)
    }
   }
   beam(x,y+r*1.24,z+r*.62,x,y+r*1.64,z+r*1.29,.64,.7,navy)
   beam(x,y+r*1.6,z+r*1.19,x,y+r*1.67,z+r*1.32,.84,.86,shell)
  }
  // A sunlit reading room with white louvers and a vaulted glass roof.
  const winterGarden=(x,y,z,w,d)=>{
   const glass=0x89dada
   box(x,y,z,w,2.69,d,glass,4)
   const pane=(u,t)=>P(x+w*u,y+2.69+d*.28*S(t),z+d*.5*C(t))
   for(let j=0;j<10;j++){
    const a=j*pi/10,b=(j+1)*pi/10
    const A=pane(-.5,a),B=pane(.5,a),C=pane(.5,b),D=pane(-.5,b)
    quad(A,B,C,D,j%2?0x75aec9:0x7cd1d3)
    for(let k of [-1,1]){
     const L=pane(k*.5,a),M=pane(k*.5,b),N=P(x+w*k*.5,y+2.69,z)
     if(k>0)quad(N,M,L,L,glass)
     else quad(N,L,M,M,glass)
    }
   }
   for(let k=0;k<7;k++){
    const u=k/6-.5
    for(let j=0;j<10;j++)bar(pane(u,j*pi/10),pane(u,(j+1)*pi/10),.13,.15,shell)
    for(let q of [0,pi])bar(pane(u,q),P(x+u*w,y,z+C(q)*d*.5),.22,.21,shell)
   }
  }
  const artGrove=(x,z,id)=>{
   const color=[0x256fab,0xda7c48,0x9f529a][id]
   round(x,Y+.106,z,1.82,1.82,slate)
   box(x,Y+.12,z,1.47,.88,1.47,ice,0,.41)
   for(let k=0;k<3;k++){
    const h=k*1.23+Y+.98,n=id*.72+k*pi/4
    const p=(t,u,j)=>P(x+t*C(n)-u*S(n),h+j,z+t*S(n)+u*C(n))
    const shape=(r,y)=>[p(-r,-r,y),p(r,-r,y),p(r,r,y),p(-r,r,y)]
    prism(shape(.56,0),shape(.91,1.06),k%2?shell:color)
    prism(shape(.91,1.06),shape(.46,1.23),k%2?amber:cyan,1,shell)
   }
  }
  const localShots={
   5:[[77,54,-33],[0,12,0],53],6:[[67,39,-27],[1,10,0],58],7:[[76,57,31],[1,11,0],53],
   8:[[89,72,-28],[-3,23,2],56],9:[[72,55,-45],[0,19,0],52],10:[[70,45,38],[0,14,3],56],
   30:[[73,49,-37],[2,9,4],54],32:[[54,23,-45],[1,8,0],58],33:[[68,35,-28],[0,8,0],55],
   34:[[72,36,27],[2,8,0],55],35:[[67,34,-32],[0,8,0],57],36:[[73,42,44],[1,8,0],49]
  }
  const shots={
   stadium:[[90,111,40],[-1,9,0],51],hospital:[[80,54,40],[-2,17,0],53],
   school:[[77,49,38],[0,11,0],52],park:[[73,49,31],[1,8,0],53],pool:[[77,54,33],[1,10,0],53]
  }
  const [look,focus,fov]=localShots[id]||shots[kind]
  landmarks.push({kind,name:names[id][0],sector,a,r,position:P(0,Y,0),eye:P(...look),target:P(...focus),fov})
  lvl=0
  const full=kind==='stadium'
  box(0,base,0,76,Y-base,full?143:86,ice,0,3.8,kind==='park'?0x75b259:0xd6dee3)
  if(full){
   for(let j of [-1,0,1])for(let s of [-1,1])glowFloor(P(12*s,Y,j*32),39)
   // A continuous oval with straight home stretches. Seats, running lanes,
   // eight access stairs and tensile canvas roofs use the same curve.
   const N=68,track=(j,d,y)=>{
    j%=N
    const section=Math.floor(j/17),p=(j%17)/17
    if(section===0)return P(d,y,31-62*p)
    if(section===2)return P(-d,y,-31+62*p)
    const t=section===1?pi*p:pi*(1+p)
    return P(C(t)*d,y,(section===1?-31:31)-S(t)*d)
   }
   const belt=(lo,hi,y,h,col,m=0)=>{
    for(let j=0;j<N;j++)quad(track(j,lo,y),track(j,hi,h),track(j+1,hi,h),track(j+1,lo,y),col,m,1,1,1)
   }
   const wall=(j,d,lo,hi,tint,inside=true,m=0)=>{
    let a=inside?j:j+1,b=inside?j+1:j
    const w=track(j,d,lo).distanceTo(track(j+1,d,lo))
    quad(track(a,d,lo),track(a,d,hi),track(b,d,hi),track(b,d,lo),tint,m,Math.round(w/2),2)
   }
   lvl=0
   if(!venue)belt(22.52,26.43,Y+.08,Y+.08,0xd6644b)
   cap(Array.from({length:N},(_,j)=>track(N-j,22.51,Y+.06)),0x489861)
   if(!venue)for(let j=-6;j<6;j++)flat(0,Y+.094,(j+.5)*79/12,37,79/12,j%2?0x4ba84c:0x64b854)
   lvl=1
   for(let d of [22.53,23.28,24.04,24.8,25.56,26.31])belt(d,d+.096,Y+.101,Y+.101,cream)
   const line=(x,z,w,d)=>flat(x,Y+.14,z,w,d,0xfffbe9)
   line(0,0,36,.166);rim(0,Y+.146,0,5.7,5.7,.17,shell)
   round(0,Y+.143,0,.28,.28,shell)
   for(let j of [-1,1]){
    line(j*18,0,.17,77.3);line(0,j*38.5,36,.16)
    for(let [w,d] of [[21,10.8],[9,4.15]]){
     line(0,j*(38.5-d),w,.15)
     for(let side of [-1,1])line(w*side*.5,j*(38.5-.5*d),.15,d)
    }
    const z=38.5*j
    round(0,Y+.15,j*31.4,.22,.22,shell)
    beam(-3.24,Y+2.3,z,3.24,Y+2.3,z,.13,.13,shell)
    for(let side of [-1,1]){
     const x=side*3.24
     box(x,Y+.14,z,.13,2.2,.13,shell)
     beam(x,Y+2.3,z,x,Y+.15,z+j*1.82,.078,.078,shell)
    }
    lvl=2
    if(!venue)for(let x=-3;x<=3.1;x+=.49)beam(x,Y+.15,z+j*1.82,x,Y+2.3,z,.029,.03,ice)
    if(!venue)for(let h=1;h<5;h++)beam(-3.24,Y+.14+h*.44,z+j*(1.82-h*.37),3.24,Y+.14+h*.44,z+j*(1.82-h*.37),.033,.03,ice)
    lvl=1
   }
   const high=j=>19.95+1.51*C((j-8.5)*TAU/34)+.42*C(j*TAU/4.25)
   for(let j=0;j<N;j++){
    lvl=0
    const open=j%17===8
    const stair=j%17===2||j%17===14||open
    wall(j,35.99,Y,14.91,open?navy:wallGlass,false,3)
    wall(j,27,Y,venue&&stair?Y+.079:7.41,marine)
    const color=stair?ice:Math.floor(j/3)%3===0?0x2f80ba:0x2752a0
    if(!venue)quad(track(j,27,7.41),track(j,36,14.88),track(j+1,36,14.88),track(j+1,27,7.41),color,stair?0:17,7,15)
    wall(j,36.06,13.64,14.95,shell,false)
    lvl=1
    if(!venue||!stair)wall(j,27.13,7.32,7.42,cyan,true,1)
    wall(j,36.08,10.65,11.3,cyan,false,1)
    if(!venue&&stair){
     for(let k=0;k<9;k++){
      const d=27.25+k*.94,h=7.74+k*.78
      quad(track(j,d,h),track(j,d+.18,h+.15),track(j+1,d+.18,h+.15),track(j+1,d,h),slate)
     }
    }else if(!venue){
     for(let k of [4,10]){
      const d=27.03+k*.6,h=7.48+k*.498
      quad(track(j,d,h),track(j,d+.57,h+.475),track(j+1,d+.57,h+.475),track(j+1,d,h),k===10?0xffc152:0x7cbff0,17,7,1)
     }
    }
    if(!(j%17%2))bar(track(j,36.16,Y),track(j,36.16,high(j)-2),.3,.44,shell)
    // Open over the goals so the scoreboard is visible from the pitch.
    if(j%34<23||j%34>27){
     lvl=0
     const u=k=>track(k,24,high(k)),v=k=>track(k,37.2,high(k)-2)
     quad(u(j),v(j),v(j+1),u(j+1),j%4===0?ice:shell)
     quad(u(j),u(j+1),v(j+1),v(j),0x6c9fb8)
     lvl=1
     bar(u(j),u(j+1),.31,.36,0x3b7699)
     bar(track(j,24,high(j)-.26),track(j+1,24,high(j+1)-.26),.15,.09,0xfff9d5,1)
     bar(v(j),v(j+1),.31,.46,shell)
     if(!(j%17%2)){
      bar(u(j),v(j),.26,.31,shell)
      bar(track(j,36.1,14.9),track(j,28,high(j)-.66),.27,.29,marine)
     }
    }
   }
   for(let side of [-1,1]){
    lvl=1
    door(36.13,0,4.1,1.64,3.12,29,0x19a8ad,side)
    label(P,36.47*side,11.62,0,17.2,2.14,id,side)
    for(let j of [-1,1]){
     const x=31.5*side,z=54*j
     lvl=0
     box(x,Y,z,.78,20.1,.78,marine)
     box(x,26.36,z,.76,3.55,6.19,slate)
     lvl=1
     for(let k=-3;k<=3;k++)for(let n=0;n<3;n++)
      box(x-.46*side,26.67+n*1.04,z+k*.83,.26,.78,.65,0xffe9b5,1)
     cast(P,x,20,z,1,1)
     const signFace=(u,h,v)=>P(v*j,h,z+13.9*j-j*u)
     if(side===1){
      block(signFace,0,15.18,0,1.25,5.96,19.31,navy,0,.47)
      label(signFace,.65,16.58,0,18.76,3.25,28)
      label(signFace,-.65,16.58,0,18.76,3.25,id,-1)
      for(let n of [-1,1])block(signFace,0,Y,6.84*n,.5,8.94,.5,slate)
     }
    }
   }
   lvl=2
   for(let side of [-1,1])for(let j of [-1,1])for(let k=0;k<3;k++)plant(side*(15+k*6),j*(66.5-3*k),3.6,3.6,6.8,k?0:3)
  }else if(kind==='school'){
   const pale=[cream,0xe8fcff,0xfff2da,0xf1e7ff][id===2?0:id-4]
   const red=[0xd45142,0x128487,0xe77e41,0x87587f][id===2?0:id-4]
   // Courtyard school. The glazed classroom galleries share a clock tower,
   // an open entrance and a low, vaulted gym with a clerestory facing north.
   const floors=id===6?3:4,H=Y+4.1*floors
   cast(P,-23,4.1*floors,0,15,68)
   cast(P,3,12,-26,36,14)
   cast(P,1,11,31,31,14)
   box(-23,Y,0,15,4.1*floors,68,0xd8edff,2,.43,slate)
   box(-23,H,0,16.46,.73,69.11,pale,0,.45,shell,true)
   box(-22.8,H+.73,23,7.57,2.69,12.21,ice,0,.3)
   box(-22.8,H+.73,-23,8.1,1.82,12.21,slate)
   box(2,Y,-26.4,35,12.5,13.2,0xc9eaff,5,.23,slate)
   box(2,Y+12.5,-26.4,36.07,.71,14.23,pale,0,.43,shell,true)
   box(21,Y,-26.4,3,13.73,13.22,pale)
   if(id===5){
    observatory(3.2,Y+13.21,-26.4,5.21)
    for(let k of [-1,1])box(3.2+k*10.72,Y+13.21,-26.4,7.37,.37,8.41,slate)
   }else if(id===6){
    for(let j of [-1,1]){
     box(2.24,Y+13.21,-26.4+j*3.28,27.5,.66,4.43,ice,0,.83,0x4e9d69)
     for(let k=-2;k<=2;k++)trunk(2.24+k*5.49,-26.4+j*3.28,4.89,k===0?4:0,Y+13.87)
    }
   }else if(id===7){
    winterGarden(2.13,Y+13.21,-26.4,27.46,11.04)
   }
   box(3,Y,30.25,37,9,14.5,pale)
   box(3,Y+9,30.25,37,2.6,14.45,wallGlass,3)
   for(let side of [-1,1]){
    const sidePanel=(u,v)=>P(u,Y+14.33-2.73*v,30.25+8.07*v*side)
    const roof=0x417d96
    const lo=side===1?-15.5:22,hi=side===1?22:-15.5
    const A=sidePanel(lo,0),B=sidePanel(lo,1),C=sidePanel(hi,1),D=sidePanel(hi,0)
    quad(A,B,C,D,roof)
    quad(A,D,C,B,slate)
    lvl=1
    for(let k=0;k<=10;k++){
     const x=-15.36+k*3.72
     bar(sidePanel(x,0),sidePanel(x,1),.16,.21,shell)
     if(k>0&&k<10)box(x,Y,30.25+side*7.51,.34,11.58,.47,ice)
    }
    for(let k of [-1,1]){
     let X=k>0?21.5:-15.5
     const A=P(X,Y+11.59,30.25),B=P(X,Y+14.33,30.25),C=P(X,Y+11.59,30.25+7.25*side)
     if(k===side)quad(A,B,C,C,pale)
     else quad(A,C,B,B,pale)
    }
    lvl=0
   }
   // A projecting clock tower steps out of the classroom slab.
   const c=H+.95
   box(-15,Y,0,8.91,H-Y+5.07,8.42,pale)
   box(-15,H+5.07,0,9.58,.5,9.09,red,0,.36)
   box(-15,H+5.57,0,6.4,.49,6.42,shell)
   box(-10.5,Y+5.18,0,.25,H-Y-7.79,6.35,0x98dbf5,3)
   lvl=1
   const dial=(radius,x,t)=>P(x,c+radius*S(t),-radius*C(t))
   const enamel=(u,v)=>P(-10.49,c+v*2.82,-u*2.82)
   quad(enamel(1,-1),enamel(1,1),enamel(-1,1),enamel(-1,-1),cream,21,-2,2,1,1,-1)
   for(let j=0;j<40;j++){
    const a=j*TAU/40,b=(j+1)*TAU/40
    bar(dial(2.8,-10.41,a),dial(2.8,-10.41,b),.115,.15,marine)
   }
   for(let j of [-1,1]){
    const end=j===-1?19.37:22.48,first=4.37,length=end-first,middle=j*(first+end)*.5
    for(let i=0;i<=floors;i++){
     const h=Y+i*4.1
     box(-14.75,h,middle,1.58,.29,length,ice,0,0,pale,true)
     box(-13.94,h+.19,middle,.11,.19,length,red)
     if(i>0&&i<floors){
      box(-13.98,h+.31,middle,.14,.62,length,pale)
      box(-13.98,h+1.16,middle,.12,.13,length,slate)
     }
    }
    for(let k=0;k<=4;k++)box(-14.05,Y,j*(first+.23+k*(length-.46)/4),.41,H-Y,.41,pale)
    for(let k=0;k<7;k++){
     let z=j*(4.6+4.82*k)
     if(k%2===0)box(-30.71,Y,z,.41,H-Y,.49,red)
    }
    for(let k=0;k<4;k++)box(2,Y+4.1*k,-26.4+6.68*j,36,.45,.56,pale)
   }
   door(-10.48,0,5.74,3.41,3.42,id===6?id:37,red)
   door(22.52,-26.4,4.86,3.57,3.12,27,red)
   door(21.56,30.25,5.64,3.25,3.3,26,red)
   // Two regulation-size painted courts. Alternate campuses have warm turf.
   for(let n=0;n<2;n++){
    const x=n?21.4:1.75,z=.58,surf=n===0?0x438f9e:id%2?0x7c9c55:0xb86648
    for(let q of [-1,1])glowFloor(P(x,Y,q*7),14.9,0)
    if(n===0&&id===7){
     // The arts campus trades one court for a stepped open-air theatre.
     box(x,Y,z,17.36,.083,32.19,0xd6c6ad,0,1.1)
     for(let i=0;i<8;i++){
      const w=15.4-i*.91,h=Y+.088+.37*i
      box(x,Y+.085,2+i*1.31,w,.38+i*.37,1.34,ice,0,.18,0x935f59)
      for(let j of [-1,1])box(x+j*(w*.25+.2),h+.38,2.16+i*1.31,w*.45,.47,.43,i%2?red:0x8555a1)
     }
     box(x,Y+.085,-4.12,14.73,.79,8.59,slate,0,1.32,0xc38254)
     box(x,Y+.87,-8.18,13.91,6.83,.68,marine)
     for(let j=-6;j<=6;j++){
      const u=x+j*.99,h=6.54-.071*j*j
      box(u,Y+.87,-7.79,.68,h,.24,j%2?0xa369bd:0xeea1a6)
      beam(u,Y+7.63,-8.18,u,Y+7.74+2.3*C(j*.22),-1.46,.27,.13,ice)
      if(j<6){
       const sail=(k,v)=>P(x+k*.99,Y+7.63+(.11+2.3*C(k*.22))*v,-8.18+6.72*v)
       const A=sail(j,0),B=sail(j,1),C1=sail(j+1,1),D=sail(j+1,0)
       quad(A,B,C1,D,j%2?shell:ice);quad(A,D,C1,B,0xeab8ae)
       bar(B,C1,.14,.12,amber,1)
      }
     }
     for(let j=0;j<3;j++)artGrove(x+5.37*(j-1),13.8,j)
     continue
    }
    if(n===0&&id===6){
     // A soft play surface, slide, swings and coloured climbing tunnel.
     box(x,Y,z,17.35,.086,32.19,0x4c9f88,0,.97)
     round(x,Y+.11,-7.34,6.42,6.12,0xefa862)
     round(x,Y+.12,7.38,6.12,6.56,0x65b2cf)
     for(let j of [-1,1]){
      for(let k of [-1,1])box(x+j*1.55,Y+.09,-9.56+k*1.53,.27,4.83,.27,0x4687a5)
      beam(x+1.53*j,Y+2.68,-9.32,x+1.53*j,Y+.18,-5.38,.24,.21,copper)
      for(let k of [-1,1])beam(x+3.48*j,Y+.09,7.31+k*1.48,x+3.48*j,Y+3.77,7.31,.17,.19,red)
      for(let k of [-1,1])beam(x+1.58*j+k*.64,Y+.81,7.31,x+1.58*j+k*.64,Y+3.77,7.31,.086,.086,navy)
      box(x+1.58*j,Y+.68,7.31,1.54,.14,.74,0xffca50)
     }
     beam(x-3.62,Y+3.77,7.31,x+3.62,Y+3.77,7.31,.21,.18,red)
     box(x,Y+2.43,-9.56,3.57,.28,3.54,copper)
     prism(plan(P,x,Y+4.92,-9.56,4.42,4.4),plan(P,x,Y+6.39,-9.56,.18,.18),red,0,shell,true)
     beam(x+1.15,Y+2.77,-8.13,x+1.15,Y+.29,-2.74,1.29,.24,amber)
     for(let k of [-1,1])beam(x+1.15+k*.66,Y+2.97,-8.13,x+1.15+k*.66,Y+.51,-2.74,.07,.44,0xff704d)
     for(let k=0;k<7;k++)box(x-.81,Y+.11+.33*k,-5.88-.35*k,1.39,.31,.39,shell)
     for(let i=0;i<9;i++){
      const p=t=>P(x+1.78*C(t),Y+.08+1.78*S(t),.44+i*.53)
      for(let k=0;k<8;k++)bar(p(k*pi/8),p((k+1)*pi/8),.46,.13,[0x4f96d4,0xffb53c,0xec6a68][i%3])
     }
     continue
    }
    box(x,Y,z,17.52,.085,32.19,ice,0,.52,surf)
    const line=(X,Z,w,d)=>flat(x+X,Y+.13,z+Z,w,d,cream)
    if(id===5&&n===1){
     flat(x,Y+.11,z,11,23.72,0x4b96b2)
     for(let side of [-1,1]){
      for(let k of [4.11,5.51])line(k*side,0,.11,23.72)
      line(0,11.86*side,11,.12);line(0,6.4*side,8.21,.12)
      box(x+side*6.03,Y+.085,z,.14,1.13,.14,navy)
     }
     line(0,0,.098,12.8)
     for(let k=0;k<7;k++)box(x,Y+.26+.145*k,z,12.14,.041,.043,k===6?shell:slate)
     continue
    }
    line(0,0,15,.11);rim(x,Y+.14,z,1.85,1.85,.12,cream)
    for(let j of [-1,1]){
     line(j*7.5,0,.11,28);line(0,j*14,15,.11)
     flat(x,Y+.11,z+j*11.32,4.81,5.22,n?0x4f90b8:0xda7c54)
     line(0,j*8.7,4.81,.114)
     for(let k of [-1,1])line(k*2.42,j*11.38,.11,5.28)
     rim(x,Y+.14,z+j*8.73,1.86,1.86,.113,shell,24)
     box(x,Y+.09,z+j*14.91,.31,3.51,.31,slate)
     beam(x,Y+3.53,z+j*14.91,x,Y+3.19,z+j*12.95,.2,.21,slate)
     box(x,Y+3.06,z+j*13.04,1.91,1.17,.094,shell)
     box(x,Y+3.1,z+j*12.97,.78,.6,.06,0xbacacc)
     rim(x,Y+3.15,z+j*12.64,.25,.25,.068,0xf87038,16)
     lvl=2
     for(let k=0;k<6;k++){
      const p=(h,d)=>P(x+C(k*pi/3)*d,Y+h,z+j*12.64+S(k*pi/3)*d)
      bar(p(3.16,.27),p(2.81,.173),.026,.026,shell)
     }
     lvl=1
    }
   }
   // Stone-paved garden paths and a row of summer cherries by the gate.
   flat(14.75,Y+.035,19.71,46.5,4.2,0xe6b48a)
   flat(-7.34,Y+.038,10.12,3.61,21.01,0xe6b48a)
   flat(-9.73,Y+.041,0,6.04,3.91,0xe6b48a)
   for(let j of [-1,1]){
    box(34.51,Y,19.7+j*3.48,.86,3.79,.86,pale)
    box(34.51,Y+3.79,19.7+j*3.48,1.16,.25,1.16,red)
    for(let k=0;k<5;k++)plant(-34,j*(5+k*8),4.25,5.73,5.48+k*.2,k%2?1:5)
    plant(33.9,j*36.89,4.71,7.2,7.26,2)
    plant(28,j*36.89,4.71,7.2,6.71,2)
   }
   for(let j=-3;j<=1;j++)plant(34.28,1.35+j*7.22,4.57,5.77,6.06,2)
   plaque(36.65,-27.93,10.43)
   // Projecting reading-room bays, exterior fins and a row of roof vents.
   for(let j of [0,1]){
    const y=Y+5.84+j*3.69
    box(22.64,y,-26.4,.47,2.81,10.73,0xb9e6ff,4)
    box(23.02,y-.14,-26.4,1.14,.32,11.11,pale,0,.06,pale,true)
    box(22.93,y+2.76,-26.4,.97,.27,11.49,red,0,.04,red,true)
   }
   for(let j=-2;j<=2;j++){
    box(22.93,Y+5.84,-26.4+j*2.63,.72,6.7,.16,pale)
    box(-22.8,H+3.41,23+j*2.15,6.04,.19,1.2,slate)
    box(21.58,Y+7.63,30.25+j*2.44,.29,1.17,2.31,0x7ecae6,3)
   }
   box(21.79,Y+7.23,30.25,.68,.37,12.45,red,0,0,red,true)
   if(id!==6){
    box(-10.27,Y+9.38,0,.18,1.76,7.6,red)
    label(P,-10.15,Y+9.43,0,7.43,1.64,id)
   }
   for(let j=0;j<3;j++){
    const z=25.47+j*3.31,h=7.8-j*.64
    box(28.3,Y,z,.13,h,.13,marine)
    const p=(u,v)=>P(28.3+.42*S(3.77*u+v),Y+h+v*1.26-1.64,z+u*2.43)
    for(let k=0;k<4;k++){
     let u=k/4,v=(k+1)/4,color=[red,0xe9ac45,0x3486a7][j]
     quad(p(u,0),p(u,1),p(v,1),p(v,0),color,20,v-u,1,1,u)
     quad(p(v,0),p(v,1),p(u,1),p(u,0),color,20,u-v,1,1,v)
    }
   }
   lvl=2
   // Cycles remain in their own rack outside the court's run-off.
   box(27.11,Y,-17.83,6.3,.08,2.5,slate,0,.46)
   for(let j=0;j<5;j++){
    const x=24.84+1.11*j,z=-17.78,y=Y+.47
    const bike=[0xdf783b,0x1cb3a4,0xfce4be][j%3]
    const p=(u,v)=>P(x,y+v,z+u)
    for(let k of [-1,1]){
     const wheel=(l,r)=>p(k*.62+r*C(l*pi/6),r*S(l*pi/6))
     for(let n=0;n<12;n++){
      let A=wheel(n,.31),B=wheel(n,.376),C=wheel(n+1,.376),D=wheel(n+1,.31)
      quad(A,B,C,D,navy);quad(D,C,B,A,navy)
     }
     bar(p(k*.62,0),p(k*.31,.51),.063,.082,bike)
     bar(p(k*.62,0),p(0,.04),.048,.063,bike)
    }
    bar(p(0,.04),p(-.31,.51),.063,.057,bike)
    bar(p(.36,.51),p(-.3,.51),.056,.062,bike)
    bar(p(.3,.51),p(.27,.7),.043,.055,navy)
    box(x,y+.7,z+.27,.51,.052,.061,navy)
    box(x,y+.55,z-.31,.21,.09,.35,navy)
   }
   for(let j of [-1,1]){
    blooms(P,-11.48,Y,j*11.24,9.94,j===1?10:14)
    lamp(-10,j*16)
   }
   for(let j=0;j<3;j++)chair(-9.99,j*4.1-9.8)
  }else if(kind==='hospital'){
   // Use the real ward frame for both the transfer lobby and the arriving
   // aircraft. The south clinic keeps its rehabilitation garden underneath.
   const padHeight=Y+(id===10?24.3:16.31)
   landmarks.at(-1).helipad={site:id,a:a+(face<0?pi:0),position:P(2,padHeight,21)}
   const mint=id===9?0x008ebd:id===10?0x15a396:0x00a696,red=0xfc6b54,sea=0x41b7be
   const floors=id===10?5:id===9?7:8,H=Y+3.62*floors+9.7
   // Orthogonal inpatient wards, a separate emergency wing with a helipad,
   // a covered drop-off and a planted entrance plaza.
   cast(P,-20,H-Y,0,20,62)
   cast(P,2,14,19,28,30)
   cast(P,1,11,-20,27,27)
   box(-20.25,Y,0,20.5,9.7,65,wallGlass,3,2.6,slate)
   box(-20.25,Y+9.69,0,22,.81,66,shell,0,2.8,shell,true)
   box(-21.15,Y+10.5,0,17.54,H-Y-10.5,60.42,0xeaffff,2,1.43,slate)
   box(-21.15,H,0,18.88,1.2,61.86,shell,0,2.08,ice,true)
   box(-21.15,H+1.2,0,15.6,3.93,16.1,slate,0,1.6,shell)
   box(-11.34,Y,0,6.3,H-Y+3.2,12.2,ice,0,.94,shell)
   box(-8.15,Y+6,0,.34,H-Y-13,9.77,0x91e7ea,4)
   box(-8.09,H-6.83,0,.44,9.48,9.72,shell)
   const plus=(x,y,z,size,color=shell,side=1)=>{
    box(x,y-size*.5,z,.22,size,size*.32,color,1)
    box(x+side*.039,y-size*.16,z,.21,size*.32,size,color,1)
   }
   plus(-7.77,H-2.1,0,7.44,mint)
   box(-30.04,H-9,0,.69,9,10.71,mint)
   plus(-30.51,H-4.41,0,7.13,shell,-1)
   if(id===8){
    // A stepped inpatient annexe and sea-facing shaded balconies.
    for(let j=0;j<3;j++){
     const d=21.13-4.15*j,z=-19.21+j*1.17,w=15.36-1.44*j
     box(-21.15,H+1.2+j*3.77,z,w,3.68,d,wallGlass,4,.52)
     box(-21.15,H+4.8+j*3.77,z,w+.88,.17,d+1.39,shell,0,.67,ice,true)
    }
    for(let s of [-1,1])for(let j=0;j<5;j++){
     const z=s*(8.16+4.65*j)
     box(-11.51,Y+10.41,z,.68,H-Y-10.41,.56,shell)
     box(-11.09,Y+10.42,z,.21,H-Y-10.42,.12,sea)
    }
   }else if(id===9){
    for(let j of [-1,1]){
     const z=j*27.8
     box(-20.83,H+1.2,z,12.64,5.21,5.01,wallGlass,4,1.14,ice)
     box(-20.83,H+6.41,z,13.46,.61,5.61,shell,0,.79,shell,true)
     for(let k=0;k<3;k++)box(-26+5.13*k,H+7.02,z,.19,2.17-k*.3,.19,marine)
    }
   }else if(id===10){
    for(let j of [-1,1]){
     const z=j*21.46
     for(let k=0;k<4;k++){
      const tilt=plan(P,-20.64,Y+11.2+k*3.52,z,19.46,14.31,1.99,-.04)
      prism(tilt,tilt.map(p=>p.clone().add(new V(0,.41,0))),shell,0,shell,true)
     }
    }
   }
   for(let j of [-1,1]){
    box(-21.1,Y+10.5,j*29.29,18.1,H-Y-10.5,2.92,shell,0,.95)
    box(-20.88,Y+10.5,j*30.72,8.93,H-Y-10.5,.59,sea)
    for(let k=0;k<floors;k++){
     const y=Y+9.7+k*3.62
     lvl=k%3===0?0:1
     box(-21.24,y,j*17.58,19.01,.49,22.78,k%3===0?shell:ice,0,.22,shell,true)
     if(k%3===0)box(-11.67,y+.43,j*17.66,.36,.23,22.8,sea)
    }
    lvl=1
    box(-11.35,Y+10.5,j*6.23,6.23,H-Y-7.58,.46,mint)
    box(-11.31,H+.75,j*18.84,.46,.26,21.74,cyan,1)
    if(id!==8||j===1){
     box(-20.5,H+1.2,j*18.84,10.99,1.17,12.77,marine)
     for(let k=-2;k<=2;k++)box(-20.5+k*2.19,H+2.37,j*18.84,1.57,.15,12.54,0x427597)
    }
   }
   lvl=0
   box(2.25,Y,21,24.5,14.6,27.4,0xb3e8f9,4,2.4,slate)
   box(2,Y+14.6,21,26.3,.76,28.5,shell,0,2.7,shell,true)
   box(2.25,Y,-21,24.5,10.3,27.4,0xb9e7ec,2,2.4,slate)
   box(2,Y+10.3,-21,26.3,.76,28.5,shell,0,2.7,shell,true)
   if(id===10){
    // The neighbourhood clinic has a sheltered outdoor physiotherapy loop.
    box(2,Y+15.36,21,22.5,.51,24.37,shell,0,2.9,0x7fa963)
    rim(2,Y+15.94,21,7.96,8.54,1.84,cream)
    for(let k of [-1,0,1]){
     box(2+4.13*k,Y+15.87,21,3.16,.49,6.67,ice,0,.55,0x4b946e)
     trunk(2+4.13*k,21,4.28,k?0:2,Y+16.36)
    }
    for(let d of [-1,1])for(let q of [-1,1]){
     box(2+d*2.27,Y+15.87,13.21+q*2,.14,2.67,.15,marine)
     box(2+d*2.27,Y+15.87,28.79+q*2,.14,2.67,.15,marine)
    }
    for(let q of [-1,1]){
     box(2,Y+18.54,21+q*7.79,5.22,.22,4.31,shell,0,.28,shell,true)
     for(let k of [-1,1])box(2+1.33*k,Y+15.87,21+q*7.79,.73,.5,2.27,copper)
    }
   }else{
    // Landing pads stay below the ward roof and off the public air lane.
    box(2,Y+15.36,21,20,.81,20,marine,0,4.48)
    round(2,Y+16.22,21,9.71,9.71,0x306674,32)
    rim(2,Y+16.26,21,8.32,8.32,.38,0xffcc5c)
    for(let j of [-1,1])flat(2,Y+16.28,21+j*2.46,8.5,1.4,shell)
    flat(2,Y+16.31,21,1.4,4.14,shell)
   }
   lvl=1
   if(id!==10)for(let j=0;j<12;j++){
    if(j===6)continue // Keep the rolling transfer channel clear.
    let a=j*TAU/12
    box(2+C(a)*9.51,Y+16.18,21+S(a)*9.51,.31,.17,.31,j%3?cyan:amber,1)
   }
   for(let q of [-1,1]){
    for(let j=0;j<(q===1?4:3);j++){
     const y=Y+3.49*j
     box(2.42,y,q*21,24.84,.61,28.12,shell,0,2.8,ice,true)
    }
    box(14.64,Y,q*29.3,.49,q===1?14.58:10.32,5.6,q===1?mint:slate)
    plus(15,Y+7.57,q*29.3,3.74,q===1?shell:cyan)
    if(id!==9){
     // Walkable recovery garden on the outpatient wing. Keep the existing
     // six trees and plant around them without advancing the nursery RNG.
     const deck=Y+11.06,z=-21+q*6.6
     const leaf=rng(10733+id*51+q)
     const bed=(x,w,d,n)=>{
      roofBed(P,x,deck,z,w,d,0x62543c,0xd7cebc,.82)
      for(const sign of (w>5?[-1,1]:[0])){
       const offset=x+sign*w*.34
       box(offset,deck+.25,z-q*(d*.5-.033),.626,.177,.103,0x595147)
       box(offset,deck+.308,z-q*(d*.5+.021),.527,.051,.038,0xffca83,1)
      }
      for(let i=0;i<n;i++){
       const t=i*2.4,r=Math.sqrt((i+.5)/n)
       const X=x+C(t)*r*(w*.5-.51),Z=z+S(t)*r*(d*.5-.51)
       const h=.53+.71*leaf(),b=.91+.54*leaf()
       if(!treeNursery)spray(P,X,deck+.61+.15*h,Z,b,h,i%7===1?(q<0?10:15):i%3?9:13)
       else{
        const floret=i%6===1||i%9===0
        treeNursery.addRoofPlant(P(X,deck+.61,Z),b,h,floret?(q<0?3:6):i%3?0:1,true)
        const a=1.58*w+2.4*i
        treeNursery.addRoofPlant(P(X+.38*C(a),deck+.61,Z+.38*S(a)),.72,.41+.25*leaf(),i%9===2?5:1,true)
       }
      }
     }
     bed(2+q*2.755,10.72,5.25,48)
     bed(2-q*5.51,4.82,4.32,19)
     for(let j=-1;j<=1;j++)trunk(2+j*5.51,-21+q*6.6,4.47,j===1?0:1,Y+11.67)
     if(q===-1){
      const iron=0x405461
      // Flush timber walkway from the shelter to the seaward lookout.
      const run=18.96,start=-5.47
      flat(start+run/2,deck+.012,-21,run+.051,2.95,0x6a6057)
      for(let j=0;j<79;j++){
       const tint=[0xbc9672,0xc69d78,0xc8a07c,0xc19d7a][(j*j+Math.floor(j*.31))%4]
       const board=plan(P,start+(j+.5)*.24,deck+.023,-21,.232,2.832)
       quad(...board.reverse(),tint,.296,2.832,.232,1,2.51*S(j*1.71),1.92*C(j*.48))
      }
      for(let s of [-1,1])flat(start+run/2,deck+.022,-21+s*1.45,run,.032,ice)
      lvl=2
      // Sealed movement joints stop short of the perimeter channel.
      for(let j=-5;j<=5;j++){
       flat(2+j*2.04,deck+.006,-21,.017,26.34,0xb1b8b9)
       if(j)flat(2,deck+.009,-21+j*2.22,24.14,.017,0xb1b8b9)
      }
      lvl=1
      // Mitred parapet and inset slot drain follow all eight roof edges.
      const outline=(r,h)=>plan(P,2,deck+h,-21,26.3-r*2,28.5-r*2,2.7-r*.586)
      const outer=outline(.46,0),wall=outline(.46,.45),sill=outline(.71,.45),inner=outline(.71,0)
      const drain=outline(.82,.014),edge=outline(1.04,.014),rail=outline(.58,1.18)
      for(let i=0;i<8;i++){
       const j=(i+1)%8
       quad(outer[i],wall[i],wall[j],outer[j],ice)
       quad(wall[i],sill[i],sill[j],wall[j],shell)
       quad(inner[j],sill[j],sill[i],inner[i],0xa6b7b9)
       quad(drain[i],edge[i],edge[j],drain[j],iron)
       const a=rail[i],b=rail[j],count=Math.ceil(a.distanceTo(b)/2.07)
       bar(a,b,.087,.081,iron)
       lvl=2
       for(let h of [.25,.5])bar(a.clone().setY(a.y-h),b.clone().setY(b.y-h),.027,.042,iron)
       for(let k=0;k<count;k++){
        const p=a.clone().lerp(b,k/count)
        bar(p.clone().setY(deck+.45),p,.062,.062,iron)
       }
       lvl=1
      }
      // Rooftop lift lobby, glazed doors, a cantilevered shelter and seats.
      box(-7.75,deck,-21,3.96,3.22,5.61,0xaeb9b4,-1,.19)
      box(-7.18,deck+3.22,-21,5.43,.24,6.06,shell,0,.27,ice,true)
      box(-5.72,deck,-21,.14,2.84,4.88,iron)
      const screen=(u,h)=>P(-5.635,deck+h,-21+u)
      quad(screen(-2.34,.08),screen(-2.34,2.72),screen(2.34,2.72),screen(2.34,.08),ice,52.25,-1,1,1,1,0)
      box(-5.59,deck+2.35,-21,.15,.125,4.79,iron)
      box(-5.54,deck,-21,.256,.044,4.82,0x9b9c96)
      box(-5.596,deck+.038,-21,.095,.115,4.67,iron)
      treeNursery?.roofShade(P(-6.04,deck+.023,-21),3.21,7.36,a)
      box(-5.51,deck+2.39,-21,.033,.041,3.02,0xfddcb3,1)
      box(-5.59,deck,-21,.084,2.35,.057,iron)
      lvl=2
      for(let s of [-1,1]){
       box(-5.59,deck,-21+s*1.16,.097,2.35,.081,iron)
       box(-5.61,deck+1.12,-21+s*1.17,.034,.096,2.29,ice)
       box(-5.479,deck+.88,-21+s*.18,.056,.66,.046,0xd1ad79)
       for(const h of [.96,1.46])box(-5.564,deck+h,-21+s*.18,.163,.04,.039,iron)
       box(-6.88,deck+.89,-21+s*2.818,1.55,1.99,.083,0x417685,-1.47)
       for(const X of [11.72,-7.73]){
        const Z=-21+s*6.6
        chair(X,Z,X>0?-1:1,deck)
        treeNursery?.roofShade(P(X,deck,Z),1.97,6.39,a)
        for(const dz of [-1.046,1.046])treeNursery?.roofShade(P(X,deck,Z+dz),1.49,.844,a)
       }
      }
      lvl=1
     }
    }else winterGarden(2,Y+11.06,-21+q*6.11,20.15,10.5)
   }
   door(14.86,21,7.36,3.18,3.66,undefined,red)
   door(14.86,-21,7.36,3.18,3.66,undefined,mint)
   door(-8.01,0,8.71,8.21,4.2,id,mint)
   // The luminous canopy bridges the rain gap to the pickup lane.
   for(let j of [-1,1]){
    box(19.58,Y,21*j,9.61,.11,14.85,slate)
    box(20.84,Y+4.24,j*21,8.41,.42,15.05,ice,0,.49,shell,true)
    for(let k of [-1,1]){
      box(24.62,Y+.09,21*j+k*6.81,.476,.144,.476,slate,0,.053)
      box(24.62,Y+.234,21*j+k*6.81,.31,4.086,.31,marine)
    }
    box(25.1,Y+4.26,j*21,.12,.28,14.43,j>0?red:mint,1)
    box(24.86,Y+4.66,j*21,.43,1.62,11.45,marine)
    label(P,25.101,Y+4.72,j*21,11.19,1.48,j>0?24:25)
    glowFloor(P(22,Y,j*21),8.71)
   }
   lvl=0
   // Both exits leave the concrete at its actual edge. The lower, second
   // piece steps down to the circular road, without cutting into the slab.
   const crown=Y+.09,ink=crown+.0045
   box(27.17,Y,0,6.1,.09,72.1,asphalt)
   const across=(u,v,h,H,z0,z1,tint,tag=0)=>{
     quad(P(u,h,z1),P(v,H,z1),P(v,H,z0),P(u,h,z0),tint,tag,1,1,1)
   }
   for(let j of [-1,1]){
    const edge=face===1?571.23:1051.27
    const end=z=>face*(Math.sqrt(edge*edge-z*z)-r)+.107
    const landY=Y+.004
    const through=(p,q,col,d,tag)=>{
       across(30.22,38,crown+d,landY+d,p,q,col,tag)
       quad(P(38,landY+d,q),P(end(q),roadY+.001+d,q),P(end(p),roadY+.001+d,p),P(38,landY+d,p),col,tag,1,1,1)
    }
    through(33*j-3.05,33*j+3.05,asphalt,0,.125)
    for(let k of [-1,1])through(j*33+k*2.71-.055,j*33+k*2.71+.055,shell,.0045,.187)
    across(29.9,30.02,ink,ink,14.82*j-10.62,14.82*j+10.62,shell,.187)
    across(29.9,30.02,ink,ink,27.55*j-2.11,27.55*j+2.11,shell,.187)
    across(24.32,24.44,ink,ink,8.85*j-4.65,8.85*j+4.65,shell,.187)
    across(24.32,24.44,ink,ink,29.45*j-.995,29.45*j+.995,shell,.187)
   }
   // Two flared slopes, 1:20 with tactile landings. The turquoise route
   // coming from the bus stop is painted continuously over the slope.
   for(let side of [-1,1]){
      const lo=side<0?22.32:30.22,hi=lo+1.8
      const h=side<0?Y+.003:crown,H=side<0?crown:Y+.003
      const z0=side<0?4.27:4.05,z1=side<0?4.05:4.27
      quad(P(lo,h,z0),P(hi,H,z1),P(hi,H,-z1),P(lo,h,-z0),0xc0c4bd,0,1,1,1)
      const at=x=>mix(h,H,(x-lo)/1.8)
      for(let k of [-1,1]){
        const a=side<0?hi-.715:lo+.217
        across(a,a+.498,at(a)+.0047,at(a+.498)+.0047,k*1.884-.273,k*1.884+.273,0xe9ae3c,.363)
        const u=side>0?lo:hi,v=side>0?hi:lo
        const one=P(u,crown,4.05*k),two=P(v,Y+.003,4.27*k),three=P(u,Y+.003,4.47*k)
        const l=tiers[lvl],start=l.vertices,co=color(0xb0b4ad)
        const A=side*k>0?two:three,C=side*k>0?three:two
        nm.crossVectors(tmp1.subVectors(one,A),tmp2.subVectors(C,A)).normalize()
        for(let p of [A,one,C])vert(l,p,nm,co,1,0,0,0)
        tri(l,start,start+1,start+2)
        across(lo,hi,h+.005,H+.005,k*2.41-.245,k*2.41+.245,0x60b6b1,.187)
        if(side>0)across(hi,37.975,Y+.005,Y+.005,k*2.41-.245,k*2.41+.245,0x60b6b1,.187)
        else across(-4.71,lo,Y+.005,Y+.005,k*2.41-.245,k*2.41+.245,0x60b6b1,.187)
      }
   }
   // A recessed ribbed mat finishes the accessible route at the door lip.
   // The sill is 44 mm above the plaza. Both edges run flush to its trim.
   const matRise=x=>Y+.044-.039*(x+7.395)/2.69
   const matRun=(a,b,r,u,co,tag,d=0)=>across(a,b,matRise(a)+d,matRise(b)+d,r,u,co,tag)
   matRun(-7.395,-4.705,-3.005,3.005,0xa3a7a6,-1)
   matRun(-7.319,-4.791,-2.939,2.939,0x354042,.341,.003)
   for(let k of [-1,1]){
      const x0=-7.395,x1=-4.705,z=k*3.005
      quad(P(x0,Y,z),P(x0,matRise(x0),z),P(x1,matRise(x1),z),P(x1,Y,z),0x818685,-1)
   }
   // Outside the entrance each turn has a visible lead-in on the island.
   for(let k of [-1,1]){
     const bayY=Y+.093
     roadInk(P(27.17,bayY,k*7.96),P(27.17,bayY,k*6.23),.154,ice)
     const mark=(x,z)=>P(27.17+x,bayY+.0013,k*7.03+z)
     for(let d of [-1,1])roadInk(mark(.61*d,.013),mark(0,-.81),.145,ice)
   }
   lvl=1
   for(let j=-5;j<=5;j++)across(24.53,29.81,ink,ink,j*.71-.145,j*.71+.145,cream,.187)
   for(let j of [-1,1]){
    plant(34.43,j*19,4.78,14.34,7.35,3)
    blooms(P,35.74,Y+.33,j*19,10.66,j>0?10:15)
    plant(-34.31,j*17,4.69,29.76,5.7,1)
    for(let k of [-1,1])trunk(-34.31,j*17+k*10.2,6.44,1,Y+.33)
    for(let k of [-1,0,1]){
     plant(7.41+k*4.91,5.17*j,4.33,2.73,4.06,k?1:4)
     plant(-19.37+k*8.03,37.79*j,4.86,4.16,5.72,5)
    }
    lamp(31.64,6.11*j)
    chair(17.41,6.62*j)
   }
   plaque(35.88,-7.1,8.61)
   lvl=2
   // Two parked medical shuttles have reflective stripes and individual
   // wheel wells. They sit inside their bays, outside the moving traffic.
   if(!venue)for(let j of [1,-1]){
    const U=(x,y,z)=>P(21.09+j*x,Y+.124+y,21*j+j*z)
    const b=(...arg)=>block(U,...arg)
    b(0,0,0,2.44,.02,5.96,0x26415d)
    b(0,.31,0,2.28,.71,5.69,shell,0,.19)
    b(0,1.02,.81,2.29,1.61,3.96,shell,0,.17)
    prism(plan(U,0,1.02,-1.98,2.21,1.81,.17),plan(U,0,2.04,-1.76,2.09,1.12,.14),marine,0,shell)
    b(0,2.04,-1.72,2.17,.14,1.16,ice)
    for(let k of [1,-1]){
     b(1.14*k,.77,0,.09,.26,5.31,red)
     b(1.148*k,1.43,1.67,.055,.69,1.37,water)
     b(1.15*k,1.21,0,.07,.89,.27,mint)
     b(1.161*k,1.49,0,.071,.27,.88,mint)
     b(k*.46,2.62,-.67,.78,.23,.36,k>0?red:cyan,1)
     b(k*.69,.67,-2.86,.51,.18,.08,0xfff4cc,1)
     b(k*.71,.73,2.865,.43,.19,.076,red,1)
     b(k*.48,1.61,2.807,.82,.68,.062,marine)
     b(k*.93,.32,-2.68,.16,.31,.18,navy)
     for(let m of [1,-1]){
      const point=(i,r,x)=>U(k*x,.355+r*S(i*pi/6),m*1.91+r*C(i*pi/6))
      for(let i=0;i<12;i++){
       const face=(r,d,x,c)=>{
        const A=point(i,r,x),B=point(i,d,x),C=point(i+1,d,x),D=point(i+1,r,x)
        if(k<0)quad(A,B,C,D,c)
        else quad(A,D,C,B,c)
       }
       face(.15,.354,1.21,0x142532)
       face(0,.15,1.214,slate)
       const A=point(i,.354,1.21),B=point(i,.354,.91),C=point(i+1,.354,.91),D=point(i+1,.354,1.21)
       if(k===1)quad(A,D,C,B,0x1b3443)
       else quad(A,B,C,D,0x1b3443)
      }
     }
    }
   }
  }else if(kind==='park'){
   // Tidal pools vary between districts. A pale gravel loop, water's edge,
   // curved bridge and its handrails are generated from continuous paths.
   const phase=sector*1.16
   const trim=[0xe65f42,0x138f90,0x7764af,0x32728d,0xe19549][sector%5]
   if(!venue)cap(plan(P,0,Y+.016,0,76,86,3.81),0x72b258,true,19)
   glowFloor(P(2.41,Y,-10.86),11.2,0)
   const pool=(t,k,h)=>{
    const swell=1+.08*C(4*t+phase)+.058*S(3*t+.7*phase)
    return P(k*18.87*C(t)*swell,h,-k*22.6*S(t)*swell)
   }
   const loop=(t,k,h=Y+.067)=>P((25.34+k+1.22*S(t*3))*C(t),h,-(29.81+k+1.42*S(t*2))*S(t))
   const n=52
   for(let j=0;j<n;j++){
    let a=j*TAU/n,b=(j+1)*TAU/n
    quad(loop(a,-1.68),loop(a,1.68),loop(b,1.68),loop(b,-1.68),0xf4d3a1)
    quad(pool(a,1,Y+.087),pool(a,1.106,Y+.05),pool(b,1.106,Y+.05),pool(b,1,Y+.087),0xc7bb8d)
    if(!venue)quad(P(0,Y+.081,0),pool(a,1.015,Y+.081),pool(b,1.015,Y+.081),P(0,Y+.081,0),sector%2?0x15899b:0x398f7d,18)
    lvl=1
    if(j%13!==0&&j%13!==12)for(let q of [-1,1])bar(loop(a,1.67*q),loop(b,1.67*q),.15,.105,cream)
    lvl=0
   }
   for(let dir of [-1,1]){
      const side=(u,z)=>P(dir*(24.83+13.17*u),Y+.09-.008*u,dir*z)
      quad(side(0,1.81),side(1,2.02),side(1,-2.02),side(0,-1.81),0xf4d3a1,0,1,1,1)
      for(let k of [-1,1]){
        const p=side(0,k*1.81),q=side(1,k*2.02)
        const A=p.clone(),B=q.clone();A.y=B.y=Y
        if(k<0)quad(p,A,B,q,0x998470)
        else quad(q,B,A,p,0x998470)
      }
      box(0,Y,dir*36,3.7,.09,13.98,0xc8b693,0,0,0xf4d3a1)
   }
   const bridge=(u,h,z)=>P(u*24.83,Y+.09+h+1.81*(1-u*u),z+S(u*pi)*1.61)
   for(let j=0;j<26;j++){
    const a=j/13-1,b=(j+1)/13-1
    lvl=0
    quad(bridge(a,0,1.81),bridge(b,0,1.81),bridge(b,0,-1.81),bridge(a,0,-1.81),j%2?0xc18b60:0xb98055,.285)
    for(let k of [-1,1]){
     bar(bridge(a,-.13,1.78*k),bridge(b,-.13,1.78*k),.28,.34,trim)
     lvl=1
     bar(bridge(a,.94,1.78*k),bridge(b,.94,1.78*k),.15,.15,trim)
     bar(bridge(a,.43,1.78*k),bridge(b,.43,1.78*k),.09,.11,cream)
     bar(bridge(a,.0,1.78*k),bridge(a,1.03,1.78*k),.14,.17,trim)
     if(j%4===1){
      glowFloor(bridge(a,0,1.57*k),4.1)
      const pole=bridge(a,0,1.56*k)
      bar(new V(pole.x,Y+.01,pole.z),pole,.26,.26,slate)
      bar(bridge(a,.97,1.78*k),bridge(a,1.28,1.78*k),.23,.23,0xfff5cb,1)
     }
     lvl=0
    }
   }
   // Last post and end caps sit at the same station as the final plank.
   lvl=1
   for(let k of [-1,1]){
     bar(bridge(1,.0,1.78*k),bridge(1,1.03,1.78*k),.14,.17,trim)
     for(let f of [-1,1])bar(bridge(f,1.03,1.78*k),bridge(f,1.11,1.78*k),.196,.219,cream)
   }
   lvl=0
   // A small bird island and a fountain throwing crossed arcs over the pond.
   if(!venue)round(-3.14,Y+.104,12.15,6.63,4.37,0xffdfae)
   if(!venue)round(-3.11,Y+.121,12.15,6.01,3.92,0x90bf52)
   lvl=1
   trunk(-5.87,12.36,6.42,5,Y+.121)
   trunk(-.48,11.41,4.53,2,Y+.121)
   if(!venue){
   round(2.41,Y+.137,-10.86,4.52,4.52,0x11b3c1,32,18)
   rim(2.41,Y+.146,-10.86,4.51,4.51,.34,ice)
   rim(2.41,Y+.144,-10.86,3.19,3.19,.21,0x8afffa,28,1)
   }
   const starCourt=id===32||id===36,lilyCourt=id===33||id===35
   for(let i=0;i<9;i++){
    const a=i*TAU/9,c=C(a),s=S(a)
    if(venue)break
    const jet=t=>P(2.41+4.02*t*c,Y+.16+(starCourt?6.7:lilyCourt?9.41:17.8)*t*(1-t),-10.86+4.02*t*s)
    for(let j=0;j<8;j++)bar(jet(j/8),jet((j+1)/8),.071,.072,0x70dff6,1)
   }
   if(!venue&&starCourt){
    // A pair of leaning celestial meridians, resting on a submerged plinth.
    box(2.41,Y+.15,-10.86,2.31,.81,2.31,navy,0,.51)
    const radius=4.21
    for(let side of [-1,1]){
     const arc=t=>P(2.41+radius*S(t)*.79,Y+5.12+radius*C(t),-10.86+radius*S(t)*.613*side)
     for(let j=0;j<42;j++)bar(arc(j*TAU/42),arc((j+1)*TAU/42),.136,.161,side>0?0xffc271:0x78f5ff,1)
    }
    const q=(h,k)=>plan(P,2.41,Y+h,-10.86,k,k,k*.27)
    prism(q(.95,.45),q(4.71,2.37),0x3896ac,0,ice)
    prism(q(4.71,2.37),q(7.81,.08),0xb9ffff,1,ice)
   }else if(!venue&&lilyCourt){
    box(2.41,Y+.15,-10.86,.59,2.16,.59,0x298a74)
    for(let j=0;j<10;j++){
     const a=TAU*j/10,h=3.17+(j%2)*1.33
     const p=(u,v,y)=>P(2.41+u*C(a)-v*S(a),Y+y,-10.86+u*S(a)+v*C(a))
     const A=p(0,0,2.21),B=p(2,.91,2.68),C1=p(3.4,0,h),D=p(2,-.91,2.68)
     quad(A,B,C1,D,j%2?0xffb0cc:0xf6e5ff)
     quad(A,D,C1,B,j%2?0xb36abd:0xd892aa)
    }
   }
   // Tiny carp in the sunlit shallows. Their pivots are stored in the
   // unused panel coordinates, so the entire shoal remains one draw call.
   const pivot=P(7.86,Y+.1,10.39)
   if(!venue)for(let j=0;j<7;j++){
    const t=j*2.39,c=C(t),s=S(t),r=1.12+j*.44,len=.72+.09*(j%4)
    const f=(u,v)=>P(7.86+(r+u*len)*c-v*s*len,Y+.104,10.39+(r+u*len)*s+v*c*len)
    const drawFish=(a,b,c,d,tint)=>quad(a,b,c,d,tint,22+j*.116,0,0,1,pivot.x,pivot.z)
    const coat=j%3===0?0xf8d58b:j%2?0xe96a42:0xfff2e0
    drawFish(f(-.23,.16),f(-.11,.58),f(.11,.58),f(.23,.16),coat)
    drawFish(f(-.21,-.13),f(-.23,.16),f(.23,.16),f(.21,-.13),j%2?shell:0xee6b33)
    drawFish(f(-.061,-.56),f(-.21,-.13),f(.21,-.13),f(.061,-.56),coat)
    drawFish(f(-.26,-.84),f(-.061,-.56),f(.061,-.56),f(.26,-.84),coat)
   }
   const corner=(x,z,d,side)=>{
    glowFloor(P(x,Y,z),9.7)
    const H=(u,y,v)=>P(x+side*u,y,z+side*v)
    block(H,0,Y,0,10.72,.14,14.39,cream,0,.66)
    for(let q of [-1,1])for(let k of [-1,1])block(H,q*3.66,Y+.14,k*5.41,.32,3.3,.32,marine)
    const crown=(h,w,d)=>plan(H,0,Y+h,0,w,d,.65)
    prism(crown(3.38,10.71,14.31),crown(5.26,4.61,8.81),trim,0,cream,true)
    prism(crown(5.26,5.41,9.52),crown(6.31,2.21,4.62),trim,0,cream,true)
    block(H,-1.31,Y+.14,0,4.46,1.17,10.11,copper)
    block(H,-1.31,Y+1.31,0,4.8,.13,10.52,cream)
    block(H,-2.44,Y+1.44,0,1.33,1.88,10.13,wallGlass,3)
    label(H,4.24,Y+2.12,0,6.81,1.32,d)
    for(let j of [-1,1])block(H,4.22,Y+2.12,j*3.44,.11,1.37,.13,marine)
    cast(P,x,4.71,z,10.71,14.31)
   }
   if(id===33){
    winterGarden(-25.25,Y,-32.77,11.28,13.32)
    corner(25.25,32.77,15,-1)
   }else if(id===36){
    observatory(-25.25,Y,-32.77,5.62)
    corner(25.25,32.77,12,-1)
   }else if(id===34){
    // Stretched canvas roof at the sailing club. All three cables meet
    // the mast rather than floating on the water.
    const x=25.25,z=32.77
    box(x,Y,z,11.33,.18,14.63,cream,0,.64)
    box(x,Y+.18,z,.31,11.2,.31,marine)
    for(let i=0;i<8;i++){
     const t=TAU*i/8,u=t+TAU/8
     const p=(v,f)=>P(x+5.16*C(v)*f,Y+9.83-f*(5.47-.94*S(v*2))-1.41*S(f*pi),z+6.43*S(v)*f)
     if(i%2===0)bar(P(x+5.16*C(t),Y,z+6.43*S(t)),p(t,1),.22,.22,water)
     for(let j=0;j<6;j++){
      let A=p(t,j/6),B=p(u,j/6),C=p(u,(j+1)/6),D=p(t,(j+1)/6)
      quad(A,B,C,D,i%2?0x67c1da:shell)
      quad(A,D,C,B,ice)
      bar(A,D,.086,.086,shell)
     }
    }
    for(let j of [-1,1])for(let k of [-1,1])chair(x+3.16*j,z+2.14*k,-j,Y+.18)
    corner(-25.25,-32.77,12,1)
   }else{
    corner(-25.25,-32.77,12,1)
    corner(25.25,32.77,15,-1)
   }
   if(id===33||id===35||id===36){
    for(let k=0;k<4;k++){
     const x=29.04+k*2.42
     for(let j of [-1,1]){
      box(x,Y,2.66*j,.22,2.31,.22,id===36?marine:copper)
      if(k<3)box(x+1.21,Y+2.21,2.66*j,2.53,.19,.21,trim)
     }
     const arch=t=>P(x,Y+2.29+2.33*S(t),2.66*C(t))
     for(let j=0;j<12;j++){
      bar(arch(j*pi/12),arch((j+1)*pi/12),.17,.22,trim)
      if(id===36){
       if(j%3===0)bar(arch(j*pi/12),arch((j+.83)*pi/12),.21,.27,0xbbffff,1)
      }else if(j%2===0){
       const t=(j+.5)*pi/12
       spray(P,x,Y+2.28+2.33*S(t),2.66*C(t),1.46,1.34,j%6===0?13:id===35?14:10)
      }
     }
    }
    glowFloor(P(32.36,Y,0),5.27,0)
   }
   for(let side of [-1,1]){
    flat(side*16.29,Y+.036,side*31.32,9.41,4.27,0xf3c889)
    // Shade trees are kept off the bridge, path and shelter foundations.
    for(let k of [-1,1])for(let j=0;j<3;j++){
     const x=side*(31.37+j%2*1.2+.724*S(1.617*sector+3.14*k+.812*j+side)),z=k*(10.59+j*5.47+.79*C(j*1.781+k+sector))
     trunk(x,z,5.61+(j+sector)%3*.8,[0,5,2,4,1][(sector+j+(k>0?2:0))%5])
     spray(P,x+side*1.94,Y+.38,z+1.31,2.42,1.26,13)
     spray(P,x+side*1.55,Y+.28,z-.81,2.18,1.1,sector%2?14:15)
    }
    for(let j=0;j<4;j++){
     const x=-side*(7.38+j*8.02+.908*S(sector+j*1.74)),u=side*(35.27+.82*C(sector*.677+j*2.451))
     trunk(x,u,6.01+1.15*C(j),[0,2,2,5,3][(j+sector)%5])
     if(!treeNursery)round(x,Y+.032,u,3.27,2.82,0x5e9b52,12)
     if(j>0)for(let p of [-1,0,1])spray(P,x+p*1.11,Y+.38,side*(38.1+p*.52),2.5,1.77,Math.abs(p)?13:10)
    }
    trunk(-side*28.86,28.31*side,7.81,1)
    lamp(24.6*side,-3.07*side,3.6,Y+.067)
    for(let k=0;k<3;k++)chair(27.72*side,side*(6.58+k*3.37),-side,Y+.016)
    const q=side*11.91,z=side*36.72
    round(q,Y+.061,z,4.95,4.04,cream)
    box(q,Y+.07,z,.15,3.72,.15,marine)
    const umbrella=(a,k)=>P(q+2.91*k*C(a),Y+3.82-k*.73,z-2.91*k*S(a))
    for(let k=0;k<12;k++){
     const a=TAU*k/12,b=TAU*(k+1)/12
     quad(umbrella(0,0),umbrella(a,1),umbrella(b,1),umbrella(0,0),k%2?trim:cream)
     quad(umbrella(0,0),umbrella(b,1),umbrella(a,1),umbrella(0,0),ice)
    }
    box(q,Y+.73,z,2.52,.11,1.63,copper)
    for(let k of [-1,1])box(q,Y+.063,z+1.34*k,2.33,.49,.47,copper)
   }
   plaque(35.71,9,9.45)
   lvl=2
   for(let n=0;n<16;n++){
    const t=(n+.5)*TAU/16
    if(n%4===0||n%4===3)continue
    const pt=loop(t,2.17),top=pt.clone();top.y+=1.26
    bar(pt,top,.14,.14,slate)
    const lamp=top.clone();lamp.y+=.28
    bar(top,lamp,.31,.33,0xffdd91,1)
    glowFloor(pt,5.71)
   }
   for(let side of [-1,1]){
    blooms(P,35.64*side,Y,-12.1*side,16,14)
    blooms(P,-23.68*side,Y,side*22.66,7.81,15)
    if(!venue)for(let j=0;j<9;j++){
     const z=(5+j*1.42)*side,x=side*(12.65-j*.74)+S(j)*1.66
     round(x,Y+.12,z,.76,.63,0x6fbc61,9)
     if(j%3===1)round(x,Y+.17,z,.27,.24,0xffccd3,7)
    }
   }
  }else if(kind==='pool'){
   const accent=id===4?0xec9961:0x167dac
   for(let j of [-1,0,1])glowFloor(P(-1,Y,j*17),17.5,0)
   glowFloor(P(25,Y,12),14.1,0)
   // Olympic pool with ten lanes, a smaller teaching basin, backstroke
   // flags, a sawtooth tribune and a scalloped, self-shading canopy.
   box(-1,Y,0,34,.31,58,0xbadade,0,1.32,0xffefcc)
   box(-1,Y+.31,0,25.55,.07,50.55,navy,0,.22,water)
   if(!venue)flat(-1,Y+.397,0,25,50,0x028fcc,18)
   box(25,Y,12,16.61,.27,27.31,0xa1cddd,0,1.57,cream)
   box(25,Y+.27,12,13.54,.07,23.41,navy,0,.95)
   if(!venue)flat(25,Y+.36,12,13.23,23.07,0x32c8dc,18)
   box(25,Y,-18.2,16.59,7.45,26.96,wallGlass,4,1.07,marine)
   box(25,Y+7.45,-18.2,17.21,.56,27.54,shell,0,1.49,ice,true)
   box(25,Y+8,-18.2,4.23,3.17,23.38,0x6ebace,3,1.06,shell)
   box(25,Y+11.17,-18.2,5.02,.49,24,accent,0,.74,accent,true)
   cast(P,25,9,-18.2,17,26.96)
   box(-27,Y,0,14.6,6.82,62,0x8ab5e0,3,1.37,shell)
   cast(P,-27,14,0,14.6,62)
   const roof=(t,u,v=0)=>P(-35.65+u*22.94,Y+13.52+u*2.42+1.16*S(t*TAU*3)+.6*S(u*pi)+v,65*t-32.5)
   for(let j=0;j<24;j++){
    const a=j/24,b=(j+1)/24
    lvl=0
    for(let k=0;k<3;k++){
     const p=k/3,q=(k+1)/3
     quad(roof(a,p),roof(b,p),roof(b,q),roof(a,q),k===1?ice:shell)
     quad(roof(a,p),roof(a,q),roof(b,q),roof(b,p),0x7fa5ba)
    }
    lvl=1
    bar(roof(a,1),roof(b,1),.21,.52,accent)
    bar(roof(a,0),roof(b,0),.23,.56,shell)
    bar(roof(a,1,-.31),roof(b,1,-.31),.13,.15,0xfff4cf,1)
    if(j%3===0){
     const z=65*a-32.5
     bar(P(-33.16,Y,z),roof(a,.11),.51,.63,marine)
     bar(P(-33.16,Y+8.78,z),roof(a,.68),.28,.35,slate)
     bar(roof(a,0),roof(a,1),.31,.45,shell)
    }
   }
   for(let j=0;j<10;j++){
    const x=-20.41-j*1.13,y=Y+6.84+.46*j
    lvl=0
    box(x,Y+6.82,0,1.16,y-Y-6.47,59,0x528fcd,0,0,ice)
    lvl=1
    for(let k of [-1,1]){
     let a=-.16+14.58*k,d=13.69
     if(!venue)quad(P(x+.35,y+.37,a-d),P(x+.35,y+1.22,a-d),P(x+.35,y+1.22,a+d),P(x+.35,y+.37,a+d),j%3?0x277acc:accent,17,42,1)
    }
   }
   door(33.36,-18.2,7.54,3.16,3.74,id,accent)
   quad(P(33.975,Y+.044,-16.18),P(38,Y+.003,-16.18),P(38,Y+.003,-20.22),P(33.975,Y+.044,-20.22),cream,0,1,1,1)
   plaque(35.7,9.58,11.61)
   for(let j=0;j<11;j++){
    const x=-13.5+j*2.5,c=j<3||j>7?0x3356a0:0xffdb47
    for(let k of [-1,1]){
     if(!venue)box(x,Y+.402,k*22.5,.17,.13,5,0xf96849)
     if(j<10){
      const X=x+1.25
      box(X,Y+.31,k*25.71,.725,.1,.742,0x22313f,0,.063)
      box(X,Y+.41,k*25.71,.61,.52,.64,shell)
      box(X,Y+.93,k*25.71,.78,.12,.67,0x266195)
      if(!venue)flat(X,Y+.417,k*23,1.51,.22,0x054482)
     }
    }
    if(j<10&&!venue)flat(x+1.25,Y+.414,0,.2,46,0x04548a)
    if(!venue)for(let k=-8;k<8;k++)box(x,Y+.402,k*2.5+1.25,.15,.13,2.49,k%2?cream:c)
   }
   for(let j of [-1,1]){
    const z=j*19.87
    for(let k of [-1,1]){
     box(-1+14.75*k,Y+.31,z,.13,3.37,.13,navy)
     plant(1+24*k,j*37.19,5.72,6.72,7.94,3)
     plant(1+16*k,j*37.19,5.72,6.72,7.13,0)
     plant(1+8*k,j*37.19,5.72,6.72,6.82,5)
    }
    beam(-15.75,Y+3.59,z,13.75,Y+3.59,z,.064,.065,navy)
    for(let k=-10;k<10;k++){
     let x=-1+k*1.4,y=Y+3.59,c=k%2?amber:0x3695c3
     const A=P(x,y,z),B=P(x+1.26,y,z),C=P(x+.63,y-.87,z)
     quad(A,B,C,C,c);quad(A,C,B,B,c)
    }
    lamp(29.46,j*35.28)
   }
   lvl=2
   if(id===4){
    if(!venue)for(let k=-1;k<=1;k++)flat(25+3.19*k,Y+.38,12,.11,20.04,ice)
   }
   else{
    // Two open slides terminate over the shallow pool. Their curved
    // sections share a deck, stair and cross-braced supports on dry land.
    lvl=1
    box(25,Y+6.92,27.68,10.44,.38,4.58,ice,0,.44,shell,true)
    for(let k of [-1,1]){
     const color=k>0?0xfc734a:0x199fc4
     for(let j of [-1,1])box(25+k*4.12,Y,27.68+j*1.76,.41,6.92,.41,slate)
     const slide=(t,j)=>{
      const rad=j*pi/6
      const run=25.81-18.64*t
      return P(25+k*(2.54+1.41*S(TAU*t))+.83*C(rad),Y+8.17-6.77*t+S(t*TAU)*.61-.83*S(rad),run)
     }
     for(let n=0;n<36;n++)for(let j=0;j<6;j++){
      const a=n/36,b=(n+1)/36
      const A=slide(a,j),B=slide(a,j+1),C1=slide(b,j+1),D=slide(b,j)
      quad(A,B,C1,D,color)
      quad(A,D,C1,B,j===0||j===5?shell:color)
      if(j===0||j===5)bar(j===0?A:B,j===0?D:C1,.08,.08,shell)
     }
     for(let j of [9,22]){
      const p=slide(j/36,3)
      bar(P(25+7.65*k,Y+.27,27.68-1.87-18.64*j/36),p,.21,.26,navy)
     }
     beam(25+k*4.16,Y+7.52,29.71,25+k*4.16,Y+8.52,29.71,.15,.16,marine)
    }
    beam(20.84,Y+8.44,29.71,29.16,Y+8.44,29.71,.13,.15,marine)
    for(let k=0;k<24;k++)box(30.34+.255*k,Y+7.09-.308*k,27.68,.296,.21,2.23,slate)
    for(let s of [-1,1]){
     beam(30.22,Y+7.24,27.68+s*1.12,36.34,Y+.09,27.68+s*1.12,.18,.17,marine)
     beam(30.22,Y+8.21,27.68+s*1.12,36.34,Y+1.06,27.68+s*1.12,.1,.1,marine)
     for(let i=0;i<=4;i++)box(30.22+1.53*i,Y+7.24-1.7875*i,27.68+s*1.12,.09,.97,.09,marine)
    }
   }
   if(!venue)for(let j=0;j<6;j++)chair(13.59,13.6-j*5.4,-1,Y+.31)
   for(let j of [-1,1]){
    blooms(P,33.63,Y,j*33.64,9.7,14)
    for(let k=0;k<4;k++){
     const x=-.37+k*2.66
     box(x,Y+.31,28.34*j,.71,1.46,.71,navy)
     box(x,Y+1.77,28.34*j,1.04,.32,1.09,ice)
    }
   }
  }
  // Narrow linear gardens on the unused flanks of public lots. The long
  // pedestrian strip stays level, with breaks between the planting beds.
  function gardenWalk(side){
   const margin=full?71.5:43
   const z=side*(margin+(face>0&&!full?9.7:5.94))
   const palette=[0x14959e,0xf09d58,0x3879c3,0xc26364,0x1da987]
   const style=(id*3+(side>0?1:4))%5, accent=palette[style]
   const floor=6.21
   lvl=1
   box(0,base,z,65.4,floor-base,8.24,0xd3dfde,0,1.71,0xe0d3bb)
   const edging=side*(margin+(face>0&&!full?3.36:.83))
   // Tactile pavement runs down both sides of the open promenade.
   flat(0,6.174,edging,62.2,.29,0xe0af68)
   for(let sign of [-1,1]){
    const x=sign*21.69
    box(x,floor,z,19.54,.38,6.91,ice,0,1.71,0x649c56)
    for(let k=-1;k<=1;k++){
     const h=(style===1?5.86:6.86)+.72*C(k*4+sign*.67+id*1.23)
     const form=(k===0&&style!==1)?[2,0,0,4,5][style]:[0,1,3,0,2][style]
     trunk(x+k*6.02,z+side*(.54+.54*k),h,form,floor+.38)
    }
    lvl=2
    for(let n=-4;n<=4;n++){
     spray(P,x+1.88*n,floor+.59,z-side*2.51,2.18,.83,((n+id)%3===0?11:9))
    }
    // The low seat wall projects towards the entrance, away from the
    // neighbouring building. Floor light is baked into the same map as the road.
    for(let d of [-1,1]){
     const b=x+d*5.46,u=z-side*3.76
     box(b,floor,u,4.52,.42,.57,slate)
     box(b,floor+.42,u,4.81,.13,.77,0xb76d42)
     box(b,floor+.56,u+side*.28,4.71,.44,.13,0xca8655)
    }
    lvl=1
    const lampZ=z-side*2.94,X=sign*9.84
    box(X,floor,lampZ,.177,3.67,.177,navy)
    box(X,floor+3.67,lampZ,.374,.67,.374,0xffedb4,1)
    box(X,floor+4.34,lampZ,.51,.07,.51,marine)
    glowFloor(P(X,floor,lampZ),6.46)
   }
   if(style===0||style===3){
    // A little shade pavilion with one long reading table.
    for(let j of [-1,1]){
     for(let q of [-1,1])box(j*5.51,floor,z+q*2.29,.25,3.23,.25,0x886445)
     box(0,floor,z+j*1.35,8.84,.41,.57,marine)
     box(0,floor+.41,z+j*1.35,9.11,.12,.66,0xe79458)
     box(j*3.22,floor,z,.24,.84,1,slate)
     box(0,floor+3.14,z+j*2.29,12.7,.25,.31,0xb2754b)
    }
    box(0,floor+.84,z,9.42,.14,1.27,0xffcf83)
    prism(plan(P,0,floor+3.43,z,13.4,6.04,.78),plan(P,0,floor+3.92,z,12.2,1.33,.32),accent,0,ice,true)
    cast(P,0,3.7,z,12.9,5.97)
    lvl=2
    for(let j=-5;j<=5;j++)box(j*1.17,floor+3.36,z,.18,.094,6.47,shell)
    for(let j of [-1,1])box(0,floor+3.27,z+j*1.58,8.86,.105,.17,0xffe1a6,1)
    glowFloor(P(0,floor,z),8.13)
   }else if(style===2){
    // Twin parasols, low round tables and curved fabric hems.
    for(let j of [-1,1]){
     const x=j*4.46
     box(x,floor,z,.13,3.64,.13,ice)
     box(x,floor+.8,z,2.1,.16,2.1,shell,0,.57,0xd79a65,true)
     const ring=(r,h)=>Array.from({length:12},(_,n)=>P(x+r*C(n*pi/6),h,z+r*S(n*pi/6)))
     const a=ring(3.09,floor+2.75),b=ring(.34,floor+3.64)
     for(let n=0;n<12;n++){
      const next=(n+1)%12,color=n%2?0xfff2cc:0xf7824a
      quad(a[n],b[n],b[next],a[next],color)
      quad(a[next],b[next],b[n],a[n],color)
     }
     cap(b,accent,true)
     cast(P,x,3,z,4.3,4.3,true)
     for(let i of [-1,1])box(x+i*1.64,floor,z,.62,.48,2.12,0xb36f48,0,.24,0xdb9962)
    }
   }else{
    // Bicycle bays. Each wheel has two visible faces; the rack bears the
    // front hub and all frames clear the walking strip.
    box(0,floor,z,13.27,.064,4.71,ice,0,.62,0x4a98a0)
    box(0,floor+.064,z+side*.91,12.7,.21,.22,marine)
    for(let j=-3;j<=3;j++){
     const X=1.81*j
     box(X,floor+.064,z+side*.91,.43,.58,.32,slate)
     box(X,floor+.644,z+side*.91,.46,.048,.35,cyan,1)
     if((j+id)%4===0)continue
     lvl=2
     const p=(u,v,k=0)=>P(X+k,floor+.064+v,z+u*side)
     for(let q of [-1,1]){
      const wheel=(a,r)=>p(q*.508+r*C(a),.337+r*S(a))
      for(let k=0;k<10;k++){
       const a=k*TAU/10,b=(k+1)*TAU/10,A=wheel(a,.337),B=wheel(b,.337),D=wheel(a,.275),E=wheel(b,.275)
       quad(A,B,E,D,navy);quad(D,E,B,A,navy)
      }
      bar(p(q*.508,.337),p(0,.3),.055,.06,accent)
      bar(p(q*.508,.337),p(q*.29,.81),.055,.06,shell)
     }
     bar(p(-.29,.81),p(.29,.81),.065,.07,accent)
     bar(p(.29,.81),p(.32,1.1),.053,.065,navy)
     bar(p(0,.3),p(.29,.81),.05,.06,accent)
     bar(p(0,.3),p(-.29,.87),.05,.06,shell)
     box(X,floor+.934,z-side*.29,.235,.086,.31,navy)
     box(X,floor+1.137,z+side*.32,.63,.084,.066,slate)
     lvl=1
    }
   }
  }
  gardenWalk(-1);gardenWalk(1)
  if(venue)venue.finish()
  lvl=0
 }
 // Every campus entrance meets the retail promenade opposite via a raised
 // curb cut and a marked crossing. Project each corner onto its own radius
 // rather than faking a straight street through the ring.
 // Street furniture is addressed by its actual stop. The directory on
 // both sides of the pole is drawn from the coordinates of that district.
 const waypoints=[]
 function stopPlate(P,x,y,z,w,stop,flip=1){
   const d=stop.index,h=w*1.5
   const p=(u,v)=>P(x,y+v*h,z+flip*(u-.5)*w)
   quad(p(0,0),p(0,1),p(1,1),p(1,0),shell,16,-250/1024,377/2944,1,
    ((d%4)*256+253)/1024,1-(1024+384*Math.floor(d/4)+380)/2944)
 }
 function printStops(){
  if(!uCivic.value.image?.getContext)return
  const g=uCivic.value.image.getContext('2d')
  const ink='#0d263e',paper='#faf8ea',teal='#007880',blue='#12467f',rose='#ea6246'
  const pen=(size,c,weight=600)=>{g.font=weight+' '+size+'px "Microsoft YaHei",Arial,sans-serif';g.fillStyle=c}
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const arc=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
  const pair=(a,b,c,d,color,w)=>{g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()}
  for(let stop of waypoints){
    const outside=stop.r>870,layer=outside?blue:teal,key=outside?'O':'I',index=stop.index
    const loop=waypoints.filter(q=>outside===(q.r>870)).sort((a,b)=>a.angle-b.angle)
    const i=loop.indexOf(stop),mark=j=>key+String(1+j).padStart(2,'0')
    g.save();g.setTransform(1,0,0,1,(index%4)*256,1024+Math.floor(index/4)*384)
    rect(0,0,256,384,paper);rect(0,0,256,62,layer)
    pen(18,'white');g.fillText(outside?'滨海外环':'内湾环路',15,29)
    pen(12,'#b8e7e6',500);g.fillText(outside?'OUTER  PROMENADE':'INNER  PROMENADE',15,47)
    pen(30,'white',700);g.fillText(mark(i),175,41,66)
    pen(27,ink);g.fillText(stop.name,16,100,222)
    pen(12,layer,600);g.fillText('街区位置  /  YOU ARE HERE',16,121)
    rect(15,135,226,108,'#ddede8')
    const p=(a,r)=>[66+r*C(a),188-r*S(a)]
    arc(66,188,44,layer);arc(66,188,39,'#cfdfd4')
    arc(66,188,35,'#b0d5e8');arc(66,188,29,ink);arc(66,188,25,'#f6f1d9')
    for(let j=0;j<6;j++)pair(...p(j*pi/3,22),...p(j*pi/3,42),'#eef8f2',1.73)
    arc(66,188,13,'#7caf80');arc(66,188,7,'#477c60')
    for(let pt of loop)arc(...p(pt.angle,outside?42:27),3,ink)
    arc(...p(stop.angle,outside?42:27),8,'white')
    arc(...p(stop.angle,outside?42:27),5.7,rose)
    pen(11,ink,700);g.fillText('N',224,158);pair(228,166,228,181,ink,1.5);pair(228,165,224,172,ink,1.8)
    pen(15,ink);g.fillText('源之大树',127,181)
    pen(12,teal,500);g.fillText('TREE OF ORIGIN',127,198)
    pen(12,ink);g.fillText(outside?'外城海岸':'内城海岸',127,222)
    rect(15,253,226,1,ink);pen(12,ink);g.fillText('沿环路  /  AROUND THE BAY',16,274)
    for(let j=0;j<2;j++){
      const k=(i+1-j*2+loop.length)%loop.length,v=loop[k]
      const distance=Math.abs(Math.atan2(S(stop.angle-v.angle),C(stop.angle-v.angle)))*stop.r
      const a=306+25*j
      rect(15,a-18,37,22,layer);pen(13,'white',700);g.fillText(mark(k),20,a-3,28)
      pen(16,ink,600);g.fillText(v.name,60,a,103)
      pen(13,ink,500);g.fillText(Math.round(distance/10)*10+' m',179,a,54)
    }
    rect(15,347,226,2,rose)
    pen(12,ink);g.fillText('海湾纪行    /    BAY PASSAGE',16,369)
    g.restore()
  }
  uCivic.value.needsUpdate=true
 }
 function civicAccess(a,r,face,kind,id){
  const F=frame(a,r),P=(x,y,z)=>F(x*face,y,z*face),box=(...args)=>block(P,...args)
  const R=face>0?576:1046.5,Z=kind==='school'?19.71:kind==='pool'?-18.2:0
  const x=(d,z)=>face*(Math.sqrt((R+d*face)**2-z*z)-r)
  const lane=(lo,hi,z0,z1,h,H,c)=>{
   quad(P(x(lo,z1),h,z1),P(x(hi,z1),H,z1),P(x(hi,z0),H,z0),P(x(lo,z0),h,z0),c,c===shell||c===ice?.187:0,1,1,1)
  }
  lvl=1
  // Daylight zebra markings remain readable between the illuminated stops.
  for(let k=-4;k<=4;k++)lane(k-.236,k+.236,Z-2,Z+2,6.225,6.225,shell)
  for(let side of [-1,1]){
   const z=Z+side*3.59
   lane(side<0?-4.29:.32,side<0?-.32:4.29,z-.16,z+.16,6.225,6.225,ice)
   const m=Z+3.19*side
   const A=x(-4.77,m)-1.49,B=x(4.77,m)+1.47
   for(let q of [A,B]){
    box(q,6.14,m,.52,.079,.52,0x53626a,0,.067)
    box(q,6.219,m,.367,.256,.367,0x263a45,0,.03)
    for(let ix of [-1,1])for(let iz of [-1,1])
      box(q+ix*.203,6.219,m+iz*.203,.043,.018,.042,ice,0,.008)
    box(q,6.475,m,.22,3.025,.22,marine)
    box(q,6.7,m,.23,.074,.23,0xffb952)
    box(q,6.847,m,.23,.042,.23,0xffefbe)
    box(q,9.5,m,.51,.41,.51,0xffeb95,1)
    box(q,9.91,m,.66,.14,.64,navy)
    glowFloor(P(q,6.22,m),6.1)
   }
  }
  const a0=Z-2.02,b0=Z+2.02
  const landing=kind==='park'?6.352:kind==='school'?6.305:6.273
  const ramp=(a,b,col,d=0)=>{
    quad(P(38,landing+d,b),P(x(-4.68,b),6.221+d,b),P(x(-4.68,a),6.221+d,a),P(38,landing+d,a),col,d?.363:0,1,1,1)
  }
  ramp(a0,b0,0xe6d3b6)
  ramp(a0+.29,a0+.56,0xe8ab36,.005)
  lane(4.71,6.23,a0,b0,6.221,6.144,0xe6d3b6)
  for(let z of [a0,b0]){
    const skirt=(l,r,h,k)=>{
      let points=[P(l,h,z),P(r,k,z),P(r,6.138,z),P(l,6.138,z)]
      if(z===b0)points.reverse()
      quad(...points,0xa39e91)
    }
    skirt(38,x(-4.68,z),landing,6.221)
    skirt(x(4.71,z),x(6.23,z),6.221,6.144)
  }
  // Blue-roofed shelters face the carriageway. Two seats, a timetable,
  // route marker and narrow overhead strip share the nearby station palette.
  const s=kind==='school'?-1:1,M=Z+14.31*s,q=x(-4.8,M)-3.26
  const target=landmarks.at(-1)
  const stop={name:target.name,r:R,angle:Math.atan2(-P(q,0,M).z,P(q,0,M).x+870),index:waypoints.length}
  waypoints.push(stop)
  target.stop={x:q,z:M,s,r:R,index:stop.index}
  // Shoulder-height viewpoints in the coordinate system of the venue. The
  // third view is tied to this actual platform, including its handedness.
  const near={
    stadium:[
     ['田径场',[21.26,1.61,27.74],[12.89,3.41,-23.64],62],
     ['看台边',[-18.44,1.42,-37.49],[-27.14,5.51,-6.3],58]
    ],
    school:[
     ['校园路',[-7.32,1.54,-5.43],[-10.07,1.09,-13.8],61],
     ['体育馆',[33.8,1.62,31.06],[3.,1.93,24.],61]
    ],
    hospital:[
     ['门诊前',[35.06,1.65,3.18],[10,2.22,8.34],61],
     ['庭院里',[20.47,1.33,4.17],[15.83,1.42,7.87],55]
    ],
    park:[
     ['木桥边',[28.72,1.64,-4.43],[11.72,2.93,3.38],63],
     ['水庭里',[24.32,1.58,6.3],[1.88,2.36,-8.28],58]
    ],
    pool:[
     ['池畔',[12.92,2.01,22.54],[-9.18,1.73,-4.56],57],
     ['出发台',[1.66,1.7,-27.218],[-7.32,.59,-22.81],54]
    ]
  }[kind]
  near.push(['候车亭',[q+2.624,1.659,M-5.49*s],[q-.827,1.741,M+.55*s],60])
  if(kind==='park'){
    const star=id===32||id===36,lily=id===33||id===35
    near.push(
      ['锦鲤池',[10.492,3.256,7.64],[7.616,.081,10.219],51],
      ['睡莲',[11.154,.755,9.17],[8.652,.12,10.16],34],
      [star?'潮汐星仪':lily?'珐琅莲花':'涌泉',[14.43,3.397,-7.431],[2.41,star?3.94:lily?3.12:1.91,-10.86],47])
  }else if(kind==='hospital')near.push(
      ['门诊入口',[2.73,1.674,1.71],[-8.36,1.73,0],52],
      ['急救车位',[24.751,1.574,15.95],[20.685,1.442,20.213],57])
  else if(kind==='school')near.push(['教学楼前',[28.56,1.7,-26.1],[21.33,1.47,-26.36],53])
  else if(kind==='pool')near.push(['浅水区',[16.32,2.11,5.77],[29,.56,16],61])
  else if(kind==='stadium')near.push(['球门外',[5.75,1.67,42.12],[.25,1.2,38.37],63])
  const local=([x,h,z])=>P(x,6.27+h,z)
  target.scenes=near.map(([caption,eye,aim,fov])=>({caption,eye:local(eye),aim:local(aim),name:target.name,fov}))
  lvl=1
  box(q,6.14,M,3.4,.11,11.2,ice,0,.3)
  box(q-1.43,6.25,M,.19,2.64,10.51,0x2b4a53,0,0,slate)
  const iron=0x223543,trim=0xb2c0bb,oak=0xbc8056
  for(let j of [-1,1]){
    for(let k of [-1,1]){
      box(q+1.41*k,6.25,M+j*5.09,.26,.15,.26,iron,0,.031)
      box(q+1.41*k,6.4,M+j*5.09,.145,2.96,.145,navy)
      box(q+1.41*k,7.33,M+j*5.09,.152,.082,.152,0xffbc58)
    }
    const u=M+2.01*j
    for(let k of [-1,0,1]){
      const v=u+k*1.53
      box(q-.566,6.25,v,.49,.056,.211,iron,0,.024)
      box(q-.612,6.306,v,.132,.311,.106,iron)
      box(q-.54,6.617,v,.72,.068,.089,iron)
      box(q-.864,6.617,v,.078,.589,.096,iron)
      box(q-.236,6.678,v,.039,.215,.039,iron)
      box(q-.503,6.88,v,.567,.041,.051,iron)
    }
    for(let k=0;k<4;k++)box(q-.306-k*.149,6.685,u,.14,.063,3.62,0xab6945,.285,.009)
    for(let k=0;k<4;k++)box(q-.813,6.763+k*.113,u,.027,.105,3.62,oak,.285)
    box(q+1.412,8.909,M+j*5.09,.242,.102,.228,slate)
    box(q-.061,9.174,M+j*5.09,2.936,.346,.178,slate)
  }
  glowFloor(P(q,6.25,M),6.79,0)
  box(q,9.36,M,3.69,.23,11.27,water,0,.25,0x2677a0,true)
  box(q+1.62,9.13,M,.21,.23,10.28,iron)
  box(q+1.739,9.236,M,.033,.048,10.25,cyan,1)
  for(let j of [-1,1])box(q+.047,9.264,M+j*2.491,.18,.064,4.227,0xfff4d8,1)
  label(P,q-1.32,7.622,M,7.344,.987,id)
  // Enamel street index and route diagram, matching the panel by the kerb.
  for(let j of [-1,1]){
    box(q-1.312,7.02,M+j*4.307,.064,1.66,1.148,iron,0,.024)
    stopPlate(P,q-1.272,7.077,M+j*4.307,1.016,stop)
    box(q-1.280,6.957,M+j*4.307,.177,.043,1.11,trim)
  }
  box(q+1.251,6.25,M,.267,.008,9.232,0xe6b94a,.363)
  lvl=2
  const stemZ=M-6.53*s
  box(q+1.41,6.14,stemZ,.445,.094,.445,slate,0,.08)
  box(q+1.41,6.234,stemZ,.238,.268,.238,0x253849)
  box(q+1.41,6.502,stemZ,.14,3.318,.14,navy)
  box(q+1.41,7.24,stemZ,.19,1.49,1.01,0x12689a,0,.021)
  box(q+1.41,8.73,stemZ,.31,.147,1.115,0xffcb68,1,.045)
  box(q+1.41,9.642,stemZ,.347,.18,.811,0x0e4956,0,.043)
  for(let j of [-1,1]){
    stopPlate(P,q+1.41+.104*j,7.285,stemZ,.938,stop,j)
    box(q+1.41+.173*j,9.677,stemZ,.031,.076,.68,0x7cffff,1)
  }
  lvl=0
 }
 // Low market pavilions preserve a view of the public buildings from the
 // railway. Bays are sized by the same arc-length lot grid as nearby towers.
 function promenade(a,r,f,sector,lot,pitch){
  const F=frame(a,r),P=(x,y,z)=>F(x*f,y,z*f)
  const y=6.14,accent=[0xe1835e,0x1798a8,0xea9f46][(sector+lot)%3]
  const half=Math.min(15.52,pitch*.45)
  lvl=0
  block(P,0,y,0,25,.086,2*half,ice,0,1.26,0xf0d6b0)
  if((lot+sector)%3!==1){
   const id=11+(lot+sector*5)%13
   glowFloor(P(1,y,0),10)
   block(P,-5.71,6.226,0,9.31,4.31,16.42,0xb2dce6,3,.42,navy)
   block(P,-5.71,10.536,0,10.47,.44,17.61,0x52677a,0,.67,shell,true)
   block(P,-5.71,10.976,0,9.33,.43,16.45,accent,0,.67,0x6cb959)
   cast(P,-5.71,4.37,0,10,17)
   lvl=1
   awning(P,-1.04,9.1,0,10.45,id,2.57)
   block(P,-10.441,8.452,0,.291,1.92,12.72,navy)
   label(P,-10.624,8.55,0,12.49,1.71,id,-1)
   for(let side of [-1,1]){
    lightbox(P,-5.71,8.24,side*8.21,0,side,7.56,1.96,24+(lot+sector*3)%16)
    block(P,-5.71,10.563,side*8.809,9.14,.115,.074,accent,1)
   }
   block(P,-.922,6.23,0,.32,2.77,2.42,navy)
   block(P,-.736,6.29,0,.094,2.51,2.26,0x418c9d)
   block(P,-.65,6.33,0,.11,2.49,.11,ice)
   block(P,-.64,7.21,0,.092,.08,2.11,0xffdf9d)
   block(P,-5.66,11.41,0,2.55,.68,5.32,slate)
   for(let k=-2;k<=2;k++)block(P,-5.66,12.09,k*.97,2.21,.16,.61,ice)
   for(let j of [-1,1]){
    block(P,8.41,6.226,j*9.66,4.56,.39,5.6,marine,0,.67,0x5d9457)
    tree(P,8.41,6.616,j*9.66,6.1,lot%2?0:3)
    const x=4.86,z=5.35*j
    block(P,x,6.226,z,1.61,.79,1.6,ice,0,.41,0xbd7950)
    block(P,x,7.016,z,.109,2.31,.109,slate)
    prism(plan(P,x,9.01,z,4.15,4.15,1.2),plan(P,x,9.43,z,.76,.76,.18),accent,0,shell,true)
    for(let k of [-1,1])block(P,x,6.226,z+1.32*k,1.45,.44,.57,0xc28050)
    lvl=2
    block(P,-.26,6.226,j*4.22,1.16,.87,4.18,slate,0,.14,0xc2774e)
    for(let k=-1;k<=1;k++){
     const Z=j*4.22+1.24*k
     block(P,-.22,7.096,Z,.96,.22,1.15,0xffe8c4,0,.04)
     if(id===14||id===13||id===22)spray(P,-.19,7.59,Z,1.09,.67,[10,11,9][k+1])
     else block(P,-.13,7.315,Z,.39,.42,.62,k===1?accent:ice)
    }
    lvl=1
   }
  }else{
   lvl=1
   for(let s of [-1,1]){
    block(P,0,6.226,s*8.86,22.81,.44,7.53,ice,0,1.76,0x749955)
    for(let k=-1;k<=1;k++)tree(P,7.55*k,6.666,s*8.86,6.36,k===0?2:0)
    lvl=2
    for(let k of [-1,1])block(P,k*6.14,6.226,3.77*s,5.42,.51,.75,0xc28050)
    lvl=1
   }
  }
  lvl=0
 }
 // Tidal islands. Six wide sectors in the centre and twenty-four harbour
 // districts outside the railway. A single coordinate system sets every curb.
 for(let outer of [false,true]){
  const count=outer?24:6,da=TAU/count,f=outer?1:-1,r0=outer?957.5:665
  const radius=d=>r0+f*d
  const street=(a,b,d,w,y,h,col,top,kind=0,cap=0,side=0)=>strip(a,b,radius(d)-w/2,radius(d)+w/2,y,h,col,top,kind,cap,side)
  for(let i=0;i<count;i++){
   const mid=da*i,port=i%(count/6)===0,half=da*.5-(outer?rand(11.8,17)/975:rand(12,19)/570)
   const a=mid-half,b=mid+half,lanes=mid-da*.5
   const light=crowns[(i+(outer?1:0))%6],palette=[blues,green,blues,plum][i%4]
   const facing=-f,far=outer?248:245
   const exit=!outer||i===11||i===17||i%6===0
   const connection=port||outer&&i%6===1
   const place=outer?outerPlaces[i]:innerPlaces[i]
   const axis=place?mid+place[0]*(outer?.0615:.273):undefined
   const edge=14.2
   const middle=(edge+far)*.5,depth=far-edge
   lvl=0
   street(a,b,middle,depth,4.3,6.2,navy,marine)
   street(a,b,middle,depth+1.15,5.86,1.58,ice,slate,0,1)
   street(a,b,middle,depth+.14,6.14,.31,slate,0xabbfca)
   street(a,b,edge-.2,.72,4.58,.44,light,light,1,0,1)
   street(a,b,far+.2,.72,4.58,.44,light,light,1,0,1)
   const extent=Math.min(half-.00061,222/radius(31))
   const ramps=[-1,1].map(side=>slipLane(mid,side,f,radius,extent))
   interchanges[+outer].push({root:r0,extent,local:radius(31),states:ramps[0].knots})
   for(let d of [mainRadius,...twoWay])orbitRoad(mid,da,half,d,f,radius,ramps,exit,connection,place?.[1]==='hospital'?axis:undefined)
   expressWorks(lanes,lanes+da,radius(mainRadius),f,i,connection)
   const P=frame(mid,r0),skip=outer?120:140
   approach(P,mid,f,r0,port,exit)
   // Plant the island between the diverging ramps. Keep the footpath on
   // the sea side of the island open for the four ferry connections.
   lvl=1
   if(!connection){
    block(P,f*20.4,6.14,0,6.52,.41,19.55,ice,0,2.15,0x548759)
    for(let j=-1;j<=1;j++){
     let z=j*5.64
     tree(P,f*20.43,6.55,z,j===0?5.9:4.32,[1,2,1][j+1])
    }
    lvl=2
    for(let j of [-1,1])blooms(P,f*20.4+j*2.46,6.55,0,15.9,j===1?14:15)
   }else{
    for(let side of [-1,1]){
     block(P,20.44*f,6.14,side*9.74,7.37,.35,5.37,ice,0,1.22,0x548759)
     tree(P,19.22*f,6.49,side*9.74,4.6,port?0:2)
     blooms(P,22.7*f,6.49,side*9.74,3.5,port?15:14)
    }
   }
   // The air corridor has no obstructions above the approach lights.
   if(port){
    for(let side of [-1,1]){
     for(let [d0,d1] of [[46,78],[101,177],[202,227]]){
      let n=Math.floor((d1-d0)/14)
      for(let j=0;j<n;j++){
       let x=f*mix(d0,d1,(j+.5)/n),z=side*13.5
       if(Math.abs(Math.abs(x)-skip)<26)continue
       lvl=1
       block(P,x,6.14,z,12.9,.71,7,ice,0,1.6,slate)
       block(P,x,6.85,z,12.5,.19,6.66,0x428c66,0,1.41)
       for(let k of [-1,1])tree(P,x+k*3.1,7.04,z,5.62,greenPick([0,1,1,2,3,5]))
       lvl=2
       block(P,x,6.14,z-side*4.3,7.41,.48,1.1,navy)
       block(P,x,6.62,z-side*4.3,7.83,.12,1.33,0xd58b51)
       block(P,x+5.7,7.04,z-side*2,.22,4.42,.22,marine)
       block(P,x+5.7,11.46,z-side*2,.41,.82,.47,0xfff6c8,1)
      }
     }
    }
   }
   for(let j of [-1,1]){
    let a0=frame(mid+j*(half-.0021),r0)
    for(let k=0;k<6;k++){
     let x=f*(22+k*42)
     lvl=1
     block(a0,x,.32,0,2.81,5.4,2.3,slate)
     block(a0,x,2.58,j*-1.13,1.15,.68,.33,i%2?light:amber,1)
    }
   }
   lvl=2
   for(let side of [-1,1]){
    let A=frame(mid+side*(half-.002),r0)
    for(let [lo,hi] of [[15,26.15],[35.85,84.15],[93.85,185.15],[194.85,232.15],[241.85,far-.6]]){
     bar(A(f*lo,7.34,0),A(f*hi,7.34,0),.12,.16,ice)
     bar(A(f*lo,6.96,0),A(f*hi,6.96,0),.08,.089,slate)
     let n=Math.ceil((hi-lo)/5)
     for(let q=0;q<=n;q++)block(A,f*mix(lo,hi,q/n),6.14,0,.16,1.26,.18,marine)
    }
   }
   // Varying planting rhythm leaves room at each crossing, and avoids
   // pushing crowns into the carriageway, adjacent pavement or shop signs.
   let n=Math.max(5,Math.floor(2*half*radius(42)/23))
   for(let j=0;j<n;j++){
    const theta=mix(a,b,(j+.5)/n)
    if(Math.abs(theta-mid)*radius(42)<16.4)continue
    let g=frame(theta,radius(42)),hue=[10,11,14,15][(i+Math.floor(j/3))%4]
    let species=[[0,1,0],[2,5,2],[3,0,3],[1,4,1],[5,2,5],[0,3,5],[1,1,1]][(i+Math.floor(j/2))%7]
    lvl=1
    block(g,0,6.14,0,5.98,.52,17.6,marine,0,1.1)
    block(g,0,6.66,0,5.69,.19,17.29,0x579c61,0,1.18)
    for(let k=-1;k<=1;k++){
     let kind=species[k+1]
     tree(g,f*.57,6.85,k*5.35,(kind===3||kind===1?6.71:4.82)+floraRand()*1.49,kind)
    }
    lvl=2
    blooms(g,-f*2.13,6.85,0,14.5,hue)
    if((j+i)%2)for(let q of [-1,1]){
     block(g,facing*3.63,6.14,q*4.7,1,.56,4.17,slate)
     block(g,facing*3.63,6.7,q*4.7,1.27,.19,4.22,0xb77543)
     block(g,facing*3.14,6.89,q*4.7,.15,.53,4.22,0xb77543)
    }
   }
   // Rows have separate radial envelopes. The angular pitch is measured at
   // the closest accessible radius, allowing tower eaves and balcony gardens.
   const heightFactor=outer?rand(.61,1.06):rand(.83,1)
   for(let [d,min,max,w] of [[63,19,49,22],[115,44,109,25],[163,50,135,26],[214,23,95,21.5]]){
    const r=radius(d),rim=r-19
    const gate=port?24:9.4
    let available=half*rim-gate-3.6
    let lots=Math.max(1,Math.round(available/39.5)),pitch=available/lots
    for(let sign of [-1,1]){
     let prior=null
     for(let j=0;j<lots;j++){
      const theta=mid+sign*(gate+(j+.5)*pitch)/rim
      if(place&&sign===place[0]){
       const ahead=Math.abs(theta-axis)*r
       if((d===115||d===163)&&(outer||ahead<(place[1]==='stadium'?94:68))){
        prior=null;continue
       }
       if(d===63&&ahead<(outer?49:place[1]==='stadium'?89:58)){
        promenade(theta,r,facing,i,j,pitch)
        prior=null;continue
       }
      }
      const landmark=port&&j===0&&(d===115&&sign===1||d===163&&sign===-1)
      let width=rand(.74,1)*w,depth=Math.min(31,pitch-rand(10.4,13))
      let H=landmark?(outer?rand(108,132):rand(141,163)):rand(min,max)*heightFactor
      if(!landmark&&d===163&&random()<.16)H*=1.28
      if(port&&j===0&&d===63)H=outer?rand(58,91):rand(68,100)
      if(!outer){
       const opening=clamp((Math.abs(S(theta))-.07)/.39,0,1)
       H*=.38+.52*opening*opening*(3-2*opening)
      }
      H=Math.max(H,18.35)
      if(random()<.103&&!landmark&&j>0&&d!==163){
       let F=frame(theta,r)
       lvl=1
       block(F,0,6.14,0,width,.55,depth,0x679858,0,1.61)
       for(let side of [-1,1])for(let q=-1;q<=1;q++)tree(F,side*width*.285,6.69,q*depth*.31,rand(4.7,7.63),greenPick([0,1,2,3,4,5]))
       lvl=2
       blooms(F,0,6.69,0,depth*.84,greenPick([10,11,14,15]))
       prior=null;continue
      }
      tower(theta,r,width,depth,H,i+j,palette,light,facing,landmark)
      // A single skywalk joins adjacent towers at a common midrise floor.
      if(prior&&H>49&&prior.H>49&&random()<.29){
       let h=Math.min(36,Math.min(H,prior.H)*.46)
       const p=polar(theta,r,h),q=polar(prior.theta,r,h)
       lvl=1;bar(p,q,4.66,4.1,water)
       p.y=q.y=h+2.28;bar(p,q,5.25,.69,ice)
       p.y=q.y=h-2.05;bar(p,q,4.88,.37,light,1)
      }
      prior={theta,H}
     }
    }
   }
   if(place)civicSite(axis,outer?1097:524.5,facing,place[1],place[2],i)
   if(place)civicAccess(axis,outer?1097:524.5,facing,place[1],place[2])
   addZone((outer?'外海':'内湾')+' 第'+(i+1)+'区')
  }
 }
 // Driverless vans, coaches and taxis maintain lane-relative headway.
 const fleets=[],tmp=new T.Object3D()
 function vehicle(type,coat){
  const P=(x,y,z)=>new V(x,y,z),box=(...arg)=>block(P,...arg)
  const d=type===0?4.8:type===1?6.15:10.6,w=type===0?1.91:2.38,h=type===0?1.62:type===1?2.53:3.24
  const cw=w*.5,cz=d*.5
  box(0,.151,0,w*.77,.113,d*.94,0x142539,0,.39)
  block(P,0,.22,0,w,.58,d,coat,0,.24,coat,true)
  const lower=plan(P,0,.77,0,w*.983,d*(type===0?.73:.98),.27)
  const upper=plan(P,0,h-.13,type===0?.22:.05,w*.86,d*(type===0?.476:.93),.23)
  prism(lower,upper,0x0f3c5c,-1.46,coat)
  box(0,h-.14,type===0?.22:.05,w*.87,.18,d*(type===0?.49:.94),coat,0,.22)
  for(let j of [-1,1]){
   box(j*cw*.65,.52,-cz-.044,.49,.19,.12,0xfff2c0,1)
   box(j*cw*.65,.52,cz+.044,.47,.24,.14,0xff5032,1)
   box(j*cw,.38,0,.038,.11,d*.84,ice)
   if(type>0)for(let l=0;l<5;l++)box(j*cw*.93,.78,(l-2)*d*.173,.12,h-.87,.115,ice)
  }
  if(type===1)box(0,.8,.87,w*.96,h-.64,d*.68,ice)
  if(type===2)box(0,h+.03,1,w*.81,.29,d*.58,ice)
  const truck=type===1
  box(0,.31,-cz-.025,w*.78,.17,.09,navy)
  box(0,.345,cz+.053,w*.32,.12,.082,0xffd475)
  box(0,.315,-cz-.098,w*.24,.115,.08,0xe3eff6)
  box(0,.168,-cz+.08,w*.82,.11,.19,marine)
  if(type===0){
   box(0,.74,-cz*.84,w*.73,.077,.66,coat)
   box(0,h+.041,.206,w*.629,.022,d*.381,0x133348,-1.46)
   box(0,.681,cz+.032,w*.758,.052,.095,0xff2e20,1)
   box(0,.615,-cz-.038,w*.544,.03,.082,0x91e7ff,1)
   for(let j of [-1,1]){
    bar(P(j*cw*.978,.78,0),P(j*cw*.86,h-.14,.13),.104,.11,coat)
    bar(P(j*cw*.882,.78,-1.64),P(j*cw*.74,h-.14,-.89),.073,.083,ice)
    box(j*(cw+.011),.647,.29,.028,.044,.263,ice)
    box(j*(cw+.011),.647,-.91,.028,.044,.263,ice)
    bar(P(j*cw*.967,.78,1.556),P(j*cw*.822,h-.131,1.27),.087,.089,coat)
    bar(P(j*cw*.984,.79,-1.464),P(j*cw*.984,.79,1.549),.029,.051,0x92b1bf)
   }
   if(coat===0xffb040){
    box(0,h+.04,.18,.56,.19,.26,navy)
    box(0,h+.088,.18,.44,.117,.31,0xffffab,1)
   }
  }
  if(type===2){
   box(0,2.46,-cz+.029,w*.68,.32,.37,marine)
   box(0,2.54,-cz-.159,w*.32,.081,.017,amber,1)
   box(0,.77,0,w+.04,.22,d*.94,0x1686af)
  }
  for(let k of [-1,1]){
   if(truck){
    box(k*(cw+.01),1.05,.86,.029,.23,d*.63,0x2e91ae)
    box(k*cw*.43,.81,cz-.047,.92,1.59,.11,ice)
    box(k*cw*.21,.97,cz+.027,.061,1.21,.043,slate)
   }
   if(type!==2)box(k*(cw-.091),.92,type===0?-.94:-cz+.93,.22,.124,.21,navy)
   for(let j of [-1,1]){
    let z=j*cz*.68
    const h=type===0?.326:type===1?.36:.417
    const wheel=(r,X)=>Array.from({length:12},(_,i)=>P(X,h+r*S(i*pi/6),z+r*C(i*pi/6)))
    let rim=wheel(h-.004,k*(cw+.017)),hub=wheel(h*.6,k*(cw+.021)),innerRim=wheel(h-.004,k*(cw-.24))
    for(let l=0;l<12;l++){
     let q=(l+1)%12
     let outer=k===1?q:l,inner=k===1?l:q
     quad(rim[outer],innerRim[outer],innerRim[inner],rim[inner],0x162231)
     quad(rim[outer],rim[inner],hub[inner],hub[outer],0x0b2436)
     quad(hub[outer],hub[inner],P(k*(cw+.027),h,z),P(k*(cw+.027),h,z),l%2?ice:0x92aab9)
    }
   }
  }
  return batch()
 }
 const choices=[[0,0xffb040],[0,0xf5faff],[0,0x41cbe2],[0,0xcc5552],[1,0x3e8bd1],[2,0xfff4d4]]
 for(let [model,coat] of choices){
  const geom=vehicle(model,coat)
  const inst=new T.InstancedMesh(geom,mat,200)
  inst.frustumCulled=false;inst.instanceMatrix.setUsage(T.DynamicDrawUsage)
  inst.name=['巡游车','冷链配送车','环海巴士'][model]
  inst.castShadow=inst.receiveShadow=true;inst.userData.travels=true
  inst.userData.runs=new Array(inst.instanceMatrix.count)
  scene.add(inst);fleets.push(inst)
 }
 // The six vehicle shells are the last batches. Release shared scratch memory.
 tiers.length=0
 // Keep the vehicles in fixed angular slots even while a group peels off
 // onto the one-way frontage road. Their slot remains clear at the rejoin.
 const ahead=new V(),right=new V(),back=new V(),above=new V(),basis=new T.Matrix4(),up=new V(0,1,0)
 function follow(a,car,out){
  const {r,j,y,slip}=car
  let h=y,rr=r
  if(slip){
   const da=TAU/slip.length,i=Math.round(a/da),q=slip[(i%slip.length+slip.length)%slip.length]
   const offset=Math.abs(a-i*da)
   if(offset<q.extent&&(i+car.turn)%3!==0){
    const t=clamp((q.extent-offset)/(q.extent-14/q.local),0,1),f=t*20
    const m=Math.min(19,Math.floor(f)),v=f-m,one=q.states[m],two=q.states[m+1]
    const smooth=x=>x*x*(3-2*x)
    h=mix(one.y,two.y,v)+.018
    const d=t<=.2?mix(10.3,15.43,smooth(5*t)):
      t>=.8?mix(23.92,28.95,smooth((t-.8)*5)):
      mix((one.near+one.far)*.5,(two.near+two.far)*.5,v)
    rr=q.root+j*d
   }
  }
  return out.set(-870+rr*C(a),h,-rr*S(a))
 }
 // Traffic has its own stable schedule. Edits to a park or a tower must not
 // move the traffic gaps used by the city shuttles at bridge crossings.
 random=rng(1973964639)
 let flow=[]
 for(let outer of [true,false]){
  let f=outer?1:-1,start=outer?957.5:665
  const frontage=start+f*33.14,shuttles=Math.round(TAU*frontage/119)
  for(let k=0;k<shuttles;k++)flow.push({r:frontage,j:f,y:6.24,a:TAU*(k+.35)/shuttles,v:10.4*f/frontage,kind:[0,1,3,4][k%4]})
  for(let [d,width,speed,y] of [[5,5.3,16.3,14.1],[5,1.84,22.4,14.1],[89,2.1,9.18,6.24],[190,2.1,11.09,6.24],[237,2.1,8.47,6.24]]){
   for(let j of [-1,1]){
    let r=start+f*d+width*j
    const n=Math.round(TAU*r/(d===5?79:d===237?165:131))
    for(let k=0;k<n;k++){
     const slip=j===f&&d===5&&width>3&&k%2===0?interchanges[+outer]:null
     flow.push({r,j,y,slip,turn:k%3,a:TAU*(k+rand(.1,.82))/n,v:speed*j/r,kind:choose(!slip&&d===5&&width>3?[0,1,3,4,5,5]:[0,1,1,2,3,4])})
    }
   }
  }
 }
 function update(t,k,cam,hour=(12+t/20)%24){
  clock.value=t;lights.value=k
  projected.render(graphics)
  feet.update(cam)
  treeNursery?.update(t,cam)
  skin?.update(t,k,scene.userData.skyCycle?.night,cam)
  hands.value.set(S(hour*pi/6),C(hour*pi/6),S(hour*TAU),C(hour*TAU))
  const reach=1710+Math.max(0,cam.position.y-160)*2.2
  for(let m of plots){
   const b=m.geometry.boundingSphere
   const d=cam.position.distanceTo(b.center)-b.radius
   m.visible=d<([reach,775,225][m.userData.tier])
  }
  for(let m of fleets)m.count=0
  if(cam.position.y<520){
   for(let car of flow){
    let a=car.a+t*car.v
    follow(a,car,tmp.position)
    if(tmp.position.distanceToSquared(cam.position)>425*425)continue
    if(car.slip){
     follow(a+car.j*.0008,car,ahead)
     back.subVectors(tmp.position,ahead).normalize()
     right.crossVectors(up,back).normalize();above.crossVectors(back,right)
     tmp.quaternion.setFromRotationMatrix(basis.makeBasis(right,above,back))
    }else tmp.rotation.set(0,a+(car.j>0?0:pi),0)
    tmp.updateMatrix()
    let m=fleets[car.kind]
    if(m.count<m.instanceMatrix.count){
      m.userData.runs[m.count]=car
      m.setMatrixAt(m.count++,tmp.matrix)
    }
   }
  }
  for(let m of fleets){m.visible=m.count>0;m.instanceMatrix.needsUpdate=m.count>0}
 }
 printStops()
 projected.finish()
 update.daylight=projected
 update.footprints=feet
 treeNursery?.finish()
 update.flow=flow
 update.follow=follow
 update.interchanges=interchanges
 const featured=['stadium','hospital','school','park','pool'].map(kind=>landmarks.find(l=>l.kind===kind))
 update.landmarks=featured.concat(landmarks.filter(l=>!featured.includes(l)))
 update.frontages=frontages
 update.parcels=skin?.blocks
 return update
}

// A small receiver atlas for distant sunlight. The same orbital sun drives
// the close shadow camera and this ground projection. Red is direct light,
// green is a soft footprint and blue records overhanging tree crowns.
function districtDaylight(T,scene){
 const size=2048,rt=new T.WebGLRenderTarget(size,size,{depthBuffer:false,stencilBuffer:false,
   generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter})
 rt.texture.name='海湾 · 地面受光'
 const stage=new T.Scene(),camera=new T.Camera(),points=[],code=[],faces=[]
 const sun={value:new T.Vector3(0,0,0)},last=new T.Vector3(1e6,1e6,1e6)
 const material=new T.ShaderMaterial({uniforms:{sweep:sun},side:T.DoubleSide,transparent:true,
   depthWrite:false,depthTest:false,forceSinglePass:true,toneMapped:false,blending:T.CustomBlending,
   blendEquation:T.MinEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
   vertexShader:`
     attribute vec3 zone;
     uniform vec3 sweep;
     varying vec3 shade;
     void main(){
       vec2 p=position.xz+sweep.xy*position.y;
       gl_Position=vec4((p+vec2(870.,0.))/1400.,0.,1.);
       shade=vec3(1.-zone.r*sweep.z,1.-zone.g,1.-zone.b);
     }`,
   fragmentShader:`
     varying vec3 shade;
     void main(){gl_FragColor=vec4(shade,1.);}`})
 let shrubs=0,towers=0,writes=0
 function record(P,x,height,z,width,depth,tree){
   const plant=!!tree,n=plant?10:4
   if(plant)shrubs++;else towers++
   const at=P(x,0,z),u=P(x+1,0,z).sub(at),v=P(x,0,z+1).sub(at)
   function loop(w,d,y,r,g,b,cap){
     const start=points.length/3
     for(let j=0;j<n;j++){
       const a=plant?Math.cos(j*.62831853):j===1||j===2?.5:-.5
       const h=plant?Math.sin(j*.62831853):j>1?.5:-.5
       points.push(at.x+a*w*u.x+h*d*v.x,y,at.z+a*w*u.z+h*d*v.z)
       code.push(r,g,b)
       if(cap&&j>1)faces.push(start,start+j-1,start+j)
     }
     return start
   }
   if(plant){
     loop(width*.61,depth*.55,height*.8,.285,0,0,true)
     loop(width*.51,depth*.48,0,0,0,.104,true)
     loop(width*.268,depth*.261,0,0,0,.284,true)
   }else{
     const i=loop(width,depth,0,.554,0,0,false)
     const k=loop(width,depth,height,.554,0,0,true)
     for(let j=0;j<4;j++){
       const next=(j+1)%4
       faces.push(i+j,i+next,k+next,i+j,k+next,k+j)
     }
     const w=Math.min(1.35,.12+Math.min(width,depth)*.08)
     loop(width+1.52*w,depth+1.52*w,0,0,.356,0,true)
     loop(width+4.6*w,depth+4.6*w,0,0,.161,0,true)
     loop(width+8.1*w,depth+8.1*w,0,0,.068,0,true)
   }
 }
 function finish(){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
   geo.setAttribute('zone',new T.Uint8BufferAttribute(code.map(c=>Math.round(255*c)),3,true))
   geo.setIndex(faces)
   const occluders=new T.Mesh(geo,material)
   occluders.frustumCulled=false
   stage.add(occluders)
   points.length=faces.length=code.length=0
 }
 const white=new T.Color()
 function render(renderer){
   const sky=scene.userData.skyCycle,solar=sky?.sun
   if(!renderer||!solar)return
   const light=sun.value,weather=scene.userData.weather
   const y=solar.y,wet=weather?.rain.value||0,lit=T.MathUtils.smoothstep(y,.027,.264)*(1.-.862*wet)
   const reach=Math.max(.198,y)
   light.set(lit?-solar.x/reach:0,lit?-solar.z/reach:0,lit)
   const tolerance=scene.userData.temporalFrame?.0062:.00001
   if(light.distanceToSquared(last)<tolerance*tolerance)return
   const target=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
   renderer.getClearColor(white)
   try{
     renderer.setClearColor(0xffffff,1)
     renderer.setRenderTarget(rt)
     renderer.render(stage,camera)
     last.copy(light);writes++
   }finally{
     renderer.setClearColor(white,alpha)
     renderer.setRenderTarget(target)
   }
 }
 return {record,render,finish,map:rt.texture,get stats(){return {writes,shrubs,towers,shift:last.toArray()}}}
}

// Thin occlusion under real ground-level footprints. Each strip follows
// the outline of the plinth, planter, foundation or seat support. It fades
// along the pavement in metres and is clipped by foreground street furniture.
function coastalFootprints(T,scene){
 const groups=[],positions=[],metrics=[],indices=[]
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,polygonOffset:true,
   polygonOffsetFactor:-.63,polygonOffsetUnits:-2,blending:T.CustomBlending,
   blendSrc:T.DstColorFactor,blendDst:T.ZeroFactor,blendEquation:T.AddEquation,
   uniforms:{rainbed:scene.userData.weather?.wet||{value:.26}},
   vertexShader:`
     attribute vec3 curb;
     centroid varying vec3 fall;
     centroid varying vec2 paving;
     void main(){
       fall=curb;paving=position.xz;
       gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     centroid varying vec3 fall;
     centroid varying vec2 paving;
     uniform float rainbed;
     float salt(vec2 p){
       vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
       q+=dot(q,q.yzx+19.19);
       return fract((q.x+q.y)*q.z);
     }
     float soilPattern(vec2 p){
       vec2 s=floor(p),f=fract(p);f*=f*(3.-2.*f);
       return mix(mix(salt(s),salt(s+vec2(1.,0.)),f.x),mix(salt(s+vec2(0.,1.)),salt(s+1.),f.x),f.y);
     }
     void main(){
       float d=length(paving-cameraPosition.xz);
       float cov=1.-smoothstep(1.83*fall.z,2.89*fall.z,d);
       float x=clamp(fall.x,0.,1.),drip=soilPattern(paving*3.8)*.72+.28*soilPattern(paving*12.34);
       float heel=1.-smoothstep(.0,.205,x);
       float soil=1.-smoothstep(.066,1.014,x+.24*(drip-.5));
       float stain=max(.0,1.-x*1.29+drip*.24);
       float edge=(pow(soil,2.1)*.157+.212*exp(-3.52*x)+.31*heel+.214*stain*drip*rainbed)*cov;
       vec3 filterHue=mix(vec3(1.047,1.003,.913),vec3(1.0,1.043,1.073),rainbed*stain);
       gl_FragColor=vec4(1.-clamp(edge*fall.y*filterHue,0.,1.),1.);
     }`
 })
 let count=0
 function ground(bot,top,hint){
    const y=bot[0].y,h=top[0].y-y
    if(y<6.105||y>6.364||h<.048||bot.length<3||bot.length>18)return
    // The projecting plinth covers the bottom storey of an office tower.
    if(hint>=0&&(y<6.15||h>1.6))return
    let A=0,B=0,L=0
    const n=bot.length
    for(let i=0;i<n;i++){
      const a=bot[i],b=bot[(i+1)%n]
      if(Math.abs(a.y-y)>.009)return
      A+=a.x*b.z-a.z*b.x
      L+=Math.hypot(a.x-b.x,a.z-b.z)
    }
    if(A<.014||L>270)return
    B=A/Math.max(.12,L)
    const scale=Math.min(1.55,.12+.314*Math.sqrt(B)+.153*Math.sqrt(h))
    const narrow=h<.113
    const tint=narrow?.642:h<.27?.775:.92
    const offset=narrow?scale*.62:scale
    const maxD=Math.max(29,Math.min(88,32+54*offset))
    const at=positions.length/3
    const level=y<=6.144?6.144:y+.0045
    for(let i=0;i<n;i++){
      const a=bot[(i+n-1)%n],b=bot[i],c=bot[(i+1)%n]
      const m=(b.z-a.z),p=a.x-b.x,u=c.z-b.z,v=b.x-c.x
      const e=Math.max(1e-5,Math.hypot(m,p)),f=Math.max(1e-5,Math.hypot(u,v))
      const x=m/e+u/f,z=p/e+v/f,scale=offset/Math.max(.88,(x*u+z*v)/f)
      positions.push(b.x,level,b.z,b.x+x*scale,level,b.z+z*scale)
      metrics.push(0,tint,maxD,1,tint,maxD)
      const l=at+2*i,r=at+2*((i+1)%n)
      indices.push(l,l+1,r+1,l,r+1,r)
    }
    count++
 }
 function flush(label){
   if(!indices.length)return
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   g.setAttribute('curb',new T.Float32BufferAttribute(metrics,3));g.setIndex(indices)
   g.computeBoundingSphere()
   const m=new T.Mesh(g,material)
   m.name='建筑足影 · '+label;m.layers.set(1);m.renderOrder=-4
   groups.push(m);scene.add(m)
   positions.length=metrics.length=indices.length=0
 }
 function update(cam){
   for(const m of groups){
     const b=m.geometry.boundingSphere
     m.visible=cam.position.y>.53&&cam.position.y<242&&cam.position.distanceToSquared(b.center)<(b.radius+247)**2
   }
 }
 return {ground,flush,update,get count(){return count}}
}
