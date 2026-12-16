// In-house type, illustrations and industrial artwork for the harbour walk.
// Replay from studio/ with Node, Playwright and a Windows CJK font installed.
const fs=require('fs'),path=require('path')
function plates(){
  const plate=document.createElement('canvas')
  plate.width=plate.height=2048
  const g=plate.getContext('2d'),pi=Math.PI,tau=pi*2,white='#f5f2dc',navy='#0a2132',teal='#00e3c7',sand='#ffcc83',yellow='#ffc543',red='#ec5146',black='#080f1a'
  let W=0,H=0,state=460415
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
  const dot=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,tau);g.fill()}
  const line=(x,y,u,v,w,color)=>{g.lineWidth=w;g.strokeStyle=color;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
  const oval=(x,y,w,h,c,a=0)=>{g.beginPath();g.ellipse(x,y,w,h,a,0,tau);g.fillStyle=c;g.fill()}
  const typ=(s,x,y,size,c=white,anchor='left',max=2000,weight='bold',font='"Microsoft YaHei", Arial, sans-serif')=>{
    g.fillStyle=c;g.font=weight+' '+size+'px '+font;g.textBaseline='middle';g.textAlign=anchor;g.fillText(s,x,y,max)
  }
  const rect=(x,y,w,h,c,a=3)=>{g.lineWidth=a;g.strokeStyle=c;g.strokeRect(x,y,w,h)}
  const arc=(x,y,w,a,b,c,t)=>{g.beginPath();g.arc(x,y,w,a,b);g.strokeStyle=c;g.lineWidth=t;g.stroke()}
  const gradient=(a,b,h=H)=>{const v=g.createLinearGradient(0,0,0,h);v.addColorStop(0,a);v.addColorStop(1,b);return v}
  const tile=(i,w,h,c,fn)=>{
    W=w;H=h;g.save();g.translate((i%4)*512,(i>>2)*256);g.beginPath();g.rect(0,0,512,256);g.clip()
    box(0,0,512,256,c);g.translate(4,4);g.scale(504/w,248/h);fn();g.restore()
  }
  const wave=(x,y,w,a,t,c)=>{
    g.lineWidth=t;g.strokeStyle=c;g.beginPath()
    for(let i=0;i<=36;i++){
      let z=x+i/36*w,v=y+a*Math.sin(i/36*tau*2)
      if(i)g.lineTo(z,v);else g.moveTo(z,v)
    }
    g.stroke()
  }
  const emblem=(x,y,r,c,ink)=>{
    dot(x,y,r,c);dot(x,y-r*.27,.267*r,ink)
    wave(x-r*.75,y+r*.19,r*1.5,r*.087,r*.132,ink)
    wave(x-r*.51,y+r*.46,r*1.04,r*.074,r*.091,ink)
  }
  const hatch=(x,y,n,c,w=3,h=18)=>{for(let i=0;i<n;i++)line(x+i*w,y,x+i*w+5,y+h,.88*w,c)}
  const code=(x,y,w,h,c)=>{for(let i=x;i<x+w;){let d=1+Math.floor(rand()*2.9);box(i,y,d,h,c);i+=d+1+rand()*3}}
  const paper=(color)=>{for(let i=0;i<2900;i++)box(rand()*W,rand()*H,rand()*1.2+.26,rand()*1.9+.2,color)}
  // Entry marquees. Trim by thirds where the entrances have different tenants.
  tile(0,756,333,'#0e212b',()=>{
    const lines=[['青叶书房','AOBA  BOOKS','#134946'],['泊岸公寓','QUAY  LOFTS','#203547'],['海风旅馆','SEABREEZE  INN','#592d35']]
    for(let j=0;j<3;j++){
      const y=111*j,[name,eng,floor]=lines[j]
      box(0,y,W,111,floor)
      typ(name.split('').join(' '),25,y+56,59,white,'left',315)
      line(374,y+23,374,y+86,2,sand)
      typ(eng,409,y+56,32,sand,'left',311)
    }
  })
  tile(1,840,136,'#e7ca9d',()=>{
    box(0,0,W,H,gradient('#efdabc','#e6c78e'));const ink='#492823'
    arc(68,66,43,0,tau,ink,3.4);oval(69,65,20,32,ink,.55)
    arc(47,52,24,-.19,1.09,sand,3);arc(85,86,22,2.94,4.51,sand,3)
    typ('航 迹 咖 啡',152,69,74,ink,'left',385)
    typ('W A K E',565,46,35,ink)
    typ('COFFEE & BAKE',565,91,24,ink,'left',246)
    rect(1,2,W-2,H-4,ink,3)
  })
  tile(2,320,465,'#102726',()=>{
    rect(6,8,W-12,H-16,white,2);typ('今 日 烘 焙',160,52,36,white,'center')
    line(25,91,295,91,2,sand)
    for(const [i,[name,price]] of [['海盐拿铁','22'],['西柚气泡水','16'],['双份浓缩','18'],['焦糖可颂','09'],['奶酪贝果','12']].entries()){
      typ(name,24,128+i*48,26,white);typ(price,289,128+i*48,28,sand,'right')
      for(let j=0;j<6;j++)dot(171+j*12,128+i*48,1.6,white)
    }
    typ('WAKE    •    COFFEE',160,392,20,sand,'center',264)
    wave(70,424,180,7,3,white);paper('#f6dec735')
  })
  // Transit shelter posters printed on translucent paper.
  tile(3,300,538,'#043357',()=>{
    box(0,0,W,H,gradient('#77ecdb','#00365f',478))
    for(let i=0;i<245;i++){
       const x=rand()*320,y=153+rand()*299
       box(x,y,2+rand()*19,1+rand()*2,'#fff5cb3d')
    }
    dot(203,217,80,'#ffeacc')
    g.save();g.translate(148,276);g.rotate(-.58)
    oval(0,0,120,35,navy);oval(53,0,73,42,navy)
    oval(70,19,53,21,'#1c999f')
    oval(0,22,22,60,navy,-.64)
    for(const d of [1,-1])oval(-121,22*d,18,47,navy,-.79*d)
    dot(88,-5,3,sand);g.restore()
    for(let i=0;i<4;i++)arc(197,219,92+i*5,-1.43,.06,white,1.1)
    typ('鲸 歌 入 海',148,65,43,navy,'center',260);typ('S O N G   O F   T I D E S',147,112,14,navy,'center',250)
    typ('外 海 生 物 观 测 季',147,456,23,white,'center',258)
    line(20,489,280,489,2,white);typ('海 湾 纪 行     ×     鲸 湾',150,512,15,white,'center')
    paper('#fffcdc28')
  })
  tile(4,300,538,'#de5b3f',()=>{
    box(0,0,W,H,gradient('#d3473c','#ffb052',333));dot(97,224,101,'#ffeab3')
    for(let i=0;i<20;i++){let x=i*18,h=24+rand()*94;box(x,337-h,14,h,'#c74938')}
    for(let i=0;i<5;i++)wave(-30,348+i*12,374,22,31,i<2?'#742947':'#152642')
    box(0,394,320,166,'#152642');typ('夏 夜 风',150,65,56,white,'center')
    typ('S U M M E R   N I G H T S',150,124,14,white,'center')
    typ('海 风 音 乐 会',150,429,31,white,'center');typ('08.24   20:30',150,478,32,sand,'center')
    typ('L I V E   A T   T H E   B A Y',150,513,13,white,'center')
    paper('#f6f3db3f')
  })
  tile(5,320,500,'#dbded5',()=>{
    box(0,0,W,73,'#154e64');typ('L02',16,38,47,white)
    typ('内 湾 环 线',298,26,26,white,'right');typ('BAY CIRCULAR',298,55,16,sand,'right')
    box(14,92,290,149,'#91ccd2')
    for(let i=0;i<5;i++)arc(112,167,29+i*17,0,tau,'#f6f1ea',11)
    line(35,109,194,215,7,'#f6f1ea');line(14,211,217,129,6,'#f6f1ea')
    arc(112,167,62,0,tau,'#076284',6)
    for(let i=0;i<5;i++){
      const a=i*tau/5-1.57,x=112+62*Math.cos(a),y=167+62*Math.sin(a)
      dot(x,y,7.8,navy);dot(x,y,4.3,white)
    }
    box(228,92,76,149,'#166481')
    arc(266,158,23,-1.5,3.91,white,4)
    line(270,134,281,135,4,white);line(270,134,274,144,4,white)
    typ('环行',266,212,21,white,'center')
    const names=['游光长街','海风公园','青叶码头','海湾广场','滨海大道']
    line(32,273,32,427,6,'#0a7085')
    for(let i=0;i<names.length;i++){
      const y=274+i*38
      dot(32,y,11,navy);dot(32,y,4,white)
      typ(names[i],63,y,22,navy);typ(['01','02','03','04','05'][i],286,y,23,navy,'right')
    }
    box(14,458,292,29,'#065e73');typ('环城巴士   /   BAY  TRANSIT',160,473,16,white,'center')
  })
  tile(6,244,292,'#014c69',()=>{
    box(0,0,W,108,navy);typ('L02',87,55,72,sand,'center',139)
    dot(196,55,33,white);typ('01',196,57,36,navy,'center')
    typ('游光长街',122,158,42,white,'center');typ('LIGHT AVE',122,204,25,white,'center')
    line(22,239,222,239,2,teal);typ('内 湾 环 线',122,266,22,white,'center')
  })
  tile(7,810,135,'#0c1d24',()=>{
    typ('L02',28,68,77,'#fbb650');line(216,15,216,117,2,'#6a9c98')
    typ('内湾环线',242,69,64,white)
    typ('BAY LOOP',554,45,37,teal)
    typ('无人接驳巴士',554,91,27,white)
    for(let j=0;j<H;j+=5)box(0,j,W,1,'#080d1182')
  })
  // The vending machine has a proper dispensing door and independent cans,
  // price keys and reader. These elements share the same printed stock.
  tile(8,520,135,'#cc432c',()=>{
    box(0,0,W,H,gradient('#d23617','#fb5b29'))
    emblem(71,67,50,white,red)
    typ('波  子',158,54,73,white);typ('COLD',377,50,30,sand)
    typ('海  湾  限  定  汽  水',165,110,24,white);wave(379,81,85,5,4,sand)
  })
  tile(9,760,219,white,()=>{
    const colors=['#de4329','#1775ac','#efbd45','#227138']
    for(let i=0;i<4;i++){
      const x=i*190
      box(x,0,190,219,colors[i]);box(x,13,190,4,white);dot(x+95,82,44,white)
      wave(x+57,78,76,13,9,colors[i])
      typ(['苏打','海盐','柠檬','冷茶'][i],x+95,156,42,white,'center')
      typ(['SODA','SALT','LEMON','TEA'][i],x+95,193,18,white,'center')
    }
  })
  tile(10,850,78,'#f8f1cb',()=>{
    for(let i=0;i<7;i++){
      let x=i*121.43
      box(x+6,2,110,24,'#296ca7');typ('冷饮',x+60,14,21,white,'center')
      typ('¥'+[3,5,4,4,6,5,3][i],x+60,48,37,navy,'center')
    }
  })
  tile(11,270,400,black,()=>{
    box(8,8,254,75,'#022f37')
    typ('C A R D',135,48,41,teal,'center')
    for(let i=1;i<=4;i++)arc(86,178,30*i,-.51,.51,white,7)
    box(31,114,46,123,'#76e3c3')
    typ('刷卡支付',135,288,38,white,'center')
    line(31,334,236,334,3,teal);typ('感 应 区',135,367,28,teal,'center')
  })
  tile(12,450,249,'#eae8d5',()=>{
    box(6,6,438,70,yellow);typ('注意  ·  ELECTRIC',26,40,34,black)
    typ('设备编号     UA-4604',24,108,27,navy)
    code(24,138,267,54,black);typ('检修联系    06  /  05',24,215,18,black)
    rect(337,103,84,84,navy,8);typ('06',379,145,42,navy,'center')
  })
  tile(13,840,97,'#f6eac4',()=>{
    typ('航迹  /  MENU',26,47,44,navy)
    typ('咖啡     茶     烘焙     季节特饮',397,47,37,'#663932','left',408)
    box(12,88,W-24,4,red)
  })
  tile(14,435,332,'#934129',()=>{
    dot(219,127,88,'#eebc77')
    oval(218,125,64,67,'#fff3db');oval(218,123,54,55,'#804439');arc(273,134,21,-1.28,1.06,white,7)
    oval(206,122,13,26,white,-.7);oval(230,122,13,26,white,.7)
    typ('WAKE  COFFEE',219,258,39,white,'center');typ('每 日 现 磨',219,300,19,sand,'center')
    paper('#fbc88a35')
  })
  tile(15,444,363,'#1a3441',()=>{
    box(0,0,W,52,sand);typ('开 放 时 间    /    HOURS',21,26,23,black)
    for(let i=0;i<3;i++){
     const y=89+i*82
     typ(['周一至周五','周六至周日','法定节假日'][i],22,y,28,white)
     typ(['09:00 - 21:00','10:00 - 22:00','10:00 - 18:00'][i],422,y,26,teal,'right')
     line(23,y+33,421,y+33,1,white)
    }
    typ('BOOKS    •    PRINTS    •    VINYL',221,330,18,sand,'center')
  })
  tile(16,630,172,'#087556',()=>{
    arc(68,89,35,0,tau,white,9);arc(189,89,35,0,tau,white,9)
    for(let [a,b,c,d] of [[68,89,116,89],[116,89,96,37],[96,37,68,89],[116,89,164,51],[96,45,164,51],[189,89,159,32],[156,32,176,32],[89,30,109,30]])line(a,b,c,d,7,white)
    typ('海 湾 单 车',262,60,55,white);typ('B A Y   /   B I K E',264,123,34,teal)
  })
  tile(17,380,338,navy,()=>{
    typ('前  台',190,111,91,white,'center')
    typ('RECEPTION',190,207,37,sand,'center')
    line(31,248,352,248,2,teal)
    typ('24 H     /     1F',190,296,39,teal,'center')
  })
  tile(18,332,333,'#085a64',()=>{
    rect(8,8,316,317,white,5)
    typ('A',166,122,193,white,'center')
    typ('入   口',166,238,39,white,'center')
    typ('ENTRANCE',166,286,24,teal,'center')
  })
  tile(19,307,508,'#ebc532',()=>{
    box(0,0,W,H,gradient('#ffdd3c','#ef613b'))
    typ('海 边',150,54,57,navy,'center');typ('的 夏 天',150,116,52,navy,'center')
    g.save();g.translate(152,290);g.rotate(.32)
    for(const [x,y] of [[-87,14],[34,-45]]){dot(x,y,68,'#f28425');dot(x,y,59,white);dot(x,y,55,'#ffb52e');for(let j=0;j<8;j++)line(x,y,x+55*Math.cos(j*.7854),y+55*Math.sin(j*.7854),3,white)}
    box(-56,-97,112,191,'#0382a1');oval(0,-97,55,7,white);oval(0,94,55,7,'#bdd6da')
    emblem(0,-31,42,white,navy);typ('汽 水',0,44,30,sand,'center')
    g.restore()
    typ('气 泡 冰 饮',153,466,38,white,'center');paper('#f6f3db3b')
  })
  tile(20,486,250,'#0a2631',()=>{
    typ('点 单',31,51,49,white);typ('PICK  UP',292,54,31,teal)
    box(26,101,171,122,teal);typ('01',112,162,70,navy,'center')
    for(let j=0;j<3;j++){box(221,104+40*j,232,31,'#315669');box(238,115+40*j,102+j*32,8,white)}
  })
  tile(21,260,314,'#d58d1a',()=>{
    box(0,0,W,212,'#184450');arc(129,106,78,0,tau,teal,6)
    for(const x of [103,151])box(x,42,11,43,white)
    box(86,83,91,42,white);oval(131,122,45,22,white);box(123,124,16,37,white)
    typ('充 电',130,257,43,navy,'center')
  })
  tile(22,366,510,'#eae0c6',()=>{
    typ('海湾日报',183,61,68,navy,'center')
    line(12,118,354,118,4,red);typ('BAY JOURNAL',182,141,26,navy,'center')
    box(16,172,333,144,'#5490b9');dot(272,210,26,white)
    for(let i=0;i<12;i++){let h=rand()*74+20;box(27+i*24,308-h,19,h,'#113d48')}
    typ('夏季航线开放',182,353,35,navy,'center')
    for(let j=0;j<5;j++)for(let i=0;i<3;i++)box(22+i*112,386+j*20,69+rand()*29,8,'#5d6263')
  })
  tile(23,400,252,'#194857',()=>{
    typ('环',36,113,108,white);typ('内湾',187,83,52,white);typ('LOOP',193,152,34,yellow)
    box(4,226,389,13,teal)
  })
  tile(24,632,216,'#195069',()=>{
    rect(3,3,W-6,H-6,white,5);typ('游 光 长 街',322,78,77,white,'center')
    typ('LIGHT  AVENUE',316,158,46,'#cbeff2','center')
  })
  tile(25,640,224,'#1b5363',()=>{
    rect(4,4,W-8,H-8,white,5);typ('滨 海 大 道',320,83,78,white,'center')
    typ('BAY  BOULEVARD',320,169,42,'#cbeff2','center')
  })
  tile(26,380,502,'#3a194a',()=>{
    box(0,0,W,H,gradient('#291641','#de4268'))
    typ('夜 航',188,72,76,white,'center');typ('FREQUENCY',188,143,34,sand,'center')
    for(let j=0;j<15;j++)arc(188,302,11*j,0,tau,j%2?teal:'#eb486e',2)
    dot(189,298,71,'#140e28');dot(189,298,16,red)
    typ('96.4',190,462,55,white,'center')
  })
  tile(27,380,473,'#d1b369',()=>{
    box(0,0,W,H,gradient('#f79a41','#fde499'))
    typ('沿岸旅行',190,65,65,navy,'center');typ('BAY  TRAVEL',190,142,44,navy,'center')
    for(let k=0;k<6;k++)wave(0,206+k*39,382,29,48,['#42bdc7','#0a7478','#156a76','#155469','#102b3d','#071b31'][k])
    typ('SUMMER',190,420,42,white,'center')
  })
  tile(28,472,470,'#343e46',()=>{
    dot(236,234,229,'#555d63')
    for(let j=0;j<72;j++){
      const s=j*tau/72
      g.save();g.translate(236,234);g.rotate(s)
      for(let i=1;i<6;i++)box(49+i*31,j%2===0?0:-5,20,6,'#26333d')
      g.restore()
    }
    for(const r of [60,187,218]){arc(236,234,r,0,tau,'#1d2a32',6);arc(236,234,r-7,0,tau,'#7f8784',4)}
    emblem(236,234,52,'#999d96','#28323b');paper('#e5eaed31')
  })
  tile(29,508,224,'#414957',()=>{
    rect(4,4,W-8,H-8,'#9ca697',5)
    for(let i=0;i<15;i++)for(let j=0;j<2;j++){
      box(18+i*32,15+j*101,19,92,'#8e928f')
      box(19+i*32,16+j*101,15,89,'#0c1522')
    }
    paper('#ffffff30')
  })
  tile(30,456,285,'#f2d7a3',()=>{
    box(0,0,W,H,gradient('#f2d6b2','#d29958'))
    typ('海 湾 书 报',228,83,61,'#5b3932','center')
    typ('COAST  PRESS',228,175,41,'#6d4633','center')
    line(31,237,419,237,5,'#794535')
  })
  tile(31,244,292,'#014c69',()=>{
    box(0,0,W,108,navy);typ('L02',87,55,72,sand,'center',139)
    dot(196,55,33,white);typ('05',196,57,36,navy,'center')
    typ('滨海大道',122,158,42,white,'center');typ('BAY BLVD',122,204,25,white,'center')
    line(22,239,222,239,2,teal);typ('内 湾 环 线',122,266,22,white,'center')
  })
  return plate.toDataURL('image/webp',.947).split(',')[1]
}
if(require.main===module)require('./browser.cjs')(async p=>{
  await p.context().setOffline(true)
  const bytes=Buffer.from(await p.evaluate(plates),'base64')
  if(bytes.length<40000)throw Error('Print stock incomplete')
  fs.writeFileSync(path.join(__dirname,'plates/quayside.webp'),bytes)
  console.log('quayside.webp',bytes.length)
})
module.exports=plates
