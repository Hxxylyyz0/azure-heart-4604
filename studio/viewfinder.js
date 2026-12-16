// The gallery and the offline prints call the same live camera recipes.
// Only indexes in the catalogue below are recognized. A fragment can never
// provide code, paths or coordinates. No photograph is needed at run time.
function frameVisit([name,kind,id,light,clock,lens]){
   t=typeof clock==='number'?clock:0
   s=-138;hour=light;callAt=null;rolling=1;changeMode(3,true)
   weather.set(kind==='koi'||name==='rain'?2:['dive','turtle','station','wharf','gull','reef','azure','dolphins','flyingfish'].includes(name)?0:1,true)
   const frameAt=(p,m=1)=>{
     const a=p.aim||p.target,b=p.eye||p.position
     overlook(b,a,1,true);fieldLens=p.fov*m
   }
   if(kind==='tour'){
      weather.set(lens?.weather??0,true)
      s=lens?.chain??-88
      if(id==='reader'){
        voyage.descend(0);voyage.observe(lens.unit??0,!!lens.wide)
      }else if(id==='tripod'){
        frameAt({eye:new T.Vector3(...lens.eye),aim:new T.Vector3(...lens.aim),fov:lens.fov})
      }else{
        voyage.go(id,lens.unit??0,lens.detail)
        if(id==='lineside')s+=lens.pass??0
      }
   }else if(kind==='coastbus'||kind==='launch'){
      weather.set(lens?.weather??0,true)
      if(kind==='coastbus')voyage.go('bus',id,lens?.seat??'front')
      else harbor(id,true,lens?.seat??'deck')
   }else if(kind==='lane'){
     s=-134;weather.set(id?0:2,true)
     frameAt({eye:lightStreet.point(20.268,8.266,7.783),aim:lightStreet.point(2.37,4.34,8.42),fov:51})
   }else if(kind==='facade'){
     s=-134;weather.set(0,true)
     frameAt({eye:new T.Vector3(...id[0]),aim:new T.Vector3(...id[1]),fov:id[2]})
   }else if(kind==='hangar'){
     const f=rescue.routes[id]
     t=f.epoch+clock+f.period
     const q=rescue.flight(t,id)
     weather.set(0,true)
     const local=p=>new T.Vector3(...p).applyEuler(new T.Euler(q.pitch,q.yaw,q.bank,'YXZ')).add(q.pos)
     frameAt({eye:local(lens[0]),aim:local(lens[1]),fov:lens[2]})
   }else if(kind==='sport'){
     const v=scene.getObjectByName('海岸设施 · 近景街具 '+id[3])
     const pos=q=>new T.Vector3(...q).applyAxisAngle(new T.Vector3(0,1,0),v.rotation.y).add(v.position)
     weather.set(0,true)
     frameAt({eye:pos(id[0]),aim:pos(id[1]),fov:id[2]})
   }else if(kind==='train'){
     changeMode(0,true);t=0;s=clock
     dolly=zoom=.986
   }else if(kind==='detail'){
    s=-134
    frameAt(id?{eye:at(s+17.12,6.88,5.26),aim:at(s+5.74,0,5.47),fov:38.1}:
      {eye:at(s-10.2,7.1,6.2),aim:at(s-1.5,0,5.6),fov:37})
  }else if(kind==='sky'){
    $('celestial').click()
    const d=sky.direction(hour)
    const q=center.clone().addScaledVector(new T.Vector3(d.x,0,d.z).normalize(),1420)
    q.y=44
    frameAt({eye:q,aim:q.clone().addScaledVector(d,100).add(new T.Vector3(0,-24,17)),fov:59})
  }else if(kind==='koi'){
    seeLightStreet(id)
  }else if(kind==='film'){
     changeMode(2,true);film=sequence.indexOf(id)*12+lens
   }else if(kind==='span'){
     s=4.67;frameAt({eye:at(s-58,62.6,35.5),aim:at(s+12,-38,10.8),fov:54})
   }else if(kind==='boarding'){
     voyage.board(id);voyage.trip.elapsed=clock
   }else if(kind==='sea'||kind==='pilot'){
    if(name==='tea')s=-745
     changeMode(1,true)
     if(lens)seating.select(id,lens,true)
    if(name==='tea'){dragPitch=tilt=-.165;dragYaw=pan=.072;zoom=dolly=1.01}
     else if(kind==='pilot'){seatMode=2;t-=.15;s-=.15*11.8;draw(0,true);t+=.15;s+=.15*11.8}
   }else if(['dolphins','whale','gull','reef','manta','turtle','flyingfish','dive'].includes(kind)){
    if(kind==='whale')whale.resetHead(true)
    watchNature(kind==='whale'?'head':kind==='dolphins'?'pod':kind,kind==='dolphins'?lens:undefined)
    if(kind==='dive'&&id>0)lagoon.examine(t,id-1)
    if(kind==='whale')whale.head(t,cam.aspect)
    if(kind==='dolphins')t+=lens.lead
    else t+=lens||0
    if(kind==='gull')zoom=dolly=.684
    if(kind==='flyingfish')zoom=dolly=cam.aspect>1?.686:.9
    if(name==='jump')zoom=dolly=1.13
  }else if(kind==='inside'){
     voyage.descend(id)
     const g=voyage.archive.gates[0].center.clone().multiplyScalar(23.92/34)
     g.y=3.63;flyPos.copy(g);cam.position.copy(g);cam.lookAt(new T.Vector3(0,7.37,0))
     const ang=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
     freePitch=ang.x;freeYaw=ang.y;fieldLens=59.67
   }else if(kind==='open'){
     frameAt(guardians.view(id,0,t,lens,0))
   }else if(kind==='civil'){
     shipIndex=id;changeMode(5,true)
   }else if(kind==='response'){
     t=0;voyage.dispatch.ride(id,lens)
     const a=voyage.trip.route
     if(clock==='mid')while(t<a.startTime+a.duration&&a.sample(t).distance<a.course.front-34)t+=.1
     else if(clock==='station'){
       while(t<a.startTime+a.duration&&a.sample(t).distance<a.course.station-46)t+=.05
     }else if(clock==='merge')t=a.startTime+a.duration-1.95
     else t=a.startTime+clock
   }else if(kind==='air'){
     const v=rescue.routes[id],age=clock==='cruise'?v.leg*.52:clock==='touch'?v.leg-1.04:clock==='delivery'?v.leg+5:clock==='handoff'?v.leg+13.62:clock
     t=v.epoch+age+v.period
     voyage.dispatch.showAir(id,lens)
   }else{
     if(kind==='pier'){
       s=wharves[id]+railMotion.stopMark
       callAt={index:id,goal:s,clock:3.14};rolling=0
     }
     voyage.go(kind,id)
     if(kind==='rider'&&lens)seating.select(2,lens,true)
   }
}
const cameraCatalogue={/*PHOTOGRAPH_ROUTE*/}
function visitPhotograph(fragment){
  const match=/^#(scene|print)=([1-9]\d?)$/.exec(fragment)
  if(!match)return false
  const catalogue=cameraCatalogue
  const plate=catalogue[match[1]][Number(match[2])-1]
  if(!plate)return false
  if(locked())document.exitPointerLock()
  for(const modal of document.querySelectorAll('dialog[open]'))modal.close()
  buttons.clear();joyX=joyY=0
  clockMenu(false)
  if(!paused)$('play').click()
  // Keep the clock and the dedicated stop controls synchronized with
  // the still. P can then resume the train from that precise point.
  frameVisit(plate[1])
  if(voyage.trip?.kind==='boarding')voyage.trip.still=true
  fronts.forEach((b,j)=>b.setAttribute('aria-pressed',String(weather.index===j)))
  updateClock()
  return plate[0]
}
function contactNotice(title){
  const key=matchMedia('(pointer:coarse)').matches?'点播放继续':'按 P 继续'
  note(title+'　·　'+key,6100)
}

// Only indices are stored in the URL. Individual views share their precise
// timing and optical choices with the high-resolution gallery.
function makeFolio(){
 const sheet=$('folio'),tabstrip=$('folioTopics'),contact=$('folioStrip')
 const catalog=cameraCatalogue
 const groups=[['精选',catalog.print.map((q,i)=>i+1)],...catalog.regions]
 const total=catalog.scene.length+catalog.print.length
 const pad=n=>String(n).padStart(2,'0')
 const yScroll=new Map()
 let topic=0,topicButtons=[],slips=[]
 function showGroup(i){
   yScroll.set(topic,contact.scrollTop);topic=i
   topicButtons.forEach((b,j)=>b.setAttribute('aria-pressed',j===topic))
   const key=i?'scene':'print',rows=groups[i][1]
   const count=$('folioCount')
   count.textContent=pad(rows.length)+' / '+total
   contact.setAttribute('aria-label',groups[i][0]+'，'+rows.length+' 个取景地点')
   slips=rows.map(id=>{
     const [label,frame]=catalog[key][id-1]
     const index=id-1+(i?0:catalog.scene.length)
     const l=document.createElement('a')
     const stamp='#'+key+'='+id
     l.href=stamp;l.className='slip'
     l.dataset.frame=String(index)
     const minute=Math.floor(frame[3]*60+.0001)
     const time=pad(Math.floor(minute/60))+':'+pad(minute%60)
     l.style.backgroundPosition=(index%9*12.5)+'% '+(Math.floor(index/9)*100/12)+'%'
     l.setAttribute('aria-label',label+'，'+time+'，前往拍摄现场')
     l.innerHTML='<span><b></b><time></time></span>'
     l.querySelector('b').textContent=label
     l.querySelector('time').textContent=time
     if(location.hash===stamp)l.setAttribute('aria-current','location')
     l.onclick=e=>{
       if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button)return
       if(location.hash!==stamp)return
       e.preventDefault()
       const title=visitPhotograph(stamp)
       if(title){albumArrival=title;contactNotice(title)}
     }
     return l
   })
   contact.replaceChildren(...slips)
   contact.scrollTop=yScroll.get(i)||0
 }
 function show(){
   if(sheet.open)return
   if(locked())document.exitPointerLock()
   clockMenu(false);joyX=joyY=0;buttons.clear()
   if(!topicButtons.length){
     topicButtons=groups.map(([label],i)=>{
       const b=document.createElement('button')
       b.type='button';b.textContent=label;b.setAttribute('aria-controls','folioStrip')
       b.onclick=()=>showGroup(i)
       b.onkeydown=e=>{
         if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
           e.preventDefault()
           const n=(i+(e.key==='ArrowRight'?1:groups.length-1))%groups.length
           showGroup(n);topicButtons[n].focus({preventScroll:true})
         }
       }
       tabstrip.appendChild(b);return b
     })
     showGroup(0)
   }else for(const a of slips){
     if(a.hash===location.hash)a.setAttribute('aria-current','location')
     else a.removeAttribute('aria-current')
   }
   sheet.showModal()
   topicButtons[topic].focus({preventScroll:true})
 }
 contact.addEventListener('keydown',e=>{
   const i=slips.indexOf(e.target)
   if(i<0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
   const columns=getComputedStyle(contact).gridTemplateColumns.split(' ').length
   const j={ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-columns,ArrowDown:i+columns,Home:0,End:slips.length-1}[e.key]
   if(j===undefined)return
   e.preventDefault()
   const next=slips[clamp(j,0,slips.length-1)]
   next.focus({preventScroll:true});next.scrollIntoView({block:'nearest'})
 })
 $('toFolio').onclick=show
 $('foldFolio').onclick=()=>sheet.close()
 sheet.onclick=e=>{
   if(e.target!==sheet)return
   const r=sheet.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close()
 }
 return {show,close:()=>sheet.close(),get open(){return sheet.open}}
}

