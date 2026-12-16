// A pocket atlas and a small set of physical journeys. Everything here refers
// to the same live Three.js objects as the main camera, including the timetable.
function createVoyage(){
 const guide=$('guide'),trigger=$('guideToggle'),use=$('interact')
 const PI=Math.PI,C=Math.cos,S=Math.sin,V=T.Vector3,mod=(q,n)=>(q%n+n)%n
 const ease=u=>(u=clamp(u,0,1),u*u*(3-2*u))
 let group=0,trip=null,basement=false,archive,entry=0,request,tag='',waypoint=-1
 let notice='',unlock=0,positionMark=null
 const symbols={
  coffee:'<path d="M3 9h14v5a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zm14 1h2a3 3 0 0 1 0 6h-2M2 22h18M6 6c2-2-2-2 0-4m4 4c2-2-2-2 0-4m4 4c2-2-2-2 0-4"/>',
  door:'<path d="M4 21V10c0-4 4-7 8-8 4 1 8 4 8 8v11H4Zm8-18v18m-8-6q6 0 8 6 2-6 8-6M7 8l5 4 5-4"/>',
  crown:'<path d="m12 2 4 5-2 9-2 3-2-3-2-9 4-5ZM3 6l3 3 2 9 4 3 4-3 2-9 3-3-1 8-3 6-5 2-5-2-3-6Z"/>',
  school:'<path d="m2 8 10-5 10 5-10 5L2 8Zm4 3v6q6 5 12 0v-6m4-3v8"/>',
  bridge:'<path d="M2 16h20M6 20V4m12 16V4M2 11l4-5q6 9 12 0l4 5M10 10v6m4-6v6"/>',
  hospital:'<path d="M4 20V7h16v13M2 20h20M10 20v-5h4v5M8 7V3h8v4m-4 2v4m-2-2h4"/>',
  park:'<path d="M8 3 3 10h2l-4 6h14l-4-6h2L8 3zm0 13v5m-3 0h15m-3-6a4 4 0 1 0-2-7m3 7v6"/>',
  pool:'<path d="M2 15q3-3 6 0t6 0 6 0M2 20q3-3 6 0t6 0 6 0M6 11V6a3 3 0 0 1 6 0m2 5V6a3 3 0 0 1 6 0M6 9h8"/>',
  stadium:'<ellipse cx="12" cy="8" rx="10" ry="4.5"/><path d="m2 8 2 9q8 6 16 0l2-9M7 12l1 6m9-6-1 6M6 10q6-5 12 0"/>',
  pier:'<path d="M2 19q3-3 6 0t6 0 6 0M2 13h20M6 13V5h10v8M3 5h16M5 16v-3m13 3v-3M11 6v6"/>',
  road:'<path d="m3 20 5-16m13 16L16 4M12 4v3m0 4v3m0 4v3"/>',
  protect:'<path d="m12 2 8 4v6q0 6-8 10-8-4-8-10V6l8-4Zm0 4 1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5L12 6Z"/>',
  archive:'<path d="M3 20h18M5 17V9m5 8V9m4 8V9m5 8V9M2 7h20L12 2 2 7Z"/>'
 }
 Object.assign(glyph,symbols)
 const districts=['树心中枢','生活街区','海上交通','外海巡防']
 const civic=[['stadium','海湾体育场','看台、草坪与环形跑道'],['school','校园','钟楼、球场与校园广场'],['hospital','滨海医院','门诊楼、救护入口与屋顶机坪'],['park','水庭公园','锦鲤、睡莲与水上雕塑'],['pool','水上运动中心','露天泳池与滨海看台']]
 const spots=kind=>network.landmarks.filter(q=>q.kind===kind)
 const rows=[
  [['gate','door','树根之门','沿花园小径进入地下记忆馆'],
   ['metro','train','中枢高铁','六座车站，双向运行，可跟拍或乘车'],
   ['campus','school','研究学园','在研究所、温室与图书馆之间漫游'],
   ['sentinel','protect','学园守卫','循星天仪、潮汐明镜与青羽之庭'],
   ['canopy','crown','树冠光脉','追随斯布林蒂的信息之光']],
  [['lightStreet','crown','游光长街','在内湾仰看全息锦鲤，雨夜时路面积水会映出游动的光斑'],['coffee','coffee','航迹咖啡','沿街找一家小亭，看看今日甜点和刚拉好的拿铁'],...civic.map(([id,label,desc])=>[id,id,spots(id)[0]?.name||label,desc])],
  [['pier','pier','外城换乘廊桥','从外城走到海上月台，登上蔚蓝之心'],
   ['bridge','bridge','跨海大桥','从六座桥上俯瞰内外城'],
   ['bus','road','跨海巴士','从前排看巴士穿过环岛、路口和桥梁'],
   ['ship','ship','空港航线','随飞船起飞，穿城飞向下一座机坪'],
    ['post','ship','空中邮路','搭上邮艇，在十四座屋顶邮站之间送信'],
    ['rescue','hospital','空中救援','四座基地轮值，跟随救援飞船降落在医院屋顶'],
   ['boat','cab','内城渡船','在海上月台和内城码头之间往返'],
   ['lineside','train','环线摄影','跟拍蓝白车身，或停在桥边等候列车驶过']],
  [['response','cab','海岬应急车','从外城驶上站岛联络道，汇入海堤外环'],
    ['causeway','road','应急专用公路','四条步行专线与观景电梯'],
    ['base','hospital','救援机坪','前往响应站，查看救援飞船的值班航线'],
   ['open','crown','外海守卫','绕海一周，近看八座巨型守卫'],
   ['fleet','protect','海堤巡逻车','随巡逻车沿外海公路环行'],
   ['railPatrol','train','外轨巡防','三型巡防列车与流动的光环'],
   ['outer','overview','响应站群岛','瞭望塔、风机和海上起降台']]
 ]
 const svgMap=idx=>{
   const dot=(a,r,size,fg)=>'<circle cx="'+(90+r*C(a))+'" cy="'+(90-r*S(a))+'" r="'+size+'" fill="'+fg+'" stroke="none"/>'
   const circle=(r,w,fg)=>'<circle cx="90" cy="90" r="'+r+'" stroke="'+fg+'" stroke-width="'+w+'"/>'
   let body=circle(83,1,'#bcffff66')+circle(80,2,'#b6ffff44')+circle(47,9,'#b7ffff3b')+circle(23,12,'#a8fffd47')+circle(35,1.65,idx===2?'#ffd777':'#bfffffb3')+circle(9,1.2,'#7cfff3')
   for(let j=0;j<12;j++){
     let a=j*PI/6,R=j%3===0?76:j%2===0?50:27
     body+='<path d="M'+(90+9*C(a))+' '+(90-9*S(a))+'L'+(90+R*C(a))+' '+(90-R*S(a))+'" stroke="#b4ffff6b"/>'
     if(j%3===0)body+=dot(a,76,idx===3?3.7:2.3,'#d8ffff')
     if(j%2===0)body+=dot(a+.26,9,idx===0?2:1.4,'#bffffa')
   }
   for(let j=0;j<8;j++)body+=dot((j+.5)*PI/4,66,idx===3?2.26:1.29,idx===3?'#ffd377':'#b7ffff')
   if(idx===1)body+=circle(46.9,3,'#6effd9')
   if(idx===0)body+=dot(0,0,4.11,'#9fffe6')
   for(let q of wharves)body+=dot(q/R,35,2.04,'#89f9f6')
   return '<svg viewBox="0 0 180 180" fill="none">'+body+'<circle id="dot4604" r="3.25" fill="#ffd06b" stroke="#ffefc6" stroke-width="1.2"/></svg>'
 }
 function transitDot(){
   if(!guide.open||!positionMark)return
   const nextStation=callAt&&callAt.clock<railMotion.rest?callAt.index:Math.max(0,wharves.findIndex(q=>q+railMotion.stopMark>s+.001))
   const text=(callAt&&callAt.clock>=0&&callAt.clock<7?'停靠  ':'下一站  ')+placeNames[nextStation]+'站'
   if($('tripStatus').textContent!==text)$('tripStatus').textContent=text
   positionMark.setAttribute('cx',90+35*C(s/R));positionMark.setAttribute('cy',90-35*S(s/R))
 }
 const help=$('controlsLink')
 const instructions=[
   ['1 / 2','蔚蓝之心','跟拍列车或进入车厢，点座垫就能入座。'],
   ['7','中枢高铁','按回车上车。要从站台上下车，可以点「去站台」。'],
   ['B / Z','选座和起身','入座后按 Y 保存带窗景的纪念票，起身后用 W、S 或摇杆走动。'],
   ['O','驾驶室','开关蔚蓝之心的驾驶室门。客厢之间可以直接通行。'],
   ['1 / ← →','环线摄影','在跟车视角按左右键看车头与轮架，也可以在桥边等车。再按 1 回到跟车。'],
   ['3 / 4 / 5','看风景','电影运镜、自由探索、全城鸟瞰。电影里按 ← → 切换镜头。'],
   ['WASD','自由探索','空格上升，Q 下降，按住 Shift 加速。按 L 锁定鼠标，Esc 释放。'],
   ['6 / U','空中交通','切换通勤或空中邮路，从不同屋顶启程。'],
   ['R / V','空地救援','乘应急车上外环，或从航班表跟随救援飞船。'],
   ['8 / 9 / 0','沿途停留','树根之门、外城廊桥、外海守卫。回车执行当前提示。'],
   ['G / J','查路线','打开城市导览或线路图。横向滑动顶部工具条查看更多。'],
   ['N / ← →','海洋观察','从巨鲸昂首开始，切到潜游可用 WASD 游过珊瑚礁。按 1 回到列车。'],
   ['I / ← →','游光长街','切换街景、近观和俯视，WASD 可以离开展演机位。'],
   ['G / ← →','街边漫步','在生活街区选咖啡亭、公园或其他地点。用方向键看街边细节，WASD 走近些。'],
   ['P / T / C / M','环境','暂停、切换晨昏、变换天气、开关声音。日月菜单可选晴空、海风、阵雨，也能切换画质。'],
   ['Shift + G','取景簿','点照片进入拍摄现场。用 P 继续这一刻，按 1 回到列车。'],
   ['H / K / F','留影','隐藏界面、拍照、全屏。Alt + K 超清摄影，Shift + K 中心对焦，按住 Shift 点画面可以指定焦点。']
 ]
 function manual(){
   $('guideHeading').textContent='操作指南'
   help.setAttribute('aria-pressed','true')
   help.firstChild.textContent='返回'
   for(const b of $('districts').children)b.setAttribute('aria-pressed','false')
   const root=$('destinations')
   root.innerHTML='<dl class="manual">'+instructions.map(([keys,label,sub])=>'<div><dt><kbd>'+keys+'</kbd></dt><dd><b>'+label+'</b><small>'+sub+'</small></dd></div>').join('')+'</dl>'
   guide.scrollTop=0
   $('guideClose').focus({preventScroll:true})
 }
 help.insertAdjacentHTML('beforeend','<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4.8 2.4Q12 12.5 12 14M12 16v1"/></svg>')
 help.onclick=()=>help.getAttribute('aria-pressed')==='true'?section(group):manual()
 function section(i){
   help.setAttribute('aria-pressed','false')
   help.firstChild.textContent='操作'
   $('guideHeading').textContent='城市导览'
   guide.scrollTop=0
   group=i
   $('miniAtlas').innerHTML=svgMap(i);positionMark=$('dot4604');transitDot()
   Array.from($('districts').children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
   const root=$('destinations');root.replaceChildren()
   for(let [id,symbol,name,caption] of rows[i]){
     const el=document.createElement('button')
     el.dataset.dest=id;el.innerHTML='<i>'+svg(symbol)+'</i><span><b>'+name+'</b><small>'+caption+'</small></span>'+svg('arrow')
     el.onclick=()=>{guide.close();go(id)};root.appendChild(el)
   }
 }
 const folio=makeFolio()
 const collection=makeWatchbook({lead,face,go,get:()=>trip})
 const dispatch=makeDispatcher({lead,go,face,status,get:()=>trip})
 const chart=makeTransitAtlas(go,guide,toggle)
 function toggle(){
   if(chart.active)chart.close()
   if(guide.open){guide.close();return}
   if(locked())document.exitPointerLock()
   clockMenu(false);buttons.clear();joyX=joyY=0
   if(book.open)book.close()
   section(group);guide.showModal();guide.scrollTop=0;transitDot()
 }
 districts.forEach((name,i)=>{
   const b=document.createElement('button')
   b.textContent=name;b.onclick=()=>section(i);$('districts').appendChild(b)
 })
 trigger.insertAdjacentHTML('afterbegin',svg('free'));trigger.onclick=toggle
 $('guideClose').innerHTML=svg('close');$('guideClose').onclick=()=>guide.close()
 $('seeCity').insertAdjacentHTML('afterbegin',svg('overview'))
 $('seeCity').onclick=()=>{guide.close();changeMode(4)}
 $('storyLink').insertAdjacentHTML('beforeend',svg('map'))
 $('storyLink').onclick=()=>{guide.close();$('route').click()}
 guide.onclick=e=>{
   if(e.target===guide){
     const r=guide.getBoundingClientRect()
     if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guide.close()
   }
 }
 function say(label,fn){
   request=fn
   if(label===tag)return
   tag=label;use.hidden=!label
   body.classList.toggle('prompt',!!label)
   if(label)use.innerHTML=svg(basement?'door':'arrow')+'<span>'+label+'</span><kbd>Enter</kbd>'
 }
 use.onclick=()=>{if(request)request()}
 function clear(){
   dispatch.clear();collection.close()
   if(trip?.kind==='through')relay.gates[trip.index].forced=false
   if(trip?.lift)trip.lift.pose(trip.lift.seconds,trip.down)
   trip=null;basement=false;say('',null)
   body.classList.remove('under')
 }
 function face(p){
   flyPos.copy(p.eye);cam.position.copy(p.eye);cam.lookAt(p.aim||p.target)
   const angles=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
   freePitch=angles.x;freeYaw=angles.y;fieldLens=p.fov||58
 }
 function lead(kind,index,p,opts={}){
   changeMode(3,true);landmark=31
   trip={kind,index,label:p.name||'',start:t,locked:false,...opts}
   if(opts.under){basement=true;body.classList.add('under')}
   face(p);viewControls();flash(.29,285)
   return trip
 }
 function gatePoint(i,r=60.8,y=9.54,out=false){
   const {a,name}=relay.gates[i]
   return {eye:studio.polar(a,r,y),aim:studio.polar(a,out?97:44,out?9.98:11.16),fov:58,name}
 }
 function descend(i){
   if(!archive)archive=makeArchive(T)
   entry=i
   const front=archive.gates[i].center.clone().multiplyScalar(27.3/34)
   front.y=2.59
   lead('inside',i,{eye:front,aim:new V(0,7.45,0),fov:60,name:'记忆中庭'},{under:true,exhibit:-1})
   audio.chime(1);flash(.77,670);unlock=performance.now()+580
   note('地下记忆馆  ·  从任一扇门回到地面',2750)
   buttons.clear()
 }
 function emerge(i){
   entry=i
   lead('gate',i,gatePoint(i,50.84,8.22,true))
   audio.chime(0,false);flash(.81,650);unlock=performance.now()+610;buttons.clear()
   note('返回地面  ·  '+relay.gates[i].name,1900)
 }
 function pass(i){
   if(basement){emerge(i);return}
   const gate=relay.gates[i],diff=flyPos.clone().sub(gate.center)
   if(diff.length()<4.12){descend(i);return}
   const d=clamp(diff.dot(gate.normal),4,17)
   const p=gatePoint(i,44+d,8.34)
   const v=lead('through',i,p,{locked:true,elapsed:0,range:d})
   if(d<10)v.elapsed=.07
 }
 function exhibit(i){
   i=mod(i,archive.views.length)
   audio.chime(i);lead('inside',entry,archive.views[i],{under:true,exhibit:i})
 }
 function observe(i=-1,wide=false){
   if(!archive||!basement)return
   const q=archive.observe(t,i,wide)
   lead('reader',q.index,q,{under:true,locked:true,wide})
 }
 function retGate(i){
   entry=i
   const g=archive.gates[i],eye=g.center.clone().multiplyScalar(21.35/34),aim=g.center.clone()
   eye.y=2.52;aim.y=4.12
   lead('inside',i,{eye,aim,name:g.name,fov:62},{under:true,exhibit:-2})
 }
 function arrive(i){
   const v=bridges.docks[i].stroll(1)
   v.name=placeNames[i]+'站';lead('platform',i,v)
 }
 function passing(){return trip?.kind==='boarding'||trip?.kind==='alighting'}
 function takeLift(lift,down=false){
   const v=lead('lift',lift.i,lift.pose(0,down),{elapsed:0,locked:true,lift,down})
   lift.pose(0,down);audio.chime(down?0:1,false)
   buttons.clear();return v
 }
 function liftMotion(dt){
   const v=trip,{lift,down}=v,prev=v.elapsed
   v.elapsed+=dt
   const p=lift.pose(v.elapsed,down)
   if(v.elapsed>=7.27&&prev<7.27)audio.chime(down?0:2,false)
   face(p);status((down?'2 → 1':'1 → 2')+'  ·  '+p.state)
   if(v.elapsed>=lift.seconds){
     const k=lift.wharf?(down?'dockBase':'dockTop'):(down?'roadBase':'roadTop')
     p.name=lift.label[Number(!down)]
     lead(k,lift.i,p);unlock=performance.now()+460
     buttons.clear()
   }
 }
 function inStation(x,z,r){
   if(flyPos.y<20.78||flyPos.y>24.05||r<210.6||r>229.89||Math.abs(r-221)<3.37)return -1
   const a=mod(Math.atan2(-z,x),PI*2),i=Math.floor(a/(PI/3))
   return Math.abs(a-(i+.5)*PI/3)*221<32.3?i:-1
 }
 function doorAmount(){
   if(!callAt)return 0
   const c=callAt.clock
   return ease((c-.07)/.9)*ease((6.98-c)/.92)
 }
 function doorstep(u,leave){
   const {car,z}=train.access
   const a=(s-car*train.pitch)/R,rot=leave?1:-1
   const foot=leave?1-u:u
   const x=-4.64+4.64*ease((foot-.036)/.778)
   const y=5.63+.13*ease((x+2.65)/1.67)
   const eye=at(a*R,x,y)
   eye.x+=z*S(a);eye.z+=z*C(a)
   const side=leave?1:1-ease((foot-.683)/.305)
   const yaw=a+rot*PI/2*side-(leave?-.49*ease((u-.72)/.27):.0056*(1-side))
   const aim=eye.clone().add(new V(-S(yaw)*6,-.43-.19*S(u*PI),-C(yaw)*6))
   return {eye,aim,fov:68}
 }
 function board(i,leave=false){
   // A jump lands on the exact mark used in the scheduled service. If already
   // docked, keep the existing opening, then reserve the dwell until clear.
   const here=callAt?.index===i&&callAt.clock>=0&&callAt.clock<6.1
   const atStart=here?Math.min(1.32,callAt.clock):0
   s=wharves[i]+railMotion.stopMark;rolling=0;callAt={index:i,goal:s,clock:atStart}
   lead(leave?'alighting':'boarding',i,doorstep(0,leave),{locked:true,elapsed:0,initial:atStart})
   buttons.clear()
   if(!leave&&!here)audio.arrival(true)
 }
 function throughDoor(dt){
   const ride=trip,leaving=trip.kind==='alighting'
   ride.elapsed+=dt
   const walkAfter=Math.max(0,1.14-ride.initial),u=clamp((ride.elapsed-walkAfter)/3.08,0,1)
   callAt.clock=ride.initial+ride.elapsed
   face(doorstep(u,leaving))
   trip.isInterior=(leaving?1-u:u)>.516
   if(u<1)return
   callAt.clock=4.28
   if(leaving){
     lead('platform',ride.index,doorstep(1,true))
   }else{
     const {eye,aim}=doorstep(1,false);face({eye,aim,fov:68})
     changeMode(1,true);seatMode=0;walkZ=train.access.walkZ;walkX=0
     viewControls()
   }
 }
 const metro=city.metro
 function nextMetro(i,side){
   // A platform clock can show the closing train. Only let the traveller
   // step out if there is time to cross before the leaves move.
   for(let d=0;d<55;d+=.18)for(let car=0;car<6;car++){
     const at=city.ring(t+d,car)
     if((!side||at.side===side)&&at.station===i&&at.open>.99&&at.phase<4.23)return {car,wait:d}
   }
   throw Error('未找到中枢高铁停站时刻')
 }
 function metroInterior(index,car=2,boarding=false){
   const walk=metro.walk(metro.center(car),0)
   const p=boarding?metro.door(t,index,car,0):metro.view(t,index,walk.s,walk.x)
   const passage=boarding?{leaving:false,clock:0,car,duration:Math.min(2.36,5.49-p.phase)}:null
   buttons.clear()
   lead('rider',index,p,{locked:true,walk,seat:null,passage})
   if(!boarding)note(matchMedia('(pointer:coarse)').matches?'点座垫或选座按钮入座 · 左侧摇杆走动':'点座垫或按 B 选座 · W / S 沿过道走动',2100)
 }
 function aboardMetro(i){
   const r=Math.hypot(flyPos.x+870,flyPos.z)
   const side=inStation(flyPos.x+870,flyPos.z,r)===i?Math.sign(r-221):0
   const {car:index,wait}=nextMetro(i,side)
   seekWorld(t+wait)
   let car=2,best=Infinity
   if(side)for(let j=0;j<metro.cars;j++){
     const d=metro.platform(i,index,j).eye.distanceToSquared(flyPos)
     if(d<best){car=j;best=d}
   }
   if(wait>.01)audio.arrival(true)
   metroInterior(index,car,true)
 }
 function metroStop(skipCurrent=false){
   if(trip?.kind!=='rider'||trip.passage)return
   const {index}=trip,q=city.ring(t,index)
   if(skipCurrent||q.phase>4.22||q.open<.99){
     const dt=(q.phase<1.28&&!skipCurrent?0:26)-q.phase+1.31
     seekWorld(t+dt)
     audio.arrival(true)
     if(skipCurrent){resetView();flash(.21,210);return}
   }
   const n=trip.seat?.car??trip.walk.car
   trip.seat=null;trip.walk=metro.walk(metro.center(n),0)
   trip.passage={leaving:true,clock:0,car:n,duration:Math.min(2.05,5.46-city.ring(t,index).phase)}
   seating.clear();buttons.clear();resetView();viewControls();flash(.21,175)
 }
 function riderMotion(dt,narrow){
   const r=trip,{passage:j,index}=r
   if(j){
     const f=clamp((j.clock+=dt)/j.duration,0,1)
     const u=j.leaving?1-ease(f):ease(f/.76)
     const p=metro.door(t,index,j.car,u)
     if(j.leaving)p.aim=p.eye.clone().addScaledVector(p.right,-3.25)
     else {
       const a=ease((f-.7)/.3)*PI*.5
       p.aim=p.eye.clone().addScaledVector(p.right,C(a)*3.25).addScaledVector(p.forward,S(a)*3.25)
     }
     p.aim.y-=.169;p.fov+=narrow*12;face(p)
     status(p.name+' · '+(j.leaving?'下车':'上车'))
     if(f>=1){
       r.passage=null
       if(j.leaving){
         const v=metro.platform(p.station,index,j.car)
         lead('station',p.station,v,{platform:index,car:j.car})
       }else{
         resetView();viewControls()
         note(matchMedia('(pointer:coarse)').matches?'点座垫就能坐下 · 左侧摇杆走动':'点座垫或按 B 选座 · W / S 走动',1850)
       }
     }
     return
   }
   let p
   if(r.seat)p=metro.sit(t,index,r.seat.car,r.seat.id)
   else{
     const key=a=>Number(buttons.has('Key'+a))
     const forward=key('W')-key('S')+Number(buttons.has('ArrowUp'))-Number(buttons.has('ArrowDown'))-joyY
     const side=key('D')-key('A')+joyX
     const v=dt*(buttons.has('ShiftLeft')||buttons.has('ShiftRight')?4.6:2.12)
     const old=r.walk.car
     r.walk=metro.walk(r.walk.s,r.walk.x,(C(pan)*forward+S(pan)*side)*v,(C(pan)*side-S(pan)*forward)*v)
     if(old!==r.walk.car){
       const next=$('metroCar')
       if(next)next.textContent=(r.walk.car+1)+' 车 ›'
     }
     p=metro.view(t,index,r.walk.s,r.walk.x)
   }
   p.fov+=narrow*14
   face(p)
   status((p.speed>.02?'往 ':'')+p.name+' · '+p.state)
 }
 const busViews=['front','side','saloon','road']
 // Each pose is expressed in metres from the kiosk root. Changing shop
 // retains the local view, including the direction of the near counter.
 const counterViews=[
    ['店前',[.931,1.488,3.13],[0,1.52,.93],55],
    ['咖啡机',[-.818,1.675,2.052],[-1.306,1.439,1.197],42],
    ['点心柜',[.05,1.62,2.03],[.616,1.411,1.119],35],
    ['拿铁',[-.391,1.796,1.714],[-.522,1.214,1.31],29]
 ]
 // The cameras on the seaward side keep clear of the four platforms.
 // The three fixed shots use an actual sleeper or pier index. Advancing
 // the camera never changes train chainage, the tide or a station stop.
 const railViews=[
   ['车头',[13.45,4.05,4.325],[6.741,0,5.245],42.75],
   ['徽记',[9.98,1.31,5.071],[7.77,0,4.822],31.21],
   ['轮架',[5.921,3.714,3.668],[5.23,1.041,3.916],44.91],
   ['枕木',[-.897,2.165,3.744],[.293,.661,2.927],41.08],
   ['潮线',[-5.91,6.57,1.223],[0,.621,2.71],47.38],
   ['等车',[0,2.774,4.16],[-21.22,-.566,4.956],35.65]
 ]
 function railEye(id,mark){
   const [name,a,b,fov]=railViews[id],u=id<3?s:mark
   const loc=p=>at(u+p[0],p[1],p[2])
   return {name,eye:loc(a),aim:loc(b),fov}
 }
 function go(kind,i=0,busLens='front'){
   if(kind==='lineside'){
     const id=mod(i,railViews.length),unit=id===3?step/22:step
     const mark=Math.round((s+(id===5?61:id===4?44:31))/unit)*unit
     group=2
     return lead(kind,id,railEye(id,mark),{locked:true,mark})
   }
   if(kind==='lightStreet'){group=1;return seeLightStreet(i)}
   if(kind==='coffee'){
     const id=mod(i,bayline.counters.length),m=bayline.counters[id]
     const cup=Number.isInteger(busLens)?mod(busLens,counterViews.length):0
     const [caption,a,b,fov]=counterViews[cup]
     group=1
     return lead(kind,id,{eye:new V(...a).applyMatrix4(m),aim:new V(...b).applyMatrix4(m),fov,name:'航迹咖啡 · '+caption},{cup})
   }
   if(['base','ward','response','rescue'].includes(kind)){
     group=kind==='rescue'?2:3
     return dispatch.destination(kind,i,arguments.length>1)
   }
   if(kind==='rider')return metroInterior(i)
   if(kind==='canopy')return visit(5)
   if(kind==='post'){
      group=2;changeMode(5,true);mailIndex=mod(i,post.count);viewControls();flash(.19,200)
      const leg=post.follow(t,mailIndex)
      note('空中邮路　·　'+leg.destination,2100)
      return
    }
    if(kind==='ship'){group=2;return changeMode(5)}
   if(kind==='boat')return harbor(i,true)
   if(kind==='outer')return visit(i)
   if(kind==='railPatrol'){landmark=0;return patrol(i)}
   if(kind==='inside'){if(!archive)return descend(i);return exhibit(i)}
   if(kind==='platform')return arrive(i)
   if(kind==='board')return board(i)
   if(kind==='path')return lead('path',i,lifts.road(i,0),{locked:true})
   if(kind==='dockLift'||kind==='roadLift')return takeLift(lifts.found(kind==='dockLift',i))
   const find=spots(kind),district=find.length>0
   let p,attached=false
   if(kind==='gate')p=gatePoint(i)
   let localView=0
   if(district){
     const site=find[i%find.length]
     localView=Number.isInteger(busLens)?mod(busLens,site.scenes.length+1):0
     p=localView?site.scenes[localView-1]:site
   }
   if(['campus','sentinel','sentinelClose','station','stationWide'].includes(kind))p=city.view(kind,i)
   if(kind==='metro'){p=city.ring(t,i,'outside');attached=true}
   if(['bridge','pier','causeway'].includes(kind))p=bridges.view(kind,i)
   if(kind==='walk'){
     p=bridges.docks[i].stroll(0);p.name=placeNames[i]+'站'
     attached=true
   }
   if(kind==='bus'){p=bridges.bus(t,i,busLens);attached=true}
   if(kind==='open'){group=3;return collection.enter(i)}
   if(kind==='fleet'){
     p=islands.patrolRoad(t,i,0);p.name='海堤巡逻';attached=true
   }
   if(!p)return
   const seg=rows.findIndex(row=>row.some(v=>v[0]===kind))
   if(seg>=0)group=seg
   const route=lead(kind,i,p,{locked:attached,district,localView,elapsed:0,...(kind==='bus'?{lens:busLens,drive:p.speed/13.45}:{})})
   if(kind==='walk')route.duration=bridges.docks[i].len/9.85+3.5
 }
 function instant(){
   if(!trip)return
   const {kind,index}=trip
   if(kind==='lift'){trip.elapsed=12;return}
   if(kind==='causeway')return go('path',index)
   if(kind==='path')return go('roadLift',index)
   if(['dockTop','roadTop','dockBase','roadBase'].includes(kind))return takeLift(lifts.found(kind.startsWith('dock'),index),kind.endsWith('Top'))
   if(kind==='through')return descend(index)
   if(kind==='walk')return arrive(index)
   if(kind==='gate')return pass(index)
   if(kind==='inside'||kind==='reader')return emerge(entry)
   if(['platform','pier'].includes(kind))return board(index)
   if(['stationWide','station'].includes(kind))return aboardMetro(index)
   if(kind==='rider')return metroStop()
   if(kind==='metro')return go('rider',index)
 }
 function controls(action){
   if(!trip)return false
   const {kind,index,label,exhibit:x,district}=trip
   const jump=(name,k,i=index,active)=>action(name,()=>go(k,i),active)
   const next=(n,k=kind,text='下一处 ›')=>jump(text,k,(index+1)%n)
   function info(txt=label){
     const el=document.createElement('span')
     el.id='journeyInfo';el.className='live';el.textContent=txt;$('views').appendChild(el)
   }
   if(kind==='response'||kind==='rescue'){
     dispatch.controls(action,info)
   }else if(passing()){
     info(placeNames[index]+'站  ·  '+(kind==='boarding'?'上车':'下车'))
     action('跳过步行',()=>{trip.elapsed=6})
   }else if(kind==='reader'){
     info(label)
     action('近观',()=>observe(index,false),trip.locked&&!trip.wide)
     action('远观',()=>observe(index,true),trip.locked&&trip.wide)
     action('换车 ›',()=>observe((index+1)%6,trip.wide))
     action('回中庭',()=>exhibit(0))
     action('回到地面',()=>emerge(entry))
   }else if(basement){
     info(x===-2?'地面出口':label)
     action('‹',()=>exhibit(x<0?archive.views.length-1:x-1));$('views').lastChild.setAttribute('aria-label','上一个展区')
     action('下一展区 ›',()=>exhibit(x<0?1:x+1))
     action('自动取档',()=>observe())
     action('看出口',()=>retGate(x===-2?(entry+1)%6:entry))
     action('回到地面',()=>emerge(entry))
   }else if(kind==='gate'||kind==='through'){
     info('树根之门  0'+(index+1))
     action('进入地下',instant)
     next(6,'gate','换门 ›')
     jump('研究学园','campus',index)
   }else if(kind==='lineside'){
     info(trip.locked?(index<3?'随行':'定点'):'自由探索')
     railViews.forEach(([title],j)=>jump(title,kind,j,trip.locked&&index===j))
     if(index>=3)action('到前方',()=>go(kind,index))
     action('回到列车',()=>changeMode(0,true))
   }else if(kind==='coffee'){
     info('航迹咖啡 '+String(index+1).padStart(2,'0'))
     counterViews.forEach(([title],k)=>action(title,()=>go(kind,index,k),trip.cup===k))
     action('下一家 ›',()=>go(kind,index+1,trip.cup))
     jump('游光长街','lightStreet',0)
   }else if(district){
     const row=spots(kind),n=row.length,views=row[index%n].scenes
     info(trip.localView?label+' · '+views[trip.localView-1].caption:label)
     const value=trip.localView
     action(value===views.length?'回全景':value?views[value].caption+' ›':'到街面 ›',()=>go(kind,index,value+1))
     if(kind==='park'&&value<3)action('看锦鲤',()=>go(kind,index,4))
     if(value>0&&value<views.length)action('回全景',()=>go(kind,index))
     if(kind==='hospital'){
       const site=rescue.hospitals.findIndex(z=>z.name===spots(kind)[index%n].name)
       if(site>=0){jump('屋顶机坪','ward',site);action('救援航班',()=>dispatch.board(site))}
     }
     if(n>1)action('同类地点 ›',()=>go(kind,(index+1)%n,value))
     const j=civic.findIndex(row=>row[0]===kind)
     jump('去'+civic[(j+1)%5][1],civic[(j+1)%5][0],0)
     action('更多街区',toggle)
   }else if(kind==='campus'||kind==='sentinel'||kind==='sentinelClose'){
     info()
     next(kind==='campus'?6:3,kind,'下一处 ›')
     if(kind!=='campus')jump(kind==='sentinel'?'近观':'全景',kind==='sentinel'?'sentinelClose':'sentinel',index%3)
     jump('附近车站','stationWide',kind==='campus'?index%6:(index%3)*2)
     jump(kind==='campus'?'学园守卫':'研究学园',kind==='campus'?'sentinel':'campus',kind==='campus'?Math.floor(index/2):index*2)
   }else if(['station','stationWide'].includes(kind)){
     info(city.stations[index]+'站')
     jump(kind==='station'?'全站':'站台',kind==='station'?'stationWide':'station')
     action('乘坐高铁',instant)
     next(6,kind,'下一站 ›')
   }else if(kind==='rider'&&trip.passage){
     info()
     action('跳过步行',()=>{trip.passage.clock=10})
   }else if(kind==='rider'){
     info()
     seating.showButton(action)
     if(trip.seat)action('起身',seating.stand)
     else{
       action((trip.walk.car+1)+' 车 ›',()=>seating.advance((trip.walk.car+1)%metro.cars))
       $('views').lastChild.id='metroCar'
     }
     action('去站台',()=>metroStop())
     $('views').lastChild.title='在当前站或快进至下一站下车'
     action('下一站',()=>metroStop(true))
     jump('跟拍','metro',index)
   }else if(kind==='metro'){
     info()
     jump('跟拍','metro',index,trip.locked)
     jump('车内','rider',index,false)
     action('去站台',()=>go('station',city.ring(t,index).station))
     action('换方向',()=>go(kind,mod(index+3,6)))
   }else if(kind==='bridge'||kind==='bus'){
     info()
     jump('看大桥','bridge',index,kind==='bridge')
     if(kind==='bridge'){
       jump('乘巴士','bus',index)
       next(6,kind,'换线路 ›')
     }else{
       busViews.forEach((id,j)=>action(['前排','靠窗','客厢','路景'][j],()=>go('bus',index,id),trip.locked&&id===trip.lens))
       action('换线路 ›',()=>go('bus',(index+1)%6,trip.lens))
     }
   }else if(kind==='pier'||kind==='walk'||kind==='platform'){
     info()
     if(kind==='platform')jump('乘电梯','dockLift')
     if(kind==='walk')jump('廊桥','pier')
     if(kind!=='walk')action('乘渡船',()=>harbor(index,true,'deck'))
     jump(kind==='walk'?'直达月台':'走到月台',kind==='walk'?'platform':'walk')
     action(arrivalIn(index)>0?'快进上车':'登上 4604',()=>board(index))
     $('views').lastChild.id='ride4604'
     next(4,'pier','换站 ›')
   }else if(kind==='lift'){
     info('观景电梯')
     action('直达',instant)
   }else if(kind==='dockTop'||kind==='dockBase'){
     info(label)
     action(kind==='dockTop'?'下楼':'上楼',instant)
     jump('海上月台','platform')
     jump('外城廊桥','pier')
   }else if(kind==='roadTop'||kind==='roadBase'){
     info(label)
     action(kind==='roadTop'?'下楼':'上楼',instant)
     jump('乘应急车','response')
     jump('看响应站','outer')
     jump('应急公路','causeway')
   }else if(kind==='causeway'||kind==='path'){
     info(label+'专线')
     jump('乘应急车','response')
     if(kind==='causeway')jump('沿路前往','path')
     else jump('直达电梯','roadLift')
     jump('看响应站','outer')
     next(4,kind,'下一站 ›')
   }else if(kind==='open'){
     collection.controls(action,info)
   }else if(kind==='fleet'){
     info('海堤巡逻   '+String(index+1).padStart(2,'0'))
     next(56,'fleet','切换车辆')
     jump('外轨巡防','railPatrol',Math.round(index*24/56))
     jump('应急公路','causeway',Math.round(index/14)%4)
   }
   return true
 }
 function status(text){
   const el=$('journeyInfo')
   if(el&&text!==el.textContent)el.textContent=text
 }
 function motion(dt,narrow){
   if(!trip)return
   const {kind,index,locked:tracking}=trip
   if(!tracking){if(kind==='response')dispatch.motion(narrow);return}
   if(kind==='rider'){riderMotion(trip.passage&&!paused?dt*rate:dt,narrow);return}
   if(passing()){
     if(!paused)trip.still=false
     throughDoor(trip.still?0:dt);return
   }
   if(kind==='lift'){liftMotion(dt);return}
   if(kind==='through'){
     const total=.48+.085*trip.range
     const u=clamp((trip.elapsed+=dt)/total,0,1)
     const radius=44.64+(trip.range-.64)*(1-u*u*(2-u))
     const p=gatePoint(index,radius,8.43)
     p.aim=studio.polar(relay.gates[index].a,40,8.97)
     face(p)
     if(u>=1)descend(index)
     return
   }
   if(joyX||joyY||['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','Space'].some(key=>buttons.has(key))){
     if(kind==='open'){pan=tilt=dragYaw=dragPitch=0}
     trip.locked=false;viewControls();status('自由探索')
     return
   }
   if(kind==='reader'){
     const pose=archive.observe(t,index,trip.wide)
     status(pose.name+' · '+pose.stage);face(pose)
     return
   }
   if(kind==='lineside'){face(railEye(index,trip.mark));return}
   if(kind==='open'){collection.motion(narrow);return}
   if(kind==='rescue'||kind==='response'){dispatch.motion(narrow);return}
   let p
   if(kind==='path'){
     p=lifts.road(index,t-trip.start)
     status(p.name+' · '+p.remain+' m')
     if(p.done){p.name='应急公路';lead('roadBase',index,p);return}
   }else if(kind==='walk'){
     const dock=bridges.docks[index],len=dock.len
     // Slow down for the right-angle turn and the three short stair flights.
     const span=len-48,walk=Math.max(0,t-trip.start),dt1=span/10.5
     const d=walk<dt1?walk*10.5:span+4.74*(walk-dt1)
     const u=clamp(d/len,0,1)
     p=dock.stroll(u)
     if(u>=1){arrive(index);return}
     status(placeNames[index]+'站 · '+Math.ceil(len-d)+' m')
   }else if(kind==='metro'){
     p=city.ring(t,index,'outside')
     p.fov+=narrow*10
     status((p.speed>.02?'往 ':'')+p.name+' · '+p.state)
   }else if(kind==='bus'){
     p=bridges.bus(t,index,trip.lens)
     trip.drive=p.speed/13.45
     status(p.name+' · '+p.state)
   }else if(kind==='fleet')p=islands.patrolRoad(t,index,narrow)
   if(p)face(p)
 }
 function nearGate(below){
   const gates=below?archive.gates:relay.gates
   const x=flyPos.x+(below?0:870),z=flyPos.z,r=Math.hypot(x,z)
   if((below?r<21:r<40||r>61)||flyPos.y>(below?6.3:13.51))return -1
   for(const q of gates){
     const u=flyPos.x-q.center.x,w=z-q.center.z
     const margin=Math.abs(q.normal.z*u-q.normal.x*w)
     const along=u*q.normal.x+w*q.normal.z
     if(margin<=3.75&&along>-.64&&along<17.1)return q.index
   }
   return -1
 }
 function clipSurface(){
   if(basement)return archive.clamp(flyPos)
   const dx=flyPos.x+870,dz=flyPos.z,r=Math.hypot(dx,dz)
   if(r<116&&flyPos.y<8.055)flyPos.y=8.055
   if(r<44.52&&flyPos.y<15&&r>.001){
     const k=44.52/r
     flyPos.x=dx*k-870;flyPos.z=dz*k
   }
 }
 function nearby(){
   if(chart.active)chart.tick()
   dispatch.tick()
   transitDot()
   if(trip&&['platform','pier','walk'].includes(trip.kind)){
     const eta=Math.ceil(arrivalIn(trip.index)),btn=$('ride4604')
     const label=eta?'快进上车':'登上 4604'
     if(btn&&btn.textContent!==label)btn.textContent=label
     if(trip.kind!=='walk'){
       const clock=String(Math.floor(eta/60)).padStart(2,'0')+':'+String(eta%60).padStart(2,'0')
       status(placeNames[trip.index]+'站 · '+(eta?clock+' 后到站':'停靠中'))
     }
   }
   if(mode===3&&trip?.kind==='rider'&&trip.locked){
     const q=city.ring(t,trip.index)
     if(!trip.passage&&q.open>.99&&q.phase<4.22)say('在'+q.name+'站下车',()=>metroStop())
     else say('',null)
     return
   }
   if(mode===1&&callAt&&callAt.clock>=1&&callAt.clock<6.06&&seatMode!==2){
     const i=callAt.index
     say('在'+placeNames[i]+'站下车',()=>board(i,true));return
   }
   if(mode!==3||trip?.kind==='through'||trip?.kind==='reader'&&trip.locked){say('',null);return}
   const i=nearGate(basement),x=flyPos.x+(basement?0:870),z=flyPos.z,r=Math.hypot(x,z)
   if(i>=0){
     const gate=(basement?archive:relay).gates[i]
     const offset=Math.abs(x*gate.normal.z-z*gate.normal.x)
     const ready=performance.now()>unlock
     if(ready&&offset<2.18&&(basement?r>=33.54&&flyPos.y<5.4:r<=44.82&&flyPos.y<11.88)){
       if(basement)emerge(i);else descend(i)
       drive(0);return
     }
     if(ready&&(basement?r>26.4:r<56.3)){
       say(basement?'回到地面':'进入地下记忆馆',()=>pass(i));return
     }
   }
   if(!basement&&!trip?.locked){
     if(performance.now()>unlock){
       const q=lifts.near(flyPos)
       if(q){say('乘电梯去'+q.lift.label[q.down?0:1],()=>takeLift(q.lift,q.down));return}
     }
     const station=inStation(x,z,r)
     if(station>=0){say(city.stations[station]+'站 · 乘坐高铁',()=>aboardMetro(station));return}
   }
   if(!basement&&!trip?.locked&&r>=857.52&&r<868.64&&flyPos.y>4&&flyPos.y<8.61){
     const q=mod(Math.atan2(-z,x)*R,L)
     const j=wharves.findIndex(u=>Math.abs(q-u)<=35.5)
     if(j>=0){say(arrivalIn(j)>0?'跳至到站并上车':'登上蔚蓝之心 4604',()=>board(j));return}
   }
   say('',null)
 }
 function distanceBoost(){
   if(trip?.kind==='lineside')return [1.19,12.52]
   if(trip?.kind==='coffee')return [.38,2.5]
   if(basement)return [4.51,10.1]
   if(trip?.kind==='park'&&trip.localView===5)return [.393,2.138]
   if(trip?.district&&trip.localView>0)return [2.47,12.51]
   if(trip?.kind==='through'||trip?.kind==='lift'||trip?.kind==='rider'||passing())return [0,0]
   if(/^(dock|road)(Top|Base)$/.test(trip?.kind))return [4.5,17]
   if(trip?.kind==='gate'||flyPos.distanceToSquared(center)<115*115&&flyPos.y<20)return [6.3,18]
   if(trip?.kind==='station'||trip?.kind==='platform')return [3.6,16]
   return null
 }
 function key(e){
   if(folio.open){
     if(e.code==='KeyG'){if(!e.repeat)folio.close();return true}
     return false
   }
   if(dispatch.open||collection.active)return false
   if(e.code==='KeyG'&&e.shiftKey){
     if(!e.repeat){if(chart.active)chart.close();folio.show()}
     return true
   }
   if(e.code==='Slash'&&!chart.active){
     if(!e.repeat){
       if(guide.open&&help.getAttribute('aria-pressed')==='true')guide.close()
       else{if(!guide.open)toggle();manual()}
     }
     return true
   }
   if(e.code==='KeyJ'){
     if(!e.repeat)chart.open();return true
   }
   if(e.code==='KeyG'){
     if(!e.repeat)toggle();return true
   }
   if(guide.open||chart.active)return false
   if(trip?.kind==='reader'&&['ArrowLeft','ArrowRight'].includes(e.code)){
      if(!e.repeat)observe(mod(trip.index+(e.code==='ArrowLeft'?-1:1),6),trip.wide)
      return true
   }
   if((mode===0||trip?.kind==='lineside')&&['ArrowLeft','ArrowRight'].includes(e.code)){
     if(!e.repeat){
       const d=e.code==='ArrowLeft'?-1:1
       go('lineside',mode===0?(d>0?0:-1):trip.index+d)
     }
     return true
   }
   if(trip?.kind==='coffee'&&['ArrowLeft','ArrowRight'].includes(e.code)){
     if(!e.repeat)go('coffee',trip.index,trip.cup+(e.code==='ArrowLeft'?-1:1))
     return true
   }
   if(trip?.district&&['ArrowLeft','ArrowRight'].includes(e.code)){
     if(!e.repeat)go(trip.kind,trip.index,trip.localView+(e.code==='ArrowLeft'?-1:1))
     return true
   }
   if(trip?.kind==='bus'&&trip.locked&&['ArrowLeft','ArrowRight'].includes(e.code)){
     if(!e.repeat)go('bus',trip.index,busViews[mod(busViews.indexOf(trip.lens)+(e.code==='ArrowLeft'?-1:1),busViews.length)])
     return true
   }
   if(e.code==='Enter'||e.code==='NumpadEnter'){
     if(!e.repeat){
       if(request)request()
       else if(trip)instant()
       else return false
     }
     return true
   }
   if(e.repeat)return false
   switch(e.code){
     case 'KeyU':go('post',mailIndex+1);return true
     case 'KeyV':go('rescue');return true
     case 'KeyR':go('response',landmark>=0&&landmark<=3?landmark:0);return true
     case 'Digit7':go('metro');return true
     case 'Digit8':go('gate');return true
     case 'Digit9':go('pier');return true
     case 'Digit0':go('open');return true
   }
   return false
 }
 return {go,dispatch,clear,controls,motion,nearby,clipSurface,distanceBoost,key,toggle,descend,emerge,board,exhibit,observe,arrive,takeLift,
   get orbiting(){return trip?.kind==='open'&&trip.locked},
   get customLens(){return trip?.locked&&['open','rescue','response','rider','metro'].includes(trip.kind)},
   get scene(){return basement?archive.scene:scene},
   get underground(){return basement},get inBus(){return trip?.kind==='bus'&&trip.locked&&trip.lens!=='road'},get commuter(){return trip?.locked&&(trip.kind==='metro'||trip.kind==='rider')},get inCar(){return trip?.isInterior},get transferring(){return passing()},doorAmount,get inMotion(){return trip?.locked},
   get trip(){return trip},get isOpen(){return folio.open||guide.open||chart.active||dispatch.open||collection.active},get archive(){return archive},
   update(t,cam){archive.update(t,cam)}}
}
