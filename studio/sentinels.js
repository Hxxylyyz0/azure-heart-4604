// The tide guardians are imaginary, city-sized kinetic sculptures above the
// open sea. A light core, orbiting jewels and an astronomical dial form each
// family crest. Their movements are purely decorative, shared with the clock.
function makeSentinels(T,scene,kit){
 const {frame,polar,batch,sign,palette:P,group,vec}=kit
 const {snow,pearl,steel,blue,navy,ink,glass,warm,ice,black}=P
 const PI=Math.PI,tau=2*PI,c=Math.cos,s=Math.sin,sides=[-1,1]
 const trim=[0x0b83a4,0x634fb0,0x25437f,0xa32a43,0x006859,0x654395,0x087488,0x314782]
 const jewel=[0x52fff7,0xe6b3ff,0x68ccff,0xffb451,0x72ffbb,0xff91d7,0x8efcf1,0xffe59e]
 const sites=[],names=['鲸歌光炮','双鹭天琴','星海天仪','日轮金莲','螺旋双弦','海月梦灯','孔雀风轮','银湾月城']
 const lens=document.createElement('canvas');lens.width=lens.height=128
 const ctx=lens.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#ffffffff');grad.addColorStop(.14,'#ffffffbc');grad.addColorStop(.36,'#ffffff47');grad.addColorStop(.67,'#ffffff13');grad.addColorStop(1,'#ffffff00')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 const soft=new T.CanvasTexture(lens)
 const alloy=0x889db5,dark=0x102646,brass=0xefbc69
 function glow(g,x,y,z,tint,r){
   const light=new T.Sprite(new T.SpriteMaterial({map:soft,color:tint,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.46,fog:true}))
   light.position.set(x,y,z);light.scale.set(r,r,1);g.add(light)
   return light
 }
 // A swept, elliptic section with a transported frame; unlike a chain of
 // tapered boxes this keeps a continuous normal over a curved ceramic shell.
 const X=vec(1,0,0),Y=vec(0,1,0),Z=vec(0,0,1),origin=[0,0,0],unit=[1,1,1]
 const white=0xfffcf1,gilt=0xffce7e,grey=0x4e6989,half=PI/2
 function shape(B,rows,ref,tint,effect=0,cuts=21,segments=10,edging=null){
   const path=new T.CatmullRomCurve3(rows.map(p=>vec(p[0],p[1],p[2])),false,'catmullrom',.42)
   const widths=new T.CatmullRomCurve3(rows.map(p=>vec(p[3],p[4]??p[3],p[5]??0)),false,'catmullrom',.38)
   const vs=[],ix=[],rail=[],shell=new T.BufferGeometry()
   let last=ref.clone()
   for(let n=0;n<=cuts;n++){
     const u=n/cuts,p=path.getPoint(u),d=path.getTangent(u),w=widths.getPoint(u)
     const basis=last.clone().addScaledVector(d,-last.dot(d))
     if(basis.lengthSq()<1e-7)basis.crossVectors(d,Math.abs(d.y)>.9?X:Y)
     last=basis.normalize()
     const a=last.clone().applyAxisAngle(d,w.z),b=vec().crossVectors(d,a)
     const ra=Math.max(.052,w.x),rb=Math.max(.052,w.y)
     for(let j=0;j<segments;j++){
       const h=j*tau/segments
       const v=p.clone().addScaledVector(a,ra*c(h)).addScaledVector(b,rb*s(h))
       vs.push(v.x,v.y,v.z)
       if(n){
         const l=(n-1)*segments+j,k=(n-1)*segments+(j+1)%segments
         ix.push(l,k,k+segments,l,k+segments,l+segments)
       }
     }
     if(edging){
       const u0=edging[2]??0,r=edging[1]*(.19+.81*Math.pow(Math.sin(u*PI),.42))
       const v=p.clone().addScaledVector(a,ra*c(u0)).addScaledVector(b,rb*s(u0))
       rail.push([v.x,v.y,v.z,r])
     }
   }
   for(let j=1;j<segments-1;j++){
     let tail=cuts*segments
     ix.push(0,j+1,j,tail,tail+j,tail+j+1)
   }
   shell.setAttribute('position',new T.Float32BufferAttribute(vs,3));shell.setIndex(ix)
   shell.computeVertexNormals()
   B.geo(shell,origin,unit,tint,effect)
   if(edging)shape(B,rail,ref,edging[0],edging[3]??.51,Math.max(7,cuts-1),5)
   // Attach metallic outlines to the same triangular skin. This follows the
   // feather down to the narrow end and makes stepped edges impossible.
   const vv=shell.attributes.position,nn=shell.attributes.normal
   function at(u,v,offset=0){
     const a=Math.min(cuts-.0001,Math.max(0,cuts*u)),w=((v/tau)%1+1)%1*segments
     const n=Math.floor(a),k=Math.floor(w)%segments,du=a-n,dv=w-Math.floor(w)
     const x=n*segments+k,y=n*segments+(k+1)%segments
     const arr=du>=dv?[[x,1-du],[x+segments,du-dv],[y+segments,dv]]:[[x,1-dv],[y,dv-du],[y+segments,du]]
     const P=vec(),N=vec(),tmp=vec()
     for(const [idx,val] of arr){
       P.addScaledVector(tmp.fromBufferAttribute(vv,idx),val)
       N.addScaledVector(tmp.fromBufferAttribute(nn,idx),val)
     }
     return P.addScaledVector(N.normalize(),offset).toArray()
   }
   return at
 }
 function stripe(B,skin,where,r,color,e=.62,cuts=20){
   const line=[]
   for(let j=0;j<=cuts;j++){
     const [u,h]=where(j/cuts)
     line.push([...skin(u,h,.06+.24*r),r*(.22+.78*Math.pow(Math.max(0,s(PI*j/cuts)),.45))])
   }
   thread(B,line,r,color,e,cuts)
 }
 function mark(B,skin,center,ang,du,dv,r,e,col,n=20,m=4){
   const A=[],Q=[]
   for(let k=0;k<=m;k++)for(let j=0;j<n;j++){
     const a=tau*j/n,off=k/m
     A.push(...skin(center+off*c(a)*du,ang+off*s(a)*dv,r))
     if(k){
       const u=(k-1)*n+j,v=(k-1)*n+(j+1)%n
       if(k>1)Q.push(u,v,v+n)
       Q.push(u,v+n,u+n)
     }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(A,3));geo.setIndex(Q)
   geo.computeVertexNormals()
   B.geo(geo,origin,unit,col,e)
 }
 function thread(B,points,r,col,e=.84,steps=20){
   shape(B,points.map(v=>[v[0],v[1],v[2],v[3]??r]),Y,col,e,steps,5)
 }
 function ring(B,o,r,w,color,e=0,axis='x',n=52,m=6){
   B.arc(...o,r,w,color,e,axis==='x'?half:axis==='y'?[half,0,0]:axis==='z'?0:axis,tau,n,m)
 }
 const disk=(q,r,x=0)=>[x,r*s(q),r*c(q)]
 const hor=(q,r,y=0)=>[r*c(q),y,-r*s(q)]
 function bead(B,p,r,color,e=.75,n=9){B.ellipse(...p,r,r,r,color,e,0,n)}
 const twist=(p,a)=>[p[0],p[1]*c(a)-p[2]*s(a),p[1]*s(a)+p[2]*c(a),...p.slice(3)]
 function style(g,name,fn,range){
   const b=batch(g,name,{range,cast:false,family:'shell'})
   fn(b)
   return b.finish()
 }
 // Draw one thin astrolabe with its own irregular script and star calendar.
 // These are animated marks on top of real, modeled hoops, not billboards.
 const annuli=[]
 function annulus(id){
   id%=3
   if(annuli[id])return annuli[id]
   const sheet=document.createElement('canvas');sheet.width=sheet.height=768
   const q=sheet.getContext('2d');q.translate(384,384)
   q.strokeStyle=q.fillStyle='#fff';q.lineCap='round';q.lineJoin='round'
   const arc=(r,w,from=0,to=tau)=>{q.beginPath();q.arc(0,0,r,from,to);q.lineWidth=w;q.stroke()}
   const line=(a,b,x,y,w)=>{q.beginPath();q.moveTo(a,b);q.lineTo(x,y);q.lineWidth=w;q.stroke()}
   const dot=(x,y,r)=>{q.beginPath();q.arc(x,y,r,0,tau);q.fill()}
   const n=[8,6,10][id]
   arc(375,1.7);arc(368,3);arc(318,2);arc(253,2.1)
   for(let i=0;i<n;i++){
     const a=tau/n
     q.save();q.rotate(a*i)
     arc(359,4,.028,a*.61);arc(359,2,a*.67,a-.04);arc(262,1.5,.022,a-.022)
     for(let j=0;j<24;j++){
       q.save();q.rotate(j*a/24)
       line(321,0,j%6===0?350:j%3===0?342:333,0,j%6===0?4.5:1.8);q.restore()
     }
     q.save();q.translate(288,0);arc(21,2);arc(16,1);dot(0,0,6)
     line(-15,0,16,0,2);line(0,-15,0,16,2);q.restore()
     for(let k=2;k<11;k++){
       q.save();q.rotate(a*k/12)
       let n0=(i*61+k*37+id*3)%7
       line(278,-4,298,-4,3)
       if(n0%2)line(290,-5,302,5,2.6)
       if(n0%3)line(282,-4,282,6,3)
       if(n0>2)line(280,5,296,5,2.3)
       if(n0<4)dot(299,6,2.4)
       q.restore()
     }
     q.save();q.translate(239,0);arc(8,2);q.restore()
     line(226,0,201,0,3);dot(193,0,2.9)
     if(id!==0)line(242,0,242*c(a*(id+1)),242*s(a*(id+1)),1.56)
     q.restore()
   }
   const tex=new T.CanvasTexture(sheet);tex.anisotropy=4
   return annuli[id]=tex
 }
 const dialGeo=new T.PlaneGeometry(2,2)
 function glyph(parent,id,p,r,tone,axis='x',opacity=.75){
   const g=group(parent,'光纹与潮汐历',...p)
   if(axis==='x')g.rotation.y=half
   if(axis==='y')g.rotation.x=-half
   const mat=new T.MeshBasicMaterial({map:annulus(id),color:tone,transparent:true,opacity,depthWrite:false,side:T.DoubleSide})
   mat.forceSinglePass=true
   const mesh=new T.Mesh(dialGeo,mat);mesh.scale.setScalar(r);g.add(mesh)
   return mesh
 }
 const now={value:0},night={value:0}
 const gemGeo=new T.SphereGeometry(1,30,20)
 function crystal(parent,pos,r,color,tint,octave=1){
   const mat=new T.ShaderMaterial({
    uniforms:{time:now,night,edge:{value:new T.Color(color)},bodyTint:{value:new T.Color(tint)},octave:{value:octave}},
    vertexShader:`
     varying vec3 n,p,v;
     void main(){
       n=normalMatrix*normal;p=position;
       vec4 w=modelViewMatrix*vec4(position,1.);
       v=-w.xyz;gl_Position=projectionMatrix*w;
     }
    `,fragmentShader:`
     uniform vec3 edge, bodyTint;uniform float time,night,octave;
     varying vec3 n,p,v;
     void main(){
       vec3 N=normalize(n);
       float rim=1.-clamp(dot(N,normalize(v)),0.,1.);
       float f=sin(2.2*p.y+time*.32)+.35*sin(9.2*p.x-4.5*p.z-time*.31);
       float level=sin(18.*p.y+3.2*f+time*octave*.6);
       float foam=pow(max(0.,.5+.5*level),9.);
       float purl=pow(max(0.,.5+.5*sin(9.*p.z+f*3.+time*.55)),3.);
       vec3 col=mix(bodyTint*.21,edge,(.26*purl+.16*foam+.5*pow(rim,1.8)+.12)*(1.+.55*night));
       float spot=pow(max(0.,dot(N,normalize(vec3(-.36,.72,.47)))),44.);
       col+=vec3(.49,.84,.95)*pow(rim,3.)+spot*vec3(.89,.96,1.);
       gl_FragColor=vec4(col,1.);
       #include <colorspace_fragment>
     }
    `
   })
   const obj=new T.Mesh(gemGeo,mat);obj.position.set(...pos)
   if(Array.isArray(r))obj.scale.set(...r);else obj.scale.setScalar(r)
   parent.add(obj)
   return obj
 }
 const hi=[79,96,99,94,89,100,100,88]
 const bearing=[.674,.253,.46,.46,.716,.51,.26,.29]
 const rate=[.117,-.047,.083,-.062,-.124,.067,.039,-.025]
 const details=['鲸歌响起时，整座鲸身在海风中转动。','两只白鹭把海风织进琴弦。','行星绕着一片藏在玻璃里的海。','金色花瓣随日轮一开一合。','双螺旋的光弦在浪尖缓缓回转。','夜幕降临，海月垂下长长的灯穗。','孔雀的尾羽牵动一座风轮。','弯月托着一座沉睡的小城。']
 // All foundations have the same eight rounded slipways. Each carries a
 // different waterside miniature, tied to the large silhouette overhead.
 // The ornament sits in local space and shares the existing detail batch.
 function waterGarden(i,B){
   const col=trim[i],lit=jewel[i]
   const tube=(p,r,s,y,hue,e,n=9)=>B.cylinder(...p,r,s,y,hue,e,n)
   const chain=(a,b,r,c,e=0,n=6)=>B.rod(a,b,r,c,e,r,n)
   for(let j=0;j<8;j++){
     const q=j*PI/4,odd=j%2,dir=vec(s(q),0,c(q))
     const p=(r,h,d=0)=>[c(q)*r+s(q)*d,h,-s(q)*r+c(q)*d]
     const across=(rows,color,width=10,e=.09,edge=gilt,sz=.27)=>
       shape(B,rows.map(([r,h,z,w,d,tw])=>[...p(r,h,z),w,d,tw||0]),dir,color,e,width,8,edge?[edge,sz,0,.37]:null)
     const drop=(xyz,h,r,a=lit)=>{
       const [x,y,z]=xyz
       chain([x,y+h,z],[x,y+.6,z],.095,gilt,.7)
       B.ellipse(x,y,z,r,r*1.48,r,a,.83,0,9)
     }
     if(i===0){
       // Split tips of a little wave. The gold vein follows the convex edge.
       const v=across([[44,10.12,0,2,1.9],[47,10.98,0,4.2,2.2],[51.4,12.94,.45,5,2.04],
        [55.2,17.64,3.21,4.95,1.62],[54.24,22.47,6.72,2.54,1.1],[50.35,25,9.68,.1,.14]],white,15)
       stripe(B,v,t=>[.07+.885*t,half],.88,col,.2,13)
       stripe(B,v,t=>[.11+.63*t,-half],.36,lit,.89,10)
       across([[46,10.96,-.8,1,1],[51.71,11.32,-2.95,2.67,1.42],[56.24,14.81,-4.45,2.59,1.22],[59.19,20.63,-3.1,.09,.15]],col,10,.15,lit,.25)
       drop(p(50.52,18.39,9.35),6.4,.88)
     }else if(i===1){
       const twist=odd?6:0
       across([[44,10.17,0,2.1,2],[46,13,0,2.4,2.5],[48.5,17.2,-4.2,1.65,2.32],[48.51,21+twist,-5.72,1.09,1.48],[48.73,25.8+twist,-5.19,.17,.16]],white,13,.12,lit)
       const end=h=>p(48.68,24.23+twist-7.2*h+2.47*c(h*3),-4.91+14.99*h)
       const foot=h=>p(48.64,12.23+.89*h,-5.12+12.12*h)
       thread(B,[p(44,11),foot(0),foot(.58),foot(1),end(1)],1,col,.25,12)
       thread(B,[0,.24,.54,.78,1].map(end),.75,gilt,.34,13)
       for(let k=1;k<6;k++)chain(foot(k/6),end(k/6),.105,k%2?lit:warm,.78,5)
       bead(B,end(0),1.11,warm,.77)
     }else if(i===2){
       const v=hor(q,44,10.15),top=hor(q,52,odd?18:25)
       chain(v,top,1.18,brass,.18)
       chain(hor(q,44,10.24),hor(q,48,odd?14:17.43),1.61,white,.23)
       bead(B,top,2.37,col,.15,12)
       ring(B,top,3.15,.26,gilt,.55,[half-.3,q,.1],18,5)
       ring(B,top,2.73,.123,lit,.89,[.42,q,1],19,5)
       circleArc(q,52,odd?18:25,odd?25:18)
     }else if(i===3){
       const petal=(r,z,H,w,tone)=>{
         const base=[[44,10.05,0,1.84,1.1],[r-5,12.51,z*.21,w*.72,1.72,.02],[r,14+H*.21,z*.55,w,1.48,.1],[r+.38,16+H*.59,z*.84,w*.59,1.18],[r-1.32,17+H,z,.15,.14]]
         const skin=across(base,tone,12,.17,brass,.31)
         stripe(B,skin,t=>[.04+.91*t,half],.39,warm,.99,11)
         stripe(B,skin,t=>[.03+.884*t,PI],.29,gilt,.58,10)
       }
       petal(52,0,12,9.91,0xc5433a)
       petal(58,12.04,3.84,9,0xf6863c)
     }else if(i===4){
       const a=arcPoint(q,.4),b=arcPoint(q,-.4)
       chain(p(44,10.13),p(46,15.88),1.42,pearl)
       chain(p(46,15.67),a,.68,gilt,.3)
       chain(p(46,15.67),b,.68,gilt,.3)
       bead(B,p(46,15.95),1.79,lit,.74)
       for(let m of sides){
         const f=t=>arcPoint(q+t*PI/4,.4*m)
         thread(B,[0,.2,.4,.6,.8,1].map(f),m===1?1.07:.89,m===1?col:gilt,.32,14)
         thread(B,[0,.2,.4,.6,.8,1].map(x=>{let [a,h,b]=f(x);return [a,h+.94,b]}),.216,lit,.91,14)
       }
       for(let n=1;n<4;n++){
         const h=q+n*PI/16
         chain(arcPoint(h,.4),arcPoint(h,-.4),.29,pearl,.35)
       }
     }else if(i===5){
       const main=odd?19.4:26.7
       across([[44,10.19,0,1.36,1.45],[47,13,0,1.33,1.39],[51,16,2.7,1.05,.82],[52,main,0,.44,.71]],gilt,12,.37,lit)
       for(let k=0;k<3;k++){
         const r=k===0?3.18:k===1?2.33:1.72
         const pt=k===0?p(52,main):k===1?p(52.11,main-3.96,-6.1):p(48.04,main-2.33,7.52)
         if(k)thread(B,[p(46,12.63),p(51,15.4,k===1?-4:5.91),pt],.61,k===1?white:lit,.46,8)
         B.ellipse(...pt,r,r*1.09,r,k===1?0x8fa0fe:k===2?0xffd08b:0xf38fd8,.68,0,11)
         ring(B,pt,r+.47,.219,k===2?lit:brass,.5,[1.05+.56*k,q,0],18,6)
       }
     }else if(i===6){
       const a=odd?6:1
       const skin=across([[44,10.11,0,1.72,1.47],[48,11.6,0,2.39,1.74],[54,15.22,2,6.24,1.69],
        [56.31,18.92+a*.27,5,7.66,1.51],[56,22.31+a,8.7,5,1.02],[54,25.79+a,12.04,.08,.15]],odd?col:0x028266,16,.18,gilt,.35)
       stripe(B,skin,t=>[.02+.914*t,PI],.26,gilt,.48,12)
       for(let u of sides){
         const a=u*half
         mark(B,skin,.64,a,.167,.95,.14,.6,gilt,15,3)
         mark(B,skin,.64,a,.143,.81,.24,.47,lit,15,3)
         mark(B,skin,.622,a,.091,.5,.33,.06,dark,15,2)
       }
     }else{
       const H=odd?8.7:13.9,v=hor(q,44,10.17)
       tube(v,3.11,2.43,H,white,.14,12)
       tube(p(44,10.17+H-3),2.76,2.76,2.08,navy,.14,12)
       tube(p(44,10.17+H-2.43),2.8,2.8,.54,warm,1,12)
       tube(p(44,10.17+H-.94),2.74,3.51,.94,gilt,.32,12)
       tube(p(44,10.17+H),3.58,.16,5.74,col,.18,12)
       tube(p(44,10.17+H+5.67),.18,.14,1.84,gilt,.42,6)
       bead(B,p(44,10.17+H+7.41),.58,warm,.97,7)
       const bridge=(k,h)=>hor(q+k*PI/4,44,6.59+8.2*Math.sqrt(Math.max(0,1-(2*k-1)**2))+h)
       for(let h of [0,1.56]){
         const line=Array.from({length:13},(_,n)=>bridge(n/12,h))
         thread(B,line,h?.28:.95,h?gilt:white,h?.55:.1,15)
       }
       for(let k=1;k<8;k++)chain(bridge(k/8,0),hor(q+k*PI/32,44,16.71),.22,gilt,.48)
     }
     function arcPoint(a,d){return hor(a,53+10*d*s(4*a),19.32+14*d*c(4*a))}
     function circleArc(q,r,h1,h2){
       const arc=Array.from({length:11},(_,n)=>hor(q+n*PI/40,r,h1+(h2-h1)*n/10))
       thread(B,arc,.31,lit,.94,14)
       bead(B,arc[5],.76,gilt,.31,8)
     }
   }
   if(i===7)ring(B,[0,16.76,0],44,.51,gilt,.65,'y',64,5)
 }
 function make(i){
   const kind=i,a=PI/8+i*tau/8,r=1660,name=names[kind]+' · '+String(i+1).padStart(2,'0')
   const root=frame(a,r,name),col=trim[kind],light=jewel[kind],id=String(i+1).padStart(2,'0')
   const b=batch(root,'潮汐浮座',{receive:true,family:'skerry'})
   const f=batch(root,'浮座细节',{range:705,cast:true})
   const piece=(y,r1,r2,H,c0,e=0,n=32)=>b.cylinder(0,y,0,r1,r2,H,c0,e,n)
   piece(-4,44.1,44.1,6.3,dark);piece(2.28,44.2,43,1.14,pearl)
   piece(3.4,43.2,43.2,.58,light,.81);piece(3.98,43.1,41.2,1.84,ink)
   piece(5.79,41.22,41.22,.88,snow);piece(6.67,40,40,.13,steel)
   piece(6.8,32,25.5,6.67,navy);piece(13.44,25.52,25.52,1.38,light,.78)
   piece(14.81,26.5,26.5,2.48,pearl);piece(17.29,25.12,19,4.57,ink)
   piece(21.86,19,19.1,2,col);piece(23.81,17.8,19.5,2.29,light,.82)
   piece(26.1,20.17,22.7,3.6,snow);piece(29.7,22.61,22.61,2.16,dark)
   piece(31.86,22.83,22.83,.66,light,.89);piece(32.52,22.91,21.74,2.67,snow)
   piece(35.19,21.7,21.7,.57,navy);piece(35.76,17.82,12.2,6.54,col)
   piece(42.3,12.3,12.3,1.12,light,1.12)
   for(let j=0;j<16;j++){
     const q=j*tau/16,D=c(q),N=-s(q)
     const loc=(r,y,z=0)=>[D*r+z*s(q),y,N*r+z*D]
     const block=(r,y,z,w,h,d,t,e=0,slant=0)=>f.box(...loc(r,y,z),w,h,d,t,e,[0,q,slant])
     block(37.1,6.917,0,6.25,.18,1.72,ink)
     if(j%2===0){
       b.cylinder(...loc(44,-2),7.78,8.72,6.65,dark,0,8,q)
       b.cylinder(...loc(44,4.64),8.8,8.8,.64,light,.93,8,q)
       b.cylinder(...loc(44,5.28),8.81,6.4,3.07,snow,0,8,q)
       b.cylinder(...loc(44,8.35),6.4,6.4,1.36,ink,0,8,q)
       b.cylinder(...loc(44,9.71),5.2,4.8,.54,steel,0,8,q)
       f.arc(...loc(44,10.24),3.27,.18,light,.95,[PI/2,0,0],tau,24,5)
       for(let u of sides){
         f.beam(loc(34,7.15,3.7*u),loc(24.9,16.4,3.7*u),.91,1.55,pearl)
         f.rod(loc(43,10.24,u*3.88),loc(43,12.53,u*3.88),.22,snow)
         f.ellipse(...loc(43,12.59,u*3.88),.34,.35,.34,warm,1.22,0,8)
       }
     }else{
       block(41.64,7.7,0,1.83,2.46,6.77,navy)
       block(42.56,7.87,0,.1,.49,5,light,.64)
       block(36.84,7.3,0,4.4,.7,5.12,snow)
       block(36.5,7.68,0,3.7,.16,4.58,glass,2)
       for(let m=-2;m<=2;m++)block(36.49,7.8,m*.87,3.6,.14,.16,pearl)
     }
     b.rod(loc(31.28,7.1),loc(24.78,16.39),1.12,j%2?alloy:snow,0,.67,6)
     b.rod(loc(24.78,16.39),loc(18.72,29.75),.67,j%2?alloy:snow,0,1.18,6)
     for(let u of sides){
       block(25.65,30.2,u*1.95,.43,.35,1.45,brass)
       f.rod(loc(21.82,28.6,u*1.86),loc(21.82,32.85,u*1.86),.24,navy)
     }
     if(j%2===0)b.box(...loc(20.94,31.46),4.1,7.95,8.85,navy,0,q)
   }
   for(let j=0;j<4;j++){
     const q=j*PI/2
     b.box(23.17*c(q),31.43,-23.17*s(q),.63,6.65,10.5,col,0,q)
     sign(root,'0'+(i+1),'HORIZON',[23.54*c(q),31.49,-23.54*s(q)],9.93,5.96,PI/2+q)
   }
   waterGarden(i,f)
   b.finish();f.finish()
   const height=hi[i],motors=[],lights=[]
   const rotor=group(root,'海之回廊'),stage=group(rotor,'潮声浮台',0,height,0)
   const makePart=(parent,name,pos=[0,0,0])=>group(parent,name,...pos)
   const glowAt=(g,p,size,tint=light,k=.49)=>{
     const f=glow(g,...p,tint,size)
     lights.push([f,k,lights.length*.783])
     return f
   }
   const spell=(g,p,r,col=light,v=.142,axis='x',number=i,opacity=.91)=>{
     const h=glyph(g,number,p,r,col,axis,opacity)
     motors.push(t=>{h.rotation.z=t*v+i*.72})
     return h
   }
   const shell=(node,name,fn)=>style(node,name,fn)
   const detail=(node,name,fn)=>style(node,name,fn,489)
   const jewelAt=(g,p,r,tone=light,base=col)=>{
     const jewel=crystal(g,p,r,tone,base,.7+.13*i)
     motors.push(t=>jewel.rotation.y=.264*t+i)
     glowAt(g,p,4.08*(Array.isArray(r)?Math.max(...r):r),tone,.59)
     return jewel
   }
   const halfSpan=(a,b,k)=>a+(b-a)*k
   // The common porcelain waterline remains in place. Above it each family
   // has its own crown, articulation, tempo and suspended field of light.
   shell(rotor,'浪花轴座',b=>{
     b.cylinder(0,43.36,0,12.04,11.52,2.18,navy,.04,32)
     b.cylinder(0,45.54,0,11.91,14.19,2.22,white,0,32)
     ring(b,[0,47.75,0],13.7,.49,brass,.31,'y')
     if(i!==5){
       b.cylinder(0,47.77,0,13.83,9.41,2.42,col,.19,32)
       b.cylinder(0,50.18,0,9.41,8.62,2.12,light,.85,32)
     }
   })
   detail(rotor,'浮台舷灯',b=>{
     for(let j=0;j<18;j++){
       const a=j*tau/18
       b.rod(hor(a,12.24,44.29),hor(a,14.25,47.62),.367,brass,.31,.31,6)
       bead(b,hor(a,13.93,47.91),.54,j%3?light:warm,.98,7)
     }
   })
   spell(rotor,[0,36.61,0],29.4,light,-.129,'y',1,.81)
   const art=i===0||i===4
   function cradle(B,h,spread,span){
     for(const u of sides){
       shape(B,[[0,50,u*5,6.43,5.5],[-4,57,u*(spread*.65),7.8,5.37],[-6,h-12,u*spread,8.8,4.2],[0,h,u*(spread+.9),6.7,3.4],[8,h+span,u*(spread-.5),.35,.26]],X,snow,0,18,10,[gilt,.72,-u*half,.16])
       shape(B,[[0,50,u*5,4.5,3.5],[9,h-13,u*(spread*.77),4.74,4],[5,h-7,u*spread,3.23,3.18],[0,h,u*spread,.83,1.74]],X,col,.16,13,8)
       B.rod([0,h,11*u],[0,h,(spread+.82)*u],6.64,navy,.04,6.1,18)
       B.rod([0,h,(spread+3.14)*u],[0,h,(spread+5.21)*u],6.27,brass,.23,4.97,20)
       B.rod([0,h,(spread+5.15)*u],[0,h,(spread+5.79)*u],4.87,dark,.28,4.43,20)
       ring(B,[0,h,(spread+5.85)*u],3.52,.54,light,.95,'z',27,5)
       B.ellipse(0,h,(spread+5.95)*u,2.36,2.36,.9,light,.9,0,14)
     }
   }
   function ringLine(parent,title,x,y,z,r,w,l){
     const stem=makePart(parent,title,[x,y,z])
     shell(stem,'回转时标',B=>{
       ring(B,origin,r,r*.058,w,.22,'x',64,8)
       ring(B,[-.9,0,0],r*.91,r*.018,l,.95)
       ring(B,[.9,0,0],r*.91,r*.018,l,.95)
       for(let n=0;n<24;n++){
         const h=n*tau/24
         if(n%6)B.rod(disk(h,r*.85),disk(h,r*.97),r*.016,n%3?light:brass,.76,r*.009,5)
         else{
           bead(B,disk(h,r),r*.109,col,.08,12)
           bead(B,disk(h,r,r*.088),r*.058,l,.89)
         }
       }
     })
     motors.push(t=>stem.rotation.x=.252*t+i)
     return stem
   }

   if(i===0){
     // A flying baleen whale. The flukes, two sweeping fins, and front
     // rosette have independent measures, all driven by the same tide.
     shell(rotor,'白鲸托架',B=>cradle(B,height,21,4.2))
     motors.push(t=>{stage.rotation.z=.19+.08*s(.29*t);stage.rotation.x=.041*s(.45*t)})
     shell(stage,'蓝鲸 · 青瓷与白腹',B=>{
       const bodySkin=shape(B,[[-62,9,0,.21,.2],[-54,3,0,4.2,4.7],[-40,1,0,7.1,9.1],[-18,1.6,0,15.05,15],[3,2,0,17.72,17.1],[22,3,0,14.83,15.4],[37,1,0,12.43,11.8],[44,.24,0,10.1,9.57]],Y,0x095177,.06,43,26)
       shape(B,[[-59,6,0,.14,.2],[-50,.1,0,2.43,4],[-29,-6.48,0,5.43,11.84],[-11,-8.1,0,9.83,16.89],[9,-8.42,0,9.41,16.6],[27,-7.4,0,7.43,13.3],[44,-5,0,5.15,8.47],[53,-1.91,0,.26,1.72]],Y,white,0,31,18)
       // The ridge reaches back in a fluid S.
       shape(B,[[-41,6.88,0,.3,.16],[-29,12.1,0,9,3.1],[-23,18.3,0,5.48,2.62],[-30,29.24,0,1.4,1.2],[-39,34.4,0,.1,.12]],X,pearl,.02,16,9,[gilt,.71,0])
       stripe(B,bodySkin,f=>[.18+.782*f,0],.92,gilt,.52,33)
       for(const h of sides){
         stripe(B,bodySkin,f=>[.187+.754*f,h*(.57+.24*s(PI*f))],.734,white,.34,32)
         stripe(B,bodySkin,f=>[.196+.745*f,h*(.49+.24*s(PI*f))],.384,light,.83,31)
         for(let n=0;n<4;n++){
           mark(B,bodySkin,.39+n*.074,h*.352,.03,.151,.147,.55,n%2?white:gilt,18,4)
         }
       }
       for(let u of sides){
         for(let k=0;k<3;k++){
           let x=9+k*7.27,r=17-k*1.23
           shape(B,[[x-7,-6,u*(r-1),.15,.08],[x-2,0,u*r,2.61,1.77],[x,7,u*(r-.6),2.37,1.49],[x+2,13,u*(r-4.8),.14,.17]],X,k===1?snow:pearl,.03,12,8,[light,.48,u*half,.92])
         }
         shape(B,[[23,6,12*u,.16],[31,5.2,13.61*u,2.35,1.83],[40,4.5,10.72*u,2.46,2.72],[48,5,8.3*u,.43,.36]],Y,snow,0,16,12,[gilt,.45,.05])
         B.ellipse(30,2.14,13.5*u,4.84,2.71,2.1,dark,.04,0,22)
         B.ellipse(31,2.31,15.01*u,2.33,1.21,.91,light,1,0,12)
         B.ellipse(31.78,2.53,15.83*u,.75,.66,.31,snow,.98,0,10)
         thread(B,[[-54,2,u*5],[-32,-2,u*11.79],[-12,-3.56,u*16.65],[10,-3.04,u*17.33],[32,-3.5,u*13.41],[42,-3.78,u*10.9]],.73,brass,.31)
         const wing=makePart(stage,u<0?'左长鳍':'右长鳍',[-15.5,5.6,u*14])
         shell(wing,'飞鳍飞白',F=>{
           shape(F,[[1,0,0,4.91,2.21],[-7,6,u*13,12.4,4.73],[-14,10,u*29,10.54,3.02],[-32,14,u*46,5.21,1.66],[-48,22,u*54,.18,.25]],X,0xf6fbfb,0,23,11,[gilt,.76,0])
           shape(F,[[-1,1,1*u,1.1,.44],[-4,9,u*14,5.31,1.22],[-16,14,u*30,4.47,1.12],[-30,17,u*44,2.31,.72],[-47,21,u*53,.09,.12]],X,col,.13,19,8,[light,.47,u*half])
           for(let n=0;n<3;n++)shape(F,[[-5,2,u*10,1.6],[-17,6,u*(18+n*5),4.68,1.43],[-35,9,u*(22+n*6),3.48,1.02],[-53-n*1.6,13+n*2,u*(19+n*10),.2,.16]],Z,n===1?col:pearl,.13,13,8,[n===1?light:gilt,.57,u*half])
         })
         motors.push(t=>wing.rotation.x=-u*(.139+.159*s(t*.618+.22)))
         glowAt(stage,[31,2.3,15.63*u],9.72)
       }
     })
     const tail=makePart(stage,'鲸尾',[-54,3.2,0])
     shell(tail,'翡翠尾鳍',B=>{
       for(const u of sides){
         shape(B,[[1,0,0,5.1,3.7],[-7,6,6*u,9.44,4.46],[-11,12,16*u,8.07,3.27],[-19,15,26*u,3.41,1.75],[-26,20,32*u,.14,.2]],X,0x1b789c,.12,17,9,[gilt,.61,.01])
         thread(B,[[1,1,0],[-6,10,6*u],[-12,16.2,16*u],[-22,18,28*u]],.94,light,.91)
       }
     })
     motors.push(t=>tail.rotation.z=.144*s(.68*t+.9))
     detail(stage,'颌纹与星屑',B=>{
       for(let j=-3;j<=3;j++){
         let z=j*3.74,f=j*j*.41
         thread(B,[[-27,-12+f,z*.52],[-5,-18.25+f,z],[18,-16.63+f,z*.96],[37,-12.43+f,z*.69],[48,-6.92,z*.36]],.244,0x397d98,.08)
       }
       for(let u of sides)for(let j=0;j<12;j++){
         const n=j/11
         bead(B,[-43+n*33,3+n*7+1.6*s(j),u*(8+n*7.7)],.39+.35*(1+c(1.5*j)),j%3?light:gilt,.83,7)
       }
     })
     const iris=makePart(stage,'鲸歌之轮',[46,0,0])
     shell(iris,'逆向轮转的珐琅花瓣',B=>{
       B.rod([-3,0,0],[4,0,0],12.61,navy,.22,11.27,32)
       ring(B,[3.81,0,0],11.38,1.13,gilt,.12)
       ring(B,[4,0,0],9.84,.57,light,.98)
       ring(B,[14,0,0],10.77,.95,brass,.34)
       ring(B,[16,0,0],11.8,.38,light,.93)
       for(let j=0;j<6;j++){
         const q=tau*j/6
         const path=[[-4,0,11.5,4,1.8],[5,3,12.2,4.42,2],[11,5.2,11,3.2,1.43],[18,9,10,1.65,1.23],[24,14,7,.17,.24]].map(p=>twist(p,q))
         shape(B,path,vec(0,c(q),s(q)),j%2?white:0x2486ab,.12,14,8,[gilt,.48,0])
       }
     })
     motors.push(t=>iris.rotation.x=t*.41)
     jewelAt(stage,[55,0,0],8.1)
     spell(stage,[70,0,0],21.44,0x63fcff,-.304,'x',1)
     glowAt(stage,[68,0,0],33.4,light,.44)
     const pearlWheel=makePart(stage,'潮汐星图',[70,0,0])
     shell(pearlWheel,'琉璃刻痕',B=>{
        ring(B,origin,20.99,.34,gilt,.62)
        ring(B,origin,18.16,.27,ice,.83)
        for(let j=0;j<8;j++){
          const q=tau*j/8
          bead(B,disk(q,20.93),.96,j%2?warm:light,.96)
          B.rod(disk(q,17.9),disk(q,20.9),.37,gilt,.5,.17)
        }
     })
     motors.push(t=>pearlWheel.rotation.x=-.29*t)
   }


   if(i===1){
     // Two swans hold a harp of light. Independent upper wings spread
     // over the strings, while the lower strings stay anchored to the bow.
     const cord=makePart(stage,'七色竖琴')
     shell(stage,'飞天琴架',B=>{
       for(const u of sides){
         shape(B,[[0,-46,0,8.8,6.3],[1,-40,17*u,6.01,6],[-.3,-35,33*u,4.7,5],[-4,-19,43*u,5.1,5.61],[-6,6,45*u,6,5.3],[-5,27,37*u,3.9,3.5],[-2,42,24*u,2.04,2.33],[0,47,18*u,.19,.12]],X,white,.09,26,13,[gilt,.72,0])
         shape(B,[[0,-36,25*u,1,1.25],[1,-24,40*u,3.29,3.48],[0,2,41*u,4.38,3.48],[2,26,32*u,3.2,4.32],[4,35,20*u,3.85,6.2],[5,33,13*u,1.88,3.66],[6,28.91,7*u,.36,.22]],X,snow,0,24,10,[light,.47,.05])
         B.ellipse(4.35,35,19.23*u,5.68,5.88,6.24,col,.16,0,26)
         B.ellipse(9.58,35.54,17.41*u,1.04,1.09,1.58,warm,.98,0,14)
         B.ellipse(-.95,35.54,17.41*u,1.04,1.09,1.58,warm,.98,0,14)
         ring(B,[10.1,35.54,17.33*u],1.72,.17,gilt,.56,'x',21,5)
         shape(B,[[5,34,15*u,2.76,2.46],[6,31,11*u,1.92,2.11],[7,27,5.32*u,.11,.14]],X,gilt,.33,8,8)
         thread(B,[[0,-34,32*u],[-6,-7,41*u],[-8,17,28*u],[-6,23,12*u],[0,16,0]],2.4,0xe8ad5a,.22)
         for(let k=0;k<6;k++){
           let z=u*(3+k*4.46),top=16+6.1*s((k+1)*.54)
           B.rod([-4,-42+k*1.15,z],[-6,top,z],.215,k%2?warm:light,.99,.231,5)
           bead(B,[-6,top,z],1.09,gilt,.35)
         }
         const f=makePart(stage,'折扇长羽',[-4,-18,41*u])
         motors.push(t=>{f.rotation.x=-u*(.05-.137*s(t*.39));f.rotation.y=u*.19*s(t*.29)})
         shell(f,'极光羽光',B=>{
           for(let k=0;k<6;k++){
             let end=43-k*3,top=18+k*9
             shape(B,[[0,0,0,3,3.66],[-5-k,7+k*3,u*11,4.5,5.67],[-5-1.7*k,top*.63,u*(end*.74),2.89,4.21],[-8-2*k,top,u*end,.131,.164]],X,k%2?0xe8e1fb:col,.09,16,8,[k%2?gilt:light,.46,.02])
           }
         })
       }
     })
     shell(cord,'弦上垂星',B=>{
       for(let u of sides)for(let k=0;k<6;k++){
         const z=u*(3+k*4.46),y=-15+11*s(k*.76+u)
         B.ellipse(-4.95,y,z,.77,2.43,.76,k%2?gilt:light,.95,0,10)
       }
     })
     motors.push(t=>cord.position.y=6*s(t*.47))
     ringLine(stage,'晨钟',5,-12,0,16.43,gilt,light)
     spell(stage,[6,-12,0],18.94,light,.11,'x',0)
     jewelAt(stage,[7,-12,0],8.2)
   }


   if(i===2){
     // An armillary sphere. The innermost sky has its own equator and
     // constellation belt. Three oblique orbits nest in separate shells.
     shell(stage,'天仪 · 海图座',B=>{
       for(let u of sides){
         shape(B,[[0,-49,6*u,7.5,6.3],[0,-46,19*u,5.7,4.9],[-1,-36,37*u,6.61,5.86],[0,-14,51*u,4.78,4.23],[0,0,53*u,5.91,4.16],[.1,14,53*u,3.7,3.12],[0,37,48*u,2.1,1.67],[0,50,39*u,.11,.14]],X,snow,0,26,11,[brass,.69,0])
         shape(B,[[0,-43,24*u,2.56,2.66],[-5,-33,44*u,4.75,2.61],[-9,-12,57*u,3.62,3.89],[-10,11,61*u,1.55,1.51],[-8,23,63*u,.12,.14]],X,col,.21,16,9,[light,.69,.19])
         B.rod([0,0,45*u],[0,0,55*u],4.39,gilt,.29,5.64,18)
         B.rod([0,0,54*u],[0,0,59*u],4.77,dark,.24,3.21,18)
         bead(B,[0,0,59.1*u],2.74,light,.94,16)
       }
       ring(B,origin,46,2.01,gilt,.13,'x',80,10)
       for(let u of sides){
         ring(B,[1.8*u,0,0],46.5,.37,light,.94,'x',72,6)
         ring(B,[1.45*u,0,0],44.6,.5,navy,.11)
       }
       for(let j=0;j<60;j++){
         const a=j*tau/60
         B.rod(disk(a,47.2),disk(a,j%5?49.34:53.4),j%5?.32:1.14,j%5?brass:col,.23,j%5?.31:.41,5)
         if(j%5===0)bead(B,disk(a,53.9),.89,warm,.77)
       }
     })
     const planet=jewelAt(stage,origin,16.28,0x89f9ff,0x255ab5)
     planet.rotation.z=-.37
     const globe=makePart(stage,'玻璃经纬')
     globe.rotation.order='ZXY';globe.rotation.z=-.381
     shell(globe,'星辰等高线',B=>{
       for(let n=-2;n<=2;n++){
         let a=n*.48
         ring(B,[0,16.83*s(a),0],16.83*c(a),n?.177:.42,n?light:gilt,.76,'y',42,4)
       }
       for(let n=0;n<6;n++)ring(B,origin,16.86,.164,warm,.61,PI*n/6,38,4)
       for(let u of sides){
         B.rod([0,16*u,0],[0,19.42*u,0],2.4,brass,.18,1.68,12)
         bead(B,[0,20.36*u,0],1.41,warm,.86)
       }
     })
     motors.push(t=>globe.rotation.y=t*.161)
     for(let j=0;j<3;j++){
       const orbit=makePart(stage,'第 '+(j+1)+' 星轨'),radius=24.5+7.45*j
       orbit.rotation.order='ZXY'
       orbit.rotation.z=[.37,-.78,1.11][j];orbit.rotation.x=[-.48,.6,.06][j]
       shell(orbit,'黄金轨与星球',B=>{
         ring(B,origin,radius,j===1?.97:.52,j%2?navy:gilt,.38,'y',62)
         ring(B,[0,.69,0],radius-.57,.27,j%2?light:white,.94,'y',60,5)
         const z=hor(0,radius)
         bead(B,z,2.61,[0x269984,0xee965a,0xffe79c][j],.39,16)
         ring(B,z,3.53,.16,light,.84,[1.26,.46,-.45],28,4)
         for(let k=1;k<16;k++){
           const q=tau*k/16
           bead(B,hor(q,radius),k===8?1.82:.61,k%4?light:white,.98,6)
         }
       })
       motors.push(t=>orbit.rotation.y=j*3.36+t*[.49,-.31,.21][j])
       glowAt(orbit,[radius,0,0],13,[light,0xff9651,warm][j],.73)
     }
     spell(stage,[-2.7,0,0],44,0x9ddfff,-.083,'x',0,.77)
     spell(stage,[0,-45,0],28,gilt,.125,'y',2,.87)
   }


   if(i===3){
     // Solar lotus. Alternate petal ranks are nested at different heights.
     shell(stage,'日轮 · 花托',B=>{
       B.cylinder(0,-43,0,8.3,13.8,9.52,0x672048,.11,24)
       B.cylinder(0,-33.5,0,13.6,23,4.9,snow,.06,24)
       ring(B,[0,-29,0],22.4,1.1,brass,.18,'y')
       ring(B,[0,-27,0],20.53,.68,warm,.89,'y')
       ring(B,[0,-37,0],12.25,.47,light,.92,'y')
       for(let k=0;k<10;k++){
         const p=tau*k/10
         thread(B,[hor(p,6,-36),hor(p+.08,10,-26),hor(p,19,-16),hor(p-.09,24,-6)],.74,gilt,.46,12)
         bead(B,hor(p-.09,24,-6),1.58,warm,.91)
       }
     })
     for(let j=0;j<2;j++){
       const row=makePart(stage,'金莲 · 第 '+(j+1)+' 层')
       const slides=[]
       for(let k=0;k<8;k++){
         const q=tau*(k+.52*j)/8
         const hinge=makePart(row,'花萼',hor(q,13+j*6,-35+4*j))
         hinge.rotation.y=q
         const petal=makePart(hinge,'莲瓣')
         const w=j?12.6:12.3,end=j?39:47
         // Build a curved petal seam from its actual surface.
         shell(petal,'花瓣与金边',B=>{
           const pts=[[0,0,0,4.54,2.32],[9,3,0,8.1,3.27],[24,7,0,w,3.72],[end,17,0,w*.89,2.23],[end+9,28,0,w*.41,1.29],[end+13,38,0,.14,.17]]
           const skin=shape(B,pts,Z,j?0xffdbc3:0xd74737,.17,22,14,[gilt,.59,0,.41])
           for(let side of [-1,1]){
             const middle=side*half
             stripe(B,skin,f=>[.03+.944*f,middle],.61,j?0xd77d45:warm,.87,21)
             for(let n=0;n<3;n++)for(let u of sides){
               stripe(B,skin,f=>[.125+.185*n+.329*f,middle+.93*u*s(f*half)],.285,j?0xdb8349:brass,.64,10)
             }
             mark(B,skin,.723,middle,.132,.51,.18,.43,gilt,16,4)
             mark(B,skin,.713,middle,.105,.34,.26,.36,j?0xda4e32:0xc73525,16,4)
             mark(B,skin,.699,middle,.063,.211,.33,.92,warm,14,4)
           }
         })
         slides.push(petal)
       }
       motors.push(t=>{
         row.rotation.y=(j?-.114:.083)*t
         for(let n=0;n<slides.length;n++){
           slides[n].rotation.z=(j?.418:.036)+(j?.135:.14)*s(t*.5+n*.49)
         }
       })
     }
     const sol=makePart(stage,'光冕',[0,19,0])
     const inner=makePart(sol,'日芒')
     jewelAt(sol,origin,15.17,0xffb455,0xff6715)
     shell(inner,'朝日光焰',B=>{
       ring(B,origin,20.37,.85,gilt,.52)
       ring(B,origin,18.22,.31,warm,.89)
       for(let n=0;n<16;n++){
         let q=tau*n/16,d=n%2?27.44:31
         shape(B,[[0,0,19,1,1],[0,1.7,22,1.1,2],[0,2,d-3,.71,1.12],[0,0,d,.11,.12]].map(v=>twist(v,q)),X,n%2?warm:brass,.62,7,6)
       }
     })
     spell(sol,[1.34,0,0],25,0xffdf97,-.23,'x',1)
     glowAt(sol,origin,70,0xff9530,.81)
     motors.push(t=>{inner.rotation.x=t*.156;sol.position.y=22+2.11*s(t*.31)})
   }


   if(i===4){
     // Two flaring conches. Lacquer ribbons turn in opposite senses over a
     // fixed star filament. The shells never change the scenery around them.
     shell(rotor,'同心双弦',B=>cradle(B,height,33.7,8))
     motors.push(t=>{stage.rotation.z=.378+.141*s(.235*t)})
     shell(stage,'海螺背甲',B=>{
       B.rod([0,0,-32],[0,0,32],8.23,ink,.07,8.23,22)
       for(const u of sides){
         shape(B,[[-37,5,u*8,.21,.17],[-23,2,u*12,7.78,7.83],[-12,0,u*15,10.41,10.54],[0,0,u*19,10.17,10.87],[15,1,u*20,7.1,7.92]],Y,0x116c72,.14,22,14,[gilt,.88,.02])
         for(let j=0;j<3;j++){
           const chain=[[-6-j*2,1,u*17,2.8,2.2],[-16-j*4,7+j*6,u*(19+j*4),4.85,2.09],[-32-j*4,11+j*9,u*(25+j*6),4.09,2.16],[-46-j*5,12+j*11,u*(28+j*7),2.35,1.36],[-54-j*6,18+j*13,u*(26+j*9),.12,.13]]
           const vane=shape(B,chain,Y,j===1?0x0b7777:white,.1,23,10,[j===1?light:gilt,.5,.01])
           stripe(B,vane,f=>[.21+.751*f,u*half],.41,j===1?light:brass,.59,15)
           for(let n=0;n<3;n++)mark(B,vane,.49+.13*n,u*half,.029,.328,.32,.84,j===1?warm:col,12,3)
         }
         shape(B,[[-14,1,u*22,3.14,2.95],[-29,3,u*39,5.7,2.82],[-32,7,u*49,4.62,2.08],[-20,12,u*56,3.63,2.19],[0,21,u*57,.21,.3]],Y,snow,.07,19,9,[gilt,.48,.01])
       }
     })
     for(const u of sides){
       const branch=makePart(stage,'绮音螺角',[0,0,u*18])
       branch.rotation.y=-u*.059
       const spiral=makePart(branch,'双生螺旋')
       motors.push(t=>{spiral.rotation.x=u*(t*.453+.84)})
       shell(branch,'星之弦',B=>{
         B.rod([0,0,0],[19,0,0],10.62,ink,.06,9.14,28)
         ring(B,[5,0,0],10.52,1.03,brass,.24)
         ring(B,[12,0,0],10.05,1.54,pearl,.13)
         ring(B,[15,0,0],9.74,.93,light,.94)
         ring(B,[19,0,0],9.34,1.73,dark,.06)
         B.rod([19,0,0],[61,0,0],3.9,0x1adba9,.91,1.2,14)
         B.rod([21,0,0],[59,0,0],4.32,0x75ffce,1.15,1.47,12)
         ring(B,[58,0,0],12.65,1.17,brass,.36)
         ring(B,[60,0,0],12.18,.51,light,.92)
         ring(B,[68,0,0],13.18,.89,dark,.22)
         ring(B,[68.8,0,0],13.21,.45,light,.92)
         for(let k=0;k<10;k++){
           const h=tau*k/10
           B.rod(disk(h,12,57.9),disk(h+.13,13,68),.48,k%2?gilt:navy,.19,.88)
         }
       })
       shell(spiral,'风纹螺旋叶',B=>{
         for(let j=0;j<5;j++){
           const path=[]
           for(let n=0;n<=13;n++){
             const v=n/13,a=tau*j/5+v*2.67,r=11.5-2.72*s(v*PI)+2.94*v*v
             path.push([9+57*v,r*s(a),r*c(a),3.4+1.8*c((v-.28)*PI*1.5),1.65+.48*s(PI*v),-v*2.67])
           }
           shape(B,path,vec(0,c(tau*j/5),-s(tau*j/5)),j%2===0?snow:col,.08,21,10,[j%2?light:brass,.57,half,.8])
         }
         for(let r of [28,47]){
           ring(B,[r,0,0],13.55,.68,pearl,.14)
           ring(B,[r+1,0,0],13.36,.51,light,.94)
           for(let j=0;j<9;j++)bead(B,disk(tau*j/9,13.53,r),1.05,brass,.16,7)
         }
       })
       jewelAt(branch,[63,0,0],6.17)
       spell(branch,[71.76,0,0],15.3,0xc5ffb5,-u*.462,'x',2)
       glowAt(branch,[71,0,0],18.2)
     }
     jewelAt(stage,[-6,15,0],6.48,0xd1ff83,0x298160)
     spell(stage,[-7,15.2,0],11.18,0xffdc94,.26,'y')
   }


   if(i===5){
     // A lantern jellyfish: its ribs squeeze and relax as it rises and
     // falls. Long tendrils trail by different amounts below the mantle.
     const mantle=makePart(stage,'水母华盖',[0,7,0])
     const skirt=makePart(mantle,'琉璃珊瑚')
     const cup=new T.SphereGeometry(1,52,24,0,tau,0,Math.PI*.57)
     const glassBody=new T.Mesh(cup,new T.ShaderMaterial({
       uniforms:{time:now,night},transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:`
         varying vec3 n,q,v;
         void main(){
           q=position;
           n=normalMatrix*normal;
           vec4 eye=modelViewMatrix*vec4(position,1.);
           v=-eye.xyz;gl_Position=projectionMatrix*eye;
         }
       `,fragmentShader:`
         varying vec3 n,q,v;uniform float night,time;
         void main(){
           vec3 N=normalize(n);float r=abs(dot(normalize(v),N));
           float a=atan(q.z,q.x);
           float drift=sin(12.*a+q.y*3.+time*.28);
           float silk=pow(max(0.,drift),5.);
           float haze=(.5+.5*cos(23.*q.y+2.4*drift+time*.65));
           float pearl=pow(max(dot(N,normalize(vec3(-.43,.25,.81))),0.),80.);
           float foam=smoothstep(.68,.92,cos(26.*q.y+2.*drift-1.3*time));
           vec3 c=mix(vec3(.98,.44,.74),vec3(.14,.35,.89),smoothstep(-.31,.68,q.y));
           c=mix(c,vec3(.1,.92,.88),smoothstep(.52,1.,q.y));
           c*=.76+.15*haze-.32*night;
           c+=vec3(.22,.66,.98)*(.25*foam+.59*silk+.8*pow(1.-r,2.))+pearl*.8;
           gl_FragColor=vec4(c,.32+.26*foam+.1*silk+.33*(1.-r));
           #include <colorspace_fragment>
         }
       `
     }))
     glassBody.scale.set(42.4,38.4,42.4);glassBody.renderOrder=2;skirt.add(glassBody)
     shell(skirt,'冠顶珍珠',B=>{
       const seaSky=0x68f5ff
       for(let j=0;j<12;j++){
         const q=tau*j/12,p=[]
         for(let n=0;n<=9;n++){
           let a=(1.67+.106*s(j*4.1))*n/9,r=42.84*s(a)
           p.push([...hor(q+.095*c(a*1.7),r,38.79*c(a)),.86+1.22*s(a*2.3)**2,.69])
         }
         shape(B,p,vec(s(q),0,c(q)),j%3?0xfff3ec:gilt,.19,16,7,[j%2?light:seaSky,.37,half,.88])
         const pts0=[]
         for(let n=0;n<=10;n++){
           let a=q+tau*(n/10)/12-.076
           pts0.push([...hor(a,42,-4.75-5.3*s(PI*n/10)),1.34])
         }
         thread(B,pts0,.82,j%2?0xeab0f8:pearl,.38,14)
         bead(B,hor(q-.076,42,-4.75),1.78,j%2?warm:seaSky,.85,11)
       }
       ring(B,[0,-4.36,0],41.9,1.71,0x63427f,.26,'y',80,7)
       ring(B,[0,-3.04,0],43.1,.53,seaSky,.88,'y',72,5)
       ring(B,[0,-5.51,0],42.6,.58,gilt,.29,'y')
       B.cylinder(0,38,0,7.91,6.8,2.12,0xf8dab8,.12,28)
       ring(B,[0,40.25,0],6.3,.71,gilt,.61,'y')
       bead(B,[0,41.6,0],4.22,warm,.78,14)
     })
     for(let j=0;j<12;j++){
       const a=tau*j/12,len=(j%2?30:43)+3.61*s(2.4*j)
       const tassel=makePart(mantle,'海月流苏',hor(a,31.15,-3.65))
       tassel.rotation.order='YXZ';tassel.rotation.y=a
       shell(tassel,'潮落余晖',B=>{
         shape(B,[[0,0,0,2.15,3.21],[-4,-len*.24,-3,1.31,3.31],[-.5,-len*.52,2,1.47,1.86],[5,-len*.81,1,.81,1.6],[3,-len,5,.15,.31]],X,j%3?0xcbaceb:0x448bbc,.29,15,8,[j%2?warm:light,.53,0,.95])
         B.ellipse(3,-len,5,1.81,3.08,1.81,j%3?light:warm,.93,0,10)
         thread(B,[[-4,0,-3],[-6,-7,1],[-4,-11,6],[-9,-len*.73,8]],.33,j%2?light:0x84f4ff,.84,12)
         bead(B,[-9,-len*.73,8],1.22,warm,.79)
       })
       motors.push(t=>{tassel.rotation.z=.036+.161*s(.81*t+j*1.25);tassel.rotation.x=.158*s(.58*t+j*.7)})
     }
     shell(mantle,'内轮',B=>{
       for(let j=0;j<3;j++)ring(B,[0,7-j*6.12,0],25+j*3,1.26,j%2?gilt:white,.38,'y')
       for(let j=0;j<12;j++)B.rod(hor(j*tau/12,31,-5),hor(j*tau/12,41.7,-4.5),.78,brass,.41,1.25)
     })
     spell(mantle,[0,-9.1,0],30,0x80f9ff,-.222,'y',1)
     spell(rotor,[0,51,0],24,light,.18,'y',0)
     jewelAt(mantle,[0,4,0],17.52,0xfba2ff,0x4820b3)
     shell(rotor,'悬浮花盏',B=>{
       for(let n=0;n<8;n++)shape(B,[hor(tau*n/8,3,45),hor(tau*n/8,11,52),hor(tau*n/8,14,60),hor(tau*n/8,10,68)].map((p,k)=>p.concat([3.37,4.55,3.88,.18][k],1.34)),vec(s(tau*n/8),0,c(tau*n/8)),n%2?snow:col,.16,12,7,[light,.47,half])
     })
     jewelAt(rotor,[0,60.1,0],7.64,light,0x7045d3)
     for(let n=0;n<3;n++)glowAt(mantle,hor(tau*n/3,31,-7),33,0xff88c9,.48)
     motors.push(t=>{
       const pulse=s(.82*t)
       mantle.position.y=7+4.91*s(.82*t-.4)
       skirt.scale.set(1+.031*pulse,1-.066*pulse,1+.031*pulse)
       skirt.rotation.y=-.128*t
     })
   }


   if(i===6){
     // A wind rose made of peacock feathers and layers of turquoise enamel.
     const wheel=makePart(stage,'孔雀之舞')
     shell(stage,'孔雀 · 风台',B=>{
       shape(B,[[-4,-52,0,7,8],[-15,-40,0,9,9],[-20,-14,0,8,7.4],[-20,0,0,8,9.44],[-12,8,0,5.51,5.42]],Z,0xd1f2f8,0,23,11,[brass,.62,0])
       B.rod([-24,0,0],[9,0,0],9.72,navy,.06,9.9,22)
       for(let u of sides){
         shape(B,[[-2,-49,u*5,5.4,4.41],[-13,-44,24*u,6.43,4.28],[-16,-39,38*u,4.15,3.17],[-18,-34,54*u,3.71,2.86],[-25,-28,65*u,.13,.12]],X,col,.081,16,8,[gilt,.5,0])
         thread(B,[[-6,-48,18*u],[-23,-27,26*u],[-27,-12,18*u],[-21,0,0]],1.24,gilt,.42)
       }
     })
     shell(wheel,'蓝羽风环',B=>{
       ring(B,origin,21,1.18,brass,.31)
       ring(B,origin,26,.67,ice,.85)
       ring(B,origin,43,.67,gilt,.28)
       ring(B,[-.81,0,0],43.9,.36,light,.82)
       for(let j=0;j<9;j++){
         const q=tau*j/9,pts=[[-.18,0,9,2.91,3.8],[1.1,4,21,3.16,6],[4.1,6,34,3.07,8.31],[2.31,3.2,46,2.81,8.51],[-.34,-6.92,54,2.08,4.35],[-1.17,-17,56,.14,.21]].map(p=>twist(p,q))
         const feather=shape(B,pts,X,j%3===0?0x143e75:0x087780,.13,29,16,[gilt,.49,half,.52])
         for(let n=0;n<2;n++){
           const a=PI*n
           stripe(B,feather,f=>[.07+.452*f,a],.45,light,.92,14)
           for(let l=0;l<4;l++)for(let u of sides){
             stripe(B,feather,f=>[.213+.064*l+f*.125,a+u*f*1.18],.19,l%2?brass:light,.48,7)
           }
           mark(B,feather,.659,a,.191,1.19,.162,.33,gilt,24,6)
           mark(B,feather,.654,a,.164,1.006,.239,.4,0x14b9b4,24,5)
           mark(B,feather,.637,a,.123,.748,.325,.17,0x0b2658,24,4)
           mark(B,feather,.623,a,.074,.47,.39,.86,0x4fdfee,20,4)
           mark(B,feather,.607,a-.106,.042,.236,.491,.86,0xecffda,14,3)
           stripe(B,feather,f=>[.851+.134*f,a],.36,brass,.56,7)
         }
         const stitch=[[1.14,-2,14,.57],[1.73,-5.1,22,1.64],[1.5,-7,29,1.34],[-.58,-13,34,.08]].map(p=>twist(p,q))
         shape(B,stitch,X,j%3?gilt:pearl,.19,12,7)
       }
     })
     motors.push(t=>{wheel.rotation.x=t*.319+.199*s(.49*t)})
     for(let u of sides){
       const x=u>0?12:-23
       ringLine(stage,'青碧瞳环',x,0,0,14.66,gilt,light)
       spell(stage,[x+u*1.63,0,0],22,light,-.206,'x',0)
       jewelAt(stage,[x+u*.39,0,0],[6.52,11.76,11.76],0x58fbe5,0x0a7cab)
     }
   }


   if(i===7){
     // A moon cradling the tiny illuminated skyline remembered by Solaris.
     const crescent=makePart(stage,'海湾弯月')
     function moon(B,x,r,w,h,color,edge,flip=1){
       const path=[]
       for(let k=0;k<=18;k++){
         const v=k/18,a=-1.84+4.13*v
         const thick=Math.pow(Math.max(0,s(v*PI)),1.09)
         path.push([x,r*s(a),-r*c(a)*flip,w*thick+.145,h*thick+.11])
       }
       shape(B,path,X,color,.16,42,12,[edge,.78,0,.6])
     }
     shell(crescent,'月弧与潮痕',B=>{
       moon(B,-4,42.4,9.31,11.12,0xffefd3,brass)
       moon(B,-5,54.79,2.71,2.26,0xd7a465,warm)
       moon(B,3,42.09,2.95,4.24,0x1b4774,ice)
       moon(B,-13,42.5,1.79,3.1,0x224469,warm)
       for(let n=0;n<8;n++){
         const a=-1.17+n*.463
         const P=(r,x)=>[x,r*s(a),-r*c(a)]
         const R=n===5?4.54:2.15
         bead(B,P(42,5),R,gilt,.33,11)
         bead(B,P(42,6+R*.54),R*.63,light,.93,10)
       }
       for(let u of sides){
         shape(B,[[0,-38,u*4,8,7],[-1,-35,u*12,7,7.5],[0,-28,u*20,6,6.9],[3,-20,u*28,5,4.71],[4,-4,u*33,.24,.32]],X,col,.19,17,9,[gilt,.58,0])
       }
     })
     shell(stage,'月之花座',B=>{
       B.cylinder(0,-44.61,0,12.5,14.68,4.1,0x235071,.24,28)
       B.cylinder(0,-40.5,0,14.34,14,1.45,gilt,.31,28)
       for(let j=0;j<3;j++)ring(B,[0,-41+j*.72,0],14+j*.28,.396,j===1?gilt:light,.8,'y')
       for(let v of sides){
         bead(B,[12*v,-40,0],3.8,brass,.34,16)
         bead(B,[14.68*v,-40,0],2.22,light,.76,14)
       }
     })
     const dream=makePart(stage,'微缩城市',[2,-11,6])
     shell(dream,'银湾 · 小城',B=>{
       B.cylinder(0,-13.89,0,5.7,21.39,8.88,0x19385f,.07,24)
       B.cylinder(0,-5.02,0,21.45,21.45,1.65,brass,.3,24)
       B.cylinder(0,-3.35,0,21.88,19.78,2.45,snow,.06,24)
       B.cylinder(0,-.88,0,19.78,19.78,.88,glass,2,24)
       // A cluster of arcaded houses, lantern belfries, porticos and roofs
       // with projecting eaves. Each block is scaled to its own plot.
       const lit=0xffdd8b,roofBlue=0x255287
       function turret(x,z,r,h,paint,cap,n=8){
         const turn=PI/n
         B.cylinder(x,0,z,r*1.1,r*1.04,1.39,0xbdd2e1,.17,n,turn)
         B.cylinder(x,1.38,z,r,r,h-1.38,paint,.1,n,turn)
         const stories=Math.max(1,Math.floor((h-.1)/3.5))
         for(let f=0;f<stories;f++){
           const y=1.45+f*(h-1.7)/stories
           const high=(h-1.72)/stories
           if(f>0)B.cylinder(x,y-.24,z,r*1.064,r*1.05,.224,gilt,.24,n,turn)
           for(let j=0;j<n;j++){
             const a=tau*j/n,r0=r*c(PI/n),w=r*(n>8?.266:.397)
             const X=x+r0*c(a),Z=z-r0*s(a),k=.198*high
             B.box(X,y+high*.4,Z,.129,high*.49,w,0x103771,.018,a)
             B.box(X+.072*c(a),y+high*.4,Z-.072*s(a),.066,high*.421,w*.596,lit,.84,a)
             B.box(X,y+high*.413,Z,.23,.068,w,gilt,.13,a)
           }
         }
         B.cylinder(x,h-.39,z,r*1.045,r*1.197,.38,brass,.29,n,turn)
         if(cap===1){
           B.cylinder(x,h,z,1.27*r,.86*r,.69,roofBlue,.17,n,turn)
           B.cylinder(x,h+.67,z,.82*r,.82*r,1.34,0x55d9ed,.46,n,turn)
           B.ellipse(x,h+2,z,r*.93,r*.814,r*.93,0x148799,.19,0,15)
           B.cylinder(x,h+2+r*.7,z,.43,.115,1.84,gilt,.5,8)
           bead(B,[x,h+2+r*.7+1.97,z],.29,warm,.89,7)
         }else{
           const capH=cap===2?5.74:2.31
           B.cylinder(x,h,z,r*1.28,r*.74,capH*.27,roofBlue,.05,n,turn)
           B.cylinder(x,h+capH*.266,z,r*.74,.21*r,capH*.72,cap===2?0x0b7995:col,.13,n,turn)
           B.cylinder(x,h+capH*.82,z,r*.374,r*.281,.238,brass,.37,n)
           bead(B,[x,h+capH,z],.43,gilt,.74,8)
         }
       }
       B.cylinder(0,0,0,17.8,17.61,1.13,0x146576,.13,32)
       ring(B,[0,1.26,0],17.43,.26,gilt,.48,'y',50,5)
       for(let j=0;j<8;j++){
         const q=j*tau/8,[x,,z]=hor(q,14.25)
         const h=[6.4,9.48,11.3,6.74,8.53,10.41,8.33,6.88][j]
         turret(x,z,[2.5,2.04,2.28][j%3],h,j%2?white:0xe4eafa,[0,2,1,0,1,0,2,0][j])
         for(let u of sides){
           const [x1,,z1]=hor(q+.226*u,14.34)
           B.cylinder(x1,1,z1,.17,.14,2.81,gilt,.3,7)
           B.ellipse(x1,3.82,z1,.94,1.98,.94,j%2?0x18a682:0x1f8c86,.34,0,9)
         }
       }
       for(let j=0;j<4;j++){
         const q=j*half+PI/4,[x,,z]=hor(q,8.31)
         turret(x,z,2.26,[14.7,12.37,15.2,10.51][j],0xd6ecff,j%2?1:2)
       }
       B.cylinder(0,0,0,6.75,6.44,4.4,pearl,.14,16)
       B.cylinder(0,4.39,0,6.55,6.99,.64,gilt,.28,16)
       B.cylinder(0,4.99,0,6.73,5.4,1.26,roofBlue,.17,16)
       turret(0,0,4.37,19.6,white,1,12)
       for(let j=0;j<8;j++){
         const q=j*PI/4
         B.rod(hor(q,4.94,6.23),hor(q,4.94,15.76),.391,brass,.24,.247,8)
         B.rod(hor(q,4.94,15.76),hor(q,4.94,19.04),.26,white,.58,.054,8)
       }
       B.cylinder(0,27.14,0,.184,.093,4.25,brass,.64,8)
       bead(B,[0,31.41,0],.55,ice,.97)
       ring(B,[0,27.87,0],3.06,.173,warm,.97,'y',28,5)
       for(let j=0;j<33;j++){
         const h=tau*j/33
         B.rod(hor(h,18.62,-.11),hor(h,18.62,1.12),.123,gilt,.34,.12,5)
         B.rod(hor(h,18.62,1.11),hor(h+tau/33,18.62,1.11),.121,white,.3,.121,5)
       }
     })
     spell(dream,[0,-5,0],29.4,gilt,-.246,'y',0)
     motors.push(t=>{dream.rotation.y=t*.152;dream.position.y=-11+1.7*s(.734*t)})
     const star=makePart(crescent,'星之所向',[3,18.52,32.1])
     shell(star,'星轨与金线',B=>{
       ring(B,origin,11.4,.53,gilt,.52,'x')
       for(let n=0;n<8;n++){
         const h=n*tau/8
         B.rod(disk(h,6.24),disk(h,n%2?10.56:14.36),1.38,warm,.95,.18)
       }
     })
     jewelAt(star,[0,0,0],6.43,0xffdb72,0xfe8543)
     star.scale.setScalar(.78)
     motors.push(t=>{star.rotation.x=-t*.28})
     glowAt(star,origin,39,0xffb539,.7)
     spell(crescent,[-15,0,0],42,0xa5fffe,.053,'x',0,.57)
     detail(crescent,'月之铃',B=>{
       for(let n=0;n<5;n++){
         const h=1.99-n*.168,x=1,z=-42*c(h),y=42*s(h),l=7.82+5.63*c(n*1.37)
         B.rod([x,y,z],[x,y-l,z],.18,warm,.89)
         B.ellipse(x,y-l,z,1.21,1.67,1.21,light,.93)
       }
     })
   }
   const dust=76,drift=new Float32Array(3*dust)
   for(let j=0;j<dust;j++){
     const q=2.399963*j,l=18+25*(.5+.5*c(98.18*j))
     drift.set([l*c(q),-28+j/dust*67,l*s(q)],3*j)
   }
   const dots=new T.BufferGeometry()
   dots.setAttribute('position',new T.BufferAttribute(drift,3))
   const stardust=new T.Points(dots,new T.PointsMaterial({size:1.74,map:soft,color:light,depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
   stardust.position.y=height;root.add(stardust)
   const title=names[i]+' · '+id
   root.name=title
   sites.push({i,root,rotor,stage,motors,lights,r,a,kind:i,height,stardust,name:title,center:polar(a,r,height)})
 }
 for(let i=0;i<8;i++)make(i)
 const turn=(i,t)=>rate[i]*t+.06*s(t*.32+.4*i)
 function view(i=0,angle=0,time=0,mode='wide',narrow=0){
   i=(i%8+8)%8
   const {a,r,height,name}=sites[i],close=mode==='close',crown=mode==='high'
   const z=angle+bearing[i]-turn(i,time)
   const span=(close?[139,143,151,151,158,147,160,146]:crown?[134,138,152,141,140,129,144,137]:[224,251,259,239,239,242,258,243])[i]
   const aimY=height+(close?[2,0,0,7,2,3,0,6][i]:crown?-8:-(i===6||i===2?19:14))
   const head=close&&i===0?23:close&&i===4?25:0
   const u=turn(i,time),x=head*c(u),y=-head*s(u)
   const elevation=crown?height+144:close?height+[19,1,-12,66,42,-11,11,-10][i]:height+[24,12,18,49,24,14,15,11][i]
   const delta=span*(1+narrow*[.68,.85,.25,.5,.47,.31,.22,.28][i])
   return {eye:polar(a,r+delta*c(z)+x,elevation,delta*s(z)+y),aim:polar(a,r+x,aimY,y),name,fov:(close?46:crown?54:50)+22*narrow}
 }
 function update(t,cam){
   now.value=t
   night.value=scene.userData.skyCycle?.night||0
   for(const {root,i,rotor,motors,lights,height,stardust} of sites){
     const d=cam.position.distanceToSquared(root.position)
     root.visible=d<2450*2450||cam.position.y>290
     if(!root.visible)continue
     rotor.rotation.y=turn(i,t)
     for(let fn of motors)fn(t)
     for(let [g,k,q] of lights){
       g.visible=d<800*800
       g.material.opacity=k*(.67+.24*s(.91*t+q)+.46*night.value)
     }
     stardust.visible=d<480*480
     stardust.rotation.y=t*.131
     stardust.position.y=height+6.4*c(t*.47+i)
   }
 }
 return {view,update,sites,details,turn}
}
