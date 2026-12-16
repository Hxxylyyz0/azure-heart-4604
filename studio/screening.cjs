// Compile an offline screening room from decoded moments in the finished film.
// Keep it separate so the real-time piece travels as a single HTML file.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const cues=JSON.parse(require('./trailer.cjs').toString().match(/const cuts=(\[[^\]]+\])/)[1])
const stills=require('./still.cjs'),prints=require('./photography.cjs')
const review=path.join(__dirname,'review'),root=path.join(__dirname,'..')
const movie='海湾纪行·实机巡游.mp4',page='海湾放映室.html'
const chapters=[
 [0,'暮色启程','莫缇','我给女儿们造了三颗不会漏拍的心。第一次听见鲸歌时，她们一起慢了半拍。'],
 [2,'浅海初醒','萨芙凯特','离开响应站去海里降温，遇见一只绿海龟。它把我当成了会发光的礁石。'],
 [10,'午后换乘','斯布林蒂','今天的列车晚到了七秒。我把这七秒存进一片新叶里，里面有茶杯轻轻碰着碟子的声音。'],
 [16,'岛间来信','萨芙凯特','白鹭刚从东站起飞。母亲，我把你寄来的信折成了一只船，放在回城的潮水里。'],
 [21,'游光入雨','逐界苍星','我记得这场雨。上一次，街上的鱼还没有学会游过屋顶。'],
 [25,'夜归海湾','莫缇','三盏灯一盏接一盏地亮起来。那是她们报平安的办法。']
]
// Negative values identify the 4K series. A location link is a related
// interactive station, not a promise of the identical camera animation.
const shots=[
 ['海上都市',1,1.2,'从蓝白色的列车望向灯火初上的海湾。'],
 ['鲸息',60,6.7,'拱桥下，巨鲸仰起头，水珠从下颌落下。'],
 ['月下浮游',68,12.3,'月光还在，几只海蜇在礁石上方起伏。'],
 ['光穿过海面',67,18.5,'天渐渐亮了，珊瑚的颜色从水底透出来。'],
 ['沿礁慢行',-31,22.2,'绿海龟划动前鳍，越过一丛珊瑚。'],
 ['蝠鲼展翼',64,26.6,'蝠鲼掠过浅水，胸鳍在浪里舒展开。'],
 ['离水的银翼',66,30.6,'成群的飞鱼跃起，贴着水面滑翔。'],
 ['逐浪',59,33.7,'海豚先后跃出水面，身后的白沫慢慢散开。'],
 ['鲸跃',62,37.1,'巨鲸侧身跃出水面，又在桥前砸起一片白浪。'],
 ['与风同行',61,44.3,'银鸥侧着身从铁道旁飞过。'],
 ['迎面而来',-12,48,'蓝白列车驶过一道缓弯，车头的灯还亮着。'],
 ['轮轨之间',-21,50.9,'车身上的 4604 从眼前掠过，车轮在下方转动。'],
 ['窗边红茶',-3,53.7,'一杯热茶、一张车票和两枚点心放在木桌上。'],
 ['源之大树',2,57.55,'视线越过高楼，伸向海湾中心的树冠。'],
 ['学园到站',11,61,'白色的中枢高铁沿着弧形站台进站。'],
 ['青穹线 07B',14,65,'隔着另一列车的车窗，远处能看见树影。'],
 ['树根之门',-28,68,'一条小路通向树根之间的金色拱门。'],
 ['云笺邮艇',30,72,'红白相间的邮艇从两片城区之间飞过。'],
 ['东响应站',40,76,'海岛上，圆形机坪和白塔由窄桥相连。'],
 ['白鹭起飞',41,79,'白鹭救援艇从东站的起落标记上方升起。'],
 ['楼顶降落',44,83,'救援艇抵达医院，机坪边亮着绿色十字。'],
 ['游光长街',70,86,'霓虹映在路面上。巨大的光鱼群游过街口。'],
 ['跃过招牌',71,90,'红白色锦鲤经过玻璃幕墙，鳞片反着街灯。'],
 ['落日潮汐',56,93,'夕阳洒在城市和树冠上，海面映着红霞。'],
 ['银湾月城',55,97.45,'月牙形的金色圆环在城市外的海面上转动。'],
 ['夜车临窗',74,101,'座位边暖灯亮起。外面的海湾被窗框分成一幅幅画。'],
 ['流过车窗的光',78,105.45,'列车从灯影里穿过，玻璃映出楼群和桥。'],
 ['下一道弯',79,109.87,'夜色渐浓，列车的前灯照亮两条钢轨。'],
 ['万家灯火',57,113.3,'俯瞰整座海上都市，外环灯光围成一圈。'],
 ['海湾晚安',80,116.71,'列车沿着海岸远去，树梢的光留在夜空里。']
]
function arrange(){
 assert.equal(cues.length,shots.length+1)
 return shots.map(([title,to,instant,description],i)=>{
   const photo=(to<0?prints:stills)[Math.abs(to)-1]
   assert(photo&&instant>cues[i]&&instant<cues[i+1],title)
   const target=(to<0?'print=':'scene=')+Math.abs(to)
   const place=photo.file.replace(/^\d+ |\.jpg$/g,'')
   return {title,description,target,place,at:cues[i],chapter:chapters.filter(c=>c[0]<=i).length-1,instant}
 })
}
async function build(where=path.join(root,'发行'),preview=false){
 const sharp=require('sharp'),items=arrange()
 fs.mkdirSync(where,{recursive:true})
 const film=preview?'4604-proof.mp4':'4604-final.mp4'
 const input=path.join(review,film)
 const digest=crypto.createHash('sha256').update(fs.readFileSync(input)).digest('hex')
 if(!preview){
   const report=JSON.parse(fs.readFileSync(path.join(review,'filmstrip.json'),'utf8'))
   assert.equal(report.sha,digest,'The reviewed film must be the final encode')
   fs.copyFileSync(input,path.join(where,movie))
   fs.copyFileSync(path.join(root,'海上都市.html'),path.join(where,'海上都市.html'))
 }
 const thumbs=[]
 for(const [i,s] of items.entries()){
   const frame=path.join(review,(preview?'cut'+(i*3+1):'motion'+s.instant)+'.jpg')
   const sample=await sharp(frame).resize(384,216).webp({quality:86}).toBuffer()
   thumbs.push(sample.toString('base64'))
 }
 const poster=await sharp(path.join(review,'hero-blue.jpg')).resize(1664,936).webp({quality:89}).toBuffer()
 const badge=fs.readFileSync(path.join(__dirname,'azure-heart.png'))
 const data={items,chapters,thumbs,digest,short:preview}
 const html=fs.readFileSync(path.join(__dirname,'screening.html'),'utf8')
   .replace('__ROLL__',()=>JSON.stringify(data).replace(/</g,'\\u003c'))
   .replaceAll('__MARK__',badge.toString('base64')).replace('__POSTER__',poster.toString('base64'))
   .replaceAll('__MP4__',preview?film:movie)
   .replaceAll('__MAIN__',preview?'../../海上都市.html':'海上都市.html')
   .replaceAll('__PHOTOS__',preview?'../../发行/实景/观景图册.html':'实景/观景图册.html')
 fs.writeFileSync(path.join(where,preview?'放映室预览.html':page),html)
 console.log('Assembled',chapters.length,'chapters and',items.length,'film cues. MP4 SHA-256',digest)
}
module.exports={build,arrange,chapters,page,movie}
if(require.main===module){
 const draft=process.argv.includes('--preview')
 build(draft?review:undefined,draft).catch(e=>{console.error(e);process.exitCode=1})
}
