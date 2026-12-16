// Bake reusable, periodic ocean fields. No photograph is painted onto the water.
// Run with node oceanphoto-plates.cjs in studio. Only the build step requires Sharp.
// Pixel axes are (+x, -z), since the runtime texture loader flips WebP rows.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const {PI,exp,hypot,cos,sin,min,max,log,sqrt,abs,round,floor}=Math
const N=1024,NN=N*N,mask=N-1,TAU=2*PI
let seed=46040731
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed+.5)/4294967296}
const remap=(x,a=0,b=1)=>min(1,max(0,(x-a)/(b-a)))
const byte=n=>round(255*remap(n))
const field=()=>new Float32Array(NN)
const reverse=new Uint16Array(N)
for(let i=1;i<N;i++)reverse[i]=(reverse[i>>1]>>1)|((i&1)*(N>>1))
const ct=Array.from({length:N>>1},(_,i)=>cos(TAU*i/N)),st=Array.from({length:N>>1},(_,i)=>sin(TAU*i/N))
function ifft(v,w,start,stride){
 for(let i=0;i<N;i++)if(i<reverse[i]){
  const a=start+i*stride,b=start+reverse[i]*stride
  let tmp=v[a];v[a]=v[b];v[b]=tmp
  tmp=w[a];w[a]=w[b];w[b]=tmp
 }
 for(let h=1;h<N;h*=2){
  for(let b=0;b<N;b+=h*2){
   for(let i=0;i<h;i++){
    const j=i*N/(2*h),a=start+stride*(b+i),d=a+stride*h
    const u=v[d]*ct[j]-w[d]*st[j],q=v[d]*st[j]+w[d]*ct[j]
    v[d]=v[a]-u;v[a]+=u;w[d]=w[a]-q;w[a]+=q
   }
  }
 }
}
function normalize(r){
 let s=0
 for(let v of r)s+=v*v
 const inv=sqrt(NN/s)
 for(let i=0;i<NN;i++)r[i]*=inv
 return r
}
function spectrum(weight){
 const r=field(),im=field()
 // Conjugate symmetry gives a real sample in space. Nyquist terms suppressed.
 for(let j=0;j<N/2;j++)for(let i=j?-N/2+1:1;i<N/2;i++){
  const delta=hypot(i,j),w=weight(delta,i/delta,j/delta)
  if(w<1e-11)continue
  const a=j*N+(i&mask),b=((-j)&mask)*N+((-i)&mask),q=TAU*rnd(),v=w*sqrt(-2*log(rnd()))
  r[a]=r[b]=v*cos(q);im[a]=v*sin(q);im[b]=-im[a]
 }
 for(let i=0;i<N;i++)ifft(r,im,i*N,1)
 for(let i=0;i<N;i++)ifft(r,im,i,N)
 return normalize(r)
}
const addr=(x,y)=>(x&mask)+((y&mask)<<10)
function fetch(img,x,y){
 const i=floor(x),j=floor(y),fx=x-i,fy=y-j
 return (1-fy)*((1-fx)*img[addr(i,j)]+fx*img[addr(i+1,j)])+fy*((1-fx)*img[addr(i,j+1)]+fx*img[addr(i+1,j+1)])
}
function waves(){
 const H=spectrum((k,x,y)=>{
  const wind=.084*x+.996*y,spread=abs(wind)**(5.1/(1+.006*k))
  const reflected=.052*abs(.818*x+.575*y)**4
  const capillary=exp(-.5*(k/156)**2)
  const peak=1+1.14*exp(-.5*((k-16.2)/2.7)**2)
  return peak*capillary*exp(-.67*(12/k)**4)*sqrt(.007+spread+reflected)/(k*k)
 })
 const gx=field(),gz=field(),fold=field()
 for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){
  gx[i]=H[addr(x+1,y)]-H[addr(x-1,y)]
  gz[i]=H[addr(x,y+1)]-H[addr(x,y-1)]
  fold[i]=4*H[i]-H[addr(x-3,y)]-H[addr(x+3,y)]-H[addr(x,y-3)]-H[addr(x,y+3)]
 }
 normalize(gx);normalize(gz);normalize(fold)
 const data=Buffer.alloc(NN*3)
 for(let i=0;i<NN;i++){
  const chop=1+.11*H[i]+.068*fold[i]
  data[3*i]=byte(.5+.139*gx[i]*chop)
  data[3*i+1]=byte(.5+.139*gz[i]*chop)
  data[3*i+2]=byte(.5+.118*H[i]+.072*fold[i])
 }
 return data
}
function bubbles(cells){
 const points=Array.from({length:2*cells*cells},()=>.033+.934*rnd())
 const scale=cells/N
 return (x,y)=>{
  x*=scale;y*=scale
  let a=8,b=8
  const ix=floor(x),iy=floor(y)
  for(let j=iy-1;j<=iy+1;j++)for(let i=ix-1;i<=ix+1;i++){
   const k=2*((i%cells+cells)%cells+cells*((j%cells+cells)%cells))
   const dx=x-i-points[k],dy=y-j-points[k+1],d=dx*dx+dy*dy
   if(d<a){b=a;a=d}else b=min(d,b)
  }
  return exp(-8*(sqrt(b)-sqrt(a)))
 }
}
function foam(){
 // Multiple generations of breaking wash. Each tide deforms older foam into
 // filaments. Voronoi interfaces only model the smallest surviving cells.
 const vortex=()=>spectrum(k=>exp(-.5*((5.1/k)**4+(k/92)**2))*k**-1.96)
 const u=vortex(),v=vortex()
 const clouds=spectrum((k,x,y)=>exp(-.5*(3/k)**4)*k**-1.27*(.24+abs(y)))
 const broken=spectrum(k=>exp(-.5*(25/k)**4)*k**-1.23)
 const cells=bubbles(48),pores=bubbles(128),fine=bubbles(256)
 const data=Buffer.alloc(NN*3)
 for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){
  let px=x,py=y
  for(let j=0;j<8;j++){
   const w=.77+.46*j/7
   const a=fetch(u,px,py),b=fetch(v,px,py)
   px+=w*(7*a+1.37*b);py+=w*(5*b-1.37*a)
  }
  const x0=px+2.5*broken[i],y0=py+1.9*broken[(i+658544)&(NN-1)]
  const age=.69*fetch(clouds,px,py)+.31*clouds[i]
  const fractal=.25*age+.51*fetch(broken,x0,y0)+.24*broken[i]
  const froth=cells(px,py),film=pores(px*.73+x*.27,py*.73+y*.27)
  const grains=fine(x0*.51+x*.49,y0*.51+y*.49)
  const d=(.36*froth+.36*film+.28*grains)
  const spread=remap(.39+.5*fractal+.12*age+.61*(d-.24))
  data[i*3]=byte(spread)
  data[i*3+1]=byte(.04+.94*d+.14*fractal+.16*rnd())
  data[i*3+2]=byte(.48+.224*age+.048*fractal)
 }
 return data
}
async function bake(){
 const plates=path.join(__dirname,'plates')
 fs.mkdirSync(plates,{recursive:true})
 for(const [name,src,q] of [['water',waves,94],['foam',foam,89]]){
  const info=await sharp(src(),{raw:{width:N,height:N,channels:3}}).webp({quality:q,smartSubsample:true,effort:6}).toFile(path.join(plates,name+'.webp'))
  console.log(name,info.width,info.height,info.size)
 }
}
bake().catch(e=>{console.error(e);process.exitCode=1})
