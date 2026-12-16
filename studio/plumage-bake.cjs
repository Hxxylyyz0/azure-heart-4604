// Original flight-feather field. R is the vane, G the body contour
// feathers, B the down/barb height. No external pictures are used.
const sharp=require('sharp'),path=require('path')
const W=512,H=512,n=W*H
const {sin,cos,sqrt,abs,max,min,exp,floor,PI}=Math
let state=460402
function random(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
const sat=x=>max(0,min(1,x))
function smooth(a,b,x){const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
const small=Float32Array.from({length:n},()=>random()-.5)
function field(u,v,R,C){
 const i=floor(u*=R),j=floor(v*=C),x=u-i,y=v-j
 const l=i&(R-1),r=(i+1)&(R-1),b=j&(C-1),t=(j+1)&(C-1)
 return (1-y)*((1-x)*small[l+b*W]+x*small[r+b*W])+y*((1-x)*small[l+t*W]+x*small[r+t*W])
}
const buf=Buffer.alloc(W*H*3)
for(let j=0;j<H;j++)for(let i=0;i<W;i++){
 const u=i/W,v=j/H,x=2*u-1,d=abs(x),track=v-.244*d+.051*d*d+.011*sin(v*10)*x
 const barbs=field(u,track,4,128),silk=field(u,track,8,256)
 const scratch=field(u,track,4,64)
 const groove=sin(916*track+2.16*barbs+1.43*scratch)
 const roots=1-smooth(.002,.031,abs(x-.009*sin(v*9)))
 const fibers=.092*groove+.216*barbs+.174*silk+.163*scratch
 const shade=.509+.146*v-.25*d+fibers+roots*.178
 const branch=field(u,v,16,16),fluff=field(u,v,64,64)
 const glint=field(u,v,128,128)
 const m=u+field(u,v,8,8)*.012+.0023*glint
 const h=v+field(u,v,8,8)*.016+.0027*fluff
 let tip=0,lift=0
 for(let k=0;k<2;k++){
   const tx=m*8+.5*k,ty=h*8+.5*k
   const d=abs(tx-floor(tx)-.5)
   const t=ty-floor(ty)
   const edge=t-.79+d*d*2
   const a=1-smooth(.012,.098,abs(edge))
   const q=1-smooth(.049,.284,abs(edge+.126))
   tip=max(tip,a);lift=max(lift,q)
 }
 const contour=.48+.12*lift-.26*tip+.197*branch+.171*fluff+.137*glint
 const fine=field(u,v-.113*cos(2*PI*u),128,256)
 const down=.513+.316*fine+.238*fluff+.036*groove+.293*small[j*W+i]
 const p=(i+j*W)*3
 buf[p]=Math.round(255*sat(shade));buf[p+1]=Math.round(255*sat(contour));buf[p+2]=Math.round(255*sat(down))
}
sharp(buf,{raw:{width:W,height:H,channels:3}}).webp({quality:93,smartSubsample:true,effort:5}).toFile(path.join(__dirname,'plates','plumage.webp')).then(r=>console.log(r.size+' bytes')).catch(e=>{console.error(e);process.exitCode=1})
