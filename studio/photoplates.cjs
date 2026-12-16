// Optional conversion of individual CC0 surface scans for WebGL. All
// converted maps needed to build the page are already in plates/.
const fs=require('fs'),path=require('path'),sharp=require('sharp')
process.chdir(__dirname)
const maps={
  wood:['lacquered_cherry_wood',1024,'2k'],
  wool:['denim_fabric_06',768],brushed:['Metal009',512],
  smut:['SurfaceImperfections003',768,'1k','Opacity'],coat:['blue_metal_plate',1024],
  sand:['coast_sand_03',768],rock:['dark_rock_02',768]
}
async function run(){
 for(const [key,[asset,size,res='1k',standalone]] of Object.entries(maps)){
   const ac=/^[A-Z]/.test(asset)
   for(const normal of (standalone?[false]:[false,true])){
     const source=ac?asset+'_1K-JPG_'+(standalone||(normal?'NormalGL':'Color'))+'.jpg':asset+'_'+res+'_'+(normal?'nor_gl':'Diffuse')+'.src'
     const dest=key+(normal?'N':'')+'.webp'
     const map=sharp('stock/'+source).resize(size,size,{kernel:'lanczos3'})
     const info=await map.webp({quality:normal?93:89,effort:4,smartSubsample:true}).toFile('plates/'+dest)
     let q=(await sharp('plates/'+dest).stats()).channels
     console.log(dest,info.size,...q.slice(0,3).map(v=>v.mean.toFixed(1)+'±'+v.stdev.toFixed(1)))
   }
 }
}
module.exports=maps
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
