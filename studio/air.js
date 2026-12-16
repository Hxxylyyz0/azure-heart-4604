// A single inward-curving laminated surface carries the reflection, rain and
// edge tint for the commuter windows and both air-mail cabs. All three have
// real openings. Only the outward face is drawn over the seats and instruments.
function airWindowKit(T,scene){
 let glass=scene.userData.aviationGlass
 if(!glass){
   const district=typeof districtSkins!=='undefined'&&districtSkins.get(scene)
   const marks=globalThis.stock?.smut,weather=scene.userData.weather
   const shader={
    uniforms:{dropTime:weather?.time||{value:0},intensity:weather?.rain||{value:0},residue:{value:marks||null}},
    vertexShader:`
     varying vec3 spot,faceN,localP;
     varying vec2 level;
     void main(){
       vec4 p=modelMatrix*vec4(position,1.);
       spot=p.xyz;localP=position;faceN=mat3(modelMatrix)*normal;
       level=uv;
       gl_Position=projectionMatrix*viewMatrix*p;
     }`,
    fragmentShader:`
     varying vec3 spot,faceN,localP;
     varying vec2 level;
     uniform sampler2D residue;
     uniform float dropTime,intensity;
     vec3 filmDrops(vec2 pane){
       vec2 cell=floor(pane);
       float r=fract(sin(dot(cell,vec2(12.519,7.381)))*6621.73);
       vec2 p=fract(pane)-.5-.55*(fract(r*vec2(15.,44.))-.5);
       float drift=fract(.14*dropTime+.915*r);
       p.y+=smoothstep(.49,.89,drift)*.18-.08;
       p.x+=.22*p.y;
       float bead=(1.-smoothstep(.049,.186,length(p*vec2(.97,.732))))*
          smoothstep(.174,.921,r)*(1.-smoothstep(.92,1.,drift))*smoothstep(.0,.11,drift);
       return vec3(p*bead,bead);
     }
     void main(){
       vec3 N=normalize(faceN),ray=normalize(spot-cameraPosition);
       float rim=clamp(1.-abs(dot(ray,N)),0.,1.);
       float fresnel=pow(rim,4.7);
       vec2 inset=min(level,1.-level);
       float seal=1.-smoothstep(.005,.069,min(inset.x,inset.y));
       vec2 loc=vec2(localP.x+.85*localP.z,localP.y+.114*localP.z);
       float macro=1.-smoothstep(8.,33.,distance(cameraPosition,spot));
       vec3 drops=vec3(0.);
       if(intensity*macro>.001){
         drops=(filmDrops(loc*23.)+.72*filmDrops(loc*47.7+4.58))*macro*intensity;
         N=normalize(N+vec3(drops.x,drops.y,drops.x)*1.63);
       }
       float dirt=0.;
       ${marks?`dirt=(texture2D(residue,loc*.94).r-.5)*macro;`:''}
       vec3 ref=reflect(ray,N);
       ${district?`
          vec3 sky=districtReflection(spot,ref,1.06+.9*intensity);
          float sun=pow(clamp(dot(ref,uDistrictSun),0.,1.),497.)*(1.-uDistrictNight)*(1.-.79*intensity);
          vec3 bounce=districtLight(spot);
          float dusk=uDistrictTwilight;
       `:`
          vec3 sky=mix(vec3(.04,.1,.15),vec3(.46,.71,.96),smoothstep(-.11,.57,ref.y));
          vec3 bounce=vec3(0.);
          float sun=0.,dusk=.0;
       `}
       vec3 tint=mix(vec3(.007,.027,.041),vec3(.002,.008,.019),dusk);
       vec3 coat=tint+sky*vec3(.244,.334,.389)*(.86+1.52*fresnel+.37*rim);
       coat+=vec3(1.,.882,.741)*sun*1.618+bounce*.135;
       coat+=vec3(.134,.173,.203)*(drops.z*.89+dirt*.15)*(.94-.64*dusk);
       coat+=vec3(.615,.806,.893)*smoothstep(.013,.067,.48*drops.x+drops.y)*(.97-.63*dusk);
       coat*=1.-.242*smoothstep(.012,.052,-.57*drops.x-drops.y);
       coat*=1.-.248*seal;
       float coverage=clamp(.469+.381*fresnel+.076*rim+.133*seal+.038*intensity-.089*dusk+.114*drops.z,.34,.979);
       gl_FragColor=vec4(max(coat,vec3(0.)),coverage);
       #include <colorspace_fragment>
     }`
   }
   if(district)district.attach(shader,['reflection'])
   glass=scene.userData.aviationGlass=new T.ShaderMaterial({...shader,transparent:true,depthWrite:false})
   glass.name='夹层玻璃 · 滨海航空'
 }
 const points=[],uv=[],index=[]
 function panel(nx,ny,sample,reverse=false,tapered=false){
   // Rounded domes end at one vertex. A fan at each pole avoids pairs of
   // collapsed triangles and keeps the reflection continuous at the tip.
   const tri=reverse?(a,b,c)=>index.push(a,c,b):(a,b,c)=>index.push(a,b,c)
   let previous
   for(let j=0;j<=ny;j++){
     const cap=tapered&&(j===0||j===ny),row=[]
     for(let i=0;i<=nx;i++){
       if(cap&&i)row.push(row[0])
       else{
         const a=cap?.5:i/nx,b=j/ny
         row.push(points.length/3);points.push(...sample(a,b));uv.push(a,b)
       }
       if(i&&j){
          if(previous[i-1]!==previous[i])tri(previous[i-1],previous[i],row[i])
          if(row[i-1]!==row[i])tri(row[i],row[i-1],previous[i-1])
       }
     }
     previous=row
   }
 }
 function finish(name){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere()
   const m=new T.Mesh(geo,glass)
   m.name=name;m.userData.travels=true
   return m
 }
 return {panel,finish}
}

// Blue Current: six independent two-way routes between the two archipelagos.
// A bay crossing uses its own altitude, the city ends use reserved street canyons.
function makeTraffic(T,scene){
 const V=T.Vector3, pi=Math.PI, c=Math.cos, s=Math.sin
 const white=0xfafdff, metal=0x82a1bc, dark=0x132842,navy=0x163965, steel=0x315578
 const teal=0x51ffed, gold=0xffb733, amber=0xff7944
 const up=new V(0,1,0),cube=new T.BoxGeometry(),wheel=new T.CylinderGeometry(1,1,1,24)
 const bp=new T.CylinderGeometry(1,1,1,48),lightBlue=0x69eaff
 const o=new T.Object3D(),nM=new T.Matrix3(),colour=new T.Color(),v=new V()
 const smooth=(a,b,t)=>{let x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)}
 const finish=new T.MeshPhongMaterial({vertexColors:true,shininess:44,specular:0x295365,side:T.DoubleSide})
 const evening={value:0},beacon={value:0}
 let withinCabin=false
 finish.userData.coast='air'
 finish.onBeforeCompile=shader=>{
  shader.uniforms.airDusk=evening;shader.uniforms.airClock=beacon
  shader.vertexShader='attribute float bright;varying float vLit,insideCabin;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ninsideCabin=step(bright,-.5);vLit=insideCabin>.5?-1.-bright:bright;')
  shader.fragmentShader='uniform float airDusk,airClock;varying float vLit,insideCabin;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float glow=vLit;
    if(vLit>3.) {
      float phase=fract(airClock*1.07-vLit);
      float pulse=1.-smoothstep(.04,.23,phase);
      glow=.18+2.3*pulse;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.93,.68),pulse*.64);
    }
    totalEmissiveRadiance+=diffuseColor.rgb*glow*(1.+airDusk*.8);
    if(insideCabin>.5){
      totalEmissiveRadiance+=airDusk*(vec3(.019,.013,.009)+diffuseColor.rgb*vec3(.629,.437,.265));
    }
  `)
 }
 // Bake static details together. Only the nacelles, undercarriage and rotors articulate.
 let xyz=[],norm=[],rgb=[],em=[],idx=[]
 function place(g,x,y,z,w,h,d,col,ax=0,ay=0,az=0,lit=0){
  const base=xyz.length/3,{position:p,normal:n}=g.attributes
  o.position.set(x,y,z);o.scale.set(w,h,d)
  if(ax.isQuaternion)o.quaternion.copy(ax)
  else o.rotation.set(ax,ay,az,'YXZ')
  o.updateMatrix();nM.getNormalMatrix(o.matrix);colour.set(col)
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(o.matrix);xyz.push(v.x,v.y,v.z)
   v.fromBufferAttribute(n,i).applyMatrix3(nM).normalize();norm.push(v.x,v.y,v.z)
   rgb.push(colour.r,colour.g,colour.b);em.push(withinCabin?-1-lit:lit)
  }
  if(g.index){for(const i of g.index.array)idx.push(base+i)}
  else for(let i=0;i<p.count;i++)idx.push(base+i)
 }
 function bar(...args){place(cube,...args)}
 function disc(x,y,z,r,h,col,lit=0){place(wheel,x,y,z,r,h,r,col,0,0,0,lit)}
 function ring(x,y,z,r,b,col,lit=0){
  const g=new T.TorusGeometry(r,b,6,40)
  place(g,x,y,z,1,1,1,col,pi/2,0,0,lit)
 }
 function strut(a,b,w,col,lit=0){
  let p=new V(...a),q=new V(...b),m=p.clone().lerp(q,.5)
  const dir=q.sub(p),len=dir.length()
  place(cube,m.x,m.y,m.z,w,len,w,col,new T.Quaternion().setFromUnitVectors(up,dir.normalize()),0,0,lit)
 }
 function face(points,col,lit=0){
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  let ids=[]
  for(let i=2;i<points.length;i++)ids.push(0,i-1,i)
  g.setIndex(ids);g.computeVertexNormals()
  place(g,0,0,0,1,1,1,col,0,0,0,lit)
 }
 function bake(){
  let g=new T.BufferGeometry()
  for(let [key,data,t] of [['position',xyz,3],['normal',norm,3],['color',rgb,3],['bright',em,1]])g.setAttribute(key,new T.Float32BufferAttribute(data,t))
  g.setIndex(idx);g.computeBoundingSphere()
  xyz=[];norm=[];rgb=[];em=[];idx=[]
  return new T.Mesh(g,finish)
 }
 function paint(w,h,fn){
  let e=document.createElement('canvas');e.width=w;e.height=h
  fn(e.getContext('2d'))
  const tex=new T.CanvasTexture(e);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return new T.MeshBasicMaterial({map:tex,alphaTest:.38})
 }
 const airfield=paint(1024,1024,g=>{
  g.translate(512,512);g.textAlign='center'
  const path=(r,b,col)=>{g.beginPath();g.arc(0,0,r,0,TAU);g.lineWidth=b;g.strokeStyle=col;g.stroke()}
  path(431,6,'#eefaff');path(337,11,'#ffc653');path(317,2,'#ffda85')
  g.setLineDash([24,16]);path(396,4,'#fffef3');g.setLineDash([])
  for(let i=0;i<48;i++){
   g.fillStyle=i%3?'#dcf7ff':'#ffc449'
   g.fillRect(-3,438,6,i%3?15:33);g.rotate(TAU/48)
  }
  g.fillStyle='#efffff'
  for(let p of [-1,1]){
   g.fillRect(p*104-25,-139,50,278)
   g.beginPath();g.moveTo(-57,p*205);g.lineTo(0,p*238);g.lineTo(57,p*205);g.lineTo(57,p*226)
   g.lineTo(0,p*260);g.lineTo(-57,p*226);g.fill()
  }
  g.fillRect(-104,-22,208,44)
  g.fillStyle='#f1fbff';g.font='bold 26px Arial'
  for(let i=0;i<4;i++){g.fillText('A E R O   •   B A Y',0,-356);g.rotate(pi/2)}
 })
 // Each lift front sits between two of the original tower ribs. Local
 // coordinates are crosswise, vertical and forward toward the concourse.
 const home=[0,2,1,3,5,4]
 const portals=[]
 for(let j=0;j<4;j++)portals.push({a:pi/12+j*pi/2,r:11.21,y:6.14-44,scale:1.11,base:true})
 for(let j of [-1,1])portals.push({a:-j*pi/2,r:-14.68,y:0,scale:.895,base:false})
 function trimAt(p){
   const {a,r,y,scale}=p,cs=c(a),sn=s(a)
   return (x,h,z,w,t,d,tint,lit=0)=>{
     x*=scale;h*=scale;z*=scale
     bar(cs*x+sn*(r+z),y+h,cs*(r+z)-sn*x,w*scale,t*scale,d*scale,tint,0,a,0,lit)
   }
 }
 function vestibule(p){
   const box=trimAt(p)
   if(p.base){
     // Glazed lobby recessed between the structural members.
     box(0,1.84,-.257,3.56,3.68,.535,navy)
     box(0,1.84,-.033,3.41,3.61,.127,steel)
   }else{
     // Two independent rooftop lift houses. The landing pattern and the
     // maintenance rail behind each cabin remain entirely unobstructed.
     box(0,1.91,-.98,4.17,3.82,1.99,white)
     box(0,1.77,-1.012,4.23,2.74,1.91,navy)
     box(0,3.63,-.94,4.26,.34,2.115,navy)
     box(0,3.76,-.94,4.29,.09,2.142,teal,.91)
     box(0,3.94,-.94,4.31,.24,2.164,white)
   }
 }
 function elevator(p){
   const box=trimAt(p)
   if(!p.base){
     for(let e of [-1,1]){
       box(e*2.11,1.94,-1.014,.042,2.28,1.64,0x23618b,.18)
       for(let z of [-1.54,-1.02,-.50])box(e*2.147,1.87,z,.039,1.78,.071,metal)
     }
     box(0,2.06,-1.996,3.57,2.26,.062,navy)
     for(let e=-3;e<4;e++)box(e*.436,2.05,-2.035,.2,1.55-.14*Math.abs(e),.025,e===0?gold:teal,.86)
   }
   box(0,1.373,.036,2.4,2.734,.11,dark)
   box(0,3.203,.091,3.57,.952,.189,dark)
   box(0,3.708,.189,3.61,.092,.64,white)
   box(0,3.65,.455,3.44,.052,.048,teal,.88)
   box(0,2.681,.169,2.39,.046,.06,teal,.66)
   box(0,.041,.233,2.31,.082,.515,metal)
   box(0,.083,.335,2.28,.02,.056,gold,.33)
   for(let j of [-1,1]){
     box(j*1.46,1.368,.056,.521,2.736,.142,white)
     box(j*1.653,1.465,.138,.061,2.44,.036,teal,.71)
     box(j*1.056,1.37,.163,.079,2.622,.098,metal)
     box(j*.512,1.365,.122,.984,2.552,.047,0x20577f,.14)
     box(j*.507,1.736,.15,.897,1.703,.023,0x0b364f,.26)
     box(j*.507,1.326,.168,.91,.15,.018,0x57c7e1,.38)
     box(j*.151,1.34,.184,.086,.051,.026,white)
     box(j*.507,.21,.157,.91,.126,.02,steel)
     box(j*1.428,1.384,.14,.257,.556,.071,navy)
     box(j*1.428,1.497,.182,.16,.135,.027,teal,.89)
     box(j*1.428,1.304,.182,.073,.069,.027,gold,.63)
   }
 }
 // One shared atlas serves all twelve terminals. The number on each
 // destination is derived from the route permutation used by flight().
 const signs=paint(1536,1152,g=>{
   g.textBaseline='middle';g.textAlign='center'
   for(let i=0;i<12;i++){
     const inner=i<6,index=i%6
     const color=inner?'#5affda':'#77ceff',code=(inner?'I':'O')+'0'+(index+1)
     const service='BAY '+(21+(inner?index:home.indexOf(index)))
     g.save();g.translate(i%4*384,Math.floor(i/4)*384)
     const label=(x,y,t,sz,width,ink)=>{
       g.fillStyle=ink;g.font='bold '+sz+'px "Microsoft YaHei",Arial,sans-serif';g.fillText(t,x,y,width)
     }
     for(let k=0;k<2;k++){
       g.save();g.translate(0,96*k)
       g.fillStyle='#09253b';g.fillRect(0,0,384,96)
       g.fillStyle=color;g.fillRect(4,5,376,4)
       g.fillStyle='#134866';g.fillRect(264,13,114,78)
       label(161,41,k?'升降大厅':inner?'中枢空港':'外环空港',39,183,'#ffffff')
       label(161,77,k?'GROUND FLOOR':service+'   /   LIFT',17,178,color)
       label(321,57,code,46,100,'#ffffff')
       g.translate(35,53);if(k)g.rotate(pi)
       g.fillStyle='#ffce71';g.fillRect(-4,-18,8,41)
       g.beginPath();g.moveTo(-21,-5);g.lineTo(0,-28);g.lineTo(21,-5)
       g.lineTo(15,1);g.lineTo(0,-15);g.lineTo(-15,1);g.fill();g.restore()
     }
     g.fillStyle='#122e47';g.fillRect(0,192,384,192)
     g.fillStyle=color;g.fillRect(6,198,372,12)
     label(192,267,service,78,320,'#fff')
     label(192,348,'A E R O    /    '+code,32,310,color)
     g.restore()
   }
 })
 // Preserve the printed layer on distant surfaces as the depth buffer coarsens.
 signs.polygonOffset=true;signs.polygonOffsetFactor=-1;signs.polygonOffsetUnits=-2
 function wayfinding(i){
   const pos=[],uv=[],tri=[]
   function label(p,w,h,y,z,tile,up=false){
     const {a,r,scale}=p,cs=c(a),sn=s(a)
     const k=pos.length/3
     for(let [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
       const x=(u-.5)*w*scale,b=(v-.5)*h
       const d=r+(z-(up?b:0))*scale
       pos.push(cs*x+sn*d,p.y+(y+(up?0:b))*scale,cs*d-sn*x)
       const row=Math.floor(i/4)*384+tile*96,span=tile===2?192:96
       uv.push((i%4*384+2+380*u)/1536,1-(row+2+(span-4)*(1-v))/1152)
     }
     tri.push(k,k+1,k+2,k,k+2,k+3)
   }
   for(let p of portals){
     label(p,3.412,.846,3.2,.204,p.base?0:1)
     if(!p.base)label(p,3.83,1.81,4.08,-.94,2,true)
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(tri)
   const mesh=new T.Mesh(geo,signs);mesh.name='空港导视 '+(i+1);return mesh
 }
 function airportGeometry(){
  // Layered terminal facade with glazed circulation floors and a suspended octagonal deck.
  disc(0,-26,0,10.5,44,steel)
  disc(0,-24,0,10.73,30,0x155580,.14)
  for(let j=0;j<11;j++)disc(0,-39+j*3.1,0,11.1,.51,j%3?metal:white)
  for(let j=0;j<12;j++){
   let a=TAU*j/12
   bar(10.65*s(a),-26,10.65*c(a),1.16,46,1.4,white,0,a)
   bar(11.37*s(a),-23,11.37*c(a),.35,28,.1,teal,0,a,0,.8)
   strut([10*s(a),-11,10*c(a)],[15.7*s(a),-1.8,15.7*c(a)],1.2,metal)
  }
  disc(0,-7.9,0,12.65,1.2,navy);disc(0,-7.3,0,12.6,.14,teal,.75)
  disc(0,-5.6,0,12.2,3,0x17528c,.18)
  for(let j=0;j<40;j++){
   let a=j*TAU/40
   bar(12.23*s(a),-5.58,12.23*c(a),.19,3.1,.22,white,0,a)
  }
  for(let [r,y,h,col,lit] of [[13,-3.94,.54,white],[14,-3.46,.51,steel],[15.5,-2.95,.57,navy],
   [17.2,-2.43,.58,white],[17.5,-1.95,.41,dark],[17.55,-1.7,.13,teal,.78],
   [17.5,-1.44,.44,dark],[17.86,-.84,.85,white],[17.4,-.21,.42,steel]]){
    place(bp,0,y,0,r,h,r,col,0,0,0,lit)
  }
  for(let p of portals)vestibule(p)
  return bake()
 }
 function trim(){
  for(let i=0;i<48;i++){
   let a=TAU*i/48, x=s(a),z=c(a)
   bar(17*x,-.11,17*z,2.09,.28,.49,i%2?gold:dark,0,a)
    bar(17.66*x,-.93,17.66*z,1.88,.58,.53,i%2?white:navy,0,a)
   if(i%2===0){
    bar(16.9*x,.11,16.9*z,1.03,.17,.35,teal,0,a,0,1.7)
    bar(17.38*x,-1.93,17.38*z,.8,.21,.65,amber,0,a,0,1.2)
   }
  }
  for(let j of [-1,1]){
   for(let i=0;i<8;i++){
    let a=(i-3.5)*.078, x=17.6*c(a)*j,z=17.6*s(a)
    bar(x,.53,z,.13,1.1,.13,metal)
    bar(x,1.06,z,.11,.09,1.48,white,0,-a*j)
    bar(x,.53,z,.09,.09,1.42,metal,0,-a*j)
   }
   for(let q of [-1,1]){
    let x=14.98*j,z=8.8*q
    bar(x,.5,z,.32,1,.32,navy);bar(x,1.15,z,.25,.33,.25,amber,0,0,0,4)
    for(let i=0;i<5;i++)bar(4.3*j,.04,(11.4+i*.94)*q,.24,.061,.5,lightBlue,0,0,0,4.82-i*.13)
   }
  }
  for(let p of portals)elevator(p)
  return bake()
 }
 const terminal=airportGeometry(),rail=trim()
 const deckMark=new T.Mesh(new T.PlaneGeometry(34,34),airfield);deckMark.rotation.x=-pi/2;deckMark.position.y=.024
 const ports=[]
 const polar=(a,r,h,lateral=0)=>new V(-870+r*c(a)+lateral*s(a),h,-r*s(a)+lateral*c(a))
 const innerPort=525,outerPort=1077.5,innerGate=678,outerGate=944
 for(let i=0;i<12;i++){
  const a=i%6*TAU/6,r=i<6?innerPort:outerPort,p=polar(a,r,44)
  const root=new T.Group(),detail=new T.Group()
  root.position.copy(p);root.rotation.y=a+(i<6?-pi/2:pi/2)
  root.name=(i<6?'中枢空港':'外环空港')+' '+(i%6+1)
  root.add(terminal.clone(),detail);detail.add(rail.clone(),deckMark.clone(),wayfinding(i));scene.add(root)
  ports.push({root,detail})
 }
 // Short-run tooling exists only on the close commuter model. All opaque
 // parts of a shell, including the passenger seats, remain in a single draw.
 const internals=new Map()
 function tube(a,b,r,col,lit=0,sides=8,end=r){
   const P=new V(...a),Q=new V(...b),center=P.clone().lerp(Q,.5),D=Q.sub(P),d=D.length()
   if(d<.00005)return
   const key=sides+'|'+end/r
   if(!internals.has(key))internals.set(key,new T.CylinderGeometry(end/r,1,1,sides))
   place(internals.get(key),center.x,center.y,center.z,r,d,r,col,new T.Quaternion().setFromUnitVectors(up,D.normalize()),0,0,lit)
 }
 // Transport a ring along the sampled curve, sharing the side vertices.
 // This avoids visible end caps and changes of gloss at adjoining beads.
 function curved(path,n,r,col,lit=0,m=6){
   const points=Array.from({length:n+1},(_,i)=>new V(...path(i/n)))
   const closed=points[0].distanceToSquared(points[n])<1e-10
   const base=xyz.length/3,tangent=new V(),normal=new V(),side=new V(),radial=new V(),axis=new V(),P=new V()
   colour.set(col)
   for(let j=0;j<=(closed?n-1:n);j++){
     const a=points[j===0?closed?n-1:0:j-1],b=points[j===n?n:j+1]
     tangent.subVectors(b,a).normalize()
     if(!j)axis.set(Math.abs(tangent.x)<.73?1:0,Math.abs(tangent.x)<.73?0:1,0)
     else axis.copy(normal)
     side.crossVectors(tangent,axis).normalize()
     normal.crossVectors(side,tangent).normalize()
     for(let k=0;k<m;k++){
       const a=TAU*k/m
       radial.copy(normal).multiplyScalar(c(a)).addScaledVector(side,s(a))
       P.copy(points[j]).addScaledVector(radial,r)
       xyz.push(P.x,P.y,P.z);norm.push(radial.x,radial.y,radial.z)
       rgb.push(colour.r,colour.g,colour.b);em.push(lit)
       if(j<n){
         const h=base+j*m,w=closed&&j===n-1?base:h+m,l=(k+1)%m
         idx.push(h+k,h+l,w+k,w+k,h+l,w+l)
       }
     }
   }
 }
 function stud(p,r,col,lit=0){
   place(bossGeo,p[0],p[1],p[2],r,r,r,col,0,0,0,lit)
 }
 const bossGeo=new T.SphereGeometry(1,6,4)
 function patch(nx,ny,sample,col,lit=0,flip=false,normal=null,pointed=false){
   const base=xyz.length/3
   colour.set(col)
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
     const a=i/nx,b=j/ny
     const P=sample(a,b)
     xyz.push(...P);rgb.push(colour.r,colour.g,colour.b);em.push(lit)
     if(normal)norm.push(...normal(a,b))
     else{
       const dx=new V(...sample(Math.min(1,a+.0001),b)).sub(new V(...sample(Math.max(0,a-.0001),b)))
       const dy=new V(...sample(a,Math.min(1,b+.0001))).sub(new V(...sample(a,Math.max(0,b-.0001))))
       const N=dx.cross(dy).normalize().multiplyScalar(flip?-1:1)
       if(N.lengthSq()<.5)N.set(Math.sign(P[0])||1,0,0)
       norm.push(N.x,N.y,N.z)
     }
     if(i&&j){
       const k=base+i+j*(nx+1),w=nx+1
       if(!pointed||i<nx)flip?idx.push(k,k-w,k-w-1):idx.push(k-w-1,k-w,k)
       flip?idx.push(k-w-1,k-1,k):idx.push(k,k-1,k-w-1)
     }
   }
 }
 // Rounded, stitched upholstery. Position, rotation and accent are baked
 // directly into the same buffer as the other non-moving cabin fittings.
 const seatShell=(()=>{
   const g=new T.BoxGeometry(1,1,1,4,4,4),p=g.attributes.position,n=g.attributes.normal
   for(let i=0;i<p.count;i++){
     const P=new V().fromBufferAttribute(p,i),center=P.clone().clampScalar(-.371,.371)
     const axis=P.sub(center).normalize()
     center.addScaledVector(axis,.129)
     p.setXYZ(i,center.x,center.y,center.z);n.setXYZ(i,axis.x,axis.y,axis.z)
   }
   return g
 })()
 function seat(x,y,z,crew=false){
   const cloth=crew?0x1d354b:0x224c64,trim=crew?0x3c5563:0xc4b294
   const cushion=(Y,Z,w,h,d,col,ax=0)=>place(seatShell,x,y+Y,z+Z,w,h,d,col,ax)
   bar(x,y+.177,z,.348,.341,.38,0x233344)
   cushion(.416,-.081,.683,.151,.593,cloth)
   cushion(.839,.226,.684,.917,.184,cloth,.158)
   cushion(1.301,.26,.491,.219,.228,trim,.11)
   bar(x,y+1.04,z+.166,.45,.031,.019,trim,.151)
   for(const side of [-1,1]){
     const a=x+.322*side
     bar(a,y+.608,z+.036,.062,.348,.078,steel,-.041)
     bar(a,y+.753,z-.028,.082,.066,.504,0x495c69,.031)
     tube([x+.267*side,y+.543,z+.074],[x+.267*side,y+1.21,z+.185],.015,trim,0,5)
     if(!crew)bar(a,y+.741,z-.278,.048,.022,.017,teal,0,0,0,.58)
   }
 }
 function airCabin(section,variant){
   // The flight deck is enclosed by an actual sill and rear bulkhead.
   // Its profile follows the two paired longitudinal rails of the nose.
   const seal=0x0e1c29,steelEdge=0x50616b,light=0xffe5b5
   withinCabin=true
   const sill=(j,s)=>{
     const [x,y,z]=section(j,0)
     return [s*(x-.117),2.18,z]
   }
   for(let j=2;j<6;j+=.25){
     face([sill(j,1),sill(j,-1),sill(j+.25,-1),sill(j+.25,1)],0x243640)
     for(const s of [-1,1]){
       const k=s<0?16:0
       face([section(j,k),section(j+.25,k),sill(j+.25,s),sill(j,s)],seal)
     }
   }
   for(let i=0;i<64;i++){
     const a=section(6,i/2),b=section(6,(i+1)/2)
     face([[0,2.52,-4.12],a,b],i<32?0x405369:0x273749)
   }
   bar(0,3.205,-4.136,.74,1.119,.067,0x233645)
   bar(0,3.379,-4.18,.576,.49,.042,0x0c1821)
   bar(0,3.803,-4.205,.578,.037,.052,light,0,0,0,.83)
   bar(0,2.429,-5.195,.276,.494,1.407,0x324650)
   bar(0,2.697,-5.218,.248,.049,1.249,seal)
   for(let i=0;i<4;i++){
     const z=-5.621+i*.121
     bar(0,2.731,z,.212,.021,.087,0x324444)
     bar(0,2.746,z,.179,.013,.061,0x71b3bf,0,0,0,.43)

   }
   for(const sign of [-1,1]){
     const x=.652*sign
     seat(x,2.18,-4.62,true)
     bar(x,2.309,-5.679,.811,.26,.419,seal)
     bar(x,2.371,-5.194,.091,.383,.153,steelEdge,-.17)
     for(const d of [-1,1]){

       bar(x+.166*d,2.237,-5.293,.154,.064,.212,steelEdge,-.39)
       bar(x+.166*d,2.284,-5.311,.112,.031,.077,seal,-.39)
     }
     bar(.056*sign,2.784,-4.857,.034,.143,.06,steelEdge,-.24)
     bar(.056*sign,2.852,-4.875,.078,.035,.116,sign===1?gold:dark,-.24)
     place(seatShell,x,2.577,-5.608,.996,.323,.599,seal,.042)
     place(seatShell,x,2.773,-5.631,.841,.269,.341,steelEdge,-.187)
     bar(x,2.743,-5.445,.646,.183,.025,seal,-.186)
     bar(x,2.751,-5.431,.547,.138,.017,0x4da1b5,-.181,0,0,.39)
     for(let j=0;j<5;j++){
       bar(x-.245+j*.12,2.878,-5.629,.083,.029,.146,j===2?gold:lightBlue,-.158,0,0,.61)
     }
     tube([x,2.518,-5.14],[x,2.956,-5.22],.038,seal)
     tube([x-.157,2.911,-5.237],[x+.157,2.911,-5.237],.046,seal)
     for(const j of [-1,1])tube([x+j*.142,2.907,-5.226],[x+j*.176,3.069,-5.226],.041,0x2c3e46)
     // Pads sit directly on the moving windscreen rather than a flat card.
     withinCabin=false
     const blade=t=>section(2.326+.37*t,sign>0?1.52+t*5.19:14.48-t*5.19,.051)
     const mount=section(2.034,sign>0?2.92:13.08,.052)
     tube(section(1.926,sign>0?2.92:13.08,.021),mount,.035,metal)
     tube(mount,blade(.53),.024,seal)
     curved(blade,10,.019,seal,0,6);stud(mount,.053,steelEdge)
     withinCabin=true
     // Pair of recessed demisters at the lower edge of the windshield.
     for(let k=0;k<3;k++)bar(sign*(.657+.124*k),2.734,-5.816,.088,.022,.078,dark,.1)
     // The two consoles close the roots of the low wings below the sill.
     bar(sign*1.391,2.318,-4.848,.241,.274,1.442,0x243342)
     bar(sign*1.389,2.461,-4.837,.26,.039,1.423,steelEdge)
     bar(sign*1.326,2.488,-4.813,.113,.018,.424,seal)
     for(let k=0;k<6;k++)bar(sign*1.329,2.513,-4.976+.056*k,.072,.041,.032,k===3?gold:steel)
     bar(sign*1.296,2.573,-5.325,.16,.35,.475,seal)
     for(let k=0;k<4;k++)bar(sign*1.297,2.759,-5.458+.085*k,.113,.027,.038,k===1?amber:metal,.1,0,0,k===1?.57:0)
   }
   const deck=1.561
   bar(0,deck,-.465,2.93,.122,6.419,0x303c4a)
   for(const z of [-3.745,2.742]){
     for(let j=0;j<32;j++){
       const a=section(7,j),b=section(7,j+1)
       face([[0,2.52,z],[a[0],a[1],z],[b[0],b[1],z]],0x596b73)
     }
     const side=z<0?1:-1
     bar(0,2.471,z+side*.03,.744,1.695,.054,navy)
     bar(0,2.8,z+side*.063,.6,.592,.04,0x162e3f)
     bar(0,3.487,z+side*.079,.81,.045,.044,light,0,0,0,.79)

   }
   for(const side of [-1,1]){
     bar(side*.411,deck+.065,-.495,.033,.019,6.27,0xcdc8ac)
     bar(side*1.412,2.321,-.495,.389,.074,6.49,0x455360)
     bar(side*1.483,2.176,-.495,.21,.255,6.49,0x2f3e45)
     bar(side*1.248,3.624,-.48,.426,.119,6.36,0xf1dfba)
     bar(side*1.278,3.551,-.48,.069,.028,6.09,light,0,0,0,1.2)
     for(const z of [-3.04,-1.81,.65,1.88])seat(.981*side,1.61,z+.014)
     for(const z of [-2.27,1.23]){
       place(seatShell,side*1.218,3.756,z,.321,.146,.626,side<0?0x8a5d46:0x445e58)
       for(const k of [-1,1])bar(side*1.218,3.759,z+.202*k,.329,.155,.031,0xceb18a)
       bar(side*1.048,3.755,z,.055,.038,.141,0x4d4337)
     }
     tube([1.385*side,1.634,-1.121],[1.385*side,3.59,-1.121],.028,steelEdge)
     // Map sleeve, two folded timetable slips and the metal lips of each sill.
     for(const z of [-3.04,-1.81,.65,1.88]){
       bar(side*1.502,2.355,z,.241,.037,.858,metal)
       bar(side*1.438,2.375,z,.112,.012,.783,seal)
       bar(side*.971,2.334,z+.342,.482,.231,.036,0x304651,.133)
       bar(side*.947,2.447,z+.334,.275,.127,.021,0xeed6ab,.13)
       bar(side*1.034,2.461,z+.353,.122,.091,.02,0x87bcc7,.128)
     }
     bar(.614*side,1.645,-.57,.051,.031,.927,light,0,0,0,.42)
     if(variant===2)bar(.836*side,3.962,-.36,.043,.074,4.6,teal,0,0,0,.35)
   }
   withinCabin=false
 }
 // Lofted commuter hull. The canopy, belly, and sill share the same cross-sections.
 function fuselage(accent,variant,fine){
  const ribs=[
   [-7.7,.09,.10,2.08],[-7.48,.64,.42,2.11],[-7.01,1.06,.77,2.19],
   [-6.44,1.34,1.06,2.31],[-5.38,1.57,1.44,2.47],[-4.64,1.65,1.54,2.51],
   [-4.12,1.72,1.57,2.52],[-3.76,1.76,1.58,2.52],[2.76,1.76,1.58,2.52],
   [3.61,1.64,1.51,2.53],[4.92,1.37,1.23,2.62],[5.95,1.05,.82,2.72],
   [6.86,.53,.36,2.83],[7.03,.18,.14,2.83]
  ]
  const paneKit=fine?airWindowKit(T,scene):null
  // Axial loft with monotonic cubic derivatives at each ring. The cylinder
  // between the cabin ends is kept straight so all ten windows are flush.
  function rail(j,col){
    const i=clamp(Math.floor(j),0,ribs.length-2),f=j-i
    const A=ribs[i],B=ribs[i+1]
    if(!col||i===7)return mix(A[col],B[col],f)
    const slope=k=>{
      if(k===7||k===8)return 0
      const a=ribs[Math.max(0,k-1)],b=ribs[k],d=ribs[Math.min(k+1,ribs.length-1)]
      const e=(b[col]-a[col])/(b[0]-a[0]||1),h=(d[col]-b[col])/(d[0]-b[0]||1)
      return !k?h:k===ribs.length-1?e:e*h<=0?0:2*e*h/(e+h)
    }
    const dz=B[0]-A[0]
    return mix(A[col],B[col],f*f*(3-2*f))+f*(1-f)*dz*((1-f)*slope(i)-f*slope(i+1))
  }
  const rounded=x=>Math.sign(x)*Math.pow(Math.abs(x),.69)
  const shell=(j,k,offset=0)=>{
    const a=k*TAU/32
    return [(rail(j,1)+offset)*rounded(c(a)),rail(j,3)+(rail(j,2)+offset)*rounded(s(a)),rail(j,0)]
  }
  function direction(j,k){
    const q=new V(...shell(j,k+.003)).sub(new V(...shell(j,k-.003)))
    const p=new V(...shell(Math.min(13,j+.003),k)).sub(new V(...shell(Math.max(0,j-.003),k)))
    return q.cross(p).normalize().toArray()
  }
  const panel=(i,k,len,style,z0=i,z1=i+1)=>{
    const n=(i===7?1:fine?3:1)
    patch(fine?2:1,n,(u,v)=>shell(mix(z0,z1,v),k+u*len),style[0],style[1],false,
        (u,v)=>direction(mix(z0,z1,v),k+u*len))
  }
  for(let i=0;i<ribs.length-1;i++){
   for(let k=0;k<32;k++){
    const frontGlass=i>=2&&i<6&&k<=15
    if(fine&&frontGlass)continue
    if(fine&&i===7&&(k<3||k>=29||k>=13&&k<19))continue
    const trim=i===9||i===10
    let color=k>20&&k<27?navy:k>=17&&k<=30?accent:k===16||k===31?gold:white
    if(k===20||k===27)color=metal
    if(frontGlass)color=0x0e3754
    if(k<=15&&trim)color=k>=4&&k<=11?accent:white
    if(i===0||i===12)color=dark
    if(fine&&variant===2&&i===7&&k>=6&&k<10){
      panel(i,k,1,[color,0],7,7+.99/6.52)
      panel(i,k,1,[color,0],7+5.841/6.52,8)
    }else panel(i,k,1,[color,frontGlass?.15:0])
   }
  }
  if(fine){
    paneKit.panel(56,20,(u,v)=>shell(2+4*v,16*u))
    airCabin(shell,variant)
    // Raised aluminium beads, black rubber seals and fastening heads stay
    // separate from the continuous normal field of the pressure glazing.
    for(const k of [0,3,8,13,16]){
      const w=k===8?.061:k===3||k===13?.025:.042
      curved(t=>shell(2+4*t,k,.009),16,w,0x0f2131)
      if(k===8||k===0||k===16)curved(t=>shell(2+4*t,k,w+.01),16,.012,0x8b9ca3,0,5)
    }
    for(const j of [2,6]){
      curved(u=>shell(j,u*16,.008),40,.052,0x0d1d2a)
      curved(u=>shell(j,u*16,.053),40,.019,0x5a6a71,0,5)
      for(let k=.5;k<16;k+=.75)stud(shell(j,k,.075),.019,metal)
    }
    for(const j of [1.45,6.92,8.119,9,10,11]){
      const end=j===9||j===10?.016:.007
      curved(u=>shell(j,u*32,.003),64,end,j===10?white:steel,0,4)
    }
  }else{
    for(const k of [0,3,8,13,16])curved(t=>shell(2+4*t,k,.014),4,k===8?.054:.035,navy,0,4)
    for(const j of [2,6])curved(t=>shell(j,t*16,.013),16,.035,navy,0,4)
  }
  if(variant===2){
   // A panoramic roof with shallow glass ribs on the green sightseeing line.
   const cap=(z,a,u=0)=>[(1.14+u)*c(a),3.819+(1.165+u)*s(a),z]
   if(fine)paneKit.panel(42,6,(u,v)=>cap(mix(-2.77,2.081,v),u*pi))
   for(let k=0;k<14;k++){
     const a=k*pi/14,b=a+pi/14
     if(!fine)face([cap(-2.77,a),cap(-2.77,b),cap(2.081,b),cap(2.081,a)],0x155d7d,.15)
     for(const [z,q] of [[-2.77,-3.72],[2.081,2.991]])
       face([cap(z,a),cap(z,b),[0,4.034,q]],k%4===0?accent:steel,.074)
   }
   for(const z of [-2.771,-1.558,-.346,.866,2.082]){
     curved(u=>cap(z,u*pi,.011),fine?28:14,.044,steel,0,fine?6:4)
     if(fine)curved(u=>cap(z,u*pi,.051),28,.016,white,0,4)
   }
   for(let j of [-1,1])bar(j*1.133,3.823,-.344,.143,.207,4.931,accent)
   bar(0,4.998,-.344,.182,.058,4.931,teal,0,0,0,.76)
   disc(0,5.059,.55,.291,.111,navy);disc(0,5.177,.55,.163,.14,amber,4.5)
  }else{
   disc(0,4.11,.55,.36,.11,metal);disc(0,4.19,.55,.215,.12,amber,4.5)
   for(let i=0;i<6;i++)bar(0,4.058,1.2+i*.2,.81,.14,.11,steel,.22)
   bar(0,4.12,-2.2,.4,.105,1.9,navy);bar(0,4.18,-2.2,.17,.044,1.46,lightBlue,0,0,0,.6)
  }
  for(let sign of [-1,1]){
   let X=x=>x*sign
   if(variant===1){
     // Long twin pontoons and a high connecting tailplane distinguish the
     // amphibious harbour shuttle. Floats sit outside the retracting wheels.
     const shell=new T.SphereGeometry(1,20,10)
     place(shell,X(2.687),.95,-.238,.599,.477,5.85,navy)
     place(shell,X(2.687),1.126,-.261,.617,.362,5.84,white)
     place(shell,X(2.687),1.011,-.311,.649,.168,5.835,accent)
     for(let z of [-2.52,.52,2.411]){
       strut([X(1.28),1.719,z],[X(2.692),1.265,z-.112],.228,steel)
       strut([X(1.36),1.715,z+.228],[X(2.59),1.308,z+.123],.097,gold)
     }
     bar(X(2.671),1.485,.27,.461,.099,4.34,accent)
     for(let j=0;j<10;j++)bar(X(2.666),1.543,-1.611+.403*j,.394,.034,.074,white)
     place(shell,X(2.68),1.149,-5.99,.181,.103,.221,lightBlue,0,0,0,.93)
     bar(X(.834),5.452,6.417,1.747,.141,.674,white)
     bar(X(.839),5.459,6.761,1.762,.126,.089,accent)
   }
   // The longitudinal window strip is cut out of the shell. Rebuild the
   // margins, roll an elastomer gasket into the reveal and glaze only the
   // aperture. A centred sliding door clears both sets of wing roots.
   const point=(y,z,off=0)=>{
     const x=1.76*Math.pow(1-Math.pow(Math.abs((y-2.52)/1.58),2/.69),.69/2)
     return [X(x+off),y,z]
   }
   if(fine){
     const side=(low,high,A,B,col,offset=0,steps=4)=>{
       patch(steps,1,(u,v)=>point(mix(low,high,u),mix(A,B,v),offset),col,0,sign<0)
     }
     const bottom=shell(7,29)[1],top=shell(7,3)[1],low=2.342,high=3.425
     side(bottom,1.918,-3.76,2.76,accent,0,6)
     side(1.918,1.989,-3.76,2.76,gold,0,1)
     side(1.989,low,-3.76,2.76,white,0,4)
     side(low,high,-3.76,-3.611,white)
     side(high,top,-3.76,2.76,white)
     const cell=(z,w,right)=>{
       // Three rolled layers and the glass share exactly the same corner
       // samples at each radius, including the depth of the outer wall.
       function edge(u,t){
         const R=.194-t*.574
         u=.5-.5*c(pi*u)
         const h=high-low-2*t
         const y=low+t+h*u,dy=Math.max(0,R-h*Math.min(u,1-u))
         const width=w-t-R+Math.sqrt(Math.max(0,R*R-dy*dy))
         return [y,width]
       }
       const profile=[0,.035,.078,.11],lift=[0,.038,.046,.027],seal=[steel,0x091828,0x0d2032]
       for(const r of [-1,1]){
         // Corners outside the outer seal belong to the bright body.
         for(const m of [0,1]){
           patch(7,1,(a,b)=>{
             const [y,w0]=edge(m+(m?-1:1)*a*(7/24),0)
             return point(y,z+r*mix(w0,w,b))
           },white,0,(r*sign*(m?-1:1))<0,null,true)
         }
         for(let i=0;i<3;i++){
           const e=(a,b)=>{
             const [y0,w0]=edge(a,profile[i]),[y1,w1]=edge(a,profile[i+1])
             return point(mix(y0,y1,b),z+r*mix(w0,w1,b),mix(lift[i],lift[i+1],b))
           }
           patch(24,1,e,seal[i],0,r*sign>0)
           patch(1,1,(a,b)=>{
             const [y0,w0]=edge(r>0?1:0,profile[i]),[y1,w1]=edge(r>0?1:0,profile[i+1])
             return point(mix(y0,y1,b),z+(a*2-1)*mix(w0,w1,b),mix(lift[i],lift[i+1],b))
           },seal[i],0,r*sign<0)
         }
         for(let h of [.17,.5,.83]){
           const [y,b]=edge(h,.036)
           stud(point(y,z+r*b,.046),.016,0x9aafb6)
         }
       }
       paneKit.panel(24,3,(a,b)=>{
         const [y,q]=edge(a,.11)
         const lens=.012*Math.sin(a*pi)*Math.sin(b*pi)
         return point(y,z+(b*2-1)*q,.027+lens)
       },sign<0)
       side(low,high,z+w,right,white,0,12)
     }
     for(let i=0;i<5;i++){
       const z=-3.04+1.23*i
       cell(z,.571,i<4?z+1.23-.571:2.76)
     }
     // An inset door, tread and telescopic hand grip per side. A narrow
     // black rubber seam runs around the complete perimeter.
     for(const z of [-1.196,.036]){
       curved(t=>point(mix(1.495,3.639,t),z,.016),16,.012,0x384653)
       curved(t=>point(mix(1.52,3.601,t),z+.026,.017),16,.009,metal)
       for(const y of [1.81,3.426]){
         const p=point(y,z,.03)
         bar(...p,.049,.124,.084,steel)
         stud(point(y,z,.064),.021,metal)
       }
     }
     for(const y of [1.495,3.639]){
       tube(point(y,-1.196,.021),point(y,.036,.021),.013,0x283946)
     }
     for(const z of [-3.643,2.559]){
       curved(t=>point(mix(1.45,3.65,t),z,.012),16,.009,0x5a7079)
       for(let i=0;i<10;i++)stud(point(1.61+i*.21,z,.029),.015,metal)
     }
     bar(X(1.559),1.456,-.58,.239,.113,1.216,navy)
     bar(X(1.679),1.464,-.58,.018,.036,1.089,lightBlue,0,0,0,.59)
     bar(...point(2.212,-.208,.013),.064,.118,.324,navy)
     bar(...point(2.214,-.201,.047),.061,.047,.217,metal)
     for(let y of [2.093,2.225,2.357])stud(point(y,.143,.019),.028,y>2.3?teal:metal,y>2.3?.46:0)
   }else{
     for(let z of [-3.04,-1.81,-.58,.65,1.88]){
       for(let [w,top,low,off,col,light] of [[.567,3.403,2.334,.046,navy,0],[.477,3.331,2.413,.062,0x15324d,.15]]){
         patch(4,1,(a,b)=>point(mix(low,top,a),z+(b*2-1)*w,off),col,light,sign<0)
       }
     }
   }
   // Swept gull planes with a contrasting leading edge and inset trailing flaps.
   function span(x1,x2,y1,y2,z1,z2,w1,w2,h1,h2,col){
    let pt=(i,u,d)=>[X(i?x2:x1),(i?y2:y1)+(i?h2:h1)*u,(i?z2:z1)+(i?w2:w1)*d]
    for(let e of [-1,1]){
     face([pt(0,e,-1),pt(1,e,-1),pt(1,e,1),pt(0,e,1)],col)
     face([pt(0,-1,e),pt(1,-1,e),pt(1,1,e),pt(0,1,e)],e===1?metal:navy)
    }
    face([pt(1,-1,-1),pt(1,-1,1),pt(1,1,1),pt(1,1,-1)],navy)
   }
   for(let j of [-1,1]){
    let z=j<0?-2.94:3.08,y=j<0?1.95:3.32
    const fore=j<0
    const rootZ=z+(fore?-.741:.456),rootW=fore?1.11:.91
    const join=3.162
    const rootX=fore?1.454:1.281
    span(rootX,join,y,y+.34,rootZ,z,rootW,.495,.294,.184,white)
    span(1.88,3.125,y+.103,y+.285,fore?z+.568:z+1.172,z+.649,.16,.16,.099,.084,accent)
    strut([X(1.477),y+.214,rootZ-rootW+.129],[X(3.145),y+.46,z-.474],.101,accent)
    strut([X(1.731),y+.305,rootZ-rootW+.287],[X(3.105),y+.531,z-.425],.031,gold)
    // The fixed wing ends at the trunnion. Only the bearing collar reaches
    // the moving nacelle; the inner disk is free through the entire tilt.
    const A=(t,dy=0,dz=0)=>[X(t),y+.34+dy,z+dz]
    tube(A(2.77),A(3.237),.385,steel,0,20,.352)
    tube(A(3.227),A(3.362),.379,gold,0,20,.379)
    tube(A(3.351),A(3.675),.323,dark,0,20,.267)
    tube(A(3.674),A(3.722),.269,metal,0,20)
    tube(A(3.718),A(3.886),.202,steel,0,20)
    if(fine){
      for(let i=0;i<3;i++){
        tube(A(3.397+i*.085),A(3.438+i*.085),.338-.014*i,metal,0,18)
      }
      for(let i=0;i<10;i++){
        const a=TAU*i/10
        tube(A(3.019,.36*s(a),.36*c(a)),A(3.172,.351*s(a),.351*c(a)),.027,dark,0,6)
        tube(A(3.065,.375*s(a),.375*c(a)),A(3.155,.362*s(a),.362*c(a)),.015,metal,0,6)
      }
      // Inspection covers and painted leading edge.
      for(let i=0;i<6;i++){
        const x=1.892+.11*i,k=(x-rootX)/(join-rootX)
        const z0=mix(rootZ,z,k),YY=mix(y+.294,y+.524,k)
        bar(X(x),YY+.008,z0+.131,.043,.013,.33,steel,0,0,.111*sign)
      }
      for(const side of [-1,1]){
        const a=X(1.839),d=X(2.886),p=side*.36
        strut([a,y+.383,mix(rootZ,z,.339)+p],[d,y+.503,mix(rootZ,z,.865)+p],.014,metal)
      }
    }
   }
   span(.54,3.72,2.91,3.43,5.01,6.38,.89,.39,.19,.08,white)
   // Canted twin tail fins and anti-collision stripes.
   let fin=(u,z,d=0)=>[X(1.09+(variant===2?1.82:.62)*u+d),3.12+(variant===2?1.77:2.32)*u,z]
   for(let d of [-.085,.085]){
    face([fin(0,3.65,d),fin(0,6.48,d),fin(1,6.91,d),fin(1,6.10,d)],white)
    face([fin(.32,4.43,d*1.08),fin(.32,6.62,d*1.08),fin(.82,6.83,d*1.08),fin(.82,5.66,d*1.08)],accent)
    face([fin(.77,5.54,d*1.13),fin(.77,6.81,d*1.13),fin(.82,6.83,d*1.13),fin(.82,5.66,d*1.13)],gold)
   }
   strut(fin(1,6.10),fin(0,3.65),.17,navy)
   strut(fin(1,6.91),fin(0,6.48),.13,metal)
   strut(fin(1,6.10),fin(1,6.91),.17,teal,.8)
   // A small winged crest inlaid in each tailplane.
   for(let d of [-.106,.106]){
    face([fin(.46,5.22,d),fin(.72,5.94,d),fin(.48,6.15,d)],white)
    face([fin(.46,6.21,d),fin(.72,6.03,d),fin(.46,6.49,d)],lightBlue,.42)
   }
   strut([X(3.54),3.52,6.07],[X(3.54),3.52,6.65],.103,sign<0?amber:teal,1.15)
   for(let z of [4.34,4.53,4.72,4.91,5.10]){
    bar(X(1.55-(z-4.3)*.34),2.64,z,.092,.41,.096,navy,0,-sign*.31,.23)
   }
   bar(X(.69),2.12,-7.31,.615,.18,.14,navy,0,-sign*.51)
   bar(X(.715),2.12,-7.39,.46,.091,.095,0xfbfde4,0,-sign*.51,0,1.33)
   bar(X(.56),2.81,6.79,.31,.097,.18,amber,0,sign*.51,0,1.5)
  }
  face(Array.from({length:32},(_,k)=>shell(0,k)),navy)
  face(Array.from({length:32},(_,k)=>shell(13,k)),navy)
  place(wheel,0,2.82,6.98,.296,.31,.296,steel,pi/2)
  place(wheel,0,2.82,7.14,.24,.04,.24,metal,pi/2)
  place(wheel,0,2.82,7.17,.179,.04,.179,teal,pi/2,0,0,1.16)
  place(wheel,0,2.82,7.19,.082,.05,.082,navy,pi/2)
  if(fine){
    for(const side of [-1,1]){
      for(let i=0;i<4;i++)tube([side*.896,4.068,1.132+i*.279],[side*1.093,3.897,1.126+i*.279],.017,steel)
      // Keep the weathered rubbing strip straight under all ten windows.
      tube([side*1.513,1.399,-3.704],[side*1.513,1.399,2.729],.026,metal)
    }
  }
  return {hull:bake(),glass:fine?paneKit.finish('蓝流 · 前风挡与十扇客窗'):null}
 }
 function rim(fine=false){
   const edge=[[1.34,-.34],[1.56,-.29],[1.63,-.21],[1.65,.05],[1.65,.18],[1.54,.325],[1.37,.325],[1.28,.23],[1.28,-.21],[1.34,-.34]]
   const mats=[navy,metal,white,navy,white,gold,metal,dark,metal]
   for(let i=0;i<mats.length;i++){
     const [r,y]=edge[i],[R,Y]=edge[i+1]
     patch(fine?72:32,1,(a,b)=>[mix(r,R,b)*c(a*TAU),mix(y,Y,b),mix(r,R,b)*s(a*TAU)],mats[i],0,true)
   }
   ring(0,.118,0,1.662,.04,teal,1.01);ring(0,-.24,0,1.29,.042,lightBlue,.7)
   if(fine){
     for(let j=0;j<32;j++){
       const a=TAU*j/32,q=c(a),l=s(a)
       tube([1.434*l,.321,1.434*q],[1.434*l,.343,1.434*q],.024,0x4f5e64,0,6)
       if(j%4===1)bar(1.501*l,.331,1.501*q,.151,.016,.027,dark,0,a)
     }
     for(let j=0;j<3;j++)ring(0,-.096+.061*j,0,1.278,.011,j===2?metal:steel)
   }
   for(let k=0;k<4;k++){
     let a=k*pi/2
     bar(1.59*s(a),0,1.59*c(a),.598,.592,.239,steel,0,a)
     bar(1.69*s(a),.13,1.69*c(a),.366,.171,.131,white,0,a)
     bar(.75*s(a),-.182,.75*c(a),.118,.16,1.17,steel,0,a)
     if(fine){
       bar(1.729*s(a),-.086,1.729*c(a),.401,.144,.105,dark,0,a)
       for(let i=-1;i<=1;i++)bar(1.792*s(a)+.121*i*c(a),-.073,1.792*c(a)-.121*i*s(a),.079,.041,.016,metal,.04,a)
       tube([.317*s(a),-.24,.317*c(a)],[1.28*s(a),-.21,1.28*c(a)],.047,metal)
     }
   }
   disc(0,.026,0,.33,.55,navy);disc(0,.284,0,.282,.095,white);disc(0,.355,0,.141,.057,teal,1)
   if(fine){
     disc(0,.324,0,.271,.024,0x90a7aa)
     disc(0,.346,0,.214,.032,dark)
     for(let j=0;j<8;j++)disc(.247*s(j*pi/4),.347,.247*c(j*pi/4),.019,.021,steel)
   }
   return bake()
 }
 function fan(fine=false){
   for(let j=0;j<8;j++){
     const theta=j*TAU/8
     if(fine){
       const wing=(u,w,d=0)=>{
         const angle=theta+.087*u*u
         const r=.301+.934*u,b=(w-.5)*(.133+.157*s(pi*u)+.071*u)
         return [r*s(angle)+b*c(angle),.072+.046*(w-.5)+.051*s(w*pi)+d,r*c(angle)-b*s(angle)]
       }
       for(const [a,b,col] of [[0,.893,j%2?steel:0x56718a],[.893,.943,navy],[.943,1,gold]]){
         patch(a?1:5,3,(u,v)=>wing(mix(a,b,u),v),col)
       }
       patch(1,3,(u,v)=>wing(1,v,-u*.034),gold)
       patch(6,1,(u,v)=>wing(u,0,-v*.021),metal)
     }else{
       bar(.742*s(theta),.092,.742*c(theta),.196,.053,.935,j%2?steel:metal,.013,theta+.22,.23)
       bar(1.156*s(theta+.08),.09,1.156*c(theta+.08),.192,.05,.098,gold,.013,theta+.22,.23)
     }
   }
   return bake()
 }
 function undercarriage(fine=false){
   for(const sign of [-1,1])for(const q of [-1,1]){
     const x=(q>0?1.58:1.02)*sign,z=q>0?2.63:-3.95
     tube([x*.64,.05,z-.21],[x,-1.23,z],.094,steel)
     tube([x*.7,-.14,z+.57],[x,-1.12,z],.062,metal)
     const damper=(t,d=0)=>[x*(.64+.36*t),.05-1.28*t,z-.21+.21*t+d]
     tube(damper(.17),damper(.65),.153,white,0,12)
     tube(damper(.61),damper(.691),.163,gold,0,12)
     tube(damper(.695),damper(.871),.112,metal,0,12)
     if(fine){
       for(let i=0;i<4;i++)tube(damper(.68+.038*i),damper(.701+.038*i),.124,steel,0,12)
       for(const d of [-1,1])tube([x+.124*d,-1.23,z],[x+.151*d,-.93,z-.076],.038,0x3c505a)
       const edge=[[.204,-.126],[.254,-.112],[.291,-.087],[.305,-.054],[.305,.054],[.291,.087],[.254,.112],[.204,.126]]
       for(let j=1;j<edge.length;j++)patch(24,1,(a,b)=>{
         const r=mix(edge[j-1][0],edge[j][0],b)
         return [x+mix(edge[j-1][1],edge[j][1],b),-1.21+r*c(a*TAU),z+r*s(a*TAU)]
       },j===4?0x10151b:0x19212a)
       for(const d of [-1,1]){
         for(let i=0;i<6;i++){
           const yy=-1.21+.119*c(i*pi/3),zz=z+.119*s(i*pi/3)
           tube([x+d*.119,yy,zz],[x+d*.149,yy,zz],.021,dark,0,6)
         }
       }
     }else place(wheel,x,-1.21,z,.305,.227,.305,dark,0,0,pi/2)
     place(wheel,x,-1.21,z,.213,.249,.213,0x313b40,0,0,pi/2)
     place(wheel,x,-1.21,z,.166,.271,.166,metal,0,0,pi/2)
     place(wheel,x,-1.21,z,.081,.289,.081,steel,0,0,pi/2)
   }
   return bake()
 }
 const fanHousing=rim(),rotors=fan(),gear=undercarriage()
 const highHousing=rim(true),highRotor=fan(true),highGear=undercarriage(true)
 const shades=[0x0e7ac5,0xe95c42,0x008990]
 const hulls=shades.map((accent,i)=>fuselage(accent,i,true))
 const mediumHulls=shades.map((accent,i)=>fuselage(accent,i,false).hull)
 const fanBlur=new T.Mesh(new T.RingGeometry(.33,1.246,32),new T.MeshBasicMaterial({color:0xa1f7ff,transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide}))
 fanBlur.rotation.x=-pi/2;fanBlur.position.y=.12
 // Small silhouette used beyond a few blocks, using the same span and deck height.
 const farHulls=shades.map((tint,variant)=>{
  place(new T.SphereGeometry(1,10,6),0,2.4,0,1.83,1.63,7.76,white)
  bar(0,1.69,.13,2.96,.99,10.13,tint)
  bar(0,2.84,-5.36,2.38,.94,2.83,navy)
  if(variant===1){
    for(let q of [-1,1])place(new T.SphereGeometry(1,8,5),q*2.681,1.013,-.261,.638,.498,5.81,tint)
    bar(0,5.243,6.234,3.55,.174,.741,white)
  }
  if(variant===2)place(new T.SphereGeometry(1,10,6),0,3.756,-.424,1.139,1.26,3.26,0x2192bc)
  for(let j of [-1,1]){
   bar(0,2.93+.68*j,3*j,10.51,.37,1.79,white)
   for(let k of [-1,1])place(new T.CylinderGeometry(1,1,1,8),k*5.51,2.93+.68*j,3*j,1.59,.57,1.59,steel)
   bar(j*1.31,4,5.43,.18,2.38,1.55,tint,.56,0,-j*.22)
   bar(j*5.9,2.83,-3,.95,.37,.95,teal,0,0,0,.96)
  }
  return bake()
 })
 const shadowTex=(()=>{
  const cv=document.createElement('canvas');cv.width=cv.height=512
  const g=cv.getContext('2d')
  function shadow(x,z,w,d,a){
    g.save()
    g.translate(256+512*x/15.5,256+512*z/18.2)
    g.scale(w*512/15.5,d*512/18.2)
    const grad=g.createRadialGradient(0,0,0,0,0,1)
    for(const [p,v] of [[0,a],[.48,a*.81],[.81,a*.31],[1,0]])grad.addColorStop(p,'rgba(4,18,29,'+v+')')
    g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore()
  }
  shadow(0,-.234,6.8,8.926,.398)
  shadow(0,-.52,3.871,8.441,.721)
  shadow(0,-.638,2.48,7.511,.473)
  for(const s of [-1,1])for(const j of [-1,1]){
    const x=(j>0?1.58:1.02)*s,z=j>0?2.63:-3.95
    shadow(s*5.51,j>0?3.08:-2.94,2.184,2.247,.431)
    shadow(s*2.471,j>0?3.357:-3.22,2.538,1.266,.404)
    shadow(x,z,.495,.726,.737);shadow(x,z,.266,.305,.913)
  }
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace
  return tex
 })()
 function shuttle(i){
   const root=new T.Group(),body=new T.Group(),distant=farHulls[i%3].clone(),legs=highGear.clone()
   const hull=hulls[i%3].hull.clone(),glass=hulls[i%3].glass.clone()
   root.name='BAY-'+(21+i);hull.name='蓝流 · 通勤飞船'
   hull.userData.travels=true
   root.add(body,distant);body.add(hull,legs,glass)
   legs.position.y=1.539
  const drives=[]
  for(let j of [-1,1]){
   for(let q of [-1,1]){
    const fan=highHousing.clone(),spin=highRotor.clone(),blur=fanBlur.clone()
    fan.position.set(j*5.51,q<0?2.29:3.66,q<0?-2.94:3.08)
    fan.add(spin,blur);body.add(fan);drives.push({fan,spin,blur,j,q})
   }
  }
   // Both registrations are one curved mesh. No flat placard floats away
   // from the round body at a glancing camera angle.
   const decal=paint(768,248,g=>{
      g.fillStyle='#0c263d';g.fillRect(0,0,768,144)
      g.fillStyle='#9eb2bd';g.fillRect(2,2,764,3);g.fillRect(2,138,764,3)
      g.fillStyle='#efb945';g.fillRect(22,17,12,108)
      g.fillStyle='#fffcdf';g.textBaseline='middle';g.textAlign='left'
      g.font='bold 84px Arial';g.fillText('BAY  '+(21+i),57,74,412)
      g.fillStyle='#cfeaff';g.font='bold 51px "Microsoft YaHei",sans-serif';g.fillText('蓝流航空',488,52,247)
      g.font='bold 27px Arial';g.fillText('B L U E   C U R R E N T',489,103,241)
      g.fillStyle='#edf7fe';g.fillRect(2,149,764,97)
      g.fillStyle='#174664';g.fillRect(8,156,146,84)
      g.font='bold 59px Arial';g.fillStyle='#ffd260';g.fillText('0'+(i+1),50,202)
      g.font='bold 38px "Microsoft YaHei", sans-serif';g.fillStyle='#162c46'
      g.fillText('中枢空港   ↔   外环空港',183,185,487)
      g.font='bold 21px Arial';g.fillText('B A Y    S H U T T L E    •    A I R P O R T    L I N K',185,225,460)
      for(let j=0;j<9;j++){
        g.fillStyle=j%2?'#203b49':'#ffb841'
        g.fillRect(691,157+j*9,67,9)
      }
   })
   const p=[],uv=[],index=[]
   for(const sign of [-1,1])for(const [z0,y0,w,h,slot] of [[1.32,1.515,1.928,.359,0],[-.581,1.744,.841,.11,1]]){
     const base=p.length/3
     for(let j=0;j<=6;j++)for(let k=0;k<2;k++){
       const y=y0+h*(j/6)
       const x=1.76*Math.pow(1-Math.pow(Math.abs((y-2.52)/1.58),2/.69),.69/2)
       p.push(sign*(x+.018),y,z0+sign*w*(.5-k))
       uv.push(.004+.992*k,slot?(3+95*j/6)/248:(105+142*j/6)/248)
       if(j&&k){
         const a=base+2*j+k
         index.push(a-3,a-2,a,a-3,a,a-1)
       }
     }
   }
   const labelGeometry=new T.BufferGeometry()
   labelGeometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
   labelGeometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   labelGeometry.setIndex(index);body.add(new T.Mesh(labelGeometry,decal))
  const shade=new T.Mesh(new T.PlaneGeometry(15.5,18.2),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}))
  shade.rotation.x=-pi/2
  scene.add(root,shade)
   return{root,body,hull,glass,distant,legs,drives,shade,fine:true}
 }
 const ships=Array.from({length:6},(_,i)=>shuttle(i))
 const transit=[31,53,52,35,55,54],delay=[15.6,52,28,43,85,6]
 // Split each flight into two reserved urban approaches and an open-water
 // crossing. On inter-sector flights, two broad arcs join the orbital lane
 // tangentially. Opposing services are vertically separated over the bay.
 function pathFor(i){
  const a=TAU*i/6,b=TAU*home[i]/6,dir=Math.sign(b-a),pts=[]
  const lane=(innerGate+outerGate)/2,turn=(outerGate-innerGate)/2
  const push=(angle,r,h,shift=0)=>pts.push(polar(angle,r,h,shift))
  const approach=(angle,start,end,sign)=>{
   for(let j=0;j<=12;j++){
    if(!j&&pts.length)continue
    const u=j/12,drift=sign*4.7*s(TAU*u)*s(pi*u)
    push(angle,mix(start,end,u),62,drift)
   }
  }
  approach(a,innerPort,innerGate,i%2?-1:1)
  if(dir===0){
   for(let j=1;j<=28;j++){
    const u=j/28,k=s(pi*u)**3
    push(a,mix(innerGate,outerGate,u),62-20*k,(i===0?-52:58)*k)
   }
  }else{
   const corner=turn*pi/2,arc=lane*Math.abs(b-a)-2*turn,len=2*corner+arc
   const altitude=i===1||i===4?48:5
   for(let j=1;j<=88;j++){
    const u=j/88,d=u*len,h=62+altitude*smooth(0,.216,Math.min(u,1-u))
    if(d<corner){
      const w=d/turn
      push(a+dir*turn*(1-c(w))/lane,innerGate+turn*s(w),h)
    }else if(d>len-corner){
      const w=(len-d)/turn
      push(b-dir*turn*(1-c(w))/lane,outerGate-turn*s(w),h)
    }else push(a+dir*(turn+d-corner)/lane,lane,h)
   }
  }
  approach(b,outerGate,outerPort,i%2?1:-1)
  const path=new T.CatmullRomCurve3(pts,false,'centripetal')
  path.arcLengthDivisions=960
  return {path,length:path.getLength()}
 }
 const paths=home.map((_,i)=>pathFor(i))
 function speedCurve(u){
  // Integrated smoothstep acceleration, constant-speed cruise, smooth braking.
  const ramp=.208
  const accel=t=>ramp*(t*t*t-.5*t*t*t*t)/(1-ramp)
  return u<ramp?accel(u/ramp):u>1-ramp?1-accel((1-u)/ramp):(u-ramp*.5)/(1-ramp)
 }
 function flight(t,i){
  const length=transit[i],lift=5.3,land=length+lift*2,slot=land+7
  const tick=((t+delay[i])%(2*slot)+2*slot)%(2*slot)
  const inbound=tick<slot,age=tick%slot,timeLeft=land-age
  const u=clamp((age-lift)/length,0,1)
  const route=paths[i],arc=speedCurve(inbound?1-u:u),sign=inbound?-1:1
  const point=d=>route.path.getPointAt(clamp(arc+sign*d/route.length,0,1))
  const p=point(0),r=Math.hypot(p.x+870,p.z)
  const liftPhase=Math.min(age,timeLeft)
  const high=smooth(.20,lift,liftPhase),cruise=smooth(0,.22,Math.min(u,1-u))
  const nose=d=>point(d+6).sub(point(d-6)).normalize()
  const d=nose(0)
  const turn=nose(16).cross(nose(-16)).y
  const yaw=Math.atan2(-d.x,-d.z)+pi*(1-smooth(1.4,5.2,age))
  const bank=clamp(turn*.68,-.35,.35)*cruise
  const pitch=d.y*.56*cruise+.035*cruise-.06*s(TAU*u)
  p.y=mix(44,p.y,high)+.19*high*s(t*2.32+i)
  // Integrate angular velocity over an entire leg. An integer number of
  // turns prevents a discontinuity on the next start, even when seeking.
  const spool=2.2
  const spin=clamp(Math.min(age,timeLeft+spool)/spool,0,1)
  const rotation=age<spool?age*age/(2*spool):
    age>land?land-Math.max(0,timeLeft+spool)**2/(2*spool):age-spool*.5
  const angle=rotation*TAU*Math.round(land*3.22)/land
  const lower=1-smooth(1.72,5.51,liftPhase)
  const state=age>=land?'停靠':age<lift?'垂直起飞':timeLeft<lift?'垂直降落':r<innerGate||r>outerGate?'穿行城区':'跨海巡航'
  return {p,yaw,bank,pitch,spin,angle,cruise,lower,high,state,inbound,r,age,timeLeft}
 }
 function follow(t,i=0){
  const f=flight(t,i),{p,yaw,age,timeLeft}=f
  // Keep the camera on a world-space boom while the aircraft turns in a hover.
  const docked=1-smooth(0,7.5,Math.min(age,timeLeft))
  const arrivalYaw=yaw-pi*(1-smooth(1.4,5.2,age))
  const a=arrivalYaw-(age<6?pi*(1-smooth(.3,5.4,age)):0)
  const lean=.36+.16*s(t*.21+i)-.11*f.bank
  const distance=24+3*f.cruise-2*docked
  // During the layover the camera passes the windows toward the nose. The
  // aircraft turns beneath the camera as it lifts, then pulls away again.
  const turnaround=1.35*(smooth(0,6.8,-timeLeft)+1-smooth(.3,5.4,age))
  const side=lean+.63*docked+turnaround
  const position=p.clone().add(new V(s(a+side)*distance,9.38+1.87*c(t*.27)+2*docked,c(a+side)*distance))
  // The camera must pass through the same gap as the hull, even at the
  // broadside midpoint of a takeoff turn. Compress only the lateral drift.
  const corridor=Math.max(1-smooth(innerGate+15,innerGate+64,f.r),smooth(outerGate-64,outerGate-15,f.r))
  if(corridor>0){
   const axis=(f.r<(innerGate+outerGate)*.5?i:home[i])*TAU/6
   const drift=(position.x+870)*s(axis)+position.z*c(axis)
   const outside=Math.max(0,Math.abs(drift)-13)
   const shift=Math.sign(drift)*(5*Math.tanh(outside/5)-outside)*corridor
   position.x+=shift*s(axis);position.z+=shift*c(axis)
   position.y+=Math.abs(shift)*.44
  }
  const target=p.clone().add(new V(-s(a)*4.0*f.cruise,2.53+.56*f.cruise,-c(a)*4.0*f.cruise))
  return {position,target,fov:45,state:f.state,id:'BAY '+(21+i),destination:f.inbound?'中枢空港':'外环空港'}
 }
 function update(t,k,cam){
  evening.value=k;beacon.value=t
  for(const {root,detail} of ports){
   const d=root.position.distanceTo(cam.position)
   root.visible=d<1600+Math.max(0,cam.position.y-100)*6
   detail.visible=d<325
  }
  for(let i=0;i<ships.length;i++){
   const {root,body,hull,glass,distant,legs,drives,shade}=ships[i]
   const f=flight(t,i),d=f.p.distanceTo(cam.position)
   root.position.copy(f.p)
   root.rotation.set(f.pitch,f.yaw,f.bank,'YXZ')
   body.visible=d<242;distant.visible=!body.visible
   root.visible=d<1730
   shade.visible=body.visible&&f.high<.99
   if(!body.visible)continue
   const fine=d<(ships[i].fine?101:91)
   if(ships[i].fine!==fine){
     hull.geometry=fine?hulls[i%3].hull.geometry:mediumHulls[i%3].geometry
     glass.visible=fine
     legs.geometry=(fine?highGear:gear).geometry
     for(const unit of drives){
       unit.fan.geometry=(fine?highHousing:fanHousing).geometry
       unit.spin.geometry=(fine?highRotor:rotors).geometry
     }
     ships[i].fine=fine
   }
   if(shade.visible){
    shade.position.set(f.p.x,44.043,f.p.z)
    shade.rotation.set(-pi/2,f.yaw,0,'YXZ')
    shade.material.opacity=.873*(1-smooth(0,.76,f.high))
   }
   legs.visible=f.lower>.01;legs.scale.y=.084+.916*f.lower
   for(let {fan,spin,blur,j,q} of drives){
    fan.rotation.x=(-1.26+j*f.bank*.35)*f.cruise
    spin.rotation.y=(f.angle+i*2.3)*j*q
    blur.visible=f.spin>.68
   }
  }
 }
 return {update,follow}
}
