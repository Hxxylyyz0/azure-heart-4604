// A single orbital causeway around the whole city. All measurements share
// the railway origin and the pavement datum of the municipal street network.
function makeRim(T,scene,{group,region,batch,orb,basic,matte,metal,shape,bush},kit){
 const pi=Math.PI,tau=2*pi,c=Math.cos,s=Math.sin
 const street=0x39465c,navy=0x133755,blue=0x31698c,snow=0xe8f5ff,ink=0x0b1e3c,aqua=0x5ff4ff,yellow=0xffc25a
 const road=2020,track=2043,half=7.8
 const hub=region(0,-870,'四方海堤 · 环城公路与外轨'),quads=[]
 // Road markings lie inside the asphalt shader. In particular, none of
 // the white strokes needs to be lifted above a slab to avoid z fighting.
 const deck=rimAsphalt(T,scene)
 const lampCells=new Map(),mountQueue=[]
 // A single cell is wider than twice the visible nut-and-washer radius.
 // The index contains transforms only. No distant hardware is instantiated.
 function indexMounts(g){
   g.updateWorldMatrix(true,false)
   for(const m of mountQueue){
     m.premultiply(g.matrixWorld)
     const p=new T.Vector3().setFromMatrixPosition(m)
     const grid=Math.floor(p.x/48)+8192*Math.floor(p.z/48)
     if(!lampCells.has(grid))lampCells.set(grid,[])
     lampCells.get(grid).push({m,p})
   }
   mountQueue.length=0
 }
 function finishRoad(g,b){
   b.finish()
   indexMounts(g)
   for(const child of g.children)if(child.material===deck){
     child.name='海堤 · 沥青与防撞墙'
     child.receiveShadow=true
   }
 }
 // A reusable pressed-aluminium casting with a recessed opal lens. The
 // radius of the mast seat is smaller than the cap on both bridge types.
 function shell(top,bottom){
   const pts=[],ii=[]
   for(let [w,h,y,bend,offset] of [bottom,top]){
     const l=w*.5,d=h*.5,k=bend
     for(let [u,v] of [[l-k,-d],[l,-d+k],[l,d-k],[l-k,d],[-l+k,d],[-l,d-k],[-l,-d+k],[-l+k,-d]])
       pts.push(u+offset,y,v)
   }
   for(let i=0;i<8;i++){
     const j=(i+1)%8
     ii.push(i,8+i,8+j,i,8+j,j)
     if(i>0&&i<7)ii.push(0,i,i+1,8,9+i,8+i)
   }
   const o=new T.BufferGeometry()
   o.setIndex(ii)
   o.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   o.computeVertexNormals()
   return o
 }
 const hood=shell([1.23,.389,.123,.103,-.071],[1.519,.54,-.043,.141,0])
 const lens=shell([1.361,.427,-.035,.115,0],[1.134,.339,-.101,.086,-.053])
 const arm=shape('coastArcArm',()=>new T.CylinderGeometry(.68,1,1,6,1,true))
 const shoe=shell([.305,.333,.0,.033,0],[.344,.371,-.073,.043,0]).toNonIndexed()
 shoe.computeVertexNormals()
 function mountingHardware(){
   const sample=new T.Group(),bolts=batch(sample)
   // Curved iron ferrule seated in a dark neoprene isolation ring.
   bolts.pillar(0,-.003,0,.142,.141,.017,0x162733,matte,16)
   bolts.pillar(0,.014,0,.135,.106,.131,0x537080,matte,16)
   bolts.pillar(0,.024,0,.136,.135,.016,0x8a9ba5,matte,16)
   bolts.pillar(0,.138,0,.109,.101,.019,0x294050,matte,16)
   bolts.pillar(0,.157,0,.099,.095,.013,0x99acaf,matte,16)
   // Four passivated studs, each with a washer and two hexagonal facets.
   for(const x of [-.112,.112])for(const z of [-.128,.128]){
     bolts.pillar(x,-.001,z,.028,.027,.004,0x0e2131,matte,10)
     bolts.pillar(x,.003,z,.025,.024,.005,0x9aa5a9,matte,10)
     bolts.pillar(x,.008,z,.021,.021,.017,0x677580,matte,6)
     bolts.pillar(x,.025,z,.021,.017,.004,0xcdd7d6,matte,6)
     bolts.pillar(x,.029,z,.009,.009,.003,0x445460,matte,8)
   }
   // Removable service panel set into the road-facing side of the pole.
   bolts.box(-.086,.347,0,.021,.239,.105,0x142c39)
   bolts.box(-.097,.347,0,.008,.22,.09,0x748994)
   bolts.box(-.102,.328,0,.004,.025,.077,0xe4ad5d)
   for(let a of [.262,.431])bolts.bar([-.1,a,0],[-.105,a,0],.006,0x14242e)
   bolts.finish()
   const geometry=sample.children[0].geometry
   delete geometry.userData.curves
   const steel=new T.MeshPhongMaterial({vertexColors:true,shininess:45,specular:0x798d93})
   const mesh=new T.InstancedMesh(geometry,steel,8)
   mesh.name='海堤 · 路灯锚栓与检修盖'
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.frustumCulled=false
   mesh.receiveShadow=true
   mesh.visible=false
   mesh.count=0
   scene.add(mesh)
   const last=new T.Vector3(1e5,1e5,1e5),slots=[]
   return eye=>{
     if(last.distanceToSquared(eye)<.09)return
     last.copy(eye)
     let count=0,dirty=false
     if(Math.abs(eye.y-7.17)<23){
       const key=Math.floor(eye.x/48)+8192*Math.floor(eye.z/48)
       for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){
         const section=lampCells.get(key+x+8192*z)
         if(!section)continue
         for(let i=0;i<section.length&&count<8;i++){
           const mount=section[i]
           if(mount.p.distanceToSquared(eye)>22.7*22.7)continue
           if(slots[count]!==mount){
             slots[count]=mount
             mesh.setMatrixAt(count,mount.m)
             dirty=true
           }
           count++
         }
       }
     }
     mesh.count=count
     mesh.visible=!!count
     if(dirty)mesh.instanceMatrix.needsUpdate=true
   }
 }
 function lamp(b,x,z,az,small=false){
   const m=small ? .757 : 1,h=small?10.412:12.689
   const ca=c(az),sa=s(az)
   const P=(u,y)=>new T.Vector3(x+ca*u*m,y,z-sa*u*m)
   const fixed=[0,az,0],post=0x536477,shield=0x7e96a0
   const foot=small?7.164:7.174
   b.put(shoe,x,foot,z,1,1,1,0x354b5a,matte,fixed)
   b.pillar(x,foot-.008,z,.094,.063,h-foot-.322,post,matte,10)
   mountQueue.push(new T.Matrix4().makeRotationY(az).setPosition(x,foot,z))
   // The arm is tapered and slopes into a separate collar below the canopy.
   const a=P(0,h-.43*m),q=P(-.978,h-.017),d=q.clone().sub(a)
   const slope=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize())
   const mid=a.lerp(q,.5)
   b.put(arm,mid.x,mid.y,mid.z,.101*m,d.length(),.101*m,post,matte,slope)
   b.pillar(x,h-.54*m,z,.099,.096,.217*m,0x37495e,matte,7)
   const light=P(-1.517,h)
   b.put(hood,light.x,light.y,light.z,m,m,m,shield,matte,fixed)
   b.put(lens,light.x,light.y,light.z,m,m,m,0xfff1cb,deck,fixed)
 }

 // Local x runs away from the city, z across the lanes.
 function feeder(b,start,end,accent,reverse=false){
   let l=end-start,m=(end+start)*.5
   const f=reverse?-1:1,door=reverse?end:start,edge=m+f*4,span=l-8
   b.box(m,4.62,0,l,1.65,10.1,navy)
   b.box(m,5.63,0,l,.69,11.8,snow)
   b.box(m,6.04,0,l,.36,9.54,street,deck)
   for(let side of [-1,1]){
     b.box(edge,6.13,side*5.32,span,.32,1.12,0xb8c8cd)
     b.box(edge,6.618,side*5.68,span,.716,.342,0x748b98,deck)
     b.box(edge,7.035,side*5.68,span,.137,.362,accent,deck)
     b.box(edge,5.43,side*5.91,span,.104,.135,accent,basic)
     for(let x=start+7;x<end-4;x+=21){
       if(Math.abs(x-door)<10.6)continue
       lamp(b,x,side*5.68,-side*pi*.5,true)
     }
   }
   for(let x=start+9;x<end-6;x+=20){
     b.pillar(x,-1,0,2,1.46,4.84,navy,matte,8)
     for(let d of [-1,1])b.bar([x,.7,d*.7],[x,3.96,d*4],.51,snow)
     b.pillar(x,.7,0,2.18,2.18,.3,accent,basic,8)
   }
   // A circular turning bay with a raised planting bed and a walkway to the lobby.
   b.pillar(door,-.8,0,8.7,10.3,5.45,navy,matte,48)
   b.pillar(door,4.65,0,10.5,10.5,.39,accent,basic,48)
   b.pillar(door,5.04,0,10.55,10.55,1.13,snow,matte,48)
   b.pillar(door,6.17,0,8.91,8.91,.069,street,deck,48)
   b.pillar(door,6.237,0,2.906,2.906,.307,0xb9c7ce,matte,48)
   b.pillar(door,6.544,0,2.933,2.91,.084,0x637680,matte,48)
   b.pillar(door,6.628,0,2.746,2.746,.022,0x544135,matte,48)
   b.pillar(door,6.646,0,.185,.093,2.771,0x644a35)
   for(let i=0;i<3;i++){
     const a=i*2.1
     b.bar([door,7.39+.29*i,0],[door+.72*c(a),9.24+.33*i,.72*s(a)],.074,0x493c36)
     bush(b,door+.61*c(a),9.46+.33*i,.61*s(a),3.22)
   }
   for(let i=0;i<23;i++){
     const a=i*2.39996,r=.515+1.555*Math.sqrt(i/23)
     bush(b,door+r*c(a),6.747+.083*c(i),r*s(a),1.072+.209*s(i*.92))
   }
   for(let i=0;i<19;i++){
     let a=i*tau/19
     if(c(a)*f>.65||!reverse&&s(a)<0&&Math.abs(c(a))<.62)continue
     if(Math.abs(s(a))>.48){
       const X=door+c(a)*9.92,Z=-s(a)*9.92
       b.pillar(X,6.146,Z,.218,.201,.116,0x4c5768)
       b.pillar(X,6.253,Z,.153,.136,.784,0x364456)
       b.pillar(X,7.037,Z,.16,.15,.047,0x8d9cac)
       b.pillar(X,7.084,Z,.123,.123,.113,accent,basic)
       b.pillar(X,7.197,Z,.165,.123,.088,0x434e5f)
     }
   }
 }
 function arcade(b,x,hue,txt){
   const cn=document.createElement('canvas');cn.width=1024;cn.height=160
   const g=cn.getContext('2d');g.fillStyle='#0b2846';g.fillRect(0,0,1024,160)
   g.fillStyle='#92f3ff';g.fillRect(0,149,1024,10);g.fillRect(10,9,12,118)
   g.font='600 64px "Microsoft YaHei",sans-serif';g.fillStyle='#fff';g.fillText(txt,78,94)
   g.font='bold 47px Arial';g.fillStyle='#8ff3ff';g.fillText('01   /   PORT    ↑',610,92)
   const map=new T.CanvasTexture(cn);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   const sign=new T.Mesh(new T.PlaneGeometry(11.65,1.82),new T.MeshBasicMaterial({map}))
   sign.position.set(x-.27,12.85,0);sign.rotation.y=-pi/2
   return sign
 }
 for(const [a,bay,lobby,col,title] of [[165,1363,1376.57,0xffbb56,'钢 铁 森 林'],[255,1309,1325.72,0x95daff,'星环观测站']]){
   const g=region(a*pi/180*870,-870,title+' · 跨海大桥'),b=batch(g)
   feeder(b,1205.5,bay,col,true)
   // Bridge the last metres of open water and face the actual lobby.
   // The glazed portal sits outside the facade, with its back keyed into it.
   const steel=a===165, y=6.165, end=lobby+.24, start=bay+9.14
   const span=end-start,m=(end+start)*.5
   b.box(m,y-1.09,0,span,2.18,7,snow)
   b.box(m,y-.495,0,span,.21,7.055,col,basic)
   const deep=steel?4.94:1.83, roof=steel?11.94:10.37
   b.box(lobby+deep*.5,(roof+4.94)*.5,0,deep,roof-4.94,7.29,blue)
   b.box(lobby-.071,7.586,0,.15,2.92,5.26,ink)
   for(let s of [-1,1]){
     b.box(lobby-.18,7.509,1.19*s,.092,2.69,2.31,0x5493b8)
     b.box(lobby-.249,7.712,1.19*s,.11,1.77,1.91,0x113954)
     b.box(lobby-.32,7.74,.23*s,.12,.84,.061,yellow)
     b.box(lobby-.19,7.774,s*2.65,.67,3.29,.42,snow)
     b.box(lobby-.551,7.774,s*2.65,.084,3.21,.18,col,basic)
     b.box(lobby-.01,7.77,s*3.5,.58,3.27,.35,navy)
     for(let j=0;j<6;j++)b.box(lobby-.145,6.55+j*.429,s*3.08,.34,.187,.46,navy)
     const x0=bay+9.915,x1=lobby+.05,z=3.43*s
     b.box((x0+x1)*.5,7.233,z,x1-x0,.124,.156,navy)
     b.box((x0+x1)*.5,6.726,z,x1-x0,.098,.093,col,basic)
     const posts=Math.ceil((x1-x0)/2.1)
     for(let k=0;k<=posts;k++)b.box(x0+(x1-x0)*k/posts,6.716,z,.121,1.14,.136,navy)
   }
   b.box(lobby-.28,9.111,0,.62,.18,5.27,col,basic)
   b.box(lobby-.83,9.43,0,2.7,.362,7.66,snow)
   b.box(lobby-2.19,9.46,0,.144,.093,7.5,col,basic)
   b.box(lobby-.83,9.212,0,1.344,.084,4.92,0xfff8d8,basic)
   if(steel){
     b.box(lobby+1.97,11.991,0,5.86,.31,7.71,navy)
     for(let j=0;j<5;j++)b.box(lobby-.135,9.94+j*.384,0,.44,.177,7.48,j===0?col:snow,j===0?basic:matte)
   }
   for(let z of [-5.6,5.6]){
     b.box(1227,9.38,z,.47,6.32,.46,navy)
     b.box(1227,10.95,z,.48,1.43,.49,col,basic)
   }
   b.box(1227,12.85,0,.48,2,11.85,navy)
   g.add(arcade(b,1227,col,title))
   finishRoad(g,b)
 }
 for(let j=0;j<4;j++){
   const g=region(j*pi*435,1030,'环外联络线 · '+'东北西南'[j]),b=batch(g)
   feeder(b,58,99.2,aqua)
   rimMouth(g,kit,deck)
   // The front and rear doors of the lift serve different storeys.
   // Leave the turning lane clear of the lower frame and the paved shoulder.
   const x=44.89, top=25.47, ground=6.17
   b.box(x,2.58,0,7.36,7.17,9.27,navy)
   b.box(x,17.62,0,6.8,22.96,8.1,blue)
   for(let z of [-4.08,4.08]){
     b.box(x,17.64,z,7.44,22.99,.79,snow)
     b.box(x+3.811,17.64,z,.19,22.64,.36,aqua,basic)
     b.box(x-3.79,17.64,z,.184,22.64,.36,aqua,basic)
   }
   b.box(x,29.12,0,8.26,.61,9.63,snow)
   b.box(x,28.66,0,8.44,.34,9.81,aqua,basic)
   b.box(x,25,0,7.45,.79,9.04,navy)
   b.box(x,24.74,0,7.61,.21,9.18,aqua,basic)
   b.box(48.63,5.78,0,1.22,.77,6.34,snow)
   for(let j of [-1,1]){
     const h=j===1?ground:top
     b.box(x+j*3.46,h+1.28,0,.18,2.64,4.5,navy)
     for(let q of [-1,1]){
       b.box(x+j*3.57,h+1.24,q*1.017,.097,2.48,1.94,0x5786a1)
       b.box(x+j*3.63,h+1.39,q*1.017,.055,1.57,1.62,0x1b4261)
       b.box(x+j*3.68,h+1.24,q*2.06,.34,2.49,.23,snow)
       b.box(x+j*3.87,h+1.24,q*2.06,.08,2.46,.09,aqua,basic)
       b.box(x+j*3.69,h+1.11,q*.19,.089,.53,.08,yellow)
     }
     b.box(x+j*3.68,h+2.57,0,.42,.16,4.39,aqua,basic)
     b.box(x+j*3.93,h+2.86,0,1.16,.357,5.12,snow)
   }
   const a=19.406,d=41.614,m=(a+d)*.5
   b.box(m,24.82,0,d-a,1.3,6,snow)
   b.box(m,24.16,0,d-a,.43,6.09,navy)
   b.box(34.85,11.91,0,1.49,24.22,2.38,navy)
   for(let side of [-1,1]){
     b.box(m,24.53,side*3.01,d-a,.2,.17,aqua,basic)
     b.box(m,26.56,side*2.89,d-a,.145,.15,snow)
     b.box(m,26.18,side*2.89,d-a,.103,.087,aqua,basic)
     b.box(m,25.89,side*2.89,d-a,.13,.124,navy)
     for(let k=0;k<=8;k++)b.box(a+.03+(d-a-.13)*k/8,26.03,side*2.89,.11,1.16,.133,navy)
   }
   finishRoad(g,b)
 }
 // Tessellate in thirty-two sectors with identical vertices across all
 // deck layers. Only the inside parapet is interrupted at the four joins.
 for(let j=0;j<32;j++){
   const a=j*tau/32,span=tau/32,g=group(hub,0,0,0),b=batch(g)
   g.rotation.y=a
   const trimL=j%8===0?Math.asin(17.71/(road-7.60)):0,trimR=j%8===7?Math.asin(17.71/(road-7.60)):0
   function band(r,w,h,y,color,mat=matte,opening=false){
     const u=opening?trimL:0,v=span-u-(opening?trimR:0),n=46
     const id=[r,w,u,v].join(',')
     b.put(shape('band'+id,()=>new T.RingGeometry(r-w/2,r+w/2,n,1,u,v)),0,y,0,1,1,1,color,mat,[-pi/2,0,0])
     if(!h)return
     for(let d of [-1,1]){
       const geo=shape('side'+[id,d,h],()=>{
         const rad=r+d*w/2,m=new T.CylinderGeometry(rad,rad,h,n,1,true,pi/2+u,v)
         if(d<0){const q=m.index.array;for(let z=0;z<q.length;z+=3){const t=q[z];q[z]=q[z+1];q[z+1]=t}for(let z=0;z<m.attributes.normal.array.length;z++)m.attributes.normal.array[z]*=-1}
         return m
       })
       b.put(geo,0,y-h*.5,0,1,1,1,color,mat)
     }
   }
   band(road,15.6,1.5,5.04,navy);band(road,15.72,1.02,6.06,snow)
   band(road,15.6,.16,6.22,street,deck)
   // Symmetric shoulders share the same top level with the two fillets.
   for(const d of [-1,1]){
     const r=road+d*7.60
     band(r,.42,.792,6.976,0x748b98,deck,d<0)
     band(r,.435,.137,7.113,aqua,deck,d<0)
   }
   band(track,7.54,2.3,7.77,navy);band(track,7.7,.47,8.24,snow)
   band(track,7.6,.48,8.72,ink)
   for(let d of [-1,1]){
     band(track+d*2.7,.54,.38,9.1,blue)
     band(track+d*2.7,.42,.09,9.19,0x86eaff,basic)
     band(track+d*3.82,.1,.35,8.29,0x35a8fa,basic)
   }
   for(let i=0;i<40;i++){
     const u=(i+.5)*span/40,x=c(u),z=-s(u)
     const slab=(r,y,w,h,l,color,mat)=>b.box(x*r,y,z*r,w,h,l,color,mat,[0,u,0])
     slab(track,8.78,4.5,.16,1.05,blue)
     if(i%4===2){
       for(const r of [road,track]){
         slab(r,1.62,3.65,5.6,4.24,navy)
         slab(r,.54,4.58,.74,4.94,snow)
         slab(r,1.08,4.63,.38,4.95,aqua,basic)
         for(let d of [-1,1])b.bar([(r+d*1.35)*x,1,z*(r+d*1.35)],[(r+d*(r===road?6:3))*x,r===road?4.2:6.35,z*(r+d*(r===road?6:3))],.69,snow)
       }
        const r=road+7.60
        lamp(b,r*x,r*z,u)
        // A pier cap below the deck, with two separate dark bearing pads.
        slab(road,3.165,12.52,.421,2.369,0x93a7b2)
        for(const d of [-1,1]){
          slab(road+d*4.369,3.45,1.273,.164,1.868,0x304453)
          slab(road+d*7.792,5.522,.218,1.021,.264,0x536d77)
        }
       // The amber marker stays on the outer lip, clear of the lower skirts.
       slab(track+3.764,9.09,.246,.81,2.7,0xffaf40,basic)
     }
   }
   finishRoad(g,b)
   quads.push([g,new T.Vector3(-870+road*c(a+span/2),0,-road*s(a+span/2))])
 }

 // Three fictional guardians. The crowns and light patterns animate locally
 // on top of a shared carriage. Nothing in the city is targeted.
 function guardian(style){
   const root=new T.Group(),base=batch(root),col=[0x6cfcff,0xffbf60,0xb2a0ff][style]
   const top=group(root,0,3,0),crown=batch(top)
   const halo=group(top,2.2,2.5,0),spin=batch(halo)
   base.box(0,.51,0,6.68,.93,14.4,ink)
   base.box(0,1.19,0,6.98,.58,13.52,snow)
   base.box(0,1.74,0,6.46,.65,11.64,navy)
   for(let d of [-1,1]){
     base.box(d*3.52,.93,0,.28,.24,13,col,basic)
     base.box(0,1.03,d*6.92,5.7,.56,1.11,blue,matte,[-d*.31,0,0])
     base.box(0,1.56,d*6.4,4.7,.13,.35,col,basic)
     for(let j=0;j<5;j++){
       base.box(d*3.25,1.74,(j-2)*.72,.23,.41,.43,ink,matte,[-.29,0,0])
       base.box(.58*(j-2),1.63,d*5.9,.34,.14,.41,0xff8839,basic)
     }
     for(let l of [-1,1]){
       base.box(l*2.64,1.85,d*4.9,1.01,.89,2.6,snow,matte,[-d*.19,0,0])
       base.box(l*2.64,2.25,d*4.91,.31,.14,2.38,col,basic,[-d*.19,0,0])
     }
   }
   base.pillar(0,1.9,0,3.19,2.6,.72,snow,metal,16)
   base.pillar(0,2.6,0,2.54,2.54,.26,col,basic,24)
   base.pillar(0,2.85,0,2.71,2.46,.39,ink,metal,16)
   crown.put(orb,0,1.59,0,2.94,1.7,2.45,blue,metal)
   crown.put(orb,-.2,2.14,0,2.87,1.23,2.44,snow)
   crown.put(orb,1.92,2.48,0,1.12,1.16,1.16,col,basic)
   for(let d of [-1,1]){
     crown.box(-.39,1.61,2.02*d,3.43,1.89,1.09,ink,matte,[d*.16,0,.16])
     crown.box(-.82,1.96,2.56*d,2.84,1.4,.48,snow,metal,[d*.16,0,.16])
     crown.box(-.72,1.86,2.83*d,1.96,.31,.1,col,basic,[d*.16,0,.16])
     crown.bar([-1.58,2.14,d*1.53],[-3.1,3.94,d*2.05],.24,blue)
     crown.put(orb,-3.1,3.94,d*2.05,.29,.29,.29,0xff8350,basic)
   }
   const yz=[0,pi/2,0]
   if(style===0){
     // Split lightning lances with a floating energy torus.
     for(let d of [-1,1]){
       crown.box(3.92,2.73,d*1.9,7.37,1.18,.83,ink,metal,[0,0,.16])
       crown.box(4.79,3.23,d*1.96,7.2,.74,.97,snow,metal,[0,0,.14])
       crown.box(5.29,3.05,d*2.47,5.89,.21,.09,col,basic,[0,0,.14])
       for(let j=0;j<3;j++)crown.box(2.07+j*.53,2.39+j*.08,d*2.45,.27,.7,.14,blue,matte,[0,0,-.28])
     }
     spin.hoop(2.23,.36,0,1.14,.13,col,basic,yz)
     spin.hoop(3.21,.36,0,.84,.09,col,basic,yz)
   }else if(style===1){
     for(let d of [-1,1])for(let i=0;i<3;i++){
       const x=-1+i*1.16,z=d*(2.88-i*.39),h=4.58+i*.53
       crown.box(x,h-.79,z,.91,4.23,1.16,navy,metal,[d*.18,0,-.45])
       crown.box(x+.19,h-.48,z+.26*d,.81,3.93,.97,snow,metal,[d*.18,0,-.45])
       crown.box(x+1.08,h+1.29,z+.61*d,.72,.25,.88,col,basic,[d*.18,0,-.45])
     }
     spin.hoop(1.24,.04,0,1.61,.19,col,basic,yz)
   }else{
     halo.position.y=3.21
     for(let i=0;i<6;i++){
       const a=tau*i/6
       spin.box(.76,2.58*c(a),2.58*s(a),2.35,.79,1.33,snow,metal,[a,0,-.34])
       spin.box(1.73,2.32*c(a),2.32*s(a),.78,.9,.55,col,basic,[a,0,-.34])
     }
     spin.hoop(.78,0,0,2.42,.33,ink,metal,yz)
     spin.hoop(1.1,0,0,2.44,.12,col,basic,yz)
     spin.hoop(1.48,0,0,1.66,.085,col,basic,yz)
   }
   base.finish();crown.finish();spin.finish()
    shellDetails(root,style,col)
   return root
 }
 const types=[0,1,2].map(guardian),fleet=[],cars=[]
 for(let j=0;j<24;j++){
    const v=types[j%3].clone()
    v.name=['潮汐双弦','曙光羽阵','星环之眼'][j%3];hub.add(v);fleet.push(v)
 }
 // Four- and six-wheel electric patrols. Road and maglev crews have the same
 // luminous side stripe and shield crest. No through traffic on the long spurs.
 function shellDetails(root,kind,accent){
   const b=kit.batch(root,'巡防舱 · '+['海燕','白浪','星梭'][kind],{cast:true})
   const {steel,pearl,glass,warm}=kit.palette
   for(let d of [-1,1]){
     // Enclosed forward cabins at both ends of the outer-rail carrier.
     b.loft([0,1.25,d*6.42,4.31,2.92,.53],[0,2.11,d*6.21,4.51,2.82,.72],snow)
     b.loft([0,2.105,d*6.21,4.51,2.82,.72],[0,3.16,d*5.82,3.69,1.95,.53],glass,2)
     b.slab(0,3.16,d*5.82,3.89,.267,2.31,.51,snow)
     b.slab(0,3.426,d*5.82,2.47,.229,.54,.132,ink)
     b.box(0,3.565,d*5.83,.57,.158,.65,0x009af0,.94)
     b.box(0,1.408,d*7.92,2.62,.18,.08,navy)
     const fore=d>0?0:pi
     kit.sign(root,'海  堤  巡  防','COAST   /   0'+(kind+1),[0,1.78,d*7.862],1.89,.52,fore)
     b.rod([0,2.14,d*7.625],[0,3.18,d*6.81],.062,navy)
     for(let j of [-1,1]){
       b.rod([j*1.51,2.16,d*7.637],[j*1.32,3.15,d*6.81],.069,pearl)
       b.box(j*.834,3.576,d*5.82,.837,.25,.635,j>0?0x158dff:accent,1.11)
       b.slab(j*2.98,.63,d*4.85,1.04,1.34,3.98,.252,navy)
       b.box(j*1.406,1.825,d*7.729,.44,.19,.131,d>0?0xff7d3e:warm,1,[d*.27,0,0])
       b.rod([j*2.81,1.24,d*6.9],[j*2.81,1.24,d*7.17],.417,ink)
       b.rod([j*2.81,1.24,d*7.16],[j*2.81,1.24,d*7.22],.246,accent,.79)
     }
     for(let k of [-1,1]){
       b.box(-3.53,1.19,4*d+k*.48,.14,.76,.69,pearl)
       b.box(3.53,1.19,4*d+k*.48,.14,.76,.69,pearl)
     }
     b.box(d*3.499,1.51,0,.214,1.16,4.98,navy)
     kit.sign(root,'轨道巡防  •  0'+(kind+1),'OCEAN    /    PATROL',[d*3.62,1.51,0],4.67,.98,d*pi/2)
     for(let j=0;j<6;j++){
       const z=d*(3.11+j*.677)
       b.box(3.598,.672,z,.109,.119,.47,accent,.96)
       b.box(-3.598,.672,z,.109,.119,.47,accent,.96)
     }
   }
   b.finish()
 }
 function patrolModel(kind){
   const root=new T.Group(),b=kit.batch(root,'环海巡逻车',{cast:true})
   const light=[0x34e4ff,0x45a9ff,0x71fff1][kind]
   const {steel,pearl,glass,warm}=kit.palette
   // Hull tapers gradually into the nose. Each has a different roofline.
   const heavy=kind===1,H=heavy?.31:kind===2?.13:0
   b.slab(0,.22,.09,2.21,.31,5.29,.24,ink)
   b.loft([0,.41,.08,2.28,5.35,.27],[0,.886,0,2.47,5.76,.387],navy)
   b.loft([0,.886,0,2.49,5.77,.37],[0,1.186,.22,2.38,5.21,.37],snow)
   b.loft([0,1.186,.24,2.21,4.61,.34],[0,1.99+H,.58,1.93,heavy?3.42:2.87,.32],glass,2)
   b.slab(0,1.988+H,.58,2.03,.155,heavy?3.57:3.01,.28,snow)
   b.slab(0,2.144+H,.63,1.812,.062,2.43,.19,navy)
   b.box(0,2.242+H,-.04,1.52,.115,.36,ink)
   b.box(0,2.322+H,-.04,.63,.124,.356,light,.92)
   b.box(0,.639,-2.826,1.35,.23,.149,ink)
   b.box(0,.91,-2.871,1.38,.059,.112,light,.87)
   b.box(0,.726,2.846,.77,.185,.094,pearl)
   b.rod([0,1.18,-2.085],[0,2+H,heavy?-1.137:-.862],.036,navy)
   for(let d of [-1,1]){
     b.box(d*.555,2.335+H,-.04,.452,.166,.383,d<0?0x008aff:0x40d6ff,1.25)
     for(let i=0;i<3;i++){
       b.box(d*(.746+.106*i),.812,-2.81+.074*i,.102,.14,.12,warm,.98)
       b.box(d*(.734+.105*i),.88,2.859-.069*i,.118,.117,.084,0xff4836,1.2)
       b.box(d*1.242,.97,.82+.18*i,.045,.263,.084,light,.79,[.48,0,0])
     }
     b.rod([d*.842,1.189,-1.979],[d*.662,2.038+H,heavy?-1.121:-.868],.051,snow)
     b.beam([d*1.12,1.181,.034],[d*.964,1.991+H,.309],.107,.112,navy)
     b.beam([d*1.12,1.181,1.601],[d*.948,1.991+H,1.402],.114,.107,snow)
     b.box(d*1.184,.723,-.036,.136,.423,2.26,navy)
     b.box(d*1.241,.526,.001,.106,.071,2.29,light,.69)
     b.box(d*1.233,1.009,-.166,.053,.297,1.664,snow)
     kit.sign(root,heavy?'巡逻  02':'海堤巡防','',[d*1.267,1.008,-.232],1.553,.278,d*pi/2)
     b.rod([d*.993,1.50,-1.232],[d*1.29,1.587,-1.276],.042,ink)
     b.slab(d*1.27,1.555,-1.25,.18,.133,.229,.038,pearl)
     b.slab(d*.77,2.177+H,1.29,.15,.146,.381,.057,pearl)
     if(kind!==0)b.rod([d*.726,2.241+H,1.347],[d*.752,2.71+H,1.729],.031,steel)
     if(kind===2)b.loft([d*.847,1.138,2.44,.26,.64,.065],[d*.805,2.03,2.91,.131,.419,.04],blue)
     for(const z of heavy?[-1.85,1.056,2.147]:[-1.767,1.76]){
       b.rod([d*.854,.465,z],[d*1.25,.465,z],.457,0x081225,0,.457,24)
       b.rod([d*1.25,.465,z],[d*1.295,.465,z],.298,pearl,0,.29,14)
       b.rod([d*1.297,.465,z],[d*1.312,.465,z],.239,navy,0,.239,12)
       b.rod([d*1.313,.465,z],[d*1.318,.465,z],.104,light,.56,.104,10)
       b.arc(d*1.251,.465,z,.529,.066,navy,0,[0,pi/2,0],pi,22,7)
     }
   }
   if(heavy){
     b.slab(0,2.206+H,1.182,1.137,.162,.752,.138,pearl)
     b.cylinder(0,2.361+H,1.172,.375,.326,.213,navy)
     b.cylinder(0,2.574+H,1.172,.338,.338,.076,light,.81)
   }
   b.finish()
   if(typeof touringTrim==='function')touringTrim(T,kit,root,kind,H,light)
   return root
 }
 const cars0=[0,1,2].map(patrolModel)
 for(let i=0;i<56;i++){
   const m=cars0[i%3].clone();m.name='巡逻  /  '+String(i+1).padStart(2,'0')
   cars.push(m);hub.add(m)
 }
 function roadPose(t,i){
   const d=i%2?-1:1,r=road+(i%4<2?1.76:5.24)*d
   const a=d*t*(i%4<2?.00771:.00671)+tau*(Math.floor(i/2)*2+i%2)/56
   return {a,r,d}
 }
 function patrolRoad(t,i,narrow){
   const {a,r,d}=roadPose(t,i),span=1+.41*narrow
   const dr=r-road
   return {eye:kit.polar(a,r+(dr>2.1?-3.72:4.47)*span,9.28+1.22*span,-8.51*d*span),
           aim:kit.polar(a,r,7.49,-.17*d),fov:44}
 }
 function yaw(t,i){return t*.0084+tau*i/24}
 function patrol(t,i,narrow){
   const a=yaw(t,i),span=1+.5*narrow
   return {eye:at((a-.011*span)*870,1173+16*span,13.2+5.5*span),aim:at(a*870,1173,13.43)}
 }
 const showHardware=mountingHardware()
 return {patrol,patrolRoad,crew:{fleet,cars,roadPose,yaw},update(t,cam){
   const cam1=cam.position
   showHardware(cam1)
   for(const [g,mid] of quads)g.visible=cam1.y>295||cam1.distanceToSquared(mid)<9700000
   fleet.forEach((v,i)=>{
     const a=yaw(t,i)
     v.position.set(track*c(a),9.17,-track*s(a));v.rotation.y=a
     const top=v.children[0]
     top.rotation.y=.28*s(.52*t+i)
     top.children[0].rotation.x=i%3===2?t*.83:.18*s(t)
     v.visible=cam1.y<910&&(cam1.x+870-v.position.x)**2+(cam1.z-v.position.z)**2<1300000
   })
   cars.forEach((v,i)=>{
     const {d,r,a}=roadPose(t,i)
     v.position.set(r*c(a),6.23,-r*s(a));v.rotation.y=a+(d===1?0:pi)
    const range=(cam1.x+870-v.position.x)**2+(cam1.z-v.position.z)**2
    v.visible=range<520000
    if(v.visible){
      const trim=v.getObjectByName('近景饰件')
      if(trim){
        trim.visible=range+(cam1.y-7)**2<112*112
        if(trim.visible){
          const spin=-t*(i%4<2?.00771:.00671)*r/.465
          for(const item of trim.children)if(item.name==='滚动车轮')item.rotation.x=spin
        }
      }
    }
   })
 }}
}

// Curved approaches blend into each actual 36 m opening in the inner seawall.
// The wheel track crosses a continuous road, including the 120 mm crown at
// the centre of the throat where the circular carriageway bulges in plan.
function rimMouth(g,kit,deck){
  const b=kit.batch(g,'外环 · 渐展汇入口',{cast:true,receive:true})
  const pave=kit.batch(g,'外环 · 合流车道',{receive:true})
  const {asphalt,navy,snow}=kit.palette,ice=0x5ff4ff
  const count=32,R=12.94,x=99.2,w=4.77
  const cs=Math.cos,sn=Math.sin
  const edge=(s,t,y,off=0)=>[x+(R-off)*sn(t),y,s*(w+R-(R-off)*cs(t))]
  const across=(l,r,wl,wr)=>{
    pave.poly([l,6.222,-wl],[l,6.222,wl],[r,6.222,wr],[r,6.222,-wr],asphalt)
    b.poly([l,3.81,wl],[l,3.81,-wl],[r,3.81,-wr],[r,3.81,wr],navy)
  }
  for(let i=0;i<count;i++){
    const a=i/count*Math.PI/2,c=(i+1)/count*Math.PI/2
    const [l,,p]=edge(1,a,0),[r,,q]=edge(1,c,0)
    across(l,r,p,q)
    for(const s of [-1,1]){
      // Measured from the chord of the main ring, the 0.34 m concrete
      // coping widens to 0.42 m and the two sleeves meet at z=17.71.
      function rib(t,y,k){
        const f=sn(t)**4
        return edge(s,t,y,.91+(k-.91)*(1+.235294*f)-1.092*f)
      }
      function wall(y,h,k,v,tint,light=0,owner=b){
        owner.poly(rib(a,y,k),rib(c,y,k),rib(c,h,v),rib(a,h,v),tint,light,s<0)
      }
      function cap(y,k,v,tint,owner=b){
        owner.poly(rib(a,y,k),rib(a,y,v),rib(c,y,v),rib(c,y,k),tint,0,s<0)
      }
      // The upper edge of the formwork follows the bend. Its outer skirt
      // tapers down to the adjoining precast segment instead of ending as
      // a vertical tab at the tangent point.
      const base=t=>edge(s,t,3.81,-.019*sn(t)**4)
      const skin=(t,y)=>rib(t,y-(y>6.28 ? .228 : .264)*sn(t)**7,1.08+.06*sn(t)**6)
      const panel=(y,h,tint,lit=0)=>b.poly(skin(a,y),skin(c,y),skin(c,h),skin(a,h),tint,lit,s<0)
      b.poly(base(a),base(c),skin(c,5.3),skin(a,5.3),navy,0,s<0)
      panel(5.30,5.39,snow)
      panel(5.39,5.491,ice,.68*(1-sn(a)**24))
      panel(5.491,6.29,0xb8c8cd)
      const curb=(t,k)=>rib(t,6.29-.073*sn(t)**8,k)
      const lip=t=>edge(s,t,6.218,-.012-.454*sn(t)**4)
      b.poly(lip(a),curb(a,.71),curb(c,.71),lip(c),0xb8c8cd,0,s<0)
      b.poly(curb(a,.71),skin(a,6.29),skin(c,6.29),curb(c,.71),0xb8c8cd,0,s<0)
      pave.poly(curb(a,1.08),curb(c,1.08),rib(c,6.976,1.08),rib(a,6.976,1.08),0x748b98,0,s<0)
      pave.poly(rib(a,6.976,.74),rib(c,6.976,.74),curb(c,.74),curb(a,.74),0x748b98,0,s<0)
      wall(6.976,7.113,1.09,1.09,ice,0,pave)
      wall(7.113,6.976,.73,.73,ice,0,pave)
      cap(7.113,.73,1.09,ice,pave)
    }
  }
  across(x+R,112.245,w+R,w+R)
  for(const side of [-1,1]){
    // A sleeve masks the slight difference between the stitched bend and
    // the polygonal chord of the long outer road.
    b.slab(112.318,6.102,side*17.703,.477,.884,.121,.026,0x435b72)
    b.slab(112.318,6.979,side*17.705,.493,.139,.123,.026,0x5c7184)
    b.slab(112.266,3.81,side*17.704,.436,1.261,.147,.024,navy)
    b.slab(112.27,5.048,side*17.706,.468,1.054,.138,.027,0x698392)
  }
  b.finish()
  const surface=pave.finish()
  surface.material=deck
}
// Build in metres in a common city frame. Cars can cross all three batches
// at a merge without also crossing a texture, UV or painted-line boundary.
// Build in metres in a common city frame. Cars can cross all three batches
// at a merge without also crossing a texture, UV or painted-line boundary.
function rimAsphalt(T,scene){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.customProgramCacheKey=()=>'outer-verge-r1'
 mat.onBeforeCompile=shader=>{
   const skin=typeof districtSkins!=='undefined'&&districtSkins.get(scene)
   const stockSet=globalThis.stock
   if(!skin||!stockSet?.surfaces||!stockSet?.relief)return
   skin.attach(shader,['reflection'])
   shader.uniforms.uRimScan={value:stockSet.surfaces}
   shader.uniforms.uRimNormal={value:stockSet.relief}
   const vary='varying vec3 rimWorld; varying vec2 rimLocal;\n'
   shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     rimWorld=(modelMatrix*vec4(position,1.)).xyz;
     rimLocal=position.xz;
   `)
   const head=`
   uniform highp sampler2DArray uRimScan,uRimNormal;
   float rimPeriod(float v,float d){return mod(v+d*.5,d)-d*.5;}
   float rimMark(float v,float w,float blur){
     return (1.-smoothstep(max(0.,w-blur*.52),w+blur*.52,abs(v)))*min(1.,2.*w/blur);
   }
   float rimBlock(vec2 uv,vec2 size,float blur){
     vec2 d=abs(uv)-size;
     return 1.-smoothstep(-blur*.54,blur*.54,max(d.x,d.y));
   }
   float rimLump(float x){return exp(-x*x);}
   `
   shader.fragmentShader=vary+head+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {
     vec2 p=rimWorld.xz+vec2(870.,0.);
     float y=rimWorld.y;
     vec3 eye=districtWorld(normalize(vViewPosition));
     vec3 n=districtWorld(normal);
     float radius=length(p),lane=radius-2020.;
     bool bayLink=radius<1500.;
     bool alongX=abs(p.x)>abs(p.y);
     float x=bayLink?rimLocal.x:max(abs(p.x),abs(p.y))-1900.;
     float z=bayLink?rimLocal.y:(alongX?p.y*sign(p.x):-p.x*sign(p.y));
     float az=abs(z);
     float theta=atan(-p.y,p.x);
     float course=theta*2020.;
     const float per=9.91565181;
     float cameraDist=length(vViewPosition);
     float nearFade=1.-smoothstep(148.,354.,cameraDist);
     float detail=1.-smoothstep(37.,91.,cameraDist);
     float pixel=clamp(length(fwidth(p)),.002,.41);
     float lateral=clamp(fwidth(lane),.002,.283);
     float across=clamp(fwidth(z),.003,.213);
     float jointRun=rimPeriod(course-2.5*per,4.*per);
     float atPost=bayLink?rimPeriod(x-1212.5,21.):x-86.;
     float night=uDistrictTwilight,wet=clamp(uDistrictWet,0.,1.);
     bool feeder=bayLink||(az<17.71&&x<112.25);
     float bay=bayLink?(alongX?1363.:1309.):58.;
     vec2 turn=vec2(x-bay,z);
     bool island=feeder&&length(turn)<8.915;
     vec2 heel=vec2(max(0.,x-99.2),az-17.71);
     float bend=length(heel);
     float turnSin=heel.x/max(.001,bend);
     bool fillet=!bayLink&&x>99.2&&x<113.8&&az<17.71;
     float run=feeder?x:course;
     if(y>9.){
       float rib=.89+.11*sin((rimLocal.x+rimLocal.y)*139.)*detail;
       diffuseColor.rgb=vec3(.64,.671,.67);
       totalEmissiveRadiance+=vec3(1.,.93,.782)*mix(.127,2.09,night)*rib;
     }else if(y>6.207&&y<6.247&&n.y>.61){
       float white=0.,amber=0.,stud=0.,studWarm=0.;
       float rubber=0.,joint=0.,gutter=0.,sideGap=0.;
       float lampPool=0.,overtake=0.;
       float grip=0.;
       if(island){
         float d=length(turn),a=atan(turn.y,turn.x);
         float entry=step(.64,turn.x*(bayLink?-1.:1.)/d);
         float exitRamp=bayLink?0.:step(.77,z/d);
         white=rimMark(d-8.12,.065,pixel)*rimMark(rimPeriod(a*8.12,2.68523),.708,pixel)*(1.-max(entry,exitRamp));
         amber=rimMark(d-3.28,.063,pixel);
         sideGap=min(d-2.93,8.9-d);
         rubber=rimLump((abs(d-5.98)-.86)*3.4);
       }else if(feeder){
         // Curves are offset analytically from the two cast kerbs. Flecks,
         // joints, arrowheads and the give-way teeth are all coplanar.
         float w=across;
         white=rimMark(az-3.95,.075,w)*float(!fillet);
         amber=rimMark(az-.16,.056,w)*(bayLink?1.:1.-smoothstep(107.15,107.21,x));
         float arrow=rimPeriod(x-(bayLink?1214.:93.),23.)*sign(z);
         vec2 ar=vec2(arrow,az-2.04);
         float stem=rimBlock(ar+vec2(.35,0.),vec2(1.1,.09),pixel);
         float tip=rimMark(abs(ar.y)-(.695-ar.x*.48),.091,pixel)*rimBlock(ar-vec2(.879,0.),vec2(.57,.63),pixel);
         white=max(white,max(stem,tip)*float(bayLink||x<99.2));
         if(fillet){
            float t=x-108.4;
            float tooth=max(max(-t,t-1.08),abs(rimPeriod(z-.58,.79))-.269*t);
            white=max(white,(1.-smoothstep(-pixel*.56,pixel*.56,tooth))*float(z>.21&&z<4.12));
         }
         rubber=rimLump((abs(az-2.061)-.821)*3.7);
         sideGap=fillet?bend-12.88:4.89-az;
         joint=bayLink?rimPeriod(x-1214.5,40.):x-87.;
         gutter=rimPeriod(x-75.,19.);
         stud=rimBlock(vec2(gutter,z),vec2(.091,.068),pixel)*detail*float(bayLink||x<105.);
         studWarm=stud;
         lampPool=rimLump(atPost*.266)*rimLump((az-3.84)*.462);
         grip=(1.-smoothstep(.016,.043,abs(rimPeriod(az,2.88))))*.11;
       }else{
         float l=abs(lane);
         float ahead=rimPeriod(course,per);
         float clearRoad=float(lane>0.||az>=17.71);
         float shoulder=rimMark(l-6.86,.072,lateral)*clearRoad;
         overtake=rimMark(l-3.55,.064,lateral)*float(lane>0.||az>=17.71);
         white=max(shoulder,overtake*rimMark(abs(ahead)-per*.5,1.84,pixel));
         amber=rimMark(l-.139,.054,lateral);
         sideGap=7.39-l;
         if(clearRoad<.5)sideGap=max(sideGap,17.71-az);
         joint=jointRun;
         gutter=rimPeriod(course-2.5*per,2.*per);
         float midStud=rimBlock(vec2(ahead,l),vec2(.092,.069),pixel);
         float crossStud=rimBlock(vec2(ahead,l-3.55),vec2(.088,.066),pixel)*clearRoad;
         stud=max(midStud,crossStud)*detail;
         studWarm=midStud*detail;
         float path=abs(abs(l-3.51)-1.756);
         rubber=rimLump((path-.831)*3.41);
         grip=rimMark(l-3.49,.021,lateral)*.155;
         lampPool=rimLump(joint*.215)*rimLump((lane-5.48)*.279);
       }
       if(fillet){
         float face=bend-(13.76+.125*turnSin*turnSin);
         white=max(white,rimMark(face,.074,mix(across,lateral,turnSin*turnSin)));
         sideGap=max(0.,face+.585);
       }
       vec2 st=p*.389;
       vec3 tex=texture(uRimScan,vec3(st,0.)).rgb;
       vec3 relief=texture(uRimNormal,vec3(st,0.)).rgb;
       vec3 wear=texture(uRimScan,vec3(mat2(.83,.558,-.558,.83)*p*.099,1.)).rgb;
       float grit=clamp(1.+2.176*(tex.g-.5)+1.67*(wear.g-.5),.28,1.86);
       float flood=smoothstep(.13,.48,wet*.54+(wear.b-.48)*1.55-.17*(relief.b-.56))*wet;
       float scuff=clamp(.18+.76*tex.g+.61*wear.g,.43,1.);
       float opacity=smoothstep(.33,.473,tex.r*.69+wear.g*.31)*scuff;
       vec3 roadbed=vec3(.057,.066,.078)*grit*(1.-flood*.37);
       roadbed*=1.-.179*rubber-grip;
       // Cut asphalt rectangles with bitumen at the corners. Segment
       // numbers wrap exactly at the city seam, including the last patch.
       if(!island){
         float mended=rimPeriod(run-1.07*per,per*4.);
         float seg=floor((run+.93*per)/(4.*per));
         float rnd=fract(sin(mod(seg,320.)*161.9)*151.87);
         float strip=feeder?z:(lane+mix(-1.,1.,step(.51,rnd))*(1.03+4.33*rnd));
         vec2 bv=abs(vec2(mended,strip))-vec2(1.36+rnd*1.48,.49+rnd*.33);
         float cut=max(bv.x,bv.y)+(tex.r-.5)*.113;
         float seal=rimMark(cut,.024,pixel)*detail;
         roadbed*=1.-.158*(1.-smoothstep(-pixel,pixel,cut))-.4*seal;
         roadbed*=1.-.428*rimLump(sideGap*1.487);
       }
       float paint=clamp(max(white,amber)*opacity,0.,1.);
       roadbed=mix(roadbed,mix(vec3(.716,.726,.697),vec3(.941,.541,.109),step(white,amber))*(.7+.271*grit),paint);
       float shine=0.;
       if(!island&&detail>0.){
         // Steel finger joint and two elastomer strips over each bearing.
         float transverse=feeder?z:lane;
         float saw=.014*sin(transverse*47.1);
         float split=rimMark(joint,.221,pixel)*detail;
         float edge=rimMark(abs(joint)-.109,.069,pixel)*detail;
         float groove=rimMark(joint+saw,.029,pixel)*detail;
         float pins=rimMark(abs(joint)-.127,.014,pixel)*rimMark(rimPeriod(transverse,.312),.014,pixel);
         float lip=rimMark(abs(joint)-.049,.012,pixel)*detail;
         roadbed=mix(roadbed,vec3(.019,.022,.026)*grit,split);
         roadbed=mix(roadbed,vec3(.19,.227,.252)*grit,edge);
         roadbed*=1.-.764*max(groove,pins);
         roadbed+=lip*vec3(.24,.275,.28);
         shine=.121*edge+.054*lip;
         // Recessed slotted rainwater channel, outside the lane stripe.
         float drainSide=sideGap-(feeder ? .471 : .241);
         vec2 drain=vec2(gutter-.965,drainSide);
         float surround=rimBlock(drain,vec2(.59,.171),pixel)*detail;
         float grate=rimBlock(drain,vec2(.526,.121),pixel)*detail;
         float slots=rimMark(rimPeriod(gutter,.082),.026,pixel);
         float spine=rimMark(drainSide,.015,pixel);
         roadbed=mix(roadbed,vec3(.124,.155,.164)*grit,surround);
         roadbed*=1.-.919*grate*slots*(1.-spine);
         shine+=.061*surround*(1.-slots);
         // Retroreflectors have a charcoal bezel and a silver chamfer.
         if(stud>0.){
            float face=feeder?abs(z):min(abs(lane),abs(abs(lane)-3.55));
            float tab=rimMark(face,.042,pixel);
            vec3 cat=mix(vec3(.79,.85,.97),vec3(1.,.55,.086),step(.01,studWarm));
            roadbed=mix(roadbed,mix(vec3(.083,.102,.133),cat*.674,tab),stud);
            totalEmissiveRadiance+=cat*tab*stud*(.031+.518*night);
         }
       }
       diffuseColor.rgb=roadbed;
       vec2 bump=(relief.rg-.5)*.792*(1.-.79*flood)*(1.-.61*paint)*nearFade;
       n=normalize(vec3(bump.x,1.,bump.y));
       normal=normalize(mat3(viewMatrix)*n);
       if(nearFade>.001){
         vec3 ray=reflect(-eye,n);
         float glint=pow(max(0.,dot(uDistrictSun,ray)),mix(28.,84.,flood));
         float fres=pow(1.-clamp(dot(eye,n),0.,1.),4.);
         // At the coast, most of the reflection sees open sky rather than
         // the city. Keep the local probe only in the sharper wet film.
         float altitude=smoothstep(-.14,.849,ray.y);
         vec3 sky=mix(vec3(.399,.479,.637),vec3(.102,.19,.321),altitude);
         vec3 dusk=mix(vec3(.488,.247,.139),vec3(.128,.124,.222),altitude);
         vec3 midnight=mix(vec3(.037,.067,.114),vec3(.008,.012,.039),altitude);
         vec3 env=mix(mix(sky,dusk,night),midnight,uDistrictNight);
         env=mix(env,districtReflection(rimWorld,ray,2.73),.085+.174*flood);
         float coeff=.009+.039*fres+(.063+.149*fres)*flood+shine;
         vec3 shineColor=env*coeff+vec3(1.,.834,.578)*glint*(1.-uDistrictNight)*(.017+flood*.194);
         vec3 soft=vec3(.087,.073,.059)*lampPool*(.421+grit*.46+.45*paint);
         soft+=vec3(.002,.019,.029)*rimLump(sideGap*1.51)*(.42+.471*grit);
         totalEmissiveRadiance+=nearFade*(shineColor+soft*night);
       }
     }else{
       // Weathered fibre cement and a replaceable recessed LED insert.
       float h=y-6.22;
       float joint=rimPeriod(run,per*.5);
       float scroll=run;
       if(fillet){
         scroll=atan(heel.x,max(.0005,-heel.y))*13.12+99.2;
         joint=rimPeriod(scroll,4.17);
       }
       float b=clamp(length(fwidth(rimWorld)),.002,.37);
       vec2 uv=vec2(scroll*.46,y*.66);
       float stone=texture(uRimScan,vec3(uv,4.)).g;
       float corrosion=texture(uRimScan,vec3(uv*2.16,5.)).r;
       float seam=rimMark(joint,.022,b),slab=rimMark(joint,.087,b);
       float tint=clamp(.27+.989*stone+.478*corrosion,.34,1.59);
       float sill=rimMark(h-.104,.037,b);
       float shadow=smoothstep(.01,.634,h);
       vec3 face=mix(vec3(.134,.18,.217),vec3(.31,.368,.392),shadow)*tint;
       face*=1.-.653*seam-.152*slab-.156*sill;
       if(cameraDist<24.&&abs(n.y)<.5&&y<6.973){
         // Countersunk fixings, set back from both ends of each panel.
         float panel=abs(joint);
         vec2 v=vec2(rimPeriod(panel,.952),abs(h-.388)-.225);
         float d=length(v);
         if(panel>.24&&d<.058+b){
           float present=1.-smoothstep(13.,24.,cameraDist);
           float ring=rimMark(d,.028,b);
           float recess=rimMark(d,.022,b);
           float crown=clamp(.51+v.y*sign(h-.388)*21.-v.x*17.,0.,1.);
           float hexagon=max(abs(v.x),dot(abs(v),vec2(.5,.8660254)));
           float socket=rimMark(hexagon,.009,b);
           vec3 bevel=mix(vec3(.031,.048,.059),vec3(.439,.476,.491),crown);
           face=mix(face,vec3(.024,.036,.043),present*ring);
           face=mix(face,bevel,present*recess);
           face=mix(face,vec3(.006,.01,.015),present*socket);
         }
       }
       float marker=rimBlock(vec2(joint-.342,h-.46),vec2(.121,.064),b);
       float glass=rimBlock(vec2(joint-.342,h-.46),vec2(.101,.044),b);
       face=mix(face,vec3(.041,.069,.073),marker);
       vec3 plate=vec3(.967,.422,.037);
       face=mix(face,plate,glass);
       totalEmissiveRadiance+=plate*glass*(.131+.819*night);
       if(y>6.973){
         float strip=rimMark(y-7.042,.022,b)*float(abs(n.y)<.58)*(1.-slab);
         vec3 led=diffuseColor.rgb.r>.55?vec3(1.,.523,.126):vec3(.137,.835,.995);
         face=vec3(.09,.129,.17)*tint*(1.-.654*seam);
         face+=led*strip*.24;
         totalEmissiveRadiance+=led*strip*(.31+1.062*night);
         face+=max(0.,n.y)*vec3(.064,.083,.099);
         if(n.y>.68&&cameraDist<26.){
           float side=feeder?az-5.68:abs(lane)-7.6;
           if(fillet)side=bend-(12.03+1.092*pow(turnSin,4.));
           float groove=rimMark(abs(side)-(feeder ? .123 : .152),.008,b);
           float brushing=sin(side*512.)*(1.-smoothstep(.003,.018,b));
           float closeup=1.-smoothstep(14.,26.,cameraDist);
           face*=1.-closeup*(groove*.53-brushing*.044);
           // Soft contact at the base plate, even when shadow maps cull a
           // far ring behind the driver's camera.
           if((feeder&&!fillet)||(!feeder&&lane>0.)){
             float distanceToPost=feeder?atPost:jointRun;
             vec2 q=max(vec2(0.),abs(vec2(distanceToPost,side))-vec2(.132,.128));
             face*=1.-closeup*.689*rimLump(length(q)*13.);
           }
         }
       }
       diffuseColor.rgb=face;
       if(cameraDist<95.){
         float f=pow(1.-clamp(dot(n,eye),0.,1.),3.);
         totalEmissiveRadiance+=districtReflection(rimWorld,reflect(-eye,n),2.552)*(.018+f*.069)*detail;
       }
     }
   }`)
 }
 return mat
}
