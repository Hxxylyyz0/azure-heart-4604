// Optional tooling only. Luma holds the displacement of the same aggregate used in
// surface layer 7. The colour differences introduce finer grit from an independent lighting scan.
const sharp=require('sharp'),fs=require('node:fs'),path=require('node:path')
process.chdir(__dirname)
const sat=x=>Math.round(Math.max(0,Math.min(255,x)))
const n=512
const read=s=>sharp('stock/'+s).resize(n,n).greyscale().raw().toBuffer()
;(async()=>{
 const [a,c,ao,rough,occ]=await Promise.all(['Gravel020_1K-JPG_Displacement.jpg',
 'gravel_stones_1k_Diffuse.src','gravel_stones_1k_AO.src','gravel_stones_1k_Rough.src',
 'Gravel020_1K-JPG_AmbientOcclusion.jpg'].map(read))
 const rgb=Buffer.alloc(n*n*3)
 for(let k=0;k<n*n;k++){
    const h=24+.775*a[k]+.127*(occ[k]-220)
    const g=1.91*(c[k]-76)+.342*(ao[k]-172)
    const f=.79*(ao[k]-174)+.675*(rough[k]-198)
    rgb[3*k]=sat(h+.512*g)
    rgb[3*k+1]=sat(h-.261*g-.091*f)
    rgb[3*k+2]=sat(h+.472*f)
 }
 const out=await sharp(rgb,{raw:{width:n,height:n,channels:3}}).webp({quality:92,smartSubsample:true,effort:6}).toBuffer()
 const probe=await sharp(out).raw().toBuffer()
 let e=0,f=0
 function y(b,i){return .299*b[3*i]+.587*b[3*i+1]+.114*b[3*i+2]}
 for(let i=0;i<n*n;i++){let d=(y(rgb,i)-y(probe,i))*62/255;e+=d*d;f=Math.max(f,Math.abs(d))}
 const rms=Math.sqrt(e/(n*n))
 if(rms>1.4)throw Error('Displacement error '+rms)
 fs.writeFileSync('plates/ballast.webp',out)
 console.log('Ballast displacement and fine aggregate',n,n,out.length,'bytes, height RMS',rms.toFixed(3),'mm, peak',f.toFixed(2),'mm')
})()
