// Roads and transfer concourses crossing the inland sea.
// x in a bridge frame denotes distance from the Source Tree. Street and elevated
// railway clearances always use the same continuous deck profile as the shuttles.
function makeCrossings(T,scene,kit,network){
  const {frame,polar,vec,batch,sign,group,palette:P}=kit
  const PI=Math.PI,TAU=2*PI,C=Math.cos,S=Math.sin,AB=Math.abs
  const clamp=(q,l=0,h=1)=>Math.max(l,Math.min(h,q)),mix=(x,y,k)=>x+(y-x)*k
  const smooth=t=>(t=clamp(t),t*t*(3-2*t))
  const {snow,pearl,navy,ink,blue,steel,sea,ice,glass,warm,sun,coral,asphalt}=P
  const y0=6.22,roadLeft=638.71,roadRight=983.79
  const tide=0x23bcb5,gold=0xf8b243,mint=0x8ae6da,deep=0x18375b,paint=0x37465b
  const links=[],docks=[],watchways=[]
  const pairs=[-1,1]
  // Continuous bay coordinates follow the actual abutments, including the two
  // unequal bays over the railway. Parallax remains inside the girder envelope.
  let spanSkin
  const charts=[] // Four reusable layouts for ten viaducts. Only paint and orientation vary.
  const bearings=[649,683,713,749,787,824,851,889,918,946,975]
  const spurBearings=Array.from({length:17},(_,i)=>1225+i*35)
  function finishSpan(mesh,h,spur,pier){
    const stock=globalThis.stock
    if(!stock?.coat||!stock.smut)return
    const geo=mesh.geometry,v=geo.getAttribute('position'),key=2*Number(spur)+Number(pier)
    if(charts[key]?.count===v.count){
      geo.setAttribute('girder',charts[key]);mesh.material=spanSkin;return
    }
    const levels=spur?spurBearings:bearings,cells=[0]
    for(let j=1;j<levels.length;j++)cells.push(cells[j-1]+Math.round((levels[j]-levels[j-1])/5.4))
    const uv=charts[key]=new T.BufferAttribute(new Float32Array(v.count*4),4)
    for(let i=0;i<v.count;i++){
      const x=v.getX(i),y=v.getY(i)
      let n=0
      while(n<levels.length-2&&x>levels[n+1])n++
      const left=levels[n],right=levels[n+1],k=(x-left)/(right-left),j=k<.5?n:n+1
      const bearing=levels[j],dx=x-bearing
      if(pier)uv.setXYZW(i,dx,v.getZ(i),h(bearing)-1.13-y,bearing===787?-1.21:-1)
      else{
        // Both vertices bracketing a bearing use one derivative there. The
        // joint then passes through its exact centre even across unequal bays.
        const near=AB(dx)<=4.001
        const bay=near?cells[j]+dx/5.4:mix(cells[n],cells[n+1],k)
        const joint=near?j+dx/34:n+k
        uv.setXYZW(i,bay,joint,h(x)-y,spur?2:1)
      }
    }
    geo.setAttribute('girder',uv)
    if(!spanSkin){
      const base=mesh.material,configure=base.onBeforeCompile
      spanSkin=base.clone()
      spanSkin.customProgramCacheKey=()=>'bridge-bents-1'
      spanSkin.onBeforeCompile=sh=>{
        configure.call(spanSkin,sh)
        sh.uniforms.viaductPaint={value:stock.coat}
        sh.uniforms.viaductWear={value:stock.smut}
        sh.uniforms.viaductGrit={value:stock.sand||stock.smut}
        sh.uniforms.viaductWet=scene.userData.weather?.wet||{value:0}
        sh.uniforms.viaductWarm={get value(){return scene.userData.skyCycle?.warmth||0}}
        sh.uniforms.viaductSea={value:typeof ocean!=='undefined'?ocean.waveTile:stock.water}
        const vary='varying vec4 viaSite; varying vec3 viaPoint,viaAxis,viaView;\n'
        sh.vertexShader='attribute vec4 girder;\n'+vary+sh.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          viaPoint=position;viaAxis=normal;viaSite=girder;
          viaView=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix)-position;
        `)
        sh.fragmentShader=vary+'uniform sampler2D viaductPaint,viaductWear,viaductSea,viaductGrit; uniform float viaductWet,viaductWarm;\n'+sh.fragmentShader.replace('void main()',`
        float viaLine(float d,float w,float a){
          return 1.-smoothstep(w-a,w+a,abs(d));
        }
        // Signed distance at the soffit and back plate. Test the swept edge
        // analytically so even a shallow grazing ray hits the correct side.
        vec3 viaRib(float d,float stepIn,float radius,float aa){
          float rear=d-stepIn;
          float face=viaLine(d,radius,aa);
          float side=viaLine(d*rear<0.?0.:min(abs(d),abs(rear)),radius*.74,aa);
          float lip=viaLine(abs(d)-radius*.80,.012,aa)*max(.20,1.-aa*9.);
          return vec3(face,side,lip);
        }

        // Project the washer, chamfer and hex head at separate recess depths.
        vec3 viaNut(vec3 base,vec2 q,vec2 parallax,float aa){
          float d=length(q+parallax*.020);
          float seat=viaLine(d,.058,aa+.006);
          float washer=viaLine(d,.052,aa);
          float bevel=viaLine(d-.048,.003,aa);
          vec2 h=q+parallax*.006;
          vec2 u=abs(h);
          float hex=max(u.x,dot(u,vec2(.50,.866025)));
          float head=viaLine(hex,.032,aa);
          float facet=viaLine(hex-.029,.0035,aa);
          float plug=viaLine(length(h),.017,aa);
          float light=clamp(.53+dot(h,vec2(10.,-13.)),0.,1.);
          vec3 metal=vec3(.66,.83,.95);
          base*=1.-seat*.76;
          base+=metal*(washer*(.056+.082*light)+bevel*.116);
          base=mix(base,metal*(.125+.075*light+facet*(.28*light-.08)-plug*.071),head);
          return base;
        }
        // The projected lamp point is evaluated at the pole height. Large
        // wet patches remain broken up by the sub-metre aggregate scan.
        vec3 viaWetRoad(vec3 eye,vec3 n,float grit,float salt,float aa){
          float spur=step(1.5,viaSite.w),night=quayNight;
          float wet=viaductWet*viaductWet;
          vec2 exitRay=reflect(-eye,n).xz/max(.061,dot(eye,n));
          vec2 hit=viaPoint.xz+exitRay*4.58;
          float lead=mix(638.71,1205.42,spur);
          float stride=mix(345.08/87.,591.44/148.,spur)*8.;
          float dx=mod(hit.x-lead,stride)-stride*.5;
          float centre=hit.x-dx;
          float dz=abs(hit.y)-3.12;
          float glow=0.;
          if((spur>.5&&centre<1790.&&centre>1216.)||
             (spur<.5&&centre>680.&&centre<943.&&abs(centre-908.48)>1.)){
            float streak=clamp(grit*1.08+salt*.53,.10,1.2);
            vec2 q=vec2(dx*.31,dz);
            float l=dot(q,q);
            glow=(exp2(-l*.96)*.34+exp2(-l*9.)*.93)*streak;
          }
          vec3 strip=mix(vec3(.18,.82,.87),vec3(1.,.53,.116),spur);
          float led=abs(abs(viaPoint.z+exitRay.y*.603)-4.53);
          float pool=.26+.74*smoothstep(.065,.34,salt+.35*grit-.14);
          float edge=exp2(-led*3.8)*(.64+1.21*(grit-.4));
          return wet*(.25+.75*night)*pool*(strip*edge*.253+vec3(.95,.794,.565)*glow*.19);
        }

        // Tide markers use a ribbed amber lens, individual emitters and
        // replaceable side covers. Keep the luminaire visible at a distance.
        vec3 viaMarker(vec3 base,vec3 daylight,float aa,float grit,float salt){
          vec3 normalFace=abs(viaAxis);
          float x=abs(viaSite.x),h=viaPoint.y,wide=-viaSite.w;
          float fade=1.-smoothstep(14.,56.,length(viaView));
          if(vLayer>.972){
            float y=h-1.408;
            float rib=viaLine(fract(viaSite.x*83.+.5)-.5,.225,aa*83.);
            float edge=max(x-.326,abs(y)-.043);
            float seal=1.-smoothstep(-aa,aa,edge);
            float led=viaLine(length(vec2(mod(viaSite.x+.036,.072)-.036,y)),.018,aa+.003);
            vec3 prism=base*vec3(.77,.615,.446)*(.68+rib*.41+led*.75);
            vec3 rim=vec3(.074,.081,.088)*daylight+.067*base;
            return mix(base,mix(rim,prism,seal*normalFace.z),fade);
          }
          if(vLayer>.5){
            float ferrule=viaLine(mod(h-1.605+.82,1.64)-.82,.032,aa);
            float clad=smoothstep(.033,.057,x);
            vec3 collar=daylight*vec3(.113,.158,.171);
            vec3 tube=base*(1.03-clad*.74)*(.84+.29*grit);
            return mix(base,mix(tube,collar,ferrule),fade);
          }
          float y=h-1.393;
          vec3 shell=base*(.86+.34*grit-.24*salt);
          if(normalFace.y>.83){
            float seat=viaLine(x,.149,aa);
            shell*=1.-.74*seat;
          }else if(normalFace.z>.75){
            float hatch=x-.752*wide;
            float edge=max(abs(hatch)-.262,abs(y)-.080);
            float groove=viaLine(edge,.005,aa);
            float lid=1.-smoothstep(-aa,aa,edge);
            float slat=viaLine(mod(hatch+.016,.032)-.016,.005,aa);
            float vent=viaLine(hatch,.132,aa)*viaLine(y,.042,aa);
            float border=viaLine(y-.095,.008,aa)+viaLine(y+.092,.009,aa);
            shell*=1.-groove*.74-border*.62;
            shell+=daylight*vec3(.018,.031,.041)*lid;
            shell*=1.-vent*(.28+.59*slat);
            vec2 stud=vec2(abs(hatch)-.206,abs(y)-.041);
            vec3 nut=viaNut(vec3(.052,.106,.13),stud*2.96,vec2(0.),aa*2.96);
            shell=mix(shell,nut*daylight,viaLine(length(stud),.0189,aa));
            float socket=max(x-.386,abs(y-.015)-.075);
            shell*=.29+.71*smoothstep(-aa,aa,socket);
            shell+=daylight*vec3(.08,.103,.106)*viaLine(socket,.006,aa);
          }
          return mix(base,shell,fade);
        }
        vec3 viaductSkin(vec3 base){
          vec3 eye=normalize(viaView),n=viaAxis,p=viaPoint;
          float range=length(viaView),depth=viaSite.z,z=abs(p.z);
          float bay=viaSite.x,joint=abs(fract(viaSite.y+.5)-.5)*34.;
          float crossbeam=(fract(bay+.5)-.5)*5.4;
          bool bent=viaSite.w<0.;
          bool underside=n.y<-.85&&abs(depth-1.13)<.018;
          bool flank=abs(n.z)>.98&&abs(z-4.77)<.002;
          bool top=n.y>.89&&abs(depth)<.011;
          if(!bent&&!underside&&!flank&&!top)return base;
          vec3 sunTone=mix(vec3(1.),vec3(1.13,.89,.72),viaductWarm);
          vec3 daylight=mix(sunTone,vec3(.08,.15,.24),quayNight);
          vec2 pos=bent?vec2(abs(n.z)>abs(n.x)?viaSite.x:p.z,p.y):vec2(p.x,flank?depth:p.z);
          float aa=clamp(.48*max(fwidth(pos.x),fwidth(pos.y)),.002,.19);
          float micro=1.-smoothstep(.019,.074,aa);
          vec3 scan=texture2D(viaductPaint,pos*vec2(.252,.31)).rgb;
          float steelGrain=clamp(.50+2.35*scan.g,.63,1.56);
          float grime=texture2D(viaductWear,pos*vec2(.238,.073)).g;
          float salt=clamp(grime*3.2-.25,0.,1.);
          float grit=texture2D(viaductGrit,pos*vec2(1.47,1.05)).g;
          if(bent&&abs(vLayer)>.05)return viaMarker(base,daylight,aa,grit,salt);
          vec3 newLight=base;
          if(top){
            // Four tyre tracks, permeable verge, joint seals and drain slots.
            float tread=abs(abs(z-2.1)-.91);
            float ruts=1.-smoothstep(.12,.47,tread);
            float curb=smoothstep(3.97,4.41,z);
            float seal=(fract(viaSite.y+.5)-.5)*34.;
            float plate=viaLine(seal,.143,aa);
            newLight=base*(1.03-ruts*(.11+salt*.11)-.25*curb+.19*(steelGrain-1.));
            float cover=0.;
            if(joint<.143+aa){
              // Interlocking steel fingers over the flexible seal. The outer
              // bolt rows are fixed to opposite sides of the deck joint.
              float tooth=mod(p.z+.069,.138)-.069;
              float finger=viaLine(tooth,.0345,aa);
              float zig=seal-mix(-.051,.051,finger);
              float gap=max(viaLine(zig,.009,aa),viaLine(abs(tooth)-.0345,.009,aa)*viaLine(seal,.051,aa));
              float lip=viaLine(joint-.128,.003,aa)+viaLine(zig+.013,.003,aa);
              float rebate=viaLine(joint-.139,.004,aa);
              float chip=clamp((grit-.37)*1.9+salt*.68,.04,.82);
              float shade=clamp(base.g*17.,.05,1.23);
              vec3 comb=base*(1.55+.64*chip)*steelGrain;
              comb*=1.-.76*rebate+.11*(finger-.5);
              comb=mix(comb,base*.15,gap);
              comb+=base*.73*lip*micro;
              vec2 bolt=vec2(joint-.103,mod(p.z+.138,.276)-.138);
              vec3 metal=viaNut(vec3(.076,.108,.149),bolt*3.12,vec2(0.),aa*3.12);
              comb=mix(comb,metal*shade,viaLine(length(bolt),.021,aa)*micro);
              newLight=mix(newLight,comb,plate);
            }
            // Place the drains in the clear span, beyond the ends of the
            // finger joints. Cast slots have rounded ends and a rolled edge.
            if(z>4.00&&z<4.38&&abs(crossbeam-1.14)<.66){
              vec2 local=vec2(crossbeam-1.14,z-4.197);
              vec2 edge=abs(local)-vec2(.434,.119);
              float casing=max(max(edge.x,edge.y),dot(edge,vec2(.707))+.012);
              cover=1.-smoothstep(-aa,aa,casing);
              float rim=viaLine(casing+.011,.006,aa);
              float seam=viaLine(casing+.023,.004,aa);
              vec2 slit=vec2(mod(local.x+.040,.080)-.040,max(0.,abs(local.y)-.055));
              float d=length(slit);
              float side=viaLine(d-.021,.004,aa);
              float cut=viaLine(d,.018,aa);
              float bank=viaLine(local.x,.371,aa);
              vec3 lid=base*(1.31+.49*(grit-.38)-seam*.80)*steelGrain;
              lid*=1.+.54*rim+.46*side*bank;
              lid=mix(lid,base*.081,cut*bank);
              float fastener=length(abs(local)-vec2(.391,.065));
              lid*=1.-.78*viaLine(fastener,.013,aa)+.41*viaLine(fastener-.015,.003,aa);
              newLight=mix(newLight,lid,cover);
            }
            newLight*=1.+.29*(grit-.46);
            newLight+=viaWetRoad(eye,n,grit,salt,aa)*(1.-cover*.9);
          }else{
            // Two drifting scales of the same wave tile as the visible water.
            vec2 field=quayPos.xz*.047+quayPos.yy*vec2(.008,.013);
            vec4 pattern=texture2D(viaductSea,field+quayTime*vec2(.007,.011));
            float flares=texture2D(viaductSea,field.yx*1.37+pattern.rg*.048-quayTime*vec2(.014,.004)).a;
            float lightRipple=clamp(pattern.a*1.37+flares*.97,0.,1.5);
            vec3 bounce=vec3(.015,.067,.066)*(.24+lightRipple);
            if(bent){
              float h=p.y;
              // Rebar shutter seams and paired ties on the tapered cast faces.
              vec2 panel=(fract(vec2(pos.x,h-1.28)/vec2(1.16,1.83)+.5)-.5)*vec2(1.16,1.83);
              float run=abs(panel.x),lift=abs(panel.y);
              float joints=max(viaLine(run,.009,aa),viaLine(lift,.013,aa));
              vec2 tiePos=panel-sign(panel)*vec2(.187,.251);
              float tie=length(tiePos);
              vec2 wallRay=vec2(abs(n.z)>abs(n.x)?eye.x:eye.z,eye.y);
              float darkSide=viaLine(length(tiePos-wallRay*.019),.032,aa);
              float bevel=clamp(.6+tiePos.y*11.-tiePos.x*6.,0.,1.);
              float hole=viaLine(tie,.033,aa)*(.33+darkSide*.63);
              float halo=viaLine(tie-.037,.005,aa)*bevel;
              float cap=1.-smoothstep(1.59,2.5,depth);
              float shadow=1.-smoothstep(.24,2.38,depth);
              newLight=base*(1.02-.14*salt-.38*shadow+(.12+.09*cap)*(steelGrain-1.));
              float slopeFace=1.-smoothstep(.30,.80,abs(n.y));
              newLight*=1.-micro*(.27*joints+.76*hole-.36*halo)*slopeFace;
              float streaks=viaLine(run-.187,.051,aa+.038);
              float runoff=(.09+.16*salt)*streaks*smoothstep(.26,1.05,lift);
              newLight*=1.-runoff*slopeFace;
              newLight+=daylight*bounce*(1.-smoothstep(.28,5.88,h))*(.67+.52*grit);
              if(depth<.333){
                // Laminated neoprene, weathering steel flange and anchor nuts.
                float band=viaLine(depth-.167,.112,aa);
                float gasket=viaLine(depth-.15,.017,aa);
                vec3 jointRail=vec3(.074,.126,.167)*(1.-band*.79-gasket*.16);
                jointRail+=vec3(.086,.118,.124)*viaLine(depth-.246,.009,aa)*micro;
                vec2 anchor=vec2(run-.159,depth-.151)*1.31;
                jointRail=viaNut(jointRail,anchor,vec2(0.),aa*1.31);
                newLight=daylight*jointRail*steelGrain+.172*base;
              }else if(h<1.298){
                float variation=texture2D(viaductGrit,pos*.314+scan.rg*.176).r;
                float crest=.73+salt*.24+(variation-.47)*.42+(pattern.r-.5)*.21;
                float wet=1.-smoothstep(crest-.145,crest+.12,h);
                float bloom=viaLine(h-crest,.042,.052+aa);
                float rugosity=clamp((grit-.456)*2.6+(variation-.5)*1.94+.43,.08,.95);
                float algae=(1.-smoothstep(.18,.81,h+(.47-variation)*.42))*(.29+.66*rugosity);
                float shell=smoothstep(.64,.79,grit)*viaLine(h-crest+.21,.19,aa+.17);
                float smear=smoothstep(.25,.79,variation)*viaLine(h-.86,.34,aa+.17);
                newLight*=1.-wet*.48+.32*(grit-.46)-.085*smear;
                newLight+=daylight*(vec3(.123,.141,.142)*bloom*(.29+.76*salt)
                  +mix(vec3(.018,.049,.041),vec3(.061,.058,.043),variation)*algae
                  +vec3(.215,.188,.136)*shell+vec3(.014,.018,.019)*wet*lightRipple);
              }
            }else if(underside){
              // Orthotropic box section. Cross members are aligned with the
              // bearings, with staggered sway braces and bolted web stiffeners.
              float web=mod(p.z+1.1925,2.385)-1.1925;
              float slope=n.x/max(.13,-n.y);
              vec2 retreat=clamp(eye.xz/max(.13,-eye.y+eye.x*slope),vec2(-3.4),vec2(3.4))*.207;
              float direction=mod(floor(bay)+floor(p.z/2.385),2.)*2.-1.;
              vec2 diagN=vec2(.404,direction*.915);
              vec2 cell=vec2((fract(bay)-.5)*5.4,mod(p.z,2.385)-1.1925);
              float diagonal=dot(cell,diagN);
              float nearPier=1.-smoothstep(.44,2.04,joint);
              vec3 ribs=viaRib(crossbeam,retreat.x,.133+.112*nearPier,aa);
              ribs=max(ribs,viaRib(web,retreat.y,.089,aa));
              ribs=max(ribs,viaRib(z-4.56,sign(p.z)*retreat.y,.076,aa));
              vec3 braces=viaRib(diagonal-dot(retreat,diagN)*.47,dot(retreat,diagN)*.41,.051,aa);
              float panelAO=smoothstep(.06,.48,min(abs(crossbeam),abs(web)));
              float weld=viaLine(abs(web)-1.145,.013,aa);
              float rim=viaLine(z-4.69,.029,aa);
              float ao=(.58+.42*panelAO)*(1.-weld*micro*.54);
              vec3 enamel=vec3(.037,.069,.089)*ao;
              enamel=mix(enamel,vec3(.008,.017,.025),braces.y);
              enamel=mix(enamel,vec3(.061,.102,.128),braces.x);
              enamel=mix(enamel,vec3(.009,.023,.032),ribs.y);
              enamel=mix(enamel,vec3(.068,.116,.147),ribs.x);
              enamel+=vec3(.043,.056,.060)*ribs.z;
              // Cylinder projection gives each service conduit a curved edge.
              float dy=retreat.y/.207;
              float cableShift=z-4.186;
              float collar=viaLine(crossbeam,.064,aa);
              float radius=.052+.011*collar;
              float spread=inversesqrt(1.+dy*dy);
              float pipe=(cableShift-sign(p.z)*dy*.088)*spread;
              float fillet=viaLine(pipe,radius,aa);
              float cuff=viaLine(abs(crossbeam)-.064,.014,aa);
              float shine=viaLine(pipe-.016,.010,aa+.004);
              float contrast=clamp(.58+pipe*6.,.05,1.);
              float channelAO=viaLine(cableShift-sign(p.z)*dy*.154,.134,aa+.056);
              vec3 conduit=mix(vec3(.169,.208,.207),vec3(.192,.114,.063),collar);
              enamel*=1.-channelAO*.52*micro;
              enamel=mix(enamel,conduit*(.12+.84*contrast+.47*shine+.33*cuff),fillet*micro);
              // Recessed octagonal corners leave a narrow lip on each gusset.
              vec2 hub=vec2(crossbeam,web);
              vec2 relief=retreat/.207;
              vec2 local=hub-relief*.027;
              vec2 edge=abs(local)-vec2(.346,.269);
              float plateEdge=max(max(edge.x,edge.y),(edge.x+edge.y+.042)*.707);
              float plate=1.-smoothstep(-aa,aa,plateEdge);
              float lip=viaLine(plateEdge+.009,.008,aa);
              float oxide=viaLine(plateEdge-.010,.023,aa+.024)*salt;
              vec2 boltPoint=hub-sign(local)*vec2(.232,.166);
              vec3 flange=vec3(.091,.139,.152)*(.89+lip*.29+grit*.21);
              flange=viaNut(flange,boltPoint,-relief,aa);
              enamel*=1.-.47*viaLine(plateEdge,.026,.04+aa);
              enamel=mix(enamel,flange,plate);
              enamel*=steelGrain*(1.-.28*salt+.32*(grit-.46));
              enamel+=vec3(.078,.021,.002)*oxide+vec3(.15,.20,.22)*rim;
              enamel+=bounce*(.39+.59*smoothstep(1.1,4.75,z))*(1.-ribs.y*.26);
              newLight=daylight*enamel*(1.-nearPier*.43)+base*.32;
            }else if(flank){
              float cap=viaLine(depth-.932,.127,aa);
              float seam=max(viaLine(crossbeam,.023,aa),viaLine(depth-.508,.014,aa));
              vec2 pin=vec2(abs(crossbeam)-.109,abs(depth-.307)-.14);
              float grimeBand=(.32+.63*salt)*smoothstep(.472,.95,depth);
              float drain=viaLine(abs(crossbeam)-.11,.065,aa+.041)*grimeBand;
              newLight=base*max(.18,.98+.34*(steelGrain-1.)-.16*salt-.53*seam-.14*drain-.61*cap);
              if(abs(crossbeam)<.42&&depth<.662){
                vec3 pins=daylight*viaNut(vec3(.34,.36,.38),pin*1.42,vec2(0.),aa*1.42);
                newLight=mix(newLight,pins,viaLine(length(pin),.039,aa)*micro);
              }
              newLight+=daylight*bounce*smoothstep(.60,1.12,depth);
            }
          }
          return mix(newLight,base,smoothstep(160.,320.,range));
        }`+'\nvoid main()').replace('#include <opaque_fragment>',`
          if(length(viaView)<320. && (vLayer<.001||viaSite.w<0.))outgoingLight=viaductSkin(outgoingLight);
          #include <opaque_fragment>
        `)
      }
    }
    mesh.material=spanSkin
  }
  function grade(x,lo,hi,k){
    const length=hi-lo,u=clamp(x-lo,0,length)
    return (u<k?u*u/(2*k):u<=length-k?u-k/2:length-k-(length-u)**2/(2*k))/(length-k)
  }
  const roadHeight=x=>y0+11.5*(grade(x,674,791,17)-grade(x,830,947,17))
  const colors=[0x3862a4,0xe65436,0x168f9a,0x2483b1,0xd87832,0x3b58aa]
  const names=['青穹大桥','红帆大桥','玉带大桥','白鲸大桥','日暮大桥','星潮大桥']
  // A single continuous face over each approach instead of many rotated boxes.
  function strip(b,l,r,h,z1,z2,c,e=0){
    b.poly([l,h(l),z2],[r,h(r),z2],[r,h(r),z1],[l,h(l),z1],c,e)
  }
  function pavement(b,x1,x2,h,w,t,c,edge,bottom){
    strip(b,x1,x2,h,-w,w,c)
    const l=h(x1),r=h(x2)
    for(let q of pairs)b.poly([x1,l-t,w*q],[x2,r-t,w*q],[x2,r,w*q],[x1,l,w*q],edge,0,q<0)
    b.poly([x1,l-t,-w],[x2,r-t,-w],[x2,r-t,w],[x1,l-t,w],bottom)
  }
  function deckPier(b,x,h,wide=1,k=1){
    const y=h-1.13
    b.slab(x,-1.7,0,5.12*wide,2.55,7.43*wide,1.12,navy,0,steel)
    b.slab(x,.86,0,4.9*wide,.42,7.16*wide,1.08,pearl)
    b.loft([x,1.28,0,3.48*wide,5.75*wide,.65],[x,y-1.58,0,2.3*wide,3.53*wide,.44],0x80a3b4)
    b.loft([x,y-1.58,0,2.32*wide,3.54*wide,.44],[x,y-.33,0,3.28*wide,8.68*wide,.52],pearl)
    b.slab(x,y-.33,0,3.34*wide,.35,8.79*wide,.32,deep)
    for(let j of pairs){
      b.beam([x,1.28,j*2.88*wide],[x,y-1.58,j*1.78*wide],.11,.25,ice,.96)
      // The negative inlay marks the unlit enamel housing. The prism lens
      // sits inside its frame instead of projecting past the cabinet top.
      b.slab(x,1.277,j*2.99*wide,2.28*wide,.235,.26,.041,navy,-.08,steel)
      if(k)b.box(x,1.408,j*(2.99*wide+.14),.69,.113,.046,warm,.98)
    }
  }
  function lamp(b,x,y,z,q,h){
    b.box(x,y+.36,z,.35,.74,.35,deep)
    b.rod([x,y+.72,z],[x,y+h-.38,z],.092,navy,0,.059,6)
    b.beam([x,y+h-.41,z],[x,y+h,z-1.03*q],.103,.16,snow)
    b.box(x,y+h,z-1.44*q,.19,.12,.96,navy)
    b.box(x,y+h-.071,z-1.43*q,.16,.026,.75,warm,.9)
    b.box(x,y+.78,z,.2,.095,.2,ice,.81)
  }
  // Handrails are on separate side ledges. No posts inside either vehicle lane.
  function span(g,x1,x2,h,accent,emergency=false){
    let b=batch(g,'行车桥面',{receive:true,family:'pavement'})
    let f=batch(g,'护栏与导向线',{range:650,cast:false,family:'roadside'})
    const n=Math.ceil((x2-x1)/4),end=emergency?x2:x2-4.8
    const line=(l,r,z,H,w,d,c,e=0)=>f.beam([l,h(l)+H,z],[r,h(r)+H,z],w,d,c,e)
    const bars=(l,r,z,H,w,d,c,e=0)=>b.beam([l,h(l)+H,z],[r,h(r)+H,z],w,d,c,e)
    const L=x1+(emergency?.44:4.51),R=end-.1
    for(let i=0;i<n;i++){
      const l=mix(x1,x2,i/n),r=mix(x1,x2,(i+1)/n)
      pavement(b,l,r,h,4.77,1.13,paint,pearl,navy)
      for(let q of pairs){
        bars(l,r,q*4.77,-.74,.16,.09,accent,.08)
        if(l<L||r>R)continue
        line(l,r,.2*q,.022,.014,.139,gold)
        line(l,r,3.95*q,.022,.014,.145,snow)
        // Flush lower kerb and visibly open metal rails.
        bars(l,r,4.57*q,.16,.36,.40,pearl)
        line(l,r,4.57*q,.44,.22,.23,navy)
        bars(l,r,4.57*q,.59,.092,.27,emergency?sun:ice,.98)
        line(l,r,4.57*q,.992,.088,.15,deep)
        f.box(l,h(l)+.764,q*4.57,.116,.525,.12,deep)
        if(i%8===4&&(emergency||AB(l-908.48)>1)&&l>(emergency?1216:680)&&l<(emergency?1790:943))lamp(f,l,h(l),q*4.55,q,4.74)
        else if(i%3===0)f.box(l,h(l)+.85,q*4.45,.16,.117,.09,emergency?sun:warm,.9)
      }
    }
    finishSpan(b.finish(),h,emergency,false); f.finish()
    const foot=batch(g,'桥台 · 潮位刻线',{family:'footing'})
    if(!emergency){
      for(const x of bearings)deckPier(foot,x,h(x),x===787?1.21:1)
    }else{
      for(const x of spurBearings)deckPier(foot,x,h(x),1,0)
    }
    finishSpan(foot.finish(),h,emergency,true)
    const lines=batch(g,'入口标志与斑马线',{range:380})
    for(let j of [1,-1]){
      if(emergency&&j<0)continue
      const x=j>0?x1:x2,delta=emergency?16:3.43
      if(!emergency)for(let m=-4;m<=4;m++)lines.box(x+j*delta,h(x)+.019,m*.94,3.2,.023,.425,snow)
      lines.box(x+j*(delta+2.14),h(x)+.021,-j*2.1,.33,.025,3.64,snow)
      for(let q of pairs){
        const z=q*2.09,c=x+j*(delta+9)
        lines.box(c,h(c)+.023,z,2.93,.025,.19,snow)
        for(let m of pairs)lines.beam([c+q*.23,h(c)+.023,z+m*.77],[c+q*1.55,h(c)+.023,z],.024,.177,snow)
      }
    }
    lines.finish()
  }
  // The two families of leaning arches spring from separate foundations on
  // either side of the deck. Open spans above the railway have no downstands.
  function architecture(g,i){
    const family=i%3,h=roadHeight,accent=colors[i]
    const b=batch(g,'主桥拱肋 · '+names[i],{cast:true,receive:true,family:'vault'})
    const f=batch(g,'桥拱吊索',{range:850})
    // The paired ribs converge on one attachment, not two coplanar boxes.
    const shoes=new Set()
    function shoe(x,q,p){
      const id=q*Math.round(x*1000)
      if(shoes.has(id))return
      shoes.add(id)
      const y=h(x),z=q*4.966
      f.slab(x,y-.635,z,.64,.486,.661,.067,deep,0,steel)
      f.rod([x,y-.15,q*5.01],[x,y-.025,q*(5.01+(p[2]*q-5.01)*.125/(p[1]-y+.15))],.167,steel,0,.106,7)
      // Captive steel face, hazard tape and four faceted hex heads.
      const plate=(lo,hi,w,d,c)=>f.poly([x-w,y+lo,q*d],[x+w,y+lo,q*d],
        [x+w,y+hi,q*d],[x-w,y+hi,q*d],c,0,q<0)
      plate(-.582,-.196,.214,5.302,steel)
      plate(-.565,-.213,.198,5.308,paint)
      plate(-.441,-.337,.171,5.311,ink)
      for(let i=0;i<4;i++){
        const a=x-.164+.075*i
        f.poly([a,y-.436,q*5.315],[a+.038,y-.436,q*5.315],
          [a+.096,y-.342,q*5.315],[a+.058,y-.342,q*5.315],sun,0,q<0)
      }
      for(const side of pairs)for(const end of pairs){
        const a=x+side*.146,t=y-.389+end*.116,v=q*5.315
        f.poly([a-.026,t,v],[a-.013,t-.0225,v],[a+.013,t-.0225,v],[a+.026,t,v],0x4e6478,0,q<0)
        f.poly([a-.026,t,v],[a+.026,t,v],[a+.013,t+.0225,v],[a-.013,t+.0225,v],pearl,0,q<0)
      }
    }
    function arch(l,r,z,q,height,bow,hue,reverse=false){
      let prior
      for(let j=0;j<=36;j++){
        const u=j/36,x=mix(l,r,u),k=S(PI*u),sag=4*u*(1-u)
        const p=[x,mix(h(l),h(r),u)-.51+height*sag,q*(z+bow*k)]
        if(prior){
          b.rod(prior,p,.59,hue,0,.59,8)
          const offset=([x,y,z])=>[x,y+.55,z+.22*q]
          b.rod(offset(prior),offset(p),.087,reverse?warm:ice,.9,.087,5)
          if(j%6===0&&j>6&&j<34&&q>0&&p[1]>h(x)+7)
            b.beam(p,[x,p[1],-p[2]],.35,.46,snow)
        }
        if(j>2&&j<34&&j%2===1&&p[1]>h(x)+2.49){
          f.rod([x,h(x)-.15,q*5.01],p,.066,steel,0,.066,5)
          shoe(x,q,p)
        }
        prior=p
      }
    }
    for(let q of pairs){
      if(family===0){
        arch(713,851,5.69,q,21.5,-1.4,snow)
        arch(851,918,5.69,q,11,-.64,accent,true)
        arch(683,713,5.69,q,5,0,accent,true)
      }else if(family===1){
        const tall=i===1?787:824
        // Split sail, warm spine, two independent arrays of fine stays.
        for(let [x,H,dir] of [[tall,31,-1],[i===1?889:713,19,1]]){
          const y=h(x),pt=[x+dir*5.4,y+H,q*2.97]
          b.loft([x,y-.71,q*5.83,4.08,2.07,.36],[...pt,1.44,.94,.19],snow)
          b.rod([x+1.4*dir,y,q*6.62],[pt[0]+.36*dir,pt[1],q*3.45],.64,accent,.1,.25)
          b.beam(pt,[pt[0],pt[1],0],.95,1.36,pearl)
          b.ellipse(pt[0],pt[1]+.51,pt[2],.34,.26,.34,coral,1.2)
          for(let sign of pairs)for(let j=0;j<7;j++){
            const u=.29+j*.105,l=x+sign*(10+j*(sign===dir?5:6.26))
            const cap=[x+dir*5.4*u,y+u*H,q*mix(5.83,2.97,u)]
            b.rod(cap,[l,h(l)-.22,5.31*q],.083,pearl,0,.065,5)
            b.box(l,h(l)-.34,5.05*q,.47,.59,.89,accent)
          }
        }
      }else{
        for(let [a,z,d] of [[683,749,9.9],[749,851,17.6],[851,918,9.3]]){
          arch(a,z,5.5,q,d,-.9,accent)
          arch(a,z,5.5,q,d*.78,1.93,snow,true)
        }
      }
      for(let x of [683,713,749,787,824,851,889,918]){
        const slope=Math.atan2(h(x+2.55)-h(x-2.55),5.1)
        b.box(x,h(x)-.584,5.235*q,5.14,1.06,1.78,pearl,0,[0,0,slope])
        b.box(x,h(x)-.498,6.14*q,4.32,.34,.09,accent,0,[0,0,slope])
        b.box(x,h(x)-.498,6.2*q,2.44,.083,.06,ice,.93,[0,0,slope])
      }
    }
    b.finish();f.finish()
    const m=batch(g,'桥名牌',{range:420})
    for(let j of pairs){
      const x=j===1?(i===4?647.5:679):930,y=h(x)+6.43
      m.box(x,y,0,.38,1.62,7.5,ink)
      sign(g,names[i]+'   ↑',j>0?'海港新区   /   HARBOR':'城市中枢   /   CENTRAL',[x-j*.208,y,0],7.32,1.43,-j*PI/2)
      for(let q of pairs){
        m.box(x,h(x)+3.1,q*4.61,.21,6.92,.22,pearl)
        m.box(x,y,q*4.09,.18,.22,1.02,pearl)
      }
    }
    m.finish()
  }
  for(let i=0;i<6;i++){
    const a=i*TAU/6,g=frame(a,0,names[i])
    span(g,roadLeft,roadRight,roadHeight,colors[i])
    architecture(g,i)
    links.push({name:names[i],a,g,start:roadLeft,end:roadRight,height:roadHeight})
  }
  function pier(i){
    const s=wharves[i],a=(s-35)/870,street=(15+90*i)*PI/180
    const delta=street-a,name=placeNames[i]+'站',g=frame(a,0,name+' · 跨线廊桥')
    const b=batch(g,'跨海步道',{cast:true,receive:true,family:'concourse'})
    const f=batch(g,'站前小径 · 导向设施',{range:355,cast:true,family:'railing'})
    const h=12.87,top=4.12,tint=[0x159e90,0x246aca,0xc16539,0x6455b5][i]
    const anchor=22.6,x0=866.15,x1=983.79*C(delta)
    const Z=x=>mix(anchor,-Math.tan(delta)*x,smooth((x-880)/69))
    const Y=x=>h-(h-y0)*grade(x,878,951,11)
    function walk(x,d=0,up=0){
      const z=Z(x),angle=Math.atan2(Z(x+.02)-Z(x-.02),.04)
      return vec(x-d*S(angle),Y(x)+up,z+d*C(angle))
    }
    const n=Math.ceil((x1-x0)/1.8)
    function band(l,r,d1,d2,y,c,fx=0){
      f.poly(walk(l,d2,y),walk(r,d2,y),walk(r,d1,y),walk(l,d1,y),c,fx)
    }
    for(let j=0;j<n;j++){
      const l=mix(x0,x1,j/n),r=mix(x0,x1,(j+1)/n)
      const w=3.14
      b.poly(walk(l,w),walk(r,w),walk(r,-w),walk(l,-w),0xdecab1)
      b.poly(walk(l,-w,-.84),walk(r,-w,-.84),walk(r,w,-.84),walk(l,w,-.84),navy)
      for(let q of pairs){
        const e=w*q
        b.poly(walk(l,e,-.84),walk(r,e,-.84),walk(r,e),walk(l,e),pearl,0,q<0)
        b.beam(walk(l,e,-.44),walk(r,e,-.44),.23,.1,tint)
        f.beam(walk(l,e,-.61),walk(r,e,-.61),.05,.095,ice,.86)
        band(l,r,q*2.43,q*3.14,.009,0xbbd1ce)
        band(l,r,1.48*q-.035,1.48*q+.035,.011,snow)
        band(l,r,q*.109-.079,q*.109+.079,.012,0xf5c56c)
        if(j%7===3&&q===1&&l>873&&l<967){
          for(let d0 of pairs)f.beam(walk(l+.046,1,.03),walk(r-.1,1+d0*.34,.03),.026,.098,snow)
          for(let d0 of pairs)f.beam(walk(r-.1,-1,.03),walk(l+.046,-1+d0*.34,.03),.026,.098,snow)
        }
        if(l>973*C(delta))continue
        const d=q*2.986
        b.beam(walk(l,d,.066),walk(r,d,.066),.185,.26,navy)
        b.beam(walk(l,d,1.16),walk(r,d,1.16),.082,.156,snow)
        for(let y of [.38,.64,.91])f.beam(walk(l,d,y),walk(r,d,y),.04,.055,steel)
        f.rod(walk(l,d,.095),walk(l,d,1.14),.064,navy,0,.044,6)
        if(j%7===3&&l<946){
          const pos=walk(l,d)
          lamp(f,pos.x,pos.y,pos.z,q,3.86)
        }
      }
    }
    for(let x of [889,906.5,924,943,974*C(delta)]){
      const v=walk(x)
      b.cylinder(v.x,-1,v.z,2.22,2.22,2.16,navy,0,10)
      b.cylinder(v.x,1.16,v.z,2.16,2.02,.22,ice,.39,10)
      b.cylinder(v.x,1.38,v.z,1.38,.92,v.y-2.3,steel,0,10)
      for(let q of pairs)b.rod([v.x,v.y-3.22,v.z],walk(x,2.58*q,-.86),.37,pearl,0,.25,6)
      b.cylinder(v.x,v.y-1.25,v.z,1.41,1.89,.47,pearl,0,10)
    }
    function header(x,w,title,en,outward){
      const angle=Math.atan2(Z(x+.02)-Z(x-.02),.04),y=Y(x)+3.53,z=Z(x)
      const v=vec(C(angle),0,S(angle))
      for(let q of pairs)f.rod(walk(x,q*2.81,.08),walk(x,q*2.81,3.97),.123,pearl)
      f.box(x,y,z,.245,1.028,5.92,navy,0,-angle)
      f.box(x,y+.57,z,.49,.113,6.09,tint,0,-angle)
      const face=(j,tx,sub)=>sign(g,tx,sub,vec(x,y,z).addScaledVector(v,j*.14),w,.956,j*PI/2-angle)
      face(1,title,en)
      face(-1,outward,'B   /   OUTER  CITY   ↑')
    }
    header(882,5.71,'←  '+name+'    海上环线','4604    /    TRAIN    +    FERRY','外城出口    ↑')
    header(948,5.71,'↑   '+name+'    海上环线','AZURE HEART   /   4604','滨海大道    ↑')
    // Street entrance has a broad waiting pavement on dry land and a stop line.
    const offset=983.73-975.9
    const end=frame(street,0,name+' · 外城入口')
    const p=batch(end,'落客广场',{range:475})
    for(let q of pairs){
      const z=4.23*q
      p.box(978.6,6.118,z,9.4,.092,2.11,pearl)
      p.slab(977.25,6.165,z,4.18,.53,1.42,.19,navy,0,steel)
      for(let j=0;j<7;j++){
        const x=975.63+.529*j
        p.ellipse(x,6.912,z,.46,.44+.056*S(j),.54,[0x158866,0x459959,0x65b27a][j%3],0,0,7)
        if(j%2)p.ellipse(x,7.31,z+.27,.119,.12,.18,j===3?0xff8568:0xffed93,.23,0,6)
      }
      p.slab(982.2,6.14,z,1,2.32,.77,.18,navy,0,pearl)
      p.slab(982.2,8.46,z,1,.21,.77,.17,ice,.86)
      sign(end,'B'+(i+1),'海上环线',[982.72,7.42,z],.71,1.24,PI/2)
    }
    p.box(978.91,6.19,0,9.89,.059,6.31,0xdcccb8)
    p.finish()
    // Replace the dead-end fence on the low platform with a landing, a public
    // lift and a real stair of 51 risers, separated by two level rest areas.
    b.box(862.143,3.759,12.87,8.264,.724,25.79,steel)
    b.box(862.143,4.091,12.87,8.272,.061,25.79,0xd1d9d7)
    for(let z of [2.54,9.71,16.88,24.05]){
      b.box(862.12,3.213,z,8.05,.38,1.08,pearl)
      for(let x of [859.74,864.66]){
        b.cylinder(x,-.79,z,.77,.64,3.82,navy,0,9)
        b.cylinder(x,.43,z,.79,.79,.22,pearl,0,9)
      }
    }
    const stairX=863.91,width=3.66,dz=.314,H=(h-top)/51
    const stepY=z=>{
      let h0=0
      for(let k=0;k<3;k++)h0+=clamp((z-.53-k*(17*dz+1.36))/(17*dz))
      return top+h0*(h-top)/3
    }
    for(let k=0;k<3;k++){
      const z=.53+k*(17*dz+1.36)
      const y=top+k*17*H
      b.box(stairX,y+8.5*H-.16,z+8.5*dz,width,.31,17*Math.hypot(H,dz),pearl,0,[-Math.atan2(H,dz),0,0])
      for(let j=0;j<17;j++){
        const l=z+(j+.5)*dz,u=y+H*(j+1)
        b.box(stairX,u-H*.57,l,width,H*1.14,dz+.003,0xd8dccc)
        f.box(stairX,u+.011,l-.119,width-.078,.022,.054,j===0||j===16?sun:snow)
      }
      if(k!==2){
        b.box(stairX,y+17*H-.21,z+17*dz+.68,width,.42,1.361,0xb9c3b9)
        for(let q of pairs)b.box(stairX+q*1.51,(y+17*H+3.7)*.5,z+17*dz+.71,.28,y+17*H-4.06,.34,steel)
      }
      for(let q of pairs){
        let x=stairX+q*1.78
        for(let j=0;j<=4;j++){
          const k=j/4
          f.box(x,y+k*17*H+.52,z+k*17*dz,.087,1.13,.083,navy)
        }
        for(let u of [.25,.59,1.063]){
          const A=[x,y+u,z],B=[x,y+u+17*H,z+17*dz]
          const tint=u>1?gold:navy
          f.rod(A,B,u>1?.057:.032,tint)
          if(k<2)f.rod(B,[x,B[1],B[2]+1.36],u>1?.057:.032,tint)
        }
      }
    }
    const rim=(a,b,back=false)=>{
      const u=vec(...a),v=vec(...b),h=vec(0,1.14,0),n=Math.ceil(u.distanceTo(v)/2.34)
      f.rod(u.clone().add(h),v.clone().add(h),.064,snow)
      for(let i=0;i<=n;i++){
        let w=u.clone().lerp(v,i/n)
        f.rod(w,w.clone().add(h),.041,navy)
      }
      for(let y of [.33,.6,.85])f.rod(u.clone().addScaledVector(h,y),v.clone().addScaledVector(h,y),.027,steel)
    }
    for(let x of [858.136,866.151])rim([x,top,0],[x,top,25.62])
    rim([858.136,top,25.62],[866.151,top,25.62])
    // U-shaped upper landing, with a real opening for the lift car.
    function landing(x1,x2,z1,z2){
      b.box((x1+x2)/2,h-.488,(z1+z2)/2,x2-x1,.752,z2-z1,pearl)
      b.box((x1+x2)/2,h-.056,(z1+z2)/2,x2-x1,.112,z2-z1,0xdac9ad)
    }
    landing(861.784,866.159,19.209,25.991)
    landing(858.068,861.784,19.209,20.686)
    landing(858.068,861.784,24.374,25.991)
    b.box(stairX,h-.177,19.267,width,.354,.31,0xd8dccc)
    rim([858.136,h,25.81],[866.151,h,25.81])
    rim([858.136,h,19.384],[862.092,h,19.384])
    rim([858.136,h,19.384],[858.136,h,25.81])
    for(let z of [19.53,25.65]){
      b.box(865.97,8.1,z,.24,9.43,.29,navy)
      b.box(865.97,14.31,z,.135,3.38,.13,steel)
    }
    for(let center of [4.56,11.97]){
      f.slab(858.451,4.122,center,.524,.482,3.16,.089,pearl,0,navy)
      f.slab(858.451,4.528,center,.55,.085,3.2,.063,steel,0,0x657943)
      for(let j=0;j<11;j++){
        const z=center+(j-5)*.264,y=4.74+.047*S(43*j)
        f.ellipse(858.48,y,z,.217,.19,.239,[0x378963,0x5ca437,0x128c65][j%3],0,0,6)
        for(let j0 of pairs){
          f.ellipse(858.487+j0*.079,y+.156,z+.064*j0,.087,.082,.092,[0xffc366,0xff837b,0xfffaf3,0xfebbcc][j%4],.097,0,6)
        }
      }
    }
    const x=859.947,z=22.53
    // The shafts, gates and cabins are animated together in lifts.js.
    for(let q of pairs){
      for(let j of pairs)b.box(x+q*1.684,10.27,z+1.685*j,.268,12.38,.25,pearl)
      b.box(x+q*1.219,5.44,z-1.871,.201,2.64,.18,pearl)
      b.box(x+q*1.378,h+2.911,z-1.863,.057,.81,.05,ice,.79)
      b.box(x+1.86,h+1.28,z+q*1.208,.172,2.56,.243,pearl)
      b.box(x+q*1.41,10.12,z-1.863,.063,11.32,.057,ice,.79)
    }
    b.slab(x,h+3.41,z,3.89,.21,3.92,.36,tint)
    b.slab(x,h+3.62,z,4.07,.21,4.12,.36,snow)
    b.slab(864.23,h+3.1,z,5.04,.247,7.54,.34,pearl,0,snow)
    b.box(866.704,h+3.155,z,.11,.126,6.65,tint)
    for(let j=-2;j<=2;j++)f.box(864.42,h+2.964,z+j*1.35,3.9,.05,.112,warm,.87)
    sign(g,'电梯   ↑','', [x,7.07,z-1.87],2.14,.52,PI)
    sign(g,'电梯   ↓','', [x+1.87,h+2.72,z],2.32,.487,PI/2)
    sign(g,'↓   海上环线','PLATFORM    /    4604',[864.18,h+2.661,anchor-2.449],2.983,.669,0)
    sign(g,'外城出口  →','OUTER  CITY',[864.18,h+2.661,anchor-2.635],2.983,.669,PI)
    f.box(864.18,h+2.66,anchor-2.54,3.13,.714,.139,navy)
    for(let j of pairs)f.box(864.18+j*1.12,h+3.044,anchor-2.54,.043,.128,.047,navy)
    b.finish();f.finish()
    const path=[]
    const push=(x,y,z)=>path.push(polar(a,x,y+1.665,z))
    for(let x=x1;x>=868;x-=1.8)push(x,Y(x),Z(x))
    push(866,h,anchor);push(864.38,h,22.12);push(stairX,h,20.42)
    for(let z=19.29;z>=.25;z-=.32)push(stairX,stepY(z),z)
    push(stairX,top,.03)
    for(let q=1;q<22;q+=2){
      const r=stairX+1.27*smooth(q/3.1)
      push(r*C(q/870),top,-r*S(q/870))
    }
    const curve=new T.CatmullRomCurve3(path,false,'centripetal')
    curve.arcLengthDivisions=585
    const len=curve.getLength()
    function stroll(u){
      const v=clamp(u,0,.9999),eye=curve.getPointAt(v)
      const f=v*len
      const aim=curve.getPointAt(Math.min(1,v+Math.max(4.2,8.85-4.6*smooth((f-len+58)/13))/len))
      if(f>len-22) {
        const q=smooth((f-len+22)/14)
        const look=polar(a,870,5.86,eye.clone().sub(polar(a,864,0)).dot(vec(S(a),0,C(a)))-5.43)
        aim.lerp(look,q*.94)
      }
      return {eye,aim,fov:69}
    }
    docks.push({a,s,g,i,street,walk,stepY,x0,x1,name,curve,len,stroll})
  }
  for(let i=0;i<4;i++)pier(i)
  // These lanes are reserved for the four response stations. They deliberately
  // do not belong to the street traffic or the public bus timetable.
  function longway(i){
    const a=i*PI/2,who='东北西南'[i],name=who+'响应站',g=frame(a,0,name+' · 专用公路')
    const h=()=>y0,gate=1807,accent=[ice,sun,0xbaacff,0x59e4ff][i]
    span(g,1205.42,gate-10.14,h,navy,true)
    const b=batch(g,'应急路 · 折返点',{cast:true,receive:true,family:'terminal'})
    const f=batch(g,'应急引导标记',{range:595,cast:true})
    // Cut across the circular kerb at the 9.54 m throat. Its asphalt centre
    // shares the tangential street datum without closing the approach.
    const rad=11.27
    b.cylinder(gate,-2,0,9.75,13.22,6.22,navy,0,52)
    b.cylinder(gate,4.22,0,13.22,13.22,.52,accent,.6,52)
    b.cylinder(gate,4.74,0,13.22,13.41,1.42,pearl,0,52)
    b.cylinder(gate,6.16,0,rad,rad,.074,asphalt,0,64)
    b.box(gate-10.433,6.192,0,.67,.058,9.54,paint)
    b.cylinder(gate,6.234,0,3.37,3.37,.31,snow,0,36)
    b.cylinder(gate,6.548,0,3.23,3.23,.229,navy,0,36)
    b.cylinder(gate,6.777,0,3.04,3.04,.06,accent,.61,36)
    b.cylinder(gate,6.84,0,2.91,2.54,.62,ink,0,32)
    b.cylinder(gate,7.46,0,2.05,.96,2.67,pearl,0,8)
    b.cylinder(gate,10.13,0,.87,.87,1.24,accent,1.19,8)
    b.cylinder(gate,11.37,0,1,.59,.54,snow,0,8)
    b.arc(gate,6.269,0,3.68,.039,sun,0,[PI/2,0,0])
    for(let j=0;j<48;j++){
      const t=j*TAU/48,x=C(t),z=-S(t)
      if(x<-.87||z>0&&AB(x)<.52)continue
      f.box(gate+x*10.87,6.274,z*10.87,.13,.025,1.437,snow,0,t)
      if(x>.91)continue
      f.box(gate+x*12.85,6.364,z*12.85,.31,.43,1.78,navy,0,t)
      if(j%2===0){
        f.cylinder(gate+x*12.83,6.39,z*12.83,.175,.124,.83,pearl)
        f.cylinder(gate+x*12.83,7.22,z*12.83,.152,.145,.25,accent,.9)
      }
    }
    const shore=1827.17,landing=17.67
    b.box(1821.52,5.657,0,7.95,1.046,9.36,pearl)
    b.box(1821.52,6.179,0,7.95,.035,9.24,steel)
    b.slab(shore,-1,0,7.17,6.73,10.87,1.27,navy)
    b.slab(shore,5.73,0,7.01,.47,10.65,1.26,accent,.65)
    // The observation car occupies the open volume between these columns.
    for(let q of pairs){
      for(let side of pairs){
        b.box(shore+side*2.465,13.72,4.024*q,.648,14.83,.57,snow)
        b.box(shore+side*2.465,13.72,4.346*q,.193,14.63,.11,accent,.65)
      }
      for(let s of [6.49,20.55]){
        b.box(shore,s,4.18*q,4.74,.43,.36,navy)
        b.box(shore,s,4.401*q,4.74,.116,.11,accent,.71)
      }
      for(let l of pairs)b.box(shore+l*2.739,13.63,2.65*q,.54,14.98,.51,snow)
      // The drop-off and the high landing face opposite directions.
      for(let j of pairs){
        const y=j>0?landing:6.19
        b.box(shore+j*2.923,y+1.31,q*1.342,.116,2.62,.104,pearl)
        b.box(shore+j*2.977,y+2.79,q*.765,.17,.179,1.53,accent,.92)
      }
      for(let r of [1820,1833]){
        const y=r>1830?landing:6.19,dx=r>1830?7.11:6.3,d=r>1830?2.74:4.49
        b.box(r+.84,y+.52,q*d,dx,.973,.16,navy)
        b.box(r+.84,y+1.05,q*d,dx,.115,.22,accent,.91)
      }
    }
    b.box(1833.755,17.196,0,7.48,.93,5.6,pearl)
    b.box(1833.75,16.937,0,7.46,.27,5.83,navy)
    b.slab(shore,20.83,0,6.6,.79,9.77,.74,navy)
    b.slab(shore,21.62,0,6.6,.19,9.79,.74,accent,.86)
    b.slab(shore,21.81,0,6.84,.54,10.11,.82,snow)
    sign(g,name,'ELEVATOR   /   H  ↑',[shore-2.97,10.27,0],4.98,1.47,-PI/2)
    // Restrained amber chevrons and no ordinary vehicle spawns.
    for(let x of [1237.5,1512,1773]){
      for(let q of pairs){
        b.box(x,9.51,q*4.57,.34,6.68,.31,navy)
        b.box(x,11.96,q*4.495,.48,2.22,.59,snow)
        b.box(x,13.046,q*4.417,.38,.36,.39,accent,1.22)
      }
      b.box(x,12.41,0,.42,1.81,9.13,navy)
      b.box(x,13.388,0,.69,.19,9.73,pearl)
      b.box(x,11.44,0,.51,.148,9.17,sun,.81)
      sign(g,'应急专用    '+name+'   ↑','RESERVED    •    '+['EAST','NORTH','WEST','SOUTH'][i]+'    0'+(i+1),[x-.228,12.42,0],8.51,1.676,-PI/2,{fg:'#ffca6b'})
      sign(g,'↑    返回外城    ↑','HARBOR    /    CITY',[x+.228,12.42,0],8.51,1.676,PI/2)
    }
    for(let x=1255;x<=1750;x+=42){
      for(let d of pairs)for(let j of pairs)for(let k=0;k<3;k++){
        f.beam([x-1.02*d+k*2,6.253,2*d+1.13*j],[x+.17*d+k*2,6.253,2*d],.022,.24,0xf5e7b7)
      }
    }
    b.finish();f.finish()
    watchways.push({g,a,name,start:1205.42,end:gate-10.14,gate,height:h,landing})
  }
  for(let i=0;i<4;i++)longway(i)
  const response=makeResponseRoad(T,scene,kit,watchways)
  const shuttles=throughBuses(T,kit,network,links,roadHeight,scene)
  const view=(kind,i=0)=>{
    const {a,name}=kind==='causeway'?watchways[i]:kind==='pier'?docks[i]:links[i]
    const shot=(x,y,z,u,v,w,fov=55)=>({eye:polar(a,x,y,z),aim:polar(a,u,v,w),fov,name})
    if(kind==='causeway')return shot(1608,68,86,1817,17,0,52)
    if(kind==='pier')return shot(905,33,69,870,7.3,6,57)
    return shot(891,57,103,803,16,0,59)
  }
  return {links,watchways,docks,shuttles,response,view,bus:shuttles.bus,update:shuttles.update,roadHeight}
}
// A shuttle links each pair of airport roundabouts. Traffic on the orbital
// streets has priority. Build the next few arrivals against its actual times,
// including cars using slip lanes, without relying on the render frame rate.
function throughBuses(T,kit,network,links,roadHeight,scene){
  const cabin=makeBayBus(T,scene,kit)
  const {batch,sign,palette:P,group,vec,polar}=kit,PI=Math.PI,TAU=2*PI,cs=Math.cos,sn=Math.sin
  function busModel(parent,i){
    const trim=[P.blue,P.coral,P.sea,0x2156a0,0xf29d40,0x4b52a9][i]
    const shell=group(parent,'海峡巴士 · '+(i+1)),b=batch(shell,'跨海巴士车体',{cast:true})
    const {ink,glass,navy,snow,pearl,ice,warm}=P
    b.slab(0,.135,0,6.1,.25,2.01,.18,ink)
    b.loft([0,.33,0,6.43,2.14,.22],[0,1.19,0,6.76,2.24,.31],trim)
    b.slab(0,.88,0,6.73,.22,2.26,.3,snow)
    b.loft([0,1.18,0,6.76,2.24,.31],[-.13,2.52,0,6.13,2.19,.39],glass,2)
    b.slab(-.13,2.518,0,6.16,.16,2.21,.38,snow)
    b.loft([-.13,2.676,0,6.17,2.21,.38],[-.31,2.823,0,5.73,2.07,.35],pearl,0,snow)
    b.slab(-.87,2.823,0,2.8,.1,1.51,.16,navy)
    for(let x=-2.08;x<.5;x+=.21)b.box(x,2.944,0,.06,.065,1.34,pearl)
    b.slab(1.443,2.808,0,1.21,.065,1.47,.12,glass,2)
    for(let q of [-1,1]){
      const z=q*1.11
      for(let x of [-2.76,-1.57,-.61,.38,1.49,2.29,2.57]){
        b.box(x,1.79,z,.081,1.43,.062,ink)
      }
      b.box(-.18,1.64,z,.057+5.54,.045,.054,ink)
      b.box(-.34,2.293,z,4.84,.056,.062,ice,.75)
      b.beam([2.986,1.192,z],[2.478,2.5,z],.12,.069,snow)
      b.box(3.366,.83,q*.653,.069,.14,.51,warm,.97)
      b.box(-3.354,.83,q*.65,.071,.14,.48,0xff3929,.98)
      b.box(-.5,.685,z,2.1,.125,.062,pearl)
      for(let x of [-2.14,2.12]){
        b.rod([x,.446,z*.81],[x,.446,z*1.04],.437,0x101625,0,.437,16)
        b.rod([x,.446,z*1.043],[x,.446,z*1.05],.277,pearl,0,.277,16)
        b.rod([x,.446,z*1.05],[x,.446,z*1.06],.159,trim,0,.159,16)
      }
      b.rod([2.77,2.31,q*.96],[2.97,2.28,q*1.29],.031,ink)
      b.slab(2.96,2.03,q*1.28,.14,.27,.089,.041,ink)
    }
    b.box(3.362,.689,0,.061,.117,.65,ink)
    b.box(3.133,2.25,0,.167,.42,1.43,ink,0,[0,0,.32])
    b.finish()
    sign(shell,'B0'+(i+1)+'   跨海线','',[3.283,2.245,0],1.42,.35,PI/2)
    sign(shell,'环湾交通   •   B0'+(i+1),'',[-.038,.708,1.139],2.27,.252,0)
    return shell
  }
  const path=[],crossings=[]
  let length=0,metres=0
  const speed=x=>8.9+4.55*Math.max(0,Math.min(1,(x-640)/42,(980-x)/42))
  function add(x,z,tag=0,j=0){
    const t=path[path.length-1],p=vec(x,roadHeight(x)+.022,z)
    if(t){const step=t.p.distanceTo(p);length+=step/speed((t.p.x+x)*.5);metres+=step}
    if(tag)crossings.push({t:length,r:tag,j})
    if(!t||length-t.u>.00001)path.push({u:length,p,at:metres})
  }
  function straight(x,y){
    const sign=Math.sign(y-x)
    for(let r of [...[576,634,988.5,1046.5].filter(q=>(q-x)*(y-q)>0).sort((a,b)=>sign*(a-b)),y]){
      const n=Math.ceil(Math.abs(x-r)/1.6)
      for(let k=0;k<=n;k++)add(x+(r-x)*k/n,2.09*sign,k===n&&r!==y?r:0,sign)
      x=r
    }
  }
  function loop(x,d){
    const u=.543,rr=16.68
    function side(k,sgn){
      const h=1-k,r=rr*cs(u),s=-rr*sn(u)
      add(x+d*(h*h*h*24+3*k*h*h*19.7+3*k*k*h*(r+1.83)+k*k*k*r),d*sgn*(-2.09*h*h*(1+2*k)+3*k*k*h*(s+3.03)+k*k*k*s))
    }
    for(let j=0;j<=14;j++)side(j/14,1)
    for(let j=1;j<106;j++){
      const a=u+(TAU-2*u)*j/106
      add(x+d*rr*cs(a),-d*rr*sn(a))
    }
    for(let j=14;j>=0;j--)side(j/14,-1)
  }
  straight(800,1053.5);loop(1077.5,-1);straight(1053.5,549);loop(525,1);straight(549,800)
  const mod=(a,b)=>(a%b+b)%b
  function position(t){
    const x=mod(t,length)
    let l=0,h=path.length-1
    while(l+1<h){const mid=(l+h)>>1;if(path[mid].u<x)l=mid;else h=mid}
    return path[l].p.clone().lerp(path[h].p,(x-path[l].u)/(path[h].u-path[l].u))
  }
  function odometer(t){
    const x=mod(t,length)
    let l=0,h=path.length-1
    while(l+1<h){const mid=(l+h)>>1;if(path[mid].u<x)l=mid;else h=mid}
    const s=Math.max(1e-9,path[h].u-path[l].u)
    return Math.floor(t/length)*metres+path[l].at+(path[h].at-path[l].at)*(x-path[l].u)/s
  }
  function delayAt(a,r,j,t){
    const table=[],ps=vec()
    for(const c of network.flow||[]){
      if(c.slip){
        if(Math.abs(c.slip[0].root-r)>36)continue
      }else if(Math.abs(c.r-r)>4.55||c.y>9)continue
      // Angle of arrival for each car at the centre of the radial bus lane.
      const ang=a-Math.asin(j*2.09/r),dt=(ang-c.a-t*c.v)
      const u=ang-TAU*Math.round(dt/TAU)
      const when=(u-c.a)/c.v
      if(when<t-3||when>t+22)continue
      network.follow(u,c,ps)
      const radius=Math.hypot(ps.x+870,ps.z)
      if(Math.abs(radius-r)>4.6||ps.y>10)continue
      const t0=when-(radius-r)/(j*8.9)
      const clearance=(3.51+(c.kind>=4?1.21:.98))/8.9+([2.4,2.4,2.4,2.4,3.1,5.3][c.kind]+1.38)/Math.abs(c.v*radius)+.22
      table.push([t0-clearance,t0+clearance])
    }
    let release=t
    for(const [s,e] of table.sort((a,b)=>a[0]-b[0]))if(release>=s&&release<=e)release=e+.031
    return release-t
  }
  const fleet=links.map(({a,g,name},i)=>{
    const root=group(g,'跨海巴士 · '+name),far=busModel(root,i),near=cabin(root,i,name)
    const from=-[4,17,30,58,71,109][i],events=[]
    let t0=from,index=0,drift=0
    function clock(t){
      if(!events.length||events[events.length-1].end<t+6){
        do{
          const item=crossings[index++],cross=t0+item.t
          const wait=delayAt(a,item.r,item.j,cross)
          events.push({at:cross-4.14,end:cross-1.08+wait,wait,offset:drift})
          drift+=wait;t0+=wait
          if(index===crossings.length){index=0;t0+=length}
        }while(t0+crossings[index].t<t+16)
      }
      let l=0,h=events.length
      while(l<h){const m=(l+h)>>1;if(events[m].at<=t)l=m+1;else h=m}
      let phase=t-from
      if(l>0){
        const {at,end,wait,offset}=events[l-1]
        phase-=offset
        if(t>=end)phase-=wait
        else{
          // Trapezoidal easing with a stationary wait when the street is busy.
          const D=3.06,h=Math.min(wait,D),dt=t-at,d=end-at
          if(wait<=D){const w=dt/d;phase-=wait*w*w*(3-2*w)}
          else phase-=dt<h?dt*dt/(2*h):dt>d-h?wait-(d-dt)**2/(2*h):dt-.5*h
        }
      }
      return phase
    }
    function sample(t){
      const u=clock(t),p=position(u),front=position(u+.25),back=position(u-.25)
      const dir=front.sub(back).normalize(),yaw=Math.atan2(-dir.z,dir.x)
      return {p,dir,yaw,u}
    }
    return {root,far,near,a,sample,clock,events,name}
  })
  function tangent(dir,yaw){return new T.Euler(0,yaw,Math.asin(dir.y),'YXZ')}
  // Match the actual chord of the 87 spans under each axle, including the
  // two short easements at the start and end of the climb.
  function spring(p,dir,dx){
    const den=Math.sqrt(1-dir.y*dir.y)
    const tangent=-dir.y*dir.x/den
    const x=p.x+dx*dir.x+.41*tangent
    const segment=(983.79-638.71)/87
    const f=(x-638.71)/segment,lo=638.71+segment*Math.floor(f)
    const h0=roadHeight(lo),slope=(roadHeight(lo+segment)-h0)/segment
    const level=h0+(x-lo)*slope+.432*Math.sqrt(1+slope*slope)
    return Math.max(-.058,Math.min(.058,(level-p.y-dir.y*dx-.41*den)/(den-slope*tangent)))
  }
  function velocity(clock,t){return Math.max(0,(odometer(clock(t+.078))-odometer(clock(t-.078)))/.156)}
  function update(t,cam){
    for(const {root,a,sample,far,near,clock} of fleet){
      const {p,dir,yaw,u}=sample(t)
      root.position.copy(p);root.rotation.copy(tangent(dir,yaw))
      const range=polar(a,p.x,p.y,p.z).distanceTo(cam.position)
      root.visible=range<700
      if(!root.visible)continue
      far.visible=range>=159;near.high.visible=!far.visible
      if(far.visible)continue
      const A=position(u-.369),B=position(u+.369)
      const drift=2*(B.x-p.x)*(p.z-A.z)-2*(B.z-p.z)*(p.x-A.x)
      const curvature=drift/Math.max(.01,A.distanceTo(p)*B.distanceTo(p)*A.distanceTo(B))
      const turn=Math.max(-.318,Math.min(.318,Math.atan(curvature*4.246)))
      const drop=dx=>spring(p,dir,dx)
      near.tick(t,range,odometer(u),velocity(clock,t),dir.x>0,turn,drop(2.123),drop(-2.123))
    }
  }
  function bus(t,i=0,lens='front'){
    const {a,name,sample,clock}=fleet[i],{p,dir,yaw}=sample(t),v=velocity(clock,t)
    const orientation=tangent(dir,yaw)
    const place=(x,y,z)=>{
      const q=vec(x,y,z).applyEuler(orientation).add(p)
      return polar(a,q.x,q.y,q.z)
    }
    const shake=Math.min(1,v/13.45)*(.002*sn(t*6.34)+.0023*sn(t*2.28))
    let eye,aim,fov
    if(lens==='road'){
      eye=place(3.677,1.92,0);aim=place(17,1.61,0);fov=69
    }else if(lens==='side'){
      eye=place(-.699,1.716+shake,.689);aim=place(.68,1.429,3.261);fov=64
    }else if(lens==='saloon'){
      eye=place(-2.826,1.788+shake,.143);aim=place(2.97,1.568,.113);fov=67.5
    }else{
      eye=place(1.961,1.771+shake,-.451);aim=place(9.233,.19,.06);fov=75.34
    }
    return {eye,aim,fov,name,speed:v,state:v<.24?'路口让行':dir.x>0?'开往外城':'开往内城'}
  }
  return {update,bus,fleet,position,length,crossings,odometer,metres}
}

// A stationed road has a local coordinate system: +x faces the outer ocean,
// +z is to the right of outbound drivers. All bends, vehicle paths, cameras and
// offline clearance tests share the same arc-length parameterization.
function reliefPath(x,z,h){
  let length=0
  const segments=[]
  function add(L,k=0){
    const X=x,Z=z,H=h,d0=length
    if(!(L>0))throw Error('station alignment: non-positive segment')
    const at=(u,o=0)=>{
      const t=H+k*u,dx=Math.cos(t),dz=Math.sin(t)
      const l=u/2,w=Math.abs(k)<1e-9?u:2*Math.sin(k*l)/k
      return {x:X+Math.cos(H+k*l)*w-o*dz,z:Z+Math.sin(H+k*l)*w+o*dx,h:t,dx,dz}
    }
    segments.push({d0,L,k,at})
    const p=at(L);x=p.x;z=p.z;h=p.h;length+=L
    return length
  }
  function pose(d,o=0){
    const part=segments.find(p=>p.d0+p.L>=d)||segments[segments.length-1]
    return part.at(d-part.d0,o)
  }
  return {east:X=>add(X-x),north:Z=>add(Math.abs(Z-z)),line:add,
    turn:(R,angle)=>add(R*Math.abs(angle),Math.sign(angle)/R),
    get length(){return length},pose,segments}
}
function drawReliefRoute(T,kit,watchways){
  const {batch,frame,sign,palette:P}=kit
  const {snow,navy,ink,steel,pearl,sun,asphalt}=P
  const q=Math.PI/2,flank=[-1,1],ramp=reliefPath(-93,9.94,q)
  ramp.north(16)
  ramp.turn(17,-q)
  ramp.east(37.8)
  ramp.turn(20.2,-q)
  ramp.north(7.06)
  for(const [i,{a,name}] of watchways.entries()){
    const panel=frame(a,1900,name+' · 岛岸联络道')
    const b=batch(panel,'双向联络道',{cast:true,receive:true,family:'terminal'})
    const f=batch(panel,'臂架、护栏及灯槽',{cast:true,range:620})
    const light=[0x6fe9ff,0xffbf64,0xb4a9ff,0x6bffeb][i],tide=0x51e5ee
    const stations=[0,3.05,ramp.length-2.48]
    for(const {d0,L,k} of ramp.segments){
      const n=Math.ceil(L/(k?1.12:9))
      for(let n0=1;n0<=n;n0++)stations.push(d0+L*n0/n)
    }
    stations.sort((x,y)=>x-y)
    const pt=(d,o,y)=>{const {x,z}=ramp.pose(d,o);return [x,y,z]}
    for(let j=1;j<stations.length;j++){
      const l=stations[j-1],r=stations[j]
      const span=(out,y,to,Y,tint,fx=0,obj=b,flip=false)=>
        obj.poly(pt(l,out,y),pt(l,to,Y),pt(r,to,Y),pt(r,out,y),tint,fx,flip)
      span(-4.77,6.22,4.77,6.22,asphalt)
      span(4.5,4.41,-4.5,4.41,ink)
      const streets=l>=3.049&&r<=ramp.length-2.479
      for(const s of flank){
        const skin=(z,y,w,h,col,e=0,obj=b)=>span(s*z,y,s*w,h,col,e,obj,s<0)
        skin(4.77,6.22,5.84,6.211,pearl)
        skin(5.84,6.211,5.84,5.36,snow)
        skin(5.84,5.36,5.84,5.12,tide,.85)
        skin(5.84,5.12,4.5,4.41,navy)
        if(!streets)continue
        skin(4.75,6.22,5.05,6.54,snow)
        skin(5.05,6.54,5.7,6.54,pearl)
        skin(5.7,6.54,5.7,6.21,steel)
        skin(.083,6.241,.217,6.241,sun)
        skin(3.96,6.245,4.11,6.245,snow)
        for(const h of [6.68,7.18])
          f.beam(pt(l,s*5.41,h),pt(r,s*5.41,h),.127,.137,h>7?light:steel,h>7?.8:0)
      }
    }
    // Forked supports keep the span open above the sea and leave both
    // observation elevators and the equipment apron independent of the road.
    for(let d=12;d<ramp.length-6;d+=18.8){
      const {x,z}=ramp.pose(d)
      b.cylinder(x,-1.1,z,1.83,1.45,5.65,navy,0,10)
      b.cylinder(x,.73,z,1.84,1.8,.27,light,.72,10)
      for(const s of flank)b.rod(pt(d,.99*s,1.11),pt(d,3.63*s,4.52),.44,pearl,0,.61)
    }
    for(let d=3.25;d<ramp.length-2.44;d+=3.77){
      const {h}=ramp.pose(d)
      for(let s of flank){
        f.box(...pt(d,5.41*s,6.84),.176,.82,.23,navy,0,-h)
        f.box(...pt(d,5.41*s,7.235),.212,.11,.245,snow,0,-h)
      }
    }
    for(let d=12;d<ramp.length-7;d+=17.2){
      for(let s of flank){
        const peak=pt(d+s*1.57,s*2.07,6.259)
        for(let j of flank)f.beam(pt(d+s*.12,s*2.07+j*.64,6.259),peak,.017,.164,snow)
        f.beam(pt(d-s*1.18,s*2.07,6.259),peak,.016,.156,snow)
      }
    }
    // An airy gill-like arcade stops before the new helipad cutout; the sky
    // remains visible between the curved white ribs. Amber guidance faces
    // the city, cyan faces the open water.
    for(let j=0;j<9;j++){
      const x=-16+j*5.17,h=13.59+Math.sin(Math.PI*j/8)*1.34
      for(const s of flank){
        const P=(u,y)=>[x+u,6.14+y*(h-6.14),33+s*(5.69-y*y*.98)]
        const foot=P(0,0),bend=P(.8,.72),tip=P(2.17,1)
        f.slab(x,5.89,33+s*5.5,1.28,1.14,1.16,.22,navy)
        b.rod(foot,bend,.51,snow,0,.324,8)
        b.rod(bend,tip,.33,snow,0,.27,8)
        const trim=(p,l)=>[p[0]-.36,p[1],p[2]-l*s]
        f.rod(trim(foot,.28),trim(bend,.19),.073,light,.88,.065,6)
        f.rod(trim(bend,.19),trim(tip,.14),.065,light,.88,.057,6)
        b.rod(tip,[x+2.71,h+.56,33],.36,snow,0,.26)
        f.rod([tip[0],h-.19,tip[2]],[x+2.71,h+.37,33],.132,navy)
        f.rod([tip[0],h-.27,tip[2]],[x+2.71,h+.29,33],.068,s>0?tide:sun,.94)
      }
      if(j===0||j===8){
        b.slab(x+2.23,h-1.62,33,.54,1.86,9.76,.19,ink)
        b.box(x+2.23,h-1.66,33,.59,.14,9.51,sun,.86)
        sign(panel,'外环公路    ↱    海堤巡防','0'+(i+1)+'     /     COASTAL    RING',[x+1.949,h-.685,33],9.24,1.78,-q,{fg:'#ffcb73'})
        sign(panel,'↰    外城区    ·    '+name,'0'+(i+1)+'     /     RETURN    TO    CITY',[x+2.511,h-.685,33],9.24,1.78,q)
      }
    }
    // Two readable junction signs, mounted clear of the carriageway.
    // The island lift on the straight-on branch remains accessible.
    b.slab(-94.41,10.054,0,.93,1.589,5.79,.205,navy)
    for(const y of [10.372,11.246])b.box(-93.737,y,0,.592,.107,.341,steel)
    sign(panel,'外环公路  ↱','ELEVATOR   ↑    /    RING   ↱',[-94.882,10.838,0],5.33,1.486,-q,{fg:'#ffca74'})
    for(const s of flank){
      b.box(77.63,8.927,5.29*s,.423,5.33,.358,navy)
      b.box(77.36,9.468,5.29*s,.135,3.723,.263,light,.91)
      b.rod([77.63,10.262,5.29*s],[77.63,11.999,4.215*s],.176,snow)
    }
    b.slab(77.63,11.59,0,.62,1.738,11.16,.193,navy)
    b.box(77.63,13.38,0,.721,.115,11.24,light,.81)
    sign(panel,'减速让行    海堤外环  ↱','YIELD     /     COASTAL   RING',[77.313,12.48,0],10.552,1.621,-q,{fg:'#ffce83'})
    sign(panel,'↰   外城区    ·    '+name,'CITY     /     STATION   0'+(i+1),[77.948,12.48,0],10.552,1.621,q)
    b.finish();f.finish()
  }
  return ramp
}

function responseCourse(T,kit,way){
  const {a,name}=way,C=Math.cos,S=Math.sin,k=Math.PI*.5
  const lane=2.1,rad=2014.76,R=12.5,merge=Math.asin((lane+R)/(rad-R))
  const p=reliefPath(1209-1900,lane,0)
  const front=p.east(-105.6)
  p.turn(10.5,k)
  p.north(16)
  p.turn(17+lane,-k)
  const station=p.east(37.8)
  p.turn(20.2+lane,-k)
  p.north(10.3)
  p.turn(8.2,k)
  const rear=p.length
  const edge=p.east((rad-R)*C(merge)-1900)
  const length=p.turn(R,k+merge)
  const bearing=a-merge,minimumSpeed=6.49,omega=.00671,ringSpeed=rad*omega
  function local(d){
    if(d<=length)return p.pose(d)
    const h=merge+(d-length)/rad
    return {x:rad*C(h)-1900,z:rad*S(h),dx:-S(h),dz:C(h),h:k+h}
  }
  function pose(d){
    const {x,z,dx,dz,h}=local(d)
    const position=kit.polar(a,1900+x,6.22,z)
    const forward=new T.Vector3(dx*C(a)+dz*S(a),0,dz*C(a)-dx*S(a))
    return {position,forward,yaw:a-h-k}
  }
  // Integrate the speed graph analytically. The half-cosine transitions
  // avoid kick at the turn-in points and preserve the same position on seeks.
  const knots=[
    [0,10],[132,27.6],[front-163,27.6],[front-28,6.27],[front+22,6.27],
    [front+43,8.95],[front+89,15.3],[station-44,15.3],[station,8.33],
    [rear-16,5.48],[rear,5.48],[rear+14,minimumSpeed],[length,minimumSpeed],[length+38,ringSpeed]
  ]
  let total=0
  const speeds=knots.map(([d,v],i)=>{
    const [l,u]=i?knots[i-1]:[d,v]
    const duration=(d-l)*2/(v+u)
    const segment={d,v,l,u,start:total,duration,end:total+duration}
    total+=duration;return segment
  }).slice(1)
  const arrival=speeds.at(-1).start,last=knots.at(-1)[0]
  function progress(t){
    if(t<=0)return {d:0,v:knots[0][1]}
    if(t>=total)return {d:last+(t-total)*ringSpeed,v:ringSpeed}
    const seg=speeds.find(k=>t<=k.end)
    const u=(t-seg.start)/seg.duration,w=(seg.v-seg.u)*.5,q=Math.PI*u
    return {d:seg.l+seg.duration*((seg.u+w)*u-w*S(q)/Math.PI),
      v:seg.u+w*(1-C(q))}
  }
  const course={a,name,pose,local,length,front,station,rear,edge,rad,bearing}
  course.trip=(startTime,roadPose)=>{
    // The 14 patrols using this very lane keep a constant cruise speed.
    // Stretch the inbound cruise *before* reaching the two microroundabouts,
    // so the ambulance never has to wait in the active patrol lane.
    let delay=0
    const tolerance=89
    if(roadPose)for(let i=0;i<56;i++){
      const car=roadPose(startTime+arrival,i)
      if(Math.abs(car.r-rad)>.01)continue
      const diff=bearing-car.a,gap=Math.atan2(S(diff),C(diff))*rad
      if(Math.abs(gap)<tolerance)delay=Math.max(delay,(tolerance-gap)/ringSpeed)
    }
    const duration=arrival+delay,from=1.8,to=speeds[2].end+delay
    function sample(t){
      const elapsed=Math.max(0,t-startTime),f=Math.min(1,Math.max(0,(elapsed-from)/(to-from)))
      const {d,v}=progress(elapsed-delay*f*f*(3-2*f))
      const speed=v*(1-delay*6*f*(1-f)/(to-from))
      const phase=d<front-81?'应急专线':d<front+29?'站前环岛':d<station+29?'站岛联络道':d<rear+6?'站后环岛':d<length?'外环汇入口':'海堤外环'
      return {...pose(d),speed,distance:d,elapsed,phase,name,route:course}
    }
    return {startTime,duration,delay,sample,course}
  }
  return course
}
function makeResponseRoad(T,scene,kit,watchways){
  const ramp=drawReliefRoute(T,kit,watchways)
  const routes=watchways.map(way=>responseCourse(T,kit,way))
  const route=i=>routes[i],trip=(i,startTime,roadPose)=>route(i).trip(startTime,roadPose)
  const rig=reliefCar(T,scene,kit)
  return {route,trip,ramp,...rig}
}

// Offshore medical shuttle. Vehicle space is metric: -Z points down the road,
// +X to the passenger side. The instrument panel, mirrors and windscreen are
// visible from both sides of the cab and keep the route's original eye points.
function reliefCar(T,scene,kit){
  const {batch,group,sign,vec}=kit,pi=Math.PI,tau=2*pi,cs=Math.cos,sn=Math.sin
  const vehicle=group(scene,'海岬 · 应急医疗支援车')
  const b=batch(vehicle,'支援车外壳与医疗舱',{cast:true}),cab=batch(vehicle,'驾驶台与座舱'),sides=[-1,1]
  const wheel=group(vehicle,'方向盘',-.36,1.278,-1.18),hand=batch(wheel,'方向盘饰条')
  wheel.rotation.order='XYZ';wheel.rotation.x=-.234
  const carriage=group(vehicle,'行车指引 · 滑座'),guide=batch(carriage,'驾驶台 · 转向指引')
  const tail=[]
  const {ink,navy,snow,steel,pearl,ice,warm}=kit.palette
  const blue=0x048ad8,orange=0xff5923,grey=0x294561,dark=0x09192e,amber=0xffa736,red=0xff382a
  const black=0x12181e,seal=0x171e24,charcoal=0x283340,plush=0x2d414d,stitch=0xacb4a9,alloy=0xb4bec1,chromium=0xd7ddd9,orangeRed=0xc82913
  // Finish codes are local to this car. Positive values are lamp and lens types.
  const shell=-1,powder=-2,rubber=-3,metal=-4,fabric=-5,vinyl=-6,liner=-7,compound=-8
  const rain=scene.userData.weather?.rain||{value:0}
  const roadInfo={value:new T.Vector4()},glassSweep={value:.093}
  const rearSteps=[0,3.7,8,13,19,27,39,54,76]
  const tailPath=rearSteps.map(()=>new T.Vector2()),tailJunctions=new T.Vector3()
  const faceSlope=.677/1.033,rake=Math.atan(faceSlope),hinge=1.419
  const paneZ=y=>-2.294+(y-1.309)*faceSlope
  const pivots=[],rollers=[],axles=[-1.711,1.731],radius=.467,across=.981
  vehicle.visible=false
  // Use the support of a round-edged cuboid for molded features. A second
  // lip is literal geometry so it can catch a line of daylight independently.
  function mould(m,x,y,z,w,h,d,rad,col,e=powder,angle=0){
    const r=Math.min(rad,w*.48,h*.48,d*.48)
    const g=kit.cache('med08_'+[w,h,d,r].join('/'),()=>{
      const mesh=new T.BoxGeometry(1,1,1,3,3,3),p=mesh.attributes.position,n=mesh.attributes.normal
      const extent=vec(w,h,d).multiplyScalar(.5).addScalar(-r)
      const v=vec(),norm=vec()
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i)
        norm.set(Math.abs(v.x)>.38?Math.sign(v.x):0,Math.abs(v.y)>.38?Math.sign(v.y):0,Math.abs(v.z)>.38?Math.sign(v.z):0).normalize()
        v.set(Math.sign(v.x),Math.sign(v.y),Math.sign(v.z)).multiply(extent).addScaledVector(norm,r)
        p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,norm.x,norm.y,norm.z)
      }
      return mesh
    })
    m.geo(g,[x,y,z],[1,1,1],col,e,angle)
  }
  // The wheel wells are cut into both sides of the sill. There is no
  // opaque sheet hiding the inner half of the tyres as they steer.
  const profile=[
    [.216, .044,1.905,5.046,.179],[.39,.061,2.11,5.21,.225],
    [.795,.01,2.28,5.45,.279],[1.166,.021,2.23,5.31,.244]]
  function scallop(y){
    const hi=profile.findIndex(p=>p[0]>=y)
    const u=profile[hi],l=profile[Math.max(0,hi-1)],s=(y-l[0])/Math.max(.00001,u[0]-l[0])
    const [,z,w,d,k]=u.map((q,i)=>l[i]+(q-l[i])*s)
    const x=w*.5,n=z-.5*d,a=z+.5*d
    const cut=Math.sqrt(Math.max(.00000001,.559**2-Math.max(0,y-radius)**2))
    const side=[[x,y,n+k]]
    for(const p of axles)side.push([x,y,p-cut],[.651,y,p-cut],[.651,y,p+cut],[x,y,p+cut])
    side.push([x,y,a-k])
    return [[-x+k,y,n],[x-k,y,n],...side,[x-k,y,a],[-x+k,y,a],
      ...side.reverse().map(([X,Y,Z])=>[-X,Y,Z])]
  }
  const rows=[.216,.39,.795,1.166]
  for(let j=0;j<=13;j++)rows.push(radius+.559*sn(j*pi/26))
  rows.sort((a,b)=>a-b)
  let lower=scallop(rows[0])
  for(let it=1;it<rows.length;it++){
    const y=rows[it],upper=scallop(y)
    for(let j=0;j<lower.length;j++){
      const n=(j+1)%lower.length
      const inset=Math.abs(lower[n][0])<.66||Math.abs(lower[j][0])<.66
      // Above the arches, the two return seams meet along one edge.
      if(rows[it-1]>=radius+.559-.000001&&inset)continue
      const col=inset?black:y<=.39?charcoal:y<=.795?navy:snow
      b.poly(lower[j],upper[j],upper[n],lower[n],col,inset||y<=.39?rubber:shell)
    }
    lower=upper
  }
  // The underside follows the same outline right up into the arches.
  const base=scallop(rows[0]),v0=base[0][2],v1=base[12][2]
  b.box(0,.243,.044,1.304,.054,v1-v0,black,rubber)
  for(const d of sides){
    for(let i of [2,6,10]){
      const x=base[i][0],z=base[i][2],last=base[i+1][2]
      b.box(d*(x+.651)/2,.243,(z+last)*.5,x-.651,.054,last-z,black,rubber)
    }
    for(const i of [1,11])b.poly([d*.65,.216,base[i][2]],[d*base[i][0],.216,base[i][2]],
      [d*base[i+1][0],.216,base[i+1][2]],[d*.65,.216,base[i+1][2]],black,rubber,d<0)
  }
  for(let z of axles)b.rod([-.978,.467,z],[.978,.467,z],.109,black,powder,.109,12)

  // The driving well descends below the belt line: the steering wheel and
  // bottom of the navigation screen fit into the void above the footboard.
  function waist(y,z,w,l,k){
    const x=w/2,n=z-l/2,a=z+l/2
    return [[-x+k,y,n],[x-k,y,n],[x,y,n+k],[x,y,a-k],[x-k,y,a],[-x+k,y,a],[-x,y,a-k],[-x,y,n+k]]
  }
  let foot=waist(1.166,.021,2.23,5.31,.244)
  for(const [shape,col] of [[waist(1.272,.121,2.19,5.09,.22),orange],[waist(1.335,.128,2.135,5.011,.196),snow]]){
    for(let i=0;i<8;i++)b.poly(foot[i],shape[i],shape[(i+1)%8],foot[(i+1)%8],col,shell)
    foot=shape
  }
  for(const i of [0,4])b.poly(foot[i],foot[(i+7)%8],foot[i+2],foot[i+1],snow,shell)
  b.box(0,1.305,1.127,2.13,.06,2.622,snow,shell)
  for(const d of sides){
    b.box(1.024*d,1.312,-1.18,.087,.046,2.006,snow,shell)
    cab.box(.953*d,1.092,-1.059,.095,.494,1.828,charcoal,vinyl)
    cab.box(.798*d,.912,-1.584,.311,.261,.728,seal,rubber)
  }
  cab.box(0,.781,-1.078,1.846,.129,1.759,black,rubber)
  cab.box(0,1.072,-.226,1.992,.537,.161,plush,vinyl)
  cab.box(0,1.279,-1.95,1.938,.112,.487,charcoal,vinyl)
  cab.box(0,1.084,-1.777,1.938,.522,.222,charcoal,vinyl)
  cab.box(0,1.236,-1.717,1.639,.188,.251,charcoal,vinyl)
  b.loft([0,1.323,1.216,2.135,2.822,.147],[0,2.332,1.197,2.036,2.754,.145],snow)
  b.slab(0,2.319,.431,2.096,.123,4.324,.205,pearl)
  b.slab(0,2.441,.418,2.04,.094,4.249,.194,snow)
  b.slab(0,2.53,.956,1.75,.095,2.646,.165,navy)
  // A drain channel surrounds the ribbed ventilation housing. The louvres
  // are set in a dark recess, independent of the roof and their frame.
  mould(b,0,2.737,.718,1.385,.224,1.491,.067,snow,shell)
  b.slab(0,2.839,.694,1.133,.017,1.138,.061,seal,rubber)
  for(let j=0;j<9;j++){
    const z=.206+j*.122
    b.box(0,2.866,z,1.067,.024,.077,alloy,metal,[-.19,0,0])
    b.box(0,2.874,z-.033,1.069,.009,.012,chromium,metal)
  }
  // Case, clasp handles, light bar and roof rail fixings.
  mould(b,0,2.785,1.88,.971,.32,.589,.041,orange,shell)
  mould(b,0,2.942,1.88,.993,.05,.607,.021,snow,shell)
  b.slab(0,2.921,1.88,.987,.014,.603,.018,charcoal)
  b.slab(0,2.538,-.946,1.728,.105,.443,.09,navy)
  b.slab(0,2.643,-.946,1.664,.148,.398,.089,ice,.88)
  b.slab(0,2.786,-.946,1.651,.026,.415,.074,pearl)
  b.slab(0,2.787,-.946,.482,.036,.312,.044,chromium,metal)
  // A broad rubber scuff strip, folding step and two locking rear doors.
  mould(b,0,.515,2.636,2.057,.296,.241,.084,charcoal,rubber)
  mould(b,0,.682,2.65,1.959,.064,.191,.025,alloy,metal)
  b.slab(0,.698,2.646,1.201,.021,.193,.04,black)
  for(let j=-9;j<=9;j++)b.box(.059*j,.721,2.677,.028,.011,.118,steel,metal)
  mould(b,0,.347,2.588,1.994,.112,.232,.047,black,rubber)
  b.box(0,.344,2.689,1.412,.041,.028,charcoal,powder)
  b.box(0,.916,2.712,.917,.258,.059,black,rubber)
  b.box(0,.919,2.741,.878,.239,.008,alloy,metal)
  b.box(0,1.88,2.596,1.987,1.353,.117,black,rubber)
  for(const d of sides){
    b.slab(.276*d,2.654,2.173,.108,.267,.054,.016,navy)
    b.box(.276*d,2.824,2.207,.133,.096,.044,pearl,metal)
    b.box(.387*d,2.968,1.916,.071,.013,.454,ink,powder)
    b.box(.345*d,2.799,2.182,.058,.066,.014,orangeRed)
    b.rod([.276*d,2.824,2.22],[.276*d,2.824,2.241],.017,charcoal,powder,.014,6)
    mould(b,.5*d,2.446,2.669,.956,.184,.089,.025,ink,powder)
    b.box(.351*d,2.431,2.716,.476,.047,.023,ice,.69)
    for(let k=0;k<12;k++)b.box(d*(.128+.04*k),2.438,2.729,.016,.031,.006,0xd3ffff,.68)
    // The door returns overlap the seal. Hardware projects towards the
    // camera in the same order as its supports, with no hovering signs.
    mould(b,.502*d,1.853,2.622,.969,1.283,.085,.026,snow,shell)
    mould(b,.504*d,2.006,2.663,.868,.536,.023,.009,seal,rubber)
    b.box(.504*d,2.006,2.672,.829,.491,.013,0x164569,2)
    b.box(.502*d,1.361,2.665,.951,.177,.011,orange)
    b.box(.502*d,1.227,2.661,.948,.095,.032,orangeRed,shell)
    b.box(.502*d,1.467,2.667,.949,.018,.014,pearl)
    // Recessed paddle latch and vertical hinges, brushed collars and hex heads.
    mould(b,.213*d,1.571,2.671,.201,.082,.028,.013,black,rubber)
    b.box(.209*d,1.578,2.691,.158,.041,.021,alloy,metal)
    b.rod([.136*d,1.571,2.689],[.136*d,1.571,2.706],.012,ink,powder)
    for(const y of [1.484,2.18]){
      b.box(.968*d,y,2.64,.099,.208,.083,steel,powder)
      b.rod([.994*d,y-.124,2.673],[.994*d,y+.124,2.673],.023,alloy,metal,.023,10)
      for(const j of sides){
        b.rod([.994*d,y+.037*j,2.673],[.994*d,y+.065*j,2.673],.025,black,rubber)
        b.rod([.947*d,y+.066*j,2.679],[.947*d,y+.066*j,2.691],.012,chromium,metal,.011,6)
      }
    }
    b.box(.017*d,1.79,2.669,.01,1.133,.018,steel,metal)
    for(const k of sides){
      b.rod([.451*d,.917+k*.088,2.739],[.451*d,.917+k*.088,2.751],.013,alloy,metal,.012,6)
      b.box(d*.954,2.249+k*.177,2.673,.018,.017,.024,ink,rubber)
    }
    b.box(.675*d,1.505,2.67,.321,.016,.009,steel,metal)
    b.box(.69*d,.414,2.741,.188,.026,.009,navy,powder)
    b.box(.695*d,.69,2.739,.33,.037,.044,red,.81)
    const flash=new T.Mesh(new T.BoxGeometry(.331,.075,.024),new T.MeshBasicMaterial())
    flash.position.set(.779*d,2.446,2.724);vehicle.add(flash)
    tail.push({lamp:flash.material,base:new T.Color(d<0?blue:amber),d})
    b.box(.423*d,.762,2.741,.741,.026,.024,ice,.56)
    mould(b,.97*d,.995,2.619,.188,.467,.104,.047,seal,rubber)
    for(let j=0;j<3;j++){
      const y=.87+.134*j,lit=j===1?amber:red
      mould(b,.976*d,y,2.675,.154,.115,.036,.015,j===1?0xc47816:0xb3161b)
      for(let k=0;k<5;k++)b.box(d*(.922+.027*k),y,2.696,.014,.082,.009,lit,.89)
      b.box(d*(.574+.118*j),.519,2.751,.058,.152,.012,warm,.4,[0,0,d*.54])
    }
    // Upper pulsing lights are housed in a rounded lens with a silver bezel.
    mould(b,.504*d,2.717,-.946,.583,.154,.419,.038,d<0?blue:amber,1.22)
    for(let j=0;j<7;j++)b.box((.272+j*.076)*d,2.721,-1.156,.041,.089,.019,d<0?0x68d1ff:0xffd36b,.79)
    b.rod([d*.805,2.715,-.392],[d*.805,2.715,2.18],.032,amber,powder,.032,14)
    for(const z of [-.39,.86,2.18]){
      b.slab(d*.805,2.536,z,.142,.079,.16,.036,ink)
      b.rod([d*.805,2.542,z],[d*.805,2.716,z],.04,black,rubber)
      b.rod([d*.805,2.715,z-.041],[d*.805,2.715,z+.041],.042,alloy,metal)
    }
  }
  const trace=[[-.844,2.01],[-.635,2.01],[-.581,2.088],[-.511,1.913],[-.447,2.145],[-.374,2.01],[-.175,2.01]]
  for(let j=1;j<trace.length;j++){
    const from=trace[j-1],to=trace[j]
    b.rod([...from,2.685],[...to,2.685],.011,ice,.96,.011,7)
  }
  sign(vehicle,'MED    /    08','',[.51,2.012,2.685],.701,.224,0,{bg:'#163b58'})
  sign(vehicle,'海 岬  /  08','',[0,.92,2.748],.847,.214,0)
  b.rod([.81,2.579,1.824],[.83,3.144,1.976],.022,navy,0,.012)
  b.cylinder(.81,2.608,1.833,.047,.032,.087,black,rubber,13)

  // Recessed intake, rubber bumper, louvers, lamp nests and indicator lenses.
  mould(b,0,.519,-2.579,2.064,.267,.226,.091,black,rubber)
  b.slab(0,.596,-2.605,1.495,.404,.253,.093,seal,rubber)
  for(let j=0;j<6;j++)b.box(0,.629+.059*j,-2.728,1.391,.017,.015,j===5?chromium:grey,metal)
  b.box(0,.893,-2.734,1.358,.028,.012,ice,.89)
  b.box(0,.716,-2.733,.744,.194,.013,alloy,metal)
  sign(vehicle,'海 岬    08','', [0,.716,-2.741],.694,.174,pi)
  mould(b,0,.362,-2.537,1.993,.105,.26,.042,seal,rubber)
  mould(b,0,.422,-2.654,1.849,.051,.127,.021,charcoal,powder)
  b.box(0,.386,-2.682,1.014,.046,.014,alloy,metal)
  for(let j=-5;j<=5;j++)b.box(.088*j,.387,-2.69,.067,.027,.005,black,rubber)
  b.slab(0,1.304,-2.109,1.624,.046,.371,.076,snow)
  b.slab(0,1.346,-2.098,1.612,.009,.271,.056,black)
  b.box(0,1.348,-2.082,1.586,.031,.127,grey,metal)
  for(let i=-19;i<=19;i++)b.box(i*.039,1.364,-2.079,.019,.006,.095,ink,rubber)
  for(const d of sides){
    b.box(.779*d,.473,-2.666,.301,.082,.095,steel,metal)
    b.box(.779*d,.47,-2.718,.25,.042,.02,0xffd8b5,.42)
    const head=(x,y,z=0)=>[d*x,y,-2.689+.127*(y-.975)+Math.max(0,x-.856)*.97-z]
    // The trim, lenses and inset have concentric returns at the bend
    // instead of overlapping boxes on the corner of the light assembly.
    function lightWell(start,end,low,high,depth,col,coat,walls=false){
      for(const [left,right] of [[start,.856],[.856,end]]){
        b.poly(head(left,low,depth),head(left,high,depth),head(right,high,depth),head(right,low,depth),col,coat,d<0)
        if(walls){
          for(const y of [high,low])b.poly(head(left,y,depth),head(left,y,-.062),head(right,y,-.062),head(right,y,depth),charcoal,powder,(y===low)===(d>0))
          const x=left===start?left:right
          b.poly(head(x,low,depth),head(x,high,depth),head(x,high,-.062),head(x,low,-.062),charcoal,powder,(x===start)===(d>0))
        }
      }
    }
    lightWell(.626,1.078,.868,1.106,.012,alloy,metal,true)
    lightWell(.635,1.067,.878,1.095,.015,seal,rubber)
    b.rod(head(.648,1.067,.021),head(.856,1.067,.021),.009,chromium,metal)
    b.rod(head(.856,1.067,.021),head(1.052,1.067,.021),.009,0xe0fbff,.84)
    for(const x of [.724,.876,.969]){
      const side=x>.8,tilt=side?-d*.768:0
      b.ellipse(...head(x,.975,.019),side?.059:.068,.066,.021,alloy,metal,tilt,22)
      b.ellipse(...head(x,.975,.028),side?.053:.06,.058,.015,ink,powder,tilt,22)
      b.ellipse(...head(x,.975,.038),.042,.043,.011,warm,1,tilt,22)
    }
    b.rod(head(1.03,.915,.029),head(1.042,1.034,.029),.018,amber,.84)
    // Window posts are structural, with a thin shadow gap between painted
    // steel, grey pillar trim, and the sealing bead touching the laminate.
    // Blended corner castings close the A-post into the bonnet and gutter.
    b.rod([1.007*d,1.339,-2.267],[.945*d,2.37,-1.599],.066,snow,shell,.062,16)
    mould(b,.967*d,1.326,-2.228,.198,.116,.239,.05,snow,shell,d*.043)
    mould(b,.924*d,2.358,-1.601,.179,.136,.182,.05,pearl,shell)
    b.rod([1.032*d,1.357,-2.177],[.97*d,2.322,-1.551],.028,alloy,metal,.024,10)
    b.rod([.984*d,1.314,-2.291],[.913*d,2.346,-1.607],.074,black,rubber,.068,14)
    b.rod([.953*d,1.326,-2.24],[.894*d,2.328,-1.567],.052,plush,liner,.045,12)
    b.rod([1.042*d,1.318,-.232],[.98*d,2.319,-.219],.078,navy,shell,.067,14)
    b.rod([1.034*d,1.346,-.682],[.977*d,2.324,-.631],.021,black,rubber,.019,10)
    b.rod([1.015*d,1.371,-2.264],[1.057*d,1.371,-.231],.028,seal,rubber,.029,9)
    b.rod([.942*d,2.271,-1.645],[.987*d,2.271,-.224],.038,seal,rubber,.036,9)
    b.box(1.076*d,1.326,-1.138,.052,.071,1.937,navy)
    b.box(1.087*d,1.347,-1.149,.044,.019,1.933,alloy,metal)
    // Flush door lettering and a separate shadow line down each jamb.
    b.box(d*1.04,1.837,.724,.081,.593,1.534,ink,powder)
    sign(vehicle,'应 急 支 援','COAST    /    MEDICAL',[d*1.083,1.837,.724],1.492,.56,d*pi/2,{bg:'#124566'})
    b.box(d*1.036,1.79,1.963,.026,.818,.64,pearl,shell,[0,0,d*.0489])
    for(let j=0;j<3;j++)b.box(d*1.051,1.79,1.78+.187*j,.006,.705,.095,orange,0,[.21,0,.0489*d])
    b.box(d*1.07,1.827,-.18,.037,1.037,.024,seal,rubber,[0,0,d*.0468])
    const jamb=(a,z)=>[d*a[0],a[1],z]
    const seam=[[1.056,.391],[1.141,.795],[1.116,1.166],[1.096,1.272],[1.069,1.335]]
    for(let i=1;i<seam.length;i++){
      b.rod(jamb(seam[i-1],-.181),jamb(seam[i],-.181),.0072,seal,rubber)
      b.rod(jamb(seam[i-1],-.093),jamb(seam[i],-.093),.0042,charcoal,rubber)
    }
    for(let z of [-1.793,-1.66]){
      b.rod(jamb(seam[2],z),jamb(seam[3],z),.0051,charcoal,rubber)
      b.rod(jamb(seam[3],z),jamb(seam[4],z),.0051,charcoal,rubber)
    }
    mould(b,1.116*d,1.088,-.418,.059,.089,.299,.026,seal,rubber)
    mould(b,1.142*d,1.098,-.412,.032,.041,.23,.014,alloy,metal)
    b.box(d*1.101,.466,-.128,.142,.138,1.962,black,rubber)
    mould(b,d*1.131,.588,-.106,.036,.076,2.02,.017,navy,shell)
    b.box(d*1.155,.481,-.128,.097,.062,1.981,steel,metal)
    b.box(d*1.201,.484,-.128,.012,.027,1.947,ice,.45)
    b.box(d*1.142,.811,-.09,.021,.042,2.036,orange)
    mould(b,d*1.106,1.029,.479,.048,.123,.422,.022,seal,rubber)
    for(let j=-2;j<=2;j++)b.box(d*1.134,1.029,.479+j*.078,.013,.077,.021,steel,metal,[.221,0,0])
    for(let j=0;j<5;j++)b.box(d*1.147,.74,.327+j*.126,.025,.039,.074,0x96f8ee,.63)
    for(const z of axles){
      // Flares remain still while the tyre, rim and spokes rotate together.
      b.arc(1.133*d,radius,z,.556,.052,charcoal,rubber,[0,pi/2,0],pi,28,7)
      b.arc(1.174*d,radius,z,.561,.017,alloy,metal,[0,pi/2,0],pi,28,5)
      for(const q of sides)b.rod([1.078*d,.314,z+q*.558],[1.134*d,radius,z+q*.555],.043,charcoal,rubber,.052)
      b.box(d*.999,.294,z+.566,.396,.392,.043,black,rubber)
      b.box(d*.999,.129,z+.585,.341,.034,.012,grey)
    }
  }
  b.rod([-.937,1.382,paneZ(1.382)],[.937,1.382,paneZ(1.382)],.024,black,rubber,.024,16)
  b.rod([-.93,2.291,paneZ(2.291)],[.93,2.291,paneZ(2.291)],.027,seal,rubber,.027,12)

  // Shared tyre/rim profile. Each wheel has its own steering axis, spin
  // and suspension travel, including a level change at either roundabout.
  const machine=new T.Group(),rotor=batch(machine,'支援车轮 · 胎侧和轮毂')
  const tireProfile=[
    [.273,-.171],[.361,-.171],[.42,-.154],[.457,-.134],
    [.467,-.099],[.467,-.067],[.455,-.062],[.455,-.051],[.467,-.047],
    [.467,.034],[.455,.038],[.455,.05],[.467,.055],[.467,.116],[.453,.143],
    [.425,.165],[.385,.18],[.348,.186],[.327,.181],[.313,.173],[.304,.161],
    [.273,.149],[.273,-.171]].map(q=>new T.Vector2(...q))
  const tire=new T.LatheGeometry(tireProfile,64)
  rotor.geo(tire,[0,0,0],[1,1,1],0x21242a,compound,[0,0,-pi*.5])
  const axle=(x,y,r,col,e=0,n=36)=>rotor.rod([x,0,0],[y,0,0],r,col,e,r,n)
  axle(-.17,.12,.304,seal,powder)
  axle(.12,.144,.287,alloy,metal)
  axle(.144,.15,.268,dark,powder)
  axle(.15,.206,.129,alloy,metal)
  axle(.206,.213,.079,0x155698,powder)
  axle(.213,.218,.047,ice,.34,24)
  const rim=(x,r,tint,e,thick)=>rotor.arc(x,0,0,r,thick,tint,e,[0,pi/2,0],tau,48,5)
  rim(.154,.3,chromium,metal,.016);rim(.151,.275,alloy,metal,.008)
  rim(.177,.343,charcoal,rubber,.012)
  rim(.191,.146,seal,rubber,.009)
  for(let j=0;j<10;j++){
    const a=j*tau/10
    const p=(u,r,o=0)=>[u,r*cs(a+o),r*sn(a+o)]
    rotor.rod(p(.179,.11),p(.148,.288,.149),.03,steel,metal,.015,7)
    rotor.rod(p(.203,.1),p(.221,.1),.012,black,powder,.011,6)
    rotor.rod(p(.221,.1),p(.226,.1),.009,chromium,metal,.009,6)
    const q=p(.18,.378,.12)
    rotor.box(...q,.009,.028,.058,0x30343a,rubber,[a+.12,0,0])
  }
  const assembly=rotor.finish()
  for(let d of sides)for(let z of axles){
    const socket=group(vehicle,'海岬 · '+(z<0?'前桥':'后桥')+(d>0?' R':' L'),d*across,radius,z)
    const tire=assembly.clone()
    socket.add(tire)
    rollers.push({socket,tire,d,z,x:d*across})
  }
  function rideOn(course,meters){
    const p=course.local(meters)
    const curve=(course.local(meters+1.09).h-course.local(meters-1.09).h)/2.18
    for(const {socket,tire,d,x,z} of rollers){
      const X=p.x-z*p.dx-x*p.dz,Z=p.z-z*p.dz+x*p.dx
      const approach=1-T.MathUtils.smoothstep(Math.hypot(X+93,Z),11.198,11.284)
      const departure=1-T.MathUtils.smoothstep(Math.hypot(X-58,Z),8.842,8.92)
      socket.position.y=radius+approach*.014+departure*.019
      const yaw=Math.atan2(curve*z,1-curve*x)
      socket.rotation.y=yaw+(d<0?pi:0)
      tire.rotation.x=-(meters-p.h*x)*d/radius
    }
    const straight=1-T.MathUtils.smoothstep(meters,course.front-7,course.front+8)
    roadInfo.value.set(cs(vehicle.rotation.y),sn(vehicle.rotation.y),meters,straight)
    // Use the same route as the van for the lane in both rear-view mirrors.
    // Sampling a local strip avoids a second full-city camera render.
    tailJunctions.set(meters-course.front-8.25,meters-course.rear+6.44,meters-course.length)
    if(straight<1)for(let i=0;i<rearSteps.length;i++){
      const q=course.local(meters-rearSteps[i])
      const x=q.x-p.x,z=q.z-p.z
      tailPath[i].set(z*p.dx-x*p.dz,-x*p.dx-z*p.dz)
    }
  }

  // Two optical surfaces per mirror. The lower convex spot mirror looks
  // down at the near lane edge; the upper one preserves the horizon.
  const glassMesh=new T.BufferGeometry(),pts=[],coords=[],kinds=[],indices=[]
  function pane(kind,w,h,at){
    const start=pts.length/3
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
      const u=i/w,v=j/h
      pts.push(...at(u,v));coords.push(u,v);kinds.push(kind)
      if(!i||!j)continue
      const k=start+j*(w+1)+i
      indices.push(k-w-2,k-w-1,k,k,k-1,k-w-2)
    }
  }
  for(const d of sides){
    const a=d<0?.211:-.361,c=cs(a),s=sn(a)
    const f=(x,y,z)=>[d*(d<0?1.22216588:1.222148)+c*x+s*z,1.682+y,-1.759+c*z-s*x]
    const cover=(x,y,z,w,h,l,r,col,e=powder)=>mould(b,...f(x,y,z),w,h,l,r,col,e,a)
    b.slab(d*1.04,1.337,-1.814,.167,.083,.255,.041,seal,rubber)
    b.rod([d*1.071,1.41,-1.815],f(-d*.036,-.131,-.019),.026,charcoal,rubber,.019,13)
    b.rod([d*1.064,1.398,-1.903],f(-d*.07,-.1,-.015),.013,alloy,metal,.011,12)
    b.rod(f(-d*.031,-.17,-.018),f(-d*.031,-.132,-.018),.043,black,powder,.039,14)
    cover(0,0,0,.249,.302,.119,.049,0x173858,shell)
    cover(0,.137,.059,.181,.011,.017,.005,ink,powder)
    cover(-d*.027,.137,.064,.097,.003,.008,.001,alloy,metal)
    cover(0,.047,-.026,.244,.164,.084,.032,snow,shell)
    cover(0,.001,.043,.243,.294,.033,.015,black,rubber)
    cover(0,-.011,-.061,.216,.018,.024,.008,amber,.66)
    cover(0,-.055,.061,.222,.009,.014,.004,alloy,metal)
    cover(0,-.127,.059,.204,.011,.012,.004,ink,rubber)
    for(let part=0;part<2;part++)pane(2+part,12,8,(u,v)=>{
      const x=u*2-1,y=v*2-1
      const inset=Math.max(0,Math.abs(y)-.71)
      return f(x*(.108-inset*inset*.13),part?-.09+.029*y:.037+.088*y,
        .075-x*x*(part?.006:.0049)-y*y*(part?.0019:.0028)+(part?.0035*y:-.0029*y))
    })
  }
  pane(0,6,2,(u,v)=>[(2*u-1)*(1.002-.058*v),1.309+1.033*v,-2.294+.677*v])
  for(const d of sides)pane(1,5,2,(u,v)=>{
    const x=(1.002-.058*v)*(1-u)+(1.043-.064*v)*u
    return [d*x,(1.309+1.033*v)*(1-u)+(1.304+1.036*v)*u,(-2.294+.677*v)*(1-u)+(-.223-.001*v)*u]
  })
  glassMesh.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  glassMesh.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  glassMesh.setAttribute('medPane',new T.Float32BufferAttribute(kinds,1))
  glassMesh.setIndex(indices);glassMesh.computeVertexNormals()
  const glass=new T.MeshBasicMaterial({color:0x74c5ef,opacity:.085,transparent:true,depthWrite:false,side:T.DoubleSide})
  glass.forceSinglePass=true
  const glazing=new T.Mesh(glassMesh,glass)
  glazing.name='海岬 · 夹层风挡与双曲后视镜';glazing.renderOrder=4
  vehicle.add(glazing)
  for(const d of sides){
    const root=group(vehicle,'雨刷轴',d*.845,hinge,paneZ(hinge))
    root.rotation.x=rake
    const blade=group(root,'刮臂',0,0,-.031),part=batch(blade,'应急车体 · 胶条')
    const p=(u,l=0,z=0)=>[-d*u,l,z]
    part.rod(p(0,0,.044),p(0,0,-.018),.028,black,powder,.021,14)
    part.rod(p(0,0,-.02),p(.282,.035,-.012),.012,seal,rubber,.009,9)
    part.rod(p(.282,.035,-.012),p(.446,.012,-.013),.009,grey,metal)
    part.rod(p(.446,.012,-.013),p(.444,0,.025),.021,black,powder)
    part.box(...p(.467,0,.027),.612,.013,.008,black,rubber)
    part.box(...p(.468,0,.019),.589,.016,.009,charcoal,powder)
    for(const u of [.267,.631])part.rod(p(.444,0,.001),p(u,0,.018),.006,seal,rubber)
    pivots.push({d,blade,mesh:part.finish()})
  }

  // Padded A-pillar trims, seals, folded visors and headlining. Small
  // bright metal fasteners are recessed so they do not shimmer at rest.
  mould(cab,0,2.334,-.899,2.012,.074,1.559,.026,0x9a9890,liner)
  mould(cab,0,2.258,-1.552,1.904,.128,.168,.039,charcoal,vinyl)
  mould(cab,0,2.232,-1.497,1.863,.04,.061,.016,steel,metal)
  mould(cab,0,2.217,-1.485,1.787,.016,.061,.007,0xb9f9f1,.29)
  for(const d of sides){
    const X=d*.547
    mould(cab,X,2.265,-1.299,.636,.038,.281,.015,0x54616a,liner)
    cab.box(X,2.243,-1.293,.271,.004,.117,0x36424b,rubber)
    cab.rod([X-.296,2.265,-1.43],[X+.296,2.265,-1.43],.024,seal,rubber,.024,13)
    for(let j of sides)cab.rod([X+.285*j,2.237,-1.43],[X+.285*j,2.306,-1.43],.026,alloy,metal)
    for(let z of [-1.2,-.691])cab.rod([d*.955,2.293,z],[d*.871,2.214,z],.02,0xaaa896,liner)
    cab.rod([d*.871,2.214,-1.205],[d*.871,2.214,-.686],.019,0xbaa887,liner,.019,15)
    mould(cab,d*.991,1.363,-1.138,.1,.071,1.802,.03,seal,rubber)
    mould(cab,d*.958,1.388,-1.214,.137,.103,1.451,.035,plush,vinyl)
    cab.box(d*.893,1.41,-1.177,.013,.015,1.182,alloy,metal)
    cab.box(d*.884,1.408,-1.177,.008,.006,1.129,0x8ee3e1,.53)
    mould(cab,d*.858,1.381,-.911,.094,.064,.561,.023,seal,rubber)
    for(let j=0;j<3;j++){
      cab.box(d*.864,1.414,-1.032+.072*j,.051,.008,.058,plush,vinyl)
      cab.box(d*.864,1.419,-1.022+.072*j,.027,.002,.006,ice,.22)
    }
    // Seat backs stay behind the observer when turning or entering a bend.
    const seat=d<0?-.36:.48
    mould(cab,seat,1.045,-.574,.361,.4,.504,.049,seal,rubber)
    mould(cab,seat,1.246,-.571,.546,.095,.659,.044,charcoal,vinyl)
    mould(cab,seat,1.32,-.568,.553,.095,.639,.045,0x195060,fabric)
    mould(cab,seat,1.654,-.252,.566,.617,.108,.052,charcoal,vinyl)
    mould(cab,seat,1.66,-.298,.452,.558,.067,.031,0x315b62,fabric)
    for(let side of sides)cab.rod([seat+side*.108,1.87,-.249],[seat+side*.108,2.025,-.249],.012,alloy,metal)
    mould(cab,seat,2.045,-.257,.343,.206,.107,.052,plush,vinyl)
    mould(cab,seat,2.047,-.296,.293,.155,.047,.022,0x315b62,fabric)
  }
  // Textured moulded dash, demister slots and independent vent vanes.
  mould(cab,0,1.353,-1.93,2.036,.138,.675,.064,charcoal,vinyl)
  mould(cab,0,1.416,-1.918,2.018,.071,.654,.032,0x374149,vinyl)
  cab.box(-.451,1.365,-1.587,.973,.021,.022,alloy,metal)
  cab.box(-.452,1.356,-1.574,.965,.009,.008,ice,.28)
  for(const d of sides){
    mould(cab,d*.433,1.454,-2.084,.679,.013,.079,.006,seal,rubber)
    for(let j=0;j<16;j++)cab.box(d*(.127+.041*j),1.46,-2.083,.006,.004,.069,grey,powder)
    mould(cab,d*.881,1.467,-1.699,.167,.168,.314,.041,ink,powder)
    mould(cab,d*.881,1.467,-1.545,.148,.137,.018,.007,alloy,metal)
    cab.box(d*.881,1.467,-1.533,.136,.121,.012,black,rubber)
    for(let j=0;j<5;j++)cab.box(d*.881,1.423+.022*j,-1.521,.124,.007,.011,0x45535b,metal,[.43,0,0])
    cab.box(d*.881,1.477,-1.511,.046,.012,.013,alloy,metal)
  }
  // Rounded cowl and deep matte lip protect the speed scale from reflections.
  const dialX=-.391,dialY=1.477,dialZ=-1.497
  // Thin piping and double seams follow the instrument hood. The top
  // includes a recessed defroster channel with separate divider fins.
  cab.rod([dialX-.335,1.59,-1.488],[dialX+.335,1.59,-1.488],.0031,0x738686,fabric,.0031,8)
  mould(cab,dialX,1.625,-1.751,.541,.009,.039,.004,seal,rubber)
  for(let j=-11;j<=11;j++)cab.box(dialX+j*.022,1.63,-1.751,.005,.002,.031,0x434d54,vinyl)
  for(let d of sides){
    const x=dialX+.299*d
    cab.rod([x,1.626,-1.75],[x,1.626,-1.53],.0023,0x738184,fabric)
    cab.rod([x-d*.013,1.626,-1.75],[x-d*.013,1.626,-1.53],.0023,seal,vinyl)
  }
  mould(cab,dialX,1.455,-1.739,.777,.232,.377,.047,plush,vinyl)
  mould(cab,dialX,1.502,-1.717,.759,.233,.373,.056,black,rubber)
  mould(cab,dialX,1.589,-1.66,.769,.053,.342,.024,charcoal,vinyl)
  mould(cab,dialX,1.607,-1.657,.724,.038,.303,.018,0x37434a,vinyl)
  mould(cab,dialX,1.472,-1.526,.688,.128,.038,.018,0x5c6772,metal)
  mould(cab,dialX,1.477,-1.517,.678,.129,.033,.015,0x090e17,rubber)
  for(const d of sides){
    mould(cab,dialX+d*.355,1.482,-1.556,.051,.172,.102,.023,black,rubber)
    cab.rod([dialX+d*.346,1.46,-1.517],[dialX+d*.346,1.46,-1.491],.012,alloy,metal,.014,12)
    cab.rod([dialX+d*.346,1.46,-1.491],[dialX+d*.346,1.46,-1.487],.008,ink,rubber,.008,12)
  }
  const panel=document.createElement('canvas');panel.width=608;panel.height=272
  const ctx=panel.getContext('2d'),texture=new T.CanvasTexture(panel)
  texture.colorSpace=T.SRGBColorSpace
  const screen=new T.Mesh(new T.PlaneGeometry(.746,.329),new T.MeshBasicMaterial({map:texture}))
  screen.position.set(.41,1.437,-1.512)
  screen.rotation.y=-.16;vehicle.add(screen)
  mould(cab,.42,1.441,-1.579,.799,.387,.108,.04,ink,powder,-.16)
  mould(cab,.413,1.437,-1.532,.791,.371,.031,.014,alloy,metal,-.16)
  mould(cab,.412,1.437,-1.524,.78,.363,.018,.008,black,rubber,-.16)
  cab.box(.404,1.265,-1.513,.139,.009,.008,ice,.18,-.16)
  // A recessed track lets the turn prompt slide above the driver's sight
  // line in portrait framing, where a centre-mounted unit would be cropped.
  mould(cab,0,2.209,-1.462,.884,.039,.054,.014,seal,rubber)
  cab.box(0,2.191,-1.456,.846,.009,.017,alloy,metal)
  mould(guide,0,2.209,-1.428,.145,.057,.091,.017,charcoal,vinyl)
  guide.rod([0,2.214,-1.417],[0,2.186,-1.386],.022,alloy,metal,.021,16)
  mould(guide,0,2.151,-1.376,.45,.151,.088,.032,black,rubber)
  mould(guide,0,2.155,-1.34,.425,.12,.028,.014,alloy,metal)
  mould(guide,0,2.15,-1.331,.417,.107,.018,.008,charcoal,rubber)
  guide.box(0,2.092,-1.346,.117,.009,.015,ice,.24)
  for(const d of sides){
    guide.rod([d*.212,2.145,-1.381],[d*.232,2.145,-1.381],.023,seal,rubber,.022,18)
    guide.rod([d*.231,2.145,-1.381],[d*.235,2.145,-1.381],.012,steel,metal,.011,10)
  }
  // Steering column with a bellows boot, two stalks and a stitched rim.
  const wheelAt=(x,y,z)=>[x-.36,1.278+y*cs(-.234)-z*sn(-.234),-1.18+y*sn(-.234)+z*cs(-.234)]
  cab.rod([-.36,1.194,-1.663],wheelAt(0,0,-.045),.06,seal,rubber,.042,23)
  mould(cab,-.36,1.271,-1.406,.212,.173,.258,.051,charcoal,vinyl)
  for(let j=0;j<6;j++)cab.rod([-.36,1.251+j*.003,-1.364+j*.014],[-.36,1.252+j*.003,-1.356+j*.014],.081-j*.003,black,rubber,.078-j*.003,25)
  for(const d of sides){
    const p=(x,y,z)=>[-.36+x*d,y,z]
    cab.rod(p(.069,1.338,-1.372),p(.217,1.371,-1.351),.016,seal,rubber,.012,15)
    const lever=f=>p(.211+.092*f,1.371+.021*f,-1.351+.008*f)
    cab.rod(lever(0),lever(.552),.026,plush,vinyl,.025,21)
    cab.rod(lever(.552),lever(.605),.027,alloy,metal,.027,21)
    cab.rod(lever(.605),lever(.986),.025,charcoal,vinyl,.024,21)
    cab.rod(lever(.986),lever(1.033),.024,seal,rubber,.02,21)
    for(let j=0;j<3;j++){
      const c=.646+.122*j
      cab.rod(lever(c),lever(c+.045),.026,black,rubber,.026,21)
    }
    for(const j of [1,2])cab.box(...p(.218+j*.011,1.393,-1.334),.006,.007,.008,pearl,.166,[.54,0,d*.226])
  }
  hand.arc(0,0,0,.222,.029,0x28313a,vinyl,0,tau,64,12)
  hand.arc(0,0,.024,.207,.00214,stitch,fabric,0,tau,96,5)
  hand.arc(0,0,.02,.203,.00245,seal,rubber,0,tau,96,6)
  hand.arc(0,0,0,.222,.03,0xffac47,shell,[0,0,pi*.5-.059],.118,5,12)
  for(const d of sides){
    hand.arc(0,0,0,.222,.031,seal,rubber,[0,0,pi*.5+d*.08-.009],.018,3,12)
    hand.rod([0,0,0],[.211*d,.024,0],.028,alloy,metal,.019,13)
    hand.rod([0,0,0],[.073*d,-.201,0],.024,charcoal,powder,.019,13)
    mould(hand,.143*d,.013,.01,.116,.06,.039,.018,charcoal,vinyl,[0,0,.088*d])
    for(let j=0;j<2;j++){
      mould(hand,(.124+j*.034)*d,.014,.029,.024,.027,.009,.004,ink,rubber)
      hand.box((.124+j*.034)*d,.014,.035,.013,.003,.002,pearl,.16)
    }
  }
  hand.rod([0,0,-.063],[0,0,.038],.091,charcoal,vinyl,.088,40)
  hand.rod([0,0,-.046],[0,0,-.037],.092,alloy,metal,.092,40)
  hand.rod([0,0,.018],[0,0,.027],.092,seal,rubber,.092,40)
  hand.rod([0,0,.027],[0,0,.034],.092,steel,metal,.089,40)
  hand.rod([0,0,.035],[0,0,.047],.084,plush,vinyl,.081,33)
  hand.rod([0,0,.047],[0,0,.053],.046,steel,metal,.042,25)
  hand.rod([0,0,.053],[0,0,.056],.038,ink,powder,.038,25)
  hand.box(0,0,.058,.04,.011,.004,ice,.33)
  hand.box(0,0,.058,.011,.04,.004,ice,.33)

  // The analogue inset uses the same speed and route progress as the console.
  const dial=document.createElement('canvas');dial.width=1024;dial.height=168
  const dc=dial.getContext('2d'),dialMap=new T.CanvasTexture(dial)
  dialMap.colorSpace=T.SRGBColorSpace;dialMap.anisotropy=4
  const instrumentGlass=new T.Mesh(new T.PlaneGeometry(.651,.107),new T.MeshBasicMaterial({map:dialMap}))
  instrumentGlass.name='海岬 · 时速表'
  instrumentGlass.position.set(dialX,dialY,dialZ);vehicle.add(instrumentGlass)
  screen.name='海岬 · 行车记录面板'
  function dialFace(speed,progress){
    const c=dc
    c.fillStyle='#0c1920';c.fillRect(0,0,1024,168)
    c.fillStyle='#355465';c.fillRect(239,27,3,112);c.fillRect(775,27,3,112)
    c.fillStyle='#8de6dd';c.fillRect(27,20,109,5)
    c.textAlign='left';c.font='bold 39px Arial';c.fillStyle='#e7f9fc';c.fillText('EV',29,76)
    c.font='bold 24px Arial';c.fillStyle='#77d0d5';c.fillText('DRIVE',102,72)
    c.fillStyle='#71eee2';c.fillRect(31,94,158,35)
    c.fillStyle='#163245';c.fillRect(35,98,150,27)
    for(let i=0;i<7;i++){
      c.fillStyle=i===6?'#355465':'#81dbd3';c.fillRect(40+i*20.4,101,17,21)
    }
    c.textAlign='center';c.fillStyle='#c5eeef';c.font='bold 29px Arial'
    const point=(u,r)=>[510+Math.sin(u)*r,346-Math.cos(u)*r]
    for(let j=0;j<=24;j++){
      const a=(j-12)*.06,major=j%4===0
      const [x0,y0]=point(a,317),[x1,y1]=point(a,major?291:305)
      c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1)
      c.lineWidth=major?6:3;c.strokeStyle=j>20?'#ff905c':j*5<=speed?'#95f7ec':'#668eae';c.stroke()
      if(major)c.fillText(String(j*5),...point(a,267))
    }
    const a=(Math.min(120,speed)/5-12)*.06
    c.beginPath();c.moveTo(...point(a,188));c.lineTo(...point(a,249));c.moveTo(...point(a,283));c.lineTo(...point(a,331));c.lineWidth=8;c.strokeStyle='#ff9851';c.stroke()
    c.font='bold 19px Arial';c.fillStyle='#f6fafd';c.fillText('KM/H',510,127)
    c.font='bold 31px Arial';c.fillStyle='#a5c7d5';c.fillText('MED   /   08',897,61)
    c.fillStyle='#334d58';c.fillRect(810,89,170,13)
    c.fillStyle='#89e6dc';c.fillRect(810,89,170*progress,13)
    c.strokeStyle='#82e1d7';c.lineWidth=4;c.beginPath()
    for(const [i,j] of trace)c.lineTo(812+(i+.844)*244,130-(j-2.01)*113)
    c.stroke();dialMap.needsUpdate=true
  }

  // The shell, elastomer, seat cloth and brushed trims have distinct
  // highlights and texture scale. No sky reflection on the instrument cowl.
  const coat=new T.MeshPhongMaterial({vertexColors:true,specular:0x11151a,shininess:32})
  const stock=globalThis.stock||{}
  const setup=sh=>{
    Object.assign(sh.uniforms,{
      medSteel:{value:stock.brushed},medSteelN:{value:stock.brushedN},
      medFabric:{value:stock.wool},medFabricN:{value:stock.woolN},
      medPaint:{value:stock.coat},medPaintN:{value:stock.coatN},
      medWeather:{value:stock.smut},medSweep:glassSweep,medRain:rain,medRoad:roadInfo,
      medJunctions:{value:tailJunctions},medPath:{value:tailPath}})
  }
  coat.customProgramCacheKey=()=>'medical-van-surfaces-1'
  coat.onBeforeCompile=sh=>{
    const skybox=typeof districtSkins!=='undefined'&&districtSkins.get(scene)
    if(!skybox||!stock.smut)return
    setup(sh)
    sh.vertexShader='attribute float inlay;varying float medFinish;varying vec3 vanPoint,vanAxis;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      medFinish=inlay;vanPoint=position;vanAxis=normal;`)
    sh.fragmentShader=`
      varying float medFinish;
      varying vec3 vanPoint,vanAxis;
      uniform float medRain;
      uniform sampler2D medSteel,medSteelN,medFabric,medFabricN,medPaint,medPaintN,medWeather;
      float medGrain(vec2 g){
        vec3 h=fract(g.xyx*vec3(.1196,.1099,.0793));
        h+=dot(h,h.yzx+19.13);
        return fract((h.x+h.y)*h.z);
      }
    `+sh.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 e=normalize(vViewPosition);
      vec3 wn=districtWorld(normal),wv=districtWorld(e);
      vec3 pw=cameraPosition-wv*length(vViewPosition);
      vec3 a=abs(vanAxis);
      vec2 sheet=a.y>max(a.x,a.z)?vanPoint.xz:a.z>a.x?vanPoint.xy:vanPoint.zy;
      float rangeEye=length(vViewPosition);
      float fade=1.-smoothstep(11.,98.,rangeEye);
      float wear=texture2D(medWeather,sheet*vec2(.83,.67)).r-.136;
      float low=1.-smoothstep(.52,1.26,vanPoint.y);
      float nite=uDistrictNight;
      if(medFinish>=1.9){
        vec3 g=reflect(-wv,wn);
        float edge=pow(max(0.,1.-abs(dot(wv,wn))),3.);
        vec3 light=districtReflection(pw,normalize(g+vec3(0.,.043*wear,0.)),1.11);
        outgoingLight=light*(.171+.413*edge)+vec3(.003,.015,.021)*(1.-.74*nite);
      }else if(medFinish>0.){
        float strip=1.;
        if(medFinish>1.01)strip=.68+.32*sin(5.67*uDistrictTime+vanPoint.x*2.);
        outgoingLight=outgoingLight*.28+vColor.rgb*strip*min(1.,medFinish)*(.86+nite*.76);
      }else{
        float rough=.51,gloss=.076,grain=0.;
        float envGain=1.;
        float damp=uDistrictWet;
        vec2 bend=vec2(0.);
        float dirt=1.;
        if(medFinish< -7.5){
          // Rotate the shoulder ridges, cut tread and dust with the tyre.
          float radius=length(vanPoint.yz);
          float angle=atan(vanPoint.y,vanPoint.z)*.159154943;
          float x=vanPoint.x;
          float s=angle*46.+abs(x)*4.31;
          float slim=.02+min(.18,fwidth(s)*.5);
          float slot=1.-smoothstep(.056-slim,.056+slim,abs(fract(s)-.5));
          float edge=smoothstep(.447,.458,radius);
          float side=smoothstep(.345,.37,radius)*(1.-smoothstep(.412,.437,radius));
          float tangent=fract(angle*128.);
          float rib=side*smoothstep(.15,.27,tangent)*(1.-smoothstep(.42,.69,tangent));
          float ash=texture2D(medWeather,vec2(angle*8.,x*2.74+radius)).r;
          dirt=.68+.97*ash+.123*rib-.48*edge*slot+.31*edge;
          outgoingLight+=vec3(.004,.004,.004)*(1.-.76*nite);
          gloss=.024;rough=.74;envGain=.123;
        }else if(medFinish< -4.5){
          bool cloth=medFinish> -5.5||medFinish< -6.5;
          vec2 q=sheet*(cloth?1.27:1.23);
          grain=texture2D(medFabric,q).g-.134;
          bend=(texture2D(medFabricN,q).rg-.498)*(cloth?.741:.38);
          vec2 q2=floor(sheet*439.);
          float dotter=(medGrain(q2)-.5)*(1.-smoothstep(.53,2.1,length(fwidth(sheet))*439.));
          dirt=1.+grain*(cloth?2.167:1.576)+dotter*.274;
          // The grain on the softly lit cabin keystone stays visible even
          // in shade. The satin top and rubber trim have different relief.
          float micro=.174*dotter+.455*grain+.446*bend.y;
          outgoingLight+=vec3(.009,.011,.013)*(1.+micro)*(1.-.79*nite);
          outgoingLight*=1.+micro;
          if(abs(vanPoint.z)<.075){
            float stitches=fract(117.*atan(vanPoint.y,vanPoint.x)*.15915494);
            float arc=abs(length(vanPoint.xy)-.201);
            float sew=(1.-smoothstep(.001,.0024,arc))*smoothstep(.08,.29,stitches)*(1.-smoothstep(.68,.87,stitches));
            outgoingLight+=vec3(.051,.071,.072)*sew*(1.-.64*nite);
          }
          float ring=length(vec2(.731*(vanPoint.x+.391),vanPoint.z+1.642));
          float aura=1.-smoothstep(.11,.35,ring);
          float dash=medFinish> -6.5?smoothstep(1.43,1.595,vanPoint.y)*(1.-smoothstep(1.64,1.76,vanPoint.y)):0.;
          float welt=1.-smoothstep(.001,.003,abs(vanPoint.z+1.536));
          float holes=smoothstep(.2,.44,fract(vanPoint.x*82.));
          dirt*=1.-dash*(.157*aura-.218*welt*holes);
          // Cool indirect light from the gauge and central display.
          float falloff=length(vec3((vanPoint.x+.376)*.39,vanPoint.y-1.471,vanPoint.z+1.477));
          outgoingLight+=vec3(.006,.036,.041)*(1.-smoothstep(.051,.277,falloff))*(.36+.64*nite);
          envGain=.049;
          damp=0.;rough=.67;
          // Occlusion under the hood, inner reveals and the windscreen cove.
          float seam=1.-smoothstep(.004,.092,abs(vanPoint.z+1.538));
          float cove=1.-smoothstep(.012,.171,abs(vanPoint.z+2.135));
          dirt*=1.-.148*seam-.38*cove;
          dirt*=.81+.19*smoothstep(1.32,1.52,vanPoint.y);
          float slant=pow(max(0.,1.-abs(dot(wv,wn))),2.);
          outgoingLight+=vec3(.023,.028,.033)*slant*(1.-.73*nite);
        }else if(medFinish< -3.5){
          vec2 q=sheet*vec2(1.56,3.39);
          grain=texture2D(medSteel,q).g-.583;
          bend=(texture2D(medSteelN,q).rg-vec2(.495,.505))*2.4;
          dirt=.87+3.07*grain-.56*wear;
          gloss=.243;rough=.231;
        }else if(medFinish< -2.5){
          vec2 q=sheet*1.94;
          grain=texture2D(medFabric,q).g-.134;
          bend=(texture2D(medFabricN,q).rg-.498)*.5;
          dirt=.91+1.63*grain-.81*wear;
          rough=.72;gloss=.018;
          envGain=.134;
        }else{
          vec2 q=sheet*.447;
          float pigment=texture2D(medPaint,q).g-.245;
          float trail=texture2D(medWeather,sheet*vec2(2.67,.343)+.14).g-.136;
          vec2 enamel=texture2D(medPaintN,q).rg-vec2(.503,.501);
          bend=enamel*.633+vec2(.027*trail,.013*wear);
          if(medFinish< -1.5){
            dirt=.872+1.47*pigment-.49*wear;rough=.509;gloss=.041;
          }else{
            float grit=smoothstep(.028,.168,trail+wear*.41)*low;
            outgoingLight=mix(outgoingLight,vec3(.074,.062,.042)*(1.-.91*nite),.32*grit);
            dirt=1.+.772*pigment-.41*wear-trail*(.187+.641*low);
            dirt*=1.-low*.287;
            rough=.348;gloss=.094;
          }
        }
        float wet=damp*(.22+.78*smoothstep(.1,.76,wn.y));
        vec3 sideN=normalize(cross(wn,abs(wn.y)>.943?vec3(0.,0.,1.):vec3(0.,1.,0.)));
        vec3 cleanN=normalize(wn+fade*(sideN*bend.x+cross(wn,sideN)*bend.y));
        vec3 refl=reflect(-wv,cleanN);
        float facing=pow(max(0.,1.-abs(dot(cleanN,wv))),4.);
        float r=clamp(rough-wet*.127+wear*.072,.125,.844);
        vec3 radiance=districtReflection(pw,refl,clamp(r*5.69,.93,4.75));
        float sparkle=pow(clamp(dot(refl,uDistrictSun),0.,1.),1./(.145*r*r));
        float top=smoothstep(-.38,.31,wn.y);
        vec3 reflection=radiance*(gloss+.23*facing+.079*wet)*(.36+.64*top);
        reflection+=vec3(1.,.89,.72)*sparkle*(gloss*2.84+wet*.471)*(1.-nite)*(1.-.94*medRain);
        outgoingLight*=mix(1.,clamp(dirt,.41,1.52),fade)*(1.-.149*wet)*(1.-gloss*.58);
        float matte=1.-.48*(1.-smoothstep(.35,.63,vanPoint.y));
        outgoingLight+=reflection*envGain*fade*matte;
        if(medFinish<-.5&&medFinish> -1.5){
          // Dirt hugs the wheel arches and collects under the rear door seals.
          vec2 s=vec2(vanPoint.z,max(0.,vanPoint.y-.467));
          float arch=min(length(s+vec2(1.711,0.)),length(s-vec2(1.731,0.)));
          float lip=(1.-smoothstep(.58,.716,arch))*smoothstep(.97,1.08,abs(vanPoint.x));
          float recess=(1.-smoothstep(.011,.063,abs(vanPoint.x)))*smoothstep(2.47,2.68,vanPoint.z);
          outgoingLight*=1.-lip*.35-recess*.287;
        }
      }
      #include <opaque_fragment>`)
    skybox.attach(sh,['reflection'])
  }
  const outer=b.finish(),interior=cab.finish(),rimCover=hand.finish()
  for(const m of [outer,interior,rimCover,guide.finish(),...pivots.map(p=>p.mesh),...rollers.map(p=>p.tire)]){
    m.material=coat;m.userData.travels=true;m.receiveShadow=true
  }

  glass.customProgramCacheKey=()=>'medical-van-laminated-1'
  glass.onBeforeCompile=sh=>{
    const skybox=typeof districtSkins!=='undefined'&&districtSkins.get(scene)
    if(!skybox||!stock.smut)return
    setup(sh)
    const vary='varying vec3 vanPoint,vanAxis,vanEye,vanWorld;varying vec2 vanUV;varying float paneId;\n'
    sh.vertexShader='attribute float medPane;\n'+vary+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      paneId=medPane;vanPoint=position;vanAxis=normal;vanUV=uv;
      vanEye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);
      vanWorld=(modelMatrix*vec4(position,1.)).xyz;`)
    sh.fragmentShader=vary+`
      uniform float medRain,medSweep;
      uniform vec4 medRoad;
      uniform vec2 medPath[9];
      uniform vec3 medJunctions;
      uniform sampler2D medWeather;
      float medHash(vec2 u){
        vec3 h=fract(u.xyx*vec3(.1933,.0793,.1237));
        h+=dot(h,h.yzx+18.76);
        return fract((h.x+h.y)*h.z);
      }
      vec3 dropsOnSheet(vec2 p,float scale,float t){
        vec2 q=p*vec2(52.,32.)*scale;
        float f=medHash(vec2(floor(q.x),11.3));
        q.y+=t*(.139+2.89*pow(f,6.))+.75*f;
        vec2 g=floor(q);
        float id=medHash(g),show=smoothstep(.414,.815,id);
        vec2 w=fract(q)-.161-.657*fract(vec2(17.41,48.19)*id);
        float r=dot(w,w);
        float m=(1.-smoothstep(.009,.025,r))*show;
        float tail=show*(1.-smoothstep(.156,.61,w.y))*smoothstep(.082,.154,w.y)*(1.-smoothstep(.007,.036,abs(w.x)));
        return vec3(m*w,m+.52*tail);
      }
      float medSpan(float width,float x,float aa){
        return 1.-smoothstep(width-aa,width+aa,abs(x));
      }
      // Wet windscreen inner surface. Trace the ray to the dash, side
      // window or roof liner; exterior buildings do not reflect over the road.
      vec3 reverseCab(vec3 p,vec3 r,float night){
        vec3 q=r+mix(vec3(-.0001),vec3(.0001),step(vec3(0.),r));
        vec3 t=(mix(vec3(-1.024,1.427,-2.263),vec3(1.024,2.29,-.226),step(vec3(0.),r))-p)/q;
        t=mix(vec3(100.),t,step(vec3(.005),t));
        float dt=min(t.x,min(t.y,t.z));
        vec3 hit=p+r*dt;
        float day=1.-.74*night;
        vec3 c=vec3(.038,.044,.05)*day;
        if(dt==t.x){
          float open=medSpan(.394,hit.y-1.842,.026)*medSpan(.76,hit.z+1.184,.044);
          c=mix(c,vec3(.248,.312,.364)*day,open);
          c+=vec3(.069,.391,.31)*medSpan(.006,hit.y-1.398,.008);
        }else if(dt==t.y&&r.y>0.){
          c=vec3(.239,.229,.2)*day;
          c*=1.-.65*medSpan(.145,hit.z+1.31,.021)*medSpan(.332,abs(hit.x)-.54,.023);
          c+=vec3(.56,.793,.738)*medSpan(.021,hit.z+1.48,.018);
        }else if(dt==t.y){
          float vent=medSpan(.044,hit.z+2.084,.011)*medSpan(.346,abs(hit.x)-.433,.032);
          c*=1.-.84*vent;
          c+=vec3(.048,.16,.173)*medSpan(.396,hit.x-.41,.018)*medSpan(.031,hit.z+1.513,.018);
          c+=vec3(.029,.132,.127)*medSpan(.338,hit.x+.391,.016)*medSpan(.04,hit.z+1.494,.022);
        }else{
          float seat=medSpan(.274,min(abs(hit.x+.36),abs(hit.x-.48)),.063)*medSpan(.372,hit.y-1.67,.04);
          c=mix(c,vec3(.012,.065,.07)*day,seat);
        }
        return c;
      }
      vec3 roadBehind(vec3 p,vec3 r,vec3 back){
        // Plane intersections in the moving frame. Near the end of the
        // straight the quay environment takes over the mirror image.
        float day=1.-.823*uDistrictNight;
        float rear=smoothstep(.09,.33,r.z);
        // Distant water and sky meet behind the low road, with a little of
        // the environment probe left in the wave scatter and low clouds.
        vec3 globalRay=vec3(medRoad.x*r.x+medRoad.y*r.z,r.y,medRoad.x*r.z-medRoad.y*r.x);
        float sunlit=pow(max(0.,dot(globalRay,uDistrictSun)),18.);
        vec3 air=mix(vec3(.474,.69,.83),vec3(.032,.065,.116),uDistrictNight);
        air+=vec3(.42,.174,.063)*uDistrictTwilight*(1.-uDistrictNight)*(.3+.7*sunlit);
        vec3 sea=mix(vec3(.063,.159,.249),vec3(.003,.019,.047),uDistrictNight);
        float horizon=smoothstep(-.017,.056,r.y);
        float airView=rear*(.66-.17*medRain);
        back=mix(back,mix(sea,air,horizon),airView);
        // The van itself occupies the inner edge of each mirror.
        float tow=sign(p.x);
        float toBody=(tow*1.033-p.x)/(r.x+.00001);
        vec3 at=p+r*toBody;
        float sleeve=step(.062,toBody)*medSpan(2.63,at.z,.07)*medSpan(.98,at.y-1.427,.041);
        vec3 ribbon=vec3(.43,.496,.492);
        float pane=medSpan(.476,at.y-1.811,.038)*medSpan(.82,at.z+1.05,.047);
        float label=medSpan(.315,at.y-1.829,.03)*medSpan(.72,at.z-.72,.095);
        ribbon=mix(ribbon,vec3(.028,.057,.081)+back*.217,max(pane,label));
        ribbon*=.761+.23*smoothstep(-.26,2.16,at.z);
        ribbon=mix(ribbon,vec3(.646,.113,.024),medSpan(.058,at.y-1.205,.024));
        float travel=medRoad.z;
        if(r.y<-.006&&rear>.005){
          float t=-p.y/r.y;
          vec3 deck=p+r*t;
          float z=deck.z,x=deck.x+2.1;
          if(medRoad.w<1.){
            float nearest=1.e6;
            for(int i=0;i<8;i++){
              vec2 s=medPath[i];
              vec2 span=medPath[i+1]-s;
              float l=max(.0001,dot(span,span));
              vec2 delta=deck.xz-s-clamp(dot(deck.xz-s,span)/l,0.,1.)*span;
              float d=dot(delta,delta);
              if(d<nearest){
                nearest=d;
                x=2.1+(delta.x*span.y-delta.y*span.x)*inversesqrt(l);
              }
            }
          }
          float aa=clamp(.0044*t,.013,.13);
          float outside=medSpan(.082,abs(x)-3.957,aa);
          float lines=medSpan(.073,abs(x)-.199,aa);
          float plaza=medSpan(9.7,medJunctions.x-z,2.4)+medSpan(7.6,medJunctions.y-z,2.1);
          float ring=smoothstep(-10.,6.,medJunctions.z-z);
          lines*=1.-max(plaza,ring);
          outside*=1.-plaza;
          float sheen=.007*medHash(floor(vec2(deck.x,travel-z)*57.));
          vec3 asphalt=vec3(.061,.073,.089)+sheen;
          asphalt=mix(asphalt,back,.11*uDistrictWet+.073);
          asphalt=mix(asphalt,vec3(.683,.718,.701),outside);
          asphalt=mix(asphalt,vec3(.718,.462,.084),lines);
          float crest=mod(travel-z-46.+1.08,42.)-1.08;
          float det=crest-.167+abs(abs(x)-2.)*.954;
          float arrow=medSpan(.118,min(abs(det),min(abs(det-2.),abs(det-4.))),aa)*medSpan(1.05,abs(x)-2.,aa);
          asphalt=mix(asphalt,vec3(.71,.606,.333),.68*arrow*medRoad.w);
          asphalt+=vec3(.016,.14,.157)*ring*outside;
          float width=4.69+plaza*1.8+ring*2.4;
          back=mix(back,asphalt*day,rear*medSpan(width,x,.12)*(1.-smoothstep(36.,86.,t)));
        }
        if(abs(r.x)>.01&&medRoad.w*rear>.005){
          float t=((r.x<0.?-6.67:2.47)-p.x)/r.x;
          vec3 hit=p+r*t;
          float line=medSpan(.061,hit.y-.59,.047);
          float post=medSpan(.067,mod(travel-hit.z+5.58,3.996)-1.998,.085);
          float mast=medSpan(.096,mod(travel-hit.z+3.576,31.97)-15.985,.068);
          float wall=1.-smoothstep(.281,.373,hit.y);
          float top=medSpan(.079,hit.y-.994,.043);
          float mask=max(max(wall,top),max(line,post*(1.-smoothstep(.91,1.04,hit.y))));
          mask=max(mask,mast*medSpan(2.32,hit.y-2.27,.12));
          vec3 barrier=mix(vec3(.081,.105,.121),vec3(.526,.592,.62),wall)*day;
          barrier+=vec3(.742,.469,.115)*line;
          back=mix(back,barrier,medRoad.w*rear*mask*step(.01,t)*smoothstep(-.034,.012,hit.y)*(1.-smoothstep(19.,87.,t)));
        }
        return mix(back,ribbon*day,sleeve);
      }
    `+sh.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 incoming=normalize(vanPoint-vanEye),N=normalize(vanAxis);
      float edge=pow(max(0.,1.-abs(dot(N,incoming))),4.);
      vec2 border=min(vanUV,1.-vanUV);
      bool side=paneId>.5&&paneId<1.5;
      bool mirror=paneId>1.5;
      float dist=length(vanEye-vanPoint);
      float close=1.-smoothstep(5.,29.,dist);
      vec2 p=vec2(side?vanPoint.z:vanPoint.x,vanPoint.y);
      if(mirror)p.x=vanUV.x*.201;
      float film=texture2D(medWeather,p*.93).r-.136;
      float water=medRain*close;
      if(paneId<.5){
        vec2 arm=vec2(.845-abs(vanPoint.x),(vanPoint.y-1.419)*1.195624);
        float r=length(arm);
        float a=atan(arm.y,arm.x+.000001);
        float radial=smoothstep(.128,.176,r)*(1.-smoothstep(.759,.788,r));
        float sweep=smoothstep(.038,.084,a)*(1.-smoothstep(1.342,1.395,a));
        float wiped=1.-smoothstep(.0,.328,abs(a-medSweep));
        water*=1.-sweep*radial*(.746+.193*wiped+.033*sin(r*792.));
      }
      vec3 drop=vec3(0.);
      if(water>.001)drop=water*(dropsOnSheet(p,1.,uDistrictTime)+.43*dropsOnSheet(p*1.467+.457,1.354,uDistrictTime*.59));
      vec3 localRay=reflect(incoming,N);
      localRay.y+=film*(mirror?.005:.013)+drop.y*.81;
      if(side)localRay.z+=drop.x;else localRay.x+=drop.x;
      localRay=normalize(localRay);
      vec3 ray=vec3(medRoad.x*localRay.x+medRoad.y*localRay.z,localRay.y,medRoad.x*localRay.z-medRoad.y*localRay.x);
      bool inside=abs(vanEye.x)<1.06&&vanEye.z> -2.258&&vanEye.z<-.17&&vanEye.y>1.29&&vanEye.y<2.324;
      float fluid=clamp(.567*drop.z+length(drop.xy)*1.4,0.,1.);
      float glint=max(0.,drop.y*.634-drop.x*.39);
      if(mirror){
        vec3 env=districtReflection(vanWorld,ray,1.137);
        vec3 reflectRoad=roadBehind(vanPoint,localRay,env);
        float rim=1.-smoothstep(.002,.041,min(border.x,border.y));
        outgoingLight=reflectRoad*vec3(.74,.85,.862)*(1.-.331*rim-.22*fluid)+glint;
        diffuseColor.a=1.;
      }else{
        vec3 reflection;
        if(inside)reflection=reverseCab(vanPoint,localRay,uDistrictNight);
        else reflection=districtReflection(vanWorld,ray,1.17);
        float trim=min(border.x,border.y);
        float gasket=1.-smoothstep(.013,.022,trim);
        float fringe=1.-smoothstep(.016,.066,trim);
        vec2 spots=fract(p*vec2(116.,125.))-.5;
        float dotMask=1.-smoothstep(.07,.17,dot(spots,spots));
        float band=max(gasket,dotMask*fringe*close*.384);
        float top=paneId<.5?smoothstep(.681,.871,vanUV.y):0.;
        float sheet=inside?(side?.076:.056):.257;
        sheet+=edge*(inside?.18:.471);
        float tint=(inside?.033:.172)+.055*film+top*.079;
        float opacity=clamp(sheet+tint+fluid*.48+band,.027,1.);
        vec3 radiance=reflection*sheet+vec3(.002,.004,.006)*(1.-uDistrictNight);
        radiance+=vec3(.25,.413,.519)*fluid*.069+vec3(.78,.89,.967)*glint;
        radiance+=top*vec3(.002,.013,.023);
        outgoingLight=mix(radiance,vec3(.004,.007,.009),band)/opacity;
        diffuseColor.a=opacity;
      }
      #include <opaque_fragment>`)
    skybox.attach(sh,['reflection'])
  }

  const strip=document.createElement('canvas');strip.width=448;strip.height=92
  const nav=strip.getContext('2d'),map=new T.CanvasTexture(strip)
  map.colorSpace=T.SRGBColorSpace
  const navDisplay=new T.Mesh(new T.PlaneGeometry(.391,.083),new T.MeshBasicMaterial({map}))
  navDisplay.position.set(0,2.15,-1.321);navDisplay.name='海岬 · 导航提示';carriage.add(navDisplay)
  let last='',lastNav=''
  function instrument(sample){
    const {route,distance}=sample,turn=distance<route.front?route.front:distance<route.station?route.station:distance<route.edge?route.edge:Infinity
    const heading=Math.round((Math.atan2(sample.forward.x,-sample.forward.z)*180/Math.PI+360)%360)%360
    const text=Number.isFinite(turn)?(turn===route.station?'↰':'↱')+'   '+Math.ceil((turn-distance)/2)*2+' m':
      ['N','NE','E','SE','S','SW','W','NW'][Math.round(heading/45)%8]+'   '+String(heading).padStart(3,'0')+'°'
    if(lastNav!==text){
      nav.fillStyle='#0d243c';nav.fillRect(0,0,448,92)
      nav.textAlign='center';nav.font='bold 79px Arial';nav.fillStyle='#94fff6'
      nav.fillText(text,224,71,420);map.needsUpdate=true;lastNav=text
    }
    const speed=Math.round(sample.speed*3.6),row=sample.name+' / '+sample.phase
    const progress=Math.min(1,sample.distance/sample.route.length)
    const mark=speed+row+Math.round(progress*203)
    if(last===mark)return
    last=mark;dialFace(speed,progress)
    ctx.fillStyle='#082139';ctx.fillRect(0,0,608,272)
    ctx.fillStyle='#5ef5eb';ctx.fillRect(0,0,608,7)
    ctx.font='bold 108px Arial';ctx.fillStyle='white';ctx.fillText(String(speed).padStart(2,'0'),24,145)
    ctx.font='bold 29px Arial';ctx.fillStyle='#b0dede';ctx.fillText('KM/H',27,185)
    ctx.font='bold 34px Microsoft YaHei, sans-serif';ctx.fillStyle='#ffce85';ctx.fillText(sample.name,236,88,355)
    ctx.fillStyle='#fff';ctx.fillText(sample.phase,236,145,355)
    ctx.font='bold 25px Arial';ctx.fillStyle='#60e8e8';ctx.fillText('COAST     /     08',236,189)
    ctx.fillStyle='#34627d';ctx.fillRect(21,230,562,12)
    ctx.fillStyle='#6affee';ctx.fillRect(21,230,562*Math.min(1,sample.distance/sample.route.length),12)
    texture.needsUpdate=true
  }
  function drive(sample,mode='chase',t=0,narrow=0){
    vehicle.visible=!!sample
    if(!sample)return null
    instrument(sample)
    const {position,forward,yaw,route,distance}=sample
    vehicle.position.copy(position);vehicle.rotation.y=yaw
    rideOn(route,distance)
    const amount=Math.min(1,rain.value*3.5)
    glassSweep.value=.079+.633*amount*(1-cs(t*5.13))
    for(const {d,blade} of pivots)blade.rotation.z=-d*glassSweep.value
    for(const {lamp,base,d} of tail)lamp.color.copy(base).multiplyScalar(.42+1.91*Math.max(0,d*Math.sin(t*8.57))**3)
    wheel.rotation.z=.93*(route.pose(distance+4.91).yaw-route.pose(distance-2.61).yaw)
    const right=vec(-forward.z,0,forward.x)
    const own=(s,h,lead)=>position.clone().addScaledVector(right,s).addScaledVector(forward,lead).add(vec(0,h,0))
    const n=Math.max(0,Math.min(1,Number(narrow)||0))
    carriage.position.x=-.35*n
    if(mode==='aerial'){
      // Turn the dolly to the seaward side well before it joins the embankment.
      // Keep the personal lift, bypass and both circular junctions in one view.
      const ease=x=>{let u=Math.max(0,Math.min(1,x));return u*u*(3-2*u)}
      const approach=ease((distance-route.front+211)/207)
      const exit=ease((distance-route.length+62)/162)
      const orbit=Math.max(0,(distance-route.length)/route.rad)
      const a=route.a-orbit
      const off=(x,y,z)=>kit.polar(a,x,y,z).add(vec(870,0,0))
      const open=approach*(1-exit)
      const eye=position.clone().add(off(18-67*open+52*exit,64+96*open+22*n,59+57*open-99*exit))
      const aim=position.clone().add(off(18-17*exit,3+23*open,13*exit-17*open))
      return {eye,aim,fov:55+18*n}
    }
    if(mode==='cab'){
      return {eye:own(-.36,1.941,.376),aim:own(-.31,1.38,8.7),fov:59+11*n}
    }
    if(mode==='roof'){
      return {eye:own(0,2.935,1.59),aim:own(0,1.32,12),fov:60+10*n}
    }
    // Follow the road behind the van: on tight turns this keeps the lens and
    // sight line on the inside of the railings. All elevations clear portals.
    const prev=route.pose(distance-10.13-1.67*n),eye=prev.position
    eye.addScaledVector(vec(-prev.forward.z,0,prev.forward.x),-1.35+.22*n)
    eye.y+=4.08+.34*n
    const aim=own(.21,1.51,1.87+.52*n)
    return {eye,aim,fov:51+6*n}
  }
  return {vehicle,drive}
}
