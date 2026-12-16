// Eight through lifts. The pier cars turn a corner between landings, the
// response-station cars face the terminal at one end and the apron at the other.
function makeLifts(T,studio,bridges){
 const {palette:P,group,polar,sign,batch,vec}=studio,pi=Math.PI,C=Math.cos,S=Math.sin
 const all=[],clamp01=x=>Math.max(0,Math.min(1,x)),ease=x=>(x=clamp01(x),x*x*(3-2*x))
 const glazing=new T.MeshPhongMaterial({color:0xace9fa,transparent:true,depthWrite:false,opacity:.185,specular:0xd6fffe,shininess:53,side:T.DoubleSide})
 const plane=new T.PlaneGeometry(1,1)
 const panes=(parent,x,y,z,w,h,yaw=0)=>{
   const m=new T.Mesh(plane,glazing)
   m.position.set(x,y,z);m.scale.set(w,h,1);m.rotation.y=yaw;m.name='观景玻璃'
   parent.add(m)
 }
 function create(i,wharf){
   const link=(wharf?bridges.docks:bridges.watchways)[i]
   const name=link.name+(wharf?' · 换乘梯':' · 升降梯')
   const x=wharf?859.947:1827.17,z=wharf?22.53:0,a=link.a
   const radius=wharf?1.832:2.835,halfWidth=wharf?1.84:4.02
   const low=wharf?4.124:6.209,high=wharf?12.87:17.669,levels=[low,high]
   const root=group(link.g,name,x,0,z),cage=group(root,'观景电梯'),g=group(root,'电梯井')
   const gates=[],color=wharf?0x5df7de:0xffc36b
   const solid=batch(g,'电梯井 · 立框'),inside=batch(cage,'轿厢 · 地板与扶手')
   const halfLeaf=wharf?.352:.516,opening=2*halfLeaf
   const yaw=[wharf?pi:-pi/2,pi/2]
   const length=level=>wharf&&!level?halfWidth:radius
   const depth=radius-.343,width=halfWidth-.346
   const edge=wharf?1.036:1.296
   const label=wharf?['海上环线','外城廊桥']:['应急公路','起降平台']
   function place(angle,u,y,d){return [u*C(angle)+d*S(angle),y,-u*S(angle)+d*C(angle)]}
   const block=(m,angle,u,y,d,w,h,t,col,fx=0)=>m.box(...place(angle,u,y,d),w,h,t,col,fx,angle)
   // The two non-door sides have real transparent glazing and handrails.
   const H=high-low+3.04,opposite=wharf?[0,-pi/2]:[0,pi]
   for(let angle of opposite){
     const long=Math.abs(C(angle))>.5,w=long?radius:halfWidth,d=long?halfWidth:radius
     panes(g,...place(angle,0,low+H*.5,d-.028),w*2-.17,H,angle)
     block(solid,angle,0,low+.28,d,2*w-.08,.57,.09,P.navy)
     for(let j=1;j<=4;j++){
       const y=low+H*(j/5)
       block(solid,angle,0,y,d,2*w-.08,.071,.104,P.steel)
       block(solid,angle,0,y+.037,d+.027,2*w-.08,.021,.086,P.ice,.45)
     }
     const u=w-.411,v=d-.387
     for(let j of [-1,1])block(inside,angle,j*(u-.143),.512,v-.074,.047,1.035,.055,P.steel)
     block(inside,angle,0,.992,v-.093,u*2,.055,.065,0xe8bc7a)
     block(inside,angle,0,.442,v-.093,u*2,.027,.035,P.pearl)
   }
   inside.box(0,-.082,0,depth*2,.164,width*2,P.navy)
   inside.box(0,.014,0,depth*2-.005,.03,width*2-.005,0xd2d8cd)
   for(let q of [-1,1]){
     inside.box(0,.037,q*(width-.14),depth*2-.212,.016,.054,P.sun)
     inside.box(q*(depth-.14),.037,0,.055,.016,width*2-.222,P.sun)
     for(let j of [-1,1])inside.box((depth-.08)*j,1.39,(width-.08)*q,.139,2.78,.139,P.pearl)
   }
   inside.box(0,2.942,0,depth*2,.208,width*2,P.navy)
   inside.box(0,2.823,0,depth*1.84,.035,width*1.84,P.pearl)
   for(let j of [-1,1])inside.box(j*(depth-.28),2.789,0,.089,.041,width*1.708,P.warm,.96)
   for(let n=0;n<2;n++){
     const ang=yaw[n],y=levels[n],d=length(n)
     const w=wharf&&!n?radius:halfWidth,side=wharf&&!n?depth:width
     // Landing headers, side panels, sills and the corresponding in-car signs.
     const lower=n?low:low+2.526,upper=n?high:high+3.057
     block(solid,ang,0,(lower+upper)*.5,d,2*w-.096,upper-lower,.077,P.glass,2)
     block(solid,ang,0,y+2.624,d+.027,2*w-.043,.20,.148,P.navy)
     block(solid,ang,0,y+2.586,d+.111,2*edge,.06,.043,color,.85)
     block(solid,ang,0,y+.012,d-.148,opening*2+.16,.027,.365,P.steel)
     if(n)block(solid,ang,0,high+2.89,d,2*w-.1,.49,.092,P.steel)
     const roof=wharf?high+3.412:high+3.15
     block(solid,ang,0,roof-.157,d,2*w,.314,.137,P.navy)
     const limit=d-.424
     block(inside,ang,0,2.633,limit,side*2-.1,.333,.085,P.navy)
     sign(cage,(n===0?'1   ':'2   ')+label[n],n===0?'1F   /   LOWER':'2F   /   UPPER',place(ang,0,2.645,limit-.064),Math.min(side*1.91,2.116),.293,pi+ang)
     for(let q of [-1,1]){
       block(solid,ang,q*(w+opening)/2,y+1.263,d-.038,w-opening,2.526,.082,P.navy)
       block(solid,ang,q*(w+opening)/2,y+1.263,d+.012,w-opening-.065,2.396,.038,P.glass,2)
       block(solid,ang,q*(edge-.06),y+1.258,d+.078,.04,2.46,.057,color,.86)
       const clearWidth=side-opening-.12
       block(inside,ang,q*(opening+.035+clearWidth*.5),1.232,limit,clearWidth,2.463,.096,P.steel)
       block(inside,ang,q*(opening+.11),1.232,limit-.069,.037,2.32,.063,P.ice,.76)
       // Paired panels retract into distinct pockets behind the jambs.
       for(let inner of [false,true]){
         const wing=group(inner?cage:g,'自动门')
         const b=batch(wing,'滑动门扇')
         const style=inner?0xdbece6:0x9cbdc8
         b.box(0,1.253,0,opening-.008,2.465,.055,style)
         for(let face of [-1,1]){
           b.box(0,1.528,face*.032,opening-.124,1.518,.017,P.ink)
           b.box(0,1.528,face*.044,opening-.17,1.457,.012,P.glass,2)
           b.box(0,.626,face*.038,opening-.028,.112,.022,P.blue)
           b.box(0,.549,face*.039,opening-.028,.041,.025,color,.65)
           b.box(-q*(halfLeaf-.049),1.21,face*.043,.022,2.31,.021,P.navy)
         }
         b.finish()
         wing.rotation.y=ang
         gates.push({wing,q,level:n,inner,ang,dist:inner?limit+.12:d-.164,base:inner?0:y})
       }
     }
   }
   solid.finish();inside.finish()
   const local=(angle,d,level)=>polar(a,x+d*S(angle),level,z+d*C(angle))
   const stepBack=n=>length(n)+(wharf?2.174:3.97)
   const land=[0,1].map(n=>local(yaw[n],stepBack(n),levels[n]+1.628))
   const seconds=11.12
   function pose(age,down=false){
     const t=Math.min(seconds,Math.max(0,age)),n=down?1:0,to=1-n
     const open0=ease(t/.935)*(1-ease((t-3.176)/.753))
     const open1=ease((t-7.27)/.825)*(1-ease((t-10.33)/.752))
     const progress=ease((t-4.023)/3.192)
     const height=levels[n]+(levels[to]-levels[n])*progress
     cage.position.y=height
     for(const m of gates){
       const open=m.level===n?open0:open1
       const slide=m.q*(halfLeaf+(opening+.02)*open)
       m.wing.position.set(slide*C(m.ang)+m.dist*S(m.ang),m.base,-slide*S(m.ang)+m.dist*C(m.ang))
     }
     const u=1-ease((t-1.016)/2.08),v=ease((t-8.14)/2.094)
     const eye=local(v>0?yaw[to]:yaw[n],v>0?stepBack(to)*v:stepBack(n)*u,height+1.63+.009*Math.sin(9*t)*(1-u-v))
     let start=yaw[n]+pi,delta=yaw[to]-start
     if(delta>pi)delta-=2*pi
     if(delta< -pi)delta+=2*pi
     const swing=ease((t-3.12)/1.62)-ease((t-5.76)/1.65)
     // The car has sea views on its open sides. Look out during the lift.
     const angle=a+start+delta*ease((t-3.17)/4.19)+(wharf?(down?1:-1):1)*swing*(wharf?1.02:1.53)
     const aim=eye.clone().add(vec(S(angle)*4,.145+.092*swing-(wharf?.47:.024)*v,C(angle)*4))
     const state=t<1?'开门':t<3.2?'进入电梯':t<4?'关门':t<7.27?(down?'下降':'上升'):t<8.15?'开门':label[to]
     return {eye,aim,fov:71,name,state,level:to,height,open:[open0,open1]}
   }
   const lift={i,wharf,root,name,cage,levels,land,gates,pose,seconds,label}
   pose(0,false)
   all.push(lift)
 }
 for(const wharf of [true,false])for(let i=0;i<4;i++)create(i,wharf)
 const found=(wharf,i)=>all[(wharf?0:4)+i]
 function near(eye){
   for(const q of all){
     for(let j=0;j<2;j++){
       const p=q.land[j]
       if(Math.abs(p.y-eye.y)<1.84&&p.distanceToSquared(eye)<(q.wharf?2.25:4.05)**2)return {lift:q,down:!!j}
     }
   }
   return null
 }
 function update(eye){
   for(const q of all){
     const d2=eye.distanceToSquared(q.land[0])
     q.root.visible=d2<830*830
     const visible=d2<164*164
     q.cage.visible=visible
     for(const gate of q.gates)if(!gate.inner)gate.wing.visible=d2<292*292
   }
 }
 // The coastal access roads are kept free of regular traffic. The travelling
 // view moves independently from the fleet and obeys the curve of the island.
 const arc=new T.CatmullRomCurve3([[1769,2.16],[1786,2.16],[1795,2.18],[1801.4,5.81],[1806.5,7.28],[1811.5,5.94],[1815.7,1.87],[1818.84,.06],[1820.365,0]].map(([r,z])=>vec(r,7.862,z)),false,'centripetal')
 const len=arc.getLength(),start=1218,fast=25,slow=6,brake=3.2
 const cruise=(1769-start-brake*(fast+slow)/2)/fast,roll=cruise+brake
 const last=len/slow+1.2
 const duration=roll+last
 function advance(dt){
   if(dt<cruise)return vec(start+dt*fast,7.862,2.16)
   if(dt<roll){
     const k=dt-cruise
     return vec(start+cruise*fast+k*fast+.5*(slow-fast)*k*k/brake,7.862,2.16)
   }
   const m=dt-roll,after=last-m,d=after>2.4?m*slow:len-slow*Math.max(0,after)**2/4.8
   return arc.getPointAt(clamp01(d/len))
 }
 function road(i,time){
   const {a,name}=bridges.watchways[i]
   const p=advance(Math.max(0,time)),v=advance(time+.896)
   const eye=polar(a,p.x,p.y,p.z),aim=polar(a,v.x,v.y+.323,v.z)
   const dir=aim.clone().sub(eye);dir.y=0;dir.normalize()
   aim.copy(eye).addScaledVector(dir,8);aim.y+=.39
   const stop=ease((time-duration+3.34)/2.77)
   aim.lerp(polar(a,1824.68,8.923,0),stop)
   return {eye,aim,fov:65,name,done:time>=duration,remain:Math.ceil(Math.max(0,1820.37-p.x))}
 }
 return {all,near,found,update,road,duration}
}
