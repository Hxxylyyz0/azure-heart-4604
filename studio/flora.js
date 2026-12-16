// Photographic foliage, greenhouse and coastline canopy materials.
// All foliage shares one solar clock. Slots in the atlas measure roughly
// one branch, one loaded bough or one tussock. There is no per-tree texture
// allocation, and no wind clock that keeps running when the visitor pauses.
function bayBotany(T,scene){
 const memo=scene.userData
 if(memo.foliageSky)return memo.foliageSky
 const u={forestSun:{value:new T.Vector3(.48,.82,.26)},forestKey:{value:new T.Vector3(1.,.97,.89)},
  forestTime:{value:0},forestWind:{value:1},forestNight:{value:0},forestWet:{value:0},
  forestGlow:{value:0},forestFill:{value:new T.Vector3(.43,.51,.61)}}
 const sky=memo.foliageSky={u,update(t){
   const day=memo.skyCycle
   if(!day)return
   const n=day.night,r=memo.weather?.rain?.value||0,w=day.warmth*(1.-n)
   u.forestSun.value.copy(day.light)
   u.forestTime.value=t;u.forestNight.value=n;u.forestWind.value=memo.weather?.wind?.value||1
   u.forestGlow.value=w;u.forestWet.value=r
   u.forestKey.value.set(1.18,1.06-.49*w,.91-.62*w).multiplyScalar((1.-.93*n)*(1.-.77*r))
   u.forestFill.value.set(.315-.14*w,.392-.165*w,.48-.12*w)
     .multiplyScalar(1.-.74*n)
 }}
 return sky
}
function bayFlora(T,scene,m,area){
 const map=globalThis.stock?.canopies
 if(!map)return
 const {u}=bayBotany(T,scene)
 const isNetwork=area==='network',isCity=area==='city'
 const compile=m.onBeforeCompile,key=m.customProgramCacheKey()
 if(!isNetwork)m.map=map
 m.customProgramCacheKey=()=>key+'|Botany-01:'+area
 m.onBeforeCompile=function(p,r){
   // In the city, these leaves have their own direct and transmitted light
   // model. Keep the network's multipurpose panels and the island Lambert.
   if(!isCity)compile.call(this,p,r)
   if(isNetwork&&!p.uniforms.uCrown)return
   if(isNetwork)p.uniforms.uCrown.value=map
   Object.assign(p.uniforms,u)
   const declarations=`
    varying vec3 grovePoint,groveNormal;
    uniform float forestTime,forestWind,forestNight,forestWet,forestGlow;
    uniform vec3 forestSun,forestKey,forestFill;
   `
   p.vertexShader=declarations+p.vertexShader.replace('#include <project_vertex>',`
     ${isNetwork?'if(panel.z>8.5&&panel.z<15.5){ vec2 branchUv=panel.xy;':'{ vec2 branchUv=uv;'}
       vec3 shoot=(modelMatrix*vec4(transformed,1.)).xyz;
       float phase=forestTime*1.66+.83*shoot.x+.42*shoot.z;
       float rustle=.58*sin(phase)+.31*sin(2.24*phase+.49*shoot.y)+.11*cos(.73*phase+shoot.z);
       float bend=(.52+.48*forestWind)*smoothstep(.08,.93,branchUv.y)*(.032+.065*rustle);
       transformed+=vec3(bend,-.19*abs(bend),-.48*bend);
     }
     grovePoint=(modelMatrix*vec4(transformed,1.)).xyz;
     groveNormal=mat3(modelMatrix)*normal;
     #include <project_vertex>
   `)
   const leaf=`
     vec2 fuv=${isNetwork?'st':'vMapUv'};
     ${area==='island'?'float cliffTile=floor(fuv.x)-2.;if(cliffTile>1.)fuv.x=clamp((fract(fuv.x)-.11)/.78,0.,1.);':''}
     float needle=${isNetwork?'1.-step(.45,abs(mode-12.))':isCity?'float(vColor.b>vColor.g*.84&&vColor.r<vColor.g*.64)':'0.'};
     float blossom=${isNetwork?'1.-step(.45,abs(mode-10.))':isCity?'float(vColor.r>.29&&vColor.g<.04)':'0.'};
     float variant=step(.0,groveNormal.x-groveNormal.z);
     float atlasIndex=mix(mix(variant,3.,needle),2.,blossom);
     ${isNetwork?'if(mode<0.)atlasIndex=4.;':''}
     ${area==='island'?'if(cliffTile>1.)atlasIndex=cliffTile;':''}
     vec2 branchCoord=vec2(mod(atlasIndex,4.),floor(atlasIndex*.25));
     float palm=step(3.9,atlasIndex)*(1.-step(5.6,atlasIndex));
     vec2 tileSize=vec2(1.+palm,1.);
     float dt=length(grovePoint-cameraPosition);
     vec2 card=clamp(fuv,.006,.994);
     vec2 at=vec2((branchCoord.x+card.x*tileSize.x)*.25,1.-(1.+branchCoord.y-card.y)*.25);
     vec4 canopy=texture2D(${isNetwork?'uCrown':'map'},at);
     float alpha=mix(.395,.184,smoothstep(104.,515.,dt));
     ${area==='island'?'if(cliffTile>1.)alpha=.37+.64*smoothstep(97.,171.,dt);':''}
     if(canopy.a<alpha)discard;
     vec3 sprig=pow(max(canopy.rgb,vec3(.02)),vec3(2.08,2.14,2.01));
     vec3 tint=${isNetwork?'vec3(1.)':'vColor.rgb'};
     if(blossom>.5)tint=mix(vec3(.94,.74,.79),vec3(1.08,1.09,1.18),tint.x);
     else tint=mix(vec3(.81,.91,.87),tint,.32);
     ${isNetwork?`
     if(mode>10.5&&mode<11.5)tint=vec3(2.21,.89,.43);
     if(mode>12.5&&mode<13.5)tint=vec3(1.13,1.18,.73);
     if(mode>13.5&&mode<14.5)tint=vec3(2.31,.67,2.11);
     if(mode>14.5)tint=vec3(.69,.97,1.36);
     `:''}
     sprig*=tint;
     ${area==='island'?'if(cliffTile>1.)sprig*=vec3(.91,1.092,1.17);':''}
     vec3 viewLeaf=normalize(cameraPosition-grovePoint);
     vec3 rightLeaf=normalize(vec3(viewLeaf.z+.006,.012,-viewLeaf.x));
     vec3 facing=groveNormal*(dot(groveNormal,viewLeaf)<.0?-1.:1.);
     vec3 needleN=normalize(.18*facing+.52*rightLeaf*(fuv.x-.5)+.37*viewLeaf+vec3(.0,fuv.y*.79-.16,.0));
     float soft=max(0.,dot(needleN,forestSun));
     float through=pow(max(0.,-dot(viewLeaf,forestSun)),4.)*(.84+.23*fuv.y);
     vec3 transmitted=sprig*(.085+.42*through)*forestKey*vec3(1.12,1.05,.64);
     float heightAO=.68+.39*smoothstep(.04,.85,fuv.y);
     ${isCity?`
       diffuseColor=vec4((sprig*(forestFill*(.69+.17*fuv.y)+forestKey*soft)+transmitted)*heightAO,1.);
     `:`
       normal=mat3(viewMatrix)*needleN;
       diffuseColor=vec4(sprig*heightAO,1.);
       totalEmissiveRadiance+=transmitted*.86+sprig*forestFill*.17;
     `}
   `
   p.fragmentShader=declarations+p.fragmentShader
   if(isNetwork){
      p.fragmentShader=p.fragmentShader
        .replace(/vec4 leaf=texture2D\(uCrown,[\s\S]*?totalEmissiveRadiance\+=tint\*mix\(\.48,\.09,dusk\);/,leaf)
        .replace(/vec4 frond=texture2D\(uCrown,[\s\S]*?totalEmissiveRadiance\+=green\*mix\(\.27,\.062,dusk\);/,leaf)
   }else if(isCity){
      p.fragmentShader=p.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',leaf)
   }else p.fragmentShader=p.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>','').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+leaf)
 }
}

// The source tree has physical foliage planes and a short capillary under
// every cluster. They do not turn to face the observer. Five directional
// visibility samples per twig follow the changing sunlight over the bay.
function sourceTreeCrown(T,scene,hub,pads,wisps,folded){
 const V=T.Vector3,rng0=rng(24600),rand=(a,b)=>a+rng0()*(b-a)
 const sky=bayBotany(T,scene),TAU=Math.PI*2
 const loc=[],tips=[],light=[],shoot=[],arms=[],col=[],links=[]
 const branchNormals=[],filaments=[]
 const N=new V(),X=new V(),Y=new V(),A=new V(),D=new V(),E=new V()
 const ax=new V(0,1,0),tmp=new V()
 const pos=(x=0,y=0,z=0)=>new V(x,y,z)
 function stem(a,b,c,r0,r1){
   // Low-count wood tapered into the petioles, shared across a single mesh.
   const begin=arms.length/3
   const tan=D.subVectors(c,a).normalize()
   X.set(1,.3,-.6).cross(tan).normalize();Y.crossVectors(tan,X).normalize()
   for(let k=0;k<3;k++){
     const p=k===0?a:k===1?b:c,r=k===0?r0:k===1?r0*.58+r1*.42:r1
     for(let j=0;j<4;j++){
       const u=j*TAU*.25
       const n=tmp.copy(X).multiplyScalar(Math.cos(u)).addScaledVector(Y,Math.sin(u))
       arms.push(p.x+n.x*r,p.y+n.y*r,p.z+n.z*r)
       branchNormals.push(n.x,n.y,n.z)
       let t=k*.5
       col.push(.025+.048*t,.059+.104*t,.079+.054*t)
       if(k){
          const i=begin+(k-1)*4+j,h=begin+(k-1)*4+(j+1)%4
          links.push(i,h,h+4,i,h+4,i+4)
       }
     }
   }
 }
 function card(p,w,n,oc,open,index,seed,angle,style){
   loc.push(p.x,p.y,p.z,w)
   tips.push(n.x,n.y,n.z,open)
   light.push(oc[0],oc[1],oc[2],oc[3])
   shoot.push(angle,seed,index,style)
 }
 const directions=[
   pos(.878,.479,0),pos(-.878,.479,0),pos(0,.479,.878),pos(0,.479,-.878),pos(0,1.,0)
 ]
 const oc=[0,0,0,0,0]
 function access(p,pad){
   oc.fill(0)
   for(let k=0;k<pads.length;k++){
     const other=pads[k]
     const dx=other.p.x-p.x,dy=other.p.y-p.y,dz=other.p.z-p.z,dist=dx*dx+dy*dy+dz*dz
     if(dist>107*107||dy< -other.h||dist<.001)continue
     const r=other.w*.84+1.9
     for(let j=0;j<5;j++){
        const L=directions[j],proj=L.x*dx+L.y*dy+L.z*dz
        if(proj<0)continue
        const reach=r+.202*proj
        const cover=1.-Math.max(0,dist-proj*proj)/(reach*reach)
        if(cover>0)oc[j]+=cover*(1.-proj*.0085)*(other===pad?.73:1.02)
     }
   }
   for(let i=0;i<5;i++)oc[i]=.055+.945*Math.exp(-oc[i]*1.38)
 }
 // Nearby sprays share a growth direction where the canopy is exposed.
 // A coarse field sculpts wind-pruned bays and a second one breaks the edges.
 function habit(x,y,z){
   return .44*Math.sin(.146*x+.073*y+.064*z)+.342*Math.sin(.118*z-.147*y-.086*x+1.91)
       +.218*Math.cos(.306*y-.17*x+.239*z)
 }
 let nClusters=0
 for(let padIndex=0;padIndex<pads.length;padIndex++){
   const pad=pads[padIndex]
   const {p,w,h,d,anchor}=pad
   const contour=rand(0,TAU),seed=rng0()
   const H=Math.min(1,Math.max(0,(p.y-133)/128))
   const count=Math.ceil(w*d*.043)+2
   for(let j=0;j<count;j++){
     const a=j*2.3999632+contour,y=2*(j+rng0())/count-1,side=Math.sqrt(Math.max(0,1-y*y))
     const nx=side*Math.cos(a),nz=side*Math.sin(a)
     const shape=.91+.108*Math.sin(3*a+4*y+contour)+.081*Math.cos(5*a+contour)+rand(-.087,.108)
      A.set(nx*w,y*h,nz*d).multiplyScalar(shape).add(p)
      const growth=habit(A.x,A.y,A.z)
      const exposure=.5+.5*habit(p.x,p.y,p.z)
      const spread=.13+exposure*.14
      A.x+=nx*w*growth*spread+1.41*y+1.67*exposure
      A.y+=h*(.203*growth-.125*y+.079*Math.cos(3*a+contour))
      A.z+=nz*d*growth*spread-.68*y
     const r=Math.min(8.8,Math.max(3.7,Math.sqrt(w*d)*.331))*rand(.74,1.14)
     N.set(nx*.92,y,nz*.92).normalize()
     access(A,pad)
     const bend=A.clone().lerp(anchor,.45)
     bend.y-=Math.min(h*.25,4.6);bend.x+=r*.51*Math.cos(2*a);bend.z+=r*.47*Math.sin(3*a)
     const span=anchor.distanceTo(A)
     if(span>1.)stem(anchor,bend,A,Math.min(.49,.12+span*.009),.048)
     const size=rand(.86,1.12)
     const n=7+Math.floor(rng0()*4)
     nClusters++
     for(let k=0;k<n;k++){
       const theta=k*2.3999632+a,alt=rand(-1.,1.),side=Math.sqrt(1-alt*alt)
       E.set(side*Math.cos(theta),alt,side*Math.sin(theta))
        const amount=k===0?.13:rand(.39,1.024)
        const edge=k<3?0:Math.min(1.,.41+amount*.49+.087*Math.sin(k+a))
        const length=(.73+.485*edge+.29*growth)*amount*r
        const tip=A.clone().addScaledVector(E,length)
        const tangle=habit(tip.x*.71+9,tip.y*.809,tip.z*1.32-13)
        tip.x+=edge*(2.14*tangle+.93*E.x+.89)
        tip.y+=edge*(1.681*tangle-.77+.61*E.y)
        tip.z+=edge*(1.47*tangle+.61*E.z)
       const normal=E.clone().multiplyScalar(.54).addScaledVector(N,.81).normalize()
       const index=rng0()<.23?10:rng0()<.63?8:9
       const pigment=Math.max(0,Math.min(1,seed*.45+.33*H+pad.shade+.301*rng0()+.162*tangle-.068))
       const open=Math.max(0,Math.min(1,oc[4]+.12*amount+.31*normal.y-.136))
        const s=(8.3+1.08*r)*size*rand(.81,1.14)
        const stiffness=.97-edge*(.656-.13*tangle)
        const angle=rand(0,TAU),style=rng0()
        const texture=(k===0||k<4&&style>.45||amount>.93&&style<.44)?(style>.52?0:1):index
        card(tip,s*stiffness,normal,oc,open,texture,pigment,angle,style)
        // A fork casts fine, non-billboarded spray outside the denser stratum.
        if(k>=3&&k%3===1&&amount>.55){
          const fan=tip.clone().addScaledVector(E,s*stiffness*.305)
          const tipNormal=normal.clone().applyAxisAngle(ax,1.09+.46*tangle)
          fan.y+=.782*tangle
          card(fan,s*(.238+.084*tangle),tipNormal,oc,Math.min(1,open+.074),index===9?8:9,
             Math.min(1,pigment+.081),angle*1.2+.51,style*.845)
        }
       if(k%3===1&&amount>.25)stem(A,A.clone().lerp(tip,.57).addScaledVector(N,.77),tip,.133,.026)
       if(amount>.25)filaments.push(A.x,A.y,A.z,tip.x,tip.y,tip.z)
     }
   }
 }
 for(const [start,h] of wisps){
   const n=Math.ceil(h/4.42)
   for(let i=0;i<n;i++){
     const u=i/n
     const p=start.clone().add(pos(1.82*u-.19,-u*h-1.93,-1.18*u))
     const nrm=pos(Math.cos(u*6.9),.045,Math.sin(u*6.9)).normalize()
     access(p,null)
     const size=rand(6.2,8.3)*(1.-u*.32)
     card(p,size,nrm,oc,oc[4],12,rng0()*.38,.04+.27*Math.sin(u),rng0())
     card(p,size,nrm.clone().applyAxisAngle(ax,1.991),oc,oc[4],12,rng0()*.38,-.05,rng0())
   }
 }
 const branch=new T.BufferGeometry()
 for(let [key,data] of [['position',arms],['normal',branchNormals],['color',col]])branch.setAttribute(key,new T.Float32BufferAttribute(data,3))
 branch.setIndex(links);branch.computeBoundingSphere()
 const twigs=new T.Mesh(branch,new T.MeshLambertMaterial({vertexColors:true}))
 twigs.name='源之大树 · 支脉';hub.add(twigs)
 const leafGeo=new T.InstancedBufferGeometry(),plane=new T.BufferGeometry()
 plane.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0,0,0,1],3))
 plane.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1,.5,.5],2))
 plane.setIndex([0,1,4,1,2,4,2,3,4,3,0,4])
 leafGeo.index=plane.index;leafGeo.attributes.position=plane.attributes.position;leafGeo.attributes.uv=plane.attributes.uv
 for(let [key,array] of [['offset',loc],['branchTip',tips],['transmittance',light],['bloom',shoot]])leafGeo.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(array),4))
 leafGeo.instanceCount=loc.length/4
 const threads=new T.BufferGeometry()
 threads.setAttribute('position',new T.Float32BufferAttribute(filaments,3))
 const wire=new T.LineSegments(threads,new T.LineBasicMaterial({color:0x315e59,transparent:true,opacity:.57,depthWrite:false}))
 wire.name='源之大树 · 叶柄';hub.add(wire)
 const material=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{...sky.u,groveMap:{value:globalThis.stock.canopies},leafFog:{value:scene.fog?.color||new T.Color(0xa8ccdf)},groveDamp:{value:.00067}},
   vertexShader:`
    uniform float forestTime,forestWind,forestNight;
    uniform vec3 forestSun,forestKey,forestFill;
    attribute vec4 offset,branchTip,transmittance,bloom;
    varying vec4 tissue,depthAndStyle;
    varying vec3 sunTint;
    varying vec2 st;
    void main(){
      vec3 normal0=branchTip.xyz;
      vec3 across=normalize(cross(normal0,vec3(.0,1.,.001)));
      vec3 along=cross(across,normal0);
      float theta=bloom.x+forestWind*.043*sin(forestTime*1.32+offset.x*.141);
      vec2 xy=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*position.xy;
      float sway=sin(dot(offset.xyz,vec3(.083,.101,.124))+forestTime*1.28)+.41*cos(offset.z*.27-forestTime*1.61);
      float flutter=sin(dot(offset.xz,vec2(.272,.326))+forestTime*2.13+3.15*xy.y+xy.x);
      float edgeFlex=(.22+dot(xy,xy))*(1.-smoothstep(6.,22.,offset.w));
      vec3 p=offset.xyz+(across*xy.x+along*xy.y*.82)*offset.w;
      p+=vec3(.41,.152,-.14)*sway*(.34+.66*forestWind);
      p+=normal0*(flutter*edgeFlex*(.069+.33*forestWind)-
         offset.w*(1.-position.z)*(.093+.146*bloom.w+.26*position.x*position.y));
      vec4 world=modelMatrix*vec4(p,1.);
      vec4 eye=viewMatrix*world;
      gl_Position=projectionMatrix*eye;
      vec3 view=normalize(cameraPosition-world.xyz);
      vec3 n=normalize(normal0+.422*(across*xy.x+along*xy.y));
      vec3 wt=forestSun*forestSun;
      float x=mix(transmittance.y,transmittance.x,step(0.,forestSun.x));
      float z=mix(transmittance.w,transmittance.z,step(0.,forestSun.z));
      float access=dot(vec3(x,branchTip.w,z),wt);
      float nl=dot(n,forestSun);
      float key=smoothstep(-.33,.93,nl)*access;
      float trans=pow(max(0.,-dot(view,forestSun)),3.2)*(.61+.39*access);
      float rim=pow(1.-min(1.,abs(dot(n,view))),3.);
      float indirect=.36+.48*branchTip.w+.125*n.y;
      float dew=pow(max(0.,dot(reflect(-forestSun,n),view)),17.);
      sunTint=forestFill*indirect+forestKey*(key*.93+.12*access+trans*.48);
      float radius=length(vec3(p.x*.74,p.y-95.,p.z*.74));
      float signal=pow(.5+.5*cos(forestTime*1.51-radius*.119+.72*bloom.w),14.);
      tissue=vec4(uv.xy,bloom.y,bloom.w);
      depthAndStyle=vec4(-eye.z,.43+.49*branchTip.w+.183*n.y,signal,access*(dew*.29+rim*.1));
      vec2 origin=vec2(mod(bloom.z,4.),3.-floor(bloom.z*.25));
      st=(origin+clamp(uv,.006,.994))*.25;
    }`,
   fragmentShader:`
    uniform sampler2D groveMap;
    uniform float forestNight,forestGlow,forestWet,groveDamp;
    uniform vec3 leafFog,forestKey;
    varying vec4 tissue,depthAndStyle;
    varying vec3 sunTint;
    varying vec2 st;
    void main(){
      float range=depthAndStyle.x;
      vec4 twig=texture2D(groveMap,st);
      float alpha=.319-.174*smoothstep(531.,1850.,range);
      // Preserve the thinnest outer leaf veins when mip selection changes.
      alpha+=.048*(tissue.w-.49);
      float nearFade=smoothstep(8.9,22.4,range);
      if(twig.a*nearFade<alpha)discard;
      float q=tissue.z,age=tissue.w,open=depthAndStyle.y;
      float value=dot(twig.rgb,vec3(.28,.61,.11));
      float pulse=depthAndStyle.z;
      float luma=pow(max(.059,value*1.92),1.69);
      vec3 teal=mix(vec3(.014,.127,.181),vec3(.023,.347,.292),q);
      teal=mix(teal,vec3(.152,.526,.35),.53*smoothstep(.56,.928,age)*open);
      vec3 leaf=teal*luma;
      vec3 col=leaf*sunTint*(.72+.63*open);
      col+=forestKey*depthAndStyle.w*(.62+.29*forestWet);
      // The living blades hold a cold edge even when the sun has set.
      vec3 lichen=mix(vec3(.018,.13,.232),vec3(.099,.751,.62),q);
      vec3 glint=mix(lichen,vec3(.67,.85,.47),step(.96,age));
      float spark=smoothstep(.58,.874,value);
      float powered=.089+1.08*forestNight+.51*forestGlow;
      float litEdge=smoothstep(.43,.93,open);
      float solar=pow(max(0.,litEdge),2.);
      col+=lichen*(.076+.33*litEdge+.45*pulse)*powered*(.31+open*.61)*(.31+.69*luma);
      col+=vec3(.29,.26,.13)*(forestGlow*.72+forestNight*.215)*luma*solar;
      col+=vec3(.34,.22,.021)*smoothstep(.72,.94,age)*open*luma*(.34+.31*forestGlow);
      col+=glint*(spark*.27+.038*luma)*powered*(.73+pulse*.99);
      if(age>.967)col+=vec3(.96,.589,.14)*(.09+.42*pulse)*(.32+forestNight)*luma;
      float fog=1.-exp(-pow(max(.0,groveDamp*range),2.));
      col=mix(col,leafFog,.72*fog);
      gl_FragColor=vec4(max(vec3(0.),col),1.);
      #include <colorspace_fragment>
    }`
 })
 const leaves=new T.Mesh(leafGeo,material)
 const sprayBounds=new T.Box3(),sprayCenter=new T.Vector3()
 for(let i=0;i<loc.length;i+=4)sprayBounds.expandByPoint(sprayCenter.fromArray(loc,i))
 leafGeo.boundingBox=sprayBounds.expandByScalar(23)
 leafGeo.boundingSphere=sprayBounds.getBoundingSphere(new T.Sphere())
 leaves.name='源之大树 · 叶簇';hub.add(leaves)
 leaves.userData.liveClusters=nClusters

 // The last few metres resolve into folded laminae. These use a tiny pool
 // of physical sprays attached to the actual twig anchors. We never shift
 // a branch around the observer or rotate it to face the lens.
 const count=340
 const fine=new T.BufferGeometry()
 for(const [k,a] of Object.entries(folded.geometry.attributes))if(k!=='start')fine.setAttribute(k,a)
 const endpoints=new T.InstancedBufferAttribute(new Float32Array(count),1)
 fine.setIndex(folded.geometry.index);fine.setAttribute('start',endpoints)
 const near=new T.InstancedMesh(fine,folded.material,count)
 near.instanceMatrix.setUsage(T.DynamicDrawUsage);near.count=0
 near.name='源之大树 · 嫩梢';near.frustumCulled=false;near.visible=false
 hub.add(near)
 const step=24
 function bucket(x,y,z){return (Math.floor(x/step)+32)*8192+(Math.floor(y/step)+32)*64+Math.floor(z/step)+32}
 const cells=new Map()
 for(let i=0;i<loc.length;i+=4){
   if(shoot[i+2]>10)continue
   const k=bucket(loc[i],loc[i+1],loc[i+2])
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push(i)
 }
 const cameraAt=new T.Vector3(),last=new T.Vector3(1e5,1e5,1e5),pose=new T.Object3D()
 const alt=new T.Vector3(),q=new T.Vector3(),right=new T.Vector3(),chosen=[]
 const distances=new Float32Array(loc.length)
 function unfold(cam,distance){
   if(!cam||distance>347*347){near.visible=false;return}
   cameraAt.copy(cam.position).sub(hub.position).divide(hub.scale)
   const delta=cameraAt.distanceToSquared(last)
   if(delta<1.1){near.visible=near.count>0;return}
   last.copy(cameraAt);chosen.length=0
   const key=bucket(cameraAt.x,cameraAt.y,cameraAt.z)
   for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
     const cell=cells.get(key+x*8192+y*64+z)
     if(!cell)continue
     for(let i of cell){
       const d=cameraAt.distanceToSquared(q.fromArray(loc,i))
       if(d<23.6*23.6){chosen.push(i);distances[i]=d}
     }
   }
   if(chosen.length*4>count)chosen.sort((a,b)=>distances[a]-distances[b])
   let n=0
   for(const i of chosen){
     const d=Math.sqrt(distances[i])
     const side=shoot[i+3]*6.2832,stamp=shoot[i+1]
     const f=Math.max(.03,Math.min(1.,(23.7-d)*.19))
     N.fromArray(tips,i)
     right.crossVectors(N,ax).normalize()
     alt.crossVectors(right,N)
     pose.position.fromArray(loc,i)
     for(let j=0;j<4;j++){
       const a=side+j*2.39996,u=j*.16
       q.copy(N).multiplyScalar(.73-u).addScaledVector(right,Math.cos(a)).addScaledVector(alt,Math.sin(a))
       q.y+=.137
       pose.quaternion.setFromUnitVectors(ax,q.normalize())
       pose.rotateY(a*.71)
       const h=(.29+.09*stamp+.19*shoot[i+3]+u*.26)*(.59+.025*loc[i+3])*f
       pose.scale.set(h*.86,h,h*.86)
       pose.updateMatrix()
       near.setMatrixAt(n,pose.matrix)
       endpoints.setX(n,-1.63-i*.0023-j*.126)
       if(++n===count)break
     }
     if(n===count)break
   }
   near.count=n;near.visible=n>0
   if(n){endpoints.needsUpdate=true;near.instanceMatrix.needsUpdate=true}
 }

 return (distance,cam)=>{
   unfold(cam,distance)
   twigs.visible=distance<504*504
   wire.visible=distance<696*696
   material.uniforms.groveDamp.value=scene.fog?.density||.00067
 }
}


// Plant along measured upper cliff triangles only. The survey reserves used
// for roofs, lift approaches and hangars are intentionally shared here.
function bayCliff(T,scene,b,x,z,r,h,ground,reserved,foliage,matte){
 if(!globalThis.stock?.canopies)return
 const seed=rng(120701+(Math.round(47*r+173*h+x*3-z*7)|0))
 const rand=(a,b)=>a+(b-a)*seed()
 const forms=foliage.userData.strandline||(foliage.userData.strandline=new Map())
 function spray(tile){
   if(forms.has(tile))return forms.get(tile)
   const card=new T.PlaneGeometry(1,1,2,2)
   const {position:p,normal:n,uv}=card.attributes
   for(let i=0;i<p.count;i++){
     const u=uv.getX(i),v=uv.getY(i),a=tile===12?1.-v:v
     p.setXYZ(i,u-.5,tile===12?-a:a-.044,(tile===12?1.13*Math.sqrt(a):.25*a*a)+.19*Math.abs(u-.5)*a)
     n.setXYZ(i,.24*(u-.5),.61+.23*a,.67)
     // Reserve a separate interval of U per macro species. Original island
     // canopies use [0,1], so a near twig cannot change an existing tree.
     uv.setXY(i,tile+2.11+.78*u,v)
   }
   forms.set(tile,card)
   return card
 }
 const count=Math.max(42,Math.min(118,Math.round(2.75*r)+14))
 for(let i=0;i<count;i++){
   const lip=i%5===0
   const a=i*2.399963+rand(-.069,.069),d=(lip?.576:i%4===0?rand(.08,.54):rand(.55,.98))*r
   const X=x+d*Math.sin(a),Z=z+d*Math.cos(a)
   const size=rand(.87,2.17)*(d<.39*r?.61:1.)
   if(reserved(X,Z,2.46*size))continue
   const y=ground(X,Z)
   if(!Number.isFinite(y)||y<.93)continue
   const vine=(lip||d>.62*r&&seed()<.61)&&y>2.23
   const tile=vine?12:seed()<.25?6:seed()<.44?14:seed()<.8?10:9
   const tint=seed()<.46?0xddddb1:0xdce9e5
   if(vine){
     const H=Math.min(size*rand(1.55,2.68),y-.51)
     b.put(spray(12),X,y+.19,Z,size*1.06,H,size*.97,tint,foliage,[0,a,0])
     b.put(spray(12),X,y+.13,Z,size*.97,H*.81,size*.73,tint,foliage,[0,a+.43,.068])
     b.put(spray(9),X,y-.12,Z,size*1.56,size*.74,size,tint,foliage,[.21,a,.15])
   }
   const width=tile===6?1.48:1.36
   for(let j=0;j<(vine?2:3);j++){
     const v=vine?14:tile
     const rise=size*rand(.52,.97)*(v===6?.57:1.)
     const turn=a+j*2.399963+rand(-.22,.22)
     b.put(spray(v),X,y-.12,Z,size*width,rise,size,tint,foliage,[rand(-.18,.18),turn,rand(-.1,.1)])
   }
 }
}

// Photographed herb layers, bent along each plant's growth axis. A patch
// contributes one draw, irrespective of how many grasses and ferns share it.
function bayUnderstorey(T,scene){
 const source=globalThis.stock?.canopies
 if(!source)return
 const {u}=bayBotany(T,scene)
 const verts=[],indices=[]
 for(let j=0;j<4;j++){
   for(let i=0;i<3;i++){
     verts.push(i-1,j/3,0)
     if(j>0&&i>0){const a=verts.length/3-1;indices.push(a-4,a-3,a,a-4,a,a-1)}
   }
 }
 const weave=new T.ShaderMaterial({
   side:T.DoubleSide,
   uniforms:{...u,herbPlate:{value:source},herbFog:{value:scene.fog?.color||new T.Color(0xb1b9c1)}},
   vertexShader:`
    uniform float forestTime,forestWind,forestWet;
    uniform vec3 forestSun,forestFill,forestKey;
    attribute vec4 bladeRoot,bladeTurn,bladeTint;
    varying vec2 st;
    varying vec3 shade;
    varying float viewDepth;
    void main(){
      float x=position.x,y=position.y;
      vec2 tang=bladeTurn.xy;
      vec2 axis=vec2(-tang.y,tang.x);
      float h=bladeRoot.w;
      float flex=bladeTurn.z;
      float a=bladeTint.w;
      vec2 origin=vec2(mod(a,4.),3.-floor(a*.25));
      st=.25*(origin+vec2(.5+.49*x,.009+y*.982));
      float gust=.44*sin(forestTime*2.3+dot(bladeRoot.xz,vec2(2.31,.71)))+.36*cos(forestTime*1.42+dot(bladeRoot.xz,vec2(.43,1.18)));
      float bend=(.035+.067*gust)*(.58+forestWind*.42)*h*y*y;
      vec3 p=bladeRoot.xyz;
      p.xz+=x*tang*bladeTurn.w*(1.-.16*y)+axis*h*(y*y*flex+abs(x)*.049*y);
      p.xz+=vec2(1.,-.46)*bend;
      p.y+=h*(y-flex*.41*y*y*y-.12*abs(x)*y);
      vec4 eye=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*eye;
      viewDepth=length(eye.xyz);
      vec3 normal0=mat3(modelMatrix)*normalize(vec3(-axis.x+.29*tang.x*x,.68+y,-axis.y+.29*tang.y*x));
      float lambert=dot(normal0,forestSun);
      float sun=.29*abs(lambert)+.49*max(0.,lambert)+.1;
      float basin=.49+.51*bladeTint.y;
      float indirect=.69+.21*normal0.y;
      float dew=pow(max(0.,dot(reflect(-forestSun,normal0),normalize(cameraPosition-(modelMatrix*vec4(p,1.)).xyz))),18.);
      shade=bladeTint.rgb*(forestFill*indirect+forestKey*(sun+dew*(.16+.43*forestWet))*basin);
      shade*=.31+.69*sqrt(y);
      if(abs(a-6.)<.1)shade*=vec3(1.31,1.4,1.19);
    }`,
   fragmentShader:`
    uniform sampler2D herbPlate;
    uniform vec3 herbFog;
    varying vec2 st;
    varying vec3 shade;
    varying float viewDepth;
    void main(){
      vec4 leaf=texture2D(herbPlate,st);
      float cut=.43+.58*smoothstep(90.,154.,viewDepth);
      if(leaf.a<cut)discard;
      vec3 color=pow(max(leaf.rgb,vec3(.009)),vec3(2.12))*shade;
      color=mix(color,herbFog,.042*smoothstep(33.,136.,viewDepth));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`
 })
 const p=new T.Float32BufferAttribute(verts,3)
 function seedbed(){
   const roots=[],angles=[],tints=[],minmax=new T.Box3(),point=new T.Vector3()
   function grow(x,y,z,heading,w,h,flex,tile,r=1,g=1,b=1){
     roots.push(x,y,z,h)
     angles.push(Math.cos(heading),Math.sin(heading),flex,.53*w)
     tints.push(r,g,b,tile)
     minmax.expandByPoint(point.set(x,y,z))
   }
   function plant(parent,name='林下 · 蕨与莎草'){
     if(!roots.length)return
     const g=new T.InstancedBufferGeometry()
     g.setAttribute('position',p);g.setIndex(indices)
     for(let [key,array] of [['bladeRoot',roots],['bladeTurn',angles],['bladeTint',tints]])g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(array),4))
     g.instanceCount=roots.length/4
     g.boundingBox=minmax.expandByScalar(4)
     g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
     const m=new T.Mesh(g,weave)
     m.name=name;m.frustumCulled=true
     parent.add(m)
     return m
   }
   return {grow,plant}
 }
 return seedbed
}

// The open area between path lights stays mown. Close to the buttress root
// we mix taller ferns, seedlings, wet gravel, tufts, and draping ivy.
function sourceGarden(T,scene,root,radius){
 const planter=bayUnderstorey(T,scene)
 if(!planter)return
 const rd=rng(241909),rand=(a,b)=>a+rd()*(b-a),pi=Math.PI,pitch=pi/3
 const sin=Math.sin,cos=Math.cos,pi2=pi*2
 const shrubs=new T.Group(),details=[],shadeP=[],shadeU=[],shadeI=[]
 shrubs.name='源树 · 林下草甸';root.add(shrubs)
 function patch(x,z,w,d,a,k){
   const index=shadeP.length/3
   const c=cos(a),s=sin(a)
   for(let i=0;i<4;i++){
     const dx=i&1?w:-w,dz=i<2?-d:d
     shadeP.push(x+c*dx+s*dz,-.052,z-s*dx+c*dz)
     shadeU.push(i&1?1:-1,i<2?-1:1,k)
   }
   shadeI.push(index,index+1,index+2,index+2,index+1,index+3)
 }
 for(let j=0;j<6;j++){
   const {grow,plant}=planter()
   const axis=pitch*j
   for(let i=0;i<342;i++){
     const a=axis+rand(.077,.969)*pitch
     const foot=radius(a,0)
     const r=foot+rand(.12,7.47)
     let h=rand(.53,2.02),side=Math.abs(r*sin(a-Math.round(a/pitch)*pitch))
     if(side<(r<51.5?6.41:3.96)+h*.47)continue
     const x=cos(a)*r,z=-sin(a)*r
     const shade=rand(.6,1.02)*(r<49?.64:.96)
     let tile=rd()<.22?7:rd()<.65?14:11,rot=rand(0,pi2)
     if(i%2===0)patch(x,z,h*.95,h*.71,rot,.69)
     const n=tile===11?6:3
     for(let k=0;k<n;k++){
       const scale=h*rand(.73,1.18)
       grow(x,-.12,z,rot+2.39996*k,tile===11?scale*.65:scale*1.23,scale,rand(.17,.69),tile,.72*shade,1.08*shade,1.32*shade)
     }
   }
   for(let sign of [-1,1]){
     for(let i=0;i<17;i++){
       const r=47.3+i*.69,side=sign*(5.48+.4*cos(i*1.38))
       patch(cos(axis)*r+sin(axis)*side,-sin(axis)*r+cos(axis)*side,1.96,2.24,axis,.52)
     }
     for(let i=0;i<97;i++){
       const distance=rand(49.92,67.1),side=sign*rand(distance<51.6?5.14:3.18,distance<62.?6.33:4.7)
       const x=cos(axis)*distance+sin(axis)*side,z=-sin(axis)*distance+cos(axis)*side
       const h=rand(.22,distance<57.5?.86:.47)
       const a=axis+rand(-.45,.35)
       if(Math.abs(side)<3.56&&Math.abs(distance-56.8)<.52)continue
       if(i%3===1)patch(x,z,.91,.73,a,.74)
       for(let k=0;k<3;k++)grow(x,-.099,z,a+2.399*k,1.3*h,h,rand(.12,.48),rd()<.45?6:14,.67,1.14,1.36)
     }
   }
   // Clumped sedges vary with distance from the cool shadow of the trunk.
   for(let i=0;i<434;i++){
     const a=axis+rand(0,pitch),r=rand(51.2,84.78),side=Math.abs(r*sin(a-Math.round(a/pitch)*pitch))
     if(side<3.78||r<radius(a,0)+.31)continue
     const cover=.51+.21*sin(a*57+.28*r)+.2*cos(.7*r+a*31)
     if(cover<.33&&rd()<.65)continue
     const x=cos(a)*r,z=-sin(a)*r,rot=rand(0,pi2)
     if(i%2===1&&cover>.6)patch(x,z,.93,.71,a,.42)
     for(let k=0;k<4;k++){
       const q=rot+k*2.39
       const h=rand(.123,.291)*(.51+.69*cover)
       const t=rd()<.14?14:6
       grow(x+cos(q)*k*.113,-.076,z+sin(q)*k*.113,q,h*2.12,h,rand(.04,.29),t,1.49,1.67,1.14)
     }
   }
   const mesh=plant(shrubs)
   if(mesh)details.push([mesh.geometry,mesh.geometry.index])
 }
 const shade=new T.BufferGeometry()
 shade.setAttribute('position',new T.Float32BufferAttribute(shadeP,3))
 shade.setAttribute('mask',new T.Float32BufferAttribute(shadeU,3))
 shade.setIndex(shadeI)
 const spread=new T.Mesh(shade,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 mask;varying vec3 radial;void main(){radial=mask;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 radial;void main(){float q=dot(radial.xy,radial.xy);float alpha=max(0.,1.-q)*radial.z;gl_FragColor=vec4(.004,.015,.012,alpha*alpha);}`}))
 spread.name='林下阴翳';shrubs.add(spread)

 const distant=new T.Uint16BufferAttribute([0,2,8,0,8,6,6,8,11,6,11,9],1)
 const coarse=new T.Uint16BufferAttribute([0,2,11,0,11,9],1)
 const eye=new T.Vector3()
 return (d,cam)=>{
   shrubs.visible=d<233*233
   if(!shrubs.visible)return
   eye.copy(cam.position).sub(root.position)
   for(let [g,full] of details){
     let sphere=g.boundingSphere
     const distance=eye.distanceTo(sphere.center)-sphere.radius
     g.index=distance>56?coarse:distance>21?distant:full
   }
 }
}

// A low daylily border. All blooms share one folded, two-ring corolla;
// per-plant scale, pitch, petal pigments and sun flecks remain independent.
function bayCorollas(T,scene,parent){
 const rd=rng(1724600),heads=[],colors=[]
 const sin=Math.sin,cos=Math.cos,pi=Math.PI,turn=pi*2
 function add(x,y,z,r,tint){
   heads.push(x,y,z,r);colors.push(tint)
 }
 function finish(){
   const pts=[],uv=[],indices=[]
   function vertex(a,d,h,u,v){
     const j=pts.length/3
     pts.push(cos(a)*d,h,sin(a)*d);uv.push(u,v)
     return j
   }
   for(let i=0;i<7;i++){
     const angle=i*turn/7+.04*sin(3*i),twist=.15+.21*cos(3*i+.7),scale=.93+.17*sin(i*5.07+.3)
     let last
     for(let j=0;j<=4;j++){
       const t=j/4,w=sin(t*pi)
       const row=[]
       for(let k=-1;k<=1;k++){
         const a=angle+.114*t+k*(.316+.257*w-.168*t)
         const r=(.095+.91*t-.073*t*t*Math.abs(k))*scale
         const h=.015+twist*t+.18*t*t-.099*w+.119*Math.abs(k)*w
         row.push(vertex(a,r,h,k,t))
       }
       if(last)for(let k=0;k<2;k++)indices.push(last[k],last[k+1],row[k],row[k],last[k+1],row[k+1])
       last=row
     }
   }
   const middle=vertex(0,0,.162,0,-1)
   for(let i=0;i<10;i++){
     const a=turn*i/10,d=turn*.05
     const l=vertex(a-d,.237,.017,-1,-1),r=vertex(a+d,.237,.017,1,-1)
     indices.push(middle,r,l)
     const h=vertex(a,.166,.183+.036*cos(i*4.48),.22,-2)
     indices.push(l,h,r)
   }
   const geometry=new T.BufferGeometry()
   geometry.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geometry.setIndex(indices);geometry.computeVertexNormals()
   const m=new T.MeshPhongMaterial({side:T.DoubleSide,shininess:9,specular:0x423a36})
   m.onBeforeCompile=p=>{
     Object.assign(p.uniforms,bayBotany(T,scene).u)
     p.vertexShader='uniform float forestTime;varying vec2 bloomSide;\n'+p.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       bloomSide=uv;
       vec3 branchOrigin=instanceMatrix[3].xyz;
       float wind=.058*sin(branchOrigin.x+branchOrigin.z*1.71+forestTime*1.57);
       transformed.y+=wind*(position.x+.34*position.z)*max(.0,uv.y);
     `)
     p.fragmentShader='uniform float forestNight;varying vec2 bloomSide;\n'+p.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       if(bloomSide.y<-.1){
         diffuseColor.rgb=mix(vec3(.42,.171,.022),vec3(1.,.69,.267),-bloomSide.y-1.);
       }else{
         float arc=1.-smoothstep(.011,.059,abs(bloomSide.x));
         float veins=sin(21.*bloomSide.x+2.*bloomSide.y+.23*sin(4.*bloomSide.y));
         float base=smoothstep(.0,.69,bloomSide.y);
         diffuseColor.rgb=mix(vec3(.51,.21,.037),diffuseColor.rgb,.51+.49*base);
         diffuseColor.rgb*=.62+.5*base+.084*arc+.047*veins;
       }
     `).replace('#include <emissivemap_fragment>',`
       #include <emissivemap_fragment>
       totalEmissiveRadiance+=diffuseColor.rgb*(.063+.169*forestNight)*mix(.36,1.39,1.-step(-1.,bloomSide.y));
     `)
   }
   const medium=[],far=[]
   for(let i=0;i<7;i++){
     const b=i*15
     medium.push(b+1,b+8,b+6,b+8,b+13,b+6)
     far.push(b+1,b+11,b+9)
   }
   for(let i=0;i<10;i++)medium.push(middle,middle+2+3*i,middle+1+3*i)
   const layers=[geometry,null,null]
   for(let k of [1,2]){
     const geom=layers[k]=new T.BufferGeometry()
     for(let [id,a] of Object.entries(geometry.attributes))geom.setAttribute(id,a)
     geom.setIndex(k===1?medium:far)
   }
   const draws=layers.map((g,i)=>{
     const blooms=new T.InstancedMesh(g,m,colors.length)
     blooms.name='源树 · 光苞花 '+(i+1)
     blooms.instanceMatrix.setUsage(T.DynamicDrawUsage)
     blooms.instanceColor=new T.InstancedBufferAttribute(new Float32Array(colors.length*3),3).setUsage(T.DynamicDrawUsage)
     blooms.count=0;blooms.visible=false;blooms.frustumCulled=false
     parent.add(blooms)
     return blooms
   })
   const matrices=new Float32Array(colors.length*16),tint=new Float32Array(colors.length*3)
   const h=new T.Object3D(),c=new T.Color()
   for(let i=0;i<colors.length;i++){
     h.position.fromArray(heads,i*4)
     h.scale.setScalar(heads[4*i+3]*(.69+.39*rd()))
     h.rotation.set((rd()-.47)*1.19,turn*rd(),(rd()-.48)*1.39)
     h.updateMatrix();h.matrix.toArray(matrices,16*i)
     c.set(colors[i]).toArray(tint,3*i)
   }
   const loc=new T.Vector3(),last=new T.Vector3(1e6,1e6,1e6),eye=new T.Vector3()
   return cam=>{
     if(cam.position.distanceToSquared(last)<2.81)return
     last.copy(cam.position);eye.copy(last).sub(parent.parent.position)
     for(let mesh of draws)mesh.count=0
     for(let i=0;i<colors.length;i++){
       let d=eye.distanceToSquared(loc.fromArray(heads,i*4))
       if(d>168*168)continue
       let mesh=draws[d<29*29?0:d<79*79?1:2],n=mesh.count++
       const mat=mesh.instanceMatrix.array,col=mesh.instanceColor.array
       for(let j=0;j<16;j++)mat[n*16+j]=matrices[i*16+j]
       for(let j=0;j<3;j++)col[n*3+j]=tint[i*3+j]
     }
     for(let mesh of draws){
       mesh.visible=mesh.count>0
       if(!mesh.visible)continue
       mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
       mesh.boundingSphere=null
     }
   }
 }
 return {add,finish}
}

// Reuse the same bent leaves at three contour sampling rates. No change to
// sun colour or silhouettes along a petal, just fewer folds from afar.
function bayLeafDetail(T,root,mesh){
 if(!mesh)return
 const g=mesh.geometry,p=g.attributes.position.array
 if(p.length%45)return
 const n=p.length/45
 const hi=[],mid=[],lo=[1,6,7,1,7,8,7,6,13,8,7,13]
 for(let i=0;i<4;i++)for(let j=0;j<2;j++){
    let a=i*3+j
    hi.push(a,a+3,a+4,a,a+4,a+1)
    if(i%2===0)mid.push(a,a+6,a+7,a,a+7,a+1)
 }
 const last=new T.Vector3(1e5,1e5,1e5),eye=new T.Vector3()
 const index=g.index.array
 g.index.setUsage(T.DynamicDrawUsage)
 return cam=>{
   if(last.distanceToSquared(cam.position)<6.25)return
   eye.copy(cam.position).sub(root.position);last.copy(cam.position)
   let m=0
   for(let i=0;i<n;i++){
     const dx=p[i*45]-eye.x,dy=p[i*45+1]-eye.y,dz=p[i*45+2]-eye.z
     const d=dx*dx+dy*dy+dz*dz
     if(d>211*211)continue
     const ids=d<32*32?hi:d<73*73?mid:lo
     for(let j=0;j<ids.length;j++)index[m++]=15*i+ids[j]
   }
   g.setDrawRange(0,m)
   if(m>0){g.index.addUpdateRange?.(0,m);g.index.needsUpdate=true}
 }
}
