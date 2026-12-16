// Car-local seat geometry, shared by the ticket, the eye, and the picker.
// The first two places on each bench face the second pair across the table.
function makeSeating(){
  const V=T.Vector3, m=city.metro, spec=train.coach, sheet=$('berth')
  const hint=$('seatMark'),pad=n=>String(n).padStart(2,'0')
  const VEC_UP=new V(0,1,0),cursor=new T.Vector2(),caster=new T.Raycaster()
  const sea=train.cars.map((_,car)=>{
    const out=[]
    let row=0
    for(let bay of spec.bays){
      if(!car&&bay<spec.bulkhead)continue
      for(let d of [1,-1]){
        row++
        for(let side of 'ABCD'){
          const hand=side<'C'?-1:1,win=side==='A'||side==='D'
          const x=hand*(win?1.079:.646),z=bay-.436*d,y=2.452
          const yaw=Math.atan2(-hand*(win?1:1.03),-d*(win?.936:.73))
          out.push({car,row,id:pad(row)+side,x,y,z,bay,win,d,hand,side,yaw,pitch:-.105,fov:73})
        }
      }
    }
    return out
  })
  let seaChair=sea[1][24],displayCar=1,lastHit=-1,lockedTime=0
  let mouse=null
  const metro=()=>mode===3&&voyage.trip?.kind==='rider'&&voyage.trip.locked
  const here=()=>mode===1||metro()
  const active=()=>here()&&!voyage.trip?.passage
  const current=()=>metro()?voyage.trip.seat:mode===1&&seatMode===1?seaChair:null
  const car=()=>current()?.car??(metro()?voyage.trip.walk.car:seatMode===2?0:carNo()-1)
  const list=i=>metro()?m.seats(i):sea[i]
  const num=q=>pad(q.car+1)+' 车 · '+q.id
  function resetPointer(){
    hint.hidden=true;mouse=null
    if(canvas.style.cursor==='pointer')canvas.style.removeProperty('cursor')
  }
  function reset(){
    if(sheet.open)sheet.close()
    resetPointer()
    buttons.clear();resetView();viewControls();flash(.115,205)
  }
  function select(i,id,quiet=false){
    if(!active())return false
    const seat=list(i)?.find(v=>v.id===id)
    if(!seat)return false
    if(metro()){
      const r=voyage.trip
      r.seat=seat;r.walk=m.walk(seat.s,0)
    }else{
      seaChair=seat;seatMode=1
      walkZ=clamp((i-1)*train.pitch+seat.z,spec.minZ,spec.maxZ);walkX=0
    }
    reset()
    if(!quiet)audio.tap()
    if(!quiet)note(num(seat)+(matchMedia('(pointer:coarse)').matches?'　·　点起身回过道':'　·　Z 起身　·　Y 保存纪念票'),1550)
    return true
  }
  function stand(){
    if(!active())return
    audio.tap(true)
    if(metro()){
      const r=voyage.trip
      if(r.seat)r.walk=m.walk(r.seat.s,0)
      r.seat=null
    }else{
      if(seatMode===2)walkZ=spec.doorZ+1.12
      else if(seatMode===1)walkZ=clamp((seaChair.car-1)*train.pitch+seaChair.z,spec.minZ,spec.maxZ)
      seatMode=0;walkX=0
    }
    reset()
  }
  function advance(n){
    if(!active())return
    if(metro()){
      const r=voyage.trip;r.seat=null;r.walk=m.walk(m.center(n),0)
    }else{seatMode=0;walkZ=(n-1)*train.pitch+3.9;walkX=0}
    reset()
  }
  function windowSeat(){
    if(mode!==1)return
    const i=car(),pos=walkZ-(i-1)*train.pitch
    const side=current()?.side==='A'?'D':'A'
    const seat=sea[i].filter(v=>v.side===side).sort((a,b)=>Math.abs(a.z-pos)-Math.abs(b.z-pos))[0]
    select(i,seat.id)
  }
  function showButton(action){
    const q=current()
    action(q?num(q):'选座',toggle)
    const button=$('views').lastChild
    button.id='chooseSeat';button.dataset.seating=''
    button.title='打开座位图 · B'
    button.setAttribute('aria-label',q?'换座 · '+num(q):'选座')
    button.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4a2 2 0 0 1 4 0l1.6 9H19a2 2 0 0 1 0 4H9a3 3 0 0 1-3-2.55L4 4ZM8 17v4m10-4v4M13 8h6m-3-3v6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>')
    if(q){
      action('纪念票',keep)
      const keepsake=$('views').lastChild
      keepsake.id='keepsake';keepsake.title='保存带有当前窗景的纪念车票 · Y'
      keepsake.setAttribute('aria-label','保存纪念车票')
      keepsake.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4zM15 5v3m0 2v4m0 2v3M8 8v7m-3-3 3 3 3-3"/></svg>')
    }
  }
  function makeButton(label,cb,pressed){
    const b=document.createElement('button')
    b.type='button';b.textContent=label;b.onclick=cb
    b.setAttribute('aria-pressed',String(pressed))
    return b
  }
  function label(q){
    return num(q)+'　'+(metro()?(q.side==='A'?'站台侧':'对侧'):(q.hand<0?'内城侧':'外城侧')+' · '+(q.win?'临窗':'过道'))
  }
  function chart(i){
    displayCar=i
    const rail=metro(),now=current(),l=list(i),map=$('seatLayout')
    const tall=matchMedia('(max-width:709px) and (orientation:portrait), (max-width:588px)').matches
    const a=rail?'A · 站台侧':'A · 内城侧',b=rail?'B · 对侧':'D · 外城侧'
    $('seatToA').textContent=tall?a:b
    $('seatToB').textContent=tall?b:a
    for(const [n,btn] of Array.from($('seatCars').children).entries())btn.setAttribute('aria-pressed',String(n===i))
    map.innerHTML='<div class="roadway"><i></i></div>'+(rail?'<div class="seatDoor">车门</div>':'')
    map.style.setProperty('--span',rail?9:l.length/4)
    const instruction=rail?'点座号入座，长椅面向对侧车窗。':'点座号入座，A、D 临窗，B、C 靠过道。'
    $('seatTip').textContent=instruction
    for(let q of l){
      const btn=makeButton(q.id,()=>select(i,q.id),q===now)
      btn.dataset.id=q.id;btn.setAttribute('aria-label',label(q))
      btn.className='chair '+q.side.toLowerCase()+' '+(q.row%2?'odd':'even')
      btn.style.setProperty('--n',q.row+(rail&&q.row>4?1:0))
      const axis=rail?(q.side==='A'?1:3):[1,2,4,5]['ABCD'.indexOf(q.side)]
      btn.style.setProperty('--x',axis)
      btn.style.setProperty('--y',(rail?4:6)-axis)
      btn.onpointerenter=btn.onfocus=()=>{$('seatTip').textContent=label(q)}
      btn.onpointerleave=btn.onblur=()=>{$('seatTip').textContent=instruction}
      map.appendChild(btn)
    }
  }
  function routeHere(){
    if(metro()){
      const i=voyage.trip.index,q=city.ring(t,i)
      return {metro:true,run:'M'+pad(i+1),index:q.station,names:city.stations,dir:q.dir,
        stopped:q.distance===0}
    }
    const index=callAt&&callAt.clock<railMotion.rest?callAt.index:Math.max(0,wharves.findIndex(v=>v+railMotion.stopMark>s+.001))
    return {metro:false,run:'4604',index,names:placeNames,dir:1,
      stopped:!!callAt&&callAt.clock>=0&&callAt.clock<railMotion.rest}
  }
  function labelTrain(){
    if(!sheet.open)return
    const j=$('seatJourney'),d=routeHere()
    const n=(d.stopped?'停靠　':'开往　')+d.names[d.index]+'站'
    if(j.textContent!==n)j.textContent=n
  }
  function ticketData(){
    const q=current()
    if(!q)return null
    const d=routeHere(),minutes=Math.floor(hour*60+.00001)
    return {...d,car:pad(q.car+1),seat:q.id,where:d.stopped?'停靠   /   AT':'开往   /   NEXT',
      time:pad(Math.floor(minutes/60)%24)+':'+pad(minutes%60),period:phaseNames[phase()]}
  }
  function keep(){
    if(!current()||sheet.open||!active())return
    const normal=quality
    try{
      if(quality<.998){quality=1;resize()}
      draw(0,true)
      const ticket=ticketData()
      const print=railPrint(canvas,ticket)
      const a=document.createElement('a')
      a.download='海湾纪行·'+ticket.run+'·'+ticket.car+'车'+ticket.seat+'·'+ticket.names[ticket.index]+'·'+ticket.time.replace(':','')+'.png'
      a.href=print.toDataURL('image/png')
      document.body.appendChild(a);a.click();a.remove()
      flash(.42,246);audio.tap();note('纪念车票　'+ticket.car+' 车　'+ticket.seat,1600)
    }catch(error){console.error('Print failed',error);note('浏览器未能保存纪念票，可按 K 保存画面')}
    finally{if(normal!==quality){quality=normal;resize();draw(0)}}
  }
  function toggle(){
    if(sheet.open){sheet.close();return}
    if(!active())return
    if(locked())document.exitPointerLock()
    clean(false);clockMenu(false);resetPointer();buttons.clear();joyX=joyY=0
    const rail=metro(),q=current(),i=car()
    $('seatCurrent').textContent=q?num(q):(!rail&&seatMode===2?'驾驶室':pad(i+1)+' 车 · 过道')
    $('seatLine').textContent=rail?'青穹环线　/　M'+pad(voyage.trip.index+1):'海上环线　/　4604'
    $('ticketTitle').textContent=rail?'中枢高铁':'蔚蓝之心'
    $('seatStand').textContent=q?'起身回过道':'返回车厢'
    $('seatStand').onclick=()=>q?stand():sheet.close()
    const nav=$('seatCars');nav.replaceChildren()
    sheet.classList.toggle('metro',!!rail)
    for(let j=0;j<(rail?m.cars:sea.length);j++){
      const b=makeButton(pad(j+1)+' 车',()=>chart(j),i===j)
      b.dataset.car=j;nav.appendChild(b)
    }
    chart(i);sheet.showModal();sheet.scrollTop=0;labelTrain()
    nav.children[i].focus({preventScroll:true})
  }
  $('seatClose').onclick=()=>sheet.close()
  sheet.addEventListener('click',e=>{
    const b=sheet.getBoundingClientRect()
    if(e.target===sheet&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))sheet.close()
  })
  window.addEventListener('resize',()=>{if(sheet.open)chart(displayCar)})
  // In a cabin, test the first backrest or cushion intersected. Half-benches
  // and the inter-car gap are separate targets, even on the tight city bend.
  function seaHit(q){
    const obj=train.cars[q.car],d=q.d
    const right=new V(1,0,0).transformDirection(obj.matrixWorld)
    const forward=new V(0,0,d).transformDirection(obj.matrixWorld)
    const center=(h,z)=>new V(q.hand*(q.win?1.103:.633),h,z).applyMatrix4(obj.matrixWorld)
    return {center:center(1.709,q.bay-.444*d),forward,right,w:.467,d:.48,h:.142,
      back:{center:center(1.975,q.bay-.616*d),forward,right,w:.477,d:.164,h:.581}}
  }
  const rel=new V()
  function entry(ray,volume,maxDistance){
    const {center,forward,right,w,d,h}=volume
    rel.subVectors(center,ray.origin)
    let near=0,far=maxDistance
    for(let j=0;j<3;j++){
      const axis=j===0?right:j===1?forward:VEC_UP
      const half=.5*(j===0?w:j===1?d:h)
      const pos=rel.dot(axis),speed=ray.direction.dot(axis)
      if(Math.abs(speed)<1e-6){
        if(Math.abs(pos)>half)return Infinity
      }else{
        const a=(pos-half)/speed,b=(pos+half)/speed
        near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b))
        if(near>far)return Infinity
      }
    }
    return near
  }
  function pick(x,y){
    if(!active()||sheet.open||voyage.isOpen||book.open||(!metro()&&seatMode===2))return null
    const bounds=canvas.getBoundingClientRect()
    cursor.set((x-bounds.left)*2/bounds.width-1,1-(y-bounds.top)*2/bounds.height)
    caster.setFromCamera(cursor,cam)
    const rail=metro(),i=car(),curr=current()
    let closest=rail?4.35:3.4,hit=null
    for(let j=Math.max(0,i-1);j<=Math.min(i+1,(rail?m.cars:sea.length)-1);j++)for(let q of list(j)){
      if(rail?Math.abs(q.s-(curr?.s??voyage.trip.walk.s))>closest+.45:Math.abs((q.car-1)*train.pitch+q.z-walkZ)>closest+.6)continue
      const b=rail?m.hit(t,voyage.trip.index,j,q.id):seaHit(q)
      const n=Math.min(entry(caster.ray,b,closest),entry(caster.ray,b.back,closest))
      if(n<closest){closest=n;hit=q}
    }
    if(!hit||hit===curr||closest<.16)return null
    // The dining top (unlike the upholstery) is not interactive. Stop
    // a ray grazing the edge of a tabletop before it reaches the seat.
    if(!rail){
      const obj=train.cars[hit.car],b=seaHit(hit)
      for(let z of spec.bays){
        if(hit.car===0&&z<spec.bulkhead)continue
        const center=new V(hit.hand*.892,1.974,z).applyMatrix4(obj.matrixWorld)
        if(entry(caster.ray,{...b,center,w:.995,d:.48,h:.067},closest)<closest)return null
      }
    }
    return hit
  }
  function choose(e){
    if(e.button!==0||body.classList.contains('clean'))return false
    const q=pick(locked()?innerWidth/2:e.clientX,locked()?innerHeight/2:e.clientY)
    if(!q)return false
    lastHit=performance.now()
    return select(q.car,q.id)
  }
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||!active())return
    if(e.buttons&&!locked()){resetPointer();return}
    mouse={x:e.clientX,y:e.clientY}
  })
  canvas.addEventListener('pointerleave',()=>{if(!locked())resetPointer()})
  function tick(){
    if(sheet.open){labelTrain();return}
    if(!active()||body.classList.contains('clean')){if(!hint.hidden)resetPointer();return}
    const lock=locked()
    if(!lock&&!mouse)return
    const now=performance.now()
    if(now-lockedTime<71)return
    lockedTime=now
    const x=lock?innerWidth/2:mouse.x,y=lock?innerHeight/2:mouse.y
    const hit=pick(x,y)
    if(!hit){if(!hint.hidden){hint.hidden=true;canvas.style.removeProperty('cursor')}return}
    if(!lock)canvas.style.cursor='pointer'
    hint.textContent='入座　'+num(hit)
    hint.style.left=clamp(x,76,innerWidth-76)+'px';hint.style.top=Math.max(55,y)+'px';hint.hidden=false
  }
  function key(e){
    if(!active()||voyage.isOpen)return false
    if(e.code==='KeyB'){if(!e.repeat)toggle();return true}
    if(sheet.open)return false
    if(e.code==='KeyY'&&current()){if(!e.repeat)keep();return true}
    if(e.code==='KeyZ'&&current()){if(!e.repeat)stand();return true}
    return false
  }
  function clear(){if(sheet.open)sheet.close();resetPointer()}
  return {sea,showButton,stand,windowSeat,ticketData,keep,advance,select,active,car,current,pick,seaHit,choose,key,clear,tick,toggle,
    get chair(){return seaChair},get open(){return sheet.open},get justSat(){return performance.now()-lastHit<500}}
}
