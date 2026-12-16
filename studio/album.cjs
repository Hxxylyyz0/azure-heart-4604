// Build the optional light-table. The interactive Three.js file is standalone.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const frames=require('./still.cjs')
const plates=require('./photography.cjs')
const scenes=[
 ['巨鲸与珊瑚','N　海洋观察',[60,62,63,65,64,66,67,68,59,61,69]],
 ['蓝白列车','1　跟车　 /　 2　客厢',[1,76,81,79,78,6,7,73,8,74,9,58]],
 ['雨夜与天光','I　游光长街　 /　 C　天气',[70,71,72,77,75,56,80,57]],
 ['树心中枢','7　中枢高铁　 /　 8　树根之门',[2,10,11,12,13,14,15,16,17,18,19,20,21,22]],
 ['市民生活','G　生活街区　 /　 9　前往月台',[23,24,25,26,27,3,4,5,28]],
 ['空中航线','6　通勤　 /　 U　邮艇　 /　 V　救援',[29,30,31,32,40,41,42,43,44,45,46]],
 ['外海之环','R　应急公路　 /　 0　外海守卫',[33,34,35,36,37,38,39,47,48,49,50,51,52,53,54,55]]
]
const story=[
 '先看鲸首旁的喷雾，再看水面。胸鳍带起的浪会比鲸背晚一点落下。',
 '在两节车厢之间走一走，挑扇喜欢的窗。按 B 选座，坐好后按 Y 就能把这段窗景留在车票上。',
 '锦鲤群掠过招牌时，低头看地面。雨后的水洼里还藏着一条倒悬的街。',
 '斯布林蒂把母亲和两个妹妹的声音存进了树心。按 8 走到树下，沿发光的小路进门。',
 '从学园操场到滨水花园，再从外城廊桥走上月台。下一班 4604 也会在这里开门。',
 '邮艇沿着楼顶的航标出发。换到医疗航线，在航班表里选「交接」，跟着黄箱子找到医院。',
 '在响应站换乘海岬 08，经过观景电梯旁的联络道，沿最外圈的海堤望回城市。'
]
const hints={
  1:'1　跟随 4604　 /　 T 黄昏',2:'5　全城鸟瞰 → 源之大树',3:'G　海上交通 → 跨海大桥',
  4:'9　外城换乘廊桥 → 换站',5:'9　换站至西岬 → 走到月台',6:'9　走到月台 → 快进上车',
  8:'2　客厢过道　 /　 W、S 行走',10:'7　去站台 → 下一站',11:'7　去站台，等列车入站',12:'7　中枢高铁 → 换方向',13:'7　按回车进入列车',
  15:'G　树心中枢 → 研究学园',16:'G　研究学园 → 下一处',17:'G　研究学园 → 下一处',
  18:'G　树心中枢 → 学园守卫',19:'G　学园守卫 → 下一处',20:'G　学园守卫 → 下一处',
  21:'8　沿小径前往树门',22:'8　按回车进入地下记忆馆',
  23:'J　城市生活 → 体育场',24:'J　城市生活 → 白鹭中学',25:'J　城市生活 → 北汐医科中心',26:'J　城市生活 → 滨水花园',27:'J　城市生活 → 弦月游泳馆',
  28:'G　跨海大桥 → 换线路',29:'6　跟随通勤飞船',30:'U　空中邮路 → 换艇',31:'U　空中邮路 → 换艇',32:'U　跟随邮艇抵达屋顶',
  33:'G　外海巡防 → 应急专用公路',34:'R　海岬应急车 → 追车',35:'R　驾驶室 → 到站区',36:'R　航拍 → 到站区',37:'R　追车 → 看并线',
  38:'G　外海巡防 → 海堤巡逻车',39:'G　外海巡防 → 响应站群岛',40:'G　外海巡防 → 救援机坪',
  41:'V　航班表 → 白鹭 → 起飞',42:'V　航班表 → 潮汐',43:'V　航班表 → 金翅 → 起飞',
  44:'V　航班表 → 到院',45:'V　航班表 → 交接',46:'V　航班表 → 医院名称',47:'G　外海巡防 → 外轨巡防',
  48:'0　图鉴 → 全景',49:'0　图鉴 → 全景',50:'0　图鉴 → 近观',51:'0　图鉴 → 俯瞰',
  52:'0　图鉴 → 全景',53:'0　图鉴 → 全景',54:'0　图鉴 → 近观',55:'0　切到黄昏 → 图鉴 → 近观',
  56:'G　跨海大桥　 /　 T 黄昏',57:'5　全城鸟瞰　 /　 T 夜晚',58:'1　跟随列车　 /　 T 夜晚',
  60:'N　巨鲸昂首',62:'N　观察到下一次侧跃',63:'N　等待鲸尾扬起',64:'N → 蝠鲼',65:'N → 海龟',66:'N → 飞鱼',
  67:'N → 潜游　 /　 T 切到中午',68:'N → 潜游　 /　 T 切到夜晚',59:'N → 海豚',61:'N → 海鸥',69:'旅行手札 → 花礁蝶群',
  7:'B → 02 车 → 07B',73:'B → 01 车 → 07B',14:'7 → B → 03 车 → 07B',9:'2　走到第一节 → O 开驾驶室门',80:'时间与天象 → 夜晚 → 寻找月亮',
  74:'2　客厢过道　 /　 T 夜晚',75:'3　左右键切镜　 /　 T 黄昏',76:'1　跟车　 /　 T 中午',
  78:'1　拖动环绕，用滚轮拉近',79:'1　拖动至车头前方',81:'1　跟车　 /　 T 早晨',
  70:'I　游光长街　 /　 C 阵雨',71:'I → 右方向键',72:'I → 右方向键两次',77:'3 → 切换镜头　 /　 C 调至阵雨'
}
// Short visual descriptions for screen readers use the render identifiers
// so rearranging the chapters cannot detach a photograph from its subject.
const descriptions={
 blue:'暮色里，蓝白列车驶过水面，右侧巨鲸跃起，对岸的树冠在霓虹上方发亮。',
 skyline:'俯瞰中枢区，青绿色的树冠高出四周的楼群，树根下是圆形草坪。',
 span:'一座拱桥从海上铁路上方越过，远处的轨道向右转弯。',
 port:'木色廊桥从右下角伸到海上月台，身后是弧形海湾。',
 wharf:'海面上的步道横过铁道，脚下的桥墩围着青色光带。',
 step:'蓝白列车的车门向两侧敞开，门内有木地板和一盏亮灯。',
 coffee:'墨绿座位前的木桌上放着咖啡和点心，窗外能看到源之大树。',
 aisle:'吊灯和白色拉环沿过道排到车厢尽头，座椅后袋里插着读物。',
 pilot:'从驾驶室向外看，钢轨一直通到拱桥下方，前景是仪表板。',
 station:'从上方看高铁进站，青色站台沿街道转弯，右侧是学园钟楼。',
 stop:'月台的黄色盲道紧邻玻璃屏蔽门，开门处能看到高铁客厢。',
 tram:'白色列车绕过学园操场，在车道上方的高架桥上驶过。',
 ride:'高铁车厢两边是绿色长座，玻璃车门外能看见月台。',
 window:'从高铁列车的拉环下方看出去，源之大树正好落在窗框里。',
 hall:'绿顶钟楼立在斑马线后，往右是铺满草坪的树下广场。',
 university:'两座蓝色圆顶研究楼间悬着鲸形装饰，屋檐下是一圈青色灯。',
 gallery:'两栋曲面玻璃楼以连廊相接，前面有长条形遮阳雨棚。',
 crystal:'高架线旁，银灰色弯柱托着发光的圆球，金线从树干边绕过。',
 lens:'湛蓝的水滴形镜面立在交叉的弧形支架之间，背后是树干。',
 wings:'树旁有一对向上舒展的金色叶片，右下方是绿色玻璃温室。',
 door:'花丛间的石板路通到树根拱门，金线在门上交叠成圆环。',
 heart:'青色光球悬在地下大厅中央，两扇金线门沿拱墙对称排开。',
 arena:'俯瞰红色田径跑道和绿色球场，白色顶棚沿看台绕了一圈。',
 school:'中学操场上有网球场和篮球场，围合的校舍转角竖着钟楼。',
 clinic:'带青色十字标志的门诊楼前，有屋顶机坪、花坛与救护入口。',
 park:'小桥越过花园水池，岸边开满粉色的花，楼群环绕在外。',
 pool:'一大一小两座露天泳池靠着绿树和波浪形屋顶。',
 slide:'桥塔从海面升起，桥下的铁路绕过两座长满树的小岛。',
 civil:'双环飞船从拱桥上方飞过，背后的海湾映出一片橘色天光。',
 cloud:'红色邮艇把吊舱悬在海湾上方，远处铁路和岸线平行延伸。',
 fish:'蓝紫色邮艇展开双翼，穿行于密集的玻璃高楼之间。',
 mail:'傍晚，红色邮艇靠近高楼旁的邮站，停机坪边缘亮起指示灯。',
 highway:'长桥笔直通往海岛上的白塔，风机沿岛后方的环路排开。',
 van:'一辆橘色应急车正沿双向桥面驶向东响应站。',
 cab:'方向盘上方的指示牌提示前方右转，透过车窗可见站岛入口。',
 aerial:'俯看站岛白塔、几座连桥接通的圆形机坪和通往外环的弯道。',
 merge:'从后上方看应急车沿弯道并入海堤，护栏边亮着蓝色灯带。',
 fleet:'灰蓝色巡逻车亮着车顶灯驶过海堤上的弯道。',
 bay:'海岛上白色塔楼高低错落，近处是机坪，远处有风机和山岛。',
 pads:'数座圆形机坪环绕站塔，白色救援艇停靠在各自的机位上。',
 egret:'红白色救援艇悬在机坪上方，旁边的标牌写着东响应站。',
 tide:'圆形机坪的黄圈内停着一艘带双环的银色飞船。',
 finch:'海面反射落日的光，一艘橙白色的飞船从外城高楼旁飞过。',
 arrival:'飞船降到医院楼顶，机身下方是白色停机标记。',
 transfer:'橘色飞船停在屋顶，小型转运车在舱门旁等候。',
 roof:'夜色中的机坪上亮起黄色引导线，身后是医院入口。',
 light:'外环轨道上，青蓝灯带随着巡防车伸向远方。',
 flight:'深色海上平台有两翼般的轮廓，远处能看到城市与大树。',
 lyre:'海上金紫色圆环的两边有羽翼般的装饰，中心泛出紫光。',
 stars:'星空下，金色刻度环绕着一颗蓝绿色光球。',
 lotus:'从上方看一朵发光的红金色莲花，花瓣在深海色背景上展开。',
 twin:'海面映着暖色日光，青绿的光环沿深色雕塑螺旋排列。',
 jelly:'粉紫色水母形灯浮在深蓝夜色里，伞盖下垂着发光的长须。',
 plume:'形似孔雀尾羽的蓝绿光环向四周舒展，身后是海上都市。',
 silver:'一座小城坐在金色月牙之间，外沿有星形灯和一圈珠光。',
 shore:'高低错落的两道桥拱横过铁路，远处的海面透出粉色晚霞。',
 orbits:'夜空下俯看整座城市，多道同心圆环绕着发光的源之大树。',
 moon:'月亮升到海上，列车沿近处铁桥驶过，鲸首从右侧探出水面。',
 dolphins:'几只海豚在沿岸高架桥下方跃出水面，身后溅起白浪。',
 whale:'巨鲸昂起头，背后腾起白色水雾，右侧是一座横跨海湾的拱桥。',
 gull:'银白色海鸥从桥旁飞过，远处能看到蓝白列车。',
 jump:'贴近水面仰望巨鲸，鲸腹朝向镜头，胸鳍上淌着海水。',
 tail:'鲸尾展开在晚霞下，水流沿两边的尾鳍落入海面。',
 manta:'黑白色蝠鲼展开胸鳍，掠过透出珊瑚颜色的浅水区。',
 turtle:'褐色龟甲映着水光，海龟在青绿色浅礁上方游过。',
 flyingfish:'桥墩下的海浪间，飞鱼展开浅色胸鳍掠过水面。',
 dive:'绿色与粉色的珊瑚覆盖着浅礁，海蜇和海龟在上方游动。',
 jellies:'夜间的珊瑚礁上，两只淡紫色和青色的海蜇发着微光。',
 reef:'海湾中的一小块礁石长满青草和明黄色的向日葵。',
 street:'仰望雨中的长街，发光的锦鲤游过两排霓虹招牌之间。',
 koi:'近处一尾巨大的橘白色锦鲤掠过水母灯牌，身下是湿润的街道。',
 photon:'从高楼俯瞰湿漉漉的街口，红蓝两色的鱼影悬在车流上方。',
 tea:'车票放在墨绿色座椅旁的木桌上，鲸尾从窗外的夜色里抬起。',
 nightcar:'车厢的暖色灯光落在木地板上，车窗外能看到海湾的夜色。',
 wave:'隔海望向源之大树，近处的浪峰上能看到起伏的深色背鳍。',
 azure:'夏日晴空下蓝白列车穿过海面，巨鲸从对岸的树影前跃起。',
 rain:'雨夜里，列车红色尾灯亮起，弧形拱桥在海面上方延伸。',
 close:'近看 4604 的蓝色车身，夜色里能看到灯带和玻璃车窗里的木椅。',
 face:'迎面驶来的蓝白列车亮着两盏车灯，中间是圆形徽记。',
 moonlight:'一轮明月悬在青金色弧形装饰上方，远处山脊隐在夜色里。',
 dawn:'清晨，列车从画面左侧驶来，远处的海面和楼群笼在粉色天光中。'
}
// Unlike the seven scene chapters, this roll keeps its print numbers in
// sequence. Each chapter button simply seeks to a frame on that same strip.
const chapters=[['日光海湾',1],['光影之间',9],['穿城而过',17],['城中小景',24],['逐浪而行',30]]
const annotations={
 dawn:'先看靠海的那排楼。清晨的天光越过铁道，把两岸之间的水面染成浅粉色。',
 azure:'沿海面望向对岸。广告牌立在楼群之间，映进水里的彩色长条被波纹一点点拉开。',
 coffee:'杯碟、点心和一张车票占了半张小桌。越过木窗框，正好能看见树冠。',
 poolside:'屋檐下是一片阴凉。泳道线从阴影里伸出来，到了日光下，水底的蓝砖也亮了。',
 tram:'高架线拐过操场，车窗一节节映出天色。再往下看，跑道就在桥边。',
 rise:'循着楼顶那艘红色邮艇向右看，源之大树的枝叶从广告牌背后探出来。',
 jump:'从水面仰望，能看到鲸腹的纵褶和胸鳍边缘的水花。桥拱就在它背后。',
 dive:'浮在珊瑚上方等一会儿。海蜇的伞盖一收一放，海龟从更高处游过。',
 glass:'救援艇的前窗是一整道弧面。沿雨刷看过去，楼顶的轮廓也随着玻璃弯了。',
 bayview:'东响应站的机坪上，斜阳落在橙红色机身和起落架旁的白线之间。',
 blue:'这是列车出发的时刻。海上还留着日光，沿岸的招牌已经一盏盏亮起来。',
 face:'迎面看过来，车头的灯光、蓝色珐琅和金属包边围着同一枚徽记。下方是车号 4604。',
 lane99:'锦鲤从街口上方游过。把目光放低，雨水里能看见招牌和车灯的倒影。',
 glazing:'沿楼面的窗格慢慢看过去。有的窗里还亮着灯，有的只映出对街的夜色。',
 jellies:'天黑以后，海蜇在浅礁上方亮了起来。透过伞盖，还能看到身后更深的蓝色。',
 rockpool:'顺着海星的腕看过去，白色小点一直排到末端。旁边有一只长满紫色细刺的海胆。',
 oceanseat:'渡轮临窗的座位很低。坐下来望向窗外，船身的轻晃在水线旁最容易看出来。',
 baybus:'在跨海巴士的前排，看雨刷扫过挡风玻璃。路灯在被雨水打湿的路面上拖出长长的光。',
 heart:'地下馆里，苍星之理悬在中庭。顺着环绕它的细线，可以一路找到墙上的拱门。',
 mail:'邮艇与楼顶的停泊标记刚好重叠。从天台往外望，下一座岛已经亮灯了。',
 rolling:'车身的蓝漆一直延伸到轮架上方。靠近钢轨看，车轮边缘有一道被磨亮的细线。',
 saltline:'桥墩上竖着一把潮尺。看准靠近水面的几格，再回到现场，等一阵浪涌上来。',
 runby:'在弯道旁等一班车。两条钢轨先在远处靠拢，车头再从接触网下转过来。',
 counter:'一杯带走，一杯留下。沿着木纹找那张小票，店号就印在上面。',
 patisserie:'玻璃柜里摆着今天的甜点。放大看看蛋糕的夹层和每只托盘前的小价签。',
 calico:'睡莲旁有几尾锦鲤。水面的楼影一晃，鱼背的花纹就藏进了云影里。',
 lily:'贴着池面看，莲叶的边缘微微翘起。一条锦鲤正从花下穿过。',
 rootway:'树根间的小路收在一扇拱门前。沿着门框的光往上看，光线又回到了树里。',
 reader:'在一排排档案中找到带金色边框的抽屉。回到现场，跟取档车去下一层。',
 gull:'从海鸥身边看过去，一列蓝白色的车正好过桥。翼尖的几根黑羽在风里分开了。',
 turtle:'海龟从浅礁上方游过，背甲上的纹路和海底的石头一样，深浅各不相同。',
 dolphins:'海豚跃起时，后面还留着一小片白浪。它们再入水时，水花会落在不同的地方。'
}
const make=async(root=path.join(__dirname,'..','发行'))=>{
 const sharp=require('sharp')
 const gallery=path.join(root,'实景'),w=288,h=162,columns=9
 assert.equal(new Set(scenes.flatMap(q=>q[2])).size,frames.length)
 assert.equal(scenes.flatMap(q=>q[2]).length,frames.length)
 assert.equal(plates.length,32)
 const prints=plates.map(({file,id,samples,view})=>{
   assert.ok(annotations[id],'Missing print caption for '+id)
   const minutes=Math.floor(view[3]*60+.00001)
   const time=[Math.floor(minutes/60),minutes%60].map(v=>String(v).padStart(2,'0')).join(':')
   return {file,text:annotations[id],time,samples}
 })
 const pictures=[...frames,...prints],rows=Math.ceil(pictures.length/columns)
 const sheet=[]
 for(const [i,q] of pictures.entries()){
   const k=i<frames.length?1:2
   const file=path.join(root,k===1?'实景':'摄影',q.file),pic=sharp(file)
   const {width,height}=await pic.metadata()
   assert.equal(width,1920*k,q.file);assert.equal(height,1080*k,q.file)
   sheet.push({input:await pic.resize(w,h,{kernel:'lanczos3'}).png().toBuffer(),left:i%columns*w,top:Math.floor(i/columns)*h})
 }
 const thumbs=await sharp({create:{width:columns*w,height:rows*h,channels:3,background:'#080f1c'}}).composite(sheet).webp({quality:85}).toBuffer()
 const visual=frames.map(({id})=>{assert.ok(descriptions[id],'Missing image description for '+id);return descriptions[id]})
 const record={scenes,story,hints,files:frames.map(v=>v.file),visual,chapters,prints,rows,columns}
 const template=fs.readFileSync(path.join(__dirname,'album.html'),'utf8')
 const withMovie=fs.existsSync(path.join(root,'海湾纪行·实机巡游.mp4'))
 const html=(withMovie?template:template.replace('<a href="../海湾纪行·实机巡游.mp4">实机巡游</a>',''))
   .replace('__DATA__',()=>JSON.stringify(record).replace(/</g,'\\u003c')).replace('__PROOF__',()=>thumbs.toString('base64'))
 fs.writeFileSync(path.join(gallery,'观景图册.html'),html)
 console.log('81 full-size photographs, seven chapters,',prints.length,'4K frames, contact sheet',thumbs.length,'bytes')
 return thumbs
}
make.regions=scenes.map(([name,,members])=>[name,members])
module.exports=make
if(require.main===module)make(process.argv[2]&&path.resolve(process.argv[2])).catch(e=>{console.error(e);process.exitCode=1})
