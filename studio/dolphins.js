function makeDolphins(T,scene,ocean){
  const V=T.Vector3,pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos;
  const sat=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,t)=>a+(b-a)*t;
  const root=new T.Group();root.name='逐浪';scene.add(root);
  // Longitudinal sections, from the flukes through the melon to the rostrum.
  // Each section is [station, centre height, vertical radius, half-width].
  const profile=[
    [-1.63,.01,.019,.048],[-1.46,0,.075,.095],[-1.24,0,.107,.064],
    [-.98,.014,.159,.092],[-.67,.028,.212,.136],[-.36,.03,.262,.211],
    [0,.021,.318,.281],[.35,.009,.356,.313],[.63,.006,.341,.303],
    [.86,.011,.303,.271],[1.048,.011,.257,.218],[1.148,.008,.215,.179],
    [1.226,-.038,.153,.151],[1.278,-.092,.091,.115],[1.352,-.097,.076,.104],
    [1.563,-.081,.063,.071],[1.638,-.071,.049,.049],[1.667,-.063,.005,.009]
  ];
  const positions=[],colors=[],indices=[],reference=[];
  let region=0;
  const color=x=>new T.Color(x),ink=color(0x18212c),back=color(0x384351),
    flank=color(0x637986),silver=color(0xabb9bc),belly=color(0xe1e5e4);
  function add(x,y,z,col){
    positions.push(x,y,z);reference.push(x,y,z,region);colors.push(col.r,col.g,col.b)
  }
  // A ring sweep with cubic interpolation between stations.
  function sweep(rows,n,emit,flip=false,sub=2){
    let offset=positions.length/3;
    for(let i=0;i<=(rows.length-1)*sub;i++){
      let k=Math.min(rows.length-2,Math.floor(i/sub)),u=i/sub-k;
      let values=rows[k].map((b,j)=>{
        let a=rows[Math.max(0,k-1)][j],c=rows[k+1][j],d=rows[Math.min(rows.length-1,k+2)][j];
        return b+.5*u*((c-a)+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))
      });
      for(let j=0;j<n;j++){
        const q=j*tau/n;
        emit(values,cos(q),sin(q));
        if(!i)continue;
        let a=offset+(i-1)*n+j,b=offset+(i-1)*n+((j+1)%n);
        if(flip)indices.push(a,a+n,b,b,a+n,b+n);
        else indices.push(a,b,a+n,b,b+n,a+n)
      }
    }
  }
  sweep(profile,32,([x,y,h,w],u,v)=>{
    const mask=u+.11*sin(3.26*x+.4)+.21*Math.exp(-((x-.971)**2)/.055);
    let coat=ink.clone().lerp(back,sat((1-u)*1.88)).lerp(flank,sat((.78-u)*1.44));
    coat.lerp(silver,sat((.20-mask)*4.7)).lerp(belly,sat((-mask-.10)*6));
    if(x<-.59)coat.lerp(back,.54*sat(-x-.59));
    if(x>1.265)coat.lerp(u>.11?flank:belly,.56);
    if(x>.69&&x<1.265)coat.lerp(ink,.81*Math.exp(-((u+.06)**2)*34)*Math.exp(-((x-1.04)**2)*17));
    add(x,y+h*u,w*v,coat)
  });
  region=1;
  // Swept sickle-shaped dorsal fin. Its trailing edge turns back at the tip.
  sweep([[.244,-.113,.321,.063],[.332,-.088,.22,.054],[.437,-.12,.138,.038],
         [.56,-.192,.093,.026],[.669,-.28,.055,.012],[.712,-.353,.005,.003]],12,
    ([y,x,r,d],u,v)=>add(x+u*r,y,v*d,ink.clone().lerp(back,.42+.38*u)),true);
  for(const s of [-1,1]){
    region=2;
    sweep([[.17,.482,-.115,.177,.061],[.287,.471,-.169,.19,.05],[.423,.376,-.268,.133,.037],
      [.54,.218,-.345,.082,.028],[.603,.056,-.389,.034,.014],[.614,-.024,-.403,.004,.003]],12,
      ([z,x,y,w,d],u,v)=>add(x+u*w,y+v*d,z*s,ink.clone().lerp(flank,(1-v)*.33)),s<0);
    sweep([[0,-1.403,0,.129,.055],[.121,-1.464,.005,.186,.048],[.268,-1.521,.024,.163,.036],
      [.428,-1.607,.046,.104,.023],[.543,-1.7,.062,.052,.015],[.611,-1.79,.073,.004,.002]],12,
      ([z,x,y,w,d],u,v)=>add(x+u*w,y+v*d,z*s,ink.clone().lerp(flank,.22+.2*u+.14*v)),s<0);
    region=3;
    const dot=(cx,cy,cz,w,h,d,col)=>sweep([[-1,.03],[-.65,.736],[0,1],[.65,.736],[1,.03]],10,
      ([a,b],u,v)=>add(cx+a*w,cy+u*b*h,(cz+v*b*d)*s,color(col)),s<0,1);
    dot(1.002,-.034,.23,.065,.034,.011,0x313739);
    dot(1.008,-.034,.235,.044,.023,.009,0x15191f);
    dot(1.012,-.034,.237,.025,.021,.009,0x0b0f15);
    dot(1.021,-.026,.244,.006,.004,.003,0xe5f8ff);
    sweep([[1.114,-.037,.184],[1.21,-.088,.151],[1.318,-.104,.111],[1.495,-.094,.086],[1.628,-.08,.057]],6,
      ([x,y,z],u,v)=>add(x,y+.009*u,s*(z+.007*v),ink),s<0)
  }
  region=4;
  // Shallow crescent behind the melon. It shares the bending surface and
  // sits flush with the folded lip of the blowhole.
  sweep([[.669,.336,.007],[.694,.339,.03],[.721,.337,.046],[.768,.332,.016],[.783,.326,.003]],
   8,([x,y,z],u,v)=>add(x+(v*v)*.021,y+.007*u,v*z,ink));
  // Keep the subtle countershading, scars and freckles fixed to the
  // untranslated spine. The wet light lobe and view of the horizon move
  // independently, as the animal pitches into each new leap.
  const skin=new T.MeshPhongMaterial({vertexColors:true,specular:0x20282e,shininess:119,side:T.DoubleSide});
  if(globalThis.stock?.cetacea)skin.onBeforeCompile=shader=>{
    const facade=typeof districtSkins==='undefined'?null:districtSkins.get(scene);
    if(facade)facade.attach(shader,['reflection']);
    Object.assign(shader.uniforms,{swimmerHide:{value:globalThis.stock.cetacea},dolphinNight:shade});
    shader.vertexShader='attribute vec4 dolphinReference; varying vec4 marineRef; varying float animalSize;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      marineRef=dolphinReference;
      animalSize=length(modelMatrix[0].xyz);
    `);
    shader.fragmentShader='uniform sampler2D swimmerHide; varying vec4 marineRef; varying float animalSize; uniform float dolphinNight;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 rest=marineRef.xyz;
        float zone=marineRef.w;
        float ridge=mix(.011,-.099,smoothstep(1.111,1.312,rest.x))+.038*smoothstep(1.353,1.688,rest.x);
        float hump=atan(rest.z+1.e-6,rest.y-ridge);
        vec2 uv=zone<.5?vec2(rest.x*.947,hump*.31830989):vec2(rest.x,rest.z+rest.y*.937);
        uv+=animalSize*vec2(.478,.913);
        vec3 surf=texture2D(swimmerHide,uv).rgb;
        vec3 detail=texture2D(swimmerHide,uv*vec2(2.53,3.)).rgb;
        float pores=(surf.b-.5)*.74+(detail.b-.5)*.26;
        float burn=clamp(surf.g+.31*detail.g,0.,1.);
        if(zone<.5){
          float angle=cos(hump);
          float barrel=.013*sin(14.7*rest.x+.8)+.064*(surf.r-.5)+.024*(detail.r-.5);
          float curve=angle+.123*sin(3.26*rest.x+.4)+barrel;
          float meal=1.-smoothstep(-.468,.114,curve);
          float flank=1.-smoothstep(-.042,.355,curve);
          float forward=smoothstep(-.478,.124,rest.x);
          float canal=curve+.021+.142*sin(rest.x*2.63+.622);
          float stripe=(1.-smoothstep(.028,.104,abs(canal)))*(.39+.27*forward);
          float eyeDark=1.-smoothstep(.046,.137,length((rest.xy-vec2(1.012,-.031))*vec2(.466,1.)));
          float saddle=smoothstep(.14,.93,angle)*smoothstep(.09,.91,surf.r);
          vec3 back=mix(vec3(.032,.054,.072),vec3(.092,.124,.147),surf.r);
          vec3 silver=mix(vec3(.133,.181,.19),vec3(.288,.335,.343),surf.r);
          vec3 body=mix(back,silver,flank);
          body=mix(body,vec3(.534,.584,.568)*(.874+.315*detail.r),meal);
          body=mix(body,vec3(.059,.092,.124),stripe*.52);
          body*=1.-.519*saddle;
          float tip=smoothstep(1.183,1.337,rest.x);
          body=mix(body,mix(vec3(.528,.56,.521),back*.73,smoothstep(-.259,.148,angle)),tip);
          diffuseColor.rgb=mix(body,body*.227,eyeDark);
        }
        float age=smoothstep(.733,1.22,animalSize);
        float freckles=smoothstep(.101,.339,detail.g);
        float k=zone>2.5?0.:1.;
        vec3 tint=mix(vec3(.019,.021,.031),vec3(.461,.51,.52),smoothstep(.012,.235,rest.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,tint,k*(.057+.126*age)*freckles);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.421,.467,.455),k*burn*.183);
        diffuseColor.rgb*=1.+(.174*(detail.r-.5)+.191*pores)*k;
        float waterLevel=.71*surf.r+.16*detail.r+.18*pores;
        float filmMark=smoothstep(.218,.704,waterLevel);
        float rough=(.00042*(detail.b-.5)+.00131*(surf.b-.5)+.00042*burn)*k;
      `)
      .replace('#include <normal_fragment_maps>',`
        vec3 qx=dFdx(-vViewPosition),qy=dFdy(-vViewPosition);
        vec3 r=cross(qy,normal),s=cross(normal,qx);
        float d=dot(qx,r);
        vec3 slope=sign(d)*(dFdx(rough)*r+dFdy(rough)*s)*animalSize/max(.0000001,abs(d));
        float m=dot(slope,slope);
        if(m>.0000001&&m<.67)normal=normalize(normal-slope*.58);
      `)
      .replace('#include <lights_phong_fragment>',`
        #include <lights_phong_fragment>
        material.specularColor=vec3(.022,.024,.027)*(.632+filmMark*.61);
        material.specularShininess=127.+165.*filmMark;
      `)
      .replace('#include <opaque_fragment>',`
        vec3 refl=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        vec3 coat=mix(vec3(.063,.126,.152),vec3(.651,.832,.9),smoothstep(-.36,.294,refl.y));
        coat*=mix(vec3(1.),vec3(.116,.159,.246),dolphinNight);
        ${facade?'vec3 pt=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;coat=mix(coat,districtReflection(pt,refl,1.43),.717);':''}
        float fres=pow(max(0.,1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.)),3.16);
        outgoingLight+=(.0471+.677*fres)*coat*(.71+.473*filmMark);
        outgoingLight+=diffuseColor.rgb*mix(vec3(.061,.082,.12),vec3(.091,.161,.183),dolphinNight);
        outgoingLight+=vec3(.007,.018,.024)*(.617+.454*filmMark)*(.72+.44*fres);
        #include <opaque_fragment>
      `);
  };

  const pool=[],capacity=14;
  for(let i=0;i<capacity;i++){
    const g=new T.BufferGeometry();
    g.setIndex(indices);g.setAttribute('dolphinReference',new T.Float32BufferAttribute(reference,4));
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
    const mesh=new T.Mesh(g,skin);mesh.visible=false;mesh.frustumCulled=false;
    root.add(mesh);pool.push(mesh)
  }
  // Bend around the backbone, rotating individual cross sections along its
  // tangent. A travelling tail stroke is strongest during takeoff and re-entry.
  function bend(mesh,time,phase,j){
    const p=mesh.geometry.attributes.position,a=p.array;
    let arch=.123+.053*cos(pi*phase*.66),beat=8.25*time+j*1.82;
    const amp=.125+.17*phase*phase;
    for(let k=0;k<positions.length;k+=3){
      const x=positions[k],y=positions[k+1],z=positions[k+2];
      let f=Math.max(0,-x/1.79),q=beat+2.6*x,stroke=amp*f*f;
      let Y=-arch*x*x+stroke*sin(q);
      let dy=-2*arch*x+2.6*stroke*cos(q)-amp*f*1.117*sin(q);
      let n=1/Math.sqrt(1+dy*dy);
      a[k]=x-y*dy*n-.01*x*x*x;
      a[k+1]=Y+y*n;
      a[k+2]=z+.038*f*f*sin(q+.6);
      if(reference[Math.floor(k/3)*4+3]===2){
        const outer=sat((Math.abs(z)-.209)*2.47),side=Math.sign(z);
        a[k+1]+=outer*(x<-.58?.081*sin(q+.51)-.091*phase:.084*sin(beat*.483+side*.513)-.043*phase);
        a[k]-=outer*.033*cos(beat*.474+x);
      }
    }
    p.needsUpdate=true;mesh.geometry.computeVertexNormals()
  }
  // Shared drop pool for spray and the fine beads peeling off a wet tail.
  let seed=4604;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const droplets=Array.from({length:124},()=>[random()*tau,random(),random(),random(),random()]);
  // A single stream for ballistic drops, diffuse spray and small patches of
  // aerated water. Shake up the existing seeds instead of consuming any new
  // random values, so each school keeps its original route and timetable.
  const limit=5600,up=new V(0,1,0),screen=new T.Vector4();
  const buffer=n=>new T.BufferAttribute(new Float32Array(n*limit),n).setUsage(T.DynamicDrawUsage);
  const foamGeo=new T.BufferGeometry(),xyz=buffer(3),beads=buffer(4),flightVec=buffer(3);
  foamGeo.setAttribute('position',xyz);
  foamGeo.setAttribute('beads',beads);
  foamGeo.setAttribute('flightVec',flightVec);
  const pixels={value:540},shade={value:0};
  const spume=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{uPixels:pixels,uNight:shade,uChop:{value:ocean.waveTile||null}},
    vertexShader:`
      attribute vec4 beads;
      attribute vec3 flightVec;
      uniform float uPixels;
      varying vec4 motif;
      varying vec2 axis;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        float f=projectionMatrix[1][1]*uPixels/max(.2,-mv.z);
        float px=beads.x*f;
        float width=max(.95,px),size=width;
        float stretch=1.;
        axis=vec2(0.,1.);
        if(beads.z>.5){
          // Exposure is short at the crest, lengthening as drops fall away.
          vec3 v=mat3(modelViewMatrix)*flightVec;
          vec2 d=(v.xy+mv.xy*v.z/max(.2,-mv.z))*vec2(1.,-1.);
          float travel=length(d);
          if(travel>.001)axis=d/travel;
          size+=min(width*3.6,f*travel*.0133);
          stretch=size/width;
        }else if(beads.z<-.5){
          // Foreshorten the foam to a patch in the local water plane.
          vec3 normal=mat3(modelViewMatrix)*vec3(0.,1.,0.);
          vec2 v=normal.xy*vec2(1.,-1.);
          if(length(v)>.001)axis=normalize(v);
          stretch=1./max(.26,abs(dot(normal,normalize(mv.xyz))));
        }
        float distanceFade=1.-smoothstep(144.,440.,-mv.z);
        motif=vec4(beads.y*min(1.,px)*distanceFade,beads.zw,stretch);
        gl_PointSize=clamp(size,1.,109.);
      }`,
    fragmentShader:`
      uniform float uNight;
      uniform sampler2D uChop;
      varying vec4 motif;
      varying vec2 axis;
      void main(){
        vec2 disk=gl_PointCoord*2.-1.;
        vec2 uv=vec2(dot(disk,vec2(axis.y,-axis.x)),dot(disk,axis));
        if(motif.y>.5)uv.x*=motif.w;
        if(motif.y<-.5)uv.y*=motif.w;
        float r=length(uv);
        float mask=(1.-smoothstep(.68,1.,r))*motif.x;
        vec3 color;
        if(motif.y>.5){
          float glint=1.-smoothstep(.025,.64,abs(uv.x+.23));
          mask*=(.4+.59*glint)*(1.-smoothstep(.27,1.,r));
          color=mix(vec3(.32,.65,.85),vec3(1.25,1.33,1.44),.28+.65*glint);
        }else{
          vec4 micro=texture2D(uChop,uv*.131+vec2(motif.z,.55*motif.z));
          float lace=smoothstep(.27,.72,.42*micro.x+.44*micro.y+.51*micro.w);
          float cloud=1.-smoothstep(.09,.99,r+.51*(micro.b-.45));
          mask*=cloud*(.08+.92*lace);
          color=mix(vec3(.074,.39,.54),vec3(.89,1.,1.06),.22+.74*lace);
        }
        color*=mix(vec3(1.),vec3(.25,.57,.87),uNight);
        gl_FragColor=vec4(color,mask);
        #include <colorspace_fragment>
      }`
  });
  const foam=new T.Points(foamGeo,spume);
  foam.frustumCulled=false;foam.name='逐浪 · 水花';root.add(foam);
  foam.onBeforeRender=renderer=>{
    renderer.getCurrentViewport(screen);pixels.value=.5*screen.w;spume.uniformsNeedUpdate=true;
  };
  let count=0;
  function bead(x,y,z,width,alpha,kind,grain,vx=0,vy=0,vz=0){
    if(count>=limit||alpha<.017||width<.005)return;
    xyz.setXYZ(count,x,y,z);beads.setXYZW(count,width,alpha,kind,grain);
    flightVec.setXYZ(count++,vx,vy,vz);
  }
  function drop(x,y,z,vx,vy,vz,r){
    bead(x,y,z,r*1.18,.89,1,0,vx,vy,vz);
  }
  const height=(x,z,t)=>ocean.surface(x,z,t);
  function splash(now,dt,pt,dir,land,scale,j,distance){
    if(dt<0||dt>2.16)return;
    const force=(land?1.05:.83)*Math.min(1,scale/.87);
    const life=1-dt/2.16,rise=sat(dt*13),phase=pt.x*.31+pt.z*.51+j*1.983;
    const step=distance>155?6:distance>84?3:distance>57?2:1;
    for(let i=0;i<droplets.length;i+=step){
      const [a,b,c,d,l]=droplets[(i+31*j)%droplets.length];
      const px=cos(a+phase),pz=sin(a+phase),along=px*dir.x+pz*dir.z;
      // Entrained air breaks into little islands. Cut away sections of the
      // expanding arc and pull its leading edge in the direction of travel.
      const gaps=.59+.41*sin(4*a+j*1.65+.59*sin(phase))+.19*cos(7*a+phase);
      const patch=sat(gaps-.27*dt+.27*b);
      if(patch>.1&&life>.08){
        const drift=Math.sqrt(dt)*scale,r=.14*scale+drift*(.59+.96*b+.38*c+.21*along);
        const shear=drift*(land?.65:-.25)+(.29-l*.58)*scale;
        const x=pt.x+r*px+dir.x*shear+.08*sin(1.47*dt+3*a);
        const z=pt.z+r*pz+dir.z*shear+.11*cos(.9*dt+a*4);
        const y=distance>155?pt.y+.03:height(x,z,now)+.038;
        const radius=(.28+.35*d+.24*l)*(1+.32*dt)*scale;
        const opacity=.88*rise*life*patch*sat((life-.08)*6);
        bead(x,y,z,radius,opacity,-1,c);
        if(i%3===0&&step===1)bead(x-.092*px,y+.01,z-.092*pz,radius*.48,.71*opacity,-1,b)
      }
      if(dt>1.28||distance>196)continue;
      // A low, wide fan behind the animal as it breaks out; a steeper,
      // forward-leaning shower as it returns. Every drop has its own apex.
      const age=dt-.165*b-.063*l;
      if(age<0)continue;
      const vy=(1.47+4.29*c*c)*force,r=(.56+2.97*d)*(1-.28*c);
      const advect=(land?1.68:-.87)*(.34+l);
      const vx=px*r+dir.x*advect,vz=pz*r+dir.z*advect;
      const x=pt.x+vx*age+.14*px,z=pt.z+vz*age+.14*pz;
      const y=pt.y+(vy-4.905*age)*age;
      const fade=sat(1.21-age)*sat((vy*.202+.031-age)*7);
      if(fade<.024)continue;
      bead(x,y,z,(.017+.048*l*l)*scale,.94*fade,1,b,vx,vy-9.81*age,vz);
      if(age<.64&&step<6){
        const thickness=(.21+.31*d+.19*c)*scale;
        const alpha=fade*sat(1.18-age*2.15);
        bead(x,y,z,thickness,.38*alpha,0,d);
        if(step===1&&i%2===0)bead(x-.08*vx,y-.04*vy,z-.08*vz,thickness*.74,.28*alpha,0,l);
      }
    }
  }
  // Fixed marine survey coordinates. Convert each home to world space once.
  const gravity=9.81,radius=870;
  const survey=(u,d)=>new V((radius+d)*cos(u/radius)-radius,0,-(radius+d)*sin(u/radius));
  const reefs=(typeof makeGarden==='function'?makeGarden.sites||[]:[]).map(([u,d])=>survey(u,d));
  for(const u of wharves)for(let n=-28;n<=28;n+=14)for(let d of [-6,-16,-26,-36])reefs.push(survey(u+n,d))
  const waters=[
    [-96,26],[68,-44],[243,36],[386,-82],[527,44],[669,-32],[852,41],
    [1010,-33],[1114,62],[1286,34],[1468,-52],[1624,34],[1762,-76],
    [1958,42],[2161,67],[2296,-39],[2490,31],[2710,-94],[2855,45],
    [3015,-55],[3140,37],[3378,64],[3518,-52],[3694,34],[3838,-36],
    [4026,40],[4194,-52],[4391,-43],[4511,34],[4696,64],[4863,-44],
    [5006,37],[5176,-36],[5287,82],
    // Schools feeding in the bay and outside the belt of harbour platforms.
    [182,-181],[645,-295],[1188,-515],[1492,-238],[2002,-386],[2578,-275],
    [3225,-304],[3517,-553],[3991,-198],[4620,-448],[4844,-209],[5391,-292],
    [132,516],[721,611],[1029,494],[1702,544],[2262,563],[2861,540],
    [3210,620],[3760,494],[4110,543],[4550,592],[5167,499]
  ];
  const schools=waters.map(([u,d],i)=>{
    d=d>400?Math.max(617,d):Math.max(-154,Math.min(52,d));
    const a=u/radius;
    return {index:i,home:survey(u,d),east:new V(cos(a),0,-sin(a)),north:new V(-sin(a),0,-cos(a)),
      along:17+random()*10,across:Math.min(16,Math.abs(d)-17,9+random()*8),
      phase:tau*random(),omega:(.182+random()*.117)*(random()<.5?1:-1),
      period:i?19.2+9.7*random():22.3,epoch:i?random()*21:3.27,slot:NaN,leaps:[]}
  });
  // Different eccentric orbits with a slowly precessing figure-eight. At a
  // breach the animal leaves its submerged course on a ballistic tangent.
  function path(h,t){
    const a=h.phase+t*h.omega+.23*sin(.37*t+h.phase);
    const b=a*1.86+.51*h.phase+.36*sin(.13*t);
    return h.home.clone().addScaledVector(h.north,h.along*sin(a))
      .addScaledVector(h.east,h.across*cos(b))
  }
  function flight(h,j,apex,point,dir,speed,half,scale){
    marineLife.steer(point,dir,speed*(half+.37),apex);
    const start=point.clone().addScaledVector(dir,-speed*half);
    const end=point.clone().addScaledVector(dir,speed*half);
    // Keep both endpoints and the intervening chord in open water.
    for(const p of [start,point,end]){
      if(Math.abs(Math.hypot(p.x+radius,p.z)-radius)<5.6||
         !marineLife.clear(p.x,p.z,5.8)||reefs.some(reef=>p.distanceToSquared(reef)<12*12))return;
    }
    // A tight turn can bring two tangents together. Use closest approach
    // over the overlapping parts of the flights to let one stay submerged.
    for(const other of h.leaps){
      const lag=apex-other.apex,until=Math.min(half,other.half-lag);
      if(until< -half)continue;
      const relative=point.clone().sub(other.centre).addScaledVector(other.dir,-other.speed*lag);
      const drift=dir.clone().multiplyScalar(speed).addScaledVector(other.dir,-other.speed);
      const nearest=Math.max(-half,Math.min(until,-relative.dot(drift)/(drift.lengthSq()+1e-10)));
      if(relative.addScaledVector(drift,nearest).lengthSq()<2.55**2)return;
    }
    start.y=height(start.x,start.z,apex-half);
    end.y=height(end.x,end.z,apex+half);
    h.leaps.push({centre:point,start,end,dir,speed,half,apex,scale,j,
      up:apex-half-.005,down:apex+half-.083})
  }
  // A single opening encounter in the eastern shallows. The second pair
  // turns out to sea behind the first two, in the opposite direction.
  function opening(h){
    const marks=[
      [3.27,-104.014,11.94,-.884,.468,7.54,.736,1.14],
      [3.64,-104.998,16.69,-.864,.503,6.95,.682,1.05],
      [4.71,-88.042,16.19,.824,-.566,6.95,.706,1.04],
      [5.12,-87.234,11.97,.970,.243,6.49,.612,.89]
    ];
    marks.forEach(([apex,u,d,vx,vn,speed,half,size],j)=>{
      const a=u/radius,dir=new V(vx*cos(a)-vn*sin(a),0,-vx*sin(a)-vn*cos(a)).normalize();
      flight(h,j,apex,survey(u,d),dir,speed,half,size)
    })
  }
  // Random access by world time. Hash each bout separately so its formation
  // is identical after a seek, out-of-order render or any amount of culling.
  function formation(h,n){
    if(h.slot===n)return h.leaps;
    h.slot=n;h.leaps=[];
    if(h.index===0&&n===0){opening(h);return h.leaps}
    let state=(Math.imul(n+13,0x85ebca6b)^Math.imul(h.index+509,0x27d4eb2d))>>>0;
    const roll=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
    const first=h.epoch+n*h.period+(roll()-.5)*7.2;
    const chance=roll(),members=chance<.19?1:chance<.59?2:chance<.87?3:4;
    const shape=roll(),skim=roll()<.18;
    const tangent=path(h,first+.06).sub(path(h,first-.06)).normalize();
    const normal=new V(-tangent.z,0,tangent.x);
    let apex=first;
    for(let j=0;j<members;j++){
      if(j)apex+=.27+roll()*.49+(shape>.68&&j===2?.45:0);
      const centre=path(h,apex).addScaledVector(normal,(j-(members-1)*.5)*3.95);
      const dir=path(h,apex+.06).sub(path(h,apex-.06)).normalize();
      let turn=(roll()-.5)*.29;
      if(shape>.77&&j%2)turn+=pi+.18;
      else if(shape<.33)turn+=.21*(j-(members-1)*.5);
      dir.applyAxisAngle(up,turn);
      const half=skim?.31+.17*roll():.49+.295*roll();
      flight(h,j,apex,centre,dir,5.95+roll()*2.03,half,.81+.31*roll())
    }
    return h.leaps
  }
  // A bout spans at most [-4.8,+9.4] seconds around its nominal date.
  const slot=(h,t)=>Math.floor((t-h.epoch+7)/h.period);
  function drawAnimal(mesh,event,t,distance){
    const {start,end,dir,half,speed,centre,scale,j,apex}=event,age=t-apex;
    mesh.visible=true;mesh.scale.setScalar(scale);
    const phase=age/half,lift=gravity*.5*(half*half-age*age);
    mesh.position.copy(centre).addScaledVector(dir,age*speed);
    mesh.position.y=lift+lerp(start.y,end.y,(phase+1)*.5);
    const pitch=Math.atan2(-gravity*age+(end.y-start.y)/(2*half),speed)-.018;
    mesh.rotation.set(.18*sin(phase*2.03+j*2.87),Math.atan2(-dir.z,dir.x),pitch,'YZX');
    bend(mesh,age,phase,j);
    if(distance>75)return;
    for(let i=0;i<49;i++){
      const [a,b,c,e]=droplets[(i+j*23)%droplets.length],elapsed=age+half-.18-b*.51;
      if(elapsed<0||elapsed>.76)continue;
      const u=age-elapsed,h=gravity*.5*(half*half-u*u),q=Math.atan2(-gravity*u,speed);
      // Shed beads from the two fluke edges at the height of the travelling
      // animal over the wave. Include its forward speed in the shutter smear.
      const waterline=lerp(start.y,end.y,.5*(u/half+1));
      const carry=speed*(.45+.29*c),side=(i%2?1:-1)*(.18+.38*b)*scale;
      const dx=u*speed+elapsed*carry-1.52*scale*cos(q);
      const impulse=.97*e-.13*gravity*u;
      const y=waterline+h-scale*(1.52*sin(q)+.32*cos(q))+elapsed*(impulse-4.905*elapsed);
      const lateral=side+elapsed*.61*sin(a);
      drop(centre.x+dir.x*dx-dir.z*lateral,y,centre.z+dir.z*dx+dir.x*lateral,
        dir.x*carry,impulse-gravity*elapsed,dir.z*carry,(.015+.028*c)*scale*sat(1.27-elapsed))
    }
  }
  const active=[],view=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Sphere(new V(),12);
  function update(t,cam){
    count=0;active.length=0;shade.value=scene.userData?.skyCycle?.night||0;
    view.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    for(const h of schools){
      if(h.home.distanceToSquared(cam.position)>500*500)continue;
      for(const e of formation(h,slot(h,t))){
        if(t<e.up-.39||t>e.down+2.16||e.centre.distanceToSquared(cam.position)>450*450)continue;
        bounds.center.copy(e.centre);
        if(view.intersectsSphere(bounds))active.push(e)
      }
    }
    if(active.length>capacity)active.sort((a,b)=>a.centre.distanceToSquared(cam.position)-b.centre.distanceToSquared(cam.position));
    for(const mesh of pool)mesh.visible=false;
    const used=Math.min(capacity,active.length);
    root.visible=used>0;
    for(let i=0;i<used;i++){
      const e=active[i],distance=e.centre.distanceTo(cam.position);
      const spraySize=e.scale*Math.min(1,e.half/.57);
      splash(t,t-e.up,e.start,e.dir,false,spraySize,e.j,distance);
      splash(t,t-e.down,e.end,e.dir,true,spraySize,e.j+1,distance);
      if(Math.abs(t-e.apex)<e.half+.37)drawAnimal(pool[i],e,t,distance)
    }
    foam.visible=count>0;
    if(foam.visible){
      for(const attr of [xyz,beads,flightVec]){
        attr.clearUpdateRanges?.();
        attr.addUpdateRange?.(0,count*attr.itemSize);
        attr.needsUpdate=true;
      }
      foamGeo.setDrawRange(0,count)
    }
  }
  update.observe=function(t){
    let best=Infinity,shot;
    for(const h of schools){
      const n=slot(h,t)
      for(let i=n;i<=n+1;i++){
        const group=formation(h,i).filter(e=>e.apex>t+.66)
        if(!group.length)continue
        const e=group[0],score=Math.abs(e.apex-t-1.8)-.54*group.length-.24*e.half
        if(score>=best)continue
        const aim=new V()
        for(const member of group)aim.add(member.centre)
        aim.multiplyScalar(1/group.length);aim.y=1.08
        const side=new V(e.dir.z,0,-e.dir.x).normalize()
        const inside=Math.hypot(aim.x+radius,aim.z)<radius
        if((side.x*(aim.x+radius)+side.z*aim.z<0)!==inside)side.negate()
        // Keep the selected pod. Only move the viewer if a quay, mast,
        // bridge or reef interrupts this side of the shot.
        let eye
        for(const offset of [1,-1,.76,-.76]){
          const p=aim.clone().addScaledVector(side,offset*(21+1.7*group.length))
          if(!marineLife.clear(p.x,p.z,2.1))continue
          const mid=aim.clone().lerp(p,.5)
          if(!marineLife.clear(mid.x,mid.z,1.33))continue
          eye=p;break
        }
        if(!eye)continue
        eye.y=4.5
        shot={aim,eye,fov:36};best=score
      }
    }
    return shot
  }
  update.sounds=function(prev,t,emit){
    if(!Number.isFinite(prev)||!Number.isFinite(t)||t<=prev)return;
    for(const h of schools){
      const end=slot(h,t);
      for(let n=slot(h,prev);n<=end;n++)for(const e of formation(h,n)){
        const gain=sat(e.scale*e.half*1.27);
        if(prev<e.up&&t>=e.up)emit('up',e.start.clone(),gain*.83);
        if(prev<e.down&&t>=e.down)emit('down',e.end.clone(),gain)
      }
    }
  };
  return update
}
