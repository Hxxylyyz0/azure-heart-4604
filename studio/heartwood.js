// Six living thresholds lead to the archive. Each gateway has its own local
// frame, +Z out of the doorway and +Y towards the canopy.
function heartPalette(T,time){
 const pi=Math.PI,tau=pi*2,c=Math.cos,s=Math.sin,v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=v(0,1,0)
 const polar=(a,r,y=0)=>v(c(a)*r,y,-s(a)*r)
 const dark=0x0e2b43,lapis=0x14445d,green=0x146661,teal=0x077d75,glow=0x57ffd5,ivory=0xfff6d6,amber=0xffcf7a,gold=0xe9af5e,fog=0x9ffff6
 const matte=new T.MeshLambertMaterial({vertexColors:true}),shiny=new T.MeshPhongMaterial({vertexColors:true,shininess:24,specular:0x638486}),metal=new T.MeshPhongMaterial({vertexColors:true,shininess:37,specular:0xffe3b8,emissive:0x2e1b0e}),light=new T.MeshBasicMaterial({vertexColors:true})
 const current=new T.ShaderMaterial({uniforms:{time},vertexColors:true,vertexShader:`
 centroid varying vec3 tint;varying float phase;
 void main(){tint=color;phase=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 centroid varying vec3 tint;varying float phase;uniform float time;
 void main(){
  float u=phase-time*.312;
  float head=pow(.5+.5*cos(u*6.2831853),13.);
  float code=pow(.5+.5*cos(u*50.265482),6.);
  gl_FragColor=vec4(mix(tint*(.5+.36*code),vec3(1.),head*.9),1.);
  #include <colorspace_fragment>
 }`})
 const cache=new Map(),cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,9,6),poly=new T.IcosahedronGeometry(1),jewel=new T.OctahedronGeometry(1)
 const obj=new T.Object3D(),nm=new T.Matrix3(),h=v(),k=new T.Color(),q=new T.Quaternion()
 function group(parent,x=0,y=0,z=0,a=0){
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=a;parent.add(g);return g
 }
 function memo(id,f){if(!cache.has(id))cache.set(id,f());return cache.get(id)}
 function canvas(w,h,draw){
  const e=document.createElement('canvas');e.width=w;e.height=h;draw(e.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(e);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
 }
 function batch(parent){
  const bins=new Map()
  function data(mat){
    if(!bins.has(mat))bins.set(mat,{p:[],n:[],c:[],u:[],i:[]})
    return bins.get(mat)
  }
  function place(g,p,w,y,d,col,m=matte,r=0,u=1,phase=0){
   const b=data(m),attrs=g.attributes,P=attrs.position,N=attrs.normal,U=attrs.uv,start=b.p.length/3
   obj.position.copy(p);obj.scale.set(w,y,d)
   if(typeof r==='number')obj.rotation.set(0,r,0)
   else if(r.isQuaternion)obj.quaternion.copy(r)
   else obj.rotation.set(...r)
   obj.updateMatrix();nm.getNormalMatrix(obj.matrix);k.set(col)
   const colors=attrs.color
   for(let j=0;j<P.count;j++){
     h.fromBufferAttribute(P,j).applyMatrix4(obj.matrix)
     b.p.push(h.x,h.y,h.z);h.fromBufferAttribute(N,j).applyNormalMatrix(nm)
     b.n.push(h.x,h.y,h.z)
     if(colors)b.c.push(k.r*colors.getX(j),k.g*colors.getY(j),k.b*colors.getZ(j))
     else b.c.push(k.r,k.g,k.b)
     b.u.push(U?U.getX(j)*u+phase:0,U?U.getY(j):0)
   }
   if(g.index)for(let i of g.index.array)b.i.push(start+i)
   else for(let i=0;i<P.count;i++)b.i.push(start+i)
  }
  function box(x,y,z,w,h,d,col,m,r){place(cube,v(x,y,z),w,h,d,col,m,r)}
  function ball(x,y,z,w,h,d,col,m=matte,r=0,smooth=true){place(smooth?orb:poly,v(x,y,z),w,h,d,col,m,r)}
  function gem(x,y,z,w,h,d,col,m=shiny,r=0){place(jewel,v(x,y,z),w,h,d,col,m,r)}
  function drum(x,y,z,r0,r1,h,col,m=matte,n=20,rot=0){
   const g=memo('d'+[n,r1/r0],()=>new T.CylinderGeometry(r1/r0,1,1,n))
   place(g,v(x,y,z),r0,h,r0,col,m,rot)
  }
  function line(p,r,a=0){
   if(p.isVector3)return p
   return v(...p)
  }
  function bar(p0,p1,r,col,m=matte,end=r,n=6){
   const a=line(p0),b=line(p1),axis=b.clone().sub(a),l=axis.length()
   if(l<1e-5||r<=0)return
   q.setFromUnitVectors(up,axis.normalize())
   const g=memo('b'+[n,end/r],()=>new T.CylinderGeometry(end/r,1,1,n,1,true))
   place(g,b.clone().lerp(a,.5),r,l,r,col,m,q)
  }
  function ring(x,y,z,w,d,t,col,m=matte,r=0,steps=48,arc=tau){
   const g=memo('r'+[steps,w,d,t,arc],()=>{const a=new T.TorusGeometry(w,t,5,steps,arc);a.scale(1,d/w,1);return a})
   place(g,v(x,y,z),1,1,1,col,m,r,Math.max(.5,w*.55))
  }
  function tube(points,r,col,m=matte,steps=20,sides=6,phase=0){
   const arr=points.map(line),path=new T.CatmullRomCurve3(arr,false,'centripetal')
   const geom=new T.TubeGeometry(path,steps,1,sides,false),P=geom.attributes.position,N=geom.attributes.normal,U=geom.attributes.uv
   const width=typeof r==='function'?r:Array.isArray(r)?f=>{let at=f*(r.length-1),j=Math.min(Math.floor(at),r.length-2);return r[j]+(r[j+1]-r[j])*(at-j)}:()=>r
   for(let i=0;i<P.count;i++){
    const d=width(U.getX(i))-1
    P.setXYZ(i,P.getX(i)+N.getX(i)*d,P.getY(i)+N.getY(i)*d,P.getZ(i)+N.getZ(i)*d)
   }
   place(geom,v(),1,1,1,col,m,0,Math.max(.28,path.getLength()/17),phase)
  }
  function finish(){
   for(const [m,b] of bins){
    const g=new T.BufferGeometry()
    for(const [n,a,d] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.u,2]])g.setAttribute(n,new T.Float32BufferAttribute(a,d))
    g.setIndex(b.i);g.computeBoundingSphere()
    const piece=new T.Mesh(g,m);parent.add(piece)
   }
   bins.clear()
  }
  return {place,box,ball,gem,drum,bar,ring,tube,finish,data}
 }
 const glowMap=canvas(128,128,(g,w,h)=>{
   const a=g.createRadialGradient(64,64,0,64,64,62)
   for(const [d,opacity] of [[0,.95],[.09,.84],[.19,.54],[.37,.19],[.58,.067],[1,0]])a.addColorStop(d,'rgba(255,255,255,'+opacity+')')
   g.fillStyle=a;g.fillRect(0,0,128,128)
 })
 function mist(parent,x,y,z,w,h,col,alpha=.75){
   const sprite=new T.Sprite(new T.SpriteMaterial({map:glowMap,color:col,transparent:true,opacity:alpha,depthWrite:false,blending:T.AdditiveBlending}))
   sprite.position.set(x,y,z);sprite.scale.set(w,h,1);parent.add(sprite);return sprite
 }
 function motes(parent,points,size,speed=1){
   const geom=new T.BufferGeometry()
   geom.setAttribute('position',new T.Float32BufferAttribute(points,3))
   geom.computeBoundingSphere();geom.boundingSphere.radius+=3
   const m=new T.ShaderMaterial({uniforms:{time,size:{value:size},speed:{value:speed}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
    uniform float time,speed,size;
    varying vec3 hue;
    void main(){
      float n=fract(dot(position,vec3(.2394,.1277,.3114)));
      float t=time*speed;
      float p=fract(n+.11*t);
      vec3 v=position+vec3(sin(n*48.+t*.9)*.33,2.85*p,cos(n*58.+t*.6)*.38);
      vec4 pt=modelViewMatrix*vec4(v,1.);
      hue=mix(vec3(.1,1.,.82),vec3(1.,.67,.24),step(.72,n))*(.62+.27*cos(t*2.+230.*n))*sin(p*3.14159);
      gl_PointSize=clamp((1.+.34*sin(n*11.))*size/max(-pt.z,.1),.75,30.);
      gl_Position=projectionMatrix*pt;
    }`,
    fragmentShader:`
    varying vec3 hue;
    void main(){
     vec2 a=gl_PointCoord-.5;
     float r=dot(a,a);
     gl_FragColor=vec4(hue,.43*exp(-r*23.)+exp(-r*95.));
    }`})
   const dust=new T.Points(geom,m);parent.add(dust);return dust
 }
 return {T,time,v,pi,tau,c,s,polar,cache,memo,group,canvas,batch,mist,motes,matte,shiny,metal,light,current,dark,lapis,green,teal,glow,ivory,amber,gold,fog}
}
const sourceGateNames=['曙光门','知潮门','听风门','暮云门','星屿门','繁花门']
function heartDoorKit(A,inside,ivy){
 const {T,time,pi,tau,c,s,batch,canvas,group,mist,teal,lapis,dark,metal,matte,shiny,light,current,gold,ivory,amber,fog,glow}=A
 const seal=canvas(1024,1280,(ctx,w,h)=>{
   const fade=ctx.createLinearGradient(0,0,0,h)
   fade.addColorStop(0,'#254766');fade.addColorStop(.55,'#063745');fade.addColorStop(.88,'#174850');fade.addColorStop(1,'#102b3a')
   ctx.fillStyle=fade;ctx.fillRect(0,0,w,h)
   ctx.lineCap='round'
   function circle(x,y,r,color,d,fill=false){
    ctx.beginPath();ctx.arc(x,y,r,0,tau)
    if(fill){ctx.fillStyle=color;ctx.fill()}
    else{ctx.lineWidth=d;ctx.strokeStyle=color;ctx.stroke()}
   }
   function ink(color,d,p){ctx.strokeStyle=color;ctx.lineWidth=d;ctx.stroke(new Path2D(p))}
   function start(x,y,r){ctx.save();ctx.translate(x,y);ctx.rotate(r)}
   ctx.translate(512,0)
   const seed=rng(6384)
   for(let i=0;i<360;i++)circle(seed()*1024-512,seed()*1280,.7+seed()*2.3,seed()>.6?'#a1f4ef38':'#80d5aa25',1,true)
   for(let j of [-1,1]){
    ctx.save();ctx.scale(j,1)
    for(let i=0;i<11;i++){
      const dx=43*i
      const p='M '+dx+' 1300 Q '+(dx+198)+' 1056 '+(dx+42)+' 764 T '+(dx+14)+' 22'
      ink('#26747848',18,p);ink('#76c7b84c',2,p)
    }
    for(let k=0;k<3;k++){
      const path=['M 7 1157 C 158 860 451 1027 446 580 Q 450 297 19 41',
      'M 73 1304 C 185 1115 479 1121 482 758','M 11 82 Q 283 339 255 598 C 248 808 80 857 7 1008'][k]
      ink('#092a33',31,path);ink(k===1?'#d49558':'#eab769',10,path);ink('#fff2a8',3,path)
    }
    for(let i=0;i<6;i++){
      start(80+i*57,418+i*108,.83-i*.07)
      ink('#558e8b',4,'M 0 0 Q 0 73 -97 98 Q -85 8 0 0');ink('#edc386',2,'M 0 0 Q -20 39 -97 98')
      ctx.restore()
    }
    ctx.restore()
   }
   start(0,646,0)
   circle(0,0,201,'#102438',0,true)
   for(let r of [113,123,177,193,203])circle(0,0,r,r===177?'#4aac9e':'#ddb16c',r===193?8:3)
   for(let i=0;i<60;i++){
    start(0,0,tau*i/60)
    ink(i%5===0?'#ffe79f':'#82d9cc',i%5===0?4:1.4,'M 0 167 V '+(i%5===0?130:150))
    ctx.restore()
   }
   for(let i=0;i<6;i++){
    start(0,0,tau*i/6)
    ink('#f2d386',5,'M 0 0 C 26 -30 28 -67 0 -105 C -28 -67 -26 -30 0 0')
    ink('#68ead0',3,'M 0 -17 L 0 -83')
    ctx.restore()
   }
   circle(0,0,28,'#8affed',0,true)
   ctx.restore()
   for(let x of [-11,11]){
     ctx.fillStyle='#e6ba71';ctx.fillRect(x-3,0,6,1280)
     ctx.fillStyle='#ffeac1';ctx.fillRect(x-2,0,2,1280)
   }
   ctx.fillStyle='#061f30';ctx.fillRect(-3,0,6,1280)
 })
 const gateShape=new T.Shape()
 gateShape.moveTo(-3.6,0);gateShape.lineTo(3.6,0);gateShape.lineTo(3.6,3.02)
 gateShape.bezierCurveTo(3.6,6.14,2.05,7.88,0,9.12)
 gateShape.bezierCurveTo(-2.05,7.88,-3.6,6.14,-3.6,3.02)
 gateShape.closePath()
 const g=new T.ShapeGeometry(gateShape,36)
 const doorMat=new T.ShaderMaterial({
   uniforms:{time,seal:{value:seal},opening:{value:0},inside:{value:inside?1:0},night:{value:0}},
   vertexShader:`
    varying vec2 door;
    void main(){
      door=vec2(position.x/7.2+.5,position.y/9.12);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec2 door;
    uniform sampler2D seal;
    uniform float time,opening,inside,night;
    void main(){
      float x=door.x-.5;
      float cut=.501*opening;
      float seam=abs(x)-cut;
      vec2 uv=vec2(x-sign(x)*cut+.5,door.y);
      vec3 col=texture2D(seal,uv).rgb;
      float shine=smoothstep(.56,.95,col.g);
      col*=mix(vec3(1.),vec3(.55,.64,.89),night)+.55*shine;
      col+=vec3(.009,.033,.029)+vec3(.09,.36,.31)*exp(-64.*abs(seam))*(.42+.42*sin(time*1.44));
      if(seam<0.){
        vec2 p=vec2(x,(door.y-.385)*1.267);
        float r=max(.001,length(p));
        float a=atan(p.y,p.x+1.e-6);
        float f=.07/r-time*.28;
        float flare=exp(-r*r*6.);
        vec3 fg=mix(vec3(.011,.69,.76),vec3(.44,.66,1.),inside);
        vec3 bg=mix(vec3(.01,.053,.113),vec3(.23,.38,.66),inside);
        vec3 haze=mix(bg,fg,.42*flare+.21*cos(a*3.+f)*flare+.042*cos(a*7.-time));
        float sharp=pow(max(0.,cos(6.283185*f)),20.)*.55;
        float ray=pow(max(0.,cos(88.*a+3.7*sin(6.*a)+.81*sin(time+2.*a))),19.);
        col=haze+fg*(.09+.31*sharp+.36*ray)*(.29+.52*flare);
        col+=vec3(.36,.65,.68)*exp(-34.*r*r)+vec3(.76,.7,.37)*pow(flare,13.);
      }
      col+=vec3(.43,1.,.79)*exp(-89.*abs(seam))*(.16+.78*opening);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
 })
 const frame=new T.Group(),b=batch(frame)
 const wood=new T.MeshPhongMaterial({vertexColors:true,shininess:20,specular:0x385945})
 wood.userData.coast='wood'
 wood.onBeforeCompile=p=>{
   p.vertexShader='varying vec3 woodLocal;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwoodLocal=position;')
   p.fragmentShader='varying vec3 woodLocal;\n'+p.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float h=woodLocal.y;
     float f=abs(woodLocal.x)+.43*h+woodLocal.z*.17;
     float n=f+.31*cos(.67*h+f*.63)+.087*sin(f*6.+.84*h)+.023*cos(f*20.-h*.4);
     float grain=sin(n*24.)*.11+cos(n*10.)*.14+cos(n*94.)*.054;
     diffuseColor.rgb*=.95+grain+.08*cos(n*3.+h*.23);
   `)
 }
 const housing=new T.ExtrudeGeometry(gateShape,{steps:1,depth:4.7,bevelEnabled:true,bevelSegments:5,bevelSize:.34,bevelThickness:.35,curveSegments:24})
 b.place(housing,new T.Vector3(0,0,-5.08),1,1,1,dark,shiny)
 for(let iso of [-1,1]){
   const line=(x,y,z)=>[x*iso,y,z]
   const outline=[line(3.6,-.1,.014),line(3.6,1.6,.014),line(3.6,3.02,.014),
     line(3.47,4.58,.014),line(3.06,5.87,.014),line(2.22,7.32,.014),line(1.17,8.34,.014),line(0,9.12,.014)]
   b.tube(outline,.22,gold,metal,54,10)
   b.tube(outline.map(p=>[p[0],p[1],.225]),.038,ivory,current,48,5)
   b.tube(outline.map((p,i)=>[p[0]*1.164,p[1]*1.123,.02-.15*i/7]),[.86,.8,.82,.85,.73,.68,.56,.29],teal,shiny,54,13)
   b.tube(outline.map((p,i)=>[p[0]*1.163,p[1]*1.127,.88-.5*(i/7)**2]),[.11,.096,.084,.11,.095,.086,.072,.012],gold,metal,44,8)
   b.tube(outline.map((p,i)=>[p[0]*1.096,p[1]*1.08,.795-.53*(i/7)**2]),.047,glow,current,45,6,iso*.16)
   if(!inside){
     // The middle ribs fork around the entrance and return to the cambium.
     const lift=[line(7.3,-.83,3.6),line(6.88,.4,2.31),line(6.08,3,.24),line(5.07,6,-.56),
      line(3.53,9,-.24),line(2.28,11.3,-.92),line(2.39,14,-2.32),line(4.1,18,-6.25),line(6,23,-15.3)]
     b.tube(lift,[1.19,1.66,1.51,1.36,1.02,.82,.73,.52,.05],0x255f57,wood,57,12)
     const bronze=lift.map((p,i)=>[p[0]+iso*.45,p[1],p[2]+[1.12,1.23,1.46,1.23,1.09,.81,.63,.31,.02][i]])
     b.tube(bronze,[.05,.23,.18,.18,.12,.16,.11,.05,.015],gold,metal,57,8)
     b.tube(bronze.map(p=>[p[0],p[1],p[2]+.14]),.054,glow,current,58,5,iso*.33)
     const vine=[line(7.8,-.16,3.01),line(6.97,1.53,2.12),line(6.75,2.85,1.65),line(7.24,4.37,1.05),line(6.28,6.12,.73),line(4.79,8.46,.63),line(3.34,9.21,.83),line(2.06,11.21,-.03),line(2.58,13.82,-2.11)]
     b.tube(vine,[.13,.11,.1,.088,.082,.079,.061,.038,.019],0x89b856,matte,52,6)
     const path=new T.CatmullRomCurve3(vine.map(p=>new T.Vector3(...p)))
     for(let i=1;i<=34;i++){
       const f=i/36,u=path.getPoint(f),dir=i%2?1:-1
       const a=iso*(dir*.36+.29*s(i*.81))
       let h=.22+.079*c(i*3.18)
       u.x+=iso*dir*.121;u.y-=.16

       if(ivy){
         const verts=b.data(ivy)
         // Small, individually curled leaves spring from the existing vine.
         for(let j=0;j<3;j++){
           const stem=path.getPoint(f)
           const axis=new T.Vector3(iso*dir*(.083+.24*s(j*2.5+i)),.13+.22*c(i*4.3+j),.04)
           const side=new T.Vector3(.84,.21*dir,.11*s(i+j))
           const tone=new T.Color(j===0?0x4b8e43:j===1?0x649d45:0x497653)
           const span=.37+.24*s(i*.71+j)
           let start=verts.p.length/3
           for(let k=0;k<6;k++){
             const t=k/5,w=.11*(.068+Math.pow(s(pi*t),.67))
             const p=stem.clone().addScaledVector(axis,t)
             p.y-=span*t;p.z+=.171*s(pi*t)
             for(let l of [-1,0,1]){
               const v0=p.clone().addScaledVector(side,l*w)
               v0.z-=Math.abs(l)*w*.31
               verts.p.push(...v0.toArray())
               verts.n.push(l*.19,.21+.43*t,.84)
               verts.c.push(...tone.clone().multiplyScalar(.61+.58*t).toArray())
               verts.u.push(.5+.5*l,t)
             }
             if(k)for(let m=0;m<2;m++){const idx=start+3*(k-1)+m;verts.i.push(idx,idx+3,idx+4,idx,idx+4,idx+1)}
           }
         }
       }else b.ball(u.x,u.y,u.z,.135,h,.081,i%3?0x669d53:0x99ce67,matte,[.17,.11,a],false)
       if(i%5===0){
         b.gem(u.x+iso*.14,u.y-.18,u.z+.02,.088,.18,.088,glow,light,[.06,0,a])
         b.gem(u.x+iso*.14,u.y-.042,u.z+.02,.127,.114,.119,gold,metal)
       }
     }
   }
   for(let i=0;i<6;i++){
     const h=4.6+i*.84
     const x=iso*(4.12-.085*(h-4.7)**2)
     b.gem(x,h,.82,.16,.28,.1,i%2?ivory:glow,light,[0,0,iso*.11*(h-5)])
   }
   // Lacquered bronze lanterns, with caged crystal light.
   const x=iso*4.35
   b.drum(x,.3,.57,.92,.82,.6,dark,matte,12)
   b.drum(x,.69,.57,.86,.83,.18,gold,metal,12)
   b.drum(x,1,.57,.7,.51,.5,teal,shiny,12)
   b.drum(x,1.81,.57,.49,.49,1.18,amber,light,12)
   b.drum(x,2.49,.57,.62,.43,.22,gold,metal,12)
   b.gem(x,2.73,.57,.21,.35,.21,glow,light)
   for(let i=0;i<6;i++){
    const a=i*tau/6
    b.bar([x+c(a)*.49,1.22,.57+s(a)*.49],[x+c(a)*.49,2.45,.57+s(a)*.49],.045,dark,matte)
   }
 }
 b.gem(0,9.91,.46,.93,1.61,.59,gold,metal)
 b.gem(0,9.91,.71,.68,1.23,.41,dark,shiny)
 b.gem(0,9.91,.88,.46,.9,.35,glow,light)
 b.ring(0,9.91,.86,1.15,1.15,.045,ivory,current,0,38)
 b.finish()
 function create(parent){
   const shell=frame.clone(),mat=doorMat.clone()
   mat.uniforms.time=time;mat.uniforms.seal.value=seal
   const aperture=new T.Mesh(g,mat);aperture.position.z=.027
   parent.add(shell,aperture)
   mist(parent,0,9.91,1.28,3.4,5.2,glow,.65)
   for(let d of [-1,1])mist(parent,d*4.35,1.81,1.26,4.2,4.6,amber,.39)
   function animate(open,night){
    mat.uniforms.opening.value=open
    mat.uniforms.night.value=night
   }
   return animate
 }
 return create
}
// Basal shell parameterized by the angle and height of a line of sap. A
// ridge is sampled from the same surface as the wood so it cannot float.
function growHeartwood(T,scene){
 const time={value:0},A=heartPalette(T,time)
 const {v,pi,tau,c,s,polar,group,canvas,batch,motes,matte,shiny,metal,light,current,dark,lapis,green,teal,glow,ivory,amber,gold,fog}=A
 const root=group(scene,-870,6.383,0);root.name='源树 · 生长环与六座记忆门'
 const random=rng(7061),range=(a,b)=>a+random()*(b-a)
 const choose=a=>a[Math.floor(random()*a.length)]
 const sat=t=>Math.max(0,Math.min(1,t)),smooth=(a,b,x)=>{const w=sat((x-a)/(b-a));return w*w*(3-2*w)}
 const pitch=pi/3
 function spiral(a,h){return a-.0052*h*smooth(5,58,h)+.033*s(h*.087+a*3)*smooth(0,20,h)}
 function radius(a,h){
   const d=a-Math.round(a/pitch)*pitch,y=Math.max(0,h)
   const sharp=Math.pow(Math.abs(s(d*3)),1.2)
   const foot=(1+.23*c(11*a+1)+.11*s(9*a))*Math.pow(.5+.5*c(18*a+pi),.82)*sharp
   const fold=.76*s(13*a+.28*c(h*.07))+.45*s(26*a+.34*c(h*.13))+.15*c(41*a+.08*h)
   let w=39.18-.132*y-15.75*smooth(38,85,y)+12.5*foot*Math.exp(-y/22)+4.4*sharp*Math.exp(-y/5.9)+fold
   w+=1.1*c(a*4+.31)+.65*s(a*7+y*.038)
   const shell=40.8-.166*y-.5*smooth(8,19,y)
   const door=1-smooth(.053,.16,Math.abs(d))
   w=w+(shell-w)*door*(1-smooth(9,26,y))
   return Math.min(56,w)
 }
 function pos(a,h,off=0){
   const q=polar(spiral(a,h),radius(a,h)+off,h)
   q.x-=2.4*smooth(44,67,h)-4.8*smooth(67,98,h)
   return q
 }
 const body=new T.BufferGeometry(),points=[],colors=[],uv=[],idx=[]
 const rings=52,segments=324
 const moss=new T.Color(0x1b7371),shade=new T.Color(0x122d3e),blue=new T.Color(0x1a4761),mint=new T.Color(0x598986),seedling=new T.Color(0x3d6849)
 for(let i=0;i<=rings;i++){
   const y=-1+86*Math.pow(i/rings,1.42)
   for(let j=0;j<=segments;j++){
    const a=j/segments*tau,p=pos(a,y)
    const crease=radius(a,y)-.5*(radius(a+.076,y)+radius(a-.076,y))
    points.push(...p.toArray());uv.push(j/segments,y/73)
    const tint=shade.clone().lerp(blue,smooth(-2,.3,crease)).lerp(moss,.44+.22*c(13*a)+.12*s(7*a))
    tint.lerp(mint,.48*smooth(.15,1.6,crease))
    tint.lerp(seedling,(1-smooth(.2,3.3+.86*c(63*a),y))*.68)
    tint.multiplyScalar((.56+.45*smooth(-2,1.66,crease))*(.68+.32*smooth(0,15,y)))
    colors.push(...tint.toArray())
    if(i&&j){let p=(i-1)*(segments+1)+j-1;idx.push(p,p+1,p+segments+1,p+1,p+segments+2,p+segments+1)}
   }
 }
 body.setAttribute('position',new T.Float32BufferAttribute(points,3));body.setAttribute('color',new T.Float32BufferAttribute(colors,3));body.setAttribute('uv',new T.Float32BufferAttribute(uv,2));body.setIndex(idx)
 body.computeVertexNormals()
 const bark=new T.MeshPhongMaterial({vertexColors:true,shininess:13,specular:0x314948})
 bark.userData.coast='wood'
 bark.onBeforeCompile=p=>{
   p.vertexShader='varying vec2 hwUv;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhwUv=uv;')
   p.fragmentShader='varying vec2 hwUv;\n'+p.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float a=hwUv.x*6.2831853,h=hwUv.y*73.;
    float t=a+.0037*cos(53.*a+.37*h)+.007*sin(15.*a+.19*h)+.0015*sin(160.*a+.24*h);
    float grain=sin(193.*t+sin(35.*t+.097*h)*5.)+.29*sin(463.*t+.04*h)+.15*sin(672.*a+.03*h);
    float tint=sin(47.*t+h*.079);
    float g=mix(.71,1.13,smoothstep(-.84,.23,grain))+.16*tint+.068*cos(857.*t+.25*h);
    diffuseColor.rgb*=mix(g,1.,smoothstep(.001,.011,fwidth(a)));
    diffuseColor.rgb+=vec3(.019,.037,.022)*pow(max(0.,sin(58.*t+sin(32.*t+h*.12))),8.);
   `)
 }
 root.add(new T.Mesh(body,bark))
 const barkDetails=group(root),feature=batch(barkDetails)
 for(let i=0;i<6;i++)for(let j=0;j<7;j++){
   const a=(i+[.122,.188,.265,.379,.526,.66,.821][j])*pitch
   let line=[],wire=[],thin=[]
   const begin=range(-.58,-.21),top=range(62,76)
   for(let n=0;n<21;n++){
     const h=begin+(top-begin)*Math.pow(n/20,1.48),b=a+.024*s(.17*h+a*23)+.008*c(h*.33+i)
     const base=1-smooth(top*.76,top,h)
     const w=1.08*(1.35-.84*smooth(0,38,h))*base
     line.push(pos(b,h,.04-2.91*(1-base)))
     wire.push(pos(b,h,w-2.9*(1-base)))
     thin.push(pos(b+.021,h,.49*base-3.3*(1-base)))
   }
   const channel=[.86,1.26,1.14,1.09,.93,.84,.72,.55,.27,.03]
   feature.tube(line,channel,i%2===j%2?0x245e66:0x2d6771,matte,37,8)
   const warm=(j+i)%4===0
   if(j%2===0||i===j)feature.tube(wire,[.09,.21,.24,.18,.15,.11,.016],warm?gold:glow,current,36,5,i*.13+j*.22)
   else feature.tube(wire,[.07,.29,.19,.14,.18,.11,.011],gold,metal,33,6)
   feature.tube(thin,[.062,.09,.11,.08,.07,.05,.01],warm?fog:gold,warm?current:metal,33,5,i*.14)
 }
 feature.finish()
 // Ground cover beneath the trunk is a continuous irregular bank of moss
 // and shade. The six floor joints coincide with the park paving datum.
 const soil=group(root),bank=batch(soil)

 const turf=new T.MeshLambertMaterial({vertexColors:true})
 // Local vertex coordinates line up with the stone and turf scans in
 // the central park. Both use the exact same world-space sample lattice.
 turf.userData.coast='core'
 const limestone=new T.MeshLambertMaterial({vertexColors:true})
 limestone.userData.coast='core'
 limestone.onBeforeCompile=p=>{
   p.vertexShader='varying vec3 apronPoint;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n apronPoint=position;')
   p.fragmentShader='varying vec3 apronPoint;\n'+p.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float side=abs(apronPoint.x);
     float edge=smoothstep(1.34,2.51,side);
     float walk=mix(.81,1.,smoothstep(1.,4.,apronPoint.z));
     walk*=1.-.24*edge*smoothstep(5.,6.5,apronPoint.z);
     float curve=length(apronPoint.xz-vec2(0.,2.62));
     walk*=1.-.11*(1.-smoothstep(.0,.29,abs(curve-3.21)));
     diffuseColor.rgb*=walk;
   `)
 }
 const lichen=new T.MeshPhongMaterial({vertexColors:true,shininess:8,specular:0x152b19})
 lichen.userData.coast='stone'
 metal.userData.coast='paint'
 shiny.userData.coast='paint'
 const shadeDisk=new T.RingGeometry(1,85.74,224,43),p=shadeDisk.attributes.position,cp=[]
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=-p.getY(i),a=Math.atan2(-z,x),r=Math.hypot(x,z)
   let foot=radius(a,0),u=smooth(foot-.7,foot+7.5,r)
   let col=new T.Color(0x123841).lerp(new T.Color(0x3a7842),u*.86).lerp(new T.Color(0x78b24e),smooth(49,57.5,r))
   // Moss stays damp beneath the root flare, with warmer grass toward each path.
   const d=Math.abs(s(a-Math.round(a/pitch)*pitch)*r)
   let footShade=1.-smooth(56,84.9,r),sand=1.-smooth(3.3,10.6,d)
   const band=.48+.20*c(23.*a+r*.84)+.18*s(a*29.-r*.43)+.14*c(54.*a+r*1.4)
   col.lerp(new T.Color(0x5c7334),(.24+.38*band)*footShade)
   col.multiplyScalar(1.-footShade*(.06+.18*sand+.12*band))
   cp.push(...col.toArray())
 }
 shadeDisk.setAttribute('color',new T.Float32BufferAttribute(cp,3))
 bank.place(shadeDisk,v(0,-.062,0),1,1,1,0xffffff,turf,[-pi/2,0,0])
 bank.finish()
 const fine=group(root),beds=batch(fine)
 const corolla=typeof bayCorollas==='function'?bayCorollas(T,scene,fine):null
 const tendrils=[]
 function spray(x,y,z,size){
   const verts=beds.data(plant)
   const leaves=7+Math.floor(4*random())
   for(let i=0;i<leaves;i++){
    const a=i*2.41+x*.3,rx=c(a),rz=s(a),w=range(.066,.16)*size,h=range(.56,1.33)*size,r=range(.22,.81)*size
    const base=new T.Color(choose([0x598e42,0x106859,0x3f9281,0x7ea940])),tip=new T.Color(choose([0x85dc81,0xcdec79,0x4ad198]))
    let start=verts.p.length/3
    for(let j=0;j<5;j++){
     const t=j/4,width=(.021+1.06*Math.pow(s(pi*t),.81))*w,depth=t*t*r
     for(let m of [-1,0,1]){
       const xx=x+rx*depth-rz*m*width,zz=z+rz*depth+rx*m*width
       verts.p.push(xx,y+h*(t-.36*t*t*t)-Math.abs(m)*width*.34+width*m*(t-.6),zz)
       verts.n.push(-rx*.5-rz*m*.23,.81,-rz*.5+rx*m*.23)
       let col=base.clone().lerp(tip,t*.74).multiplyScalar((m===0?1:.76)*(.45+.55*t))
       verts.c.push(...col.toArray());verts.u.push(.5+.5*m,t)
     }
     if(j)for(let m=0;m<2;m++){let p=start+(j-1)*3+m;verts.i.push(p,p+3,p+4,p,p+4,p+1)}
    }
   }
 }
 const plant=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 if(globalThis.stock?.canopies&&typeof bayBotany==='function')plant.onBeforeCompile=p=>{
   p.uniforms.iris={value:globalThis.stock.canopies}
   Object.assign(p.uniforms,bayBotany(T,scene).u)
   p.vertexShader='uniform float forestTime,forestWind; varying vec2 irisUv;\n'+p.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     irisUv=uv;
     float s=dot(position.xy,vec2(.84,.47))+position.z*1.21;
     float flex=sin(forestTime*2.43+s)+.31*sin(forestTime*5.+s);
     transformed.xz+=vec2(.051,-.023)*uv.y*uv.y*(.33+flex*forestWind);
   `)
   p.fragmentShader='uniform sampler2D iris; varying vec2 irisUv;\n'+p.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 arc=vec2((irisUv.x-.5)*(.26+.39*sin(irisUv.y*3.1416)),.144+.736*irisUv.y);
     vec3 sampleLeaf=texture2D(iris,.25*(vec2(1.5,.0)+arc)).rgb;
     float rib=1.-smoothstep(.004,.048,abs(irisUv.x-.5));
     diffuseColor.rgb*=pow(clamp(1.33*sampleLeaf.g,.29,1.35),1.77)*(.67+.24*rib);
     diffuseColor.rgb+=vec3(.074,.106,.054)*rib*irisUv.y;
   `)
 }
 for(let j=0;j<6;j++){
   const mid=j*pitch
   for(let i=0;i<6;i++){
     const a=mid+pitch*(.213+.115*i)
     let angle=a+range(-.017,.017),r=radius(angle,.35)
     const outward=Math.min(56,r+range(5.4,10.4))
     const bend=i>2?-1:1
     const route=[pos(angle,10.8,-6.1),pos(angle,5.2,-1.12),pos(angle+.009*bend,2.66,.08),polar(angle+.022*bend,(outward+r)*.5,.56),polar(angle+.035*bend,outward,-.46)]
     beds.tube(route,[1.16,1.55,.91,.64,.17],i%2===0?0x2e5554:0x386347,lichen,23,8)
     const fineRoot=route.map((p,j)=>p.clone().add(v(.12,[1.09,1.34,.83,.42,.1][j],0)))
     beds.tube(fineRoot,.066,gold,metal,19,5)
     for(let k=0;k<8;k++){
       let theta=a+range(-.037,.036),base=radius(theta,0),pr=Math.min(57,base+range(-.29,3.48))
       let p=polar(theta,pr,range(-.61,.09)),size=range(.62,1.53)
       beds.ball(p.x,p.y,p.z,size,size*.65,size*.86,choose([0x578342,0x40613b,0x2d7160,0x6a9c4c,0x3e6542]),lichen,[range(-.42,.42),theta,.14],false)
       let q=polar(theta,Math.min(58,pr+size*.7),-.11)
       spray(q.x,q.y,q.z,range(.84,1.79))
     }
   }
   for(let i=0;i<55;i++){
     const a=mid+range(.107,.923),r=range(49,57),p=polar(a,r,-.064)
     let h=range(.32,1.33)
     spray(p.x,p.y,p.z,h)
     if(i%2===0){
       let col=choose([0xafffcf,0xffd76d,0xffb8af,0xbba2ff,0xfffde7])
       for(let k=0;k<5;k++){
         const x=p.x+range(-.36,.36),z=p.z+range(-.36,.36),y=h*range(.52,.91)
         beds.bar([x,-.1,z],[x+.063,y,z],.009,green)
         if(corolla)corolla.add(x+.063,y,z,.137,col)
         else beds.ball(x+.063,y,z,.119,.086,.116,col,matte,0,false)
       }
     }
   }
   for(let sign of [-1,1])for(let i=0;i<53;i++){
     const outward=range(4.93,13.7)
     const side=(outward<6.75?4.11:3.23)+range(.47,3.14)
     const p=polar(mid,44+outward,-.09).add(polar(mid+sign*pi/2,side))
     const size=range(.47,1.26)
     if(i%8===0)beds.ball(p.x,.08,p.z,size*.67,size*.32,size*.79,choose([0x274948,0x36554b,0x475f42,0x457e54]),lichen,[.16*sign,mid,.24],false)
     spray(p.x,p.y,p.z,size)
     if(i%3)continue
     const flower=choose([0xfff19c,0xfdf4e8,0xe9989c,0xffd75e,0xc399fc])
     for(let j=0;j<3;j++){
       const x=p.x+range(-.24,.24),z=p.z+range(-.24,.24),h=range(.67,1.04)*size
       beds.bar([x,-.1,z],[x+.12,h,z],.0091,green)
       if(corolla)corolla.add(x+.12,h,z,.19,flower)
       else beds.ball(x+.12,h,z,.151,.074,.153,flower,matte)
     }
   }
   for(let i=0;i<54;i++){
     const a=mid+range(-.09,.091),r=range(44.6,56.8),p=polar(a,r,range(.03,7.7))
     tendrils.push(...p.toArray())
   }
 }
 beds.finish();motes(fine,tendrils,284,.75)
 const bloomLod=corolla?.finish()
 const bladeLod=typeof bayLeafDetail==='function'?bayLeafDetail(T,root,fine.children.find(o=>o.material===plant)):null
 const gateMaker=heartDoorKit(A,false,plant),gates=[],animations=[],guide=group(root)
 const aoMap=canvas(128,128,(g,w,h)=>{
   let soft=g.createRadialGradient(64,64,2,64,64,62)
   for(let [r,v] of [[0,.76],[.33,.56],[.67,.17],[1,0]])soft.addColorStop(r,'rgba(0,0,0,'+v+')')
   g.fillStyle=soft;g.fillRect(0,0,128,128)
 })
 const ao=new T.MeshBasicMaterial({map:aoMap,transparent:true,depthWrite:false,opacity:.73})
 const patch=new T.PlaneGeometry(1,1)
 function shadeAt(b,x,y,z,w,d){b.place(patch,v(x,y,z),w,d,1,0xffffff,ao,[-pi/2,0,0])}
 // The garden walks in city.js begin at r=59 and finish at y=6.383.
 // Cut each round landing and its stem from one slab. Its top has no
 // overlapping disks and stays in the park when the signage drops out.
 const sill=group(root),distant=group(root)
 sill.name='源树 · 六门步道'
 guide.name='源树 · 门扇与嵌饰'
 distant.name='源树 · 门廊远景'
 function repeat(parent,draw){
   const prototype=new T.Group(),b=batch(prototype)
   draw(b);b.finish()
   for(const piece of prototype.children){
     const part=new T.InstancedMesh(piece.geometry,piece.material,6)
     for(let i=0;i<6;i++){
       const a=i*pitch
       part.setMatrixAt(i,new T.Matrix4().makeRotationY(a+pi/2).setPosition(polar(a,44)))
     }
     part.computeBoundingSphere()
     parent.add(part)
   }
 }
 const landing=2.62,reach=15,half=2.5,rad=4.53
 const joint=landing+Math.sqrt(rad*rad-half*half)
 const inlay=new T.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetUnits:-2})
 repeat(sill,b=>{
   const outline=new T.Shape(),alpha=Math.acos(half/rad)
   outline.moveTo(half,-reach)
   outline.lineTo(half,-joint)
   outline.absarc(0,-landing,rad,-alpha,pi+alpha,false)
   outline.lineTo(-half,-reach)
   outline.closePath()
   const walk=new T.ExtrudeGeometry(outline,{depth:.119,steps:1,curveSegments:26,bevelEnabled:false})
   limestone.polygonOffset=true;limestone.polygonOffsetUnits=-1
   b.place(walk,v(0,-.119,0),1,1,1,0xeedab2,limestone,[-pi/2,0,0])
   for(let j=0;j<12;j++){
     const u=j*tau/12
     b.gem(s(u)*1.23,.003,landing+c(u)*1.23,.25,.007,1.06,j%2?0xbc905e:0x15786b,inlay,[0,u,0])
   }
   shadeAt(b,0,.003,.28,10,3.4)
   for(let e of [-1,1]){
     shadeAt(b,e*4.35,.002,.57,3.36,3.92)
     shadeAt(b,e*6.13,-.042,2.42,5.52,6.14)
     shadeAt(b,e*5.7,-.043,9.45,7.31,9.65)
     b.box(e*2.51,-.019,(reach+joint)*.5,.13,.092,reach-joint,ivory,limestone)
   }
 })
 // Fold the arch back into the trunk as on the close model. Keep the
 // threshold just behind the moving seal, with lamps at its real jambs.
 repeat(distant,b=>{
   const shell=new T.Shape()
   shell.moveTo(-3.6,0);shell.lineTo(3.6,0);shell.lineTo(3.6,3.02)
   shell.bezierCurveTo(3.6,6.14,2.05,7.88,0,9.12)
   shell.bezierCurveTo(-2.05,7.88,-3.6,6.14,-3.6,3.02);shell.closePath()
   const recess=new T.ExtrudeGeometry(shell,{depth:5.42,bevelEnabled:false,curveSegments:6})
   // Return faces only. The seal and its moving seam are shared below.
   const side=recess.groups.find(part=>part.materialIndex===1)
   recess.setIndex(Array.from({length:side.count},(_,n)=>n+side.start))
   b.place(recess,v(0,0,-5.41),1,1,1,0x143947)
   for(let e of [-1,1]){
     const arc=[[3.6,-.06,.01],[3.6,1.6,.01],[3.6,3.02,.01],[3.47,4.58,.01],[3.06,5.87,.01],[2.22,7.32,.01],[1.17,8.34,.01],[0,9.12,.01]]
     b.tube(arc.map(([x,y,z])=>[x*e,y,z]),.21,0xe6b875,matte,10,5)
     b.tube(arc.map(([x,y],i)=>[x*e*1.164,y*1.123,.02-.15*i/7]),[.86,.8,.82,.85,.73,.68,.56,.29],teal,matte,10,5)
     b.tube(arc.map(([x,y],i)=>[x*e*1.096,y*1.08,.795-.53*(i/7)**2]),.07,glow,light,10,3)
     b.tube(arc.map(([x,y],i)=>[x*e*1.163,y*1.127,.88-.5*(i/7)**2]),.099,gold,matte,10,3)
     const flare=[[7.3,-.83,3.6],[6.88,.4,2.31],[6.08,3,.24],[5.07,6,-.56],[3.53,9,-.24],[2.28,11.3,-.92],[2.39,14,-2.32],[4.1,18,-6.25],[6,23,-15.3]]
     b.tube(flare.map(([x,y,z])=>[x*e,y,z]),[1.19,1.66,1.51,1.36,1.02,.82,.73,.52,.05],0x255f57,matte,12,6)
     b.drum(e*4.35,.627,.57,.889,.546,1.31,dark,matte,6)
     b.drum(e*4.35,1.81,.57,.489,.489,1.18,amber,light,6)
     b.gem(e*4.35,2.47,.57,.66,.49,.66,gold,matte)
     for(let z of [7,12.8]){
       b.box(e*3,.263,z,.319,.63,.319,dark)
       b.box(e*3,.68,z,.278,.26,.278,amber,light)
     }
   }
   b.box(-4.53,1.78,4.68,2.81,.93,.17,dark,matte,.29)
   b.box(-4.5,.61,4.68,.23,1.53,.23,gold)
   b.gem(0,9.91,.46,.93,1.61,.59,gold,matte)
   b.gem(0,9.91,.88,.46,.9,.35,glow,light)
 })
 // Each spray above is a fan of curved leaves. For a distant eye, cluster
 // those same leaves by their midrib origin and retain their colour,
 // width and highest tip. No extra random stream or second planting map.
 const banks=group(root),remoteTufts=[]
 banks.name='源树 · 林下远景'
 {
   const {position:P,color:C}=fine.children.find(o=>o.material===plant).geometry.attributes
   const b=batch(banks),data=b.data(matte)
   for(let i=1;i<P.count;){
     const x=P.getX(i),z=P.getZ(i),y=P.getY(i)
     let h=.1,w=.12,red=0,green=0,blue=0,n=0
     do{
       const tip=i+12
       h=Math.max(h,P.getY(tip)-y)
       w=Math.max(w,Math.hypot(P.getX(tip)-x,P.getZ(tip)-z))
       red+=C.getX(tip);green+=C.getY(tip);blue+=C.getZ(tip)
       i+=15;n++
     }while(i<P.count&&P.getX(i)===x&&P.getZ(i)===z)
     const a=Math.atan2(-z,x),d=a-Math.round(a/pitch)*pitch,r=Math.hypot(x,z)
     // Protect both the kerbs and the round forecourts, including corners.
     const u=Math.abs(r*s(d)),q=r*c(d)-44
     w=Math.min(.91*w,u-2.68,Math.hypot(q-landing,u)-rad-.093)
     if(w<.127)continue
     const start=data.p.length/3,turn=x*2.63+z*.76
     function seed(dx,dz,dy,shade){
       data.p.push(x+w*dx,dy,z+w*dz)
       data.n.push(dx,.759,dz)
       data.u.push(0,0)
       data.c.push(red*shade/n,green*shade/n,blue*shade/n)
     }
     for(let k=0;k<5;k++){
       const t=turn+k*tau/5
       seed(c(t),s(t),-.081,.086)
       seed(.619*c(t),.61*s(t),h*(.324+.083*s(3*t+z))-.06,.285)
       const g=start+2*k,j=start+2*((k+1)%5)
       data.i.push(g,g+1,j+1,g,j+1,j,g+1,start+10,j+1)
       remoteTufts.push(g,start+10,j)
     }
     seed(.08*s(turn),.14*c(turn),.76*h-.064,.561)
   }
   b.finish()
 }
 const turfShape=banks.children[0].geometry,tufts=turfShape.index
 const farTufts=new T.Uint16BufferAttribute(remoteTufts,1)
 // Preserve the moving copper and turquoise traces at flight altitude.
 // Tube UVs already give us the direction around a ring and along the
 // sap line. A second index buffer can therefore reuse the exact positions,
 // normals and phase of the near mesh. Keep the original points at bends.
 const veins=barkDetails.children.map(({geometry:g})=>{
   const full=g.index,uv=g.attributes.uv,p=g.attributes.position
   const far=[],across=v(),delta=v()
   for(let i=0;i<p.count;){
     let width=1
     while(i+width<p.count&&uv.getY(i+width)!==0)width++
     let end=i+width
     while(end<p.count&&uv.getY(end)===0&&uv.getX(end)>uv.getX(end-width))end+=width
     // Keep the broad trunk mouldings round. Triangulating their cross-
     // sections would expose the fine lines tucked behind their shoulders.
     const sides=width-1,slices=sides===8?8:3
     const centers=[]
     for(let j=i;j<end;j+=width){
       const center=v()
       for(let n=0;n<sides;n++)center.add(across.fromBufferAttribute(p,j+n))
       centers.push(center.multiplyScalar(1/sides))
     }
     function keep(a,b){
       const first=centers[a],last=centers[b]
       let deviation=.178*.178,middle=0
       for(let j=a+1;j<b;j++){
         delta.copy(first).lerp(last,(j-a)/(b-a))
         const d=centers[j].distanceToSquared(delta)
         if(d>deviation){deviation=d;middle=j}
       }
       if(middle){keep(a,middle);keep(middle,b);return}
       for(let k=0;k<slices;k++){
         const l=i+Math.round(k*sides/slices),r=i+Math.round((k+1)*sides/slices)
         const left=l+a*width,right=r+a*width,top=l+b*width,tip=r+b*width
         far.push(left,top,right,top,tip,right)
       }
     }
     if(centers.length>1)keep(0,centers.length-1)
     i=end
   }
   return {g,full,coarse:new T.Uint16BufferAttribute(far,1)}
 })
 for(let i=0;i<6;i++){
   const a=i*pitch,p=polar(a,44),name=sourceGateNames[i]
   const portal=group(guide,p.x,0,p.z,a+pi/2);portal.name=name
   const gate={index:i,name,a,center:v(p.x-870,6.383,p.z),normal:polar(a,1),opening:0}
   gates.push(gate);animations.push(gateMaker(portal))
   const aperture=portal.children.find(o=>o.material?.uniforms?.seal)
   const seal=aperture.clone()
   seal.position.applyQuaternion(portal.quaternion).add(portal.position)
   seal.quaternion.copy(portal.quaternion)
   seal.name=name+' · 门扇'
   distant.add(seal)
   const b=batch(portal)
   shadeAt(b,-4.5,-.045,4.68,1.56,1.03)
   b.ring(0,-.035,2.62,3.29,3.29,.045,0xa3805b,metal,[pi/2,0,0],56)
   b.ring(0,-.024,2.62,3.14,3.14,.032,0x4c9e93,matte,[pi/2,0,0],56)
   for(let j=0;j<5;j++)b.box(0,-.002,6.68+j*1.783,4.46,.011,.025,0xa89779)
   for(let e of [-1,1]){
     b.box(e*2.22,-.008,10.84,.045,.028,8.32,0x418276)
     for(let j=0;j<4;j++)b.gem(e*2.22,.006,7.53+j*1.8,.095,.011,.16,glow,light)
     for(let z of [7,12.8]){
       shadeAt(b,e*3,-.037,z,1.56,1.15)
       b.drum(e*3,.223,z,.188,.159,.71,dark,matte,8)
       b.drum(e*3,.68,z,.142,.142,.26,amber,light,8)
       b.drum(e*3,.827,z,.194,.139,.084,gold,metal,8)
     }
   }
   const tx=canvas(768,240,(g,w,h)=>{
     g.fillStyle='#0d343c';g.fillRect(0,0,w,h)
     g.fillStyle='#164951';g.fillRect(6,6,w-12,h-12);g.strokeStyle='#efcc95';g.lineWidth=5;g.strokeRect(13,13,w-26,h-26)
     g.fillStyle='#96ffe0';g.font='600 105px Georgia';g.fillText('0'+(1+i),57,155)
     g.fillStyle='#fff5d1';g.font='600 78px "Microsoft YaHei",sans-serif';g.fillText('源树记忆库',250,116)
     g.font='bold 34px "Microsoft YaHei",sans-serif';g.fillStyle='#95e9d6';g.fillText(name+'    /    ARCHIVE    ↓',250,180)
   })
   const sign=new T.Mesh(new T.PlaneGeometry(2.68,.8375),new T.MeshBasicMaterial({map:tx}))
   sign.position.set(-4.5,1.78,4.79);sign.rotation.y=.29;portal.add(sign)
   b.box(-4.53,1.78,4.68,2.81,.93,.17,dark,matte,.29)
   b.drum(-4.5,.61,4.68,.133,.106,1.53,gold,metal,9)
   b.finish()
 }
 const understory=typeof sourceGarden==='function'?sourceGarden(T,scene,root,radius):null
 const farDist=v(-870,22,0)
 function update(t,k,cam){
   const d2=cam.position.distanceToSquared(farDist)
   root.visible=cam.position.y>290||d2<2550*2550
   fine.visible=d2<266*266
   // The fine blades themselves end at 211 m. Retain the lower plant
   // silhouettes as the surrounding meadow disappears at 233 m.
   banks.visible=d2>=233*233
   turfShape.index=d2<650*650?tufts:farTufts
   understory?.(d2,cam)
   if(fine.visible){bloomLod?.(cam);bladeLod?.(cam)}
   for(const rib of veins)rib.g.index=d2<720*720?rib.full:rib.coarse
   guide.visible=d2<435*435
   distant.visible=!guide.visible
   time.value=t
   for(let i=0;i<6;i++){
    const gate=gates[i],delta=cam.position.distanceTo(gate.center)
    // The shutter follows proximity even if the world clock is paused.
    const open=(gate.forced||delta<4.5)?1:1-smooth(4.5,10.5,delta)
    gate.opening=open
    const side=(cam.position.x+870)*gate.normal.x+cam.position.z*gate.normal.z
    guide.children[i].visible=cam.position.y>61||side>=-5
    animations[i](open,scene.userData.skyCycle?.night||0)
   }
 }
 return {root,gates,update,shaft:pos}
}

// The archive has its own materials. They are made on the first descent.
// A single catalogue prints the jacket designs, box labels and shelf plates.
// Each cell is sampled only on the front of one physical volume.
function archiveCatalogue(A){
 const rnd=rng(40134604),entries=[
   ['海上环线','票根集','潮汐时刻','远行日志','桥梁册','站务录','蓝皮车','车窗采光','沿线花期','轨道图册','检修簿','北站来函','落潮影像','入库单','旅客手记','首发纪要'],
   ['装配札记','小齿轮','工坊记录','母亲手记','光学图纸','序言','实验室','手稿集','图纸索引','工时簿','模具册','工具借阅','风洞测记','笔记本','提案册','刻度校核'],
   ['潮汐谱','鲸群航图','盐度表','离岸风','水文年表','夜航记','回声记录','观测手册','鱼群图集','暖流年鉴','浮标录','水声采样','潜航册','洋流图','调度簿','潮间带'],
   ['年轮志','物候年表','光叶图册','枝脉图','种子库','标本册','花序志','记录簿','一叶之秋','温室图','花粉图集','萌发记录','树心光谱','根系分图','雾林集','导光谱'],
   ['晨昏线','月相册','天体测量','星历表','流星雨','星环笔记','观星手记','云图集','巡天记录','极光图谱','星官册','昴星图','历书','月食影像','气象簿','暮色谱'],
   ['滨海来信','纸鸢集','节日册','家庭相簿','远方的信','航海图','旧日录','相片集','书信选','纪念册','年夜饭','飞行札记','童年集','衣样图','合照集','私家歌集']
 ]
 const names=['铁路藏卷','工坊文献','海洋记录','植物标本','星历观测','归家手记']
 return A.canvas(2048,2048,(ctx,w,h)=>{
   const fill=(col,x,y,w,h)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
   const outline=(col,x,y,w,h,line=2)=>{ctx.strokeStyle=col;ctx.lineWidth=line;ctx.strokeRect(x,y,w,h)}
   const text=(label,x,y,font,col,span=121)=>{
     ctx.fillStyle=col;ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle'
     ctx.fillText(label,x,y,span)
   }
   const vertical=(word,x,y,size,col,stretch=1.48)=>{
     ctx.save();ctx.translate(x,y);ctx.scale(stretch,1)
     for(let i=0;i<word.length;i++)text(word[i],0,size*i,'600 '+(size-2)+'px "Microsoft YaHei",sans-serif',col)
     ctx.restore()
   }
   function bars(x,y,width,height,ink){
     let X=x
     while(X<x+width-4){
       const d=rnd()<.64?2:4
       fill(ink,X,y,d,height)
       X+=d+2+Math.floor(3*rnd())
     }
   }
   function rivet(x,y,r){
     const a=ctx.createRadialGradient(x-r*.24,y-r*.23,1,x,y,r)
     a.addColorStop(0,'#e0d7ba');a.addColorStop(.6,'#806d50');a.addColorStop(.82,'#2b3b41');a.addColorStop(1,'#141c24')
     ctx.fillStyle=a;ctx.beginPath();ctx.arc(x,y,r,0,6.2832);ctx.fill()
     fill('#253441',x-.39*r,y-1,.78*r,2)
   }
   ctx.fillStyle='#112031';ctx.fillRect(0,0,w,h)
   const hues=['#203855','#29526b','#26706d','#30546b','#233348','#386376','#26405b','#2d4156',
     '#263f50','#245067','#1b3345','#324b65','#224854','#44696c','#624749','#71543f']
   for(let i=0;i<96;i++){
     const topic=i>>4,n=i%16,kind=(i*7+topic*3)%9
     const label=entries[topic][n],code=String.fromCharCode(65+topic)+(n+11)
     const paint=n===14?'#a77140':n===6?'#319286':hues[(n+topic*5)%hues.length]
     const foil=n===6||n===14?'#fff4c7':kind%3===0?'#c0e5df':kind%3===1?'#edc18c':'#a3bebb'
     const linen='#cdbb9a',base='#172f45'
     ctx.save();ctx.translate((i%16)*128,Math.floor(i/16)*256)
     fill(paint,0,0,128,256)
     // Pressed cloth with a rolled seam, narrow streaks and broken gilt.
     const rounded=ctx.createLinearGradient(0,0,128,0)
     ;[[0,'#041521bd'],[.1,'#020c2399'],[.19,'#b4e3ef24'],[.37,'#d3eff912'],[.72,'#05223601'],[.88,'#09172424'],[1,'#020b1dab']].forEach(p=>rounded.addColorStop(...p))
     fill(rounded,0,0,128,256)
     for(let k=0;k<33;k++)fill(k%2?'#e4e0c711':'#0824392b',11+rnd()*105,rnd()*232,.72+rnd(),11+rnd()*74)
     fill('#07121d77',0,6,128,3);fill('#bededd4d',0,11,128,2);fill('#030d1999',0,247,128,5)
     if(kind<3){
       fill(foil,14,25,100,2);fill(foil,13,30,102,1)
       vertical(label,64,54,27,foil,1.64)
       fill(foil,17,160,94,1);fill(foil,17,165,94,2)
       text(code,64,182,'600 21px Georgia,serif',foil)
       for(let y of [209,223,230]){fill('#07122688',6,y,116,5);fill(foil,6,y,116,2)}
     }else if(kind<5){
       fill('#020e18aa',29,20,76,130);fill(linen,26,18,76,130)
       outline('#916d49',32,22,64,122,1.5)
       vertical(label,64,42,25,'#1c3543')
       fill(foil,18,164,92,2);text(code,64,185,'600 24px Georgia,serif',foil)
       fill('#07111c9e',10,218,108,9);fill('#ecbd8166',11,216,106,2)
     }else if(kind===5){
       for(let k=0;k<3;k++){
         const y=22+k*69
         fill('#061829bb',20,y,88,59);outline(foil,20,y,88,59,2)
         for(let t=0;t<28;t++)fill(t%5?'#36bebb':'#e9b46f',26+t*2.8,y+12,1.55,9+29*rnd())
       }
       text(code,64,235,'600 21px "Segoe UI"',foil)
     }else{
       fill('#112134aa',20,19,88,127);outline('#aac5cf82',20,19,88,127,2)
       fill(foil,24,23,80,17)
       text('M '+(19+topic),64,32,'600 14px "Segoe UI"',base,74)
       vertical(label,64,57,22,'#ccddd8')
       fill('#d3cdb3',21,151,86,31);text(code,64,168,'700 23px "Segoe UI"',base)
       bars(25,187,80,13,foil)
       ctx.save();ctx.translate(64,220);ctx.scale(1.57,1)
       rivet(0,0,13);ctx.fillStyle='#0c1521';ctx.beginPath();ctx.arc(0,0,8,0,6.284);ctx.fill();ctx.restore()
     }
     if(i%6===3){
       fill('#132331dd',20,202,88,39)
       fill('#ddd4b8',22,203,84,34)
       bars(28,207,72,18,base);text(String(4604+i),64,231,'700 11px "Segoe UI"',base,70)
     }
     for(let k=0;k<41;k++)fill(rnd()<.65?'#1527336c':'#ddd6bf41',rnd()*123,rnd()*251,1+rnd()*5,.6+rnd()*1.4)
     ctx.restore()
   }
   // Shallow archival cases and brushed-metal instrument drawers.
   for(let i=0;i<8;i++){
     ctx.save();ctx.translate(i*256,1536)
     const col=i<5?['#506575','#9d7d5a','#3d6764','#765951','#776b53'][i]:['#205362','#28526f','#30465e'][i-5]
     fill(col,0,0,256,256);outline('#050c164f',7,9,242,237,5)
     fill('#f4e4cf32',0,16,256,3);fill('#06142452',4,233,248,11)
     if(i<5){
       fill('#06213177',0,51,256,9);fill('#e5d5a13c',0,47,256,4)
       fill('#e3cca0',36,88,184,110);outline('#5c5a43',42,94,172,98,2)
       text(['馆藏目录','存档图像','校验记录','影印副本','原始记录'][i],128,124,'600 32px "Microsoft YaHei"', '#203341',162)
       bars(56,151,83,24,'#1e3040');text('0'+(i+1),179,164,'700 24px Georgia','#20344c')
     }else{
       for(let x of [24,232])for(let y of [27,219])rivet(x,y,9)
       fill('#031526',40,47,176,68);outline('#c29c6e',40,47,176,68,3)
       text('M – '+(i===5?'4450':i===6?'4604':'4600'),128,82,'600 26px "Segoe UI"','#e1c28f',146)
       fill('#122c39',55,142,146,30);fill('#020910',63,151,130,17)
       for(let k=0;k<6;k++)fill(k===i%6?'#a3ffdb':'#113343',57+k*25,202,17,6)
     }
     ctx.restore()
   }
   for(let i=0;i<24;i++){
     ctx.save();ctx.translate((i%8)*256,1792+64*(i>>3))
     const n=i%6,level=(i/6|0)+1
     fill('#071628',0,0,256,64);outline('#ac855b',6,6,244,52,2)
     fill('#d2b074',13,13,95,38)
     text(String.fromCharCode(65+n)+level+'·',39,33,'700 25px "Segoe UI"','#142e45',46)
     text(names[n],171,34,'600 25px "Microsoft YaHei"', '#e3e1c5',111)
     fill(i%5===0?'#ffd385':'#67eeda',232,17,7,30)
     ctx.restore()
   }
   // Twenty bay numbers share this short strip with the level markers.
   fill('#d2b074',0,1984,2048,64)
   for(let i=0;i<20;i++)text(String(i+1).padStart(2,'0'),i*64+32,2016,'700 37px "Segoe UI"','#142e45',51)
    // Put the six sector plates in the remainder of the same atlas row.
    for(let i=0;i<6;i++){
      const X=1280+128*i
      fill('#133741',X,1984,128,64)
      outline('#e7be7c',X+4,1988,120,56,2)
      text(String.fromCharCode(65+i)+'3',X+64,2017,'700 39px "Segoe UI"','#ffe0a6',83)
    }
 })
}

// These materials belong to the chamber. The small noise tile supports
// the separate gate audit, which runs without the city texture library.
function archiveFinishes(A){
 const {T,time}=A,stock=globalThis.stock||{}
 const rnd=rng(49234604),data=new Uint8Array(128*128*4)
 for(let i=0;i<data.length;i+=4){
   const f=Math.floor(119+18*rnd());data[i]=data[i+1]=data[i+2]=f;data[i+3]=255
 }
 const fallback=new T.DataTexture(data,128,128,T.RGBAFormat)
 fallback.wrapS=fallback.wrapT=T.RepeatWrapping;fallback.needsUpdate=true
 const uniforms={time,rawBooks:{value:archiveCatalogue(A)},
   reading:{value:Array.from({length:6},()=>new T.Vector4(0,0,0,0))},
   stageRail:{value:Array.from({length:6},()=>new T.Vector4(0,0,0,0))},
   stageBox:{value:Array.from({length:6},()=>new T.Vector4(0,0,0,0))},
   emboss:{value:stock.woolN||fallback},brass:{value:stock.brushed||fallback},
   brassN:{value:stock.brushedN||fallback},timber:{value:stock.wood||fallback},
   twig:{value:stock.canopies||fallback},scanned:{value:stock.brushed?1:0}}
 const simple=`
   uniform sampler2D brass,brassN,timber,emboss;
   uniform float scanned,time;
   uniform vec4 reading[6],stageRail[6],stageBox[6];
   vec3 inCarriage(vec3 p,vec4 rail){
      return vec3(dot(p.xz,rail.yx),p.y-rail.z,34.05-dot(p.xz,rail.xy*vec2(1.,-1.)));
   }
   vec2 workGlow(vec3 p,float sector){
     if(p.y<10.55||p.y>15.72)return vec2(0.,1.);
     int shelf=int(mod(floor(sector),6.));
     vec4 light=reading[shelf];
     vec3 q=(p-light.xyz)*vec3(1.24,2.09,1.24);
     float d=dot(q,q);
     if(dot(q.xz,q.xz)>4.52)return vec2(0.,1.);
     vec4 rail=stageRail[shelf],box=stageBox[shelf];
     vec3 st=inCarriage(p,rail);
     float side=abs(st.x);
     float gate=1.-smoothstep(.48,.829,side);
     float axle=abs(side-.676);
     float shadow=.28*(1.-smoothstep(.034,.224,axle));
     float contact=min(abs(p.y-10.693),abs(p.y-15.379));
     shadow+=.51*(1.-smoothstep(.016,.156,axle))*(1.-smoothstep(.018,.123,contact));
     shadow+=.49*gate*(1.-smoothstep(.008,.197,min(abs(st.y+.036),abs(st.y-.618))));
     shadow+=.31*gate*(1.-smoothstep(.031,.206,min(abs(p.y-10.93),abs(p.y-15.02))));
     shadow+=.176*gate*(1.-smoothstep(.03,.196,abs(st.y-.232)));
     float strip=1.-smoothstep(.03,.124,abs(st.x-box.w));
     float lit=light.w*(1.-smoothstep(.028,2.76,d))/(1.+d);
     lit*=.82+.48*strip;
     return vec2(lit,max(.31,1.-shadow));
   }
   float satin(vec2 p){
     return 1.+4.28*(texture2D(brass,p).g-mix(.5,.58,scanned));
   }
   float grain(vec2 p){
     return 1.+6.31*(texture2D(timber,p).g-mix(.5,.1098,scanned));
   }
   vec2 mapUV(vec3 p,vec3 n){
     vec3 q=abs(n);
     return q.y>max(q.x,q.z)?p.xz:q.x>q.z?p.zy:p.xy;
   }
   float warmBands(vec3 n,vec3 viewer,vec3 p){
     vec3 ray=reflect(-viewer,n);
     float along=dot(p.xz,ray.xz),den=max(.061,dot(ray.xz,ray.xz));
     float len=(-along+sqrt(max(.024,along*along+den*(1204.-dot(p.xz,p.xz)))))/den;
     float ht=p.y+ray.y*len;
     float inBand=smoothstep(-.35,.68,ht)*(1.-smoothstep(20.72,22.,ht));
     float u=abs(fract((ht-.18)*.19608+.5)-.5);
     return (.25*(1.-smoothstep(.01,.23,u))+.75*(1.-smoothstep(.007,.096,u)))*inBand;
   }
   vec3 lacquer(vec3 n,vec3 viewer,vec3 p){
      vec3 hit=reflect(-viewer,n);
      vec3 lightPos=vec3(0.,8.21,0.)-p;
      float pool=pow(max(.0,dot(lightPos/max(.01,length(lightPos)),hit)),9.);
      float strip=warmBands(n,viewer,p);
      float edge=pow(clamp(1.-dot(viewer,n),0.,1.),3.);
      vec3 overhead=mix(vec3(.024,.042,.073),vec3(.079,.142,.173),.5+.5*hit.y);
      return (vec3(.23,.19,.101)*strip+vec3(.024,.314,.41)*pool+overhead)*(.22+.69*edge);
   }
   vec3 attenuate(vec3 rgb,float dist){
      return mix(rgb,vec3(.003,.027,.053),1.-exp(-.000205*dist*dist));
   }
 `
 // The animated exhibits still use Phong lighting and their original colours.
 function polish(mat,scale){
   mat.customProgramCacheKey=()=>'archive-satin-3-'+scale
   mat.onBeforeCompile=shader=>{
     Object.assign(shader.uniforms,uniforms)
     shader.vertexShader='centroid varying vec3 archivePoint,archiveN;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       archivePoint=(modelMatrix*vec4(transformed,1.)).xyz;
       archiveN=normalize(mat3(modelMatrix)*normal);
     `)
     shader.fragmentShader='centroid varying vec3 archivePoint,archiveN;\n'+simple+shader.fragmentShader
       .replace('#include <color_fragment>',`
         #include <color_fragment>
         vec2 coatUV=mapUV(archivePoint,archiveN)*vec2(.727,2.16);
         vec2 slope=(texture2D(brassN,coatUV).rg-.50)*2.27;
         vec3 enamelN=normalize(archiveN+vec3(slope.x,slope.y,-slope.x)*.79);
         float brushing=clamp(.026+.738*satin(coatUV)+.236*grain(coatUV*.79),.57,1.31);
         diffuseColor.rgb*=brushing;
       `)
       .replace('#include <opaque_fragment>',`
         vec3 viewer=normalize(cameraPosition-archivePoint);
         vec3 lightEcho=lacquer(enamelN,viewer,archivePoint);
         float sheen=pow(1.-clamp(dot(enamelN,viewer),0.,1.),3.);
         outgoingLight*=.87+.13*smoothstep(.14,.64,archivePoint.y);
         outgoingLight+=lightEcho*${scale.toFixed(3)}*(.29+diffuseColor.rgb*.99);
         outgoingLight+=vec3(.057,.071,.094)*sheen;
         #include <opaque_fragment>
       `)
   }
 }
 polish(A.metal,1.19)
 polish(A.shiny,.69)

 const hardware=new T.ShaderMaterial({
   uniforms,vertexColors:true,
   vertexShader:`
    centroid varying vec3 point,n,tint;
    centroid varying vec2 st;
    void main(){
      vec4 p=vec4(position,1.);
      n=normal;tint=color;
      #ifdef USE_INSTANCING
       p=instanceMatrix*p;
       n=normalize(mat3(instanceMatrix)*n);
       #ifdef USE_INSTANCING_COLOR
        tint=instanceColor;
       #endif
      #endif
      p=modelMatrix*p;
      n=normalize(mat3(modelMatrix)*n);
      st=uv;point=p.xyz;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
   fragmentShader:simple+`
    centroid varying vec3 point,n,tint;
    centroid varying vec2 st;
    void main(){
      float dist=length(cameraPosition-point);
      vec3 V=(cameraPosition-point)/max(.012,dist),N=normalize(n);
      vec2 p=mapUV(point,N);
      float gold=step(tint.g*1.22,tint.r),wood=step(tint.b*1.18,tint.r)*(1.-gold);
      float front=1.-smoothstep(34.49,35.26,length(point.xz));
      float above=clamp(.5+.5*N.y,0.,1.);
      float shelf=1.-smoothstep(.018,.123,min(st.x,1.-st.x));
      float edge=1.-smoothstep(.009,.073,min(st.y,1.-st.y));
      float paint=clamp(mix(satin(p*vec2(1.36,2.79)),grain(p*.92),wood),.58,1.28);
      vec2 slope=(texture2D(brassN,p*1.06).rg-.50)*3.16;
      N=normalize(N+vec3(slope.x,slope.y,-slope.x));
      float yaw=atan(point.z,point.x+.0001),foot=1.-smoothstep(4.,19.,point.y);
      float shaft=.56+.44*cos(12.*yaw+.61*point.y);
      vec3 ambient=mix(vec3(.16,.22,.31),vec3(.34,.52,.67),above)+vec3(.03,.09,.12)*shaft;
      vec3 source=normalize(vec3(.27,8.1,.11)-point);
      float mainLight=max(0.,dot(N,source));
      ambient+=mainLight*vec3(.154,.25,.37);
      float relief=(.38+.62*front)*(.79+.21*above);
      vec3 raw=tint*paint*ambient;
      raw+=tint*vec3(.34,.18,.056)*gold*(.41+.59*shaft);
      float fres=pow(1.-clamp(dot(N,V),0.,1.),3.);
      raw+=lacquer(N,V,point)*mix(.29,1.31,gold)*(.86+fres);
      float glint=pow(max(.0,dot(N,normalize(source+V))),46.);
      raw+=vec3(.082,.073,.047)*(glint+fres*.29)*(.39+.61*gold);
      raw+=edge*(1.-.44*shelf)*vec3(.036,.062,.079)*above;
      raw+=vec3(.004,.012,.023)*foot;
      vec2 work=workGlow(point,-yaw*.95492966);
      raw=raw*work.y+vec3(.91,.54,.28)*(.06+.44*tint)*work.x;
      if(length(point.xz)<34.09){
         float y=point.y>13.?(point.y-15.315)*7.8125:(point.y-10.653)*12.5;
         float trim=smoothstep(.28,.36,abs(y));
         float lip=1.-smoothstep(.007,.044,abs(abs(y)-.331));
         float recess=1.-smoothstep(.004,.015,abs(fract(38.197186*yaw+.5)-.5));
         float dotCap=length(vec2((abs(st.x-.5)-.401)*7.2,y));
         float bolt=1.-smoothstep(.063,.093,dotCap);
         raw*=.56+.53*trim-.3*recess;
         raw+=vec3(.16,.117,.084)*(lip+bolt);
      }
      gl_FragColor=vec4(attenuate(raw*relief,dist),1.);
      #include <colorspace_fragment>
    }`
 })
 const books=new T.ShaderMaterial({
   uniforms,
   vertexShader:`
     centroid varying vec3 point,n,basis,tag,placement;
     void main(){
       vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
       n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
       basis=normal;
       tag=instanceColor;
       placement=position+.5;
       point=p.xyz;
       gl_Position=projectionMatrix*viewMatrix*p;
     }`,
   fragmentShader:simple+`
    uniform sampler2D rawBooks;
    centroid varying vec3 point,n,basis,tag,placement;
    vec2 printCell(float id,vec2 local){
      vec2 cell,size;
      if(id<95.5){
        cell=vec2(mod(id,16.),floor(id/16.));size=vec2(.0625,.125);
      }else if(id<103.5){
        cell=vec2(mod(id,8.),6.);size=vec2(.125,.125);
      }else{
        cell=vec2(mod(id,8.),28.+floor((id-104.)/8.));size=vec2(.125,.03125);
      }
      return vec2(0.,1.)+size*vec2(1.,-1.)*(cell+mix(vec2(.027,.021),vec2(.971,.979),vec2(local.x,1.-local.y)));
    }
    void main(){
      vec3 V=cameraPosition-point;
      float d=max(length(V),.024);V/=d;
      float id=floor(tag.x+.5),paper=1.-step(95.5,id),marker=step(103.5,id);
      vec3 N=normalize(n);
      float facing=step(.32,basis.z);
      vec2 local=placement.xy;
      vec2 coord=printCell(id,local);
      if(marker>.5){
        vec2 label=mix(vec2(.027,.021),vec2(.971,.979),vec2(local.x,1.-local.y));
        vec2 bay=(label-vec2(61./256.,14./64.))*vec2(256./43.,64./36.);
        if(all(greaterThan(bay,vec2(.0)))&&all(lessThan(bay,vec2(1.)))){
          bay=.04+bay*.92;
          coord=vec2((floor(tag.y+.5)+bay.x)/32.,(1.-bay.y)/32.);
        }
      }
      vec3 tex=texture2D(rawBooks,coord).rgb;
      float angle=atan(point.z,point.x+.00001);
      float mixSun=.63+.22*cos(12.*angle+point.y*.91)+.21*cos(angle*6.);
      float lamp=pow(max(0.,cos(36.*angle)),4.);
      vec2 p=mapUV(point,N);
      float frosted=satin(p*.54);
      float rib=(texture2D(emboss,p*1.82).g-.5);
      float relief=clamp(1.+.52*rib+(frosted-1.)*.52,.64,1.29);
      float gold=smoothstep(.083,.421,tex.r-tex.b*.72);
      vec3 alb=tex;
      if(facing<.5){
        alb=texture2D(rawBooks,printCell(id,vec2(.134,.689))).rgb;
        if(paper>.5&&abs(basis.y)>.7){
          float pages=sin(placement.x*258.+3.*rib);
          float clean=smoothstep(.047,.087,min(placement.x,1.-placement.x));
          alb=mix(alb,vec3(.31,.302,.241)*(.92+.08*pages),clean);
        }
        gold=0.;
      }
      float lightLevel=.52+.28*mixSun+.15*lamp;
      float gap=1.-smoothstep(.006,.067,min(local.x,1.-local.x));
      float bevel=(1.-smoothstep(.071,.089,local.x))*facing;
      float edge=(1.-smoothstep(.041,.071,1.-local.x))*facing;
      float shadow=.32+.68*smoothstep(.0,.242,local.y);
      shadow*=1.-.26*gap*facing;
      shadow*=mix(.29,.99,smoothstep(.21,.97,placement.z));
      shadow*=1.-.52*(1.-facing);
      shadow=mix(shadow,1.,marker);
      float t=tag.z;
      vec3 key=mix(vec3(.33,.55,.76),vec3(.60,.80,.88),local.y);
      vec3 warm=vec3(.42,.256,.117)*(smoothstep(.32,.97,local.y)+.33*lamp)*(.47+.53*t);
      vec3 dye=mix(vec3(1.22,.934,.78),vec3(.85,1.04,1.13),smoothstep(.04,.98,tag.z));
      vec3 col=alb*dye*(key+warm)*lightLevel*relief*(.67+.48*min(1.,tag.y));
      col+=gold*tex*vec3(.43,.25,.17)*(.58+.44*mixSun);
      col+=vec3(.026,.053,.075)*bevel*.83*lamp;
      col+=vec3(.014,.026,.037)*edge*.39*mixSun;
      col+=lacquer(N,V,point)*mix(.054,.33,gold)*(1.-.56*paper);
      col=mix(col,tex*vec3(.86,.90,.91)+.012,marker);
      col*=shadow;
      vec2 work=workGlow(point,-angle*.95492966);
      col=col*work.y+vec3(.94,.59,.28)*(.058+alb*1.29)*work.x*(.35+.65*shadow);
      if(id>=101.&&id<=103.&&facing<.5){
        // Rolled seam and four recessed screws are most visible when
        // a pulled metal case catches the narrow overhead lamp.
        vec2 panel=abs(basis.y)>.6?placement.xz:placement.zy;
        vec2 corner=min(panel,1.-panel);
        float feather=clamp(d*.00076,.002,.026);
        float lip=min(corner.x,corner.y);
        float gap=1.-smoothstep(.002,.009+feather,abs(lip-.041));
        float bevel=1.-smoothstep(.002,.008+feather,abs(lip-.019));
        float screw=1.-smoothstep(.009,.017+feather,length(corner-vec2(.087,.096)));
        float slot=1.-smoothstep(.002,.003+feather,abs(corner.x-corner.y+.009));
        vec3 bronze=vec3(.32,.211,.092)*(1.-.57*slot);
        vec3 source=reading[int(mod(floor(-angle*.95492966),6.))].xyz+vec3(.0,.198,.0);
        vec3 shade=normalize(V+normalize(source-point));
        col*=1.-.57*gap;
        col+=vec3(.076,.103,.114)*bevel;
        col=mix(col,bronze,screw);
        col+=vec3(.11,.08,.062)*pow(max(dot(shade,N),0.),38.)*work.x;
      }
      // Far-side labels sit in the cool shadow of the suspended canopy.
      float recess=smoothstep(9.,29.,d);
      col*=mix(vec3(1.),vec3(.42,.52,.62),recess);
      gl_FragColor=vec4(attenuate(col,d),1.);
      #include <colorspace_fragment>
    }`
 })
 return {simple,uniforms,hardware,books,stock}
}

// 120 tangent bays are split into small angular sections for view culling.
// The bottom two storeys break around each portal. Every fifth bay at the
// top is a service recess for a curved rib of the dome.
function archiveStacks(A,scene,finish,requests){
 const {T,v,pi,tau,c,s,polar}=A
 const rand=rng(246118),rngf=(lo,hi)=>lo+(hi-lo)*rand()
 const root=new T.Group();root.name='六座环形藏架';scene.add(root)
 const back=new T.Mesh(new T.CylinderGeometry(35.4,35.4,21.5,240,1,true),new T.MeshBasicMaterial({color:0x031323,side:T.BackSide}))
 back.position.y=10.6;back.name='隔音墙 · 靛蓝毡衬';root.add(back)
 const frame=new T.BoxGeometry()
 // The camera remains on the inside of this wall. Drop only the back
 // face of each inset book and rail; retain all the page edges.
 frame.clearGroups();frame.setIndex(Array.from(frame.index.array).slice(0,-6))
 const stamp=new T.Object3D(),tone=new T.Color()
 const radius=34.645,width=2*radius*Math.tan(pi/120)-.007
 const levels=[.47,5.04,10.24,15.36,20.58],haze=0x29465a,iron=0x456879,steel=0x274957,bronze=0xb38a4f
 const stats={bays:0,tiers:0,volumes:0,boxes:0,plates:0}
 for(let zone=0;zone<24;zone++){
   const stack=[],ties=[],pick=[]
   let a=0,C=1,S=0
   function piece(bucket,x,y,front,w,h,d,id,rotation=0){
     const r=front+d*.5
     stamp.position.set(C*r+x*S,y,-S*r+x*C)
     stamp.scale.set(w,h,d)
     stamp.rotation.set(0,a-pi/2,rotation,'YXZ')
     stamp.updateMatrix()
     const j=bucket.length
     for(let k=0;k<16;k++)bucket[j+k]=stamp.matrix.elements[k]
     if(bucket===ties){
       tone.set(id);bucket.push(tone.r,tone.g,tone.b)
     }else{
       const variance=rand()
       bucket.push(id,id>=104?Math.floor(a*60/pi)%20:variance,rand())
       if(id<96)stats.volumes++;else if(id<104)stats.boxes++;else stats.plates++
     }
   }
   function plank(x,y,r,w,h,d,paint){piece(ties,x,y,r,w,h,d,paint)}
   function row(y,clear,topic,level,serial){
     let xL=-width/2+.075,xR=width/2-.075
     const style=rand(),topicIndex=16*topic,baseId=Math.floor(rand()*14)
     const typical=rngf(.76,.919)*clear
     // A boxed run shares its lid height and the little spot-welded pull.
     if(style<.132){
       const n=rand()<.47?3:4,w=(xR-xL)/n,H=clear*rngf(.63,.9)
       const unit=rand()<.52?5+(serial%3):Math.floor(rand()*5)
       for(let i=0;i<n;i++){
         const front=radius+rngf(.049,.075),x=xL+(i+.5)*w
         const label=unit>=5?5+(unit+i-5)%3:(unit+2*i)%5
         piece(stack,x,y+H*.5,front,w-.021,H,.481,96+label)
         if(unit>=5){
            // A matching pull and index strip move with their real drawer.
            const bay=Math.floor(a*60/pi)%20
            if(requests&&level===2&&bay>=2&&bay<=17&&y>11.32&&i===Math.floor((n-1+(bay%2))/2)){
               pick.push({a,x,y,H,width:w-.021,front,box:stack.length/19-1,rail:ties.length/19})
            }
           plank(x,y+H*.39,front-.043,w*.493,.028,.045,bronze)
           plank(x,y+H*.406,front-.047,w*.522,.012,.009,iron)
         }else plank(x,y+H*.795,front-.016,w-.014,.041,.039,0x6c746f)
       }
       return
     }
     if(style<.266){
       // Rebinding queue. Offset the corners so that each folio casts a
       // small lip in front of the one below it.
       const count=3+Math.floor(rand()*3),left=rand()<.5
       const height=clear*rngf(.078,.138),length=clear*.88
       const x=(left?xL+length*.5+.031:xR-length*.5-.031)
       for(let j=0;j<count;j++){
         const front=radius+rngf(.043,.15)
         piece(stack,x+rngf(-.012,.012),y+height*(j+.5),front,height-.002,length*rngf(.91,1.),.39,topicIndex+(baseId+j)%16,pi/2)
       }
       if(left)xL+=length+.067;else xR-=length+.067
     }else if(style<.371){
       const h=clear*rngf(.64,.89),w=.34+rngf(.0,.16),front=radius+rngf(.057,.101)
       piece(stack,xR-w*.5,y+h*.5,front,w,h,.452,96+Math.floor(rand()*5))
       plank(xR-w*.5,y+h*.795,front-.011,w+.008,.028,.037,0x74664f)
       xR-=w+.029
     }
     const thin=rand()<.33,start=rngf(.106,.163)
     let k=0,used=0
     while(xL<xR-.063){
       const wide=(thin?rngf(.077,.142):start*rngf(.84,1.22))
       const remaining=xR-xL
       if(remaining<.081)break
       const w=Math.min(remaining-.009,wide)
       const h=typical*(rand()<.23?rngf(.72,.936):rngf(.917,1.032))
       const front=radius+(k%4===0?rngf(.038,.147):rngf(.047,.091))
       const depth=rngf(.333,.425)
       let choice=rand()<.35?baseId:Math.floor(rand()*16)
       if(used===65535)used=0
       while(used&(1<<choice))choice=(choice+5+2*(serial%4))%16
       used|=1<<choice
       const id=topicIndex+choice
       // Books at a gap lean towards a bookend. Account for the rotated
       // bounds, then set the lowest corner exactly on the shelf.
       const lean=(remaining-w<.174&&remaining-w>.046&&rand()<.46)?Math.asin(Math.min(.218,(remaining-w-.008)/h)):0.
       const span=w*c(lean)+h*s(lean),rise=w*s(lean)+h*c(lean)
       piece(stack,xL+span*.5,y+rise*.5,front,w,h,depth,id,-lean)
       xL+=span+rngf(.005,.015)
       if(++k>19)break
     }
     if(xR-xL>.018)plank(xL+.009,y+clear*.237,radius+.051,.017,clear*.474,.334,serial%3?iron:bronze)
   }
   for(let serial=zone*5;serial<zone*5+5;serial++){
     a=(serial+.5)*tau/120;C=c(a);S=s(a)
     const bay=serial%20,topic=Math.floor(serial/20)
     for(let level=0;level<4;level++){
       const bottom=levels[level]+.473,top=levels[level+1]-.473
       const H=top-bottom,mid=.5*(top+bottom)
       if((bay<3||bay>16)&&level<2)continue
       if(level===3&&serial%5===2){
         // The roof rib comes out of the felt reveal between two copper lips.
         for(let side of [-1,1]){
           plank(side*.648,mid,34.95,.42,H,.338,haze)
           plank(side*.443,mid,34.905,.027,H,.044,bronze)
           plank(side*.683,mid,34.918,.054,H*.83,.044,iron)
         }
         continue
       }
       stats.bays++
       const end=width*.5-.025
       plank(0,mid,35.288,width,H,.049,0x0b1b29)
       for(let side of [-1,1]){
         const x=side*end
         plank(x,mid,radius-.021,.05,H,.66,iron)
         plank(x,mid,radius-.039,.033,H,.019,serial%5===0?bronze:steel)
         for(let y of [bottom+.114,top-.119])plank(x,y,radius-.046,.032,.11,.009,bronze)
       }
       const n=6,pitch=(H-.182)/n
       for(let j=0;j<=n;j++){
         const y=bottom+j*pitch
         plank(0,y+.03,radius,width-.1,.06,.646,j%3===0?iron:haze)
         plank(0,y+.022,radius-.012,width-.103,.019,.016,j%3===0?0x997c50:0x3a6373)
         if(j<n){row(y+.06,pitch-.064,topic,level,serial+j);stats.tiers++}
       }
       plank(0,top-.061,radius-.009,width-.101,.122,.584,steel)
       plank(0,top-.027,radius-.016,width-.113,.017,.019,bronze)
       const tag=104+topic+6*level
       piece(stack,0,top-.09,radius-.064,.637,.151,.045,tag)
       for(let side of [-1,1]){
         plank(side*.557,top-.076,radius-.036,.239,.064,.029,0x102635)
         for(let k=0;k<4;k++){
           const hue=(k+bay)%4===0?(side>0?0xa8dbbf:0xffd595):iron
           plank(side*(.495+.041*k),top-.074,radius-.042,.022,.03,.009,hue)
         }
       }
     }
   }
   // Each array contains the immutable affine pose plus three material
   // parameters. All book ends, drawers and shelf tags share one draw.
   function flush(bucket,material,name){
     if(!bucket.length)return
     const count=bucket.length/19
     const mesh=new T.InstancedMesh(frame,material,count)
     mesh.name=name+' · '+(zone+1)
     const p=mesh.instanceMatrix.array,codec=new Float32Array(count*3)
     for(let j=0;j<count;j++){
       const src=19*j
       for(let k=0;k<16;k++)p[j*16+k]=bucket[src+k]
       codec[j*3]=bucket[src+16];codec[j*3+1]=bucket[src+17];codec[j*3+2]=bucket[src+18]
     }
     mesh.instanceColor=new T.InstancedBufferAttribute(codec,3)
     mesh.boundingSphere=new T.Sphere(polar((zone+.5)*tau/24,34.75,10.55),11.18)
     root.add(mesh)
      return mesh
   }
    const rails=flush(ties,finish.hardware,'环廊 · 铜扣与层板')
    const boxes=flush(stack,finish.books,'环廊 · 函装卷宗')
    for(const request of pick){
      const anchor=(mesh,i)=>{
        const attr=mesh.instanceMatrix,offset=i*16+12
        return {attr,offset,X:attr.array[offset],Z:attr.array[offset+2]}
      }
      request.parts=[anchor(boxes,request.box),anchor(rails,request.rail),anchor(rails,request.rail+1)]
      requests[Math.floor(zone/4)].push(request)
    }
 }
 root.userData.catalogue=stats
 return root
}

// The third storey has a hanging stack crane in each of its six sectors.
// The pivot is tangent to the bay. Positive local Z points into the room,
// so extraction is a translation, with no radial drift of the two pulls.
function archiveReaders(A,scene,finish,orders){
 const {T,v,batch,group,pi,tau,c,s}=A,R=34.05
 const root=group(scene)
 root.name='环廊 · 自动存取车'
 const brass=0xd49a53,pale=0xc7c8b0,steel=0x597989,enamel=0x157276,ink=0x092133,
       coat=0x244458,bronze=0x886448,blue=new T.Color(-1,.75,.9),warm=new T.Color(-1,.34,.09)
 // Two narrow runs on the existing copper girdles. The lower run is only
 // an anti-sway guide, hence its smaller flanges and shorter brackets.
 const way=batch(root),iron=finish.hardware
 const hoop=(r,y,span,h,d,color,a)=>way.box(c(a)*r,y,-s(a)*r,d,h,span,color,iron,a)
 for(let i=0;i<240;i++){
   const a=(i+.5)*tau/240,r=33.948
   for(let top of [false,true]){
     const y=top?15.315:10.653
     // The door crest rises through the line of the lower guide. Each
     // sector ends on its own pair of stops before the crest starts.
     const bay=i%40
     if(bay<2||bay>37)continue
     if(bay===2||bay===37){
       const stop=a+(bay===2?-1:1)*.0108
       hoop(r,y+.054,.149,.216,.219,brass,stop)
       hoop(r-.118,y+.071,.082,.104,.018,enamel,stop)
     }
     hoop(r,y,2*r*Math.tan(pi/240)+.001,top?.128:.08,top?.144:.127,top?bronze:steel,a)
     if(i%4===0||bay===2||bay===37){
       hoop(34.202,y,.172,top?.087:.063,.41,coat,a)
       if(!top)hoop(34.367,y-.077,.18,.173,.117,bronze,a)
     }
   }
 }
 way.finish()
 root.children[0].name='双层导轨 · 铜座'
 const paint=new T.ShaderMaterial({vertexColors:true,uniforms:finish.uniforms,
   vertexShader:`
    centroid varying vec3 point,n,tint,local,state;
    varying vec2 st;
    void main(){
      vec4 p=instanceMatrix*vec4(position,1.);
      point=p.xyz;
      n=mat3(instanceMatrix)*normal;
      tint=color;state=instanceColor;local=position;st=uv;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
   fragmentShader:finish.simple+`
    centroid varying vec3 point,n,tint,local,state;
    varying vec2 st;
    uniform sampler2D rawBooks;
    void main(){
      vec3 N=normalize(n),eye=cameraPosition-point,V=normalize(eye);
      vec2 uv=mapUV(local,normalize(cross(dFdx(local),dFdy(local))))*vec2(1.98,2.65);
      vec2 rough=(texture2D(brassN,uv).xy-.5)*2.94;
      vec2 face=st-vec2(2.*step(1.5,st.x),0.);
      vec3 posX=dFdx(point),posY=dFdy(point);
      vec2 uvX=dFdx(face),uvY=dFdy(face);
      float det=uvX.x*uvY.y-uvX.y*uvY.x;
      float inverseArea=sign(det)/max(1e-12,abs(det));
      vec3 axisU=(posX*uvY.y-posY*uvX.y)*inverseArea;
      vec3 axisV=(posY*uvX.x-posX*uvY.x)*inverseArea;
      vec2 size=max(vec2(length(axisU),length(axisV)),vec2(.00001));
      vec2 mm=size*min(face,1.-face);
      float feather=clamp(.0013+.37*(length(posX)+length(posY)),.0019,.008);
      vec2 roundEdge=step(1.5,st.x)*(1.-smoothstep(.0002,feather,mm));
      float chamfer=max(roundEdge.x,roundEdge.y);
      vec2 push=roundEdge*sign(face-.5)/size;
      N=normalize(N+vec3(rough.x,rough.y,-rough.x)+.76*(axisU*push.x+axisV*push.y));
      float edge=pow(1.-clamp(dot(N,V),0.,1.),2.);
      float metal=step(tint.b*1.24,tint.r),gold=step(tint.g*1.27,tint.r);
      vec3 key=normalize(vec3(0.,9.,.26)-point);
      int station=int(state.z+.5);
      vec4 rails=stageRail[station],book=stageBox[station];
      vec3 p=inCarriage(point,rails);
      vec3 box=abs(p-vec3(rails.w,.5*book.z,book.x-.2405))-vec3(book.y,.5*book.z,.2405);
      float clearance=length(max(box,vec3(0.)));
      float occlusion=.34+.66*smoothstep(.003,.111,clearance);
      float pillar=abs(abs(p.x)-.676);
      float shade=(1.-smoothstep(.0,.172,pillar))*(1.-smoothstep(.23,.456,abs(p.y-.27)));
      occlusion*=1.-.31*shade;
      float braces=1.-smoothstep(.0,.12,abs(abs(p.x)-.57));
      occlusion*=1.-.238*braces*(1.-smoothstep(.026,.203,-p.z));
      vec3 fill=vec3(.182,.27,.36)*(.86+.25*N.y)+vec3(.26,.33,.42)*max(.0,dot(key,N));
      float scratch=clamp(.737+.266*satin(uv),.81,1.21);
      vec3 raw=tint*(fill+gold*vec3(.18,.081,.075))*scratch;
      vec3 ref=reflect(-V,N);
      vec3 stripe=vec3(.48,.55,.62)*pow(max(0.,1.-abs(ref.y-.125)),11.);
      float band=warmBands(N,V,point);
      vec3 accent=vec3(.32,.231,.161)*band+vec3(.06,.18,.174)*max(0.,ref.y);
      vec3 shine=mix(vec3(.74,.83,.91),vec3(.96,.664,.365),gold);
      raw+=(stripe+accent)*shine*(.09+.73*metal+.44*edge);
      raw+=lacquer(N,V,point)*(.35+.6*metal)+vec3(.05,.07,.078)*edge;
      raw+=shine*(.047+.072*gold)*chamfer*max(0.,.24+dot(N,key));
      if(local.y>11.11&&local.y<14.83&&abs(abs(local.x)-.676)<.02&&abs(local.z-.298)<.001){
         float u=abs(fract(10.*local.y+.5)-.5);
         float nick=(1.-smoothstep(.013,.043,u))*(1.-smoothstep(.09,.41,face.x));
         raw*=1.-.76*nick;
      }
      vec2 lamp=workGlow(point,state.z);
      raw*=occlusion;
      raw+=vec3(.98,.62,.27)*(.035+.53*tint)*lamp.x*occlusion;
      vec3 aimed=normalize(vec3(0.,.57,.138)-p);
      vec3 directed=vec3(rails.y*aimed.x-rails.x*aimed.z,aimed.y,rails.x*aimed.x+rails.y*aimed.z);
      raw+=vec3(1.,.68,.26)*pow(max(.0,dot(ref,directed)),16.)*lamp.x*occlusion;
      if(tint.r<-.5){
        if(tint.r<-2.5){
          float bay=floor(mod(state.y*19.098593/34.05,20.));
          vec2 uvp=.027+.946*face;
          float X=local.x<0.?1280.+128.*(state.z+uvp.x):64.*(bay+uvp.x);
          raw=texture2D(rawBooks,vec2(X,64.*uvp.y)/2048.).rgb*(.81+.48*state.x);
          raw+=vec3(.029,.051,.063)*edge;
        }else if(tint.r<-1.5){
          float r=local.y>13.?.119:.093;
          vec2 p=vec2(abs(local.x)-.676,local.y-(local.y>13.?15.498:10.786))/r;
          float phase=atan(p.y,p.x+.00001)-sign(local.x)*state.y/r;
          float radius=length(p);
          float m=smoothstep(.43,.49,radius)*(1.-smoothstep(.72,.79,radius));
          float slot=m*smoothstep(.008,.18,cos(5.*phase));
          float ring=smoothstep(.85,.91,radius);
          float burnish=.78+.19*cos(atan(p.x,p.y+.00001)*2.1)+.13*scratch;
          raw=mix(vec3(.312,.162,.081),vec3(.024,.037,.061),slot)*burnish;
          raw*=.57+.43*smoothstep(.25,.52,radius);
          raw+=vec3(.43,.31,.224)*ring+lacquer(N,V,point)*.78;
          raw+=vec3(.31,.25,.18)*smoothstep(.26,.64,slot)*(1.-smoothstep(.67,.96,slot));
        }else{
          float a=tint.b>.5?.43+.69*state.x:.28+1.97*state.x;
          if(local.y>.5&&local.y<.72&&tint.b<.5)a*=.64+1.36*(1.-smoothstep(.015,.114,abs(local.x-book.w)));
          raw=vec3(tint.b>.5?.14:1.,tint.gb)*a;
        }
      }
      gl_FragColor=vec4(attenuate(raw,length(eye)),1.);
      #include <colorspace_fragment>
    }`})
 const parts=[],cube=new T.BoxGeometry()
 function unit(name,model){
    const frame=new T.Group(),b=batch(frame)
    // U + 2 identifies millimetre chamfers without another vertex channel.
    const box=(x,y,z,w,h,d,color)=>b.place(cube,v(x,y,z),w,h,d,color,paint,0,1,2)
    const rod=(x,y,z,w,h,color)=>b.drum(x,y,z,w,w,h,color,paint,10)
    const bolt=(x,y,z,w,h,color,n=10)=>b.drum(x,y,z,w,w,h,color,paint,n,[pi/2,0,0])
    model(box,rod,bolt,b)
    b.finish()
    const mesh=new T.InstancedMesh(frame.children[0].geometry,paint,6)
    mesh.name=name
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(18),3).setUsage(T.DynamicDrawUsage)
    mesh.boundingSphere=new T.Sphere(v(0,13,0),34.76)
    parts.push(mesh);root.add(mesh);return mesh
 }
 const rig=unit('运行架 · 压轮与导柱',(box,rod,bolt,b)=>{
    const wheel=new T.Color(-2,0,0)
    for(const side of [-1,1]){
      const x=.676*side
      for(let top of [false,true]){
        const y=top?15.498:10.786,r=top?.119:.093
        bolt(x,y,.109,r,.105,ink,18)
        bolt(x,y,.203,r*.28,.132,brass)
        box(x,top?15.231:10.879,.273,.148,top?.564:.227,.076,enamel)
        bolt(x,y,.327,r*.94,.042,wheel,18)
        bolt(x,y,.354,r*.31,.019,pale,8)
      }
      box(x,12.982,.242,.094,4.152,.091,coat)
      box(x,12.981,.29,.039,4.13,.016,brass)
      rod(x+side*.078,12.982,.194,.024,4.08,pale)
      rod(x-side*.049,12.982,.156,.021,4.08,steel)
      for(const y of [10.929,15.026]){
        box(x,y,.221,.223,.105,.207,bronze)
        box(x,y,.334,.145,.071,.034,brass)
        bolt(x,y,.361,.021,.029,steel,6)
      }
      box(side*.47,14.95,.145,.197,.185,.274,steel)
      for(let j=-2;j<=2;j++)box(side*.47+.035*j,14.949,.293,.019,.126,.031,ink)
      box(side*.47,14.85,.145,.146,.023,.143,warm)
    }
    box(0,15.034,.211,1.27,.102,.194,coat)
    box(0,10.938,.243,1.3,.06,.106,enamel)
    box(0,10.939,.304,1.19,.021,.019,brass)
    box(0,14.942,.199,.707,.245,.272,enamel)
    box(0,14.941,.335,.567,.163,.025,ink)
    for(const f of [-1,1]){
      box(f*.314,14.937,.343,.036,.184,.036,brass)
      box(f*.171,14.935,.366,.174,.023,.041,blue)
      bolt(f*.315,14.989,.366,.009,.023,pale)
    }
    b.ring(0,14.94,.36,.068,.068,.014,brass,paint,0,18)
    b.gem(0,14.94,.372,.037,.061,.021,warm,paint)
 })
 const tray=unit('升降台 · 核验灯',(box,rod,bolt,b)=>{
    // The drawer slides across this deck with its bottom at local zero.
    box(0,-.058,-.112,1.095,.08,.764,coat)
    box(0,-.009,-.116,1.019,.018,.757,steel)
    box(0,-.059,.273,1.095,.047,.036,brass)
    for(const side of [-1,1]){
      const X=side*.57
      box(side*.352,-.058,.295,side<0?.173:.092,.085,.011,new T.Color(-3,0,0))
      for(const x of [.2,.493])bolt(side*x,-.058,.301,.009,.026,pale,6)
      box(X,.284,.227,.086,.789,.101,enamel)
      box(X,.298,.294,.043,.576,.043,brass)
      box(X,.299,-.435,.064,.706,.069,steel)
      box(X,.278,-.478,.031,.417,.028,brass)
      box(X,.302,.23,.111,.174,.184,steel)
      rod(side*.627,.302,.156,.034,.163,brass)
      box(X,.303,.325,.089,.118,.023,coat)
      bolt(X,.304,.349,.036,.034,brass)
      bolt(X,.304,.372,.016,.022,ink,6)
      box(X,.298,-.296,.051,.024,.244,brass)
      box(X,.298,-.163,.076,.105,.132,coat)
      box(side*.527,.298,-.163,.018,.069,.11,ink)
      box(side*.516,.298,-.163,.011,.009,.084,blue)
      bolt(X,.298,-.093,.018,.015,brass,6)
      b.bar([X,.406,-.419],[X,.368,-.349],.009,ink,paint)
      b.bar([X,.368,-.349],[X,.378,-.226],.009,ink,paint)
      b.bar([X,.378,-.226],[X,.336,-.172],.009,ink,paint)
      for(const y of [-.04,.625]){
        box(X,y,-.111,.106,.096,.756,enamel)
        box(X,y,.287,.102,.128,.09,bronze)
        bolt(X,y,.342,.038,.026,pale,6)
        bolt(X,y,.358,.017,.007,ink,6)
      }
      b.bar([X,-.065,-.461],[X,.19,.228],.019,brass,paint)
      b.bar([X,.619,-.431],[X,.487,.228],.014,brass,paint)
    }
    // Open inspection hood and a pair of recessed line lamps.
    for(const z of [-.426,.174]){
      box(0,.626,z,1.072,.079,.132,coat)
      box(0,.584,z,.96,.013,.112,brass)
      box(0,.573,z,.863,.011,.056,warm)
    }
    box(0,.646,.227,.988,.054,.065,enamel)
    box(0,.637,.268,.861,.014,.021,warm)
    for(let i=0;i<6;i++){
      box((i-2.5)*.049,-.062,.295,.036,.026,.016,i%3?blue:ink)
    }
    for(const h of [.142,.211])box(0,h,.3,1.076,.022,.038,steel)
 })
 const drive=unit('丝杠 · 伸缩联轴器',(box,rod,bolt)=>{
    // Z is scaled while the two indexing pins find the front of the pull.
    box(0,0,.5,.082,.069,1,ink)
    for(const x of [-.051,.051])box(x,0,.5,.023,.029,1,pale)
    for(let i=0;i<8;i++)box(0,0,(i+.5)/8,.101,.084,.063,bronze)
 })
 const clamp=unit('对位滑块 · 永磁夹头',(box,rod,bolt)=>{
    box(0,0,.028,.158,.056,.056,bronze)
    box(0,0,.058,.137,.065,.026,steel)
    for(const x of [-.055,.055])box(x,0,.074,.017,.037,.009,blue)
 })
 const block=unit('读头 · 横移电机',(box,rod,bolt)=>{
    box(0,.172,.328,.204,.173,.082,coat)
    for(const x of [-.061,.061])box(x,.17,.372,.024,.148,.013,brass)
    bolt(0,.174,.387,.048,.043,enamel,14)
    bolt(0,.174,.414,.023,.023,warm,12)
    for(const side of [-1,1]){
      for(const y of [.118,.228])bolt(.062*side,y,.382,.011,.014,ink,6)
      for(const y of [.145,.174,.203])box(.089*side,y,.373,.018,.012,.013,ink)
    }
 })

 // Start with a short approach, then reverse at the ends of a sector.
 // Timings are a pure function of the world clock, including on photo seeks.
 const data=orders.map((list,i)=>{
   const route=list.concat(list.slice(1,-1).reverse()),delay=3.86+1.53*((i*5)%6)
   const start=route[0],home={...start,a:start.a+.089,y:12.77,x:0}
   let length=0
   const path=route.map((from,k)=>{
      const to=route[(k+1)%route.length],dy=Math.abs(from.y-to.y),dx=R*Math.abs(from.a-to.a)
      const travel=2.38+.866*dx+1.23*dy,at=length
      length+=7.51+travel
      return {from,to,at,travel}
   })
   return {path,delay,length,home,start,active:null}
 })
 // Only the matrix translations of a drawer and the two matching lips
 // change. If it leaves the frustum the update ranges stay bounded.
 const marks=new Map()
 function slide(drawer,distance){
    if(drawer.open===distance)return
    drawer.open=distance
    for(const {attr,offset,X,Z} of drawer.parts){
       attr.array[offset]=X-distance*c(drawer.a)
       attr.array[offset+2]=Z+distance*s(drawer.a)
       let span=marks.get(attr)
       if(!span)marks.set(attr,span={lo:Infinity,hi:-Infinity})
       span.lo=Math.min(span.lo,offset)
       span.hi=Math.max(span.hi,offset+3)
    }
 }
 const pose=new T.Matrix4()
 const ease=f=>f<=0?0:f>=1?1:f*f*f*(10+f*(-15+6*f))
 function sample(i,t){
       const trip=data[i],now=(t-trip.delay)%trip.length
       let from=trip.home,to=trip.start,blend=ease(t/trip.delay),u=0
       if(now>=0&&t>=trip.delay){
         let k=0
         while(k+1<trip.path.length&&now>=trip.path[k+1].at)k++
         const segment=trip.path[k]
         from=segment.from;to=segment.to;u=now-segment.at
         blend=ease((u-7.51)/segment.travel)
       }
       const a=from.a+(to.a-from.a)*blend,y=from.y+(to.y-from.y)*blend
       const x=from.x+(to.x-from.x)*blend,h=.395*(from.H+(to.H-from.H)*blend)
       return {trip,from,to,blend,a,y,x,h,u}
 }
 // The gallery dolly reads the same clock as the servos. It never advances
 // the task list. On entry the most active carriage is framed first.
 function observe(t,i,wide=false){
    const shot=j=>sample(j,t)
    if(i<0){
       let best=Infinity
       for(let j=0;j<6;j++){
          const q=shot(j)
          const score=t<q.trip.delay?4+q.trip.delay-t:Math.abs(q.u-2.88)
          if(score<best){best=score;i=j}
       }
    }
    const {a,y,x,u,h,trip,from,to,blend}=shot(i)
    const stage=t<trip.delay||u>7.28?'寻址':u<1.69?'定位':u<3.08?'取卷':u<4.45?'核验':u<5.99?'归档':'收臂'
    // Look back from the gallery side of the vault. Vary the angle so
    // the drawer label passes between the two carriage uprights.
    const sight=q=>{
       const bay=Math.floor((q.a+.00001)*60/pi+120)%120,slot=bay%20
       // Higher trays are seen from below. Let the gaze clear the
       // translating carriage and the pair of small inspection lamps.
       if(bay===13)return .226
       if(bay===25)return -.227
       if(bay===43&&q.y>13.91)return .228
       if(bay===62)return .19
       if(bay===90&&q.y>13.91)return -.194
       return slot<4||slot>=7&&slot<=9?.141:-.148
    }
    const start=sight(from),end=sight(to)
    const angle=a+start+(end-start)*blend,r=27.056
    const eye=v(c(angle)*r,Math.min(13.456,y+.938),-s(angle)*r)
    const aim=v(c(a)*R+s(a)*x*.74,y+h*1.29,-s(a)*R+c(a)*x*.74)
    return {name:'取档车 0'+(i+1),stage,eye,aim,index:i,fov:wide?38:22.86}
 }
 function run(t){
    for(let i=0;i<6;i++){
       const {trip,from,a,y,x,h,u}=sample(i,t)
       const power=.079+.921*(ease(u/.67)-ease((u-6.83)/.68))
       const extend=ease((u-.26)/1.32)-ease((u-5.93)/1.32)
       const pull=.685*(ease((u-1.71)/1.36)-ease((u-4.44)/1.36))
       if(trip.active&&trip.active!==from){slide(trip.active,0);trip.active=null}
       if(pull>0||trip.active){
         slide(from,pull)
         trip.active=pull>0?from:null
       }
       const z=.137+(R-from.front+.047-.137)*extend+pull
       const C=c(a),S=s(a)
       const place=(mesh,U,Y,Z,depth=1)=>{
         pose.set(S,0,-C*depth,C*(R-Z)+S*U,
                  0,1,0,Y,
                  C,0,S*depth,-S*(R-Z)+C*U,
                  0,0,0,1)
         mesh.setMatrixAt(i,pose)
         mesh.instanceColor.setXYZ(i,power,a*R,i)
       }
       place(rig,0,0,0)
       place(tray,0,y,0)
       place(block,x,y,0)
       place(clamp,x,y+h,z)
       place(drive,x,y+h,z+.068,.29-z-.068)
       finish.uniforms.reading.value[i].set(C*(R+.346)+S*x,y+.371,-S*(R+.346)+C*x,power)
       finish.uniforms.stageRail.value[i].set(C,S,y,x)
       finish.uniforms.stageBox.value[i].set(R-from.front+pull,.5*from.width,from.H,-.61+1.22*ease((u-3.06)/1.39))
    }
    for(const m of parts){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
    for(const [attr,span] of marks){
       if(span.lo===Infinity)continue
       // Accumulate skipped draws into a single range, including the last
       // restoration when a second drawer in the same sector starts.
       for(const part of attr.updateRanges){
          span.lo=Math.min(span.lo,part.start);span.hi=Math.max(span.hi,part.start+part.count)
       }
       attr.clearUpdateRanges()
       attr.addUpdateRange(span.lo,span.hi-span.lo)
       attr.needsUpdate=true
       span.lo=Infinity;span.hi=-Infinity
    }
 }
 run(0)
 run.observe=observe
 return run
}

// A botanical collection between the six covered doorways. The copper
// rails retain the footprint of the old beds. Stems, curved leaves and
// translucent calyces share one clock and a small amount of air movement.
function archiveGlasshouse(A,finish){
 const {T,s,c,tau,v,teal,shiny,metal,glow,ivory,amber,gold,matte,light}=A
 const {simple,uniforms,hardware,stock}=finish
 const rnd=rng(486653),r=(a,b)=>a+(b-a)*rnd()
 const leaf=new T.ShaderMaterial({
   uniforms,vertexColors:true,side:T.DoubleSide,
   vertexShader:`
    centroid varying vec3 point,n,tint;
    centroid varying vec2 st;
    uniform float time;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      float phase=dot(p.xz,vec2(.86,.71))+.33*p.y;
      float u=uv.y-2.*floor(uv.y*.5);
      float stream=.51*sin(time*.62+phase)+.19*sin(time*1.12+2.3*phase);
      p.xz+=vec2(.023,-.017)*u*u*stream;
      st=uv;point=p.xyz;n=normalize(mat3(modelMatrix)*normal);
      tint=color;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
   fragmentShader:simple+`
    uniform sampler2D twig;
    centroid varying vec3 point,n,tint;
    centroid varying vec2 st;
    void main(){
      vec3 V=cameraPosition-point;
      float dist=max(.01,length(V));V/=dist;
      vec3 N=normalize(n);if(dot(V,N)<0.)N=-N;
      float style=floor(st.y*.5),t=clamp(st.y-2.*style,0.,1.);
      float lateral=2.*clamp(st.x,0.,1.)-1.,u=abs(lateral);
      vec3 petal=max(tint,vec3(0.));
      float phase=point.x*.29+point.z*.47;
      float airy=.72+.28*sin(time*.74+phase);
      vec3 lamp=vec3(0.,8.23,0.)-point;
      vec3 L=lamp/max(.01,length(lamp));
      float lit=max(0.,dot(N,L));
      float transmit=max(0.,-dot(N,L));
      float bevel=pow(max(0.,1.-abs(dot(V,N))),3.);
      float shine=pow(max(.0,dot(reflect(-L,N),V)),24.);
      float midrib=1.-smoothstep(.008,.022+fwidth(lateral),u);
      float andes=t*9.+.5*cos(t*7.)-u*(1.29+.76*t)+.19*sin(u*4.);
      float vein=1.-smoothstep(.008,.075+.31*fwidth(andes),abs(fract(andes+.5)-.5));
      vein*=1.-smoothstep(.057,.48,fwidth(andes));
      float edge=smoothstep(.83,.99,u);
      vec3 rgb;
      if(style<.5){
        // Sample the leaf body instead of its alpha edge. Each leaf already
        // has a shaped and deeply folded silhouette.
        vec4 printLeaf=texture2D(twig,(vec2(1.,0.)+vec2(.25+.42*st.x,.26+.49*t))*.25);
        float tissue=mix(.97,.42+.83*printLeaf.g,scanned);
        float base=smoothstep(.01,.38,t);
        float relief=mix(.39,.97,base)*tissue*(1.+.18*vein-.117*u);
        float spots=smoothstep(.48,.72,printLeaf.g)*.18;
        vec3 dye=petal*mix(vec3(.31,.48,.43),vec3(.89,1.14,.91),t);
        vec3 indirect=vec3(.33,.53,.63)+vec3(.174,.34,.43)*lit+vec3(.26,.23,.067)*max(0.,N.y);
        rgb=dye*relief*(indirect+vec3(.31,.37,.19)*transmit)+dye*spots;
        rgb+=dye*vec3(.63,.92,.69)*(midrib*.53+.049*vein+edge*.071)*base;
        rgb+=vec3(.053,.146,.163)*(shine*.53+bevel*.14)*(.36+.64*base);
        rgb*=.75+.24*smoothstep(.65,2.4,point.y);
        rgb+=vec3(.013,.066,.044)*pow(t,3.)*airy;
      }else{
        // The coloured light of the seed travels through the petal's
        // central vein, becoming translucent towards the lip.
        float veinRuns=.5+.5*cos(19.*lateral+3.*cos(t*3.71+phase)+t*lateral*8.);
        float pulse=.69+.31*sin(time*1.09+phase*3.2-3.5*t);
        float throat=exp(-t*4.63);
        float flare=pow(t,2.);
        float hem=smoothstep(.89,.998,u);
        float accent=style<1.5?1.:.73;
        float transmission=.31+.24*lit+.31*transmit+.094*veinRuns+.21*midrib;
        transmission*=.74+.26*smoothstep(.11,.69,t);
        rgb=petal*(transmission+.39*pulse*flare+.29*hem)*accent;
        rgb+=vec3(.89,.68,.34)*throat*.43;
        rgb+=vec3(.72,.94,.97)*(.23*shine+.171*bevel+.27*hem*flare);
        rgb+=petal*.061*smoothstep(.991,1.,veinRuns);
      }
      gl_FragColor=vec4(attenuate(rgb,dist),1.);
      #include <colorspace_fragment>
    }`
 })
 const gravel=stock.surfaces?`
    uniform highp sampler2DArray stones;
    vec3 grit(vec2 p){
      vec3 q=texture(stones,vec3(p*.89,7.)).rgb;
      vec3 a=texture(stones,vec3(p*.24,10.)).rgb;
      vec3 b=texture(stones,vec3(p*1.67,11.)).rgb;
      return clamp(q*1.82+a*.815+b*.89-.87,.12,1.68);
    }
 `:`
    vec3 grit(vec2 p){return vec3(grain(p*1.21));}
 ` 
 // The planted beds share a small contact field. Projecting individual
 // roots and crowns into it gives a soft stain under each stem without
 // drawing another shadow pass, even when the overhead light pulsates.
 const resolution=128,W=resolution*6,H=resolution*4
 const field=new Uint8Array(W*H)
 field.fill(255)
 const undergrowth=new T.DataTexture(field,W,H,T.RedFormat)
 undergrowth.generateMipmaps=true
 undergrowth.magFilter=T.LinearFilter
 undergrowth.minFilter=T.LinearMipmapLinearFilter
 undergrowth.needsUpdate=true
 function occlude(bed,x,z,rx,rz,opacity){
   const X=resolution*(.5+x/3),Y=H*(.5-z/12.833)
   const a=resolution*rx/3,b=H*rz/12.833
   const u0=Math.max(0,Math.floor(X-a)),u1=Math.min(resolution,Math.ceil(X+a))
   const v0=Math.max(0,Math.floor(Y-b)),v1=Math.min(H,Math.ceil(Y+b))
   for(let i=v0;i<v1;i++){
      const t=((i+.5-Y)/b)**2
      for(let j=u0;j<u1;j++){
        const f=1.-t-((j+.5-X)/a)**2
        if(f>0)field[bed*resolution+i*W+j]*=1.-f*f*opacity
      }
   }
 }
 function root(bed,x,z,h){
   occlude(bed,x,z,.07+.084*h,.067+.071*h,.77)
   occlude(bed,x+.041*h,z,.243*h,.201*h,.44)
   occlude(bed,x+.239*h,z+.071*h,.49*h,.312*h,.49)
 }
 const soil=new T.ShaderMaterial({
   uniforms:{...uniforms,shade:{value:undergrowth},stones:{value:stock.surfaces||null}},side:T.DoubleSide,
   vertexShader:`
    varying vec3 point;varying vec2 st;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      point=p.xyz;st=uv;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
   fragmentShader:simple+gravel+`
    uniform sampler2D shade;
    varying vec3 point;varying vec2 st;
    void main(){
      float index=floor(.5*st.x);
      vec2 uv=st-vec2(2.*index,.0);
      vec2 d=min(uv,1.-uv);
      float frame=.5+.5*smoothstep(.004,.064,min(d.x,d.y*4.));
      vec2 p=point.xz;
      vec3 tex=grit(p);
      float lichen=.52+.27*sin(p.x*3.+p.y*5.)+.17*cos(6.5*p.y);
      vec3 col=mix(vec3(.056,.033,.028),vec3(.017,.066,.052),lichen)*tex*tex;
      float shadeMask=texture2D(shade,vec2((index+uv.x)/6.,uv.y)).r;
      col*=.23+.77*shadeMask;
      gl_FragColor=vec4(attenuate(col*frame,length(point-cameraPosition)),1.);
      #include <colorspace_fragment>
    }`
 })

 const color=new T.Color(),coarse=new WeakMap(),specimens=[]
 // Each arc is a folded strip in a radial frame. Extra sections near
 // the throat of a blossom let its lip roll back towards the light.
 function blade(g,base,a,len,lift,arch,width,col,style=0,twist=0,fold=0,n=5){
   const dst=g.data(leaf),o=dst.p.length/3
   const C=c(a),S=s(a),phase=r(-.28,.28),dye=r(.87,1.12)
   color.set(col)
   const layers=style?4:2
   if(coarse.has(g)&&n>=5)n=style?8:7
   for(let j=0;j<=n;j++){
     const t=style?.5-.5*c(Math.PI*j/n):j/n,curve=4.*t*(1.-t)
     const fan=Math.max(.0,s(Math.PI*Math.pow(t,style?1.29:1.)))
     const span=width*(.012+Math.pow(fan,style?.48:.61)*(style?.71+.58*t:1.11-.37*t))
     const skew=len*phase*s(Math.PI*t)
     const out=len*t*(style?.54+.46*t:1.)
     const dy=lift+arch*(4.-8.*t),dx=len*(style?.54+.92*t:1.)
     for(let i=0;i<=layers;i++){
       const side=2.*i/layers-1.,edge=Math.abs(side)
       const shift=side*span
       const ripple=.071*span*s(11.*t+side+phase)*edge
       const foldY=twist*s(2.85*t+phase)*shift+fold*span*edge+ripple
       const tilt=twist*s(2.85*t+phase)+Math.sign(side)*fold
       const x=base.x+C*out-S*(shift+skew)
       const z=base.z+S*out+C*(shift+skew)
       const y=base.y+lift*t+arch*curve+foldY
       const norm=1./Math.max(.0001,Math.hypot(dy,dx,tilt*dx))
       dst.p.push(x,y,z)
       dst.n.push((-C*dy+S*dx*tilt)*norm,dx*norm,(-S*dy-C*dx*tilt)*norm)
       const shade=dye*(style?.76+.25*t:.67+.31*t+.09*edge)
       dst.c.push(color.r*shade,color.g*shade,color.b*shade)
       dst.u.push(.5+.5*side,t+2*style)
       if(i&&j){
         const k=o+j*(layers+1)+i
         dst.i.push(k-layers-2,k-layers-1,k,k-layers-2,k,k-1)
       }
     }
   }
   // Keep the exact blade vertices for both levels of detail. In a wide
   // view the inner rows and alternate petal folds are subpixel features.
   const low=coarse.get(g)
   if(low){
     const stride=layers+1
     const jump=n>5?3:2
     for(let j=0;j<n;j+=jump)for(let i=0;i<layers;i+=layers/2){
       const k=o+j*stride+i,right=k+layers/2,next=(Math.min(n,j+jump)-j)*stride
       low.push(k,right,right+next,k,right+next,k+next)
     }
   }
 }
 function lotus(g,p,size,hue,kind=0){
   const count=kind===1?5:kind===2?4:7,phase=r(0,tau)
   const inner=kind===1?0xffc96c:kind===2?0xbeffec:0xffe8aa
   for(let j=0;j<count;j++){
     const a=phase+j*tau/count
     const len=r(.76,1.19)*size*(kind===1?.78:kind===2?.54:1.)
     const lift=size*(kind===1?r(.56,1.19):kind===2?r(.77,1.09):r(.26,.71))
     const curl=size*r(.034,.215)
     blade(g,p,a,len,lift,curl,size*(kind===1?.322:.405),hue,1,r(-.41,.41),.47,kind===2?3:5)
   }
   const h=size*(kind===2?.91:.72)
   if(kind===2){
     g.gem(p.x,p.y+h*.51,p.z,.192*size,h*.76,.192*size,inner,light,[.07,phase,.116])
   }else{
     g.ball(p.x,p.y+h*.31,p.z,.169*size,.14*size,.169*size,inner,light,phase,false)
     for(let k=0;k<3;k++){
       const a=k*tau/3+phase,j=size*.16
       const tip=v(p.x+c(a)*j,p.y+h*(.6+.16*s(k*2.3)),p.z+s(a)*j)
       g.bar(p,tip,.019*size,gold,metal,.013*size,4)
       g.ball(tip.x,tip.y,tip.z,.067*size,.076*size,.067*size,ivory,light,a,false)
     }
   }
 }
 const tones=[0x2c9a82,0x267d68,0x308677,0x4d8669,0x147f75,0x3a9775,0x497c53,0x669465]
 function fan(g,p,scale,n=8){
   const phase=r(0,tau)
   for(let i=0;i<n;i++){
     const a=phase+i*2.39996,f=i/n,w=r(.045,.136)*scale
     const len=scale*r(.392,.659)*(1.-.503*f)
     const h=scale*r(.041,.36)+f*.374*scale
     blade(g,p,a,len,h,r(.119,.312)*scale,w,tones[(i+2)%8],0,r(-.55,.55),r(-.31,.28),5)
   }
 }
 function sprig(g,p,height,hue,flower,kind=0,compact=false){
   const a=r(0,tau),size=height*(compact?.73:1.)
   const dx=c(a)*r(.057,.15)*size,dz=s(a)*r(.057,.12)*size
   const bow=r(-.066,.066)*size
   const stem=t=>v(p.x+dx*t*t-s(a)*bow*s(Math.PI*t),p.y+height*t,p.z+dz*t*t+c(a)*bow*s(Math.PI*t))
   const stalk=compact?.023:.012
   const nodes=compact?3:5
   let start=p
   for(let j=1;j<=nodes;j++){
     let tip=stem(j/nodes)
     g.bar(start,tip,stalk*height*(1.-.6*(j-1)/nodes),0x35846b,shiny,stalk*height*(1.-.6*j/nodes),5)
     start=tip
   }
   const attach=t=>{
     const q=Math.floor(t*nodes)
     return stem(q/nodes).lerp(stem((q+1)/nodes),t*nodes-q)
   }
   const count=compact?5:7
   for(let j=0;j<count;j++){
     const q=.06+.672*j/count,theta=a+j*2.39996+r(-.29,.29)
     const len=r(.19,.355)*size*(1.06-.44*q)
     const h=size*r(.014,.276),w=size*r(.032,.096)*(1.-.29*q)
     blade(g,attach(q),theta,len,h,r(.056,.187)*size,w,j%2?tones[(j+kind)%8]:hue,0,r(-.39,.39),r(-.24,.36),compact?3:5)
   }
   const top=stem(1)
   if(kind===3)return
   const head=Math.min(.32,height*(compact?.18:r(.099,.184)))
   lotus(g,top,head,flower,kind)
   if(kind===2&&!compact){
     // Small climbing clusters stay close to the main stalk.
     for(let j=0;j<3;j++){
       const theta=a+j*2.72,p=attach(.72+.073*j)
       const q=v(p.x+.171*height*c(theta),p.y+.117*height,p.z+.171*height*s(theta))
       g.bar(p,q,height*.007,teal,shiny,height*.004,5)
       lotus(g,q,head*(.79-.113*j),flower,2)
     }
   }
 }
 function fern(g,p,scale){
   const phase=r(0,tau)
   for(let j=0;j<3;j++){
     const a=phase+2.4*j,C=c(a),S=s(a)
     const len=scale*r(.29,.52),bend=scale*r(.117,.214),lean=scale*r(.061,.24)
     const pos=t=>v(p.x+C*t*len,p.y+t*lean+bend*4.*t*(1.-t),p.z+S*t*len)
     let prev=p
     for(let k=1;k<=6;k++){
        const t=k/6,next=pos(t)
        g.bar(prev,next,.005,0x67956e,matte,.003,4)
        const spread=(.091+.071*s(t*Math.PI))*scale*(1.-.29*t)
        if(k<6){
          for(let direction of [-1,1])blade(g,next,a+direction*(1.18-.37*t),spread,.037*scale,.027*scale,.19*spread,
            k%2===0?0x879b52:0x658c56,0,.122*direction,.21,3)
        }else blade(g,next,a,.093*scale,.01,-.011,.021,0x91ac61,0,0,.23,3)
        prev=next
     }
   }
 }
 function lip(g,x,y,z,w,h,d,col){g.box(x,y,z,w,h,d,col,hardware)}
 function bed(scene,angle,index){
   const base=A.polar(angle,32.12),mount=A.group(scene,base.x,0,base.z,angle)
   mount.name='记忆馆 · 光萼花床 '+(index+1)
   const g=A.batch(mount),distant=[]
   coarse.set(g,distant)
   lip(g,0,.24,0,3.1,.48,12.92,0x193e51)
   lip(g,0,.043,0,3.14,.081,12.96,0x102333)
   lip(g,0,.124,0,3.145,.031,12.982,0x855b3a)
   for(let side of [-1,1]){
     lip(g,1.565*side,.52,0,.13,.11,13.10,0xb37a44)
     lip(g,0,.52,side*6.484,3.,.11,.132,0xba905e)
     lip(g,1.553*side,.439,0,.097,.039,13.018,0x926b41)
     lip(g,1.558*side,.269,0,.019,.218,12.906,0x214457)
     lip(g,1.565*side,.575,0,.026,.005,13.038,0x795f43)
     lip(g,1.602*side,.575,0,.008,.005,13.023,0xe1caa6)
     lip(g,1.63*side,.48,0,.006,.018,13.017,0xe3b46b)
     lip(g,0,.575,side*6.487,2.96,.005,.028,0x805938)
     for(let k=0;k<8;k++){
       const z=-5.962+k*1.706
       g.drum(1.565*side,.578,z,.025,.025,.009,0xd3bc91,hardware,8)
       lip(g,1.565*side,.584,z,.023,.003,.006,0x423124)
     }
     for(let j=-9;j<=9;j++){
       const z=j*.676
       lip(g,1.576*side,.269,z,.028,.243,.033,0x8f7045)
       if(j%3===0)lip(g,1.589*side,.268,z,.014,.121,.065,0xc49d68)
     }
   }
   const plot=new T.PlaneGeometry(3.,12.833,10,53)
   plot.rotateX(-Math.PI/2)
   const atlas=plot.attributes.uv
   for(let i=0;i<atlas.count;i++)atlas.setX(i,atlas.getX(i)+index*2)
   const ground=plot.attributes.position
   for(let i=0;i<ground.count;i++)ground.setY(i,.54+r(-.011,.009))
   const soilPatch=new T.Mesh(plot,soil)
   soilPatch.name='苔面 · 砾石介质';mount.add(soilPatch)
   const buds=[0x6cffe0,0x69d5b4,0x99daff,0x82ffe7,0xffb668,0xffdd92,0x6fb9ee,0xb1bcff,0xfab598]
   const points=[]
   for(let col=0;col<4;col++)for(let j=0;j<18;j++){
     const x=-1.146+.744*col+r(-.093,.084)
     const z=-5.982+j*.688+(col%2?.23:0)+r(-.123,.19)
     const station=(j+index*7)%18
     const clump=.56+.24*c(station*.92+col*.53)+.19*s(2.03*j+.71*index)
     let h=(.423+col*.346+clump*.682)*r(.79,1.154)
     if(Math.abs(z)>4.63)h*=.80
     const p=v(x,.528,z),hue=tones[(j*4+index+col)%8]
     root(index,x,z,h)
     const kind=clump<.294?3:(station+col)%7===2?2:(station+col)%3===0?1:0
     const bloom=buds[(index*3+Math.floor(j/3)*4+col+2)%buds.length]
     if(col===0&&j%4===2)fan(g,p,.798,8)
     else sprig(g,p,h,hue,bloom,kind)
     if(j%3===0)points.push(x,.45+h*.31,z)
     if((j+col)%2===0)fan(g,v(x+.11,.537,z+.175),r(.367,.816),6)
   }
   for(let j=0;j<72;j++){
     const x=r(-1.42,1.42),z=r(-6.33,6.33),f=r(.031,.089)
     const tint=j%3===2?0x556462:0x887c66
     occlude(index,x,z,f*1.52,f*1.35,.88)
     g.ball(x,.545,z,f,f*.46,f*.89,tint,matte,r(0,tau),false)
     if(j%2===0)fan(g,v(x,.536,z),r(.177,.424),5)
   }
   for(let j=0;j<14;j++){
     const x=j%3===2?r(-.38,.74):r(-1.28,-.66)
     const z=r(-5.82,5.82),p=v(x,.533,z),size=r(.52,.97)
     root(index,x,z,size)
     fern(g,p,size)
   }
   for(let j=0;j<28;j++){
     const x=r(-1.21,1.18),z=r(-6.11,6.11),size=r(.192,.412)
     const p=v(x,.535,z)
     root(index,x,z,size)
     for(let i=0;i<5;i++){
       const a=2.4*i+j
       blade(g,p,a,size*r(.24,.42),size*r(.082,.24),size*.105,size*.135,i%2?0x80a33e:0x5d8f61,0,.26,.35,3)
     }
   }
   g.finish()
   coarse.delete(g)
   const mesh=mount.children.find(o=>o.material===leaf),near=mesh.geometry
   const far=new T.BufferGeometry()
   for(const key in near.attributes)far.setAttribute(key,near.attributes[key])
   far.setIndex(distant);far.boundingSphere=near.boundingSphere.clone()
   specimens.push({mesh,near,far,point:base.clone().setY(1.2)})
   A.motes(mount,points,47,.38)
 }
 function focus(camera){
   if(!camera)return
   const k=Math.tan((camera.fov||58)*Math.PI/360)/(camera.zoom||1)
   for(const {mesh,near,far,point} of specimens){
     const bound=mesh.geometry===near?19:17
     mesh.geometry=camera.position.distanceToSquared(point)*k*k<bound*bound?near:far
   }
 }
 return {bed,sprig,lotus,blade,focus}
}

// A six-bay, circular hall below the tree. Coordinates are local to the
// chamber; the water basin and display plinths have matching collision radii.
function makeArchive(T){
 const scene=new T.Scene(),time={value:0},A=heartPalette(T,time)
 scene.name='源树记忆库'
 const finish=archiveFinishes(A),greenhouse=archiveGlasshouse(A,finish)
 const {v,pi,tau,c,s,polar,group,canvas,batch,mist,motes,matte,shiny,metal,light,current,dark,lapis,green,teal,glow,ivory,amber,gold,fog}=A
 const step=pi/3,random=rng(4450),range=(a,b)=>a+(b-a)*random()
 const ink=0x021626,denim=0x102d4b,copper=0xb67e49,opal=0x3ee4ff,violet=0x9fafff
 const glass=new T.MeshPhongMaterial({vertexColors:true,shininess:85,transparent:true,opacity:.22,depthWrite:false,specular:0xbcf4ff,emissive:0x032336})
 const sheen=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.32,depthWrite:false,blending:T.AdditiveBlending})
 const bg=0x071932
 scene.background=new T.Color(bg);scene.fog=new T.FogExp2(0x08314b,.014)
 scene.add(new T.HemisphereLight(0xb2ecff,0x7589b0,1.61))
 const key=new T.DirectionalLight(0xffdfac,1.26)
 key.position.set(4,11,5);scene.add(key)
 const ray=new T.PointLight(0x18e6ff,168,29,1.68)
 ray.position.set(.5,8,0);scene.add(ray)
 const pool=new T.PointLight(0x67ffca,55,16,1.55)
 pool.position.y=2.6;scene.add(pool)
 const b=batch(scene),horiz=[pi/2,0,0]
 const axis=(a,r,y=0)=>{const p=polar(a,r,y);return group(scene,p.x,y,p.z,a-pi/2)}
 function disc(b,x,y,z,r,t,col,m=matte,n=64){b.drum(x,y,z,r,r,t,col,m,n)}
 function inlay(line,radii,sections,toward){
   const spine=new T.CatmullRomCurve3(line,false,'centripetal')
   const frame=spine.computeFrenetFrames(sections,false)
   const offset=Math.atan2(toward.dot(frame.binormals[0]),toward.dot(frame.normals[0]))
   return (angle,factor=.989)=>{
     const theta=offset+angle,trace=[]
     for(let k=0;k<=sections;k++){
       const p=spine.getPointAt(k/sections)
       const f=k*(radii.length-1)/sections,l=Math.min(radii.length-2,Math.floor(f))
       const scale=(radii[l]+(f-l)*(radii[l+1]-radii[l]))*factor
       p.addScaledVector(frame.normals[k],c(theta)*scale)
       p.addScaledVector(frame.binormals[k],s(theta)*scale)
       trace.push(p)
     }
     return trace
   }
 }
 // A luminous compass inlaid into the floor; the moving reflection in
 // the blue stone follows the visitor and the suspended globe.
 const travertine=finish.stock.surfaces?`
   uniform highp sampler2DArray museumStone;
   vec3 galleryGrain(vec2 uv){
     vec3 terrazzo=texture(museumStone,vec3(uv*.73,3.)).rgb;
     vec3 mottling=texture(museumStone,vec3(uv*.31,2.)).rgb;
     return clamp(.05+terrazzo*1.28+mottling*.61,.59,1.54);
   }
 `:`
   vec3 galleryGrain(vec2 uv){return vec3(.99+.04*sin(dot(uv,vec2(11.2,23.7))));}
 `
 const floor=new T.Mesh(new T.CircleGeometry(38,192),new T.ShaderMaterial({
   uniforms:{time,museumStone:{value:finish.stock.surfaces||null}},
   vertexShader:`
    varying vec3 world;
    void main(){
      world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
   fragmentShader:travertine+`
    uniform float time;
    varying vec3 world;
    float stripe(float u,float w){float d=abs(fract(u+.5)-.5),dv=max(.00001,fwidth(u));return 1.-smoothstep(w,w+dv,d);}
    // Project the nearest pool rail, exhibit and arch footing into the
    // cut stone. A shallow noisy bevel broadens the reflected silhouettes
    // at grazing angles. This stays local to the chamber renderer.
    vec4 casing(vec2 delta,float radius,vec3 ray){
      float a=max(.0001,dot(ray.xz,ray.xz));
      float b=dot(delta,ray.xz);
      float c=dot(delta,delta)-radius*radius;
      float d=b*b-a*c;
      float nearT=(-b-sqrt(max(.0,d)))/a;
      float cover=smoothstep(-.09,.26,d)*smoothstep(-.05,.16,nearT);
      return vec4(nearT*ray.y,cover,nearT,d);
    }
    vec3 railImage(vec2 p,vec3 ray,float yaw,vec3 stone){
      vec2 tremor=clamp(stone.rg-1.,-.33,.33);
      vec3 tilt=normalize(ray+vec3(tremor.x,(tremor.y-tremor.x)*.71,tremor.y)*.075);
      vec4 core=casing(p,7.51,tilt);
      float pool=core.y*(1.-smoothstep(1.19,1.45,core.x));
      vec3 image=vec3(.038,.063,.071)*pool;
      image+=vec3(.78,.45,.14)*(1.-smoothstep(.04,.31,abs(core.x-.437)))*pool;
      image+=vec3(.53,.27,.069)*(1.-smoothstep(.023,.18,abs(core.x-1.118)))*pool;
      image+=vec3(.04,.56,.48)*exp(-5.*abs(core.x-.17))*pool;
      float slice=1.047197551;
      float az=(floor(yaw/slice)+.5)*slice;
      vec2 offset=p-21.4*vec2(cos(az),sin(az));
      vec4 plinth=casing(offset,3.59,tilt);
      float stage=plinth.y*(1.-smoothstep(1.98,2.24,plinth.x))*(1.-smoothstep(5.,16.,plinth.z));
      vec2 X=offset+tilt.xz*plinth.z;
      float wall=cos(32.*atan(X.y,X.x+.00001));
      vec3 prop=vec3(.022,.083,.095)+vec3(.19,.34,.24)*smoothstep(.46,1.,wall);
      prop+=vec3(.67,.42,.13)*(1.-smoothstep(.029,.19,abs(plinth.x-.396)));
      prop+=vec3(.08,.53,.49)*(1.-smoothstep(.13,.39,abs(plinth.x-1.87)));
      image=mix(image,prop,stage);
      float arc=(floor(2.*yaw/slice)+.5)*.5*slice;
      vec4 column=casing(p-32.88*vec2(cos(arc),sin(arc)),1.378,tilt);
      float contact=column.y*(1.-smoothstep(2.1,4.,column.x))*(1.-smoothstep(4.,12.,column.z));
      vec3 columnTint=vec3(.021,.053,.084);
      columnTint+=vec3(.72,.37,.13)*(1.-smoothstep(.03,.18,abs(column.x-1.21)));
      columnTint+=vec3(.13,.47,.37)*(1.-smoothstep(.03,.13,abs(column.x-.302)));
      image=mix(image,columnTint,contact);
      return image;
    }
    void main(){
      vec2 p=world.xz;
      vec3 gaze=normalize(world-cameraPosition);
      vec3 reflected=gaze*vec3(1.,-1.,1.);
      float r=length(p),a=atan(p.y,p.x+.0001);
      float dist=distance(world,cameraPosition);
      vec2 tile=p*.47;tile.x+=.5*floor(tile.y);
      float variation=.5+.5*sin(dot(floor(tile),vec2(17.15,7.61)));
      float edge=max(stripe(tile.x,.0025),stripe(tile.y,.0025));
      vec3 col=mix(vec3(.023,.068,.106),vec3(.029,.112,.146),variation);
      float ring=.8*stripe((r-8.)/4.46,.003);
      float petal=stripe((r+.75*cos(12.*a))/13.,.0013);
      vec3 mineral=galleryGrain(p+variation*vec2(.37,-.86));
       col*=mineral;
       float bevel=max(stripe(tile.x-.004,.003),stripe(tile.y-.004,.003));
       col+=vec3(.017,.024,.025)*bevel;
       col=mix(col,vec3(.005,.03,.055),edge*.83);
      col+=vec3(.10,.21,.23)*(ring+petal)*.67;
      float grain=.5+.5*sin(p.x*12.+3.*cos(p.y*5.7)+cos(a*29.));
      float glitter=.6+.4*sin(p.y*44.+p.x*24.+.31*time);
      vec3 pt=vec3(0.,8.+.3*sin(time*.66),0.)-world;
      float k=max(0.,dot(reflected,normalize(pt)));
      vec3 reflection=vec3(.021,.36,.41)*pow(k,14.)+vec3(.04,.44,.62)*pow(k,78.);
      float fresnel=pow(max(.0,1.-abs(gaze.y)),3.);
      col+=reflection*(.15+.65*fresnel)*(.72+.26*grain+.12*glitter)*(.56+.44*mineral);
      vec3 mirrored=railImage(p,reflected,a,mineral);
      col+=mirrored*(.103+.31*fresnel)*(.52+.48*mineral)*(.98-.62*edge);
      float arc=cos(6.*a);
      float edgeLight=pow(max(0.,arc),46.)*smoothstep(19.,33.,r);
      col+=vec3(.046,.17,.17)*edgeLight+vec3(.024,.13,.15)*exp(-.41*abs(r-7.8));
      col+=vec3(.15,.084,.04)*pow(max(0.,-arc),19.)*exp(-.81*abs(r-21.4));
      float delta=abs(fract(a*3./3.14159265)-.5)*1.04719755;
      vec2 nearCase=vec2(cos(delta)*r-21.4,sin(delta)*r);
      float shadow=1.-smoothstep(3.36,4.95,length(nearCase));
      vec2 nearTree=vec2(cos(.261799-delta)*r-33.,sin(.261799-delta)*r);
      float baseShadow=1.-smoothstep(1.37,2.76,length(nearTree));
       vec2 bedGap=abs(vec2(cos(delta)*r-32.12,sin(delta)*r))-vec2(1.545,6.44);
       float bed=length(max(vec2(.0),bedGap));
       col*=1.-.51*exp(-3.8*bed);
       col+=vec3(.006,.039,.046)*exp(-.65*bed)*(.56+.41*mineral.g);
      col*=1.-.72*shadow-.55*baseShadow;
      col*=.77-.37*smoothstep(5.,55.,dist);
      col+=vec3(.32,.27,.077)*fresnel*pow(max(0.,cos(12.*a-3.14159265)),75.)*.17;
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`}))
 floor.rotation.x=-pi/2;scene.add(floor)
 for(const [r,t,col,mat] of [[7.72,.065,glow,light],[8.05,.062,gold,metal],[8.29,.024,gold,metal],[11.8,.084,gold,metal],[11.96,.028,glow,light],[16.54,.036,copper,metal],[26.44,.086,copper,metal],[26.66,.025,gold,light],[31.34,.041,opal,current]]){
   b.ring(0,.011,0,r,r,t,col,mat,horiz,180)
 }
 for(let i=0;i<144;i++){
   const a=i*tau/144,r=12.5
   b.box(c(a)*r,.026,-s(a)*r,i%12===0?.81:i%3===0?.55:.28,.028,i%3===0?.091:.045,i%12?gold:glow,i%12?metal:light,[0,a,0])
 }
 for(let i=0;i<6;i++){
   const q=axis(i*step,28),p=batch(q)
   for(let sign of [-1,1]){
     p.box(sign*2.95,.02,4.96,.061,.027,21.53,gold,metal)
     p.box(sign*2.77,.019,4.96,.033,.026,21.53,glow,current)
     for(let j=0;j<13;j++)p.gem(sign*2.76,.041,14.4-1.56*j,.126,.036,.174,j%2?glow:amber,light)
   }
   p.finish()
 }
 // An inner water surface reads the small packets as caustics.
 const water=new T.Mesh(new T.CircleGeometry(7.29,96),new T.ShaderMaterial({
  uniforms:{...finish.uniforms,waveField:{value:finish.stock.water||finish.uniforms.brass.value}},
  vertexShader:`
   varying vec3 point;
   void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    point=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:finish.simple+`
   uniform sampler2D waveField;
   varying vec3 point;
   void main(){
    vec2 p=point.xz;
    float r=length(p),a=atan(p.x+.001,p.y);
    vec3 V=normalize(cameraPosition-point);
    vec3 broad=texture2D(waveField,(p+vec2(.033,-.117)*time)/6.21).rgb-.5;
    vec3 small=texture2D(waveField,(p+vec2(-.017,.057)*time+broad.rg*.17)/1.86).rgb-.5;
    float wave=sin(7.21*r+1.19*time+.53*sin(a*9.+.31*time)+broad.g*.77);
    vec2 slope=.069*broad.rg+.041*small.rg+wave*(p/(r+.07))*.014;
    vec3 N=normalize(vec3(slope.x,1.,slope.y));
    vec3 I=reflect(-V,N);
    vec3 L=normalize(vec3(0.,8.21+.25*sin(.66*time),.0)-point);
    float beam=pow(max(.0,dot(I,L)),32.);
    float fres=.12+.74*pow(1.-clamp(dot(N,V),0.,1.),4.);
    float angle=cos(12.*a+.55*r+2.7*broad.b+.23*wave);
    float rootShadow=smoothstep(.38,.98,angle)*smoothstep(3.,6.,r);
    float sparkle=pow(max(.0,wave+.26*small.g),7.);
    vec3 col=mix(vec3(.003,.073,.117),vec3(.0,.29,.318),clamp(.45+broad.b+small.b*.51,.0,1.));
    col+=vec3(.13,.576,.51)*(.14*sparkle+.17*exp(-1.6*abs(r-6.94))+.38*exp(-r*.55));
    col*=1.-.56*rootShadow;
    col+=vec3(.12,.69,.88)*beam*(.73+.27*fres);
    float belowRim=1.-smoothstep(.37,.68,I.y);
    float glint=warmBands(N,V,point)*belowRim;
    col+=fres*(vec3(.31,.227,.091)*glint+lacquer(N,V,point)*.94);
    gl_FragColor=vec4(attenuate(col,length(cameraPosition-point)),1.);
    #include <colorspace_fragment>
   }`}))
 water.rotation.x=-pi/2;water.position.y=.31;scene.add(water)
 disc(b,0,.132,0,7.56,.265,ink,matte,100)
 b.ring(0,.43,0,7.38,7.38,.195,gold,metal,horiz,100)
 b.ring(0,.482,0,7.12,7.12,.046,fog,current,horiz,100)
 for(let i=0;i<48;i++){
   const a=i*tau/48,r=7.41,p=polar(a,r,.8)
   if(i%2===0){
     b.drum(p.x,.68,p.z,.148,.088,.95,gold,metal,8)
     b.gem(p.x,1.23,p.z,.118,.172,.118,amber,light)
   }
 }
 b.ring(0,1.1,0,7.41,7.41,.043,copper,metal,horiz,96)
 for(let i=0;i<12;i++){
   const a=i*tau/12
   const u=.27*s(i*5.9)+.16
   let path=[polar(a,6.72,.22),polar(a+.12,5.88,.59),polar(a+.27,4.45,1.77),polar(a+.51,3.62,2.13),polar(a+.8,2.5,3.1),polar(a+1.37,1.29,3.79)]
   const taper=[.18,.49,.33,.25,.24,.071],lightGuide=inlay(path,taper,38,v(0,1,0))
   b.tube(path,taper,i%3?teal:gold,i%3?shiny:metal,38,14)
   b.tube(lightGuide(.0),.034,i%3?glow:amber,current,43,6,u)
   b.tube(lightGuide(-.38),.015,i%3?gold:copper,metal,43,5)
 }
 disc(b,0,.63,0,2.54,.58,dark,metal,56)
 b.drum(0,1.76,0,2.22,1.18,2,green,shiny,42)
 b.drum(0,2.94,0,1.36,3.31,.72,copper,metal,64)
 disc(b,0,3.37,0,3.33,.23,ink,matte,64)
 b.ring(0,3.58,0,3.05,3.05,.104,gold,metal,horiz,64)
 disc(b,0,3.52,0,2.86,.11,glow,light)
 // Suspended memory prism and counter-rotating celestial coordinate rings.
 const spin=group(scene,0,8.21,0),inner=batch(spin)
 const starMat=new T.ShaderMaterial({
  uniforms:{time},side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:`
   varying vec3 n;varying vec3 eye;varying vec3 p;
   void main(){
    p=position;
    vec4 mv=modelViewMatrix*vec4(position,1.);
    n=normalize(normalMatrix*normal);eye=-mv.xyz;
    gl_Position=projectionMatrix*mv;
   }`,fragmentShader:`
   varying vec3 n;varying vec3 eye;varying vec3 p;
   uniform float time;
   void main(){
    vec3 N=normalize(n),E=normalize(eye);
    float rim=1.-abs(dot(N,E));
    float cut=dot(N,normalize(vec3(.37,.23,.72)));
    float wire=pow(.5+.5*cos(6.*p.y-1.1*time+2.8*sin(p.x+time*.41)+p.z),20.);
    vec3 col=mix(vec3(.002,.073,.24),vec3(.04,.89,1.),.24+.36*cut);
    col+=vec3(.31,1.,.92)*(.82*pow(max(0.,rim),3.)+.28*wire+.24*pow(max(0.,cut),11.));
    gl_FragColor=vec4(col,.79+.2*rim);
    #include <colorspace_fragment>
   }`})
 const crystal=new T.Mesh(new T.IcosahedronGeometry(2.64,1),starMat)
 crystal.scale.y=1.19;spin.add(crystal)
 inner.gem(0,0,0,1.31,2.34,1.31,glow,light)
 inner.gem(0,0,0,1.86,1.89,1.86,opal,sheen,[.74,0,.7])
 for(let i=0;i<12;i++){
   let a=i*tau/12,p=polar(a,2.57,.51*s(a*3))
   inner.gem(p.x,p.y,p.z,.13,.29,.13,i%2?fog:amber,light)
 }
 inner.finish()
 const wheels=[]
 for(let j=0;j<3;j++){
    const g=group(scene,0,8.21,0),wheel=batch(g),r=3.39+j*.41
    const color=[gold,fog,glow][j],pin=j===0?amber:ivory
    wheel.ring(0,0,0,r,r,j===0?.086:.04,color,j===0?metal:current,0,96,tau*.932)
    for(let i=0;i<56;i++){
      const a=tau*i/60
      if(i%5||j===0)wheel.box(c(a)*r,s(a)*r,0,i%5===0?.29:.117,.042,.062,pin,light,[0,0,a])
      else wheel.gem(c(a)*r,s(a)*r,0,.22,.22,.22,pin,light)
    }
    wheel.finish();wheels.push(g)
 }
 mist(scene,0,8.2,0,18,18,opal,.47)
 mist(scene,0,3.42,0,12,4.3,glow,.66)
 const mobile=group(scene)
 const scan=batch(mobile)
 for(let i=0;i<24;i++){
   const a=tau*i/24,r=range(.14,1.7),x=c(a)*r,z=s(a)*r
   scan.bar([x,3.61,z],[x*.71,21,z*.71],.008+.018*random(),i%6===0?amber:opal,sheen)
 }
 scan.finish()
 const veil=new T.Mesh(new T.CylinderGeometry(1.62,2.79,16.94,56,1,true),new T.ShaderMaterial({
   uniforms:{time},blending:T.AdditiveBlending,transparent:true,depthWrite:false,
   vertexShader:`
     varying vec2 u;
     void main(){
       u=uv;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec2 u;uniform float time;
     void main(){
       float a=u.x*6.2831853;
       float f=sin(a*21.+u.y*.65-.19*time)+.56*sin(a*39.-u.y*.52-.37*time)+.35*sin(7.*a+u.y*4.2+time*.48);
       float ripple=pow(.5+.5*sin(u.y*52.+3.*sin(3.*a+u.y*3.3)-2.5*time),14.);
       vec3 col=mix(vec3(.009,.56,.7),vec3(.34,1.,.82),.48+.46*cos(a*5.+time*.37));
       float t=abs(u.y-.45);
       float alpha=.028+.006*f+.017*max(f,0.)+.028*ripple+.12*exp(-u.y*6.)+.18*exp((u.y-1.)*11.);
       gl_FragColor=vec4(col,alpha*(1.-.32*exp(-t*6.)));
     }`
 }))
 veil.position.y=12.06;mobile.add(veil)
 const crystalDust=[]
 for(let i=0;i<296;i++){
   const a=tau*random(),r=range(1.9,5.51),y=range(.42,17.43)
   const p=polar(a,r,y);crystalDust.push(...p.toArray())
 }
 motes(scene,crystalDust,134,.65)
 // Water lilies are faceted bronze-backed storage cells. Each warm core
 // throws a separate ring into the water as the signal crosses the pool.
 const petals=group(scene),buds=batch(petals)
 for(let i=0;i<12;i++){
   const a=(i+.548)*tau/12,r=range(5.85,6.46),p=polar(a,r,.361)
   const w=range(.71,1.13)
   for(let j=0;j<8;j++){
      const f=j*tau/8+i*1.63
      greenhouse.blade(buds,p,f,.64*w,.06+.027*(j%2),.101*w,.192*w,j%2?0x28846f:0x438766,0,.09,.165)
   }
   const heart=p.clone();heart.y+=.051
   greenhouse.lotus(buds,heart,.525*w,i%3===1?0xffcca9:0x73f9d0,0)
   buds.gem(p.x,.603,p.z,.081,.188,.081,amber,light)
   buds.ring(p.x,.34,p.z,.68*w,.68*w,.018,glow,current,horiz,26)
 }
 buds.finish()

 const orders=Array.from({length:6},()=>[])
 archiveStacks(A,scene,finish,orders)
 const retrieve=archiveReaders(A,scene,finish,orders)
 const dome=new T.Mesh(new T.SphereGeometry(35.42,90,36,0,tau,0,pi/2),new T.MeshBasicMaterial({color:0x031326,side:T.BackSide}))
 dome.position.y=21.2;dome.scale.y=.425;scene.add(dome)
 const stars=[],silts=[]
 for(let i=0;i<860;i++){
   let a=range(0,tau),r=34.95*Math.sqrt(random())
   const y=20.91+Math.sqrt(35.35**2-r*r)*.42
   const p=polar(a,r,y);stars.push(p.x,p.y,p.z)
   if(i<430){
      let q=polar(a,r*.92,range(0,17))
      silts.push(q.x,q.y,q.z)
   }
 }
 const sphere=new T.BufferGeometry()
 sphere.setAttribute('position',new T.Float32BufferAttribute(stars,3))
 const zodiac=new T.Points(sphere,new T.PointsMaterial({color:0xc5eeff,size:.11,transparent:true,opacity:.85,fog:false}))
 scene.add(zodiac);motes(scene,silts,148,.68)
 for(let y of [.47,5.04,10.24,15.36,20.58,21.3]){
   b.ring(0,y,0,34.68,34.68,.46,dark,shiny,horiz,192)
   b.ring(0,y+.26,0,34.41,34.41,.112,gold,metal,horiz,192)
   b.ring(0,y-.15,0,34.22,34.22,.045,y>15?glow:amber,current,horiz,192)
 }
 const gates=[],pendants=[],ribs=[],turn=heartDoorKit(A,true)
 for(let i=0;i<6;i++){
   const a=i*step,center=polar(a,34),normal=polar(a,-1)
   const door=axis(a,34),open=turn(door)
   gates.push({index:i,name:sourceGateNames[i],a,center,normal,open})
   const plaque=batch(door)
   const sign=canvas(896,152,(ctx,w,h)=>{
      ctx.fillStyle='#082d39';ctx.fillRect(0,0,w,h)
      ctx.strokeStyle='#edc988';ctx.lineWidth=5;ctx.strokeRect(7,7,w-14,h-14)
      ctx.font='600 67px "Microsoft YaHei",sans-serif';ctx.textAlign='center'
      ctx.fillStyle='#ffe4a4';ctx.fillText('0'+(i+1)+'    '+sourceGateNames[i],251,99)
      ctx.fillStyle='#7bffe6';ctx.font='500 61px "Microsoft YaHei",sans-serif';ctx.fillText('↑  回到地面',666,98)
   })
   floatingCard(door,sign,0,13.59,2.26,6.78,1.15)
   plaque.box(0,13.59,2.136,6.84,1.21,.217,gold,metal)
   for(let d of [-1,1]){
      plaque.bar([d*2.83,13.58,2.14],[d*3.86,10.26,.87],.083,copper,metal)
      plaque.bar([d*3.86,10.26,.87],[d*2.73,7.83,.24],.068,gold,metal)
      plaque.ball(d*2.73,7.83,.24,.161,.16,.17,copper,metal)
      plaque.gem(d*3.87,10.25,.87,.12,.22,.12,glow,light)
   }
   plaque.finish()
 }
 for(let i=0;i<12;i++){
    let a=(i+.5)*tau/12,sign=i%2?1:-1
    const foot=polar(a,32.88),line=[
      polar(a,33,0),polar(a,33.4,3.6),polar(a,30.67,8.2),polar(a-.088*sign,23.967,13.1),
      polar(a-.2*sign,18.84,17.34),polar(a-.46*sign,14.88,20.12),polar(a-.55*sign,10.26,22.19),polar(a-.12*sign,3.8,20.62)
    ]
    disc(b,foot.x,.58,foot.z,1.355,1.14,0x162e42,shiny,40)
    disc(b,foot.x,.12,foot.z,1.4,.23,denim,metal,40)
    disc(b,foot.x,.254,foot.z,1.38,.034,copper,metal,40)
    disc(b,foot.x,1.161,foot.z,1.373,.105,copper,metal,40)
    disc(b,foot.x,1.245,foot.z,1.28,.139,gold,metal,40)
    b.ring(foot.x,.304,foot.z,1.363,1.363,.018,glow,current,horiz,40)
    for(let k=0;k<20;k++){
      const theta=k*tau/20
      b.box(foot.x+1.354*c(theta),.715,foot.z-1.354*s(theta),.049,.783,.069,k%5===0?copper:0x385264,metal,theta)
    }
    // The three inset traces use the same transported frames and taper
    // as the arch. They keep contact at the knee and under the high vault.
    const sections=58,radii=[1.27,1.1,.93,1.12,1.17,.72,.47,.19]
    b.tube(line,radii,teal,shiny,sections,16)
    const trim=inlay(line,radii,sections,line[0].clone().negate().normalize())
    for(let j of [-1,0,1]){
      const color=j===0?gold:j<0?glow:opal
      b.tube(trim(j*.504),j===0?.084:.034,color,j===0?metal:current,72,6,i*.246)
    }
    const crownpoint=polar(a+sign*pi/12,32.66,11.89)
    if(i%2===0)b.gem(crownpoint.x,11.89,crownpoint.z,.44,.76,.44,amber,light)
    const filigree=[polar(a,32.8,5.4),polar(a+.064*sign,32.6,9),polar(a+.169*sign,32.35,11),polar(a+sign*pi/12,32.66,11.89)]
    b.tube(filigree,[.71,.53,.37,.15],copper,metal,36,9)
    // Hang each lamp from the actual rib, below the track of the moving
    // camera. Its lead no longer continues in mid-air past the crown.
    const spine=new T.CatmullRomCurve3(line,false,'centripetal')
    const pendant=spine.getPoint(2.58/(line.length-1)),x=pendant.x,z=pendant.z
    // A swept volume against which a free observer can slide underneath
    // the arch. It follows the exact spline and taper used for the mesh.
    const anchors=[]
    for(let n=0;n<=182;n++){
       const u=n/182,q=spine.getPointAt(u)
       if(q.y<6.2||q.y>15.1)continue
       const key=u*(radii.length-1),m=Math.floor(key)
       const radius=radii[m]+(radii[m+1]-radii[m])*(key-m)+.166
       anchors.push({x:q.x,y:q.y,z:q.z,r:Math.hypot(q.x,q.z),rr:radius*radius})
    }
    ribs.push(anchors)
    pendants.push(pendant)
    b.bar([x,7.25,z],[x,pendant.y,z],.029,gold,metal)
    b.gem(x,6.48,z,.38,1.06,.38,gold,metal)
    b.gem(x,6.48,z,.42,.75,.42,amber,light)
    mist(scene,x,6.47,z,3.8,6.2,amber,.45)
    const bezel=new T.CatmullRomCurve3(filigree,false,'centripetal')
    const bevel=[.71,.53,.37,.15]
    for(let j=0;j<8;j++){
      const u=.329+.078*j,idx=Math.floor(3*u)
      const depth=bevel[idx]+(bevel[idx+1]-bevel[idx])*(3*u-idx)
      const f=bezel.getPointAt(u),r=Math.hypot(f.x,f.z)
      f.x*=1-depth/r;f.z*=1-depth/r
      b.gem(f.x,f.y,f.z,.126,.225,.126,j%3?amber:glow,light)
    }
 }
 for(let i=0;i<24;i++){
   const a=(i+.5)*tau/24
   const track=[polar(a,35,16),polar(a,34,23.8),polar(a,29,29.4),polar(a,16,33),polar(a,1.1,35.25)]
   b.tube(track,.17,denim,shiny,40,7)
   b.tube(track.map(p=>p.clone().add(v(0,-.15,0))),.028,i%3?opal:gold,current,40,5)
 }
 for(let [r,y,t] of [[1.37,35,.12],[4.2,24.63,.22],[6,24,.084],[5.22,21.51,.26],[4.4,20.8,.11],[16.22,21.99,.08],[23.7,18.7,.045]]){
    b.ring(0,y,0,r,r,t,gold,metal,horiz,112)
    b.ring(0,y-.22,0,r,r,.035,glow,current,horiz,112)
 }
 for(let i=0;i<60;i++){
   const a=i*tau/60,p=polar(a,5,20),tip=polar(a,2.3,23.4)
   b.bar(tip,p,.1,i%3?teal:gold,metal,.045,7)
   b.gem(p.x,p.y,p.z,.105,.46,.105,i%3?glow:amber,light)
   if(i%5===0){
     const t=polar(a+.1,3.8,19)
     b.bar(p,t,.034,ivory,current)
     b.gem(t.x,t.y,t.z,.12,.56,.12,fog,light)
   }
 }
 disc(b,0,23,0,2.66,.31,ink,matte)
 b.drum(0,21.74,0,1.63,3.1,2.42,teal,shiny,36)
 disc(b,0,20.58,0,1.66,.15,opal,light)
 mist(scene,0,20.4,0,11,9,glow,.8)
 for(let i=0;i<6;i++)greenhouse.bed(scene,(i+.5)*step,i)
 
 const views=[
   {name:'记忆中庭',eye:polar(0,27.3,2.62),aim:v(0,7.54,0),fov:58},
   {name:'苍星之理',eye:polar(-.27,12.7,4.86),aim:v(0,7.15,0),fov:59}
 ]
 const notes=[
   ['蔚蓝之心','海上环线  ·  4604','汽笛经过夏天的海面，六座树门同时亮起。',opal],
   ['母亲工坊','莫缇  ·  初始记录','她在三颗机械心里，都留了一处做梦的地方。',amber],
   ['深海回声','萨芙凯特  ·  远洋日志','响应站静下来时，她喜欢听远处的鲸歌。',0x62c2ff],
   ['光叶标本','斯布林蒂  ·  中枢记录','整座城的消息，在一片新叶的脉络里相遇。',glow],
   ['星环轨迹','索拉里斯  ·  星历','她把尚未来临的夏夜，收进了那一颗星。',violet],
   ['归途纸鸢','三姐妹  ·  共同记忆','海风收起了线，纸鸢替她们找到了回家的路。',0xff9585]
 ]
 function floatingCard(g,map,x,y,z,w,h,rot=0){
   const m=new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false})
   const mesh=new T.Mesh(new T.PlaneGeometry(w,h),m);mesh.position.set(x,y,z);mesh.rotation.y=rot;g.add(mesh);return mesh
 }
 function story(g,i){
   const [name,record,line,col]=notes[i]
   let map=canvas(1250,360,(ctx,w,h)=>{
     const t='#'+col.toString(16).padStart(6,'0')
     const fade=ctx.createLinearGradient(0,0,w,h)
     fade.addColorStop(0,'#061e34');fade.addColorStop(1,'#102d3c')
     ctx.fillStyle=fade;ctx.fillRect(0,0,w,h)
     ctx.fillStyle=t;ctx.fillRect(0,0,w,6);ctx.fillRect(0,h-6,w,6)
     ctx.fillStyle='#f6d18f';ctx.fillRect(226,48,3,h-96)
     ctx.font='500 34px "Segoe UI",sans-serif';ctx.textAlign='center'
     ctx.fillText('MEMORIA',113,109)
     ctx.font='400 105px Georgia,serif';ctx.fillText('0'+(i+1),113,241)
     ctx.textAlign='left';ctx.fillStyle=t
     ctx.font='500 39px "Microsoft YaHei",sans-serif';ctx.fillText(record,284,83)
     ctx.fillStyle='#fff1ca';ctx.font='600 75px "Microsoft YaHei",sans-serif';ctx.fillText(name,280,185)
     ctx.fillStyle='#dbeff3';ctx.font='400 40px "Microsoft YaHei",sans-serif';ctx.fillText(line,284,285,925)
   })
   floatingCard(g,map,0,1.34,3.487,4.2,1.21)
   floatingCard(g,map,0,1.34,3.347,4.2,1.21,pi)
 }
 function tinyRail(g,o){
   // The miniature is built like a model carriage. The curved enamel shell
   // stops at the window sill, exposing a second row of seats through real
   // glazing. Cast trim, buffer hoses and the pantograph are free standing.
   const cobalt=0x1041ab,blue=0x1255bb,pale=0xfaf8ee,slate=0x192f48
   const silver=0x92a7b0,band=0x87d8fc,warm=0xf7dfb0,seal=0x0c1e2d
   const long=[0,0,pi/2],forward=[0,pi/2,0],width=5.34,depth=1.322
   const pane=new T.ShaderMaterial({
     uniforms:finish.uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
     vertexShader:`
       varying vec3 point,n;varying vec2 st;
       void main(){
         vec4 p=modelMatrix*vec4(position,1.);
         point=p.xyz;n=normalize(mat3(modelMatrix)*normal);
         st=uv;gl_Position=projectionMatrix*viewMatrix*p;
       }`,
     fragmentShader:finish.simple+`
       varying vec3 point,n;varying vec2 st;
       void main(){
         float d=length(cameraPosition-point);
         vec3 V=(cameraPosition-point)/max(.01,d),N=normalize(n);
         float fres=pow(clamp(1.-abs(dot(V,N)),0.,1.),3.);
         vec3 ghost=lacquer(N,V,point);
         vec2 edge=min(st,1.-st);
         float bevel=1.-smoothstep(.006,.028,min(edge.x,edge.y));
         float dust=clamp(satin(point.xy*2.3),.86,1.07);
         vec3 col=vec3(.017,.076,.119)*dust+ghost*1.33+vec3(.12,.24,.27)*fres+vec3(.051,.13,.14)*bevel;
         gl_FragColor=vec4(attenuate(col,d),.44+.27*fres+.12*bevel);
         #include <colorspace_fragment>
       }`
   })
   pane.forceSinglePass=true
   const flat=new T.PlaneGeometry(1,1)
   const round=(w,h,r)=>{
     const a=w*.5,b=h*.5,path=new T.Shape()
     path.moveTo(-a+r,-b);path.lineTo(a-r,-b);path.quadraticCurveTo(a,-b,a,-b+r)
     path.lineTo(a,b-r);path.quadraticCurveTo(a,b,a-r,b)
     path.lineTo(-a+r,b);path.quadraticCurveTo(-a,b,-a,b-r)
     path.lineTo(-a,-b+r);path.quadraticCurveTo(-a,-b,-a+r,-b)
     return path
   }
   function banding(y,h,w,d,r,col,m){
     const geom=new T.ExtrudeGeometry(round(w,d,r),{depth:h,bevelEnabled:false,curveSegments:4})
     geom.rotateX(-pi/2);geom.translate(0,-h/2,0)
     o.place(geom,v(0,y,0),1,1,1,col,m)
   }
   // Rolled roof, weather strip, body crest, running board and chassis.
   banding(-.608,.133,5.21,1.229,.111,slate,metal)
   banding(-.218,.674,width,depth,.11,cobalt,shiny)
   banding(-.499,.029,5.354,1.334,.112,0xafd4db,metal)
   banding(.052,.018,5.352,1.334,.118,band,light)
   banding(.099,.038,5.378,1.351,.11,0xc4bc92,metal)
   banding(.147,.059,width,depth,.11,pale,shiny)
   banding(.193,.035,5.353,1.334,.11,slate,metal)
   banding(.794,.132,width,depth,.11,pale,shiny)
   banding(.862,.063,5.392,1.359,.114,blue,shiny)
   banding(.909,.043,5.428,1.382,.116,silver,metal)
   const roof=new T.Shape()
   roof.moveTo(-.674,.93);roof.quadraticCurveTo(-.661,1.094,0,1.094)
   roof.quadraticCurveTo(.661,1.094,.674,.93);roof.lineTo(-.674,.93)
   const cover=new T.ExtrudeGeometry(roof,{depth:5.236,curveSegments:9,bevelEnabled:true,bevelSegments:2,bevelSize:.014,bevelThickness:.033})
   cover.translate(0,0,-2.618);cover.rotateY(pi/2)
   o.place(cover,v(),1,1,1,0xdce2df,shiny)
   for(const side of [-1,1]){
     const sign=side,sideY=sign<0?pi:0
     o.box(0,1.062,.411*sign,5.068,.028,.032,silver,metal)
     o.box(0,.717,.256*sign,4.31,.024,.073,warm,light)
     o.bar([-2.302,.623,.396*sign],[2.302,.623,.396*sign],.013,copper,metal)
     o.box(0,.234,.566*sign,4.58,.048,.037,0xa9815c,metal)
     for(let index=0;index<5;index++){
       const x=(index-2)*.574
       // A row of little amber reading lights, oak booths and handles.
       o.box(x,.725,sign*.457,.453,.033,.045,0xffc883,light)
       o.box(x-.077,.206,sign*.382,.063,.213,.423,0x653919,metal,[.041,0,.084])
       o.box(x-.067,.319,sign*.382,.071,.028,.42,warm,matte)
       o.box(x+.047,.232,sign*.384,.163,.029,.313,0xb68255,metal)
       o.bar([x+.067,.634,.399*sign],[x+.067,.536,.399*sign],.007,slate,metal)
       o.ring(x+.067,.504,.399*sign,.033,.036,.008,warm,matte,0,10)
     }
     for(let x of [-2.551,-2.011,-1.435,-.861,-.287,.287,.861,1.435,2.011,2.551]){
       o.box(x,.466,.621*sign,.041,.548,.081,pale,shiny)
     }
     function aperture(x,w,door){
       const rim=door?.018:.015
       for(const i of [-1,1]){
         o.box(x+i*(w/2-rim*.5),.466,.664*sign,rim,.525,.021,seal,matte)
         o.box(x,.466+i*.254,.665*sign,w-.023,.017,.024,seal,matte)
       }
       o.place(flat,v(x,.465,.654*sign),w-.023,.503,1,0xffffff,pane,sideY)
       if(!door){
         o.box(x,.615,.668*sign,w-.017,.016,.013,slate,shiny)
         o.box(x,.613,.676*sign,w-.022,.005,.007,silver,metal)
         o.box(x,.224,.666*sign,w-.02,.017,.023,0x687b84,metal)
       }
     }
     for(let k=-2;k<=2;k++)aperture(k*.574,.546,false)
     for(const dir of [-1,1]){
       aperture(dir*2.281,.506,false)
       const x=dir*1.723
       for(let leaf of [-1,1]){
         const xh=x+leaf*.136
         aperture(xh,.236,true)
         o.box(xh,-.207,.669*sign,.265,.658,.022,blue,shiny)
         o.box(xh,.121,.677*sign,.263,.035,.017,pale,matte)
         o.box(xh+leaf*.126,.363,.659*sign,.024,.714,.048,pale,shiny)
         o.box(x+leaf*.044,-.069,.689*sign,.016,.16,.025,0xb1b5a9,metal)
         o.box(x+leaf*.044,-.069,.701*sign,.009,.117,.006,gold,metal)
       }
       o.box(x,.101,.67*sign,.014,1.268,.027,seal,matte)
       o.box(x,-.551,.667*sign,.59,.051,.122,seal,matte)
       o.box(x,-.572,.716*sign,.548,.028,.079,0xb7ae96,metal)
       o.box(x,.787,.67*sign,.523,.042,.025,silver,metal)
       for(let j=-1;j<=1;j++)o.box(x+j*.076,.787,.686*sign,.046,.02,.011,j===1?0xd0714d:0x354a4e,j===1?light:matte)
       o.box(dir*2.56,.466,.586*sign,.089,.54,.142,pale,shiny)
       o.box(dir*2.618,.466,.574*sign,.109,.546,.095,pale,shiny,sign*dir*.722)
     }
     // Cab shield, winding handles, the little brass tail lamp cages.
     o.place(flat,v(2.635*sign,.467,0),1.042,.543,1,0xffffff,pane,pi*.5*sign)
     for(let i of [-1,1]){
       o.box(2.611*sign,.465,.509*i,.11,.548,.045,pale,shiny)
       o.box(2.671*sign,.464,.482*i,.018,.544,.027,seal,matte)
       o.box(2.662*sign,.466+i*.248,0,.039,.025,.976,seal,matte)
       o.bar([2.673*sign,.216,.293*i],[2.68*sign,.467,.18*i],.009,seal,metal)
       o.bar([2.68*sign,.467,.238*i],[2.689*sign,.55,.05*i],.008,seal,metal)
       const z=i*.461
       o.drum(2.704*sign,-.234,z,.123,.123,.083,seal,metal,16,long)
       o.drum(2.751*sign,-.234,z,.101,.101,.029,gold,metal,16,long)
       o.drum(2.773*sign,-.234,z,.078,.078,.028,sign>0?amber:0xff946e,light,16,long)
       o.drum(2.693*sign,-.431,z,.047,.047,.061,0x843a26,shiny,12,long)
       o.tube([[2.57*sign,-.638,.247*i],[2.71*sign,-.869,.219*i],[2.68*sign,-.844,.16*i],[2.62*sign,-.703,.11*i]],.019,seal,matte,9,5)
       for(let j=0;j<2;j++)o.box(2.686*sign,-.265+.07*j,.266*i,.03,.031,.261,j===0?gold:ivory,j===0?metal:matte)
       o.box(2.396*sign,.262,.241*i,.184,.077,.4,slate,matte)
     }
     o.box(2.678*sign,.796,0,.051,.125,.924,slate,matte)
     o.box(2.628*sign,-.61,0,.168,.108,1.23,slate,metal)
     o.box(2.741*sign,-.69,0,.254,.112,.112,0x142c3e,metal)
     o.box(2.862*sign,-.69,0,.056,.149,.167,0x3d464c,metal)
     o.drum(2.716*sign,-.223,0,.238,.238,.076,0xffd18e,metal,32,long)
     o.drum(2.761*sign,-.223,0,.218,.218,.024,0x122651,shiny,32,long)
     o.ring(2.779*sign,-.223,0,.197,.197,.009,gold,light,forward,28)
     o.bar([2.321*sign,-.526,-.417],[2.321*sign,-.526,.417],.023,ink,matte)
     for(let k of [-1,1]){
       const x=k*1.908
       o.box(x,-.739,sign*.526,1.002,.146,.124,0x162233,metal)
       o.box(x,-.738,sign*.612,.781,.061,.059,0x445768,metal)
       for(const dx of [-.283,.283]){
         const X=x+dx
         o.drum(X,-.749,.491*sign,.242,.242,.162,0x192536,metal,22,horiz)
         o.drum(X,-.749,.567*sign,.207,.207,.019,0x071527,metal,22,horiz)
         o.drum(X,-.749,.632*sign,.091,.091,.047,0x546476,metal,16,horiz)
         o.drum(X,-.749,.661*sign,.049,.049,.018,0xac864a,metal,10,horiz)
       }
       for(const dx of [-.094,.094]){
         o.box(x+dx,-.751,.638*sign,.117,.208,.047,slate,metal)
         for(let j=0;j<5;j++)o.box(x+dx,-.837+j*.039,.664*sign,.091,.018,.037,0x6d7775,metal)
       }
     }
     for(let j=-1;j<=1;j++){
       const x=.778*j
       o.box(x,-.728,.368*sign,.683,.217,.33,0x1c3447,metal)
       for(let i=0;i<10;i++)o.box(x-.27+i*.06,-.728,.539*sign,.021,.152,.021,0x0b1823,matte)
       o.box(x,-.832,.45*sign,.721,.012,.234,0x6b8086,metal)
     }
     // Miniature display track with brushed steel rail heads.
     o.box(0,-1.028,.492*sign,5.782,.073,.057,0x78848a,metal)
     o.box(0,-.998,.492*sign,5.789,.019,.087,0x8dbecc,shiny)
     o.box(0,-1.062,.492*sign,5.77,.017,.093,opal,current)
   }
   for(let k=-7;k<=7;k++){
     o.box(k*.377,-1.093,0,.159,.047,1.201,0x3b3025,metal)
     for(let side of [-1,1])o.box(k*.377,-1.055,.558*side,.051,.063,.04,0x7c8b8a,metal)
   }
   for(let x of [-1.86,0,1.86]){
     o.box(x,1.095,0,.824,.068,.686,0x254761,metal)
     o.box(x,1.136,0,.775,.041,.63,0xa9b1b5,shiny)
     o.box(x,1.158,0,.699,.019,.55,slate,matte)
     for(let j=0;j<9;j++)o.box(x-.316+j*.079,1.174,0,.027,.031,.523,silver,metal)
   }
   for(let x of [-.92,.92]){
     for(let j of [-1,1]){
       o.drum(x+.22*j,1.116,.16,.055,.047,.095,warm,matte,10)
       o.drum(x+.22*j,1.116,-.16,.055,.047,.095,warm,matte,10)
       o.box(x,1.173,.161*j,.656,.018,.036,slate,metal)
       for(let k of [-1,1]){
         const z=k*.157
         o.bar([x+.237*j,1.182,z],[x+.328*j,1.294,z],.011,seal,metal)
         o.bar([x+.328*j,1.294,z],[x+.079*j,1.443,z],.011,seal,metal)
       }
       o.bar([x+.328*j,1.294,.173],[x+.328*j,1.294,-.173],.014,copper,metal)
       o.bar([x+.079*j,1.443,.47],[x+.079*j,1.443,-.47],.014,seal,metal)
     }
   }
   const livery=canvas(1024,512,(ctx,w,h)=>{
     const badge=document.getElementById('azureHeart')
     const ready=badge&&badge.complete&&badge.naturalWidth
     if(ready){
       ctx.drawImage(badge,259,9,226,226)
       ctx.drawImage(badge,7,259,246,246)
     }
     ctx.fillStyle='#fff4d6';ctx.font='700 147px "Segoe UI",sans-serif';ctx.textAlign='center'
     ctx.fillText('4604',653,174)
     ctx.fillStyle='#e7d4a1'
     for(let side of [-1,1])for(let i=0;i<4;i++){
       const a=512+side*(355+i*4),b=512+side*(507-i*32),y=91+i*24
       ctx.beginPath();ctx.moveTo(a,y);ctx.lineTo(b,y-54+i*8);ctx.lineTo(b,y-37+i*8);ctx.lineTo(a,y+15);ctx.fill()
     }
     ctx.fillStyle='#81e4ed';ctx.fillRect(272,292,144,107)
     ctx.fillStyle='#102459';ctx.font='700 61px "Microsoft YaHei",sans-serif';ctx.fillText('环线',344,369)
     ctx.fillStyle='#fff1c2';ctx.font='600 83px "Microsoft YaHei",sans-serif';ctx.fillText('蔚蓝之心',708,374)
     ctx.fillStyle='#f8ebce';ctx.font='bold 80px "Segoe UI",sans-serif';ctx.fillText('4604',554,499)
   })
   const decal=new T.MeshBasicMaterial({map:livery,alphaTest:.26,side:T.FrontSide})
   function print(x,y,z,rot,w,h,u,v0,du,dv){
     const card=new T.PlaneGeometry(1,1),uv=card.attributes.uv
     for(let i=0;i<uv.count;i++)uv.setXY(i,(u+du*uv.getX(i))/1024,1-(v0+dv*(1.-uv.getY(i)))/512)
     o.place(card,v(x,y,z),w,h,1,0xffffff,decal,rot)
   }
   for(let side of [-1,1]){
     print(0,-.194,.672*side,side<0?pi:0,1.684,.386,0,0,1024,240)
     print(2.788*side,-.223,0,side*pi/2,.362,.362,0,256,256,256)
     print(2.706*side,.796,0,side*pi/2,.864,.131,264,278,701,137)
     for(let j of [-1,1])print(2.272*j,-.268,.672*side,side<0?pi:0,.231,.093,432,418,244,94)
   }
 }
 const movements=[]
 function invention(g,o){
   // Three independently wound movements. The rims are fixed to a common
   // frame. Their inner bezels take half-second steps on separate axes.
   const scale=canvas(512,512,(ctx,w,h)=>{
     ctx.save();ctx.translate(w*.5,h*.5)
     ctx.fillStyle='#142e36';ctx.fillRect(-w*.5,-h*.5,w,h)
     for(let r of [194,199,245,251]){
       ctx.strokeStyle=r%2?'#edcb80':'#af8554';ctx.lineWidth=r%2?4:1.5
       ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke()
     }
     for(let i=0;i<120;i++){
       ctx.save();ctx.rotate(tau*i/120)
       ctx.lineWidth=i%10?1.8:3;ctx.strokeStyle=i%10?'#bab398':'#f4cf80'
       ctx.beginPath();ctx.moveTo(0,-242);ctx.lineTo(0,-(i%5===0?228:237));ctx.stroke()
       if(!(i%10)){
         ctx.fillStyle='#f7dca7';ctx.font='bold 19px Georgia,serif';ctx.textAlign='center'
         ctx.fillText(String(i/10||12),0,-207)
       }
       ctx.restore()
     }
     ctx.restore()
   })
   const register=new T.MeshBasicMaterial({map:scale}),face=new T.RingGeometry(.761,1.006,56)
   const arc=new T.LatheGeometry([[.997,-.153],[1.024,-.117],[1.024,.126],[1.001,.156],[.762,.156],[.739,.126],[.739,-.117],[.762,-.153],[.997,-.153]].map(p=>new T.Vector2(...p)),48)
   arc.rotateX(pi/2)
   for(let j=0;j<3;j++){
     let a=j*tau/3+pi/2,x=1.35*c(a),y=1.35*s(a),col=[glow,opal,violet][j]
     o.place(arc,v(x,y,0),1,1,1,copper,metal)
     for(let i=0;i<24;i++){
       let b=i*tau/24
       o.box(x+1.055*c(b),y+1.055*s(b),0,.172,.136,.235,gold,metal,[0,0,b])
       o.box(x+1.105*c(b),y+1.105*s(b),0,.074,.144,.154,0x98714a,metal,[0,0,b])
     }
     for(let side of [-1,1]){
       o.place(face,v(x,y,side*.159),1,1,1,0xffffff,register,side>0?0:pi)
       o.ring(x,y,side*.149,1.012,1.012,.025,gold,metal,0,48)
       o.ring(x,y,side*.16,.754,.754,.026,0xffdc95,metal,0,48)
       o.ring(x,y,side*.163,.714,.714,.011,col,current,0,48)
     }
     for(let i=0;i<6;i++){
       let b=(i+.5)*tau/6,C=c(b),S=s(b)
       o.box(x+.635*C,y+.635*S,-.018,.267,.069,.109,copper,metal,[0,0,b])
       o.drum(x+.69*C,y+.69*S,.11,.055,.055,.204,gold,metal,10,horiz)
       o.box(x+.69*C,y+.69*S,.216,.072,.009,.011,denim,matte,[0,0,b+.49])
       o.bar([x+.533*C,y+.533*S,0],[x+.368*C,y+.368*S,.274],.031,gold,metal,.021)
     }
     o.ring(x,y,0,.521,.521,.063,gold,metal)
     o.ring(x,y,.09,.478,.478,.026,col,current)
     o.gem(x,y,0,.369,.434,.341,col,light)
     const glassGem=new T.IcosahedronGeometry(1,0)
     o.place(glassGem,v(x,y,0),.531,.553,.518,col,glass,[.4,0,.25])
     const rotor=group(g,x,y,.241),bracket=batch(rotor)
     for(let sign of [-1,1]){
       bracket.ring(0,0,0,.593,.593,.022,0xe3a956,metal,[0,0,sign>0?.08:pi+.08],22,pi-.16)
       bracket.box(.59*sign,0,0,.132,.031,.046,gold,metal)
     }
     bracket.bar([0,.561,0],[0,.89,0],.043,amber,metal,.006,6)
     bracket.ball(0,-.581,0,.073,.074,.045,col,light,0,false)
     bracket.finish()
     movements.push(rotor)
     mist(g,x,y,.46,2.48,2.48,col,.39)
   }
   o.ring(0,.1,0,2.63,2.66,.042,gold,metal,0,80)
   o.ring(0,.1,0,2.74,2.73,.026,amber,current,[.23,0,0],80)
   for(let k=0;k<3;k++){
     const a=pi/2+k*tau/3
     o.bar([2.434*c(a),2.434*s(a),0],[2.64*c(a),.1+2.64*s(a),0],.062,copper,metal)
     o.ball(2.64*c(a),.1+2.64*s(a),0,.088,.088,.088,gold,metal)
   }
 }
 function whaleSong(g,o){
   // A wet cobalt and ivory casting. Its mottling uses the same maps as
   // the animals outside. Ivory throat pleats are in the mesh itself.
   const skin=new T.ShaderMaterial({
     uniforms:{...finish.uniforms,hide:{value:finish.stock.cetacea||finish.uniforms.brass.value}},
     vertexColors:true,side:T.DoubleSide,
     vertexShader:`
       centroid varying vec3 point,n,tint,rest;
       void main(){
         vec4 w=modelMatrix*vec4(position,1.);
         rest=position;point=w.xyz;n=normalize(mat3(modelMatrix)*normal);tint=color;
         gl_Position=projectionMatrix*viewMatrix*w;
       }`,
     fragmentShader:finish.simple+`
       uniform sampler2D hide;
       centroid varying vec3 point,n,tint,rest;
       void main(){
         float d=max(.04,length(cameraPosition-point));
         vec3 N=normalize(n),V=(cameraPosition-point)/d;
         if(dot(N,V)<0.)N=-N;
         vec3 L=normalize(vec3(.1,8.21,.0)-point);
         vec2 uv=vec2(rest.x+.267*rest.z,rest.y+.57*rest.z);
         vec3 skinA=texture2D(hide,uv*vec2(.39,.57)).rgb;
         vec3 skinB=texture2D(hide,uv*.99).rgb;
         float variation=clamp(.35+skinA.r+.36*skinB.b,.76,1.31);
         float salt=smoothstep(.61,.75,skinA.r);
         vec3 glaze=clamp(tint,0.,1.);
         float ventral=1.-smoothstep(.19,.25,glaze.b-glaze.r);
         vec3 pigment=glaze*variation*(.89+.14*skinA.b);
         pigment+=vec3(.14,.22,.21)*(salt+skinA.g*.72)*(1.-.74*ventral)*scanned;
         float key=max(.0,dot(L,N)),top=max(.0,dot(N,normalize(vec3(-.364,.87,.311))));
         float raking=pow(max(.0,dot(reflect(-V,N),L)),32.);
         float trace=pow(.5+.5*sin(7.4*rest.x-1.8*rest.y-time*2.4),27.);
         vec3 col=pigment*(vec3(.29,.444,.51)+vec3(.74,.59,.45)*top+vec3(.32,.51,.81)*key);
         col+=lacquer(N,V,point)*.76+vec3(.21,.36,.52)*raking;
         col+=vec3(.016,.12,.19)*trace*.55;
         gl_FragColor=vec4(attenuate(col,d),1.);
         #include <colorspace_fragment>
       }`
   })
   const body=[
     [-2.768,.197,.002,.002],[-2.698,.193,.139,.223],[-2.572,.17,.242,.387],[-2.311,.151,.363,.541],
     [-1.866,.156,.502,.663],[-1.465,.16,.596,.712],[-1.071,.147,.621,.681],[-.42,.124,.617,.585],
     [.112,.037,.564,.482],[.783,-.099,.453,.343],[1.39,-.18,.293,.198],[1.94,-.036,.221,.127],
     [2.215,.29,.197,.093],[2.28,.617,.112,.154],[2.315,.771,.012,.045]]
   function curve(nodes,u){
     const last=nodes.length-1,i=Math.min(last-1,Math.floor(u)),f=u-i
     const prev=nodes[Math.max(0,i-1)],a=nodes[i],b=nodes[i+1],next=nodes[Math.min(last,i+2)]
     return a.map((v,k)=>{
       const m=(b[k]-prev[k])*.5,n=(next[k]-a[k])*.5
       return v+(m+((3*(b[k]-v)-2*m-n)+(2*(v-b[k])+m+n)*f)*f)*f
     })
   }
   function torso(u,a){
     const [x,y,h,w]=curve(body,u)
     const ventral=Math.max(0.,-c(a))
     const throat=Math.max(0.,1.-Math.pow((u-4.5)/4.2,2))
     const pleat=throat*ventral*.018*c(28*a)
     const bent=Math.max(0,u-10)*.205
     const r=c(a)*(h+ventral*throat*.089+pleat)
     return v(x-r*s(bent),y+r*c(bent),s(a)*(w+pleat))
   }
   function loft(n,k,read){
     const P=[],C=[],F=[],geom=new T.BufferGeometry(),rgb=new T.Color()
     for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
       const [pt,tone,brightness=1.]=read(i/n,j*tau/k)
       P.push(...pt)
       rgb.set(tone).multiplyScalar(brightness)
       C.push(rgb.r,rgb.g,rgb.b)
       if(i&&j){
         const f=i*(k+1)+j
         F.push(f-k-2,f-k-1,f,f-k-2,f,f-1)
       }
     }
     geom.setAttribute('position',new T.Float32BufferAttribute(P,3))
     geom.setAttribute('color',new T.Float32BufferAttribute(C,3))
     geom.setIndex(F);geom.computeVertexNormals()
     o.place(geom,v(),1,1,1,0xffffff,skin)
   }
   loft(53,72,(f,a)=>{
     const u=f*(body.length-1),pt=torso(u,a)
     const tone=c(a)+.093*s(4.06*pt.x)+.021*s(27*pt.x)
     const pleats=u>1&&u<8?.86+.14*c(28*a):1.
     return [pt,tone<-.46?0xe2efe5:tone<-.35?0x7badb7:tone<-.071?0x326587:0x145791,tone<-.36?pleats:1.]
   })
   for(let sign of [-1,1]){
     const fluke=[[2.246,.582,.012,.131,.088],[2.303,.697,.195,.212,.117],[2.224,.851,.434,.28,.096],
       [2.077,1.014,.747,.273,.088],[1.844,1.133,1.012,.192,.058],[1.511,1.223,1.187,.109,.037],[1.266,1.296,1.27,.009,.004]]
     loft(22,12,(t,a)=>{
       const [x,y,z,w,h]=curve(fluke,t*(fluke.length-1))
       return [v(x+w*s(a),y+h*c(a)-.28*w*s(a),sign*z),c(a)<-.29?0xdbe6cd:0x164780]
     })
     const pec=[[-1.32,-.058,.519,.137,.098],[-1.192,-.162,.74,.235,.127],[-.91,-.38,1.017,.235,.106],[-.53,-.601,1.239,.206,.083],
       [-.085,-.808,1.411,.17,.067],[.263,-.941,1.589,.126,.049],[.447,-1.001,1.777,.033,.022],[.504,-.99,1.822,.004,.003]]
     loft(36,10,(f,a)=>{
       const [x,y,z,w,h]=curve(pec,f*(pec.length-1))
       const scallop=.016*s(67.*f)*Math.sin(pi*f)
       return [v(x+(w+scallop)*s(a),y+h*c(a)-w*.42*s(a),sign*(z-.16*w*s(a))),c(a)<-.11||f>.56||s(a)<-.58?0xe0e9d2:0x205d91]
     })
     const eye=torso(4.73,1.633*sign)
     o.ball(eye.x,eye.y,eye.z,.081,.051,.039,0x997845,metal)
     o.ball(eye.x,eye.y+.003,eye.z+.024*sign,.054,.039,.029,0x020b18,shiny)
     o.ball(eye.x-.019,eye.y+.021,eye.z+.047*sign,.011,.01,.007,ivory,light)
     const jaw=[.1,.3,.8,1.2,1.9,2.6,3.7,4.3].map(u=>torso(u,sign*(1.624+.101*s(u*.784)+.173*u/4.3)))
     o.tube(jaw,.011,ink,matte,29,5)
     for(let j=0;j<11;j++){
       const r=.024+.008*s(j*3.77),p=torso(1.+j*.29,sign*(.84+.28*s(j*2.85)))
       o.ball(p.x,p.y,p.z,r,r*.81,r,0x739a9f,metal,0,false)
     }
     for(let j=0;j<16;j++){
       const p=torso(5.46+j*.315,(.46+.36*c(j*2.86))*sign),r=.014+.009*s(j*.81)
       o.ball(p.x,p.y,p.z,r,r,r,opal,light,j,false)
     }
   }
   // The short falcate dorsal fin sits behind the rounded back.
   const dorsal=[[.438,.397,.219,.071],[.588,.477,.182,.066],[.721,.586,.097,.044],[.879,.673,.038,.022],[.988,.707,.004,.003]]
   loft(13,9,(f,a)=>{
     const [x,y,w,h]=curve(dorsal,f*(dorsal.length-1))
     return [v(x+w*s(a),y,h*c(a)),0x235589]
   })
   for(let j=0;j<5;j++)o.ring(-1.44,1.034+.201*j,0,.19+j*.114,.19+j*.114,.015,opal,current,horiz,42)
   for(let j=0;j<28;j++){
     let a=j*tau/28,r=range(1.74,2.95),y=range(-1.61,2.21),d=range(.018,.073)
     o.ball(c(a)*r,y,s(a)*r,d,d,d,j%3?opal:ivory,sheen)
   }
 }
 function leafPrint(g,o){
   // Stained silica laminated over fine copper conductors. The engraved
   // secondary veins fork with each rib rather than running across it.
   const film=new T.ShaderMaterial({
     uniforms:finish.uniforms,vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,
     vertexShader:`
       centroid varying vec3 point,n,tint;varying vec2 st;
       void main(){
         vec4 w=modelMatrix*vec4(position,1.);
         point=w.xyz;n=normalize(mat3(modelMatrix)*normal);tint=color;st=uv;
         gl_Position=projectionMatrix*viewMatrix*w;
       }`,
     fragmentShader:finish.simple+`
       centroid varying vec3 point,n,tint;varying vec2 st;
       void main(){
         float d=max(.01,length(cameraPosition-point));
         vec3 V=(cameraPosition-point)/d,N=normalize(n);
         if(dot(V,N)<0.)N=-N;
         float u=clamp(st.x,0.,1.),t=st.y;
         float channel=16.*t,lane=floor(channel);
         float edge=abs(fract(channel)-.5)*2.;
         float fillet=smoothstep(.83,.967,edge);
         float crease=1.-smoothstep(.006,.051,min(u,1.-u));
         float amount=clamp(1.32-.77*u,.53,1.);
         float fork=u*9.1-.78*edge+.144*sin(u*8.+lane);
         float wire=1.-smoothstep(.016,.066+.21*fwidth(fork),abs(fract(fork+.5)-.5));
         float flicker=pow(.5+.5*cos(8.3*u+1.3*lane-time*1.7),14.);
         float matteGlint=pow(clamp(1.-abs(dot(N,V)),.0,1.),2.);
         vec3 col=tint*(.64+.17*cos(lane*9.411)+.21*fillet)*amount;
         col+=vec3(.21,.68,.49)*(.29*wire+.194*fillet+.071*crease);
         col+=vec3(.053,.416,.41)*flicker*(.64+.36*wire);
         col+=lacquer(N,V,point)*.64+matteGlint*vec3(.09,.31,.26);
         gl_FragColor=vec4(attenuate(col,d),.64+.09*fillet+.15*matteGlint);
         #include <colorspace_fragment>
       }`
   })
   film.forceSinglePass=true
   const cusp=v(.71,2.65,0),base=v(-.82,-2.19,.14)
   const main=new T.CubicBezierCurve3(base,v(-.16,-1.22,.57),v(.02,1.43,.55),cusp)
   for(let sign of [-1,1]){
     const ctrl1=v(2.28*sign,-1.34,.14),ctrl2=v(2.06*sign,1.54,.13)
     const edge=new T.CubicBezierCurve3(base,ctrl1,ctrl2,cusp)
     const pt=(t,u)=>{
       const ridge=main.getPoint(t-.103*t*(1.-t)*4)
       const p=ridge.lerp(edge.getPoint(t),u)
       p.y-=.149*s(u*pi)*s(t*pi)
       p.z+=s(pi*u)*s(pi*t)*(.126+.028*s(t*16*tau))
       return p
     }
     const P=[],U=[],F=[]
     const n=96,k=12
     for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
       const t=.001+.998*i/n,u=j/k,x=pt(t,u)
       const z=P.length/3
       if(i&&j)F.push(z-k-2,z-k-1,z,z-k-2,z,z-1)
       P.push(...x);U.push(u,t)
     }
     const sheet=new T.BufferGeometry()
     sheet.setAttribute('position',new T.Float32BufferAttribute(P,3))
     sheet.setAttribute('uv',new T.Float32BufferAttribute(U,2))
     sheet.setIndex(F);sheet.computeVertexNormals()
     o.place(sheet,v(),1,1,1,sign>0?0x158b79:0x176e75,film)
     o.tube(edge.getPoints(32),.051,gold,metal,52,8)
     for(let j=0;j<15;j++){
       const f=(j+1)/16,to=pt(f,1),from=pt(f,0)
       const vein=Array.from({length:7},(_,k)=>pt(f,k/6).add(v(0,0,.019)))
       o.tube(vein,[.033,.024,.012],copper,metal,10,5)
       o.tube(vein.map(p=>p.clone().add(v(0,0,.027))),j%3?.008:.015,j%3?opal:glow,current,10,4,1.47*j)
       o.ball(to.x,to.y,to.z+.046,.039,.039,.041,j%3?glow:amber,light)
       o.ball(from.x,from.y,from.z+.061,.052,.052,.034,gold,metal)
       if(j%2===0){
         const start=pt(f,.58),end=pt(f+.023,.777)
         o.bar(start,end,.009,amber,metal)
         o.ball(end.x,end.y,end.z+.013,.034,.034,.029,fog,light)
       }
     }
   }
   o.tube(main.getPoints(16),.071,gold,metal,43,8)
   o.tube(main.getPoints(16).map(p=>p.clone().add(v(0,0,.069))),.026,amber,current,42,6)
   for(const p of [base,cusp])o.ball(p.x,p.y,p.z,.089,.089,.089,gold,metal)
 }
 let mechanism=null
 function planetary(g,o){
   // A physical orrery with a slowly turning moon made of blue porcelain.
   const lunar=new T.ShaderMaterial({
     uniforms:{...finish.uniforms,albedo:{value:finish.stock.moon||finish.uniforms.brass.value}},
     vertexShader:`
       varying vec3 point,n;varying vec2 st;
       void main(){
         vec4 w=modelMatrix*vec4(position,1.);
         point=w.xyz;n=normalize(mat3(modelMatrix)*normal);
         st=uv;gl_Position=projectionMatrix*viewMatrix*w;
       }`,
     fragmentShader:finish.simple+`
       uniform sampler2D albedo;
       varying vec3 point,n;varying vec2 st;
       void main(){
         float d=max(.01,length(cameraPosition-point));
         vec3 V=(cameraPosition-point)/d,N=normalize(n);
         vec2 uv=st+vec2(.012*time,0.);
         float height=texture2D(albedo,uv).g;
         float maria=smoothstep(.54,.876,height);
         vec2 chip=vec2(dFdx(height),dFdy(height));
         vec3 E=normalize(N+vec3(chip,.0)*.417);
         vec3 L=normalize(vec3(-.64,.91,.26));
         float shine=pow(max(.0,dot(reflect(-V,E),L)),96.);
         float rim=pow(max(.0,1.-dot(N,V)),2.33);
         float daylight=smoothstep(-.39,.74,dot(E,L));
         vec2 lines=abs(fract(uv*vec2(24.,12.))-.5);
         float wire=1.-smoothstep(.002,.021,min(lines.x,lines.y));
         vec3 col=mix(vec3(.027,.082,.168),vec3(.32,.61,.74),maria)*(height*.89+.36);
         col*=mix(vec3(.16,.38,.74),vec3(1.18,1.12,1.),daylight);
         col+=vec3(.33,.61,.89)*rim+vec3(.57,.44,.19)*wire*.26;
         col+=lacquer(E,V,point)*.67+vec3(.7,.84,1.)*shine;
         gl_FragColor=vec4(attenuate(col,d),1.);
         #include <colorspace_fragment>
       }`
   })
   const globe=new T.Mesh(new T.SphereGeometry(1.472,56,36),lunar)
   globe.rotation.z=.37;g.add(globe)
   const paths=[],cursor=new T.Object3D(),planet=new T.InstancedMesh(
     new T.SphereGeometry(1,14,10),
     new T.MeshPhongMaterial({shininess:61,specular:0xbeb6ad,emissive:0x736553,emissiveIntensity:.73}),
     7
   )
   planet.boundingSphere=new T.Sphere(v(),2.72)
   planet.name='星盘 · 七枚游标'
   g.add(planet)
   for(let i=0;i<7;i++){
     const r=1.63+.16*i,a=-.41+i*.14,t=1.14+.21*s(i),tilt=[t,a*.45,a]
     o.ring(0,0,0,r,r,i%3?.017:.037,i%3?0x9e805c:gold,metal,tilt,72)
     if(i===3||i===6){
       const l=r+.054
       o.ring(0,0,0,l,l,.009,i===3?violet:amber,current,tilt,84)
       for(let j=0;j<72;j++){
         const f=tau*j/72,k=j%6?.063:.116
         const p=v(r*c(f),r*s(f),0).applyEuler(new T.Euler(...tilt))
         o.bar(p,p.clone().multiplyScalar((r+k)/r),j%6?.007:.012,j%6?gold:amber,j%6?metal:light)
       }
     }
     paths.push({r,frame:new T.Euler(...tilt)})
     planet.setColorAt(i,new T.Color([0xe89546,opal,0xf89674,glow,amber,0xc1b6ff,0xffdb90][i]))
   }
   mechanism=t=>{
     for(let i=0;i<paths.length;i++){
       const {r,frame}=paths[i],a=t*(.26-.027*i)+i*2.21
       cursor.position.set(c(a)*r,s(a)*r,0).applyEuler(frame)
       cursor.scale.setScalar(i%3?.061:.077)
       cursor.updateMatrix();planet.setMatrixAt(i,cursor.matrix)
     }
     planet.instanceMatrix.needsUpdate=true
   }
   mechanism(0)
   mist(g,0,0,0,6.76,6.76,violet,.39)
 }
 function kite(g,o){
   // Four bowed paper panels share a single hand-printed sheet. The local
   // coordinates of the cut paper keep the wave motifs aligned at each rib.
   const a=v(0,2.42,0),b=v(-1.83,.91,0),d=v(1.83,.91,0),q=v(0,-1.35,0),m=v(0,.72,.59)
   const paper=canvas(1024,1024,(ctx,w,h)=>{
     const point=p=>[w*(.5+p.x*.25),h*(.625-p.y*.25)]
     function seam(p,pts){
       const [x,y]=point(p)
       ctx.beginPath();ctx.moveTo(x,y)
       for(let z of pts)ctx.lineTo(...point(z))
       ctx.closePath()
     }
     const nodes=[a,b,q,d]
     const rnd=rng(46234)
     for(let i=0;i<4;i++){
       const p=nodes[i],end=nodes[(i+1)%4],warm=i%2===0
       const x=.5*(p.x+end.x),y=.5*(p.y+end.y)
       ctx.save()
       seam(p,[end,m]);ctx.clip()
       const dye=ctx.createLinearGradient(...point(m),...point(v(x,y)))
       dye.addColorStop(0,warm?'#ad2d26':'#cc974c')
       dye.addColorStop(.31,warm?'#de4730':'#efc584')
       dye.addColorStop(1,warm?'#f27743':'#ffe4ab')
       ctx.fillStyle=dye;ctx.fillRect(0,0,w,h)
       // Repeated wave crests follow a staggered half-drop repeat.
       for(let j=0;j<20;j++){
         for(let k=-1;k<11;k++){
           const px=108*k+(j%2)*54,py=55*j
           for(let l=0;l<5;l++){
             ctx.beginPath();ctx.arc(px,py,15+l*9.48,Math.PI,Math.PI*2)
             ctx.lineWidth=l===4?3.:1.9
             ctx.strokeStyle=warm?'rgba(255,222,141,.42)':'rgba(158,68,32,.32)'
             ctx.stroke()
           }
         }
       }
       for(let k=0;k<95;k++){
          const x=rnd()*w,y=rnd()*h,r=2+7*rnd()
          ctx.strokeStyle=warm?'#ffe8a9':'#b47430';ctx.lineWidth=1.2
          ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x+r,y)
          ctx.moveTo(x,y-r*1.46);ctx.lineTo(x,y+r*1.46);ctx.stroke()
       }
       const center=v().add(p).add(end).add(m).multiplyScalar(1/3)
       for(let [idx,t] of [.039,.071,.118].entries()){
         const inset=n=>n.clone().lerp(center,t)
         seam(inset(p),[inset(end),inset(m)])
         ctx.strokeStyle=idx===1?'#ffe6ac':warm?'#944227':'#89531e'
         ctx.lineWidth=idx===1?7.:2.8
         ctx.setLineDash(idx===2?[8,6]:[])
         ctx.stroke()
       }
       ctx.restore()
     }
     for(let i=0;i<2;i++){
       ctx.strokeStyle=i===0?'#73391e':'#fff2bf';ctx.lineWidth=i?3:11
       ctx.beginPath();ctx.arc(...point(m),118,0,tau);ctx.stroke()
     }
     for(let j=0;j<36;j++){
       const u=j*tau/36,r=128
       const [x,y]=point(m)
       ctx.save();ctx.translate(x,y);ctx.rotate(u)
       ctx.strokeStyle='#ffe6a0';ctx.lineWidth=j%3?3:5
       ctx.beginPath();ctx.moveTo(0,r);ctx.lineTo(0,r+(j%3?15:32));ctx.stroke()
       ctx.restore()
     }
   })
   const silk=new T.ShaderMaterial({
     uniforms:{...finish.uniforms,inkMap:{value:paper}},
     vertexColors:true,side:T.DoubleSide,
     vertexShader:`
       centroid varying vec3 point,n,tint;varying vec2 st;
       uniform float time;
       void main(){
         vec4 p=vec4(position,1.);
         st=uv;
         if(uv.x>1.5){
            float t=clamp(uv.y,0.,1.);
            p.z+=.064*t*t*sin(time*2.1+5.47*uv.y+position.x);
            p.x+=.043*t*t*cos(time*1.57+6.21*uv.y+position.z);
         }
         vec4 w=modelMatrix*p;
         n=normalize(mat3(modelMatrix)*normal);
         point=w.xyz;tint=color;
         gl_Position=projectionMatrix*viewMatrix*w;
       }`,
     fragmentShader:finish.simple+`
       uniform sampler2D inkMap;
       centroid varying vec3 point,n,tint;varying vec2 st;
       void main(){
         float d=max(.1,length(cameraPosition-point));
         vec3 V=(cameraPosition-point)/d;
         float ribbon=step(1.5,st.x);
         vec2 uv=st-vec2(2.*ribbon,0.);
         vec3 normalW=normalize(n);
         if(dot(V,normalW)<0.)normalW=-normalW;
         vec2 weave=texture2D(emboss,uv*mix(vec2(3.),vec2(.54,4.9),ribbon)).rg-.5;
         vec3 N=normalize(normalW+vec3(weave*.39,.0));
         float tension=clamp(.903+.31*weave.y+.16*weave.x,.82,1.13);
         float shimmer=.55+.45*pow(1.-clamp(dot(V,N),0.,1.),3.);
         vec3 col;
         if(ribbon<.5){
           col=texture2D(inkMap,uv).rgb;
         }else{
           float thread=1.-smoothstep(.055,.088,min(uv.x,1.-uv.x));
           col=mix(tint,vec3(.84,.48,.21),thread);
         }
         vec3 L=normalize(vec3(.0,8.25,.0)-point);
         float filigree=pow(max(.0,dot(normalize(L+V),N)),15.);
         vec3 dye=col*(vec3(.67,.54,.44)+vec3(.43,.62,.79)*max(dot(L,N),0.));
         dye+=col*vec3(.57,.13,.03)*max(-dot(L,N),0.);
         dye*=tension;
         dye+=vec3(.012,.016,.02)*shimmer+vec3(.099,.078,.023)*filigree;
         gl_FragColor=vec4(attenuate(dye,d),1.);
         #include <colorspace_fragment>
       }`
   })
   function patch(p,uv,faces,dye){
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(p,3))
     g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
     g.setIndex(faces);g.computeVertexNormals()
     o.place(g,v(),1,1,1,dye,silk)
   }
   for(let [i,p] of [a,b,q,d].entries()){
     const e=[b,q,d,a][i],P=[],U=[],F=[],n=10
     for(let j=0;j<=n;j++){
       const t=j/n
       for(let z=0;z<=j;z++){
          const f=z/n,w=t-f
          const pos=v().addScaledVector(m,1.-t).addScaledVector(p,w).addScaledVector(e,f)
          const sag=27.*f*w*(1.-t)
          pos.z+=sag*(.111+.026*s(13.2*f+1.43*w))
          P.push(...pos);U.push(.5+pos.x*.25,.375+pos.y*.25)
          const k=(P.length/3)-1
          if(z>0){
            F.push(k-j-1,k-1,k)
            if(z<j)F.push(k-j-1,k,k-j)
          }
       }
     }
     patch(P,U,F,0xffffff)
     o.bar(p,m,.033,0xbd713f,metal)
     o.bar(p,e,.022,0xdca564,metal)
     o.bar(p.clone().add(v(0,0,-.024)),e.clone().add(v(0,0,-.024)),.008,amber,light)
     o.ball(p.x,p.y,p.z,.059,.059,.059,gold,metal)
     for(let j=0;j<3;j++){
        const thread=p.clone().lerp(m,.035+j*.013)
        o.ball(thread.x,thread.y,thread.z,.041,.041,.041,ivory,matte,j,true)
     }
   }
   function ribbon(path,w,col,phase){
     const ribbon=new T.CatmullRomCurve3(path.map(p=>v(...p)),false,'centripetal')
     const P=[],U=[],F=[],n=34
     for(let i=0;i<=n;i++){
       const t=i/n,pt=ribbon.getPoint(t),dir=ribbon.getTangent(t)
       const twist=1.42*s(7.31*t+phase)+.57*c(11.7*t)
       const cross=v(-dir.y,dir.x,0).normalize().applyAxisAngle(dir,twist)
       const normal=v().crossVectors(dir,cross),width=w*(.74+.26*s(t*4.27))
       for(let j=0;j<=2;j++){
         const side=j-1
         const pos=pt.clone().addScaledVector(cross,side*width).addScaledVector(normal,j===1?width*.16:0)
         if(i===n&&j===1)pos.addScaledVector(dir,-width*1.6)
         const k=P.length/3
         if(i&&j)F.push(k-4,k-3,k,k-4,k,k-1)
         P.push(...pos);U.push(2+j*.5,t)
       }
     }
     patch(P,U,F,col)
   }
   for(let i of [-1,1]){
      const arc=[[1.83*i,.91,0],[2.13*i,.04,-.12],[1.97*i,-.82,.24],[2.39*i,-1.56,-.04],[1.77*i,-2.14,.06]]
      ribbon(arc,.128,i<0?0xffe3ae:0xf16345,1.51*i)
      ribbon([[1.83*i,.91,0],[2.27*i,.11,.04],[2.08*i,-.54,-.24],[2.51*i,-1.27,-.12]],.043,i<0?0xf83a32:ivory,1.57*i)
   }
   ribbon([[0,-1.35,0],[-.57,-1.86,.34],[-.13,-2.16,.3],[1.09,-2.42,-.09]],.112,0xee6141,.6)
   o.drum(0,.72,.628,.328,.328,.081,0x553224,metal,32,horiz)
   o.ring(0,.72,.676,.315,.315,.031,gold,metal)
   o.ring(0,.72,.681,.263,.263,.015,ivory,current)
   for(let j=0;j<3;j++){
     const t=j*tau/3+pi/2
     const x=c(t)*.137,y=.72+s(t)*.137
     o.drum(x,y,.682,.096,.096,.033,copper,metal,12,horiz)
     o.ball(x,y,.714,.077,.077,.039,[glow,opal,amber][j],light)
   }
 }

 const exhibits=[]
 for(let i=0;i<6;i++){
    const a=(i+.5)*step,center=polar(a,21.4)
    const [name,,,col]=notes[i]
    const plinth=axis(a,21.4),base=batch(plinth),sculpt=group(plinth,0,4.71,0),obj=batch(sculpt)
    views.push({name,eye:polar(a,11.34,2.46),aim:polar(a,21.4,3.33),fov:56})
    disc(base,0,.16,0,3.61,.32,ink,matte)
    disc(base,0,.37,0,3.5,.12,gold,metal)
    base.drum(0,.88,0,3.14,2.5,.94,denim,metal,64)
    base.drum(0,1.46,0,2.51,2.86,.42,teal,shiny,64)
    disc(base,0,1.71,0,2.87,.16,ink,matte)
    disc(base,0,1.81,0,2.41,.08,col,sheen)
    for(let [r,y,d,m] of [[3.45,.19,.04,current],[3.13,.49,.056,light],[2.86,1.78,.066,metal],[2.48,1.88,.035,current],[1.82,1.93,.061,current],[1.29,1.95,.044,metal]]){
      base.ring(0,y,0,r,r,d,m===metal?gold:col,m,horiz,70)
    }
    for(let j=0;j<32;j++){
      let f=tau*j/32
      base.bar([c(f)*3.15,.5,s(f)*3.15],[c(f)*2.56,1.31,s(f)*2.56],.045,j%2?gold:col,j%2?metal:light)
    }
    for(let j=0;j<70;j++){
      let f=range(0,tau),k=range(.21,1.92),x=c(f)*k,z=s(f)*k
      base.bar([x,1.89,z],[x*.96,range(2.01,3.36),z*.96],range(.009,.036),col,sheen)
    }
    for(let j=0;j<24;j++){
      const f=range(.89,tau-.89)+pi/2
      const p=polar(-f,3.325,.43)
      greenhouse.sprig(base,p,range(.29,.63),j%2?green:teal,col,j%4===0?1:j%3===0?2:3,true)
    }
    base.box(0,1.34,3.42,4.31,1.32,.111,gold,metal)
    base.box(0,1.34,3.412,4.36,1.37,.087,ink,shiny)
    for(let d of [-1,1]){
      base.box(d*1.8,.375,3.405,.081,.75,.094,gold,metal)
      disc(base,d*1.8,.064,3.405,.164,.13,denim,matte,12)
      disc(base,d*1.8,.157,3.405,.099,.069,gold,metal,12)
    }
    for(let x of [-2.123,2.123])for(let y of [.721,1.959]){
      base.drum(x,y,3.49,.022,.022,.036,copper,metal,10,horiz)
      base.box(x,y,3.51,.028,.005,.008,ink,matte,[0,0,.51])
    }
    story(plinth,i)
    mist(plinth,0,2,0,8,3.44,col,.5)
    const p=[]
    for(let j=0;j<48;j++)p.push(range(-2.32,2.32),range(1.67,4.36),range(-2.34,2.34))
    motes(plinth,p,76,.74)
    ;[tinyRail,invention,whaleSong,leafPrint,planetary,kite][i](sculpt,obj)
    base.finish();obj.finish()
    exhibits.push({center,sculpt})
 }
 b.finish()
 function clamp(pos){
   pos.y=Math.min(13.5,Math.max(1.58,pos.y))
   let r=Math.hypot(pos.x,pos.z)
   if(r<.01){r=8.1;pos.x=8.1}
   const a=Math.atan2(-pos.z,pos.x)
   const sat=x=>Math.max(0,Math.min(1,x))
   const door=sat((.282-Math.abs(Math.sin(3*a)))/.084)*sat((7.43-pos.y)/1.5)
   const rim=29.73-2.62*sat((pos.y-7.2)/2.46)
   const limit=rim+(33.9-rim)*door
   const ratio=Math.min(limit,Math.max(8.06,r))/r
   pos.x*=ratio;pos.z*=ratio
   for(let {center} of exhibits){
     if(pos.y>8.03)break
     const dx=pos.x-center.x,dz=pos.z-center.z,dist=Math.hypot(dx,dz)
     if(dist<4.53){
       if(dist<.001){pos.x=center.x*.81;pos.z=center.z*.81}
       else{pos.x=center.x+4.53*dx/dist;pos.z=center.z+4.53*dz/dist}
     }
   }
   if(pos.y>4.94&&r>25.4){
     for(let lamp of pendants){
       const dx=pos.x-lamp.x,dz=pos.z-lamp.z,dist=Math.hypot(dx,dz)
       if(pos.y>lamp.y+.1)continue
        const width=.157+.803*sat(1.674-Math.abs(pos.y-6.48))
       if(dist<width){
         if(dist<.001){pos.x=lamp.x*.962;pos.z=lamp.z*.962}
         else{pos.x=lamp.x+dx*width/dist;pos.z=lamp.z+dz*width/dist}
       }
     }
   }
    if(pos.y>7.66&&r>19){
      const radial=Math.hypot(pos.x,pos.z)
      for(const chain of ribs){
        let low=10,high=-10
        for(const p of chain){
          const d=p.y-pos.y,k=p.r-radial,left=p.rr-d*d-k*k
          if(left<=0)continue
          const dot=pos.x*p.x+pos.z*p.z
          if(dot<.98*radial*p.r)continue
          const angle=Math.atan2(p.x*pos.z-p.z*pos.x,dot)
          const half=2*Math.asin(.5*Math.sqrt(left/(radial*p.r)))
          low=Math.min(low,angle-half);high=Math.max(high,angle+half)
        }
        if(low<0&&high>0){
          const d=high>-low?low-.0001:high+.0001,x=pos.x
          pos.x=x*c(d)+pos.z*s(d);pos.z=pos.z*c(d)-x*s(d)
          break
        }
      }
    }
   return pos
 }
 function update(t,cam){
   time.value=t
   greenhouse.focus(cam);mechanism(t);retrieve(t)
   zodiac.rotation.y=t*.009
   mobile.rotation.y=.32*t
   spin.rotation.y=.17*t
   spin.position.y=8.21+.25*s(.66*t)
   ray.intensity=162+32*c(t*1.43)
   pool.intensity=55+9*s(t*1.29)
   for(let j=0;j<3;j++){
      const clock=2*t+.25*j,phase=Math.min((clock-Math.floor(clock))*6.,1.)
      movements[j].rotation.z=1.63*j-(.5+.25*j)*tau/60*(Math.floor(clock)+phase*phase*(3.-2.*phase))
      const wheel=wheels[j]
      wheel.rotation.set(.49+.86*j,.3*c(.19*t+j)+.53*j,t*.14*(j%2?1:-1)+1.3*j)
      wheel.position.y=spin.position.y
   }
   for(let i=0;i<6;i++){
     let gate=gates[i]
     const d=cam?cam.position.distanceTo(gate.center):50
     const f=Math.max(0,Math.min(1,(8.4-d)/5.26))
     gate.opening=gate.forced?1:f*f*(3-2*f)
     gate.open(gate.opening,.83)
     const obj=exhibits[i].sculpt
     obj.position.y=4.71+.132*s(1.42*t+i)
     obj.rotation.y=.37*s(.37*t+i*.48)
     obj.rotation.x=.049*c(.7*t+i)
     obj.rotation.z=i===5?-.29+.13*s(.62*t):.048*s(.6*t)
   }
 }
 return {scene,gates,views,clamp,update,observe:retrieve.observe}
}
