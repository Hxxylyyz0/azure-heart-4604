// Shared architectural maps. Made once per scene from metres, typographic
// outlines and a fixed seed. Glass, mechanical cladding and moving displays
// are drawn inside the existing street batches, including the mirror pass.
const districtSkins=new WeakMap()
function citySkin(T,scene){
 if(districtSkins.has(scene))return districtSkins.get(scene)
 const tau=Math.PI*2,noise=rng(876112),sample=list=>list[Math.floor(noise()*list.length)]
 function paint(w,h){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h
  const g=cv.getContext('2d',{alpha:false})
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function ellipse(x,y,r,b,c,a=0){g.beginPath();g.ellipse(x,y,r,b,a,0,tau);g.fillStyle=c;g.fill()}
  function stroke(x,y,u,v,c,w=1){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
  function fade(x,y,u,v,...colors){
   const p=g.createLinearGradient(x,y,u,v)
   colors.forEach((c,i)=>p.addColorStop(i/(colors.length-1),c));return p
  }
  function glow(x,y,r,c){
   const p=g.createRadialGradient(x,y,0,x,y,r);p.addColorStop(0,c);p.addColorStop(1,c.slice(0,7)+'00')
   rect(x-r,y-r,2*r,2*r,p)
  }
  function text(label,x,y,size,ink,align='center',width=1000,weight=900,font='"Microsoft YaHei", sans-serif'){
   g.font=weight+' '+size+'px '+font;g.textAlign=align;g.fillStyle=ink;g.fillText(label,x,y,width)
  }
  function texture(repeat=true,srgb=true){
   const texture=new T.CanvasTexture(cv)
   if(repeat)texture.wrapS=texture.wrapT=T.RepeatWrapping
   if(srgb)texture.colorSpace=T.SRGBColorSpace
   texture.anisotropy=2
   return texture
  }
  return {g,rect,ellipse,stroke,fade,glow,text,texture}
 }
 // A tiled cutaway. The ceiling strips, lamps and desks occupy the rear
 // wall. The shader moves that plane behind a separate set of mullions.
 function rooms(){
  const {g,rect,ellipse,stroke,fade,glow,texture}=paint(1024,1024)
  const inks=['#ffd096','#ffae70','#98dcff','#f9f7dc','#fff2cc','#93caff','#ff8657','#88ebe6','#cca6ff']
  for(let j=0;j<16;j++){
   let work=noise()>.45,band=sample(inks),hot=noise()*.5+.2
   for(let i=0;i<16;i++){
    g.save();g.translate(i*64,j*64);g.beginPath();g.rect(0,0,64,64);g.clip()
    if(i%3===0){work=noise()>.44;band=sample(inks);hot=noise()*.54+.2}
    const tone=work?band:sample(inks)
    const lit=noise()<hot,ink=lit?tone:'#7094ad',pale=lit?'#fff9d9':'#5c7aa0',shadow='#081225'
    const light=noise()*48+8,ceiling=9+noise()*8,floor=49+noise()*9
    rect(0,0,64,64,shadow)
    g.globalAlpha=lit?(.46+.48*noise()):.135
    rect(0,0,64,64,fade(0,2,0,64,'#0e1626',ink,'#152337','#272e3b'))
    rect(0,ceiling,64,floor-ceiling,fade(0,ceiling,0,floor,ink,'#112039'))
    rect(0,0,64,ceiling,fade(0,0,0,ceiling,'#0a1425',ink,'#433649'))
    if(work){
     for(let q=-1;q<=2;q++){
      let X=q*29+(i%2)*13
      rect(X,ceiling,1.7,floor-ceiling,'#203145af')
      stroke(X,ceiling,X-6,0,'#314056')
      rect(X+3,ceiling*.58,22,2.88,ink)
      rect(X+3,ceiling*.58+.75,22,1.37,pale)
     }
     for(let k=0;k<3;k++){
      let X=1+k*21,Y=41+noise()*5
      rect(X,Y,20,2,shadow);rect(X+3,Y+2,2,52-Y,shadow)
      rect(X+10,Y-5,2,5,'#142337')
      rect(X+3,Y-11,15,8,shadow)
      if(noise()<.57)rect(X+4,Y-10,13,6,sample(['#9bebff','#3c80bf','#3890c2','#606884']))
      ellipse(X+8,Y+1,4,6,shadow)
     }
     rect(2,17,16,1.5,pale);rect(31,17,26,1.5,pale)
    }else{
     if(noise()>.38){
      rect(19,22,22,12,shadow);rect(20,23,20,10,sample(['#bb7956','#23649b','#1c3554','#401851']))
     }
     rect(2,40,60,12,'#302433')
     rect(4,37,27,8,'#574049');rect(34,37,24,8,'#443642')
     rect(light,41,1.2,13,shadow)
     glow(light,34,23,ink+'bd');rect(light-5,33,11,5,ink);rect(light-4,37,9,1,pale)
     let X=noise()<.5?7:56
     rect(X-3,42,6,10,shadow)
     for(let q=0;q<8;q++){
      let d=noise()*16-8,t=27+noise()*14
      stroke(X,46,X+d,t,'#132339',.88)
      ellipse(X+d,t,1.5,4,'#1b3038',d*.13)
     }
    }
    let shade=noise()
    if(shade<.28){
     let blind=10+noise()*41
     rect(0,0,64,blind,'#202a3c99')
     for(let k=2;k<blind;k+=2.94)rect(0,k,64,1.18,'#0d1c2ddd')
     rect(0,blind,64,1.3,'#1b2a40')
    }else if(shade<.57){
     const width=6+noise()*25
     for(let k=0;k<width;k+=3.4)rect(k,0,3.8,64,fade(k,0,k+3.8,0,'#1a243b',ink+'91'))
    }
    if(!lit&&noise()<.26)rect(46,36,6,4,'#9ef6ff')
    if(noise()>.86)rect(0,0,64,64,'#081423b4')
    g.restore()
   }
  }
  return texture()
 }
 // A reflection horizon. The skyline, scattered windows and vertical
 // streaks in the water share an azimuth. The sky tint follows the day.
 function panorama(){
  const {g,rect,stroke,fade,texture}=paint(2048,512)
  rect(0,0,2048,512,fade(0,0,0,512,'#abcfe9','#f9fcff','#c5ebff','#486375','#0c1d35'))
  for(let l=0;l<3;l++){
   let x=0
   while(x<2048){
    const w=14+noise()*53,ht=11+(noise()**1.8)*137+(2-l)*20
    const ink=sample(['#ffa866','#c6ecff','#ff5b79','#38d9ff','#fffaae'])
    const tint=['#7d9bb1','#496680','#223451'][l]
    rect(x,292-ht,w,ht,tint)
    rect(x+w*.2,287-ht,w*.58,7,tint)
    rect(x+w*.68,292-ht,w*.32,ht,'#0d1a3942')
    for(let j=0;j<w-3;j+=4)for(let k=0;k<ht-7;k+=5)if(noise()<.33)rect(x+j,289-k,2,1.5,ink)
    if(noise()<.5){
     rect(x+1,293-ht,1.7,ht*.8,ink);rect(x+1,293-ht,w-2,1.56,ink)
     for(let k=0;k<17;k++)stroke(x+noise()*5-2,298+k*5,x+noise()*7,300+k*5,ink+'86',1)
    }
    x+=w+noise()*19
   }
  }
  const tex=texture();tex.wrapT=T.ClampToEdgeWrapping
  return tex
 }
 // A packed map. Red is the coated panel and vents, green is rain run-off
 // and brushed metal grain, blue is aggregate for the street surface.
 function cladding(){
  const {g,rect,text,texture}=paint(512,512)
  rect(0,0,512,512,'#a40803')
  for(let i=0;i<4;i++)for(let j=0;j<6;j++){
   let x=i*128,y=j*85.333
   rect(x,y,128,85.34,'#290000');rect(x+1.8,y+1.8,125.8,83.2,'#de0000')
   rect(x+1.8,y+3,125,82,'rgb('+Math.floor(132+noise()*58)+',0,0)')
   if((j===2&&i===1)||(j===5&&i===3)){
    rect(x+9,y+25,109,47,'#370000')
    for(let v=0;v<8;v++){rect(x+11,y+27+v*5.4,106,2,'#9b0000');rect(x+11,y+27+v*5.4,106,1,'#d30000')}
   }else if(noise()<.22){
    rect(x+9,y+9,35,14,'#6c0000')
    for(let z=0;z<6;z++)rect(x+12+z*5,y+11,2,8,'#ca0000')
    text('E '+(j+3)+(i+1),x+67,y+73,10,'#7f0000')
   }else if(noise()<.42){
    rect(x+14,y+8,99,1.5,'#770000')
    rect(x+14,y+10,99,1.2,'#f10000')
    rect(x+14,y+75,99,1.5,'#770000')
   }
   for(let u of [6,122])for(let v of [6,79]){
    rect(x+u-1,y+v-1,2.1,2.1,'#5d0000');rect(x+u,y+v,1,1,'#ff0000')
   }
  }
  const image=g.getImageData(0,0,512,512),a=image.data
  for(let x=0;x<512;x++){
   const streak=noise(),grain=noise()*19
   for(let y=0;y<512;y++){
    const n=(y*512+x)*4
    a[n+1]=102+grain-33*streak+noise()*56+19*Math.sin(y*.016+streak*6)
    a[n+2]=64+noise()*128
   }
  }
  g.putImageData(image,0,0)
  return texture(true,false)
 }
 // Three formats on a single sheet, with unprinted gutters at every edge.
 // 0–7 are the waterfront commissions, 8–23 the enamel blades,
 // 24–39 are the horizontal fascia signs over the shopping galleries.
 function marquees(){
  const {g,rect,ellipse,text,fade,glow,stroke,texture}=paint(2048,2048)
  const ads=[
   ['鲸歌','WHALESONG','海上音乐季','#101035','#155ed0','#ff489f','#a1f8ff'],
   ['浪涌','SURGE','海盐冰汽水','#2a091d','#f52230','#ffab26','#fff9b4'],
   ['深蓝','HADAL','深海之夜','#080728','#20138d','#827aff','#9bfff8'],
   ['飞鱼','AIR POST','潮汐空邮','#53012a','#ff2660','#ff7656','#fff1ca'],
   ['镜潮','GLASS TIDE','棱镜艺术展','#041124','#065551','#1effaa','#f0ff89'],
   ['夜航','NIGHT LINE','星湾夜游','#12133f','#611a93','#ff54c9','#ffd876'],
   ['星砂','STARCREAM','双球冰淇淋','#45163a','#f3599a','#ff907a','#fff38f'],
   ['极昼','DAYBREAK','黑胶唱片行','#220d2b','#d93608','#ffb600','#faffb0']
  ]
  const shop=[
   ['北辰酒店','POLARIS HOTEL'],['云笺空邮','SKY POST'],['长昼工坊','SUNWORKS'],['东湾影城','EAST CINEMA'],
   ['星砂唱片','STAR RECORDS'],['蓝岸咖啡','BLUE COFFEE'],['月相书店','MOON BOOKS'],['海盐冰室','SALT ICE'],
   ['鲸湾温泉','WHALE SPA'],['潮生花店','TIDE FLORA'],['霓潮夜市','NEON MARKET'],['雾岬旅舍','MIST INN'],
   ['夏岛果饮','ISLE JUICE'],['千帆车社','SAIL CYCLES'],['白帆旅馆','SAIL HOTEL'],['南风夜航','WIND LINE']
  ]
  const shades=[
   ['#160f28','#ff2459','#ffe9c6'],['#05304d','#36ffff','#a5ffff'],['#ffbe2a','#632414','#180e24'],['#511919','#ff8552','#ffefa1'],
   ['#4f174a','#ff5fcf','#ffe5fc'],['#123973','#57caf7','#eeffff'],['#142839','#f0d190','#ffecb4'],['#d7fdfa','#349ec1','#1a2c6c'],
   ['#7a0a27','#ffba75','#fff3db'],['#06302d','#43f9bf','#e3ffe1'],['#440843','#ff329f','#fff5dd'],['#3e2c52','#c470ff','#ffd4ff'],
   ['#ff742a','#a9341c','#301324'],['#022338','#2dfcb3','#c8ffee'],['#1e1544','#fe66df','#fffdce'],['#212340','#ff5316','#ffd676']
  ]
  const white='#fff9e7'
  const path=(d,c,w=0)=>{
   const q=new Path2D(d)
   if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke(q)}
   else{g.fillStyle=c;g.fill(q)}
  }
  const arc=(x,y,r,c,w=2,a=0,b=tau)=>{
   g.beginPath();g.arc(x,y,r,a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke()
  }
  const latin=(str,x,y,size,c,width=216,align='center')=>text(str,x,y,size,c,align,width,900,'Arial Black, Arial, sans-serif')
  const star=(x,y,r,h,c)=>{
   g.save();g.translate(x,y);g.scale(r,h)
   path('M0 -1 Q.04 -.04 1 0 Q.04 .04 0 1 Q-.04 .04 -1 0 Q-.04 -.04 0 -1',c)
   g.restore()
  }
  for(let i=0;i<ads.length;i++){
   let [zh,en,desc,bg,body,accent,paper]=ads[i]
   g.save();g.translate(256*i,0);g.beginPath();g.rect(0,0,256,640);g.clip()
   rect(0,0,256,640,bg)
   rect(4,4,248,632,fade(26,0,200,610,bg,body,bg))
   let pale=i===1||i===3||i===6
   if(pale)rect(4,4,248,632,fade(0,0,151,660,body,accent,body))
   if(i%2===0){
    for(let j=-7;j<10;j++)stroke(0,132+j*49,256,95+j*49,white+'20')
    for(let j=0;j<160;j++)ellipse(noise()*256,noise()*480,noise()*1+.3,noise()*1+.2,white+'80')
   }else{
    g.save();g.rotate(-.28)
    for(let j=-12;j<11;j++)rect(j*26,0,3,620,(i%3?white:bg)+'28')
    g.restore()
   }
   const top=i%3!==0
   const mark=pale?bg:paper
   rect(19,22,32,4,mark);rect(19,30,22,4,mark)
   latin('0'+(i+1),236,36,17,mark,34,'right')
   latin(en,129,top?180:538,en.length>8?24:34,mark,213)
   text(zh,128,top?143:501,110,pale?white:paper,'center',215)
   if(!top){
    latin(i===0?'AQUA   /   LIVE':i===3?'EXPRESS':'ICE   /   CREAM',128,74,21,mark,202)
   }
   g.save();g.translate(128,top?351:235)
   if(i===0){
    // Humpback breaching through a bank of horizontal starlight.
    glow(-22,-15,181,'#788cffcf')
    for(let j=0;j<8;j++)arc(0,0,119-j*7,accent+(j%2?'a6':'55'),j%2?3:1,2.26,5.5)
    ellipse(15,-38,80,80,fade(0,-114,0,40,'#ffe1b3','#ff419b','#824dde'))
    for(let j=0;j<9;j++)rect(-74,-26+j*8.1,173,1.8,bg+'86')
    path('M-108 62 Q-81 -2 2 2 Q62 6 77 -48 Q62 -80 83 -107 Q74 -84 101 -63 Q129 -66 145 -86 Q138 -47 95 -36 Q60 71 -36 86 Q-93 88 -108 62',fade(-26,22,0,75,'#0b1d49','#13356a','#81e8ff'))
    path('M-106 61 Q-44 101 64 20 Q22 89 -51 88 Q-88 89 -106 61','#dafcff')
    path('M-38 54 Q-17 52 10 69 Q57 92 70 89 Q43 110 13 95 Q-27 83 -38 54','#87eeff')
    ellipse(-68,53,2.8,2.8,white)
    for(let j=0;j<14;j++)stroke(-114,111+j*2,66+noise()*41,108+j*2,paper+'57')
    star(-78,-83,16,39,white);star(80,50,15,22,white)
   }else if(i===1){
    // Chilled aluminium can with beaded condensation.
    g.rotate(.27);ellipse(0,0,107,107,paper)
    rect(-57,-113,114,226,fade(-57,0,57,0,'#581627','#f2a04b','#ff3724','#941224','#ff6d4a'))
    ellipse(0,-113,57,13,'#ffc48a');ellipse(0,-113,50,9,'#8f473c')
    ellipse(0,113,57,12,'#b52215');ellipse(0,112,58,4,'#ffeebf')
    rect(-50,-86,5,181,'#fff1a17d')
    latin('SURGE',0,19,47,white,99);latin('SEA SALT',0,75,13,paper,90)
    path('M-32 -20 L-8 -64 L21 -64 L7 -42 L36 -42 L-1 -14 L9 -30 Z',white)
    for(let j=0;j<54;j++)ellipse(-48+noise()*96,noise()*188-92,noise()*1.7,.8+noise()*2,white+'bd')
    star(58,-83,22,32,white);star(-53,54,25,31,white)
   }else if(i===2){
    // Pelagic jelly. Fine filaments remain attached at both ends of its bell.
    g.rotate(-.23);glow(-6,-54,148,paper+'b1')
    for(let j=0;j<24;j++){
     g.beginPath();g.moveTo(-77+j*6.9,-40)
     const x=-82+j*7.4
     g.bezierCurveTo(x-60,30,x+65,60,x+noise()*28-34,94+noise()*66)
     g.strokeStyle=(j%4?paper:accent)+(j%2?'9c':'dc');g.lineWidth=noise()*2.48+1;g.stroke()
    }
    path('M-94 -40 Q-87 -142 -4 -141 Q89 -136 94 -40 Q2 -69 -94 -40',fade(0,-144,0,-40,'#defcff','#34e6ed','#4582ff','#9b49ff'))
    for(let j=-3;j<=3;j++){
     g.beginPath();g.moveTo(0,-138);g.quadraticCurveTo(j*21,-124,j*29,-44)
     g.lineWidth=2;g.strokeStyle='#ffffff82';g.stroke()
    }
    ellipse(0,-42,94,14,paper);ellipse(0,-42,89,10,'#895bf5')
    for(let j=0;j<21;j++)ellipse(noise()*211-105,noise()*250-110,2,2,'#8dfbff')
   }else if(i===3){
    ellipse(0,-12,102,102,paper)
    for(let j=0;j<13;j++)stroke(-154,31+j*10,53,-35+j*10,bg+'95',j%4?1:3)
    path('M-110 46 L109 -62 L54 53 L-3 20 L-38 68 L-44 25 Z',bg)
    path('M-44 25 L109 -62 L-3 20 L-38 68 Z',body)
    path('M-36 61 L-23 12 L93 -51 L-1 17 Z',white)
    path('M-110 46 L109 -62 L-44 25 Z',white)
    path('M-63 76 L-12 63 L-19 88 L-69 115 L-47 88 Z',body)
    star(87,-84,14,29,white)
   }else if(i===4){
    glow(0,-5,128,paper+'97')
    for(let k=0;k<4;k++){
     g.save();g.rotate(k*Math.PI/2)
     for(let j=0;j<20;j++){
      g.beginPath();g.ellipse(0,-22,24+j*1.88,75+j*.8,j*.037,0,tau)
      g.lineWidth=1.65;g.strokeStyle=j<15?paper+'ab':accent;g.stroke()
     }
     g.restore()
    }
    ellipse(0,0,38,38,bg);star(0,0,21,38,paper)
   }else if(i===5){
    ellipse(4,-32,94,94,paper)
    ellipse(-31,-63,91,91,'#341453')
    for(let j=0;j<5;j++)star(-61+noise()*127,noise()*107-122,3+noise()*6,8+noise()*7,white)
    for(let j=0;j<21;j++)rect(-126,54+j*3.8,252,1.7,j%3?accent:paper)
    path('M-113 6 L110 17 L83 61 L-72 61 Z',bg)
    path('M-83 1 L-58 -29 L40 -31 L65 6 Z',white)
    rect(-36,-46,37,14,body);rect(-12,-69,3,36,white)
    for(let j=0;j<7;j++)rect(-51+j*14,-21,9,11,body)
    rect(-84,27,170,4,accent)
   }else if(i===6){
    g.rotate(.135);ellipse(0,0,105,105,paper)
    path('M-67 -12 L7 135 L68 -11 Z','#9c4239')
    path('M-65 -10 L7 135 L23 -10 Z','#e68049')
    for(let j=0;j<7;j++){
     stroke(-61+j*9,-9,-7+j*5,95-j*14,'#ffbd66',2)
     stroke(61-j*9,-9,7-j*5,95-j*14,'#ffbd66',2)
    }
    ellipse(1,-35,73,57,fade(-20,-87,24,24,white,'#ffe997','#fb8127'))
    ellipse(-16,-96,53,43,fade(-47,-129,19,-71,white,'#fe5c94','#c72053'))
    for(let j=0;j<13;j++)ellipse(-48+noise()*92,-116+noise()*92,1.8,4,sample([white,'#70442e','#ed7755']),noise()*tau)
    star(55,-99,16,22,white)
   }else{
    ellipse(0,0,113,113,bg)
    for(let j=0;j<21;j++)arc(0,0,109-j*3.13,white+'55',1)
    path('M0 0L-100 43Q-111 14 -107 -15Z','#e690ac59')
    path('M0 0L104 -37Q113 -14 106 13Z','#e690ac78')
    ellipse(0,0,39,39,accent);ellipse(0,0,6,6,bg)
    latin('LP',1,26,14,bg)
    stroke(93,-115,70,27,white,6);stroke(70,27,39,66,white,6)
    ellipse(93,-111,13,13,paper)
    star(-95,-38,17,30,white)
   }
   g.restore()
   g.save();g.translate(128,583)
   const ink=pale?bg:paper
   rect(-106,-26,212,42,ink)
   text(desc,0,6,30,pale?white:bg,'center',190)
   g.restore()
   for(let j=0;j<23;j++)rect(21+j*9.47,609,5,j%5===0?11:5,mark)
   g.restore()
  }
  for(let i=0;i<16;i++){
   const [zh,en]=shop[i],[bg,accent,paper]=shades[i]
   g.save();g.translate(i*128,640)
   rect(0,0,128,896,bg)
   const tube=i%4===0||i%4===1
   rect(6,7,116,881,fade(0,7,0,886,accent+'67',bg,bg,accent+'6d'))
   if(tube){rect(6,12,3,869,accent);rect(119,12,3,869,accent)}
   else{rect(6,7,116,9,accent);rect(6,880,116,9,accent)}
   arc(64,82,43,paper,3)
   if(i%3===0)star(64,82,23,37,paper)
   else if(i%3===1){
    for(let j=0;j<3;j++)arc(64,101-j*11,29,paper,4,-2.63,-.54)
   }else{
    latin(('0'+(i+1)).slice(-2),64,96,45,paper,71)
   }
   for(let j=0;j<4;j++){
    const y=269+j*149
    if(tube){g.shadowColor=accent;g.shadowBlur=10}
    text(zh[j],64,y,107,paper,'center',105)
    g.shadowBlur=0
    if(j!==3&&i%2===0)rect(46,y+35,36,2,accent+'af')
   }
   const words=en.split(' ')
   latin(words[0],64,words[1]?784:797,22,accent,104)
   if(words[1])latin(words[1],64,810,22,paper,104)
   for(let j=0;j<3;j++)rect(17+j*33,841,27,8,paper)
   g.restore()
   g.save();g.translate(i%4*512,1536+(i>>2)*128)
   rect(0,0,512,128,bg);rect(4,5,504,4,accent);rect(4,118,504,5,accent)
   rect(25,22,74,84,accent)
   if(i%3===1)star(62,64,34,39,bg)
   else if(i%3===0)for(let j=0;j<3;j++)arc(62,85-j*11,28,bg,6,-2.66,-.5)
   else latin(('0'+(i+1)).slice(-2),62,81,44,bg,66)
   text(zh,240,90,68,paper,'center',250)
   latin(words[0],431,words[1]?60:73,24,paper,112)
   if(words[1])latin(words[1],431,86,22,accent,108)
   g.restore()
  }
  return texture(false)
 }
 const sky=scene.userData.skyCycle,skies=scene.userData.envSkies
 const orient=[.219,.974,.473]
 const maps=globalThis.stock
 const curtain=typeof quayGlazing==='function'&&maps?.rooms&&maps?.skyline?quayGlazing():null
 const structure=curtain&&typeof quayStructures==='function'?quayStructures(T,scene):null
 const uniforms={
  uBuildingSet:{value:structure?.blocks},
  uDistrictTime:{value:0},uDistrictTwilight:{value:0},uDistrictNight:{value:0},
  uDistrictBounce:{value:null},
  uDistrictSun:{value:sky?.sun||new T.Vector3(.6,.44,.67).normalize()},
  uDistrictSkyA:{value:skies?.[0]},uDistrictSkyB:{value:skies?.[1]},
  uDistrictSkyBlend:{value:new T.Vector3(.219,.974,0)},
  uDistrictWet:scene.userData.weather?.wet||{value:.37},
  uDistrictRooms:{value:curtain?maps.rooms:rooms()},uDistrictSteel:{value:maps?.facing||cladding()},
  uDistrictStrip:{value:curtain?maps.skyline:panorama()},uDistrictAd:{value:marquees()}
 }
 // Store low and high bounced light in two slices of the street-lamp map.
 // Each lobe points out from a real sign. The inner neighbourhood is built
 // first, so those marks wait until the rest of the grid has been drawn.
 const inkBook=['#a250ff','#ff4617','#324bff','#ff184c','#12dfba','#fc36e8','#ff589e','#ff6812',
  '#ff2351','#13e8ff','#ffae13','#ff5832','#ff38b8','#40cfff','#ffab35','#71bdff',
  '#ff2747','#14e8bb','#ff2bab','#954aff','#ff5225','#0bffc7','#ff46c6','#ff6529']
 const deferred=[]
 let bounceCanvas
 function bleed(P,D,w,h,id,lean=0){
  structure?.sign(P,D,w,h,id,inkBook[id>=24?id-16:id],lean)
  const g=bounceCanvas
  if(!g){deferred.push([P,D,w,h,id,lean]);return}
  const color=inkBook[id>=24?id-16:id]
  const y=P.y+.5*h,az=Math.atan2(D.z,D.x),power=Math.min(1.23,.24+Math.sqrt(w*h)*.052)
  const radius=5.7+Math.sqrt(w*h)*.89
  for(let layer=0;layer<2;layer++){
   const amount=power*(layer?Math.min(.93,.11+y*.018):Math.max(.09,1.-y/93))
   if(amount<.14)continue
   g.save()
   g.translate(P.x+2270,P.z+1400+layer*2800);g.rotate(az)
   g.translate(radius*.36,0)
   g.scale(radius*.95+3.4,w*.61+4.6)
   const f=g.createRadialGradient(0,0,0,0,0,1)
   f.addColorStop(0,color);f.addColorStop(.47,color+'91');f.addColorStop(1,color+'00')
   g.globalAlpha=Math.min(.94,amount);g.fillStyle=f
   g.fillRect(-1,-1,2,2);g.restore()
  }
 }
 function registerBleed(context,map){
  bounceCanvas=context
  uniforms.uDistrictBounce.value=map
  for(let args of deferred)bleed(...args)
  deferred.length=0
 }
 function update(t,k,night=sky?.night??0,cam=null){
  if(structure)structure.twilight.value=k*k*(3.-2.*k)
  if(cam)structure?.update(cam,t)
  uniforms.uDistrictTime.value=t
  uniforms.uDistrictTwilight.value=k
  uniforms.uDistrictNight.value=night
  if(scene.userData.skyExposure&&skies?.length>=4){scene.userData.skyExposure(uniforms.uDistrictSkyA,uniforms.uDistrictSkyB,uniforms.uDistrictSkyBlend);return}
  if(sky&&skies?.length>=3){
   const evening=sky.warmth>.997&&night>.002
   const morning=sky.morning>.001
   const a=evening?(morning?2:1):0,b=evening||morning?2:1
   uniforms.uDistrictSkyA.value=skies[a];uniforms.uDistrictSkyB.value=skies[b]
   uniforms.uDistrictSkyBlend.value.set(orient[a],orient[b],evening?night:sky.warmth)
  }
 }
 const common=`
 uniform float uDistrictTime,uDistrictTwilight,uDistrictNight,uDistrictWet;
 uniform vec3 uDistrictSun,uDistrictSkyBlend;
 uniform sampler2D uDistrictRooms,uDistrictSteel,uDistrictStrip,uDistrictAd,uDistrictSkyA,uDistrictSkyB,uDistrictBounce;
 vec3 districtWorld(vec3 direction){
   vec3 rotated=(vec4(direction,0.)*viewMatrix).xyz;
   return rotated*inversesqrt(max(.00000001,dot(rotated,rotated)));
 }
 vec3 districtLight(vec3 p){
  vec2 tile=(p.xz+vec2(2270.,1400.))/vec2(2800.,5600.);
  vec3 lo=texture2D(uDistrictBounce,tile).rgb;
  vec3 hi=texture2D(uDistrictBounce,tile+vec2(0.,.5)).rgb;
  return mix(lo,hi,smoothstep(8.,34.,p.y))*smoothstep(.32,1.,uDistrictTwilight)*(1.-smoothstep(53.,114.,p.y));
 }
 `
 const env=`
 // The lower third of the reflection is a projected city, the upper
 // hemisphere follows the same log-encoded skies as the weather clock.
 vec3 districtReflection(vec3 p,vec3 ray,float rough){
  float u=(dot(ray.xz,ray.xz)<1e-10?0.:atan(ray.x,ray.z))*.15915494+.00061*(p.x*ray.z-p.z*ray.x);
  float v=.43+.58*ray.y+.0016*(p.y-26.);
  vec2 uv=vec2(u,v),dx=dFdx(uv),dy=dFdy(uv);
  dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
  vec3 sampleEnv=textureGrad(uDistrictStrip,uv,dx*rough,dy*rough).rgb;
  // Blend into the local pavement at the nadir. The cylindrical probe has
  // no azimuth there, especially visible across curved dark fairings.
  sampleEnv=mix(vec3(.129,.163,.195),sampleEnv,smoothstep(-.975,-.55,ray.y));
  float high=smoothstep(.46,.91,v);
  float sky=smoothstep(.28,.76,sampleEnv.g);
  float glint=max(0.,dot(uDistrictSun,ray));
  vec3 morning=mix(vec3(.86,.67,.44),vec3(.136,.33,.54),high);
  vec3 day=mix(vec3(.69,.82,.93),vec3(.075,.274,.49),high);
  vec3 sunset=mix(vec3(.79,.31,.156),vec3(.23,.128,.43),high);
  vec3 dusk=mix(mix(day,mix(morning,sunset,smoothstep(-.5,.5,-uDistrictSun.x)),uDistrictTwilight),
                mix(vec3(.041,.061,.14),vec3(.004,.013,.062),high),uDistrictNight);
  if(rough<2.1&&ray.y>-.04){
    vec2 uvSky=vec2(((dot(ray.xz,ray.xz)<1e-10?0.:atan(ray.x,-ray.z))+.0027*uDistrictTime)*.15915494,clamp(asin(clamp(ray.y,0.,1.))*.63662,.002,.998));
    vec3 a=texture2D(uDistrictSkyA,uvSky+vec2(uDistrictSkyBlend.x,0.)).rgb;
    vec3 b=texture2D(uDistrictSkyB,uvSky+vec2(uDistrictSkyBlend.y,0.)).rgb;
    vec3 light=max(vec3(0.),exp2((mix(a,b,uDistrictSkyBlend.z)-.56)/.112)-.03125);
    dusk=mix(dusk,light/(.79+light)*mix(vec3(.86,1.,1.1),vec3(.036,.087,.19),uDistrictNight),.59);
  }
  vec3 skyline=sampleEnv*(mix(vec3(.18,.27,.37),vec3(.071,.103,.18),uDistrictNight));
  skyline+=uDistrictTwilight*max(vec3(0.),sampleEnv-.24)*vec3(.39,.34,.4);
  return mix(skyline,dusk,sky)+sky*vec3(1.,.62,.29)*pow(glint,92.)*(1.-uDistrictNight)*1.35;
 }
 `
 const windowShader=`
 // Back wall, shadowed reveal, blinds and exterior reflection are distinct
 // layers. Mipmap gradients are measured before the per-room parallax warp.
 void districtGlass(vec3 p,vec3 n,vec3 eye,vec2 uv,float style,inout vec3 albedo,inout vec3 emission){
  vec3 wn=districtWorld(n);
  if(abs(wn.y)>.79){
   albedo*=.18;
   return;
  }
  vec3 viewDir=normalize(eye);
  vec3 worldView=districtWorld(viewDir);
  vec3 ray=districtWorld(reflect(-viewDir,n));
  vec2 pane=fract(uv),edge=min(pane,1.-pane);
  vec2 width=fwidth(uv);
  vec2 aa=clamp(.53*width,.0025,.48);
  float coarse=smoothstep(.30,1.14,max(width.x,width.y));
  vec2 rim=style<2.5?vec2(.065,.104):style<3.5?vec2(.023,.103):style<4.5?vec2(.044,.067):vec2(.058,.176);
  vec2 openPane=smoothstep(rim-aa,rim+aa,edge);
  float glass=mix(openPane.x*openPane.y,.625,coarse);
  float tint=clamp(.16+albedo.g*.53+.42*albedo.b,0.,1.);
  vec2 scroll=uv*.0625;
  vec2 dx=dFdx(scroll),dy=dFdy(scroll);
  float facing=clamp(dot(wn,worldView),0.,1.);
  vec2 look=vec2(dot(vec3(wn.z,0.,-wn.x),worldView),worldView.y);
  vec2 rear=pane-.224*look/(.46+facing)*(1.-coarse);
  vec2 probe=(floor(uv)+clamp(rear,.026,.974))*.0625;
  vec3 room=textureGrad(uDistrictRooms,probe,dx,dy).rgb;
  vec2 inner=min(rear,1.-rear);
  room*=mix(.246,1.,smoothstep(-.045,.07,min(inner.x,inner.y)));
  float rib=1.-smoothstep(.012-aa.x,.012+aa.x,abs(pane.x-.5));
  float beam=1.-smoothstep(.013-aa.y,.013+aa.y,abs(pane.y-.826));
  float blinds=mix(rib*.68,0.,float(style>4.5));
  float rail=1.-max(blinds,beam*.62)*(1.-coarse);
  float chrome=smoothstep(.3,.7,albedo.r);
  vec3 wall=mix(vec3(.05,.101,.172),vec3(.24,.27,.3),chrome);
  if(style>3.5&&style<4.5)wall*=1.9;
  if(style>2.5&&style<3.5)wall*=.45;
  float rebate=smoothstep(.01,.075,pane.y);
  vec3 frame=wall*mix(.34,1.,rebate);
  vec3 coat=mix(vec3(.008,.034,.055),vec3(.036,.09,.126),tint);
  coat*=mix(vec3(.82,1.,1.),vec3(1.,.79,.87),albedo.r);
  albedo=mix(frame,coat,glass*rail);
  vec3 weather=texture2D(uDistrictSteel,vec2((p.x+p.z)*.061,p.y*.032)).rgb;
  vec3 environment=districtReflection(p,ray,1.3);
  float fresnel=.21+.49*pow(1.-facing,3.)+.059*uDistrictWet;
  environment*=mix(vec3(.63,.86,1.),vec3(1.1,.84,.77),chrome)*fresnel;
  float reflection=mix(.66,1.35,tint)*(.86+.28*weather.g);
  float floorLight=mix(.17,1.67,smoothstep(.34,1.,uDistrictTwilight));
  // A screened mechanical floor breaks up each run of occupied windows.
  float utility=(1.-coarse)*step(8.,mod(floor(uv.y)+2.,9.));
  utility*=step(19.,p.y);
  float shutter=.5+.5*cos(pane.y*56.)*(1.-smoothstep(.05,.16,width.y));
  room*=mix(1.,.044,utility);
  float warmth=clamp(chrome*.51+float(style>4.5),0.,1.);
  room*=mix(vec3(.81,.96,1.),vec3(1.32,.81,.51),warmth);
  albedo=mix(albedo,vec3(.041,.069,.092)*(.63+shutter*.65),utility);
  float aperture=(.22+.78*facing)*mix(.56,1.,tint);
  vec3 lit=room*floorLight*aperture;
  lit+=environment*reflection*(1.-.51*max(room.r,room.b));
  float ledge=1.-smoothstep(.008-aa.y,.015+aa.y,abs(pane.y-.028));
  float chromeEdge=1.-smoothstep(.005-aa.x,.013+aa.x,abs(pane.x-rim.x));
  albedo+=wall*(ledge*.54+chromeEdge*.41)*(1.-coarse);
  emission+=glass*lit*rail*(1.-utility*.67);
  emission+=environment*(.09+.23*ledge+.31*chromeEdge)*(1.-coarse);
 }
 `
 const metal=`
 void districtPanel(vec3 p,vec3 n,inout vec3 albedo,inout vec3 emission){
  vec3 wn=districtWorld(n);
  vec2 uv=abs(wn.y)>.7?p.xz:vec2(dot(p.xz,vec2(wn.z,-wn.x)),p.y);
  vec3 metal=texture2D(uDistrictSteel,uv/vec2(12.8,14.4)).rgb;
  float panel=metal.r*1.56+.05;
  float weather=metal.g*.34+.81;
  float ao=.61+.39*smoothstep(5.8,41.,p.y);
  albedo*=panel*weather*ao;
  float soft=max(0.,dot(wn,uDistrictSun));
  albedo+=vec3(.039,.039,.05)*soft*pow(metal.r,2.)*(1.-uDistrictNight);
  emission+=vec3(.005,.013,.025)*uDistrictTwilight*metal.r*ao;
 }
 `
 const signage=`
 // Every panel samples a continuous local UV. The concert, marine adverts,
 // record and exhibition each have their own light animation.
 vec3 districtPoster(vec2 st,float id){
  id=floor(id+.5);
  vec2 base,span;
  if(id<7.5){
   base=vec2(256.*id,0.);span=vec2(256.,640.);
  }else if(id<23.5){
   base=vec2(128.*(id-8.),640.);span=vec2(128.,896.);
  }else{
   base=vec2(512.*mod(id,4.),1536.+128.*floor((id-24.)*.25));span=vec2(512.,128.);
  }
  vec2 q=vec2(st.x,1.-st.y);
  vec2 coord=(base+vec2(4.)+q*(span-vec2(8.)))/2048.;
  vec3 image=texture2D(uDistrictAd,vec2(coord.x,1.-coord.y)).rgb;
  float clock=uDistrictTime+id*1.76;
  float m=1.-smoothstep(.004,.04,max(fwidth(st.x),fwidth(st.y)));
  float raster=1.-.128*m*smoothstep(.33,.82,cos(st.y*span.y*1.82));
  float angle=st.y+st.x*.196;
  float sweep=1.-smoothstep(.01,.207,abs(fract(clock*.188+angle*.77)-.5));
  float signal=.92+.19*sin(2.36*clock+st.y*5.4)+sweep*.40;
  if(id<7.5){
   vec2 p=(q-vec2(.5,mod(id,3.)<.5?.37:.55))*vec2(1.,2.5);
   float r=length(p);
   float cycle=fract(clock*.243),crest=.11+.54*cycle;
   float wave=(1.-smoothstep(.009,.019,abs(crest-r)))*smoothstep(.0,.24,cycle)*(1.-smoothstep(.56,1.,cycle));
   float stage=1.-smoothstep(.4,.521,r);
   if((id==0.||id==7.)&&m>.06){
    // Paired VU meters, driven by a sequence of beats at two tempos.
    float cell=floor(q.x*23.);
    float peak=.098+.126*abs(sin(clock*3.9+cell*.45)+.46*cos(clock*6.7-cell*.81));
    float meter=step(abs(p.x),.43)*step(.23,p.y)*step(p.y,.23+peak)*step(.26,fract(q.x*23.));
    image+=meter*mix(vec3(.04,.55,.7),vec3(1.,.1,.31),smoothstep(.24,.42,p.y))*mix(.57,smoothstep(.32,.58,fract(q.y*160.)),m)*m;
   }else if((id==1.||id==2.||id==6.)&&m>.06){
    // Rising bubbles are integrated with the drink and jellyfish artwork.
    vec2 bub=vec2(p.x*7.,p.y*3.7+clock*.42);
    bub.y+=fract(floor(bub.x)*.7857);
    bub.x+=.094*sin(bub.y*4.2-clock*2.6);
    float size=.068+.059*sin(dot(floor(bub),vec2(12.16,3.4)));
    float dst=abs(length((fract(bub)-.5)*vec2(1.,1.89))-size);
    float foam=(1.-smoothstep(.014,.038,dst))*stage;
    image+=vec3(.47,.54,.68)*foam*m;
   }else if(id==3.||id==4.||id==5.){
    vec2 axis=vec2(cos(clock*1.1),sin(clock*1.1));
    float spot=pow(max(0.,dot(axis,p/max(.002,r))),14.);
    image+=image.brg*spot*.43*stage;
   }
   image+=image.brg*.41*wave+vec3(.073,.124,.145)*wave;
  }else if(id<23.5){
   float phased=sin(floor(q.y*6.)*1.04-2.57*clock);
   signal+=smoothstep(.1,1.,phased)*.23;
  }
  vec2 tile=st*max(vec2(1.),floor(span*.016));
  vec2 edge=abs(fract(tile)-.5);
  float seam=1.-m*.21*smoothstep(.479,.5,max(edge.x,edge.y));
  vec2 cell=min(st,1.-st);
  float bezel=mix(.31,1.,smoothstep(.002,.009,min(cell.x,cell.y)));
  vec3 led=image*signal*raster*mix(.53,1.5,uDistrictTwilight)*bezel*seam;
  return led/(.973+.248*max(max(led.r,led.g),led.b));
 }
 `
 function attach(shader,parts){
  Object.assign(shader.uniforms,uniforms)
  const gl=curtain||{env,windowShader,metal}
  shader.fragmentShader=common+(parts.includes('glass')?gl.env+gl.windowShader:parts.includes('reflection')?gl.env:'')+
    (parts.includes('metal')?gl.metal:'')+(parts.includes('ad')?signage:'')+(structure&&parts.includes('parcel')?quaySpillShader()+'\n#define LIT_PARCEL\n':'')+shader.fragmentShader
 }
 return districtSkins.set(scene,{attach,update,bleed,registerBleed,blocks:structure?.blocks,emitter:structure?.emitter,glazed:structure?.glazed,equipment:structure?.equipment}).get(scene)
}

