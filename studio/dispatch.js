// Shared view controller for the response bases. The board, sky and roof
// transporters all read the same continuous city clock, including while paused.
function makeDispatcher({lead,go,face,status,get}){
  const hubs=['东响应站','北响应站','西响应站','南响应站']
  const panel=document.createElement('dialog')
  panel.id='dispatch';panel.setAttribute('aria-labelledby','dispatchName')
  panel.innerHTML=`
    <header><div><small>AZURE HEART　/　AIR RESCUE</small><h2 id="dispatchName">海上救援航班</h2></div>
     <button class="dispatch-close" aria-label="关闭航班表"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M5 19L19 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button></header>
    <nav aria-label="选择响应站"></nav>
    <div class="dispatch-route"><button id="baseShot"></button><b aria-hidden="true"><i></i><svg viewBox="0 0 30 18"><path d="M1 7h10L6 1h5l8 6h7c4 0 4 4 0 4h-7l-8 6H6l5-6H1l3-2z" fill="currentColor"/></svg><i></i></b><button id="roofShot"></button></div>
    <div id="dutyList"></div>
    <footer><span>点击机型跟拍，也可快进到指定时刻。</span><button id="rideRoad">乘应急车上外环 <b>→</b></button></footer>`
  document.body.appendChild(panel)
  const svg=(body,c)=>'<svg viewBox="0 0 124 60" aria-hidden="true" fill="none" stroke="#28536b" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.7" style="color:'+c+'">'+body+'</svg>'
  const med='<path d="M54 28h5v-5h5v5h5v5h-5v5h-5v-5h-5z" fill="#ec5948" stroke="none"/>'
  const sketch=[
    svg('<path d="M23 42v9h7m47-8v8h9" stroke-width="3"/><path d="M9 36q10-15 28-15h40l15 7h7l11-15h7l-4 21-24 6-13 6H23Q9 45 9 36Z" fill="#fff"/><path d="M11 37q1 7 14 8h50l13-6 25-6v-5L75 36Z" fill="currentColor" stroke="none"/><path d="M10 35q10-13 24-13l-2 11Z" fill="#1b526a"/><path d="M38 24h10v9H37z" fill="#54899d"/><path d="M44 21l14-7h25L70 23" fill="#ffc551"/><path d="M84 41l17-15h10l-8 10" fill="currentColor"/><ellipse cx="64" cy="13" rx="21" ry="6" fill="#daeff8"/><ellipse cx="64" cy="12" rx="16" ry="3.8" fill="currentColor"/><ellipse cx="64" cy="12" rx="12" ry="2.4" fill="#175571"/>'+med,'#fc5939'),
    svg('<path d="M16 24h87m-78-7v12m76-14v16"/><path d="M29 47v5m51-5v5M22 53h74"/><path d="M14 35q3-14 21-16h43q14 0 25 17l-6 7-14 3H30Q12 44 14 35Z" fill="#fff"/><path d="M18 36l78 1 8-2-6 8-17 4H31Q19 46 18 36Z" fill="currentColor" stroke="none"/><path d="M14 36q2-15 21-16l7 12Z" fill="#205974"/><path d="M10 17h28m51 0h28"/><ellipse cx="24" cy="15" rx="22" ry="4" fill="#9cecea"/><ellipse cx="100" cy="15" rx="22" ry="4" fill="#9cecea"/>'+med,'#0eaaac'),
    svg('<path d="M42 46l-4 6m36-6 4 6M22 53h71M61 13v6m-39-8h80"/><path d="M11 33q3-16 21-16h37l11 7h19l10-11h7l-2 18-36 7-9 7H26Q8 44 11 33Z" fill="#fff"/><path d="M12 35q-1 9 14 10h43l10-7 35-7 1-4-44 7Z" fill="currentColor" stroke="none"/><path d="M11 33q4-14 21-14l-2 13Z" fill="#1b526a"/><path d="M36 20h11v11H34z" fill="#589db0"/><circle cx="110" cy="22" r="6"/>'+med,'#ffae18')
  ]
  let gate=0,stamp=-1,rows=[],active=-1
  const name=['双涵道倾转机','四涵道水上运输机','双旋翼医疗机']
  const infoTime=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(Math.floor(n%60)).padStart(2,'0')
  const narrow=()=>clamp((1.38-cam.aspect)/.89,0,1)
  const shots=['follow','base','pad','deck','hospital','roof','transfer']
  const cameraName=['跟拍','站区','机坪','坪面','医院','楼顶','交接']
  const isAir=kind=>kind==='rescue'
  function padOf(j){
    const targets=[0,1,2].map(u=>3*j+u)
    return targets.find(i=>rescue.status(i,t).active)??targets.sort((a,b)=>rescue.next(t,a).t-rescue.next(t,b).t)[0]
  }
  function pick(){
    const event=rescue.next(t)
    if(event.t-t<10)return event.i
    const sorted=rescue.routes.map(r=>rescue.status(r.i,t)).filter(q=>q.airborne&&!q.home).sort((a,b)=>a.arrival-b.arrival)
    return sorted[0]?.i??event.i
  }
  function updateBoard(force=false){
    if(!panel.open&&!force)return
    if(!force&&stamp===Math.floor(t*4))return
    stamp=Math.floor(t*4)
    rows.forEach(({index,row},i)=>{
      const q=rescue.status(index,t)
      const tag=q.home?'待命':q.ward?'交接':'执飞'
      row.classList.toggle('onCall',q.active)
      const el=row.querySelector('.phase')
      el.innerHTML='<b>'+q.phase+'</b><time>'+infoTime(Math.max(0,Math.ceil(q.arrival)))+'</time>'
      el.title=q.home?'距下次出动':q.ward?'距离开医院':'距抵达'+q.destination
      row.dataset.state=tag
    })
  }
  function show(j){
    gate=j
    Array.from(panel.querySelectorAll('nav button')).forEach((el,k)=>el.setAttribute('aria-pressed',String(j===k)))
    $('baseShot').textContent=hubs[j]+'机坪';$('roofShot').textContent=rescue.hospitals[j].name
    $('baseShot').onclick=()=>showAir(padOf(j),'base')
    $('roofShot').onclick=()=>showAir(padOf(j),'hospital')
    $('rideRoad').onclick=()=>ride(j)
    const list=$('dutyList');list.replaceChildren()
    rows=[0,1,2].map(i=>{
      const index=3*j+i,q=rescue.status(index,t),row=document.createElement('div')
      row.className='craft';row.dataset.craft=index
      row.innerHTML='<button class="craftName" aria-label="跟拍'+q.name+' '+q.id+'">'+sketch[i]+'<span><b>'+q.name+'</b><small>'+q.id+'  /  0'+q.pad+' 坪</small></span></button><span class="phase"></span><div class="quick"><button>起飞</button><button>到院</button><button>交接</button></div>'
      row.querySelector('.craftName').onclick=()=>showAir(index)
      row.querySelector('.craftName').title=name[i]+' · '+q.id
      row.querySelectorAll('.quick button').forEach((el,k)=>el.onclick=()=>jump(index,['next','arrival','transfer'][k]))
      list.appendChild(row)
      return {index,row}
    })
    updateBoard(true)
  }
  for(let j=0;j<4;j++){
    const b=document.createElement('button');b.textContent=hubs[j]
    b.onclick=()=>show(j);panel.querySelector('nav').appendChild(b)
  }
  const close=()=>{if(panel.open)panel.close()}
  panel.querySelector('.dispatch-close').onclick=close
  panel.addEventListener('click',e=>{
    const r=panel.getBoundingClientRect()
    if(e.target===panel&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))close()
  })
  function board(j){
    if(panel.open){close();return}
    if(locked())document.exitPointerLock()
    buttons.clear();clockMenu(false);joyX=joyY=0
    show(j);panel.showModal();panel.scrollTop=0
  }
  function showAir(index=pick(),lens='follow'){
    close()
    const q=rescue.status(index,t)
    const p=rescue.view(index,t,narrow(),lens)
    p.name=q.id+' '+q.name+' · '+q.phase
    lead('rescue',index,p,{locked:true,lens})
    active=index
    if(lens==='follow'||lens==='base')note(q.station+'　⇄　'+q.hospital,1900)
  }
  function jump(i,stage){
    const j=rescue[stage](t,i)
    seekWorld(j.t)
    showAir(j.i,stage==='transfer'?'transfer':stage==='arrival'?'hospital':'follow')
    // A flight selected on the board is a trip through its next milestones.
    // Camera buttons always take priority over these automatic cuts.
    const f=rescue.flight(j.t,j.i),landing=stage==='next'?j.t+.85+f.r.leg:j.t-f.age+f.r.leg
    get().reel={arrival:landing-4.15,exchange:landing+3.25,depart:landing+f.r.hold-1.25}
    if(paused)note(matchMedia('(pointer:coarse)').matches?'已到指定时刻 · 点播放继续':'已到指定时刻 · 按 P 继续',1600)
  }
  function ride(index=0,lens='chase'){
    close()
    const road=bridges.response,route=road.trip(index,t,islands.crew.roadPose)
    const p=road.drive(route.sample(t),lens,t,narrow())
    p.name=hubs[index]+' · 海岬 08'
    lead('response',index,p,{locked:true,lens,route})
    road.drive(route.sample(t),lens,t,narrow())
  }
  function forward(where){
    const r=get(),a=r.route
    if(where==='merge')seekWorld(a.startTime+a.duration-7.3)
    else if(where==='mid'){
      let step=0
      while(step<a.duration&&a.sample(a.startTime+step).distance<a.course.front-34)step+=.12
      seekWorld(a.startTime+step)
    }
    if(!r.locked){r.locked=true;viewControls()}
    resetView();flash(.135,220)
  }
  function controls(action,info){
    const r=get(),{kind,index,lens}=r
    info()
    const modeButton=(key,name)=>action(name,()=>{r.reel=null;r.lens=key;r.locked=true;resetView();viewControls();flash(.12,160)},r.locked&&lens===key)
    if(kind==='response'){
      modeButton('chase','追车');modeButton('cab','驾驶室');modeButton('roof','车顶');modeButton('aerial','航拍')
      action('到站区',()=>forward('mid'));$('views').lastChild.id='toIsland'
      action('看并线',()=>forward('merge'));$('views').lastChild.id='toMerge'
      action('换站 ›',()=>ride((index+1)%4,r.lens))
      action('机坪',()=>showAir(padOf(index),'base'))
    }else{
      action('航班表',()=>board(Math.floor(index/3)));$('views').lastChild.id='timetable'
      modeButton('follow','跟拍')
      const n=(shots.indexOf(lens)+1)%shots.length||1
      action(cameraName[n]+' ›',()=>{r.reel=null;r.lens=shots[n];r.locked=true;resetView();viewControls();flash(.14,190)})
      $('views').lastChild.title='切换站区、机坪、医院与交接机位'
      action('起飞',()=>jump(index,'next'))
      action('到院',()=>jump(index,'arrival'))
      action('看交接',()=>jump(index,'transfer'))
      action('换机 ›',()=>showAir((index+1)%rescue.fleet.length))
    }
  }
  function motion(n){
    const r=get()
    if(!r)return
    if(r.kind==='response'){
      const a=r.route,sample=a.sample(t)
      r.drive=sample.speed/17
      const p=bridges.response.drive(sample,r.lens,t,n)
      if(!r.locked)return
      face(p)
      const q=$('toIsland'),j=$('toMerge')
      if(q)q.hidden=sample.distance>=a.course.front-34.25
      if(j)j.hidden=sample.elapsed>=a.duration-7.36
      status(hubs[r.index][0]+' · '+sample.phase+' '+Math.round(sample.speed*3.6)+' km/h')
    }else if(r.kind==='rescue'&&r.locked){
      const q=rescue.status(r.index,t)
      if(r.reel){
        const cut=r.reel,mode=t<cut.arrival?'follow':t<cut.exchange?'hospital':t<cut.depart?'transfer':'follow'
        if(t>=cut.depart)r.reel=null
        if(r.lens!==mode){
          r.lens=mode
          resetView();viewControls();flash(.116,215)
        }
      }
      face(rescue.view(r.index,t,n,r.lens))
      status(q.id+' '+q.name+' · '+q.phase)
    }
  }
  function destination(kind,i,explicit=false){
    if(kind==='response'){ride(i);return true}
    if(kind==='base'){showAir(padOf(i),'base');return true}
    if(kind==='rescue'){showAir(explicit?i:pick());return true}
    if(kind==='ward'){showAir(padOf(i),'hospital');return true}
    return false
  }
  return {ride,showAir,jump,board,destination,controls,motion,padOf,
    get open(){return panel.open},tick:updateBoard,
    clear(){close();bridges.response.drive(null)}}
}
