// Tidal Air Post. The roof survey and both flight and docking tests live
// alongside this module. All clocks are functions of city time, even on seek.
function makeAirPost(T,scene,studio){
 const {group,batch,vec}=studio,V=T.Vector3,PI=Math.PI,TAU=2*PI,S=Math.sin,C=Math.cos
 const stage=group(scene,'潮汐邮政 · 屋顶邮路')
 const signs=[-1,1],wrap=a=>a-TAU*Math.floor((a+PI)/TAU)
 const smooth=(a,b,v)=>{let k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}
 const milk=0xfff2cd,ivory=0xfffcf0,brass=0xefaf49,bronze=0x955129,wood=0x9d492b,
       navy=0x173351,sea=0x155569,steel=0x577991,pearl=0xccdfdc,slate=0x31516b,
       ink=0x081e39,glass=0x134669,teal=0x48ffdc,lamp=0xffe193,coral=0xff5a3d
 // Surveyed penthouses. Tower index, local heading, global XYZ, support
 // spacing and finished roof thickness in the static district generator.
 const sites=[
  [12,-.457989896,-375.90333,64.29154,246.25082,23.357,27.544,.5,'浮光里'],
  [221,.356679405,178.33623,92.87715,-387.24832,24.982,27.141,.5,'晨星港'],
  [251,.758715148,-129.40215,43.38833,-702.09336,21.654,22.035,.72,'海风学舍'],
  [44,1.427192611,-791.28914,53.33950,-544.33868,22.039,27.990,.72,'北辰街'],
  [297,1.473397920,-770.76200,50.74719,-1015.66336,18.786,23.931,.72,'千帆湾'],
  [361,2.258684643,-1581.41345,129.15906,-865.68537,24.424,28.430,.72,'蓝岸书局'],
  [123,2.866936708,-1305.10417,55.91967,-125.80421,16.329,26.415,.5,'树心西街'],
  [129,3.503888756,-1292.82752,46.46846,163.67273,20.362,27.330,.5,'青穹里'],
  [150,3.917267534,-1228.40222,88.22900,351.49943,22.183,30.538,.72,'南潮庭'],
  [499,4.424383807,-1189.89551,106.34390,1071.55390,25.201,26.920,.5,'星砂码头'],
  [139,4.586252855,-945.73275,45.28480,597.21734,19.550,26.976,.72,'候鸟街'],
  [570,5.401136183,-188.35067,106.59156,828.01597,24.975,25.911,.72,'珊瑚巷'],
  [397,2.853930652,-1944.45844,129.15704,-317.89826,20.999,26.652,.72,'长昼工坊'],
  [427,3.238783869,-2034.15020,76.83731,115.47802,18.614,22.468,.5,'西岬灯街']
 ].map(([tower,a,x,y,z,w,d,roof,name],i)=>({
   i,tower,a,w,d,roof,name:name+'邮台',position:vec(x,y+7.32,z),fish:!!(i&2)
 }))
 // End heights, middle rise, lateral bow, second harmonic, top speed,
 // despatch offset, paint and the clear viewing azimuth at either landing.
 const services=[
   [107,148,-39,52,17,14,.213,0xe04732,1.02,-2.29],
   [133,167,19,-61,26,31,.614,0x007896,1.28,-2.51],
   [142,196,9,26,-33,13,.385,0x0b8496,1.1,-1.99],
   [119,142,11,-115,-12,24,.538,0x3653bf,1.13,-2.32],
   [163,166,-14,-44,35,14,.82,0xea772f,1.19,-2.41],
   [149,173,6,132,29,32,.99,0xb74a3d,1.17,-2.24],
   [238,217,39,248,-31,13,.011,0x3657a3,1.12,-2.26]
 ]
 const routes=services.map(([a,b,h,bow,sway,speed,shift,paint,c0,c1],i)=>{
   const p=sites[2*i],q=sites[2*i+1],fish=p.fish
   const delta=q.position.clone().sub(p.position);delta.y=0
   const length=delta.length(),heading=Math.atan2(-delta.x,-delta.z)
   const side=vec(-delta.z,0,delta.x).normalize()
   const lateral=u=>bow*S(PI*u)+sway*S(TAU*u)
   const offset=u=>-Math.atan2(PI*(bow*C(PI*u)+2*sway*C(TAU*u)),length)
   const height=u=>mix(a,b,u)+h*S(PI*u)
   const samples=[0],N=160
   for(let n=1;n<=N;n++){
    const x=n/N,y=(n-1)/N
    samples.push(samples[n-1]+Math.hypot(length/N,lateral(x)-lateral(y),height(x)-height(y)))
   }
   function distanceFraction(t){
    const s=clamp(t,0,1)*samples[N]
    let lo=0,hi=N
    while(hi-lo>1){const mid=(lo+hi)>>1;if(samples[mid]<s)lo=mid;else hi=mid}
    return (lo+(s-samples[lo])/(samples[hi]-samples[lo]))/N
   }
   const ramp=fish?.246:.176,cruise=samples[N]/(speed*(1-ramp))
   const spool=fish?1.95:2.93,climb=4.4+(a-p.position.y)/(fish?7:4.3)
   const descent=5.1+(b-q.position.y)/(fish?7:4.3),leg=spool+climb+cruise+descent
   let period=0
   const slots=[]
   for(let j=0;j<6;j++){
    const wait=(fish?12:17)+((i*23+j*17+j*j*3)%19)+.53*j
    slots.push({start:period,back:!!(j%2),wait,j});period+=leg+wait
   }
   const code='0'+(i+1),id=(fish?'飞鱼 ':'云笺 ')+code
   return {p,q,fish,i,id,code,delta,heading,length,side,lateral,height,offset,paint,
     distanceFraction,bow,sway,ramp,speed,cruise,spool,climb,descent,leg,period,slots,
     epoch:-shift*leg,angle0:p.a+c0,angle1:q.a+c1}
 })
 function flight(t,i){
   const r=routes[i],{p,q,fish,ramp,cruise,spool,climb,leg,period,heading}=r
   const age=t-r.epoch-period*Math.floor((t-r.epoch)/period)
   let slot=r.slots[0]
   for(let j=1;j<r.slots.length;j++)if(r.slots[j].start<=age)slot=r.slots[j]
   const {back,wait}=slot,local=age-slot.start,away=Math.min(local,leg)
   const origin=back?q:p,arrival=back?p:q
   const elapsed=back?leg+spool-away:away
   const m=clamp((elapsed-spool-climb)/cruise,0,1)
   const acc=k=>ramp*k*k*k*(1-.5*k)/(1-ramp)
   const arc=m<ramp?acc(m/ramp):m>1-ramp?1-acc((1-m)/ramp):(m-.5*ramp)/(1-ramp)
   const u=r.distanceFraction(arc),high=smooth(spool,spool+climb,elapsed)
   const low=smooth(0,r.descent,leg-elapsed),drive=smooth(0,ramp,Math.min(m,1-m))
   const pos=p.position.clone().addScaledVector(r.delta,u).addScaledVector(r.side,r.lateral(u))
   const wobble=S(u*PI*7+i)+.45*C(u*PI*11+i)
   pos.y=mix(p.position.y,mix(q.position.y,r.height(u),low),high)+(fish?.39:.92)*drive*wobble
   const height=pos.y-(arc<.5?p:q).position.y
   const a=r.height(0)-p.position.y,b=r.height(1)-q.position.y
   const turn0=smooth(8,a-.5,high*a),turn1=smooth(8,b-.5,low*b)
   const base=heading+(back?PI:0),first=base+r.offset(0),last=base+r.offset(1)
   const yaw=base+r.offset(u)+wrap(p.a-first)*(1-turn0)+wrap(q.a-last)*(1-turn1)
   const forward=back?-1:1
   const pitch=drive*(fish?.043:.011)*S(PI*(2*u+.24))*forward+drive*(fish?.026:.019)*C(u*PI*7+i)
   const bend=r.offset(Math.min(1,u+.013))-r.offset(Math.max(0,u-.013))
   const bank=drive*forward*clamp((fish?3.92:.87)*bend,-.29,.29)+.014*drive*S(6*PI*u)
   const rest=local-leg,park=rest>=0
   const spin=smooth(0,spool,local)*(1-smooth(0,spool,rest))
   const area=k=>spool*k*k*k*(1-.5*k)
   const angle=TAU*Math.round(leg*(fish?3.24:2.48))/leg*
     (local<spool?area(local/spool):park?leg-area(clamp(1-rest/spool,0,1)):local-.5*spool)
   const moving=arc>0&&arc<1
   const approach=back?u===0:u===1
   const state=park?rest<2?'停靠':rest>wait-2?'整备':'装卸邮件':
     local<spool?'启动':!moving?(approach?'进港降落':'离港上升'):
     i===3?'中枢巡航':i===2||i===6?'沿岸邮运':'跨海邮运'
   return {r,pos,u,arc,yaw,pitch,bank,drive,spin,angle,back,moving,high,low,
     local,park,wait,rest,slot,arrival,origin,state,height}
 }
 function follow(t,index=0,narrow=0){
   const i=((index%routes.length)+routes.length)%routes.length,f=flight(t,i)
   const {r,u,arc,back,drive,pos}=f,{fish,p,q}=r
   // The boom glides along the side of the envelope. At each end it
   // settles into a fixed, surveyed gap between the neighbouring towers.
   const base=r.heading+(back?PI:0)+1.02+(i===6&&back?1.19:0)
   const extra=.27*C(u*PI)+.16*S(u*TAU)+r.offset(u)*.74
   const first=base+.27+r.offset(0)*.74,last=base-.27+r.offset(1)*.74
   const ground0=1-smooth(.17,1,f.high),ground1=1-smooth(.17,1,f.low)
   const angle=base+extra+wrap(r.angle0-first)*ground0+wrap(r.angle1-last)*ground1
   const touch=ground0+ground1,d=fish?27.3-2.9*touch:40.1-4.8*touch
   const target=pos.clone().add(vec(0,fish?2.73:8.06,0))
   const rise=(fish?8.65:10.7)+(fish?5.64:7.46)*touch+drive*(fish?3.2:5.4)*S(.47+i+PI*2*arc)
   const position=target.clone().add(vec(d*S(angle),rise,d*C(angle)))
   const fov=(fish?47.5:51)+42*clamp(narrow,0,1)
   return {position,target,fov,id:r.id,state:f.state,destination:f.arrival.name,drive:f.drive,spin:f.spin,park:f.park}
 }

 // One sheet for the fourteen dock fascias and the vessels' two-sided
 // canvas registration. Hull lettering follows the inflated skin's contour.
 const sheet=document.createElement('canvas')
 sheet.width=1536;sheet.height=1024
 const pen=sheet.getContext('2d')
 function lettering(text,x,y,h,w,c='#fff7d7',family='Arial'){
   pen.fillStyle=c
   pen.font='bold '+h+'px '+family+',"Microsoft YaHei",sans-serif'
   pen.textAlign='center';pen.textBaseline='middle'
   pen.fillText(text,x,y,w)
 }
 function wings(x,y,s,ink='#fff6cb'){
   pen.save();pen.translate(x,y);pen.scale(s,s)
   pen.strokeStyle=pen.fillStyle=ink;pen.lineWidth=5.7
   pen.beginPath()
   pen.moveTo(-42,-29);pen.lineTo(42,-29);pen.lineTo(42,29)
   pen.lineTo(-42,29);pen.closePath();pen.moveTo(-41,-28)
   pen.lineTo(0,5);pen.lineTo(41,-28)
   pen.moveTo(15,-7);pen.lineTo(40,26);pen.moveTo(-15,-7);pen.lineTo(-40,26)
   pen.stroke()
   for(const j of signs){
     pen.save();pen.scale(j,1)
     for(let i=0;i<3;i++){
       const a=-29+i*16,w=102-13*i
       pen.beginPath();pen.moveTo(53,a);pen.lineTo(w,a-5);pen.lineTo(w-12,a+7)
       pen.lineTo(53,a+10);pen.closePath();pen.fill()
     }
     pen.restore()
   }
   pen.restore()
 }
 for(const r of routes){
   pen.save();pen.translate(768*(r.i%2),160*(r.i>>1))
   wings(125,85,1.13)
   lettering('潮汐邮政',396,61,73,276)
   lettering('A I R   P O S T',396,121,32,269)
   pen.fillStyle='#ffd382';pen.fillRect(554,29,5,101)
   lettering(r.code,660,86,140,174)
   pen.restore()
 }
 pen.save();pen.translate(768,480);wings(388,78,2.1);pen.restore()
 for(const s of sites){
   pen.save();pen.translate((s.i%4)*384,640+(s.i>>2)*96)
   pen.fillStyle='#09263d';pen.fillRect(0,0,384,96)
   pen.fillStyle='#faba48';pen.fillRect(4,4,71,87)
   lettering(routes[s.i>>1].code,40,49,49,64,'#132740')
   lettering(s.name,228,34,45,263)
   lettering('A I R   P O S T      •      '+(s.i%2?'B':'A')+'   ◀',226,74,21,238,'#95fdef')
   pen.restore()
 }
 // The last two cells of the fascia atlas hold printed waybills and
 // enamel instruction plates. The route ink above is still shared.
 pen.save();pen.translate(768,928)
 pen.fillStyle='#f1dfb6';pen.fillRect(0,0,384,96)
 pen.fillStyle='#bd432b';pen.fillRect(7,6,78,84)
 lettering('海郵',46,33,32,67,'#fff1c7');lettering('速 達',46,68,17,56)
 lettering('SEAWAY   46 - 04',177,24,18,152,'#202734')
 pen.fillStyle='#272526'
 for(let k=97;k<259;){
   const w=1+(k*k+17*k+5)%5
   pen.fillRect(k,41,w,39);k+=w+2+(k%3)
 }
 for(let x=0;x<15;x++)for(let y=0;y<15;y++){
   const finder=(x<5&&y<5)||(x<5&&y>=10)||(x>=10&&y<5)
   if(finder?Math.max(Math.abs(x%5-2),Math.abs(y%5-2))!==1:((13*x*y+y*59+x)%17)<8)
     pen.fillRect(286+x*5,11+y*5,5,5)
 }
 pen.translate(384,0);pen.fillStyle='#1b2e39';pen.fillRect(0,0,384,96)
 pen.fillStyle='#e5b260';pen.fillRect(7,8,4,80);pen.fillRect(373,8,4,80)
 lettering('自 动 分 拣     AIR  POST',192,32,29,320)
 lettering('TIDAL    •    PORT   02    |    12 kg',192,69,17,308,'#a0e4d4')
 pen.restore()
 const atlas=new T.CanvasTexture(sheet);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4
 const typeInk=new T.MeshBasicMaterial({map:atlas,alphaTest:.4,side:T.DoubleSide})
 function patches(parent){
   const coords=[],indices=[],uv=[]
   function patch(slot,fn,m=1,n=1){
     const b=coords.length/3,w=slot<8?768:384,h=slot<8?160:96
     const col=slot<8?slot%2:slot%4,row=slot<8?slot>>1:(slot-8)>>2
     for(let y=0;y<=n;y++)for(let x=0;x<=m;x++){
       const u=x/m,v=y/n
       coords.push(...fn(u,v))
       uv.push((col*w+2+u*(w-4))/1536,1-((slot<8?0:640)+2+row*h+(1-v)*(h-4))/1024)
       if(x<m&&y<n){
         const a=b+y*(m+1)+x,c=a+m+1
         indices.push(a,a+1,c,c,a+1,c+1)
       }
     }
   }
   function finish(){
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
     g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices)
     const m=new T.Mesh(g,typeInk);m.name='潮汐邮戳';parent.add(m)
     return m
   }
   return {patch,finish}
 }
 // Smooth, continuous spindle. Angle zero faces starboard, the first
 // section is at the nose. The longitudinal seams are true furrows.
 function fabric(b,shape,palette,divs,around,grid){
   const p=[],indices=[],normals=[]
   const h=.00018,q=vec(),v=vec(),normal=vec()
   for(let j=0;j<=divs;j++)for(let i=0;i<=around;i++){
      const [u,a]=grid?grid(j/divs,i/around):[j/divs,TAU*i/around]
     p.push(...shape(u,a))
     v.fromArray(shape(u+h,a)).sub(q.fromArray(shape(u-h,a)))
     const t=clamp(u,.001,.999)
     normal.fromArray(shape(t,a+h)).sub(q.fromArray(shape(t,a-h))).cross(v).normalize()
     normals.push(...normal.toArray())
   }
   // Vertices at each colour boundary are deliberately split while the
   // analytic normals remain smooth between adjacent strips.
   const parts=new Map()
   for(let j=0;j<divs;j++)for(let i=0;i<around;i++){
      const [u,a,skip]=grid?grid((j+.5)/divs,(i+.5)/around):[(j+.5)/divs,TAU*(i+.5)/around]
      if(skip)continue
      const [c,e=0]=palette(u,a)
     const key=c+e*16777216
     if(!parts.has(key))parts.set(key,{c,e,tri:[]})
     const k=j*(around+1)+i,l=k+around+1
     const tri=parts.get(key).tri
     const slot=grid&&(i===11||i===12)
     if(j&&!(slot&&j===36))tri.push(k,k+1,l)
     if(j+1<divs&&!(slot&&j+1===12))tri.push(l,k+1,l+1)
   }
   for(const {c,e,tri} of parts.values()){
     const points=[],norm=[],ind=[],remap=new Map()
     for(const k of tri){
       if(!remap.has(k)){
         remap.set(k,points.length/3)
         points.push(p[3*k],p[3*k+1],p[3*k+2])
         norm.push(normals[3*k],normals[3*k+1],normals[3*k+2])
       }
       ind.push(remap.get(k))
     }
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(points,3))
     g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
     g.setIndex(ind)
     b.geo(g,[0,0,0],[1,1,1],c,e)
   }
 }
 // A tapered wing with solid edges and contrasting trailing and leading
 // strips. Coordinates are three-dimensional so fins may sweep and twist.
 function vane(b,a,d,paint,accent=milk){
   const at=(p,q,r)=>p.map((x,i)=>mix(x,q[i],r))
   const color=[navy,brass,paint,accent,paint]
   const w=[0,.05,.1,.68,.84,1]
   for(let j=1;j<a.length;j++)for(let k=0;k<5;k++){
     const p=at(a[j-1],d[j-1],w[k]),q=at(a[j],d[j],w[k])
     const t=at(a[j-1],d[j-1],w[k+1]),r=at(a[j],d[j],w[k+1])
     b.poly(p,q,r,t,color[k]);b.poly(p,q,r,t,color[k],0,true)
   }
   for(let j=1;j<a.length;j++){
     b.rod(a[j-1],a[j],.092,navy,0,.069,6)
     b.rod(d[j-1],d[j],.047,brass,0,.036,6)
   }
 }
 function spindle(b,x,y,z,r1,r2,len,c,e=0,n=12){
   b.rod([x,y,z],[x,y,z+len],r1,c,e,r2,n)
 }
 function screws(g,x,y,z,r,blade,fish){
   const hub=group(g,'反向螺旋桨',x,y,z)
   const a=batch(hub,'桨叶')
   spindle(a,0,0,fish?-.31:-.18,.23,.176,fish?.589:.459,brass,0,17)
   spindle(a,0,0,.277,.176,.126,.084,navy,0,16)
   spindle(a,0,0,.359,.077,.053,.043,brass,0,8)
   const count=fish?5:3
   for(let i=0;i<count;i++){
     const w=i*TAU/count
     const vane=(t,s)=>{
       const lift=.269+.667*t+.026*S(PI*t)
       const bend=.121*S(PI*t)-.058*t
       const width=(.058+.144*S(PI*t)**.66+.037*t)*(1-.595*smooth(.917,1,t))
       const b=s*width+bend
       return [(lift*C(w)-b*S(w))*r,(lift*S(w)+b*C(w))*r,
            .014-.065*S(t*PI)+s*(.048+.03*t)+(.048-.049*s*s)*S(PI*t)]
     }
     // A twisted foil with paint wrapping around the tip and leading edge.
     const rows=[0,.18,.37,.59,.791,.887,.938,.977,1]
     a.rod([.137*C(w),.137*S(w),.012],vane(.141,0),fish?.051:.074,steel,0,fish?.033:.079,8)
     for(let j=1;j<rows.length;j++)for(let k=0;k<3;k++){
       const [x,y]=[rows[j-1],rows[j]],s=k===0?-.5:k===1?-.394:.02,d=k===0?-.394:k===1?.02:.5
       const shade=j===6?ivory:j>6?brass:k===0?bronze:blade
       for(let flip of [false,true])a.poly(vane(x,s),vane(y,s),vane(y,d),vane(x,d),shade,0,flip)
     }
   }
   a.finish()
   return hub
 }

 // Close detail is shared by the four large and the three small hulls.
 // Both glass surfaces sit over real openings into the cabin. The laminate
 // reuses the commuter's sky projection and wind-driven rain.
 const cabins=new Map()
 const wash=0x0d1b23,rub=0x18232d,clay=0xb16336,flax=0xe2c288,pine=0x376057
 const woodFinish=new T.MeshLambertMaterial({map:globalThis.stock?.wood||null,vertexColors:true})
 function timber(parent){
   const xyz=[],rgb=[],uv=[],nn=[],tri=[],board=new T.BoxGeometry()
   function plank(x,y,z,w,h,d,tint){
     const base=xyz.length/3,{position:p,normal:n}=board.attributes,col=new T.Color(tint)
     for(let i=0;i<p.count;i++){
       const X=x+w*p.getX(i),Y=y+h*p.getY(i),Z=z+d*p.getZ(i)
       xyz.push(X,Y,Z);nn.push(n.getX(i),n.getY(i),n.getZ(i));rgb.push(col.r,col.g,col.b)
       let a=n.getX(i)?Z:X,b=n.getY(i)?Z:Y
       if(!n.getY(i)&&h>(n.getX(i)?d:w))[a,b]=[b,a]
       uv.push(a*.47+base*.013,b*.82+base*.009)
     }
     for(const j of board.index.array)tri.push(j+base)
   }
   function finish(){
     if(!xyz.length)return
     const g=new T.BufferGeometry()
     for(const [k,a,l] of [['position',xyz,3],['color',rgb,3],['normal',nn,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,l))
     g.setIndex(tri);g.computeBoundingSphere()
     const m=new T.Mesh(g,woodFinish);m.name='邮务 · 桦木覆板';m.receiveShadow=true
     m.userData.travels=true;parent.add(m)
   }
   return {plank,finish}
 }
 function rivet(b,s,x,y,z,r=.019,col=pearl){
   b.rod([s*(x-.008),y,z],[s*(x+.008),y,z],r,col,0,r*.84,6)
 }
 // Sliding roll-top and the mating face of the transfer slot. The shutter
 // opens only on the side of the ship facing the sorting platform.
 function mailSlot(parent,b,fish,decals){
   const cx=fish?1.739:1.885,cy=fish?1.644:1.923,z=-2.65
   const moving=group(parent,'邮舱卷帘'),door=batch(moving,'转运舱 · 卷帘')
   for(const s of signs){
     const h=fish?1.056:.94,y=fish?1.825:1.98
     b.loft([s*(cx-.542),y-h*.5,z,1.057,1.552,.096],[s*(cx-.521),y+h*.5,z,1.039,1.748,.083],navy)
     b.box(s*(cx-.095),y,z,.19,h-.03,1.727,navy)
     b.box(s*(cx+.008),y,z,.021,h-.077,1.653,fish?clay:bronze)
     b.box(s*(cx+.029),cy,z,.024,.318,1.139,wash)
     for(const k of signs){
       b.box(s*(cx+.037),cy+.171*k,z,.04,.024,1.19,brass)
       b.box(s*(cx+.064),cy+.122,z+.586*k,.053,.616,.067,steel)
       b.box(s*(cx+.09),cy+.113,z+.587*k,.017,.56,.026,pearl)
       b.rod([s*(cx+.092),cy-.143,z+.486*k],[s*(cx+.092),cy-.143,z+.136*k],.018,steel,0,.018,9)
       b.box(s*(cx+.033),cy,z+.729*k,.04,.237,.082,ink)
       for(let l=-1;l<=1;l++)
         b.box(s*(cx+.062),cy+.071*l,z+.73*k,.018,.036,.043,l===1?teal:steel,l===1?.52:0)
       for(const a of signs)rivet(b,s,cx+.028,y+(h*.5-.096)*a,z+.776*k,.021,brass)
     }
     const panel=s===-1?door:b
     for(let j=-2;j<=2;j++){
       panel.box(s*(cx+.063),cy+.061*j,z,.032,.058,1.107,j===-2?brass:slate)
       panel.box(s*(cx+.081),cy+.061*j+.021,z,.009,.009,1.081,steel)
     }
     b.box(s*(cx+.073),cy+.497,z,.053,.173,1.154,brass)
     decals.patch(23,(u,v)=>[s*(cx+.109),cy+.421+v*.149,z+s*(.5-u)*.923])
   }
   door.finish()
 }
 function dashboard(b,x,y,z,w=1){
   b.slab(x,y,z,.86*w,.156,.42,.056,ink)
   b.box(x,y+.151,z+.027,.723*w,.207,.164,wash,0,[-.29,0,0])
   for(let i=-1;i<=1;i++){
     const u=x+.226*w*i
     b.box(u,y+.147,z+.122,.186*w,.122,.018,i?sea:pine,.21,[-.29,0,0])
     for(let k=0;k<3;k++)b.box(u-.012*w,y+.18-k*.028,z+.123+k*.009,.127*w*(1-(k%2)*.24),.007,.011,k===1&&i?lamp:teal,.59)
   }
   for(let i=-3;i<=3;i++)b.box(x+.084*w*i,y+.118,z+.218,.048*w,.027,.024,i===-3?coral:i===3?teal:steel,.34)
 }
 function stool(b,x,y,z,w=1){
   b.cylinder(x,y,z,.154*w,.073*w,.229,steel,0,9)
   b.slab(x,y+.222,z,.612*w,.107,.611*w,.091,rub)
   b.slab(x,y+.313,z,.586*w,.086,.58*w,.092,clay)
   b.box(x,y+.612,z+.279*w,.544*w,.562,.105,wash,0,[-.13,0,0])
   b.box(x,y+.632,z+.236*w,.477*w,.49,.113,wood,0,[-.13,0,0])
   b.slab(x,y+.88,z+.316*w,.351*w,.137,.162,.049,clay)
   for(const s of signs){
     b.box(x+s*.262*w,y+.461,z+.054,.034,.19,.091,steel)
     b.slab(x+s*.262*w,y+.54,z+.031,.065,.061,.417*w,.027,rub)
     b.box(x+s*.172*w,y+.626,z+.178*w,.035,.479,.031,flax,0,[-.13,0,0])
   }
 }
 function gondola(near,b,glazing,decals,boards){
   const foot=[[-.83,-5.245],[.83,-5.245],[1.69,-4.385],[1.69,4.525],[.83,5.385],[-.83,5.385],[-1.69,4.525],[-1.69,-4.385]]
   const head=[[-.815,-4.545],[.815,-4.545],[1.595,-3.765],[1.595,4.405],[.815,5.185],[-.815,5.185],[-1.595,4.405],[-1.595,-3.765]]
   const rim=(i,a)=>[mix(foot[i][0],head[i][0],a),2.45+1.65*a,mix(foot[i][1],head[i][1],a)]
   for(let i=0;i<8;i++){
     const j=(i+1)%8
     b.rod(rim(i,0),rim(i,1),.064,brass,0,.063,9)
     if(i===2||i===6)continue
     glazing.panel(3,6,(a,t)=>{
       const [x,y,z]=rim(i,a),[X,,Z]=rim(j,a)
       const arc=.027*S(PI*t)
       return [mix(x,X,t)+(Z-z)*arc,y,mix(z,Z,t)-(X-x)*arc]
     })
   }
   // The hood, the stanchions, the window seals and the wiper all lean at
   // the same angle as the fore glazing. The seam rests under the mullion.
   for(const x of [-.735,0,.735]){
     b.rod([x,2.49,-5.272],[x,4.092,-4.573],.047,ink)
     b.rod([x,2.49,-5.308],[x,4.092,-4.605],.025,brass,0,.021)
   }
   for(const s of signs){
     b.rod([s*.53,2.54,-5.31],[s*.345,3.27,-5.006],.016,wash,0,.013)
     b.rod([s*.326,2.92,-5.156],[s*.38,3.65,-4.851],.018,ink,0,.019)
     spindle(b,s*.53,2.54,-5.334,.046,.042,.134,steel)
     b.rod([s*.762,2.47,5.37],[s*.762,4.08,5.192],.048,brass)
     const low=[-4.385,-3.54,-1.76,-.708,.355,1.43,2.49,3.565,4.525]
     const high=[-3.765,-3.54,-1.76,-.708,.355,1.43,2.49,3.565,4.405]
     for(let i=0;i<low.length-1;i++){
       const at=(a,t,out=0)=>[s*(1.69-.095*a+out),2.45+1.65*a,mix(mix(low[i],high[i],a),mix(low[i+1],high[i+1],a),t)]
       if(i===1)continue
       glazing.panel(3,4,(a,t)=>at(a,t,.014*S(PI*t)),s<0)
       b.rod(at(.014,0),at(.99,0),.047,ink,0,.044)
       b.rod(at(.015,0,.032),at(.994,0,.032),.032,brass,0,.029,9)
       for(const y of [.05,.93]){
         b.rod(at(y,0,.018),at(y,0,.056),.055,bronze,0,.05)
         b.rod(at(y,0,.053),at(y,0,.069),.028,pearl,0,.022,6)
       }
     }
     // Teak sliding door standing proud of the pitched windows.
     const z=-2.65
     b.box(s*1.743,2.617,z,.219,.406,1.794,bronze)
     b.box(s*1.729,3.94,z,.287,.303,1.794,wood)
     for(const k of signs){
       b.box(s*1.734,2.764,z+k*.799,.255,2.556,.205,bronze)
       boards.plank(s*1.882,3.251,z+k*.815,.036,1.584,.154,0xdb8b55)
       b.box(s*1.912,3.251,z+k*.908,.048,1.531,.035,brass)
       b.box(s*1.808,3.286,z+k*.694,.159,1.02,.077,ink)
       b.box(s*1.89,3.286,z+k*.688,.028,.99,.033,brass)
       b.box(s*1.843,3.303+.49*k,z,.105,.089,1.411,ink)
       b.box(s*1.883,3.303+.49*k,z,.051,.039,1.414,brass)
       boards.plank(s*1.897,3.303+.639*k,z,.059,.214,1.466,0xe29462)
       for(let j=-1;j<=1;j++)rivet(b,s,1.916,3.25+j*.693,z+k*.805,.026,brass)
     }
     glazing.panel(2,6,(a,t)=>[s*(1.848+.019*S(PI*t)),2.82+a*.969,z+1.395*(t-.5)],s<0)
     b.rod([s*1.963,2.575,z+.79],[s*1.963,2.933,z+.79],.027,pearl)
     for(const y of [2.575,2.933])b.rod([s*1.838,y,z+.79],[s*1.974,y,z+.79],.042,brass)
     b.box(s*1.836,1.316,z,.37,.099,1.834,brass)
     b.box(s*1.796,1.356,z,.319,.062,1.746,wash)
     // Cabin reading lights and a pair of red leather navigator seats.
     b.box(s*1.081,4.025,.245,.195,.112,7.219,bronze)
     b.box(s*1.081,3.952,.245,.114,.039,6.995,lamp,.72)
     b.rod([s*1.491,2.744,-1.719],[s*1.491,2.744,4.39],.03,brass)
     stool(b,s*.568,2.487,-3.618)
     dashboard(b,s*.553,2.86,-4.166)
     b.rod([s*.578,2.679,-4.107],[s*.553,3.039,-3.798],.037,slate)
     b.rod([s*.445,3.038,-3.793],[s*.662,3.038,-3.793],.035,rub)
     // Letter bins along both gunwales. Thin envelopes and tied packets
     // interrupt the regular partitions without relying on a photo decal.
     for(let j=0;j<6;j++){
       const z=-.91+j*.922
       boards.plank(s*1.148,2.772,z,.686,.542,.912,0xb97b53)
       b.box(s*1.506,2.871,z,.027,.196,.31,bronze)
       b.box(s*1.527,2.879,z,.02,.082,.217,flax)
       b.box(s*1.516,2.598,z,.04,.071,.867,brass)
       boards.plank(s*1.141,3.053,z,.786,.046,.92,0xd99b63)
       if((j+(s>0?1:0))%3!==1){
         const H=.221+.13*S(j*9+s)
         b.slab(s*1.162,3.083,z,.45,H,.55,.031,j%2?flax:wood)
         b.box(s*1.162,3.084+H*.5,z,.453,H+.006,.064,milk)
         b.box(s*1.162,3.088+H*.5,z,.073,H+.012,.556,milk)
         b.box(s*1.401,3.083+H*.5,z-.146,.011,.068,.135,ivory)
       }else for(let n=0;n<3;n++)b.box(s*1.193,3.097+n*.026,z+(n-1)*.036,.344,.023,.43,n===2?milk:pearl,0,.17*n)
     }
   }
   b.slab(0,2.505,.11,3.238,.014,10.327,.794,0x6c4131)
   for(let k=-4;k<=4;k++){
     boards.plank(.217*k,2.526,-4.747,.212,.018,.346,k%2?0xc98557:0xcd9564)
   }
   b.loft([0,2.516,-4.335,2.379,.641,.181],[0,2.896,-4.32,2.446,.659,.151],slate)
   b.slab(0,2.864,-4.328,2.493,.043,.714,.17,bronze)
   for(const s of signs){
      b.box(s*.537,2.691,-4.644,.759,.248,.051,ink,0,[.089,0,0])
      for(let k=0;k<5;k++)b.box(s*.537,2.622+.032*k,-4.678,.674,.017,.019,steel,0,[.17,0,0])
      for(const k of signs)spindle(b,s*.537+.331*k,2.778,-4.683,.014,.014,.025,brass,0,7)
      spindle(b,s*.998,2.701,-4.665,.063,.054,.081,brass)
      spindle(b,s*.998,2.701,-4.681,.042,.043,.021,lamp,.63)
      b.rod([s*.144,2.913,-4.581],[s*.871,2.913,-4.581],.013,pearl)
   }
   b.box(0,2.761,-4.651,.212,.146,.072,navy)
   decals.patch(7,(u,v)=>[(.5-u)*.426,2.7+v*.123,-4.691])
   b.box(0,4.039,.211,.861,.048,9.29,0x6f4636)
   for(let j=0;j<5;j++){
     const z=-3.371+j*1.854
     b.box(0,4.011,z,2.935,.071,.067,bronze)
     b.cylinder(0,3.894,z,.136,.214,.093,brass,0,13)
     b.cylinder(0,3.867,z,.096,.109,.038,lamp,.91,13)
   }
   b.box(0,3.233,4.49,1.973,1.489,.072,wood)
   for(let i=-2;i<=2;i++)for(let k=0;k<4;k++){
     const y=2.681+k*.331
     b.box(.369*i,y,4.426,.321,.278,.169,ink)
     for(let n=0;n<(k+3*i+7)%4;n++)b.box(.369*i,y-.109+n*.055,4.311,.289,.049,.204,n%2?flax:pearl)
   }
   mailSlot(near,b,false,decals)
 }
 // Cut the complete cockpit aperture out of the curved skin. The same
 // station table drives the shell, the rolled sill and the curved glass so
 // the view through the canopy remains clear even at oblique angles.
 const blister=(t,a=0)=>{
   const l=(t-.5)*PI,x=1.178*C(l),z=-3.87+2.38*S(l)
   const k=(-z-1.3)/6.78,w=Math.sqrt(1-k*k)*(1+.4*k)
   const beta=Math.acos(x/(1.66*w))
   const h=2.61+.265*(1-k)+1.64*w*S(beta)
   return {u:Math.acos(k)/PI,beta,x,y:h,z,p:[x*C(a),h+.069+(.99-.132*t)*S(a)*C(l),z]}
 }
 const front=blister(0).u,rear=blister(1).u
 function hullCuts(v,q){
   const row=v*52,t=(row-12)/24
   let u=v,beta=11*PI/24
   if(row<12){
     u=front*row/12;beta=mix(beta,PI*.5,smooth(9,12,row))
   }else if(row>36){
     u=rear+(1-rear)*(row-36)/16;beta=mix(PI*.5,beta,smooth(36,39,row))
   }else ({u,beta}=blister(t))
   // Preserve the latitudes of both paint boundaries while the shoulder
   // above them widens to meet the windscreen.
   const i=q*48,blue=Math.asin(.36),green=Math.asin(.62)
   const side=j=>j<3?blue*j/3:j<5?mix(blue,green,(j-3)*.5):mix(green,beta,(j-5)/6)
   const a=i<=11?side(i):i<13?mix(beta,PI-beta,(i-11)*.5):i<24?PI-side(24-i):TAU*q
   return [u,a,i>11&&i<13&&t>0&&t<1]
 }
 function foreDeck(near,b,glazing,decals){
   glazing.panel(24,24,(a,t)=>blister(t,a*PI).p,false,true)
   for(const s of signs){
     const point=(t,h,x=0)=>{
       const k=blister(t)
       return [s*(k.x+x),k.y+h,k.z]
     }
     for(let i=0;i<24;i++){
       const l=i/24,r=(i+1)/24
       b.rod(point(l,.061),point(r,.061),.053,rub,0,.053,7)
       b.rod(point(l,.033,.026),point(r,.033,.026),.041,brass,0,.041,8)
       b.poly(point(l,-.016),point(l,.074),point(r,.074),point(r,-.016),bronze,0,s<0)
       // Dark lining from the machined rim to the footwell.
       const low=t=>{const p=point(t,0);p[1]=3.417;return p}
       b.poly(low(l),point(l,.025),point(r,.025),low(r),rub,0,s>0)
       b.poly([0,3.416,low(l)[2]],[0,3.416,low(r)[2]],low(r),low(l),ink,0,s<0)
       if(i%2&&i<22){
         const a=point(l,.041,.057)
         rivet(b,s,Math.abs(a[0]),a[1],a[2],.023,steel)
       }
     }
     b.rod([s*.45,3.681,-5.241],[s*.45,4.067,-5.242],.051,bronze)
     b.slab(s*.667,3.771,-3.765,.16,.194,1.482,.044,steel)
     for(let j=0;j<8;j++)b.box(s*.667,3.993,-4.29+.148*j,.075,.06,.073,j<3?brass:j===7?teal:ink,.13)
     b.rod([s*.35,3.485,-3.705],[s*.38,3.955,-4.427],.034,steel)
     b.rod([s*.33,3.987,-4.22],[s*.33,4.134,-4.22],.044,rub)
     b.ellipse(s*.33,4.174,-4.22,.06,.069,.069,brass,0,0,9)
   }
   for(const t of [9/24,16/24]){
     for(let k=1;k<=20;k++){
       const p=a=>blister(t,PI*a/20).p
       const start=p(k-1),end=p(k)
       b.rod(start,end,.047,ink,0,.047,7)
       start[2]-=.028;end[2]-=.028;start[1]+=.018;end[1]+=.018
       b.rod(start,end,.03,brass)
     }
   }
   stool(b,0,3.429,-4.016,.98);stool(b,0,3.429,-2.717,.98)
   dashboard(b,0,3.99,-5.196,1.21)
   dashboard(b,0,3.951,-3.357,.88)
   b.arc(0,4.171,-4.64,.157,.018,bronze,0,0,TAU,18,6)
   b.rod([0,4.09,-5.09],[0,4.171,-4.637],.047,rub)
   for(const a of [-PI/2,.3,PI-.3])b.rod([0,4.171,-4.636],[.148*C(a),4.171+.148*S(a),-4.637],.019,brass)
   b.box(0,3.851,-2.111,.589,.818,.207,steel)
   for(let i=0;i<7;i++)b.box(0,3.651+.076*i,-1.991,.454,.029,.038,ink)
   mailSlot(near,b,true,decals)
 }
 // The two propulsors have different cooling arrangements. These details
 // remain in the shared cockpit batch and disappear beyond the near LOD.
 function cooling(b,fish){
   for(const s of signs){
     const x=s*(fish?4.303:4.68),y=fish?3.188:4.17
     if(fish){
       // Fixed stator vanes ahead of the duct, under the leading edge.
       spindle(b,x,y,-1.141,.691,.679,.056,wash,0,28)
       for(let j=0;j<19;j++){
         const a=TAU*j/19
         const f=(w,r,h)=>[x+r*S(a+w),y+r*C(a+w),h]
         const p=f(.043,.234,-1.179),q=f(-.027,.682,-1.168)
         const r=f(.137,.685,-1.142),t=f(.321,.237,-1.131)
         b.poly(p,q,r,t,j%3?steel:pearl,0)
       }
       spindle(b,x,y,-1.226,.238,.286,.057,ink,0,22)
       spindle(b,x,y,-1.226,.185,.176,-.038,brass,0,22)
       spindle(b,x,y,-1.261,.141,.119,-.035,teal,.63,20)
       for(let j=0;j<12;j++){
         const a=TAU*j/12
         spindle(b,x+.782*C(a),y+.782*S(a),-1.227,.024,.022,-.014,brass,0,6)
         const p=(r,z,t)=>[x+r*C(a+t),y+r*S(a+t),z]
         b.poly(p(.876,-.463,-.117),p(.873,-.463,.111),p(.845,.126,.136),p(.846,.126,-.072),navy)
       }
       // Concentric optical ring, groove and screw heads.
       for(let j=0;j<8;j++){
         const a=TAU*j/8
         rivet(b,s,1.589,3.098+.337*C(a),-6.058+.337*S(a),.024,steel)
       }
       b.arc(s*1.625,3.098,-6.058,.229,.018,steel,0,[0,PI/2,0],TAU,20,5)
       b.arc(s*1.654,3.098,-6.058,.145,.012,milk,.62,[0,PI/2,0],TAU,20,4)
       b.rod([s*1.68,3.098,-6.058],[s*1.712,3.098,-6.058],.111,ink,0,.102,17)
       b.rod([s*1.711,3.098,-6.058],[s*1.723,3.098,-6.058],.068,teal,.34,.051,15)
       for(const z of [-3.447,1.534]){
         rivet(b,s,1.406,.178,z,.048,steel)
         b.rod([1.243*s,.16,z],[1.059*s,.616,z*.983],.14,slate,0,.127,12)
       }
     }else{
       // A sealed landing light, crown ribs, ventilation gills and collar
       // are concentric with each reversible gondola screw.
       spindle(b,x,y,.303,.293,.334,.126,navy,0,24)
       spindle(b,x,y,.266,.244,.242,-.061,steel,0,24)
       spindle(b,x,y,.208,.191,.153,-.035,ivory,.77,24)
       b.arc(x,y,.173,.111,.017,brass,.16,0,TAU,15,6)
       b.ellipse(x,y,.173,.091,.091,.049,lamp,.89,0,13)
       for(let j=0;j<12;j++){
         const a=TAU*j/12
         const p=(z,r,t=0)=>[x+C(a+t)*r,y+S(a+t)*r,z]
         b.rod(p(.473,.352),p(1.298,.827),.028,steel,0,.021,5)
         b.poly(p(1.511,.861,-.079),p(1.511,.861,.081),p(1.984,.827,.081),p(1.984,.827,-.079),wash)
         b.rod(p(1.991,.82),p(1.992,.85),.029,brass,0,.026,6)
         b.rod(p(.31,.297),p(.291,.303),.019,flax,0,.018,6)
       }
       for(let z of [1.377,2.169])b.arc(x,y,z,z<1.4?.865:.81,.033,bronze,0,0,TAU,26,5)
       for(const z of [-.15,1.23,2.61,3.99]){
         b.arc(1.648*s,1.71,z,.177,.015,bronze,0,[0,PI/2,0],TAU,16,5)
         for(let j=0;j<6;j++)rivet(b,s,1.617,1.71+.206*S(j*PI/3),z+.206*C(j*PI/3),.019,pearl)
       }
       for(const z of [-3.15,3.26]){
         b.rod([1.28*s,.16,z-.102],[1.28*s,.16,z+.084],.158,steel,0,.158,12)
         b.rod([1.192*s,.137,z],[1.456*s,.137,z],.072,navy,0,.063,12)
         rivet(b,s,1.462,.137,z,.038,brass)
       }
       for(const z of [-3.85,-.4,3.47]){
         b.box(1.786*s,4.23,z,.244,.223,.317,bronze)
         for(const a of signs)rivet(b,s,1.912,4.25,z+.094*a,.023,brass)
       }
     }
   }
 }
 function cabin(parent,fish){
   if(cabins.has(fish)){parent.add(cabins.get(fish).clone());return}
   const shell=group(parent,'邮路座舱')
   const near=group(shell,'近距舱内'),far=group(shell,'远距遮光')
   const b=batch(near,fish?'飞鱼 · 座舱':'云笺 · 座舱')
   const glazing=airWindowKit(T,scene),decals=patches(near),boards=timber(near)
   const outer=batch(far,'转运舱 · 有色玻璃')
   if(fish){
     foreDeck(near,b,glazing,decals)
     outer.ellipse(0,3.953,-3.87,1.353,1.235,2.71,glass,2,0,20)
     for(const s of signs){
       outer.box(1.648*s,1.825,-2.65,.139,1.056,1.807,navy)
       outer.box(1.725*s,1.85,-2.65,.033,.846,1.637,brass)
     }
   }else{
     gondola(near,b,glazing,decals,boards)
     outer.loft([0,2.45,.07,3.38,10.63,.86],[0,4.1,.32,3.19,9.73,.78],glass,2)
     for(const s of signs){
       outer.box(1.766*s,2.69,-2.65,.211,2.68,1.82,bronze)
       outer.box(1.894*s,3.26,-2.65,.067,.96,1.32,glass,2)
       for(let j=-1;j<=4;j++)outer.rod([1.701*s,2.45,j],[1.599*s,4.1,j],.063,brass,0,.066,6)
     }
     for(const x of [-.74,0,.74])outer.rod([x,2.44,-5.274],[x,4.111,-4.549],.064,brass,0,.057,6)
   }
   cooling(b,fish)
   outer.finish();b.finish();decals.finish();boards.finish()
   near.add(glazing.finish('邮政 · 曲面风挡'))
   cabins.set(fish,shell)
 }

 // 云笺. Short, panelled silk envelope, suspended varnished mail cabin
 // and two reversible screws. Four colourways share one silhouette.
 function cloud(r,parent,large){
   const b=batch(parent,r.id+(large?' · 船体':' · 远景'))
   const {paint}=r,rotors=[],elev=10.28
   function inflated(u,a,gap=0){
     const j=PI*u,k=C(j)
     const groove=large?.037*(.5+.5*C(12*a))**4:0
     const fullness=S(j)*(1+.126*k)*(1-groove)
     return [C(a)*(fullness*5.08+gap),elev+S(a)*(fullness*4.93+gap),-13.5*k-.59]
   }
   function colour(u,a){
     const n=Math.abs(S(a)),stripe=u<.148||u>.807
     if(u<.063||u>.949)return [navy]
     if(stripe)return [paint]
     if(large&&(u<.175||u>.779))return [brass,.09]
     if(n<.323)return [paint]
     if(large&&n<.405)return [navy]
     if(S(a)<-.875)return [sea]
     if(S(a)>.901)return [paint]
     return [Math.cos(6*a)<0?ivory:milk]
   }
   fabric(b,inflated,colour,large?40:17,large?72:20)
   if(large){
     const lettering=patches(parent)
     for(const s of signs){
       lettering.patch(r.i,(u,v)=>inflated(.49+.293*s*(.5-u),(s>0?0:PI)+s*(v-.5)*.513,.057),24,9)
     }
     lettering.finish()
     for(const j of [7,12,17,23,28,31]){
       const u=j/40
       let p=inflated(u,0,.009)
       for(let n=1;n<=72;n++){
         const a=n*TAU/72,z=inflated(u,a,.009)
         if(!(j>=12&&j<=28&&Math.abs(S(a-PI/72))<.347))b.rod(p,z,j===7||j===31?.041:.022,j===7||j===31?brass:bronze,.02,undefined,5)
         p=z
       }
     }
     for(let k=1;k<12;k++){
       if(k===6)continue
       const a=k*TAU/12
       let p=inflated(.05,a,.018)
       for(let j=3;j<=38;j++){
         const q=inflated(j/40,a,.018)
         b.rod(p,q,.019,k===3||k===9?navy:bronze,.04,undefined,4)
         p=q
       }
     }
     // Recessed forward mooring shoe and a running light at the crown.
     spindle(b,0,elev,-14.49,.34,.88,.59,brass)
     spindle(b,0,elev,-14.69,.23,.3,.23,ivory,.9)
     b.cylinder(0,15.02,-3.1,.26,.16,.41,brass)
     b.ellipse(0,15.42,-3.1,.157,.15,.157,coral,1.23,0,9)
   }
   spindle(b,0,elev,12.06,1.13,.38,2.46,navy,0,10)
   spindle(b,0,elev,14.51,.39,.14,.39,lamp,.86,9)
   for(const s of signs){
     const wing=[[2.08*s,10.3,7.8],[5.36*s,10.74,10.62],[7.13*s,10.86,12.46]]
     const cord=[[1.83*s,10.3,12.57],[5.01*s,10.74,13.13],[6.98*s,10.86,13.14]]
     const fin=[[0,elev+s*1.64,6.93],[0,elev+s*4.13,10.92],[0,elev+s*4.91,12.75]]
     const back=[[0,elev+s*1.16,12.31],[0,elev+s*4.08,13.79],[0,elev+s*4.85,13.43]]
     if(large){
       vane(b,wing,cord,paint);vane(b,fin,back,paint)
       b.ellipse(7.068*s,10.86,12.85,.174,.108,.38,s<0?coral:teal,.81,0,8)
       for(const z of [10.61,11.95]){
         b.rod([s*4.87,10.66,z+.19],[0,elev+3.98,z+.46],.034,steel)
         b.rod([s*4.87,10.66,z+.19],[0,elev-3.98,z+.46],.034,steel)
       }
     }else for(const [a,d] of [[wing,cord],[fin,back]])for(const flip of [false,true]){
       b.poly(a[0],a[2],d[2],d[0],paint,.03,flip)
     }
   }
   // Cabin bilge and wheelhouse, under a flared roof. The mailbag cart
   // comes up to a brass-edged shutter at z = −2.65 m.
   b.loft([0,1.05,.34,2.11,8.07,.58],[0,2.02,.07,3.48,10.89,.81],paint)
   b.slab(0,2.02,.07,3.48,.43,10.89,.82,navy)
   if(large)cabin(parent,false)
   else b.loft([0,2.45,.07,3.38,10.63,.86],[0,4.1,.32,3.19,9.73,.78],glass,2)
   b.slab(0,4.1,.33,3.87,.25,10.58,1.03,milk)
   if(large){
     b.slab(0,4.354,.33,3.74,.13,10.45,.95,brass)
     b.slab(0,2.1,.07,3.522,.076,10.963,.84,brass,.28)
     b.slab(0,2.445,.07,3.515,.059,10.96,.84,milk,.38)
     b.slab(0,1.04,.34,2.28,.21,8.49,.58,navy)
     b.slab(0,4.053,.332,3.778,.048,10.52,.965,navy)
     b.rod([0,4.48,-3.95],[0,5.89,-3.95],.108,steel)
     b.rod([0,4.48,3.65],[0,5.68,3.65],.108,steel)
   }
   for(const s of signs){
     if(large){
       // Portholes use machined rims over a recessed smoked insert.
       for(let z of [-.15,1.23,2.61,3.99]){
         b.rod([1.26*s,1.71,z],[1.61*s,1.71,z],.297,brass,0,.237,13)
         b.rod([1.609*s,1.71,z],[1.648*s,1.71,z],.173,glass,2,.173,13)
       }
       b.rod([s*1.682,4.238,-4.181],[s*1.682,4.238,4.665],.048,brass)
       // Truss wires and two long, individually sprung landing skids.
       for(let z of [-3.85,-.4,3.47]){
         for(let v of [-1,1]){
           const end=z+v*1.95
           const a=s>0?-.905:PI+.905,u=Math.acos((-end-.59)/13.5)/PI
           const attach=inflated(u,a,0)
           b.rod([1.79*s,4.28,z],attach,.051,bronze,.09,.041,6)
           b.ellipse(...attach,.142,.13,.142,brass,.11,0,8)
         }
       }
       for(let z of [-3.15,3.26]){
         b.rod([s*1.28,.18,z],[s*.84,1.29,z*.9],.135,steel)
         b.rod([s*1.28,.18,z],[s*1.063,1.09,z*.62],.073,bronze)
         b.rod([s*1.28,.18,z],[s*1.096,.65,z*.96],.184,brass)
       }
       b.rod([1.28*s,.14,-3.77],[1.28*s,.14,3.82],.14,navy)
       for(let v of signs)b.rod([1.28*s,.14,v*3.76],[1.28*s,.469,v*4.31],.134,navy,0,.08)
       b.rod([1.62*s,2.1,1.16],[4.68*s,4.01,1.79],.14,steel)
       for(const [z,tip] of [[3.555,2.62],[.036,1.47]]){
         const p=[1.895*s,4.188,z],q=[4.68*s,4.18,tip]
         b.box(s*1.889,4.219,z,.251,.312,.493,navy)
         b.rod(p,q,.106,brass,0,.091,10)
         b.rod(p,[s*2.087,4.188,z+(tip-z)*.066],.143,steel,0,.125,11)
         for(const k of signs)rivet(b,s,2.016,4.252,z+.178*k,.027,brass)
       }
       spindle(b,4.68*s,4.17,.46,.33,.86,.91,milk)
       spindle(b,4.68*s,4.17,1.37,.86,.79,.97,paint)
       spindle(b,4.68*s,4.17,2.34,.79,.6,.43,brass)
       spindle(b,4.68*s,4.17,2.77,.6,.28,.46,navy)
       spindle(b,4.68*s,4.17,3.23,.272,.18,.49,brass)
       spindle(b,4.68*s,4.17,.27,.26,.34,.22,lamp,.94)
       for(let j=0;j<5;j++)spindle(b,4.68*s,4.17,2.69+j*.088,.705-j*.061,.687-j*.061,.042,navy)
       rotors.push(screws(parent,4.68*s,4.17,3.87,1.61,wood,false))
     }else{
       b.box(1.76*s,4.89,0,.12,1.13,4.45,bronze)
       b.box(2.68*s,3.67,2.16,3.21,.18,1,steel)
       spindle(b,4.68*s,4.17,.43,.87,.62,2.84,paint,.04,6)
     }
   }
   b.finish()
   return rotors
 }


 // 飞鱼. The courier's split caudal fin steers it over short routes, while
 // the two swept fans carry small ducted screws under their leading edge.
 function flyingFish(r,parent,large){
   const b=batch(parent,r.id+(large?' · 飞鱼翼':' · 远景'))
   const {paint}=r,rotors=[],blue=0x196798,sky=0x68d8dd
   function hull(u,a,out=0){
     const j=u*PI,k=C(j),w=S(j)*(1+.4*k),h=2.61+.53*(1-k)*.5
     return [C(a)*(1.66*w+out),h+S(a)*(1.64*w+out),-6.78*k-1.3]
   }
   function colour(u,a){
     if(u<.088)return [brass]
     if(u>.888)return [navy]
     const n=S(a)
     if(n<-.31)return [ivory]
     if(n<-.159)return [brass]
     if(n>.62)return [sea]
     if(n>.36)return [navy]
     return [paint]
   }
   fabric(b,hull,colour,large?52:12,large?48:14,large?hullCuts:null)
   if(large)cabin(parent,true)
   else b.ellipse(0,3.953,-3.87,1.284,1.183,2.596,glass,2,0,8)
   if(large){
     const label=patches(parent)
     for(const s of signs){
       label.patch(r.i,(u,v)=>hull(.464+.21*s*(.5-u),(s>0?0:PI)+s*((v-.5)*.466+.094),.049),18,5)
     }
     label.finish()
     b.ellipse(0,2.36,-7.89,.473,.185,.393,navy,0,0,10)
     spindle(b,0,2.59,-8.39,.127,.374,.464,brass)
     spindle(b,0,2.59,-8.46,.11,.131,.079,lamp,.9)
     // The rolled canopy is integral with the punched fuselage.
     b.rod([0,4.48,-.79],[0,5.166,-.12],.06,brass,0,.037,6)
     b.ellipse(0,5.214,-.1,.101,.129,.104,coral,1.29,0,8)
   }
   for(const s of signs){
     // Asymmetric swallowtail and dorsal comb.
     const fin=[[0,3.06+s*.52,3.52],[0,3.12+s*1.93,6.4],[0,3.15+s*2.78,8.31]]
     const back=[[0,3.08+s*.03,6.03],[0,3.13+s*1.48,7.84],[0,3.15+s*2.63,8.82]]
     const wing=[[1.22*s,3.68,-2.03],[3.79*s,4.032,-1.29],[6.42*s,4.477,.4],[8.338*s,4.72,3.23]]
     const cord=[[1.166*s,3.57,1.132],[3.91*s,3.886,2.74],[6.42*s,4.21,3.762],[8.236*s,4.75,4.012]]
     const ventral=[[1.115*s,2.12,.57],[2.693*s,1.763,2.46],[3.45*s,1.853,3.677]]
     const tips=[[.911*s,2.069,2.26],[2.81*s,1.671,3.718],[3.36*s,1.821,3.965]]
     if(large){
       vane(b,wing,cord,paint,sky);vane(b,ventral,tips,brass,navy)
       vane(b,fin,back,paint)
       // Leading-edge navigation lenses, gold spars, ventral skids.
       b.ellipse(8.303*s,4.734,3.583,.148,.12,.412,s<0?coral:teal,.94,0,8)
       for(let j=1;j<3;j++){
         b.rod(wing[j],cord[j],.048,ivory,.43,.025,5)
         b.rod([1.54*s,3.57,.06],cord[j],.053,brass,.16,.022,5)
       }
       for(let j=1;j<4;j++)b.rod(cord[j-1],cord[j],.054,teal,.92,.042,6)
       // Glowing eye and three gill slits. Each lens sits squarely inside
       // a brass ferrule on the cheek.
       b.rod([s*.692,3.098,-6.058],[s*1.582,3.098,-6.058],.447,brass,0,.378,14)
       b.rod([s*1.582,3.098,-6.058],[s*1.624,3.098,-6.058],.31,navy,0,.284,14)
       b.ellipse(s*1.628,3.098,-6.058,.059,.174,.19,lamp,.86,0,10)
       for(let j=0;j<3;j++){
         const u=.285+.021*j
         const at=x=>hull(u-.013+.022*x,(s<0?PI:0)+s*mix(-.277,.38,x),.026)
         for(let k=1;k<=6;k++)b.rod(at((k-1)/6),at(k/6),.056,brass,.27,.056,7)
       }
       b.rod([1.243*s,.17,-3.62],[1.243*s,.17,1.66],.17,navy)
       for(let z of [-3.447,1.534]){
         b.rod([1.243*s,.17,z],[.607*s,1.761,z*.943],.132,steel)
         b.rod([1.243*s,.17,z],[1.182*s,.488,z*.883],.175,brass)
       }
       b.rod([1.243*s,.17,-3.641],[1.243*s,.444,-4.136],.164,navy,0,.068)
       // The mail cassette is part of the pressure cabin.
     }else for(const [a,d] of [[wing,cord],[fin,back],[ventral,tips]])for(const flip of [false,true]){
       b.poly(a[0],a[a.length-1],d[d.length-1],d[0],paint,.04,flip)
     }
     const x=4.303*s,y=3.188
     if(large){
       spindle(b,x,y,-1.071,.785,.847,.22,brass)
       spindle(b,x,y,-.851,.847,.881,.244,navy)
       spindle(b,x,y,-.607,.881,.787,1.73,ivory)
       spindle(b,x,y,1.123,.787,.78,.18,paint)
       spindle(b,x,y,1.303,.78,.791,.078,teal,.8)
       spindle(b,x,y,1.381,.791,.717,.236,navy)
       b.arc(x,y,-1.143,.785,.093,navy,.07,0,TAU,20,5)
       b.arc(x,y,1.734,.678,.084,brass,.07,0,TAU,20,5)
       spindle(b,x,y,-1.074,.603,.608,.01,ink)
       spindle(b,x,y,1.69,.625,.587,.078,ink)
       rotors.push(screws(parent,x,y,2.034,.608,sky,true))
       spindle(b,x,y,-1.218,.188,.36,.14,teal,.63)
     }else spindle(b,x,y,-1.044,.847,.772,2.582,ivory,.04,7)
   }
   if(large)vane(b,[[0,4.179,.55],[0,5.496,2.023],[0,5.74,3.45]],[[0,3.85,2.844],[0,4.268,3.054],[0,5.61,3.653]],paint)
   b.finish()
   return rotors
 }


 const quay=0x42607a,concrete=0xacbebb,cream=0xe6edf0
 // Pallet straps, waybills, edge strip and lift hardware share one
 // optional near batch on each deck. No freestanding parts in the lift lane.
 function dockFurniture(g,fish){
   const shop=group(g,'邮台 · 装卸细节')
   const b=batch(shop,'邮台 · 码头配件'),paint=patches(shop),tim=timber(shop)
   const z0=-2.65
   for(let i=0;i<3;i++)for(let k=0;k<(i===1?2:1);k++){
      const z=2.466+i*1.522,y=.617+1.16*k
      paint.patch(22,(u,v)=>[-8.53,y-.071+.162*v,z+.573*(.5-u)])
      b.box(-8.552,y-.142,z,.037,.049,.507,navy)
      b.box(-8.548,y+.148,z,.043,.044,.527,brass)
      for(let j=0;j<9;j++)b.box(-8.518,y-.141,z-.191+j*.049,.019,.036,.023,steel)
      for(const s of signs){
         const w=z+.376*s
         b.box(-8.565,y-.014,w,.051,1.109,.078,clay)
         b.box(-8.527,y+.132,w,.032,.125,.103,brass)
         b.box(-8.506,y+.136,w,.018,.063,.079,rub)
         b.box(-8.569,y-.022,z+.539*s,.061,1.118,.075,steel)
         b.box(-10.692,y-.022,z+.539*s,.051,1.121,.075,steel)
         tim.plank(-9.644,y+.385,z+.667*s,2.109,.167,.043,0xe8b582)
         tim.plank(-9.644,y-.426,z+.667*s,2.109,.152,.043,0xd18c57)
         for(let n=0;n<5;n++)b.box(-10.367+n*.356,y,z+.667*s,.093,.704,.027,slate)
      }
      b.box(-8.557,y-.51,z,.076,.056,1.091,steel)
   }
   for(const s of signs){
      const z=z0+1.281*s
      b.box(-7.885,.931,z,.119,1.763,.084,rub)
      b.box(-7.803,.958,z,.046,1.86,.05,steel)
      b.box(-7.785,.209,z,.139,.378,.208,navy)
      for(let i=0;i<7;i++)b.box(-7.775,.494+i*.205,z,.027,.081,.073,brass)
      b.box(-7.835,1.967,z,.237,.128,.234,ink)
      b.box(-7.699,1.967,z,.047,.075,.167,lamp,.78)
      b.box(-7.768,1.366,z0+1.73*s,.306,.489,.363,steel)
      b.box(-7.602,1.393,z0+1.73*s,.032,.262,.279,wash)
      b.box(-7.573,1.44,z0+1.73*s,.028,.118,.225,teal,.384)
      for(let j=-1;j<=1;j++)b.box(-7.574,1.342,z0+1.73*s+.078*j,.019,.046,.043,j===1?coral:pearl,.18)
      // Non-slip skids and tie-down sockets sit at the surveyed landing height.
      const x=(fish?1.243:1.28)*s,len=fish?5.661:8.133,zmid=fish?-.993:.022
      b.slab(x,.0312,zmid,.346,.0028,len,.13,0x293c44)
      for(let j=-1;j<=1;j++){
        const z=zmid+j*.396*len
        b.cylinder(x+s*.549,.032,z,.121,.124,.012,steel,0,11)
        b.cylinder(x+s*.549,.043,z,.071,.086,.009,ink,0,10)
        b.box(x+s*.549,.053,z,.139,.016,.037,bronze)
      }
      // A line of inset magnets along the two wheel tracks.
      for(let j=0;j<20;j++){
         const X=-7.65+j*.241
         b.box(X,.043,z0+.469*s,.156,.012,.023,j%3===0?teal:navy,j%3===0?.249:0)
      }
   }
   b.rod([-7.817,1.941,z0-1.157],[-7.817,1.941,z0+1.157],.062,navy)
   b.box(-7.852,.094,z0,.189,.142,2.35,rub)
   b.box(-7.771,.127,z0,.061,.041,2.184,pearl)
   b.finish();paint.finish();tim.finish()
 }
 const stores=new Map()
 // Dock shells are instanced by cloning one of two static kits. Only
 // the four supports and the lettering are specific to an individual roof.
 function dockKit(fish,near){
   const key=(fish?1:0)+(near?2:0)
   if(stores.has(key))return stores.get(key).clone()
   const g=new T.Group(),b=batch(g,'邮驳栈桥')
   const w=24,d=fish?22:32,dx=w/2,dz=d/2,edge=fish?0x127a90:0xc55332
   b.loft([0,-2.22,0,19.4,d-4.84,2.59],[0,-.72,0,w-.28,d-.28,2.66],navy)
   b.slab(0,-.72,0,w-.25,.178,d-.25,2.63,teal,.63)
   b.slab(0,-.542,0,w,.542,d,2.64,cream,0,quay)
   b.slab(-9.827,0,-2.65,3.572,3.086,7.602,.267,pearl)
   b.slab(-9.827,3.086,-2.65,3.905,.36,8.054,.32,edge)
   if(near){
     b.slab(0,.003,0,w-.604,.011,d-.603,2.59,navy,0,navy)
     b.slab(0,.014,0,w-1.261,.007,d-1.26,2.322,quay)
     // The recessed deck landing mat is flush with y=0. Coordinates in
     // this function are offset down by its 21 mm thickness at placement.
     const h=fish?8.98:13.842
     b.slab(.226,.0211,0,11.643,.01,h*2,1.85,slate)
     for(const s of signs){
       b.box(.226+5.532*s,.04,0,.091,.015,h*2-3.748,ivory,.13)
       b.box(.226,.04,(h-.378)*s,7.62,.015,.091,ivory,.13)
       for(let i=-2;i<=2;i++)b.box(5.03*s,.042,h*.31*i,.133,.013,1.13,brass,.26)
       for(let i=-1;i<=1;i++){
         b.box(2.17*s,.04,3.363*i,.084,.017,.81,brass,.23)
         b.box(2.17*s,.04,3.363*i,.75,.017,.099,brass,.23)
       }
       for(const z of signs){
         b.beam([.226+s*3.811,.04,z*(h-.373)],[.226+s*5.535,.04,z*(h-1.864)],.014,.103,ivory,.16)
         const X=(dx-.656)*s,Z=(dz-.663)*z
         b.box(X-s*1.774,.154,Z-z*1.774,.387,.26,3.443,edge,.23,-z*s*PI*.25)
         b.cylinder(X-1.84*s,.021,Z-1.84*z,.29,.26,.552,navy,0,8)
         b.cylinder(X-1.84*s,.573,Z-1.84*z,.229,.224,.244,lamp,.87,8)
         b.cylinder(X-1.84*s,.817,Z-1.84*z,.228,.238,.078,cream,0,8)
         b.rod([X,.325,z*(dz-3.037)],[s*(dx-3.041),.325,Z],.064,cream,.07)
         for(let i=0;i<=4;i++)b.box((i-2)*3.826,.078,Z,.934,.104,.17,
            i===2?lamp:teal,i===2?1.25:.78)
       }
       for(let j=0;j<=6;j++){
         const z=mix(-dz+3.037,dz-3.037,j/6)
         b.box(s*(dx-.656),.19,z,.236,.351,.318,pearl)
         b.box(s*(dx-.656),.449,z,.197,.167,.274,j%2?lamp:teal,.85)
       }
       b.rod([(dx-.656)*s,.292,-dz+3.037],[(dx-.656)*s,.292,dz-3.037],.066,cream)
       b.box(-5.06,.057,-2.65+.542*s,5.835,.054,.068,brass,.08)
     }
     // North arrows and the painted parcel transfer lane.
     const zz=-h*.674
     for(const s of signs)b.beam([s*1.845,.052,zz+.69],[0,.052,zz-.47],.023,.29,lamp,.18)
     b.box(7.965,.044,.01,.065,.024,2*h-.632,ivory,.07)
     for(let i=-4;i<=4;i++)b.box(7.697,.044,h*.201*i,.451,.024,.115,ivory,.07)
     for(let j=0;j<7;j++){
       const z=1.256*j+1.434
       b.box(-9.278,.035,z,.453,.026,.123,brass,.25)
     }
     // The roof lift has a maintenance ladder on the street side, a roller
     // shutter facing the loading point and a two-sided departure board.
     b.box(-8.003,1.144,-2.65,.119,2.248,2.667,navy)
     b.box(-7.944,1.036,-2.65,.066,1.923,2.37,steel)
     for(let i=0;i<9;i++)b.box(-7.897,.172+i*.211,-2.65,.037,.035,2.287,slate)
     for(let s of signs){
       b.box(-7.965,1.22,-2.65+1.368*s,.173,2.39,.116,brass)
       b.box(-8.015,1.709,-2.65+2.488*s,.155,1.122,1.49,navy)
       b.box(-7.937,1.731,-2.65+2.488*s,.035,.917,1.294,glass,2)
       b.box(-7.888,1.738,-2.65+2.488*s,.064,1.016,.053,steel)
       b.box(-7.851,2.823,-2.65+3.157*s,.093,.116,.732,teal,.79)
     }
     b.box(-7.819,2.78,-2.65,.203,1.215,5.149,navy)
     b.box(-7.705,2.081,-2.65,.211,.156,2.898,lamp,.92)
     b.box(-11.662,2.127,-2.65,.149,1.489,5.102,navy)
     b.box(-11.686,1.31,-2.65,.163,.095,5.249,lamp,.74)
     for(let j=0;j<8;j++)b.box(-11.644,.292+j*.11,-2.65,.099,.061,4.962,slate)
     for(const s of signs){
       b.box(-9.827,1.721,-2.65+s*3.813,.371,2.395,.097,slate)
       b.box(-9.827,2.29,-2.65+s*3.868,.244,1.123,.035,teal,.68)
       b.box(-11.73,1.719,-5.628+s*.277,.108,3.226,.084,steel)
     }
     for(let j=0;j<10;j++)b.rod([-11.74,.285+j*.318,-5.932],[-11.74,.285+j*.318,-5.331],.037,brass)
     for(let j=0;j<2;j++)b.rod([-11.563,.36+j*2.591,-5.667],[-11.727,.36+j*2.591,-5.667],.055,steel)
     b.box(-9.81,3.592,-4.49,2.252,.324,1.515,navy)
     for(let i=0;i<=5;i++)b.box(-10.65+i*.322,3.802,-4.49,.195,.112,1.319,steel)
     b.box(-9.866,3.512,-1.463,2.47,.16,3.423,navy)
     for(let i=0;i<3;i++)b.box(-9.866,3.607,-2.54+i*1.068,2.217,.056,.973,glass,2)
     for(let i=0;i<3;i++)for(let j=0;j<(i===1?2:1);j++){
       const z=2.466+i*1.522
       b.slab(-9.649,.02+1.16*j,z,2.129,1.136,1.319,.082,j===1?milk:i===0?edge:wood)
       for(let s of signs)b.box(-9.649,1.156+j*1.16,z+.376*s,2.182,.055,.078,brass)
       b.box(-8.577,.617+j*1.16,z,.07,.394,.601,ivory)
     }
   }
   b.finish()
   if(near)dockFurniture(g,fish)
   stores.set(key,g)
   return g.clone()
 }
 const shadow=document.createElement('canvas')
 shadow.width=shadow.height=128
 const ctx=shadow.getContext('2d'),penumbra=ctx.createRadialGradient(64,64,0,64,64,64)
 penumbra.addColorStop(0,'#ffffff');penumbra.addColorStop(.56,'#ffffff9c');penumbra.addColorStop(1,'#ffffff00')
 ctx.fillStyle=penumbra;ctx.fillRect(0,0,128,128)
 const darkMap=new T.CanvasTexture(shadow),matte=new T.PlaneGeometry()
 // Two axle meshes turn against the marked deck. The table, the telescopic
 // column and the cassette have independent strokes driven by the same clock.
 const cartTemplate=new T.Group(),shelf=group(cartTemplate,'自动分拣箱')
 const envelope=group(cartTemplate,'收发车 · 底座近景'),body=batch(envelope,'收发车 · 充电底架')
 const distantCart=group(cartTemplate,'收发车 · 底座远景'),cart=batch(distantCart,'收发车')
 cart.slab(0,.186,0,1.434,.385,1.434,.16,navy)
 cart.slab(0,.571,0,1.487,.158,1.487,.212,brass)
 for(const s of signs)for(const k of signs){
   cart.rod([.531*s,.263,.617*k],[.531*s,.263,.824*k],.232,ink,0,.232,10)
   cart.rod([.531*s,.263,.824*k],[.531*s,.263,.84*k],.141,steel,0,.141,10)
   cart.box(.721*s,.448,.469*k,.045,.114,.278,teal,.79)
 }
 cart.box(0,.724,0,.714,.156,.793,steel)
 cart.finish()
 const axle=group(envelope,'轮轴甲',-.514,.263,0),wheel=batch(axle,'收发车 · 胎圈')
 for(const s of signs){
   const tube=(z,r,r2,h,c,n=20)=>spindle(wheel,0,0,s*z,r,r2,s*h,c,0,n)
   tube(.584,.185,.231,.044,rub,24)
   tube(.628,.231,.231,.129,0x141719,24)
   tube(.757,.231,.189,.05,rub,24)
   tube(.807,.189,.163,.015,ink,24)
   tube(.821,.143,.127,.016,pearl,20)
   tube(.836,.103,.111,.013,slate,20)
   tube(.847,.077,.068,.006,steel,12)
   tube(.849,.056,.043,.016,ink,8)
   for(let i=0;i<6;i++){
     const a=TAU*i/6,x=.086*C(a),y=.086*S(a)
     spindle(wheel,x,y,.849*s,.014,.013,.012*s,brass,0,6)
   }
   for(let j=0;j<14;j++){
     const a=TAU*j/14
     wheel.box(.218*C(a),.218*S(a),s*.771,.008,.039,.047,0x292e2f,0,[0,0,a])
   }
 }
 spindle(wheel,0,0,-.592,.092,.092,1.184,steel)
 wheel.finish()
 const second=axle.clone();second.position.x=.514;second.name='轮轴乙';envelope.add(second)
 body.slab(0,.153,0,1.191,.128,1.052,.082,ink)
 body.slab(0,.266,0,1.36,.207,1.104,.113,navy)
 body.slab(0,.459,0,1.424,.095,1.145,.119,steel)
 body.slab(0,.553,0,1.481,.068,1.439,.176,ink)
 body.loft([0,.619,0,1.476,1.429,.174],[0,.71,0,1.422,1.384,.157],brass)
 body.slab(0,.708,0,1.253,.035,1.254,.166,slate)
 body.slab(0,.743,0,1.072,.026,.974,.093,wash)
 body.slab(0,.762,0,.785,.045,.733,.085,steel)
 for(const s of signs){
   body.box(s*.694,.389,0,.081,.196,.984,rub)
   body.box(s*.719,.278,0,.047,.031,.882,steel)
   body.box(.745*s,.38,0,.029,.108,.194,slate)
   body.box(.761*s,.378,0,.015,.072,.149,ink)
   for(const k of signs){
     body.box(.742*s,.424,.349*k,.027,.113,.219,steel)
     body.box(.755*s,.423,.349*k,.014,.086,.19,wash)
     body.box(.764*s,.428,.349*k,.012,.051,.166,s>0?teal:coral,.86)
     body.box(s*.705,.484,.489*k,.031,.107,.153,brass)
     body.box(s*.743,.381,.141*k,.03,.051,.031,lamp,.61)
     body.box(s*.565,.487,.574*k,.184,.146,.033,slate)
     body.box(s*.563,.477,.594*k,.114,.036,.016,coral,.34)
     body.cylinder(s*.515,.735,.477*k,.052,.045,.042,bronze,0,8)
     body.cylinder(s*.515,.775,.477*k,.024,.024,.013,pearl,0,6)
     for(const a of signs)rivet(body,s,.736,.391+a*.066,k*.201,.013)
   }
   body.box(0,.372,.63*s,.532,.239,.152,wash)
   body.box(0,.369,.711*s,.49,.197,.035,steel)
   for(let i=0;i<3;i++)body.box(0,.329+i*.049,.737*s,.421,.024,.029,rub)
   for(let i=0;i<5;i++)body.box((i-2)*.127,.666,.706*s,.04,.078,.021,ink,0,[0,0,-.495])
 }
 body.finish()
 const shadeMaterial=new T.MeshBasicMaterial({map:darkMap,color:0x11181c,transparent:true,opacity:.66,depthWrite:false})
 const shoe=new T.Mesh(matte,shadeMaterial)
 shoe.name='脚轮接地影';shoe.rotation.x=-PI*.5;shoe.position.y=.058
 shoe.scale.set(2.26,2.41,1);envelope.add(shoe)
 const shaft=group(cartTemplate,'升降臂',0,.769,0),jack=batch(shaft,'收发车 · 电动推杆')
 jack.slab(0,0,0,.453,1,.549,.033,slate)
 for(const s of signs){
   jack.box(.228*s,.5,0,.018,1,.164,brass,-2)
   jack.box(0,.5,.276*s,.177,1,.032,rub)
   for(const k of signs)jack.cylinder(.269*s,0,.26*k,.051,.051,1,pearl,-2,9)
 }
 jack.finish()
 // Double-walled birch transit case with folded corner guards, latches,
 // leather ties and printed waybill. Carved runners mate with the jack.
 const standby=group(shelf,'分拣箱 · 远景'),bin=batch(standby,'分拣箱')
 bin.slab(0,.793,0,1.325,.137,1.313,.079,steel)
 bin.box(0,1.241,0,1.23,.638,1.213,wood)
 bin.box(0,1.449,0,1.28,.125,1.257,brass)
 bin.box(0,1.572,0,1.284,.088,1.27,milk)
 for(const s of signs){
   bin.box(.397*s,1.619,0,.109,.023,1.272,bronze)
   bin.box(0,1.213,.617*s,.761,.189,.029,navy)
   bin.box(0,1.213,.642*s,.566,.083,.031,lamp,.65)
 }
 bin.finish()
 const parcel=group(shelf,'分拣箱 · 近景'),trim=batch(parcel,'分拣箱 · 扣件'),birch=timber(parcel)
 trim.slab(0,.784,0,.842,.054,.845,.07,navy)
 trim.slab(0,.823,0,1.286,.037,1.268,.097,ink)
 trim.slab(0,.859,0,1.324,.038,1.31,.105,steel)
 trim.slab(0,.895,0,1.263,.036,1.244,.094,pearl)
 trim.slab(0,.929,0,1.229,.581,1.184,.057,bronze)
 for(let i=0;i<4;i++){
   const y=1.016+i*.116
   birch.plank(-.619,y,0,.021,.113,1.078,i===1?0xd9975b:0xd48054)
   for(const s of signs)birch.plank(0,y,.596*s,1.102,.113,.028,(i+s)%3?0xd67c53:0xd2834a)
 }
 trim.slab(0,.929,0,1.268,.044,1.221,.079,bronze)
 trim.slab(0,1.417,0,1.276,.071,1.242,.078,brass)
 trim.slab(0,1.487,0,1.236,.028,1.207,.071,ink)
 trim.loft([0,1.514,0,1.274,1.238,.072],[0,1.597,0,1.249,1.206,.072],flax,0,milk)
 for(const s of signs){
   trim.box(-.626,1.218,.412*s,.044,.594,.071,0x5b2f22)
   trim.box(-.65,1.421,.413*s,.029,.147,.094,steel)
   trim.box(-.666,1.418,.413*s,.019,.088,.072,brass)
   trim.box(-.673,1.424,.413*s,.009,.039,.054,rub)
   for(const y of [.998,1.275,1.551])rivet(trim,-1,.654,y,.412*s,.015,brass)
   trim.box(.414*s,1.606,0,.074,.021,1.225,0x713e29)
   trim.box(.411*s,1.616,-.273,.107,.019,.107,brass)
   trim.box(.411*s,1.628,-.277,.065,.011,.054,ink)
   trim.box(.411*s,1.635,-.279,.028,.012,.078,bronze)
   trim.box(.411*s,1.618,.127,.029,.021,.062,flax)
   trim.box(0,1.179,.621*s,.678,.182,.033,navy)
   trim.box(0,1.193,.644*s,.532,.111,.024,wash)
   trim.box(0,1.195,.66*s,.415,.071,.019,steel)
   trim.box(0,1.207,.673*s,.38,.028,.015,lamp,.72)
   for(const k of signs){
     trim.box(.414*k,1.293,.619*s,.074,.619,.031,0x713e29)
     trim.box(.408*k,1.462,.638*s,.115,.106,.026,brass)
     trim.box(.414*k,1.463,.656*s,.076,.062,.025,rub)
     trim.box(.563*k,1.214,.617*s,.083,.452,.027,bronze)
     trim.box(.627*k,1.214,.518*s,.027,.452,.081,bronze)
     for(const y of [1.049,1.361]){
       rivet(trim,k,.647,y,.507*s,.017,pearl)
       spindle(trim,.566*k,y,.633*s,.016,.015,.012*s,pearl,0,6)
     }
     trim.box(.31*k,.883,.653*s,.248,.039,.018,navy)
     trim.box(.31*k,.881,.666*s,.16,.017,.013,teal,.46)
   }
 }
 trim.box(.622,1.248,0,.038,.233,.943,ink)
 trim.box(.642,1.273,0,.016,.186,.878,wash)
 trim.box(.619,1.073,0,.043,.07,.928,brass)
 trim.finish();birch.finish()
 const trayNode=group(parcel,'交接滑台'),tray=batch(trayNode,'分拣箱 · 信函滑台')
 tray.box(.486,1.241,0,.374,.051,.818,steel)
 tray.box(.508,1.294,0,.287,.05,.659,flax)
 tray.box(.514,1.299,0,.292,.054,.05,milk)
 tray.box(.669,1.25,0,.025,.077,.823,bronze)
 tray.box(.678,1.252,0,.011,.022,.682,teal,.49)
 tray.finish()
 const stamp=patches(shelf)
 stamp.patch(7,(u,v)=>[-.638,1.048+v*.299,(u-.5)*.843])
 stamp.patch(22,(u,v)=>[(u-.5)*.576,1.607,.063+(.5-v)*.159])
 stamp.patch(23,(u,v)=>[-.647,1.405+v*.098,(u-.5)*.431])
 stamp.finish()
 function rooftop(s){
   const root=group(stage,s.name,...s.position.toArray()),y=s.roof-7.32
   root.rotation.y=s.a
   const footing=batch(root,'邮台屋面支承')
   for(const a of signs)for(const c of signs){
     const x=s.w*.262*a,z=s.d*.274*c
     footing.box(x,y+.16,z,1.2,.32,1.19,slate)
     footing.box(x,(y-1.921)/2,z,.777,-2.5-y,.776,steel)
     footing.rod([x,y+1.084,z],[8.71*a,-2.201,(s.fish?7.087:11.19)*c],.229,pearl,0,.197,6)
   }
   footing.finish()
   const near=dockKit(s.fish,true),far=dockKit(s.fish,false)
   near.position.y=-.0311;far.position.y=-.0311
   root.add(near,far)
   const pp=patches(near)
   pp.patch(8+s.i,(u,v)=>[-7.708,2.219+v*1.11,-2.65+4.479*(.5-u)])
   pp.patch(8+s.i,(u,v)=>[-11.744,1.548+v*1.169,-2.65+4.679*(u-.5)])
   pp.patch(7,(u,v)=>[6.664+2.24*(.5-v),.066,5.56*(.5-u)+.21])
   pp.finish()
   const cart=cartTemplate.clone()
   near.add(cart);cart.position.set(-6.847,0,-2.65)
   const shade=new T.Mesh(matte,new T.MeshBasicMaterial({map:darkMap,color:0x112346,transparent:true,depthWrite:false}))
   shade.name='邮驳接地影';shade.rotation.x=-PI*.5;shade.position.y=.074
   shade.scale.set(s.fish?14:16,s.fish?18:26,1);near.add(shade)
   const find=n=>cart.getObjectByName(n)
   return {root,near,far,s,shade,cart,shelf:find('自动分拣箱'),shaft:find('升降臂'),
     fixtures:near.getObjectByName('邮台 · 装卸细节'),
     base:find('收发车 · 底座近景'),lowBase:find('收发车 · 底座远景'),
     detail:find('分拣箱 · 近景'),lowCase:find('分拣箱 · 远景'),wheels:[find('轮轴甲'),find('轮轴乙')],
     tray:find('交接滑台')}
 }

 const fleet=routes.map(r=>{
   const root=group(stage,r.id),near=group(root,'近景'),far=group(root,'远景')
   const build=r.fish?flyingFish:cloud,rotors=build(r,near,true)
   build(r,far,false)
   return {r,root,near,far,rotors,salon:near.getObjectByName('近距舱内'),
     shield:near.getObjectByName('远距遮光'),shutter:near.getObjectByName('邮舱卷帘')}
 }),depots=sites.map(rooftop),shift=vec()
 function update(t,k,cam){
   const eye=cam?.position||cam
   for(const a of fleet){
     const f=a.state=flight(t,a.r.i),d=eye?eye.distanceToSquared(f.pos):0
     // Pitch and bank pivot around the centre of lift rather than the
     // landing gear. The swept radius is then invariant through the turns.
     a.root.rotation.set(f.pitch,f.yaw,f.bank,'YXZ')
     const center=a.r.fish?2.73:8.06
     shift.set(0,center,0).applyQuaternion(a.root.quaternion)
     a.root.position.copy(f.pos).sub(shift);a.root.position.y+=center
     a.root.visible=d<2050**2
     a.far.visible=!(a.near.visible=d<(a.r.fish?242:338)**2)
     if(a.near.visible){
       a.shield.visible=!(a.salon.visible=d<(a.salon.visible?108:96)**2)
       a.shutter.position.y=f.park?.311*smooth(4.63,5.71,Math.min(f.rest,f.wait-f.rest)):0
     }
     if(a.near.visible)for(let j=0;j<a.rotors.length;j++)
       a.rotors[j].rotation.z=signs[j]*f.angle+.38*j+.265*a.r.i
   }
   for(const q of depots){
     const {s,root,near,far,shade,cart,shelf}=q,d=eye?eye.distanceToSquared(s.position):0
     root.visible=d<918**2
     far.visible=!(near.visible=d<209**2)
     if(!near.visible)continue
     const f=fleet[s.i>>1].state
     const active=!f.moving&&(f.arc<.5?f.r.p:f.r.q)===s
     shade.visible=active&&f.height<19
     if(shade.visible)shade.material.opacity=.716*(1-smooth(0,19,f.height))
     const loading=active&&f.park
     const left=f.wait-f.rest
     const arrive=loading?smooth(1.76,4.89,Math.min(f.rest,left)):0
     const raise=loading?smooth(4.907,5.886,Math.min(f.rest,left)):0
     cart.position.x=mix(-6.847,s.fish?-2.611:-2.794,arrive)
     shelf.position.y=raise*(s.fish?.399:.678)
     q.shaft.scale.y=.032+shelf.position.y
     const close=d<(q.base.visible?58:52)**2
     q.fixtures.visible=close
     q.base.visible=q.detail.visible=close
     q.lowBase.visible=q.lowCase.visible=!close
     if(close){
       for(const wheel of q.wheels)wheel.rotation.z=-(cart.position.x+6.847)/.232
       // Clearance is held until the ram is fully extended. Shorter stops
       // adapt the transfer period instead of cutting off the stroke.
       const end=Math.min(f.wait*.5,6.45)
       q.tray.position.x=loading?smooth(5.9,end,Math.min(f.rest,left))*(s.fish?.123:.174):0
     }
   }
 }
 return {update,follow,count:routes.length}
}
