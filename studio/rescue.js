// Civil air ambulance service. All distances use the city's metre grid and
// all animations are functions of simulation time, including during seeks.
function makeRescue(T,scene,kit,network,traffic){
 const {batch,frame,group,polar,vec}=kit,V=T.Vector3,pi=Math.PI,tau=2*pi,C=Math.cos,S=Math.sin
 const white=0xf6fefc,pearl=0xc0dae4,metal=0x82abc7,dark=0x071932,navy=0x112f52,
       blue=0x216592,glass=0x125477,aqua=0x6bfff1,amber=0xffbe38,red=0xf34a39,warm=0xffe7a5
 const signs=[-1,1],sweep=x=>x-Math.floor((x+pi)/tau)*tau
 const smooth=(l,r,u)=>{const v=clamp((u-l)/(r-l),0,1);return v*v*(3-2*v)}
 const v=(a,x,y,z)=>new V(x*C(a)+z*S(a),y,z*C(a)-x*S(a))
 const at=(p,x,y,z)=>v(p.a,x,y,z).add(p.position)
 const stage=group(scene,'海上救援 · 空中转运')
 const pads=[],hospitals=[],staticGroups=[],fleet=[]
 const stations=['东响应站','北响应站','西响应站','南响应站']
 const types=[
  {name:'白鹭',code:'EGRET',color:0xf55239,edge:0xffaa4c,speed:44},
  {name:'潮汐',code:'TIDE',color:0x02768e,edge:0x39e8ce,speed:39},
  {name:'金翅',code:'FINCH',color:0xf69c13,edge:0xff5331,speed:48}
 ]
 for(let j=0;j<4;j++){
   const a=j*pi/2,base=stations[j]
   for(let n=0;n<3;n++){
     const x=n?1814:1855,z=n?(n===1?44:-44):0
     const position=polar(a,x,n?17.73:17.728,z)
     pads.push({a,position,name:base+' · '+(n+1)+' 号坪',station:base,index:3*j+n,gate:j,pad:n+1})
   }
   const landmark=network.landmarks.find(l=>l.helipad?.site===[10,8,1,9][j])
   hospitals.push({...landmark.helipad,name:landmark.name,gate:j,landmark})
 }
 // No two craft share a destination at once. Three slots per station cycle:
 // missions are offset between the stations, with an idle period after return.
 const slots=[195,209,223,207],epochs=[5,-69,-123,-27]
 const routes=pads.map((p,i)=>{
   const gate=p.gate,q=hospitals[gate],type=i%3
   const delta=q.position.clone().sub(p.position);delta.y=0
   const length=delta.length(),heading=Math.atan2(-delta.x,-delta.z)
   const side=new V(-delta.z,0,delta.x).normalize()
   const cruise=Math.ceil(length/(types[type].speed*.8))
   const climb=10.7,approach=14.5,spool=2.4,leg=spool+climb+cruise+approach
   const hold=34+type*4,mission=leg*2+hold,gap=slots[gate],period=3*gap
   const epoch=epochs[gate]+gap*((type+gate)%3)
   if(mission>=gap-6)throw Error('Air ambulance slot conflict '+i)
   const id='ENWS'[gate]+'-'+(type+1)+'0'+(gate+1)
   return {i,gate,p,q,type,id,heading,length,side,delta,cruise,spool,climb,approach,leg,hold,mission,period,epoch}
 })
 function flight(t,i){
   const r=routes[i],{p,q,period,epoch,leg,hold,mission,climb,approach,spool,cruise,heading}=r
   const age=t-epoch-Math.floor((t-epoch)/period)*period
   const home=age>=mission,ward=age>=leg&&age<leg+hold,active=!home
   const back=age>=leg+hold&&!home,airborne=active&&!ward
   const clock=back?age-leg-hold:age
   // The same corridor in reverse, including the two straight vertical shafts.
   const elapsed=home?0:ward?leg:back?leg-clock+spool:clock
   const u=clamp((elapsed-spool-climb)/cruise,0,1)
   const ramp=.20,acc=x=>ramp*(x*x*x-x*x*x*x*.5)/(1-ramp)
   const arc=u<ramp?acc(u/ramp):u>1-ramp?1-acc((1-u)/ramp):(u-ramp*.5)/(1-ramp)
   const high=smooth(0,1,(elapsed-spool)/climb),care=smooth(0,1,(leg-elapsed)/approach)
   const k=smooth(0,.58,arc),alt=208+(i%3)*6
   const crest=101+8*(i%3),roll=S(pi*arc),swim=roll*roll
   const sway=(back?-1:1)*(i%2?1:-1)*(58+7*(i%3))
   const pos=p.position.clone().addScaledVector(r.delta,arc).addScaledVector(r.side,sway*swim)
   pos.y=mix(mix(p.position.y,crest,high),mix(q.position.y,alt,care),k)+5*swim
   const tilt=smooth(.0,.21,Math.min(u,1-u)),turn=-Math.atan2(sway*pi*S(tau*arc),r.length)
   const cruiseYaw=heading+(back?pi:0)+turn
   const homeYaw=p.a+pi*.5,wardYaw=q.a-pi*.5
   const depart=smooth(.0,.71,high),arrive=smooth(.0,.59,care)
   const yaw=cruiseYaw+sweep(homeYaw-cruiseYaw)*(1-depart)+sweep(wardYaw-cruiseYaw)*(1-arrive)
   const pitch=tilt*(.03+.055*S(tau*arc)*(back?-1:1))-.037*S(tau*u)
   const bank=clamp(sway*.00272,-.221,.221)*C(tau*arc)*tilt*(back?-1:1)
   const lastLanding=home?mission:ward?leg:0
   const rotorSpeed=airborne?smooth(0,spool,clock):1-smooth(0,spool,age-lastLanding)
   // Integral of smoothstep during run-up and rundown. Integer revolutions
   // at rest avoid a phase jump when the timeline wraps or is scrubbed.
   const integral=x=>{const u=clamp(x/spool,0,1);return spool*u*u*u*(1-.5*u)}
   const spin=airborne?(clock<spool?integral(clock):clock-spool*.5):leg-integral(spool-(age-lastLanding))
   const angle=spin*tau*Math.round(leg*(i%3===2?2.1:3.45))/leg
   const lower=1-smooth(1.5,12.8,pos.y-(arc<.5?p.position.y:q.position.y))
   let phase,eta
   if(home){phase='基地待命';eta=period-age}
   else if(ward){phase='医院交接';eta=leg+hold-age}
   else if(clock<spool){phase=back?'返航准备':'出动准备';eta=spool-clock}
   else if(clock<spool+(back?approach:climb)){phase=back?'医院起飞':'垂直起飞';eta=spool+(back?approach:climb)-clock}
   else if(clock<leg-(back?climb:approach)){phase=back?'跨海返航':'医疗转运';eta=leg-(back?climb:approach)-clock}
   else {phase=back?'返回机坪':'医院降落';eta=leg-clock}
   return {r,pos,yaw,pitch,bank,tilt,angle,rotorSpeed,lower,arc,high,care,back,age,home,ward,active,airborne,phase,eta}
 }
 function transitLabel(age,hold){
    const left=hold-age
    if(age<1.98)return '降落停稳'
    if(age<4.65)return '厅门开启'
    if(age<10.93)return '转运出厅'
    if(age<13.61)return '伸臂对接'
    if(age<15.34)return '移交样本'
    if(age<18.67)return '收回吊臂'
    if(left>11.74)return '交接确认'
    if(left>4.65)return '转运回厅'
    if(left>1.98)return '厅门关闭'
    return '准备返航'
  }
  function status(i=0,t=0){
   const f=flight(t,i),{p,q,id,type,gate,leg,hold,mission,period}=f.r
   return {i,id,name:types[type].name,station:p.station,hospital:q.name,pad:p.pad,gate,
     phase:f.ward?transitLabel(f.age-leg,hold):f.phase,eta:f.eta,active:f.active,airborne:f.airborne,home:f.home,ward:f.ward,
     position:f.pos,rotorSpeed:f.rotorSpeed,arrival:f.home?period-f.age:f.ward?leg+hold-f.age:f.back?mission-f.age:leg-f.age,
     destination:f.back||f.ward?p.station:q.name}
 }
 function seek(t,i,event){
   let best={i:-1,t:Infinity}
   for(const r of routes)if(i<0||i===r.i){
     const k=r.epoch+event(r)
     const target=k+Math.ceil((t+.01-k)/r.period)*r.period
     if(target<best.t)best={i:r.i,t:target}
   }
   return best
 }
 const next=(t,i=-1)=>seek(t,i,r=>-.85)
 const arrival=(t,i=-1)=>seek(t,i,r=>r.leg-2.56)
 const transfer=(t,i=-1)=>seek(t,i,r=>r.leg+3.86)
 function view(i=0,t=0,narrow=0,mode='follow'){
   const f=flight(t,i),{p,q,gate}=f.r
   const out=(eye,aim,fov)=>({eye,aim,position:eye,target:aim,fov})
   const shot=(where,x,y,z,x2,y2,z2,fov)=>out(at(where,x,y,z),at(where,x2,y2,z2),fov)
   if(mode==='pad')return shot(p,-20.3,11.72,14.28,1.02,1.9,0,46+31*narrow)
   if(mode==='base')return shot(pads[gate*3],-107,68,60,-17,4,1,55+43*narrow)
   if(mode==='hospital'){
     const atRoof=f.ward?0:f.back?f.age-f.r.leg-f.r.hold:f.r.leg-f.age
     const landing=!f.home&&atRoof>=0&&atRoof<5?smooth(0,.96,atRoof)*(1-smooth(3.1,5,atRoof)):0
     const h=landing*clamp((f.pos.y-q.position.y)*.62,0,7.84)
     return shot(q,22.1,10.9+h*.29,14.4,-2,1.6+h,0,45+29*narrow)
   }
   if(mode==='transfer'){
     // The camera starts near the lift and eases back as the cart meets the aircraft.
     const age=f.ward?Math.min(f.age-f.r.leg,f.r.leg+f.r.hold-f.age):0
     const track=smooth(4.4,11.8,age)
     const [,,stop,z]=exchangePoints[i%3]
     const x=mix(-10.73,stop,track)
     return shot(q,x+.54,2.76+.38*track,-8.34+z*track,x+.68,1.41+.13*track,z*track*.76,47+35*narrow)
   }
   if(mode==='roof')return shot(q,9.94,1.85,6.27,-5.9,2.02,-1.1,64+35*narrow)
   if(mode==='deck')return shot(p,-12.34,1.81,6.53,0,2.06,0,61+39*narrow)
   const s0=smooth(.21,.97,f.high),s1=smooth(.15,.97,f.care)
   // Keep the camera on the public-facing side of a terminal while landing.
   // Change from a three-quarter front angle into a trailing boom in the air.
   // Unwrap once about the fixed course, before adding any camera drift.
   // Interpolating a modulated shortest angle can jump 180° on the return.
   const base=f.r.heading+(f.back?pi:0)+.68
   // Whole cycles keep each camera pass identical to the audited one,
   // including the final centimetres of motion into a roof landing.
   const drift=freq=>S(tau*Math.round(f.r.period*freq/tau)*f.age/f.r.period+i)
   const boom=base+.18*drift(.19)
   const dockAngle=base+sweep(p.a-1.12-base)+.14*drift(.24)
   const roofAngle=base+sweep(q.a+1.08-base)+.16*drift(.21)
   let angle=mix(mix(dockAngle,boom,s0),roofAngle,1-s1)
   // The central berth sits beside a rotating observation crown. Swing
   // the boom toward the water until it has crossed that elevation.
   if(!f.r.type){
     const outward=S(angle-p.a)
     angle+=.47*smooth(.22,.71,outward)*(1-smooth(.005,.034,f.arc))
   }
   const d=mix(19.6,23.5+2.7*f.tilt,s0*s1)
   const eye=f.pos.clone().add(v(angle,0,mix(7.34,8.3+1.55*drift(.29),s0*s1),d))
   const aim=f.pos.clone().add(v(f.yaw,0,2.24,-2.57*f.tilt))
   return out(eye,aim,43+43*narrow)
 }
 // One shared, mipmapped sign atlas for all four bases, roof lobbies and aircraft.
 const atlas=document.createElement('canvas')
 atlas.width=1536;atlas.height=1152
 const pen=atlas.getContext('2d')
 function label(k,title,sub,color='#90f9ef',bg='#082a45'){
   pen.save();pen.translate(k%4*384,Math.floor(k/4)*96)
   pen.fillStyle=bg;pen.fillRect(0,0,384,96)
   pen.fillStyle=color;pen.fillRect(5,87,374,4)
   pen.textAlign='center';pen.font='700 43px "Microsoft YaHei",Arial,sans-serif'
   pen.fillStyle='#fdfffc';pen.fillText(title,192,48,354)
   pen.fillStyle=color;pen.font='bold 22px Arial';pen.fillText(sub,192,79,355);pen.restore()
 }
 for(const r of routes){
   label(r.i,r.id+'   '+types[r.type].name,'AIR RESCUE   /   '+types[r.type].code,'#fff4c0','#104660')
   label(r.i+12,r.id+'   +','RESCUE     '+types[r.type].code,'#fff6ce','#143855')
 }
 for(const q of hospitals){
   label(24+q.gate,q.name,'EMERGENCY   /   LIFT   ↑')
   label(28+q.gate,'←   '+stations[q.gate],'RESPONSE   /   '+['EAST','NORTH','WEST','SOUTH'][q.gate])
 }
 label(32,'空中救援','AIR AMBULANCE  +','#fff3ce','#be4728')
 label(33,'急诊通道','TRANSFER   /   24 H','#ffe8c3','#d54633')
 label(34,'转运  →','LIFT   /   24 H')
 label(35,'海上救援','SEA RESCUE   +')
 const atlasTex=new T.CanvasTexture(atlas);atlasTex.colorSpace=T.SRGBColorSpace;atlasTex.anisotropy=4
 const livery=new T.MeshBasicMaterial({map:atlasTex})
 function decals(parent,title){
   const pts=[],uv=[],ind=[]
   function plate(key,x,y,z,w,h,yaw=0,flat=false){
     const k=pts.length/3,u=key%4,vv=Math.floor(key/4)
     for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]]){
       const p=v(yaw,w*(i-.5),flat?0:h*(j-.5),flat?h*(.5-j):0)
       pts.push(p.x+x,p.y+y,p.z+z)
       uv.push((u+.006+i*.988)/4,1-(vv+.019+(1-j)*.962)/12)
     }
     ind.push(k,k+1,k+2,k,k+2,k+3)
   }
   plate.finish=()=>{
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
     g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind)
     const m=new T.Mesh(g,livery);m.name=title;parent.add(m);return m
   }
   return plate
 }
 const lamps=[],handover=[]
 // An unmanned sterile transfer pod. The receiving compartment lifts after
 // docking, then retracts before the doors close and the rotors spool up.
 function medicalPod(){
   const cart=new T.Group(),body=batch(cart,'急救转运舱 · 无人接驳底盘')
   const lift=group(cart,'恒温医疗箱'),casework=batch(lift,'转运箱')
   body.slab(0,.113,0,1.216,.225,1.053,.166,navy)
   body.slab(0,.337,0,1.321,.103,1.077,.165,white)
   body.slab(0,.437,0,1.34,.072,1.09,.166,aqua,.91)
   body.slab(0,.504,0,.782,.47,.71,.118,metal)
   for(let side of signs){
     for(let dir of signs){
       body.rod([dir*.421,.153,side*.41],[dir*.421,.153,side*.558],.148,dark,0,.148,12)
       body.rod([dir*.421,.153,side*.551],[dir*.421,.153,side*.572],.096,metal,0,.096,12)
       body.box(dir*.573,.267,side*.332,.13,.081,.16,warm,.91)
     }
     body.box(.621,.35,side*.281,.068,.071,.363,amber,.84)
   }
   casework.slab(0,.529,0,1.244,.589,1.073,.128,white)
   casework.slab(0,1.113,0,1.27,.07,1.107,.128,navy)
   casework.slab(0,1.18,0,1.279,.102,1.118,.13,0x20aaa4)
  casework.cylinder(0,1.282,0,.413,.396,.041,navy)
  casework.cylinder(0,1.321,0,.39,.39,.016,aqua,.83)
   for(let side of signs){
     casework.box(0,.827,.548*side,.38,.098,.045,red,.16)
     casework.box(0,.827,.548*side,.098,.38,.046,red,.16)
     casework.box(.622*side,.821,0,.043,.297,.712,navy)
     casework.box(.652*side,.821,0,.044,.046,.476,aqua,.84)
     for(let q of signs)casework.box(.494*q,.897,.54*side,.071,.672,.093,metal)
   }
   for(const q of signs){
     const z=q*.55
     for(const d of signs){
       const x=.421*d
       body.rod([x,.153,z],[x,.153,z+.03*q],.067,navy,0,.067,12)
       body.rod([x,.153,z+.03*q],[x,.153,z+.041*q],.035,pearl,0,.035,12)
       casework.box(.327*d,.854,z,.118,.18,.014,0x273e50)
       casework.box(.327*d,.896,z+.011*q,.068,.065,.013,pearl)
       casework.box(.327*d,.799,z+.011*q,.064,.026,.013,aqua,.72)
     }
     casework.box(0,1.103,z,.981,.024,.021,metal)
     casework.box(0,.582,z,.993,.031,.026,0x5c7589)
     casework.box(0,.558,z,.96,.011,.035,amber)
   }
   body.finish();casework.finish()
   return cart
 }
 const podPrototype=medicalPod()
 function beacons(g,x,y,z,r,count,id,clinic=false){
   const target=group(g,'应答灯',x,y,z)
   const b=batch(target,'转运灯标')
   for(let j=0;j<count;j++){
     if(clinic&&j===count/2)continue
     const a=tau*j/count
     b.box(C(a)*r,0,S(a)*r,.152,.056,.69,white,0,-a)
   }
   const mesh=b.finish()
   mesh.material=new T.MeshBasicMaterial({color:aqua})
   lamps.push({material:mesh.material,id,clinic})
 }
 // Flush anti-skid runner strips meet the feet at the survey datum. Keep
 // the centre stencil and the clear strip for the autonomous sample cart.
 function deckFittings(b,x,y,z,clinic,kind=0){
   const center=clinic?.71:kind?.91:1.16
   const inner=clinic?6.48:8.31
   for(const q of signs){
     if(clinic||kind!==1){
       for(const d of signs){
         const a=center+.017,r=3.945,length=r-a
         const X=x+(a+r)*.5*d,Z=z+q*1.219
         b.box(X,y-.047,Z,length,.094,.694,0x163344)
         for(let side of signs)b.box(X,y+.001,Z+side*.32,length,.005,.016,metal)
         for(let i=0;i<11;i++){
           const u=X+(i-5)*length/11
           b.box(u,y+.001,Z,.023,.006,.56,0x394a50)
         }
       }
     }
     if(clinic){
       for(const d of signs){
         const a=center+.017,r=3.773,length=r-a
         const X=x+(a+r)*.5*d,Z=z+q*2.588
         b.box(X,y-.022,Z,length,.044,.344,0xc7d2d1)
         b.box(X,y+.001,Z+.151*q,length,.006,.018,0x586166)
       }
     }
     // Low mounting shoes under the pad edge handrails.
     if(clinic)for(let k=-5;k<=5;k++){
       const X=x+k*1.81,Z=z+q*10.815
       b.box(X,y+.013,Z,.227,.094,.185,navy)
       b.box(X,y+.068,Z,.174,.024,.166,pearl)
     }
   }
   const floor=clinic?y-(kind===10?.045:.09):y-.059
   for(let j=0;j<16;j++){
     const a=(j+.5)*tau/16
     if(Math.abs(S(a))<.314||Math.abs(C(a))<.34)continue
     const X=x+inner*C(a),Z=z+inner*S(a)
     b.cylinder(X,floor+.002,Z,.18,.18,.011,navy,0,12)
     b.cylinder(X,floor+.012,Z,.116,.116,.006,metal,0,10)
     b.box(X,floor+.021,Z,.163,.014,.044,dark,0,-a)
     b.box(X+.29*C(a),floor+.013,Z+.29*S(a),.066,.017,.316,amber,0,-a)
   }
   for(let q of signs){
     for(let side of signs){
       const a=clinic?5.29:7.08,X=x+side*a,Z=z+q*(a-.463)
       b.box(X,floor+.006,Z,.684,.011,.474,navy)
       for(let j=-4;j<=4;j++)b.box(X+.07*j,floor+.015,Z,.021,.013,.422,metal)
     }
   }
 }
 function base(j){
   const a=pi*j/2,g=frame(a,1900,stations[j]+' · 飞行甲板',stage)
   const main=batch(g,'转运廊与平台 · '+stations[j],{cast:true,receive:true})
   const detail=group(g,'救援甲板导视')
   const trim=batch(detail,'甲板栏杆与环灯')
   const plate=decals(detail,'救援机坪编号')
   const y=17.67
   staticGroups.push({g,detail,origin:g.position,range:450})
   // Rails stop at each bridge landing. Existing lift and tower approaches
   // retain their full width through the central pad.
   function rim(x,z,r,openings){
     const n=72
     let prev=false
     for(let j=0;j<n;j++){
       const a=tau*j/n,b=tau*(j+1)/n
       if(openings.some(q=>Math.abs(sweep((a+b)/2-q))<(3.15/r))){prev=false;continue}
       const p=(angle,h)=>[x+r*C(angle),y+h,z+r*S(angle)]
       if(!prev)trim.rod(p(a,-.23),p(a,1.09),.076,navy)
       trim.rod(p(b,-.23),p(b,1.09),.073,navy)
       trim.beam(p(a,1.09),p(b,1.09),.083,.101,pearl)
       trim.beam(p(a,.61),p(b,.61),.047,.057,metal)
       if(j%4===0)trim.box(x+r*C(b),y+1.13,z+r*S(b),.18,.12,.18,amber,.82)
       prev=true
     }
   }
   const beta=Math.atan2(44,-41),span=Math.hypot(41,44)
   rim(-45,0,17.65,[0,pi,beta,-beta])
   for(let n=0;n<3;n++){
     const i=3*j+n,side=n===1?1:-1,x=n?-86:-45,z=n?side*44:0
     const tone=types[n].color
     if(n){
       // Keep the entire lower shaft within the civil engineer's 5.8 m
       // reservation. The flared deck starts above the service road.
       main.cylinder(x,-1,z,5.79,5.69,3,navy,0,24)
       main.cylinder(x,2,z,5.69,5.44,.54,amber,.26,24)
       main.cylinder(x,2.54,z,5.44,4.44,9.17,pearl,0,24)
       main.cylinder(x,11.71,z,4.44,14.24,3.78,navy,0,32)
       for(let k=0;k<12;k++){
         const a=k*tau/12
         main.rod([x+4.52*C(a),11.82,z+4.52*S(a)],[x+14.41*C(a),15.51,z+14.41*S(a)],.48,metal,0,.67,6)
       }
       for(const [base,r,h,c,l] of [[15.39,16.23,.76,navy,0],[16.15,16.49,.26,aqua,.7],
        [16.41,16.66,.88,white,0],[17.29,16.69,.27,tone,.15],[17.56,16.46,.11,0x27536b,0]]){
         main.cylinder(x,base,z,r,r,h,c,l,48)
       }
       rim(x,z,16.21,[side*(beta-pi)])
       const cx=side*beta
       const w=(r,d,h)=>[-45+C(cx)*r-S(cx)*d,y+h,S(cx)*r+C(cx)*d]
       const lo=17.34,hi=span-15.91
       main.beam(w(lo,0,-.56),w(hi,0,-.56),1.12,5.28,pearl)
       // beam() aligns an X axis to the direction of the span; Y stays up.
       main.beam(w(lo,0,-.97),w(hi,0,-.97),.36,5.37,navy)
       main.beam(w(lo,0,.012),w(hi,0,.012),.022,4.84,0x6994a7)
       for(let q of signs){
         main.beam(w(lo,2.643*q,-.54),w(hi,2.643*q,-.54),.15,.076,aqua,.72)
         trim.beam(w(lo,2.344*q,1.09),w(hi,2.344*q,1.09),.11,.111,navy)
         trim.beam(w(lo,2.344*q,.76),w(hi,2.344*q,.76),.052,.062,pearl)
         trim.beam(w(lo,2.344*q,.36),w(hi,2.344*q,.36),.052,.062,pearl)
         trim.beam(w(lo,1.95*q,.032),w(hi,1.95*q,.032),.014,.087,white)
         for(let l=0;l<=13;l++){
           const r=mix(lo,hi,l/13)
           trim.rod(w(r,2.344*q,-.03),w(r,2.344*q,1.12),.071,navy)
           if(l%3===0)trim.rod(w(r,2.344*q,1.12),w(r,2.344*q,1.24),.092,warm,.91)
         }
       }
       const m=w(hi-3,0,.043)
       plate(i,...m,3.55,.92,-cx-pi/2,true)
       for(let l=0;l<5;l++)for(let q of signs){
         const r=lo+3.4+l*4.03
         trim.beam(w(r,.541*q,.046),w(r+.401,0,.046),.016,.103,warm)
       }
       main.arc(x,y+.025,z,10.85,.063,amber,.26,[pi/2,0,0],tau,64,4)
       for(let q of signs)main.box(x,y+.034,z+q*3.01,10.13,.051,1.68,white)
       main.box(x,y+.034,z,1.81,.051,4.39,white)
     }
     const rp=n?13.54:13.3
     for(let k=0;k<48;k++){
       const a=tau*k/48
       trim.box(x+rp*C(a),y+.024,z+rp*S(a),k%4?.32:.71,.031,.122,k%4?pearl:amber,0,-a)
     }
     for(let q of signs){
       const dr=n?12.04:14.29
       plate(i,x,y+.069,z+q*dr,5.53,1.409,q>0?0:pi,true)
       for(let k=0;k<3;k++){
         const u=x+(k-1)*1.68
         trim.box(u,y+.039,z+q*(dr+.97),1.34,.032,.26,tone,.24)
       }
     }
     deckFittings(trim,x,pads[i].position.y,z,false,n)
     beacons(detail,x,y+.074,z,n?14.74:15.73,24,i)
   }
   main.finish();trim.finish();plate.finish()
 }
 function clinic(q){
   const {a,position,gate,site}=q,g=group(stage,q.name+' · 空中急救站')
   g.position.copy(position);g.rotation.y=a
   const detail=group(g,'急诊转运设施')
   staticGroups.push({g,detail,origin:position,range:345})
   const b=batch(g,'急诊升降厅与平台',{cast:true,receive:true})
   const f=batch(detail,'急诊平台边灯')
   const plate=decals(detail,'急诊平台导向牌')
   if(site===10){
     // The south clinic's existing outdoor therapy area remains accessible
     // in the shade, with every support outside the garden path.
     for(let q of signs)for(let k of signs){
       b.cylinder(q*10.42,-8.43,k*10.66,.48,.385,7.39,pearl)
       b.cylinder(q*10.42,-1.14,k*10.66,.385,.89,.55,navy)
       b.box(q*10.42,-7.83,k*10.66,.898,.25,.84,amber)
     }
     b.slab(0,-.83,0,22.86,.75,23.4,1.82,navy,0,metal)
     b.slab(0,-.25,0,22.95,.082,23.51,1.82,aqua,.92)
     b.cylinder(0,-.076,0,9.84,9.84,.031,0x216277,0,48)
     b.arc(0,-.051,0,8.48,.043,amber,.33,[pi*.5,0,0],tau,48,5)
     for(let side of signs)b.box(0,-.022,2.46*side,8.5,.043,1.4,white)
     b.box(0,-.022,0,1.4,.043,3.52,white)
   }
   // Short stretcher passage leads directly from the pad into the ward.
   b.box(-11.53,-.35,0,4.96,.692,6.24,pearl)
   // Short flush ramp to the painted concrete below the raised threshold.
   const sill=site===10?-.045:-.09
   b.beam([-9.067,-.052,0],[-8.045,sill-.042,0],.099,2.42,pearl)
   b.box(-13.906,1.66,0,.642,3.51,6.74,navy)
   b.slab(-12.85,2.938,0,2.654,1.321,6.81,.34,navy)
   b.slab(-12.83,4.24,0,3.03,.34,7.21,.32,white)
   b.slab(-12.83,4.08,0,3.08,.153,7.25,.37,aqua,.83)
   b.box(-11.56,3.48,0,.312,1.08,6.43,blue)
   b.box(-12.55,2.913,0,1.36,.069,2.85,warm,.76)
   b.box(-13.573,1.62,0,.038,2.65,3.49,blue)
   b.box(-13.547,1.61,0,.059,.224,.996,white,.59)
   b.box(-13.547,1.61,0,.059,.991,.227,white,.59)
   plate(24+gate,-11.383,3.48,0,4.28,.961,pi/2)
   const doors=[],cart=podPrototype.clone()
   detail.add(cart)
   handover.push({gate,cart,lift:cart.getObjectByName('恒温医疗箱'),doors})
   for(let side of signs){
     b.box(-12.927,1.437,side*2.54,1.744,3.004,1.695,navy)
     b.box(-11.85,1.437,side*3.378,.67,3.004,.089,navy)
     b.box(-11.615,1.437,side*2.519,.228,3.004,1.68,navy)
     b.box(-12.85,1.472,side*1.673,.134,2.706,.056,aqua,.8)
     const door=group(g,'急诊滑门'),leaf=batch(door,'急诊滑门 · 门扇')
     leaf.box(-11.885,1.471,side*.844,.164,2.922,1.68,white)
     leaf.box(-11.796,1.74,side*.844,.044,1.478,1.375,glass,2)
     leaf.box(-11.799,.49,side*.844,.044,.18,1.647,0x00c3af)
     leaf.finish();doors.push({door,side})
     b.box(-11.5,1.423,side*1.879,.36,2.85,.279,aqua,.77)
     b.box(-11.5,1.432,side*2.682,.26,2.874,1.24,0x00a594)
     b.box(-11.343,1.482,side*2.682,.094,.881,.249,white,.51)
     b.box(-11.343,1.482,side*2.682,.094,.249,.881,white,.51)
     for(let k=-5;k<=5;k++){
       const x=k*1.81
       f.rod([x,site===10?-.17:-.964,side*10.815],[x,1.04,side*10.815],.046,metal)
     }
     for(let h of [.38,.72,1.04])f.beam([-9.05,h,side*10.815],[9.05,h,side*10.815],.07,.07,h===1.04?white:metal)
     for(let x of [-10.98,-10.32,-9.66,-9,-8.34,-7.68,-7.02]){
       f.box(x,.012,side*1.698,.459,.02,.123,amber)
     }
     plate(33,0,.008,side*7.24,3.81,.961,side>0?0:pi,true)
   }
   f.box(-11.01,-.003,0,.171,.008,3.73,metal)
   deckFittings(f,0,0,0,true,site)
   beacons(detail,0,.009,0,9.11,16,gate,true)
   b.finish();f.finish();plate.finish()
 }
 for(let j=0;j<4;j++){base(j);clinic(hospitals[j])}
 function receive(){
   for(const {gate,doors,cart,lift} of handover){
     let frame
     for(let i=3*gate;i<3*gate+3;i++)if(fleet[i].state.ward)frame=fleet[i].state
     const type=frame?.r.type??0
     const elapsed=frame?frame.age-frame.r.leg:0
     const remaining=frame?frame.r.hold-elapsed:0
     const time=Math.min(elapsed,remaining)
     const opened=smooth(1.98,3.91,time)
     for(const {door,side} of doors)door.position.z=side*1.622*opened
     cart.visible=opened>.001
     const u=smooth(4.65,11.74,time)
     const x=mix(-12.724,exchangePoints[type][2],u)
     const z=exchangePoints[type][3]*smooth(-10.16,-7.975,x)
     const deck=hospitals[gate].site===10?-.045:-.09
     cart.position.set(x,mix(-.001,deck,smooth(-9.54,-7.47,x)),z)
     cart.rotation.y=type===2?.83*S(pi*clamp((x+10.16)/2.185,0,1)):0
     lift.position.y=.406*smooth(11.9,13.24,time)
   }
 }
 // Three original rescue airframes. Local -Z is forward. All deck heights
 // are measured at the wheels or skids, not at the visual centre of mass.
 const templates=[]
 // Laminated, subtly tinted glazing. The translucent shell is a single
 // curved patch over a real unoccupied cockpit, sharing the district sky.
 const glassLibrary=typeof districtSkins!=='undefined'&&districtSkins.get(scene)
 const visorShader={
   uniforms:{},
   vertexShader:`
     varying vec3 hit,axis;
     void main(){
       vec4 p=modelMatrix*vec4(position,1.);
       hit=p.xyz;
       axis=mat3(modelMatrix)*normal;
       gl_Position=projectionMatrix*viewMatrix*p;
     }`,
   fragmentShader:`
     varying vec3 hit,axis;
     void main(){
       vec3 incoming=normalize(hit-cameraPosition);
       vec3 N=normalize(axis);
       float fresnel=pow(clamp(1.-abs(dot(N,incoming)),0.,1.),4.);
       vec3 reflected=reflect(incoming,N);
       ${glassLibrary?`
         vec3 sky=districtReflection(hit,reflected,1.18);
         float sun=pow(max(0.,dot(reflected,uDistrictSun)),384.)*(1.-uDistrictNight);
         vec3 city=districtLight(hit);
         vec3 tint=mix(vec3(.011,.034,.046),vec3(.005,.013,.021),uDistrictNight);
       `:`
         vec3 sky=mix(vec3(.07,.14,.19),vec3(.46,.65,.86),smoothstep(-.2,.35,reflected.y));
         float sun=0.;
         vec3 city=vec3(0.);
         vec3 tint=vec3(.011,.034,.046);
       `}
       vec3 spec=sky*vec3(.28,.385,.44)*(1.+.97*fresnel);
       spec+=city*.12+vec3(1.,.868,.621)*sun*1.4;
       gl_FragColor=vec4(tint+spec,.554+.422*fresnel);
       #include <colorspace_fragment>
     }`
 }
 if(glassLibrary)glassLibrary.attach(visorShader,['reflection'])
 const glazing=new T.ShaderMaterial({...visorShader,transparent:true,depthWrite:false})
 // Smoked side panes. The glazing reads the same local sky, light spill
 // and weather as the curved flight deck. A shallow window reveal and the
 // cabinets behind it are resolved in *airframe* space as the camera moves.
 const sideSpec={
   uniforms:{filmNoise:{value:globalThis.stock?.smut||null}},
   vertexShader:`
    attribute vec3 port;
    varying vec3 p,localP,N,viewP,seal;
    void main(){
      vec4 world=modelMatrix*vec4(position,1.);
      p=world.xyz;localP=position;
      viewP=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);
      seal=port;N=mat3(modelMatrix)*normal;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
   fragmentShader:`
    uniform sampler2D filmNoise;
    varying vec3 p,localP,N,viewP,seal;
    float slat(float x,float r,float w){return 1.-smoothstep(r-w,r+w,abs(x));}
    void main(){
      vec2 q=localP.zy-seal.xy;
      vec3 incident=normalize(p-cameraPosition);
      vec3 normal0=normalize(N);
      vec3 lens=normalize(viewP-localP);
      float d=length(viewP-localP);
      vec2 shift=lens.zy/max(.031,abs(lens.x));
      vec2 seat=q-.281*shift;
      vec2 backing=q-1.184*shift;
      vec2 face=q-.052*shift;
      float aa=max(.0045,min(.037,d*.00089));
      float frame=slat(face.x,.413,aa)*slat(face.y,.317,aa);
      float mask=slat(face.x,.426,aa)*slat(face.y,.332,aa);
      float frost=texture2D(filmNoise,localP.zy*.531).r;
      vec3 nx=normalize(dFdx(p)*dFdy(q.y)-dFdy(p)*dFdx(q.y)+vec3(.00000001));
      vec3 n=normalize(normal0+.005*nx*(frost-.5)+.019*q.x*nx);
      vec3 ray=reflect(incident,n);
      float edge=pow(1.-abs(dot(n,incident)),4.);
      ${glassLibrary?`
       vec3 sky=districtReflection(p,ray,1.13);
       vec3 bounce=districtLight(p);
       float ambient=uDistrictNight,storm=uDistrictWet;
       float spark=pow(max(0.,dot(uDistrictSun,ray)),362.)*(1.-ambient)*(1.-storm);
      `:`
       vec3 sky=vec3(.127,.26,.36),bounce=vec3(.01);
       float ambient=0.,storm=0.,spark=0.;
      `}
      float key=1.-.654*ambient;
      // Reflected shelves, soft rubber trims and an interior reading light.
      float side=sign(localP.x);
      float index=seal.z;
      vec3 room=vec3(.014,.042,.061);
      vec2 grid=vec2((backing.x+index*1.086+.189)*1.52,backing.y*2.42);
      vec2 gap=abs(fract(grid)-.5);
      float slab=slat(gap.x,.469,aa*1.6)*slat(gap.y,.44,aa*2.1);
      room+=slab*vec3(.046,.052,.049)*key;
      float stripe=slat(backing.y-.198,.054,aa+.008);
      room+=stripe*vec3(.164,.343,.374)*(.69+.31*slat(backing.x,.353,aa));
      float lamp=slat(seat.y-.267,.012,aa)*slat(seat.x,.38,aa);
      room+=vec3(.509,.613,.619)*lamp;
      vec2 row=q-shift*.744;
      float caseX=slat(row.x+.12*side-.16*index,.216,aa);
      float luggage=caseX*smoothstep(-.158,-.133,.053-row.y)*step(row.y,.077);
      room=mix(room,vec3(.013,.056,.071)+.022*slat(row.y-.03,.01,aa),luggage);
      room=mix(vec3(.013,.025,.031)*key,room,frame);
      room+=vec3(.098,.116,.144)*max(.0,mask-frame)*key;
      float coating=clamp(.219+.51*edge+.043*frost+.048*storm,.17,.82);
      vec3 diffusion=sky*vec3(.702,.867,.949)*coating+vec3(.019,.028,.039)*key;
      vec3 color=diffusion+room*(.71-.42*edge)+bounce*.095;
      color+=spark*vec3(1.,.853,.538);
      float rubber=slat(q.x,.429,.007)*slat(q.y,.335,.008);
      gl_FragColor=vec4(mix(color*.18,color,rubber),1.);
      #include <colorspace_fragment>
    }`
 }
 if(glassLibrary)glassLibrary.attach(sideSpec,['reflection'])
 const compartment=new T.ShaderMaterial(sideSpec)
 // Create one welded surface before separating paint and glass, leaving the
 // vertex normals unbroken across trims and changes in surface colour.
 function panels(columns,rows,point,coat,body,wrapped=false,reverse=false){
   const pts=[],idx=[],parts=new Map()
   const stride=columns+(wrapped?0:1)
   for(let j=0;j<=rows;j++)for(let k=0;k<stride;k++)pts.push(...point(j,k))
   for(let j=0;j<rows;j++)for(let k=0;k<columns;k++){
     const a=j*stride+k,b=j*stride+(k+1)%stride,c=b+stride,d=a+stride
     const key=coat(j,k),order=reverse?[a,d,c,c,b,a]:[a,b,c,c,d,a]
     if(!parts.has(key))parts.set(key,[])
     parts.get(key).push(...order);idx.push(...order)
   }
   const surface=new T.BufferGeometry()
   surface.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   surface.setIndex(idx)
   surface.computeVertexNormals()
   for(const [key,faces] of parts){
     const ref=new Map(),p=[],n=[],order=[]
     for(const i of faces){
       if(!ref.has(i)){
         ref.set(i,p.length/3)
         for(let d=0;d<3;d++){
           p.push(pts[3*i+d]);n.push(surface.attributes.normal.array[3*i+d])
         }
       }
       order.push(ref.get(i))
     }
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(p,3))
     g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
     g.setIndex(order)
     body(g,key)
   }
 }
 const unit=[1,1,1],origin=[0,0,0],seal=0x0a151e,chrome=0xbccdd1,soft=0x294664,amberTape=0xffb344
 const profiles=[
   // Station, half beam, half height and centre height of the fuselage.
   [[-6.24,.09,.065,1.97],[-6.02,.72,.34,2],[-5.51,1.107,.61,2.1],[-5.08,1.27,.87,2.13],
    [-4.21,1.427,1.185,2.24],[-3.28,1.564,1.415,2.34],[-2.39,1.61,1.455,2.35],
    [2.38,1.61,1.455,2.35],[3.32,1.493,1.298,2.367],[4.35,1.128,1.02,2.49],
    [5.21,.638,.571,2.67],[5.81,.268,.219,2.78]],
   [[-5.42,.17,.17,1.92],[-5.27,.92,.447,1.9],[-4.92,1.59,.811,1.99],[-4.323,1.85,1.19,2.087],
    [-3.427,1.974,1.473,2.17],[-2.57,2.046,1.56,2.2],[-1.928,2.061,1.57,2.2],
    [1.914,2.061,1.57,2.2],[2.975,1.981,1.42,2.221],[3.93,1.768,1.212,2.23],
    [4.578,1.376,.955,2.26],[4.72,1.287,.858,2.274]],
   [[-4.21,.12,.13,1.85],[-4.12,.761,.5,1.9],[-3.871,1.077,.935,1.988],[-3.39,1.253,1.222,2.074],
    [-2.988,1.322,1.392,2.13],[-2.37,1.396,1.451,2.21],[-1.927,1.432,1.441,2.253],
    [1.691,1.432,1.441,2.253],[2.48,1.172,1.126,2.45],[3.08,.78,.7,2.55],
    [3.59,.472,.428,2.85],[5.524,.196,.236,3.019]]
 ]
 function prototype(type){
   const root=new T.Group(),t=types[type],{color,edge}=t
   const h=batch(root,t.name+' · 机体',{cast:true,receive:true})
   const b=h.box,rod=h.rod,orb=h.ellipse,tide=type===1,finch=type===2,egret=type===0
   const ribs=profiles[type],N=32,expo=tide?.662:.766
   const round=(x,p)=>Math.sign(x)*Math.abs(x)**p
   // Monotone tangents keep each bulkhead within its measured section,
   // including the flat-sided medical compartment between ribs 6 and 7.
   function profile(u,i){
     const k=Math.min(ribs.length-2,Math.floor(u)),f=u-k
     if(!f)return ribs[k][i]
     if(i===0)return mix(ribs[k][0],ribs[k+1][0],f)
     const slope=j=>(ribs[j+1][i]-ribs[j][i])/(ribs[j+1][0]-ribs[j][0])
     const derivative=j=>{
       if(!j)return slope(0)
       if(j===ribs.length-1)return slope(j-1)
       const a=slope(j-1),b=slope(j)
       return a*b<=0?0:2*a*b/(a+b)
     }
     const dz=ribs[k+1][0]-ribs[k][0],g=1-f
     return mix(ribs[k][i],ribs[k+1][i],f*f*(3-2*f))+dz*f*g*(g*derivative(k)-f*derivative(k+1))
   }
   function section(j,k,off=0){
     const a=k*tau/N
     // Turn the streamlines through the nose with a shallow tangent. A
     // circular tip blends into the squarer cabin, with no specular pinch.
     const shape=mix(1,expo,smooth(0,1.9,j))
     const nose=j<1?.884*j*(1-j)**2*(ribs[1][0]-ribs[0][0]):0
     return [(profile(j,1)+off)*round(C(a),shape),profile(j,3)+(profile(j,2)+off)*round(S(a),shape),profile(j,0)-nose]
   }
   const stations=[0,.125,.25,.375,.50,.625,.75,.875,1,1.333,1.666,2,2.5,3,3.5,4,4.5,5,5.5,6,7,7.5,8,8.5,9,9.5,10,10.5,11]
   panels(64,stations.length-1,(j,k)=>section(stations[j],k*.5),(ix,col)=>{
     const j=Math.floor(stations[ix]),k=col>>1
     if(j>=2&&j<6&&k<16)return 'visor'
     let co=k>=20&&k<28?navy:k>=16?color:white
     if(k===19||k===28)co=edge
     if(k===16||k===31)co=pearl
     if(j===0)co=seal
     if(j===1&&k<16)co=color
     if(j>=8&&k<16)co=j===9?color:white
     return co
   },(geom,key)=>{
     if(key!=='visor')h.geo(geom,origin,unit,key)
     else{
       const cabin=new T.Mesh(geom,glazing)
       cabin.name=t.name+' · 弯曲夹层风挡'
       cabin.userData.travels=true
       cabin.castShadow=true
       root.add(cabin)
     }
   },true)
   for(const j of [0,ribs.length-1])for(let k=0;k<64;k++)
     h.poly([0,ribs[j][3],ribs[j][0]],section(j,k*.5),section(j,(k+1)*.5),null,seal,0,j===0)
   // Shallow slatted fresh-air intake in the centre of the removable cowl.
   const [noseZ,halfW,halfH,noseY]=ribs[0]
   const ventW=halfW+.098,ventH=halfH+.029
   orb(0,noseY,noseZ+.009,ventW,ventH,.032,metal,0,0,14)
   orb(0,noseY,noseZ-.002,ventW*.95,ventH*.89,.033,seal,0,0,14)
   for(let i=-2;i<=2;i++){
     const v=i*.269,y=noseY+v*ventH,z=noseZ-.038+.013*Math.abs(v)
     b(0,y,z,ventW*(1.63-1.19*v*v),.013,.023,0x3c4754,0,[.279,0,0])
   }
   for(let k of [0,3,8,13,16])for(let j=2;j<6;j+=.5){
     rod(section(j,k,.012),section(j+.5,k,.012),k===8?.052:.037,seal,0,undefined,6)
     rod(section(j,k,.038),section(j+.5,k,.038),k===8?.032:.017,k===8?pearl:soft,0,undefined,6)
   }
   for(const j of [2,6])for(let k=0;k<16;k+=.5){
     rod(section(j,k,.016),section(j,k+.5,.016),j===2?.042:.059,seal,0,undefined,6)
     rod(section(j,k,.041),section(j,k+.5,.041),j===2?.019:.034,j===2?soft:white,0,undefined,5)
   }
   // Back wall and dashboard stop the glass visually at the cabin floor.
   // Window reflections show depth against seats, instruments and sills.
   const bulkhead=ribs[6][0],deck=ribs[6][3]
   for(let k=0;k<16;k+=.5)
     h.poly([0,deck,bulkhead],section(6,k),section(6,k+.5),null,0x142737,0,true)
   for(let j=2;j<6;j+=.5){
     h.poly(section(j,16),section(j+.5,16),section(j+.5,0),section(j,0),0x0c1a25)
   }
   b(0,deck+.49,bulkhead-.026,.77,.97,.065,seal)
   b(0,deck+.63,bulkhead-.067,.59,.40,.031,soft)
   b(0,deck+1.068,bulkhead-.054,.74,.033,.029,pearl,.39)
   const dash=ribs[4],seatX=ribs[6][1]*.421
   h.slab(0,dash[3]-.019,dash[0],dash[1]*1.491,.198,.547,.121,seal)
   for(let side of signs){
     const x=side*seatX,u=side*dash[1]*.423,z=bulkhead-.319
     h.slab(x,deck-.17,z,.553,.637,.284,.085,0x263746)
     h.slab(x,deck+.341,z,.476,.267,.224,.071,seal)
     h.slab(x,deck+.586,z,.421,.217,.208,.064,0x2a4355)
     b(x,deck+.656,z-.114,.321,.035,.023,0x7ca0a0)
     for(let d of signs)b(x+.187*d,deck+.162,z-.158,.053,.52,.057,seal,0,[.223,0,0])
     h.slab(u,dash[3]+.173,dash[0],.644,.189,.45,.067,0x172c3a)
     b(u,dash[3]+.368,dash[0],.627,.039,.464,0x071723)
     b(u,dash[3]+.287,dash[0]+.227,.452,.121,.014,0x37e6e5,.55)
     for(let i=0;i<5;i++)b(u-.17+i*.082,dash[3]+.304,dash[0]-.233,.053,.032,.011,i===2?amber:0x25b7c0,.56)
     // Parked wipers are curved to follow the glazing rather than floating
     // on an imaginary flat screen midway through the cabin.
     const wipe=k=>section(2.43+.103*(k-4),side<0?16-k:k,.06)
     const pivot=side<0?12:4
     const arm=section(2.095,pivot,.052)
     rod(section(1.855,pivot,.025),arm,.034,seal,0,.029,8)
     rod(arm,wipe(5.47),.022,seal,0,.016,6)
     for(let k=3.6;k<7.03;k+=.43)rod(wipe(k),wipe(k+.43),.014,seal,0,.014,5)
     orb(...arm,.044,.035,.039,metal,0,0,9)
   }
   const [forward,width,height,mid]=ribs[6]
   const tail=ribs[7][0],sideX=(y,of=0)=>width*Math.max(0,1-Math.pow(Math.abs((y-mid)/height),2/expo))**(expo/2)+of
   const midZ=(forward+tail)*.5,doorZ=forward+.706
   const windowTop=mid+.821,windowBase=mid+.133
   const by=mid+.004
   const plusZ=tail-.66,panes=[],port=[],norm=[],facets=[]
   for(let sign of signs){
     const X=x=>sign*x
     // Flat trailing window panels and rebated loading doors. The horizontal
     // stripe below the windows carries the registration for each aircraft.
     function pane(z,hw,top,bottom,off,co,fx=0,r=.124){
       const lines=[bottom,bottom+r*.133,bottom+r*.5,bottom+r]
       for(let i=1;i<=4;i++)lines.push(mix(bottom+r,top-r,i/5))
       lines.push(top-r,top-r*.5,top-r*.133,top)
       const pt=(j,d)=>{
         const y=lines[j],inset=Math.max(0,r-Math.min(y-bottom,top-y))
         const w=hw-r+Math.sqrt(Math.max(0,r*r-inset*inset))
         return [X(sideX(y,off)),y,z+d*w]
       }
       panels(1,lines.length-1,(j,k)=>pt(j,k?-1:1),()=>0,g=>{
         if(fx!==2)return h.geo(g,origin,unit,co,fx)
         const at=panes.length/3
         panes.push(...g.attributes.position.array)
         norm.push(...g.attributes.normal.array)
         for(let j=0;j<g.attributes.position.count;j++)port.push(z,(top+bottom)*.5,(z-doorZ)/(egret?1.105:1.072))
         for(let i of g.index.array)facets.push(i+at)
       },false,sign<0)
     }
     for(let n=0;n<(egret?3:2);n++){
       const z=doorZ+n*(egret?1.105:1.072)
       pane(z,.507,windowTop+.064,windowBase-.072,.026,metal)
       pane(z,.482,windowTop+.041,windowBase-.047,.042,seal)
       pane(z,.439,windowTop,windowBase,.056,0x183850,2)
       b(X(sideX(windowBase-.054,.062)),windowBase-.06,z,.014,.022,.685,soft)
       for(const v of signs)b(X(sideX(windowBase-.046,.077)),windowBase-.046,z+v*.303,.017,.017,.018,chrome)
     }
     for(let z of [forward+.12,forward+1.252,tail-.114]){
       let last
       for(let y of [mid-.996,mid-.82,mid-.442,mid-.22,mid,mid+.44,mid+.865,mid+1.108]){
         const q=[X(sideX(y,.017)),y,z]
         if(last)rod(last,q,.016,navy,0,undefined,4)
         last=q
       }
     }
     b(X(width+.007),mid-.046,doorZ+.286,.075,.086,.231,navy)
     b(X(width+.057),mid-.055,doorZ+.286,.034,.035,.174,pearl)
     b(X(width-.05),mid-.965,doorZ,.411,.114,1.111,metal)
     b(X(width+.148),mid-.94,doorZ,.058,.06,.934,amber)
     const x=width+.052
     b(X(x),mid-.277,midZ-.092,.056,.43,1.731,navy)
     // White plus on coral illuminated enamel, with a protected handle below.
     const cy=mid+.358
     pane(plusZ,.481,cy+.484,cy-.484,.014,metal,0,.083)
     pane(plusZ,.458,cy+.46,cy-.46,.021,red,0,.075)
     pane(plusZ,.093,cy+.344,cy-.344,.036,white,.31,.014)
     for(let k of signs)pane(plusZ+.216*k,.13,cy+.091,cy-.091,.035,white,.31,.011)
     // The landing lights follow the tangent of the nose. The inner lip
     // clears the cowl on all three profiles even when viewed end-on.
     const r=ribs[1],ox=r[1]*.68
     const yaw=-sign*Math.atan((r[0]-noseZ)/(r[1]-halfW))
     const level=r[3]-.035,lipZ=r[0]-.063-.595*(r[0]-noseZ)
     const lamp=d=>[X(ox)-S(yaw)*d,level,lipZ-C(yaw)*d]
     orb(...lamp(-.122),.209,.113,.117,navy,0,yaw,18)
     orb(...lamp(-.024),.184,.089,.052,seal,0,yaw,20)
     orb(...lamp(.004),.151,.067,.034,warm,.85,yaw,24)
     // A removable sill, a rubber door seal, recessed grip and running tread.
     b(X(width+.02),mid-.026,doorZ-.106,.036,.023,1.53,0x2a4652)
     b(X(width+.068),mid-.045,doorZ+.142,.053,.102,.056,seal)
     b(X(width+.052),mid-.098,doorZ+.14,.018,.018,.055,edge,.31)
     for(const z of [doorZ-.564,doorZ+.572]){
       b(X(width+.014),mid-.191,z,.044,.081,.079,chrome)
       b(X(width+.036),mid-.196,z,.017,.034,.026,soft)
       const u=mid+.975,x=sideX(u,.034)
       b(X(x),u,z,.051,.081,.067,pearl,0,[0,0,sign*.57])
     }
     for(let j=0;j<9;j++)b(X(width+.008),mid-.905,doorZ+(j-4)*.101,.257,.016,.029,dark)
     for(const q of signs){
       rod([X(width-.31),mid-.888,doorZ+.436*q],[X(width+.073),mid-1.02,doorZ+.436*q],.031,seal)
       b(X(x+.028),mid-.281,midZ-.092+q*.864,.028,.354,.038,chrome)
       for(let c of signs){
         const y=cy+.414*c
         const cx=sideX(y,.025)
         rod([X(cx-.009),y,plusZ+.411*q],[X(cx+.005),y,plusZ+.411*q],.013,metal,0,.013,6)
       }
     }
     for(const d of [.968,.624])for(let j=0;j<3;j++){
       const z=doorZ+.42+j*.712
       const dist=d
       b(X(sideX(mid-dist,.024)),mid-dist,z,.038,.012,.619,d>.8?edge:soft,0,[0,0,-sign*.45])
     }
     {
       const k=sign<0?18:30
       for(let j=1;j<5;j+=.5)rod(section(j,k,.014),section(j+.5,k,.014),.01,soft,0,undefined,4)
       for(let j=7;j<9;j+=.5)rod(section(j,k,.014),section(j+.5,k,.014),.012,soft,0,undefined,4)
     }
     h.geo(kit.cache('oval gasket',()=>new T.TorusGeometry(1,.108,6,24)),lamp(.028),[.163,.075,.127],chrome,0,yaw)
     orb(...lamp(.03),.091,.045,.019,0xfff5d9,1,yaw,20)
     const anchor=section(1.81,sign<0?12:4,.026)
     orb(...anchor,.057,.056,.042,seal,0,0,7)
     orb(anchor[0],anchor[1]+.015,anchor[2]-.029,.036,.036,.022,pearl,.53,0,7)
     if(!finch)for(let k=0;k<4;k++){
       const m=ribs[8],j=k*.125
       b(X(m[1]-.185*j),m[3]+.16,m[0]+j,.067,.499,.056,navy,0,[.33,-sign*.25,0])
     }
     function wing(x0,x1,y0,y1,z0,z1,l0,l1,h0,h1,co){
       const p=(i,d,k)=>[X(i?x1:x0),(i?y1:y0)+d*(i?h1:h0),(i?z1:z0)+k*(i?l1:l0)]
       if(x1-x0>1.42&&Math.abs(y1-y0)<.72&&l1>.28){
         const edgeCurve=[[-1,-.146],[-.93,-.667],[-.71,-.912],[-.24,-1],[.45,-.817],
           [.927,-.411],[1,-.077],[.999,.146],[.617,.68],[.251,.916],[-.24,1],[-.71,.931],[-.94,.648],[-1,.213]]
         const wingPoint=(u,k,off=0)=>{
           const [s,t]=edgeCurve[k]
           return [X(mix(x0,x1,u)),mix(y0,y1,u)+t*mix(h0,h1,u)+off,mix(z0,z1,u)+s*mix(l0,l1,u)]
         }
         panels(edgeCurve.length,1,wingPoint,(j,k)=>k<5?metal:k===5?soft:k===6?navy:k===12?pearl:k===13?edge:co,
           (g,c)=>h.geo(g,origin,unit,c),true,sign>0)
         for(let k=0;k<edgeCurve.length;k++){
           const m=(k+1)%edgeCurve.length
           for(const d of [0,1])h.poly(p(d,0,0),wingPoint(d,k),wingPoint(d,m),null,navy,0,d?sign>0:sign<0)
         }
         for(let k of [8,11]){
           rod(wingPoint(.13,k,.006),wingPoint(.98,k,.006),.009,soft,0,.009,4)
           for(let u of [.315,.64,.899]){
             rod(wingPoint(u,k,.012),wingPoint(u+.041,k,.012),.012,chrome,0,.012,5)
           }
         }
         for(let k=8;k<12;k++)
           rod(wingPoint(.808,k,.007),wingPoint(.808,k+1,.007),.009,soft,0,.009,4)
         return
       }
       for(const d of signs){
         h.poly(p(0,d,1),p(1,d,1),p(1,d,-1),p(0,d,-1),d>0?co:metal,0,sign*d<0)
         h.poly(p(0,-1,d),p(1,-1,d),p(1,1,d),p(0,1,d),d>0?navy:edge,0,sign*d<0)
       }
       h.poly(p(1,-1,-1),p(1,1,-1),p(1,1,1),p(1,-1,1),navy,0,sign<0)
     }
     if(egret){
       // The high gull wing leaves the broad stretcher doors unobstructed.
       wing(.799,3.38,3.49,3.97,-.511,.013,1.02,.753,.209,.126,white)
       wing(3.36,3.98,3.97,3.49,.013,.29,.753,.415,.127,.09,color)
       rod([X(3.411),3.496,.281],[X(4.104),3.496,.281],.23,blue)
       rod([X(3.57),3.497,.281],[X(3.72),3.497,.281],.26,amber)
       wing(1.52,3.39,3.823,4.088,-.604,.221,.13,.106,.042,.034,color)
       wing(.24,2.93,2.91,3.25,4.21,5.44,.83,.44,.14,.088,white)
       wing(2.89,3.29,3.249,3.387,5.432,5.576,.446,.32,.09,.062,color)
       rod([X(3.26),3.417,5.34],[X(3.27),3.418,5.76],.062,sign<0?red:aqua,.89)
       // Swept V empennage, with closed leading and trailing edges.
       wing(.41,1.68,3.282,5.107,4.11,5.714,1.077,.449,.131,.091,white)
       wing(1.352,1.7,4.644,5.166,5.303,5.729,.622,.428,.143,.115,color)
       rod([X(1.707),5.215,5.34],[X(1.707),5.215,6.087],.038,aqua,.81)
     }else if(tide){
       // A sea-skimming catamaran hull with rescue steps and inflatable tubes.
       for(let q of signs){
         const z=q*2.83
         // Both ends of the amphibian brace attach to hard points. Keep
         // the wing tip inside the bearing at every tilt of the nacelle.
         wing(.85,4.114,1.669,2.13,z*.77,z,.75,.482,.237,.14,white)
         const anchor=u=>[X(2.682+1.03*u),1.031+1.024*u,q*(2.497+.333*u)]
         rod(anchor(0),anchor(1),.125,navy,0,.109,10)
         rod(anchor(.069),anchor(.248),.144,metal,0,.129,10)
         rod(anchor(.241),anchor(.293),.138,amberTape)
         rod(anchor(.834),anchor(.967),.143,metal)
         orb(X(2.663),1.086,q*2.483,.211,.131,.271,soft,0,0,10)
         rod([X(3.573),2.127,z],[X(4.087),2.127,z],.263,edge,.27)
         rod([X(1.51),1.489,q*2.15],[X(2.62),.766,q*2.58],.182,blue)
       }
       orb(X(2.624),.743,-.214,.535,.518,4.277,navy,0,0,16)
       orb(X(2.615),.872,-.151,.551,.406,4.289,white,0,0,16)
       orb(X(2.605),.922,-.068,.594,.219,4.248,amber,0,0,16)
       b(X(2.942),.987,-.29,.45,.142,3.62,color)
       for(let k=-4;k<=4;k++)b(X(3.159),1.045,k*.395-.29,.125,.065,.096,metal)
       h.slab(X(2.454),1.171,.219,.42,.272,1.243,.091,red)
       b(X(2.454),1.453,.219,.18,.05,.744,white)
       for(let q of signs){
         const z=.219+.396*q
         b(X(2.454),1.461,z,.396,.038,.071,metal)
         b(X(2.676),1.297,z,.036,.296,.071,metal)
       }
       wing(1.131,2.381,3.034,4.269,3.423,4.729,.966,.445,.126,.086,color)
       rod([X(2.393),4.289,4.369],[X(2.393),4.289,5.144],.069,sign<0?red:aqua,.92)
     }else{
       // Narrow airframe, external medical panniers and a light stabilizer.
       h.slab(X(1.274),1.059,.583,.526,.529,2.293,.122,color)
       h.slab(X(1.274),1.539,.583,.535,.031,2.303,.117,metal)
       b(X(1.535),1.32,.584,.016,.159,2.024,white)
       for(let k=0;k<4;k++)b(X(1.552),1.321,1.553-k*.113,.033,.303,.057,navy,0,[.139,0,0])
       for(let k=-1;k<=1;k++){
         const z=.375+k*.633
         b(X(1.546),1.38,z,.048,.332,.062,metal)
         b(X(1.574),1.487,z,.025,.09,.074,chrome)
         b(X(1.588),1.471,z,.012,.024,.047,navy)
       }
       wing(.062,1.867,2.827,3.161,4.982,5.208,.57,.273,.098,.049,white)
       wing(1.819,2.03,3.161,3.32,5.208,5.254,.264,.218,.054,.042,red)
       b(X(1.993),3.342,5.221,.109,.094,.34,sign===1?aqua:red,.92)
       b(X(.501),3.683,.464,.46,.477,1.832,navy)
       b(X(.481),3.888,.477,.49,.131,1.712,color)
       for(let k=0;k<6;k++)b(X(.768),3.729,.957-k*.192,.067,.224,.113,metal)
     }
   }
   const beaconZ=egret?1.677:tide?-.733:-1.506
   if(!finch){
     for(let side of signs){
       const x=side*.51
       orb(x,3.715,1.166,.347,.267,1.342,navy)
       for(let j=0;j<5;j++)b(x,3.954,.707+j*.172,.48,.091,.068,pearl)
     }
   }
   h.cylinder(0,mid+height-.082,beaconZ,.189,.18,.183,navy)
   h.cylinder(0,mid+height+.101,beaconZ,.14,.117,.096,red,1.24,10)
   if(finch){
     rod([0,3.617,0],[0,4.981,0],.105,navy)
     h.cylinder(0,3.93,0,.49,.299,.279,pearl)
     h.cylinder(0,4.21,0,.301,.299,.067,amber)
     h.arc(0,3.031,6.39,.915,.154,navy,0,[0,pi/2,0],tau,32,6)
     h.arc(0,3.031,6.39,1.013,.074,color,0,[0,pi/2,0],tau,32,5)
     rod([-.241,3.03,6.39],[.241,3.03,6.39],.125,white)
     for(let q of signs){
       for(let j=0;j<4;j++){
         const a=tau*j/4
         rod([.129*q,3.03,6.39],[.13*q,3.03+.89*C(a),6.39+.89*S(a)],.043,blue)
       }
     }
   }else{
     const z=tide?4.739:5.862,y=tide?2.25:2.876
     orb(0,y,z,.249,.152,.142,red,1.21)
     if(tide){
       b(0,2.249,4.746,2.34,1.436,.087,navy)
       b(0,2.251,4.822,2.31,1.399,.077,white)
       b(0,2.431,4.871,1.823,.609,.076,glass,2)
       for(let q of signs)b(1.181*q,2.212,4.822,.14,.987,.129,red,1.24)
       b(0,1.765,4.877,2.212,.153,.09,amber)
     }
   }
   const ports=new T.BufferGeometry()
   for(const [key,values] of [['position',panes],['normal',norm],['port',port]])ports.setAttribute(key,new T.Float32BufferAttribute(values,3))
   ports.setIndex(facets)
   const smallWindows=new T.Mesh(ports,compartment)
   smallWindows.name=t.name+' · 医疗舱隔音舷窗'
   smallWindows.userData.travels=true
   root.add(smallWindows)
   h.finish()
   return {root,mid,labelX:width+.096,labelZ:midZ-.092}
 }
 // Tilting ducted nacelles and a contra-rotating main rotor. Stationary
 // guide vanes sit below the moving blades. The hubs share model geometry.
 function ducted(tide){
   const g=new T.Group(),h=batch(g,'倾转升力环')
   const profile=[[1.52,-.211],[1.70,-.17],[1.773,-.04],[1.754,.151],[1.665,.256],[1.503,.26],[1.398,.192],[1.393,-.111],[1.52,-.211]]
   const co=[navy,pearl,white,blue,white,tide?0x03baa7:red,navy,metal]
   const p=(j,a)=>[profile[j][0]*C(a),profile[j][1],profile[j][0]*S(a)]
   panels(56,profile.length-1,(j,k)=>p(j,k*tau/56),j=>co[j],(geom,key)=>h.geo(geom,origin,unit,key),true,true)
   h.arc(0,.09,0,1.763,.032,seal,0,[pi/2,0,0],tau,56,5)
   h.arc(0,.093,0,1.778,.019,aqua,.86,[pi/2,0,0],tau,56,5)
   h.arc(0,-.115,0,1.409,.028,amber,.64,[pi/2,0,0],tau,56,4)
   // Stiffening bands, latches, direction ticks and the lip of the duct.
   const lip=(a,r,y)=>[r*S(a),y,r*C(a)]
   for(let i=0;i<16;i++){
     const a=i*tau/16
     h.box(...lip(a,1.581,.264),.048,.011,.144,chrome,0,a)
     if(i%4){
       h.box(...lip(a,1.775,.007),.069,.128,.023,soft,0,a)
       h.box(...lip(a,1.788,.008),.034,.067,.009,pearl,0,a)
       h.box(...lip(a,1.457,-.133),.041,.038,.125,metal,0,a)
     }
     if(i%4===2){
       h.beam(lip(a-.098,1.577,.267),lip(a,1.599,.269),.011,.094,amberTape)
       h.beam(lip(a+.098,1.577,.267),lip(a,1.599,.269),.011,.094,amberTape)
     }
   }
   for(let k=0;k<4;k++){
     const a=k*pi*.5
     h.box(.77*S(a),-.133,.77*C(a),.136,.103,1.49,metal,0,a)
     h.box(1.642*S(a),.022,1.642*C(a),.339,.552,.273,navy,0,a)
     h.box(1.655*S(a),.303,1.655*C(a),.223,.06,.202,aqua,.83,a)
   }
   h.cylinder(0,-.226,0,.338,.303,.473,navy)
   h.cylinder(0,.245,0,.29,.172,.148,pearl)
   h.cylinder(0,.39,0,.161,.152,.032,aqua,.91)
   h.arc(0,.226,0,.302,.016,chrome,0,[pi/2,0,0],tau,28,5)
   h.arc(0,-.227,0,.32,.021,metal,0,[pi/2,0,0],tau,28,5)
   for(let j=0;j<7;j++){
     const a=j*tau/7
     h.box(...lip(a,.222,.334),.042,.086,.032,soft,0,[-.679,a,0])
   }
   h.finish();return g
 }
 function rotor(r,n,width){
   const g=new T.Group(),h=batch(g,'复合桨叶')
   const large=r>4
   // Curved tips and twist are modelled about each rotor's actual axis.
   // Counter-rotation remains continuous when the user seeks in time.
   for(let j=0;j<n;j++){
     const a=tau*j/n
     const cuts=large?[.16,.234,.387,.774,.842,.927,.954,.988]:[.207,.292,.51,.768,.868,.924,.959,.988]
     const p=(u,side,edge)=>{
       const half=width*(.56-.21*u+.101*S(pi*u))
       const angle=a+u*u*(large?.028:.132)
       const twist=(large?.085:.218)*(1.19-.81*u)
       const x=side*half*C(angle),z=-side*half*S(angle)
       return [r*u*S(angle)+x,edge*(large?.018:.011)+twist*side*half,r*u*C(angle)+z]
     }
     for(let k=0;k<cuts.length-1;k++){
       const x=cuts[k],y=cuts[k+1]
       const coat=k>=6||k===4?amberTape:k===5?seal:k===0?chrome:k===3&&large?white:j%2?0x324253:0x242e37
       for(const s of signs){
         h.poly(p(x,-1,s),p(y,-1,s),p(y,1,s),p(x,1,s),coat,0,s<0)
         h.poly(p(x,s,-1),p(y,s,-1),p(y,s,1),p(x,s,1),s<0?metal:navy,0,s>0)
       }
     }
     h.poly(p(.988,-1,-1),p(.988,1,-1),p(.988,1,1),p(.988,-1,1),amberTape)
     h.rod([.065*S(a),0,.065*C(a)],[r*.276*S(a),0,r*.276*C(a)],large?.078:.052,soft,0,large?.065:.042,8)
     if(large){
       h.rod([.319*S(a),0,.319*C(a)],[.617*S(a),0,.617*C(a)],.096,pearl)
       h.rod([.645*S(a),0,.645*C(a)],[.732*S(a),0,.732*C(a)],.093,amber)
       h.rod([.12*S(a+.56),-.056,.12*C(a+.56)],[.946*S(a),-.035,.946*C(a)],.017,chrome)
     }
   }
   h.cylinder(0,-.11,0,.16,.136,.24,navy,0,10)
   h.cylinder(0,.123,0,.136,.096,.063,amber,0,10)
   h.finish();return g
 }
 // Narrow landing rails touch the pad, so the usual back-face-only
 // depth pass can lose their entire silhouette. Keep both faces in the
 // shadow pass. Leave the shared hull and the visible winding unchanged.
 let shoeFinish
 function gear(type){
   const root=new T.Group(),h=batch(root,'起降架')
   const length=type===2?1.07:type===1?.768:1.261
   const x=type===0?1.137:type===1?2.594:1.307
   for(let side of signs){
     for(let q of signs){
       const z=type===0?(q>0?2.431:-3.113):(q>0?1.678:-1.832)
       if(type===0){
         // The oleo meets a fork on either side of the tyre. This leaves
         // a real air gap for the tread, including at the steering collar.
         const leg=u=>[x*side*(.697+.303*u),.247-1.244*u,z+.14*(1-u)]
         h.rod(leg(0),leg(.665),.112,navy)
         h.rod([.76*side,.264,z-.557],leg(.61),.064,metal)
         const tire=kit.cache('ambulance tread',()=>new T.LatheGeometry(
           [[.15,-.092],[.211,-.093],[.251,-.079],[.269,-.055],[.273,-.032],[.258,-.022],
            [.273,-.013],[.273,.013],[.258,.022],[.273,.032],[.269,.055],[.251,.079],
            [.211,.093],[.15,.092]].map(p=>new T.Vector2(...p)),28))
         h.geo(tire,[x*side,-.988,z],unit,0x11181e,0,[0,0,pi*.5])
         for(const [r,w,c] of [[.169,.198,soft],[.138,.21,chrome],[.08,.228,navy],[.049,.239,pearl]]){
           h.rod([(x-w*.5)*side,-.988,z],[(x+w*.5)*side,-.988,z],r,c,0,r,20)
         }
         for(let k=0;k<6;k++){
           const a=tau*k/6,y=-.988+.109*C(a),d=z+.109*S(a)
           h.rod([(x+.103)*side,y,d],[(x+.112)*side,y,d],.009,soft,0,.009,6)
         }
         h.rod(leg(.11),leg(.444),.127,soft,0,.133)
         h.rod(leg(.47),leg(.571),.119,chrome)
         h.rod(leg(.561),leg(.602),.125,amberTape)
         h.rod(leg(.602),leg(.667),.113,metal)
         h.rod([(x-.182)*side,-.988,z],[(x+.182)*side,-.988,z],.046,navy,0,.046,12)
         for(let k of signs){
           const u=(x+.143*k)*side
           h.rod(leg(.638),[u,-.648,z+.031],.082,metal,0,.047)
           h.rod([u,-.641,z+.032],[u,-.988,z],.045,metal,0,.032)
           h.rod([u,-.732,z+.024],[u,-.779,z+.019],.048,chrome)
         }
         h.rod([(x-.142)*side,-.884,z+.037],[(x-.204)*side,-.424,z+.287],.018,0x1f2429)
         h.rod([(x-.204)*side,-.424,z+.287],[(x-.267)*side,.15,z+.146],.017,0x1f2429)
       }else{
         h.rod([(type===1?2.588:.742)*side,.412,z],[x*side,-length+.117,z],.097,metal)
         h.rod([x*side,-length+.124,z],[x*side,-length+.104,z*1.393],.093,navy)
         h.rod([x*side,-length+.104,z*1.393],[x*side,-length+.302,z*1.543],.091,amber)
         const ex=type===1?2.588:.742
         for(const t of [.43,.68]){
           const y0=mix(.412,-length+.117,t)
           const x0=mix(ex,x,t)*side,x1=mix(ex,x,t+.094)*side
           h.rod([x0,y0,z],[x1,y0-(length+.295)*.094,z],.108,t<.62?soft:chrome)
         }
         h.rod([x*side,-length+.146,z+.2],[x*side,-length+.146,z-.2],.113,seal)
         h.rod([x*side,-length+.176,z],[x*side,-length+.186,.85*z],.056,metal)
         h.rod([(x+(type===1?0:-.258))*side,-length+.553,z],[x*side,-length+.149,.774*z],.052,navy)
       }
     }
     if(type){
       h.slab(x*side,-length,-.092,.248,.194,4.735,.082,navy)
       h.box(x*side,-length+.017,-.092,.252,.032,4.548,metal)
       for(let q of signs){
         const z=q>0?1.678:-1.832
         h.box(x*side,-length+.197,z,.244,.026,.716,soft)
         for(let k of signs)h.box(x*side,-length+.219,z+.271*k,.225,.031,.044,chrome)
       }
     }
   }
   const rail=h.finish()
   if(type){
     if(!shoeFinish){
       shoeFinish=rail.material.clone()
       shoeFinish.onBeforeCompile=rail.material.onBeforeCompile
       shoeFinish.shadowSide=T.DoubleSide
     }
     rail.material=shoeFinish
   }
   return {root,length}
 }
 function silhouette(type){
   const root=new T.Group(),h=batch(root,'空中转运 · 远景'),c=types[type].color
   const reach=[5.94,5.17,3.92][type],beam=[1.62,1.95,1.43][type]
   h.ellipse(0,2.317,0,beam,1.468,reach,white,0,0,8)
   h.box(0,1.884,-.064,beam*1.96,.859,1.319*reach,c)
   h.ellipse(0,2.538,-reach*.635,.89*beam,.963,reach*.376,navy,0,0,8)
   if(type===0){
     h.box(0,3.448,.182,10.89,.412,1.266,white)
     h.box(0,3.089,5.1,5.53,.191,.814,c)
     for(let side of signs){
       h.cylinder(5.432*side,3.315,.281,1.68,1.66,.451,blue,0,9)
       h.box(side,4.019,4.726,.387,2.315,1.248,c,0,[.619,0,side*-.514])
     }
   }else if(type===1)for(let side of signs){
     h.box(2.63*side,.716,-.165,.945,.7,7.387,amber)
     h.box(0,1.769,2.83*side,10.31,.337,1.215,white)
     for(let q of signs)h.cylinder(5.31*q,1.977,2.83*side,1.32,1.31,.363,blue,0,8)
   }else{
     h.box(0,2.719,4.55,.854,.861,3.837,c)
     h.arc(0,3.018,6.37,.88,.188,navy,0,[0,pi/2,0],tau,8,3)
     h.cylinder(0,3.469,0,.35,.192,1.458,navy,0,6)
     for(let j=0;j<3;j++)h.box(0,4.814,0,.307,.082,10.56,blue,0,j*pi/3)
   }
   h.ellipse(0,3.812,0,.204,.169,.204,red,1.35,0,6)
   h.finish();return root
 }
 const rotating=[rotor(1.351,8,.201),rotor(5.379,3,.26),rotor(.69,6,.106)]
 const cases=[ducted(false),ducted(true)]
 const ghost=new T.MeshBasicMaterial({color:0xd3faff,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide})
 const mist=new T.Mesh(new T.RingGeometry(.287,1,36),ghost)
 mist.rotation.x=-pi/2
 const contact=types.map((_,n)=>{
   const cn=document.createElement('canvas');cn.width=cn.height=384
   const ctx=cn.getContext('2d')
   function shade(x,z,w,d,alpha){
     ctx.save();ctx.translate(192+x*24,192+z*24);ctx.scale(w*24,d*24)
     const grad=ctx.createRadialGradient(0,0,0,0,0,1)
     for(const [p,g] of [[0,1],[.52,.78],[.85,.183],[1,0]])grad.addColorStop(p,'rgba(1,16,36,'+g*alpha+')')
     ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore()
   }
   shade(.17,.19,n===1?4.56:3.51,n===2?4.79:6.86,.713)
   for(const side of signs)if(n===0){
     for(const z of [2.431,-3.113])shade(side*1.137,z,.333,.452,.986)
     shade(side*5.51,.281,2.37,2.53,.223)
   }else if(n===1){
     shade(side*2.594,0,.504,3.13,.94)
     shade(side*2.68,0,1.24,4.8,.58)
     for(let k of signs)shade(side*5.23,k*2.83,1.807,1.811,.266)
   }else shade(side*1.307,0,.402,3.16,.96)
   const texture=new T.CanvasTexture(cn)
   texture.colorSpace=T.SRGBColorSpace
   return texture
 })
 const floorMesh=new T.PlaneGeometry(36,36)
 const shadow=new T.Mesh(new T.PlaneGeometry(2.47,2.31),new T.MeshBasicMaterial({map:contact[1],transparent:true,depthWrite:false,opacity:.94}))
 shadow.rotation.x=-pi/2;shadow.position.y=.045
 for(const {cart} of handover)cart.add(shadow.clone())
 for(let n=0;n<3;n++)templates.push({...prototype(n),gear:gear(n),far:silhouette(n)})
 // The sample drawer is part of the aircraft. Its short overhead rail carries
// a sealed pack to the lift on the rover. The offset mount on the Finch keeps
// the entire travel on one side of its shrouded tail. A packet leaves the
// mount only after both rover and drawer have reached their docking points.
const exchangePoints=[
  [0,5.56,-6.875,0],
  [0,4.764,-5.91,0],
  [-.599,3.527,-5.088,-2.103]
]
function sampleDrawer(body,n){
 const [x,z,xDock,zDock]=exchangePoints[n],y=2.548
 const azimuth=Math.atan2(zDock-x,-xDock-z),reach=Math.hypot(zDock-x,-xDock-z)
 const hub=group(body,'机载交接舱',x,y,z);hub.rotation.y=azimuth
 const base=batch(hub,'急诊样本舱 · 轴座')
 base.box(0,0,-.026,.395,.322,.522,navy)
 base.box(0,.013,.09,.44,.242,.11,pearl)
 base.box(0,.011,.173,.453,.249,.052,amber)
 base.box(0,.007,.229,.384,.21,.058,blue)
 if(n===2)base.box(.068,.025,-.17,.417,.363,.287,types[n].color)
 base.finish()
 const slide=group(hub,'伸缩导轨'),bar=batch(slide,'交接导轨')
 bar.box(0,0,.5,.271,.152,1,white)
 bar.box(0,-.006,.5,.278,.065,1,blue)
 bar.box(0,-.019,.5,.283,.019,1,aqua,.87)
 bar.box(0,.001,.35,.301,.17,.268,metal)
 bar.box(0,.001,.452,.31,.179,.046,navy)
 bar.finish()
 const nose=group(hub,'升降头'),c=batch(nose,'机载交接舱 · 滑块')
 c.slab(0,-.108,0,.382,.223,.269,.05,blue)
 c.slab(0,-.079,0,.389,.059,.274,.05,amber)
 c.cylinder(0,-.147,0,.139,.133,.046,navy)
 c.finish()
 const rod=group(nose,'吊杆'),stem=batch(rod,'伸缩吊杆')
 stem.cylinder(0,-1,0,.054,.054,1,metal)
 stem.cylinder(0,-.5,0,.063,.063,.5,navy)
 stem.finish()
 const pad=group(nose,'磁吸头'),holder=batch(pad,'交接盘')
 holder.cylinder(0,0,0,.147,.114,.064,navy)
 holder.cylinder(0,.019,0,.145,.144,.021,aqua,.98)
 holder.finish()
 const pack=group(body,'密封样本箱'),casework=batch(pack,'样本箱 · 琥珀')
 casework.slab(0,0,0,.369,.041,.456,.07,navy)
 casework.slab(0,.04,0,.403,.25,.474,.073,0xffaa1a)
 casework.slab(0,.287,0,.417,.04,.486,.073,white)
 casework.slab(0,.325,0,.347,.015,.409,.063,navy)
 for(const sign of signs){
   casework.box(.203*sign,.162,0,.013,.046,.15,white,.47)
   casework.box(.203*sign,.162,0,.014,.145,.046,white,.47)
   casework.box(.164*sign,.154,.14,.058,.277,.052,blue)
   casework.box(.164*sign,.154,-.14,.058,.277,.052,blue)
 }
 casework.slab(0,.327,0,.35,.008,.412,.054,aqua,.87)
 casework.finish()
 return {hub,slide,nose,rod,pad,pack,x,y,z,azimuth,reach}
}
function exchange(f,d){
 const {hub,slide,nose,rod,pad,pack,x,y,z,azimuth,reach}=d
 const elapsed=f.ward?f.age-f.r.leg:0,delivered=elapsed>=14.94
 const b=handover[f.r.gate]
 const travel=smooth(10.93,13.61,elapsed)*(1-smooth(16.18,18.67,elapsed))
 const length=mix(.471,reach,travel),lower=smooth(13.61,14.94,elapsed)*(1-smooth(15.34,16.14,elapsed))
 const target=(f.r.q.site===10?-.045:-.09)+.406+1.337
 const bottom=mix(1.982,target,lower)
 const level=bottom+.34-y
 slide.scale.z=length;nose.position.z=length;pad.position.y=level
 rod.position.y=-.124;rod.scale.y=-level-.157
 const refill=f.home?smooth(f.r.mission+6,f.r.mission+7.33,f.age):1
 pack.visible=delivered?b.cart.visible:(!f.back&&refill>.001)
 pack.scale.y=refill||.001
 if(delivered){
   const p=b.cart.position
   pack.position.set(p.z,p.y+b.lift.position.y+1.337,-p.x)
   pack.rotation.y=azimuth+b.cart.rotation.y
 }else{
   pack.position.set(x+S(azimuth)*length,bottom+.34*(1-refill),z+C(azimuth)*length)
   pack.rotation.y=azimuth
 }
}
function craft(i){
   const r=routes[i],n=r.type,plan=templates[n]
   const root=group(stage,r.id+' · '+types[n].name)
   const body=plan.root.clone(),far=plan.far.clone(),wheels=plan.gear.root.clone()
   const shade=new T.Mesh(floorMesh,ghost)
   root.add(body,far);body.add(wheels);stage.add(shade);wheels.position.y=plan.gear.length
   const labels=decals(body,'机身注册号 '+r.id)
   for(let side of signs)labels(i+12,plan.labelX*side,plan.mid-.277,plan.labelZ,1.688,.409,side*pi/2)
   labels.finish()
   const motors=[]
   function motor(x,y,z,j,dir,factor){
     const cage=j?new T.Group():cases[n].clone()
     cage.position.set(x,y,z);cage.scale.setScalar(factor)
     body.add(cage)
     const spin=rotating[j].clone(),veil=mist.clone()
     if(j===2)cage.rotation.z=pi/2
     if(!j)spin.position.y=.098
     veil.position.y=j===0?.114:.024;veil.scale.setScalar([1.358,5.343,.692][j])
     cage.add(spin,veil)
     motors.push({cage,spin,veil,dir,j})
   }
   for(let side of signs){
     if(!n)motor(5.51*side,3.495,.281,0,side,1)
     if(n===1)for(let k of signs)motor(5.23*side,2.126,2.83*k,0,side*k,.747)
     if(n===2)motor(0,4.632+side*.223,0,1,side,1)
   }
   if(n===2)motor(0,3.032,6.389,2,1,1)
   const drawer=sampleDrawer(body,n)
   // Keep the shadow pass in the same hierarchy as the landing gear,
   // tilt rings, blades and handover arm. Exclude decals and rotor mist.
   body.traverse(part=>{
     if(part.isMesh&&!part.material.transparent&&!part.name.includes('注册号')){
       part.userData.travels=true
       part.castShadow=true
     }
   })
   return {root,body,far,wheels,motors,shade,state:null,drawer}
 }
 for(let i=0;i<routes.length;i++)fleet.push(craft(i))
 // Print a light-space footprint on the active deck. Only a landing close
 // to the eye can request a texture. Every part shares its original vertex
 // and pose buffers, down to the vanes inside the tilted nacelles.
 function deckLight(){
   const active={enabled:true,refreshes:0,triangles:0,draws:0,holders:0}
   const sunKey=scene.children.find(m=>m.isDirectionalLight&&m.castShadow)
   const offset=new T.Vector3(),side=new T.Vector3(),above=new T.Vector3()
   const sheets=[],datum=new T.Vector3(),skew=new T.Vector2(),axes=new T.Vector2()
   const stamp=new T.ShaderMaterial({
     uniforms:{floorPoint:{value:datum},slant:{value:skew},axis:{value:axes}},
     vertexShader:`
      uniform vec3 floorPoint;
      uniform vec2 slant,axis;
      varying float height;
      void main(){
        vec3 p=(modelMatrix*vec4(position,1.)).xyz-floorPoint;
        height=max(p.y,0.);
        vec2 foot=p.xz+slant*height;
        vec2 q=vec2(dot(foot,axis*vec2(1.,-1.)),-dot(foot,axis.yx));
        gl_Position=vec4(q/18.,0.,1.);
      }`,
     fragmentShader:`
      varying float height;
      void main(){gl_FragColor=vec4(1.,min(height*.05,1.),0.,1.);}`,
     side:T.DoubleSide,depthTest:false,depthWrite:false,blending:T.CustomBlending,
     blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
     toneMapped:false
   })
   const view=new T.OrthographicCamera(-18,18,18,-18,.01,60)
   const projector=new T.Scene(),parts=[],blank=new T.Color()
   projector.matrixWorldAutoUpdate=false
   const frustum=new T.Frustum(),vp=new T.Matrix4(),disc=new T.Sphere(new T.Vector3(),18.1)
   const savedColor=new T.Color()
   let serial=0
   // Three response pads share a base. Bases and hospital districts are
   // separated by much more than twice this pass's culling range.
   function pageFor(key){
     let page=sheets.find(v=>v.key===key)
     if(!page){
       if(sheets.length<3){
         const texture=new T.WebGLRenderTarget(256,256,{format:T.RGFormat,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,depthBuffer:false})
         texture.texture.name='停机坪 · 投影与遮光高度'
         sheets.push(page={texture})
         active.holders=sheets.length
       }else page=sheets.reduce((a,b)=>a.recent<b.recent?a:b)
       page.key=key;page.cache=null
     }
     page.recent=++serial
     return page
   }
   // One matrix-only shell per visible aircraft part. Recycle across all
   // pads so a bank of aircraft never allocates additional model buffers.
   function print(renderer,page,q,floor,sun){
     const f=q.state
     datum.copy(floor);axes.set(C(f.yaw),S(f.yaw))
     skew.set(-sun.x/sun.y,-sun.z/sun.y)
     stamp.uniformsNeedUpdate=true
     let n=0,triangles=0
     q.body.traverseVisible(child=>{
       if(!child.isMesh||child.material.transparent||child.name.includes('注册号'))return
       let proxy=parts[n]
       if(!proxy){
         proxy=new T.Mesh(child.geometry,stamp)
         proxy.matrixAutoUpdate=proxy.matrixWorldAutoUpdate=proxy.frustumCulled=false
         projector.add(proxy);parts[n]=proxy
       }
       proxy.matrixWorld=child.matrixWorld;proxy.geometry=child.geometry;proxy.visible=true
       triangles+=(child.geometry.index?.count||child.geometry.attributes.position.count)/3
       n++
     })
     for(let i=n;i<parts.length;i++)parts[i].visible=false
     const rt=renderer.getRenderTarget(),aa=renderer.getClearAlpha(),auto=renderer.autoClear
     renderer.getClearColor(savedColor)
     try{
       renderer.autoClear=false
       renderer.setRenderTarget(page.texture);renderer.setClearColor(blank.setRGB(0,0,0),0);renderer.clear(true,false,false)
       renderer.render(projector,view)
       active.refreshes++;active.triangles+=triangles;active.draws+=n
     }finally{
       renderer.setRenderTarget(rt);renderer.setClearColor(savedColor,aa);renderer.autoClear=auto
     }
   }
   const before=scene.onBeforeRender
   scene.onBeforeRender=function(renderer,world,camera,...rest){
     if(before)before.call(this,renderer,world,camera,...rest)
     const sky=world.userData.skyCycle,sun=sky?.light,rain=world.userData.weather?.rain.value||0
     if(!sky||!camera.isPerspectiveCamera)return
     frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
     const daylight=active.enabled?smooth(.063,.259,sun.y)*(1-sky.night)*(1-.822*rain):0
     for(const q of fleet){
       const {shade,state:f}=q
       if(!shade.visible||!f)continue
       const {uniforms:u}=shade.material
       u.ink.value=0;u.contact.value=shade.material.opacity
       if(daylight<.001||camera.position.y<shade.position.y)continue
       const base=f.arc<.5,site=base?f.r.p:f.r.q
       const dist=camera.position.distanceTo(site.position)
       if(dist>171)continue
       const edge=base?(site.pad===1?17.58:16.14):(site.site===10?10.7:9.69)
       disc.center.copy(site.position);disc.radius=edge
       if(!frustum.intersectsSphere(disc))continue
       const high=Math.max(0,f.pos.y-site.position.y)
       // Within the camera-following PCF volume the real lighting pass
       // already contains all moving aircraft parts. Reserve small
       // shadow tiles for pads beyond that volume or straddling its edge.
       u.radius.value=edge
       const native=sunKey&&renderer.shadowMap.enabled
       if(native){
         const cam=sunKey.shadow.camera
         offset.subVectors(site.position,sunKey.target.position)
         side.set(sun.z,0,-sun.x).normalize()
         above.crossVectors(sun,side)
         if(Math.abs(side.dot(offset))+edge+1<cam.right&&Math.abs(above.dot(offset))+edge+1<cam.top
          &&Math.abs(sun.dot(offset))+edge+high+6<86)continue
       }
       u.inPCF.value=!!native
       const page=pageFor(f.r.i)
       // Don't redraw a parked ship for subpixel changes in the sky clock.
       // A tenth of a metre is only .71 texel on this 36 m wide sheet.
       const dx=Math.round(72*sun.x/sun.y),dz=Math.round(72*sun.z/sun.y)
       const code=[base,dx,dz,f.yaw,high,f.angle,f.lower,f.ward?f.age:''].join('/')
       if(code!==page.cache){
         print(renderer,page,q,site.position,sun)
         page.cache=code
       }
       u.source.value=page.texture.texture
       u.ink.value=daylight*(1-smooth(108,171,dist))*f.lower
       u.sunHeight.value=sun.y
     }
   }
   function install(q,type){
     const m=q.shade
     m.name='甲板 · 接地与日照'
     m.material=new T.ShaderMaterial({
       uniforms:{inPCF:{value:false},sunVP:{value:sunKey?.shadow.matrix||new T.Matrix4()},ambientMap:{value:contact[type]},source:{value:contact[type]},ink:{value:0},radius:{value:16},sunHeight:{value:1},contact:{value:1},footSpan:{value:1}},
       transparent:true,depthWrite:false,toneMapped:false,
       blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.DstColorFactor,blendDst:T.ZeroFactor,
       vertexShader:`
        uniform mat4 sunVP;
        varying vec3 pcf;
        varying vec2 point;
        void main(){
          point=uv;pcf=(sunVP*modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
       fragmentShader:`
        uniform sampler2D source,ambientMap;
        uniform bool inPCF;
        varying vec3 pcf;
        uniform float ink,contact,radius,sunHeight,footSpan;
        varying vec2 point;
        void main(){
          vec2 q=(point-.5)*36.;
          float d=length(q);
          if(d>radius)discard;
          float close=texture2D(ambientMap,.5+q/(16.*footSpan)).a*contact;
          float occlusion=0.;
          vec3 gap=abs(pcf-.5);
          if(ink>0.&&(!inPCF||max(max(gap.x,gap.y),gap.z)>.5)){
            float size=float(textureSize(source,0).x);
            float stepWidth=36./size;
            vec2 band=textureLod(source,point,2.16).rg;
            float blocker=band.g/max(.0008,band.r)*20.;
            float width=max(.58*stepWidth,(.017+.01*blocker)/max(.268,sunHeight));
            float spread=width/36.;
            float lod=max(log2(max(.1,.97*size*spread)),log2(max(.001,size*length(fwidth(point))*.47)));
            float level=max(.0,lod);
            float shade=textureLod(source,point,level).r*.4;
            for(int i=0;i<4;i++){
              float a=float(i)*1.57079633+.19635;
              shade+=.15*textureLod(source,point+spread*vec2(cos(a),sin(a)),level).r;
            }
            occlusion=clamp(shade,0.,1.)*ink*(1.-smoothstep(radius-.42,radius,d));
          }
          if(max(occlusion,close)<.0005)discard;
          vec3 contactTone=vec3(1.)-min(.96,close)*vec3(.84,.80,.73);
          vec3 sunTone=vec3(1.)-occlusion*mix(vec3(.62,.52,.43),vec3(.61,.53,.47),sunHeight);
          gl_FragColor=vec4(sunTone*contactTone,1.);
        }`
     })
   }
   fleet.forEach((q,i)=>install(q,i%3))
   return active
 }
 const sunprints=deckLight()
 function motion(t,cam){
   for(let i=0;i<fleet.length;i++){
     const item=fleet[i],{root,body,far,wheels,motors,shade}=item
     const f=item.state=flight(t,i),n=f.r.type
     const d=cam?f.pos.distanceTo(cam.position):0
     root.visible=d<1950
     root.position.copy(f.pos);root.rotation.set(f.pitch,f.yaw,f.bank,'YXZ')
     body.visible=d<289;far.visible=!body.visible
     shade.visible=body.visible&&f.lower>.075
     if(!body.visible)continue
     if(shade.visible){
       const floor=f.arc<.5?f.r.p.position:f.r.q.position
       const altitude=Math.max(0,f.pos.y-floor.y)
       const onGround=1-smooth(.08,1.89,altitude)
       shade.position.copy(f.pos);shade.position.y=floor.y+.014
       shade.rotation.set(-pi/2,f.yaw,0,'YXZ')
       shade.material.opacity=f.lower*(.21+.76*onGround)
       shade.material.uniforms.footSpan.value=1+.097*Math.min(1.9,altitude)
     }
     wheels.scale.y=n===0?.111+.889*f.lower:.78+.22*f.lower
     wheels.visible=n!==0||f.lower>.06
     for(const {cage,spin,veil,dir,j} of motors){
       if(!j)cage.rotation.x=f.tilt*(-1.23+dir*f.bank*.34)
       spin.rotation.y=(f.angle*(j===2?2:1)+dir*.69+i*.21)*dir
       veil.visible=f.rotorSpeed>.61
     }
   }
 }
 function update(t,k,cam){
  motion(t,cam)
  receive()
  for(const item of fleet)exchange(item.state,item.drawer)
  for(const item of staticGroups){
    const d=cam?item.origin.distanceTo(cam.position):0
    item.g.visible=d<1960+Math.max(0,(cam?.position.y||0)-120)*3
    item.detail.visible=d<item.range
  }
  for(const light of lamps){
    const {id,clinic}=light
    let occupied=false,moving=false
    const low=clinic?id*3:id,high=clinic?low+3:low+1
    for(let i=low;i<high;i++){
      const f=fleet[i]?.state
      if(!f)continue
      occupied=occupied||(clinic?f.ward:f.home)
      moving=moving||f.airborne&&(clinic?f.care<.99:f.high<.99)
    }
    light.material.color.setHex(moving?0xffaf23:occupied?0x65ddff:0x6cffe1)
    light.material.color.multiplyScalar((1+k*.25)*(moving?1.7+.87*S(7*t):1.06))
  }
 }
 return {sunprints,pads,hospitals,update,view,status,next,arrival,transfer,flight,routes,fleet,handover,stage}
}
