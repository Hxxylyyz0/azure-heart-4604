// Optional offline bake. Pass an absolute path to the N33E129 SRTMGL1
// ZIP from https://step.esa.int/auxdata/dem/SRTMGL1/ . No extraction on disk.
// Isolate real islets before re-arranging them into the fictional bay.
const fs=require('node:fs'),tar=require('node:child_process').execFileSync
const path=require('node:path')
process.chdir(__dirname)
const tile='N33E129',n=3601
const input=path.resolve(process.argv[2]||('review/'+tile+'.SRTMGL1.hgt.zip'))
const raw=input.endsWith('.hgt')?fs.readFileSync(input):tar(process.platform==='win32'?'tar.exe':'unzip',process.platform==='win32'?['-xOf',input,tile+'.hgt']:['-p',input,tile+'.hgt'],{maxBuffer:32*1024*1024,windowsHide:true})
if(raw.length!==2*n*n)throw Error('Unexpected terrain data')
const ht=new Int16Array(raw.swap16().buffer,raw.byteOffset,n*n)
const seen=new Uint8Array(n*n),queue=new Int32Array(n*n)
const components=[]
for(let index=0;index<n*n;index++){
 if(seen[index]||ht[index]<=2)continue
 let left=n,right=0,top=n,bottom=0,tall=0
 let head=0,tail=1
 queue[0]=index;seen[index]=1
 while(head<tail){
   const i=queue[head++],x=i%n,y=i/n|0
   left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom)
   tall=Math.max(tall,ht[i])
   for(let j of [i-1,i+1,i-n,i+n])if(j>=0&&j<n*n&&!seen[j]&&ht[j]>2){queue[tail++]=j;seen[j]=1}
 }
 if(tail>360)components.push({index,left,top,right,bottom,tall,count:tail,points:tail<40000?queue.slice(0,tail):null})
}
components.sort((a,b)=>b.count-a.count)
const shapes=[]
for(const [id,step] of [[5,2],[6,2],[9,2],[12,1],[14,2],[17,2],[19,1],[20,1],[21,2],[23,2],[24,2],[26,2],[28,2]]){
 const c=components[id],width=Math.ceil((c.right-c.left+2)/step)+3,height=Math.ceil((c.bottom-c.top+2)/step)+3
 const src=new Uint16Array(width*height)
 for(const i of c.points){
   const x=1+Math.floor((i%n-c.left)/step),z=1+Math.floor(((i/n|0)-c.top)/step)
   src[z*width+x]=Math.max(src[z*width+x],ht[i])
 }
 const buf=Buffer.from(src.map(x=>Math.round(x*255/c.tall)))
 shapes.push([width,height,c.tall,step,buf.toString('base64')])
}
fs.writeFileSync('relief.js','// Coastal landforms derived from NASA SRTMGL1 v003, N33E129. See 素材来源.md.\nconst tidalRelief='+JSON.stringify(shapes)+'\n')
console.log(shapes.length,'scanned islands,',shapes.reduce((a,b)=>a+b[0]*b[1],0),'terrain samples')
