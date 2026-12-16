// Compile the NASA SVS lunar albedo (4720) and Deep Star Maps (4851).
// EXR input: single-part 16-line ZIP half scanlines, unit sampling, BGR.
// The HTML embeds the resulting plates; no decoder or Web service at runtime.
const fs=require('fs'),zlib=require('zlib'),sharp=require('sharp'),path=require('path')
const {DataUtils}=require('./three.min.js')
function catalogue(){
 const b=fs.readFileSync(path.join(__dirname,'stock/stars.exr'))
 let i=8
 if(b.readUInt32LE(0)!==20000630)throw Error('Missing star file header')
 const str=()=>{const j=b.indexOf(0,i),s=b.toString('ascii',i,j);i=j+1;return s}
 const props={}
 while(b[i]){
   const k=str(),format=str(),n=b.readUInt32LE(i);i+=4
   props[k]=b.subarray(i,i+n);i+=n
 }
 i++
 const w=props.dataWindow.readUInt32LE(8)+1,h=props.dataWindow.readUInt32LE(12)+1
 if(w!==4096||h!==2048||props.compression[0]!==3||props.channels.readUInt32LE(2)!==1)throw Error('Requires the original 4K SVS half EXR')
 const lookup=Float32Array.from({length:65536},(_,j)=>DataUtils.fromHalfFloat(j))
 const decoded=Buffer.alloc(w*6*16),out=new Float32Array(w*h*3),samples=[]
 let peak=0
 for(let block=0;block<h/16;block++){
   const p=Number(b.readBigUInt64LE(i+block*8))
   const row=b.readUInt32LE(p),size=b.readUInt32LE(p+4)
   let part=b.subarray(p+8,p+8+size)
   if(size<decoded.length){
     const raw=zlib.inflateSync(part)
     if(raw.length!==decoded.length)throw Error('Incomplete star data')
     let last=128
     for(let j=0;j<raw.length;j++){
       last=(raw[j]+last-128)&255
       const k=j<raw.length/2?j*2:(j-raw.length/2)*2+1
       decoded[k]=last
     }
     part=decoded
   }
   for(let y=0;y<16;y++)for(let c=0;c<3;c++)for(let x=0;x<w;x++){
     const value=lookup[part.readUInt16LE(((y*3+c)*w+x)*2)]
     out[((y+row)*w+x)*3+2-c]=value
     if(c===1&&x%31===0)samples.push(value)
     peak=Math.max(value,peak)
   }
 }
 samples.sort((a,b)=>a-b)
 console.log('catalogue',w,h,peak,[.01,.25,.5,.75,.9,.99,.999,.9999].map(q=>samples[Math.floor(q*samples.length)]))
 return {out,w,h}
}
async function make(){
 const {out,w,h}=catalogue()
 const img=Buffer.alloc(out.length)
 for(let k=0;k<img.length;k++)img[k]=Math.round(Math.min(255,Math.pow(Math.max(0,out[k]),1.29)*255))
 const dir=path.join(__dirname,'plates')
 await sharp(img,{raw:{width:w,height:h,channels:3}}).webp({quality:94,effort:5,smartSubsample:true}).toFile(path.join(dir,'stars.webp'))
 await sharp(path.join(__dirname,'stock/lroc_color_2k.jpg')).resize(1024,512).webp({quality:94,effort:5}).toFile(path.join(dir,'moon.webp'))
}
if(require.main===module)make().catch(e=>{console.error(e);process.exitCode=1})
module.exports=catalogue
