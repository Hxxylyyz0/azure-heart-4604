// Procedural optical plate for the shallows. Red holds bands of translucent
// keratin in polar coordinates. Green holds the epithelium of a flipper,
// blue the convex faces and overlapping margins of bony fish scales.
// No photographs are required. Rebuild with Node.js and sharp.
const sharp=require('sharp'),path=require('path')
const n=1024,N=n*n,pi=Math.PI,tau=2*pi
const {cos,sin,exp,abs,max,min,floor,sqrt,pow}=Math
let seed=73340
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
const m=12,spots=[]
for(let j=0;j<m;j++)for(let i=0;i<m;i++){
 const offset=(j%2)*.42
 spots.push([offset+.25+.63*rand(),.18+.62*rand(),.3+.7*rand(),rand()])
}
const dst=Buffer.alloc(N*3)
for(let j=0;j<n;j++)for(let i=0;i<n;i++){
 const p=i+j*n,u=i/n,v=j/n
 const dx=26*sample(i,j,8)+6*sample(i-35,j+7,32)+1.6*sample(i,j,128)
 const dy=18*sample(i+37,j,8)+3.7*sample(i,j+36,32)+.85*sample(i-47,j,128)
 const broad=.59*sample(i+dx,j+dy,16)+.33*sample(i+dx,j+dy,32)+.19*sample(i,j,128)
 const speck=.36*sample(i,j,64)+.31*sample(i,j,128)+.26*sample(i,j,256)+.21*sample(i,j,512)
 const radial=.49*sample(i+.34*dx,j,64,4)+.29*sample(i+.23*dx,j,128,8)
    +.19*sample(i+.13*dx,j,256,32)+.14*sample(i,j,512,64)
 const age=v+.008*sin(tau*(4*u+v))+.009*cos(tau*(3*v-8*u))+.49*dy/n
 const ridge=sin(19*tau*age)+.58*sin(38*tau*age+.72)+.32*sin(57*tau*age+.43)
 const gold=.47+.166*broad+.358*radial+.132*speck+.06*ridge+.045*noise[p]
 // A mottled border varies in width and colour with age. The mild
 // stagger in offset alternates every row as it does on the real scales.
 const x=(i+.38*dx)/n*m,y=(j+.39*dy)/n*m
 const ix=floor(x),iy=floor(y)
 let near=42,next=42,tone=.5,grit=0,ax=0,ay=0
 for(let b=iy-1;b<=iy+1;b++)for(let a=ix-2;a<=ix+1;a++){
   const dot=spots[(b+m)%m*m+(a+m)%m]
   const rx=a+dot[0]-x,ry=b+dot[1]-y,d=rx*rx+ry*ry
   if(d<near){next=near;near=d;tone=dot[2];grit=dot[3];ax=rx;ay=ry}
   else if(d<next)next=d
 }
 const seam=sqrt(next)-sqrt(near)+.014*speck
 const lip=blend(.004,.084+.029*grit,seam),core=blend(.04,.31,seam)
 const etch=.058*sin(46*sqrt(near)+.77*speck+1.9*broad)
 const fleck=.093*speck+.148*broad+.027*noise[p]+.33*etch
 const skin=.034+lip*(.379+.371*tone+.073*core+.066*ax+fleck)+.052*core
 // Scales have one rounded free edge. Left/right rows meet alternately.
 const lateral=u*24+.033*dx/n+.024*broad
 const vertical=v*16+.042*dy/n+.026*speck
 let top=-2,band=0,dark=0
 for(let a=floor(vertical)-2;a<=floor(vertical)+1;a++){
   const p=lateral+.5*a
   const t=p-floor(p)-.5,d=vertical-a
   const end=sqrt(max(0,1.-3.55*t*t))*.486
   const h=1.13*end-d
   if(h>top&&h<1.16){top=h;dark=t;band=d}
 }
 const blade=blend(.015,.153,1.16-top)
 const face=.395+.172*(1.-top)+.103*cos(dark*pi)+.164*blade+.119*speck
   +.041*noise[p]+.076*sin(17*band+5*dark*dark)
 dst[p*3]=Math.round(255*sat(gold))
 dst[p*3+1]=Math.round(255*sat(skin))
 dst[p*3+2]=Math.round(255*sat(face-.26*(1.-blade)))
}
sharp(dst,{raw:{width:n,height:n,channels:3}}).webp({quality:96,smartSubsample:true,effort:5}).toFile(path.join(__dirname,'plates','scutes.webp')).then(r=>console.log(r.size+' bytes')).catch(e=>{console.error(e);process.exitCode=1})
