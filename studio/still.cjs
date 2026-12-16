// Compose clean, full-resolution prints from the same views used by visitors.
// Usage: node studio/still.cjs [path to HTML] [print ids separated by spaces]
const fs=require('node:fs'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
// Each frame is reproducible from a destination, time, weather and lens.
const album=[
 ["蔚蓝之心","blue","train",0,18.8,-88],
 ["源之大树","skyline","film",8,13.47,5.8,5.75],
 ["跨海大桥","span","span",0,17.16,9],
 ["青叶站廊桥","port","pier",0,16.32,3.55],
 ["西岬站月台","wharf","pier",2,11.4,4.67],
 ["欢迎乘车","step","boarding",0,12,2.1],
 ["海上环线 02车 07B","coffee","sea",1,13.6,0,"07B"],
 ["木窗与吊灯","aisle","sea",1,16.3,9.7],
 ["向海而行","pilot","pilot",0,18.16,8.4],
 ["青穹学园站","station","stationWide",0,10.6,1.5],
 ["中枢高铁到站","stop","metro",0,11.8,1.8],
 ["绕过学园","tram","metro",0,14.2,14.77],
 ["高铁客厢","ride","rider",0,17.64,3.64],
 ["青穹环线 03车 07B","window","rider",0,14.62,13,"07B"],
 ["学园钟楼","hall","film",13,15.12,1.6,3.9],
 ["白鲸研究院","university","campus",1,10.12,1.8],
 ["潮汐图书馆","gallery","campus",5,13.02,6.8],
 ["循星天仪","crystal","sentinel",0,18.91,8],
 ["潮汐明镜","lens","sentinel",1,11.78,12],
 ["青羽之庭","wings","sentinel",2,17.45,16],
 ["树根之门","door","gate",0,14.32,12],
 ["地下记忆馆","heart","inside",0,21.5,14],
 ["青叶海风体育场","arena","film",14,11.68,22.6,4.9],
 ["白鹭中学","school","school",1,14.9,21],
 ["北汐医科中心","clinic","hospital",0,16.3,28.7],
 ["滨水花园","park","park",1,10.33,15.81],
 ["弦月游泳馆","pool","pool",0,12.5,8.05],
 ["红帆大桥","slide","bridge",1,17.81,3],
 ["通勤飞船","civil","civil",2,17.15,14],
 ["云笺邮艇","cloud","post",0,15.77,31],
 ["飞鱼邮艇","fish","post",3,13.67,0],
 ["屋顶邮站","mail","post",0,18.92,92],
 ["应急专线","highway","causeway",0,11.15,6],
 ["海岬 08","van","response",0,16.97,2,"chase"],
 ["响应站入口","cab","response",0,13.03,"mid","cab"],
 ["站岛联络道","aerial","response",0,12,"station","aerial"],
 ["汇入外环","merge","response",0,18.83,"merge","chase"],
 ["海堤巡逻","fleet","fleet",0,18.2,1.49],
 ["东响应站","bay","outer",0,11.64,23],
 ["响应站机坪","pads","air",0,12,0,"base"],
 ["白鹭","egret","air",0,11.62,4.1,"follow"],
 ["潮汐","tide","air",1,17.21,0,"pad"],
 ["金翅","finch","air",2,15.52,"cruise","follow"],
 ["飞抵医院","arrival","air",1,16.21,"touch","hospital"],
 ["屋顶交接","transfer","air",2,18.67,"handoff","transfer"],
 ["停机坪","roof","air",0,19.27,"delivery","roof"],
 ["外轨巡防","light","railPatrol",0,18.61,1],
 ["鲸歌光炮","flight","open",0,13.65,11.24,"wide"],
 ["双鹭天琴","lyre","open",1,16.41,9.25,"wide"],
 ["星海天仪","stars","open",2,21.96,38.04,"close"],
 ["日轮金莲","lotus","open",3,12,31,"high"],
 ["螺旋双弦","twin","open",4,17.25,11.2,"wide"],
 ["海月梦灯","jelly","open",5,21.2,36.88,"wide"],
 ["孔雀风轮","plume","open",6,12,12.25,"wide"],
 ["银湾月城","silver","open",7,18.8,4.66,"close"],
 ["日暮","shore","bridge",2,18.42,3.72],
 ["全城鸟瞰","orbits","film",9,21.9,130,6.3],
 ["海上夏夜","moon","train",0,22,-109],
 ["海豚跃浪","dolphins","dolphins",0,12.63,0,{scale:.716,lead:3.415,fov:22}],
 ["鲸之歌","whale","whale",0,18.8,0,1.16],
 ["银鸥伴桥","gull","gull",0,13.25,377.12,0],
 ["鲸跃长空","jump","whale",0,12.86,10.69,1.94],
 ["尾鳍与晚霞","tail","whale",0,18.77,0,8.25],
 ["蝠鲼掠水","manta","manta",0,11.73,0,1.65],
 ["海龟与礁石","turtle","turtle",0,12,0,1.85],
 ["飞鱼破浪","flyingfish","flyingfish",0,12.6,14,2.054],
 ["浅海花园","dive","dive",0,12,0,0],
 ["月光海蜇","jellies","dive",0,22,0,2],
 ["向日葵花礁","reef","reef",0,12,26,0],
 ["游光长街","street","koi",0,19.37,16],
 ["龙门","koi","koi",1,19.37,16],
 ["雨幕","photon","koi",2,19.37,16],
 ["车票与鲸尾","tea","sea",0,19.2,53,"07B"],
 ["夜班车厢","nightcar","sea",1,22,0],
 ["暮色潮汐","wave","film",29,18.74,129,5],
 ["日光海色","azure","train",0,12,-88],
 ["过境雨","rain","film",6,20.16,12,4.5],
 ["车身映像","close","detail",0,19.31,76],
 ["迎面而来","face","detail",1,18.92,74],
 ["月上海湾","moonlight","sky",0,22,0],
 ["海风微明","dawn","train",0,6.43,-79]
]
const shots=album.map(([, ...args])=>args)
module.exports=album.map(([title,id],i)=>({file:String(i+1).padStart(2,'0')+' '+title+'.jpg',id}))
const expose=(row)=>{
   frameVisit(row)
   const samples=globalThis._samples??6
   if(samples)optics.photo.capture(()=>draw(0,true),Math.abs(samples),samples<0,globalThis._focus)
   else {draw(0,true);return [canvas.width,canvas.height,'']}
   return [canvas.width,canvas.height,canvas.toDataURL('image/jpeg',globalThis._samples ? .977:.954).split(',')[1]]
  }
Object.defineProperties(module.exports,{frames:{value:shots},expose:{value:expose}})
if(require.main===module){
fs.mkdirSync(__dirname+'/review',{recursive:true})
const selection=process.argv.slice(3)
if(!process.argv[2])require('./build.cjs')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.context().setOffline(true)
 await p.setViewportSize({width:1920,height:1080})
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>0})
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href,{timeout:100000})
 await p.evaluate(async()=>{await stockReady;await Promise.all(scene.userData.envSkies.map(tex=>tex.image?.decode?.()));paused=true;cycleTime=false;quality=1;resize();body.classList.add('clean')})
 let n=0
 for(const args of shots){
  if(selection.length&&!selection.includes(args[0]))continue
  const picture=await p.evaluate(expose,args)
  assert.equal(picture[0],1920);assert.equal(picture[1],1080)
  const buffer=Buffer.from(picture[2],'base64')
  assert.ok(buffer.length>60000,args[0]+' incomplete '+buffer.length)
  fs.writeFileSync(__dirname+'/review/hero-'+args[0]+'.jpg',buffer)
  console.log(++n,args[0],buffer.length)
 }
 assert.deepEqual(errors,[])
 console.log(n,'rendered views at 1920 × 1080')
})
}
