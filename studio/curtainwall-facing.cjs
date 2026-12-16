// Repack the studio's CC0 photos. R = brushed aluminium with shaped
// pressings, mitres, machine-floor vents and panel fasteners. G = runoff.
// B = uncluttered road aggregate; deliberately omit regularly tiled cracks.
const path=require('node:path'), sharp=require('sharp')
const n=1024, count=n*n
async function plate(name){
 const raw=await sharp(path.join(__dirname,name)).resize(n,n).greyscale().raw().toBuffer()
 let mean=0,sq=0
 for(let i=0;i<raw.length;i++){const t=raw[i];mean+=t;sq+=t*t}
 mean/=count
 const sd=Math.sqrt(sq/count-mean*mean)
 return Float32Array.from(raw,t=>Math.tanh((t-mean)/(sd*2)))
}
async function build(){
 const [brush,dirt,road,aggregate]=await Promise.all([
   plate('plates/brushed.webp'),plate('plates/smut.webp'),
   plate('stock/clean_asphalt_1k_Diffuse.src'),plate('stock/asphalt_02_2k_Diffuse.src')
 ])
 const out=new Uint8ClampedArray(count*3)
 const hash=(a,b)=>{const m=Math.sin(a*53.81+b*16.53)*31415.265;return m-Math.floor(m)}
 const dark=(d,lo,hi)=>Math.min(1,Math.max(0,(hi-d)/(hi-lo)))
 const line=(d,s=.84)=>dark(Math.abs(d),s-.7,s+.7)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const p=x+n*y,z=3*p,i=x>>7,j=y>>7
   const u=x%128,v=y%128,a=Math.min(u,127-u),b=Math.min(v,127-v)
   const mood=hash(i+18,j),light=145+mood*19
   const texture=13*brush[p]+9*brush[(x*4%n)+n*(y*3%n)]-9*dirt[p]
   let value=light+texture
   const dx=dark(a,.55,1.25),dy=dark(b,.55,1.25)
   // Wall cassette with a folded and chamfered projecting lip.
   value+=line(v-2.4)*37+line(u-2.1)*18-line(v-125)*17-line(u-124.6)*10
   value*=1-.65*Math.max(dx,dy)
   const hardware=hash(i+50,j*7+11)
   if(hardware<.075&&a>8&&b>34){
     const distance=Math.min(a-8,b-34)
     value=distance<1.4?47:distance<4?179:52+125*line(((v+1)%6)-2,1.52)+36*line(((v+1)%6)-1,.73)
     if(distance>=4&&line(u-63.5,1.65))value=light
   }else if(hardware<.21){
     const d=Math.min(a-13,b-11)
     value+=49*line(d-1.6)-62*line(d)
     if(a>23&&v>23&&v<31)value-=76*line((u%5)-2,1.22)
     if(u>76&&u<106&&v>82&&v<94){
       value=62+69*line((u%3)-1,.55)*line(v-88,4)
     }
   }else if(hardware<.48){
     value+=line(b-11)*dark(14-a,-.5,1)*30-line(b-12.5)*dark(13-a,-.5,1)*33
   }
   const bore=Math.hypot(a-6,b-6)
   value-=65*dark(bore,.89,1.8)-53*dark(bore,.24,.83)
   out[z]=value
   const trails=dirt[((x*3+51)%n)+n*y]
   const grain=aggregate[n*((x*5+y*4)%n)+((y*5+6*x)%n)]
   out[z+1]=128-45*dirt[p]-27*trails+14*road[p]
   out[z+2]=128+66*road[p]+14*aggregate[p]+29*grain
 }
 const raw=sharp(Buffer.from(out.buffer),{raw:{width:n,height:n,channels:3}})
 // Smart subsampling preserves aluminium highlights and avoids false
 // coloured outlines bleeding through to the road channels.
 const record=await raw.clone().webp({quality:94,effort:5,smartSubsample:true}).toFile(path.join(__dirname,'plates','facing.webp'))
 console.log(record)
 const preview=await Promise.all([0,1,2].map(async i=>({input:await raw.clone().extractChannel(i).resize(520).png().toBuffer(),left:i*520,top:0})))
 await sharp({create:{width:1560,height:520,channels:3,background:'#999'}}).composite(preview)
   .jpeg({quality:93}).toFile(path.join(__dirname,'review','curtain','material.jpg'))
}
build().catch(err=>{console.error(err);process.exitCode=1})
