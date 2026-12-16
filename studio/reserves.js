// The same coastline is used for marine life, the modelled reefs and the
// pedestrian approaches. Keep an entire surfacing arc in its home waters.

function bayReserves(){
  const cos=Math.cos,sin=Math.sin,TAU=2*Math.PI
  const rocks=[]
  const circle=(u,d,r,l=0)=>{
    const a=u/870
    rocks.push([(870+d)*cos(a)+l*sin(a),-(870+d)*sin(a)+l*cos(a),r])
  }
  for(const [u,d,w] of reefsAtSea){
    circle(u,d,w*1.14)
    circle(u,d-9,w*.61,w*2)
  }
  for(const [u,d] of makeGarden.sites)circle(u,d,8.1)
  for(let i=0;i<8;i++)circle((i+.5)*TAU*870/8,790,57)
  for(let i=0;i<4;i++)circle(i*TAU*870/4,1030,199)
  for(const [a,d] of [[165,515],[255,486]]){
    circle(a*TAU*870/360,d,136)
    circle(a*TAU*870/360,406,51)
  }
  // Ferry lane on the inside, pedestrian crossing on the outside.
  for(let i=0;i<4;i++){
    const s=wharves[i]
    for(let z=-30;z<=30;z+=10)circle(s,-7,9.77,z)
    for(let r=677;r<858;r+=10)circle(s,r-870,17)
    for(let z=32;z<63;z+=6)circle(s,-8,8.9,z)
    const a=(s-35)/870,delta=(15+90*i)*TAU/360-a
    for(let x=866;x<=963;x+=5){
      const t=Math.max(0,Math.min(1,(x-880)/69))
      const z=22.6+(-Math.tan(delta)*x-22.6)*t*t*(3-2*t)
      circle(s-35,x-870,5.75,z)
    }
  }
  function clear(x,z,margin){
    x+=870
    const r=Math.hypot(x,z),outer=r>1200,n=outer?4:6,da=TAU/n
    if(!outer&&(r-margin<673||r+margin>950||Math.abs(r-870)<margin+2.21))return false
    if(outer&&(r-margin<1211||r+margin>2005))return false
    const a=Math.atan2(-z,x)
    if(Math.abs(r*sin(a-da*Math.round(a/da)))<6.82+margin)return false
    for(let i=0;i<rocks.length;i++){
      const [X,Z,R]=rocks[i]
      if((X-x)**2+(Z-z)**2<(R+margin)**2)return false
    }
    return true
  }
  function safe(x,z,m,accept=()=>true){
    if(clear(x,z,m)&&accept(x,z))return [x,z]
    const r0=Math.hypot(x+870,z),a=Math.atan2(-z,x+870)
    const outer=r0>1200,seal=r0>870?Math.max(877+m,Math.min(945-m,r0)):Math.max(681+m,Math.min(864-m,r0))
    const radius=outer?r0:seal
    // Prefer a close anchorage on the same side of the railway.
    for(let n=0;n<94;n++){
      const q=a+((n%2?1:-1)*Math.ceil(n/2))*12/radius
      for(const r of outer?[radius,1511,1586,1384]:[radius,radius-12,radius+12,782,735,819,910]){
        const X=r*cos(q)-870,Z=-r*sin(q)
        if(clear(X,Z,m)&&accept(X,Z))return [X,Z]
      }
    }
    return [x,z]
  }
  // A yacht can move twelve metres around its anchor. Reserve the complete
  // swing, plus the rig and hull, so a whale's next dive can never select it.
  // Register each absolute mooring once. Camera motion has no part in it.
  const anchors=new Map()
  function moor(id,x,z){
    if(!anchors.has(id)){
      const p=safe(x,z,21)
      anchors.set(id,p)
      rocks.push([p[0]+870,p[1],21])
    }
    return anchors.get(id)
  }
  // Give each whale an individual feeding ground with room to drift. Its
  // occupied water is a function of whale and tide alone, so looking away
  // or jumping forward in time never moves a whale in mid-dive.
  let plots=[],schedule
  function feeding(whales,period,drift){
    plots=[];schedule=period
    for(const w of whales){
      const [x,z]=safe(w.x,w.z,35,(u,v)=>plots.every(p=>(p.x-u)**2+(p.z-v)**2>=114**2))
      plots.push({w,x,z,range:94,cache:[null,null,null]})
    }
    for(const p of plots)for(const q of plots)if(p!==q){
      p.range=Math.min(p.range,.5*Math.hypot(p.x-q.x,p.z-q.z)-35.5)
    }
    function locate(p,n){
      const slot=((n%3)+3)%3
      if(p.cache[slot]?.n===n)return p.cache[slot].point
      const [dx,dz]=drift(p.w,n),span=Math.min(p.range,Math.hypot(dx,dz)),a=Math.atan2(dz,dx)
      let point=[p.x,p.z]
      if(span>.001)for(let j=0;j<90;j++){
        const f=j%15,b=a+Math.ceil(f/2)*(f%2?1:-1)*.436,r=span*Math.pow(.64,Math.floor(j/15))
        const x=p.x+r*cos(b),z=p.z+r*sin(b)
        if(clear(x,z,35)){point=[x,z];break}
      }
      p.cache[slot]={n,point}
      return point
    }
    for(const p of plots)p.locate=n=>locate(p,n)
    return (w,n)=>locate(plots[w.id],n)
  }
  // At formation time only, route a dolphin's full flight chord alongside a
  // surfacing whale. Do not push either animal after it has left the water.
  function steer(point,dir,reach,apex){
    for(const p of plots){
      if((point.x-p.x)**2+(point.z-p.z)**2>(p.range+reach+39)**2)continue
      const w=p.w,n=Math.round((apex-w.epoch-12)/w.interval)
      const {start,tempo}=schedule(w,n),age=(apex-start)*tempo
      if(age<6||age>21.4)continue
      const [x,z]=p.locate(n),dx=point.x-x,dz=point.z-z
      const q=Math.max(-reach,Math.min(reach,-dx*dir.x-dz*dir.z))
      const u=dx+q*dir.x,v=dz+q*dir.z,d=Math.hypot(u,v)
      if(d>=38.7)continue
      point.x+=(d>.01?u/d:-dir.z)*(38.7-d)
      point.z+=(d>.01?v/d:dir.x)*(38.7-d)
    }
  }
  return {clear,safe,rocks,moor,feeding,steer}
}
const marineLife=bayReserves()
