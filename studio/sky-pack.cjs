// Optional build-time tool. Decode a CC0 Poly Haven Radiance lat/long map into
// a log-encoded 4K RGB texture of the upper hemisphere. No network use.
// node sky-pack.cjs review/kloppenheim_03_puresky.hdr [other RGBE files...]
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
async function radiance(file){
 const buf=fs.readFileSync(file)
 const head=buf.subarray(0,1000).toString('ascii').match(/-Y (\d+) \+X (\d+)\s*?\n/)
 if(!head)throw Error('Expected Y- X+ Radiance environment')
 const w=+head[2],h=+head[1]/2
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
 const mid=samples[samples.length>>1], raw=Buffer.alloc(w*h*3)
 for(let i=0;i<raw.length;i++)raw[i]=Math.round(255*Math.min(1,Math.max(0,Math.log2(.03125+rgba[i]/mid)*.112+ .56)))
 const name=path.parse(file).name
 // The sun is a separate light in the renderer. This Radiance capture
 // includes a clipped direct emitter (R,G at maximum, B zero), which would
 // otherwise survive as a second yellow disc after nightfall. Approximate
 // incident skylight from neighbouring azimuths at the same elevation.
 if(name==='industrial_sunset_02_puresky_hdri_4k'){
   for(let y=969;y<h;y++)for(let x=2381;x<=2534;x++){
     let r=Math.hypot((x-2456.75)/69,(y-996.2)/24)
     if(r>=1)continue
     let fade=Math.max(0,(r-.475)/.525)
     fade=fade*fade*(3-2*fade)
     let t=(x-2383)/147
     for(let k=0;k<3;k++){
       let ambient=0,i=(y*w+x)*3+k
       for(let q=0;q<8;q++)ambient+=((1-t)*raw[(y*w+2382-q)*3+k]+t*raw[(y*w+2530+q)*3+k])*.125
       raw[i]=Math.round(ambient*(1-fade)+raw[i]*fade)
     }
   }
 }
 const result=await sharp(raw,{raw:{width:w,height:h,channels:3}}).webp({lossless:true,effort:5}).toFile(path.join(__dirname,name+'.webp'))
 console.log({name,w,h,median:mid,ratio:[.01,.25,.9,.99,.999].map(q=>Math.round(samples[Math.floor(samples.length*q)]/mid*100)/100),peak:[maximum,+(sx/w).toFixed(4),+(1-sy/h).toFixed(4)],bytes:result.size})
}
;(async()=>{for(const file of process.argv.slice(2))await radiance(file)})().catch(e=>{console.error(e);process.exitCode=1})
