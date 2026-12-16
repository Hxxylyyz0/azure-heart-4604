// Tiny native gardens on wave-cut ledges. One shared geometry per habitat.
function makeGarden(T,scene,ocean){
 const sin=Math.sin,cos=Math.cos,TAU=2*Math.PI,V=T.Vector3,vec=(...p)=>new V(...p)
 const rnd=rng(21360),range=(l,h)=>l+(h-l)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)]
 const polar=(x,y,z,r,a)=>vec(x+cos(a)*r,y,z+sin(a)*r)
 const clock={value:0}
 const planter=typeof bayUnderstorey==='function'?bayUnderstorey(T,scene):null
 const stone=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 stone.userData.coast='stone'
 stone.onBeforeCompile=p=>{
   p.vertexShader='varying vec3 shoreLocal;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n shoreLocal=position;')
   p.fragmentShader='varying vec3 shoreLocal;\n'+p.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 q=shoreLocal;
     float rock=sin(dot(vec3(1.76,.317,1.1),q))+.54*cos(dot(vec3(2.3,-.18,4.8),q))+.31*sin(dot(q,vec3(9.,.45,14.)));
     float grit=.44*sin(3.*rock+dot(vec3(31.,9.2,-12.),q))+.46*cos(dot(q,vec3(12.3,-9.1,-22.1)));
     float salt=smoothstep(.23,.61,q.y+.062*rock+.037*grit);
     diffuseColor.rgb*=mix(vec3(.42,.54,.55),vec3(.91,.91,.94),salt);
     float moss=smoothstep(.86,1.63,q.y+.19*rock+.061*grit);
     if(vColor.g>vColor.b*1.26)diffuseColor.rgb*=vec3(.81,.86,.91)*(.77+.22*rock+.09*grit);
     else diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.091,.14,.061),moss*.71);
   `)
 }

 const petals=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 petals.onBeforeCompile=sh=>{
   sh.uniforms.tideWind=clock
   sh.vertexShader='uniform float tideWind; attribute float flex;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float beat=tideWind*2.35+position.x*1.33-position.z*.9;
    float ripple=sin(beat)*.7+sin(beat*1.74+tideWind*.3)*.3;
    transformed.x+=flex*(.025+.071*ripple);
    transformed.z+=flex*.036*cos(beat*1.07);
    transformed.y-=2.1*smoothstep(93.,129.,distance(cameraPosition,modelMatrix[3].xyz));
   `)
   if(globalThis.stock?.canopies){
     sh.uniforms.shoreLeaf={value:globalThis.stock.canopies}
     sh.vertexShader='attribute vec3 specimen; varying vec3 vein;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       vein=specimen;
     `)
     sh.fragmentShader='uniform sampler2D shoreLeaf; varying vec3 vein;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       float arc=vein.x*(.136+.14*sin(vein.y*3.141592));
       float rib=1.-smoothstep(.0,.069,abs(vein.x));
       vec2 offset=vec2(arc,.127+.719*vein.y);
       vec3 mottling=texture2D(shoreLeaf,.25*(vec2(1.5,0.)+offset)).rgb;
       if(vein.z>.5&&vein.z<1.5){
         diffuseColor.rgb*=clamp(1.45*mottling.g,.39,1.26)*(.85+.34*rib);
         diffuseColor.rgb+=vec3(.029,.047,.011)*rib;
       }else if(vein.z>1.5){
         float veins=sin(28.*vein.x+1.7*vein.y+1.21*mottling.g);
         diffuseColor.rgb*=.84+.071*veins+.24*mottling.g;
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.27,.041),.48*(1.-smoothstep(.0,.37,vein.y)));
       }
     `)
   }
 }
 // Vertex lighting at the root, fold and tip gives the petals and blades
 // distinct silhouettes against the darker foliage, even without shadow maps.
 function patch(){
   const pos=[],col=[],weights=[],specimens=[],ix=[],tint=new T.Color()
   function vertex(p,c,shade=1,bend=0,u=0,v=0,type=0){
     specimens.push(u,v,type)
     tint.set(c)
     pos.push(p.x,p.y,p.z)
     col.push(tint.r*shade,tint.g*shade,tint.b*(.15+.85*shade))
     weights.push(bend)
     return weights.length-1
   }
   function tri(a,b,c){ix.push(a,b,c)}
   function quad(a,b,c,d){ix.push(a,b,d,b,c,d)}
   function mesh(mat){
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
     g.setAttribute('color',new T.Float32BufferAttribute(col,3))
     if(mat===petals)g.setAttribute('flex',new T.Float32BufferAttribute(weights,1))
     if(mat===petals)g.setAttribute('specimen',new T.Float32BufferAttribute(specimens,3))
     g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
     return new T.Mesh(g,mat)
   }
   return {v:vertex,tri,quad,mesh}
 }
 const rock=new T.IcosahedronGeometry(1,1).attributes.position
 function form(type){
   const base=patch(),garden=patch(),group=new T.Group()
   const blooms=[[0xffca19,0xffe631,0xffa113],[0xff5582,0xff9fbc,0xff86ba],[0xa478ff,0x827dff,0xc4b1ff]][type]
   const greens=[0x638735,0x7c9e39,0x549154,0x9ca850,0x397141,0x697f41]
   const height=[1.68,1.46,1.32][type]
   const rad=[3.8,3.45,3.65][type],rise=r=>height-.48*r*r/(rad*rad)
   function mass(x,y,z,rx,ry,rz,color,angle=0,leaf=false){
     const C=cos(angle),S=sin(angle)
     let tone
     for(let i=0;i<rock.count;i+=3){
       if(i%12===0)tone=range(.91,1.1)
       for(let k=i;k<i+3;k++){
         const u=rock.getX(k)*rx,w=rock.getZ(k)*rz,v=rock.getY(k)
         const ao=leaf?.65+.56*v:Math.min(1,.41+.48*(y+ry*v))
         const relief=.99+.091*sin(u*4.56+w*5.91+angle*3.+v*3.76)+.054*cos(v*8.4-u*2.-w*4.2)
         const p=vec(x+(C*u+S*w)*relief,y+ry*v*relief,z+(-S*u+C*w)*relief)
         const n=base.v(p,color,ao*tone)
         if(k===i+2)base.tri(n-2,n-1,n)
       }
     }
   }
   // Several strata of slanted slate with a little green on the upper lip.
   const N=19
   const profile=Array.from({length:N},()=>[range(.98,1.10),range(.95,1.16),range(.8,1.12)])
   for(let i=0;i<N;i++){
     function column(j){
       const a=j*TAU/N,[r,w,v]=profile[j%N]
       const p=(f,y)=>vec(rad*f*cos(a),y,rad*f*sin(a)*1.07)
       return [p(1.34*r,-1.65),p(1.18*w,.18*v),p(1.07*r,(height-.60)*v),p(.86*r,rise(.86*r*rad)),p(.52,rise(.52*rad)),p(0,height)]
     }
     const a=column(i),b=column(i+1),c=pick([0x808e97,0xa4a797,0x7c8e9b,0x728898])
     const tints=[0x324958,c,0x78815e,pick(greens),0x739944]
     for(let j=0;j<5;j++){
       const shade=range(.85,1),l=j<2?.52:.83
       const m=base.v(a[j],tints[j],shade*l),n=base.v(a[j+1],tints[j],shade)
       const o=base.v(b[j],tints[j],shade*l)
       if(j===4)base.tri(m,n,o)
       else base.quad(m,n,base.v(b[j+1],tints[j],shade),o)
     }
   }
   for(let j=0;j<46;j++){
     const a=j*2.4,r=range(.91,1.43)*rad,y=r<rad?.69:-.09
     mass(r*cos(a),y,r*sin(a),range(.53,1.6),range(.48,1.36),range(.5,1.16),pick([0x728b9e,0x96a4a3,0x7b889d,0xbbb7a1]),a)
   }

   // Every broad leaf folds at the midrib. Arc-length UVs keep the
   // mottling and veins attached while the flower sways in the breeze.
   function blade(origin,tip,width,tone,hole,weight,curve){
     const d=tip.clone().sub(origin)
     const across=vec(-d.z,0,d.x).normalize()
     const span=d.length()
     let last
     for(let j=0;j<=4;j++){
       const t=j/4
       const p=origin.clone().lerp(tip,t)
       const fold=sin(t*Math.PI)
       p.y+=span*curve*fold
       const w=width*(.021+Math.pow(fold,.74)*(1.16-.27*t))
       const row=[]
       for(let k=-1;k<=1;k++){
         let q=p.clone().addScaledVector(across,k*w)
         q.y-=w*.24*Math.abs(k)
         row.push(garden.v(q,tone,(.31+.78*t)*(k===0?1.07:.89),hole+weight*t,k,t,1))
       }
       if(last)for(let k=0;k<2;k++)garden.quad(last[k],last[k+1],row[k+1],row[k])
       last=row
     }
   }
   const bed=planter?.(),prev=rng(46044+type),drift=(a,b)=>a+prev()*(b-a)
   // Cluster the shrubs in a windbreak on the highest side of each reef.
   function clump(x,h,z,r,rich){
     mass(x,h-.08,z,r*.78,r*.43,r*.79,0x31553c,.15,true)
     for(let j=0;j<11;j++){
       const a=j*2.4,R=(1-j*.061)*r*.68
       const xx=x+R*cos(a),zz=z+R*sin(a)
       const y=(.16+.043*j)*r
       mass(xx,h+y*.21-.1,zz,r*.41,r*.23,r*.37,pick(rich),a,true)
       const tile=j%3===0?1:j%3===1?8:9
       bed?.grow(xx,h-.13,zz,a,1.54*r,(1.08+y)*r,drift(.09,.53),tile,.92,1.21,1.39)
       if(j%2===0)bed?.grow(xx,h-.11,zz,a+1.54,r*1.49,r*.91,drift(.19,.7),14,.98,1.19,1.24)
     }
     for(let j=0;j<56;j++){
       const a=j*2.4,rr=range(.22,.99),R=rr*r,x0=x+R*cos(a),z0=z+R*sin(a)
       const tint=pick(rich),p=vec(x0,h-.08,z0)
       const tip=polar(x0,h+(.81-rr*.38)*r*drift(.52,1.29),z0,r*.29,a)
       blade(p,tip,r*drift(.044,.112),tint,0,.32,.24)
     }
   }
   // Keep an open, lower meadow toward the railway.
   for(let j=0;j<6;j++){
     const a=j*.74-2.82,r=range(1.96,2.98)
     clump(cos(a)*r,rise(r),sin(a)*r,range(.64,1.18),[0x25613d,0x428442,0x569044,0x789d47])
   }
   for(let j=0;j<118;j++){
     const a=j*2.4,r=range(.24,rad*.95)
     const p=polar(0,rise(r)-.09,0,r,a),h=range(.26,.68)
     for(let k=0;k<3;k++)bed?.grow(p.x,p.y,p.z,k*2.4+a,1.87*h,1.1*h,drift(.15,.6),j%4===1?14:6,.93,1.03,1.18)
     for(let j=0;j<11;j++){
       const angle=range(0,TAU),u=cos(angle),v=sin(angle)
       const o=p.clone().add(vec(.13*u,0,.13*v)),end=o.clone().add(vec(range(.15,.4)*u,range(.65,1.25)*h,range(.15,.4)*v))
       const w=range(.007,.022),c=pick(greens),m=o.clone().lerp(end,.54);m.y+=.05
       const x=garden.v(vec(o.x-v*w,o.y,o.z+u*w),c,.42)
       const b=garden.v(vec(o.x+v*w,o.y,o.z-u*w),c,.42)
       const l=garden.v(vec(m.x-v*w*.75,m.y,m.z+u*w*.75),c,.88,h*.3)
       const n=garden.v(vec(m.x+v*w*.75,m.y,m.z-u*w*.75),c,.88,h*.3)
       garden.quad(x,b,n,l)
       garden.tri(l,n,garden.v(end,c,1.2,h))
     }
   }
   function flower(p,H,r,c,axis){
     const central=c===0xfffcec||type!==0?0xffc01a:0x733710
     const end=p.clone().add(vec(range(-.18,.18),H,range(-.19,.19)))
     const u=vec(axis.z,0,-axis.x).normalize(),v=axis.clone().cross(u)
     for(let j of [0,1]){
       let q=(j===1?v:u).clone().setY(0).normalize()
       const shift=(x,w)=>x.clone().addScaledVector(q,w)
       garden.quad(garden.v(shift(p,-.014),0x1a593a),garden.v(shift(p,.014),0x1a593a),
         garden.v(shift(end,.012),0x46a23d,1,H),garden.v(shift(end,-.012),0x46a23d,1,H))
       const b=p.clone().lerp(end,.55),tip=b.clone().addScaledVector(q,-.39*H)
       tip.y+=H*.19
       const tone=pick(greens)
       blade(b,tip,.074*H,tone,H*.49,H*.31,.22)
     }

     const count=type===0?11:7
     function ring(a,d,e,col,light,mode=0,x=0,t=0){
       const b=end.clone().addScaledVector(u,r*d*cos(a)).addScaledVector(v,r*d*sin(a)).addScaledVector(axis,e*r)
       return garden.v(b,col,light,H,x,t,mode)
     }
     const heart=ring(0,0,.208,central,1.04)
     for(let j=0;j<count;j++){
       const a=j*TAU/count,d=Math.PI/count
       const size=range(.87,1.12)
       const inner=type===0?.346:.217
       garden.tri(heart,ring(a-d,inner,.092,central,.63),ring(a+d,inner,.092,central,.63))
       let last
       const skew=drift(-.29,.3)
       for(let i=0;i<=4;i++){
         const t=i/4,s=sin(t*Math.PI)
         const row=[]
         for(let k=-1;k<=1;k++){
           const theta=a+d*(.16*t+k*(1.35-.47*t)*(.38+.66*s))
           const radial=inner*.61+(size-inner*.61)*t-.09*t*t*Math.abs(k)
           const height=.08+.054*s+.073*Math.abs(k)*s+(.17+skew)*t*t
           row.push(ring(theta,radial,height,c,(.53+.56*t)*(k===0?1.02:.87),2,k,t))
         }
         if(last)for(let k=0;k<2;k++)garden.quad(last[k],last[k+1],row[k+1],row[k])
         last=row
       }
       // The granular heart sits above the folded baselines of the petals.
       for(let k=0;k<3;k++){
         const turn=a+.98*k,span=inner*(.24+.24*k)
         const height=.23-.041*k
         const petal=k===0?0x8b490e:0xffb722
         garden.tri(ring(turn-.23,span-.045,height-.03,central,.82),ring(turn+.21,span+.041,height-.03,central,.88),ring(turn,span,height+.042,petal,1.1))
       }
     }
   }
   for(let k=0;k<14;k++){
     const a=k*2.4,d=range(.5,rad*.79),x=cos(a)*d,z=sin(a)*d
     const col=k%4===0?0xfffcec:pick(blooms)
     const size=col===0xfffcec?.56:range(.71,1.28)
     for(let j=0;j<6;j++){
       const p=polar(x,0,z,range(.06,.72),j*2.4+k)
       p.y=rise(Math.hypot(p.x,p.z))-.06
       flower(p,size*range(.66,1.18),size*range(.15,.22),col,vec(range(-.89,.44),range(.51,1.05),range(.3,.98)).normalize())
     }
   }
   const land=base.mesh(stone),detail=garden.mesh(petals)
   // A short fringe of salt-tolerant plants follows the actual tessellated
   // shelf, even where a stone projects above the ground between two strata.
   if(bed){
     const pos=land.geometry.attributes.position.array,idx=land.geometry.index.array
     function tideLedge(x,z){
       let high=-1
       for(let j=0;j<idx.length;j+=3){
         const a=idx[j]*3,b=idx[j+1]*3,c=idx[j+2]*3
         const x1=pos[a],z1=pos[a+2],dx=pos[b]-x1,dz=pos[b+2]-z1,ux=pos[c]-x1,uz=pos[c+2]-z1
         const det=dx*uz-ux*dz
         if(Math.abs(det)<1e-6)continue
         const u=((x-x1)*uz-(z-z1)*ux)/det
         if(u<0.||u>1.)continue
         const v=((z-z1)*dx-(x-x1)*dz)/det
         if(v<0.||u+v>1.)continue
         high=Math.max(high,pos[a+1]*(1-u-v)+pos[b+1]*u+pos[c+1]*v)
       }
       return high
     }
     for(let j=0;j<465;j++){
       const a=j*2.3999632,d=rad*(j%3===0?drift(.69,1.27):Math.sqrt(prev())*.91)
       const x=cos(a)*d,z=sin(a)*d,y=tideLedge(x,z)
       if(y<.54||y>rise(d)+.24)continue
       const h=drift(.17,.41)*(.95+.18*cos(3*a+d*1.84))
       const tile=j%4===0?14:j%9===0?7:6
       for(let k=0;k<3;k++)bed.grow(x,y-.039,z,a+k*2.4,h*drift(1.19,2.02),h,drift(.04,.46),tile,1.11,1.14,1.02)
     }
   }

   land.receiveShadow=true;land.castShadow=true
   group.add(land,detail)
   bed?.plant(detail,'潮间带 · 海冬青与滨草')
   return group
 }
 const templates=[form(0),form(1),form(2)],reefs=[]
 for(const [u,d] of makeGarden.sites){
   const root=templates[reefs.length%3].clone()
   root.position.copy(at(u,d));root.rotation.y=u/R+range(-.28,.28)
   root.scale.setScalar(reefs.length===0?1:range(.69,1.05))
   root.name='潮间花园';scene.add(root)
   reefs.push({root,u,d})
 }
 // Each butterfly has a pair of independently hinged, two-lobed wings.
 const outline=patch(),navy=0x243052

 const point=(x,z,c,h=.007,s=1)=>outline.v(vec(x,h,z),c,s)
 const edge=[
   [.007,-.054],[.107,-.107],[.174,-.132],[.221,-.116],[.224,-.083],[.213,-.049],
   [.199,-.025],[.178,-.007],[.144,.01],[.149,.026],[.167,.068],[.162,.091],
   [.139,.111],[.117,.125],[.093,.131],[.071,.132],[.053,.118],[.034,.092],
   [.015,.057],[.006,.042]
 ]
 // Two lobes, a broken dark margin and a vein along every radial cell.
 const contour=new T.CatmullRomCurve3(edge.map(([x,z])=>vec(x,0,z)),false,'catmullrom',.38)
 const rows=[],width=10
 for(let i=0;i<=68;i++){
   const t=i/68,P=contour.getPoint(t),pulse=.55+.45*cos(2.65*i),swell=Math.sin(i*.241)
   const row=[]
   for(let j=0;j<=width;j++){
     const r=[.014,.16,.32,.49,.61,.73,.81,.86,.9,.944,1.][j]
     const x=.006+r*(P.x-.006),z=P.z*r
     const hue=j===width?navy:j===9?0x31303b:j===8?pulse>.62?0xffebb2:0x473323:j===7?0x3c2e2b:j===6?0xffcd57:0xfff5cb
     const h=.014*r*(1.-r)+.0022*swell*r
     row.push(point(x,z,hue,h,.48+.52*Math.min(1,r*2.3)))
     if(i&&j){
       const last=rows[i-1]
       outline.quad(last[j-1],last[j],row[j],row[j-1])
     }
   }
   rows.push(row)
   if(i%5===2){
     const line=(r,w)=>point(.008+r*P.x+w,P.z*r-w,0x4c3834,.006)
     outline.quad(line(.055,-.0008),line(.84,-.00135),line(.84,.00135),line(.055,.0008))
   }
 }
 const fore=point(.005,-.074,navy),rear=point(.003,.089,navy)
 for(let k=0;k<6;k++){
   const a=k*TAU/6,b=(k+1)*TAU/6
   const p=point(.012*cos(a),.013,navy,.011*sin(a)),q=point(.012*cos(b),.013,navy,.011*sin(b))
   outline.tri(p,fore,q);outline.tri(q,rear,p)
 }
 outline.tri(fore,point(.051,-.126,navy,.019),point(.054,-.125,navy,.019))
 const wings=new T.InstancedMesh(outline.mesh().geometry,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),20)
 const rig=new T.Object3D(),pivot=new T.Object3D()
 wings.frustumCulled=false;scene.add(wings)
 const colors=[0xfff332,0xfffdfa,0xffee37,0xffad42,0xfffaf8,0x57dfef,0xff9169,0xffef76,0xfffdf5,0xffbd52]
 for(let i=0;i<20;i++)wings.setColorAt(i,new T.Color(colors[i>>1]).multiplyScalar(i<6?1.5:1.06))
 // A small, broken collar of white water follows the actual sea surface.
 const surfGeo=new T.BufferGeometry(),surfPos=new T.Float32BufferAttribute(new Float32Array(96*3*3),3)
 surfGeo.setAttribute('position',surfPos)
 const surf=new T.Mesh(surfGeo,new T.MeshBasicMaterial({color:0xe8ffff,transparent:true,opacity:.84,depthWrite:false,side:T.DoubleSide}))
 surf.frustumCulled=false;scene.add(surf)
 function wash(t,root){
   const a=root.rotation.y,scale=root.scale.x
   for(let i=0;i<96;i++){
     const b=i*TAU/96+a*.03,turn=b*9+2*t
     const r=scale*(4.84+.32*cos(turn)+.26*sin(4.7*i-t*1.7)),x=root.position.x+r*cos(b),z=root.position.z+r*sin(b)
     const y=ocean.surface(x,z,t)+.052
     const w=scale*(.36+.30*sin(turn*1.74)),d=scale*(.085+.084*sin(8*b+t*2.9))
     surfPos.setXYZ(i*3,x-w*sin(b),y,z+w*cos(b))
     surfPos.setXYZ(i*3+1,x+w*sin(b)*.36,y,z-w*cos(b)*.36)
     surfPos.setXYZ(i*3+2,x+d*cos(b),y+.018,z+d*sin(b))
   }
   surfPos.needsUpdate=true
 }
 return (t,cam)=>{
   clock.value=t
   let near=null,distance=89
   for(const reef of reefs){
     const {root}=reef
     const d=cam.position.distanceTo(root.position)
     root.visible=d<225
     if(!root.visible)continue
     root.position.y=-4*clamp((d-156)/68,0,1)
     root.children[1].visible=d<130
     if(d<distance){near=reef;distance=d}
   }
   surf.visible=distance<49
   wings.visible=!!near
   if(!near)return
   const {u,root}=near,X=root.position.x,Z=root.position.z,S=root.scale.x
   if(surf.visible)wash(t,root)
   const C=cos(u/R),D=sin(u/R)
   for(let i=0;i<10;i++){
     const a=t*(.57+.055*i)+i*2.39,b=t*1.87+i*14,c=t*(27+i*.71)+i*3.5
     // Three pale butterflies lift from the near rim a moment before the swarm.
     const early=i<3,swarm=(t-26.2)*.54+(u-174)*.312
     const flight=Math.pow(.5+.5*cos(swarm+i*.143+sin(b*.26)*.32),2.3)
     const rise=flight*(early?2.95+.62*cos(i*2.2):1.5+1.38*sin(i*2.5))
     const x=early?(i-1)*1.59+.74*cos(a)-1.8*flight:2.16*cos(a)+.65*sin(b)
     const z=early?1.71+.65*sin(b)+2.85*flight:2.45*sin(a)+.47*cos(b)
     rig.position.set(X+S*(C*x+D*z),S*(3.24+.45*sin(b)+.22*cos(c*.32))+rise,Z+S*(C*z-D*x))
     rig.rotation.set((early?.37:.17)*sin(b),Math.PI-a,.26*sin(a*2),'YXZ')
     rig.scale.setScalar((early?.84+.085*cos(i*2):.56+.12*cos(i*.73))*clamp((89-distance)/24,0,1))
     rig.updateMatrix()
     for(let side of [-1,1]){
       pivot.scale.z=side
       pivot.rotation.set(0,side===1?0:Math.PI,.43+.79*sin(c)+side*.04*cos(b),'YXZ')
       pivot.updateMatrix();pivot.matrix.premultiply(rig.matrix)
       wings.setMatrixAt(i*2+(side+1)/2,pivot.matrix)
     }
   }
   wings.instanceMatrix.needsUpdate=true
 }
}
makeGarden.sites=[[174,18],[391,-17],[790,22],[1170,21],[1448,-17],[1910,18],[2240,-16],[2640,22],[3230,18],[3570,-18],[3880,19],[4200,21],[4630,-18],[5170,20]]
