// Build-time room cards for the independent, offline WebGL renderer.
// Input directory contains 2K equirectangular RGBE maps, e.g.
// https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/lebombo_2k.hdr.
// All room maps from https://polyhaven.com (CC0). See the source list in the guide.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
function radiance(file){
 const buf=fs.readFileSync(file)
 const head=buf.subarray(0,1000).toString('ascii').match(/-Y (\d+) \+X (\d+)\s*?\n/)
 if(!head)throw Error('Expected Y- X+ Radiance environment')
 const w=+head[2],h=+head[1]
 let off=head.index+head[0].length,row=new Uint8Array(4*w)
 const power=new Float32Array(256)
 for(let i=1;i<256;i++)power[i]=2**(i-136)
 const rgba=new Float32Array(w*h*3),samples=[]
 let maximum=0,sx=0,sy=0
 for(let y=0;y<h;y++){
   if(buf[off]!==2||buf[off+1]!==2||buf.readUInt16BE(off+2)!==w)throw Error('incompatible scanline')
   off+=4
   for(let c=0;c<4;c++){
     for(let j=c*w;j<(c+1)*w;){
       const len=buf[off++]
       if(len>128){row.fill(buf[off++],j,j+len-128);j+=len-128}
       else{if(!len)throw Error('invalid length');row.set(buf.subarray(off,off+len),j);off+=len;j+=len}
     }
   }
   for(let x=0;x<w;x++){
     const s=power[row[x+3*w]],k=y*w+x
     rgba[3*k]=row[x]*s;rgba[3*k+1]=row[x+w]*s;rgba[3*k+2]=row[x+2*w]*s
     const L=(.2126*row[x]+.7152*row[x+w]+.0722*row[x+2*w])*s
     if(L>maximum){maximum=L;sx=x;sy=y}
     if(k%139===7)samples.push(L)
   }
 }
 samples.sort((a,b)=>a-b)
 const mid=Math.max(.00001,samples[samples.length>>1])
 const r=1.0/mid
 for(let i=0;i<rgba.length;i++)rgba[i]*=r
 return {w,h,rgba}
}
const inputs=path.resolve(process.argv[2]||path.join(__dirname,'review/curtain'))
const local=name=>path.join(inputs,name+'.hdr')
const td=process.argv[3]==='stage'?inputs:path.join(__dirname,'plates')
function review(){
 const ids=fs.readdirSync(inputs).filter(name=>name.endsWith('.hdr')).map(v=>v.slice(0,-4))
 const raw=Buffer.alloc(1024*128*Math.ceil(ids.length/2)*3)
 for(const [i,name] of ids.entries()){
   const {w,h,rgba}=radiance(local(name))
   for(let x=0;x<512;x++)for(let y=0;y<128;y++){
    let p=(x*4+w*(y*4+256))*3,q=((x+(i%2)*512)+1024*(y+128*(i>>1)))*3
    for(let c=0;c<3;c++){
      let v=rgba[p+c];raw[q+c]=Math.round(255*Math.sqrt(v/(2.6+v)))
    }
   }
   console.log(i,name)
 }
 return sharp(raw,{raw:{width:1024,height:128*Math.ceil(ids.length/2),channels:3}}).jpeg({quality:91}).toFile(path.join(inputs,'orientation.jpg'))
}

const roomTypes=[
 // [texture, angle in turns, virtual room aspect, lens height, depth and gain]
 ['poly_haven_studio',.096,1.29,.52,.61,1.26],
 ['newman_lobby',.707,.87,.52,.48,1.12],
 ['poly_haven_studio',.82,1.14,.5,.48,1.61],
 ['small_empty_room_3',.221,1.23,.46,.65,1.10],
 ['comfy_cafe',.339,.93,.54,.52,.98],
 ['kiara_interior',.094,1.04,.48,.52,1.02],
 ['poly_haven_studio',.531,.93,.52,.58,1.1],
 ['comfy_cafe',.61,.86,.56,.49,1.07],
 ['colorful_studio',.51,1.40,.57,.59,1.33],
 ['unfinished_office',.244,1.09,.48,.56,.88],
 ['small_empty_room_3',.514,1.28,.49,.42,1.13],
 ['cayley_interior',.143,1.13,.52,.56,1.19],
 ['glasshouse_interior',.844,1.13,.46,.66,.77],
 ['poly_haven_studio',.282,1.63,.6,.32,1.19],
 ['colorful_studio',.211,1.32,.43,.48,1.16],
 ['unfinished_office',.734,1.13,.47,.54,.92],
 ['anniversary_lounge',.85,1.24,.46,.52,1.04],
 ['newman_lobby',.58,.98,.44,.34,.94],
 // Homes and hospitality suites
 ['kiara_interior',.623,1.17,.48,.64,1.02],
 ['hotel_room',.192,1.05,.5,.56,.89],
 ['comfy_cafe',.118,1.06,.51,.47,1.0],
 ['lebombo',.392,1.10,.57,.54,.98],
 ['cayley_interior',.094,.86,.48,.62,1.09],
 ['kiara_interior',.933,1.12,.47,.52,1.25],
 ['hotel_room',.834,.91,.52,.58,1.02],
 ['comfy_cafe',.899,1.02,.51,.59,.98],
 ['anniversary_lounge',.403,1.08,.49,.52,.89],
 ['relax_inn_seaview_suite',.235,1.08,.53,.59,1.1],
 ['relax_inn_seaview_suite',.752,1.11,.48,.54,1.05],
 ['glasshouse_interior',.182,1.36,.56,.54,.77],
 ['colorful_studio',.784,1.37,.56,.43,1.1],
 ['kiara_interior',.25,1.22,.56,.54,.98],
 ['small_empty_room_3',.49,1.33,.59,.52,1.08],
 ['hotel_room',.365,1.18,.54,.52,1.05],
 ['anniversary_lounge',.968,1.24,.45,.52,1.0],
 ['relax_inn_seaview_suite',.607,1.26,.47,.46,.99]
]
// Reproject the interior of a finite room from the panorama's nodal
// viewpoint to a virtual vantage outside the front window. The runtime
// caster solves the actual view ray and addresses this map at the hit.
// Normalised image-space daylight apertures in the original panoramic
// images. The alpha channel preserves the separation between outside
// sunlight and practical interior lamps when the city clock reaches night.
const views={
 anniversary_lounge:[[79,12,172,92],[226,7,349,82]],
 cayley_interior:[[99,29,169,84],[174,17,319,113]],
 glasshouse_interior:[[4,30,392,84],[429,12,507,89]],
 hotel_room:[[244,4,382,106]],
 kiara_interior:[[183,23,256,102],[280,8,392,65]],
 lebombo:[[263,18,387,105]],
 poly_haven_studio:[[0,12,130,87],[141,19,226,85],[391,21,462,91],[497,13,512,86]],
 relax_inn_seaview_suite:[[262,21,357,101]],
 small_empty_room_3:[[239,12,325,111]],
 unfinished_office:[[272,24,343,103]]
}
function exposure(boxes,x,y){
 let cover=0
 if(boxes)for(const box of boxes){
  const k=Math.min(x-box[0],box[2]-x,y-box[1],box[3]-y)
  cover=Math.max(cover,Math.min(1,.64+k/13))
 }
 return 255-Math.round(cover*229)
}
async function assemble(){
 const size=384, side=size*6, margin=5, raw=Buffer.alloc(side*side*4)
 const clamp=(v,l,h)=>Math.min(h,Math.max(l,v))
 for(const name of new Set(roomTypes.map(row=>row[0]))){
   const {w,h,rgba}=radiance(local(name))
   for(const [i,[file,az,wide,height,deep,gain]] of roomTypes.entries()){
     if(file!==name)continue
     const biasX=size*(i%6),biasY=size*Math.floor(i/6)
     for(let y=0;y<size;y++)for(let x=0;x<size;x++){
       const u=clamp((x+.5-margin)/(size-2*margin)*2-1,-1,1),v=clamp(1-(y+.5-margin)/(size-2*margin)*2,-1,1)
       const d=1/Math.max(.5,Math.abs(u),Math.abs(v))
       const X=u*d*wide,Y=(v*d+.035)*height,Z=d-1-(1-deep)
       const angle=az+Math.atan2(X,Z)/(2*Math.PI)
       const sx=(angle-Math.floor(angle))*w,sy=clamp((.5-Math.atan2(Y,Math.hypot(X,Z))/Math.PI)*h,0,h-1.01)
       const ix=sx|0,iy=sy|0,ix1=(ix+1)%w
       const fx=sx-ix,fy=sy-iy
       const out=4*(x+biasX+side*(y+biasY))
       raw[out+3]=exposure(views[name],512*sx/w,256*sy/h-64)
       const sample=(a,b,c)=>rgba[3*(a+b*w)+c]
       for(let c=0;c<3;c++){
         let Lo=(sample(ix,iy,c)*(1-fx)+sample(ix1,iy,c)*fx)
         let Hi=(sample(ix,iy+1,c)*(1-fx)+sample(ix1,iy+1,c)*fx)
         const value=(Lo*(1-fy)+Hi*fy)*gain
         raw[out+c]=Math.round(255*Math.sqrt(value/(2.92+value)))
       }
     }
   }
 }
 const image=sharp(raw,{raw:{width:side,height:side,channels:4}})
 const out=await image.clone().webp({quality:91,effort:5}).toFile(path.join(td,'rooms.webp'))
 console.log('Panorama maps',out.width,out.height,out.size,'bytes')
 await image.clone().removeAlpha().resize(1188).jpeg({quality:92}).toFile(path.join(inputs,'room-test.jpg'))
 const night=Buffer.alloc(3*side*side)
 for(let i=0;i<side*side;i++){
   const a=raw[4*i+3]/255
   for(let k=0;k<3;k++)night[3*i+k]=Math.min(255,Math.round(raw[4*i+k]*(.08+.9*a)*[1.23,1,.81][k]))
 }
 await sharp(night,{raw:{width:side,height:side,channels:3}}).resize(930).jpeg({quality:91}).toFile(path.join(inputs,'room-night.jpg'))
}
;(process.argv[3]==='preview'?review:assemble)().catch(e=>{console.error(e);process.exitCode=1})
