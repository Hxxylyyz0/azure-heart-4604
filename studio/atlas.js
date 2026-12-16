// Live schematic. Project the very same polar coordinates used by the cabins,
// bridges, parks and ferries. Only label offsets and line widths are diagrammatic.
function makeTransitAtlas(jump,guide,back){
 const pane=$('atlas'),tabs=$('atlasTabs'),map=$('atlasMap'),list=$('atlasIndex')
 const pi=Math.PI,tau=2*pi,C=Math.cos,S=Math.sin,xy=(a,r)=>[r*C(a),-r*S(a)]
 const fmt=i=>String(i).padStart(2,'0')
 const hues={rail:'#ffe191',bus:'#f8a483',land:'#68e9ca',spoke:'#99ceff',orbit:'#b7acff'}
 let section=0,nodes=[],scale=1,recorded='',dot,ringDots,waits=[],flights=null,roadDot=null
 const modes=['跨海换乘','中枢学园','城市生活','外海巡防','空地救援']
 const subtitles=['蔚蓝之心 4604 · 四站环线','中枢高铁 · 六站双向','两岸街区 · 十七处地标','四方响应站 · 专用公路','空地协同 · 四条救援航线']
 function close(){if(pane.open)pane.close()}
 function open(){
   if(pane.open){close();return}
   if(locked())document.exitPointerLock()
   buttons.clear();joyX=joyY=0;clockMenu(false)
   if(guide.open)guide.close()
   if(book.open)book.close()
   pane.showModal();paint(section);$('atlasClose').focus({preventScroll:true})
 }
 function toPlace(i){
   const {kind,id}=nodes[i]
   close()
   jump(kind,id)
 }
 function light(i,on){
   const n=nodes[i]
   if(!n)return
   n.key.classList.toggle('over',on)
   n.item.classList.toggle('over',on)
 }
 function tick(){
   if(!pane.open)return
   const time=Math.floor(hour*60)
   const text=fmt(Math.floor(time/60)%24)+':'+fmt(time%60)+(paused?'　暂停':'')
   if(recorded!==text){recorded=text;$('atlasTime').textContent=text}
   if(dot){
     const [x,y]=xy(s/R,R*scale)
     dot.setAttribute('transform','translate('+x+' '+y+')')
   }
   if(ringDots)for(let i=0;i<6;i++){
     const {rot,side}=city.ring(t,i)
     const [x,y]=xy(rot,221*scale+side*5)
     ringDots[i].setAttribute('transform','translate('+x+' '+y+')')
   }
   if(flights){
     for(let i=0;i<12;i++){
       const q=rescue.status(i,t),p=q.position
       const node=flights[i]
       node.setAttribute('transform','translate('+((p.x+870)*scale)+' '+(p.z*scale)+')')
       node.setAttribute('visibility',q.airborne?'visible':'hidden')
       if(i%3===0){
         const el=nodes[i/3]?.time
         if(el){
           const craft=[0,1,2].map(n=>rescue.status(i+n,t)).find(v=>v.active)
           const label=craft?craft.name+' · '+craft.phase:'全员待命'
           if(el.textContent!==label)el.textContent=label
         }
       }
     }
     const r=voyage.trip
     if(roadDot){
       roadDot.setAttribute('visibility',r?.kind==='response'?'visible':'hidden')
       if(r?.kind==='response'){
         const p=r.route.sample(t).position
         roadDot.setAttribute('transform','translate('+((p.x+870)*scale)+' '+(p.z*scale)+')')
       }
     }
   }
   for(let n of waits){
     const value=Math.ceil(arrivalIn(n.id))
     const label=value?fmt(Math.floor(value/60))+':'+fmt(value%60):'停靠中'
     if(n.time.textContent!==label)n.time.textContent=label
   }
 }
 const group=(title,small='')=>{
   const h=document.createElement('h4')
   h.innerHTML='<b>'+title+'</b><span>'+small+'</span>';list.appendChild(h)
   const el=document.createElement('div');el.className='atlasGroup';list.appendChild(el)
   return el
 }
 function paint(page){
   section=page;nodes=[];waits=[];dot=null;ringDots=null;flights=null;roadDot=null
   pane.scrollTop=0
   Array.from(tabs.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===section)))
   $('atlasTitle').textContent=subtitles[section]
   list.replaceChildren();list.scrollTop=0
   const local=section===1,rim=section>=3,medical=section===4
   scale=local?.947:rim?.1194:.207
   let art='',labels='',live=''
   const circ=(r,color,w,fill='none',dash='')=>{
     art+='<circle r="'+r+'" fill="'+fill+'" stroke="'+color+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>'
   }
   const path=(d,c,w,dash='')=>art+='<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>'
   const spoke=(a,r0,r1,color,w,dash='')=>path('M'+xy(a,r0)+' L'+xy(a,r1),color,w,dash)
   const pin=(x,y,r,fill,stroke='#0b3652',w=2)=>art+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'
   function address(host,kind,id,name,num,hue,angle,radius,style='tag',distance=0,eta=false){
     const [x,y]=xy(angle,radius),[u,v]=xy(angle,radius+distance),index=nodes.length
     const tone=hues[hue]||hue
     const width=style==='tag'?Math.max(80,18*name.length+26):style==='short'?52:34
     if(distance){
       path('M'+[x,y]+' L'+[u,v],tone,1.7);pin(x,y,5.6,tone)
     }
     const badge=style==='tag'?name:num
     const k=style==='tag'||style==='short'?18:17
     labels+='<g data-point="'+index+'" transform="translate('+u+' '+v+')" style="--accent:'+tone+'"><title>'+name+'</title>'+
       '<rect x="'+(-width/2)+'" y="-16" width="'+width+'" height="32" rx="16"/>'+
       '<text text-anchor="middle" dominant-baseline="central" font-size="'+k+'">'+badge+'</text></g>'
     const item=document.createElement('button')
     item.innerHTML='<i style="--accent:'+tone+'">'+num+'</i><span>'+name+'</span>'+(eta?'<time></time>':'')
     const n={kind,id,name,num,item}
     item.onclick=()=>toPlace(index)
     item.onpointerenter=item.onfocus=()=>light(index,true)
     item.onpointerleave=item.onblur=()=>light(index,false)
     host.appendChild(item);nodes.push(n)
     if(eta){n.time=item.querySelector('time');waits.push(n)}
   }
   const ink='#498396',sea='#0a3957',land='#125372',tint='#297288',pale='#427991'
   // Water, quays, avenues and real bridge links.
   for(let i=1;i<=4;i++)circ(i*66,'#205675',1,'none','2 6')
   for(let i=0;i<24;i++)spoke(i*pi/12,27,276,'#174966',1.1)
   if(local){
     circ(268,pale,1.4,land)
     circ(221*scale+34,tint,1.7);circ(90,tint,2)
     for(let i=0;i<6;i++){
        spoke((i+.5)*pi/3,97,269,'#216381',5)
        spoke(i*pi/3,41,269,tint,2.5)
     }
     circ(102,'#266f77',1.9,'#135e66')
     circ(221*scale+5,hues.spoke,4.4);circ(221*scale-5,hues.rail,4.4)
     for(let i=0;i<6;i++)live+='<g class="atlasRail"><circle r="5.6" fill="'+(i<3?hues.rail:hues.spoke)+'" stroke="#0a3957" stroke-width="2.4"/></g>'
   }else{
     circ(665*scale,pale,1.2,land)
     circ(1081.5*scale,land,248*scale);circ(1205.5*scale,pale,1.4)
     for(const r of [112,221,395,576,634,989,1047,1147])circ(r*scale,tint,1.2)
     for(let i=0;i<24;i++)spoke(i*pi/12,976*scale,1204*scale,tint,1.5)
     for(const b of bridges.links)spoke(b.a,90*scale,1200*scale,tint,2.6)
     circ(870*scale,section===0?hues.rail:'#5295a5',section===0?5:2.5)
     for(let b of bridges.links){
       spoke(b.a,638*scale,984*scale,sea,rim?4:9)
       spoke(b.a,638*scale,984*scale,section===0?hues.bus:ink,rim?2:4)
     }
     if(!rim)for(const d of bridges.docks){
       const a=d.s/R
       const line='M'+xy(a,870*scale)+' L'+xy(d.street,984*scale)
       path('M'+xy(a,672*scale)+' L'+xy(a,870*scale),hues.land,2.2,'3 5')
       path(line,hues.land,2.9)
       pin(...xy(a,870*scale),4.2,'#ffffff')
     }
     if(rim){
       circ(2020*scale,hues.spoke,2.9);circ(2043*scale,hues.orbit,1.7)
       for(let b of bridges.watchways)spoke(b.a,1206*scale,2020*scale,'#ffe2aa',medical?2.5:3.7)
       for(const a of [165,255]){
         spoke(a*pi/180,1190*scale,1360*scale,tint,3.3)
         pin(...xy(a*pi/180,1360*scale),6.2,tint)
       }
     }
     live='<g id="atlasTrain"><circle r="11" fill="#ff845c" opacity=".44"/><circle r="6.1" stroke="#fff" stroke-width="2.6" fill="#ff845c"/></g>'
   }
   // A little stylised crown sits at the origin. It is also a shortcut.
   const sz=rim?.59:local?.88:.94
   art+='<g transform="scale('+sz+')" id="atlasTree"><circle r="39" fill="#0b3e50" stroke="#76ddc2" stroke-width="1.7"/>'+
    '<path d="M0 9V-18 M-16 -12 Q-13 0 0 1 Q13 -1 17 -12 M-8 9Q0 3 8 9 M0 -6L-9 -17M0 -10L9 -20" stroke="#9bf4db" stroke-width="2.5"/>'+
    '<path d="M-16 -11 Q-25 -12 -23 -23 Q-14 -22 -16 -11M17 -11 Q26 -15 21 -24 Q13 -20 17 -11M0 -17 Q-7 -22 0 -30 Q7 -22 0 -17M-8 -15Q-19 -16 -13 -26Q-6 -24 -8 -15M9 -18Q17 -20 12 -28Q5 -23 9 -18" fill="#67dab6"/>'+
    '<text y="25" text-anchor="middle" font-weight="600" font-size="14" fill="#b4ffe9">源之大树</text></g>'
   if(section===0){
     const docks=group('海上月台','距到站　分 / 秒');docks.classList.add('single')
     bridges.docks.forEach((q,i)=>address(docks,'pier',i,q.name,'S'+(i+1),'rail',q.s/R,870*scale,'tag',-61,true))
     const routes=group('巴士过海','内城 ↔ 外城')
     bridges.links.forEach((q,i)=>address(routes,'bridge',i,q.name,'B'+(i+1),'bus',q.a,808*scale,'tag',91))
   }else if(local){
     const stations=group('环线车站','到站后可乘车')
     city.stations.forEach((name,i)=>address(stations,'stationWide',i,name,'T'+(i+1),'spoke',(i+.5)*pi/3,221*scale,'tag',31))
     const doors=group('树下小径','通往记忆馆')
     relay.gates.forEach((q,i)=>address(doors,'gate',i,q.name,'G'+(i+1),'land',q.a,53,'tag',83))
   }else if(section===2){
     const publicSpace=group('公园与建筑','点击编号前往')
     let i=0
     const colors={hospital:'bus',stadium:'rail',school:'spoke',park:'land',pool:'orbit'}
     for(const kind of ['stadium','school','hospital','park','pool']){
       network.landmarks.filter(q=>q.kind===kind).forEach((q,id)=>{
         address(publicSpace,kind,id,q.name,fmt(++i),colors[kind],q.a,q.r*scale,'number')
       })
     }
   }else if(medical){
     const launch=group('救援机坪','值班飞船与状态')
     launch.classList.add('single','bases')
     const roof=group('院内接驳','医院屋顶')
     const ground=group('海岬应急车','外城 → 站岛 → 外环')
     const toXY=p=>[(p.x+870)*scale,p.z*scale]
     for(let j=0;j<4;j++){
       const a=pi*j/2
       const rail=bridges.response.trip(j,t,islands.crew.roadPose).course
       let D=''
       for(let k=0;k<=80;k++)D+=(k?'L':'M')+toXY(rail.pose(rail.length*k/80).position)
       path(D,hues.rail,3.6)
       for(let n=0;n<3;n++){
         const i=j*3+n,p=rescue.pads[i],q=rescue.hospitals[j]
         path('M'+toXY(p.position)+'L'+toXY(q.position),hues.land,n===1?1.36:1.1,'5 4')
         live+='<g class="skyDot" style="pointer-events:none"><circle r="12" fill="#82fff2" opacity=".32"/><circle r="6.2" fill="#78ffee" stroke="#fff" stroke-width="2"/></g>'
       }
     }
     live+='<g id="roadDot" style="pointer-events:none"><circle r="9" fill="#ffe19566"/><circle r="5.6" fill="#ffb250" stroke="#fff" stroke-width="2"/></g>'
     for(let j=0;j<4;j++){
       const h=rescue.pads[j*3]
       address(launch,'base',j,h.station,'ENWS'[j],'land',h.a,1828*scale,'tag',48)
       const slot=document.createElement('time')
       nodes.at(-1).time=slot;nodes.at(-1).item.appendChild(slot)
     }
     rescue.hospitals.forEach((q,i)=>{
       const [x,y]=toXY(q.position)
       address(roof,'ward',i,q.name,'H'+(1+i),'bus',Math.atan2(-y,x),Math.hypot(x,y),'short')
     })
     for(let j=0;j<4;j++){
       const p=rescue.pads[j*3]
       address(ground,'response',j,p.station[0]+'站专线','R'+(j+1),'rail',p.a+.32,2020*scale,'short',18)
     }
   }else{
     const stations=group('专用公路','外城 ↔ 响应站')
     bridges.watchways.forEach((q,i)=>address(stations,'causeway',i,q.name,'ENWS'[i],'rail',q.a,1900*scale,'tag',39))
     const sites=group('外海守卫','八座光之地标')
     guardians.sites.forEach((q,i)=>address(sites,'open',i,q.name.split(' · ')[0],fmt(i+1),'orbit',q.a,q.r*scale,'number'))
     const rimline=group('巡防线路','跟拍')
     address(rimline,'fleet',0,'海堤巡逻','R1','spoke',pi*.23,2020*scale,'short',31)
     address(rimline,'railPatrol',0,'外轨巡防','R2','orbit',pi*1.23,2043*scale,'short',31)
   }
   map.innerHTML='<svg viewBox="-335 -292 670 584" aria-hidden="true">'+art+live+labels+'</svg>'
   map.querySelector('#atlasTree').onclick=()=>{close();jump('gate',0)}
   map.querySelectorAll('[data-point]').forEach((g,i)=>{
     nodes[i].key=g
     g.onpointerenter=()=>light(i,true);g.onpointerleave=()=>light(i,false)
     g.onclick=()=>toPlace(i)
   })
   dot=$('atlasTrain')
   if(local)ringDots=map.querySelectorAll('.atlasRail')
   if(medical){flights=map.querySelectorAll('.skyDot');roadDot=$('roadDot')}
   tick()
 }
 modes.forEach((name,i)=>{
   const el=document.createElement('button')
   el.textContent=name;el.onclick=()=>paint(i);tabs.append(el)
 })
 $('atlasClose').innerHTML=svg('close');$('atlasClose').onclick=close
 $('openAtlas').insertAdjacentHTML('afterbegin',svg('free'));$('openAtlas').onclick=open
 $('atlasBack').onclick=()=>{close();back()}
 pane.onclick=e=>{
   const r=pane.getBoundingClientRect()
   if(e.target===pane&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))close()
 }
 return {open,tick,close,get active(){return pane.open}}
}
