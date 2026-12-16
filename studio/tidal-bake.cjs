// CC0 surveys by Rob Tuytel, Poly Haven. These tiles span two metres.
// Last column models the radial septa and mouths of a live polyp colony.
// The browser expands the eight cells into independently filtered layers.
const sharp=require('sharp'),fs=require('node:fs')
const N=640,W=N*4,H=N*2,cl=x=>Math.max(0,Math.min(255,Math.round(x)))
const out=Buffer.alloc(W*H*3)
let key=22438421
function noise(){key=(Math.imul(key,1664525)+1013904223)>>>0;return key/4294967296}
function at(i,x,y){return 3*(W*((i>>2)*N+y)+(i&3)*N+x)}
async function load(id,k){
 const path='stock/'+id+'_1k_'+k+'.src'
 const pixels=await sharp(path).toColourspace('srgb').resize(N,N).removeAlpha().raw().toBuffer()
 const avg=[0,0,0],sd=[0,0,0]
 for(let j=0;j<pixels.length;j++){avg[j%3]+=pixels[j];sd[j%3]+=pixels[j]**2}
 for(let j=0;j<3;j++){avg[j]/=N*N;sd[j]=Math.sqrt(sd[j]/(N*N)-avg[j]**2)}
 return (k,j=0)=>(pixels[3*k+j]-avg[j])/Math.max(1,sd[j])
}
async function coast(id,n){
 const [rgb,gl,r,h]=await Promise.all(['Diffuse','nor_gl','Rough','Displacement'].map(k=>load(id,k)))
 for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k++){
   const o=at(n,x,y),s=at(n+4,x,y),a=h(k)
   const l=.197*rgb(k)+.704*rgb(k,1)+.099*rgb(k,2)
   for(let j=0;j<3;j++)out[o+j]=cl(128+35*rgb(k,j)+7*l+6*a)
   for(let j=0;j<2;j++)out[s+j]=cl(128+37*gl(k,j))
   out[s+2]=cl(128+29*a-12*r(k))
 }
}
function polyp(){
 const M=24,m=M*M,p=Array.from({length:m},(_,i)=>[.18+.66*noise(),.18+.66*noise(),noise(),Math.round(13+10*noise())])
 const relief=new Float32Array(N*N)
 const p2=Math.PI*2
 for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k++){
  const a=x*p2/N,b=y*p2/N
  const u=x*M/N+.082*Math.sin(5*a+2*b)+.045*Math.cos(11*b+6*a)
  const v=y*M/N+.131*Math.cos(6*b-3*a)+.032*Math.sin(17*a-6*b)
  const i=Math.floor(u),j=Math.floor(v)
  let d1=6,d2=6,alpha=0,t=0,n=0
  for(let I=i-1;I<=i+1;I++)for(let J=j-1;J<=j+1;J++){
    const [X,Y,tint,rays]=p[((I+M)%M)+((J+M)%M)*M]
    const dx=u-X-I,dy=v-Y-J,ds=dx*dx+dy*dy
    if(ds<d1){d2=d1;d1=ds;alpha=Math.atan2(dy,dx);t=tint;n=rays}
    else if(ds<d2)d2=ds
  }
  const o=at(3,x,y),r=Math.sqrt(d1),gap=Math.sqrt(d2)-r
  const rim=Math.exp(-gap*gap*24),lip=Math.exp(-((r-.188)**2)*102)
  const mouth=Math.exp(-r*r*86),pore=noise()-.5
  const ribs=Math.sin(n*alpha+1.68*t+.76*r)*Math.min(1,5*r)
  const rise=.64*rim-.57*mouth+.29*lip+.16*ribs+.13*pore
  relief[k]=rise
  out[o]=cl(87+96*rise+59*t+25*pore)
  out[o+1]=cl(90+88*rise+48*t+25*pore)
  out[o+2]=cl(74+127*rise+54*t+29*pore)
 }
 for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k++){
  const o=at(7,x,y)
  out[o]=cl(128+151*(relief[(x+N-1)%N+y*N]-relief[(x+1)%N+y*N]))
  out[o+1]=cl(128+151*(relief[x+((y+1)%N)*N]-relief[x+((y+N-1)%N)*N]))
  out[o+2]=cl(97+151*relief[k])
 }
}
async function make(){
 process.chdir(__dirname)
 for(const [i,id] of ['coral_ground_02','coral_gravel','coral_mud_01'].entries())await coast(id,i)
 polyp()
 const f='plates/tidal.webp'
 const r=await sharp(out,{raw:{width:W,height:H,channels:3}}).webp({quality:89,smartSubsample:true,effort:5}).toFile(f+'.tmp')
 fs.renameSync(f+'.tmp',f)
 console.log(r)
}
make().catch(e=>{console.error(e);process.exitCode=1})
