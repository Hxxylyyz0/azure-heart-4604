// Gull colonies have fixed home ranges. Flight is a function of absolute
// time, including during a pause, a camera cut or a jump between stations.
function makeGulls(T,scene){
 const sin=Math.sin,cos=Math.cos,pi=Math.PI,TAU=2*pi,V=T.Vector3
 const rand=rng(74651),range=(l,h)=>l+rand()*(h-l)
 const flock=[]
 function bird(x,y,z,r,w,a,speed,scale,rise,orientation=0){
   flock.push({x,y,z,r,w,a,speed,scale,rise,c:cos(orientation),s:sin(orientation),
     beat:range(2.48,3.34)*TAU,p:range(0,TAU),q:range(0,TAU),
     pace:range(.36,.63),cycle:range(.65,1.31)})
 }
 // Windward end of the bay. The first group cuts diagonally across the
 // anchorage, then banks out to sea. The other flights have different periods.
 bird(24,15.6,133,45,45,-3*pi/4-3.3*.22,.22,1.23,1.46)
 bird(23,17.8,130,51,47,-3*pi/4-4.1*.205,.205,1.09,1.64)
 bird(15,15.4,115,52,41,-3*pi/4-4.9*.202,.202,1.14,1.18)
 bird(30,19.2,103,56,43,-3*pi/4-6.45*.192,.192,1.20,1.58)
 // Long loose lines of gliders along the upper edge of the canopy.
 for(let i=0;i<3;i++)for(let n=0;n<7;n++){
   const r=range(187,212)
   bird(-870,range(357,393),0,r,.93*r,i*TAU/3+n*.071,range(.054,.062),
     range(1.07,1.46),range(4.4,8.3))
 }
 // Local coordinates measured radially outwards and back along the coast.
 function covey(u,offset,h,r,w,count,dir,climb){
   const sep=870*TAU/(offset>400?4:6)
    const gap=u-sep*Math.round(u/sep)
    if(Math.abs(gap)<1.23*w+18)u+=(gap>0?1:-1)*(1.23*w+18)-gap
    if(h<27&&offset<400){
      for(const q of wharves)if(Math.abs(u-q+30)<1.15*w+63)u=q-30+(u>q-30?1:-1)*(1.15*w+63)
    }
    if(h<32&&offset<-40)h=37
    const p=at(u,offset),phase=rand()*TAU,turn=dir*range(8.1,10.2)/Math.sqrt(r*w)
   for(let j=0;j<count;j++){
     const f=range(.91,1.09)
     bird(p.x,h+climb*range(-.29,.29),p.z,r*f,w*f,phase+j*.29+rand()*.07,
       turn*range(.94,1.06),range(.94,1.24),climb*range(.66,1.06),u/870)
   }
 }
 for(const [u,x,h,r,w,N,d] of [
   [64,-68,32,43,87,5,1],[294,-18,21,36,56,4,-1],[625,6,19,29,64,3,1],
   [913,-56,40,73,92,5,-1],[1211,3,23,30,60,4,1],[1450,-16,26,39,72,3,-1],
   [1663,-8,22,27,58,4,1],[1992,-46,32,55,92,6,-1],[2316,-32,40,56,79,4,1],
   [2522,7,21,27,64,3,1],[2843,-8,23,32,58,5,-1],[3102,14,28,55,70,3,1],
   [3282,-52,34,68,84,5,-1],[3550,-7,20,27,51,4,1],[3831,-32,29,53,77,5,-1],
   [4048,11,24,24,49,4,1],[4375,-17,21,26,61,4,-1],[4603,-73,35,63,86,6,1],
   [4877,3,23,28,62,4,-1],[5106,-36,34,74,88,5,1],[5327,-69,36,61,79,4,-1]
 ])covey(u,x,h,r,w,N,d,h*.22)
 // Smaller flights skim the sheltered water inside the circular viaduct.
 for(const u of [24,532,1112,1778,2212,2731,3120,3660,4112,4495,4892,5293])
   covey(u,-39,4.8,13,28,3,u%3?1:-1,1.48)
 // Birds feed well beyond the railway too. Small groups wheel close to
 // the shoals, while the high flights range more widely over deeper water.
 for(const [u,x,h,n] of [[240,-178,11,6],[700,-287,27,4],[1370,-484,18,7],
   [1601,-239,7,5],[2504,-286,22,4],[3452,-505,33,8],[4120,-298,8,6],
   [4592,-392,34,5],[5160,-253,9,5],[124,559,16,7],[732,573,9,4],
   [1056,542,28,6],[1668,570,32,8],[2391,614,11,6],[3090,578,16,5],
   [3751,527,12,5],[4041,520,18,7],[4650,583,17,4],[5290,532,24,5]]){
    covey(u,x>410?623:Math.max(-123,x),h,range(30,48),range(43,61),n,rand()>.5?1:-1,h*.28)
 }

 const white=0xfffdfa,pearl=0xe7edf6,grey=0xb8c8dc,blue=0x869ebb,
       ink=0x20314b,black=0x0c1b29,yellow=0xffb332,coral=0xf67446
 // Build in flight axes, the bill points down -Z. Each wing is a continuous
 // cambered surface with a swept wrist, overlapping primaries and white tips.
 function anatomy(close){
   const pos=[],color=[],part=[],idx=[],barbs=[],tint=new T.Color()
   let featherMeta=null
   function vertex(x,y,z,c,joint=0){
     pos.push(x,y,z);tint.set(c);color.push(tint.r,tint.g,tint.b)
     if(featherMeta)barbs.push(...featherMeta)
     else barbs.push(0,0,0)
     return part.push(joint)-1
   }
   function quad(a,b,c,d){idx.push(a,b,d,b,c,d)}
   function hull(stations,n,livery,center=0,joint=0){
     let prev
     for(let i=0;i<stations.length;i++){
       const [z,x,y,h]=stations[i],ring=[]
       for(let j=0;j<n;j++){
         const a=TAU*j/n
         ring.push(vertex(center+x*cos(a),y+h*sin(a),z,livery(i,sin(a)),joint))
       }
       if(prev)for(let j=0;j<n;j++)quad(prev[j],prev[(j+1)%n],ring[(j+1)%n],ring[j])
       prev=ring
     }
   }
   if(close){
     const chest=[
       [-.296,.005,.053,.009],[-.292,.020,.055,.023],[-.283,.034,.057,.038],[-.27,.044,.060,.048],[-.257,.052,.063,.054],
       [-.219,.06,.065,.061],[-.181,.053,.054,.056],[-.148,.061,.024,.067],
       [-.104,.078,.009,.081],[-.052,.091,.003,.089],[.024,.092,.002,.084],
       [.094,.079,.007,.067],[.171,.054,.009,.044],[.219,.023,.017,.024],[.246,.001,.02,.003]
     ]
     hull(chest,24,(i,y)=>i>=8&&i<=12&&y>.32?grey:y<-.58?pearl:white)
     // Short scapular feathers lie against the body. As the wing rises
     // they stay tucked to the flank rather than pivoting with the arm.
     for(const side of [-1,1])for(let row=0;row<3;row++)for(let j=0;j<6;j++){
       const seed=.5+.5*sin(17.47*j+2.13*row+side*.9)
       const front=-.135+j*.042+.011*row
       const size=.069+.016*seed+.002*j
       let prev
       for(let k=0;k<=5;k++){
         const q=k/5,ring=[]
         for(let i=0;i<=4;i++){
           const x=i*.5-1,z=front+q*(size-.009*x*x*q)
           const m=chest.findIndex(p=>p[0]>z)
           const [a,r,y,h]=chest[m-1],next=chest[m],f=(z-a)/(next[0]-a)
           const arch=(.0018+.0014*(1-x*x)+.0008*seed+.0005*(2-row))*sin(2.17*q)
           const arc=.414-.31*row-(.061+.216*seed)*q+.229*x*(1-.59*q**4)
           const width=r+(next[1]-r)*f+arch
           const height=h+(next[3]-h)*f+arch
           featherMeta=[i*.25,q,4+seed*.491]
           ring.push(vertex(side*width*cos(arc),y+(next[2]-y)*f+height*sin(arc),z,row===0?0xe2ebf2:white))
         }
         if(prev)for(let i=0;i<4;i++)quad(prev[i],prev[i+1],ring[i+1],ring[i])
         prev=ring
       }
       featherMeta=null
     }
     hull([[-.368,.001,.036,.001],[-.363,.008,.046,.012],[-.35,.012,.051,.014],
       [-.328,.012,.052,.011],[-.296,.017,.054,.016],[-.274,.021,.055,.017]],16,
       (i,y)=>i===2&&y<-.3?coral:y>.36?0xffdd66:yellow)
     for(const side of [-1,1]){
       const spot=(x,y,z,rad,c)=>{
         const rings=[]
         for(let j=-2;j<=2;j++){
           const a=j*pi/4
           rings.push([z+rad*sin(a),rad*cos(a),y,rad*cos(a)])
         }
         hull(rings,7,()=>c,x*side)
       }
       spot(.052,.076,-.24,.0117,0xc5822a)
       spot(.056,.077,-.24,.0091,0xf6be49)
       spot(.061,.077,-.24,.0059,black)
       spot(.066,.079,-.242,.0014,white)
       hull([[.06,.008,-.045,.009],[.175,.006,-.027,.006],[.222,.011,-.022,.005],
         [.255,.004,-.015,.002]],6,()=>0xed935d,side*.025)
     }
   }else{
     hull([[-.3,.002,.043,.006],[-.211,.066,.048,.063],[-.05,.098,.0,.091],
       [.112,.08,.008,.061],[.227,.015,.012,.011]],6,(i,y)=>y>.44&&i>1?grey:white)
     idx.push(vertex(0,.042,-.374,yellow),vertex(.018,.033,-.279,yellow),vertex(-.018,.079,-.279,yellow))
   }
   // Outer tail feathers fan out and drift slightly into the bank.
   const f=close?10:4
   for(let i=0;i<f;i++){
     const l=i/f*2-1,r=(i+1)/f*2-1,m=(l+r)*.5,end=.341-.028*Math.abs(m)
     const a=vertex(l*.048,.025,.147,grey,2),b=vertex(r*.048,.025,.147,grey,2)
     const u=vertex(l*.124,.008,end-.009,i%2?white:pearl,2),v=vertex(r*.124,.008,end-.009,white,2)
     quad(a,b,v,u)
     idx.push(u,v,vertex(m*.126,.01,end,white,2))
   }
   for(let sign of [-1,1]){
     // Span, leading and trailing edge, camber.
     const stations=close?
       [[.046,-.127,.144,.032],[.12,-.118,.152,.035],[.225,-.119,.143,.032],
        [.354,-.144,.118,.031],[.465,-.168,.103,.028],[.535,-.157,.096,.026],
        [.61,-.121,.104,.023],[.691,-.064,.122,.019],[.756,.010,.141,.013],
        [.812,.092,.159,.009],[.854,.16,.171,.003]]:
       [[.04,-.137,.151,.03],[.25,-.119,.157,.033],[.465,-.166,.103,.028],
        [.59,-.132,.108,.024],[.74,.0,.15,.014],[.872,.172,.18,.006]]
     if(close){
        // An extra ring at the elbow and wrist prevents the inner sheet
        // from clipping through the feathers when the wing reverses.
        for(const x of [.254,.47]){
          const i=stations.findIndex(p=>p[0]>x)
          const L=stations[i-1],R=stations[i],a=(x-L[0])/(R[0]-L[0])
          stations.splice(i,0,L.map((v,j)=>j===0?x:v+a*(R[j]-v)))
        }
      }
      const N=close?14:2
     function point(x,y,z,c){return vertex(sign*x,.036+y,z,c,1)}
     let prev
     for(const [x,front,back,arc] of stations){
       const row=[]
       for(let j=0;j<=N;j++){
         const k=j/N,dark=x>.69&&k>.16||x>.74
         const c=dark?(j===N?pearl:ink):k===1?white:k===0?pearl:k<.5?grey:0xcddae8
         row.push(point(x,arc*sin(k*pi)-.012*k,front+(back-front)*k,c))
       }
       if(prev)for(let j=0;j<N;j++)quad(prev[j],prev[j+1],row[j+1],row[j])
       prev=row
     }
      if(close){
        // Place three overlapping rows on the moving wing, with the long
        // primaries reaching furthest beyond the rigid skeleton. A slightly
        // arched cross section catches a narrow line along each rachis.
        function section(x){
          const i=Math.min(stations.length-1,Math.max(1,stations.findIndex(p=>p[0]>=Math.min(.852,Math.max(.047,x)))))
          const L=stations[i-1],R=stations[i],t=(x-L[0])/(R[0]-L[0])
          return [L[1]+(R[1]-L[1])*t,L[2]+(R[2]-L[2])*t,L[3]+(R[3]-L[3])*t]
        }
        function vane(layer,j,total,under=false){
          const frac=(j+.43)/total,stem=.081+frac*(layer===0?.692:layer===1?.668:.601)
          const primary=stem>.496,outer=Math.max(0,(stem-.496)/.284)
          const seed=.5+.5*Math.cos(57.32*j+layer*1.9+sign*.27)
          const reach=layer===0?.012+.034*frac+.101*outer:layer===1?.007+.042*frac:.006+.012*frac
          const edge=under?(layer===0?1.022+.013*frac:.57+.021*frac):
            layer===0?1.069+.075*frac+.113*outer+.023*cos(j*2.7):layer===1?.763+.019*sin(5*frac):.494+.032*frac
          const end=edge+(seed-.5)*(layer===0?.044:.048)
          const begin=under?(layer===0?.382:.082):layer===0?.413:layer===1?.229:.043
          const inked=stem>.603&&layer===0
          const spots=stem>.68&&layer===0
          // A stiffer leading vane and slightly softer trailing vane fan apart as the wrist bends.
         const tint=inked?0x212830:under?(layer===0?0xc1cddd:0xe2e8ec):primary&&layer===0?0x8896a7:layer===1?0x98a8ba:0xbecad5
          const half=.692/total*(layer===0?.739:.812)
          let prev
          const rows=layer===0?7:5
          for(let k=0;k<=rows;k++){
            const q=k/rows,chord=begin+(end-begin)*q
            const width=half*(1.-.27*q+.27*sin((2.49+.27*seed)*q))*(1.-(.296+.113*seed)*q**9)
            const centre=stem+reach*q**1.34+.12*half*sin(pi*q)*(seed-.5)
            const row=[]
            for(let w=0;w<=4;w++){
              const blade=w*.5-1,xx=centre+width*blade
              const [a,b,d]=section(Math.min(xx,.851))
              const z=a+(b-a)*chord-(layer===0?.010:.006)*blade*blade*q*q+.0058*(seed-.5)
              const arch=d*sin(Math.min(1,chord)*pi)-.012*Math.min(1.6,chord)
             const contour=(.0021-.0034*blade*blade+.0012*blade)*(1.-q*.51)
             const y=arch+(under?-1:1)*(contour+.004+layer*.0036+seed*.00103)-.0037*q*outer
              const cap=(spots&&q>.807&&q<.967&&seed>.227)||(!inked&&layer===0&&q>.889)
              featherMeta=[w*.25,q,1+layer+seed*.491]
              row.push(point(xx,y,z,cap?0xf1f1e9:tint))
            }
            if(prev)for(let w=0;w<4;w++)quad(prev[w],prev[w+1],row[w+1],row[w])
            prev=row
          }
          featherMeta=null
        }
        for(let layer=0;layer<3;layer++){
          const count=[18,21,26][layer]
          for(let f=0;f<count;f++)vane(layer,f,count)
            if(layer<2)for(let f=0;f<count;f++)vane(layer,f,count,true)
        }
      }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
   geo.setAttribute('barb',new T.Float32BufferAttribute(barbs,3))
   geo.setAttribute('gullPart',new T.Float32BufferAttribute(part,1))
   geo.setIndex(idx);geo.computeVertexNormals()
   return geo
 }
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=sh=>{
   sh.vertexShader=`
    attribute float gullPart;
    attribute vec4 bend;
    attribute vec4 trim;
    vec2 gullAxis(float a){return vec2(cos(a),sin(a));}
    vec2 gullRotate(vec2 p,float a){
      vec2 d=gullAxis(a);return vec2(dot(p,vec2(d.x,-d.y)),dot(p,d.yx));
    }
   `+sh.vertexShader.replace('#include <beginnormal_vertex>',`
    #include <beginnormal_vertex>
    float span=max(0.,abs(position.x)-.046);
    float side=sign(position.x);
    float outer=smoothstep(.20,.82,span);
    float section=mix(mix(bend.x,bend.y,smoothstep(.13,.31,span)),bend.z,smoothstep(.33,.55,span));
    float twist=outer*bend.w;
    if(gullPart==1.){
      objectNormal.yz=gullRotate(objectNormal.yz,twist);
      objectNormal.xy=gullRotate(objectNormal.xy,side*section);
    }
   `).replace('#include <begin_vertex>',`
    #include <begin_vertex>
    if(gullPart==1.){
      vec2 centre=gullAxis(bend.x)*min(.208,span)
                 +gullAxis(bend.y)*clamp(span-.208,0.,.216)
                 +gullAxis(bend.z)*max(0.,span-.424);
      vec2 chord=gullRotate(vec2(position.y-.036,position.z),twist);
      vec2 camber=gullRotate(vec2(0.,chord.x),section);
      transformed=vec3(side*(.046+centre.x+camber.x),.036+centre.y+camber.y,
                       chord.y+outer*trim.x);
      transformed.x*=1.-outer*trim.x*.38;
    }else if(gullPart==2.){
      transformed.y+=trim.y*(position.z-.147)+trim.z*position.x;
      transformed.x*=1.+trim.w;
    }
   `)
   if(globalThis.stock?.plumage){
     sh.uniforms.contourFeather={value:globalThis.stock.plumage}
     sh.vertexShader='attribute vec3 barb;varying vec3 wingRest,quill;varying vec2 plumage;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       wingRest=position;quill=barb;plumage=vec2(gullPart,bend.x);
     `)
     sh.fragmentShader='uniform sampler2D contourFeather; varying vec3 wingRest,quill; varying vec2 plumage;\n'+sh.fragmentShader
       .replace('#include <color_fragment>',`
        #include <color_fragment>
        // Orientation in the unfurled feather is invariant over a wingbeat.
       float plumagePart=plumage.x;
       float span=abs(wingRest.x);
        float z=wingRest.z;
        float phase=fract(quill.z)*1.956;
        float feather=quill.z>.5?1.:0.;
       float nape=1.-smoothstep(-.20,-.061,z);
       float azimuth=atan(wingRest.x+.00001,wingRest.y-.005-.059*nape)*.31831;
       vec2 body=vec2(azimuth,z*3.48+.13*abs(azimuth)+.27*wingRest.y);
        vec2 cover=vec2(span*3.751,z*4.127);
        vec2 local=plumagePart<.5?body:cover;
        vec2 coord=feather>.5?quill.xy:vec2(fract(span*23.61),z*3.92);
        vec3 contour=texture2D(contourFeather,local+vec2(0.,.024*wingRest.y)).rgb;
        float vane=texture2D(contourFeather,coord).r;
        vec3 dust=texture2D(contourFeather,local*1.821).rgb;
        float barbDark=0.;
        if(feather>.5){
          float rail=abs(quill.x-.5);
         float shaft=1.-smoothstep(.006,.039+min(.089,fwidth(quill.x)),rail);
         float side=1.-smoothstep(.249,.52,rail);
         float root=smoothstep(.013,.51,quill.y);
         // Darker overlapping vanes and pale worn edges separate the
         // primaries, greater coverts and shorter covert rows.
         float layer=floor(quill.z);
         float AO=smoothstep(.37,.64,quill.y+.047*phase);
         float lightEdge=smoothstep(.918,.996,quill.y)*side;
         float shade=(.67+.334*root-.223*(1.-side)+.192*(phase-.5))*(.816+.21*AO);
         float bevel=.096*(quill.x-.5)*smoothstep(.1,.49,quill.y);
         float grain=shade*(.529+.901*vane+bevel);
         float flank=step(3.5,layer);
         diffuseColor.rgb*=mix(grain,.608+.45*grain,flank);
         diffuseColor.rgb+=vec3(.073,.081,.092)*(shaft*(.27+.73*root)+.59*lightEdge)*(1.-.67*flank);
         barbDark=.412*(1.-side)+.146*(1.-root);
        }else if(plumagePart>.5){
          float lines=abs(fract(span*22.3-2.74*z+cos(span*6.)*1.7)-.5);
          float stripe=smoothstep(.18,.51,lines);
          float coverts=1.-smoothstep(.043,.127,z);
          diffuseColor.rgb*=.872+(.432*contour.g+.163*vane)*coverts-.139*stripe;
          diffuseColor.rgb*=1.-.183*(1.-coverts)*smoothstep(.16,.83,span);
        }else if(z<-.28&&diffuseColor.r>diffuseColor.b*1.3){
          // Separate upper and lower bill and the red gonys spot.
          float h=wingRest.y-.051-.113*(z+.328);
          float gap=(1.-smoothstep(.00061,.00197,abs(h)))*smoothstep(-.368,-.349,z);
          float eyelet=1.-smoothstep(.0013,.0034,length(vec2((z+.315)*.47,h-.0046)));
          float tip=1.-smoothstep(.002,.009,length(vec2(z+.348,h+.007)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.597,.052,.016),tip*.94);
          diffuseColor.rgb*=1.-.712*max(eyelet,gap);
       }
       float shadow=0.;
       if(plumagePart<.5&&z>-.299){
         float eye=1.-smoothstep(.009,.021,length(wingRest.yz-vec2(.076,-.24)));
         float jaw=(1.-smoothstep(-.242,-.143,z))*(1.-smoothstep(.005,.062,wingRest.y));
         float breast=smoothstep(-.212,-.083,z)*(1.-smoothstep(.133,.225,z));
         // Estimate occlusion from the moving humerus, using the distance
         // below the wing plane. The shadow lifts on a high upstroke.
         float fall=abs(.046+sin(plumage.y)*(span-.046)-wingRest.y);
         float root=smoothstep(.047,.081,span)*breast;
         float upper=1.-smoothstep(.002,.095+.033*cos(plumage.y),fall);
         shadow=root*(.212+.43*upper)*(.88-.34*sin(plumage.y));
         float coat=.671+.649*contour.g+.249*(dust.b-.5)+.142*(dust.g-.5);
         float belly=1.-smoothstep(-.081,.016,wingRest.y);
         diffuseColor.rgb*=mix(coat,1.,eye)*(1.-.153*jaw-shadow);
         diffuseColor.rgb*=mix(vec3(1.),vec3(.764,.843,.924),breast*belly);
         diffuseColor.rgb+=vec3(.036,.043,.051)*eye*smoothstep(.077,.082,wingRest.y);
       }
       if(plumagePart>.5&&plumagePart<1.5){
         shadow=(1.-smoothstep(.069,.22,span))*(.487-.173*sin(plumage.y));
         diffuseColor.rgb*=1.-shadow;
       }
       float fineLobe=mix(.37*contour.b+.63*contour.g-.5,vane-.5,feather);
       float ridge=feather>.5?.000131:.000361;
       float nap=ridge*(fineLobe+.393*(dust.b-.5));
       totalEmissiveRadiance+=diffuseColor.rgb*vec3(.082,.107,.151)*(1.-barbDark);
       `)
       .replace('#include <normal_fragment_maps>',`
        vec3 fx=dFdx(-vViewPosition),fy=dFdy(-vViewPosition);
        vec3 rx=cross(fy,normal),ry=cross(normal,fx);
        float det=dot(fx,rx);
        vec3 bend=sign(det)*(dFdx(nap)*rx+dFdy(nap)*ry)/max(.00000001,abs(det));
        float b2=dot(bend,bend);
        if(b2>0.&&b2<.27)normal=normalize(normal-bend);
        float glancing=clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.);
       totalEmissiveRadiance+=vec3(.053,.069,.088)*pow(glancing,3.1)*(.46+.69*dust.g)*(1.-shadow);
       `)
   }

 }
 function batch(close){
   const g=anatomy(close)
   function attr(name){
     const a=new T.InstancedBufferAttribute(new Float32Array(flock.length*4),4)
     a.setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a
   }
   const mesh=new T.InstancedMesh(g,mat,flock.length)
   mesh.name=close?'银鸥 · 近处':'银鸥 · 远处'
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.frustumCulled=false;mesh.count=0;scene.add(mesh)
   return {mesh,bend:attr('bend'),trim:attr('trim')}
 }
 const high=batch(true),low=batch(false)
 const o=new T.Object3D()
 const flightCone=new T.Frustum(),viewGrid=new T.Matrix4(),image=new T.Vector3()
 // The tangent gives heading and climb. Lateral acceleration determines
 // the bank. Wing folding on recovery makes the upstroke less powerful.
 function flight(b,t){
   const w=b.speed,h=t*b.pace+b.p,a=b.a+w*t+.057*sin(.39*t+b.q)
   const C=cos(a),S=sin(a),v=w+.02223*cos(.39*t+b.q)
   const x=b.r*C,z=b.w*S,dx=-b.r*S*v,dz=b.w*C*v
   const y=b.y+b.rise*(.75*sin(h)+.22*cos(.76*t+b.q))
   const dy=b.rise*(.75*b.pace*cos(h)-.1672*sin(.76*t+b.q))
   const speed=Math.hypot(dx,dz),bank=Math.atan2(-b.r*b.w*v*v*v,9.81*speed)
   o.position.set(b.x+b.c*x+b.s*z,y,b.z+b.c*z-b.s*x)
   o.rotation.set(Math.atan2(dy,speed),Math.atan2(-b.c*dx-b.s*dz,b.s*dx-b.c*dz),bank,'YXZ')
 }
 function update(t,cam){
   high.mesh.count=low.mesh.count=0
   const lens=cam.isCamera?Math.max(.87,cam.projectionMatrix.elements[5]*.54):1
   if(cam.isCamera)flightCone.setFromProjectionMatrix(viewGrid.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   for(const b of flock){
     flight(b,t)
     const dist=o.position.distanceToSquared(cam.position)
     if(dist>810*810)continue
     // Keep the bird when only the mirror sees it. Use a generous screen
     // margin for its wings and for the motion between two water captures.
     if(cam.isCamera&&cam.position.y>0){
       const pruned=p=>flightCone.planes.some(plane=>plane.distanceToPoint(p)<-6.5)
       image.copy(o.position);image.y*=-1
       if(pruned(o.position)&&pruned(image))continue
     }
     const {mesh,bend,trim}=dist<(56*lens)**2?high:low,i=mesh.count++
     const cycle=t*b.cycle+b.q,phase=t*b.beat+b.p+.73*sin(.91*t+b.q)
     const gate=clamp((.32+.85*cos(cycle)+.23*sin(2.17*cycle))/.67,0,1)
     const flap=gate*gate*(3-2*gate),ease=sin(t*1.21+b.q)
     const recovery=flap*(.5+.5*cos(phase-.47))
     // The humerus leads the forearm, and the long primaries lag the wrist.
     const base=.185+.034*ease+flap*(.075+.71*sin(phase))
     const elbow=.129+.042*ease+flap*(.055+.80*sin(phase-.34))
     const tip=-.207+.067*ease+flap*(.075+.96*sin(phase-.86))-.23*recovery
     bend.setXYZW(i,base,elbow,tip,.035+.26*flap*cos(phase-.44))
     trim.setXYZW(i,.097*recovery,.077*ease-.12*flap*sin(phase),-.21*o.rotation.z,.17*flap)
     o.position.y-=flap*.048*sin(phase-.47)
     o.rotation.x+=.039+.024*flap*sin(phase-.58)
     o.rotation.z+=.043*ease+.038*sin(t*2.06+b.p)
     o.scale.setScalar(b.scale);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
   }
   for(const b of [high,low]){
     b.mesh.visible=b.mesh.count!==0
     b.mesh.instanceMatrix.needsUpdate=b.bend.needsUpdate=b.trim.needsUpdate=true
   }
 }
 // Sparse calls use the same world clock and gull routes as the mesh.
 const voices=flock.filter((b,i)=>i<2||i%4===1).map((b,i)=>({b,offset:1.38+3.772*i+1.5*sin(i),period:16.132+9.2*b.cycle}))
 update.sounds=(p,t,emit)=>{
   for(const {b,offset,period} of voices){
     const tick=Math.floor((t-offset)/period)*period+offset
     if(tick<=p||tick>t)continue
     flight(b,tick)
     emit('gull',o.position,.71+.167*cos(b.p))
   }
 }
 update.focus=t=>{
   flight(flock[0],t)
   return {position:o.position.clone(),forward:new V(0,0,-1).applyQuaternion(o.quaternion),bank:o.rotation.z}
 }
 return update
}
