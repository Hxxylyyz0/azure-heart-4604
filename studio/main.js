const $=id=>document.getElementById(id),T=THREE,canvas=$('view'),body=document.body;
const tabIcon=document.createElement('link')
tabIcon.rel='icon';tabIcon.href=$('azureHeart').src;document.head.appendChild(tabIcon)
const audio=makeAudio()
let renderer
try{
 renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false})
}catch(err){
 $('boot').lastElementChild.textContent='请在启用了硬件加速的 Edge、Chrome 或 Safari 中开启 WebGL，重新打开本文件。'
 throw err
}
const scene=new T.Scene(),cam=new T.PerspectiveCamera(50.5,innerWidth/innerHeight,.12,10500)
// On a thin silhouette the centre of a multisample pixel can be well
// outside the triangle. Sample pigments at a covered point so that a
// painted feather or seat edge never subtracts light from its background.
if(renderer.capabilities.isWebGL2){
 // At a pinched pole, a zero-area face can occasionally cover one
 // subpixel after projection. Never normalise a zero vector there.
 T.ShaderChunk.normal_vertex=T.ShaderChunk.normal_vertex.replace('vNormal = normalize( transformedNormal );',
   'float bayN2=dot(transformedNormal, transformedNormal); vNormal=bayN2>1.e-18? transformedNormal*inversesqrt(max(bayN2,1.e-18)):vec3(0.,1.,0.);')
 T.ShaderChunk.normal_fragment_begin=T.ShaderChunk.normal_fragment_begin.replace('vec3 normal = normalize( vNormal );',
   'float bayN2=dot(vNormal,vNormal); vec3 normal=bayN2>1.e-18? vNormal*inversesqrt(max(bayN2,1.e-18)):vec3(0.,1.,0.);')
 for(const name of ['color_pars_vertex','color_pars_fragment']){
   T.ShaderChunk[name]=T.ShaderChunk[name].replace(/\bvarying (vec[34] vColor;)/g,'centroid varying $1')
 }
}
materialLibrary(T,renderer)
const weather=makeWeather(T,scene)
const studio=marineStudio(T,scene)
// boarding · 正在整备列车
const sky=skyWorld(scene),track=railway(scene),train=makeTrain(T,scene)
const silver=silverWindow(T,renderer,train)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
const earlyLight=layLight(T,renderer,scene,cam)
earlyLight()
// boarding · 正在升起城郭
const city=makeCity(T,scene)
const finishes=makeFinishes(T,scene,weather)
earlyLight(finishes)
// boarding · 正在铺设街区
const network=makeNetwork(T,scene,renderer,()=>earlyLight(finishes))
earlyLight(finishes)
// boarding · 正在铺设海岸
const islands=makeIslands(T,scene,studio),ocean=makeOcean(T,scene,renderer,cam)
// Reserve the entire swing of each anchored sailboat before selecting the
// whales' permanent feeding grounds, including their zero-drift positions.
const boats=sailboats(scene,ocean)
const whale=makeWhale(T,scene,ocean)
earlyLight(finishes)
// boarding · 正在连接港口
const piers=makePiers(T,scene),ferries=makeFerries(T,scene,ocean)
const gulls=makeGulls(T,scene)
const relay=makeRelay(T,scene)
earlyLight(finishes)
// boarding · 正在调度航班
const air=makeTraffic(T,scene)
const rescue=makeRescue(T,scene,studio,network,air)
const post=makeAirPost(T,scene,studio)
earlyLight(finishes)
// boarding · 正在连接跨海大桥
const bridges=makeCrossings(T,scene,studio,network),guardians=makeSentinels(T,scene,studio)
// The bridge derivative now has its own callback. The two quay programs
// can safely be compiled while construction continues below.
earlyLight(finishes,true)
// boarding · 正在唤醒海洋
const garden=makeGarden(T,scene,ocean),wildlife=makeWildlife(T,scene,ocean),dolphins=makeDolphins(T,scene,ocean)
ocean.register(wildlife.group,whale.group,scene.getObjectByName('逐浪'))
ocean.attachFerries(ferries)
const lagoon=makeLagoon(T,scene,ocean,wildlife)
audio.listen(cam,dolphins,whale,wildlife,gulls)
earlyLight(finishes,true)
// boarding · 正在布置站台
train.cars.forEach(c=>scene.add(c))
const lifts=makeLifts(T,studio,bridges)
const lightStreet=makeLightStreet(T,scene)
const bayline=makeBayline(T,scene,network)
const chassis=motionShadows(T,scene)
const motors=nearRoadVehicles(T,scene,studio,network)
let streetIndex=-1
// boarding · 正在校准日光
finishes.install(true)
const horizon=makeHorizon(T,scene,cam)
const optics=makeOptics(T,renderer,scene,cam,weather,ocean.waveTile)
earlyLight(true)
optics.warm()
const stops=[
 {name:'源之大树',tag:'中枢区',by:'01　斯布林蒂　/　长女',s:-102,story:'每天清晨，第一缕阳光总是落在世界最高处的那片叶子上。斯布林蒂沿着青碧的叶脉唤醒整座城。树心的存储器收着全城的数据，也收着母亲和两个妹妹的声音。仔细听，还有从外海传来的鲸歌。'},
 {name:'外海响应站',tag:'外海区',by:'02　萨芙凯特　/　次女',s:1145,story:'东、北、西、南，四座响应站守着外海。海水流过萨芙凯特的冷却管，带走了刚才那次紧急调度留下的热量。她把平安返航的名单传回城心，在最后多录了三秒浪声。姐姐知道，该把这段声音存在哪里。'},
 {name:'钢铁森林',tag:'制造区',by:'03　莫缇　/　母亲',s:2400,story:'莫缇在这里制造了三位机器人女儿。第一次通电时，她在测试台前等了很久，直到扬声器里传来一声「妈妈」。即使魔盒预言这座城市终将坍塌，她仍要让钢铁森林长到云端。'},
 {name:'星环观测站',tag:'星环区',by:'04　逐界苍星　/　三女 · 索拉里斯',s:3970,story:'星环转过海平线，逐界苍星从「苍星之理」里读出了一段来自未来的记忆。三秒钟的海浪，母亲的笑声，还有远处列车进站的铃声。她把这段录音送回源之大树，请姐姐写下日期。就在明天。'}
]
let s=stops[0].s+14,t=0,k=0,hour=18.8,cycleTime=true,paused=false,rate=1,mode=0,film=0,station=-1,frame=0,quality=.947,firstTime=true
let qualityMode=0,lastAuto=quality
let birdLens=false,fieldLens=58,diveShot=null,seaSubject='',seaCut=''
let fieldView='',swimming=false,seaPhase='',fieldStart=0
const lenses=[['head','巨鲸','座头鲸'],['manta','蝠鲼','蝠鲼跃浪'],['turtle','海龟','浅湾绿海龟'],['flyingfish','飞鱼','飞鱼掠海'],['pod','海豚','逐浪海豚'],['gull','海鸥','银鸥展翅'],['dive','潜游','珊瑚花园']]
let dragYaw=0,dragPitch=0,zoom=1,pan=0,tilt=0,dolly=1,joyX=0,joyY=0
let headYaw=0,headPitch=0,lookYaw=0,lookPitch=0,basePitch=0
let freeYaw=0,freePitch=0,flyPos=new T.Vector3(),buttons=new Set(),toward=new T.Vector3(),right=new T.Vector3()
function resize(){
 const w=innerWidth,h=innerHeight;cam.aspect=w/h
 let ratio=Math.min(devicePixelRatio,2,Math.sqrt(2650000/(w*h)))
 renderer.setPixelRatio(Math.max(.39,ratio*quality))
 renderer.setSize(w,h,false)
}
resize();addEventListener('resize',resize)
let glow=$('whiteout')
function flash(strength=1,ms=400){glow.animate([{opacity:strength},{opacity:0}],{duration:ms,easing:'ease-out'})}
const sequence=[6,0,24,8,12,13,1,7,14,4,28,9,20,15,11,25,27,26,2,19,16,18,21,17,3,22,10,29,30,23,5]
const marineCut={shot:-1,stamp:-1,focus:null}
function underSea(){return seaSubject==='dive'||mode===2&&filmShot()===27}
const airCut={time:null,i:0},postCut={time:null,i:0,shot:0}
// An easement for the film dolly. Measure distances along the railway,
// including the wrap at the east bridge and all four concourse crossings.
function overpassWeight(u,extent,both=true){
 let d=Math.abs(u-Math.round(u/(L/6))*(L/6))
 if(both)for(let stop of wharves){
   const x=u-stop+57.6
   d=Math.min(d,Math.abs(x-Math.round(x/L)*L))
 }
 const q=clamp((d-17)/extent,0,1)
 return 1-q*q*(3-2*q)
}
function filmShot(){return sequence[Math.floor(film/12)%sequence.length]}
function setFilm(){
 const shot=filmShot(),f=(film%12)/12,sw=(1-Math.cos(f*Math.PI))*.5
 const narrow=clamp((1.3-cam.aspect)*1.25,0,1),b=s-24
 let p,subject
 if(shot===30){
  const q=lightStreet.pose(0,t,narrow)
  p=q.eye;subject=q.aim;p.y+=4.11*sw
  cam.fov=q.fov-9.76*sw
 }else if(shot===29){
  // A low dolly between two bridges, looking over the rail towards the city.
  const u=118+94*f
  p=at(u,76-28*sw,5.26-2.01*sw)
  subject=at(u+48-64*sw,-117,18.3+2.1*f)
  cam.fov=52.2+3.2*sw+25*narrow
 }else if(shot>=24&&shot<=28){
  // Select real activity in progress. Editing the film never moves an animal.
  const start=t-film%12,sub=shot===27,kind=['head','manta','turtle','dive','flyingfish'][shot-24]
  if(marineCut.shot!==shot||Math.abs(marineCut.stamp-start)>.065){
   marineCut.stamp=start;marineCut.shot=shot
   if(shot===24)whale.resetHead()
   else if(sub)lagoon.enter(start,wildlife.observe('turtle',start).index)
   else marineCut.focus=wildlife.observe(kind,start+(shot===28?1.65:2.62))
  }
  if(shot===28&&f>.50){
    const {position,forward}=gulls.focus(t)
    const side=new T.Vector3(-forward.z,0,forward.x).normalize()
    p=position.clone().addScaledVector(side,(-6.53+.82*f)*(1+.59*narrow)).addScaledVector(forward,6.73-5.49*f)
    p.y+=1.48+.35*Math.cos(t*.61);subject=position;cam.fov=35+21*narrow
  }else{
    const q=shot===24?whale.head(t,cam.aspect):sub?lagoon.pose(t,narrow):wildlife.track(marineCut.focus,t,cam.aspect)
    subject=q.aim
    p=q.eye.clone().sub(subject).multiplyScalar(1+(sub?0:shot===24?.174:.32)*narrow).add(subject)
    cam.fov=q.fov+(shot===24?0:18*narrow)
    if(sub){cam.near=.036;cam.far=96;lagoon.limit(p)}
  }
 }else if(shot===12){
  const v=city.ring(t,0)
  p=v.eye;subject=v.aim;cam.fov=v.fov+narrow*26
 }else if(shot===13){
  // Arc from the station forecourt toward the connected botanical campus.
  const v=city.view('campus',0)
  p=v.eye.clone().sub(v.aim).applyAxisAngle(new T.Vector3(0,1,0),.42*f-.21)
  p.multiplyScalar(1.12+.17*sw+.4*narrow).add(v.aim)
  p.y+=16.8-8.64*sw;subject=v.aim;cam.fov=61+14*narrow
 }else if(shot===14){
  const v=network.landmarks[0]
  subject=v.aim||v.target
  p=v.eye.clone().sub(subject).applyAxisAngle(new T.Vector3(0,1,0),.34*f-.16)
  p.multiplyScalar(1+.08*sw).add(subject);p.y+=6.3*f
  cam.fov=(v.fov||55)+29*narrow
 }else if(shot===15||shot===20||shot===21||shot===23){
  const i=shot===15?3:shot===20?0:shot===21?7:4
  // Each pass uses an independent, slow camera arc. Let the two rotating
  // sculptures actually turn in the frame rather than spinning with them.
  const v=guardians.view(i,.49*f-.25,t-(film%12)+6,shot===21?'close':'wide',narrow)
  p=v.eye;subject=v.aim;cam.fov=v.fov+.9-4.6*sw
 }else if(shot===18){
  const start=t-film%12
  if(airCut.time===null||Math.abs(airCut.time-start)>.2){
    airCut.time=start
    const targets=rescue.routes.map(r=>rescue.status(r.i,start+6))
    const outbound=targets.filter(v=>v.airborne&&v.destination===v.hospital)
    airCut.i=(outbound.length?outbound:targets.filter(v=>v.airborne))[0]?.i??rescue.next(start).i
  }
  const v=rescue.view(airCut.i,t,narrow,'follow')
  p=v.eye;subject=v.aim;cam.fov=v.fov+2.6-4.1*sw
 }else if(shot===19||shot===22){
  const t0=t-film%12
  if(postCut.time===null||Math.abs(postCut.time-t0)>.2||postCut.shot!==shot){
    postCut.time=t0;postCut.shot=shot
    const odd=shot===22
    const candidates=Array.from({length:post.count},(_,i)=>i).filter(i=>post.follow(t0,i).id.startsWith(odd?'飞鱼':'云笺'))
    let best=-1
    for(const i of (candidates.length?candidates:[0])){
      const a=post.follow(t0,i).target,b=post.follow(t0+12,i).target
      const gap=a.distanceToSquared(b)
      if(gap>best){best=gap;postCut.i=i}
    }
  }
  const v=post.follow(t,postCut.i,narrow)
  p=v.position;subject=v.target;cam.fov=v.fov+1.3-3*sw
 }else if(shot===16){
  const v=islands.patrolRoad(t,4,narrow)
  p=v.eye;subject=v.aim;cam.fov=v.fov+14*narrow
 }else if(shot===17){
  const a=relay.gates[0].a
  p=studio.polar(a,70.4-16*sw,10.2-.86*f,2.5-4.35*sw)
  subject=studio.polar(a,44,11.11);cam.fov=52+8*sw+18*narrow
 }else if(shot===7){
  const flight=air.follow(t,shipIndex)
  p=flight.position;subject=flight.target
  cam.fov=Math.max(flight.fov+3*sw,2*Math.atan(.52/cam.aspect)*180/Math.PI)
 }else if(shot===8){
  const a=.28+.47*f,r=703+narrow*206
  p=at(a*R,r-R,172+104*f);subject=new T.Vector3(-870,234,0);cam.fov=52+17*narrow
 }else if(shot===9){
  const a=.62*f,rad=2294+720*narrow
  p=at(a*R,rad-R,1217+820*sw+514*narrow);subject=new T.Vector3(-870,60,174);cam.fov=55+29*narrow;cam.near=2
 }else if(shot===10){
  cam.near=.031
  const c=train.coach.seat,o=train.cars[train.coach.car]
  cam.position.copy(o.localToWorld(new T.Vector3(c.x-.04,c.y+.09*f,c.z)))
  cam.rotation.set(c.pitch-.036+.082*sw+tilt,o.rotation.y+1.09+.68*sw+pan,0,'YXZ')
  cam.fov=c.fov+12*narrow
  return
 }else if(shot===11){
  const u=-746+214*f
  p=at(u,53,32+15*f);subject=at(u+62,114,18);cam.fov=53+17*narrow
 }else if(shot===6){
  const end=s-train.pitch*3
  p=at(end-14.8-14*sw-6*narrow,2.3+8*sw,5.7+3.2*sw)
  subject=at(end-7.8+14*sw,0,5.6+1.8*sw)
  cam.fov=34+8*sw+22*narrow
 }else if(shot===0){
  const u=b-54-15*f,duck=overpassWeight(u,74)
  p=at(u,14+8*f-(1+7*f)*duck,mix(10+11*sw,8.53,duck))
  subject=at(b+19,.3,7+6*f)
  cam.fov=47+6*f+29*narrow
 }else if(shot===1){
  p=at(s+30-10*f+10*narrow,11+f*2.4,4.7+4.6*f)
  subject=at(s-7,0,5.4)
  cam.fov=35+6*sw+26*narrow
 }else if(shot===2){
  const u=b-42+78*f,up=overpassWeight(u,108,false)
  p=at(u,-52-6*sw,mix(29-11*f,56,up))
  subject=at(b+1,0,7+7*sw)
  cam.fov=45+4*sw+47*narrow
 }else if(shot===3){
  p=at(b-17+55*sw,34+7*f,94+34*f)
  subject=at(b,0,4)
  cam.fov=41+42*narrow
 }else if(shot===4){
  p=at(b-64+27*f,6.7+7*f,1.58+1.9*sw)
  subject=at(b,0,6.8)
  cam.fov=35+6*sw+20*narrow
 }else{
  p=at(b+33-98*f,-24-34*sw,55+8*sw)
  subject=at(b,0,5.5)
  cam.fov=51+41*narrow
 }
 cam.position.copy(p);cam.lookAt(subject);cam.rotateZ(Math.sin(f*Math.PI*2)*.009)
 cam.rotateY(pan);cam.rotateX(tilt)
}
// The cartographic view projects points from the real world. Selecting one
// releases the viewer at the corresponding live location, with free controls.
const ferryAngles=['wake','deck','saloon','berth']
let vesselView='wake',vesselState='',vesselEngine=0
const inFerry=()=>boatIndex>=0&&['saloon','berth'].includes(vesselView)
let orbitCar=-1,boatIndex=-1,seatMode=0,walkZ=4.68,walkX=0,shipIndex=0,mailIndex=-1,landmark=-1
const center=new T.Vector3(-870,0,0)
const sites=[
 ['东响应站',at(0,1030,72),0],['北响应站',at(L/4,1030,72),1],['西响应站',at(L/2,1030,72),2],['南响应站',at(3*L/4,1030,72),3],
 ['源之大树',new T.Vector3(-870,375,0),4],['树冠光脉',new T.Vector3(-870,466,0),5],
 ['钢铁森林',at(165*L/360,515,120),6],['星环观测站',at(255*L/360,486,90),7],
 ['滨海大道',at(-710,102,25),8],['蔚蓝之心',new T.Vector3(),9],
 ['外海守卫',guardians.sites[3].center,21],['换乘廊桥',at(wharves[2]-55,49,10),22],
 ['海湾体育场',network.landmarks[0].position,23],['跨海大桥',at(5*L/6,-57,19),24],
 ['中枢高铁',at(L/12,-650,28),25]
]
const pins=sites.map(([label,p,i])=>{
 const el=document.createElement('button')
 el.textContent=label;el.onclick=()=>visit(i)
 $('pins').appendChild(el)
 return el
})
function visit(i){
 if(i===9)return changeMode(0)
 if(i>=21)return voyage.go(['open','pier','stadium','bridge','metro'][i-21],[3,2,0,5,0][i-21])
 let a,b,fov=53
 if(i<4){
   let ang=i*L/4
   a=at(ang-61,845,91);b=at(ang,1030,46);fov=47
 }else if(i===4){
   a=new T.Vector3(-435,228,310);b=new T.Vector3(-870,245,0);fov=61
 }else if(i===5){
   a=new T.Vector3(-819,464,40);b=new T.Vector3(-859,458,7);fov=43
 }else if(i===14){
   a=at(.06*R,-741,37);b=at(0,-862,21);fov=53
 }else if(i===15){
   a=at(-.117*R,106,48);b=at(-.068*R,107,9);fov=56
 }else if(i===16||i===17){
   const r=(i===16?165:255)*L/360
   a=at(r-8,341,21);b=at(r,413,12);fov=56
 }else if(i===18){
   a=at(.013*R,-661,34);b=at(0,-736,11);fov=54
 }else if(i===6){
   a=at(165*L/360-52,354,142);b=at(165*L/360,515,104);fov=70
 }else if(i===7){
   a=at(255*L/360-41,340,88);b=at(255*L/360,486,62);fov=55
 }else{
   a=at(-.073*R,79,72);b=at(-.060*R,110,8);fov=56
 }
 overlook(a,b,clamp(.94/cam.aspect,1,1.65),true)
 fieldLens=fov;landmark=i;viewControls()
}
function mapCamera(narrow){
 const theta=.68-.19*narrow+tilt,range=5120*Math.max(1,1.055/cam.aspect)*dolly
 const height=Math.cos(theta)*range, radius=Math.sin(theta)*range
 cam.position.set(-870+radius*Math.sin(pan),height,radius*Math.cos(pan))
 cam.lookAt(center)
 cam.rotateX(-Math.min(.16,Math.atan(2040*2040*Math.cos(theta)*Math.sin(theta)/(range*range-2040*2040*Math.sin(theta)**2))))
 cam.near=range/100;cam.far=range*3.3;cam.fov=49
}
function locate(){
 const box=[],pos=new T.Vector3()
 sites[9][1].copy(at(s-22,0,7))
 for(let i=0;i<pins.length;i++){
   const el=pins[i];pos.copy(sites[i][1]).project(cam)
   let x=(pos.x+1)*innerWidth*.5,y=(1-pos.y)*innerHeight*.5
   let out=pos.z>1||x<27||x>innerWidth-27||y<42||y>innerHeight-24
   if(i===5)out=true

   x=clamp(x,47,innerWidth-47)
   let rise=0
   if(!out){
     const small=innerWidth<=720
     const overlap=()=>box.some(([a,b])=>Math.abs(x-a)<(small?74:91)&&Math.abs(y-b)<(small?32:39))
     while(overlap()&&i!==9&&rise<56&&y>92){rise+=8;y-=8}
     if(overlap())out=true
     if(el.style.getPropertyValue('--rise')!==rise+'px')el.style.setProperty('--rise',rise+'px')
   }
   el.hidden=out
   if(!out){el.style.left=x+'px';el.style.top=y+'px';box.push([x,y])}
 }
}
function toggleDoor(){
 const c=train.coach
 if(!c.setDoor(!c.doorOpen,seatMode?Infinity:walkZ))return note('请先退回驾驶室门外',1800)
 audio.tap(c.doorOpen);viewControls();note(c.doorOpen?'驾驶室门已打开':'驾驶室门已关闭',1100)
}
function carNo(){return clamp(2+Math.round(walkZ/train.pitch),1,4)}
function viewControls(){
 let strip=$('views')
 strip.replaceChildren();strip.scrollLeft=0
 strip.toggleAttribute('data-compact',mode===1||mode===3)
 $('pins').hidden=mode!==4
 strip.hidden=![1,5].includes(mode)&&!(mode===3&&landmark>=0)
 strip.toggleAttribute('data-ocean',!!fieldView)
 $('natureToggle').setAttribute('aria-pressed',String(!!fieldView))
 $('natureToggle').querySelector('span').textContent=fieldView?'返回列车':'海洋观察'
 function action(txt,cb,pressed){
   const el=document.createElement('button')
   el.textContent=txt;el.onclick=cb
   if(pressed!==undefined)el.setAttribute('aria-pressed',pressed+'')
   strip.appendChild(el)
 }
 if(streetIndex>=0){
   strip.hidden=false
   lightStreet.names.forEach((title,i)=>action(title,()=>seeLightStreet(i),streetIndex===i))
   action('咖啡小亭',()=>voyage.go('coffee'))
 }else if(fieldView){
   strip.hidden=false
   for(const [key,txt] of lenses){
     action(key==='dive'&&swimming?'随游':txt,()=>watchNature(key),key===fieldView||key==='head'&&fieldView==='fluke')
     strip.lastChild.dataset.lens=key
   }
   if(fieldView==='dive'){
     action(lagoon.pool<0?'礁底近观':lagoon.pool===2?'回到浅湾':'下一处',poolCamera)
     strip.lastChild.id='poolLens'
     strip.lastChild.title='海葵、海星、海胆 · X'
     strip.scrollLeft=strip.scrollWidth
   }
 }else if(mode===1){
   seating.showButton(action)
   action(seatMode===1?'起身':'临窗座位',()=>seatMode===1?seating.stand():seating.windowSeat())
   action('驾驶室',()=>{seatMode=2;walkX=0;walkZ=train.coach.z;seating.clear();resetView();viewControls();flash(.17,205)},seatMode===2)
   if(!seatMode){
    action('第 '+carNo()+' 节 ›',()=>seating.advance(carNo()%train.cars.length))
    strip.lastChild.id='carNo';strip.lastChild.title='跳至下一节客厢'
   }else if(seatMode===2)action('回到过道',seating.stand)
   else action('换窗侧',seating.windowSeat)
   action(train.coach.doorOpen?'关驾驶室门':'开驾驶室门',toggleDoor)
   strip.lastChild.title='驾驶室门 · O'
 }else if(mode===3&&landmark>=0){
   if(voyage.controls(action)){}
   else if(boatIndex>=0){
     ferryAngles.forEach((id,k)=>{
       action(['跟船','甲板','客舱','临窗'][k],()=>sailLens(id),vesselView===id)
       if(k===1&&(vesselView==='deck'||vesselView==='citydeck')){
         strip.lastChild.title='海上月台一端 · ↑ ↓ 换端'
         action('内城侧',()=>sailLens('citydeck'),vesselView==='citydeck')
         strip.lastChild.title='内城码头一端 · ↑ ↓ 换端'
       }
     })
     action('换航线 ›',()=>harbor((boatIndex+1)%4,true,vesselView))
     action('海上月台',()=>voyage.arrive(boatIndex))
   }
   else if(landmark>=10&&landmark<14){placeNames.forEach((n,i)=>action(n,()=>harbor(i,false),i===landmark-10))
     action('乘渡船',()=>harbor(landmark-10,true))
     action('外城步道',()=>voyage.go('pier',landmark-10))
     action('上车',()=>voyage.board(landmark-10))}
   else if(landmark<=3){
    ;['东站','北站','西站','南站'].forEach((n,i)=>action(n,()=>visit(i),i===landmark&&orbitCar<0))
    action('应急车',()=>voyage.go('response',landmark))
    action('救援机坪',()=>voyage.go('base',landmark))
    action(orbitCar<0?'外轨巡防':'切换巡防车',()=>patrol(orbitCar<0?Math.round(landmark*6-t*.0084*24/TAU):orbitCar+1),orbitCar>=0)
   }
   else if([4,5,14,18].includes(landmark)){
     action('树心全景',()=>visit(4),landmark===4)
     action('树冠光脉',()=>visit(5),landmark===5)
     action('树下花园',()=>visit(14),landmark===14)
     action('树根之门',()=>voyage.go('gate'))
     action('中枢高铁',()=>voyage.go('metro'))
   }else {
     action('钢铁森林',()=>visit(6),landmark===6)
     action('星环观测站',()=>visit(7),landmark===7)
     action('跨海桥',()=>visit([7,16].includes(landmark)?17:16),[16,17].includes(landmark))
     action('滨海匝道',()=>visit(landmark===8?15:8),[8,15].includes(landmark))
   }
 }else if(mode===5){
   const info=document.createElement('span')
   info.id='flightState';strip.appendChild(info)
   if(mailIndex<0){
     action('切换飞船',()=>{shipIndex=(shipIndex+1)%6;resetView();flash(.19,200)})
     action('空中邮路',()=>voyage.go('post'))
   }else{
     action('下一艘',()=>voyage.go('post',mailIndex+1))
     action('通勤航线',()=>changeMode(5,true))
   }
   action('空中救援',()=>voyage.go('rescue'))
 }
 if(boatIndex>=0||['bus','coffee','lineside'].includes(voyage.trip?.kind)){
    const active=strip.querySelector('[aria-pressed=true]')
    if(active)strip.scrollLeft=Math.max(0,active.offsetLeft-.5*(strip.clientWidth-active.offsetWidth))
 }
 body.classList.toggle('roam',mode===3&&!(voyage.trip?.kind==='rider'&&(voyage.trip.seat||voyage.trip.passage))||mode===1&&!seatMode)
}
function patrol(index){
 const gate=landmark
 changeMode(3,true);landmark=gate<0?0:gate
 orbitCar=(index%24+24)%24;fieldLens=43;viewControls()
 note(['潮汐双弦','曙光羽阵','星环之眼'][orbitCar%3]+' · 外海巡防轨道',1700)
}
function sailLens(id){
 if(boatIndex<0)return
 vesselView=id
 resetView();viewControls();flash(.13,160)
}
function harbor(index,sail,view='wake'){
 const u=wharves[index]
 if(sail){
   changeMode(3,true);boatIndex=index;vesselView=view
 }else{
   overlook(at(u-49,-56,23),at(u,-5,5),clamp(.91/cam.aspect,1,1.44),true);fieldLens=50
 }
 landmark=10+index;viewControls()
}
// A down/up pair can arrive between rendered frames, especially just
// after entering a new cabin. Keep a released tap for one movement update.
// A held key still uses the ordinary, frame-rate based motion path.
const movePressed=new Set(),moveTaps=new Set()
function resetMoveTaps(){
 movePressed.clear();moveTaps.clear()
}
function releaseControls(){
 resetMoveTaps();buttons.clear();joyX=joyY=0
}
function pressControl(e){
 const code=e.code
 if(!buttons.has(code)&&!e.repeat&&
    ((mode===1&&!seatMode&&/^(?:Key[WASD]|ArrowUp|ArrowDown)$/.test(code))||
     (mode===3&&/^(?:Key[WASDEQ]|Space)$/.test(code)))){
   movePressed.add(code)
   moveTaps.delete(code)
 }
 buttons.add(code)
}
function releaseControl(e){
 const held=buttons.delete(e.code)
 if(movePressed.delete(e.code)&&held&&!document.hidden)moveTaps.add(e.code)
}
function moveViewer(dt){
 if(!(dt>0))return drive(dt)
 movePressed.clear()
 if(!moveTaps.size)return drive(dt)
 const taps=[...moveTaps]
 moveTaps.clear()
 if(book.open||seating.open||voyage.isOpen||!(mode===3||mode===1&&!seatMode))return drive(dt)
 const single=taps.filter(code=>!buttons.has(code))
 for(const code of single)buttons.add(code)
 try{drive(dt)}
 finally{for(const code of single)buttons.delete(code)}
}
function passenger(dt,narrow){
 if(seatMode===2){
   const {x,y}=train.cabin
   cam.position.copy(train.cars[0].localToWorld(new T.Vector3(x,y+.003*Math.sin(t*10),-6.27+narrow*.05)))
   cam.rotation.set(-.115+tilt,s/R+pan,.0018*Math.sin(t*4.3),'YXZ')
   cam.fov=75+7*narrow
   return
 }
 const spec=train.coach,chair=seatMode===1?seating.chair:spec
 let {x,y,z,yaw,pitch,fov}=chair
 const carriage=train.cars[chair.car]
 if(!seatMode){
   const forward=(buttons.has('KeyW')||buttons.has('ArrowUp')?1:0)-(buttons.has('KeyS')||buttons.has('ArrowDown')?1:0)-joyY
   const strafe=(buttons.has('KeyD')?1:0)-(buttons.has('KeyA')?1:0)+joyX
   const face=Math.cos(yaw+pan)<0?-1:1
   z=walkZ=clamp(walkZ-forward*face*dt*(buttons.has('ShiftLeft')||buttons.has('ShiftRight')?4.6:1.92),spec.minZ,spec.maxZ)
   const id=$('carNo'),label='第 '+carNo()+' 节 ›'
   if(id&&id.textContent!==label)id.textContent=label
   x=walkX=clamp(walkX+strafe*face*dt,spec.maxX*-1,spec.maxX)
 }
 if(!seatMode){
   const u=s-train.pitch-z
   cam.position.copy(at(u,x,3.2+y+.004*Math.sin(t*7.5)))
   cam.rotation.set(pitch+tilt,u/R+yaw+pan,.002*Math.sin(t*3.6),'YXZ')
   cam.fov=fov+15*narrow
   return
 }
 cam.position.copy(carriage.localToWorld(new T.Vector3(x,y+.004*Math.sin(t*7.5),z)))
 cam.rotation.set(pitch+tilt,carriage.rotation.y+yaw+pan,.002*Math.sin(t*3.6),'YXZ')
 cam.fov=fov+15*narrow
}
function chase(narrow){
 const flight=mailIndex<0?air.follow(t,shipIndex):post.follow(t,mailIndex,narrow)
 const {position,target,fov,state,id}=flight
 cam.position.copy(position);cam.lookAt(target)
 cam.rotateY(pan);cam.rotateX(tilt)
 cam.fov=mailIndex>=0?fov:Math.max(fov,2*Math.atan(.5/cam.aspect)*180/Math.PI)
 let label=id+'　·　'+state
 if($('flightState').textContent!==label)$('flightState').textContent=label
}
function followRail(narrow,pan,tilt){
 const u=s+17.95-6.57*narrow,duck=overpassWeight(u,43)
 const height=mix(11.25+1.48*narrow,7.6+.93*narrow,duck)
 const eye=at(u,mix(14.76+4.12*narrow,13.22+1.12*narrow,duck),height)
 const target=at(s-6.4+7*narrow,0,5.21)
 const rel=eye.clone().sub(target),orbit=new T.Spherical().setFromVector3(rel)
 const orig=orbit.phi
 orbit.theta+=pan
 orbit.phi=clamp(orbit.phi+tilt,.15,Math.PI/2+.072)
 cam.position.setFromSpherical(orbit).add(target)
 cam.rotation.set(mix(.016-.034*narrow,.085-.036*narrow,duck)+orbit.phi-orig+.002*Math.sin(t*.52),s/R+2.01-(.345-.082*duck)*narrow+pan,0,'YXZ')
 cam.fov=65.6+22.85*narrow
}

function limitFree(){
 if(seaSubject==='dive'){lagoon.limit(flyPos);return}
 if(voyage.underground){voyage.clipSurface();return}
 flyPos.x=clamp(flyPos.x,-3350,1610);flyPos.z=clamp(flyPos.z,-2480,2480);flyPos.y=clamp(flyPos.y,1.45,1840);voyage.clipSurface()
}
function drive(dt){
 let narrow=clamp((1.38-cam.aspect)/.89,0,1)
 let gain=1-Math.exp(-dt*16)
 pan=mix(pan,dragYaw,gain);tilt=mix(tilt,dragPitch,gain);dolly=mix(dolly,zoom,gain)
 cam.near=mode===1?.031:.16;cam.far=10500
 if(mode===0)followRail(narrow,pan,tilt)
 else if(mode===1)passenger(dt,narrow)
 else if(mode===2)setFilm()
 else if(mode===4)mapCamera(narrow)
 else if(mode===5)chase(narrow)
 else{
  voyage.motion(dt,narrow)
   if(orbitCar>=0){
   if(joyX||joyY||['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','Space'].some(key=>buttons.has(key))){orbitCar=-1;viewControls()}
   else{
    const {eye,aim}=islands.patrol(t,orbitCar,narrow)
    flyPos.copy(eye);cam.position.copy(eye);cam.lookAt(aim)
    const e=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
    freeYaw=e.y;freePitch=e.x
   }
  }
  if(boatIndex!==-1){
   if(joyX||joyY||['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','Space'].some(key=>buttons.has(key))){
     boatIndex=-1;viewControls()
   }else{
     const shot=ferries.onboard(t,boatIndex,vesselView==='wake'?'deck':vesselView,narrow)
     vesselState=shot.state;vesselEngine=shot.drive
     if(vesselView!=='wake'){
       flyPos.copy(shot.eye)
       cam.position.copy(flyPos);cam.lookAt(shot.aim);fieldLens=shot.fov-19*narrow
     }else{
       const dest=ferries.pose(t,boatIndex)
       const boom=new T.Vector3(9.7*Math.cos(t*.065+boatIndex),8.3,24).multiplyScalar(1+.6*narrow).applyAxisAngle(new T.Vector3(0,1,0),wharves[boatIndex]/R)
       flyPos.copy(dest).add(boom)
       cam.position.copy(flyPos);cam.lookAt(dest);fieldLens=55
     }
     const e=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
     freeYaw=e.y;freePitch=e.x
   }
  }
  if(streetIndex>=0){
    if(joyX||joyY||['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','Space'].some(code=>buttons.has(code))){
       streetIndex=-1;viewControls()
    }else{
      const q=lightStreet.pose(streetIndex,t,narrow)
      flyPos.copy(q.eye);cam.position.copy(q.eye);cam.lookAt(q.aim)
      const rotation=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
      freePitch=rotation.x;freeYaw=rotation.y;fieldLens=q.fov-19*narrow
    }
  }
  if(seaSubject){
    const moving=joyX||joyY||['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','Space'].some(key=>buttons.has(key))
    if(moving&&seaSubject==='dive'){
      if(!swimming){
        if(lagoon.pool!==-1){lagoon.examine(t,-1);fieldLens=52;seaPhase=''}
        swimming=true;viewControls()
      }
    }else if(moving){
      seaSubject='';diveShot=null;seaCut='';resetNature()
    }else if(!swimming){
      const visitingWhale=seaSubject==='head',sub=seaSubject==='dive'
      const shot=visitingWhale?whale.head(t,cam.aspect):sub?lagoon.pose(t,narrow):wildlife.track(diveShot,t,cam.aspect)
      const seen=shot.eye.clone().sub(shot.aim)
      if(!sub)seen.multiplyScalar(1+(visitingWhale?.174:.32)*narrow)
      flyPos.copy(shot.aim).add(seen)
      cam.position.copy(flyPos);cam.lookAt(shot.aim)
      const e=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
      freeYaw=e.y;freePitch=e.x
      fieldLens=shot.fov-(visitingWhale?19*narrow:0)
      if(shot.cut&&seaCut&&shot.cut!==seaCut&&!paused)flash(.18,420)
      seaCut=shot.cut||''
      seaPhase=shot.phase||''
    }
  }
  if(fieldView==='pod'||fieldView==='fluke'||fieldView==='reef'){
    if(joyX||joyY||['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','Space'].some(key=>buttons.has(key)))resetNature()
    else if(fieldView==='pod'&&t>fieldStart+9.4){
      fieldStart=t
      const {eye,aim,fov}=dolphins.observe(t)
      flyPos.copy(eye).sub(aim).multiplyScalar(clamp(.97/cam.aspect,1,1.55)).add(aim)
      cam.position.copy(flyPos);cam.lookAt(aim)
      const e=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
      freeYaw=e.y;freePitch=e.x;fieldLens=fov;resetView()
      if(!paused)flash(.16,320)
    }
  }
  if(birdLens){
   if(joyX||joyY||['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','Space'].some(key=>buttons.has(key))){birdLens=false;resetNature()}
   else{
    const {position,forward}=gulls.focus(t)
    const side=new T.Vector3(-forward.z,0,forward.x).normalize()
    const factor=1+.46*narrow
    flyPos.copy(position).addScaledVector(side,-5.95*factor).addScaledVector(forward,3.25*factor)
    flyPos.y+=1.2+.44*Math.cos(t*.6)
    cam.position.copy(flyPos);cam.lookAt(position)
    const e=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
    freeYaw=e.y;freePitch=e.x
   }
  }
  cam.rotation.set(clamp(freePitch+(voyage.orbiting?0:tilt),-1.54,1.54),freeYaw+(voyage.orbiting?0:pan),0,'YXZ')
  cam.getWorldDirection(toward);right.crossVectors(toward,cam.up).normalize()
  const boost=voyage.distanceBoost()
   let v=(buttons.has('ShiftLeft')||buttons.has('ShiftRight')?(boost?.[1]??149):(boost?.[0]??(landmark===5?7:31)))*dt
  if(seaSubject==='dive')v=dt*(buttons.has('ShiftLeft')?3:1.53)
  const key=(a,b)=>Number(buttons.has('Key'+a))-Number(buttons.has('Key'+b))
  flyPos.addScaledVector(toward,v*(key('W','S')-joyY)).addScaledVector(right,v*(key('D','A')+joyX))
  flyPos.y+=v*(Number(buttons.has('Space')||buttons.has('KeyE'))-Number(buttons.has('KeyQ')));limitFree();cam.position.copy(flyPos)
  if(seaSubject==='dive'){cam.near=.036;cam.far=96}
  else if(voyage.underground){cam.near=.035;cam.far=180}
   else if(voyage.trip?.kind==='coffee')cam.near=.043
   else if(boatIndex>=0&&vesselView!=='wake')cam.near=.035
   else if(voyage.inMotion)cam.near=voyage.trip?.kind==='rider'?.035:.052
   cam.fov=fieldLens+(voyage.customLens||seaSubject==='dive'&&lagoon.pool>=0?0:19*narrow)
 }
 // A captured mouse looks around independently of the carriage or orbit.
 // Keep that orientation on release so the frame does not jump.
 if(mode===0||mode===2||mode===5){
  cam.rotation.reorder('YXZ')
  basePitch=cam.rotation.x
  headPitch=clamp(headPitch,-1.54-basePitch,1.54-basePitch)
  lookPitch=mix(lookPitch,headPitch,gain)
  lookYaw=mix(lookYaw,headYaw,gain)
  cam.rotation.set(clamp(basePitch+lookPitch,-1.54,1.54),cam.rotation.y+lookYaw,cam.rotation.z,'YXZ')
 }
 if(mode!==4)cam.fov=clamp(cam.fov*dolly,seaSubject==='dive'&&lagoon.pool>=0?9.5:22,104)
 if(cam.position.y>120&&!voyage.customLens)cam.near=Math.max(cam.near,Math.min(2,cam.position.y*.0019))
 cam.updateProjectionMatrix();cam.updateMatrixWorld();if(mode===4)locate()
}
let chapter=0
const routeLine=$('nowLine'),tagged=(el,text)=>{if(el.textContent!==text)el.textContent=text}
function itinerary(){
 const r=voyage.trip
 audio.vehicle()
 audio.chords(streetIndex>=0?.78:r?.kind==='open'?.89:r?.kind==='sentinel'||r?.kind==='sentinelClose'?.64:mode===5?.41:mode===2?.44:.16*sky.night(hour))
 let series='NO. 4604',line='海上环线',place=callAt?placeNames[callAt.index]+'站':stops[station].name
 chapter=Math.max(0,station)
 if(voyage.underground){
   series='B1';line='树心中枢';place='地下记忆馆';chapter=0
 }else if(voyage.commuter){
   const z=city.ring(t,r.index)
   series='M 0'+(r.index+1);line='青穹环线';place=z.name+'站';chapter=0
 }else if(r?.kind==='open'){
   series='0'+(r.index+1);line='外海守卫';place=guardians.sites[r.index].name.split(' · ')[0];chapter=1
 }else if(boatIndex>=0){
   audio.vehicle(inFerry()?'ferryRoom':'ferry',vesselEngine)
   series='F0'+(boatIndex+1);line=placeNames[boatIndex]+'渡船';place=vesselState;chapter=boatIndex
 }else if(r?.kind==='bus'||r?.kind==='bridge'){
   if(r.kind==='bus'&&r.locked)audio.vehicle(r.lens==='road'?'road':'bus',r.drive)
   series='B0'+(r.index+1);line='跨海巴士';place=bridges.links[r.index].name;chapter=1
 }else if(r?.kind==='response'){
   if(r.locked)audio.vehicle(r.lens==='cab'?'cab':'road',r.drive)
   series='海岬 08';line='应急专线';place='东北西南'[r.index]+'响应站';chapter=1
 }else if(r?.kind==='rescue'){
   const v=rescue.status(r.index,t)
   if(r.locked&&r.lens==='follow')audio.vehicle('rescue',v.rotorSpeed)
   series=v.id;line='空中救援'
   place=['hospital','roof','transfer'].includes(r.lens)||(r.lens==='follow'&&(v.ward||v.airborne&&v.destination===v.hospital))?v.hospital:v.station;chapter=1
 }else if(mode===5&&mailIndex>=0){
   const v=post.follow(t,mailIndex)
   audio.vehicle('mail',v.park?0:.34+.66*(v.drive||0))
   series=v.id;line='空中邮路';place=v.destination;chapter=2
 }else if(mode===5){
   const v=air.follow(t,shipIndex)
   audio.vehicle('glide',.59+.03*Math.cos(t*.7))
   series=v.id;line='通勤航线';place=v.destination;chapter=2
 }else if(r&&['sentinel','sentinelClose','campus','station','stationWide'].includes(r.kind)){
   series='0'+(r.index+1);line='研究学园';chapter=0
   place=r.kind.startsWith('station')?city.stations[r.index]+'站':r.label.split(' · ')[0]
 }else if(r?.kind==='coffee'){
   series='WAKE '+String(r.index+1).padStart(2,'0');line='航迹咖啡';place=r.label.split(' · ')[1];chapter=0
 }else if(r?.kind==='lineside'){
   line='环线摄影';place=r.label
 }else if(r?.district){
   series='0'+(r.index+1);line='生活街区';place=r.label;chapter=r.kind==='hospital'?1:0
 }else if(r&&['causeway','path','fleet','roadBase','roadTop'].includes(r.kind)){
   series='0'+(r.index+1);line='外海区';place=r.kind==='fleet'?'海堤巡逻':'东北西南'[r.index]+'响应站';chapter=1
 }else if(mode===3&&landmark>=0&&landmark<9){
   series='0'+(landmark+1);place=sites[landmark][0]
   chapter=landmark<4?1:landmark<=5?0:landmark<=7?landmark-4:2
   line=stops[chapter].tag
 }else if(r&&['pier','walk','platform','dockBase','dockTop'].includes(r.kind)){
   series='NO. 4604';line='海上环线';place=placeNames[r.index]+'站';chapter=r.index
 }
 if(streetIndex>=0){
   series='N 03';line='城市光展';place=lightStreet.names[streetIndex];chapter=0
 }
 if(fieldView){
   const idx=lenses.findIndex(l=>l[0]===fieldView)
   series=idx<0?'REEF':'0'+(idx+1)+' / 07';line=swimming?'自由潜游':'海洋观察'
   place=idx<0?(fieldView==='fluke'?'鲸的呼吸':'花礁蝶群'):lenses[idx][2]+((fieldView==='head'||fieldView==='dive')&&seaPhase?' · '+seaPhase:'')
 }
 tagged(routeLine.firstElementChild,series);tagged(routeLine.lastElementChild,line)
 tagged($('place'),place)
}
function draw(dt,fullCoast=false){
 scene.userData.liveBudget=fullCoast?1:qualityMode===1?.55:quality
 scene.userData.temporalFrame=dt>0&&!paused&&!fullCoast
 scene.userData.travelPosition=s
 weather.tick(t)
 audio.water(weather.rain.value,underSea())
 lagoon.update(t,false)
 k=Math.max(sky.night(hour),sky.warmth(hour));updateClock()
 train.cars.forEach((c,i)=>{
  let z=s-i*train.pitch
  c.position.copy(at(z,0,3.2));c.rotation.set(0,z/R,.002*Math.sin(t*3.4-i*.58),'YXZ')
 })
 train.setInside(voyage.inCar?'coach':mode===1?(seatMode===2?'cab':'coach'):mode===2&&filmShot()===10?'coach':false);moveViewer(dt)
 voyage.nearby();seating.tick()
 train.boarding(voyage.doorAmount())
 if(voyage.underground){
   itinerary()
   voyage.update(t,cam);audio.update(t,1,6,paused||document.hidden,k,0)
   optics.render(voyage.scene,t,quality,true);return
 }
 scene.fog.density=(.000658+.001008*weather.rain.value)/(1+Math.max(0,cam.position.y-56)*.0038)
 const local=(s-stops[0].s+L)%L
 let current=stops.findLastIndex(q=>local>=q.s-stops[0].s)
 if(current!==station)station=current
 itinerary()
 piers(t,k,cam);ferries(t,k,cam);islands.update(t,cam);air.update(t,k,cam);rescue.update(t,k,cam);post.update(t,k,cam);boats(t,cam);gulls(t,cam);sky(t,k,s,hour,cam);track(cam);train.update(t,k,sky.night(hour),cam);city.update(t,k,sky.night(hour),cam,hour)
 relay(t,k,cam);network(t,k,cam,hour);studio.update(t,cam);bridges.update(t,cam);guardians.update(t,cam)
 bayline(t,cam)
 lightStreet.update(t,cam);garden(t,cam);wildlife.update(t,cam,scene.userData.skyCycle.night);dolphins(t,cam);whale(t,cam)
 finishes(s,train.cars[0].rotation.z)
 const trip=voyage.trip
 const cabInside=trip?.kind==='response'&&trip.locked&&trip.lens==='cab'
 const joining=trip?.passage
 const inMetro=trip?.kind==='rider'&&(!joining||joining.leaving&&joining.clock<.52*joining.duration||!joining.leaving&&joining.clock>.36*joining.duration)
 const sheltered=mode===1||voyage.inCar||inMetro||cabInside||voyage.inBus||inFerry()||mode===2&&filmShot()===10
 weather.show(cam,sheltered)
 if(underSea())lagoon.update(t,true)
 if(voyage.commuter){
   const state=city.ring(t,voyage.trip.index)
   if(!paused&&lastTramPhase>state.phase&&state.phase<1.2)audio.arrival(true)
   lastTramPhase=state.phase;audio.update(t,rate,7,paused||document.hidden,k,state.speed/18)
 }else{lastTramPhase=0;audio.update(t,rate,mode,paused||document.hidden,k,rolling)}
 lifts.update(cam.position)
 // Scene transforms are shared between the water reflection and the eye.
 scene.updateMatrixWorld()
 chassis(cam)
 motors(t,cam)
 scene.matrixWorldAutoUpdate=false
 try{
   if(underSea()){
      lagoon.render(cam,()=>optics.render(scene,t,quality));return
   }
   horizon(cam,fullCoast)
   weather.awnings.render(renderer,cam,weather.rain.value)
   lightStreet.reflect(renderer,cam,ocean)
   ocean.update(t,k,s,dt>0&&frame%(qualityMode===1?4:quality<.85?3:2)!==0,hour)
   silver.update(cam,scene.userData.liveBudget)
   optics.render(scene,t,quality,sheltered)
 }finally{scene.matrixWorldAutoUpdate=true}
}
const glyph={
 lock:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4M5 12h14"/>',
 moon:'<path d="M21 14a9.5 9.5 0 1 1-11-11A8.7 8.7 0 0 0 21 14Z"/><path d="M18 3v5m-2.5-2.5h5"/>',
 light:'<circle cx="12" cy="12" r="4.3"/><path d="M12 1.6v2.6m0 15.6v2.6M1.6 12h2.6m15.6 0h2.6M4.6 4.6l1.8 1.8m11.2 11.2 1.8 1.8m0-14.8-1.8 1.8M6.4 17.6l-1.8 1.8"/>',
 evening:'<path d="M2 16h20M5 20h14M6 16a6 6 0 0 1 12 0M12 3v3M3.5 7l2 2m15-2-2 2"/>',
 sound:'<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM16 10l5 5m-5 0 5-5"/>',
 music:'<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 shot:'<path d="M4 6.7h3l1.8-3h6.4l1.8 3h3a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.7a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/>',
 screen:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 reduce:'<path d="M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"/>',
 hide:'<path d="m3 3 18 18M9.5 5.3Q17 3.8 22 12l-3.1 3.6M6 6.6Q3 9 2 12q5 8.7 13.6 6.2M10 10a3 3 0 0 0 4 4"/>',
 restore:'<path d="M2 12q10-14.5 20 0-10 14.5-20 0Z"/><circle cx="12" cy="12" r="3.5"/>',
 map:'<path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2ZM8 3v15m8-12v15"/>',
 play:'<g stroke="none" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1.1"/><rect x="14" y="4" width="4" height="16" rx="1.1"/></g>',
 start:'<path fill="currentColor" stroke="none" d="M6 4q0-2 2-1l13 8q1 1 0 2L8 21q-2 1-2-1Z"/>',
 train:'<rect x="4.5" y="2.5" width="15" height="16" rx="4"/><path d="M5 6h14M5 12h14m-7-6v6m-4 3.3h1m6 0h1M8 19l-3 3m11-3 3 3"/>',
 cab:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M3 8h18M3 16l4-3 4 3 5-5 5 4"/><circle cx="9" cy="5.5" r=".45"/>',
 film:'<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-3v10l-6-3"/>',
 overview:'<path d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
 ship:'<path d="M12 2c1.1 0 1.6 2.8 1.6 4.8l.2 2.4 7.6 5v2.1L13.8 14l-.4 4.4 2.6 2.3V22l-4-1-4 1v-1.3l2.6-2.3-.4-4.4-7.6 2.3v-2.1l7.6-5 .2-2.5C10.4 4.8 11 2 12 2Z"/>',
 free:'<circle cx="12" cy="12" r="9.5"/><path d="m16.5 7.5-2.7 6.3-6.3 2.7 2.7-6.3Z"/>',
 close:'<path d="m5 5 14 14M19 5 5 19"/>',
 arrow:'<path d="M3 12h17m-6-6 6 6-6 6"/>'
}
const svg=g=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+glyph[g]+'</svg>'
function icon(id,g=id,txt){
 let el=$(id);el.innerHTML=svg(g)
 if(txt)el.dataset.tip=txt
 if(el.dataset.tip)el.setAttribute('aria-label',el.dataset.tip)
}
for(let id of ['lock','light','sound','shot','screen','hide','restore','map','play','close'])icon(id)
$('rate').setAttribute('aria-label','调整世界速度 · 1 倍')
$('rate').title='调整城市、列车与航班的时间速度'
const tabs=Array.from(document.querySelectorAll('.mode'))
tabs.forEach((el,i)=>{
 el.insertAdjacentHTML('afterbegin',svg(['train','cab','film','free','overview','ship'][i]))
 el.onclick=()=>changeMode(i)
})
let timer,awake
function note(text,ms=2300){
 $('note').textContent=text;$('note').classList.add('show');clearTimeout(timer)
 timer=setTimeout(()=>$('note').classList.remove('show'),ms)
}
function resetView(){
 resetMoveTaps()
 headYaw=headPitch=lookYaw=lookPitch=basePitch=0
 pan=dragYaw=tilt=dragPitch=0;dolly=zoom=1;joyX=joyY=0
 $('pad').firstChild.style.transform='none'
}
function changeMode(i,quiet=false){
 streetIndex=-1;seating.clear();voyage.clear()
 audio.relocated()
 fieldView='';swimming=false;seaPhase='';birdLens=false;diveShot=null;seaCut='';seaSubject='';fieldLens=58;landmark=-1;boatIndex=-1;orbitCar=-1;mailIndex=-1
 if(quiet){clearTimeout(timer);$('note').classList.remove('show')}
 if(i===3){
  const base=at(s-100,42,30)
  flyPos.copy(base);cam.position.copy(base);cam.lookAt(at(s+28,15,8))
  const e=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
  freePitch=e.x;freeYaw=e.y
 }
 mode=i;film=0;marineCut.shot=-1;seatMode=0;walkX=0;walkZ=train.coach.z;resetView()
 tabs.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
 viewControls()
 if(!quiet){
  const touch=matchMedia('(pointer:coarse)').matches
  let msg=i===3?(touch?'左侧摇杆移动，拖动画面转向，双指缩放':'L 锁定鼠标 · WASD 移动 · 空格升 / Q 降 · Shift 加速'):['拖动环绕列车 · ← → 环线摄影',touch?'点座垫或选座按钮入座 · 左侧摇杆走动':'点座垫或按 B 选座 · Z 起身 · W / S 走动',(touch?'自动运镜 · 每 12 秒切换镜头':'自动运镜 · 每 12 秒换镜 · ← → 切换'),'','拖动旋转 · 点击地标进入实景','跟拍起飞、穿城与着陆'][i]
  note(msg,i===3?4300:1900);flash(.23,270)
 }
}
$('play').onclick=()=>{
 // Examine a paused view at the native budget. Restore the last running
 // budget on resume so the first moving frame never retrains from scratch.
 if(!paused&&qualityMode===0)lastAuto=quality
 paused=!paused
 if(qualityMode===0&&quality!==(paused?1:lastAuto)){
   quality=paused?1:lastAuto;resize()
 }
 perf=frames=last=0
 icon('play',paused?'start':'play',paused?'继续 · P':'暂停 · P')
}
$('rate').onclick=()=>{
 rate=rate===4?.5:rate*2
 $('rate').textContent=rate.toFixed(1)+'×'
 $('rate').setAttribute('aria-label','调整世界速度 · '+rate+' 倍')
 note('世界速度　'+rate.toFixed(1)+'×',1150)
}
$('sound').onclick=()=>{
 const on=audio.toggle();icon('sound',on?'music':'sound',on?'关闭声音 · M':'开启声音 · M')
 $('sound').classList.toggle('selected',on);note(on?(paused?'继续行驶后播放声音':'海浪、鲸歌、轮轨与钢琴'):'声音已关闭',1500)
}
const presets=[7,12,17+2/3,22],phaseNames=['早晨','中午','黄昏','夜晚']
const phase=()=>hour<5||hour>=19?3:hour<10?0:hour<16?1:2
let lastPhase=-1
function updateClock(){
 const m=Math.floor(hour*60+.00001),time=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
 if($('clock').textContent!==time)$('clock').textContent=time
 const p=phase()
 if(lastPhase===p)return
 lastPhase=p
 icon('light',p===3?'moon':p===2?'evening':'light','天象与画质 · T')
 $('celestial').innerHTML=svg(p===3?'moon':'light')+(p===3?'寻找月亮':'寻找太阳')
 Array.from($('times').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(p===i)))
}
function clockMenu(open){
 $('hours').hidden=!open;$('light').setAttribute('aria-expanded',String(open))
}
function preset(i){
 hour=presets[i];updateClock();flash(.17,260)
 if($('hours').hidden)note(phaseNames[i]+' · '+$('clock').textContent,1300)
}
Array.from($('times').children).forEach((b,i)=>b.onclick=()=>preset(i))
const fronts=Array.from($('weather').children)
function chooseWeather(i){
 weather.set(i,paused)
 fronts.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
 note(['晴空 · 风浪渐缓','海风 · 浪花翻涌','阵雨 · 雨落海湾'][i],1600)
}
fronts.forEach((b,i)=>{b.setAttribute('aria-pressed',String(weather.index===i));b.onclick=()=>chooseWeather(i)})
const displays=Array.from($('qualityMenu').querySelectorAll('button'))
function chooseDetail(i){
  if(qualityMode===0&&!paused)lastAuto=quality
  qualityMode=i
  quality=i===1?.706:i===2||paused?1:lastAuto
  perf=frames=0;resize()
  displays.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
  note(['画质自动调节','流畅 · 拍照时仍保留完整细节','精细 · 保留更多纹理与光影细节'][i],1700)
}
displays.forEach((el,i)=>el.onclick=()=>chooseDetail(i))
$('cycle').onclick=()=>{cycleTime=!cycleTime;$('cycle').setAttribute('aria-pressed',String(cycleTime))}
$('light').onclick=()=>clockMenu($('hours').hidden)
$('celestial').onclick=()=>{
 clockMenu(false)
 const dir=sky.direction(hour),eye=center.clone().addScaledVector(new T.Vector3(dir.x,0,dir.z).normalize(),1540)
 eye.y=22
 const look=dir.clone(),alt=Math.asin(dir.y)
 const pitch=Math.max(-.025,alt-Math.min(.298,.095+alt*.46))
 look.y=Math.tan(pitch)*Math.hypot(dir.x,dir.z)
 overlook(eye,eye.clone().addScaledVector(look,100),1,true);fieldLens=59
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#hours,#light,#views'))clockMenu(false)})
$('views').addEventListener('click',()=>clockMenu(false))
function clean(val){
 clockMenu(false)
 body.classList.toggle('clean',val);body.classList.remove('awake')
 $('hud').inert=val;$('note').classList.remove('show')
 if(val){note('轻点画面或按 H 恢复界面',1500);canvas.focus()}
}
$('hide').onclick=()=>clean(true);$('restore').onclick=()=>clean(false)
function pointer(){
 if(!body.classList.contains('clean'))return
 body.classList.add('awake');clearTimeout(awake)
 awake=setTimeout(()=>body.classList.remove('awake'),1800)
}
canvas.addEventListener('pointermove',pointer)
if(!document.fullscreenEnabled)$('screen').hidden=true
$('screen').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{note('当前浏览器不支持全屏')}
}
document.onfullscreenchange=()=>icon('screen',document.fullscreenElement?'reduce':'screen',document.fullscreenElement?'退出全屏 · F':'全屏 · F')
// Size the sensor independently of the live display. The frame, chosen focus
// and simulation clock stay fixed while the lens integrates subpixel samples.
function printFormat(w,h){
 const limit=Math.min(renderer.capabilities.maxTextureSize,3840)
 const maxPixels=3840*2160
 const scale=Math.min(limit/Math.max(w,h),Math.sqrt(maxPixels/(w*h)))
 return [Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale))]
}
let printing=false
$('shot').onclick=(event,focusAt=null)=>{
 if(printing){note('上一张照片仍在保存');return}
 const detail=!!event?.shiftKey,large=!!event?.altKey
 const normal=quality,ratio=renderer.getPixelRatio(),box=renderer.getSize(new T.Vector2())
 const restore=large||normal<.998
 try{
  if(large){
   quality=.95 // sampled in linear light instead of allocating a 4x MSAA target
   const [w,h]=printFormat(box.x,box.y)
   renderer.setDrawingBufferSize(w,h,1)
   const gl=renderer.getContext()
   if(gl.drawingBufferWidth!==w||gl.drawingBufferHeight!==h)throw Error('Canvas limit')
  }else if(restore){quality=1;resize()}
  optics.photo.capture(()=>draw(0,true),detail?18:large?12:4,detail,focusAt)
  const filename='海上都市·蔚蓝之心4604·'+$('place').textContent+'-'+(large?canvas.width+'×'+canvas.height+'-':'')+(detail?'精细摄影-':'')+Date.now()+'.png'
  const save=url=>{
   if(!url||url==='data:,')throw Error('Empty image')
   const a=document.createElement('a')
   a.href=url;a.download=filename
   document.body.appendChild(a);a.click();a.remove()
  }
  if(large){
   printing=true
   canvas.toBlob(blob=>{
    printing=false
    if(!blob||!blob.size){note('大图保存失败，可按 K 保存普通照片');return}
    const url=URL.createObjectURL(blob)
    try{save(url)}finally{setTimeout(()=>URL.revokeObjectURL(url),30000)}
   },'image/png')
  }else save(canvas.toDataURL('image/png'))
  flash(.68,340)
 }catch{printing=false;note(large?'大图保存失败，可按 K 保存普通照片':'无法保存画面')}
 finally{
  if(large)optics.photo.releasePrint()
  if(restore){
   quality=normal;renderer.setDrawingBufferSize(box.x,box.y,ratio)
   draw(0)
  }
  last=0
 }
}
const book=$('book'),nav=book.querySelector('nav')
let choice=0
function page(i){
 choice=i
 for(let j=0;j<4;j++)nav.children[j].setAttribute('aria-pressed',i===j)
 const q=stops[i]
 $('by').textContent=q.by;book.querySelector('h3').textContent=q.name;book.querySelector('p').textContent=q.story
}
stops.forEach((q,i)=>{
 let b=document.createElement('button')
 b.className='stop';b.innerHTML='<i></i>'+q.tag;b.onclick=()=>page(i)
 nav.appendChild(b)
})
$('route').onclick=()=>{page(chapter);book.showModal();book.scrollTop=0}
$('close').onclick=()=>book.close()
book.onclick=e=>{if(e.target===book&&!(e.clientX>=book.offsetLeft&&e.clientX<=book.offsetLeft+book.offsetWidth&&e.clientY>=book.offsetTop&&e.clientY<=book.offsetTop+book.offsetHeight))book.close()}
$('jump').insertAdjacentHTML('beforeend',svg('arrow'))
$('inspect').insertAdjacentHTML('afterbegin',svg('free'))
$('platform').onclick=()=>{book.close();harbor(choice,false)}
$('ferry').onclick=()=>{book.close();harbor(choice,true);flash(.27,230)}
$('jump').onclick=()=>{s=stops[choice].s;callAt=null;rolling=1;changeMode(mode>=3?0:mode,true);book.close();flash(.84,480)}
// Each lens goes to an independent animal. Changing lenses never advances
// the train, hides the other animals or changes the time of day.
function resetNature(){
 fieldView='';seaPhase='';swimming=false;viewControls()
}
function poolCamera(){
 if(fieldView!=='dive')return
 swimming=false;lagoon.examine(t)
 resetView();viewControls()
 note(lagoon.pool<0?'回到浅湾':lagoon.poolNames[lagoon.pool]+'　·　X 轮换礁底近景',1700)
 if(!paused)flash(.11,184)
}
function watchNature(subject,opticsHint){
 const previous=diveShot?.index
 book.close();clockMenu(false)
 if(['head','manta','turtle','flyingfish','dive'].includes(subject)){
   changeMode(3,true);seaSubject=subject
   if(subject==='head')whale.resetHead()
   else if(subject==='dive')lagoon.enter(t,previous??wildlife.observe('turtle',t).index)
   else diveShot=wildlife.observe(subject,t)
   flash(.2,350)
 }else if(subject==='gull'){
   changeMode(3,true);birdLens=true;fieldLens=34;flash(.25,310)
 }else{
   const {eye,aim,fov}=subject==='reef'?{eye:at(164,13,4.35),aim:at(174,18,2.89),fov:39}:
     (subject==='pod'?dolphins:whale).observe(t)
   if(subject==='pod'&&opticsHint?.scale){
     eye.lerp(aim,1-opticsHint.scale)
     eye.y+=opticsHint.lift||0
   }
   overlook(eye,aim,clamp(.97/cam.aspect,1,1.55),true);fieldLens=opticsHint?.fov??fov
 }
 fieldView=subject;fieldStart=t;viewControls()
 if(subject==='dive'&&!paused)note(matchMedia('(pointer:coarse)').matches?'摇杆潜游 · 拖动转向 · 切换生物即可浮出水面':'WASD 潜游 · 空格上浮 / Q 下潜 · X 礁底近观',3000)
 else if(paused)note('时间已暂停 · 按 P 继续',1550)
}
function seeLightStreet(index=0){
 book.close();clockMenu(false);changeMode(3,true)
 streetIndex=((index%3)+3)%3;viewControls();flash(.12,270)
}
function nextNature(dir=1){
 const i=lenses.findIndex(v=>v[0]===fieldView)
 watchNature(lenses[i<0?0:(i+dir+lenses.length)%lenses.length][0])
}
$('natureToggle').onclick=()=>fieldView?changeMode(0,true):watchNature('head')
for(const id of ['gull','pod','fluke','reef'])$(id).onclick=()=>watchNature(id)
$('peak').onclick=()=>{
 book.close()
 visit(5)
}
$('inspect').onclick=()=>{
 book.close()
 visit([4,1,6,7][choice])
}
function overlook(eye,aim,fit,quiet=false){
 changeMode(3,true)
 flyPos.copy(eye).sub(aim).multiplyScalar(fit).add(aim)
 cam.position.copy(flyPos);cam.lookAt(aim)
 const e=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
 freePitch=e.x;freeYaw=e.y
 flash(.42,370)
 if(!quiet)note(matchMedia('(pointer:coarse)').matches?'拖动转向 · 左侧摇杆移动':'L 锁定鼠标 · WASD 移动 · 空格升 / Q 降')
}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||book.open)return
 if(e.altKey){
  if(e.code==='KeyK'&&!seating.open&&!voyage.isOpen){
    e.preventDefault();if(!e.repeat)$('shot').onclick(e)
  }
  return
 }
 if(seating.key(e)){e.preventDefault();return}
 if(seating.open)return
 if(voyage.key(e)){e.preventDefault();return}
 if(voyage.isOpen)return
 if(boatIndex>=0){
   const deck=vesselView==='citydeck'||vesselView==='deck'
   if(deck&&['ArrowUp','ArrowDown'].includes(e.code)){
     e.preventDefault()
     if(!e.repeat)sailLens(vesselView==='deck'?'citydeck':'deck')
     return
   }
   if(['ArrowLeft','ArrowRight'].includes(e.code)){
     e.preventDefault()
     if(!e.repeat)sailLens(ferryAngles[((deck?1:ferryAngles.indexOf(vesselView))+(e.code==='ArrowLeft'?3:1))%4])
     return
   }
 }
 if(e.code==='KeyI'||(streetIndex>=0&&['ArrowLeft','ArrowRight'].includes(e.code))){
   e.preventDefault()
   if(!e.repeat)seeLightStreet(streetIndex+(e.code==='ArrowLeft'?-1:1))
   return
 }
 if(e.code==='KeyC'){
   e.preventDefault()
   if(!e.repeat)chooseWeather((weather.index+1)%3)
   return
 }
 if(e.code==='KeyX'&&fieldView==='dive'){
   e.preventDefault()
   if(!e.repeat)poolCamera()
   return
 }
 if(e.code==='KeyN'||(fieldView&&['ArrowLeft','ArrowRight'].includes(e.code))){
   e.preventDefault()
   if(!e.repeat)nextNature(e.code==='ArrowLeft'?-1:1)
   return
 }
 if(mode===2&&['ArrowLeft','ArrowRight'].includes(e.code)){
   e.preventDefault()
   if(e.repeat)return
   const dir=e.code==='ArrowRight'?1:-1
   film=12*((Math.floor(film/12)+dir+sequence.length)%sequence.length)
   resetView();flash(.142,250)
   note('电影漫游　'+String(1+Math.floor(film/12)).padStart(2,'0')+' / '+sequence.length,1200)
   return
 }
 if(e.code==='KeyB'&&(mode===0||mode===2||voyage.trip?.kind==='metro'||voyage.trip?.kind==='lineside')){
   e.preventDefault()
   if(!e.repeat){
     if(voyage.trip?.kind==='metro')voyage.go('rider',voyage.trip.index)
     else changeMode(1,true)
     seating.toggle()
   }
   return
 }
 if(/^Digit[1-6]$/.test(e.code)){if(!e.repeat)changeMode(+e.code.slice(-1)-1);return}
 if(e.code==='Space')e.preventDefault()
 if(e.code==='KeyT'||e.code==='KeyO'||e.code==='KeyL'){
  e.preventDefault();if(e.repeat)return
  if(e.code==='KeyT')preset((phase()+1)%4)
  if(e.code==='KeyO'&&mode===1)toggleDoor()
  if(e.code==='KeyL')toggleLock()
  return
 }
 if(e.code==='KeyK'&&e.shiftKey){e.preventDefault();if(!e.repeat)$('shot').onclick(e);return}
 let target={KeyP:'play',KeyH:body.classList.contains('clean')?'restore':'hide',KeyF:'screen',KeyM:'sound',KeyK:'shot'}[e.code]
 if(target){e.preventDefault();if(!e.repeat)$(target).click();return}
 if(e.code==='Escape'){if(locked())document.exitPointerLock();clean(false)}
 pressControl(e)
})
window.addEventListener('keyup',releaseControl)
window.addEventListener('blur',releaseControls)
const points=new Map()
let moved=0,pinch=0
const distance=()=>{let [p,q]=points.values();return Math.hypot(p.x-q.x,p.y-q.y)}
function magnify(delta){
 if(mode===4)zoom=clamp(zoom*Math.exp(delta),.5,1.48)
 else if(mode===3&&!fieldView&&!birdLens&&!voyage.inMotion&&boatIndex===-1&&orbitCar===-1){
  cam.getWorldDirection(toward);flyPos.addScaledVector(toward,-delta*(voyage.distanceBoost()?.[0]??(landmark===5?9:31)));limitFree()
 }else zoom=clamp(zoom*Math.exp(delta),.53,1.37)
}
canvas.addEventListener('wheel',e=>{e.preventDefault();magnify(clamp(e.deltaY*.0012,-.38,.38))},{passive:false})
const locked=()=>document.pointerLockElement===canvas
function lockFailure(){note('浏览器未允许锁定，请点击画面后再按 L，或按住拖动',3200)}
function toggleLock(){
 if(locked()){document.exitPointerLock();return}
 if(!canvas.requestPointerLock)return lockFailure()
 clockMenu(false);canvas.focus()
 try{const job=canvas.requestPointerLock();if(job&&job.catch)job.catch(lockFailure)}catch{lockFailure()}
}
$('lock').onclick=toggleLock
document.addEventListener('pointerlockchange',()=>{
 points.clear();releaseControls()
 const on=locked()
 $('lock').setAttribute('aria-pressed',String(on))
 icon('lock','lock',on?'释放鼠标 · L':'锁定鼠标 · L')
 note(on?'鼠标已锁定 · L 或 Esc 释放':'鼠标已释放',1750)
})
document.addEventListener('pointerlockerror',lockFailure)
document.addEventListener('mousemove',e=>{if(locked())turn(e.movementX,e.movementY,true)})
canvas.onpointerdown=e=>{
 if(locked())return
 canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(points.size===1)moved=0
 else{moved=100;pinch=distance()}
}
canvas.addEventListener('pointermove',e=>{
 const p=points.get(e.pointerId)
 if(!p)return
 const x=e.clientX-p.x,y=e.clientY-p.y
 moved+=Math.hypot(x,y);p.x=e.clientX;p.y=e.clientY
 if(points.size>1){
  const d=distance()
  if(pinch>1&&d>1)magnify(Math.log(pinch/d))
  pinch=d;return
 }
 turn(x,y,false)
})
function turn(x,y,relative){
 const factor=(relative?.0022:clamp(2/innerHeight,.0018,.005))*Math.min(1,dolly)
 if(relative&&(mode===0||mode===2||mode===5)){
   headYaw-=x*factor
   headPitch=clamp(headPitch-y*factor,-1.54-basePitch,1.54-basePitch)
   return
 }
 dragYaw-=x*factor
 dragPitch-=y*factor
 if(mode===0)dragPitch=clamp(dragPitch,-1.23,.132)
 if(mode===1)dragPitch=clamp(dragPitch,-1.41,1.56)
 if(mode===4)dragPitch=clamp(dragPitch,-.47,.45)
 if(mode===5)dragPitch=clamp(dragPitch,-1.14,1.14)
 if(mode===2){dragYaw=clamp(dragYaw,-1,1);dragPitch=clamp(dragPitch,-.6,.6)}
 if(mode===3){
   if(voyage.orbiting)dragPitch=clamp(dragPitch,-1.47,.99)
   else dragPitch=clamp(dragPitch,-1.52-freePitch,1.52-freePitch)
 }
}
canvas.onpointerup=e=>{
 if(locked()){seating.choose(e);return}
 points.delete(e.pointerId)
 if(moved<5&&e.shiftKey&&e.button===0&&points.size===0){
   const bounds=canvas.getBoundingClientRect()
   const point=[(e.clientX-bounds.left)/bounds.width,1-(e.clientY-bounds.top)/bounds.height]
   $('shot').onclick(e,point)
   return
 }
 if(moved<5&&seating.choose(e))return
 if(moved<5&&body.classList.contains('clean'))clean(false)
}
canvas.onlostpointercapture=canvas.onpointercancel=e=>points.delete(e.pointerId)
canvas.ondblclick=e=>{
 if(e.shiftKey)return
 if(seating.justSat)return
 if(mode===1||voyage.trip){resetView();return}
 changeMode(mode,true)
}
let pad=$('pad')
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)}
pad.onpointermove=e=>{
 if(!pad.hasPointerCapture(e.pointerId))return
 const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,max=Math.max(16,r.width/2-18),q=Math.max(max,Math.hypot(x,y))
 joyX=x/q;joyY=y/q;pad.firstChild.style.transform='translate('+joyX*(max-2)+'px,'+joyY*(max-2)+'px)'
}
pad.onlostpointercapture=()=>{joyX=joyY=0;pad.firstChild.style.transform='none'}
const seating=makeSeating()
const voyage=createVoyage()
let lastTramPhase=0
let last=0,perf=0,frames=0,rolling=1,callAt=null
// Use the same simulation clock for the operating timetable, braking curve,
// station bells and departures. Pause and playback speed include the dwell.
const railMotion=Object.freeze({travel:11.8,approach:9,rest:7,stopMark:24.15})
// Count intermediate calls across the seam of the loop. The result is real
// time left at the current playback speed, including braking and departure.
function arrivalIn(index){
 const {travel,approach,rest,stopMark}=railMotion
 const origin=callAt?callAt.goal:s
 const forward=x=>((x-origin)%L+L)%L
 let span=forward(wharves[index]+stopMark),seconds=approach*.5
 if(callAt){
   const c=callAt.clock
   if(index===callAt.index){
     if(c<rest-.9)return Math.max(0,-c)/rate
     span=L
   }
   seconds+=rest+approach*.5-c
 }
 for(const wharf of wharves){
   const d=forward(wharf+stopMark)
   if(d>0&&d<span)seconds+=rest+approach
 }
 if(!callAt&&span>0&&span<travel*approach*.5)return Math.sqrt(2*span*approach/travel)/rate
 return (span/travel+seconds)/rate
}
let seeking=false
// Skip shared time once so a timetable jump keeps the train, ships, traffic,
// service doors, and sky in step. A paused world stays paused after a jump.
function seekWorld(target){
 const wait=Math.max(0,target-t)
 if(!Number.isFinite(wait)||!wait)return
 seeking=true
 try{
   for(let n=0;n<Math.ceil(wait*10);n++)service(Math.min(.1,wait-n*.1))
   t=target
   if(cycleTime)hour=(hour+wait/20)%24
   audio.relocated()
 }finally{seeking=false}
}
function service(dt){
 const {travel,approach,rest,stopMark}=railMotion
 if(!callAt){
   for(let i=0;i<wharves.length;i++){
     const goal=wharves[i]+stopMark,dist=goal-s
     if(dist>0&&dist<=travel*(approach*.5+dt)){
       callAt={index:i,goal,clock:dist>travel*approach*.5?-approach*.5-dist/travel:-Math.sqrt(2*dist*approach/travel)}
       break
     }
   }
 }
 if(callAt){
   const stop=callAt
   let old=stop.clock,c=stop.clock+=dt
   if(!seeking&&old<0&&c>=0){
     audio.arrival()
     if(mode<2&&!body.classList.contains('clean'))note(placeNames[stop.index]+'站 · 可换乘内城渡船或步行至外城',3300)
   }
   const u=c<0?c:c>rest?c-rest:0
   rolling=clamp(Math.abs(u)/approach,0,1)
   s=stop.goal+Math.sign(u)*travel*(Math.abs(u)>approach?Math.abs(u)-approach*.5:.5*u*u/approach)
   if(c>=rest+approach)callAt=null
 }else{s+=dt*travel;rolling=1}
 if(s>=L+stops[0].s)s-=L
}

document.addEventListener('visibilitychange',()=>{
 if(document.hidden)releaseControls()
 last=0;audio.update(t,rate,mode,paused||document.hidden,k,rolling)
})
// A still photograph can keep the full-resolution compositor image. Continue
// servicing pointer hints and input, but stop issuing identical GPU frames.
// Motion controls and lift / train transfers still work while time is held.
let paintThrough=0,paintDebt=0,pauseRay=0,refining=false
const pauseSamples=9
function wakeDisplay(){
  paintThrough=performance.now()+925
  paintDebt=3;pauseRay=0
}
for(const event of ['click','dblclick','pointerdown','pointerup','pointercancel','wheel','keydown','keyup','hashchange','resize','focus','blur','input','change','fullscreenchange','pointerlockchange','visibilitychange'])
 window.addEventListener(event,wakeDisplay,{capture:true,passive:true})
window.addEventListener('pointermove',e=>{
 if(paused&&(e.buttons||locked()||points.size))wakeDisplay()
},{capture:true,passive:true})
function holdPicture(now){
 refining=false
 if(!paused||firstTime){paintThrough=now+925;paintDebt=3;pauseRay=0;return false}
 const trip=voyage.trip,door=train.coach.doorProgress
 if(joyX||joyY||buttons.size||moveTaps.size||trip?.kind==='through'||trip?.kind==='lift'||trip?.passage||voyage.transferring&&!trip?.still||
      (mode===1&&door>.0001&&door<.9999)){
   paintThrough=now+925;paintDebt=3;pauseRay=0;return false
 }
 if(paintDebt>0){paintDebt--;pauseRay=0;return false}
 const still=Math.max(Math.abs(pan-dragYaw),Math.abs(tilt-dragPitch),Math.abs(dolly-zoom))
 const gaze=(mode===0||mode===2||mode===5)?Math.max(Math.abs(headYaw-lookYaw),Math.abs(headPitch-lookPitch)):0
 if(Math.max(still,gaze)>.0000008){pauseRay=0;return false}
 // Subpixel exposure only when the observer has stopped. Panning, movement,
 // seat changes and input events invalidate it immediately. The low-power
 // setting retains its short single pass.
 if(qualityMode===1||!optics.enabled||!optics.hdr)return now>=paintThrough
 if(pauseRay>=pauseSamples)return true
 if(now<paintThrough-646)return false
 refining=true
 return false
}
function animate(now){
 let dt=last?Math.min(.084,(now-last)*.001):0
 last=now
 if(document.hidden){requestAnimationFrame(animate);return}
 if(holdPicture(now)){seating.tick();requestAnimationFrame(animate);return}
 if(!paused){
  if(!voyage.transferring)service(dt*rate)
  t+=dt*rate
  if(mode===2){let old=Math.floor(film/12);film=(film+dt*rate)%(12*sequence.length);if(Math.floor(film/12)!==old)resetView()}
 }
 if(!paused&&cycleTime)hour=(hour+dt*rate/20)%24
 // Resize before the render pass so the cleared drawing buffer is never shown.
 if(qualityMode===0&&!paused&&frame>6&&dt>0){
  perf+=dt;frames++
  if(frames>=68||frames>13&&perf/frames>.043||quality>.965&&frames>28&&perf/frames>.036){
   if(perf/frames>.036&&quality>.66){
    quality=quality>.966?(perf/frames>.056?.823:.939):Math.max(.66,quality-(perf/frames>.05?.14:.078));resize()
   }
   if(perf/frames<.021&&quality<.99){
      // Reserve 4x MSAA for GPUs with real headroom. On high-density
      // displays leave the history filter on at nearly native resolution.
      const next=Math.min(1,quality+.082)
      const q=next>.966&&perf/frames>.0178?.952:next
      if(Math.abs(quality-q)>.008){quality=q;resize()}
    }
   perf=frames=0
  }
 }
 if(refining){
   const painted=optics.photo.refine(()=>draw(0,true),pauseRay,pauseSamples)
   pauseRay=painted?pauseRay+1:pauseSamples
   paintThrough=Math.max(paintThrough,now+64)
 }else draw(dt)
 frame++
 if(firstTime){
  firstTime=false;window.ready=true
  if(albumArrival)contactNotice(albumArrival)
  document.querySelector('#boot .tide')?.advance?.()
  $('boot').style.pointerEvents='none'
  $('boot').style.opacity=0;setTimeout(()=>$('boot').remove(),650)
 }
 requestAnimationFrame(animate)
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();note('正在恢复画面…',20000)})
canvas.addEventListener('webglcontextrestored',()=>location.reload())
const boardingText=$('boot')?.querySelector('span')
if(boardingText)boardingText.textContent='蔚蓝之心　·　正在点亮环城灯火'
let albumArrival=false
window.addEventListener('load',()=>{
 albumArrival=visitPhotograph(location.hash)
 window.addEventListener('hashchange',()=>{
   const title=visitPhotograph(location.hash)
   if(title){albumArrival=title;contactNotice(title)}
 })
 draw(0)
 document.querySelector('#boot .tide')?.advance?.()
 if(boardingText)boardingText.textContent='蔚蓝之心　·　列车即将出发'
 requestAnimationFrame(animate)
},{once:true})


