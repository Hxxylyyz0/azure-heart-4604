// Pack optically normalized RGB reflectance plus OpenGL slope/roughness.
// Optional: inputs are CC0 material plates described in 素材来源.md.
// Retain independent planes and mip chains; no cross-material UV bleed.
const sharp=require('sharp'),fs=require('fs'),path=require('path')
const plans=[
 // asset, normalized luminance RMS, tangent deviation, dry roughness
 ['clean_asphalt',19,16,.79],
 ['asphalt_02',20,18,.78,'2k'],
 ['concrete_wall_008',14,9,.69],
 ['concrete_floor_worn_001',17,10,.64],
 ['concrete_wall_005',18,9,.72],
 ['blue_metal_plate',14,7,.335],
 ['Metal009',11,5,.282],
 ['Gravel020',37,53,.8],
 ['dark_wood',22,10,.51],
 ['leafy_grass',31,30,.83],
 ['grass_ground',23,24,.8],
 ['dark_rock_02',29,28,.8],
 ['bark_willow_02',29,34,.75],
 ['concrete_pavers_02',23,17,.67],
 ['rusty_metal_03',28,19,.71],
 ['Metal011',18,4,.34],
 ['seaside_rock',31,38,.71],
 ['rock_pitted_mossy',36,38,.84],
 ['low_tide_rocks',45,47,.59],
 ['stadium_limestone_gravel_floor',21,12,.74],
 ['marble_cliff_04',35,40,.76],
 ['coast_land_rocks_01',41,47,.74],
 ['rock_face_03',34,34,.69],
 ['marble_cliff_05',36,35,.71]
]
const sat=n=>Math.round(Math.min(Math.max(n,0),255))
const size=512
async function generate(){
 process.chdir(__dirname)
 let side=size*4,height=size*Math.ceil(plans.length/4)
 let buffers=[Buffer.alloc(side*height*3),Buffer.alloc(side*height*3)]
 const raw={width:side,height,channels:3}
 // Compact relief for procedural coastal overhangs. Quantize to 56 values
 // per texel so JS and offline clearance tests reconstruct identical meshes.
 const source=await sharp('stock/seaside_rock_1k_Displacement.src').resize(64,64).greyscale().raw().toBuffer()
 const mean=source.reduce((x,y)=>x+y,0)/source.length
 const dev=Math.sqrt(source.reduce((x,y)=>x+(y-mean)**2,0)/source.length)
 const values=Array.from(source,q=>String.fromCharCode(Math.round(63+Math.max(-27,Math.min(27,(q-mean)*12/dev))))).join('')
 const cut=await sharp('stock/marble_cliff_04_1k_Displacement.src').resize(64,64).greyscale().flip().raw().toBuffer()
 const access=await sharp('stock/marble_cliff_04_1k_AO.src').resize(64,64).greyscale().flip().raw().toBuffer()
 const part=Array.from(cut,(v,i)=>v*.72+access[i]*.28)
 const mid=part.reduce((a,b)=>a+b,0)/part.length
 const sd=Math.sqrt(part.reduce((s,v)=>s+(v-mid)**2,0)/part.length)
 const joints=part.map(v=>String.fromCharCode(Math.round(63+Math.max(-27,Math.min(27,(v-mid)*11/sd))))).join('')
 fs.writeFileSync('scree.js','// Tiled height scans of intertidal rock and marble cliffs, 64 by 64. See 素材来源.md.\nconst screeMap='+JSON.stringify(values)+',screeLayer='+JSON.stringify(joints)+'\n')
 for(const [index,[id,c,n,r,res='1k']] of plans.entries()){
  const ac=id.startsWith('Metal')||id.startsWith('Gravel')
  const file=k=>'stock/'+(ac?id+'_1K-JPG_'+['Color','NormalGL','Roughness'][k]+'.jpg':id+'_'+res+'_'+['Diffuse','nor_gl','Rough'][k]+'.src')
  let maps=[]
  for(let i=0;i<3;i++)maps.push(await sharp(file(i)).resize(size,size).removeAlpha().toColourspace('srgb').raw().toBuffer())
  const [clr,nor,rough]=maps
  if(id==='Gravel020'){
    const ao=await sharp('stock/Gravel020_1K-JPG_AmbientOcclusion.jpg').resize(size,size).greyscale().raw().toBuffer()
    for(let j=0;j<size*size;j++)for(let q=0;q<3;q++)clr[j*3+q]*=.32+.68*ao[j]/255
  }
  if(index>=20){
    const ao=await sharp('stock/'+id+'_'+res+'_AO.src').resize(size,size).greyscale().raw().toBuffer()
    for(let j=0;j<size*size;j++)for(let q=0;q<3;q++)clr[j*3+q]*=.23+.77*ao[j]/255
  }
  const average=(buf,channel)=>{
    let s=0,p=0,count=buf.length/3
    for(let j=channel;j<buf.length;j+=3){s+=buf[j];p+=buf[j]*buf[j]}
    return [s/count,Math.sqrt(Math.max(0,p/count-(s/count)**2))]
  }
  const avg=[...Array(3)].map((_,j)=>average(clr,j))
  const dir=[average(nor,0),average(nor,1)],grain=average(rough,0)
  const g=Math.min(4.1,c/Math.max(1,avg[1][1])),strength=Math.min(3.4,n/Math.max(1,.5*(dir[0][1]+dir[1][1])))
  const roughScale=Math.min(2.3,(r>.54?15:26)/Math.max(1,grain[1]))
  for(let y=0,k=0;y<size;y++){
    let j=3*(side*((index>>2)*size+y)+(index%4)*size)
    for(let x=0;x<size;x++,k+=3,j+=3){
      const luminance=.246*(clr[k]-avg[0][0])+.63*(clr[k+1]-avg[1][0])+.124*(clr[k+2]-avg[2][0])
      for(let q=0;q<3;q++)buffers[0][j+q]=sat(128+g*(.27*luminance+.73*(clr[k+q]-avg[q][0])))
      for(let q=0;q<2;q++)buffers[1][j+q]=sat(128+strength*(nor[k+q]-dir[q][0]))
      buffers[1][j+2]=sat(r*255+roughScale*(rough[k]-grain[0])-.16*luminance)
    }
  }
  console.log(index,id,'albedo gain',g.toFixed(2),'normal scale',strength.toFixed(2))
 }
 for(let i=0;i<2;i++){
  const dest='plates/'+['surfaces','relief'][i]+'.webp'
  const info=await sharp(buffers[i],{raw}).webp({quality:i?92:89,smartSubsample:true,effort:5}).toFile(dest+'.tmp')
  fs.renameSync(dest+'.tmp',dest)
  console.log(info.width,info.height,info.size)
 }
}
module.exports=plans
if(require.main===module)generate().catch(e=>{console.error(e);process.exitCode=1})
