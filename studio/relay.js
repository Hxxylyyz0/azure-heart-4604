// A grafted tree over the city archive. The trunk carries three independent
// light paths. Smaller branches support overlapping, sun-shaded leaf sprays.
function makeRelay(T,scene){
 const hub=new T.Group(); hub.position.set(-870,-24.44,0); hub.scale.set(1.22,1.65,1.22); hub.name='源之大树 · 斯布林蒂';scene.add(hub)
 const V=T.Vector3,Vec=(x,y,z)=>new V(x,y,z),polar=(a,r,y)=>Vec(r*Math.cos(a),y,r*Math.sin(a))
 const rand=rng(4600),pi=Math.PI,range=(a,b)=>mix(a,b,rand())
 const core=0x173452,ink=0x142856,white=0xfaf5d5,alloy=0x8fa9af,gold=0xffd284,teal=0x047673,cyan=0x29ffbc,ice=0xb6fff2
 const solid=new T.MeshPhongMaterial({vertexColors:true,shininess:17,specular:0x364745})
 solid.userData.coast='wood'
 const glow=new T.MeshBasicMaterial({vertexColors:true})
 const clock={value:0},phase={value:0}
 const current=new T.ShaderMaterial({uniforms:{time:clock,dusk:phase},vertexColors:true,
 vertexShader:`
 centroid varying vec3 rgb;
 centroid varying vec2 delay;
 void main(){
   vec3 normal0=normalize(normalMatrix*normal);
   float tilt=abs(dot(normal0,normalize(-(modelViewMatrix*vec4(position,1.)).xyz)));
   rgb=color*(.47+.53*pow(tilt,.71));delay=uv;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`
 uniform float time,dusk;
 centroid varying vec2 delay;
 centroid varying vec3 rgb;
 void main(){
   float x=fract(delay.x-time*.36+delay.y);
   float pulse=smoothstep(.75,.993,x);
   float dots=pow(max(0.,cos(x*31.4159)),11.);
   vec3 col=rgb*(.53+.27*dots+.67*pulse)+vec3(.48,.95,1.)*pulse;
   col*=.54+.69*dusk;
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }`})
 const glass=new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.67,side:T.DoubleSide,depthWrite:false,specular:0xe8fffa,shininess:32,emissive:0x034153})
 const batches=new Map(),cache=new Map(),helper=new T.Object3D(),v=new V(),n=new T.Matrix3(),C=new T.Color()
 function stamp(geo,pt,x,y,z,tint,mat=solid,rot=0,delay=0,l=0){
 if(!batches.has(mat))batches.set(mat,{p:[],n:[],c:[],i:[],uv:[],parts:[],skyline:[]})
  const b=batches.get(mat),base=b.p.length/3,a=geo.attributes,p=a.position,normal=a.normal,uv=a.uv
  b.parts.push(b.i.length)
 helper.position.copy(pt);helper.scale.set(x,y,z)
  if(rot.isQuaternion)helper.quaternion.copy(rot)
  else helper.rotation.set(0,rot,0)
  helper.updateMatrix();n.getNormalMatrix(helper.matrix)
  C.set(tint)
  for(let j=0;j<p.count;j++){
   v.fromBufferAttribute(p,j).applyMatrix4(helper.matrix)
   b.p.push(v.x,v.y,v.z)
   b.uv.push(uv.getX(j)*l,delay)
   v.fromBufferAttribute(normal,j).applyMatrix3(n).normalize()
   b.n.push(v.x,v.y,v.z)
   b.c.push(C.r,C.g,C.b)
  }
  const index=geo.index?.array
  if(index)for(let i=0;i<index.length;i++)b.i.push(base+index[i])
 else for(let i=0;i<p.count;i++)b.i.push(base+i)
 // Re-use vertex data for the distant tree, with fewer longitudinal slices.
 // Retain both end rings on every branch, including the luminous capillaries.
 const spec=geo.userData.rings
 if(spec){
   const {sides,steps,seam}=spec,stride=sides+(seam?1:0)
   const jump=steps>23?3:2
   for(let k=0;k<steps;k+=jump){
     const s=base+k*stride,t=base+Math.min(k+jump,steps)*stride
     for(let j=0;j<sides;j++){
       const next=seam?j+1:(j+1)%sides
       if(seam)b.skyline.push(s+j,t+j,s+next,t+j,t+next,s+next)
       else b.skyline.push(s+j,s+next,t+j,s+next,t+next,t+j)
     }
   }
 }else for(let i=b.parts[b.parts.length-1];i<b.i.length;i++)b.skyline.push(b.i[i])
 }
 function drum(pt,r,h,paint,mat=solid,facets=12,ratio=1,a=0){
  const id=facets+','+ratio
  if(!cache.has(id))cache.set(id,new T.CylinderGeometry(ratio,1,1,facets))
  stamp(cache.get(id),pt,r,h,r,paint,mat,a)
 }
 const cube=new T.BoxGeometry(),oct=new T.OctahedronGeometry(),zero=Vec(0,0,0)
 function tube(points,r0,r1,tint,mat=solid,delay=0,steps=12){
  const curve=new T.CatmullRomCurve3(points,false,'catmullrom',.36)
  const g=new T.TubeGeometry(curve,steps,1,mat===solid?7:4,false)
  const p=g.attributes.position,u=g.attributes.uv,nn=g.attributes.normal
  for(let i=0;i<p.count;i++){
   const d=mix(r0,r1,u.getX(i))-1
   p.setXYZ(i,p.getX(i)+nn.getX(i)*d,p.getY(i)+nn.getY(i)*d,p.getZ(i)+nn.getZ(i)*d)
  }
 g.userData.rings={steps,sides:mat===solid?7:4,seam:true}
 stamp(g,zero,1,1,1,tint,mat,0,delay,curve.getLength()/48)
 }
 const pinLights=[],ribbons=[]
 function tip(pt,w,c=ice){stamp(oct,pt,w,w*1.34,w,c,glow);pinLights.push(pt.x,pt.y,pt.z)}
 function shift(p,y){return Vec(p.x,p.y+y,p.z)}
 const pads=[],wisps=[]
 const plus=(p,x,y,z)=>Vec(p.x+x,p.y+y,p.z+z)
 // Fine grain diffuses specular light along the lower buttresses. Keep
 // the crown on the lighter material; it is the skyline at a distance.
 const rind=new T.MeshPhongMaterial({vertexColors:true,shininess:16,specular:0x304f55})
 rind.userData.coast='wood'
 rind.onBeforeCompile=p=>{
   p.vertexShader='varying vec3 cambium;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncambium=position;')
   p.fragmentShader='varying vec3 cambium;\n'+p.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float h=cambium.y;
    float a=atan(cambium.z+.001,cambium.x)+.002*sin(.21*h);
    float d=a-.011*h+.012*sin(30.*a+.16*h)+.002*sin(162.*a-.35*h);
    float striation=sin(141.*d+1.2*sin(44.*a))+.41*sin(389.*d);
    float grain=.8+.2*smoothstep(-.56,.48,striation)+.13*cos(47.*d+.3*h);
    diffuseColor.rgb*=mix(grain,1.,smoothstep(.001,.017,fwidth(a)));
   `)
 }
 const spine=[Vec(0,45,0),Vec(-2,58,0),Vec(2,76,2),Vec(3,91,5),Vec(-4,106,2),Vec(-8,124,-1),Vec(-4,142,0),Vec(8,162,3),Vec(15,183,-1),Vec(12,204,-7),Vec(6,232,-5),Vec(10,254,2)]
 const radii=[25,18.4,15.4,15.7,17,15,13.6,11,9,7,4.5,1.4]
 function bark(points,rs,paint,steps=18,sides=9,offset=0,mat=solid){
  const curve=new T.CatmullRomCurve3(points,false,'catmullrom',.43)
  // Parallel transport on a curved centreline keeps the vein ridges continuous.
  const P=[],N=[],U=[],I=[],tan=new V(),up=new V(),left=new V(0,0,1),pos=new V(),norm=new V()
  for(let i=0;i<=steps;i++){
   let t=i/steps,q=t*(rs.length-1),index=Math.min(rs.length-2,Math.floor(q))
   let radius=mix(rs[index],rs[index+1],q-index)
   curve.getPoint(t,pos);curve.getTangent(t,tan)
   up.crossVectors(tan,left).normalize();left.crossVectors(up,tan).normalize()
   for(let j=0;j<sides;j++){
    let angle=j*TAU/sides+offset+t*1.1
    norm.copy(left).multiplyScalar(Math.cos(angle)).addScaledVector(up,Math.sin(angle))
    let r=radius*(1+.068*Math.sin(j*TAU*5/sides-t*2.4)+.041*Math.cos(j*TAU*3/sides))
    P.push(pos.x+norm.x*r,pos.y+norm.y*r,pos.z+norm.z*r)
    N.push(norm.x,norm.y,norm.z);U.push(t,angle)
    if(i){
     const a=(i-1)*sides+j,b=(i-1)*sides+(j+1)%sides
     I.push(a,b,a+sides,b,b+sides,a+sides)
    }
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I)
 g.userData.rings={steps,sides,seam:false}
 stamp(g,zero,1,1,1,paint,mat)
 }
 const weatherLeaves=typeof bayBotany==='function'?bayBotany(T,scene):null
 const entry=growHeartwood(T,scene)
 bark([Vec(0,27,0),Vec(0,36,0),...spine],[13,15,16.96,17.35,...radii.slice(2)],0x154958,92,36,0,rind)
 for(let i=0;i<15;i++){
  const a=i*TAU/15+.08,heel=range(14,24),q=range(-.12,.14)
  const path=[],width=[.23,.79,1.53,2.39,3.17,3.35,3.24,3.1,3.6,3,2.1,1.7,.3]
  const offset=[-3.4,-1.24,-1.27,-1.51,-1.15]
  for(let j=0;j<5;j++){
    const h=[heel,29,41,51,59][j]
    const p=entry.shaft(.086-a-q*.39,h,offset[j])
    path.push(Vec(p.x/1.22,(h+30.823)/1.65,p.z/1.22))
  }
  for(let j=1;j<=8;j++){
   path.push(spine[j].clone().add(polar(a+j*.145+.075*Math.sin(j*1.48)+q*.56,radii[j]*.97,0)))
  }
  bark(path,width,i%3===1?0x336a70:i%3?0x275b68:0x194e5e,88,14,0,rind)
  const f=path.map((p,j)=>{
    const radial=j<=4?Math.atan2(p.z,p.x):a+(j-4)*.145+.075*Math.sin((j-4)*1.48)+q*.56
    const delta=polar(radial,width[j]*1.011,-.08)
    return p.clone().add(delta)
  })
  tube(f,.37,.23,i%3?ice:gold,current,i*.32,92)
  if(i%3===0)tube(f.map((p,j)=>p.clone().add(polar(Math.atan2(p.z,p.x)+pi*.5,width[j]*.51,0))),.26,.19,gold,solid,0,82)
 }
 function crown(p,w,h,d,shade,anchor=p){
  pads.push({p,w,h,d,shade,anchor})
 }
 // Primary limbs are irregular in plan and in elevation. Each carries a
 // different fan of smaller, backtracking forks under the outer foliage.
 const limbs=[
  [.40,155,153,4], [2.68,154,161,4], [1.50,112,156,5], [4.46,126,166,5],
  [5.53,148,184,5], [3.52,148,181,5], [.98,146,184,5], [2.08,129,193,5],
  [.17,129,202,6], [2.98,122,213,6], [4.05,121,215,6], [5.08,116,222,6],
  [1.41,95,213,6], [2.54,78,234,7], [.61,87,230,7], [3.48,71,241,7],
  [5.75,74,239,7],[4.52,50,247,7], [1.88,41,251,8],[.11,39,257,8]]
 for(let i=0;i<limbs.length;i++){
  const [a,r,y,id]=limbs[i],org=spine[id],dir=i%2?1:-1
  const end=polar(a,r,y-7),mid=polar(a-.12*dir,r*.54,mix(org.y,y,.54))
  let limb=[spine[id-1].clone(),org.clone().add(polar(a+.20*dir,r*.146,1)),
   polar(a+dir*.05,r*.32,mix(org.y,y,.38)),mid,
   polar(a-.03*dir,r*.78,y-19),polar(a+.016*dir,r*.94,y-17),end]
  const size=range(.88,1.16)*(id<=5?1:id===6?.84:.73)
  bark(limb,[9,10.7,8.6,6.86,5.1,3.43,1.6].map(v=>v*size),i%4===1?0x29475d:0x213958,36,16)
  const flank=limb.map((p,j)=>p.clone().add(polar(a-pi/2,(8-j)*size*.99,size*(-3+j*.35))))
  bark(flank,[4.5,4.1,3.1,2.6,1.91,1.3,.5].map(v=>v*size),i%3?0xa4b2a4:0xd2c197,22,7)
  const line=limb.map((p,j)=>plus(p,-.4,-size*(8.52-j*1.17),size*(4.5-.53*j)))
  tube(line,1.21,.47,i%4?cyan:gold,current,a,32)
  const flow=limb.map((p,j)=>plus(p,0,-[8.91,10.96,8.76,7.1,5.3,3.62,1.53][j]*size,.42))
  flow[0]=spine[id-1].clone().add(polar(a,16,1))
  tube(flow,1.3,.41,i%6===0?gold:ice,current,a,28)
  for(let side of [-1,1]){
    const edge=limb.map((q,j)=>q.clone().add(polar(a+side*pi*.5,[9,10.95,8.62,7.06,5.36,3.57,1.69][j]*size,.36)))
    tube(edge,.83,.29,side>0?ice:gold,current,a,26)
  }
  if(i===0||i===1||i===12){
   const j=[0,1,12].indexOf(i),tint=[0x45ffd1,0xffd680,0x69efec][j]
   let p=[Vec(0,35,21),Vec(-8+8*j,46,22),Vec(-9+8*j,58,22),Vec(-5+7*j,76,21),Vec(-3+7*j,92,23)]
   if(i===12)p.push(Vec(-3,111,23),Vec(-6,127,18))
   p.push(...line.slice(1).map((v,l)=>plus(v,0,.4,Math.max(1.5,5-l*.6))))
   tube(p,1.65,.65,gold,solid,0,36)
   p=p.map(v=>plus(v,0,-.38,1.28))
   tube(p,1.24,.48,tint,current,.19*j,36)
   ribbons.push({curve:new T.CatmullRomCurve3(p,false,'catmullrom',.36),tint})
  }
  const shade=range(-.093,.072)
  crown(shift(end,7),range(23,33),range(12,19),range(24,32),shade+.06,end)
  for(let j=0;j<5;j++){
   const sign=j%2?-1:1,idx=[3,3,4,4,5][j],base=limb[idx]
   const angle=a+sign*range(.57,1.35)
   const spread=range(28,54)*(id>6?.85:1)
   const high=(j<2?range(23,44):range(12,28))
   const shoot=base.clone().add(polar(angle,spread,high))
   const elbow=base.clone().lerp(shoot,.47).add(polar(angle+.7,range(2,8),-2))
   const fork=[base,elbow,shoot.clone().add(polar(angle+1.42,4,-8)),shoot]
   const w=j<2?4.7:3.65
   bark(fork,[w*size,w*.6*size,w*.37,.63],j%3?0x223a56:0x386563,10,7)
   const fDelay=j%2?rand():a
   const conductor=[flow[idx],fork[1].clone().add(polar(angle+pi/2,w*size*.66,-.85)),plus(fork[2],0,-.42,1.34),shoot]
   tube(conductor,.77,.24,i%3?cyan:gold,current,a+new T.CatmullRomCurve3(flow.slice(0,idx+1)).getLength()/48,13)
   tube(fork.map((v,n)=>v.clone().add(polar(angle-pi/2,[w*size,w*.64*size,w*.4,.54][n],.2))),.43,.14,ice,current,fDelay,11)
   const rw=range(17,28),hh=range(10,17)
   crown(shift(shoot,3),rw,hh,rw*range(.78,1.28),shade+range(-.07,.07),shoot)
   for(let n=0;n<3;n++){
    const start=n===2?fork[2]:elbow,b=angle+n*2.2
    const finish=shoot.clone().add(polar(b,range(10,22),range(-7,4)))
    const lower=finish.clone().add(polar(b-.32,-4,-6))
    bark([start,lower,finish],[1.58,.85,.29],0x28465d,5,5)
    tube([conductor[n===2?2:1],plus(lower,.65,-.58,.27),finish],.44,.13,ice,current,fDelay,7)
    if(rand()<.59)crown(finish,range(8,15),range(6,10),range(9,16),shade-.05)
    if(n===1&&id<=6&&rand()>.22){
     const len=range(9,28)
     let p=[lower,plus(lower,1,-len*.43,.5),plus(lower,2,-len,-1)]
     wisps.push([lower,len])
     tube(p,.26,.058,i%3?teal:gold,current,rand(),5);tip(p[2],range(.52,1.01),i%3?ice:gold)
    }
   }
  }
 }
 crown(Vec(4,261,1),38,20,36,.1,spine.at(-1))
 // On the outer edge of the crown each conductor unfolds into a real
 // double-curved spray. Texture coordinates encode distance along a blade.
 const leafTips=[],wireRand=rng(10043)
 const arr=[],uvs=[],indices=[],compact=[],parameters=[]
 function blade(origin,theta,span,slant,scale,mode,delay){
   const start=arr.length/3,div=mode?9:5
   const vx=Math.cos(theta),vz=Math.sin(theta)
   const direction=Vec(vx*Math.cos(slant),Math.sin(slant),vz*Math.cos(slant))
   const across=Vec(-vz,0,vx),up=Vec(-vx*Math.sin(slant),Math.cos(slant),-vz*Math.sin(slant))
   for(let i=0;i<=div;i++){
     const u=i/div,fold=Math.sin(u*pi)
     const p=origin.clone().addScaledVector(direction,u*span)
        .addScaledVector(up,mode?span*(.19*fold-.12*u*u):0)
        .addScaledVector(across,.073*span*fold)
     for(let j=0;j<3;j++){
       const side=j-1,w=scale*(mode?.008+Math.pow(fold,.72)*(1.15-.39*u):1-.69*u)
       const pt=p.clone().addScaledVector(across,w*side).addScaledVector(up,w*(Math.abs(side)*.28+side*(u-.3)*.93))
       arr.push(pt.x,pt.y,pt.z)
       uvs.push(side,u)
       parameters.push(delay+u*span,mode)
       if(i&&j){
         let idx=arr.length/3-1
         indices.push(idx-4,idx-3,idx,idx,idx-1,idx-4)
         if(i%3===0||i===div){
            const back=3*(i%3||3)
            compact.push(idx-back-1,idx-back,idx,idx,idx-1,idx-back-1)
         }
       }
     }
   }
 }
 for(let b=0;b<3;b++){
   const a=b*TAU/3
   blade(zero,a,7,pi/2,.12,0,0)
 }
 for(let j=0;j<11;j++){
   const angle=j*2.402+.23, u=.055+j*.093,span=4.4-1.8*u+Math.sin(j*3.1)*.4
   blade(Vec(0,u*7,0),angle,span,.23+.91*u,.18*span,.65+.35*wireRand(),u*7)
 }
 function shoot(p,dir,r,delay){
   leafTips.push({p,dir,r,delay})
 }
 function lace(pad,pass){
   const {p,w,h,d}=pad
   const az=Math.atan2(p.z,p.x), a=az+pass*2.41+wireRand()*.5
   const rise=pass===0?-.78:pass===1?.81:wireRand()*.83-.43
   const grow=(u,v,k)=>plus(p,w*k*Math.cos(u)*Math.cos(v),h*k*Math.sin(v),d*k*Math.sin(u)*Math.cos(v))
   const shoulder=grow(a+.16,rise*.8,.82),joint=grow(a,rise,1.055)
   const base=pad.anchor||p,sp=[base,shift(p,-2.4),shoulder,joint]
   const color=wireRand()<.16?gold:ice
   const f=base.y/48
   tube(sp,.55,.20,0x105a66,solid,0,8)
   const trace=sp.map((v,j)=>plus(v,.17,Math.sign(rise)*(.35-j*.062),.13))
   tube(trace,.35,.145,color,current,f,8)
   const branchDelay=f+new T.CatmullRomCurve3(trace,false,'catmullrom',.36).getLength()/48
   for(let j=-1;j<=1;j++){
     const v=rise+j*.19+.062,ang=a+.38*j
     let tipPoint=grow(ang,v,1.18+wireRand()*.082),mid=joint.clone().lerp(tipPoint,.6).add(polar(a,.63,.39))
     tube([trace[3],mid,tipPoint],.19,.071,j?cyan:color,current,branchDelay,4)
     const endDelay=branchDelay+(trace[3].distanceTo(mid)+mid.distanceTo(tipPoint))/48
     const vec=tipPoint.clone().sub(mid).normalize()
     shoot(tipPoint,vec,.63+.41*wireRand(),endDelay)
   }
 }
 for(const pad of pads){
   if(pad.w<16)continue
   for(let j=0;j<(pad.w>22?4:2);j++)lace(pad,j)
 }
 // Eyepiece at the summit. These fronds and midribs are visible in silhouette.
 let tipGuide=[spine.at(-1),Vec(10,269,2),Vec(8,279,4),Vec(6,286,4)]
 bark(tipGuide,[1.5,1,.68,.18],teal,14,12)
 tube(tipGuide.map((p,i)=>plus(p,1.42-i*.41,0,0)),.61,.19,gold,current,0,16)
 for(let j=0;j<9;j++){
   const a=j*2.3999,pt=polar(a,6+j%3,280+Math.sin(j*3)*1.13).add(Vec(7,0,4))
   const mid=tipGuide[2].clone().lerp(pt,.6).add(Vec(0,-1,0))
   tube([tipGuide[2],mid,pt],.33,.11,ice,current,25/48,6)
   shoot(pt,polar(a,.78,.67).normalize(),1,25/48+mid.distanceTo(pt)*2/48)
 }
 drum(tipGuide[3],.51,.66,0x143359,solid,12,1.15)
 drum(shift(tipGuide[3],.34),.61,.14,gold,glow,12)
 tip(shift(tipGuide[3],.54),.34,gold)
 shoot(tipGuide[3],Vec(.11,.992,-.08).normalize(),1.56,32/48)
 const leafBlade=new T.BufferGeometry()
 leafBlade.setAttribute("position",new T.Float32BufferAttribute(arr,3))
 leafBlade.setAttribute("uv",new T.Float32BufferAttribute(uvs,2))
 leafBlade.setAttribute("vessel",new T.Float32BufferAttribute(parameters,2))
 leafBlade.setAttribute("start",new T.InstancedBufferAttribute(new Float32Array(leafTips.map(o=>o.delay)),1))
 leafBlade.setIndex(indices);leafBlade.computeVertexNormals()
 const optics=new T.InstancedMesh(leafBlade,new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{time:clock,dusk:phase,...weatherLeaves?.u,leafPlate:{value:globalThis.stock?.canopies||null}},
   vertexShader:`
    attribute vec2 vessel;
    attribute float start;
    uniform vec3 forestSun;
    varying float birth;
    uniform float time;
    varying vec2 st;
    varying vec4 phase;
    varying float inclination;
    void main(){
      vec3 pos=position;
      vec3 q=instanceMatrix[3].xyz;
      vec3 p=(instanceMatrix*vec4(pos,1.)).xyz;
      float gust=sin(dot(q,vec3(.12,.14,.082))+time*1.9);
      float bend=pow(max(0.,vessel.x*.095),1.9);
      p+=vec3(.39*gust,.15*gust,sin(q.z+time*.9)*.22)*bend;
      vec4 eye=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*eye;
      st=uv;
      phase=vec4(start+vessel.x*.0208333-time*.36,vessel.y,fract(start*2.617),-eye.z);
      birth=start;
      inclination=dot(normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal),forestSun);
    }`,fragmentShader:`
    varying vec2 st;
    varying vec4 phase;
    varying float inclination,birth;
    uniform float forestNight,forestGlow;
    uniform vec3 forestFill,forestKey;
    uniform sampler2D leafPlate;
    void main(){

      bool plain=birth<0.;
      float x=abs(st.x),y=st.y;
      float fine=min(.32,1.4*fwidth(x));
      float rib=1.-smoothstep(.022,.055+fine,x);
      float finger=abs(fract((y-.22*x-.044*x*x)*8.)-.5);
      float artery=1.-smoothstep(.014,.052+min(.25,fwidth(finger)),finger);
      float vein=max(rib,.78*artery*(1.-x*.72));
      float edge=smoothstep(.954-fine*.38,.992,x);
      float pulse=smoothstep(.75,.993,fract(phase.x+.035*x));
      float f=clamp(.18+.24*inclination+.33*y+.34*phase.z,0.,1.);
      vec3 leaf=mix(vec3(.009,.116,.147),vec3(.026,.457,.391),f);
      leaf=mix(leaf,vec3(.345,.684,.323),smoothstep(.71,1.,f)*.68);
      vec3 color=phase.z>.83?vec3(1.,.72,.29):vec3(.114,.916,.759);
      float slot=phase.z>.65?3.:1.;
      vec2 arc=vec2((.135+.162*sin(y*3.14159))*st.x,.139+.728*y);
      vec3 matter=texture2D(leafPlate,.25*(vec2(slot+.5,.0)+arc)).rgb;
      float pigment=pow(clamp(matter.g*(slot>2.?1.006:1.427),.21,1.49),2.13);
      vec3 sun=forestFill*(.64+.115*y)+forestKey*(.121+.60*max(0.,inclination)+.27*abs(inclination));
      vec3 col=leaf*pigment*phase.y*sun;
      float power=.15+.67*forestNight+.17*forestGlow;
      if(phase.y<.1){vein=1.;col+=leaf*.19;}
      if(plain){
        col*=.874;
        col+=color*power*(.071+.12*y+.114*vein+.076*pulse);
      }else{
        col+=color*power*(vein*(.36+.92*pulse)+.24*pulse*exp(-x*2.4)+.16*edge);
        col+=vec3(.62,1.,1.)*pulse*(.031+.17*forestNight);
      }
      col=mix(col,mix(vec3(.44,.613,.72),vec3(.075,.107,.145),forestNight),.21*smoothstep(180.,640.,phase.w));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
 }),leafTips.length)
 const baseAxis=Vec(0,1,0)
 leafTips.forEach(({p,dir,r},i)=>{
   helper.position.copy(p);helper.quaternion.setFromUnitVectors(baseAxis,dir)
   helper.rotateY(i*1.63);helper.scale.setScalar(r);helper.updateMatrix()
   optics.setMatrixAt(i,helper.matrix)
 })
 optics.name='源之大树 · 叶脉光导';hub.add(optics)
 // Distant leaves retain the exact same silhouette tips and veins. Only
 // the number of curve samples changes; the attributes stay on the GPU.
 const coarse=new T.BufferGeometry()
 for(let [id,attribute] of Object.entries(leafBlade.attributes))coarse.setAttribute(id,attribute)
 coarse.setIndex(compact)
 const middle=new T.InstancedMesh(coarse,optics.material,optics.count)
 middle.instanceMatrix=optics.instanceMatrix;middle.name='源之大树 · 远景光叶';hub.add(middle)
 // Branches above the photosynthetic layer form an open crown of luminous nodes.
 const crownRand=rng(4871)
 for(let j=0;j<28;j++){
   const a=j*2.39996,r=120+crownRand()*46,h=267-r*.52+crownRand()*10
   const anchor=polar(a,r*.75,h-26)
   const heel=polar(a-.055,r*.9,h-12)
   const lens=polar(a+.061,r,h)
   const joint=polar(a+.068,r+3.6,h+7)
   const pts=[anchor,heel,lens,joint]
   bark(pts,[1.42,1.12,.6,.29],0x157172,11,7)
   tube(pts.map(p=>shift(p,.82)),.63,.29,j%5?ice:gold,current,a,14)
   for(let n of [-1,1]){
     const v=polar(a+n*.077,r+7,h+4.6+n*1.21)
     tube([lens,lens.clone().lerp(v,.58).add(Vec(0,-1.2,0)),v],.33,.17,j%3?cyan:gold,current,a+.6,6)
     tip(v,.55,j%3?ice:gold)
   }
   tip(joint,.74,j%5?ice:gold)
 }
 // Data pods hang in small, uneven racemes from the lowest living branches.
 const fruitRand=rng(4389)
 for(const pad of pads){
  const {p,w,h}=pad
  if(w<18||p.y>181||Math.hypot(p.x,p.z)<97)continue
  for(let i=0;i<3;i++){
   const angle=fruitRand()*TAU,l=(i===1?30:17)+fruitRand()*12
   const foot=p.clone().add(polar(angle,w*.43,-h*.57))
   const end=plus(foot,1.1,-l,-.85)
   tube([foot,plus(foot,.1,-l*.5,.35),end],.24,.095,fruitRand()<.5?ice:gold,current,i*.7,7)
   for(let j=1;j<13;j++){
    const u=j/14,q=foot.clone().lerp(end,u)
    if(fruitRand()<.27)continue
    const r=(1-u)*1.18+.28
    const pt=plus(q,(j%2?1:-1)*r,0,.45)
    stamp(oct,pt,r,r*1.7,r*.71,j%4?0x039c87:0x49f2bf,j%4?solid:glow,new T.Quaternion().setFromAxisAngle(Vec(0,0,1),j%2?.72:-.72))
   }
   drum(end,.76,.72,gold,solid,6,.56)
   tip(shift(end,-1.4),i===1?1.19:.83,i===1?0xffdf8d:0x6effdf)
  }
 }
 let crownPass=null
 if(typeof sourceTreeCrown==='function'&&globalThis.stock?.canopies){
   crownPass=sourceTreeCrown(T,scene,hub,pads,wisps,optics)
 }else{
 // A spray contains groups of pointed leaf pairs sharing a stem. Its
 // channels encode the sun-facing edge, pigment and areas of open air.
 const cv=document.createElement('canvas');cv.width=cv.height=256
 const ctx=cv.getContext('2d')
 function leaf(x,y,a,w,l,br){
  ctx.save();ctx.translate(x,y);ctx.rotate(a)
  let paint=ctx.createLinearGradient(0,0,0,-l)
  paint.addColorStop(0,'rgb('+Math.round(br*.45)+',0,0)')
  paint.addColorStop(1,'rgb('+br+',0,0)')
  ctx.fillStyle=paint
  ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-w*.52,-l*.25,-w*.64,-l*.64,0,-l)
  ctx.bezierCurveTo(w*.23,-l*.6,w*.89,-l*.24,0,0);ctx.fill()
  ctx.fillStyle='rgba(255,0,0,.24)'
  ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-w*.52,-l*.25,-w*.64,-l*.64,0,-l);ctx.closePath();ctx.fill()
  ctx.strokeStyle='rgba(95,255,0,.96)';ctx.lineWidth=1.6
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-.04*w,-l);ctx.stroke()
  for(let i=0;i<5;i++){
   ctx.lineWidth=.8;ctx.beginPath()
   ctx.moveTo(0,-l*(.19+i*.103))
   ctx.lineTo(w*(i%2?.28:-.31),-l*(.37+i*.103));ctx.stroke()
  }
  ctx.restore()
 }
 for(let i=0;i<9;i++){
  const a=i*2.4,q=range(-.24,.24),b=a+q
  let x=128+Math.sin(a)*7,y=128-Math.cos(a)*7
  ctx.strokeStyle='#73ee00';ctx.lineWidth=2.5
  ctx.beginPath();ctx.moveTo(128,128);ctx.lineTo(x+Math.sin(b)*78,y-Math.cos(b)*78);ctx.stroke()
  for(let j=0;j<5;j++){
   let len=j*14
   leaf(x+Math.sin(b)*len,y-Math.cos(b)*len,b+(j%2===0?1:-1)*range(.41,1.23),range(16,35),range(32,63),Math.floor(range(132,249)))
  }
  leaf(x+Math.sin(b)*69,y-Math.cos(b)*69,b,range(14,22),range(39,51),237)
 }
 const sprays=new T.CanvasTexture(cv);sprays.anisotropy=2
 const leafGeo=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(1,1)
 leafGeo.index=plane.index;leafGeo.attributes.position=plane.attributes.position;leafGeo.attributes.uv=plane.attributes.uv
 const loc=[],data=[]
 function sprig(p,r,light,style){
  loc.push(p.x,p.y,p.z,r);data.push(range(-pi,pi),light,style,rand())
 }
 const sunward=Vec(.67,.88,.31).normalize(),normal=new V(),sample=new V()
 for(const pad of pads){
  const {p,w,h,d,shade}=pad
  // Precompute local exposure along the light direction through neighbouring
  // lobes, so the undersides stay indigo while the rim reads as sunlit mint.
  let block=0
  for(const other of pads){
   if(other===pad)continue
   sample.subVectors(other.p,p)
   const along=sample.dot(sunward)
   if(along<6||along>88)continue
   let extent=other.w*.81
   block+=Math.max(0,1-(sample.lengthSq()-along*along)/extent**2)*(1-along/97)
  }
  const exposure=Math.min(.34,block*.14)
  const count=Math.ceil(w*d*.34)
  const contour=range(.2,6),g=rand()
  for(let j=0;j<count;j++){
   let y=range(-1,1),a=j*2.39996,side=Math.sqrt(1-y*y)
   normal.set(Math.sin(a)*side,y,Math.cos(a)*side)
   let radius=range(.68,1.045)+.085*Math.cos(a*5+contour+y*2)+.08*Math.sin(a*3+contour-y*4)
   sample.set(normal.x*w*radius,normal.y*h*radius,normal.z*d*radius).add(p)
   const dot=normal.dot(sunward)
   const light=.38+.32*dot+.146*normal.y+.135*(p.y-209)/74+shade+.2*(radius-.81)-exposure+range(-.057,.058)
   sprig(sample,range(7.9,14.4),light,g)
  }
 }
 for(const [start,h] of wisps){
  for(let i=0;i<h*.74;i++){
   let f=i/(h*.74)
   if(f>.56&&rand()>.73)continue
   sprig(plus(start,range(-1,1)+2*f,-h*f,range(-.8,.8)),(1-f*.9)*3.6,.31+range(-.15,.29),.74)
  }
 }
 leafGeo.setAttribute('offset',new T.InstancedBufferAttribute(new Float32Array(loc),4))
 leafGeo.setAttribute('parameters',new T.InstancedBufferAttribute(new Float32Array(data),4))
 leafGeo.instanceCount=loc.length/4
 const leaves=new T.Mesh(leafGeo,new T.ShaderMaterial({
  uniforms:{time:clock,dusk:phase,spray:{value:sprays}},
  vertexShader:`
   uniform float time;
   attribute vec4 offset,parameters;
   varying vec2 tex;
   centroid varying vec4 lighting;
   varying vec2 pulse;
   void main(){
    vec3 p=offset.xyz;
    float f=sin(p.x*.095+p.y*.076+p.z*.072+time*1.3)+.51*cos(p.z*.13-time*1.87+p.x*.027);
    p.x+=.46*f;
    p.y+=.16*f;
    vec4 eye=modelViewMatrix*vec4(p,1.);
    float a=parameters.x+.095*f;
    vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
    eye.xy+=q*offset.w*1.28;
    gl_Position=projectionMatrix*eye;
    tex=uv;
    lighting=vec4(parameters.y+.175*q.y+.048*q.x,parameters.z,-eye.z,parameters.w);
    float crest=.5+.5*cos(1.18*time-length(vec3(p.x*.73,p.y-94.,p.z*.73))*.088);
    pulse.x=pow(crest,17.)*(.36+.64*parameters.z);
    pulse.y=smoothstep(-96.,129.,p.x)+.31*smoothstep(177.,274.,p.y);
   }`,fragmentShader:`
   uniform float dusk;
   uniform sampler2D spray;
   varying vec2 tex;
   centroid varying vec4 lighting;
   varying vec2 pulse;
   void main(){
    vec4 s=texture2D(spray,tex);
    if(s.a<mix(.45,.16,smoothstep(3090.,5500.,lighting.z))) discard;
    float f=lighting.x;
    f=min(f,.68)+max(f-.68,0.)*.53+.245*(s.r-.54);
    f=clamp(f,0.,1.);
    vec3 a=vec3(.058,.098,.242);
    vec3 b=mix(vec3(.045,.243,.357),vec3(.024,.282,.297),lighting.y);
    vec3 c=mix(vec3(.011,.554,.58),vec3(.013,.625,.49),lighting.y);
    vec3 d=mix(vec3(.13,.852,.772),vec3(.19,.852,.590),lighting.y);
    vec3 e=vec3(.743,1.,.786);
    vec3 col=mix(a,b,smoothstep(.0,.28,f));
    col=mix(col,c,smoothstep(.21,.54,f));
    col=mix(col,d,smoothstep(.50,.78,f));
    col=mix(col,e,smoothstep(.74,1.,f));
    col+=(s.r-.5)*.073;
    if(lighting.w>.979&&f>.48)col=mix(col,vec3(1.,.883,.52),.44);
    vec3 late=col*vec3(1.04,.76,.93)+vec3(.20,.061,.065)*f;
    float rim=smoothstep(.59,.84,f)*pulse.y;
    late=mix(late,vec3(1.,.808,.52),clamp(.94*rim,0.,.93));
    col=mix(col,late,dusk);
    col+=vec3(.026,.165,.145)*pulse.x*(.36+s.r)*(.83+.5*dusk);
    col+=vec3(.24,.65,.42)*smoothstep(.93,.993,lighting.w)*pulse.x*s.r;
    float sap=pow(.5+.5*cos(2.25*pulse.y+5.1*pulse.x-3.2*length(tex-.5)),6.);
    col+=s.g*mix(vec3(.062,.378,.243),vec3(1.,.74,.28),step(.88,lighting.w))*(.35+1.47*sap+.4*pulse.x);
    float haze=smoothstep(275.,2150.,lighting.z)*(1.-smoothstep(380.,1180.,cameraPosition.y));
    col=mix(col,mix(vec3(.63,.871,1.),vec3(.97,.642,.56),dusk),haze*.75);
    gl_FragColor=vec4(col,1.);
   }`
 }))
// Billboard positions are supplied by the offset attribute, so Three's
// default unit-plane bounds would incorrectly clip the canopy when looking up.
const sprayBounds=new T.Box3(),sprayCenter=new T.Vector3()
for(let i=0;i<loc.length;i+=4)sprayBounds.expandByPoint(sprayCenter.fromArray(loc,i))
leafGeo.boundingBox=sprayBounds.expandByScalar(18)
leafGeo.boundingSphere=sprayBounds.getBoundingSphere(new T.Sphere())
leaves.name='源之大树 · 叶簇';hub.add(leaves)
 }
 // Holographic read/write orbits with moving packets.
 const tracks=[]
 function orbital(r,y,angle,dir,hue){
  const g=new T.Group();hub.add(g);g.position.y=y
  g.rotation.set(angle,.12,angle*.47)
  const wheel=new T.Group();g.add(wheel)
  const paint=new T.MeshBasicMaterial({color:hue,transparent:true,opacity:.85})
  const strip=new T.TorusGeometry(r,.41,5,106,TAU*.91)
  const mesh=new T.Mesh(strip,paint);mesh.rotation.x=Math.PI*.5;wheel.add(mesh)
  let chips=new T.InstancedMesh(cube,paint,64)
  for(let j=0;j<64;j++){
   let a=j*TAU/64
   helper.position.copy(polar(a,r+2.3,0));helper.rotation.set(0,-a,0)
   helper.scale.set(j%8===0?2.6:.87,.61,j%8===0?6:1.6);helper.updateMatrix()
   chips.setMatrixAt(j,helper.matrix)
  }
  wheel.add(chips)
  tracks.push([wheel,dir])
 }
 orbital(89,128,.158,.049,0x8affdf);orbital(91,128,.158,-.023,0xffdb91)
 orbital(35,78,-.18,.12,0x98ffe7);orbital(29,72,.18,-.17,0xffe0a4)
const branchMeshes=[]
for(const [mat,b] of batches){
  const g=new T.BufferGeometry()
  for(const [key,data,size] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,size))
 g.setIndex(b.i);const mesh=new T.Mesh(g,mat);hub.add(mesh)
 if(b.i.length>b.skyline.length){
   const full=g.index
   g.setIndex(b.skyline)
   branchMeshes.push({g,full,reduced:g.index})
 }
 }
 const beams=new T.BufferGeometry()
 const coords=new T.Float32BufferAttribute(new Float32Array(ribbons.length*54*3),3)
 const hues=[],power=[]
 ribbons.forEach(({tint})=>{
  for(let j=0;j<54;j++){
   const t=1-(j%18)/18
   power.push(t)
   hues.push(...new T.Color(tint).lerp(new T.Color(0xffffff),.38*t).toArray())
  }
 })
 beams.setAttribute('position',coords)
 beams.setAttribute('color',new T.Float32BufferAttribute(hues,3))
 beams.setAttribute('power',new T.Float32BufferAttribute(power,1))
 const packetMaterial=new T.ShaderMaterial({
  vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`
   attribute float power;
   varying float strength;
   varying vec3 tint;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    tint=color; strength=power;
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp((2600.+power*9200.)/max(-p.z,1.),1.,62.);
   }`,
  fragmentShader:`
   varying float strength;
   varying vec3 tint;
   void main(){
    float r=length(gl_PointCoord-.5)*2.;
    float a=exp(-r*r*8.)*.52+exp(-r*r*65.);
    gl_FragColor=vec4(tint,a*strength);
   }`
 })
 const pulses=new T.Points(beams,packetMaterial)
 pulses.frustumCulled=false;hub.add(pulses)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pinLights,3))
 const spark=new T.ShaderMaterial({uniforms:{time:clock,dusk:phase},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
 vertexShader:`
 uniform float time,dusk; varying float power;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  power=(.68+.28*sin(time*3.+position.y*.3))*(.71+.41*dusk);
  gl_Position=projectionMatrix*p;
  gl_PointSize=clamp(12000./max(-p.z,1.),.6,68.)*power;
 }`,fragmentShader:`
 varying float power;
 void main(){
  vec2 d=abs(gl_PointCoord-vec2(.5))*2.;
  float halo=pow(max(0.,1.-length(d)),3.);
  float star=pow(max(0.,1.-sqrt(d.x)-sqrt(d.y)),2.);
  gl_FragColor=vec4(.59,1.,.97,(halo+star*2.)*power);
 }`})
 hub.add(new T.Points(g,spark))
 // Small windborne points of light vent from the canopy, drifting outwards.
 const drift=new T.BufferGeometry(),fairies=[]
 for(let i=0;i<1360;i++){
  const a=range(0,TAU),r=range(10,166)
  const pt=polar(a,r,range(0,1))
  fairies.push(pt.x,pt.y,pt.z)
 }
 drift.setAttribute('position',new T.Float32BufferAttribute(fairies,3))
 const fireflies=new T.Points(drift,new T.ShaderMaterial({
  uniforms:{time:clock,dusk:phase},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float time,dusk;varying vec4 tint;
   void main(){
    float h=fract(position.y+time*(.035+.018*fract(position.x)));
    float phase=position.z+time*1.65;
    vec3 v=vec3(position.x+(17.+sin(phase*.52)*5.)*h,182.-h*(98.-length(position.xz)*.24)+sin(phase),position.z+cos(phase*.81)*3.);
    vec4 p=modelViewMatrix*vec4(v,1.);
    gl_Position=projectionMatrix*p;
    float twinkle=.64+.36*sin(2.*phase);
    gl_PointSize=clamp(3700.*(.6+fract(position.z))*(twinkle+.28)/max(1.,-p.z),1.,22.);
    tint=vec4(mix(vec3(.25,1.,.86),vec3(1.,.79,.29),step(.61,fract(position.x))),(.78+.22*dusk)*twinkle*smoothstep(0.,.15,h)*(1.-smoothstep(.53,1.,h)));
   }`,
  fragmentShader:`
   varying vec4 tint;
   void main(){
    vec2 v=gl_PointCoord-.5;
    float f=dot(v,v);
    gl_FragColor=vec4(tint.rgb,tint.a*(.39*exp(-19.*f)+1.2*exp(-128.*f)));
   }`
 }))
 fireflies.frustumCulled=false;hub.add(fireflies)
 function update(t,k,cam){
  weatherLeaves?.update(t)
  entry.update(t,k,cam)
  hub.visible=cam.position.y>290||cam.position.distanceTo(hub.position)<2550
  const distance=cam.position.distanceToSquared(Vec(-870,331,0))
  crownPass?.(distance,cam)
  optics.visible=distance<224*224
 middle.visible=!optics.visible&&distance<470*470
 const detailed=distance<480*480||cam.position.distanceToSquared(hub.position)<370*370
 for(const p of branchMeshes)p.g.index=detailed?p.full:p.reduced
  if(!hub.visible)return
  for(let i=0;i<ribbons.length;i++){
   for(let j=0;j<54;j++){
    const u=(10+i*.19+Math.floor(j/18)/3-(j%18)*.0058+t*.215)%1
    const p=ribbons[i].curve.getPointAt(i===1?1-u:u,v)
    coords.setXYZ(i*54+j,p.x,p.y,p.z)
   }
  }
  coords.needsUpdate=true
  glass.emissive.setRGB(.001,.061+.165*k,.073+.214*k)
  phase.value=k;clock.value=t
  for(const [g,speed] of tracks)g.rotation.y=t*speed
 }
 update.gates=entry.gates
 return update
}
