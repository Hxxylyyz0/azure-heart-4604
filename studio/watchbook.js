// Focused views of the eight offshore sculptures. The little contact prints
// are made from this same world by watch-prints.cjs, once at build time.
function makeWatchbook({lead,face,get,go}){
 const prints=[/*PRINTS*/]
 const pane=document.createElement('dialog')
 pane.id='watchbook';pane.setAttribute('aria-labelledby','watchTitle')
 pane.innerHTML='<header><div><small>HORIZON　 /　01 — 08</small><h2 id="watchTitle">外海守卫图鉴</h2></div><button aria-label="关闭图鉴"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 5L19 19M5 19L19 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></header><nav aria-label="选择观景点"></nav><footer><span>点击实景前往，拖动画面环绕，滚轮拉近。</span><button id="lighthouse">去响应站　→</button></footer>'
 body.appendChild(pane)
 const grid=pane.querySelector('nav')
 const common=()=>clamp((1.38-cam.aspect)/.89,0,1)
 const close=()=>{if(pane.open)pane.close()}
 pane.querySelector('header button').onclick=close
 pane.addEventListener('click',e=>{
   const r=pane.getBoundingClientRect()
   if(e.target===pane&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))close()
 })
 guardians.sites.forEach(({name},i)=>{
   const el=document.createElement('button')
   const [title,n]=name.split(' · ')
   el.innerHTML=(prints[i]?'<img alt="" src="data:image/webp;base64,'+prints[i]+'">':'')+'<span><em>'+n+'</em><b>'+title+'</b></span><small>'+guardians.details[i]+'</small>'
   el.onclick=()=>enter(i,get()?.lens||'wide')
   grid.appendChild(el)
 })
 function open(){
   if(pane.open){close();return}
   if(locked())document.exitPointerLock()
   const index=get()?.kind==='open'?get().index:0
   clockMenu(false);buttons.clear();joyX=joyY=0
   $('lighthouse').onclick=()=>{close();go('outer',Math.round(index/2)%4)}
   Array.from(grid.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===index)))
   pane.showModal();pane.scrollTop=0
   grid.children[index]?.focus({preventScroll:true})
 }
 function enter(i=0,lens='wide'){
   close()
   const index=(i+8)%8
   audio.chime([1,3,2,4,0,6,5,7][index])
   lead('open',index,guardians.view(index,0,t,lens,common()),{locked:true,lens})
 }
 function controls(action,info){
   const {index,locked:on,lens}=get()
   info()
   action('图鉴',open)
   $('views').lastChild.id='collection'
   const link=(txt,v)=>action(txt,()=>enter(index,v),on&&v===lens)
   link('全景','wide');link('近观','close');link('环绕','orbit');link('俯瞰','high')
   action('下一座 ›',()=>enter(index+1,lens))
 }
 function motion(narrow){
   const {index,start,lens}=get()
   const time=t-start
   const angle=lens==='orbit'?time*.146*(index%2===0?1:-1):0
   // Keep the wide shot still so rotation is readable. Close-ups move with
   // the main turntable so its smaller articulated parts stay in the frame.
   const v=guardians.view(index,angle,lens==='close'?t:start,lens,narrow)
   const pivot=new T.Spherical().setFromVector3(v.eye.clone().sub(v.aim))
   const low=Math.acos(clamp((4.76-v.aim.y)/pivot.radius,-1,1))
   pivot.theta+=pan;pivot.phi=clamp(pivot.phi+tilt,.081,low)
   v.eye.setFromSpherical(pivot).add(v.aim)
   face(v)
 }
 return {enter,controls,motion,open,close,get active(){return pane.open}}
}
