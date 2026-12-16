// Material bake for the street, mountain tree and tidal garden in bayFlora.
// Offline. Source maps are the 1K foliage textures distributed with five CC0
// Poly Haven plant models. Names and origins are recorded in the material log.
// Rendering coordinates in this file refer to a 512px reference square.
// Run with node flora-bake.cjs from the studio directory.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const {sin,cos,PI,round,min,max,hypot,atan2,abs,pow,sqrt}=Math
const tau=2*PI
let seed=46004604
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const rr=(a,b)=>a+rnd()*(b-a),pick=a=>a[Math.floor(a.length*rnd())]
const byte=x=>min(255,max(0,round(x)))
const mix=(a,b,x)=>a+(b-a)*x
const raw=async p=>sharp(path.join(__dirname,'stock',p+'.png')).removeAlpha().toColourspace('srgb').resize(1024,1024).raw().toBuffer()
async function cards(){
 const src={}
 for(let [type,id] of Object.entries({small:'tree_small_02_leaves_diff',shrub:'shrub_02_Diffuse',pine:'pine_tree_01_twig_diff',jac:'jacaranda_tree_leaves_diff',grass:'grass_medium_02_Diffuse'})){
  const [data,a]=await Promise.all([raw(id+'_1k'),raw(id.replace('diff','alpha').replace('Diffuse','Alpha')+'_1k')])
  src[type]={data,a}
 }
 // One leaf, pinna or thin branch. Endpoints parameterise the central vein,
 // so the same scan can also be bent along a curved rachis at bake time.
 const shape=(key,x,y,u,v,d,gate=()=>true)=>{
   let len=hypot(u-x,v-y),dx=(u-x)/len,dy=(v-y)/len
   const n=round(len*2),m=round(d*2),raster=Buffer.alloc(n*m*4)
   let avg=0,count=0
   for(let j=0;j<m;j++)for(let i=0;i<n;i++){
     const a=round(2*(x+(u-x)*i/n-dy*(j/m-.5)*d)),b=round(2*(y+(v-y)*i/n+dx*(j/m-.5)*d))
     if(a<0||a>=1024||b<0||b>=1024||!gate(a*.5,b*.5))continue
     const p=3*(a+b*1024),k=4*(i+j*n)
     const {data, a:mask}=src[key]
     if(mask[p]<10)continue
     for(let c=0;c<3;c++)raster[k+c]=data[p+c]
     raster[k+3]=mask[p]
     avg+=(data[p]*.236+data[p+1]*.68+data[p+2]*.084)*mask[p]
     count+=mask[p]
   }
   const mean=avg/count
   return {n,m,raster,mean}
 }
 return {
   oval:[
     shape('small',119,184,23,204,46,(x,y)=>y<215&&y>156),
     shape('small',218,291,126,295,52,(x,y)=>y>266&&y<322),
     shape('small',348,110,279,85,40,(x,y)=>x>277&&x<347&&y<123&&y>61),
     shape('small',355,143,431,101,48,(x,y)=>x>359&&y<160&&y>81),
     shape('small',357,213,445,190,37,(x,y)=>x>361&&y>168&&y<224),
     shape('small',351,240,282,241,42,(x,y)=>x>281&&x<349&&y>218&&y<264)
   ],
   willow:[
     shape('shrub',135,436,113,140,67,(x,y)=>x>84&&x<150),
     shape('shrub',292,428,290,158,61,(x,y)=>x>260&&x<323&&abs(x-292)<.33*min(y-149,438-y)+6),
     shape('shrub',396,421,348,183,50,(x,y)=>x>339&&x<409),
     shape('shrub',475,423,423,179,40,(x,y)=>x>420&&x<482)
   ],
   needles:[shape('pine',67,228,64,14,111,(x,y)=>y>12&&y<228&&x<117),shape('pine',334,242,485,214,88,(x,y)=>y>174&&y<267&&x<490&&x>335)],
   fern:[shape('jac',75,139,507,123,242,(x,y)=>x>181||y<163||y<164+(x-150)*.84),shape('jac',511,405,110,396,205,(x,y)=>y>341||x>208)],
   blades:[shape('grass',401,496,386,88,44,(x,y)=>x>365&&x<413),shape('grass',463,331,488,55,26),shape('grass',212,449,222,118,21,(x,y)=>x>201&&x<235)]
 }
}
async function make(){
const atlasSize=2048,cell=atlasSize/4,S=2
const lib=await cards()
const final=Buffer.alloc(atlasSize*atlasSize*4)
for(let id=0;id<16;id++){
 if(id===5)continue
 const W=(id===4?1024:512)*S,H=512*S
 const tile=Buffer.alloc(W*H*4)
 // Tone is baked in two bands. Each branch darkens its undersides while
 // leaving pale tips. The shader adds current solar direction and sky colour.
 function paint(x,y,r,g,b,a=255){
   if(x<3||x>=W-3||y<3||y>=H-3||a<8)return
   const p=(y*W+x)*4
   const f=a/255,k=tile[p+3]/255*(1-f),d=1/(f+k)
   tile[p]=byte((r*f+tile[p]*k)*d);tile[p+1]=byte((g*f+tile[p+1]*k)*d)
   tile[p+2]=byte((b*f+tile[p+2]*k)*d);tile[p+3]=byte(255*(f+k))
 }
 function stem(x,y,u,v,d,r=91,g=81,b=45){
   const dx=u-x,dy=v-y,n=round(max(abs(dx),abs(dy))*S)+1
   for(let i=0;i<=n;i++){
     const f=i/n,w=max(.49,d*S*(1.-f*.65)*.5)
     const X=round(mix(x,u,f)*S),Y=round(mix(y,v,f)*S)
     const lo=-Math.ceil(w),hi=-lo
     for(let j=lo;j<=hi;j++)for(let k=lo;k<=hi;k++)if(j*j+k*k<=w*w+.36){
       const shade=(.66+.34*f)*(1-.17*j/w)
       paint(X+j,Y+k,r*shade,g*shade,b*shade)
     }
   }
 }
 function put(shape,x,y,a,l,d,tint=[93,145,85],light=1,bend=0,flip=false){
   const {raster,n,m,mean}=shape,ex=cos(a),ey=sin(a)
   x*=S;y*=S;l*=S;d*=S;bend*=S
   const maxSide=d*.5+abs(bend)+1
   const x0=max(0,Math.floor(min(x,x+l*ex)-maxSide*abs(ey)-1)),x1=min(W,Math.ceil(max(x,x+l*ex)+maxSide*abs(ey)+1))
   const y0=max(0,Math.floor(min(y,y+l*ey)-maxSide*abs(ex)-1)),y1=min(H,Math.ceil(max(y,y+l*ey)+maxSide*abs(ex)+1))
   for(let Y=y0;Y<y1;Y++)for(let X=x0;X<x1;X++){
     const t=((X-x)*ex+(Y-y)*ey)/l
     if(t<0||t>=1)continue
     const across=(((Y-y)*ex-(X-x)*ey)-bend*t*t)/d
     const v=.5+(flip?-across:across)
     if(v<0||v>=1)continue
     const p=(Math.floor(t*n)+Math.floor(v*m)*n)*4
     const alpha=raster[p+3]
     if(alpha===0)continue
     const luminance=raster[p]*.236+raster[p+1]*.68+raster[p+2]*.084
     const value=(luminance/mean-.5)*1.14+.43
     const lambert=max(.26,value)*light*(.81+.28*t)*(.965+.21*across)
     paint(X,Y,tint[0]*lambert,tint[1]*lambert,tint[2]*lambert,alpha)
   }
 }
 const choose=(a,b,p=.5)=>rnd()<p?a:b
 const olive=[[78,126,66],[109,146,92],[91,127,61],[116,148,76],[64,113,68]]
 const dark=[[56,99,77],[68,116,69],[84,116,57],[54,113,83],[107,132,59]]
 const fresh=[[104,149,79],[112,148,69],[159,172,87],[98,158,70]]
 function twig(x,y,a,l,n,light,kind=0,bend=.1){
    const endpoint=[x+l*cos(a),y+l*sin(a)]
    const colors=kind===2?[[255,210,183],[238,167,156],[193,97,122],[216,139,143]]:kind===1?dark:olive
    stem(x,y,...endpoint,l*.038,84,77,43)
    let w=rr(.7,1.1),bias=rr(-.22,.22)
    for(let i=0;i<n;i++){
      const t=(i+1)/(n+1),s=i%2?1:-1
      const u=mix(x,endpoint[0],t),v=mix(y,endpoint[1],t)
      const e=a+s*(rr(.54,1.38)-.36*t)+bias
      let r=l*(.26+rr(.05,.38))*(1-t*.32),d=r*rr(.26,.58)*w
      const spec=kind===1?lib.willow:lib.oval
      const lum=light*rr(.69,1.15)*(.76+.35*t)
      put(pick(spec),u,v,e,r,d,pick(colors),lum,bend*r*s,rnd()<.5)
    }
    put(pick(kind===1?lib.willow:lib.oval),...endpoint,a+rr(-.14,.14),l*.33,l*(kind===1?.074:.173),pick(colors),light*1.14)
 }
 function broad(type=0){
   let nodes=[]
   for(let i=0;i<66;i++){
     const a=i*2.3999632+rr(-.18,.18),r=rr(.1,1.07)**.63
     const x=249+cos(a)*r*(175+16*sin(a*5+1.31*id)+17*cos(a*3)),y=242+sin(a)*r*151
     const reach=rr(.75,1.3)*(1.-r*.16)
     const light=.38+.77*max(0.,(.5-y/512)*1.13+.54)+.16*cos(a)-.09*r
     nodes.push({a,r,x,y,reach,light})
   }
   nodes.sort((a,b)=>b.y-a.y)
   for(const {x,y,reach,a,r,light} of nodes){
     const q=rr(-.49,.49)
     stem(248+cos(a)*r*99,391+sin(a)*r*66,x,y,4.1*reach)
   }
   for(const {x,y,reach,a,r,light} of nodes){
     const q=rr(-.49,.49)
     const k=type===2&&rnd()<.82?2:type===1?1:rnd()<.21?1:0
     for(let j=0;j<10;j++){
        let angle=.26*a+j*2.3999632
        const dx=rr(5,38)*cos(angle),dy=rr(4,38)*sin(angle)
        const h=light*(1.22-.55*dy/38)*rr(.88,1.29)
        twig(x+dx*.41,y+dy*.41,angle+.39*cos(a*3)+q,rr(18,45)*reach,rr(8,13)|0,h,k)
     }
   }
 }
 function pine(){
   stem(260,446,254,42,8)
   for(let j=0;j<78;j++){
     const u=j/78,q=1.-u,y=106+q*277,x=254+rr(-6,6),side=j%2?1:-1
     const width=(51+111*pow(q,.64))*rr(.61,1.09)
     const a=-PI/2+side*(1.34+q*.52+rr(-.46,.37))
     const X=x+cos(a)*width,Y=y+sin(a)*width
     stem(x,y,X,Y,rr(2,5))
     for(let t=0;t<16;t++){
        let r=t/18,xc=mix(x,X,r),yc=mix(y,Y,r),e=a+rr(.09,.98)*side*(t%2===0?1:-1)
        const l=(1.-.48*r)*rr(64,125)
        put(pick(lib.needles),xc,yc,e,l,l*.44,pick(dark),rr(.63,1.46)*(1.22-q*.41),l*.12*side)
     }
   }
 }
 function palm(){
   stem(2,256,1008,256,14,192,171,73)
   for(let k=0;k<75;k++){
     const u=k/75,x=3+951*u
     for(let side of [-1,1]){
       let reach=(.035+.964*pow(abs(sin(PI*u)),.77))*rr(.79,1.08),l=reach*246+32
       const dx=min(1011-x,reach*112+68+rr(-24,26))
       let e=atan2(side*(l*.79),dx)
       put(pick(lib.willow),x,256+rr(-7,7),e,hypot(dx,l*.79),rr(12,32),pick(fresh),rr(.71,1.16),-rr(.065,.141)*side*l,k%3===0)
     }
   }
 }
 function tuft(type){
    for(let i=0;i<121;i++){
      const x=rr(51,461),t=(x-256)/256,w=1-.61*t*t
      const l=rr(.31,.97)*w*404,d=rr(9,19)
      const a=-PI*.5+t*.39+rr(-.41,.41)
      let tint=type?pick(fresh):pick(dark)
      if(rnd()<.21)tint=[185,176,94]
      put(type?pick(lib.willow):pick(lib.blades),x,508,a,l,type?l*rr(.14,.26):d,tint,rr(.56,1.16),t*l*.09)
    }
 }
 function bunch(type){
   let n=type===0?27:type===1?23:19
   for(let i=0;i<n;i++){
     const a=i*2.3999632+rr(-.28,.28),l=rr(89,196)*(1+.092*sin(a*4))
     const dx=rr(-37,37),dy=rr(-32,32),x=256+dx,y=256+dy
     stem(256,256,x+.68*l*cos(a),y+.68*l*sin(a),rr(.9,4.1),85,134,113)
     if(type===2)put(pick(lib.fern),x,y,a,l*1.13,l*rr(.36,.61),pick(olive),rr(.81,1.41),l*.091)
     else twig(x,y,a,l*.88,rr(7,12)|0,rr(.79,1.61),type)
   }
 }
 function vine(){
   for(let i=0;i<9;i++){
     const x=rr(85,424),d=rr(.48,1.)*440
     let px=256,py=4
     for(let j=1;j<=17;j++){
       let t=j/17,u=mix(256,x,sqrt(t))+6*sin(t*8+i),v=t*d
       stem(px,py,u,v,rr(1.5,2.8));px=u;py=v
       let side=j%2===0?1:-1,a=PI/2+rr(.27,.8)*side
       put(pick(lib.willow),u,v,a,rr(50,116)*(1.-t*.41),rr(12,29),pick(olive),rr(.81,1.22))
     }
   }
 }
 switch(id){
   case 0:case 1:case 2:broad(id);break
   case 3:pine();break
   case 4:palm();break
   case 6:tuft(0);break
   case 7:tuft(1);break
   case 8:case 9:case 10:bunch(id-8);break
   case 11:put(lib.fern[0],255,507,-PI/2,500,416,[102,159,80],1.12);break
   case 12:vine();break
   case 13:put(lib.willow[1],258,511,-PI/2,500,480,[133,186,121],1.17);break
   case 14:for(let i=-2;i<=2;i++)put(pick(lib.fern),254,502,-PI*.5+i*.42,rr(282,469),rr(115,216),pick(fresh),rr(.74,1.12));break
   case 15:put(lib.willow[3],256,508,-PI/2,481,321,[135,158,101],1.34);break
 }
 // Area-preserving minification of thin pinnae followed by bleed into the
 // transparent gutter for trilinear sampling, especially along the horizon.
 let raw={width:W,height:H,channels:4}
 let image=await sharp(tile,{raw}).resize(W/S,H/S,{kernel:'lanczos3'}).raw().toBuffer()
 const w=W/S,h=H/S
 let content=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const inpos=(w*y+x)*4,offset=(atlasSize*((id>>2)*cell+y)+(id%4)*cell+x)*4
   const boundary=Math.min(x,y,w-1-x,h-1-y)
   if(image[inpos+3]>10){
     image.copy(final,offset,inpos,inpos+3)
     let opacity=min(255,image[inpos+3]*(id<4?1.15:1.47))
     final[offset+3]=byte(opacity*min(1,boundary/(id===3?29:id===4?14:3)))
     content+=opacity/255
   }else{
     let r=0,g=0,b=0,c=0
     for(let j=max(0,y-3);j<=min(h-1,y+3);j++)for(let i=max(0,x-3);i<=min(w-1,x+3);i++){
       const k=(j*w+i)*4
       if(image[k+3]>85){r+=image[k];g+=image[k+1];b+=image[k+2];c++}
     }
     final[offset]=c?byte(r/c):83;final[offset+1]=c?byte(g/c):119;final[offset+2]=c?byte(b/c):67
   }
 }
 console.log('cover',id,Math.round(content/(w*h)*1000)/10)
}
const output=path.join(__dirname,'plates','canopies.webp')
const stats=await sharp(final,{raw:{width:atlasSize,height:atlasSize,channels:4}}).webp({quality:90,alphaQuality:91,effort:5,smartSubsample:true}).toFile(output)
console.log('flora',stats.size)
}
make().catch(e=>{console.error(e);process.exitCode=1})
