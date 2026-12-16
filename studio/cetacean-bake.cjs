// An original periodic skin field for the bay animals. No input images.
// Red is mottling, green is healed tissue, blue is a height field. The
// material may read these channels at different spatial frequencies.
// Rebuild from the studio folder with node cetacean-bake.cjs (sharp).
const sharp=require('sharp'),path=require('path')
const n=1024,N=n*n,pi=Math.PI,tau=2*pi
const {cos,sin,exp,abs,max,min,floor,sqrt,pow}=Math
let seed=471859
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const noise=Float32Array.from({length:N},()=>2*rand()-1)
const sat=x=>x<0?0:x>1?1:x
function blend(a,b,x){const u=sat((x-a)/(b-a));return u*u*(3-2*u)}
function sample(x,y,w,h=w){
 const ix=floor(x*=w/n),iy=floor(y*=h/n),ax=ix&(w-1),ay=iy&(h-1)
 const bx=(ix+1)&(w-1),by=(iy+1)&(h-1)
 const f=x-ix,g=y-iy,F=f*f*(3-2*f),G=g*g*(3-2*g)
 return (1-G)*((1-F)*noise[ax+n*ay]+F*noise[bx+n*ay])+G*((1-F)*noise[ax+n*by]+F*noise[bx+n*by])
}
const albedo=new Float32Array(N),scar=new Float32Array(N),height=new Float32Array(N)
for(let j=0;j<n;j++)for(let i=0;i<n;i++){
 const k=i+j*n
 const dx=28*sample(i,j,8)+5*sample(i,j,32)+1.9*sample(i,j,128)
 const dy=15*sample(i+52,j+35,8)+6*sample(i-112,j,32)+1.5*sample(i+7,j,128)
 const x=i+dx,y=j+dy
 const blotch=.43*sample(x,y,4)+.32*sample(x,y,8)+.15*sample(x,y,16)+.1*sample(x,y,32)
 const streak=.53*sample(i,y,8,64)+.31*sample(i,y,16,128)+.16*sample(i,y,32,256)
 const soft=.4*sample(x,y,32)+.25*sample(x,y,64)+.19*sample(x,y,128)+.16*sample(x,y,256)
 const cell=.42*sample(x,y,128)+.28*sample(x,y,256)+.2*sample(i,j,512)+.1*noise[k]
 const vessel=(1-blend(.01,.11,abs(.66*sample(x,y,16,32)+.34*sample(x,y,32,64))))*(.32+.68*blend(-.45,.29,soft))
 albedo[k]=.474+.38*blotch+.17*soft+.114*cell+.13*streak+.026*noise[k]+.072*vessel
 const pores=max(0,noise[k]-.19)*.09
 height[k]=.50+.098*soft+.099*streak+.031*vessel+.118*cell+.058*noise[k]-pores
}
const index=(x,y)=>(x&(n-1))+n*(y&(n-1))
// A shower of small weathered rings with eroded, asymmetric edges.
function whorl(x,y,r,tint){
 let phase=tau*rand(),a=cos(phase),b=sin(phase)
 for(let i=floor(x-1.5*r);i<=x+1.5*r;i++)for(let j=floor(y-1.5*r);j<=y+1.5*r;j++){
   const p=index(i,j),dx=i-x,dy=j-y
   const u=a*dx-b*dy,v=.92*(b*dx+a*dy)
   const q=Math.atan2(v,u),d=sqrt(u*u+v*v)/(r*(1+.079*sin(q*3+phase)+.114*sin(q*5)+.051*noise[p]))
   const rim=1-blend(.12,.29,abs(d-.73))
   const area=1-blend(.39,1.28,d)
   const spot=tint*(.71+.29*sin(phase+q*2.)+.24*noise[p])
   scar[p]=max(scar[p],spot*(.74*rim+.18*area))
   albedo[p]+=.14*area*spot; height[p]+=(.18*rim-.16*area)*spot
 }
}
for(let q=0;q<105;q++){
 const x=rand()*n,y=rand()*n,A=rand(),r=2.6+8.15*rand()**2
 whorl(x,y,r,.45+.55*A)
 for(let k=0;k<3+6*A;k++){
   const p=tau*rand(),d=r*(.89+3.83*rand()**2)
   whorl(x+cos(p)*d,y+sin(p)*d,r*(.16+.34*rand()),.26+rand()*.62)
 }
}
function lineSegment(x,y,alpha,w){
 const r=max(1.85,w*1.42)
 for(let j=floor(y-r);j<=y+r;j++)for(let i=floor(x-r);i<=x+r;i++){
   let d=Math.hypot(i-x,j-y),idx=index(i,j)
   const mark=alpha*(1-blend(w*.25,r,d))
   scar[idx]=max(scar[idx],mark)
   height[idx]-=.013*mark
 }
}
for(let i=0;i<28;i++){
 const x=n*rand(),y=n*rand(),L=24+120*rand()**1.4,tilt=(rand()-.5)*1.4,bend=(rand()-.5)*18
 const cuts=rand()>.71?3:1
 for(let e=0;e<cuts;e++){
   const amount=.34+.55*rand(),w=.69+1.4*rand(),start=rand()*12,spacing=e*(4+rand()*1.2)
   for(let j=0;j<=L;j+=.53){
     const v=j/L,glide=y+spacing+j*tilt+bend*sin(pi*v)
     const force=amount*sqrt(max(0,sin(pi*v)))*(.76+.28*rand())
     lineSegment(x+j+start,glide+.36*rand()+sin(j*.19)*.43,force,w)
   }
 }
}
// Tiny pale flecks and pores remain separated from the broader markings.
for(let i=0;i<4350;i++){
 const x=n*rand(),y=n*rand(),r=.65+rand()**3*1.58
 lineSegment(x,y,.13+.41*rand(),r)
}
const buf=Buffer.alloc(3*N)
for(let i=0;i<N;i++){
 buf[i*3]=Math.round(255*sat(albedo[i]));buf[i*3+1]=Math.round(255*sat(scar[i]));buf[i*3+2]=Math.round(255*sat(height[i]))
}
sharp(buf,{raw:{width:n,height:n,channels:3}}).webp({quality:95,smartSubsample:true,effort:5}).toFile(path.join(__dirname,'plates','cetacea.webp')).then(r=>console.log(r.size+' bytes')).catch(e=>{console.error(e);process.exitCode=1})
