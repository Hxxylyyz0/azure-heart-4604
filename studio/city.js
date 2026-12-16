function makeCity(THREE, scene) {
  const T=THREE, V=T.Vector3, pi=Math.PI,tau=pi*2, s=Math.sin,c=Math.cos;
  const root=new T.Group();
  root.name='苍星 · 都市核心';
  root.position.set(-870,0,0);root.rotation.y=Math.PI/2; scene.add(root);
  let seed=4600;
  const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),
        pick=a=>a[Math.floor(R()*a.length)], range=(a,b)=>a+R()*(b-a);

  const white=0xfeffff, warm=0xfff4d8, pearl=0xd4edff, blue=0x4286ad, dark=0x0a325a, alloy=0x92b1c5,
        cyan=0x62faff, sun=0xffcd68, teal=0x169fb5;
  const glass=[0xe1ffff,0x96e8ff,0xdfdfff,0xdbffff,0x95c2ec,0xfefeff,0xb1ffd6];
  // Reserve the same 48 draws as the old window swatches. The parcel
  // schedule, tree distributions and service geometry stay reproducible.
  for(let i=0;i<48;i++)R()
  const skin=typeof citySkin==='function'?citySkin(T,scene):null
  let batches=[0,1,2,3,4].map(i=>({
    p:[],n:[],uv:[],col:[],idx:[],
    material:i===4?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):
      new T.MeshLambertMaterial({vertexColors:true,side:T.FrontSide})
  }))
  const lamps={value:0},midnight={value:0}
  let classroom=-1,stoneware=-1,schoolBrief=null,nearFurniture=false
  for(let j=1;j<=3;j++){
    const facade=batches[j].material
    facade.onBeforeCompile=shader=>{
      if(!skin)return
      skin.attach(shader,['glass'])
      // The sea-facing probes contain the wrong near-field in a courtyard.
      // Intersect the reflected ray with the actual cylindrical guideway,
      // including all six platforms and both moving train directions.
      shader.uniforms.ccHeads=lineHeads
      shader.fragmentShader='uniform vec2 ccHeads;\n'+shader.fragmentShader
        .replace('float distanceToEye=length(eye);',`
        float distanceToEye=length(eye);
        vec2 college=p.xz+vec2(870.,.0);
        float cr=length(college);
        if(cr>127.&&cr<209.){
          float side=dot(college,ray.xz),A=max(.00001,dot(ray.xz,ray.xz));
          float t=(sqrt(max(.0,side*side+A*(221.*221.-cr*cr)))-side)/A;
          float groundDist=(p.y-6.49)/max(.0001,-ray.y);
          float light=1.-.93*uDistrictNight;
          vec3 low=mix(vec3(.078,.114,.147),vec3(.075,.113,.067),step(.0,-ray.y))*light;
          float humidity=smoothstep(-.1,.31,ray.y);
          vec3 screenSky=mix(vec3(.13,.234,.38),vec3(.28,.516,.794),humidity)*light;
          screenSky=mix(screenSky,vec3(.29,.161,.146),uDistrictTwilight*.67*light);
          environment=mix(mix(low,screenSky,humidity),environment,clamp(.264+.55*humidity,.0,.79));
          // The plaster, lawn, and promenade are ground-level occluders.
          if(ray.y<-.005){
            vec3 q=p+ray*groundDist;
            vec2 box=q.xz+vec2(870.,.0);
            float phase=(floor((atan(-box.y,box.x)+3.14159265)*.95492966)+.5)*1.04719755-3.14159265;
            vec2 rel=vec2(dot(box,vec2(-sin(phase),-cos(phase))),dot(box,vec2(cos(phase),-sin(phase)))-165.);
            float grass=(1.-smoothstep(38.,42.,abs(rel.x)))*(1.-smoothstep(21.7,26.3,abs(rel.y)))
                  *smoothstep(4.,7.,abs(rel.x))*smoothstep(1.3,2.9,abs(rel.y-19.45));
            vec3 paving=mix(vec3(.17,.166,.138),vec3(.049,.111,.034),grass);
            vec3 gap=mix(paving,vec3(.094,.132,.167),smoothstep(3.,49.,groundDist));
            environment=mix(environment,gap*light,1.-smoothstep(8.,58.,groundDist));
          }
          if(t<132.){
            vec2 hit=college+t*ray.xz;
            float y=p.y+ray.y*t;
            float angle=atan(-hit.y,hit.x);
            float d=abs(mod(angle,1.04719755)-.52359877)*221.;
            float station=1.-smoothstep(29.,33.,d);
            float deck=1.-smoothstep(.67,1.23,abs(y-19.42));
            float edge=station*(1.-smoothstep(.31,.72,abs(y-25.44)));
            float pier=abs(fract(angle*7.63943727)-.5)*28.93;
            float pillar=(1.-smoothstep(.56,1.42,pier))*(1.-smoothstep(18.,19.,y))*smoothstep(5.,7.,y);
            vec2 along=abs(fract((vec2(angle)-ccHeads)*.47746483+.5)-.5)*462.86;
            float rolling=1.-smoothstep(27.9,31.52,min(along.x,along.y));
            float cab=rolling*(1.-smoothstep(1.41,2.,abs(y-21.93)));
            float engines=(1.-smoothstep(.49,.94,abs(y-22.19)))*cab;
            float glassBody=station*(1.-smoothstep(1.4,2.34,abs(y-22.29)));
            float skin=max(max(edge,max(pillar,deck)),max(cab,glassBody*.54));
            float tint=1.-smoothstep(.05,.224,abs(y-19.43));
            vec3 bridge=mix(vec3(.094,.13,.172),vec3(.364,.403,.42),max(pillar,cab));
            bridge=mix(bridge,vec3(.031,.104,.135),engines);
            float strut=1.-smoothstep(.037,.092,abs(fract(d/2.26)-.5));
            bridge=bridge*light+vec3(.048,.177,.18)*tint+vec3(.42,.351,.21)*uDistrictTwilight*(glassBody*.33+engines*.92)*(1.-strut);
            environment=mix(environment,bridge,skin*(1.-smoothstep(103.,132.,t))*.94);
          }
        }
        `)
        .replace('vec3 interiorLight=mix(daylight,','if(cr>127.&&cr<209.)daylight*=1.62;\nvec3 interiorLight=mix(daylight,')
      shader.uniforms.uPaneStyle={value:j+1}
      const vary='varying vec2 paneUV; varying vec3 paneWorld;\n'
      shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       paneWorld=(modelMatrix*vec4(transformed,1.)).xyz;
       paneUV=uv;
      `)
      shader.fragmentShader='uniform float uPaneStyle;\n'+vary+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
       #include <emissivemap_fragment>
       vec3 frameNormal=normal;
       float radial=length(paneWorld.xz+vec2(870.,0.));
       if(radial>127.&&radial<209.){
         vec3 flatPane=cross(dFdx(vViewPosition),dFdy(vViewPosition));
         flatPane*=inversesqrt(max(1.e-20,dot(flatPane,flatPane)));
         frameNormal=normalize(mix(normal,flatPane*sign(dot(flatPane,normal)),.748));
       }
       districtGlass(paneWorld,frameNormal,vViewPosition,paneUV,uPaneStyle,diffuseColor.rgb,totalEmissiveRadiance);
       totalEmissiveRadiance+=districtLight(paneWorld)*.09;
      `)
    }
  }
  // Dappled leaves baked at start-up. The larger sprays are built from
  // crossing transparent planes nestled along each fork of the tree.
  function fronds(){
    const el=document.createElement('canvas'); el.width=el.height=256;
    const g=el.getContext('2d'),state=seed;
    const palette=['#06546b','#047268','#07966f','#0dbb83','#29d589','#67e499','#aaef80','#eeffae'];
    function dab(x,y,l,a,k){
      g.fillStyle=palette[Math.min(7,Math.max(0,Math.floor(k)))];
      g.beginPath();g.ellipse(x,y,l,l*.54,a,0,tau);g.fill();
    }
    for(let i=0;i<46;i++){
      let a=R()*tau,d=R()**.55;
      let x=120+93*d*s(a),y=136+78*d*c(a)+13*s(2*a),r=range(18,43);
      let k=(230-y)/40+range(-1,1);
      dab(x,y,r*.94,s(a)*.55,k-1);
      for(let j=0;j<110;j++){
        let b=R()*tau,e=R()**.52,v=x+e*r*c(b),w=y+r*.94*e*s(b);
        dab(v,w,range(2,9),range(-1.3,.65),k-1+(y-w)*.066+(v-x)*.021+R()*1.5);
      }
    }
    seed=state;
    const map=new T.CanvasTexture(el); map.colorSpace=T.SRGBColorSpace;
    return map;
  }
  batches.push({p:[],n:[],uv:[],col:[],idx:[],material:new T.MeshBasicMaterial({
    map:fronds(),alphaTest:.38,side:T.DoubleSide,vertexColors:true
  })});
  batches[5].material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      if(vColor.r>.29&&vColor.g<.04){
        diffuseColor.rgb=(.089+diffuseColor.g*1.51)*vec3(.97,.37,.54)*diffuse*vColor.r;
      }else{
        #include <color_fragment>
      }
    `)
  }
  if(typeof bayFlora==='function'){
    const brush=batches[5].material
    bayFlora(T,scene,brush,'city')
    const shadePlant=brush.onBeforeCompile
    // Botanical borders use the scanned fern and groundcover tiles of the
    // same wind-lit sheet. UV offsets are reserved only on low plantings.
    brush.onBeforeCompile=function(p,r){
      shadePlant.call(this,p,r)
      p.fragmentShader=p.fragmentShader.replace('vec2 fuv=vMapUv;',`
        vec2 fuv=vMapUv;
        float plantId=floor(fuv.x);
        float dwarf=step(1.5,plantId);
        if(dwarf>.5)fuv.x=(fract(fuv.x)-.125)*1.333333;
      `).replace('vec2 branchCoord=',`
        if(dwarf>.5)atlasIndex=plantId==15.?2.:plantId;
        vec2 branchCoord=`).replace('sprig*=tint;',`
        if(dwarf>.5){
          if(plantId==15.){
            float flower=smoothstep(.008,.135,canopy.r-canopy.g);
            vec3 petals=(.26+1.21*canopy.r*canopy.r)*vColor.rgb;
            sprig=mix(sprig*vec3(.59,1.12,.34),petals,flower);
          }else sprig*=mix(vec3(.69,.95,.71),vColor.rgb,.37);
          sprig*=.47+.81*smoothstep(.06,.85,fuv.y);
        }else sprig*=tint;
      `)
    }
  }
  function herb(x,y,z,w,h,d,f,spin,code=15){
    const p=pt(x,y,z)
    for(let k=0;k<3;k++){
      q.setFromEuler(new T.Euler(k===2?1.38:.06+.15*k,spin+k*1.35,0,'YXZ'))
      add(leafPlane,p,q,k===1?d:w,k===2?d*.93:h,1,f,5,code,1,.73)
    }
  }
  const cache=new Map(), colors=new Map();
  function color(value){
    if(!colors.has(value)) colors.set(value,new T.Color(value));
    return colors.get(value);
  }
  function shape(id,create){
    if(!cache.has(id))cache.set(id,create());
    return cache.get(id);
  }
  const up=new V(0,1,0), q=new T.Quaternion(), qa=new T.Quaternion(), 
        m=new T.Matrix4(), nm=new T.Matrix3(), v=new V(), sc=new V();
  let ox=0,oz=0,cs=1,sn=0,yaw=0;
  function site(a=0,r=0){
    yaw=a; sn=s(a); cs=c(a); ox=sn*r; oz=cs*r; qa.setFromAxisAngle(up,a);
  }
  function pt(x,y,z){return new V(ox+x*cs+z*sn,y,oz-x*sn+z*cs)}
  function add(geo, center, quat, width,height,depth, paint, mat=0, u=1,w=1,ao=.72) {
    let mark
    if(classroom>=0&&mat<=0){
      mark=schoolStock(geo,center,width,height,depth,paint,mat)
      mat=stoneware
    }
    const near=schoolBrief&&classroom>=0&&(nearFurniture||
      (mat===5&&u>=2&&Math.max(width,height)<.926))
    const b=(near?schoolBrief:batches)[mat],off=b.p.length/3,attr=geo.attributes,ch=color(paint);
    if(!b.parts)b.parts=[]; b.parts.push(b.idx.length)
    m.compose(center,quat,sc.set(width,height,depth)); nm.getNormalMatrix(m);
    for(let i=0;i<attr.position.count;i++){
      v.fromBufferAttribute(attr.position,i);
      const a=ao+(1-ao)*Math.min(1,Math.max(0,v.y+.5));
      v.applyMatrix4(m); b.p.push(v.x,v.y,v.z);
      v.fromBufferAttribute(attr.normal,i).applyNormalMatrix(nm); b.n.push(v.x,v.y,v.z);
      b.col.push(ch.r*a,ch.g*a,ch.b*a);
      if(mat===stoneware){
        b.uv.push(mark+.125+.75*attr.uv.getX(i),classroom+.125+.75*attr.uv.getY(i))
      }else if(mat>0&&mat<4){
        const section=geo===cube?Math.floor(i/4):0
        const cols=geo===cube?Math.max(1,Math.round((i<8?depth:width)/2.04)):u*4
        b.uv.push(attr.uv.getX(i)*cols+((Math.floor(center.x)+section*5)&15),
          attr.uv.getY(i)*w*2+(Math.floor(center.z)&15))
      }else if(mat===5&&u>=2)b.uv.push(u+.125+attr.uv.getX(i)*.75,attr.uv.getY(i));
      else if(mat!==0&&mat!==4)b.uv.push(attr.uv.getX(i)*u,attr.uv.getY(i)*w);
    }
    if(geo.index)for(let i of geo.index.array)b.idx.push(i+off);
    else for(let i=0;i<attr.position.count;i++)b.idx.push(i+off);
  }
  const cube=new T.BoxGeometry(1,1,1);
  const leafPlane=new T.PlaneGeometry();
  function leaves(p,w,h,tint=0xffffff,angle=R()*pi){
    for(let j=0;j<2;j++){
      q.setFromEuler(new T.Euler(range(-.49,.49),angle+j*pi/2,range(-.25,.25),'YXZ'));
      add(leafPlane,p,q,w,h,1,tint,5,1,1,.74);
    }
  }
  function box(x,y,z,w,h,d,f,mat=0,a=0,ao=.72){
    add(cube,pt(x,y+h/2,z),a?q.setFromAxisAngle(up,yaw+a):qa,w,h,d,f,mat,
      Math.max(.5,Math.round((w+d)/8)/2), Math.max(.5,Math.round(h/3.2)/2),ao);
  }
  function drum(x,y,z,r,h,f,n=16,top=1,mat=0,ao=.76){
    const geo=shape('c'+n+'/'+top,()=>new T.CylinderGeometry(top,1,1,n));
    add(geo,pt(x,y+h/2,z),qa,r,h,r,f,mat,Math.ceil(r*.8),Math.ceil(h/3.6)*.5,ao);
  }
  function puff(x,y,z,w,h,d,f,detail=0,ao=.45){
    const tone=color(f)
    if(w*d>=1.16&&tone.g>tone.r*1.23&&tone.g>tone.b){
      const tint=tone.g>.36?0xafd58c:tone.b>.108?0x78aeb6:0x86b489
      return crownCluster(x,y,z,w*1.123,h*.985,d*1.94,tint)
    }
    if(y<9&&detail===0){
      const planted=tone.g>tone.r*1.25&&tone.g>tone.b,spin=R()*tau
      return herb(x,y,z,1.16*w,1.42*h,1.19*d,f,spin,planted?(spin>3?8:9):15)
    }
    const geo=shape('p'+detail,()=>new T.IcosahedronGeometry(.5,detail));
    add(geo,pt(x,y,z),q.setFromAxisAngle(up,R()*tau),w,h,d,f,0,1,1,ao);
  }
  function joint(a,b,r,f,top=1,n=6,mat=0){
    const v=b.clone().sub(a),h=v.length();
    const geo=shape('j'+n+'/'+top,()=>new T.CylinderGeometry(top,1,1,n,1,true));
    add(geo,a.clone().lerp(b,.5),q.setFromUnitVectors(up,v.normalize()),r,h,r,f,mat,1,1,.84);
  }
  function rod(x,y,z,X,Y,Z,r,f,top=1,n=6,mat=0){joint(pt(x,y,z),pt(X,Y,Z),r,f,top,n,mat)}
  const flares=[];
  function beacon(x,y,z){flares.push(...pt(x,y,z).toArray())}
  function garden(x,y,z,w){
    const f=pick([0xffda91,0xfffd74,0xd0db9b,0xe4ed61,0xc7e46b]);
    puff(x,y+w*.42,z,w*.88,w*.61,w*.74,0x438c4d);
    for(let i=0;i<7;i++)leaves(pt(x+range(-.38,.38)*w,y+w*range(.25,.83),z+w*range(-.31,.31)),w*.93,w*.8,f);
  }
  function ivy(x,y,z,w,h){
    for(let i=0;i<5;i++){
      const l=range(.27,1)*h;
      for(let j=0;j<5;j++){
        leaves(pt(x+w*(i/4-.5)+range(-.4,.4),y+.35-j*l*.22,z+range(0,.5)),w*(.68-j*.1),h*.58,0xeeef73,yaw);
      }
    }
  }

  // The control sections are specified bottom to top as y, x-offset, z-offset,
  // radii, twist and the heights of the two edges of each sloped floor plate.
  function loft(rows,f,mat=0,n=10,ao=.68){
    const geo=new T.CylinderGeometry(1,1,1,n,rows.length-1);
    const p=geo.attributes.position,uv=geo.attributes.uv,normal=geo.attributes.normal;
    const [first,last]=[rows[0],rows[rows.length-1]];
    for(let k=0;k<p.count;k++){
      const i=Math.round((.5+p.getY(k))*(rows.length-1));
      const [y,x,z,rx,rz,a=0,dx=0,dz=0]=rows[i],X=p.getX(k),Z=p.getZ(k);
      const Y=y+X*dx+Z*dz;
      p.setXYZ(k,x+rx*X*c(a)+rz*Z*s(a),Y,z+rz*Z*c(a)-rx*X*s(a));
      if(Math.abs(normal.getY(k))<.5)uv.setY(k,(Y-first[0])/(last[0]-first[0]));
    }
    geo.computeVertexNormals();
    add(geo,pt(0,0,0),qa,1,1,1,f,mat,Math.round((first[3]+first[4])*.438),
      Math.max(.5,Math.round((last[0]-first[0])/3.7)*.5),ao);
  }
  function place(x,z,a=0){site(a);ox=x;oz=z}
  function accent(x,y,z,w,h,d,f=cyan){box(x,y,z,w,h,d,f,4)}
  function mast(x,y,z,h){
    box(x,y,z,.92,h*.56,.88,alloy);
    rod(x,y+.55*h,z,x,y+h,z,.33,white,.28,5);
    accent(x,y+h-.63,z,.48,.77,.48,0xff9243);
    if(h>15)beacon(x,y+h,z);
  }
  function band(r,y,w,h,f,mat=0,n=96,start=0,end=tau){
    // Lane paint is a film on asphalt. Flat upper faces keep adjacent
    // segments tangent to the road instead of modelling thick white curbs.
    if(y>6.21&&y<6.24&&w<.19&&h<.03){
      const p=[],idx=[]
      for(let i=0;i<=n;i++){
        const a=start+(end-start)*(i/n),o=i*2
        for(let d of [-.5,.5])p.push(s(a)*(r+w*d),6.229,c(a)*(r+w*d))
        if(i<n)idx.push(o,o+1,o+3,o,o+3,o+2)
      }
      const paint=new T.BufferGeometry()
      paint.setAttribute('position',new T.Float32BufferAttribute(p,3))
      paint.setIndex(idx);paint.computeVertexNormals()
      add(paint,pt(0,0,0),qa,1,1,1,f,mat)
      return
    }
    const g=shape([r,y,w,h,n,start,end].join(),()=>new T.LatheGeometry(
      [[r-w/2,y],[r+w/2,y],[r+w/2,y+h],[r-w/2,y+h],[r-w/2,y]].map(v=>new T.Vector2(...v)),n,start,end-start));
    add(g,pt(0,0,0),qa,1,1,1,f,mat);
  }
  // A planted island sits directly under the root flare. Streets and building
  // sites are measured from the same six axes as the adjoining districts.
  site()
  const ground=6.12
  const envelopes=[],streetPaths=[]
  root.userData.envelopes=envelopes;root.userData.streets=streetPaths
  drum(0,-2,0,391.6,6.9,dark,180)
  drum(0,4.9,0,391.7,.5,alloy,180)
  const paving=document.createElement('canvas')
  paving.width=paving.height=256
  const pav=paving.getContext('2d')
  pav.fillStyle='#98b0bf';pav.fillRect(0,0,256,256)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    pav.fillStyle=['#abc3ce','#a7c1ce','#adc5d4'][(i*7+j*2)%3]
    pav.fillRect(1+64*i,1+64*j,63,63)
    for(let n of [-1,1])pav.fillRect(63+i*64,32+j*64+n*12,3,12)
  }
  pav.fillStyle='#7a9baa';pav.fillRect(124,124,8,8)
  const pavement=new T.CanvasTexture(paving);pavement.anisotropy=8
  pavement.colorSpace=T.SRGBColorSpace;pavement.wrapS=pavement.wrapT=T.RepeatWrapping
  batches.push({p:[],n:[],uv:[],col:[],idx:[],material:new T.MeshLambertMaterial({map:pavement,vertexColors:true})})
  add(new T.CylinderGeometry(1,1,1,180),pt(0,5.76,0),qa,391.7,.72,391.7,white,6,78,78)
  // Contact shading softens the transition from plazas to building plinths.
  const shadeCanvas=document.createElement('canvas')
  shadeCanvas.width=shadeCanvas.height=1536
  const shade=shadeCanvas.getContext('2d')
  shade.fillStyle='#fff';shade.fillRect(0,0,1536,1536)
  function footprint(x,z,rx,rz,depth=.38){
    const k=1536/783.4,u=768+k*(ox+x*cs+z*sn),v=768+k*(oz-x*sn+z*cs)
    shade.save();shade.translate(u,v);shade.rotate(-yaw);shade.scale(k*rx,k*rz)
    const gradient=shade.createRadialGradient(0,0,.22,0,0,1)
    for(const [r,o] of [[0,depth],[.5,depth*.8],[.78,depth*.45],[1,0]])gradient.addColorStop(r,'rgba(13,38,75,'+o+')')
    shade.fillStyle=gradient;shade.fillRect(-1,-1,2,2);shade.restore()
  }

  // This plan is painted onto the original plaza triangulation. Brick joints
  // and the promenade apron have separate scale and filtering, so long curves
  // stay smooth at height without coplanar meshes or hundreds of tile models.
  const walks=[249.13,284.45,322.57,357.81],wardStep=pi/6
  function streetPlan(){
    const atlas=document.createElement('canvas')
    atlas.width=atlas.height=1536
    const g=atlas.getContext('2d')
    g.fillStyle='#fefefe';g.fillRect(0,0,1536,1536)
    const scale=1536/783.4
    g.translate(768,768);g.scale(scale,scale)
    const stone='#dfd6c2',cream='#f8f3da',ochre='#e9b577',clay='#c78a63',
          trim='#867b73',shadow='#82a0aa',path='#f3e2bc',brick='#ce9f77',
          mint='#96bd76',leaf='#6ba371',herb='#b1ce77'
    function strip(r,w,ink){
      g.beginPath();g.arc(0,0,r,0,tau);g.strokeStyle=ink;g.lineWidth=w;g.stroke()
    }
    function pad(x,z,w,d,r,fill){
      const a=x-w*.5,b=z-d*.5
      g.fillStyle=fill
      if(!r){g.fillRect(a,b,w,d);return}
      g.beginPath();g.moveTo(a+r,b);g.lineTo(a+w-r,b)
      g.quadraticCurveTo(a+w,b,a+w,b+r);g.lineTo(a+w,b+d-r)
      g.quadraticCurveTo(a+w,b+d,a+w-r,b+d);g.lineTo(a+r,b+d)
      g.quadraticCurveTo(a,b+d,a,b+d-r);g.lineTo(a,b+r)
      g.quadraticCurveTo(a,b,a+r,b);g.fill()
    }
    function pavement(x,z,w,d,hue=path){
      pad(x,z,w+1.1,d,1,trim);pad(x,z,w+.5,d,.5,cream)
      pad(x,z,w-.6,d,0,hue)
    }
    function framed(a,fn){g.save();g.rotate(-a);fn();g.restore()}
    strip(302.5,117.3,stone)
    // Green swales and alternating rows of stucco and cedar shopfronts.
    for(let [r,w] of [[265,27.56],[304,29.88],[341,26.54]]){
      strip(r,w,leaf);strip(r,w-1.65,mint)
      strip(r-.48*w,.68,cream);strip(r+.48*w,.68,cream)
    }
    for(let j=0;j<12;j++){
      framed(j*wardStep,()=>{
        for(let d of [-1,1]){
          pavement(d*8.76,302.5,5.94,117.1,stone)
          pad(d*7.41,302.5,.44,117.1,0,ochre)
          pavement(d*32.23,303.27,4.66,109.7)
          // Entries, side streets and paths between garden courts.
          for(let [k,r] of [265,304,341].entries()){
            const z=r-.91,x=d*21.36
            const shop=(j*3+k+(d<0?2:0))%4<2
            pad(x,z,19.94,27.36,4.4,shop?cream:leaf)
            pad(x,z,18.98,26.47,3.8,shop?brick:herb)
            if(shop)pad(x,z,16.97,24.44,3.15,stone)
            else{
              pad(x+d*1.82,z-1.65,12.09,18.3,6.04,mint)
              pad(x+d*.41,z,24.63,3.21,1.2,cream)
              pad(x,z,24.47,2.21,.81,path)
            }
            pad(d*25,z+11.23,17.32,2.84,.6,cream)
          }
        }
      })
      framed((j+.5)*wardStep,()=>pavement(0,285.79,4.65,74.1))
    }
    // A continuous curb-to-curb walk reaches every apartment entrance.
    for(let [r,n] of [[265,48],[304,48],[341,60]]){
      const landing=r===265?walks[1]:r===304?walks[2]:walks[3]
      for(let j=0;j<n;j++){
        const a=(j+.5)*tau/n
        if(Math.abs(s(a-Math.round(a/wardStep)*wardStep))*r<25)continue
        framed(a,()=>{
          const park=j%7===2
          if(park){
            pad(0,r,28.42,25.55,9.48,leaf)
            pad(0,r,27.23,24.31,9.21,herb)
            pad(0,r,25,22.87,8.09,mint)
          }else{
            pad(0,r,28.6,26.8,6.83,shadow)
            pad(0,r,27.37,25.91,6.59,cream)
            pad(0,r,26.23,24.62,5.71,stone)
          }
          const long=landing-r-6.41
          pavement(0,landing-long*.5,6.07,long)
          for(let d of [-1,1]){
            pad(d*4.26,r+13,1.01,3.6,.41,cream)
            pad(d*4.26,r+13,.61,3.29,.23,leaf)
          }
        })
      }
    }
    for(let [i,r] of walks.entries()){
      const w=i===0?3.41:i===3?4.6:5.38
      strip(r,w+1.07,trim);strip(r,w+.55,cream);strip(r,w-.27,i%2?brick:path)
      for(let d of [-1,1])strip(r+d*(w*.5-.52),.31,cream)
      strip(r,.27,ochre)
    }
    // Shorefront paving links the bridge landings through the seafront trees.
    strip(383.1,15.98,mint);strip(384.6,5.82,cream);strip(384.6,4.57,path)
    strip(388.75,2.04,clay)
    for(let j=0;j<12;j++)framed(j*wardStep,()=>{
      for(let d of [-1,1]){
        pad(d*8.66,381.04,4.13,12,0,cream)
        pad(d*8.66,381.04,3.16,12,0,path)
      }
      if(j%2)pad(0,381.04,19.6,11.8,3.5,stone)
    })
    const map=new T.CanvasTexture(atlas)
    map.anisotropy=6;map.colorSpace=T.SRGBColorSpace
    return map
  }
  const streetsMap=streetPlan()
  const aoMap=new T.CanvasTexture(shadeCanvas)
  aoMap.anisotropy=4
  batches[6].material.userData.coast='plaza'
  batches[0].material.userData.coast='core'
  batches[6].material.onBeforeCompile=shader=>{
    if(!skin)return
    skin.attach(shader,[])
    shader.uniforms.cityAO={value:aoMap};shader.uniforms.streetPlan={value:streetsMap}
    // A texel of the city plan spans half a metre. At street level, recover
    // the court and its two walks from their survey coordinates, leaving the
    // original atlas in charge of distant blocks and the promenade junctions.
    const turf=globalThis.stock?.surfaces
    if(turf){
      shader.uniforms.courtScan={value:turf}
      shader.fragmentShader='uniform highp sampler2DArray courtScan;\n'+shader.fragmentShader
    }
    const planting=turf?`
      float nearCourt=1.-smoothstep(132.,267.,length(vViewPosition));
      if(r<362.&&nearCourt>0.){
        vec2 site=(cityUV-.5)*vec2(783.4,-783.4);
        float axis=floor(atan(site.x,site.y)*1.909859317+.5);
        float a=axis*.5235987756;
        vec2 q=site*mat2(cos(a),-sin(a),sin(a),cos(a));
        float row=q.y<284.?0.:q.y<322.?1.:2.;
        float ring=row==0.?265.:row==1.?304.:341.;
        float x=abs(q.x),z=q.y-ring+.91;
        bool court=mod(3.*axis+row+(q.x<0.?2.:0.),4.)>=2.;
        float zone=court?smoothstep(10.1,11.3,x)*(1.-smoothstep(35.6,37.8,x))
                           *(1.-smoothstep(14.6,16.3,abs(z))):0.;
        float green=smoothstep(.042,.149,plans.g-plans.r);
        vec2 du=dFdx(site),dv=dFdy(site);
        if(max(zone,green)>0.){
          vec3 drift=textureGrad(courtScan,vec3(site*.093,10.),du*.093,dv*.093).rgb;
          vec3 blades=textureGrad(courtScan,vec3(site*.531,9.),du*.531,dv*.531).rgb;
          float dry=smoothstep(.415,.695,drift.r+.14*(blades.g-.5));
          vec3 field=mix(vec3(.143,.309,.072),vec3(.291,.398,.109),dry);
          field*=clamp(.27+1.46*blades,.34,1.57)*(.73+.55*drift.g);
          lawn=green*nearCourt;
          plans=mix(plans,field,lawn);
          if(zone>0.){
            // Rounded turf on both sides of the pedestrian cut. A short
            // return connects the longer walk to the shared service path.
            float width=row==0.?13.35:row==1.?14.45:12.81;
            float band=width-abs(r-ring);
            vec2 edge=vec2(min(x-11.73,29.9-x),min(band,abs(z)-1.56));
            vec2 stub=vec2(16.34-x,11.36-z)+.58;
            float spur=length(max(stub,0.))+min(max(stub.x,stub.y),0.)-.58;
            float kerb=x>32.23?min(x-34.73,band):min(spur,.74-length(max(vec2(.74)-edge,0.)));
            float soft=clamp(.62*fwidth(kerb),.009,.345);
            float sod=smoothstep(-soft,soft,kerb+.052*(blades.r-.5));
            float base=length(vec2(abs(x-21.54)-6.54,abs(z)-8.566));
            float mulch=1.-smoothstep(.59-soft,.66+soft,base+.23*(drift.b-.5));
            float grain=textureGrad(courtScan,vec3(site*1.48,9.),du*1.48,dv*1.48).g;
            field=mix(field,vec3(.151,.081,.034)*(.38+blades.r),mulch);
            field*=.61+.78*grain;
            field*=.58+.42*smoothstep(.11,1.54,base);
            field*=.69+.31*smoothstep(.0,.29,kerb);
            vec3 path=mix(vec3(.732,.665,.531),vec3(.849,.749,.541),smoothstep(11.5,12.4,x));
            float lip=1.-smoothstep(.092,.112+soft,abs(kerb+.117));
            path=mix(path,vec3(.907,.855,.696),lip);
            path*=.814+.175*blades.r+.18*grain-.53*(1.-smoothstep(.007,.054+soft,abs(kerb+.024)));
            plans=mix(plans,mix(path,field,sod),zone*nearCourt);
            lawn=mix(lawn,sod*nearCourt,zone);
          }
        }
      }
    `:''
    shader.vertexShader='varying vec2 cityUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncityUV=vec2(.5)+position.xz*vec2(1.,-1.)/783.4;')
    shader.fragmentShader='uniform sampler2D cityAO,streetPlan; varying vec2 cityUV;\n'+shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec3 plans=texture2D(streetPlan,cityUV).rgb;
      float r=length(cityUV-.5)*783.4;
      if(r>243.62){
        vec2 stagger=(cityUV-.5)*vec2(964.,1888.);
        stagger.x+=.5*mod(floor(stagger.y),2.);
        vec2 tile=abs(fract(stagger)-.5);
        // Analytic trim keeps the nearest curved curb edges crisp.
        float d=min(min(abs(r-249.13),abs(r-284.45)),min(abs(r-322.57),abs(r-357.81)));
        float halfWalk=r<266.?1.71:(r>340.?2.3:2.69);
        float sd=d-halfWalk,aa=clamp(fwidth(r)*.87,.018,.82);
        float lawn=0.;
        ${planting}
        vec3 level=(r>265.&&r<302.)||r>339.?vec3(.657,.374,.224):vec3(.784,.649,.449);
        vec3 brick=mix(level,vec3(.93,.863,.702),1.-smoothstep(.094,.094+aa,abs(sd+.348)));
        brick=mix(brick,vec3(.209,.246,.282),1.-smoothstep(.091,.091+aa,abs(sd-.243)));
        brick=mix(brick,vec3(.977,.686,.336),1.-smoothstep(.062,.062+aa,d));
        plans=mix(plans,brick,1.-smoothstep(.409,.477+aa,sd));
        float seam=smoothstep(.449,.498,max(tile.x,tile.y));
        float tileAlpha=1.-smoothstep(32.,125.,length(vViewPosition));
        float fleck=fract(dot(floor(stagger),vec2(.3764,.1837)));
        diffuseColor.rgb=plans*mix(vec3(.926),diffuseColor.rgb*vec3(2.18,1.71,1.49),.216*(1.-lawn));
        diffuseColor.rgb*=1.-tileAlpha*(1.-lawn)*(.05*fleck+.142*seam);

      }else if(r>108.){
        // The joint grid is aligned to each campus rather than to the
        // cardinal axes. The pair of circular aprons meets the radial walks
        // just beyond the outer planting beds on all six campuses.
        vec2 tileSite=(cityUV-.5)*vec2(783.4,-783.4);
        float phi=atan(tileSite.x,tileSite.y);
        float a=(floor(phi*.95492965855)+.5)*1.0471975512;
        vec2 local=tileSite*mat2(cos(a),-sin(a),sin(a),cos(a));
        local.y-=165.;
        float aa=clamp(fwidth(r)*.61,.004,.49);
        float nearTile=1.-smoothstep(64.,173.,length(vViewPosition));
        float pathDist=min(abs(r-134.2),abs(r-196.8));
        float bdist=min(pathDist-2.06,abs(local.x)-4.51);
        float apron=1.-smoothstep(-aa,aa,bdist);
        float tactile=1.-smoothstep(.086,.118+aa,pathDist);
        float border=1.-smoothstep(.133,.172+aa,abs(bdist+.124));
        float split=1.-smoothstep(.026,.048+aa,abs(bdist-.165));
        vec2 joint=local/vec2(1.047,.644);
        joint.x+=.5*mod(floor(joint.y),2.);
        vec2 d=abs(fract(joint+.5)-.5);
        float seam=1.-smoothstep(.003,.016+aa,min(d.x,d.y));
        float tileMark=fract(dot(floor(joint),vec2(.8421,.7739))+.0363*floor(joint.x)*floor(joint.y));
        vec3 paving=mix(vec3(.345,.363,.366),vec3(.448,.368,.276),apron);
        paving=mix(paving,vec3(.19,.193,.196),border);
        paving=mix(paving,vec3(.512,.319,.111),tactile);
        paving*=1.-.46*split;
        float dirt=texture2D(uDistrictSteel,tileSite*.122).g;
        float grain=texture2D(uDistrictSteel,local*.579).r;
        float wear=.65+.49*dirt+(.14*grain+.125*tileMark-.392*seam*min(1.,.026/aa))*nearTile;
        float ankle=length(max(abs(local)-vec2(40.,24.36),.0));
        float shade=.614+.386*smoothstep(.0,.72,ankle);
        diffuseColor.rgb=paving*wear*shade*(1.-.25*uDistrictWet);
      }
      diffuseColor.rgb*=pow(texture2D(cityAO,cityUV).rgb,vec3(2.2));`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 p=vec3(-870.-(cityUV.y-.5)*783.4,6.12,-(cityUV.x-.5)*783.4);
      vec3 n=districtWorld(vViewPosition),color=districtLight(p);
      float rough=texture2D(uDistrictSteel,p.xz*.096).b;
      diffuseColor.rgb*=.71+.29*rough;
      totalEmissiveRadiance+=color*(.052+.074*rough)+.16*uDistrictWet*rough*
          districtLight(p-vec3(n.x,0.,n.z)*12.*rough);
    `)
  }
  // Road paint, grime and reflected lamps are continuous under each car.
  const roadFinish=`
    vec3 grain=texture2D(uDistrictSteel,p.xz*.085).rgb;
    vec3 v=districtWorld(vViewPosition);
    float wet=uDistrictWet*(.36+.76*grain.g);
    float angle=pow(1.-clamp(abs(v.y),0.,1.),2.);
    vec3 lamp=districtLight(p);
    diffuseColor.rgb*=(.44+.75*grain.b)*(1.-wet*.35);
    totalEmissiveRadiance+=lamp*(.087+.047*grain.b)+angle*wet*
      (vec3(.014,.035,.062)+districtLight(p-v*13.*grain.b)*.42);
  `
  // Soft contact on lawns, and diffuse artificial light in railcars and stations.
  batches[0].material.onBeforeCompile=shader=>{
    if(!skin)return
    skin.attach(shader,['metal'])
    shader.uniforms.uLights=lamps;shader.uniforms.cityAO={value:aoMap}
    shader.vertexShader='varying vec3 localSpace;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalSpace=position;')
    shader.fragmentShader='uniform sampler2D cityAO; uniform float uLights; varying vec3 localSpace;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float r=length(localSpace.xz);
      if(r>246.&&r<360.&&localSpace.y>10.2){
        vec3 world=vec3(localSpace.z-870.,localSpace.y,-localSpace.x);
        districtPanel(world,normal,diffuseColor.rgb,totalEmissiveRadiance);
        totalEmissiveRadiance+=districtLight(world)*(.052+diffuseColor.rgb*.41);
      }
      if(localSpace.y<6.85 && r>60.){
        vec2 uv=vec2(.5)+localSpace.xz*vec2(1.,-1.)/783.4;
        diffuseColor.rgb*=mix(texture2D(cityAO,uv).rgb,vec3(1.),smoothstep(6.66,6.85,localSpace.y));
        if(localSpace.y>6.171&&localSpace.y<6.249&&r>115.){
          vec3 p=vec3(localSpace.z-870.,localSpace.y,-localSpace.x);
          ${roadFinish}

          if(r<244.){
            float phi=atan(localSpace.x,localSpace.z);
            float delta=mod(phi+.52359877559,1.0471975512)-.52359877559;
            float lane=abs(sin(delta)*r);
            float arc=r<176.?123.:237.;
            float road=abs(r-arc);
            bool crossing=road<6.37;
            float kerb=abs(crossing?road:lane);
            float L=crossing?phi*arc:r;
            float verge=crossing?6.186:4.68;
            float aa=clamp(fwidth(kerb)*.63,.005,.149);
            float threshold=1.-smoothstep(5.,6.,lane);
            float imprint=1.-smoothstep(.032,.338,abs(abs(kerb-(crossing?2.801:2.264))-.823));
            float joint=1.-smoothstep(.014,.043+aa,abs(fract(L*.129+.462)-.5)*7.718);
            float gum=texture2D(uDistrictSteel,p.xz*1.182).r;
            float border=smoothstep(verge-.846,verge-.286,kerb)*(crossing?1.-threshold:1.);
            float drain=(1.-smoothstep(.105,.151+aa,abs(kerb-verge+.21)))*border;
            float grate=(1.-smoothstep(.045,.053,abs(fract(L*.0833)-.5)));
            float slots=(1.-smoothstep(.105,.271,abs(fract(L*9.)-.5)))*(1.-smoothstep(.023,.195,aa));
            float irregular=smoothstep(.107,.204,grain.r+gum*.126);
            diffuseColor.rgb*=.748+.401*gum-.105*imprint-.142*border-.178*joint*(1.-aa*5.);
            diffuseColor.rgb*=1.-drain*(.353+grate*(.251+.281*slots));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.048,.051),.37*(1.-irregular));
          }
        }
      }
      if(r>210. && r<230. && localSpace.y>20.65 && localSpace.y<25.85){
        float rail=(1.-smoothstep(2.9,3.5,abs(r-221.)));
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.98,.82,.56)*(.09+rail*.22)*uLights;
      }
    `)
  }
  band(391.6,4.62,.42,.3,cyan,4,240)
  drum(0,ground,0,108,.19,0x78b24e,120)
  band(105.5,6.31,4.8,.045,0xe4d5ab,0,180)
  band(88,6.31,3.2,.045,0xcdd4b8,0,180)
  const soil=6.32,palette=[0x426d48,0x649f4f,0x4b9871,0x7fb247,0x70a744]
  // A series of small groves: silver birches, conifers, flowering cherries,
  // broadleaf trees, beds of irises and drifts of white and gold blossoms.
  function crownCluster(x,y,z,w,h,d,tint,spin=R()*tau){
    const p=pt(x,y,z)
    for(let j=0;j<4;j++){
      q.setFromEuler(new T.Euler(j===3?1.37:.057*(j-1),spin+j*pi/3,0,'YXZ'))
      add(leafPlane,p,q,w*.874,j===3?d*.47:h*1.17,1,tint,5,1,1,.58)
    }
  }
  function cherryCluster(x,y,z,w,h,d,tone){
    const tint=tone===0xffebdc?0xff00e7:tone===0xffc6dc?0xeb00be:0xc508a5
    crownCluster(x,y,z,w,h,d,tint)
  }
  function grove(x,y,z,h,kind){
    if(classroom>=0&&y<6.96){
      schoolShade(x,z,.273,.273,1.09,.908,true)
      schoolShade(x,z,.351,.351,h*.48,.378,true)
      if(y<6.542&&(Math.abs(x)>35||z>=22.42)){
        // Bark mulch and underplanting soften the shadow beneath each tree.
        const soil=shape('mulch',()=>new T.CircleGeometry(1,11))
        q.setFromEuler(new T.Euler(-pi*.5,yaw,0,'YXZ'))
        add(soil,pt(x,y+.019,z),q,.633,.633,1,0x765347,-7)
        for(let k=0;k<6;k++){
          const a=x*37+k*2.4+z,rad=.467+.094*c(k*38+z)
          herb(x+rad*s(a),y+.131,z+rad*c(a),.514,.314,.465,k%2?0x9aa875:0x89a75d,a,k%3===1?11:6)
        }
      }
    }
    if(y<6.7)footprint(x,z,h*.68,h*.52,.38)
    let tall=h*.64
    const bark=kind===0?0xe8d5bb:0x5c4939
    rod(x,y,z,x+.27,y+tall,z,.043*h,bark,.47,7)
    if(kind===1){
      for(let j=0;j<5;j++){
        const width=h*(.53-.079*j)
        crownCluster(x+.27,y+h*(.33+j*.139),z,width,h*(.32-.019*j),width,
          j%2?0x7eafb2:0x82aaa2,h+j*1.71)
      }
    }else{
      const tones=kind===2?[0xffc6dc,0xf688ab,0xffebdc,0xe96097]:kind===0?[0xc9df8e,0xe3ef84,0xc7cf9c]:[0x85b197,0x97cf94,0x8ecaba,0xadcf8a]
      for(let j=0;j<6;j++){
        const a=j*2.4, r=h*((j%2?.21:.15)-j*.015),width=h*(kind===0?.285:.46)
        let u=x+.27+c(a)*r,v=z+s(a)*r,p=y+h*(.53+.075*j)
        rod(x+.21,y+h*.34,z,u,p,v,.019*h,bark,.31,5)
        if(kind!==2){
          crownCluster(u,p,v,width*1.15,width*.84,width*1.59,pick(tones))
          leaves(pt(u,p,v),width*1.43,width*1.18,kind===0?0xf6e964:0xcfea90)
        }else{
          cherryCluster(u,p,v,width,width*.85,width,pick(tones))
          for(let k=0;k<3;k++)cherryCluster(u+range(-.4,.4)*width,p+range(-.16,.48)*width,v+range(-.3,.3)*width,width*.43,width*.39,width*.5,pick(tones))
        }
      }
    }
  }
  function flower(x,y,z,n){
    const pink=pick([0xff9bc2,0xf2748c,0xffefce,0xa39cff,0xffc243])
    for(let j=0;j<n;j++){
      const a=j*2.4,d=Math.sqrt(j/n)*3.2
      const tx=x+c(a)*d,tz=z+s(a)*d
      puff(tx,y+.25,tz,1.58,.64,1.46,pick(palette))
      for(let k=0;k<4;k++)puff(tx+range(-.46,.46),y+range(.48,.87),tz+range(-.52,.52),.36,.25,.36,k===0?0xfff8b3:pink,0,.91)
    }
  }
  for(let j=0;j<6;j++){
    site(j*pi/3)
    box(0,6.315,87.75,5,.068,57.5,0xeedab2)
    for(let e of [-1,1]){
      box(2.51*e,6.36,87.75,.13,.05,57.5,0xf7fffd)
      for(let z of [68,79,96]){
        drum(3.2*e,soil,z,.18,2.01,dark,8)
        drum(3.2*e,soil+2,z,.24,.53,sun,8,1,4)
        drum(3.2*e,soil+2.53,z,.26,.12,dark,8)
      }
    }
  }
  for(let i=0;i<42;i++){
    const a=(i+.5)*tau/42
    if(i%7===0||i%7===6)continue
    site(a,76+range(-4,3))
    for(let j=0;j<3;j++)grove(-5+j*4.9,soil,range(-3.1,3.1),range(4.3,10.1),Math.floor(i/3)%4)
    site(a,94+range(-.84,2.4))
    if(i%3===1)flower(0,soil,0,14)
    else{grove(-2,soil,0,range(6,10),i%4);garden(2,soil,.9,3.8)}

  }
  // Continuous asphalt in polar coordinates. Lane paint is interrupted where
  // the radial avenues meet the boulevards. No clearance relies on a facade.
  const asphalt=0x465669,linen=0xf3f1dc,lines=[123,237,368]
  function polar(a,r,y){return new V(r*s(a),y,r*c(a))}
  function boulevard(r){
    site();band(r,ground+.008,12.8,.09,asphalt,0,360)
    const n=r===123?6:12,div=tau/n
    for(let i=0;i<n;i++){
      const a=i*div,lo=a+7/r,hi=a+div-7/r
      for(let j of [-1,1]){
        site()
        band(r+.21*j,6.219,.13,.022,sun,0,30,lo,hi)
        band(r+5.1*j,6.22,.14,.022,linen,0,30,lo,hi)
        if(r===123){
          band(r+6.36*j,6.13,.34,.21,pearl,0,15,lo,a+div*.5-.018)
          band(r+6.36*j,6.13,.34,.21,pearl,0,15,a+div*.5+.018,hi)
        }else band(r+6.36*j,6.13,.34,.21,pearl,0,30,lo,hi)
        for(let k=0;k<6;k++){
          site(a+j*8/r,r);box(0,6.235,-4.55+k*1.82,.91,.027,.94,linen)
        }
      }
      const count=Math.floor((hi-lo)*r/22)
      for(let j=0;j<count;j++){
        const u=mix(lo,hi,(j+.5)/count)+(r===123&&j===2?.032:0)
        site(u,r+7.15)
        box(0,ground,0,.23,7.2,.23,dark)
        box(0,13.25,-1.26,.28,.19,2.86,dark)
        accent(0,13.18,-1.67,.3,.08,1.93,0xfff3bb)
        if(skin)skin.bleed(new V(-870+(r+5.48)*c(u),6.28,-(r+5.48)*s(u)),new V(-c(u),0,s(u)),2.23,1.47,14)
        if(r===123&&j===0)grove(0,ground,3.1,range(4.3,6.1),j%4)
        else if(r===368)grove(0,ground,4.04,range(5.1,8.2),i%4)
      }
    }
  }
  for(let r of lines)boulevard(r)
  function avenue(a,lo,hi,end){
    const L=hi-lo
    site(a);box(0,6.13,(lo+hi)*.5,9.54,.09,L+.06,asphalt)
    for(let e of [-1,1]){
      box(e*.2,6.221,(lo+hi)*.5,.14,.026,L-.08,sun)
      box(e*3.95,6.222,(lo+hi)*.5,.12,.026,L-.08,linen)
      if(lo>242&&lo<250){
        let start=lo
        for(const r of walks){
          box(e*5.51,6.13,(start+r-1.72)*.5,1.42,.21,r-1.72-start,alloy)
          box(e*5.51,6.123,r,1.42,.064,3.44,warm)
          start=r+1.72
        }
        box(e*5.51,6.13,(start+hi)*.5,1.42,.21,hi-start,alloy)
      }else if(end){
        box(e*5.51,6.13,(lo+382.82)*.5,1.42,.21,382.82-lo,alloy)
        box(e*5.51,6.13,(386.38+hi)*.5,1.42,.21,hi-386.38,alloy)
        box(e*5.51,6.123,384.6,1.42,.064,3.56,warm)
      }else box(e*5.51,6.13,(lo+hi)*.5,1.42,.21,L,alloy)
      if(end){
        box(e*6.37,-.5,399,.91,6.6,7.5,dark)
        box(e*6.37,6.13,405,.26,1.16,28,pearl)
        accent(e*6.37,7.29,405,.32,.12,28)
      }
    }
    if(end){
      box(0,4.67,405,12.83,1.46,30,dark)
      box(0,5.84,405,13.22,.25,30,pearl)
      streetPaths.push(pt(0,6.22,420).toArray())
    }
  }
  for(let i=0;i<12;i++){
    const a=i*pi/6
    if(i%2===0)avenue(a,129.16,230.64)
    avenue(a,243.2,361.64)
    for(let z of walks)for(let j=-4;j<=4;j++)box(j*1.028,6.256,z,.483,.018,2.98,linen)
    if(i%2===0){
      avenue(a,374.14,420,true)
      for(let j=-4;j<=4;j++)box(j*1.028,6.256,384.6,.483,.018,3.11,linen)
    }
  }
  site()
  // A dedicated elevated tram circle on its own reservation between avenues.
  const tramR=221
  band(tramR,18.49,8.36,1.05,dark,0,480)
  for(let j=0;j<192;j++){
    site(j*tau/192,tramR)
    footprint(-2,-1.68,10.55,7.26,.21)
  }
  site()
  for(let j of [-1,1]){
    band(tramR+j*4.21,19.34,.24,.22,cyan,4,480)
  }
  for(let j=0;j<48;j++){
    site((j+.5)*tau/48,tramR)
    footprint(0,0,4,4,.42)
    box(0,6.12,0,1.87,12.37,1.63,pearl)
    for(let e of [-1,1])rod(0,13,0,0,18.64,e*3.55,.58,alloy,.76,5)
  }


  const angleStep=pi/3, stationAngle=i=>(i+.5)*angleStep
  const stations=['青穹学园','白鲸研究院','山茶书院','光子工坊','翡翠温室','潮汐图书馆']
  const accents=[0x3ae3d0,0x62b7ff,0xff8f9e,0xffb967,0xc5fe72,0xbcb1ff]
  const facade=[0x218579,0x2b699d,0xb45050,0x9f622e,0x568541,0x59469a]
  const ink=0x102f49, brass=0xcf904b, wood=0xbb7845, cork=0xffdd95, path=0xe1d2b5
  const rotors=[],details=[],trains=[]
  const panelAtlas=document.createElement('canvas'),nr=28
  panelAtlas.width=2048;panelAtlas.height=nr*128
  const ap=panelAtlas.getContext('2d')
  function signpost(i,cn,en,accent,bg='#0b3452',light='#ffffff'){
    const x=(i%2)*1024,y=Math.floor(i/2)*128
    ap.fillStyle=bg;ap.fillRect(x,y,1024,128)
    ap.fillStyle='#'+accent.toString(16).padStart(6,'0')
    ap.fillRect(x+10,y+9,16,110);ap.fillRect(x+991,y+9,20,110);ap.fillRect(x+32,y+110,958,7)
    ap.fillStyle=light;ap.font='bold 70px "Microsoft YaHei",sans-serif';ap.textAlign='left'
    ap.fillText(cn,x+53,y+86,500)
    ap.fillStyle='#'+accent.toString(16).padStart(6,'0')
    ap.textAlign='right';ap.font='bold 43px "Segoe UI",sans-serif';ap.fillText(en,x+963,y+83,372)
  }
  const namesEN=['Azure Academy','Pelagic Institute','Camellia College','Photon Works','Emerald Gardens','Tidal Library']

  // Paint the six enamel signs and their floor directories into the
  // existing municipal sheet. Every sign has its own civic seal.
  function academyPrint(i) {
    const g=ap,Q=accents[i],x=(i%2)*1024,y=(3+Math.floor(i/2))*128
    const strip='#'+Q.toString(16).padStart(6,'0')
    const pitch=['#184546','#17374b','#512d32','#4b3727','#27412f','#34304c'][i]
    const routes=[['校史馆','天文台'],['声学室','观测廊'],['研修室','山茶厅'],['光谱室','照明所'],['育种室','雨林馆'],['期刊室','视听室']]
    g.save()
    g.translate(x,y)
    g.fillStyle=pitch;g.fillRect(0,0,1024,128)
    g.fillStyle=strip;g.fillRect(12,9,1000,4)
    g.save();g.translate(73,66)
    g.strokeStyle='#f8eacb';g.lineWidth=3.2;g.fillStyle='#f8eacb'
    g.beginPath();g.arc(0,0,42,0,tau);g.stroke()
    g.beginPath()
    if(i===0){
      for(let j=0;j<3;j++){
        const y=(j-1)*13.46
        g.moveTo(-26,y+7);g.lineTo(0,y-6);g.lineTo(26,y+7)
      }
      g.stroke()
    }else if(i===1){
      g.moveTo(-3,24);g.bezierCurveTo(-1,-6,-22,6,-30,-18)
      g.quadraticCurveTo(-17,-24,0,-11);g.quadraticCurveTo(17,-24,30,-18)
      g.bezierCurveTo(22,6,1,-6,3,24);g.closePath();g.fill()
    }else if(i===2){
      for(let k=0;k<5;k++){
        g.beginPath();g.ellipse(0,-16,9.3,12.3,0,0,tau);g.fill();g.rotate(tau/5)
      }
      g.beginPath();g.arc(0,0,4.7,0,tau);g.fill()
    }else if(i===3){
      for(let k=0;k<3;k++){
        g.beginPath();g.ellipse(0,0,31,10.2,pi*k/3,0,tau);g.stroke()
      }
      g.beginPath();g.arc(0,0,5.36,0,tau);g.fill()
    }else if(i===4){
      g.moveTo(-19,20);g.quadraticCurveTo(-23,-14,21,-22);g.quadraticCurveTo(21,18,-19,20)
      g.moveTo(-22,24);g.lineTo(8,-9);g.stroke()
    }else{
      for(let j=0;j<3;j++){
        const y=j*13-12
        g.moveTo(-27,y-6);g.quadraticCurveTo(-11,y-6,0,y+5);g.quadraticCurveTo(11,y-6,27,y-6)
      }
      g.stroke()
    }
    g.restore()
    g.fillStyle='#fff5e5';g.font='600 63px "Microsoft YaHei",sans-serif';g.textAlign='left'
    g.fillText(stations[i].split('').join(' '),139,90,417)
    g.font='500 34px "Segoe UI",sans-serif';g.fillStyle='#f4e8d0';g.textAlign='right'
    g.fillText(namesEN[i].toUpperCase(),973,82,364)
    g.fillStyle=strip;g.fillRect(994,53,4,29)
    g.restore()
    g.save()
    g.translate(1027+i*165,27*128);g.fillStyle='#eee9d7';g.fillRect(0,0,164,128)
    g.fillStyle=pitch;g.fillRect(0,0,164,31)
    g.fillStyle='#fff9df';g.font='600 17px "Microsoft YaHei",sans-serif';g.textAlign='left'
    g.fillText(stations[i],9,22,110);g.fillText('C0'+(i+1),122,22,36)
    for(let j=0;j<3;j++){
      const y=53+29*j
      g.fillStyle=pitch;g.font='bold 15px "Segoe UI",sans-serif';g.fillText((j+1)+'F',12,y)
      g.font='500 16px "Microsoft YaHei",sans-serif';g.fillText(j===0?'服务台':routes[i][j-1],52,y,96)
      g.fillStyle='#c1bcac';g.fillRect(10,y+6,141,1)
    }
    g.restore()
  }
  for(let i=0;i<6;i++){
    signpost(i,stations[i],'C0'+(i+1)+'  /  环 线',accents[i])
    academyPrint(i)
  }
  signpost(12,'源树公园','PARK   →',cyan)
  signpost(13,'候车大厅','LIFT   ↑',sun)
  signpost(14,'星盾晶塔','AEGIS',cyan)
  signpost(15,'青穹环线','C   •   LOCAL',0xffba72)
  signpost(16,'社区商店','MARKET',0xfde289,'#26554e')
  signpost(17,'七月书屋','BOOKS',0xffefac,'#8e5638')
  signpost(18,'麦香工房','BAKERY',0xffdf79,'#a6513b')
  signpost(19,'风铃茶室','TEA',0xa0edc4,'#436644')
  signpost(20,'海风画廊','GALLERY',0xecd3ff,'#53628d')

  const streetStops=['学园东门','银沙路','鲸歌海岸','潮见台','山茶里','榉木町','灯塔街','天光路','雨林步道','温室南门','书香里','星穹桥']
  const awnings=[0x13766b,0x984c34,0xc26942,0x44598d,0x308467,0x255878]
  for(let i=0;i<12;i++)signpost(21+i,streetStops[i],'E'+String(i+1).padStart(2,'0')+'  ›  '+streetStops[(i+1)%12],0xffde86,'#124969')
  signpost(33,'环城电巴','E   •   循环',0xffdc7a,'#194065')
  signpost(34,'潮汐单车','CYCLE',0xc5ffd1,'#28696a')
  signpost(35,'山 海 食 堂','DINER',0xffdc9b,'#a24531')
  signpost(36,'青 叶 邮 局','POST',0xffe0a0,'#7c3940')
  signpost(37,'花 火 商 店','MARKET',0x8bffeb,'#206668')
  signpost(38,'青 雨 花 铺','FLORIST',0xedffb4,'#3c734c')
  signpost(39,'小 町 咖 啡','COFFEE',0xffe28e,'#814c38')
  // Repeated stop map showing all successive connections between quarters.
  for(let i=0;i<12;i++){
    const x=(i%2)*1024,y=(20+Math.floor(i/2))*128
    ap.fillStyle='#fff6e7';ap.fillRect(x,y,1024,128)
    ap.fillStyle='#157779';ap.fillRect(x+41,y+54,940,7)
    for(let k=0;k<6;k++){
      const X=x+61+k*177
      ap.fillStyle=k===1?'#f2653d':'#287783';ap.beginPath();ap.arc(X,y+58,k===1?16:11,0,tau);ap.fill()
      ap.font='bold 29px "Microsoft YaHei",sans-serif';ap.textAlign='center'
      ap.fillText(streetStops[(i+11+k)%12],X,y+106,134)
    }
  }

  signpost(52,'循星天仪','ORBITS',0x8adeed)
  signpost(53,'潮汐明镜','TIDES',0x51f5ec)
  signpost(54,'青羽之庭','PLUMES',0xffe393)
  const atlas=new T.CanvasTexture(panelAtlas)
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8
  batches.push({p:[],n:[],uv:[],col:[],idx:[],material:new T.MeshBasicMaterial({map:atlas,vertexColors:true})})
  // A single translucent forward layer for each railcar window.
  batches.push({p:[],n:[],uv:[],col:[],idx:[],material:new T.MeshBasicMaterial({vertexColors:true,
    transparent:true,opacity:.285,depthWrite:false,side:T.FrontSide})})
  function placard(x,y,z,w,h,i,spin=0){
    const g=shape('sign-'+i,()=>{
      const plane=new T.PlaneGeometry(1,1),uv=plane.attributes.uv
      for(let j=0;j<4;j++)uv.setXY(j,(i%2+.003+uv.getX(j)*.994)*.5,
        1-(Math.floor(i/2)+.012+(1-uv.getY(j))*.976)/nr)
      return plane
    })
    q.setFromAxisAngle(up,yaw+spin)
    add(g,pt(x,y,z),q,w,h,1,white,7,1,1,1)
  }
  // Keep a stable set of leaf cutouts for the sun. The eye pass splits the
  // city into nearby and distant index lists later; those banks can omit a
  // tree just outside the picture even if its shadow falls into the picture.
  function leafShadows(mesh){
    const source=mesh.geometry
    const {position:p,uv,normal,color:ink}=source.attributes
    const tiles=new Map(),stamp=new Uint16Array(p.count*2)
    for(let j=0;j<p.count;j+=4){
      // Match bayFlora on the 4 × 4 atlas. The district turns +90 degrees, so
      // a world normal's X minus Z is local Z plus X for the broad leaves.
      const shrub=Math.floor(uv.getX(j))
      const blossom=ink.getX(j)>.29&&ink.getY(j)<.04
      const pine=ink.getZ(j)>ink.getY(j)*.84&&ink.getX(j)<ink.getY(j)*.64
      const tile=shrub>=2?shrub===15?2:shrub:blossom?2:pine?3:normal.getX(j)+normal.getZ(j)>=0?1:0
      // Quantize the [.006, .994] tile inset in normalized 16-bit UVs.
      const x0=(tile%4)*16384+98,y0=(3-(tile>>2))*16384+98
      const k=j*2
      stamp[k]=stamp[k+4]=x0;stamp[k+2]=stamp[k+6]=x0+16187
      // Pruned street boughs start above the photographed cut stems.
      const clip=Math.max(0,Math.round(uv.getY(j+2)*16384)-98)
      stamp[k+1]=stamp[k+3]=y0+16187;stamp[k+5]=stamp[k+7]=y0+clip
      const key=32*Math.floor(p.getX(j)/48)+Math.floor(p.getZ(j)/48)
      let b=tiles.get(key)
      if(!b){b={triangles:[],box:new T.Box3(),active:false};tiles.set(key,b)}
      b.triangles.push(j,j+2,j+1,j+2,j+3,j+1)
      for(let i=0;i<4;i++)b.box.expandByPoint(v.fromBufferAttribute(p,j+i))
    }
    const geometry=new T.BufferGeometry(),index=source.index.clone()
    geometry.setAttribute('position',p)
    geometry.setAttribute('uv',new T.BufferAttribute(stamp,2,true))
    geometry.setIndex(index.setUsage(T.DynamicDrawUsage));geometry.setDrawRange(0,0)
    geometry.boundingSphere=source.boundingSphere
    const cells=[...tiles.values()],view=new T.Frustum(),clip=new T.Matrix4()
    for(const cell of cells)cell.triangles=new index.array.constructor(cell.triangles)
    // Pack one draw on changes to the light frustum only. These indices
    // never replace the eye or the reflection pass's own visibility list.
    function update(light,world){
      view.setFromProjectionMatrix(clip.multiplyMatrices(light,world))
      let dirty=false
      for(const cell of cells){
        const on=view.intersectsBox(cell.box)
        if(on!==cell.active){cell.active=on;dirty=true}
      }
      if(!dirty)return
      let count=0
      for(const {triangles,active} of cells)if(active){
        index.array.set(triangles,count)
        count+=triangles.length
      }
      if(count){index.clearUpdateRanges();index.addUpdateRange(0,count);index.needsUpdate=true}
      geometry.setDrawRange(0,count)
    }
    return {geometry,update}
  }
  function makeMeshes(bins,target,label){
    for(const [i,b] of bins.entries()){
      if(!b.idx.length)continue
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
      geo.setAttribute('normal',new T.Float32BufferAttribute(b.n,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(b.col,3))
      if(b.uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
      geo.setIndex(b.idx);geo.computeBoundingSphere()
      const mesh=new T.Mesh(geo,b.material);mesh.name=label+' · '+i
      if(b.parts)mesh.userData.parts=b.parts
      if(i===stoneware)mesh.userData.sunCast=true
      if(i===5&&target===root&&b.material.map===globalThis.stock?.canopies)mesh.userData.leafShadows=leafShadows(mesh)
      target.add(mesh)
    }
  }
  function assemble(label,fn){
    const saved=batches,group=new T.Group()
    group.name=label
    batches=saved.map(b=>({p:[],n:[],uv:[],col:[],idx:[],material:b.material}))
    const prev=[ox,oz,yaw]
    fn()
    makeMeshes(batches,group,label)
    place(...prev)
    batches=saved
    return group
  }
  function localDetail(name,a,r,fn,cutoff=520){
    const part=assemble(name,fn)
    root.add(part)
    details.push({part,center:world(a,r,15),cutoff})
    return part
  }
  function world(a,r,y,x=0){return new V(-870+r*c(a)-x*s(a),y,-r*s(a)-x*c(a))}
  function wheel(x,y,z,r,w,f,mat=0,rx=pi/2,ry=0,rz=0,arc=tau,m=36){
    const thin=classroom>=0&&w<.24
    if(thin)m=Math.min(m,28)
    const g=shape('rim'+[r,w,m,arc,thin],()=>new T.TorusGeometry(r,w,thin?4:5,m,arc))
    q.setFromEuler(new T.Euler(rx,yaw+ry,rz,'YXZ'))
    add(g,pt(x,y,z),q,1,1,1,f,mat,1,1,.92)
  }
  function sphere(x,y,z,w,h,d,f,mat=0,segments=16){
    const g=shape('shell'+segments,()=>new T.SphereGeometry(.5,segments,Math.max(6,segments>>1)))
    add(g,pt(x,y,z),qa,w,h,d,f,mat,2,2,.76)
  }
  function pitchedBox(x,y,z,w,h,d,a,f,mat=0,spin=0){
    q.setFromEuler(new T.Euler(a,yaw+spin,0,'YXZ'))
    add(cube,pt(x,y,z),q,w,h,d,f,mat,1,1,.86)
  }
  function arch(x,y,z,r,h,t,color,mat=0){
    let prev
    for(let j=0;j<=14;j++){
      const a=pi*j/14, p=pt(x+r*c(a),y+h*s(a),z)
      if(prev)joint(prev,p,t,color,1,6,mat)
      prev=p
    }
  }
  function planter(x,y,z,w,d,kind){
    box(x,y,z,w,.41,d,pearl)
    box(x,y+.41,z,w-.3,.18,d-.3,0x469675)
    if(classroom>=0){
      for(let sign of [-1,1]){
        box(x+sign*(w*.5-.071),y+.391,z,.155,.196,d+.022,0xb0ac9c)
        box(x,y+.392,z+sign*(d*.5-.071),w-.304,.197,.155,0xb0ac9c)
        for(let i=-1;i<=1;i++)herb(x+i*w*.251,y+.652,z+sign*d*.334,.846,.678,.826,0x9cb17f,i+sign*x,10)
      }
    }
    if(kind>-1)grove(x,y+.52,z,5+R()*2.3,kind)
    for(let j=0;j<5;j++){
      const u=x+range(-.32,.32)*w,v=z+range(-.32,.32)*d
      puff(u,y+.7,v,1.22,.65,1.14,pick(palette))
      if(j%2)puff(u,y+1,v,.68,.34,.56,pick([0xffb6b7,0xfef6bd,0xedd3ff]))
    }
  }
  function bench(x,y,z,width,dir=-1){
    if(classroom>=0){
      // Slender ironwork with visible end grain between individual slats.
      const frame=0x404947
      nearFurniture=true
      for(let side of [-1,1]){
        const x0=x+side*width*.408
        box(x0,y-.013,z,.148,.063,.447,frame,-1)
        box(x0,y+.038,z,.081,.367,.268,frame,-1)
        box(x0,y+.369,z,.105,.074,.576,frame,-1)
        box(x0,y+.424,z+.226*dir,.06,.284,.053,frame,-1)
        box(x0,y+.643,z,.091,.062,.524,frame,-1)
        pitchedBox(x0,y+.644,z-dir*.341,.053,.544,.05,-dir*.128,frame,-1)
      }
      for(let j=-2;j<=2;j++)box(x,y+.443,z+j*.126,width,.046,.115,j%2?wood:0xc38658,-6)
      for(let j=0;j<3;j++)pitchedBox(x,y+.581+j*.128,z-dir*(.276+.017*j),width,.111,.052,-dir*.128,j%2?wood:0xbc7645,-6)
      nearFurniture=false
      schoolShade(x,z,width*.463,.277,.81,.492)
      return
    }
    for(let side of [-1,1])box(x+side*width*.37,y,z,.19,.53,.53,alloy)
    for(let j of [-1,0,1])box(x,y+.47,z+j*.198,width,.095,.175,wood)
    box(x,y+.62,z-dir*.287,width,.32,.104,0xb87447)
    for(let side of [-1,1])box(x+side*width*.47,y+.46,z,.08,.36,.59,alloy)
  }
  function lightPost(x,z,height=4.5){
    if(classroom>=0){
      nearFurniture=true
      const foot=ground+(Math.abs(x)>30?.423:.38),upper=ground+height+.472
      box(x,foot-.017,z,.387,.091,.401,0x4f5251,-1)
      drum(x,foot+.052,z,.136,.336,0x44515a,8,.697,-1)
      rod(x,foot+.369,z,x,upper,z,.087,0x4b5b5d,.71,8,-1)
      rod(x,upper-.036,z,x,upper+.038,z,.148,brass,1.136,8,-5)
      rod(x,upper+.023,z,x,upper+.371,z,.169,0xeedcba,1.116,8,-22)
      courtyardLight(x,z,.035,.035,4.91,.701)
      const cap=shape('arc-lamp-shell',()=>new T.LatheGeometry(
        [[.172,0],[.291,.018],[.273,.081],[.113,.162],[.0,.173]].map(k=>new T.Vector2(...k)),8))
      add(cap,pt(x,upper+.338,z),qa,1,1,1,0x39505c,-1)
      nearFurniture=false
      return
    }
    drum(x,ground,z,.135,height,dark,7,.58)
    drum(x,ground+height,z,.27,.48,cork,7,1,4)
    drum(x,ground+height+.48,z,.32,.2,blue,7,.78)
  }
  // Keep the academy and outer school dials on the very same world time.
  const academyHands=[]
  // A clock installed on the facade of the academy.
  function dial(x,y,z,r){
    q.setFromEuler(new T.Euler(0,yaw,0,'YXZ'))
    add(shape('clockface',()=>new T.CircleGeometry(1,32)),pt(x,y,z),q,r,r,1,warm,4)
    wheel(x,y,z+.09,r,.12,brass,0,0)
    for(let j=0;j<12;j++){
      const a=j*pi/6
      rod(x+.76*r*s(a),y+.76*r*c(a),z+.1,x+.91*r*s(a),y+.91*r*c(a),z+.1,.081,ink)
    }
    const face=new T.Group(),enamel=new T.MeshBasicMaterial({color:ink})
    face.position.copy(pt(x,y,z));face.rotation.y=yaw
    face.name='青穹学园 · 校钟'
    for(const [length,width,offset,speed] of [[.57,.20,.14,pi/6],[.724,.137,.197,tau]]){
      const h=r*length
      const hand=new T.Mesh(new T.BoxGeometry(width,h,.042).translate(0,h*.5,0),enamel)
      hand.position.z=offset
      hand.name=speed===tau?'分针':'时针'
      face.add(hand);academyHands.push({hand,speed})
    }
    root.add(face)
    sphere(x,y,z+.22,.29,.29,.2,brass,4,10)
  }


  // The two station faces follow the curved vehicle envelope. Lifts have a
  // street entrance and a first-floor transfer gallery below the running rail.
  const platformY=20.78, railY=20.08, halfCar=4.68, pitch=9.82

  // An s coordinate runs continuously through the articulations. Forward is
  // towards car 01, right points to seat B. The island platform is on A.
  const cabinCount=6
  const carNumber=n=>Math.max(0,Math.min(5,Math.trunc(+n||0)))
  const centerS=car=>(2.5-carNumber(car))*pitch
  const containingCar=u=>carNumber(Math.round(2.5-u/pitch))
  const benchLimits=(car,sign)=>[1.062,((car===0&&sign>0)||(car===5&&sign<0))?3.119:4.349]
  const seatLists=Array.from({length:cabinCount},(_,car)=>{
    const rows=[]
    for(let row=1;row<=8;row++){
      const sign=row<5?1:-1,[start,end]=benchLimits(car,sign),span=(end-start)/4
      const u=centerS(car)+sign*(start+(sign>0?4.5-row:row-4.5)*span)
      for(let side of ['A','B'])rows.push(Object.freeze({car,row,side,id:String(row).padStart(2,'0')+side,s:u,x:side==='A'?-.846:.846,width:span}))
    }
    return Object.freeze(rows)
  })
  const carSeats=car=>seatLists[carNumber(car)]
  function findSeat(car,id){
    const list=carSeats(car)
    if(typeof id==='number')return list[id]||list[0]
    const key=String(id?.id??id??'01A').toUpperCase().padStart(3,'0')
    return list.find(p=>p.id===key)||list[0]
  }
  const guardS=centerS(0)+2.908
  function walkAisle(u=0,x=0,du=0,dx=0){
    const v=clamp(u+du,-guardS,guardS),car=containingCar(v)
    const offset=Math.abs(v-centerS(car))
    const corridor=.358+.48*(1-sCurve(clamp((offset-.435)/.277,0,1)))
      -.091*sCurve(clamp((offset-4.02)/.365,0,1))
    return {s:v,x:clamp(x+dx,-corridor,corridor),car}
  }
  function metroAxes(m,u,x,h,straight=false){
    const car=containingCar(u),base=straight?centerS(car):u,a=m.rot+m.dir*base/m.r
    const forward=new V(-s(a)*m.dir,0,-c(a)*m.dir)
    const right=new V(c(a)*m.dir,0,-s(a)*m.dir)
    const eye=world(a,m.r+x*m.dir,h,(u-base)*m.dir)
    return {...m,car,s:u,x,eye,forward,right}
  }
  function metroView(t,index=0,u=0,x=0){
    const pos=walkAisle(u,x),v=metroAxes(timetable(t,index),pos.s,pos.x,22.383)
    const aim=v.eye.clone().addScaledVector(v.forward,4)
    aim.y-=.195
    return {...v,aim,fov:74}
  }
  function metroSit(t,index=0,car=0,id='01A'){
    const seat=findSeat(car,id)
    const v=metroAxes(timetable(t,index),seat.s,seat.x,21.996,true)
    const aim=v.eye.clone().addScaledVector(v.right,seat.side==='A'?2.045:-2.045)
    aim.addScaledVector(v.forward,seat.row<=4?-.135:.135)
    aim.y-=.047
    return {...v,aim,fov:74,seat:seat.id,id:seat.id,row:seat.row,seatSide:seat.side}
  }
  function metroHit(t,index=0,car=0,id='01A'){
    const seat=findSeat(car,id),sign=seat.side==='A'?1:-1
    const v=metroAxes(timetable(t,index),seat.s,-.867*sign,21.237,true)
    const forward=v.right.multiplyScalar(sign),right=v.forward.multiplyScalar(-sign)
    const back={center:v.eye.clone().addScaledVector(forward,-.139),forward,right,w:seat.width-.023,d:.073,h:.194}
    back.center.y=21.4
    return {center:v.eye,forward,right,w:seat.width-.012,d:.479,h:.134,back}
  }
  function metroDoorFrame(m,car,u){
    const x=-3.467*(1-clamp(u,0,1))
    const v=metroAxes(m,centerS(car),x,22.383,true)
    const aim=v.eye.clone().addScaledVector(v.right,3.25)
    aim.y-=.181
    return {...v,aim,fov:74}
  }
  function metroDoor(t,index=0,car=0,u=0){return metroDoorFrame(timetable(t,index),car,u)}
  function metroPlatform(station,index=0,car=0){
    const i=mod(Math.round(station),6),m=timetable(0,index)
    return metroDoorFrame({...m,station:i,name:stations[i],rot:stationAngle(i),speed:0,distance:0,open:0,state:'候车'},car,0)
  }
  const metro={cars:cabinCount,pitch,seats:carSeats,seat:findSeat,center:centerS,car:containingCar,walk:walkAisle,
    view:metroView,sit:metroSit,hit:metroHit,platform:metroPlatform,door:metroDoor}

  // The seat plaques, route strip, boarding signs and the two end-wall
  // prints share one small local atlas. No external image requests.
  const printCanvas=document.createElement('canvas')
  printCanvas.width=2048;printCanvas.height=1024
  const print=printCanvas.getContext('2d'),metroCards=new Map()
  function card(name,x,y,w,h,bg,text,fg='#fff8d9',size=65){
    metroCards.set(name,[x,y,w,h])
    print.fillStyle=bg;print.fillRect(x,y,w,h)
    if(text){
      print.textAlign='center';print.textBaseline='middle'
      print.font='bold '+size+'px "Microsoft YaHei",sans-serif'
      print.fillStyle=fg;print.fillText(text,x+w*.5,y+h*.515,w-18)
    }
  }
  for(let j=0;j<16;j++){
    const seat=carSeats(0)[j]
    card(seat.id,(j%8)*128,Math.floor(j/8)*62,128,62,j%2?'#26536a':'#176f77',seat.id,'#fff8d9',46)
  }
  for(let k=0;k<6;k++){
    card('car'+k,k*170,125,170,99,'#173a51','0'+(k+1),'#ffde9b',74)
  }
  card('map',0,225,1024,121,'#fff0cf')
  print.fillStyle='#197b80';print.fillRect(73,46+225,872,8)
  for(let j=0;j<6;j++){
    const u=79+j*173
    print.fillStyle=['#1d8975','#4077a6','#b65556','#ac5a2e','#488540','#584485'][j]
    print.beginPath();print.arc(u,275,12,0,tau);print.fill()
    print.font='bold 28px "Microsoft YaHei",sans-serif'
    print.fillText(stations[j],u,314,151)
    print.font='bold 19px sans-serif';print.fillText('C0'+(j+1),u,244)
  }
  card('exit',0,347,512,66,'#124f59','青穹环线    •    下车侧   ↓','#c2fff6',39)
  card('inside',512,347,512,66,'#204660','青穹环线    •    城心线','#ffebba',39)
  card('coast',0,414,512,610,'#fff1d9')
  card('tree',512,414,512,610,'#fff1d9')
  for(let j=0;j<2;j++){
    print.save();print.translate(512*j,414)
    const grad=print.createLinearGradient(0,0,0,433)
    grad.addColorStop(0,j?'#103150':'#3667ad')
    grad.addColorStop(1,j?'#189e9d':'#7dd8e8')
    print.fillStyle=grad;print.fillRect(20,20,472,439)
    function disc(x,y,r,fill){
      print.fillStyle=fill;print.beginPath();print.arc(x,y,r,0,tau);print.fill()
    }
    disc(356,131,59,j?'#ffc987':'#ffdf8a')
    for(let q=0;q<25;q++){
      const x=31+(q*71)%452,y=34+(q*37)%171
      disc(x,y,1+q%3,'#fff9d2')
    }
    if(j){
      for(let k=0;k<9;k++){
        const a=(k-4)*.281
        const X=255+130*s(a),Y=199-91*c(a)+Math.abs(k-4)*7
        print.strokeStyle='#f2ca9e';print.lineWidth=9
        print.beginPath();print.moveTo(256,411);print.quadraticCurveTo(256,209,X,Y);print.stroke()
        for(let q=0;q<5;q++)disc(X+32*c(q*2.11),Y+32*s(q*2.18),26,['#7becad','#5bdbbb','#1facae','#a4f0cb'][(q+k)%4])
      }
      print.strokeStyle='#ffe5aa';print.lineWidth=4
      print.beginPath();print.ellipse(256,283,119,23,-.13,0,tau);print.stroke()
    }else{
      for(let k=0;k<6;k++)disc(63+k*32,207+15*c(k),27+k%3*9,'#fff9eb')
      for(let k=0;k<5;k++){
        print.fillStyle='#ffd8a8';print.fillRect(29+91*k,288,87,50)
        print.fillStyle='#224572';print.fillRect(32+91*k,293,81,26)
        print.fillStyle='#26868b';print.fillRect(29+91*k,325,87,10)
        print.fillStyle='#15385e';print.fillRect(47+91*k,340,12,66)
      }
      print.fillStyle='#21334c';print.fillRect(20,338,472,8)
    }
    for(let k=0;k<3;k++){
      print.fillStyle=['#38c4c1','#1c8aa8','#185782'][k]
      const h=402+k*19
      print.beginPath();print.moveTo(20,h)
      for(let i=0;i<12;i++)print.quadraticCurveTo(39+i*39.3,h-18,20+(i+1)*39.3,h)
      print.lineTo(492,460);print.lineTo(20,460);print.closePath();print.fill()
    }
    print.fillStyle='#153952';print.font='bold 49px "Microsoft YaHei",sans-serif'
    print.fillText(j?'源 之 大 树':'蔚 蓝 之 心',256,513)
    print.font='bold 23px "Segoe UI",sans-serif'
    print.fillText(j?'M E M O R Y    G A R D E N':'A Z U R E    •    4 6 0 4',256,566)
    print.restore()
  }
  // The companion half of the atlas contains hand-drawn cabin finishes.
  // The grain is repeatable without consuming any of the city's random seed.
  const variable=(i,j)=>.5+.5*s(i*782.23+j*13.22+s(j*7.046))
  card('deck',1024,0,1024,224,'#9c6747')
  print.save();print.translate(1024,0)
  for(let j=0;j<14;j++){
    const y=j*16
    print.fillStyle=['#c7885a','#d09265','#d0976e','#ba8256','#c58763'][j*3%5]
    print.fillRect(0,y,1024,15.55)
    const u=289+(j*271)%545
    for(let x of [u-487,u,u+487]){
      print.fillStyle='#57281856';print.fillRect(x,y,.73,16)
      print.fillStyle='#ffe8b630';print.fillRect(x+1,y,1,16)
    }
    for(let k=0;k<11;k++){
      const X=-53+variable(j,k)*880,Y=y+1.1+13.6*variable(k,j)
      print.strokeStyle=k%2?'#ffde9f33':'#54281718';print.lineWidth=.72
      print.beginPath();print.moveTo(X,Y);print.quadraticCurveTo(X+76,Y+2.34*s(k),X+339*variable(k,j+3),Y);print.stroke()
    }
  }
  const vignette=print.createLinearGradient(0,0,0,224)
  for(let d of [0,1]){
    vignette.addColorStop(d,'#2e1311fb');vignette.addColorStop(.227+.546*d,'#542313d9')
    vignette.addColorStop(.341+.318*d,'#6239220f')
  }
  print.fillStyle=vignette;print.fillRect(0,0,1024,224)
  print.restore()
  for(let j=0;j<2;j++){
    const base=j?1536:1024
    card('tide'+j,base,225,512,140,j?'#19445c':'#136165')
    print.save();print.translate(base,225)
    print.fillStyle='#fee6ad';print.beginPath();print.arc(392,55,30,0,tau);print.fill()
    if(j){print.fillStyle='#19445c';print.beginPath();print.arc(404,43,25,0,tau);print.fill()}
    print.fillStyle='#ffe2a7';print.font='bold 31px "Microsoft YaHei",sans-serif'
    print.fillText('青 穹 环 线',128,46)
    print.font='bold 14px sans-serif';print.fillText('C   •   S K Y   L O O P',128,76)
    for(let layer=0;layer<3;layer++){
      print.beginPath();print.moveTo(0,140)
      for(let x=0;x<=512;x+=4)print.lineTo(x,83+layer*16+.09*(512-x)+15*s(x/48+layer))
      print.lineTo(512,140);print.closePath()
      print.fillStyle=['#aceeed','#4097a9','#0c526c'][layer];print.fill()
    }
    for(let k=0;k<5;k++){
      const x=254+k*31,y=18+27*variable(k,j)
      print.strokeStyle='#fffbeb';print.lineWidth=2
      print.beginPath();print.moveTo(x-9,y);print.lineTo(x,y+4);print.lineTo(x+8,y-3);print.stroke()
    }
    print.restore()
    card('arrow'+j,base,497,512,77,'#143c55',j?'请勿倚靠  ◀':'▶  留意脚下','#d7fbff',34)
  }
  card('cooling',1024,366,1024,130,'#9cabb8')
  print.fillStyle='#263849';print.fillRect(1033,376,1006,110)
  for(let j=0;j<49;j++){
    const x=1036+j*20.5
    print.fillStyle='#647789';print.fillRect(x,376,14,110)
    print.fillStyle='#bed3dd';print.fillRect(x,376,4,110)
  }
  card('weave',1024,575,1024,216,'#fafafa')
  for(let j=0;j<128;j++){
    print.strokeStyle='#1c232922';print.lineWidth=1.4
    print.beginPath();print.moveTo(1024+j*8,575);print.lineTo(1024+j*8,790);print.stroke()
    for(let y=590+j%2*7;y<783;y+=14){
      print.fillStyle='#2a314120';print.fillRect(1026+j*8,y,2.35,2.35)
    }
  }
  print.fillStyle='#45545d48';print.fillRect(1024,588,1024,1.4);print.fillRect(1024,774,1024,1.4)
  for(let i=0;i<76;i++){
    print.fillStyle='#ffffff';print.fillRect(1027+i*13.5,589,7,1.2);print.fillRect(1027+i*13.5,775,7,1.2)
  }
  card('baseVent',1024,792,1024,68,'#684334')
  for(let i=0;i<46;i++){
    const x=1042+i*21.5
    print.fillStyle='#3b231b';print.fillRect(x,800,10,49)
    print.fillStyle='#a07c62';print.fillRect(x,849,11,2)
  }
  card('threshold',1024,861,1024,163,'#2b5057')
  for(let i=0;i<18;i++){
    print.beginPath();print.moveTo(1043+i*56,930);print.lineTo(1061+i*56,912);print.lineTo(1079+i*56,930)
    print.strokeStyle='#ffc96d';print.lineWidth=8;print.stroke()
    print.beginPath();print.moveTo(1043+i*56,977);print.lineTo(1061+i*56,959);print.lineTo(1079+i*56,977)
    print.strokeStyle='#baded9';print.stroke()
  }
  const carriageMap=new T.CanvasTexture(printCanvas)
  carriageMap.colorSpace=T.SRGBColorSpace;carriageMap.anisotropy=8
  const cardMat=batches.length
  batches.push({p:[],n:[],uv:[],col:[],idx:[],material:new T.MeshBasicMaterial({map:carriageMap,vertexColors:true})})
  const finishMat=batches.length
  batches.push({p:[],n:[],uv:[],col:[],idx:[],material:new T.MeshLambertMaterial({
    map:carriageMap,vertexColors:true,emissive:0xffdab4,emissiveMap:carriageMap,emissiveIntensity:.04
  })})
  batches[finishMat].material.userData.coast='subway'
  batches[finishMat].material.onBeforeCompile=shader=>{
    const varying='varying float liningY;varying vec2 liningXZ;\n'
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      liningY=position.y;
      liningXZ=position.xz;
    `)
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance*=vColor.rgb;
      if(liningY>20.811&&liningY<20.824){
        // Contact below each plinth and a trace of the two ceiling
        // lights in the lacquer. The aisle is clear at each doorway.
        float radius=length(liningXZ);
        float rr=radius<221.?219.22:222.78;
        float a=atan(liningXZ.x,liningXZ.y);
        float chord=(mod(a*rr,9.82)-4.91)/rr;
        float along=abs(radius*sin(chord));
        float across=abs(radius*cos(chord)-rr);
        float foot=length(vec2(along-.976,across-.673));
        float contact=smoothstep(.411,.759,across)*smoothstep(.818,1.114,along);
        float shoe=1.-smoothstep(.046,.17,foot);
        float floorShade=1.-.56*contact-.33*shoe;
        float glint=1.-smoothstep(.051,.28,abs(across-.431));
        float facing=abs(dot(normalize(vViewPosition),normal));
        diffuseColor.rgb*=floorShade;
        totalEmissiveRadiance*=floorShade;
        totalEmissiveRadiance+=vec3(.051,.031,.023)*glint*floorShade*pow(1.-clamp(facing,0.,1.),2.);
      }else if(liningY>21.16&&liningY<21.55){
        vec2 uvSeat=vec2((vMapUv.x-.75)*2.031746,((1.-vMapUv.y)*1024.-683.)/211.);
        vec2 p=abs(uvSeat)-.355;
        float piping=length(max(p,0.))+min(max(p.x,p.y),0.)-.066;
        float blur=clamp(fwidth(piping),.003,.063);
        float binding=1.-smoothstep(.005,.009+blur,abs(piping));
        float crease=1.-smoothstep(.005,.030+blur,abs(piping+.021));
        float stitch=1.-smoothstep(.18,.39,abs(fract(uvSeat.x*32.+uvSeat.y*31.)-.5));
        float sharp=1.-smoothstep(.018,.066,blur);
        float lift=1.-smoothstep(.003,.096,abs(piping+.095));
        vec3 dye=vec3(1.)*(.945+.117*lift-.255*crease-.19*smoothstep(.014,.068,piping));
        diffuseColor.rgb*=dye;
        totalEmissiveRadiance*=dye;
        totalEmissiveRadiance+=vec3(.093,.108,.092)*(.25+.75*stitch)*sharp*binding;
      }else if(liningY>23.32&&liningY<23.36){
        vec2 r=vec2((vMapUv.x-.75)*2.004,((1.-vMapUv.y)*1024.-683.)/214.);
        vec2 cover=abs(r)-vec2(.424,.391);
        float reveal=length(max(cover,vec2(0.)))+min(max(cover.x,cover.y),0.)-.05;
        float blur=clamp(fwidth(reveal),.003,.05);
        float line=1.-smoothstep(.004,.009+blur,abs(reveal));
        float screw=length(vec2((fract(r.x*6.)-.5)/6.,abs(r.y)-.466));
        float stud=1.-smoothstep(.008,.013+blur,screw);
        vec2 hand=abs(vec2(r.x,abs(r.y)-.343))-vec2(.077,.019);
        float hook=1.-smoothstep(.001,.009+blur,max(hand.x,hand.y));
        float slot=1.-smoothstep(.039,.05+blur,abs(abs(r.y)-.18));
        float ribs=smoothstep(.172,.403,abs(fract(r.x*53.)-.5));
        float louver=(.29+.59*ribs)*slot*(1.-smoothstep(.311,.34,abs(r.x)));
        float panel=1.-.68*line-.48*stud-.74*hook-.65*louver;
        diffuseColor.rgb*=.917*panel;
        totalEmissiveRadiance*=.314*panel;
      }else if(liningY>23.51){
        vec2 p=vec2((vMapUv.x-.75)*4.93,((1.-vMapUv.y)*1024.-431.)*.00453);
        p.x=abs(p.x)-.63;
        float angle=atan(p.y,p.x),r=length(p),blur=clamp(fwidth(r),.003,.052);
        float grille=1.-smoothstep(.21,.237+blur,r);
        float steel=1.-smoothstep(.005,.011+blur,abs(r-.223));
        float spokes=smoothstep(.91,.989,cos(angle*8.));
        float blade=.57+.36*cos(angle*9.-r*22.);
        float rib=smoothstep(.19,.45,abs(fract(r*35.)-.5));
        float hub=1.-smoothstep(.026,.038+blur,r);
        vec3 fan=vec3(.019,.036,.051)*blade+vec3(.119,.161,.184)*(rib*.49+spokes*.98+hub);
        diffuseColor.rgb=mix(diffuseColor.rgb*.7,fan,grille)+vec3(.196,.242,.289)*steel;
        totalEmissiveRadiance*=.15;
      }
    `)
  }
  const facePlane=new T.PlaneGeometry(1,1)
  function railFace(x,y,z,w,h,spin,tint,cardName=null,mat=0,flat=false){
    const g=cardName?shape('metroCard'+cardName,()=>{
      const plane=facePlane.clone(),uv=plane.attributes.uv
      const [u,v,w,h]=metroCards.get(cardName)
      for(let j=0;j<4;j++)uv.setXY(j,(u+1+uv.getX(j)*(w-2))/2048,1-(v+1+(1-uv.getY(j))*(h-2))/1024)
      return plane
    }):mat===8?shape('metroPane'+w,()=>{
      const pane=facePlane.clone(),uv=pane.attributes.uv
      const code=w<1?1:w<2?2:w<3?3:4
      for(let i=0;i<4;i++)uv.setX(i,uv.getX(i)+2*code)
      return pane
    }):facePlane
    if(flat)q.setFromEuler(new T.Euler(flat<0?pi/2:-pi/2,yaw+spin,0,'YXZ'))
    else q.setFromAxisAngle(up,yaw+spin)
    add(g,pt(x,y,z),q,w,h,1,tint,cardName?(mat===finishMat?finishMat:cardMat):mat,1,1,1)
  }
  // A single strip of prepainted departure signs. Both directions use
  // the same image, selecting a cell at each arrival and departure.
  const stopsSheet=document.createElement('canvas')
  stopsSheet.width=512;stopsSheet.height=1024
  const board=stopsSheet.getContext('2d')
  board.textAlign='center';board.textBaseline='middle'
  for(let i=0;i<12;i++){
    const j=i%6,y=i*84
    board.fillStyle='#112f41';board.fillRect(0,y,512,84)
    board.fillStyle='#'+accents[j].toString(16).padStart(6,'0')
    board.fillRect(9,y+12,8,60)
    board.font='bold 31px "Microsoft YaHei", sans-serif'
    board.fillText(i<6?'本 站':'下一站',88,y+42)
    board.fillStyle='#94bcc3';board.font='bold 26px "Segoe UI",sans-serif'
    board.fillText('C0'+(j+1),181,y+42)
    board.fillStyle='#fff1bd';board.font='bold 40px "Microsoft YaHei",sans-serif'
    board.fillText(stations[j],355,y+42,259)
  }
  function stationDisplay(){
    const map=new T.CanvasTexture(stopsSheet)
    map.colorSpace=T.SRGBColorSpace
    map.repeat.y=80/1024
    const mat=batches.length
    batches.push({p:[],n:[],uv:[],col:[],idx:[],material:new T.MeshBasicMaterial({map})})
    return {mat,map}
  }

  // Low-iron guard panels sit in two continuous rebated channels. The
  // opaque ceramic dots distinguish the upper edge against bright sky.
  const guardGlass=batches.length
  const paneMat=new T.MeshPhongMaterial({color:0xb2dcea,side:T.DoubleSide,opacity:.168,
    transparent:true,depthWrite:false,shininess:59,specular:0xb4d6e2})
  paneMat.forceSinglePass=true
  paneMat.onBeforeCompile=shader=>{
    const st='varying vec2 guardUV;varying vec3 guardWorld;\n'
    shader.vertexShader=st+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      guardUV=uv;guardWorld=(modelMatrix*vec4(position,1.)).xyz;
    `)
    if(skin)skin.attach(shader,['reflection'])
    shader.fragmentShader=st+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 eyeLine=normalize(vViewPosition);
      float angle=1.-abs(dot(eyeLine,normal));
      float rim=pow(angle,3.);
      vec2 dotRow=vec2(fract(guardUV.x*19.)-.5,(guardUV.y-.714)*11.);
      float aa=min(.32,length(fwidth(guardUV))*.78);
      float frit=1.-smoothstep(.14-aa,.23+aa,length(dotRow));
      float seal=1.-smoothstep(.0,.034,min(guardUV.y,1.-guardUV.y));
      diffuseColor.a=.127+.39*rim+.21*seal+.72*frit;
      diffuseColor.rgb*=.29+.57*frit;
      ${skin?`vec3 reflected=districtReflection(guardWorld,districtWorld(reflect(-eyeLine,normal)),1.14);
      totalEmissiveRadiance+=reflected*(.418+.48*rim)+vec3(.017,.075,.102)*seal;`:''}
    `)
  }
  batches.push({p:[],n:[],uv:[],col:[],idx:[],material:paneMat})
  const endMark=batches.length
  const marker=document.createElement('canvas')
  marker.width=512;marker.height=152
  const paintEnd=marker.getContext('2d')
  paintEnd.fillStyle='#163345';paintEnd.fillRect(0,0,512,152)
  paintEnd.fillStyle='#ffc05d';paintEnd.fillRect(0,0,512,9);paintEnd.fillRect(0,143,512,9)
  paintEnd.beginPath();paintEnd.fillStyle='#f34934';paintEnd.arc(72,76,48,0,tau);paintEnd.fill()
  paintEnd.fillStyle='#fff';paintEnd.fillRect(39,65,66,22)
  paintEnd.textAlign='center';paintEnd.textBaseline='middle'
  paintEnd.font='bold 51px "Microsoft YaHei",sans-serif';paintEnd.fillText('站 台 尽 头',313,56,340)
  paintEnd.fillStyle='#ffda98';paintEnd.font='600 23px "Segoe UI",sans-serif'
  paintEnd.fillText('END OF PLATFORM',313,108,334)
  const markMap=new T.CanvasTexture(marker)
  markMap.colorSpace=T.SRGBColorSpace;markMap.anisotropy=4
  batches.push({p:[],n:[],uv:[],col:[],idx:[],material:new T.MeshLambertMaterial({map:markMap,emissive:0xffdd9a,emissiveMap:markMap,emissiveIntensity:.39})})
  function railSite(a,x,r){site(a+x/tramR,r)}
  function guardPost(x,z,base=platformY+.159,h=.966,paint=0x4e6979){
    // No buried end faces between shoe, post and cap.
    const steel=shape('guardPost',()=>{
      const g=cube.clone()
      g.setIndex([...g.index.array].filter((_,i)=>i<12||i>=24))
      return g
    })
    add(steel,pt(x,base+h*.5,z),qa,.071,h,.071,paint)
  }
  for(let i=0;i<6;i++){
    const a=stationAngle(i), tint=accents[i], tone=facade[i]
    site(a,tramR)
    footprint(-3,-4,45.2,19.4,.53)
    for(const side of [-1,1]){
      const front=tramR+side*3.37,back=side<0?210.6:229.89
      const width=Math.abs(back-front),mid=(back+front)*.5
      const arc=(r,y,w,h,col,mat=0,x0=-32.4,x1=32.4)=>{
        site();band(r,y,w,h,col,mat,Math.ceil((x1-x0)/2.4),a+x0/tramR,a+x1/tramR)
      }
      arc(mid,18.32,width-.53,1.76,ink)
      arc(mid,20.08,width,.46,pearl)
      arc(mid,20.54,width,.24,0xb8cbd4)
      arc(mid,19.47,width-.45,.16,tint,4)
      arc(front+side*.545,platformY,.395,.028,0xffbd56,0,-31.32,31.32)
      arc(front+side*.12,platformY,.1,.021,white,0,-32.12,32.12)
      arc(front+side*.286,20.46,.58,.089,dark)
      // The curved deck and the cap follow the same chainage as the
      // railway. The tangential offsets differ on the two platform faces.
      const fenceR=back-side*.105
      function rimBay(r,x0,x1,steps){
        site()
        for(const [y,h,w,f] of [[0,.165,.117,0x486074],[1.117,.087,.102,white]])
          band(r,platformY+y,w,h,f,0,steps,a+x0/tramR,a+x1/tramR)
        const step=(x1-x0)/steps
        for(let j=0;j<=steps;j++){
          if(j!==0&&j!==steps){
            railSite(a,x0+j*step,r);guardPost(0,0)
          }
          if(j===steps)continue
          const d=step*.5/tramR
          railSite(a,x0+(j+.5)*step,r*c(d))
          railFace(0,platformY+.64,0,2*r*s(d)-.055,.96,0,white,null,guardGlass)
        }
      }
      const endAt=32.224
      if(side===1)rimBay(fenceR,-endAt,endAt,28)
      else{
        rimBay(fenceR,-endAt,-8.65,10)
        rimBay(fenceR,-4.15,endAt,16)
        for(const x of [-8.65,-4.15]){
          railSite(a,x,fenceR);guardPost(0,0)
        }
        // The open segment connects to the stair landing only.
        rimBay(206.71,-8.65,-4.15,2)
        railSite(a,-4.15,206.71);guardPost(0,0)
        for(const [x,r] of [[-4.15,206.71],[-8.65,210.09]]){
          const w=fenceR-r
          railSite(a,x,(r+fenceR)*.5)
          box(0,platformY,0,.109,.165,w,0x486074)
          box(0,platformY+1.117,0,.098,.087,w,white)
          const n=x<-8?1:2
          for(let j=0;j<n;j++)railFace(0,platformY+.64,(j+.5-n*.5)*w/n,w/n-.055,.96,pi/2,white,null,guardGlass)
          if(n===2)guardPost(0,0)
        }
      }
      for(const end of [-1,1]){
        // Close the cut faces of the open lathed deck section.
        railSite(a,end*32.4,mid)
        box(end*.0235,18.32,0,.047,1.76,width-.53,ink)
        box(end*.021,20.08,0,.042,.695,width,alloy)
        box(end*.054,19.47,0,.014,.16,width-.46,tint,4)
        for(const z of [-1,1]){
          box(end*.084,18.42,z*(width*.5-.516),.087,.96,.182,alloy)
          for(let y of [18.47,19.238])box(end*.139,y,z*(width*.5-.516),.024,.098,.098,dark)
        }
        // The tactile dots turn across the full clear walking strip.
        const stripe=width-1.558-.3475
        arc(front+side*(.3475+stripe*.5),platformY,stripe,.028,0xffbd56,0,end<0?-31.86:31.32,end<0?-31.32:31.86)
        const first=.184,last=width-.105,span=last-first,n=side===1?4:5
        railSite(a,end*endAt,front)
        const center=side*(first+last)*.5
        box(0,platformY,center,.118,.165,span+.081,0x486074)
        box(0,platformY+1.117,center,.104,.087,span+.103,white)
        for(let j=0;j<=n;j++){
          const z=side*(first+span*j/n)
          guardPost(0,z)
          if(j!==n)railFace(0,platformY+.64,z+side*span/(2*n),span/n-.055,.96,pi/2,white,null,guardGlass)
          if(j===0||j===n){
            box(0,platformY+.558,z,.084,.456,.081,dark)
            for(let k of [.61,.84])box(0,platformY+k,z,.093,.118,.087,0xffa02c,4)
          }
        }
        const location=side*(first+span/n*1.5)
        for(let j of [-1,1]){
          // Two clamping bars pick up the adjacent mullions. The sign's
          // outside face stops short of the laminated pane.
          box(-end*.037,platformY+.81+j*.123,location,.028,.053,span/n+.032,alloy)
        }
        box(-end*.064,platformY+.622,location,.026,.376,1.172,0x223542)
        railFace(-end*.08,platformY+.81,location,1.149,.348,-end*pi/2,white,null,endMark)
        // A low-maintenance wayfinding plate on the approach face. Both
        // faces share a pair of rails; the glass stays behind the carrier.
        placard(-end*.047,platformY+.81,location,1.148,.178,i,end*pi/2)
      }
      const roofEnd=tramR+side*3.96,slab=Math.abs(back-roofEnd)/3
      const bay=56.5/24
      // Folded sheet profiles share a station's 24 spans. Separate corner
      // normals keep the metal edges crisp without modelling buried faces.
      function sheet(name,profile,paint,span=56.5){
        site(a)
        const panels=shape('canopy'+side+name,()=>{
          const p=[],idx=[]
          for(let f=1;f<profile.length;f++){
            const off=p.length/3
            for(let k=0;k<=24;k++){
              const angle=(k-12)*span/(24*tramR)
              for(let [u,y] of [profile[f-1],profile[f]]){
                const r=roofEnd+side*u
                p.push(s(angle)*r,y,c(angle)*r)
              }
              const o=off+2*k
              if(k<24)idx.push(o,o+1,o+3,o,o+3,o+2)
            }
          }
          const g=new T.BufferGeometry()
          g.setAttribute('position',new T.Float32BufferAttribute(p,3))
          g.setIndex(side<0?idx.reverse():idx);g.computeVertexNormals()
          return g
        })
        add(panels,pt(0,0,0),qa,1,1,1,paint)
      }
      for(let j=0;j<3;j++){
        arc(roofEnd+side*(j+.5)*slab,25.22+.176*j,slab+.004,.32,j===1?0x6ab6c8:pearl,0,-28.25,28.25)
        const y=25.566+.176*j,u=(j+.08)*slab,w=(j+.8)*slab
        sheet('glass'+j,[[u,y-.036],[u,y],[w,y],[w,y-.036]],j===1?0x7bc5da:0x7d9fac,56.3)
      }
      arc(roofEnd+side*.12,25.09,.23,.51,tone,0,-28.32,28.32)
      arc(roofEnd+side*.048,25.12,.22,.12,tint,4,-28.34,28.34)
      arc(back-side*.29,25.46,.17,.49,white,0,-28.3,28.3)
      // Drain to the track-side fascia, with returns to a pair of columns.
      sheet('lip',[[.23,25.577],[.38,25.577],[.38,25.624],[.431,25.624],[.431,25.55]],0x586f7c)
      const strap=shape('seam'+side,()=>{
        const p=[],idx=[]
        function surface(a,b,c,d){
          const n=p.length/3
          p.push(...a,...b,...c,...d);idx.push(n,n+1,n+2,n,n+2,n+3)
        }
        for(let j=0;j<3;j++){
          const y=25.609+.176*j,l=y-.078,z=side*(j?j*slab-.018:.43),
                w=side*((j+1)*slab-(j===2?0:.018))
          surface([-.5,y,z],[-.5,y,w],[.5,y,w],[.5,y,z])
          surface([-.5,y,z],[-.5,l,z],[-.5,l,w],[-.5,y,w])
          surface([.5,y,w],[.5,l,w],[.5,l,z],[.5,y,z])
          if(j)surface([-.5,y-.176,z],[-.5,y,z],[.5,y,z],[.5,y-.176,z])
        }
        const g=new T.BufferGeometry()
        g.setAttribute('position',new T.Float32BufferAttribute(p,3))
        g.setIndex(side<0?idx.reverse():idx);g.computeVertexNormals()
        return g
      })
      for(let k=-12;k<=12;k++){
        railSite(a,k*bay,roofEnd)
        if(Math.abs(k)===12){
          for(let j=0;j<3;j++)box(0,25.216+j*.176,side*(j+.5)*slab,.084,.395,slab+.01,alloy)
        }else add(strap,pt(0,0,0),qa,k%6?.074:.116,1,1,k%6?0xc4d2d1:0x8298a2)
      }
      for(let x of [-28,-14,0,14,28]){
        railSite(a,x,back-1.16*side)
        if(Math.abs(x)===14){
          const e=Math.sign(x)*.204,z=-side*(3*slab-1.16-.31)
          rod(e,21.738,0,e,24.897,0,.065,0x788c8c)
          rod(e,24.88,0,e,25.126,z,.065,0x819598)
          rod(e,25.074,z,e,25.326,z,.086,alloy)
          for(const y of [22.09,23.91,24.841])box(e*.9,y,0,.206,.068,.153,alloy)
          box(e,21.704,0,.155,.198,.164,dark)
        }
        box(0,platformY,0,.255,4.88,.29,dark)
        box(0,platformY+.06,0,.52,.91,.46,pearl)
        rod(0,23.78,0,0,25.15,-side*(width-1.81),.12,alloy,.85)
        box(0,25.024,-side*(width*.5-1.38),.23,.212,width-.63,white)
        box(0,22.37,side*.164,.16,.8,.064,tint,4)
      }
      // The white entrance pylons hold the two glass lift cores.
      for(let x of [-22.42,22.42]){
        const r=back-side*1.86
        railSite(a,x,r)
        footprint(0,0,5.2,4.6,.49)
        box(0,ground,0,3.94,14.65,3.08,0x79b2c7,2)
        box(0,platformY,0,3.84,3.97,3.01,0x6e9db5,2)
        for(let k of [-1,1]){
          box(k*1.89,ground,0,.49,18.72,3.22,pearl)
          box(k*1.89,ground+.71,side*1.637,.24,17.2,.089,tint,4)
          for(let y of [ground,platformY]){
            if(y===ground)box(k*.564,y,side*1.568,1.09,2.36,.088,0x1b475c)
            box(k*.564,y,-side*1.568,1.09,2.36,.088,ink)
            box(k*.564,y+.76,-side*1.614,.89,1.4,.04,0x70b7c9)
            if(y===ground)box(k*.564,y+.76,side*1.614,.89,1.4,.04,0x70b7c9)
          }
        }
        // The elevated cab opens only onto the concourse. Its outward
        // wall has a high fixed transom over a single opaque spandrel.
        box(0,platformY,side*1.55,3.312,1.54,.084,alloy)
        box(0,platformY+1.54,side*1.548,3.314,.881,.082,0x1d4056)
        box(0,platformY+1.625,side*1.596,3.116,.718,.033,0x75b3c9)
        box(0,platformY+1.28,side*1.608,3.302,.088,.051,tint,4)
        for(let j=-3;j<=3;j++){
          box(j*.418,platformY+1.596,side*1.628,.046,.779,.034,alloy)
        }
        box(0,platformY+2.414,side*1.555,3.314,.266,.081,pearl)
        // Floor indicator and call plate on the actual boarding side.
        box(0,platformY+2.393,-side*1.55,2.368,.24,.088,ink)
        for(let j=-1;j<=1;j++)box(.127*j,platformY+2.47,-side*1.606,.079,.091,.026,j===1?tint:0x517777,j===1?4:0)
        box(1.36,platformY+.939,-side*1.549,.184,.376,.091,alloy)
        box(1.36,platformY+1.07,-side*1.607,.107,.107,.038,dark)
        box(1.36,platformY+1.086,-side*1.633,.079,.079,.019,tint,4)
        for(let y of [ground+2.55,12.18,17.53,platformY+2.68]){
          box(0,y,0,4.49,.37,3.45,white)
          box(0,y+.38,0,4.51,.115,3.47,tint,4)
        }
        placard(0,9.86,side*1.752,4.12,.83,13,side<0?pi:0)
        placard(0,24.34,-side*1.729,3.97,.68,13,side>0?pi:0)
      }
      // The front eave and platform name cards read from both sides.
      for(let x of [-9.3,8.9]){
        railSite(a,x,front+side*4.19)
        box(0,23.18,0,6.8,1.08,.21,dark)
        placard(0,23.725,-side*.112,6.58,.97,i,side>0?pi:0)
        placard(0,23.725,side*.112,6.58,.97,i,side<0?pi:0)
        for(let j of [-1,1])rod(j*2.85,24.21,0,j*2.85,25.62,0,.056,dark)
        if(x>0)bench(0,platformY,side*.144,3.55,-side)
      }
      railSite(a,-side*4.16,back-side*.226)
      box(0,21.99,0,7.24,1.45,.34,ink)
      placard(0,22.71,side*.188,7.12,1.22,i,side<0?pi:0)
      placard(0,22.71,-side*.188,7.12,1.22,i,side<0?0:pi)
      for(let j of [-1,1])box(j*3.42,platformY,0,.147,2.61,.22,white)
      // Extra small station furnishings are culled beyond the central district.
      localDetail('C0'+(i+1)+' · 站台器物',a,mid,()=>{
        for(let car=0;car<6;car++){
          site(a-side*centerS(car)/(tramR+1.78*side),front+side*1.57)
          railFace(0,20.786,0,.99,.577,side>0?0:pi,white,'car'+car,0,true)
          for(let d of [-1,1]){
            railFace(d*.839,20.785,0,.094,1.14,0,white,null,0,true)
            railFace(d*.839,20.786,side*.566,.45,.081,0,white,null,0,true)
          }
        }
        for(let j=0;j<27;j++){
          let x=-31.2+j*2.4
          railSite(a,x,front)
          // Recessed joints stop at u=.78, behind the tactile strip.
          railFace(0,20.783,side*1.9375,.047,2.315,0,alloy,null,0,true)
          if(Math.abs(x)<27){
            box(0,25.13,side*1.07,1.89,.1,.136,0xfff7cc,4)
            box(0,25.48,side*(width-.69),1.76,.097,.138,0xffedb0,4)
          }
        }
        for(let x of [-30.22,-17.35,16.79,30.17]){
          railSite(a,x,back-side*.92)
          if(Math.abs(x)<28)bench(0,platformY,0,3.04,-side)
          else{
            box(0,platformY,0,2.45,.111,.856,0x354552)
            box(0,platformY+.111,0,2.64,.459,.98,pearl)
            railFace(0,platformY+.575,0,2.498,.841,0,0x473931,null,0,true)
            for(let j=-1;j<=1;j++){
              const angle=R()*tau,k=R()
              herb(j*.775,platformY+.812+k*.093,.039,.92,.737+.21*k,.755,0x88aa72,yaw+angle,8)
              herb(j*.744+.17,platformY+.816,-side*.149,.688,.58,.509,i%2?0xffcc65:0xff9b87,yaw+angle+2)
              herb(j*.764-.169,platformY+.8,side*.213,.654,.56,.546,0x79a466,yaw-angle,9)
            }
          }
        }
        for(let x of [-28,28]){
          railSite(a,x,mid)
          // The end-of-shelter beacons hang from the cross girder.
          box(0,23.951,0,1.561,.382,.036,dark)
          rod(0,24.305,0,0,25.082,0,.055,alloy)
          for(let pos of [-.51,0,.51])box(pos,24,0,.28,.27,.045,pos===0?tint:0xffce68,4)
        }
      })
    }
    for(let x of [-22.42,22.42]){
      railSite(a,x,tramR)
      box(0,12.21,0,3.04,.71,15.3,ink)
      box(0,12.92,0,2.85,2.85,15.3,0xb6deee,2)
      box(0,15.77,0,3.08,.37,15.3,pearl)
      for(let k of [-1,1]){
        box(1.54*k,12.78,0,.08,.135,15.3,tint,4)
        for(let j=-3;j<=3;j++)box(k*1.448,12.92,2*j,.103,2.88,.139,pearl)
      }
    }
    // Five short flights share four level rest landings and the open
    // transfer to the platform. All heights are measured from the same
    // datum, including the glass channels and pier bearing pads.
    const steps=79,rise=(platformY-ground)/steps,going=.2865,rest=1.58
    const start=-8.65-steps*going-4*rest
    const runs=[],knots=[[start,ground]],piers=[]
    for(let j=0;j<5;j++){
      const lo=Math.max(0,j*16-1),hi=lo+(j?16:15)
      const x=start+going*lo+rest*j,y=ground+rise*lo
      for(let k=lo;k<hi;k++)runs.push([x+going*(k-lo),ground+(k+1)*rise,k===lo])
      for(let m=1;m<=2;m++)knots.push([x+going*(hi-lo)*m*.5,y+rise*(hi-lo)*m*.5])
      if(j<4){
        const [u,v]=knots.at(-1)
        piers.push([u+rest*.5,v])
        knots.push([u+rest,v])
      }
    }
    site(a)
    function stairSkin(layer){
      return shape('platformStair'+layer,()=>{
        const p=[],idx=[],uv=[]
        const point=(x,y,r,offset=0)=>polar(x/tramR,r,y+offset)
        function face(a,b,c,d,flip=false){
          let n=p.length/3
          for(let q of flip?[d,c,b,a]:[a,b,c,d])p.push(q.x,q.y,q.z)
          if(layer===4)uv.push(0,0,0,1,1,1,1,0)
          idx.push(n,n+1,n+2,n,n+2,n+3)
        }
        const L=206.76,H=210.04
        if(layer===0||layer===2||layer===3)for(const [j,[x,y,first]] of runs.entries()){
          const end=runs[j+1]?.[0]??-8.65
          if(layer===0){
            face(point(x,y,L,-rise),point(x,y,L),point(x,y,H),point(x,y,H,-rise),true)
            face(point(x,y,L),point(x,y,H),point(end,y,H),point(end,y,L))
          }else if(layer===(first?3:2)){
            // Bent slip-resistant nosing, on the tread and the upper
            // edge of the riser. Mark the start of every run in amber.
            const a=point(x-.003,y,L,.003),b=point(x-.003,y,H,.003)
            face(a,b,point(x+.055,y,H,.003),point(x+.055,y,L,.003))
            face(point(x-.003,y,L,-.03),a,b,point(x-.003,y,H,-.03),true)
          }
        }
        if(layer===0||layer===1||layer===4)for(let j=1;j<knots.length;j++){
          const A=knots[j-1],B=knots[j]
          if(layer===0){
            face(point(...A,L,-.458),point(...B,L,-.458),point(...B,H,-.458),point(...A,H,-.458))
          }else for(const sign of [-1,1]){
            const e=208.4+sign*1.64,d=e+sign*.114,r=e+sign*.05
            if(layer===4){
              face(point(...A,r,.327),point(...A,r,1.151),point(...B,r,1.151),point(...B,r,.327))
              continue
            }
            const profile=[[e,-.458],[e,.334],[d,.334],[d,-.458],[e,-.458]]
            for(let l=0;l<4;l++){
              const U=profile[l],V=profile[l+1]
              face(point(...A,...U),point(...A,...V),point(...B,...V),point(...B,...U),sign<0)
            }
            if(j===1||j===knots.length-1){
              const end=j===1?A:B
              face(...profile.slice(0,4).map(v=>point(...end,...v)),(j!==1)===(sign<0))
            }
          }
        }
        const geo=new T.BufferGeometry()
        geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
        if(layer===4)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
        geo.setIndex(idx);geo.computeVertexNormals();return geo
      })
    }
    for(const [k,paint] of [pearl,dark,0x374551,0xf9b744,white].entries())
      add(stairSkin(k),pt(0,0,0),qa,1,1,1,paint,k===4?guardGlass:0)
    for(let side of [-1,1]){
      const r=208.4+side*1.69
      let prior
      for(let [x,y] of knots){
        railSite(a,x,r)
        if(!prior)box(0,y,0,.084,1.204,.089,blue)
        else guardPost(0,0,y+.324,.851,blue)
        const hand=pt(0,y+1.158,0)
        if(prior)joint(prior,hand,.041,white,1,7)
        prior=hand
      }
    }
    site()
    band(208.59,platformY-.57,4.02,.57,white,0,4,a-8.65/tramR,a-4.15/tramR)
    band(206.57,platformY-.31,.056,.12,tint,4,4,a-8.65/tramR,a-4.15/tramR)
    for(const end of [-8.65,-4.15]){
      railSite(a,end,208.59)
      box(end< -8?-.009:.009,platformY-.57,0,.018,.562,4.02,alloy)
    }
    for(const [x,y] of [[start-.59,ground],[-8.06,platformY]]){
      railSite(a,x,208.4)
      box(0,y,0,.548,.028,3.20,0xffbd56)
    }
    railSite(a,-6.4,208.9)
    box(0,ground,0,.65,14.09,2.26,pearl)
    for(const [x,y] of piers){
      railSite(a,x,208.4)
      box(0,ground,0,.61,y-ground-.664,2.24,pearl)
      box(0,y-.664,0,.98,.209,2.94,alloy)
    }
    for(let j=-2;j<=2;j++){
      railSite(a,j*9.5,208.42)
      if(j>=0){
        box(0,6.128,0,9.51,.06,3.14,0xb8bcae)
        box(0,6.19,0,9.5,.03,.15,tint,4)
      }
    }
    railSite(a,0,213.59)
    box(0,ground,0,4.64,.071,14.6,path)
    for(let side of [-1,1]){
      box(side*2.55,ground,0,.31,.122,14.66,pearl)
      box(side*2.74,ground,0,.27,5.18,.31,dark)
    }
    box(0,10.32,0,7.74,1.48,.37,dark)
    placard(0,11.1,-.206,7.43,1.33,i,pi)
    placard(0,11.1,.206,7.43,1.33,12,0)
  }


  // On the inner loop the train body, wheel treads and steel running
  // surface share one rail-head datum. Y rises from the ground up.
  const runningRadius=side=>tramR+side*1.78
  const lineHeads={value:new T.Vector2()}
  const fastenerCount=1776 // ~0.78 m between seats, integer periodicity
  const railMat=new T.MeshLambertMaterial({vertexColors:true})
  railMat.onBeforeCompile=shader=>{
    if(!skin)return
    skin.attach(shader,['reflection'])
    shader.uniforms.uLineHeads=lineHeads
    const photo=globalThis.stock?.surfaces&&globalThis.stock?.relief
    if(photo){
      shader.uniforms.uBedScan={value:globalThis.stock.surfaces}
      shader.uniforms.uBedGrain={value:globalThis.stock.relief}
    }
    shader.vertexShader='varying vec3 roadbed;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec3 placeBed;
      // Use one position convention for instanced clamps and continuous rails.
      #ifdef USE_INSTANCING
        placeBed=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #else
        placeBed=(modelMatrix*vec4(transformed,1.)).xyz;
      #endif
      roadbed=vec3(-placeBed.z,placeBed.y,placeBed.x+870.);
    `)
    const extra=photo?'uniform highp sampler2DArray uBedScan,uBedGrain;\n':''
    shader.fragmentShader=extra+`varying vec3 roadbed;
      uniform vec2 uLineHeads;
      float trackRule(float d,float width,float aa){return 1.-smoothstep(width-aa*.34,width+aa,d);}
    `+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 p=vec3(roadbed.z-870.,roadbed.y,-roadbed.x);
      float rr=length(roadbed.xz),side=rr-221.,rad=abs(side),arm=sign(side);
      float lateral=rad-1.78,offset=abs(lateral);
      vec2 outward=roadbed.zx/rr*vec2(1.,-1.);
      vec3 outward3=vec3(outward.x,0.,outward.y);
      vec3 tangent3=vec3(outward.y,0.,-outward.x);
      float az=atan(roadbed.x,roadbed.z);
      // All three sets on a side are separated by one third of a turn.
      float centre=side<0.?uLineHeads.x:uLineHeads.y;
      float s0=(fract((az-centre)*.477464829275686+.5)-.5)*2.0943951*(221.+1.78*arm);
      float nose=abs(s0);
      float span=1.-smoothstep(28.14,31.123,nose);
      float noseTaper=1.-.286*smoothstep(27.221,30.94,nose);
      float footprint=(1.-smoothstep(.756*noseTaper,1.488*noseTaper,offset))*span;
      float y=roadbed.y;
    
      float railDist=abs(offset-.83);
      vec3 v=districtWorld(vViewPosition),normalWorld=districtWorld(normal);
      float sunH=max(.14,uDistrictSun.y);
      vec2 shadowPlace=vec2(lateral,s0)+vec2(dot(outward3,uDistrictSun)*arm,dot(tangent3,uDistrictSun))*2.02/sunH;
      float sunShade=(1.-smoothstep(1.18,1.77,abs(shadowPlace.x)))*(1.-smoothstep(28.3,30.6,abs(shadowPlace.y)));
      float trainShade=1.-.858*footprint;
      trainShade*=1.-.49*sunShade*(1.-footprint)*(1.-uDistrictTwilight);
      float run=az*221.;
      float aa=clamp(fwidth(run),.002,.22);
      vec2 st=vec2(run,lateral);
      vec3 roughness=texture2D(uDistrictSteel,st*vec2(.113,.413)).rgb;
      float glint=1.-smoothstep(.02,.19,railDist);
      vec3 steelShade=vec3(.056,.063,.084);
      float brilliance=0.;
      float nearDetail=1.-smoothstep(65.,132.,length(vViewPosition));
      float topMask=smoothstep(.69,.94,normalWorld.y);
      #ifndef USE_INSTANCING
       if(y>19.887&&y<19.895){
         float key=az*282.6591789;
         float clipDistance=abs(fract(key+.5)-.5)*.78188;
         float panelDistance=abs(fract(key/5.+.40)-.5)*3.9094;
         float backgap=trackRule(panelDistance,.019,aa);
         float darkBand=1.-smoothstep(.98,1.24,offset);
         vec3 cement=mix(vec3(.244,.271,.288),vec3(.141,.151,.163),darkBand);
         float edge=trackRule(abs(offset-1.191),.023,.008);
         cement*=1.-.647*edge;
         ${photo?`
          vec2 scan=vec2(run*.289,lateral*.283);
          vec3 greyScan=texture(uBedScan,vec3(scan,3.)).rgb;
          vec2 slopes=texture(uBedGrain,vec3(scan,3.)).rg-.5;
          cement*=clamp(.2+1.54*greyScan,.38,1.78);
          vec3 normalAdjust=slopes.x*tangent3+slopes.y*outward3;
          normal=normalize(normal+(viewMatrix*vec4(normalAdjust*.46,0.)).xyz*nearDetail);`:''}
         vec3 oil=texture2D(uDistrictSteel,vec2(run*.071,lateral*.248)).rgb;
         float creep=.42+.53*oil.g+.12*oil.r;
         float dirt=1.-smoothstep(.073,.83,offset+.21*(oil.r-.5));
         cement*=mix(1.,.316+.318*oil.r,dirt);
         cement*=creep*(1.-.67*backgap);
         // A joint template uses the same chainage as the real fasteners.
         vec2 shoe=abs(vec2(clipDistance,railDist));
         float plate=trackRule(max(shoe.x*.881,shoe.y),.14,aa*.62);
         float sleeper=trackRule(max(shoe.x*1.11,shoe.y*.68),.178,aa);
         cement*=mix(1.,1.-.55*plate+.19*max(0.,sleeper-plate),nearDetail);
         cement*=1.-.53*glint;
         float rust=1.-smoothstep(.108,.43,railDist+.07*(oil.g-.5));
         cement*=mix(vec3(1.),vec3(.884,.54,.393),rust);
         float ditch=trackRule(abs(rad-3.267),.069,.01);
         float grate=step(.2,fract(run*5.1));
         cement*=1.-ditch*mix(.44,.83,grate*nearDetail);
         if(rad>3.62){
           float seam=abs(fract(az*117.13781)-.5);
           float mark=1.-smoothstep(.46,.50,seam);
           cement=mix(vec3(.023,.044,.058),vec3(.283,.334,.379),mark);
           float blip=trackRule(abs(rad-4.117),.032,.013);
           cement=mix(cement,vec3(.81,.579,.165),blip);
         }
         diffuseColor.rgb=cement;
       }else if(y>19.891&&rad<2.92){
         float rolling=smoothstep(20.042,20.079,y);
         float crown=smoothstep(.033,.047,railDist);
         float pock=texture2D(uDistrictSteel,vec2(run*.63,y*3.639)).g;
         float rustLine=1.-smoothstep(.006,.021,abs(y-19.975+.009*pock));
         vec3 web=mix(vec3(.065,.041,.024),vec3(.211,.097,.047),.36+.431*pock);
         web*=.77+.27*pock-.32*rustLine;
         vec3 railMetal=mix(web,vec3(.334,.398,.426),rolling);
         railMetal*=.678+.612*roughness.b;
         diffuseColor.rgb=railMetal*(1.-.21*crown);
         brilliance=rolling;
         normalWorld=normalize(normalWorld+outward3*sign(side)*.14*sign(lateral)*sign(offset-.83)*crown*topMask);
       }else if(y>19.62&&rad>4.) {
         diffuseColor.rgb*=.81+.39*roughness.b;
       }
      #else
       brilliance=smoothstep(19.919,19.971,y)*.71;
       diffuseColor.rgb*=.726+.509*roughness.r;
      #endif
      diffuseColor.rgb*=trainShade;
      if(brilliance>.0){
        vec3 ray=reflect(-v,normalWorld);
        float fres=.14+.38*pow(1.-clamp(dot(normalWorld,v),0.,1.),3.);
        vec3 reflec=districtReflection(p,ray,2.32);
        vec3 reflected=mix(vec3(.053,.075,.099),reflec,fres);
        float sunDist=clamp(dot(ray,uDistrictSun),0.,1.);
        float spec=pow(sunDist,156.);
        totalEmissiveRadiance+=trainShade*brilliance*(reflected+spec*vec3(2.4,1.74,1.13)*(1.-uDistrictNight));
      }
      float tint=1.-smoothstep(.01,1.02,abs(offset-1.69));
      float pace=1.-smoothstep(2.8,4.6,abs(mod(s0+4.91,9.82)-4.91));
      totalEmissiveRadiance+=vec3(.089,.062,.032)*uDistrictTwilight*tint*pace*span;
      // Light pools follow the leading pair. Keep the spill under the
      // trailing red marker on the opposite end of each moving unit.
      if(uDistrictTwilight>.01&&nose>28.){
        float delta=max(.0,nose-30.61);
        float spread=.439+.177*delta;
        float fall=smoothstep(.06,2.981,delta)/(1.+.024*delta*delta);
        float beam=exp(-pow(abs(offset-.537)/spread,2.))*fall;
        float led=exp(-delta*1.17)*(1.-smoothstep(.41,1.126,offset))*smoothstep(28.37,30.8,nose);
        float wet=.68+.41*roughness.b+.671*uDistrictWet;
        vec3 pool=mix(vec3(.109,.003,.001)*led,vec3(.281,.206,.126)*beam,step(.0,-arm*s0));
        totalEmissiveRadiance+=uDistrictTwilight*pool*wet*(.39+topMask*.61)*(.76+.58*brilliance);
      }
    `)
  }
  const guideway=assemble('青穹环线 · 无砟轨道',()=>{
    site()
    band(tramR,19.54,8.83,.35,0x8396a1,0,480)
    // Web and chamfered crown, including both narrow running surfaces.
    for(const direction of [-1,1]){
      const r=runningRadius(direction)
      for(const offset of [-.83,.83]){
        const profile=[
          [-.07,19.89],[-.024,19.947],[-.024,20.014],
          [-.045,20.038],[-.035,20.08],
          [.035,20.08],[.045,20.038],[.024,20.014],
          [.024,19.947],[.07,19.89]
        ]
        const continuous=new T.LatheGeometry(profile.reverse().map(([z,y])=>new T.Vector2(r+offset+z,y)),480)
        add(continuous,new V(),qa,1,1,1,0x76818c)
      }
      // Maintenance ledges are recessed through the six platform zones.
      for(let j=0;j<6;j++){
        const from=stationAngle(j)+32.591/tramR,to=stationAngle(j+1)-32.591/tramR
        band(tramR+direction*4.293,19.89,.161,.292,0x49606e,0,68,from,to)
        band(tramR+direction*4.293,20.182,.177,.036,0xa5b6ba,0,68,from,to)
      }
    }
  })
  const guideBody=guideway.children[0]
  guideBody.material=railMat
  guideBody.receiveShadow=true
  guideBody.userData.sunCast=true
  root.add(guideway)
  // Identical clamps stream on either side of the camera, snapped to
  // world chainage. They never move with the train or through a wheel.
  const fastening=assemble('青穹环线 · 弹性扣件',()=>{
    site()
    box(0,19.881,0,.257,.029,.397,0x413c39)
    // Bent spring steel against the rail foot and a hexagonal anchor.
    const latch=shape('expressFastener',()=>{
      const g=new T.BufferGeometry(),xyz=[],tri=[]
      for(const [z,y,w] of [[.036,.074,.033],[.075,.09,.046],[.163,.021,.047]]){
        xyz.push(-w,y-.013,z,w,y-.013,z,w,y+.013,z,-w,y+.013,z)
      }
      for(let station of [0,4])for(let i=0;i<4;i++){
        const a=i+station,b=(i+1)%4+station
        tri.push(a,b,b+4,a,b+4,a+4)
      }
      tri.push(0,2,1,0,3,2,8,9,10,8,10,11)
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      g.setIndex(tri);g.computeVertexNormals()
      return g
    })
    for(const sign of [-1,1]){
      add(latch,pt(0,19.889,0),q.setFromAxisAngle(up,sign===1?0:pi),1,1,1,0x996141)
      drum(0,19.91,sign*.13,.03,.061,0x988e81,6,.91)
    }
  })
  const clampGeometry=fastening.children[0].geometry
  const clampDepth=19
  const clips=new T.InstancedMesh(clampGeometry,railMat,4*(2*clampDepth+1))
  clips.frustumCulled=false
  clips.receiveShadow=true
  clips.name='青穹环线 · 弹性扣件'
  clips.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(clips)
  let lastKey=Infinity
  const moveClips=(cam)=>{
    if(!cam){clips.visible=false;return}
    const x=cam.position.x+870,z=cam.position.z
    const radial=Math.hypot(x,z)
    const key=Math.round(Math.atan2(-z,x)*fastenerCount/tau)
    clips.visible=Math.hypot(radial-tramR,cam.position.y-railY)<28
    if(!clips.visible||key===lastKey)return
    lastKey=key
    const matrix=new T.Matrix4()
    let index=0
    for(let i=-clampDepth;i<=clampDepth;i++){
      const angle=(key+i)*tau/fastenerCount
      matrix.makeRotationY(angle)
      for(const track of [-1,1])for(const side of [-1,1]){
        const r=runningRadius(track)+side*.83
        matrix.setPosition(r*s(angle),0,r*c(angle))
        clips.setMatrixAt(index++,matrix)
      }
    }
    clips.instanceMatrix.needsUpdate=true
  }
  // Build a separate UV domain for the nose. X is measured along each
  // fairing and V travels from the centre of the roof down each flank.
  // These same coordinates locate the glass, lamps, seals and wiper arms.
  const visorMaterial=new T.MeshLambertMaterial({vertexColors:true})
  const visorID=batches.length
  batches.push({p:[],n:[],uv:[],col:[],idx:[],material:visorMaterial})
  visorMaterial.onBeforeCompile=shader=>{
    if(!skin)return
    skin.attach(shader,['reflection'])
    shader.uniforms.uDestination={value:carriageMap}
    const vary='varying vec2 arcCab;varying vec3 cabWorld;varying vec4 cabDepth;\n'
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      arcCab=uv;
      cabWorld=(modelMatrix*vec4(position,1.)).xyz;
      // Convert the sight line to the rigid end car. This preserves
      // parallax behind the glass for all six train instances.
      float hand=sign(position.x);
      float radius=length(position.xz)<221.?219.22:222.78;
      float angle=hand*24.55/radius;
      vec3 tangent=vec3(cos(angle),.0,-sin(angle));
      vec3 radial=vec3(sin(angle),.0,cos(angle));
      vec3 local=(vec4(cabWorld-cameraPosition,.0)*modelMatrix).xyz;
      cabDepth=vec4(hand*dot(local,tangent),local.y,hand*dot(local,radial),
                    hand*(dot(position,radial)-radius));
    `)
    const helper=`
      float cabCoverage(float d,float aa){
        return 1.-smoothstep(-aa,aa,d);
      }
      float cabInset(vec2 p,vec2 halfBox,float r){
        vec2 q=abs(p)-halfBox+r;
        return length(max(q,vec2(.0)))+min(max(q.x,q.y),.0)-r;
      }
      // A shallow ray through insulated glazing, ending on the nearest
      // panel of an empty control compartment. Unlike a flat decal, the
      // cab wall, headrests and dashboard move against one another as
      // the camera looks in from a different angle.
      vec3 cockpit(vec3 p,vec3 rd,float w,float twilight){
        float day=1.-twilight;
        float back=(p.x-3.328)/max(.001,-rd.x);
        vec3 q=p+rd*back;
        float onWall=1.-smoothstep(1.012,1.182,abs(q.z));
        onWall*=smoothstep(21.499,21.619,q.y)*(1.-smoothstep(22.966,23.091,q.y));
        vec3 blueGrey=mix(vec3(.009,.031,.038),vec3(.047,.103,.123),day);
        vec3 wall=blueGrey*(.38+.43*smoothstep(21.61,22.37,q.y));
        float reveal=cabInset(vec2(q.z,q.y-21.828),vec2(.332,.889),.076);
        float hatch=cabCoverage(reveal,w);
        wall*=1.-.57*cabCoverage(abs(reveal)-.013,w);
        wall+=hatch*vec3(.009,.017,.017);
        float viewportCut=cabInset(vec2(q.z,q.y-22.141),vec2(.233,.298),.048);
        wall*=1.-.89*cabCoverage(viewportCut,w);
        float reflection=cabCoverage(abs(q.y-22.397)-.014,w);
        wall+=hatch*reflection*vec3(.059,.039,.024);
        float rail=cabCoverage(abs(abs(q.z)-.482)-.018,w)*smoothstep(21.824,21.936,q.y);
        wall+=vec3(.018,.033,.037)*rail;
        vec2 strip=vec2(abs(q.z)-.62,q.y-22.86);
        float lamp=cabCoverage(cabInset(strip,vec2(.274,.027),.018),w);
        wall+=vec3(.476,.372,.206)*lamp*(.51+.62*twilight);
        vec3 fill=mix(blueGrey*.167,wall,onWall);
        // Twin suspended seats with padded shoulder wings.
        vec3 seat=p+rd*((p.x-3.719)/max(.001,-rd.x));
        vec2 shoulder=vec2(abs(seat.z)-.526,seat.y-21.828);
        float backrest=cabInset(shoulder,vec2(.22,.302),.067);
        float headrest=cabInset(shoulder-vec2(.0,.35),vec2(.164,.093),.061);
        float cushion=min(backrest,headrest);
        float isSeat=cabCoverage(cushion,w)*smoothstep(3.68,3.83,p.x);
        float lining=cabCoverage(abs(cushion+.018)-.005,w);
        fill=mix(fill,blueGrey*(.094+.27*lining),isSeat);
        // Sloped console cowl and two rows of dim status lights.
        float delta=rd.y-.146*rd.x;
        float depth=(p.y-21.633-.146*(p.x-4.71))/max(.001,-delta);
        vec3 desk=p+rd*depth;
        float upper=cabInset(vec2(desk.x-4.693,desk.z),vec2(.49,.941),.094);
        float panel=cabCoverage(upper,w)*step(.0,depth)*step(delta,.0);
        float groove=cabCoverage(abs(desk.x-4.85)-.009,w);
        float glass=cabCoverage(cabInset(vec2(desk.x-4.64,abs(desk.z)-.498),vec2(.112,.206),.025),w);
        float lights=cabCoverage(abs(desk.x-4.807)-.016,w);
        float key=abs(fract(desk.z*12.3)-.5);
        lights*=smoothstep(.19,.42,key)*step(.139,abs(desk.z));
        vec3 dash=blueGrey*(.289+.493*groove)+glass*vec3(.002,.044,.071);
        dash+=vec3(.005,.119,.112)*lights;
        return mix(fill,dash,panel);
      }
    `
    shader.fragmentShader='uniform sampler2D uDestination;\n'+vary+helper+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      // Negative U identifies the trailing driver's compartment.
      float j=abs(arcCab.x),h=cabWorld.y,b=abs(arcCab.y);
      float front=step(.0,arcCab.x);
      vec3 n=districtWorld(normal);
      vec3 d=districtWorld(vViewPosition);
      float drop=0.;
      if(uDistrictWet>.04&&length(vViewPosition)<33.){
        vec2 field=vec2(j,arcCab.y*.195)*vec2(47.,71.);
        vec2 seed=floor(field);
        float hash=fract(sin(dot(seed,vec2(12.81,37.21)))*8123.);
        vec2 speck=fract(field)-.5+.416*(fract(vec2(hash*7.227,hash*3.193))-.5);
        float distanceToWiper=length(vec2((5.292-j)*1.258,(b-.376)*.291));
        float clear=smoothstep(.839,1.063,distanceToWiper);
        drop=(1.-smoothstep(.09,.203,length(speck)))*clear*step(.678,hash)*uDistrictWet;
        drop*=smoothstep(.11,.747,uDistrictWet)*(1.-smoothstep(6.,14.,length(vViewPosition)));
        n=normalize(n+drop*vec3(1.3*speck.x,-2.31*speck.y,speck.y));
      }
      vec3 ray=reflect(-d,n);
      vec3 reflection=districtReflection(cabWorld,ray,1.34);
      float aa=clamp(.51*(fwidth(j)+.172*fwidth(b)),.001,.062);
      vec2 brushUV=vec2(j*.482,arcCab.y*.173);
      vec3 small=texture2D(uDistrictSteel,brushUV).rgb;
      float dirt=.43+.54*small.r+.23*small.b;
      float face=clamp(dot(n,d),0.,1.);
      float fresnel=pow(1.-face,4.);
      vec3 trim=vColor.rgb;
      vec3 paint=vec3(.831,.881,.877)*(.741+.264*dirt);
      float rake=smoothstep(3.34,6.15,j);
      float stripe=h-(20.979-rake*.081);
      float bodyBand=cabCoverage(abs(stripe)-(.122+rake*.012),aa);
      paint=mix(paint,trim*.86,bodyBand);
      float sill=h-(20.622+.084*rake);
      paint=mix(paint,vec3(.012,.025,.032),cabCoverage(sill,aa));
      paint*=.65+.35*smoothstep(20.52,21.16,h);
      float shroud=cabCoverage(abs(stripe-(.213-.071*rake))-.019,aa);
      float lowerSeam=cabCoverage(abs(sill-.036)-.006,aa)*smoothstep(3.57,3.62,j);
      float louver=cabCoverage(cabInset(vec2(j-4.268,sill+.117),vec2(.428,.079),.02),aa);
      float fin=smoothstep(.02,.12,sin(j*143.))*(1.-smoothstep(.006,.017,aa));
      paint*=1.-.71*lowerSeam;
      paint+=vec3(.078,.098,.11)*louver*fin;
      vec3 lightColor=mix(vec3(.084,.722,.787),vec3(1.,.436,.06),step(trim.g,trim.b*.448));
      vec3 selfLight=lightColor*shroud*(.74+.58*uDistrictTwilight);
      float glassDist=cabInset(vec2(j-4.559+.0049*b*b,b*.186),vec2(.798-.005*b*b,.909),.141);
      // Quarterlight is cut to follow the rake, below the main windshield.
      vec2 post=vec2(j-3.712,h-21.595);
      float cut=max(post.x,0.)+max(post.y,0.);
      float cutAway=.958-.049*smoothstep(.848,.975,cut);
      float port=max(max(-post.x,-post.y),max((cut-cutAway)*.683,post.y-.869));
      port=max(port,(5.35-b)*.176);
      glassDist=min(glassDist,port);
      float edge=cabCoverage(glassDist-.052,aa);
      float glass=cabCoverage(glassDist+.018,aa);
      float mould=cabCoverage(abs(glassDist-.035)-.011,aa);
      paint=mix(paint,vec3(.009,.022,.027),edge);
      paint=mix(paint,vec3(.205,.242,.263),mould);
      // A matt strip around the glazing and a narrow centre divider.
      float divider=cabCoverage(b*.206-.021,aa);
      glass*=1.-divider;
      float frit=smoothstep(-.155,-.048,glassDist);
      float dots=sin(j*403.)*sin(b*86.);
      float border=smoothstep(.09,.54,dots)*(1.-smoothstep(.002,.009,aa));
      glass*=1.-frit*border*.38;
      float tint=smoothstep(3.812,5.297,j);
      paint=mix(paint,mix(vec3(.002,.009,.016),vec3(.006,.032,.047),tint),glass);
      // Service hatches and reveals break the otherwise continuous pearl.
      float cowl=cabCoverage(abs(j-3.581)-.007,aa);
      vec2 maintenance=vec2(j-5.831+.031*(b-3.125),(b-3.125)*.168);
      float access=cabInset(maintenance,vec2(.224,.443),.14);
      float hood=cabCoverage(abs(access)-.0045,aa);
      float seal=cabCoverage(abs(access+.013)-.002,aa)*.268;
      float lampZ=(b-3.02)*.144;
      vec2 lampP=vec2(j-5.857+.019*(b-3.02),lampZ);
      float lampShape=cabInset(lampP,vec2(.136,.307),.087);
      float lamp=cabCoverage(lampShape,aa);
      float lampRing=cabCoverage(abs(lampShape-.011)-.011,aa);
      float dimples=cabCoverage(length(abs(maintenance)-vec2(.183,.389))-.012,aa);
      paint*=1.-.68*max(max(cowl,hood),max(seal,dimples))*(1.-lampRing);
      paint=mix(paint,vec3(.202,.24,.257),lampRing);
      paint=mix(paint,vec3(.006,.011,.016),lamp);
      // Recessed projectors, continuous daylight guide and tail markers.
      float led=cabCoverage(abs(lampP.x+.071)-.013,aa)*lamp*cabCoverage(abs(lampP.y)-.254,aa);
      vec2 pod=lampP-vec2(.032,.042);
      pod+=normalize(cabDepth.xyz).yz*vec2(.017,.027);
      pod.x*=.883;
      float bulb=min(length(pod-vec2(0.,.102)),length(pod+vec2(0.,.102)));
      float bright=cabCoverage(bulb-.032,aa)*lamp;
      float surround=cabCoverage(abs(bulb-.061)-.006,aa)*lamp;
      float bezel=cabCoverage(abs(bulb-.071)-.004,aa)*lamp;
      float lens=cabCoverage(bulb-.061,aa);
      float facets=.5+.5*cos(atan(mod(pod.y,.204)-.102,pod.x)*19.);
      float grooved=cabCoverage(abs(bulb-.084)-.009,aa)*facets;
      paint+=vec3(.152,.177,.191)*bezel+vec3(.068,.112,.123)*lens;
      paint+=vec3(.108,.117,.118)*grooved*lamp;
      vec3 lampLight=mix(vec3(1.,.031,.009),vec3(1.,.915,.724),front);
      selfLight+=(1.891+1.73*uDistrictTwilight)*lampLight*(bright+.213*surround+.57*led);
      selfLight+=lampLight*.117*exp(-15.*bulb);
      // Flush inset marker on each flank of the light strip.
      vec2 tip=vec2((j-6.067)*1.5,stripe-(.213-.071*rake));
      float indicator=cabInset(tip,vec2(.082,.024),.021);
      float surroundMarker=cabCoverage(indicator-.009,aa);
      paint=mix(paint,vec3(.013,.009,.008),surroundMarker);
      selfLight*=1.-surroundMarker;
      float flutes=.81+.19*cos(tip.x*419.)*(1.-smoothstep(.001,.012,aa));
      selfLight+=lampLight*cabCoverage(indicator+.002,aa)*flutes*(.66+uDistrictTwilight*.95);
      paint*=.91+.09*small.g;
      vec3 specular=reflection*(.064+.31*fresnel)*(.79+.29*small.r);
      float angle=clamp(dot(ray,uDistrictSun),0.,1.);
      float gloss=pow(angle,273.)*1.917*(1.-uDistrictNight);
      specular+=gloss*vec3(1.,.901,.759);
      vec3 windshield=reflection*(.216+.458*fresnel)*mix(vec3(.62,.78,.847),vec3(.87,1.,.985),tint);
      windshield+=.047*mix(vec3(.044,.18,.226),vec3(.194,.316,.297),tint)*uDistrictTwilight;
      if(glass>.001&&length(vViewPosition)<54.){
        float strength=(1.-smoothstep(19.,52.,length(vViewPosition)))*(1.-fresnel);
        vec3 cabin=cockpit(vec3(j,h,cabDepth.w),normalize(cabDepth.xyz),aa*1.51+.006,uDistrictTwilight);
        windshield=windshield*(1.-strength*.28)+cabin*strength*.79;
      }
      windshield+=gloss*vec3(.76,.937,1.);
      float grime=mix(1.,.916+.201*small.g,uDistrictWet);
      vec3 body=mix(specular,windshield,glass)*grime;
      body+=vec3(.12,.149,.178)*drop*(.33+.67*glass);
      // Amber LED destination display behind the upper windshield.
      vec2 route=vec2(-arcCab.y*.271,(j-4.219+.006*b*b)*1.327);
      float fascia=cabInset(route,vec2(.574,.102),.024);
      float pixels=cabCoverage(fascia+.014,aa);
      vec2 cell=clamp(route/vec2(1.105,.179)+.5,.0,1.);
      vec2 inkUV=(vec2(515.,674.)+vec2(505.*cell.x,-58.*cell.y))/vec2(2048.,1024.);
      vec3 leds=texture2D(uDestination,inkUV).rgb;
      float printText=smoothstep(.126,.71,leds.r);
      float grille=1.-.26*smoothstep(.35,.46,abs(fract(cell.y*16.)-.5))*(1.-smoothstep(.002,.008,aa));
      selfLight+=vec3(.99,.706,.31)*pixels*grille*printText*(1.3+.62*uDistrictTwilight);
      body*=1.-.76*cabCoverage(fascia,aa);
      selfLight+=districtLight(cabWorld)*.102;
      diffuseColor.rgb=paint;
      totalEmissiveRadiance+=body+selfLight;
    `)
  }
  function streamlinedNose(side,model,tone){
    const head=side===-model
    const section=[
      [3.29,1.309,20.467,23.238],[3.456,1.296,20.472,23.222],
      [3.666,1.281,20.483,23.177],[3.903,1.256,20.496,23.069],
      [4.16,1.223,20.515,22.858],[4.43,1.186,20.533,22.561],
      [4.705,1.147,20.552,22.221],[4.97,1.102,20.571,21.927],
      [5.217,1.039,20.592,21.706],[5.407,.977,20.613,21.57],
      [5.571,.916,20.632,21.487],[5.763,.835,20.653,21.409],
      [5.896,.754,20.673,21.355],[6.024,.633,20.693,21.296],
      [6.113,.513,20.731,21.224],[6.176,.381,20.76,21.126]
    ]
    const flank=[
      [0,1],[.229,.996],[.446,.982],[.666,.953],[.838,.891],
      [.936,.798],[.983,.68],[1,.505],[.997,.278],[.956,.117],[.834,.028],[.66,0],[0,0]
    ]
    const offset=flank.length-1,N=offset*2+1
    const g=shape('expressHull'+side+model,()=>{
      const geom=new T.BufferGeometry(),points=[],uv=[],indices=[]
      for(let k=0;k<section.length;k++){
        const [x,w,low,high]=section[k]
        for(let i=0;i<N;i++){
          const q=i-offset,[z,h]=flank[Math.abs(q)]
          const v=Math.abs(q)
          const seam=Math.max(0,1-(x-3.29)/.415)
          const header=[1,1,1,.992,.978,.929,.753,.506,.314,.116,.022,0,0][v]
          const corner=[0,.231,.45,.722,.894,.971,.999,1,.999,.957,.834,.66,0][v]
          const chin=Math.min(1,Math.max(0,(x-3.29)/.414))*Math.min(1,Math.max(0,(v-8)/2))
          const bottom=(.16+.058*Math.cos((x-4.8)*2.7))*chin
          const roof=low+(h+(header-h)*seam)*(high-low)
          points.push(x*side,roof-bottom,Math.sign(q)*(z+(corner-z)*seam)*w)
          uv.push(head?x:-x,q*side)
          if(!k||i===N-1)continue
          const a=(k-1)*N+i,b=a+N
          if(side>0)indices.push(a,a+1,b,b,a+1,b+1)
          else indices.push(a,b,a+1,b,b+1,a+1)
        }
      }
      const base=(section.length-1)*N
      for(let i=1;i<N-2;i++){
        if(side>0)indices.push(base,base+i,base+i+1)
        else indices.push(base,base+i+1,base+i)
      }
      geom.setAttribute('position',new T.Float32BufferAttribute(points,3))
      geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geom.setIndex(indices);geom.computeVertexNormals()
      return geom
    })
    add(g,pt(0,0,0),qa,1,1,1,tone,visorID,1,1,1)
    // Mount blades and links on the actual triangular cover, following the
    // changing transverse curvature right up to the edge of the visor.
    function pad(x,b,h){
      let k=0
      while(k+2<section.length&&x>section[k+1][0])k++
      const u=(x-section[k][0])/(section[k+1][0]-section[k][0]),f=Math.floor(b),v=b-f
      const idx=k*N+offset+f,where=new V(),normal=new V(),temp=new V()
      const axes=g.attributes
      for(const [n,w] of [[idx,(1-u)*(1-v)],[idx+1,(1-u)*v],[idx+N,u*(1-v)],[idx+N+1,u*v]]){
        where.addScaledVector(temp.fromBufferAttribute(axes.position,n),w)
        normal.addScaledVector(temp.fromBufferAttribute(axes.normal,n),w)
      }
      where.addScaledVector(normal.normalize(),h)
      return pt(where.x,where.y,where.z)
    }
    const rubber=0x10181b
    for(const d of [-1,1]){
      joint(pad(5.313,.37*d,.002),pad(5.313,.37*d,.051),.049,rubber,.78,8)
      joint(pad(5.31,.37*d,.047),pad(5.26,1.24*d,.066),.018,rubber,.83,5)
      joint(pad(5.26,1.24*d,.066),pad(5.113,2.31*d,.044),.014,ink,.74,5)
      const blade=u=>pad(5.221-.256*u,d*(.85+3.11*u),.023+.014*Math.sin(u*pi))
      let start=blade(0)
      for(let i=1;i<=6;i++){
        const end=blade(i/6)
        joint(start,end,.015,rubber,1,5)
        start=end
      }
      joint(pad(5.111,2.309*d,.041),blade(.47),.021,alloy,.8,6)
      rod(3.317*side,20.596,d*1.191,3.317*side,22.864,d*1.22,.021,0x56616a,1,6)
    }
    box(6.163*side,20.809,0,.056,.218,.55,0x102124)
    box(6.192*side,20.821,0,.019,.191,.508,0x457682)
    railFace(6.203*side,20.912,0,.449,.147,side*pi*.5,white,'tide'+(model>0?1:0))
  }
  const express=new T.Group()
  express.name='青穹环线 · 双向高铁';root.add(express)

  // Position and paint effects for the exterior only. The repeated coach
  // shells share the same programs in both directions and both passes.
  const coachMetal=new T.MeshLambertMaterial({vertexColors:true})
  coachMetal.userData.coast='paint'
  coachMetal.onBeforeCompile=shader=>{
    if(!skin)return
    skin.attach(shader,['reflection'])
    const varying='varying vec3 localCoach,coachWorld;\n'
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      localCoach=position;
      coachWorld=(modelMatrix*vec4(position,1.)).xyz;
    `)
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float radius=length(localCoach.xz),y=localCoach.y;
      float rr=radius<221.?219.22:222.78;
      float chain=atan(localCoach.x,localCoach.z)*rr;
      float u=(mod(chain,9.82)-4.91)/rr;
      float across=radius*cos(u)-rr;
      float wall=abs(across);
      float side=abs(radius*sin(u));
      float outboard=max(step(1.125,wall),max(step(23.13,y),step(27.84,abs(localCoach.x))));
      if(outboard>.5){
        vec3 eye=normalize(vViewPosition);
        vec3 reflected=districtReflection(coachWorld,districtWorld(reflect(-eye,normal)),1.68);
        vec3 grain=texture2D(uDistrictSteel,vec2(localCoach.x*.094,(y+.52*localCoach.z)*.132)).rgb;
        float grazing=1.-clamp(dot(eye,normal),0.,1.);
        float clearcoat=.067+.245*grazing*grazing;
        float head=step(27.84,abs(localCoach.x));
        float pearl=smoothstep(.24,.61,diffuseColor.r);
        diffuseColor.rgb*=mix(.74+.42*grain.r,.94,head);
        diffuseColor.rgb*=.92+.14*grain.g;
        float blur=clamp(.58*(fwidth(side)+fwidth(y)),.001,.064);
        float bay=mix(2.765,2.085,step(24.55,abs(chain)));
        float split=1.-smoothstep(.004,.008+blur,abs(side-bay));
        float stopGap=1.-smoothstep(.006,.012+blur,abs(side-.927));
        float upper=1.-smoothstep(.005,.008+blur,abs(y-23.122));
        float lower=1.-smoothstep(.005,.009+blur,abs(y-20.625));
        float skirt=1.-smoothstep(20.66,20.89,y);
        float align=max(step(y,21.42),step(22.72,y));
        float border=max(max(split,stopGap)*align,max(upper,lower))*step(1.186,wall);
        float fine=1.-smoothstep(.009,.038,blur);
        diffuseColor.rgb*=1.-(.204+.426*fine)*border;
        diffuseColor.rgb*=1.-skirt*(.218+.189*(1.-grain.b));
        float seal=1.-smoothstep(.016,.046,abs(y-22.756));
        seal*=step(1.,side);
        diffuseColor.rgb*=1.-.238*seal;
        clearcoat*=1.-.66*border-.232*skirt;
        if(y>23.29){
          float rivet=length(vec2(fract(side*3.03)-.5,(wall-.67)*3.03));
          float stud=1.-smoothstep(.02,.047+blur,rivet);
          float deckBand=smoothstep(.436,.461,abs(fract(side*1.01)-.5));
          diffuseColor.rgb*=1.-.53*stud*fine-.106*deckBand;
        }
        vec3 cool=mix(vec3(.31,.55,.98),vec3(.72,.93,.96),pearl);
        totalEmissiveRadiance+=reflected*clearcoat+cool*pearl*.036*uDistrictTwilight;
        totalEmissiveRadiance+=districtLight(coachWorld)*.13;
      }else{
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.94,.72,.43)*uDistrictTwilight*.24;
      }
    `)
  }
  batches[8].material.onBeforeCompile=shader=>{
    if(!skin)return
    skin.attach(shader,['reflection'])
    const varying='varying vec3 paneNormal,coachWorld;varying vec2 paneUV;\n'
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      coachWorld=(modelMatrix*vec4(position,1.)).xyz;
      paneNormal=mat3(modelMatrix)*normal;
      paneUV=uv;
    `)
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float radius=length(cameraPosition.xz+vec2(870.,0.));
      float inCar=(1.-smoothstep(1.08,1.42,abs(abs(radius-221.)-1.78)))
        *(1.-smoothstep(1.06,1.28,abs(cameraPosition.y-21.93)));
      vec3 dir=normalize(cameraPosition-coachWorld),n=normalize(paneNormal);
      float facing=clamp(dot(dir,n),0.,1.);
      float oblique=1.-facing;
      vec3 ray=reflect(-dir,n);
      vec3 reflected=districtReflection(coachWorld,ray,1.52);
      vec3 pane=vec3(.009,.044,.072)+reflected*(.55+.38*oblique);
      // Reflect both real ceiling strips in the inner ply. A weaker second
      // image offset by the interlayer thickness trails the first one.
      float crossCab=(22.965-coachWorld.y)*facing/max(.003,ray.y);
      float flick=abs(abs(crossCab-1.24)-.431);
      float clear=1.-smoothstep(.068,.119,flick);
      float soft=1.-smoothstep(.055,.25,abs(abs(crossCab-1.257)-.431));
      float lamp=(.62*clear+.26*soft)*smoothstep(.04,.17,ray.y);
      float seatHeight=coachWorld.y+2.23*ray.y/max(.026,facing);
      float opposite=1.-smoothstep(.06,.171,abs(seatHeight-21.38));
      float timber=1.-smoothstep(.02,.106,abs(seatHeight-21.51));
      vec3 inside=mix(vec3(.044,.134,.19),vec3(.02,.201,.183),opposite);
      inside+=vec3(.39,.21,.083)*timber;
      inside+=vec3(1.12,.94,.69)*lamp;
      diffuseColor.rgb=mix(pane,inside,inCar);
      diffuseColor.a=mix(.39+.44*oblique*oblique,.106+.109*oblique+.088*lamp,inCar);
      if(paneUV.x>1.5){
        float type=floor(paneUV.x*.5);
        vec2 normUV=paneUV-vec2(2.*type,.0);
        vec2 size=type<1.5 ? vec2(.591,.878) : type<2.5 ? vec2(1.673,1.091)
          : type<3.5 ? vec2(2.402,1.145) : vec2(3.762,1.145);
        vec2 glassXY=(normUV-.5)*size;
        if(type>2.5){
          glassXY.x=abs(glassXY.x)-size.x*.25;
          size.x*=.5;
        }
        vec2 side=abs(glassXY)-size*.5+.112;
        float rim=length(max(side,vec2(.0)))+min(max(side.x,side.y),.0)-.081;
        float width=clamp(.68*fwidth(rim),.001,.026);
        float gasket=smoothstep(-width,width,rim);
        float bezel=1.-smoothstep(.002,.004+width,abs(rim-.019));
        float dotShift=mod(floor(glassXY.y*132.),2.)*.5;
        float dots=length(fract(glassXY*132.+vec2(dotShift,0.))-.5);
        float edgeFade=smoothstep(-.092,-.021,rim);
        float printBand=(1.-smoothstep(.166,.329,dots))*edgeFade*(1.-smoothstep(.001,.007,width));
        vec3 glassFilm=texture2D(uDistrictSteel,glassXY*vec2(.512,.312)).rgb;
        vec3 rubber=vec3(.005,.014,.022)+reflected*.075;
        rubber+=vec3(.119,.177,.223)*bezel;
        float gloss=smoothstep(.15,.486,glassXY.y);
        float pigment=.154*gloss+.079*printBand;
        diffuseColor.rgb*=1.-pigment;
        diffuseColor.rgb*=.968+.064*glassFilm.r;
        diffuseColor.a=min(.915,diffuseColor.a+.31*printBand+.065*gloss+.058*edgeFade);
        diffuseColor.rgb=mix(diffuseColor.rgb,rubber,gasket);
        diffuseColor.a=mix(diffuseColor.a,.982,gasket);
      }
    `)
  }

  // Rigid bodies follow a circular centreline. An overlapping flexible
  // vestibule bridges every pair, leaving an uninterrupted central aisle.
  const nearbyCoaches=[]
  function carFrame(track,car){
    const r=runningRadius(track),dir=-track
    site(centerS(car)*dir/r,r)
    const nose=car===0?dir:car===5?-dir:0
    return {r,dir,nose,center:-.68*nose,length:halfCar*2-(nose?1.36:0)}
  }
  function trainPrototype(track){
    const tint=track===-1?0x56ffed:0xffad42,coat=track===-1?0x067985:0x1c4073
    const r=runningRadius(track),group=new T.Group()
    const body=assemble('环线车身',()=>{
      for(let car=0;car<cabinCount;car++){
        const {nose,center,length:l,dir}=carFrame(track,car)
        box(center,20.43,0,l,.37,2.51,0x15365e)
        box(center,20.73,0,l,.086,2.51,0xc3865b)
        box(center,23,0,l,.24,2.44,white)
        box(center,23.24,0,l-.41,.09,1.78,0x637e91)
        box(-nose,23.31,0,2.68,.21,1.51,0x8ba5b8)
        for(let sign of [-1,1]){
          railFace(-nose,23.528,sign*.346,2.46,.58,0,pearl,'cooling',finishMat,true)
          box(center,23.244,sign*.958,l-.61,.091,.078,ink)
          railFace(center,23.246,sign*1.086,l-.19,.076,0,tint,null,4,true)
          railFace(center+sign*l*.326,23.339,0,l*.238,1.461,0,0x8b9eab,'weave',finishMat,true)
        }
        box(0,20.752,1.363*track,1.664,.062,.352,0xd4e3df)
        box(0,20.814,1.449*track,1.657,.007,.067,cork,4)
        for(let z of [-1,1]){
          const out=z<0?pi:0,inside=z>0?pi:0
          box(center,22.735,z*1.22,l,.345,.19,white)
          railFace(center,22.93,z*1.319,l,.143,out,coat)
          railFace(center,23.046,z*1.324,l-.08,.047,out,tint,null,4)
          for(let sign of [-1,1]){
            const edge=sign===nose?3.32:halfCar
            const x=sign*(edge+.85)*.5,w=edge-.85
            box(x,20.58,z*1.229,w,.847,.16,white)
            railFace(x,20.974,z*1.319,w,.238,out,coat)
            railFace(x,20.741,z*1.318,w*.92,.127,out,0x96adc3,'cooling',finishMat)
            railFace(x,21.201,z*1.323,w,.055,out,tint,null,4)
            if(sign===dir)railFace(x,20.975,z*1.324,w*.651,.191,out,white,'tide'+(track>0?1:0))
            box(x,21.381,z*1.21,w,.114,.201,ink)
            box(x,22.609,z*1.21,w,.167,.201,ink)
            for(let face of [out,inside])railFace(x,22.055,z*1.24,w-.068,1.145,face,0x3788a9,null,8)
            box(x,21.446,z*1.206,.058,1.212,.134,ink)
            box(sign*.901,20.764,z*1.24,.144,2.037,.153,white)
            if(z===track)box(sign*.852,20.815,z*1.245,.072,1.956,.171,ink)
            box(sign*(edge-.066),20.747,z*1.214,.132,2.237,.191,ink)
            railFace(x,22.458,z*1.258,w-.146,.042,out,0x649fa9)
            // The wood plinth and upholstered bench remain in the shell even
            // when the high-detail upholstery has been culled.
            const [lo,hi]=benchLimits(car,sign*dir),u=sign*(lo+hi)*.5,W=hi-lo
            box(u,20.815,z*.937,W,.349,.409,0x785345)
            box(u,21.159,z*.887,W,.112,.495,0x207d7a)
            box(u,21.214,z*1.056,W,.297,.119,0x176b68)
          }
          if(z!==track){
            // On the non-boarding side, a picture window spans the vestibule.
            box(0,20.72,z*1.217,1.722,.772,.174,pearl)
            box(0,21.455,z*1.213,1.722,.071,.176,ink)
            box(0,22.587,z*1.211,1.722,.181,.18,ink)
            for(let face of [out,inside])railFace(0,22.044,z*1.237,1.673,1.091,face,0x3788a9,null,8)
            railFace(0,20.974,z*1.317,1.73,.236,out,coat)
          }else{
            railFace(-dir*1.956,22.902,z*1.328,.471,.232,out,white,'car'+car)
            box(0,22.857,z*1.327,1.757,.136,.057,ink)
            railFace(0,22.925,z*1.359,1.656,.093,out,0xf7ffec,'inside')
            for(let u of [-1,1])box(u*.784,23.019,z*1.327,.172,.037,.056,tint,4)
          }
          box(center,22.965,z*.431,l-.13,.038,.177,0xffefd9,4)
        }
        for(let end of [-1,1]){
          box(end*2.71,20.202,0,1.492,.267,1.162,0x121c27)
          if(end===nose){
            box(end*3.256,20.802,0,.133,2.226,2.376,0xf3dfbb)
            railFace(end*3.179,21.964,0,1.16,1.39,-end*pi*.5,white,car===0?'tree':'coast')
          }else{
            for(let side of [-1,1])box(end*4.583,20.80,side*.924,.187,2.236,.655,0xefdabc)
            box(end*4.583,22.83,0,.191,.198,1.253,0x344b59)
            railFace(end*4.48,22.293,dir*.918,.334,.199,-end*pi*.5,white,'car'+car)
          }
        }
        if(nose)streamlinedNose(nose,track,coat)
        if(car<5){
          site(dir*(centerS(car)-pitch*.5)/r,r)
          box(0,20.603,.051,.756,.21,2.044,ink)
          box(0,22.851,.051,.748,.197,2.082,ink)
          for(let side of [-1,1])box(0,20.806,.051+side*.817,.755,2.081,.421,0x254556)
        }
      }
    })
    body.getObjectByName('环线车身 · 0').material=coachMetal
    body.traverse(item=>{
      if(!item.isMesh)return
      item.userData.travels=true
      if(item.material===coachMetal||item.material===visorMaterial){
        item.castShadow=item.receiveShadow=true
      }
    })
    group.add(body)
    for(let dir of [-1,1]){
      const leaf=assemble('环线门扇 '+dir,()=>{
        for(let car=0;car<cabinCount;car++){
          carFrame(track,car)
          const x=.426*dir,out=track>0?0:pi,inside=track>0?pi:0
          box(x,20.794,track*1.367,.844,.867,.065,coat)
          box(x,22.507,track*1.367,.844,.315,.065,coat)
          for(let k of [-1,1]){
            box(x+k*.356,21.642,track*1.367,.132,.881,.065,white)
            railFace(x+k*.305,22.075,track*1.407,.041,.926,out,ink)
          }
          for(let face of [out,inside])railFace(x,22.061,track*1.37,.591,.878,face,0x277392,null,8)
          railFace(x,21.227,track*1.409,.785,.764,out,white)
          railFace(x,22.644,track*1.409,.785,.218,out,white)
          railFace(x,21.349,track*1.42,.786,.192,out,coat)
          railFace(x,22.645,track*1.413,.661,.1,out,white,'arrow'+(dir===track?1:0))
          railFace(x,22.65,track*1.322,.661,.1,inside,white,'arrow'+(dir===track?0:1))
          railFace(x,21.285,track*1.327,.741,.618,inside,0xe3d5b8)
          box(x-dir*.376,20.821,track*1.335,.064,1.963,.022,0x86a1a7)
          railFace(x,21.186,track*1.329,.667,.163,inside,0xffecca,'tide'+(track>0?1:0))
          box(x-dir*.419,20.795,track*1.373,.0144,2.026,.041,ink)
          railFace(x,21.035,track*1.329,.655,.047,inside,sun,null,4)
        }
      })
      leaf.getObjectByName('环线门扇 '+dir+' · 0').material=coachMetal
      group.add(leaf)
    }
    return group
  }
  // The polished grab rails pick up the strips and the window line as
  // the rider walks. The bracket colours, wood trim and underframes are
  // still treated by the same measured material set as the station.
  const fittings=new T.MeshLambertMaterial({vertexColors:true})
  fittings.userData.coast='core'
  fittings.onBeforeCompile=shader=>{
    if(!skin)return
    skin.attach(shader,['reflection'])
    shader.uniforms.uFixtureTint={value:new T.Color(alloy)}
    const varying='varying vec3 fittingWorld;\n'
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      fittingWorld=(modelMatrix*vec4(position,1.)).xyz;
    `)
    shader.fragmentShader='uniform vec3 uFixtureTint;\n'+varying+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 eq=normalize(vColor.rgb+vec3(.00001))-normalize(uFixtureTint);
      float silver=1.-smoothstep(.008,.027,length(eq));
      if(fittingWorld.y>20.809){
        totalEmissiveRadiance+=vec3(.98,.82,.56)*diffuseColor.rgb*.307*uDistrictTwilight;
        if(fittingWorld.y>22.347&&fittingWorld.y<22.608&&silver<.001){
          // Porcelain catches the long strip over the longitudinal seats.
          vec3 tint=normalize(vColor.rgb+vec3(.000001));
          float whiteGlaze=1.-smoothstep(.009,.041,length(tint-normalize(vec3(1.,.922,.738))));
          vec3 eye=normalize(vViewPosition);
          float band=abs(dot(eye,normal));
          float spec=.214*exp(-24.*abs(band-.48))+.143*exp(-17.*abs(band-.88));
          totalEmissiveRadiance+=vec3(.96,.861,.683)*(.071+spec)*whiteGlaze;
        }
        if(silver>.01){
          vec3 view=normalize(vViewPosition);
          float rim=1.-abs(clamp(dot(view,normal),-1.,1.));
          vec3 envRay=districtWorld(reflect(-view,normal));
          vec3 mirror=districtReflection(fittingWorld,envRay,2.42);
          float strip=exp(-42.*abs(rim-.291));
          float shine=exp(-36.*abs(rim-.669));
          float sky=exp(-5.3*abs(envRay.y-.118));
          float bodyLine=1.-.47*exp(-22.*abs(rim-.134));
          float caster=smoothstep(20.82,20.99,fittingWorld.y);
          diffuseColor.rgb*=mix(1.,.31*bodyLine,silver);
          vec3 steel=vec3(.032,.041,.048)+mirror*(.22+.32*rim);
          steel+=vec3(.316,.287,.209)*strip+vec3(.15,.16,.179)*shine;
          steel+=vec3(.044,.058,.072)*sky;
          totalEmissiveRadiance+=steel*silver*(.58+.42*caster);
        }
      }else{
        float axle=smoothstep(20.104,20.23,fittingWorld.y);
        diffuseColor.rgb*=.66+.23*axle;
        totalEmissiveRadiance+=diffuseColor.rgb*.079*uDistrictTwilight;
      }
    `)
  }
  // Layered wood, padded benches and ceramic handles are instanced by
  // direction. Far cars still have their own shell, seats and glass.
  function metroDetail(track){
    const dir=-track,accent=track<0?0x148582:0x326b98
    const display=stationDisplay()
    const ringHandle=shape('ceramicLoop',()=>{
      const g=new T.TorusGeometry(.067,.0117,4,19)
      g.scale(.989,1.061,1)
      return g
    })
    const seatPad=shape('roundedPad',()=>{
      const p=new T.BufferGeometry(),vertices=[],indices=[]
      const edges=[[-.44,-.5],[.44,-.5],[.5,-.425],[.5,.425],[.44,.5],[-.44,.5],[-.5,.425],[-.5,-.425]]
      for(let [a,b,h] of [[.985,.976,-.5],[1,1,.01],[.945,.933,.49]]){
        for(let [x,z] of edges)vertices.push(x*a,h,z*b)
      }
      vertices.push(0,.52,0)
      for(let i=0;i<8;i++){
        const j=(i+1)%8
        for(let k of [0,8])indices.push(i+k,i+k+8,j+k+8,i+k,j+k+8,j+k)
        indices.push(i+16,24,j+16)
      }
      p.setIndex(indices);p.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
      const uv=[]
      for(let i=0;i<vertices.length;i+=3){
        uv.push((1536+vertices[i]*1008)/2048,1-(683+vertices[i+2]*211)/1024)
      }
      p.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      p.computeVertexNormals()
      return p
    })
    const part=assemble('青穹座舱 · '+track,()=>{
      for(let car=0;car<cabinCount;car++){
        const {r,nose,center,length:l}=carFrame(track,car)
        // Narrow wheel wells under the lower skirts. Locate the treads
        // against the live radius rather than a straight chord through a car.
        const rim=shape('axleBell',()=>new T.CylinderGeometry(.934,1,1,14))
        for(const sign of [-1,1]){
          const u=sign*2.71
          for(const d of [-1,1]){
            const x=u+d*.474
            rod(x,20.301,-.851,x,20.301,.851,.087,0x454449,1,7)
            for(const j of [-1,1]){
              const railZ=j*.83-x*x/(2*r)
              q.setFromEuler(new T.Euler(j*pi/2,yaw,0,'YXZ'))
              add(rim,pt(x,20.301,railZ),q,.221,.151,.221,0x37434a)
              add(rim,pt(x,20.301,railZ+.083*j),q,.154,.028,.154,0x0e1821)
              box(x,20.239,j*.958,.181,.145,.086,0x5b6a76)
              rod(x,20.301,j*.997,x,20.301,j*1.031,.038,0xbe9262,1,7)
            }
          }
          for(const j of [-1,1]){
             box(u,20.323,j*.966,1.375,.087,.138,0x16232f)
             box(u,20.221,j*.928,.439,.201,.173,0x263742)
             for(const k of [-1,1]){
               rod(u+.205*k,20.209,j*.977,u+k*.366,20.401,j*.993,.037,0x6b6461,1,7)
               box(u,20.306+k*.039,j*1.016,.357,.017,.013,0x48515a)
             }
          }
        }
        box(0,20.29,0,3.346,.172,1.774,0x172b3c)
        for(const z of [-1,1]){
          box(.43,20.253,z*.899,1.514,.108,.096,0x5c6771)
          rod(-1.74,20.339,z*1.036,1.72,20.339,z*1.036,.041,0x203043,1,6)
          for(let i=-2;i<=2;i++)box(.34+i*.34,20.281,z*.952,.021,.077,.023,0x1f3442)
        }
        // Flush maple floorboards and darker aisle border. The two
        // articulated ends share a nonslip threshold.
        railFace(center,20.819,0,l-.06,2.32,0,white,'deck',finishMat,true)
        railFace(0,20.826,track*1.121,1.627,.258,track>0?0:pi,white,'threshold',finishMat,true)
        for(let d of [-1,1]){
          const a=d===nose?1.714:2.28
          const x=a*d
          box(x,22.964,0,1.952,.038,.433,0xc3c4c0)
          railFace(x,22.957,0,1.842,.269,0,white,'cooling',finishMat,-1)
        }
        for(let z of [-1,1]){
          const spin=z>0?pi:0
          railFace(center,20.822,z*.489,l-.08,.016,0,0xfcc877,null,0,true)
          box(center,22.937,z*.606,l-.14,.066,.036,0xca995c)
          box(center,22.957,z*.243,l-.14,.044,.053,0x285361)
          box(center,22.893,z*.928,l-.11,.126,.424,0xe7cda7)
          box(center,22.862,z*.733,l-.16,.041,.056,0x92572e)
          // Above each door the direction of exit stays visible from
          // across the aisle. A line diagram repeats in every bay.
          if(z===track)railFace(0,22.811,z*1.098,1.631,.181,spin,white,'exit')
          else{
            box(0,22.698,z*1.083,1.645,.218,.08,brass)
            railFace(0,22.807,z*1.036,1.614,.196,spin,white,null,display.mat)
            box(0,21.409,z*1.06,1.745,.084,.19,0xba7244)
            railFace(0,21.146,z*1.117,1.666,.432,spin,white,'tide'+(track>0?1:0))
          }
          for(let sign of [-1,1]){
            const [lo,hi]=benchLimits(car,sign*dir),x=sign*(lo+hi)*.5,w=hi-lo
            box(x,21.497,z*1.077,w+.072,.043,.144,0xbb7041)
            box(x,22.569,z*1.078,w+.045,.029,.118,0xde9c52)
            box(sign*(lo+.021),22.564,z*1.096,.079,.088,.132,alloy)
            const relief=Math.min(2.052,w-.48)
            box(x,22.702,z*1.092,relief+.024,.216,.065,0x8f6842)
            railFace(x,22.81,z*1.057,relief,.196,spin,white,'map')
            railFace(x,20.991,z*.728,w-.13,.101,spin,white,'baseVent',finishMat)
            box(x,21.062,z*.726,w,.038,.051,brass)
            box(x,20.89,z*.726,w,.014,.043,0xffd68e,4)
            // Rounded stanchions beside each bench leave an unobstructed
            // transfer opening of more than 1.7 m at the sliding doors.
            const p=sign*.976
            rod(p,20.817,z*.673,p,22.793,z*.673,.029,alloy,1,8)
            rod(p,22.774,z*.673,p,22.906,z*.801,.029,alloy,1,8)
            // The end screen used to stop 52 mm short of the jamb. Its
            // stainless shoe now bridges the wood to the fixed door post
            // (the moving leaf and rubber seals are on the other side).
            box(p,21.073,z*.911,.054,.309,.469,0xd9b582)
            box(p,21.375,z*.907,.014,.489,.417,0x86cfda,8)
            box(p,21.847,z*.919,.043,.052,.496,0xb27441)
            box(sign*.957,21.823,z*1.156,.092,.101,.069,alloy)
            box(sign*.967,21.376,z*1.127,.046,.489,.044,0x775337)
            box(p,21.874,z*.922,.045,.008,.397,0xdcac6b)
            for(let Y of [20.817,21.335,22.674]){
              drum(p,Y,z*.673,.042,.061,accent,10,.91)
              rod(p,Y+.049,z*.673,p,Y+.063,z*.673,.04,brass,.99,9)
            }
            rod(p,20.817,z*.673,p,20.846,z*.673,.069,alloy,.71,10)
            drum(p,21.829,z*.673,.038,.066,0x846346,9,.91)
            const end=sign*(hi+.058)
            rod(end,21.065,z*.68,end,21.767,z*.68,.026,alloy,1,9)
            drum(end,21.717,z*.68,.037,.074,0x805139,8,.98)
            rod(end,21.757,z*.68,end,21.757,z*1.192,.027,brass,1,9)
            rod(end,21.757,z*1.177,sign*(hi>4?4.574:3.26),21.757,z*1.177,.027,brass,1,7)
            box(end,21.043,z*.886,.056,.317,.483,0xc8ab80)
            rod(p,22.782,z*.673,end,22.782,z*.673,.022,0xe5a85e)
            rod(end,22.775,z*.673,end,22.931,z*.764,.021,alloy,1,8)
            drum(end,22.752,z*.673,.032,.061,0x745336,9)
            for(let d of [-1,1]){
              const u=x+d*w*.221
              box(u,22.505,z*.673,.045,.289,.026,0x704534)
              box(u,22.502,z*.673,.046,.015,.033,0x432e24)
              box(u,22.536,z*.673,.054,.045,.038,0xbf905e)
              box(u,22.75,z*.673,.061,.061,.057,0x68463b)
              for(const side of [-1,1])
                railFace(u,22.565,z*.673+.0196*side,.018,.011,side<0?pi:0,0x594235)
              q.setFromAxisAngle(up,yaw+.168*sign*z)
              add(ringHandle,pt(u,22.45,z*.673),q,1,1,1,0xfff6df,0)
            }
          }
        }
        for(let seat of carSeats(car)){
          const x=dir*(seat.s-centerS(car)),z=seat.side==='A'?track:-track,spin=z>0?pi:0
          const tint=seat.row===4||seat.row===5?0x35888b:accent
          add(seatPad,pt(x,21.268,z*.867),qa,seat.width-.012,.072,.479,tint,finishMat)
          box(x,21.303,z*1.006,seat.width-.023,.194,.073,tint)
          railFace(x,21.397,z*.967,seat.width-.023,.19,spin,tint,'weave',finishMat)
          railFace(x,21.452,z*.963,seat.width-.196,.009,spin,0xa1e3e5)
          railFace(x,21.393,z*.963,.145,.065,spin,white,seat.id)
          box(x,22.607,z*1.066,.229,.109,.102,0x38444d)
          railFace(x,22.662,z*1.012,.214,.092,spin,white,seat.id)
        }
        if(car<5){
          site(dir*(centerS(car)-pitch*.5)/r,r)
          for(let k=-2;k<=2;k++){
            const x=k*.137
            box(x,20.814,.051,.065,.016,1.12,alloy)
            for(let side of [-1,1])box(x,20.825,.051+side*.579,.068,1.991,.065,0x55737e)
          }
          for(let x of [-.451,.451]){
            box(x,22.763,.051,.076,.059,1.186,0xffedbc,4)
            for(let side of [-1,1])box(x,20.822,.051+side*.59,.079,2.008,.077,brass)
          }
        }
      }
    })
    part.getObjectByName('青穹座舱 · '+track+' · 0').material=fittings
    part.visible=false
    root.add(part)
    nearbyCoaches.push({part,display,index:track<0?0:3})
  }
  metroDetail(-1)
  metroDetail(1)
  for(let j=0;j<2;j++){
    const track=j===0?-1:1,proto=trainPrototype(track)
    for(let i=0;i<3;i++){
      const pack=proto.clone()
      pack.name='青穹 '+(j*3+i+1)
      express.add(pack);trains.push({pack,side:track,number:i,dir:-track})
    }
  }
  const cycle=26,dwell=6.8,moving=cycle-dwell,easeTime=6.25
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
  const mod=(a,b)=>(a%b+b)%b
  const sCurve=u=>u*u*(3-2*u)
  function timetable(t,i=0){
    const {side,number,dir}=trains[mod(i,6)],r=runningRadius(side)
    const time=t+(side>0?12.33:0)+2.61
    const lap=Math.floor(time/cycle),phase=mod(time,cycle)
    const a0=number*2+(side>0?1:0)+dir*lap
    // Integrate a half-cosine acceleration ramp at both platform throats.
    const x=Math.max(0,phase-dwell),end=Math.min(x,moving-x)
    const ease=Math.min(end,easeTime),u=ease/easeTime
    const arc=r*angleStep,maximum=arc/(moving-easeTime)
    const speed=maximum*(.5-.5*c(pi*u))
    const len=maximum*(end-ease*.5-easeTime*s(pi*u)/(2*pi))
    const travelled=x>moving*.5?arc-len:len
    const rot=stationAngle(a0)+dir*travelled/r
    const station=mod(a0+(x>0?dir:0),6)
    const open=phase<dwell?sCurve(clamp(Math.min(phase-.46,dwell-.48-phase)/.82,0,1)):0
    const state=phase<dwell?(phase<1.28?'开门':phase>dwell-1.3?'关门':'停靠'):x<easeTime?'出站':moving-x<easeTime?'进站':'运行'
    return {side,dir,rot,r,state,open,speed,phase,station,name:stations[station],distance:phase<=dwell?0:arc-travelled}
  }
  function ring(t,index=0,seat='outside'){
    const m=timetable(t,index)
    const {rot,r,side,dir}=m
    // Glide next to an open carriage when stopped. Keep below the eaves
    // while tracking through stations, then climb out above the viaduct.
    const delta=Math.abs((mod(rot,angleStep)-angleStep*.5)*r)
    const roll=sCurve(clamp(delta/33,0,1))
    if(seat==='inside'){
      const u=1-sCurve(clamp(Math.min(m.phase,dwell-m.phase)/1.55,0,1))
      const a=rot+dir*centerS(2)/r
      const eye=world(a,r-side*(.39-.29*u),22.15,-dir*(.68+u*1.16))
      const aim=world(a,r+side*(1.82+.88*u),22.015+u*.09,dir*(.27-2.04*u))
      return {...m,eye,aim,fov:70-u*3}
    }
    const a=rot+dir*(centerS(2)+3.46+32.88*roll)/r
    const clear=Math.abs(mod(a,angleStep)-angleStep*.5)*tramR
    const rise=sCurve(clamp((clear-34.2)/36,0,1))
    const eye=world(a,tramR+side*(4.96+rise*11.74),22.57+9.21*rise)
    const aim=world(rot+dir*(centerS(2)+.41+13.54*roll)/r,r,21.925)
    return {...m,eye,aim,fov:64-11*roll}
  }


  // Six low, human-scale campuses replace the former speculative office
  // spires. Their entrance courts share a straight walk to the station.
  const campusR=165, irisR=177
  // The six campuses share two channels: ambient contact and indirect
  // lamp light. Both are baked by the same geometry placing the fixtures.
  // One 12.5 cm texel represents the strip of shade under a ledge or planter.
  const pavingShade=new Uint8Array(2*1408*1536)
  const printMap=new T.DataTexture(pavingShade,1408,1536,T.RGFormat)
  printMap.magFilter=T.LinearFilter;printMap.minFilter=T.LinearMipmapLinearFilter
  printMap.generateMipmaps=true;printMap.needsUpdate=true

  function courtyardLight(x,z,rx,rz,reach,strength) {
    schoolShade(x,z,rx,rz,reach,strength,false,1)
  }
  function schoolShade(x,z,b,d,reach,power,round=false,channel=0){
    if(classroom<0)return
    z+=sn*ox+cs*oz-165
    const left=classroom%2*704,base=Math.floor(classroom/2)*512
    const X=(x+44)*8+left-.5,Z=(z+26)*8+base-.5
    b*=8;d*=8;reach*=8
    let lo=Math.max(left,Math.floor(X-b-reach)),hi=Math.min(left+703,Math.ceil(X+b+reach))
    let y0=Math.max(base,Math.floor(Z-d-reach)),y1=Math.min(base+511,Math.ceil(Z+d+reach))
    for(let v=y0;v<=y1;v++){
      const vz=Math.abs(v-Z),floorZ=Math.max(0,vz-d)
      for(let u=lo;u<=hi;u++){
        const ux=Math.abs(u-X),floorX=Math.max(0,ux-b)
        let gap=round?Math.max(0,Math.sqrt(ux*ux+vz*vz)-b):Math.sqrt(floorX*floorX+floorZ*floorZ)
        const j=2*(v*1408+u)+channel,slope=Math.max(0,1-gap/reach)
        const weight=channel===1?slope*slope*(3-2*slope):.72*slope*slope+.28*slope
        if(weight>0)pavingShade[j]=Math.max(pavingShade[j],Math.round(255*power*weight))
      }
    }
  }
  function schoolStock(geo,p,w,h,d,f,tab){
    const y=p.y-h/2,radial=geo.type==='CylinderGeometry'
    const cast=geo===cube||radial
    const low=radial&&w<.4
    if(cast&&y<6.72&&(y+h)>6.64&&d<38&&w<65){
      const x=cs*(p.x-ox)-sn*(p.z-oz),z=sn*(p.x-ox)+cs*(p.z-oz)
      const rod=radial&&w<.71
      const reach=rod?.52:Math.min(3.1,.26+.39*h+.12*Math.min(w,d))
      schoolShade(x,z,radial?w:w*.5,radial?d:d*.5,reach,rod?.68:.77,radial)
    }
    if(tab<0)return -tab
    if(f===wood||f===0x895935||f===0xb87447||f===0xb35539||f===0x997052)return 6
    if(f===0x5c4939||f===0xe8d5bb)return 7
    if(f===0x97b858||f===0x469675||f===0x4a9152||f===0x377855||f===0xc5ca72||f===0x6e9279)return 2
    if(f===path||f===0xe6dfc7||f===0xd0d5c8)return 3
    if(f===brass||f===0xcf904b)return 5
    if(f===0x218a84||f===0x366871||f===0x2c6972)return 4
    if(f===0x3a95b1||f===0x52b9ae||f===0x4392b7||f===0x205984)return 8
    if(f===alloy||f===ink||f===dark||f===blue||f===0x436672||low||geo.type==='TorusGeometry')return 1
    if(p.y<7.26||(radial&&w<.97))return 0
    return 11
  }
  const masonry=new T.MeshPhongMaterial({vertexColors:true,shininess:36,specular:0x1c1f23})
  stoneware=artMaterial(masonry)
  masonry.customProgramCacheKey=()=>'commons-07'
  masonry.onBeforeCompile=p=>{
    if(!skin)return
    skin.attach(p,['reflection'])
    Object.assign(p.uniforms,{ccBase:{value:globalThis.stock.surfaces},ccRelief:{value:globalThis.stock.relief},ccPressure:{value:printMap},ccLetters:{value:atlas},ccFerns:{value:globalThis.stock.canopies}})
    const decl=`
      varying vec3 collegeP,collegeW,collegeN;
      varying vec4 inlay;
    `
    p.vertexShader=decl+'uniform float uDistrictTime;\n'+p.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 code=floor(uv);
      inlay=vec4(code,clamp((fract(uv)-.125)*1.333333,.0,1.));
      float a=.523598775598+1.047197551197*code.y;
      vec2 across=vec2(cos(a),-sin(a)),east=vec2(sin(a),cos(a));
      mat2 basis=mat2(across,east);
      if(code.x==12.){
        float phase=(inlay.z*7.21-.31*inlay.w)-uDistrictTime*4.1;
        float pull=sin(phase)*.31+.078*cos(phase*1.63+inlay.w*2.7);
        transformed.xz+=east*inlay.z*pull;
        transformed.y+=inlay.z*(.079*cos(phase)-.178*inlay.z);
        transformed.xz-=across*(.105*inlay.z*inlay.z);
      }
      collegeW=(modelMatrix*vec4(transformed,1.)).xyz;
      collegeP=vec3(transformed.xz*basis-vec2(0.,165.),transformed.y).xzy;
      collegeN=vec3(normal.xz*basis,normal.y).xzy;
    `)
    p.fragmentShader=decl+`
      uniform highp sampler2DArray ccBase,ccRelief;
      uniform sampler2D ccPressure,ccLetters,ccFerns;
      float campusHash(vec2 u){
        vec3 p=fract(u.xyx*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float ccline(float x,float w){
        float a=clamp(fwidth(x)*.57,.00035,.4);
        float d=abs(fract(x+.5)-.5);
        return min(1.,w/a)*(1.-smoothstep(max(.0,w-a),w+a,d));
      }
      vec2 ccSeams(vec2 p,vec2 w){
        return vec2(ccline(p.x,w.x),ccline(p.y,w.y));
      }
      vec3 paperNormal(vec3 n,vec3 p,vec2 u,vec2 m){
        vec3 ex=dFdx(p),ey=dFdy(p);
        vec2 du=dFdx(u),dv=dFdy(u);
        vec3 x=cross(ey,n),y=cross(n,ex);
        vec3 t=x*du.x+y*dv.x,b=x*du.y+y*dv.y;
        float inv=inversesqrt(max(1e-12,max(dot(t,t),dot(b,b))));
        return normalize(n+(m.x*t+m.y*b)*inv);
      }
    `+p.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      {
        vec3 pos=collegeP,normalLocal=normalize(collegeN);
        vec3 n=abs(normalLocal);
        vec2 surface=n.y>max(n.x,n.z)?pos.xz:n.x>n.z?pos.zy:pos.xy;
        float range=length(vViewPosition);
        float nearPart=1.-smoothstep(127.,392.,range);
        vec3 worldView=districtWorld(vViewPosition),sunColor=mix(vec3(.93,.91,.83),vec3(.63,.29,.146),uDistrictTwilight);
        float precinct=floor(inlay.y+.5);
        vec2 cell=vec2(mod(precinct,2.),floor(precinct*.5));
        vec2 st=clamp((pos.xz+vec2(44.,26.))/vec2(88.,64.),.002,.998);
        vec2 courtyard=texture2D(ccPressure,(cell+st)/vec2(2.,3.)).rg;
        float ground=courtyard.r;
        float stain=ground*(1.-smoothstep(6.56,7.53,pos.y));
        int finish=int(inlay.x+.2);
        bool grass=finish==2,walk=finish==3,cladding=finish==11;
        bool deck=walk||grass;
        bool copper=finish==4,glass=finish==8,enamel=finish==9;
        float id=finish==0?4.:grass?10.:walk?3.:finish==6||finish==14?8.:finish==7?12.:
          cladding?2.:copper?14.:glass||enamel||finish==10?6.:15.;
        if(copper&&n.y>.3)surface=pos.xz;
        if((glass||enamel)&&abs(normalLocal.y)<.88)surface=inlay.zw*9.;
        vec2 uvScan=surface/(grass?2.37:walk?2.3:cladding?3.27:finish==7?1.53:3.71);
        vec3 stone=texture(ccBase,vec3(uvScan,id)).rgb;
        vec3 relief=texture(ccRelief,vec3(uvScan,id)).rgb;
        vec2 slope=2.*relief.rg-1.;
        vec2 second=mat2(.612,.791,-.791,.612)*surface*.092;
        vec3 damp=texture(ccBase,vec3(second,grass?9.:deck?3.:4.)).rgb;
        float humidity=uDistrictWet,mark=damp.g*2.-1.;
        float wet=humidity*clamp(.23+.976*normalLocal.y+.33*mark,.0,1.);
        float groove=0.,ash=0.,gloss=0.;
        float darken=grass?.64:walk?.61:cladding?.51:.39;
        float bump=(grass?.57:walk?.53:cladding?.49:finish==7?.51:.109);
        vec3 paint=diffuseColor.rgb;
        if(grass){
          vec2 drift=vec2(.91,.43);
          float sweep=.537+.216*cos(.48*dot(pos.xz,drift))+.62*mark-.097*ground;
          float moss=smoothstep(.32,.93,sweep);
          paint=mix(vec3(.068,.146,.043),vec3(.194,.261,.076),moss)*(.888+mark*.51);
          paint*=.874+.094*sin(.94*pos.x+.146*pos.z);
          paint=mix(paint,vec3(.09,.048,.019),.7*smoothstep(.34,.58,stain));
          float nearGrass=1.-smoothstep(8.,57.,range);
          paint*=mix(1.,texture(ccBase,vec3(surface*.911,9.)).r*2.,nearGrass*.41);
          darken=.81;
        }else if(walk){
          vec2 course=vec2(pos.x/.816,pos.z/.442);
          course.x+=mod(floor(course.y),2.)*.5;
          vec2 grout=ccSeams(course,vec2(.008,.013));
          groove=max(grout.x,grout.y);
          float variation=campusHash(floor(course));
          paint=mix(vec3(.475,.374,.262),paint,.38)*(.82+.169*variation);
          ash=.17;gloss=.013;
          if(abs(pos.x)<3.697&&pos.z>22.7){
            float x=abs(pos.x),z=pos.z;
            float aa=clamp(fwidth(x)*.7,.002,.216);
            float edge=1.-smoothstep(.092,.117+aa,abs(x-3.434));
            float up=min(abs(z-24.069),abs(z-29.977));
            float down=1.-smoothstep(.194,.212+aa,up);
            float tactile=down*(1.-smoothstep(2.69,2.74+aa,x));
            float stud=length(fract(pos.xz*12.)-.5);
            float relief=1.-smoothstep(.173,.341,stud);
            vec3 hazard=vec3(.534,.345,.102)*(.81+.31*relief);
            paint=mix(paint,vec3(.165,.159,.139),edge);
            paint=mix(paint,hazard,tactile*.813);
            groove*=1.-tactile*.51;
          }
        }else if(copper){
          vec2 panel=vec2(surface.x/.566,surface.y/2.69);
          float rib=ccline(panel.x,.024);
          float outer=ccline(panel.x,.044);
          float endFold=ccline(panel.y,.006);
          groove=max(endFold,outer);
          paint=mix(paint,vec3(.057,.129,.134),.34+.45*mark);
          paint*=.85+.18*campusHash(floor(panel))+.41*rib;
          gloss=.069;
        }else if(cladding){
          vec2 stoneCourse=surface/vec2(1.215,.609);
          stoneCourse.x+=.5*mod(floor(stoneCourse.y),2.);
          vec2 joint=ccSeams(stoneCourse,vec2(.0052,.009));
          groove=max(joint.x,joint.y);
          float block=campusHash(floor(stoneCourse));
          paint*=.806+.143*block;
          paint*=.84+.16*smoothstep(.02,.237,1.-inlay.w+.14*mark);
          ash=.135;
        }else if(glass){
          vec2 curve=inlay.zw*vec2(24.,14.);
          vec2 gap=ccSeams(curve,vec2(.014,.018));
          float panel=campusHash(floor(curve));
          groove=max(gap.x,gap.y);
          paint=mix(paint,vec3(.043,.125,.163),.42);
          paint*=.46+panel*.25;
          gloss=.292-.17*groove;
          if(abs(inlay.y-4.)<.1){
            // Project some of the actual garden species just behind
            // the curved glass. The lower canopy is denser than the crown.
            vec3 dir=normalize(vViewPosition);
            float drift=dot(normal,dir);
            vec3 tanV=vec3(-normalLocal.z,0.,normalLocal.x);
            float a=2.0943951+1.04719755*inlay.y;
            vec3 gaze=vec3(worldView.xz*mat2(cos(a),-sin(a),sin(a),cos(a)),worldView.y).xzy;
            float parallax=dot(gaze,tanV)/max(.31,abs(drift));
            vec2 tile=inlay.zw*vec2(12.,4.);
            tile.x+=parallax*.224;
            tile.y-=.219*gaze.y/max(.31,abs(drift));
            vec2 canopyUV=fract(tile);
            float cluster=campusHash(floor(tile));
            float id=cluster>.82?3.:cluster>.41?1.:0.;
            vec2 address=vec2(id,3.)+clamp(canopyUV,.025,.975);
            vec4 fern=texture2D(ccFerns,address*.25);
            float leaves=fern.a*(1.-.86*smoothstep(.32,.94,inlay.w));
            vec3 green=pow(fern.rgb,vec3(1.724))*vec3(.41,.54,.297);
            paint=mix(paint*.453,green+.006,leaves*.861);
            float bar=ccline(tile.x*1.5,.014);
            float shelf=ccline(tile.y,.036);
            paint=mix(paint,vec3(.038,.061,.045),.543*max(bar,shelf));
            paint*=.84+.16*panel;
            float lamp=1.-smoothstep(.191,.224,abs(fract(tile.x)-.5));
            float led=(1.-smoothstep(.033,.081,abs(fract(tile.y)-.711)))*lamp;
            totalEmissiveRadiance+=vec3(.327,.262,.113)*led*(.14+.341*uDistrictTwilight);
            totalEmissiveRadiance+=green*.276*leaves*uDistrictTwilight;
            gloss=.484-.376*groove;
          }


        }else if(finish==13){
          // A shallow basin reflects the upper chamber. The reflected
          // skyline ripples around the small intermittent return jets.
          vec2 q=vec2(abs(pos.x)-7.09,pos.z-7.83);
          vec2 jet=q-vec2(2.56,-3.41);
          float distanceFromJet=length(jet);
          float phase=distanceFromJet*13.22-uDistrictTime*3.924;
          vec2 swell=vec2(sin(q.y*5. -.87*uDistrictTime+.73*sin(3.72*q.x)),sin(q.x*5.861+uDistrictTime*1.055));
          vec2 ripple=(.008+.061*exp(-.316*distanceFromJet))*cos(phase)*jet/max(.001,distanceFromJet);
          slope=swell*.019+ripple+.021*(damp.rg-.476);
          bump=1.;
          float sun=1.-uDistrictNight;
          float caustic=.63*smoothstep(.014,.082,length(slope));
          float margin=min(3.52-abs(q.x),4.759-abs(q.y));
          vec3 tile=vec3(.086,.261,.214)*(.52+caustic*.83);
          vec2 blind=ccSeams(q*vec2(3.,3.)+.68*slope,vec2(.021));
          tile*=1.-.41*max(blind.x,blind.y);
          tile*=.33+.67*smoothstep(.02,.511,margin);
          paint=mix(tile,vec3(.019,.073,.101),.27);
          totalEmissiveRadiance+=vec3(.074,.146,.136)*caustic*sun;
          gloss=.37;
        }else if(finish==14){
          // Timber decking follows the short visitor bridge.
          float board=floor(surface.y/.162);
          groove=ccline(surface.y/.162,.034);
          float nail=min(abs(abs(surface.x)-2.198),abs(abs(surface.x)-.413));
          float distanceToNail=length(vec2(nail,(fract(surface.y/.162)-.5)*.162));
          float stipple=1.-smoothstep(.005,.013,distanceToNail);
          paint*=.731+.205*campusHash(vec2(board,.0));
          paint=mix(paint,vec3(.156,.131,.107),stipple);
          gloss=.018;
        }else if(finish==15){
          vec2 wafer=surface*vec2(.843,1.237);
          vec2 score=ccSeams(wafer,vec2(.017,.013));
          float panel=max(score.x,score.y);
          vec2 leads=ccSeams(wafer*vec2(6.,4.),vec2(.027));
          float joint=max(leads.x,leads.y);
          paint=mix(vec3(.024,.058,.091),vec3(.105,.176,.227),joint);
          paint=mix(paint,vec3(.371,.388,.396),panel);
          gloss=.277-.19*panel;

        }else if(finish==18||finish==19){
          float band=smoothstep(.361,.49,inlay.w)*(1.-smoothstep(.519,.629,inlay.w));
          float subdivision=ccline(inlay.z*(finish==18?28.:20.),.013);
          float lip=1.-smoothstep(.025,.042,abs(inlay.w-.764));
          paint=mix(paint,vec3(.124,.177,.165),lip);
          paint*=1.-.76*subdivision;
          paint*=.811+.187*smoothstep(.0,.26,inlay.w);
          vec3 accent=finish==18?vec3(.034,.801,.782):vec3(.85,.6,.254);
          float strength=(.499+.596*uDistrictTwilight)*(1.-subdivision*.671);
          if(finish==18)strength*=1.-smoothstep(.14,.274,abs(pos.y-13.78));
          totalEmissiveRadiance+=accent*strength*band;
          gloss=.092;
        }else if(finish==20){
          float fold=ccline(inlay.z*52.,.124);
          float vent=smoothstep(.071,.141,inlay.w)*(1.-smoothstep(.817,.922,inlay.w));
          paint*=1.-vent*.531+.52*fold;
          groove=ccline(inlay.z*8.,.019)*vent;
          gloss=.095;
        }else if(finish==21){
          float hood=length(inlay.zw-.5)*2.;
          float ring=ccline(hood*6.216,.086);
          float theta=atan(inlay.z-.499999,inlay.w-.499999);
          float bracing=ccline(theta*1.27323954,.026);
          paint=mix(vec3(.019,.036,.057),vec3(.114,.196,.218),max(bracing,ring));
          float signal=(1.-smoothstep(.009,.041,abs(hood-.886)))*(1.-bracing);
          totalEmissiveRadiance+=vec3(.021,.611,.681)*signal;
          gloss=.122;

        }else if(finish==23){
          float u=inlay.z*12.,flute=ccline(u,.011);
          float ivory=step(1.,mod(floor(u),2.));
          float border=step(.014,abs(inlay.w-.924));
          float piping=1.-smoothstep(.007,.028,abs(inlay.w-.966));
          float rib=.955+.038*cos(u*6.283185);
          paint=mix(.137+paint*.968,vec3(.722,.658,.496),ivory*.769);
          paint=mix(paint,vec3(.151,.124,.092),.46*(1.-border));
          paint*=rib*(1.-.414*flute-.431*piping);
          float pin=.837+.163*smoothstep(.03,.261,inlay.z);
          paint*=pin;
          bump=.271;gloss=.012;
          totalEmissiveRadiance+=vec3(.024,.016,.006)*uDistrictNight;
        }else if(finish==24){
          vec2 courses=surface*vec2(1.6,3.63);
          courses.x+=mod(floor(courses.y),2.)*.5;
          vec2 marks=ccSeams(courses,vec2(.012,.018));
          groove=max(marks.x,marks.y);
          paint*=.739+.153*campusHash(floor(courses));
          gloss=.021;
        }else if(finish==10){

          // Glazed sliding pair. The first floor has a daylight slit,
          // interior posts and a warmer ceiling recessed behind the glass.
          vec2 at=surface,uv=inlay.zw;
          float ang=2.0943951+inlay.y*1.04719755;
          float left=dot(worldView.xz,vec2(cos(ang),-sin(ang)));
          float depth=dot(worldView.xz,vec2(sin(ang),cos(ang)));
          vec2 shift=vec2(left,worldView.y)/max(.14,depth);
          vec2 foyer=uv*vec2(6.,2.82)-shift*1.884;
          float floorGlow=1.-smoothstep(.0,.131,foyer.y);
          float ceiling=smoothstep(2.275,2.35,foyer.y);
          float edge=max(floorGlow,ceiling);
          float framing=ccline(foyer.x*.724,.043);
          float inside=1.-smoothstep(3.02,4.26,abs(foyer.x-3.));
          float bright=1.-smoothstep(.761,.837,abs(foyer.y-1.464));
          float screen=inside*(1.-framing)*bright;
          float frost=1.-smoothstep(.014,.024,min(abs(at.y-7.826),abs(at.y-8.886)));
          float pattern=ccline(uv.x*85.,.14)*(1.-smoothstep(.121,.271,abs(uv.x-.5)));
          float cherry=.763+.218*cos(foyer.x*19.);
          paint*=.263+.112*edge+.159*mark;
          paint=mix(paint,vec3(.331,.428,.374),.477*frost);
          vec3 blue=mix(vec3(.079,.123,.184),vec3(.047,.031,.019),uDistrictNight);
          vec3 hall=vec3(.122,.075,.046)*(.721+.278*uDistrictNight);
          vec3 corridor=mix(hall*cherry,blue*1.565,screen);
          corridor=mix(corridor,vec3(.087,.074,.054),edge);
          corridor*=1.-.677*framing*(1.-edge);
          float strip=ccline((foyer.x-.465)*.516,.083);
          strip*=smoothstep(2.434,2.507,foyer.y);
          corridor+=vec3(.531,.402,.23)*strip;
          totalEmissiveRadiance+=corridor*(.68-.417*frost-.209*pattern);
          gloss=.242-.16*frost;
        }else if(finish==6){
          paint*=vec3(.74,.664,.59);gloss=.018;
        }else if(finish==7){
          paint*=vec3(.641,.62,.56);
          paint*=.64+.36*smoothstep(.0,.368,inlay.w);
        }else if(finish==5){
          paint*=vec3(.827,.9,.97);gloss=.103;
        }else if(enamel){
          gloss=.102;bump=.042;
          float ring=abs(.5-inlay.w);
          float glint=ccline(inlay.z*16.,.014);
          float seam=ccline(inlay.w*10.,.009);
          groove=.549*max(glint,seam);
          paint*=.99-.184*smoothstep(.16,.39,ring);
          totalEmissiveRadiance+=paint*vec3(.049,.068,.093)*(.47+.495*uDistrictNight);
        }else if(finish==1)gloss=.051;
        if(finish==12){
          float symbol=length((inlay.zw-vec2(.315,.512))*vec2(2.4,1.));
          float ring=1.-smoothstep(.035,.047,abs(symbol-.223));
          paint=mix(vec3(.58,.063,.028),vec3(.944,.767,.515),ring);
          paint*=.87+.18*cos(inlay.z*6.9-uDistrictTime*4.1);
        }

        if(finish==16||finish==17){
          bool sheet=finish==17;
          float campus=precinct;
          vec2 corner=sheet?vec2(1032.+165.*campus,3460.):vec2(mod(campus,2.)*1024.+5.,(3.+floor(campus*.5))*128.+3.);
          vec2 printPt=corner+vec2(inlay.z,1.-inlay.w)*(sheet?vec2(154.,120.):vec2(1014.,122.));
          vec3 info=texture2D(ccLetters,vec2(printPt.x/2048.,1.-printPt.y/3584.)).rgb;
          float luminance=dot(info,vec3(.23,.68,.09));
          float letterTrim=.71+.29*smoothstep(.0,.08,min(inlay.w,1.-inlay.w));
          paint=info*letterTrim;
          bump=.041;
          gloss=sheet?.045:.029;
          float luminous=sheet?.074+.21*uDistrictTwilight:.193+.689*uDistrictTwilight;
          totalEmissiveRadiance+=info*letterTrim*luminous*smoothstep(.044,.53,luminance);
        }
        vec3 grain=clamp(stone*2.,.357,1.617);
        paint*=mix(vec3(1.),grain,bump*.61+.38);
        paint*=1.+mark*(grass?.24:deck?.49:.232);
        paint*=1.-wet*(.147+.127*float(deck));
        paint*=1.-groove*(.644+ash);
        paint*=1.-stain*darken;
        diffuseColor.rgb=mix(diffuseColor.rgb,paint,.33+.67*nearPart);
        normal=paperNormal(normal,-vViewPosition,uvScan,slope*bump*nearPart*(1.-.48*wet));
        vec3 outN=districtWorld(normal);
        float rim=pow(1.-clamp(dot(worldView,outN),0.,1.),4.);
        if((gloss>.0||(wet>.028&&deck&&!grass))&&range<288.){
          vec3 ref=reflect(-worldView,outN);
          vec3 env=districtReflection(collegeW,ref,finish==13?1.44:glass?1.82:enamel?2.77:4.23);
          float spec=gloss*(.41+rim*1.18)+wet*(.027+rim*.136);
          totalEmissiveRadiance+=env*spec*nearPart*(1.-.72*ground);
        }
        vec3 glow=districtLight(collegeW);
        totalEmissiveRadiance+=glow*(.084+.486*paint);
        float foot=max(.0,1.-smoothstep(7.38,10.981,pos.y));
        float spill=courtyard.g*(.51*uDistrictTwilight+.472*uDistrictNight);
        float cover=foot*(1.-stain*.698);
        vec3 warmLight=mix(vec3(1.,.724,.412),vec3(.844,.626,.391),inlay.y/5.);
        totalEmissiveRadiance+=warmLight*(.018+paint*.471)*spill*cover;
        // Damp pavers spread the sightline of the lanterns across the apron.
        if(wet>.047&&deck&&!grass&&spill>.017){
          float lobe=.041+.37*(1.-abs(worldView.y));
          totalEmissiveRadiance+=vec3(.165,.095,.037)*wet*spill*lobe*(.69+grain.g*.437);
        }
        if(finish==22){
          totalEmissiveRadiance+=vec3(.964,.803,.51)*(.074+.617*uDistrictTwilight+.429*uDistrictNight);
        }
        if(glass)totalEmissiveRadiance+=vec3(.107,.226,.224)*(.29+.145*mark)*uDistrictNight;
        if(finish==5)totalEmissiveRadiance+=vec3(.206,.102,.011)*uDistrictTwilight;
        specularStrength*=mix(bump<.25?.85:.29,1.52,wet);
      }
    `)
  }
  function sideAngle(i,left){return stationAngle(i)+(left?-1:1)*.362}
  function parcel(kind,a,r,clearance,fn){
    const x=s(a)*r,z=c(a)*r
    envelopes.push({x,z,radius:clearance,kind})
    site(a,r)
    fn()
    site()
  }
  function corridor(x,y,z,w,h,d,tone,mat=1,pale=warm,n=3){
    box(x,y,z,w,.68,d,alloy)
    box(x,y+.66,z,w-.56,h-.98,d-.44,white,mat)
    for(let j=0;j<=n;j++){
      const u=y+.78+(h-1.03)*j/n
      box(x,u,z,w+.39,.38,d+.47,j===n?tone:pale)
      if(j===n)box(x,u-.31,z,w+.08,.28,d+.15,ink)
    }
    for(let sign of [-1,1]){
      box(x+sign*(w*.5-.223),y+.28,z,.67,h-.3,d+.53,pale)
      if(classroom>=0){
        const x0=x+sign*(w*.5+.137),arcade=n>3?4:3
        const bay=(d-2.276)/arcade
        box(x0,y+.038,z,.11,.638,d+.244,0x788481,-1)
        for(let k=0;k<arcade;k++){
          const z0=z+bay*(k+.5-arcade*.5)
          box(x0,y+.914,z0,.089,h-1.569,bay-.272,white,mat)
          box(x0,y+.878,z0+bay*.464,.139,h-1.451,.113,0x917f69,-1)
        }
        for(let k=0;k<=n;k++){
          const p=y+.686+(h-1.23)*k/n
          box(x0,y+.693+(h-1.23)*k/n,z,.188,.379,d-1.144,k===n?tone:0xccc2ac,-11)
          box(x0+sign*.036,p-.139,z,.153,.131,d-1.732,0x58616a,-1)
        }
      }

      const count=Math.ceil(w/5.9)
      for(let i=1;i<count;i++){
        const xx=x-w*.5+w*i/count
        box(xx,y+.41,z+sign*d*.5,.34,h-.45,.308,pale)
      }
    }
  }

  // Each recessed lobby reaches the actual wall, including the curved
  // drums of the ocean lab, botanic hall and library. All treads and door
  // hardware are measured relative to the landing, not the street below.
  function schoolEntry(x,y,w,f) {
    const i=classroom,z=[3.64,10.46,.664,12.77,12.76,15.91][i]
    const height=i===2?.38:.408,apron=y+height,width=w*.932
    const bronze=i===2?0x6c4025:0x48616c,panel=i===2?0x966853:0x2a515e
    const back=i===2?.83:1.882
    // Lateral windows, central sliding pair, transom and protected soffit.
    box(x,y,z-back*.5,width,height+3.144,back,bronze,-1)
    box(x,apron,z+.043,width*.931,2.853,.084,panel,-10)
    for(const row of [0,.733,2.228,2.764])
      box(x,apron+row,z+.114,width*.954,row===2.228?.122:.059,.081,bronze,-1)
    for(let k=-2;k<=2;k++)
      box(x+k*width*.233,apron,z+.113,k===0?.058:.088,2.812,.092,bronze,-1)
    box(x,apron+2.814,z+.189,width*1.025,.143,.241,ink,-1)
    box(x,apron+2.84,z+.317,width*.974,.057,.044,0xf6e7ba,4)
    add(leafPlane,pt(x,apron+2.546,z+.176),qa,2.889,.369,1,white,-16)
    box(x,apron+2.193,z+.183,.317,.072,.056,brass,-5)
    box(x,apron+2.187,z+.218,.121,.047,.024,0xb3eed1,4)
    box(x,y,z+.39,w*1.146,height,.846,pearl,0)
    box(x,apron-.052,z+.38,w*.872,.054,.763,ink,-1)
    // The library footpath and research entrance run down to the same
    // entrance court. The garden bridge instead has a flush wood landing.
    if(i===2){
      box(x,y,z+1.671,5.044,height-0.008,1.771,wood,-6)
    }else{
      for(let step=0;step<3;step++){
        const depth=.367*step,level=height*(3-step)/4
        box(x,y,z+.977+depth,w*(1.147+step*.025),level,.372,0xc0b8a8)
        box(x,y+level-.019,z+1.109+depth,w*(1.121+step*.025),.021,.057,0x726856,-1)
      }
    }
    const top=apron+3.009
    box(x,top,z+.174,w*1.182,.171,4.217,f,-1)
    box(x,top+.173,z+.178,w*1.193,.045,4.248,alloy,-1)
    box(x,top-.121,z+2.164,w*1.188,.251,.258,bronze,-1)
    box(x,top-.061,z+2.299,w*1.156,.027,.035,brass,-5)
    for(const side of [-1,1]){

      // Salt-glazed urns flank the front steps without narrowing the route.
      const potX=x+side*w*.685,potZ=z+1.356,soil=i===3?6.548:6.582
      const bowl=shape('salt-glaze',()=>new T.LatheGeometry(
        [[.237,.0],[.281,.074],[.417,.504],[.465,.527],[.441,.611],[.0,.611]].map(k=>new T.Vector2(...k)),9))
      add(bowl,pt(potX,soil-.017,potZ),qa,1,1,1,[0x597370,0xae9271,0x915947,0xb1845c,0x52776f,0x94816a][i],-1)
      for(let k=0;k<4;k++){
        const rot=i+.78+1.476*k
        herb(potX+.138*c(rot),soil+.757+(.327-.072*k),potZ+.165*s(rot),.878,.991-.14*k,.827,0x9db981,rot,k%2?10:8)
      }
      herb(potX,soil+1.265,potZ,.836,.574,.762,i%2?0xffbb85:0xffafd7,side*i+.163,15)
      schoolShade(potX,potZ,.24,.24,.621,.88,true)
      const xc=x+side*w*.538,xg=x+side*w*.478,doorX=x+side*.145
      box(xg,apron,z+.096,.214,2.997,.237,f,-1)
      box(doorX,apron+.914,z+.225,.034,.607,.045,brass,-5)
      for(let k of [.981,1.484])
        box(doorX,apron+k,z+.156,.034,.033,.097,brass,-5)
      const p=x+side*width*.381
      box(p,apron+1.094,z+.103,.711,.551,.039,0x886f54,-1)
      add(leafPlane,pt(p,apron+1.37,z+.139),qa,.675,.514,1,white,-17)
      box(xc,y,z+1.479,.242,height+3.01,.263,bronze,-1)
      box(xc,y,z+1.479,.349,.682,.358,pearl)
      box(xc,y+.674,z+1.479,.317,.063,.329,brass,-5)
      box(xc,top-.191,z+.966,.338,.209,2.167,bronze,-1)
      rod(xc,top-.727,z+1.481,xc,top-.178,z+1.997,.091,bronze,1,4,-1)
      box(x+side*w*.333,top-.063,z+1.062,1.021,.063,.331,bronze,-1)
      box(x+side*w*.333,top-.077,z+1.062,.968,.016,.279,0xffe6c3,4)
      if(i!==2){
        const a=x+side*w*.449
        for(const [dist,height] of [[.56,1.266],[1.704,.987]])
          box(a,y,z+dist,.039,height,.043,alloy,-1)
        rod(a,y+1.293,z+.465,a,y+.94,z+1.89,.038,0xc9af79,1,6,-5)
      }
    }
    for(let k=-4;k<=4;k++)box(x+k*w*.09,top-.062,z+1.057,.031,.065,2.118,0x967763,-6)
    schoolShade(x,z+1.24,w*.516,1.41,1.92,.52)
    courtyardLight(x,z+1.27,w*.341,.36,3.728,.94)
  }
  function entries(x,y,z,w,f){
    if(classroom>=0)return schoolEntry(x,y,w,f)
    box(x,y,z,1.24*w,.32,3.1,alloy)
    box(x,y+.32,z-.79,w,.31,1.53,pearl)
    box(x,y+.51,z-1.21,.77*w,3.05,.26,ink)
    for(let j of [-1,1]){
      box(x+j*w*.176,y+.68,z-1.068,.31*w,2.41,.093,0x519ab1)
      box(x+j*w*.431,y+.21,z+.334,.32,3.24,.34,f)
    }
    box(x,y+3.38,z,w*1.12,.33,3.28,f)
    box(x,y+3.45,z+1.647,w*.998,.078,.08,0xfff0c7,4)
  }
  function courtyard(i){
    const tone=facade[i]
    footprint(0,-5,46,22,.43)
    box(0,ground,0,80.2,.219,49.1,pearl)
    box(0,ground+.219,0,79.8,.155,48.82,0x97b858)
    box(0,ground+.374,.87,73.5,.073,6.47,path)
    box(0,ground+.374,9.88,10,.092,29.13,path)
    if(i===3)for(const d of [-1,1])box(d*19.71,ground+.374,15.941,9.442,.056,4.183,path)
    box(0,ground+.374,-6,60,.035,29.21,0xe6dfc7)
    for(let d of [-1,1]){
      box(d*33.44,ground+.374,-.553,3.33,.052,47.236,path)
      box(d*18.7,ground+.374,19.45,37.41,.061,3.71,path)
      for(let j of [-1,1]){
        lightPost(d*(j<0?8.7:7.4),j<0?15.749:22.8,3.48)
        lightPost(d*32.76,j*15.87,3.48)
      }
      bench(d*9.38,6.51,21.82,3.7,1)
      lightPost(d*24.24,17.276,3.29)
      for(const sign of [-1,1]){
        // Recycling cabinets face the footpath, clear of the central run.
        const xx=d*(sign<0?6.02:12.249)
        box(xx,6.481,21.82,.559,.112,.492,ink,-1)
        box(xx,6.588,21.82,.528,.686,.498,0x637479,-1)
        box(xx,7.251,21.82,.548,.056,.529,sign>0?0x388684:0xad7b44,-1)
        box(xx,7.306,21.82,.5,.167,.418,ink,-1)
        box(xx,7.469,21.82,.564,.057,.556,alloy,-1)
        box(xx,6.961,21.56,.221,.167,.029,0xd1d2c8)
      }

      // Keep the approach edges irregular at walking scale. Save the
      // longer blades for the shaded relief between the low kerbs.
      for(let k=0;k<21;k++){
        const theta=k*6.7063+d*i*1.337,w=.258+.173*(1+s(theta))
        const z=k<12?2.95*k-16.3:20.945+(k-11)*.346
        const x=k<12?35.5+.143*c(theta*2.189):28.91+(k-12)*.698
        herb(d*x,6.516+w*.133,z,w,w*.581,w,0x9bbc79,theta,k%4===1?11:6)
      }
      for(let j=0;j<4;j++){
        const x=13.391+j*5.764,a=3.411*x+i
        herb(x*d,6.551,21.486,.752,.376,.581,0x95ac68,a,j%2?10:6)
      }
      for(let x of [16,22,28,35.5]){
        const species=i===2?2:(i+Math.floor(x/7))%4
        grove(d*x,6.49,22.61,4+2*R(),species)
      }
      for(let z of [-18.57,-12,-5.43,6.62,13.19]){
        grove(d*37.1,6.49,z,5.8+R()*3.2,(i+Math.floor(z+30))%4)
      }
    }
    // A shallow access incline joins campus entrances to paved sidewalks.
    pitchedBox(0,6.331,26.93,7.4,.115,5.23,.076,path)
    box(0,ground,35.42,7.4,.069,11.95,path)
    for(let d of [-1,1]){
      box(d*4.82,ground+.08,30.35,1.77,.22,9.41,pearl)
      box(d*4.82,ground+.29,30.35,1.53,.1,9.26,0x4a9152)
      for(let k=0;k<8;k++)puff(d*4.82,ground+.51,26.5+k*1.1,1.12,.7,1.43,pick([0xfbd59e,0x8bad47,0xf186a5,0x9ab745]))
    }

    // Tie the arch to the paving with bolted feet. The marquis face
    // reflects a muted sky, with backlit lettering after sundown.
    for(const d of [-1,1]){
      const x=d*4.822
      box(x,6.52,20.16,.48,.207,.486,0x928879)
      box(x,6.726,20.16,.372,.076,.379,0x464b51,-1)
      box(x,6.794,20.16,.212,2.834,.236,0x394652,-1)
      box(x,6.836,20.291,.111,2.743,.035,tone,-1)
      box(x,9.264,20.16,.321,.298,.314,0x806a47,-5)
      rod(x,9.037,20.147,d*4.247,9.648,20.147,.067,0x394652,1,5,-1)
    }
    box(0,9.522,20.16,10.311,1.34,.354,0x34485a,-1)
    box(0,9.542,20.16,10.103,1.287,.396,tone,-1)
    add(leafPlane,pt(0,10.196,20.377),qa,10,1.217,1,white,-16)
    placard(0,10.176,19.942,10,1.226,15,pi)
    box(0,10.834,20.17,10.521,.099,.578,0x656661,-1)
    box(0,10.829,20.464,10.431,.061,.046,0x99815b,-5)
    box(0,9.496,20.16,10.276,.041,.393,0x344652,-1)
    courtyardLight(0,20.16,3.06,.136,4.238,.771)
    for(let x of [-3.073,0,3.073])
      box(x,9.475,20.189,1.635,.022,.094,0xf9e2ba,4)
  }

  function gable(x,y,z,w,d,h,cap,run,slope){
    // Stone gable ends terminate inside the roof sheets. A high rectangular
    // attic would poke through both the front and rear valleys.
    const eave=cap-(d*.5-run)*Math.tan(slope),ridge=cap+run*Math.tan(slope)
    box(x,y+h-.026,z,w+.09,eave-h+.046,d+.016,0xbcb39e,-11)
    for(const side of [-1,1]){
      const geo=shape('gable-'+side,()=>{
        const g=new T.BufferGeometry()
        g.setAttribute('position',new T.Float32BufferAttribute([0,0,-.5,0,1,0,0,0,.5],3))
        g.setAttribute('uv',new T.Float32BufferAttribute([0,0,.5,1,1,0],2))
        g.setIndex(side===1?[0,1,2]:[0,2,1])
        g.computeVertexNormals()
        return g
      })
      const gableX=x+side*(w*.5+.034)
      add(geo,pt(gableX,y+eave-.003,z),qa,1,ridge-eave+.008,d,0xc5bba7,-11)
      box(gableX,y+eave,z,.123,.161,d,0xa08967,-1)
      const rise=ridge-eave
      box(gableX+side*.039,y+eave+.162,z,.096,rise*.40,d*.196,ink,-1)
      for(let j=0;j<4;j++)box(gableX+side*.069,y+eave+.165+j*rise*.097,z,.107,.047,d*.197,0x8a9489,-1)
      box(x,y+eave-.137,z+side*d*.5,w+.062,.112,.156,0x3d625c,-1)
    }
  }
  function academy(){
    const y=6.53, jade=0x218a84, sea=0x2c6972
    // Twin classroom wings flank a bell tower and a glazed cloister.
    for(let d of [-1,1]){
      corridor(d*17.45,y,-9.41,22.56,13.4,13.91,sea,1,0xffe7c2)
      corridor(d*25.31,y,2.71,8.63,10.79,10.34,sea,1,0xf4ce9f)
      for(let k of [-1,1]){
        pitchedBox(d*17.45,y+14.94,-9.41+3.66*k,23.97,.48,8.11,k*.346,jade)
        pitchedBox(d*25.31,y+11.77,2.71+2.86*k,9.71,.41,6.05,k*.30,jade)
      }
      for(let j=0;j<4;j++){
        let x=d*(8.4+3.31*j)
        drum(x,y,-.31,.245,4.04,pearl,10)
        arch(x+1.655*d,y+2.36,-.31,1.61,1.27,.138,warm)
      }
      box(d*13.48,y+3.88,-.97,15.13,.411,3.17,warm)
      box(d*13.48,y+4.3,-.97,15.28,.22,3.45,sea)
      box(d*13.48,y+4.45,.48,15,.088,.13,0xffefbc,4)
      gable(d*25.31,y,2.71,8.63,10.34,10.79,11.77,2.86,.3)
      gable(d*17.45,y,-9.41,22.56,13.91,13.4,14.94,3.66,.346)
      for(let j=0;j<3;j++)planter(d*(10.63+4.03*j),6.5,4,3.21,2.23,j===1?2:-1)
      planter(d*26.67,6.5,13.41,6.41,3.24,d===1?2:0)
      box(d*15.65,6.51,13.78,10.71,.11,5.4,0xc5ca72)
      for(let j=0;j<3;j++)bench(d*(12.56+3.34*j),6.62,13.78,2.42)
    }
    corridor(0,y,-5.21,12.36,17.22,16.85,jade,2,pearl,4)
    entries(0,y,4.71,7.1,jade)
    for(let side of [-1,1]){
      const x=side*5.48
      box(x,y,-.4,1.03,17.41,8.34,warm)
      box(x,y,-.4,1.21,.93,8.56,0x818986,-11)
      box(x,y+.936,3.782,.782,15.739,.157,0xa79b81,-11)
      box(x,y+1.324,3.886,.464,14.936,.067,0x395f69,-1)
      for(const k of [1.4,5.15,8.824,12.51,16.2])
        box(x,y+k,3.959,.592,.113,.113,0x9b8052,-5)
      box(x,y+16.698,-.397,1.21,.623,8.514,0x446263,-1)
    }
    box(0,y+16.44,-3.72,10.4,12.83,10.17,warm)
    box(0,y+17,-3.72,11.7,.63,11.31,sea)
    box(0,y+28.96,-3.72,11.63,.65,11.18,sea)
    for(let side of [-1,1]){
      box(side*4.73,y+18.03,1.44,.31,10.92,.37,brass)
      box(side*5.21,y+19.18,-3.7,.12,8.68,7.78,0x397897,2)
      for(let i=0;i<4;i++)box(side*5.31,y+19.12,-6.74+i*1.97,.37,8.67,.29,pearl)
    }
    dial(0,y+23.23,1.467,3.39)
    drum(0,y+29.6,-3.72,5.34,2.44,white,12,.89)
    drum(0,y+32,-3.72,5.08,3.59,0x4d8f96,12,.79,2)
    for(let j=0;j<8;j++)drum(4.67*c(j*pi*.25),y+31.24,-3.72+4.67*s(j*pi*.25),.185,4.32,warm,7)
    drum(0,y+35.51,-3.72,5.28,6.78,jade,12,.10)
    sphere(0,y+42.5,-3.72,1.23,1.23,1.23,0xffdc78,4)
    rod(0,y+42.94,-3.72,0,y+46.82,-3.72,.079,brass)
    const flag=shape('scholar-pennant',()=>{
      const geo=new T.PlaneGeometry(1,1,15,5)
      const faces=[...geo.index.array]
      geo.setIndex(faces.concat([...faces].reverse()))
      return geo
    })
    add(flag,pt(1.731,y+45.946,-3.72),qa,3.357,1.369,1,0xeb6650,-12)
    for(const side of [-1,1]){
      // Bell-tower returns and corbelled corner piers.
      for(let k=0;k<3;k++){
        box(side*4.66,y+17.58+k*.148,1.658,.736-k*.096,.147,.743-k*.108,0xbaa689,-11)
        box(side*4.66,y+28.468+k*.149,1.674,.531+k*.093,.148,.531+k*.118,0xb8aa95,-11)
      }
      box(side*4.64,y+18.017,1.597,.462,10.461,.492,warm,-11)
      box(side*4.724,y+18.775,1.865,.086,9.059,.048,brass,-5)
      for(let k of [18.412,27.641]){
        box(side*3.66,y+k,1.561,1.912,.17,.412,0x968875)
        box(side*3.66,y+k+.186,1.533,1.984,.063,.444,0xbab19e)
      }
      // Shallow valley gutters, sealed ridge, dormer vents and copper
      // downspouts follow the existing pitched copper sheet roof.
      for(let [u,h,z,w,d,slope] of [[17.45,14.94,-9.41,23.97,7.531,.346],[25.31,11.77,2.71,9.71,5.721,.30]]){
        const roofX=side*u,ridge=y+h+d*.48*Math.tan(slope),rim=y+h-d*.535*Math.tan(slope)
        box(roofX,ridge+.131,z,w+.249,.262,.494,0x385755,-4)
        box(roofX,ridge+.346,z,w+.051,.103,.148,brass,-5)
        for(const k of [-1,1]){
          box(roofX,rim-.236,z+k*(d-.108),w+.031,.216,.286,0x426362,-1)
          box(roofX,rim-.092,z+k*(d+.04),w+.13,.087,.059,brass,-5)
          const px=roofX+side*(w*.5-.719),pz=z+k*(d-.489)
          rod(px,y+.31,pz,px,rim-.617,pz,.116,0x527373,1,8,-1)
          rod(px,rim-.617,pz,px,rim-.139,pz+k*.366,.119,0x527373,1,8,-1)
          drum(px,y,pz,.163,.381,0x415a57,8,.971,-1)
          for(let row of [.91,4.71,8.32])drum(px,y+row,pz,.153,.089,0xaa8957,8,1,-5)
        }
      }
      for(let k=0;k<2;k++){
        const x=side*(10.274+k*13.047),z=-10.701
        box(x,y+15.17,z,1.391,2.437,1.157,0xb9ab8b,-11)
        box(x,y+17.599,z,1.546,.183,1.382,0x426362,-4)
        for(let v of [-1,1])
          drum(x+v*.282,y+17.746,z,.196,.579,0xa5654b,9,.901,-1)
      }
      for(let v of [8.4,11.71,15.02,18.33]){
        const x=side*v
        drum(x,y,-.311,.38,.267,0x8e8879,10,.884,0)
        drum(x,y+2.19,-.311,.369,.197,0xb1a995,10,1.09,0)
      }
    }
    for(let j=0;j<60;j++)if(j%5){
      const a=j*pi/30,u=2.933,v=3.139
      rod(u*s(a),y+23.23+u*c(a),1.556,v*s(a),y+23.23+v*c(a),1.556,.034,0x967654,1,4,-5)
    }
    wheel(0,y+23.23,1.566,3.602,.114,0x3e5559,0,0,0,0,tau,36)
  }
  // A cast, enamelled white whale. The ribs sweep from the caudal
  // peduncle through the belly and up around the pod-shaped forehead.
  // The bronze lines are attached to the same hull as the coat.
  function sculpture(y){
    const ivory=0xcee1de,oxidized=0x528283,trim=0xd69b5e
    const hull=[
      [-9.83,21.36,1.72,.236,.137,.183],
      [-8.67,21.19,1.616,.267,.286,.313],
      [-6.91,20.24,1.47,.414,.616,.567],
      [-5.417,19.69,1.38,.762,.921,.849],
      [-3.62,19.41,1.417,1.074,1.49,1.311],
      [-2.21,19.22,1.582,1.416,1.789,1.572],
      [-.61,19.19,1.839,1.83,2.166,1.909],
      [1.09,19.211,2.19,2.116,2.469,2.014],
      [2.48,19.251,2.422,2.231,2.597,1.975],
      [3.86,19.286,2.581,2.086,2.413,1.931],
      [4.951,19.412,2.62,1.891,2.194,1.814],
      [5.991,19.514,2.58,1.734,2.184,1.615],
      [6.98,19.571,2.51,1.462,1.866,1.352],
      [7.537,19.671,2.431,1.152,1.318,1.038],
      [7.852,19.56,2.331,.879,.571,.874],
      [8.221,19.54,2.274,.579,.28,.586],
      [8.41,19.502,2.216,.045,.042,.071]
    ]
    function loftPiece(rows,fin,sign,ink,count,finish){
      const v=[],uv=[],idx=[],geo=new T.BufferGeometry(),rings=2*(rows.length-1)
      function at(t,a,offset=0){
        const j=Math.min(Math.floor(t),rows.length-2),f=t-j
        const [x,h,z,w,n,b]=rows[j].map((p,k)=>{
          let q=rows[j+1][k],d=(q-rows[Math.max(0,j-1)][k])*.41,
              e=(rows[Math.min(rows.length-1,j+2)][k]-p)*.41
          return p+f*(d+f*(3*(q-p)-2*d-e+f*(d+e-2*(q-p))))
        })
        if(fin)return [x+(w+offset)*s(a),y+h+(n+offset)*c(a)+.086*w*s(a),z]
        return [x,y+h+((c(a)>=0?n:b)+offset)*c(a),z+(w+offset)*s(a)]
      }
      for(let i=0;i<=rings;i++){
        for(let k=0;k<=count;k++){
          v.push(...at(i*.5,k*tau/count))
          uv.push(i/rings,k/count)
          if(i===rings||k===count)continue
          const l=i*(count+1)+k,g=l+count+1
          if(fin&&sign>0)idx.push(l,g,l+1,g,g+1,l+1)
          else idx.push(l,l+1,g,g,l+1,g+1)
        }
      }
      geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geo.setIndex(idx);geo.computeVertexNormals()
      const N=geo.attributes.normal,blend=new V(),aux=new V()
      for(let i=0;i<=rings;i++){
        const a=i*(count+1),b=a+count
        blend.fromBufferAttribute(N,a).add(aux.fromBufferAttribute(N,b)).normalize()
        for(let j of [a,b])N.setXYZ(j,blend.x,blend.y,blend.z)
      }
      add(geo,pt(0,0,0),qa,1,1,1,ink,finish,1,1,1)
      return at
    }
    const at=loftPiece(hull,false,1,ivory,24,-9)
    function gilded(point,start,end,steps,r,paint,m){
      let prev=point(start)
      for(let i=1;i<=steps;i++){
        let next=point(start+(end-start)*i/steps)
        rod(...prev,...next,r,paint,1,4,m)
        prev=next
      }
    }
    for(let d of [-1,1]){
      const fluke=loftPiece([
        [-9.59,21.39,1.73,1.123,.117],[-9.611,21.51,1.73+d*.826,1.422,.169],
        [-9.893,21.62,1.73+d*1.78,1.303,.167],[-10.521,21.711,1.73+d*2.82,.894,.116],
        [-11.681,22.17,1.73+d*3.591,.037,.034]
      ],true,d,oxidized,10,-9)
      const paddle=loftPiece([
        [1.299,18.51,2.16+d*1.426,.81,.235],[1.16,18.261,2.27+d*2.226,.973,.256],
        [.462,17.881,2.1+d*3.155,.914,.21],[-.474,17.536,2.1+d*3.858,.773,.147],
        [-1.307,17.414,2.1+d*4.452,.568,.137],[-2.17,17.469,2.1+d*4.802,.033,.035]
      ],true,d,0x8ab6b4,12,-9)
      gilded(t=>fluke(t,-pi/2),0,4,8,.039,trim,-5)
      gilded(t=>paddle(t,pi/2),0,5,10,.037,trim,-5)
      gilded(t=>at(t,d*(1.642+.167*c(t*.42)),.019),1.22,10.83,21,.03,trim,-5)
      gilded(t=>at(t,d*(1.835+.392*s((t-13.2)*.91)),.028),12.16,15.97,10,.038,0x375769,-1)
      const [x,h,z]=at(10.319,d*1.458,.018)
      sphere(x,h,z,.387,.391,.134,trim,-5,12)
      sphere(x+.011,h,z+d*.061,.297,.299,.124,0x172a3a,-1,12)
      sphere(x+.071,h+.054,z+d*.115,.084,.084,.052,0xbff6ed,4,8)
      // Dual curved supports meet the belly just behind the fins.
      rod(.741,y+13.403,2.04,.351,y+17.868,1.96+d*.853,.191,brass,.82,8,-5)
      rod(.741,y+13.403,2.04,1.679,y+17.878,1.96+d*.753,.138,0x68aaac,1,8,-1)
    }
    drum(.741,y+13.43,2.04,1.77,.41,oxidized,24,.811)
    drum(.741,y+13.84,2.04,1.47,.18,brass,24,1,-5)
    wheel(.741,y+14.037,2.04,1.39,.042,cyan,4)
    for(let j=0;j<3;j++)wheel(.741,y+13.69+j*.855,2.04,5.86-j*1.273,.053,j===1?brass:cyan,j===1?-5:4)
  }

  // A rolled shadow-box profile shares the wall's polygon count. Both the
  // lower rebate and upper drip edge remain joined at shallow camera angles.
  function fascia(x,y,z,r,delta,n,mode,tone) {
    const geo=shape('ledge-'+[r,delta,n,mode],()=>{
      const profile=[[r-.168,-.176],[r+delta*.819,-.176],[r+delta,-.113],[r+delta,.115],[r+delta*.95,.151],[r-.22,.151]]
      return new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),n)
    })
    add(geo,pt(x,y,z),qa,1,1,1,tone,-mode)
  }
  function marine(){
    const y=6.54,tone=facade[1],water=0x4cb6c6
    corridor(0,y,-9.6,55.86,10.83,11.47,tone,2)
    for(let d of [-1,1]){
      const X=d*20,Z=2.95
      drum(X,y,Z,11,1.61,pearl,28)
      drum(X,y+1.56,Z,10.61,12.71,white,28,.83,2)
      drum(X,y+13.71,Z,9.99,1.71,white,28)
      for(let j=0;j<3;j++){
        const height=3+j*4.24,radius=10.61*(1-.17*(height-1.56)/12.71)
        fascia(X,y+height,Z,radius,.581,28,18,j===1?0x436675:0xbdc9c6)
      }
      sphere(X,y+15.27,Z,18.3,9.37,18.3,0x3a95b1,0,24)
      for(let j=0;j<5;j++){
        const a=j*pi/5
        let p
        for(let k=0;k<=10;k++){
          const u=k*pi/10,v=pt(X+9.13*c(a)*c(u),y+15.28+4.77*s(u),Z+9.13*s(a)*c(u))
          if(p)joint(p,v,.123,pearl)
          p=v
        }
      }
      // A glazed vent lantern seated on each roof, with a ring of louvers.
      const summit=y+19.668
      drum(X,summit,Z,1.938,.452,0x355f78,20,.917,-1)
      drum(X,summit+.437,Z,1.724,.086,brass,20,1,-5)
      drum(X,summit+.522,Z,1.651,.827,0x9adaf6,20,.918,-8)
      for(let j=0;j<10;j++){
        const a=tau*j/10
        rod(X+1.652*c(a),summit+.461,Z+1.652*s(a),X+1.482*c(a),summit+1.36,Z+1.482*s(a),.051,ink,1,5,-1)
      }
      drum(X,summit+1.34,Z,1.741,.175,0xcee5e1,20,.762,-1)
      drum(X,summit+1.514,Z,1.326,.135,0x355f78,20,.44,-1)
      wheel(X,summit+.616,Z,1.651,.042,0xffefca,4)
      for(let j=0;j<14;j++){
        const a=tau*j/14
        rod(X+10.713*c(a),y+1.49,Z+10.713*s(a),X+8.976*c(a),y+13.84,Z+8.976*s(a),.094,0x9fb6ba,1,6,-1)
      }
      // Sea-water galleries crossed by a pair of ivory wave arches.
      for(let j=0;j<2;j++){
        let prior
        for(let v=0;v<=18;v++){
          const u=v/18,track=-11.68+j*4.582,bx=d*27.181*u
          const p=pt(bx,y+17.37+6.789*s(u*pi)-6.58*u*u,track)
          if(prior)joint(prior,p,j===0?.592:.201,j===0?white:cyan,1,8,j===0?0:4)
          if(v%3===2)joint(pt(bx,y+10,track),p,.118,alloy)
          prior=p
        }
      }
    }
    drum(0,y,0,10.23,1.21,white,32)
    drum(0,y+1.13,0,9.75,10.49,water,32,.92,2)
    entries(0,y,10.24,6.72,tone)
    drum(0,y+11.6,0,10.57,1.17,white,32)
    drum(0,y+12.75,0,10.17,.79,0x259ba4,32,.93,-1)
    drum(0,y+13.518,0,9.46,.061,0x478f97,32,1,-8)
    wheel(0,y+13.24,0,9.81,.061,cyan,4)
    sculpture(y)
  }
  function court(){
    const y=6.55,roof=0x366871,cedar=0xb35539
    for(let dir of [-1,0,1]){
      const x=dir*21.22,z=dir===0?-8.3:.359
      const count=dir===0?3:2
      for(let n=0;n<count;n++){
        const a=1-.105*n,w=(dir===0?20:16)*a,d=(dir===0?16.8:22)*a,base=y+n*5.58
        box(x,base,z,w,4.71,d,0xffe8ca)
        for(let side of [-1,1]){
          box(x,base+1.03,z+side*d*.5,w-.81,2.48,.083,0xb6cee3,1)
          box(x+side*.5*w,base+1.03,z,.085,2.46,d-.96,0xffdab2,1)
          for(let j=0;j<=5;j++){
            box(x+w*(j/5-.5),base,z+side*d*.5,.267,4.67,.42,cedar)
            box(x+side*w*.5,base,z+d*(j/5-.5),.42,4.67,.266,cedar)
          }
          if(dir===0&&n===0&&side===1){
            // Return the balustrade at each jamb, leaving the centre open
            // at the actual glass plane, not just at the head of the bridge.
            const edge=(w+1.85)*.5,halfOpening=3.31
            for(const sign of [-1,1]){
              const mid=(edge+halfOpening)*.5*sign
              box(mid,base+.46,z+d*.5+.7,edge-halfOpening,.247,.24,cedar)
              box(mid,base+.911,z+d*.5+.7,edge-halfOpening,.091,.12,cedar)
              box(sign*halfOpening,base+.26,z+d*.5+.7,.159,.829,.195,cedar)
            }
          }else{
            box(x,base+.46,z+side*(d*.5+.7),w+1.85,.247,.24,cedar)
            box(x,base+.911,z+side*(d*.5+.7),w+1.85,.091,.12,cedar)
          }
        }
        box(x,base,z,w+2,.33,d+2,wood)
        box(x,base+4.51,z,w+2,.39,d+2,cedar)
        for(let k=0;k<4;k++)box(x,base+4.87+k*.23,z,w+3.11-k*1.87,.25,d+3.11-k*1.87,roof)
      }
    }
    const X=0,Y=y+5.58*3,Z=-8.3
    drum(X,Y,Z,6.62,1.31,cedar,8,.82)
    for(let j=0;j<4;j++)drum(X,Y+1.31+j*.77,Z,7.21-j*1.46,.78,roof,8,.77)
    mast(X,Y+4.35,Z,5.66)
    for(let d of [-1,1]){
      // Short bamboo flumes return water at the two ripple origins.
      const source=d*9.65,sill=d*10.743
      drum(sill,y+.314,4.42,.117,.806,0x88674b,8,.897,-6)
      rod(sill+d*.081,y+1.048,4.42,source,y+.953,4.42,.107,0x917646,.783,9,-6)
      for(const u of [.094,.836]){
        const X=source+d*u
        rod(X,y+.964+.081*u,4.42,X+d*.071,y+.969+.081*u,4.42,.116,0x5d6648,.997,8,-1)
      }
      rod(source,y+.941,4.42,source,y+.261,4.42,.031,0x8fc3bd,.717,6,-8)
      const x=d*7.09,z=7.83
      courtyardLight(x,z,.691,2.413,4.247,.389)
      box(x,y-.031,z,7.54,.261,10.01,0x8f8e87)
      box(x,y+.22,z,7.07,.048,9.54,0x63887a,-13)
      for(const k of [-1,1]){
        box(x+d*3.66*k,y+.172,z,.272,.189,10.021,0xad9f8c)
        box(x,y+.171,z+4.899*k,7.05,.191,.267,0xad9f8c)
      }
      // Cupped lily leaves have a radial cleft instead of generic shrub
      // sprites. Their positions retain the same three seeded draws.
      const lily=shape('pad-notch',()=>new T.CircleGeometry(1,9,.29,tau-.54))
      for(let j=0;j<6;j++){
        const u=d*(6+R()*3),v=4+7*R(),az=R()*tau
        for(let k=0;k<3;k++){
          const a=az+k*tau/3,U=u+.216*s(a),Z=v+.216*c(a)
          q.setFromEuler(new T.Euler(-pi*.5+.036,a,0,'YXZ'))
          add(lily,pt(U,y+.288+.006*k,Z),q,.17+k*.031,.151+k*.023,1,k===0?0x598954:0x759f64,-2)
        }
        if(j%2===0){
          const bud=shape('lotus',()=>new T.SphereGeometry(.5,6,4))
          add(bud,pt(u,y+.334,v),qa,.143,.109,.143,0xe48793,-9)
          for(let k=0;k<5;k++){
            const a=az+k*tau/5
            const petal=shape('lotus-petal',()=>new T.CircleGeometry(1,5))
            q.setFromEuler(new T.Euler(-pi*.623,a,0,'YXZ'))
            add(petal,pt(u+.081*s(a),y+.347,v+.081*c(a)),q,.063,.127,1,0xeeb7ba,-9)
          }
        }
      }
      grove(d*11.24,y-.028,3.596,7.8,2)
      for(let k=0;k<2;k++)grove(d*(19.33+7.3*k),y,15.26,6.62,2)
      for(let j=0;j<3;j++)drum(d*2.61,y+.33,4.61+3.08*j,.115,1.07,cedar,6)
      rod(d*2.61,y+1.31,4.61,d*2.61,y+1.31,10.87,.147,cedar)
    }
    box(0,y+.034,7.82,5.032,.346,10.61,wood,-14)
    for(let j=0;j<2;j++){
      box(0,y,13.329+j*.396,5.039,.126*(2-j),.419,0xa7653c,-6)
      box(0,y+.127*(2-j),13.478+j*.396,4.967,.013,.047,0xb7986e,-5)
    }
    for(const d of [-1,1]){
      rod(d*2.61,y+.839,4.61,d*2.61,y+.839,10.875,.063,0x9a5c34)
      for(const z of [4.61,7.69,10.77]){
        drum(d*2.61,y+1.373,z,.149,.078,0x937555,8,1.04,-5)
        box(d*2.54,y+.128,z,.379,.229,.327,cedar,-6)
      }
    }
    schoolShade(0,8.321,2.603,5.376,1.061,.68)
    entries(0,y,2,5.94,cedar)
  }

  function dynamicPiece(label,x,y,z,fn,rate,bob=0){
    const origin=pt(x,y,z),angle=yaw
    const previousClass=classroom
    classroom=-1
    const part=assemble(label,()=>{site();fn()})
    classroom=previousClass
    part.position.copy(origin);part.rotation.y=angle
    root.add(part);rotors.push({part,y,angle,rate,bob})
  }
  function photon(){
    const base=6.539,tone=facade[3],rim=0xe99546,cell=0x205984
    for(let d of [-1,1]){
      const x=d*19.71
      corridor(x,base,-7.8,15.45,22,17.44,tone,2,white,5)
      corridor(x,base,6.32,16.54,11,11.93,tone,1,pearl)
      entries(x,base,13.67,6.07,tone)
      for(let j=0;j<4;j++){
        box(x,base+21.97,-14+j*3.91,14.71,.476,2.94,ink)
        pitchedBox(x,base+22.47,-14+j*3.91,14.66,.18,3.12,-.247,cell,-15)
        for(let k=0;k<6;k++)pitchedBox(x+(k-2.5)*2.44,base+22.59,-14+j*3.91,.105,.13,3.19,-.247,pearl)
      }
      for(let k=0;k<3;k++){
        const z=-15.37+k*5.92
        box(x+d*8.33,base,z,1.46,25.57,.91,pearl)
        box(x+d*9.14,base+3,z,.23,22.03,.47,0xffbb54,4)
      }
      for(let i=0;i<5;i++)box(x,base+4.1*i+2.41,1.21,16.4,.29,.47,rim)
      mast(x+d*7.41,base+22.45,0,8.43)
      for(let k=0;k<3;k++){
        const u=x+(k-1)*4.35
        drum(u,base+11.035,6.24,1.656,.216,0x869291,16,.931,-1)
        drum(u,base+11.231,6.24,1.527,1.425,0x40525a,16,1,-20)
        drum(u,base+12.615,6.24,1.635,.154,0x8d918e,16,1.015,-1)
        const grate=shape('cooling-grid',()=>new T.CircleGeometry(1,16))
        q.setFromEuler(new T.Euler(-pi*.5,yaw,0,'YXZ'))
        add(grate,pt(u,base+12.791,6.24),q,1.474,1.474,1,0x4d7682,-21)
        drum(u,base+12.786,6.24,.281,.109,0xa68559,10,.793,-5)
      }
    }
    box(0,base+10.43,-8,25,4,4.17,white,1)
    box(0,base+14.43,-8,25,.69,5.02,pearl)
    for(let sign of [-1,1])box(0,base+14.12,-8+2.18*sign,24,.277,.28,0xffcb7e,4)
    for(let k=0;k<3;k++)drum(0,base+k*.58,3,9.23-k*1.62,.58,k===1?rim:pearl,6)
    for(let side of [-1,1]){
      rod(side*7.43,base,3,side*10.65,base+14,3,1.38,white,.85)
      rod(side*10.65,base+14,3,side*5.44,base+24,3,.98,rim,.13,7)
      rod(side*9.55,base+9.6,3.23,side*7.47,base+19,3.23,.157,0xffe3a0,.6,7,4)
    }
    dynamicPiece('光子晶格',0,base+13.71,3,()=>{
      const crystal=new T.OctahedronGeometry(1,0)
      add(crystal,pt(0,0,0),qa,3.03,5.48,3.03,0x51acd8)
      for(let i=0;i<4;i++){
        const a=i*pi*.5
        for(let d of [-1,1])rod(4.75*c(a),0,4.75*s(a),0,d*7.06,0,.086,0xffef9c,1,5,4)
      }
      wheel(0,0,0,6.06,.11,cyan,4,pi*.24,0,0,tau,48)
      wheel(0,0,0,6.55,.22,brass,0,-pi*.29,0,0,tau,48)
    },.337,.63)
  }
  function botanic(){
    const y=6.543,clr=0x319d7d
    for(let j=-1;j<=1;j++){
      const x=j*22.3,z=j===0?-1.43:-7.94,r=j===0?12.88:8.79,h=j===0?23.46:15.75
      drum(x,y,z,r+1.05,1.37,pearl,24)
      drum(x,y+1.37,z,r+.8,.83,0x467669,24,1,-20)
      drum(x,y+2.18,z,r,3.94,0xa0f9df,24,1,2)
      const geo=shape('eco-cap',()=>new T.SphereGeometry(1,24,10,0,tau,0,pi*.5))
      add(geo,pt(x,y+5.94,z),qa,r,h,r,0x52b9ae,0,4,2,.5)
      for(let k=0;k<12;k++){
        const a=k*pi/6
        let prev
        for(let v=0;v<=10;v++){
          const u=v*pi/20,point=pt(x+r*c(a)*c(u),y+5.98+h*s(u),z+r*s(a)*c(u))
          if(prev)joint(prev,point,.175,k%3?white:cork,1,6,k%3?0:4)
          prev=point
        }
      }
      for(let k=0;k<4;k++){
        let a=k*pi/10
        wheel(x,y+6+h*s(a),z,r*c(a),.127,0xe1ffe9)
      }
      drum(x,y+5.73+h,z,r*.194,.912,0x528586,16,.971,-20)
      drum(x,y+6.62+h,z,r*.212,.156,0xaebdaf,16,.992,-1)
      drum(x,y+6.776+h,z,r*.173,.296,0x345659,16,.776,-8)
      drum(x,y+7.069+h,z,r*.147,.167,0x939583,16,.713,-1)
      if(j!==0){
        for(let v=0;v<3;v++){
          let d=5.68+v*3.4
          box(x,y,d,12,.28,3.19,pearl)

          box(x,y+.242,d,11.694,.422,2.849,0x6d583d,-7)
          for(let sign of [-1,1]){
            box(x,y+.231,d+sign*1.494,11.994,.462,.184,0xa09078,-11)
            box(x+sign*5.913,y+.231,d,.169,.462,2.838,0x988c73,-11)
          }
          for(let n=0;n<9;n++){
            const u=x+(n-4)*1.226,angle=7.89*u+j*68.3,v=d+.908*s(angle)
            herb(u,y+.803,v,1.263,.736,1.265,0x9ab583,angle,n%2?8:11)
            herb(u+.456,y+.901,d-.733*c(angle),1.346,.979,1.145,0xb1c176,angle+.86,6)
          }
          for(let n=0;n<8;n++){
            puff(x+range(-5.2,5.2),y+.974,d+range(-.96,.96),1.54,.947,1.31,pick([0x87be4e,0x68af75,0x8dcd63]))
            puff(x+range(-5.2,5.2),y+1.283,d+range(-.96,.96),1.109,.631,.978,pick([0xff8b99,0xffcc81,0xfff9c4]))
          }
        }
      }
    }
    entries(0,y,12.68,6.48,clr)
  }
  function library(){
    const y=6.53,lavender=0x645692
    for(let j=-1;j<=1;j++){
      const x=j*20.31,z=j===0?3.13:-6.32,w=j===0?13.08:9.64
      const tiers=j===0?5:j<0?3:4
      for(let k=0;k<tiers;k++){
        const t=k/tiers,r=w*(1-.21*t),u=y+4.65*k
        drum(x,u,z,r*.938,4.34,white,20,1,1)
        drum(x,u+4.16,z,r+.14,.53,pearl,20)
        fascia(x,u+4.04,z,r*.938,.489,20,19,k%2?0x6d6072:0x75675e)
        for(let i=0;i<10;i++){
          const a=tau*i/10+t*.12
          rod(x+.957*r*s(a),u,z+.957*r*c(a),x+.961*r*s(a+.09),u+4.31,z+.961*r*c(a+.09),.168,wood)
        }
      }
      const top=y+4.65*tiers
      drum(x,top,z,w*.71,.46,lavender,20)
      drum(x,top+.46,z,w*.66,.63,0x6e9279,20)
      sphere(x,top+1,z,w*.92,5.24,w*.92,0x4392b7)
      for(let j=0;j<7;j++){
        const a=j*tau/7
        garden(x+w*.532*s(a),top+.81,z+w*.532*c(a),w*.16)
      }
    }
    for(let j of [-1,1]){
      corridor(j*9.11,y,-13,12.33,7.72,7.31,lavender,2,pearl,2)
      for(let v=0;v<3;v++){
        const x=j*(17.98+4.3*v)
        planter(x,y-.06,10.94,3.71,3.38,-1)
      }
      const wing=j*21.47
      courtyardLight(wing,14.84,4.698,.017,4.259,.84)
      box(wing,y-.046,15.459,13.313,.06,4.721,path,-3)
      for(let k=0;k<4;k++){
        const X=j*(16.5+3.3*k)
        for(const z of [5,15]){
          rod(X,y-.052,z,X,y+4.694,z,.097,0x615651,1,7,-1)
          box(X,y-.041,z,.324,.176,.337,0x948a7f)
          box(X,y+4.392,z,.234,.219,.237,0xa58352,-5)
          rod(X,y+3.804,z,X,y+4.596,z+(z===5?.792:-.792),.064,0x72605d,1,5,-1)
        }
        box(X,y+4.525,10,.168,.123,10.368,0x534944,-1)
      }
      for(const x of [j*18.132,j*24.783])
        bench(x,y+.014,14.822,2.403,1)
      for(let k of [-1,1]){
        box(wing,y+4.583,10+4.961*k,11.679,.234,.208,0x766060,-1)
        box(wing,y+4.564,10+4.902*k,10.651,.042,.052,0xffdb94,4)
      }
      for(let k=0;k<16;k++){
        const z=4.88+k*.677
        pitchedBox(wing,y+4.799,z,11.871,.084,.508,-.412,k%3?0xae916c:0xa38a6c,-6)
      }
      // Wisteria trails hang clear of the reading benches.
      for(let k=0;k<24;k++){
        const x=j*(15.892+k*.487),z=15.056+.218*s(k)
        const h=.514+.517*(1+c(k*1.682+j))+.202*s(k*.62)
        herb(x,11.256-h*.27,z,1.269,h,1.327,0x819958,k*2.572,8)
        if(k%3===1)herb(x,11.197-.463*h,z+.137,.733,h*.42,.674,0xb9a0dc,k,15)
      }
    }
    entries(0,y,16.67,5.76,lavender)
  }
  // Three pieces of kinetic art share a plinth language and a restricted
  // footprint on the campus, but have different silhouettes and rhythms.
  const sentinels=['循星天仪','潮汐明镜','青羽之庭']
  const aureate=0xe4aa50,ivory=0xfff8d9,jade=0x146e69,lapis=0x2e457f
  const tideClock={value:0},glyphs=[]
  function artMaterial(material){
    batches.push({p:[],n:[],uv:[],col:[],idx:[],material})
    return batches.length-1
  }
  // Sweep elliptical sections along a cubic curve in a vertical plane.
  // Every section has its own widths, so ribbons can widen into feathers.
  function petal(points,tint,mat=0,steps=16,edges=6,spin=0){
    const g=new T.BufferGeometry(),p=[],idx=[],uv=[],n=[],along=[]
    const at=i=>points[Math.min(points.length-1,Math.max(0,i))]
    for(let j=0;j<=steps;j++){
      const t=j*(points.length-1)/steps,k=Math.floor(t),f=t-k
      const P=at(k-1),A=at(k),B=at(k+1),Q=at(k+2)
      along.push(A.map((a,l)=>{
        const p=P[l],b=B[l],d=Q[l]
        return a+.5*f*(b-p+f*(2*p-5*a+4*b-d+f*(3*a-3*b+d-p)))
      }))
    }
    for(let i=0;i<=steps;i++){
      const [x,y,z,r,d]=along[i]
      const a=along[Math.max(0,i-1)],b=along[Math.min(steps,i+1)]
      const v=new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      const across=new V(v.y,-v.x,0).normalize(),face=v.clone().cross(across)
      for(let j=0;j<edges;j++){
        const t=j*tau/edges,rx=Math.max(r,.015),rz=Math.max(d,.015)
        const W=rx*c(t),D=rz*s(t)
        p.push(x+across.x*W+face.x*D,y+across.y*W+face.y*D,z+face.z*D)
        const N=across.clone().multiplyScalar(c(t)/rx).addScaledVector(face,s(t)/rz).normalize()
        n.push(...N.toArray());uv.push((c(t)+1)*.5,i/steps)
        if(i<steps){
          const lo=i*edges+j,hi=i*edges+(j+1)%edges
          idx.push(lo,hi,lo+edges,hi,hi+edges,lo+edges)
        }
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx)
    q.setFromAxisAngle(up,yaw+spin)
    add(g,pt(0,0,0),q,1,1,1,tint,mat,1,1,.96)
  }
  function filament(points,paint,mat=4,width=.14,spin=0,n=16){
    petal(points.map(([x,y,z])=>[x,y,z,width,width]),paint,mat,n,4,spin)
  }
  function fillet(x,y,z,r,w,tint,mat=0,tilt=0,spin=0,phi=0,steps=48){
    const g=shape('torc'+[r,w,steps],()=>new T.TorusGeometry(r,w,4,steps))
    q.setFromEuler(new T.Euler(tilt,spin+yaw,phi,'YXZ'))
    add(g,pt(x,y,z),q,1,1,1,tint,mat,1,1,.96)
  }
  // Feather barbs and the fine lines in the blue enamel are part of
  // the swept surfaces, including the reverse sides seen from the park.
  function nacre(kind){
    const surface=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    surface.customProgramCacheKey=()=> 'enamel-'+kind
    surface.onBeforeCompile=shader=>{
      shader.uniforms.artTime=tideClock;shader.uniforms.artNight=midnight
      shader.vertexShader='varying vec2 foil;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfoil=uv;')
      shader.fragmentShader='uniform float artTime,artNight;varying vec2 foil;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        float x=abs(foil.x*2.-1.),y=foil.y;
        float line=1.-smoothstep(.012,.051,x);
        float edge=smoothstep(.84,.94,x);
        float beat=.5+.5*cos(y*13.-artTime*1.7);
        float glint=pow(beat,7.);
        #if ${kind} == 0
          float barbs=.5+.5*cos(94.*y-6.1*x+2.*sin(4.*y+2.*x));
          float whiteGold=clamp(.93*line+.93*edge,0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb*(.94+.06*barbs),vec3(.97,.62,.22),whiteGold);
          totalEmissiveRadiance+=vec3(.14,.66,.51)*((.15+.38*glint)*(.38+artNight)*(.6+.5*barbs));
          totalEmissiveRadiance+=vec3(.86,.64,.25)*whiteGold*(.12+.34*artNight);
        #elif ${kind} == 1
          float stroke=1.-smoothstep(.036,.09,abs(x-.383-.106*sin(7.*y)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.04,.83,.93),stroke);
          totalEmissiveRadiance+=vec3(.04,.7,.91)*(.13+.39*edge+.31*line+.51*stroke)*(.43+glint+artNight);
        #else
          totalEmissiveRadiance+=diffuseColor.rgb*(.069+.49*artNight);
        #endif
      `)
    }
    return artMaterial(surface)
  }
  const featherMat=nacre(0),oceanMat=nacre(1),opalMat=nacre(2)
  // Gold leaf and enamel are painted directly on the astronomical dials.
  // Each dial is a separate rotating disc inside a physical metal bezel.
  function etchedDial(id){
    const page=document.createElement('canvas')
    page.width=page.height=768
    const g=page.getContext('2d')
    g.translate(384,384)
    const metal=['#ffdf89','#c8fcff','#ffefb2'][id]
    const light=['#bcefff','#85ffff','#66fff0'][id]
    function arc(r,w,col,a=0,b=tau){
      g.lineWidth=w;g.strokeStyle=col
      g.beginPath();g.arc(0,0,r,a,b);g.stroke()
    }
    arc(366,24,id===0?'#2c335ebd':'#17566987')
    arc(379,4,metal);arc(353,3,metal);arc(346,1.75,light)
    const count=[144,72,48][id]
    for(let k=0;k<count;k++){
      g.rotate(tau/count)
      g.fillStyle=k%6?metal:'#fffcdc'
      g.fillRect(-1.8,-376,3.6,k%6?12:19)
      if(id!==0||k%2===0){
        const y=id===2?-321:-337
        g.strokeStyle=light;g.lineWidth=2.3;g.beginPath()
        g.moveTo(-12,-345);g.quadraticCurveTo(0,y,12,-345);g.stroke()
      }
    }
    for(let k=0;k<12;k++){
      g.rotate(pi/6)
      g.lineWidth=2;g.strokeStyle=metal;g.beginPath();g.arc(0,-318,12,0,tau);g.stroke()
      g.fillStyle=light;g.beginPath();g.arc(0,-318,k%3?3.7:7.5,0,tau);g.fill()
      arc(315,1.6,metal,.073,.424)
      if(id===2){
        g.beginPath();g.moveTo(0,-309)
        g.bezierCurveTo(-47,-264,-14,-227,0,-200)
        g.bezierCurveTo(14,-227,47,-264,0,-309)
        g.strokeStyle=light;g.stroke()
      }
    }
    const map=new T.CanvasTexture(page)
    map.colorSpace=T.SRGBColorSpace;map.center.set(.5,.5)
    glyphs.push([map,[.092,-.071,.154][id]])
    return artMaterial(new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false}))
  }
  function halo(y,z,w,h,mat,tilt=0){
    const disc=shape('armillary',()=>new T.CircleGeometry(1,64))
    q.setFromEuler(new T.Euler(tilt,yaw,0,'YXZ'))
    add(disc,pt(0,y,z),q,w,h,1,white,mat)
  }
  // Surface motion stays attached to the sapphire globe, tide lens and seed.
  const orbMaterials=[0,1,2].map(id=>artMaterial(new T.ShaderMaterial({
    uniforms:{now:tideClock,eve:midnight},defines:{ART:id},
    vertexShader:`
      varying vec2 st;
      varying vec3 N,V;
      void main(){
        st=uv;
        vec4 eye=modelViewMatrix*vec4(position,1.);
        N=normalMatrix*normal;
        V=-eye.xyz;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform float now,eve;
      varying vec2 st;
      varying vec3 N,V;
      float ridge(float p){return 1.-smoothstep(.0,.042,abs(p));}
      void main(){
        float t=now,edge=1.-max(dot(normalize(N),normalize(V)),0.);
        vec2 p=st*2.-1.;
        float r=length(p),a=atan(p.y,p.x);
        vec3 tint;
        #if ART==0
          vec2 globe=st*vec2(6.283185,3.141592);
          float h=globe.y-1.62+.31*sin(globe.x*2.+t*.22)+.17*sin(globe.x*3.+globe.y*4.);
          float haze=exp(-abs(h)*3.34);
          tint=mix(vec3(.02,.027,.19),vec3(.13,.25,.68),.5+.5*cos(globe.x));
          tint+=vec3(.18,.32,.76)*haze+vec3(.21,.03,.25)*sin(globe.y)*sin(globe.y);
          float v=sin(7.*globe.y),u=sin(7.*globe.x);
          tint+=vec3(.23,.41,.57)*max(ridge(u),ridge(v));
          vec2 cell=st*vec2(68.,32.);
          float k=fract(sin(dot(floor(cell),vec2(143.32,37.24)))*1722.79);
          tint+=vec3(1.,.87,.45)*step(.69,k)*(1.-smoothstep(.025,.19,length(fract(cell)-.5)))*(.86+.31*sin(t*1.7+12.*k));
          tint+=vec3(.19,.63,.88)*pow(edge,1.2);
        #elif ART==1
          vec2 h=p+vec2(.015,.009)*sin(3.*p.yx+vec2(.22,-.31)*t);
          float drift=.031*sin(a*5.+t*.91+r*7.)+.018*cos(a*9.-t*.93);
          float d=r+drift*smoothstep(.1,.6,r);
          float tide=.062*sin(h.x*4.+t*.42)+.021*sin(h.x*7.-t*.74);
          float Y=h.y-tide+.072;
          float wave=cos(38.*d-1.98*t+sin(4.*a+1.8*d-t*.59));
          float foam=pow(.5+.5*cos(5.*a+11.*d+t*.73),14.);
          float sunDisk=length((h-vec2(.18,.24))*vec2(1.,1.39));
          vec3 sky=mix(vec3(.038,.29,.53),vec3(.025,.051,.24),smoothstep(.0,.71,Y));
          sky+=vec3(.36,.69,.77)*exp(-abs(sunDisk)*4.);
          sky+=vec3(.89,.72,.38)*(1.-smoothstep(.119,.128,sunDisk));
          vec2 star=h*vec2(16.,22.);
          float seed=fract(sin(dot(floor(star),vec2(61.22,19.3)))*771.93);
          sky+=vec3(.68,.91,1.)*step(.76,seed)*(1.-smoothstep(.015,.085,length(fract(star)-.5)));
          vec3 sea=mix(vec3(.011,.062,.277),vec3(.008,.66,.63),smoothstep(.07,.94,-Y));
          float rippled=pow(.5+.5*cos(118.*Y+2.78*sin(11.*h.x+1.5*t+Y*22.)-2.*t),8.);
          float glints=exp(-abs(h.x-.18-.055*sin(Y*27.+t))*8.);
          sea+=vec3(.85,.74,.38)*glints*(rippled+.08);
          sea+=vec3(.11,.37,.56)*pow(.5+.5*cos(h.x*12.+Y*24.+1.2*t),4.)*rippled;
          tint=mix(sea,sky,smoothstep(-.016,.012,Y));
          tint+=vec3(.24,.62,.69)*exp(-abs(Y)*66.);
          tint+=vec3(.24,.65,.74)*(pow(.5+.5*wave,5.)*.37+.7*foam)*smoothstep(.37,.93,r);
          tint+=vec3(.21,.59,.67)*(pow(edge,1.9)+smoothstep(.83,1.,d)*.29);
          tint+=vec3(.23,.36,.48)*ridge(d-.867);
        #else
          float swirl=31.416*st.x+3.17*sin(st.y*4.5+t*.57);
          float paths=pow(.5+.5*sin(swirl),16.);
          float dew=pow(.5+.5*sin(swirl*1.8-st.y*17.+t*.91),3.);
          float gold=pow(.5+.5*cos(st.y*11.-t*1.49),5.);
          tint=mix(vec3(.016,.16,.17),vec3(.025,.61,.38),dew);
          tint+=vec3(.48,.59,.14)*paths*(.55+.52*gold);
          tint+=vec3(.35,.65,.54)*pow(edge,1.33);
          tint+=vec3(.23,.34,.09)*gold;
        #endif
        gl_FragColor=vec4(tint*(.91+.15*eve),1.);
        #include <colorspace_fragment>
      }`
  })))
  function gem(y,w,h,d,id){
    const g=new T.SphereGeometry(.5,28,17)
    if(id===1){
      const p=g.attributes.position,u=g.attributes.uv
      for(let j=0;j<p.count;j++){
        const x=p.getX(j),z=p.getZ(j),y=p.getY(j)
        u.setXY(j,x+.5,y+.5)
        p.setXYZ(j,x*(1-.78*y),y,z*(1-.78*y))
      }
      g.computeVertexNormals()
    }
    add(g,pt(0,y,0),qa,w,h,d,white,orbMaterials[id])
  }
  function pedestal(id){
    const light=[0x87edff,0x63ffe1,0xffd67b][id]
    footprint(0,0,22,21,.69)
    // Consecutive steps cover one another's undersides. Keep the visible
    // treads and skirts, including the underside of the brass overhang.
    function stair(y,r,h,col,top=1,mat=0,upper=true){
      const skirt=shape('pedestal'+top,()=>new T.CylinderGeometry(top,1,1,28,1,true))
      add(skirt,pt(0,y+h/2,0),qa,r,h,r,col,mat,Math.ceil(r*.8),Math.ceil(h/3.6),.76)
      if(!upper)return
      const cap=shape('tread',()=>new T.CircleGeometry(1,28))
      q.setFromEuler(new T.Euler(-pi/2,yaw,0,'YXZ'))
      add(cap,pt(0,y+h,0),q,r*top,r*top,1,col,mat,1,1,1)
    }
    stair(6.12,16.28,.67,ink)
    stair(6.79,16.1,.61,ivory,.97)
    stair(7.4,15.51,.25,light,1,4)
    stair(7.65,15.27,.72,pearl,.94)
    stair(8.37,12.36,6.72,white,.824,2,false)
    drum(0,15.09,0,11.12,.67,aureate,28)
    drum(0,15.76,0,11.44,1.42,ivory,28,.85)
    for(let k=0;k<8;k++){
      const a=(k+.5)*pi/4
      rod(12.36*c(a),8.37,12.36*s(a),10.19*c(a),15.07,10.19*s(a),.45,pearl,.68)
    }
    for(let side of [-1,1]){
      box(0,11.67,side*11.51,9.33,2.14,.45,ink)
      placard(0,12.71,side*11.76,9.11,1.64,52+id,side>0?0:pi)
    }
  }
  function planetarium(){
    const y=69,dialMat=etchedDial(0)
    for(let j=0;j<3;j++){
      const spin=j*tau/3,stem=[[7.38,16.57,0,2.27,2.32],[5.4,26.4,3.5,1.85,1.92],
        [1.13,36.7,4.21,1.51,1.62],[1.62,46,2.23,1.18,1.54],[6.43,51.83,.06,.286,.42]]
      petal(stem,ivory,0,19,8,spin)
      petal(stem.map(([x,y,z,r])=>[x+r*.877,y,z,.31,.43]),aureate,0,17,5,spin)
      filament(stem.map(([x,y,z,r,d])=>[x,y,z+d]),0x91f2ff,4,.18,spin)
    }
    loft([[16.67,0,0,3.38,3.38],[27,0,0,2.09,2.09],[44,0,0,.51,.51],[51.14,0,0,.14,.14]],lapis,0,13)
    for(let d of [-1,1]){
      const arm=[[3.5,39,0,.05,.12],[8.51,48.2,0,1.54,1.5],[13.29,55.3,0,1.36,1.76],
        [15.44,62.82,0,.97,1.13],[15.79,68.1,0,.15,.22]]
      petal(arm.map(([x,...a])=>[x*d,...a]),lapis,0,18,7)
      filament(arm.map(([x,y,z,w,h])=>[x*d,y,z+h]),aureate,0,.27,0,18)
    }
    fillet(0,y,0,15.99,.43,aureate,opalMat,0,0,0,64)
    halo(y,0,15.62,15.62,dialMat)
    for(let d of [-1,1]){
      sphere(d*15.99,y,0,1.77,2.38,2.02,0xb3f7ff,4,9)
      sphere(0,y+d*15.97,0,2.17,2.81,2.17,lapis,0,10)
    }
    rod(0,y+16.5,0,0,y+20.15,0,.175,aureate)
    sphere(0,y+20.15,0,2.23,2.23,2.23,sun,4,11)
    dynamicPiece('循星天仪 · 苍穹',0,y,0,()=>{
      gem(0,11.81,11.81,11.81,0)
      fillet(0,0,0,6.07,.112,0x88ebff,4,1.31,0,0,39)
    },-.114)
    for(let j=0;j<2;j++){
      const r=j?11.475:8.04,d=j?-1:1
      dynamicPiece('循星天仪 · 游星 '+j,0,y,0,()=>{
        fillet(0,0,0,r,j?.27:.18,j?ivory:aureate,opalMat,d*(j?.91:1.41),0,0,53)
        sphere(d*r,0,0,2.31,2.31,2.31,j?sun:cyan,4,12)
        sphere(-d*r,0,0,.98,.98,.98,white,4,8)
        if(j)fillet(d*r,0,0,1.78,.147,0xffbb59,4,1.76,0,0,19)
      },d*(j?.32:.53))
    }
  }
  function tidemirror(){
    const y=68,water=0x6de8fc,dialMat=etchedDial(1)
    // A pair of enamel waves rises from a polished base. Their stems turn
    // in opposite directions before curling around a deep blue water lens.
    for(let d of [-1,1]){
      const spray=[[7.63,16.58,-1.97,1.78,2.16],[5.39,26.2,-3.4,2.2,2.61],[-2.53,35,-3.41,2.43,2.98],
        [-7.33,42.2,-2.12,1.85,2.32],[-6.41,47,-1.95,.94,1.43],[-1.99,50.95,-.6,.087,.164]]
      const spin=d<0?pi:0
      petal(spray,pearl,0,24,8,spin)
      petal(spray.map(([x,y,z,w,h])=>[x,y,z-h*.89,.68,.33]),0x1587a3,0,22,5,spin)
      filament(spray.map(([x,y,z,w,h])=>[x,y,z-h*1.045]),water,4,.134,spin,21)
      const wave=[[0,51.51,0,.53,1.12],[8.81,54,0,.963,1.91],[12.71,63.2,0,.87,1.87],
        [10.56,73.34,0,.56,1.49],[4.56,81.73,0,.43,1.14],[.037,89.89,0,.076,.09]]
      petal(wave,ivory,opalMat,24,8,spin)
      filament(wave.map(([x,y,z,w,h])=>[x,y,z+h]),aureate,0,.225,spin,24)
      filament(wave.map(([x,y,z,w,h])=>[x,y,z-h]),water,4,.237,spin,24)
      const fin=[[5.37,26.23,-3.39,.06,.15],[9.9,38,-2.88,1.45,2.06],
        [13.83,51,-1.71,2.04,2.51],[15.52,61.6,-.78,.92,1.57],[14.16,71.7,-.02,.046,.061]]
      petal(fin,0x235496,oceanMat,28,10,spin)
    }
    sphere(0,50.89,0,6.59,2.47,4.4,aureate,opalMat,12)
    dynamicPiece('潮汐明镜 · 潮眼',0,y,0,()=>{
      gem(0,20.24,28.4,6.82,1)
    },0,.233)
    halo(66.2,-3.89,15.91,16.92,dialMat)
    dynamicPiece('潮汐明镜 · 潮环',0,38.6,0,()=>{
      fillet(0,0,0,15.21,.158,water,4,1.394,0,0,48)
      for(let i=0;i<8;i++){
        const a=i*pi/4,x=15.21*c(a),z=15.21*s(a)*s(1.394),w=i%4===0?1.97:.902
        sphere(x,15.21*s(a)*c(1.394),z,w,w,w,i%2?white:0x87f3ff,4,8)
      }
    },.207,.46)
    dynamicPiece('潮汐明镜 · 露珠',0,25,0,()=>{
      for(let i=0;i<7;i++){
        const a=i*tau/7,w=1.61+.86*c(i*3.2)
        sphere(c(a)*11.21,3.21*s(a),s(a)*11.21,w,w*1.25,w,water,4,8)
      }
    },-.217,.63)
  }
  function plumage(){
    const y=65,sap=0x4dffcd,dialMat=etchedDial(2)
    loft([[16.61,0,0,7.5,7.5],[25,0,0,3.11,3.11],[36,0,0,1.36,1.36],[45.4,0,0,3.64,3.64],[48.3,0,0,4.14,4.14],[52,0,0,1.09,1.09]],jade,0,16)
    for(let d of [-1,1]){
      const spin=d<0?pi:0
      const stem=[[7.52,16.61,-.11,1.91,2.34],[5.27,25.92,-2.17,1.79,2.01],[3.44,37.7,-2.11,1.55,1.64],
        [6.24,45.29,-2.81,1.19,1.53],[10,51.76,-2.86,.44,1.03],[13.04,61.24,-2.31,.12,.13]]
      petal(stem,ivory,opalMat,23,8,spin)
      filament(stem.map(([x,y,z,w,h])=>[x,y,z+h]),aureate,0,.43,spin,22)
      filament(stem.map(([x,y,z,w,h])=>[x,y,z-h]),sap,4,.269,spin,22)
      for(let j=0;j<3;j++){
        const h=19.53+j*4.19
        petal([[3,h,1.1,.078,.09],[6.68,h+2.58,2.11,1.09,.91],
          [10.67,h+7.22,2.55,1.16,.91],[13.17,h+14.61,1.31,.057,.043]],j===1?jade:aureate,0,13,5,spin)
      }
      dynamicPiece('青羽之庭 · 凤羽 '+d,0,49,0,()=>{
        for(let j=0;j<7;j++){
          const x=[16.28,16.11,15.74,14.68,13.26,11.95,5.65][j],h=11.9+j*4.93,z=-2.92+j*.9
          const root=1.27+j*.34,wing=[
            [root,-3,z*.29,.181,.267],
            [j===6?8.14:root*.42+x*.58,h*.34,z*.64,.91,.359],
            [j===6?9.18:root*.14+x*.86,h*.66,z,.941,.41],
            [j===6?7.63:x*.982,h*.892,z,.466,.237],
            [x,h,z,.026,.039]]
          petal(wing,j%3===1?0x5cbcac:ivory,featherMat,18,8,spin)
        }
      },0,.093)
      rotors.at(-1).sway=d*.092
    }
    halo(y,5.64,9.12,9.12,dialMat)
    dynamicPiece('青羽之庭 · 灵芽',0,y,0,()=>{
      gem(0,8.31,14.31,8.31,2)
      for(let j=0;j<3;j++){
        const a=j*tau/3
        petal([[0,-9,0,.08,.09],[4.91,-5.34,1.37,.67,.5],[5.08,1.13,1.57,.634,.47],
          [2.73,6.93,.46,.21,.32],[0,10,0,.04,.04]],aureate,opalMat,15,5,a)
      }
    },.37,.46)
    drum(0,49.21,0,3.48,.488,aureate,24,.91,opalMat)
    drum(0,49.69,0,3.17,.26,sap,24,.92,4)
    sphere(0,78,0,1.68,1.96,1.68,sun,4,11)
  }
  function aegis(id){
    pedestal(id)
    ;[planetarium,tidemirror,plumage][id]()
  }
  function annex(i,tint){
    const y=ground+.009
    footprint(0,0,18,18)
    if(i%3===0){
      // A courtyard amphitheatre with a sunken reflecting pool.
      drum(0,y,0,16.12,.28,pearl,32)
      drum(0,y+.28,0,15.89,.18,0x66abc4,32)
      for(let k=0;k<4;k++)band(10.1+k*1.33,y+.49,1.32,.51+k*.415,wood,0,25,pi*.58,pi*1.42)
      for(let j=0;j<8;j++){
        const a=(j+.5)*tau/8
        sphere(6*s(a),y+.58,6*c(a),1.16,1.08,1.16,tint,4,8)
      }
      drum(0,y+.46,0,4.5,.34,white)
      for(let i=0;i<3;i++)wheel(0,10+i*1.5,0,4.53,.16,i===1?cyan:pearl,i===1?4:0,.36+i*.76,i*1.2)
      drum(0,y+.8,0,.66,7,tint,8,.57,4)
    }else if(i%3===1){
      // Twin dome calibration observatory.
      drum(0,y,0,15.2,2.31,pearl,24)
      drum(0,y+2.31,0,14.72,16.84,white,24,.76,2)
      for(let j=0;j<3;j++)drum(0,y+5.16+5.38*j,0,14.38-j*.92,.67,white,24)
      drum(0,y+18.91,0,12.36,1.44,pearl,24)
      sphere(0,y+20.54,0,22.58,16.22,22.58,0x4b8da6,0,24)
      for(let j of [-1,1])wheel(0,y+20.1,j*1.77,10.97,.37,white,0,0,0,0,pi,32)
      wheel(0,y+20,0,11.45,.26,tint,4)
      entries(0,y,14.43,4.62,blue)
    }else{
      box(0,y,0,21,.17,23,pearl)
      box(0,y+.17,0,20.58,.08,22.67,0x568866)
      box(0,y+.25,0,17.2,.05,21.86,0x42a1ad)
      for(let x of [-7.36,-5.54,5.54,7.36])box(x,y+.3,0,.11,.023,19.22,white)
      for(let z of [-9.6,-4.5,4.5,9.6])box(0,y+.3,z,14.78,.023,.113,white)
      for(let k=0;k<14;k++)box(0,y+.37+k*.057,0,15.67,.025,.054,pearl)
      for(let d of [-1,1]){
        box(d*7.92,y+.2,0,.16,1.16,.16,white)
        box(d*9.86,y+.2,0,.14,3.95,22.71,0x436672)
        for(let j=0;j<=6;j++)box(d*9.86,y+.2,-11.24+j*3.74,.22,4.47,.21,pearl)
        for(let j=0;j<3;j++)box(d*9.86,y+.27+j*1.49,0,.23,.098,22.71,pearl)
      }
      for(let d of [-1,1])for(let z of [-3.78,3.78])grove(d*12.73,y,z,6.24,2)
    }
  }
  const designs=[academy,marine,court,photon,botanic,library]
  for(let i=0;i<6;i++){
    const a=stationAngle(i)
    classroom=i
    schoolBrief=batches.map(b=>({p:[],n:[],uv:[],col:[],idx:[],material:b.material}))
    parcel('campus-'+i,a,campusR,47.73,()=>{courtyard(i);designs[i]()})
    const part=new T.Group()
    part.name='学园街具 · '+i
    makeMeshes(schoolBrief,part,part.name)
    root.add(part)
    details.push({part,center:world(a,campusR,15),cutoff:194})
    classroom=-1;schoolBrief=null
    if(i%2===0)parcel('aegis',sideAngle(i,true),irisR,17.4,()=>aegis(i/2))
    else parcel('observatory',sideAngle(i,true),irisR,17.4,()=>annex((i+1)%3,accents[i]))
    parcel('annex',sideAngle(i,false),irisR,17.4,()=>annex(i,accents[i]))
  }


  // Exhibition walks join the six campuses to ground-level entries on the
  // inner boulevard. Station forecourts have coffee counters, cycle racks
  // and planted seats, set back from the stairs and transfer halls.

  // Continuous canvas with a rolled edge. The former painted roof slabs
  // now share one accurate profile and reveal the lacquered edge below.
  function stallShade(x,i){
    const shape2D=shape('booth-shade',()=>{
      const geo=new T.BufferGeometry(),vertices=[],indices=[],uv=[]
      const points=[[-3.997,10.246],[-2.984,10.168],[.458,9.894],[2.391,9.741],[2.579,9.716],[2.716,9.642],[2.786,9.541],[2.805,9.291]]
      for(let j=0;j<points.length;j++){
        const [z,y]=points[j],a=j*2
        for(let side of [-1,1]){
          vertices.push(side*.5,y,z)
          uv.push((side+1)*.5,j/7)
        }
        if(j>0)indices.push(a-2,a,a-1,a-1,a,a+1)
      }
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geo.setIndex(indices);geo.computeVertexNormals()
      geo.setIndex(indices.concat([...indices].reverse()))
      return geo
    })
    add(shape2D,pt(x,0,0),qa,12.726,1,1,facade[i],-23)
    box(x,9.495,-.65,12.65,.183,6.59,0x766859,-1)
    box(x,9.671,-3.961,12.68,.543,.067,0x535c5e,-1)
    for(let k of [-1,1]){
      const end=x+k*6.279
      pitchedBox(end,9.783,-.677,.073,.336,6.471,.079,0x455056,-1)
      box(end,9.39,2.654,.082,.28,.228,0x455056,-1)
    }
    schoolShade(x,-.644,5.695,2.671,2.106,.369)
    courtyardLight(x,1.159,4.705,.139,2.891,.829)
  }
  function bike(x,y,z,tint,commuter=false){
    for(let d of [-1,1]){
      wheel(x+d*.572,y+.365,z,.346,.031,ink,0,0,0,0,tau,commuter?10:14)
      if(!commuter)wheel(x+d*.572,y+.365,z,.313,.011,alloy,0,0,0,0,tau,12)
      for(let i=0;i<3;i++){
        const a=i*pi/3
        rod(x+d*.572+.32*c(a),y+.365+.32*s(a),z,x+d*.572-.32*c(a),y+.365-.32*s(a),z,.008,alloy,1,3)
      }
    }
    rod(x-.572,y+.365,z,x-.05,y+.365,z,.027,tint)
    rod(x-.572,y+.365,z,x-.213,y+.87,z,.027,tint)
    rod(x-.05,y+.365,z,x-.213,y+.87,z,.039,tint)
    rod(x-.21,y+.827,z,x+.43,y+.77,z,.036,tint)
    rod(x-.05,y+.365,z,x+.43,y+.77,z,.04,tint)
    rod(x+.572,y+.365,z,x+.37,y+1.024,z,.03,white)
    box(x-.21,y+.86,z,.267,.052,.138,ink)
    box(x+.37,y+1.025,z,.061,.049,.478,ink)
    if(!commuter)wheel(x-.05,y+.366,z+.039,.112,.015,white,0,0,0,0,tau,12)
  }
  for(let i=0;i<6;i++){
    const a=stationAngle(i),tone=facade[i],lit=accents[i]
    site(a,199)
    footprint(-16,-1,12,6,.41)
    for(let sign of [-1,1]){
      const x=sign*13.27
      box(sign*19.55,6.128,-.72,27.77,.066,9.47,0xd0d5c8)
      box(sign*19.56,6.196,-4.91,27.75,.061,.14,tone)
      box(sign*19.56,6.196,3.31,27.75,.06,.14,tone)
      box(sign*29.12,6.193,-1.18,6.81,.37,4.44,pearl)
      box(sign*29.12,6.56,-1.18,6.27,.16,4.05,0x719c61)
      for(let d of [-1,1])grove(sign*(29.16+1.61*d),6.71,-1.17,4.79+(i%2)*1.15,(i+2+d)%4)
      bench(sign*29.16,6.19,1.75,4.14,1)
      for(let j of [-1,1])lightPost(sign*25.3,-1.28+3*j,3.11)
      classroom=i
      box(x,6.194,-.66,12,.086,5.94,0xc8c3b6,-24)
      for(let k of [-1,1])for(let j of [-1,1])box(x+k*5.68,6.28,-.81+j*2.65,.17,3.26,.17,ink)
      stallShade(x,i)
      box(x,9.438,2.32,11.53,.071,.146,0xffe6bb,4)
      if(sign===-1){
        const y=6.28
        box(x,y,-1.75,9.4,3,3.25,0xa98061,-6)
        box(x,y+.052,-.113,9.11,.763,.068,0x8c8176,-24)
        box(x,y+.91,-.147,8.65,1.66,.18,0x133747)
        for(let k=-2;k<=2;k++){
          box(x+k*1.71,y+1.045,-.044,1.54,1.29,.07,0x3f7b86)
          for(let t=0;t<4;t++)box(x+k*1.71+(t-1.5)*.281,y+1.059,.047,.18,.12+((k+3+t)%3)*.074,.127,[cork,pearl,wood,lit][t])
        }
        box(x,y+.901,.17,9.7,.19,.86,wood)
        box(x,y+2.36,0,8.73,.77,.27,ink)
        placard(x,y+2.75,.147,8.5,.76,16+i%5)
        for(let k of [-2,-1,1,2]){
          drum(x+k*1.78,y,1.26,.113,.65,alloy,7)
          drum(x+k*1.78,y+.65,1.26,.37,.117,tone,11)
        }
      }else{
        for(let j=-2;j<=2;j++){
          let u=x+j*1.86
          box(u,6.28,-.73,.082,.071,5.41,alloy)
          box(u,6.91,-.73,.092,.07,5.41,white)
          for(let d of [-1,1])box(u,6.31,-.73+d*2.64,.083,.636,.094,alloy)
        }
        classroom=-1
        // The original bench extended into the flower bed at x=4.82.
        // Both seats now face the bike shelter across its free end.
        for(let d of [-1,1])bench(x+8.667,6.194,-.466+1.94*d,2.24,1)
        localDetail('C0'+(i+1)+' · 单车亭',a,199,()=>{
          for(let j=0;j<6;j++)bike(x-2.79+(j%3)*1.86,6.29,-2.79+(j>=3?2.44:0),[lit,pearl,sun,tone][j%4])
        },245)
      }
      classroom=-1
    }
    site(a,225.59)
    box(0,ground,0,4.64,.071,9.47,path)
    for(let d of [-1,1])box(d*2.55,ground,0,.31,.122,9.47,pearl)
    site(a,134.98)
    box(0,ground,0,4.34,.102,10.65,path)
    box(0,ground,-2.37,69.33,.13,3.04,path)
    for(let d of [-1,1]){
      box(d*33.42,ground,1.54,3.29,.128,7.93,path)
      pitchedBox(d*33.42,6.306,4.76,3.29,.123,2.54,-.141,path)
      box(d*19.2,ground,1.43,21.37,.37,3.09,pearl)
      box(d*19.2,6.49,1.43,20.96,.08,2.74,0x70985b)
      for(let j=0;j<3;j++)grove(d*(13.77+5.64*j),6.58,1.38,4.26+j*.43,(i+j)%4)
    }
    site(a,123)
    for(let j=-5;j<=5;j++)box(0,6.256,j*1.014,3.99,.023,.477,linen)
    site(a,111.81)
    pitchedBox(0,6.236,0,4.38,.086,9.59,.013,path)
    // Green boulevards give the train a closer layer of parallax.
    for(let d of [-1,1]){
      const base=i*angleStep+(d===1?0:angleStep)
      const lo=base+(d===1?.084:-.319),hi=base+(d===1?.319:-.084)
      site()
      band(204.17,ground,10.13,.188,0x89b665,0,22,lo,hi)
      band(210.79,ground,2.83,.123,path,0,22,lo,hi)
      for(let k=0;k<6;k++){
        const b=lo+(k+.5)*(hi-lo)/6
        site(b,204.25)
        grove(-.54,6.3,(k%2?1:-1)*1.44,4.81+((i+k)%3),[3,0,1,2,0,3][(i+k)%6])
        for(let j=0;j<4;j++)puff(-2+j*1.33,6.56,k%2?-2.54:2.54,1.78,.79,1.23,pick(palette))
        if(k%2===0)lightPost(2.37,5.33,3.21)
        else bench(0,6.28,4.65,3.14,1)
      }
    }
  }

  // Enamel and animated displays in the central neighbourhood use one
  // material. The integer part of each double-width UV cell selects a print.
  const neonSurface=new T.MeshBasicMaterial({color:0xffffff})
  neonSurface.name='中枢区 · 全彩灯箱'
  neonSurface.onBeforeCompile=shader=>{
    if(!skin)return
    skin.attach(shader,['ad'])
    const vary='varying vec2 screenFace;\n'
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     screenFace=uv;
    `)
    shader.fragmentShader=vary+shader.fragmentShader.replace('#include <map_fragment>',`
     float printId=floor(screenFace.x*.5+.01);
     diffuseColor.rgb=districtPoster(screenFace-vec2(2.*printId,0.),printId);
    `)
  }
  const neonIndex=batches.length
  batches.push({p:[],n:[],uv:[],col:[],idx:[],material:neonSurface})
  function cityScreen(x,y,z,w,h,turn,id,depth=.32){
    const X=s(turn),Z=c(turn),rim=Math.min(w,h)*.029
    if(skin){
      const local=pt(x,y,z),direction=pt(x+X,y,z+Z).sub(local)
      skin.bleed(new V(-870+local.z,y,-local.x),new V(direction.z,0,-direction.x),w,h,id)
    }
    box(x+X*(depth*.5-.025),y,z+Z*(depth*.5-.025),w,h,depth,0x111930,0,turn)
    const panel=shape('poster'+id,()=>{
      const g=new T.PlaneGeometry(),uv=g.attributes.uv
      for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)+id*2)
      return g
    })
    const p=pt(x+X*(depth+.045),y+h*.5,z+Z*(depth+.045))
    add(panel,p,q.setFromAxisAngle(up,yaw+turn),w-rim*2,h-rim*2,1,white,neonIndex)
  }
  const streetLight=[0xff5b3b,0xc385ff,0xff407d,0x4ceadb,0xffb64f,0x57caff,0xff932a,0x68f5a7]
  let dwelling=0
  // Mid-rise habitat blocks: terraced, offset, prismatic or folded.
  function block(y,w,d,h,type){
    const lotNumber=dwelling++,neon=streetLight[(lotNumber*5+type)%8]
    const end=y+h,ice=pick([0x8ea0b8,0x506880,0xbf9c86,0x9cb6c2,0x55687a]), tint=pick(glass);
    const vertical=8+(lotNumber*3+type*5)%16
    if(type===0){
      const turns=Math.min(4,Math.ceil(h/11));
      for(let j=0;j<turns;j++){
        const scale=1-j*.136,W=scale*w,D=d*scale,u=h/turns;
        const X=-.055*w*j,Z=-d*.058*j,b=y+j*u;
        box(X,b,Z,W,u-.4,D,tint,pick([1,2,3]),0,.39);
        box(X,b+u-1.27,Z,W+1.15,.69,D+1.15,dark);
        box(X,b+u-.58,Z,W+2,.78,D+2,ice);
        if(j===1&&u>5.38){
          const length=Math.min(W*.93,(u-2.4)*4)
          cityScreen(X,b+.42,Z-D*.5,length,length*.25,pi,vertical+16,.58)
        }
        if((j+lotNumber)%2)accent(X,b+u-.83,Z-D*.5-.57,W*.89,.21,.19,neon)
        box(X-W*.37,b+.21,Z-D*.5,.38,u-1.34,.54,ink)
        box(X-W*.37,b+.41,Z-D*.5-.31,.128,u-1.66,.113,neon,4)
        if(j>0||h<23){
          garden(X+W*.23,b+u+.21,Z+D*.43,W*.28);
          if(j%2===1)ivy(X+W*.26,b+u,Z+D*.5+1,W*.45,4.4);
        }
      }
    }else if(type===1){
      const shift=range(-.19,.19)*w, tilt=range(-.16,.16)*h;
      const lev=[end,shift,0,w*.39,d*.42,.34,tilt];
      loft([[y,0,0,w*.54,d*.57,.11],
        [y+h*.56,shift*.26,0,w*.53,d*.52,.24],lev],tint,2,7);
      loft([lev,[end+1.68,...lev.slice(1)]],ice,0,7);
      for(const k of [-1,1]){
        loft([[y,k*w*.46,0,w*.09,d*.37],
          [end+k*tilt,shift+k*w*.32,0,w*.079,d*.21]],ice,3,6);
      }
      // Window strips follow the leaning office fins.
      for(let u of [-1,1]){
        rod(u*w*.53,y,0,shift+u*w*.38,end+u*tilt,0,.182,neon,.73,6,4)
        for(let j of [-1,1]){
          rod(u*w*.514,y+.6,j*d*.193,shift+u*w*.367,end+u*tilt,j*d*.107,.233,ice,.76,5)
        }
      }
      if(h>49)mast(shift,end,0,range(6,17));
    }else if(type===2){
      drum(0,y,0,w*.48,h,tint,14,.9,2,.36);
      const n=Math.ceil(h/7.7);
      for(let j=1;j<=n;j++){
        let r=w*(.54-j/n*.045),Y=y+j*h/n;
        drum(0,Y-.8,0,r,1.2,ice,14,1.04);
        if(j%3===1)drum(0,Y-1.23,0,r,.46,neon,14,1,4);
        if(j%2===0)drum(0,Y-.88,0,r*1.014,.22,ink,14)
      }
      drum(0,end+.41,0,w*.34,3,pearl,14,1,1);
      garden(0,end+.36,w*.34,w*.28);
    }else{
      box(0,y,0,w,h,d,tint,type===3?3:2,0,.37);
      box(0,end-.47,0,w+.92,1.2,d+.9,ice);
      for(let k of [-1,1]){
        box(k*w*.46,y,0,w*.14,h+1.75,d+1.2,ice);
        if(type===4)accent(k*w*.46,y+h*.21,d*.5+.61,.59,h*.76,.17,neon);
        box(k*w*.53,y+1.12,0,.136,h-1.42,d*.759,white,1)
        for(let j of [-1,1])box(k*(w*.53+.083),y+.833,j*d*.352,.177,h-.44,.193,alloy)
      }
      const board=lotNumber%3===1?vertical:lotNumber%8
      const aspect=board<8?2.39:5.97
      const width=Math.min(w*.65,(h-6.4)/aspect)
      const y0=y+3.6+(h-5.4-width*aspect)*.48
      if(width>2.03)cityScreen(0,y0,-d*.5,width,width*aspect,pi,board)
      if(lotNumber%2&&h>28){
        const height=Math.min(h*.73,w*1.84)
        if(lotNumber%5===1)cityScreen(0,y+5.2,d*.5,w*.67,w*.182,0,vertical+16)
        else cityScreen(0,y+h*.19,d*.5,height/5.82,height,0,vertical)
      }
      for(let k of [-1,1]){
        // Rear maintenance shafts, mirrored ducts and inspection windows.
        box(k*w*.446,y+.42,-d*.5-.671,w*.095,h*.97,.21,ink)
        box(k*w*.446,y+h*.072,-d*.5-.795,.18,h*.85,.087,neon,4)
        for(let j=0;j<5;j++)box(k*w*.447,y+h*(.175+.165*j),-d*.5-.804,w*.08,.28,.176,alloy)
      }
      box(w*.18,end+.69,0,w*.46,h*.16,d*.7,pearl,1);
      box(w*.18,end+.69+h*.16,0,w*.51,.87,d*.72,ice);
      if(type===4)mast(w*.23,end+h*.16,0,h*.26);
      if(type===3)garden(-w*.26,end+.7,d*.26,w*.41);
      box(-w*.246,end+.71,-d*.238,w*.197,1.35,d*.292,ink)
      for(let j=-1;j<=1;j++)box(-w*.246,end+2.06,-d*(.238+j*.082),w*.171,.127,d*.053,alloy)
    }
  }

  // Street-level shopfronts occupy the podium, leaving the curb unobstructed.
  function arcade(w,d,type,i){
    const z=type===2?w*.466+.12:d*.5+.05
    const tone=[0x198572,0xb1613b,0xda5d43,0x60974f,0x59568a][i]
    const shade=[0xffe97a,0xffba8b,0xffddcb,0xe0eb7a,0xa1d8ff][i]
    const width=Math.min(w*.71,11),y=6.34
    box(0,y,z-.42,width,4.57,2.08,ink)
    for(let sign of [-1,1]){
      const x=sign*width*.324
      box(x,y+.49,z+.642,width*.285,2.59,.121,0x41718a)
      box(x,y+.72,z+.688,width*.262,1.93,.128,0x79c8d0)
      box(x,y+2.28,z+.74,width*.276,.155,.17,0xffe7b8,4)
      box(sign*1.443,y,z+.75,.231,3.32,.223,white)
      box(sign*.673,y+.25,z+.754,1.225,2.49,.105,0x5495b5)
      box(sign*.303,y+1.25,z+.842,.074,.76,.086,cork)
      box(sign*(width*.5-.11),y,z+.75,.327,3.18,.183,wood)
    }
    box(0,y,z+.99,3.31,.21,1.46,pearl)
    box(0,y+3.26,z+.816,width+.35,1.33,.51,tone)
    placard(0,y+3.95,z+1.084,width*.99,1.096,16+i)
    for(let j=0;j<9;j++){
      const x=width*(j-4)/9
      pitchedBox(x,y+3.14,z+1.54,width/9,.093,1.74,.229,j%2?shade:tone)
      box(x,y+2.735,z+2.373,width/9,.235,.101,j%2?shade:tone)
    }
    for(let sign of [-1,1]){
      const x=sign*(width*.5-.46)
      box(x,ground,z+1.743,.88,.512,1.14,0xbc6b46)
      puff(x,6.711,z+1.75,1.257,.846,1.175,0x629b59)
    }
  }

  function portico(w,d,type,number){
    const tint=awnings[number%6],length=type===2?w*.48:type===1?d*.566:d*.5
    const z=length-.28,y=6.34,W=type===1?8.83:Math.min(12,w*.73)
    box(0,y,z-1.46,W,4.57,4.39,ink)
    for(let side of [-1,1]){
      const x=side*W*.321
      box(x,y+.56,z+.769,W*.297,3.2,.214,0x68939f)
      box(side*.782,y+.29,z+.795,1.46,2.94,.219,0x166b86)
      box(x,y+1.32,z+.879,W*.294,.091,.087,sun,4)
      box(side*W*.465,y,z+1.84,.31,3.7,.38,white)
      box(side*W*.465,y+.23,z+2.05,.151,3,.106,tint)
    }
    box(0,y+3.6,z+1.09,W+.49,.377,2.42,white)
    box(0,y+3.944,z+1.13,W+.57,.34,2.53,tint)
    box(0,y+3.611,z+2.328,W+.365,.121,.064,0xffdda3,4)
    box(0,y,z+1.18,W*.748,.216,1.81,pearl)
    box(0,y+.212,z+1.08,W*.584,.168,.965,warm)
  }
  function podium(w,d){
    const base=Math.max(w,d)*.72
    for(let j=0;j<2;j++){
      const z=base+.24+j*.602
      box(0,6.12,z,5.63+.58*j,.189-.081*j,.738,0xddd5c8)
    }
    for(let d of [-1,1]){
      box(d*3.323,6.123,base+.149,.238,.347,1.55,white)
      box(d*3.323,6.468,base+.149,.177,.044,1.53,sun,4)
    }
  }
  // Every occupied parcel has its own conservative radius, including cap
  // overhangs and skew. Reject a lot if it enters a street or an earlier lot.
  function lot(a,r,clearance){
    const streetPeriod=r<237?pi/3:pi/6
    const distance=Math.abs(s(a-Math.round(a/streetPeriod)*streetPeriod))*r
    if(distance<clearance+7.5)return false
    if(lines.some(lane=>Math.abs(lane-r)<clearance+7.6)||Math.abs(r-tramR)<clearance+4.96)return false
    const x=s(a)*r,z=c(a)*r
    if(envelopes.some(p=>Math.hypot(p.x-x,p.z-z)<p.radius+clearance+1))return false
    envelopes.push({x,z,radius:clearance,kind:"housing"});site(a,r);footprint(0,0,clearance*1.35,clearance*1.33);return true
  }
  for(const [r,n] of [[265,48],[304,48],[341,60]]){
    for(let i=0;i<n;i++){
      const a=(i+.5)*tau/n,dep=range(14,18),w=range(14,19)
      if(!lot(a,r,Math.max(Math.max(dep,w)*.83,i%7===2?13.52:0)))continue
      if(i%7===2){
        drum(0,ground,0,11.83,.125,pearl,20)
        drum(0,ground+.125,0,11.39,.073,0xe1b585,20)
        drum(0,ground+.198,0,9.81,.111,0x79b363,20)
        for(let k of [-1,1])bench(k*3.77,6.41,7.15,3.51,1)
        for(let j=-1;j<=1;j++)grove(j*5,6.43,2,range(5.4,10.2),(i+j+4)%4)
        flower(1,6.43,-4,9)
      }else{
        const h=(r<220?range(23,68):range(27,94))*(.68+.32*Math.abs(c(a)))
        drum(0,ground,0,Math.max(w,dep)*.72,.22,alloy,12)
        const type=Math.floor(R()*5)
        block(6.34,w,dep,h,type)
        if(type!==1&&i%3!==0)arcade(w,dep,type,(i+r)%5)
        else portico(w,dep,type,i+r)
        podium(w,dep)
      }
    }
  }
  site()
  // Flowering medians, sheltered benches and signal posts on the radial avenues.
  for(let i=0;i<12;i++){
    const a=i*pi/6
    site(a)
    for(let side of [-1,1]){
      for(let z of (i%2?[]:[140,166,194])){
        const u=side*9.1, p=pt(u,6.12,z)
        if(envelopes.some(b=>Math.hypot(p.x-b.x,p.z-b.z)<b.radius+6.6))continue
        box(u,6.12,z,4.34,.36,12.4,pearl)
        box(u,6.49,z,4.08,.23,12.1,0x618b56)
        for(let j of [-1,1])grove(u,6.68,z+j*3.65,range(4.2,6.3),(i+j+3+Math.round(z/4))%4)
        for(let n=0;n<10;n++)puff(u+range(-1.4,1.4),6.91,z+range(-1.65,1.65),.76,.53,.78,pick([0xc490f5,0xf381ad,0xffdd74,0xfff0d7,0x4ba266]))
        box(side*6.5,6.33,z,.76,.37,3.62,0xb07853)
        box(side*6.84,6.65,z,.1,.5,3.64,0x855743)
      }
      for(let z of (i%2?[246,359]:[132,228,246,359,377])){
        const u=side*5.5
        drum(u,6.25,z,.115,3.18,dark,6)
        box(u,9.25,z,.63,1.21,.42,dark)
        for(let j=0;j<3;j++)box(u,9.33+j*.4,z,.31,.22,.46,[0x2cfacc,0x735f4d,0x745151][j],4)
        box(u,7.68,z,.43,.74,.16,teal)
      }
    }
  }
  site()
  // Two streams of compact electric cars share each boulevard. All five
  // streams reuse this body. Positive local X is the direction of travel.
  function cityCompact(){
    const pos=[],norm=[],rgb=[],uv=[],indices=[]
    const hull=0,glazing=1,light=2,trim=3,shade=4,paint=0xffffff,window=0x19354b
    function panel(points,tint=paint,type=hull,reverse=false){
      if(reverse)points.reverse()
      const [a,b,c]=points,n=b.clone().sub(a).cross(c.clone().sub(a)).normalize()
      const off=pos.length/3,swatch=color(tint)
      for(const p of points){
        pos.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z)
        rgb.push(swatch.r,swatch.g,swatch.b);uv.push(type,0)
      }
      for(let k=2;k<points.length;k++)indices.push(off,off+k-1,off+k)
    }
    // x, roof height, half width at the shoulder, roof half width.
    const profile=[[-2.13,.82,.798,.734],[-1.81,.934,.934,.854],
     [-1.642,1.01,.95,.87],[-1.09,1.52,.955,.752],[-.85,1.59,.955,.714],
     [-.302,1.62,.955,.714],[-.194,1.62,.955,.714],[.494,1.571,.955,.718],
     [.643,1.487,.955,.759],[1.307,.96,.95,.875],[1.768,.856,.947,.812],
     [2.13,.711,.798,.733]]
    const rows=profile.map(([x,h,w,d])=>[-1,1].map(k=>[
      new V(x,.24,k*(w-.082)),new V(x,.399,k*w),new V(x,Math.min(h-.084,.875),k*w),
      new V(x,h,k*d)
    ]))
    // These lanes stay at a fixed elevation. A narrow contact shadow under
    // the tyres follows the vehicle without adding a transparent draw pass.
    panel([new V(-2.34,.001,1.31),new V(2.34,.001,1.31),
           new V(2.34,.001,-1.31),new V(-2.34,.001,-1.31)],asphalt,shade)
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1],b=rows[j]
      const screen=j===3||j===9
      panel([a[1][3],b[1][3],b[0][3],a[0][3]],screen?window:paint,screen?glazing:hull)
      for(let k=0;k<2;k++)for(let t=1;t<4;t++){
        const glass=t===3&&j>=3&&j<=9&&j!==6
        const ink=glass?window:t===1?0x1a2535:paint
        panel([a[k][t-1],b[k][t-1],b[k][t],a[k][t]],ink,glass?glazing:t===1?trim:hull,k===0)
      }
    }
    for(const side of [-1,1]){
      const [a,b]=side===1?rows.at(-1):rows[0]
      const end=(y,z)=>new V(side*2.137,y,z)
      for(let j=1;j<4;j++)panel([a[j-1],a[j],b[j],b[j-1]],j===1?0x192230:paint,j===1?trim:hull,side<0)
      const lamp=(u,v,lo,hi,ink,mode=light)=>panel([end(lo,u),end(hi,u),end(hi,v),end(lo,v)],ink,mode,side<0)
      const hue=side===1?0xdbf6ff:0xff1613
      lamp(-.44,.44,.56,.59,hue)
      lamp(-.26,.26,.416,.516,0x162038,trim)
      const flank=(x,y)=>new V(x,y,side*.96)
      function belt(x,width,y,height,ink,mode=trim){
        panel([flank(x,y),flank(x+width,y),flank(x+width,y+height),flank(x,y+height)],ink,mode,side<0)
      }
      belt(-1.273,2.48,.837,.033,0x182434)
      belt(-1.,1.99,.414,.034,0x8dc2cd)
      belt(-.252,.014,.451,.389,0x495867)
      for(let u of [-.96,-.153])belt(u,.17,.744,.047,0x233343)
      belt(.843,.169,.714,.044,0xffaa33,light)
      for(const d of [-1,1]){
        lamp(d<0?-.747:.44,d<0?-.44:.747,.484,.609,hue)
        const x=side*1.354
        const rim=(i,r,z)=>new V(x+c(i*tau/12)*r,.316+s(i*tau/12)*r,d*z)
        for(let i=0;i<12;i++){
          panel([rim(i,.315,.838),rim(i+1,.315,.838),rim(i+1,.315,.985),rim(i,.315,.985)],0x101523,trim,d<0)
          panel([rim(i,.315,.985),rim(i+1,.315,.985),rim(i+1,.224,.995),rim(i,.224,.995)],0x121526,trim,d<0)
          panel([rim(i,.224,.995),rim(i+1,.224,.995),rim(i,0,1.)],i%2?0xa7b6c2:0x374554,trim,d<0)
        }
      }
    }
    const geo=new T.BufferGeometry()
    for(const [name,data,size] of [['position',pos,3],['color',rgb,3],['normal',norm,3],['uv',uv,2]]){
      geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
    }
    geo.setIndex(indices)
    const material=new T.MeshLambertMaterial({vertexColors:true})
    material.onBeforeCompile=shader=>{
      if(!skin)return
      skin.attach(shader,['reflection'])
      const env='varying float shellKind; varying vec3 shellWorld, shellLocal;\n'
      shader.vertexShader=env+shader.vertexShader.replace('#include <color_vertex>',`
        #include <color_vertex>
        shellKind=uv.x;
        if(shellKind>.5)vColor=color;
        shellLocal=position;
        shellWorld=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      `)
      shader.fragmentShader=env+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        if(shellKind<1.5){
          vec3 eye=normalize(vViewPosition);
          float gloss=1.-abs(dot(normal,eye));
          vec3 env=districtReflection(shellWorld,districtWorld(reflect(-eye,normal)),1.48);
          float belt=1.-smoothstep(.044,.121,abs(shellLocal.y-.842));
          if(shellKind>.5){
            diffuseColor.rgb*=.43;
            env*=vec3(.81,.98,1.13)*(.46+.54*smoothstep(.83,1.54,shellLocal.y));
          }else{
            diffuseColor.rgb*=.72+.29*smoothstep(.38,.83,shellLocal.y);
            env*=.86+.91*belt;
          }
          totalEmissiveRadiance+=env*((shellKind>.5?.37:.13)+.39*gloss*gloss);
          totalEmissiveRadiance+=districtLight(shellWorld)*.096;
        }else if(shellKind<2.5){
          totalEmissiveRadiance+=diffuseColor.rgb*(.72+1.38*uDistrictTwilight);
        }else if(shellKind>3.5){
          vec2 edge=max(vec2(0.),abs(shellLocal.xz)-vec2(1.84,.822));
          float contact=1.-smoothstep(.03,.471,length(edge));
          if(contact<.032)discard;
          vec3 p=shellWorld;
          ${roadFinish}
          diffuseColor.rgb*=1.-.872*contact;
          totalEmissiveRadiance*=1.-.684*contact;
        }
      `)
    }
    return {geo,material}
  }
  const vehicles=[],compact=cityCompact(),reverse=new T.Quaternion().setFromAxisAngle(up,pi)
  for(const r of lines)for(let side of [-1,1]){
    if(r===237&&side===1)continue
    const proto=new T.Group()
    const n=Math.round(r/14),car=new T.InstancedMesh(compact.geo,compact.material,n)
    car.name='内环 · 电动轿车'
    for(let j=0;j<n;j++){
      const a=tau*(j+.5*R())/n,paint=pick([white,pearl,sun,0x0c719d,0xf3794a,0x71e9c3])
      site(a,r+side*2.64)
      if(side<0)qa.multiply(reverse)
      car.setMatrixAt(j,m.compose(pt(0,6.222,0),qa,sc.set(1,1,1)))
      car.setColorAt(j,color(paint))
    }
    proto.add(car);vehicles.push([proto,side*11/r]);root.add(proto)
  }
  site()



  // The outer lane of the 237 m boulevard is a dedicated electric shuttle
  // route. All six vehicles have the same headway, two stops apart.
  const stopAngle=i=>(i+.5)*wardStep+.042
  const stopDistance=245.65
  const shuttleFleet=[]
  function urbanCoach(){
    return assemble('循城电巴',()=>{
      site()
      const white=0xfff8df,signal=0x178b90
      // Low floor, small rooftop battery fairing, wheel skirts and belt line.
      box(0,.336,0,8.24,.58,2.25,signal)
      box(0,.91,0,8.15,1.99,2.17,ink)
      box(0,2.84,0,8.3,.257,2.27,white)
      box(-.5,3.09,0,4.87,.246,1.62,alloy)
      box(.66,3.32,0,2.28,.047,1.48,0x335777)
      for(let side of [-1,1]){
        box(0,.68,side*1.1,8.2,.622,.103,white)
        box(0,.886,side*1.155,8.21,.097,.035,sun,4)
        for(let k=-3;k<=3;k++){
          const x=k*1.127
          box(x,1.363,side*1.098,1.03,1.31,.074,0x225477)
          box(x,2.35,side*1.141,1.04,.113,.03,0x98e9e0)
        }
        for(let x of [-2.76,2.66]){
          sphere(x,.445,side*1.036,.844,.86,.389,0x103249,0,8)
          sphere(x,.439,side*1.182,.478,.486,.144,pearl,0,8)
        }
        box(3.952,.649,side*.833,.382,.204,.345,0xffe5a0,4)
        box(-4.122,.676,side*.943,.147,.384,.191,0xfd5d42,4)
      }
      for(let side of [-1,1]){
        box(side*4.072,1.172,0,.135,1.51,2.04,0x175077)
        box(side*4.153,1.197,0,.043,.104,1.83,white)
        box(side*4.101,2.351,0,.061,.479,2.07,ink)
        placard(side*4.14,2.59,0,1.96,.372,33,side*pi*.5)
      }
      for(let x of [-1.64,1.62]){
        box(x,.349,1.132,1.36,2.467,.108,ink)
        for(let side of [-1,1]){
          box(x+side*.328,.475,1.198,.589,2.17,.042,0x307498)
          box(x+side*.328,1.467,1.223,.59,.103,.034,white)
        }
      }
      placard(0,.988,-1.193,3.6,.52,33,pi)
    })
  }
  const bus=urbanCoach()
  for(let j=0;j<6;j++){
    const ride=bus.clone()
    ride.name='环城电巴 · '+(j+1)
    shuttleFleet.push(ride);root.add(ride)
  }
  function driveShuttles(t,cam){
    const phase=mod(t,19.4),u=clamp((phase-4.1)/15.3,0,1)
    const shift=sCurve(clamp(Math.min(u,1-u)*4.62,0,1))
    const y=6.22,r=241.74-2.11*shift
    const turn=Math.floor(t/19.4)+sCurve(u)
    for(let j=0;j<6;j++){
      const a=stopAngle(j*2+turn),ride=shuttleFleet[j]
      ride.rotation.y=a;ride.position.set(s(a)*r,y,c(a)*r)
      if(cam)ride.visible=cam.position.distanceToSquared(world(a,r,y))<750*750
    }
  }
  for(let j=0;j<12;j++){
    const a=stopAngle(j),r=stopDistance
    parcel('shelter',a,r,5.67,()=>{
      footprint(0,0,7.2,3.31,.46)
      box(0,ground,0,10.61,.119,3.15,0xe6dfc7)
      box(0,ground+.12,-1.39,10.5,.026,.26,sun)
      for(let d of [-1,1]){
        box(d*4.615,6.24,.825,.19,3.36,.203,ink)
        box(d*4.621,6.24,-.99,.16,3.03,.181,alloy)
        box(d*4.61,6.27,-.12,.095,.45,1.89,0x326974)
      }
      box(0,9.261,0,10.22,.243,2.73,teal)
      box(0,9.497,0,10.37,.138,2.84,white)
      box(0,9.639,0,9.91,.066,2.51,0x23678c)
      box(.21,6.702,.831,8.7,1.52,.08,0x578590)
      box(0,8.352,.97,9.12,.74,.112,ink)
      placard(0,8.735,1.043,8.93,.727,21+j)
      box(0,8.527,-1.26,9.38,.734,.182,ink)
      placard(0,8.893,-1.36,9.23,.689,21+j,pi)
      localDetail('E'+j+' · 候车廊',a,r,()=>{
        placard(.224,7.357,.903,8.19,.96,40+j)
        placard(.224,7.518,.739,8.19,.96,40+j,pi)
        bench(-.31,6.238,.315,5.17)
        for(let d of [-1,1]){
          box(d*4.141,6.239,-.16,.413,1.41,.41,white)
          box(d*4.141,7.536,-.16,.443,.19,.46,sun,4)
          box(d*2.66,9.18,-.011,3.43,.097,.16,0xffebb3,4)
        }
        for(let k=-3;k<=3;k++)box(k*1.21,9.695,0,.041,.024,2.53,alloy)
      },242)
    })
  }


  // A continuous neighbourhood is tucked between each avenue and the first
  // line of apartment towers. Streets run through the open garden courts.
  const tileRed=0xa55239,spruce=0x296965,timber=0x925a3c,sandstone=0xffedce
  // A gently tapering trunk and two leaders cost eighteen triangles. Keep
  // them together when the district batches are partitioned for distance.
  function courtWood(){
    const p=[],n=[],idx=[],fork=new V(.018,.307,.008)
    function ring(base,axis,r,count){
      const X=new V(1,0,0),Z=X.clone().cross(axis).normalize()
      X.crossVectors(axis,Z).normalize()
      const start=p.length/3
      for(let j=0;j<count;j++){
        const a=j*tau/count+.41
        const dir=X.clone().multiplyScalar(s(a)).addScaledVector(Z,c(a))
        p.push(...base.clone().addScaledVector(dir,r).toArray())
        n.push(...dir.toArray())
      }
      return start
    }
    function leader(start,count,tip){
      for(let j=0;j<count;j++){
        const a=start+j,b=start+(j+1)%count
        idx.push(a,b,p.length/3)
        p.push(...tip.toArray())
        n.push(...new V().fromArray(n,3*a).add(new V().fromArray(n,3*b)).normalize().toArray())
      }
    }
    ring(new V(0,-.006,0),up,.043,4)
    ring(fork,up,.024,4)
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      idx.push(j,k,4+j,4+j,k,4+k)
    }
    leader(4,4,new V(-.026,.785,.038))
    for(let side of [-1,1]){
      const base=fork.clone().multiplyScalar(side<0?.91:1)
      const tip=new V(side*.157,side<0?.592:.655,-.069)
      leader(ring(base,tip.clone().sub(base).normalize(),.016,3),3,tip)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
    g.setIndex(idx)
    return g
  }
  function streetTree(x,z,h,species,court=false){
    const y=6.14,reach=court?3.18:2.48
    footprint(x-.85,z+.24,h*.64,h*.45,.46)
    const base=pt(x,y,z),spin=yaw+.93*s(base.x*2.79+base.z*1.31)
    const bark=species===3?0xbfa786:species===2?0x654a43:0x644b39
    add(shape('courtWood',courtWood),base,q.setFromAxisAngle(up,spin),h,h,h,bark,0,1,1,.46)
    const bough=shape('courtBough',()=>{
      // Fold over the shared diagonal so a grazing angle still shows leaves.
      // Both triangles keep continuous normals and the same UVs for the sun.
      const g=new T.PlaneGeometry(),{uv,position}=g.attributes
      for(let k=0;k<4;k++)position.setZ(k,k===0||k===3?.5:-.5)
      uv.setY(2,.191);uv.setY(3,.191)
      return g
    })
    const w=h*(species===3?.449:species===2?.478:.517)
    for(let side of [-1,0,1]){
      // Preserve the original random sequence for every neighbouring lot.
      const turn=R()*tau,spread=R()
      const tint=species===2?0xff00bd:species%2?0xd7f0b9:0xbde0ae
      const dx=side?side*.144:-.026,dz=side?-.069:.038
      const height=(side?.64+side*.036:.795)+.035*(spread-.5)
      for(let j=0;j<3;j++){
        const a=turn+j*pi/3,lean=(j===2?.546:j?-.37:.125)+.19*(spread-.5)
        const p=base.clone()
        p.x+=h*(dx*c(spin)+dz*s(spin)+.029*c(2*a))
        p.z+=h*(dz*c(spin)-dx*s(spin)+.029*s(2*a))
        p.y+=h*(height+.026*s(a*2.))
        // Keep even the transparent corners clear of paths and façades.
        const W=w*(1.03+.084*s(a)),H=w*(.827+.09*c(a))
        const left=reach-Math.hypot(p.x-base.x,p.z-base.z)
        const depth=W*(.154+.074*s(3.71*a))
        const fit=Math.min(1,2*left/Math.hypot(W,H,depth))
        q.setFromEuler(new T.Euler(lean,a,.146*c(a*1.7),'YXZ'))
        add(bough,p,q,W*fit,H*fit,depth*fit,tint,5,1,1,.64)
      }
      if(species!==2){R();R();R()}
    }
    if(court)for(const side of [-1,1]){
      const a=spin+1.94*side,p=pt(x+.39*c(a),y+.126,z+.39*s(a))
      q.setFromEuler(new T.Euler(.34*side,a,.23*s(a),'YXZ'))
      add(leafPlane,p,q,1.24,.61,1,0x819260,5,side<0?10:9,1,.54)
    }
  }
  // The groundcover overlaps along a hedge. Three sloping sprays replace
  // each four-way cross, leaving room in the same budget for tree forks.
  function courtShrub(x,y,z,w,h,d,tint){
    const turn=R()*tau
    footprint(x,z,w*.54,d*.51,.36)
    for(let i=0;i<3;i++){
      const a=turn+pi*i/3
      const p=pt(x+.098*w*c(a),y+.079*h*s(a),z+.091*d*s(a))
      q.setFromEuler(new T.Euler(i===1?-.34:i?.51:.16,a,.13*s(a),'YXZ'))
      add(leafPlane,p,q,w*(1.03+.1*c(a)),h*1.16,1,tint,5,i===2?9:1,1,.58)
    }
  }
  function houseCourt(k,index,close){
    const y=6.28,salt=(index*5+k)%6,col=awnings[salt],cream=0xffedcb
    const id=(index*3+k)%5,cap=k===1?spruce:tileRed
    const tone=[0xffe0ab,0xaccfca,0xffceb1,0xefdfd8,0xebd7bb][id]
    const W=k?19.13:20.21,top=k?7.54:5.98
    footprint(-1.2,-1.05,14.06,10.41,.65)
    box(0,ground,-.31,21.47,.16,14.83,0xc2c5bc)
    box(0,y,-.56,21.21,.21,13.74,0xe8d3af)
    box(0,y+.21,-1.8,W,top,11.62,white,1)
    box(0,y+3.49,-1.44,W+.53,.42,12.82,tone)
    if(index%3!==1){
      const width=k?10.91:7.42
      cityScreen(0,y+3.95,-7.61,width,width*.237,pi,24+(index*5+k)%16)
    }
    if(k===0){
      // Low gabled storehouses have broad, overlapping ceramic eaves.
      box(0,y+top,-1.86,W+.26,.63,11.92,cream)
      for(let d of [-1,1])pitchedBox(0,y+top+1.11,-1.85+d*3.267,W+.92,.33,6.94,d*.216,cap)
      box(0,y+top+1.814,-1.85,W+1.09,.4,.44,0x874b3e)
      for(let d of [-1,1])box(d*W*.494,y+top-1.52,-1.85,.325,2.57,10.56,tone)
    }else{
      box(0,y+top,-1.84,W+.61,.47,12.52,cream)
      box(0,y+top+.45,-1.84,W+.39,.16,12.04,col)
      box(-2,y+top+.608,-3.43,11.43,2.61,5.87,white,1)
      box(-2,y+top+3.18,-3.43,12.07,.43,6.27,sandstone)
      box(6,y+top+.58,-3.17,2.05,1.04,4.81,alloy)
      for(let j=-1;j<=1;j++)box(j*5.68,y+top+.63,2.23,5.18,.20,2.19,0x24567d)
    }
    for(let d of [-1,1]){
      box(d*(W*.5-.27),y+.22,-1.82,.512,top+.22,11.88,tone)
      box(d*7.04,y+.18,5.86,.22,3.38,.266,timber)
      box(d*4.94,y+.36,4.17,9.01,2.87,.52,ink)
      box(d*4.94,y+.65,4.454,8.59,2.26,.046,0xc7e6fc,2)
      box(d*4.94,y+.22,4.38,8.63,.4,.31,cream)
      box(d*4.94,y+3.65,4.95,9.72,.208,2.63,col)
      box(d*4.94,y+2.828,5.98,9.61,.848,.23,col)
      placard(d*4.94,y+3.237,6.117,9.32,.796,d>0?35+id:16+(id+1)%5)
      box(d*4.94,y+top-.49,4.062,9.42,.23,.52,cream)
      box(d*4.94,y+top-.18,4.141,9.58,.195,.264,tone)
    }
    box(0,y+.12,4.53,.42,3.56,2.96,wood)
    box(0,ground,7.339,11.13,.17,1.26,alloy)
    box(0,y,6.77,10.51,.089,1.05,pearl)
    close(()=>{
      for(let d of [-1,1]){
        for(let j=1;j<=4;j++)box(d*(.48+j*1.81),y+.51,4.52,.108,2.37,.093,timber)
        box(d*2.11,y+.262,4.603,1.65,2.34,.148,0x1e4758)
        box(d*2.11,y+.577,4.708,1.36,1.73,.077,0x6daba9)
        box(d*2.66,y+1.051,4.76,.061,.621,.082,0xffd483,4)
        box(d*6.27,y+1.245,4.636,5.08,.113,.23,0xffdfa8,4)
        box(d*6.31,y+3.488,5.428,4.11,.091,.137,0xffefbc,4)
        box(d*8.73,y+.21,5.35,.82,.47,.83,timber)
        puff(d*8.73,y+1.08,5.31,1.24,1.28,1.27,0x70ac5c)
        sphere(d*7.93,y+2.51,6.15,.43,.657,.427,0xffc885,4,6)
        // Window boxes and timber mullions repeat the scale of a shop bay.
        box(d*5.36,y+4.19,4.11,6.714,.232,.622,wood)
        box(d*5.36,y+4.418,4.15,6.52,.27,.47,0x66a155)
        box(d*4.11,y+1.76,4.559,1.21,.718,.061,d>0?0xffcf7c:0xd2f7ef)
        box(d*4.11,y+1.87,4.63,.71,.071,.042,0x9d6d4a)
        box(d*4.11,y+2.04,4.63,.78,.071,.042,0x9d6d4a)
      }
      if(k===0){
        bench(-7.71,6.158,8.51,3.74,1)
        box(7.68,6.14,8.47,3.87,.23,1.42,pearl)
        box(7.68,6.37,8.47,3.68,.22,1.24,0x619c55)
        for(let h=-1;h<=1;h++)puff(7.72+h*1.14,6.636,8.51,1.54,.69,1.28,h===0?0xffc896:0x7ca957)
      }else{
        for(let d of [-1,1]){
          box(d*8.51,6.15,8.58,.22,1.06,.267,wood)
          box(d*8.51,7.17,8.58,1.18,.11,1.13,cream)
          for(let v of [-1,1]){
            box(d*8.51+v*.92,6.154,8.56,.21,.541,.22,ink)
            box(d*8.51+v*.92,6.685,8.56,.47,.076,.472,timber)
          }
        }
      }
    })
  }
  function gardenCourt(k,index,close){
    const y=6.13
    const bloom=index%2===0?0xf7bab2:0xffcd84
    footprint(-5.63,-1.42,6.83,7.33,.28)
    for(let j of [-1,1]){
      streetTree(j*8.564,6.36,5.39,(index+j+5)%5,true)
      streetTree(j*8.568,-6.72,6.38,(index+3)%5,true)
      for(let i=0;i<3;i++)courtShrub(j*10.43,6.54,-2.17+i*2.16,2.11,1.23,2.77,0xadd283)
    }
    if(k===2){
      // Carp pond and cedar reading pavilion.
      drum(5.82,y,-.722,3.931,.18,pearl,18)
      drum(5.82,y+.179,-.722,3.637,.05,0x2baca8,18)
      box(-5.61,y,-.23,7.14,.223,6.48,0xa35e41)
      for(let j of [-1,1])for(let d of [-1,1])box(-5.61+j*2.79,y+.22,-.23+d*2.73,.212,2.885,.21,timber)
      for(let d of [-1,1])pitchedBox(-5.61,y+3.469,-.23+d*1.84,7.812,.25,3.933,d*.236,spruce)
      box(-5.61,y+3.88,-.23,7.87,.265,.27,wood)
      close(()=>{
        for(let j=-2;j<=2;j++){
          drum(6.037+1.84*c(j*1.102),y+.228,-1.531+1.24*s(j*1.102),.38,.055,0x8cbd38,7)
          puff(5.737+1.88*c(j*1.102),y+.352,-1.47+1.24*s(j*1.102),.37,.284,.37,bloom)
        }
        bench(-5.64,y+.23,-1.3,4.47,1)
        for(let d of [-1,1])box(-5.61,y+2.94,-.23+2.64*d,6.77,.245,.271,wood)
      })
    }else{
      // A small cycle-sharing shelter and a citrus hedge by the pedestrian cut.
      box(5.62,y,-.341,6.21,.153,6.934,alloy)
      box(5.62,y+2.724,-.34,6.81,.239,7.273,teal)
      box(5.62,y+2.96,-.34,6.93,.132,7.36,white)
      box(5.62,y+3.076,-.34,6.421,.086,6.92,0x3b7499)
      for(let j of [-1,1])for(let d of [-1,1])box(5.62+j*2.87,y+.137,-.34+d*3.13,.166,2.621,.174,ink)
      box(5.62,y+2.217,3.149,6.446,.719,.231,ink)
      placard(5.62,y+2.565,3.281,6.29,.646,34)
      for(let j=0;j<4;j++){
        // Leave a strip behind the bench for the windward side of the hedge.
        const z=-2.78+j*1.49
        courtShrub(-4.81,6.63,z,2.45,1.258,2.13,0x85bb84)
        puff(-4.2,7.05,z,.89,.69,.971,bloom)
      }
      close(()=>{
        bench(-4.42,y,4.013,4.12,1)
        for(let j of [-1,1])bike(5.61,y+.155,.577+1.49*j,j<0?teal:tileRed,true)
      })
    }
  }

  for(let j=0;j<12;j++){
    const fine=[],axis=j*wardStep
    function close(fn){
      const frame=[ox,oz,yaw],owner=envelopes.length-1
      fine.push(()=>{place(...frame);fn(owner)})
    }
    for(let d of [-1,1])for(let [k,r] of [265,304,341].entries()){
      const z=r-.91,x=d*21.36,spec=(j*3+k+(d<0?2:0))%4
      const a=axis+Math.atan2(x,z),rad=Math.hypot(x,z)
      const tag=['gabled-store','terrace-store','water-garden','cycle-court'][spec]
      parcel(tag,a,rad,15.63,()=>{
        place(rad*s(a),rad*c(a),axis-d*pi*.5)
        if(spec<2)houseCourt(spec,j+k*5+(d<0?2:0),close)
        else gardenCourt(spec,j*2+(d>0?1:0),close)
      })
    }
    localDetail('庭院街 · '+(j+1),axis,302,()=>fine.forEach(fn=>fn()),236)
  }

  // Shade trees at the ends of the four housing walks. Their gaps align
  // with the shop staircases and the crosswalk through each pocket park.
  for(let [r,n] of [[265,48],[304,48],[341,60]])for(let i=0;i<n;i++){
    const a=(i+.5)*tau/n
    const step=a-Math.round(a/wardStep)*wardStep
    if(Math.abs(s(step))*r<25)continue
    for(let dir of [-1,1]){
      const x=step<0?13.84:-13.84,z=r+8.97*dir
      const u=a+Math.atan2(x,z),v=Math.hypot(x,z)
      parcel('tree-walk',u,v,3.29,()=>{
        streetTree(0,0,4.31+((i+10+dir)%5)*.27,(i+r+dir)%5)
        for(let d of [-1,1])courtShrub(.235*d,6.442,1.38*d,1.61,.891,2.23,d>0?0x8ebc8c:0xafd58c)
      })
    }
  }
  makeMeshes(batches,root,'中枢区')
  for(const b of batches)b.p=b.n=b.col=b.idx=b.uv=null
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(flares,3));
  const tile=document.createElement('canvas');tile.width=tile.height=64;
  const ctx=tile.getContext('2d');
  const grad=ctx.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'#ffffff');grad.addColorStop(.14,'#fffbe4bb');grad.addColorStop(1,'#fff5a600');
  ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
  ctx.beginPath();ctx.moveTo(32,0);ctx.lineTo(34,30);ctx.lineTo(64,32);ctx.lineTo(34,34);ctx.lineTo(32,64);ctx.lineTo(30,34);ctx.lineTo(0,32);ctx.lineTo(30,30);ctx.fillStyle='#fffddd';ctx.fill();
  const shine=new T.PointsMaterial({map:new T.CanvasTexture(tile),size:13,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  root.add(new T.Points(geo,shine));


  function view(kind,index=0){
    const i=mod(index,6),a=stationAngle(i)
    if(kind==='station'||kind==='platform')return {eye:world(a+.061,214.84,22.57),aim:world(a+.014,219.11,22.04),fov:61,name:stations[i]+'站'}
    if(kind==='stationWide')return {eye:world(a+.181,239,43.9),aim:world(a,217,18.6),fov:61,name:stations[i]+'站'}
    if(kind==='sentinel'||kind==='sentinelClose'){
      const j=mod(index,3),b=sideAngle(j*2,true),name=sentinels[j]
      if(kind==='sentinelClose')return {eye:world(b,irisR-42.81,57.2,9.94),aim:world(b,irisR,68),fov:63,name}
      return {eye:world(b+.174,252.8,47),aim:world(b,irisR,45),fov:70,name}
    }
    return {eye:world(a+(i===0?.141:.152),212.3,i===0?30:29.8),aim:world(a,164,i===0?23.6:16.25),fov:i===0?64:53,name:stations[i]}
  }
  return {view,stations,ring,metro,sentinels,update(t,dusk=0,night=0,cam,hour=12){
    for(const {hand,speed} of academyHands)hand.rotation.z=-hour*speed
    lamps.value=Math.max(0,dusk-.48)/.52;midnight.value=night
    skin?.update(t,dusk,night)
    batches[5].material.color.setRGB(1-.69*dusk,1-.64*dusk,1-.48*dusk)
    shine.opacity=.74+.21*s(t*2)
    for(const [g,v] of vehicles)g.rotation.y=t*v
    driveShuttles(t,cam)
    tideClock.value=t
    for(const [dial,rate] of glyphs)dial.rotation=rate*t
    for(const {part,y,angle,rate,bob,sway=0} of rotors){
      part.rotation.y=angle+t*rate+sway*s(t*.71)
      part.position.y=y+bob*s(t*1.27+angle)
    }
    if(cam)for(let {part,center,cutoff} of details)part.visible=cam.position.distanceToSquared(center)<cutoff*cutoff
    batches[finishMat].material.emissiveIntensity=.055+night*.32
    if(cam)for(const {part,index,display} of nearbyCoaches){
      // Trains going the same way are two stations apart. One detailed
      // interior per direction covers every possible nearby boarding.
      let min=59*59,schedule
      for(let i=index;i<index+3;i++){
        const m=timetable(t,i),d=cam.position.distanceToSquared(world(m.rot,m.r,22))
        if(d<min){min=d;schedule=m}
      }
      part.visible=!!schedule
      if(part.visible){
        part.rotation.y=schedule.rot
        const cell=schedule.station+(schedule.distance>0?6:0)
        display.map.offset.y=1-(84*cell+82)/1024
      }
    }
    moveClips(cam)
    trains.forEach(({pack},i)=>{
      const e=timetable(t,i)
      pack.rotation.y=e.rot
      if(i===0)lineHeads.value.x=e.rot%tau
      else if(i===3)lineHeads.value.y=e.rot%tau
      for(let j=1;j<=2;j++)pack.children[j].rotation.y=(j===1?-1:1)*e.open*.863/e.r
    })
  }}
}
