// An empty harbour still has marks of habitation. Dimensions are metres.
// X follows the frontage, Z faces the road. Each kit has a single opaque
// mesh and (when needed) one set of glass panels and ground contact films.
function makeBayline(T,scene,network){
 const bank=globalThis.stock
 if(!network?.frontages||!bank?.quayside||!bank?.surfaces)return ()=>{}
 const V=T.Vector3,pi=Math.PI,tau=2*pi,half=pi*.5,night={value:0},clock={value:0},sun={value:new V(0,1,0)}
 const weather=scene.userData.weather||{wet:{value:0}},world=scene.userData.skyCycle
 const root=new T.Group()
 root.name='栈岸 · 沿街生活';scene.add(root)
 const navy=0x12263a,steel=0x34475c,teal=0x137c82,tide=0x1ddacf,cyan=0x8afaff,wood=0xb27340,ivory=0xece6cc,white=0xfaf9f0,old=0xa5a6a1,chrome=0xb5c5cd,brass=0xc88b45,graphite=0x253344,rubber=0x151d26,tan=0xe4bb7c,amber=0xffb851,red=0xd94837,soft=0xffe5ac,black=0x0f1d28
 // Surface classes. Type 32+ indexes the original printed sheets.
 const lacquer=0,glass=1,anodized=2,timber=3,stone=4,grip=5,cloth=6,blackglass=7,bright=8,ground=9,pool=10,signal=11,flick=12,grass=13
 // One sheet shared by every Wake kiosk. The gauge scales, coffee batches
 // and price tickets are printed at the size of the corresponding mesh.
 const imprint=14,enamel=15,ceramic=16,roast=17,pulp=18,frost=19,flake=20,glaze=21,
       copper=22,polish=23,fruit=24,display=25,clothRoll=26,steam=27
 function wakePrint(){
   if(typeof document==='undefined'||typeof window==='undefined')return bank.quayside
   const c=document.createElement('canvas')
   c.width=c.height=1024
   const g=c.getContext('2d')
   if(!g||typeof g.createRadialGradient!=='function')return bank.quayside
   const colors=['#194548','#672e23','#2d3443','#7e553a','#1e4837','#483851']
   const paper='#f6e9c9',ink='#202b31',gold='#d4a055',brick='#ad4527'
   function r(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
   function dot(x,y,rad,col){g.beginPath();g.arc(x,y,rad,0,tau);g.fillStyle=col;g.fill()}
   function label(text,x,y,size,tone=ink,width=234,weight=700){
     g.font=weight+' '+size+'px "Microsoft YaHei","Segoe UI",sans-serif'
     g.fillStyle=tone;g.textAlign='center';g.textBaseline='middle';g.fillText(text,x,y,width)
   }
   function rules(x,y,w,h,col,l=2){g.lineWidth=l;g.strokeStyle=col;g.strokeRect(x,y,w,h)}
   function wave(x,y,w,n,t,col){
     g.beginPath();g.moveTo(x,y);g.strokeStyle=col;g.lineWidth=3
     for(let i=1;i<=80;i++)g.lineTo(x+w*i/80,y+t*Math.sin(i*tau*n/80))
     g.stroke()
   }
   function sea(x,y,scale,col){
     g.save();g.translate(x,y);g.scale(scale,scale)
     g.beginPath();g.arc(0,0,40,pi,0);g.lineWidth=5;g.strokeStyle=col;g.stroke()
     dot(0,-16,9,col)
     for(let i=0;i<3;i++)wave(-45,4+i*9,90,2.5,3,col)
     g.restore()
   }
   for(let id=0;id<28;id++){
     const X=256*(id%4),Y=id<4?0:128*(1+Math.floor(id/4))
     g.save();g.translate(X,Y)
     r(0,0,256,id<4?256:128,paper)
     if(id<=1){
       dot(128,128,128,ink);dot(128,128,119,'#eee4ca');dot(128,128,114,ink);dot(128,128,111,paper)
       for(let i=0;i<=60;i++){
         const a=(i-30)*pi/40
         const m=i%5===0,L=m?84:94
         g.save();g.translate(128,128);g.rotate(a)
         r(m?-2.3:-1,-106,m?4.6:2,106-L,i>50?brick:ink)
         if(i>28&&i<44)r(-2.7,-111,5.4,4,'#118273')
         g.restore()
         if(i%10===0)label(String(i*(id?2:.2)),128+72*Math.sin(a),128-72*Math.cos(a),20,ink,40)
       }
       label(id?'BOILER':'PRESS',128,88,13,ink)
       label(id?'°C':'bar',128,168,23,brick)
       label('W A K E',128,201,16,ink)
       dot(128,128,8,ink)
     }else if(id===2){
       r(0,0,256,256,'#184d47');rules(9,9,238,238,gold,3)
       sea(128,90,1.53,paper)
       label('W A K E',128,177,40,paper)
       label('航 迹 咖 啡',128,220,20,gold)
     }else if(id===3){
       const crema=g.createRadialGradient(128,122,11,128,128,127)
       crema.addColorStop(0,'#b97439');crema.addColorStop(.85,'#cd853b');crema.addColorStop(.968,'#935121');crema.addColorStop(1,'#482914')
       dot(128,128,131,crema)
       g.save();g.translate(127,143);g.rotate(-.42)
       for(let j=0;j<12;j++){
         const w=7+70*Math.sin((j+.67)*pi/12)**.76,y=55-j*10
         g.fillStyle=paper
         g.beginPath();g.moveTo(-2,y+7)
         g.bezierCurveTo(1.23*w,y+3,w*.83,y-28,w,y-21)
         g.bezierCurveTo(w*1.12,y+3,.5*w,y+12,-2,y+13)
         g.bezierCurveTo(-.55*w,y+12,-1.14*w,y+6,-w,y-21)
         g.bezierCurveTo(-.88*w,y-29,-1.12*w,y+2,-2,y+7);g.fill()
       }
       g.beginPath();g.moveTo(-2,89);g.lineTo(-6,-58)
       g.bezierCurveTo(-46,-87,-7,-110,0,-87)
       g.bezierCurveTo(17,-107,42,-82,3,-58);g.fill();g.restore()
       for(let j=0;j<76;j++){
         const a=2.397*j,rr=110+6*Math.sin(10.2*j)
         dot(128+rr*Math.cos(a),128+rr*Math.sin(a),.63+1.38*Math.cos(j*45)**2,'#f5d698')
       }
     }else if(id<=8){
       const j=id-4
       rules(5,5,246,118,'#784e38',2);r(10,12,5,104,brick)
       label(['黑巧慕斯','草莓挞','焦糖可颂','莓果蛋糕','抹茶千层'][j],100,49,31,ink,143)
       label(['CHOCOLAT','FRAISE','CROISSANT','BERRY CAKE','MATCHA'][j],102,91,15,brick,158)
       label('¥'+[22,18,9,21,19][j],209,65,33,ink,52)
     }else if(id<=14){
       const j=id-9
       r(0,0,256,128,colors[j]);rules(6,6,244,116,gold,2)
       sea(39,67,.59,paper)
       label(['云麓','海岬','朝雾','白鲸','雨林','落日'][j],147,44,39,paper)
       label(['YUNNAN','MOKA','BRASIL','SANTOS','JAVA','ETHIOPIA'][j],151,81,19,paper)
       label('SEASONAL   /   LOT  0'+(1+j),149,103,12,gold)
     }else if(id===15){
       rules(7,7,242,114,ink,2)
       label('航 迹    4604',128,30,25,ink)
       label('店',36,71,19,brick);label('LATTE',126,71,19,brick);label('¥22',206,71,19,brick)
       for(let i=0;i<28;i++)r(21+i*8,95,2+(i%4),15,ink)
     }else if(id===16){
       r(0,0,256,128,'#17443e');rules(6,7,244,114,gold,5)
       label('W A K E',128,51,47,paper)
       label('E S P R E S S O   04',128,93,18,gold)
     }else if(id===17){
       r(0,0,256,128,'#071515');rules(6,7,244,114,'#387068',3)
       label('93.4°C  OK',128,50,35,'#9de8e7')
       label('P R E S S    9.0    BAR',128,89,14,'#8dc7bf')
     }else if(id===18){
       r(0,0,256,128,'#32231c')
       for(let k=0;k<6;k++)for(let j=0;j<12;j++)dot(j*22+(k%2)*11,7+23*k,5,'#a06b43')
     }
     g.restore()
   }
   // Reuse the unprinted end of the existing sheet. The third row has
   // ten separate numerals, the lower row holds three more foam patterns.
   // They use the same cup-sized surface as the original rosetta.
   g.save();g.translate(768,640)
   r(0,0,256,128,'#213732')
   for(let j=0;j<10;j++)label(String(j),25.5+51*(j%5),34+64*(j/5|0),54,paper,44,600)
   g.restore()
   for(let kind=1;kind<=3;kind++){
     g.save();g.translate(kind*256,768)
     const coffee=g.createRadialGradient(127,126,11,128,128,126)
     coffee.addColorStop(0,'#ae6028');coffee.addColorStop(.848,'#cb833c')
     coffee.addColorStop(.97,'#975325');coffee.addColorStop(1,'#5f391e')
     r(0,0,256,256,coffee)
     const milk=g.createLinearGradient(31,235,164,60)
     milk.addColorStop(0,'#e4b67c');milk.addColorStop(.34,'#f9edd1');milk.addColorStop(1,'#fff4dc')
     g.save();g.translate(128,128);g.rotate([0,-.28,-.58,-.39][kind])
     function lobe(x,y,w,h,col){
       g.beginPath();g.moveTo(x,y+h)
       g.bezierCurveTo(x-w*1.95,y-h*.48,x-w*.61,y-h*1.43,x,y-h*.52)
       g.bezierCurveTo(x+w*.56,y-h*1.42,x+w*1.89,y-h*.49,x,y+h)
       g.fillStyle=col;g.fill()
     }
     function petal(y,w,h,wide){
       g.beginPath();g.moveTo(-w,y-h)
       g.bezierCurveTo(-w*.89,y+h,w*.89,y+h,w,y-h)
       g.bezierCurveTo(w*.84,y+h-wide,-w*.88,y+h-wide,-w,y-h)
       g.fillStyle=milk;g.fill()
     }
     const draw=(a,b,d,e,f,gx,h,i,w)=>{
       g.beginPath();g.moveTo(a,b);g.bezierCurveTo(d,e,f,gx,h,i)
       g.strokeStyle=milk;g.lineWidth=w;g.stroke()
     }
     g.lineCap='round'
     if(kind===1){
       // A double heart poured in a wide oscillation, then drawn through.
       for(let i=0;i<6;i++)petal(31-i*5,99-i*7,63-i*4.52,6.1)
       lobe(0,-13,76,73,milk);lobe(0,-16,62,55,'#bf7132')
       lobe(0,-28,57,50,milk);lobe(0,-40,34,29,'#ca843a')
       lobe(0,-44,26,23,milk)
       draw(0,-57,-2,-8,1,52,5,88,4.15)
     }else if(kind===2){
       // Swan, two pulled leaves in the wing and a continuous arched neck.
       g.save();g.translate(13,-7);g.rotate(.73)
       for(let i=0;i<12;i++)petal(54-i*9,12+39*Math.sin((i+.16)*pi/12),21,6.8)
       draw(0,60,1,36,-7,10,8,-74,3.75);g.restore()
       draw(-32,46,-3,66,28,45,77,-5,17.9)
       draw(-26,48,-94,28,-40,-2,-44,-58,15.5)
       draw(-44,-48,-43,-95,-87,-75,-82,-45,8.25)
       lobe(-80,-45,12,13,milk)
       draw(-70,-46,-79,-45,-78,-37,-91,-30,3.7)
       for(let i=0;i<3;i++)petal(50+i*10,83-i*14,29,5.14-i*.82)
     }else{
       // Successively smaller pours give each bloom a creamy outside edge.
       for(let i=0;i<7;i++)petal(41-i*7,99-i*6.95,54-i*5.11,6.8)
       for(let i=0;i<4;i++){
         const h=19-i*23,w=73-10*i
         lobe(0,h,w,w*.62,milk)
         lobe(0,h-5,w-7,w*.62-5,'#bf7036')
       }
       lobe(0,-63,25,23,milk)
       draw(-1,-73,1,7,-4,48,2,93,3.89)
     }
     g.restore()
     for(let i=0;i<107;i++){
       const a=2.399*i,rr=110+7*Math.sin(i*15.16+kind)
       dot(128+rr*Math.cos(a),128+rr*Math.sin(a),.42+1.46*Math.cos(i*3.6)**2,'#f5d698')
     }
     g.restore()
   }
   // The last 256 px square holds three independent microstructures.
   // R: porous sponge, G: folded pastry, B: broken flour and sugar flecks.
   // Draw once from a fixed seed, in the same sRGB sheet as the labels.
   if(typeof g.createImageData==='function'){
     let seed=4604
     const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
     const patch=g.createImageData(256,256),data=patch.data,n=256*256
     const pores=new Float32Array(n),folds=new Float32Array(n),powder=new Float32Array(n)
     for(let j=0;j<256;j++)for(let i=0;i<256;i++){
       const k=j*256+i
       pores[k]=196+49*(rnd()-.5)+14*(rnd()-.5)
       const t=i*tau/256,q=j*tau/256
       const u=Math.cos(38*t+2.8*Math.cos(q)+2.3*Math.sin(4*q+.29*Math.cos(t)))
       folds[k]=174+31*u+23*(rnd()-.5)+16*Math.sin(7*t+q)
       powder[k]=.18*rnd()*255
     }
     function spot(pass,x,y,rx,ry,angle,tone,border=0){
       const x0=Math.round(x),y0=Math.round(y),ca=Math.cos(angle),sa=Math.sin(angle),m=Math.ceil(Math.max(rx,ry)*1.3)
       for(let j=y0-m;j<=y0+m;j++)for(let i=x0-m;i<=x0+m;i++){
         const xx=i-x,yy=j-y,u=(xx*ca+yy*sa)/rx,v=(xx*sa-yy*ca)/ry,d=u*u+v*v
         if(d>1.3)continue
         const index=256*(j&255)+(i&255)
         pass[index]+=tone*Math.max(0.,1.-d)+border*Math.max(0.,1.-Math.abs(d-.97)*3.1)
       }
     }
     for(let i=0;i<1824;i++){
       const x=rnd()*256,y=rnd()*256,k=.82+1.83*rnd()**3
       spot(pores,x,y,k,k*(.72+.46*rnd()),rnd()*pi,-148,21)
       spot(powder,y,x,k*.89,k*.76,rnd()*pi,226)
     }
     for(let j=0;j<576;j++)spot(folds,rnd()*256,rnd()*256,.97+rnd()*.75,2.1+3.79*rnd(),.28*(rnd()-.5),rnd()<.6?42:-83)
     for(let i=0;i<n;i++){
       data[i*4]=pores[i];data[i*4+1]=folds[i];data[i*4+2]=powder[i];data[i*4+3]=255
     }
     g.putImageData(patch,0,768)
   }
   const map=new T.CanvasTexture(c);map.name='航迹 · 表盘、拉花与烘焙签';map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   return map
 }
 function labelClip(id){
   const h=id<4?256:128,top=id<4?0:128*(1+Math.floor(id/4))
   return [(id%4*256+2)/1024,1-(top+h-2)/1024,252/1024,(h-4)/1024]
 }
 const print=(x,y,z,w,h,id,l=.018,Y=0,X=0,Z=0)=>part(face,x,y,z,w,h,1,white,imprint,l,Y,X,Z,labelClip(id))
 // The counters share brass trim, but their painted frames, enamel,
 // joinery and house cup come from different workshops. Transform linear
 // colour, retaining per-vertex shadows and the existing glazing response.
 const clays=[
   // wall       boiler    cup        finish of the wood
   [0x286d68,0x9e3028,0xf5dfb9,[1,1,1]],
   [0x314c70,0xe8dac0,0x365c86,[.61,.57,.51]],
   [0x893c34,0x236d6b,0x63998e,[1.18,1.34,1.52]],
   [0x365550,0xd79b47,0x7d3430,[.85,.55,.46]],
   [0x93542f,0x233b53,0xf4e5c8,[.75,.74,.65]],
   [0x596e78,0x853947,0x35514d,[1.09,1.2,1.29]],
   [0x5b354b,0x80a7a1,0xc6844a,[.49,.39,.36]]
 ]
 const tintBy=(item,original)=>{
   const from=new T.Color(original).toArray()
   return new T.Color(item).toArray().map((w,j)=>w/from[j])
 }
 const kiln=new Float32Array(clays.flatMap(([wall,machine,cup,board])=>[
   ...tintBy(wall,clays[0][0]),...tintBy(machine,clays[0][1]),...board,...tintBy(cup,clays[0][2])
 ]))
 // Shift a whole place setting, including its ticket and both feet.
 // In the fragment pass invert the same permutation for contact shadows.
 const shiftCases=`
   int blSlide(int shop,int shelf){
     int b=shop/5;
     return (shop+3*b+shelf*(b<3?b:(b==3?4:0)))%5;
   }`
 const kilnVertex=`
   uniform vec3 blKiln[28];
   ${shiftCases}
 `
 const u={blKiln:{value:kiln},blWake:{value:wakePrint()},blSuite:{value:bank.rooms||bank.quayside},blLeaves:{value:bank.canopies||bank.quayside},blPaper:{value:bank.quayside},blPhoto:{value:bank.surfaces},blRelief:{value:bank.relief},
    blDirty:{value:bank.smut},blCity:{value:bank.skyline},blSun:sun,blRain:weather.wet,blNight:night,blTime:clock}
 function material(film){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:film?T.DoubleSide:T.FrontSide,transparent:film,depthWrite:!film})
  m.forceSinglePass=true
  m.onBeforeCompile=p=>{
   Object.assign(p.uniforms,u)
   const lit=!!network.parcels&&typeof quaySpillShader==='function'
   if(lit)p.uniforms.uBuildingSet={value:network.parcels}
   p.vertexShader=kilnVertex+'uniform float blTime;attribute vec4 bayMark;attribute float blOwner;flat varying int blShell; varying vec4 blMark; varying vec3 blPos,blMask,blEye;\n'+p.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    blMark=bayMark;blShell=int(blOwner+.5);
    // blOwner reserves the low ten bits for the neighbouring building.
    // Codes from four upwards are extra stores of the first family.
    int shop=max(0,blShell/1024-3);
    bool coffee=blShell/1024==1||shop>0;
    if(coffee){
      int item=int(bayMark.w*.25);
      blMark.w-=float(item*4);
      if(item>0&&item<=4){
        int line=(shop+2*(item-1)*(shop/7))%7;
        vColor.rgb*=blKiln[4*line+item-1];
      }else if(item==6&&shop>0){
        int design=(shop+(position.x< -1.59?2:position.x< -.9?1:0))%4;
        float turn=.056*float(shop/2-4);
        float c=cos(turn),s=sin(turn);
        vec2 center=design>0?vec2(.125+.25*float(design),.125):vec2(.875);
        blMark.xy=center+mat2(c,-s,s,c)*(blMark.xy-vec2(.875));
      }else if(item==7||item==8){
        int digit=item==7?(shop+1)/10:(shop+1)%10;
        blMark.xy=(vec2(770+51*(digit%5),322-64*(digit/5))+(bayMark.xy*2.-.5)*vec2(47,60))/1024.;
      }else if(item>=16){
        int row=(item-16)/5,slot=(item-16)%5;
        int next=((shop==20?4-slot:slot)+blSlide(shop,row))%5;
        transformed.x+=float(next-slot)*.265;
      }
    }
    blPos=transformed;
    blEye=vec3(1.);
    if(bayMark.z>87.||(coffee&&bayMark.z<32.)){
      mat4 localview=modelViewMatrix;
      #ifdef USE_INSTANCING
       localview*=instanceMatrix;
      #endif
      blEye=-(localview*vec4(transformed,1.)).xyz*mat3(localview);
    }else if(bayMark.z>63.){
      float lane=0.;
      #ifdef USE_INSTANCING
       lane=instanceMatrix[3].x*.16+instanceMatrix[3].z*.23;
      #endif
      transformed.x+=bayMark.y*bayMark.y*.016*sin(blTime*1.45+position.y*4.09+lane);
      transformed.z+=bayMark.y*.017*cos(blTime*1.023+position.x*2.146+lane);
    }
    blMask=normal;
   `)
   p.fragmentShader=`
    flat varying int blShell;
    ${shiftCases}
    ${lit?'uniform highp sampler2D uBuildingSet;'+quaySpillShader():''}
    uniform sampler2D blWake,blPaper,blCity,blDirty,blLeaves,blSuite;
    uniform highp sampler2DArray blPhoto,blRelief;
    uniform vec3 blSun;
    uniform float blRain,blNight,blTime;
    varying vec4 blMark;
    varying vec3 blPos,blMask,blEye;
    vec2 blPlane(vec3 n,vec3 p){
      vec3 a=abs(n);
      return (a.y>max(a.x,a.z))?p.xz:(a.x>a.z?p.zy:p.xy);
    }
   `+p.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    float mode=floor(blMark.z+.5);
    vec2 st=blMark.xy;
    float power=blMark.w;
    float eyeDist=length(vViewPosition);
    vec3 eye=normalize(vViewPosition);
    vec3 n=inverseTransformDirection(normal,viewMatrix);
    vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
    float gaze=1.-clamp(dot(eye,normal),.0,1.);
    float edge=gaze*gaze;
    float lit=.225+1.13*blNight;
    float horizont=max(0.,n.y);
    float distFade=1.-smoothstep(38.,81.,eyeDist);
    float trapped=0.;
    vec2 proj=blPlane(blMask,blPos);
    float damp=blRain*(.18+.82*horizont);
    int shop=max(0,blShell/1024-3);
    int family=shop>0?1:blShell/1024;
    if(family==1&&blPos.y>.45&&blPos.y<2.563&&blPos.z<1.564)damp*=.08;
    if(mode==27.){
      // Vapour rises in world space. The whole surface is a small four-
      // sided column with an analytic radial falloff and two slow eddies.
      float h=clamp(st.y,0.,1.);
      float turn=blTime*1.84-h*4.62+power;
      float a=st.x-.5+.111*h*sin(turn)+h*h*.116*sin(turn*2.26);
      float b=st.x-.5-.111*h*sin(turn*1.53+.993)+h*.077*sin(turn*3.23);
      float strand=exp2(-a*a/(.0021+.012*h*h));
      strand+=.61*exp2(-b*b/(.0016+.006*h));
      strand*=smoothstep(.001,.142,h)*(1.-smoothstep(.366,.986,h));
      float mist=(.75+.243*sin(h*7.7-blTime*2.56+power));
      float front=max(0.,dot(normal,eye));
      diffuseColor.rgb=vec3(.21,.236,.252);
      totalEmissiveRadiance+=mix(vec3(.29,.334,.414),vec3(.48,.365,.261),blNight);
      diffuseColor.a=strand*mist*.059*front*front*(1.-smoothstep(2.,6.,eyeDist));
    }else if(mode==9.||mode==10.){
     // Soft contact under each support, not a rectangular decal.
     vec2 d=abs(st-.5)*2.;
     float amount=(1.-smoothstep(.22,1.,d.x))*(1.-smoothstep(.28,1.,d.y));
     diffuseColor.a*=amount*power;
     if(mode==10.){
       totalEmissiveRadiance+=diffuseColor.rgb*(.074+.23*blNight);
       diffuseColor.a*=blNight*(.22+.145*damp);
     }
    }else if(mode>=88.){
     float id=mode-88.;
     vec2 local=blEye.xy/max(.6,blEye.z);
     vec2 q=.36*clamp(local,vec2(-.99),vec2(.99));
     vec2 uv=clamp(st-q*(.53-abs(st-.5)),.013,.987);
     vec2 tile=vec2(mod(id,6.),5.-floor(id/6.));
     vec3 base=texture2D(blSuite,(uv+tile)/6.).rgb;
     vec3 radiance=base*base*vec3(.84,.89,.926);
     float darken=.61+.39*smoothstep(.013,.154,min(st.x,1.-st.x));
     diffuseColor.rgb*=radiance*.39*darken;
     totalEmissiveRadiance+=radiance*(.37+blNight*.83)*darken;
    }else if(mode>=64.){
     float sprig=mode-64.;
     vec2 s=(vec2(mod(sprig,4.),3.-floor(sprig*.25))+clamp(st,.006,.994))*.25;
     vec4 leaf=texture2D(blLeaves,s);
     if(leaf.a<.38)discard;
     diffuseColor.rgb*=pow(max(leaf.rgb,vec3(.01)),vec3(2.12))*(.65+.72*st.y);
     totalEmissiveRadiance+=diffuseColor.rgb*(.242-.154*blNight);
    }else{
     float mil=mode==2.||mode==8.?1.:(mode==22.||mode==23.?.637:0.);
     float glazing=mode==1.||mode==7.||mode==25.?1.:.0;
     if(mode==14.){
       vec2 wakeUV=blMark.xy;
       if(family==1&&eyeDist<8.){
         // Crema breaks into tiny bubbles along the edge of the milk.
         // Keep the wet highlight in the cup even on a dry, cloudless day.
         if(abs(blPos.x+.399)<.06&&abs(blPos.y-1.22916)<.001&&blPos.z>1.22&&blPos.z<1.35){
           vec2 q=(blPos.xz-vec2(-.399,1.283))/.0522;
           float r=length(q),visible=1.-smoothstep(1.2,4.1,eyeDist);
           vec2 foam=texture(blPhoto,vec3(blPos.xz*5.38,4.)).rg-.5;
           vec2 grain=texture(blPhoto,vec3(blPos.xz*21.4,2.)).rg-.5;
           float arc=1.-smoothstep(.81,.991,r);
           wakeUV+=vec2(foam.x+.73*grain.y,foam.y-.83*grain.x)*.0041*arc*visible;
           diffuseColor.rgb*=(.71+.29*arc)*(1.+(.84*grain.r+.41*foam.g)*visible);
           float light=1.-smoothstep(.03,.124,abs(q.y+.568-.293*q.x*q.x));
           vec3 glint=vec3(.93,.82,.62)*light*(.14+max(0.,grain.g*2.));
           totalEmissiveRadiance+=visible*(glint*.31+vec3(.027,.025,.02)*edge);
         }
         // The two digits on the thermal receipt use the very same cells
         // as the number on the shopfront, printed at the receipt scale.
         if(abs(blPos.y-1.1555)<.00024&&abs(blPos.x+.557)<.061){
           vec2 px=vec2(blMark.x*1024.-768.,512.-blMark.y*1024.);
           int d=px.x<65.?(shop+1)/10:(shop+1)%10;
           vec2 uv=(px-vec2(px.x<65.?51.:65.,62.))/vec2(14.,18.);
           vec2 t=vec2(770+51*(d%5),382-64*(d/5))+vec2(47.,-60.)*clamp(uv,0.,1.);
           vec2 d0=vec2(47./14.,60./18.);
           vec3 print=textureGrad(blWake,t/1024.,dFdx(blMark.xy)*d0,dFdy(blMark.xy)*d0).rgb;
           float mask=smoothstep(.07,.72,print.g)*float(max(abs(uv.x-.5),abs(uv.y-.5))<.5);
           diffuseColor.rgb*=mix(vec3(1.),vec3(.466,.077,.031),mask);
         }
       }
       diffuseColor.rgb*=texture2D(blWake,wakeUV).rgb;
     }else if(mode>=32.){
      vec2 cell=vec2(mod(mode-32.,4.),floor((mode-32.)*.25));
      vec2 chart=cell+vec2(.009,.018)+vec2(.982,.964)*vec2(st.x,1.-st.y);
      vec2 lookup=vec2(chart.x*.25,1.-chart.y*.125);
      vec2 dx=dFdx(st)*vec2(.245,.12),dy=dFdy(st)*vec2(.245,.12);
      vec3 pigment=textureGrad(blPaper,lookup,dx,dy).rgb;
      diffuseColor.rgb*=pigment*pigment;
      float sheet=texture2D(blDirty,st*vec2(1.61,.86)+blPos.zy*.34).r;
      diffuseColor.rgb*=.913+.11*sheet;
      if(mode==39.||mode==52.)diffuseColor.rgb*=.95+.05*sin(12.*st.x-blTime*2.);
      if(mode==37.||mode==35.||mode==36.||mode==51.)glazing=.61;
     }else{
      float layer=mode==3.?8.:(mode==4.?3.:(mode==2.?15.:(mode==8.?6.:(mode==5.?0.:(mode==6.?5.:(mode==13.?10.:5.))))));
      float stepM=mode==3.?1.37:(mode==4.?2.31:(mode==5.?.257:(mode==8.?.54:.87)));
      vec3 uv=vec3(proj/stepM,layer);
      vec3 patina=texture(blPhoto,uv).rgb*2.;
      vec3 relief=texture(blRelief,uv).rgb;
      float rough=clamp(relief.b,.03,.9);
      float volume=mode==4.||mode==3.?1.63:(mode==13.?2.4:.71);
      if(family==1&&mode==3.&&blPos.y>1.116&&blPos.y<1.16)volume=.891;
      diffuseColor.rgb*=clamp(1.+(patina-1.)*volume,.38,1.55);
      diffuseColor.rgb*=1.-damp*(.11+.13*rough);
      vec2 off=relief.xy-.5;
      ray+=vec3(off.x,off.y,off.x)*(.034+.112*rough);
      if(mode==1.)diffuseColor.a=.156+.35*edge;
       if(mode==25.){
         // Reflected canopy lights along the laminated glass bevel.
         vec2 rimU=vec2(1.)-abs(st*2.-1.);
         float seal=1.-smoothstep(.0,.049,min(rimU.x,rimU.y));
         float glint=.68*exp2(-293.*abs(st.y-.938))+.29*exp2(-142.*abs(st.x-.034));
         vec3 warm=mix(vec3(.5,.73,.81),vec3(.98,.72,.373),blNight);
         totalEmissiveRadiance+=warm*(glint+seal*.31);
         diffuseColor.a=clamp(.107+.153*gaze+.21*seal+.329*glint,.082,.68);
       }
      if(mode==11.)power*=.2+.8*smoothstep(.03,.18,fract(blTime*.47+blPos.y*.3));
      if(mode==12.)power*=.44+.56*max(0.,sin(blTime*1.96+proj.x*3.8));
     }
     // The objects in the patisserie never sit in the open rain. Give the
     // chrome and red enamel a reflected strip following the actual lamps.
     if(family==1&&eyeDist<39.){
       vec3 N=blMask*inversesqrt(max(.0001,dot(blMask,blMask)));
       vec3 view0=blEye*inversesqrt(max(.00001,dot(blEye,blEye)));
       vec3 refl=reflect(-view0,N);
       vec3 toLamp=vec3(clamp(.81*floor(blPos.x/.81+.5),-1.62,1.62),2.107,.537)-blPos;
       vec3 direction=toLamp*inversesqrt(max(.0001,dot(toLamp,toLamp)));
       float lip=1.-smoothstep(24.,39.,eyeDist);
       if(mode>=15.&&mode<=24.){
         bool edible=mode>=17.&&mode<=21.||mode==24.;
         bool matt=mode>=17.&&mode<=20.;
         float mirror=mode==23.?1.:(mode==22.?.74:0.);
         float smoothness=mode==19.?21.:(matt?13.:(mode==24.?112.:(mode==21.?78.:85.+121.*mirror)));
         // Brushed steel runs along the wide axis of the plinth.
         float wear=texture2D(blDirty,proj*vec2(1.54,6.24)).r;
         vec3 grain=texture(blPhoto,vec3((proj+blPos.y*vec2(.27,.37))*(matt?7.9:1.69),matt?3.:6.)).rgb;
         float rough=clamp(.62*grain.g+.38*wear,.035,.96);
         if(edible){
           float crust=1.;
           vec2 paintUV=(mode==17.)?st*vec2(3.1,1.66):proj*11.21;
           vec3 detail=textureGrad(blWake,(fract(paintUV)*252.+2.)/1024.,
              dFdx(paintUV)*.246,dFdy(paintUV)*.246).rgb;
           float close=1.-smoothstep(1.18,7.18,eyeDist);
           float pores=clamp(.7+1.36*(detail.r-.33),.216,1.51);
           float folds=clamp(.81+.88*(detail.g-.27),.42,1.45);
           if(mode==17.){
             float u=fract(st.x*9.+.31+detail.g*.019);
             float ring=1.-smoothstep(.0,.198,min(u,1.-u));
             float butter=1.-smoothstep(.0,.276,abs(u-.16));
             float heat=smoothstep(.10,.86,N.y);
             vec3 toasted=mix(vec3(.98,1.12,1.33),vec3(.761,.585,.543),heat);
             diffuseColor.rgb*=toasted*mix(1.,folds,close)*vec3(1.,1.-.23*ring,1.-.16*ring);
             float dusting=smoothstep(.087,.65,detail.b)*close;
             diffuseColor.rgb+=vec3(.413,.27,.145)*dusting*(.19+.69*heat);
             crust+=.281*butter-.476*ring;
           }else if(mode==20.||mode==18.){
             float amt=(mode==20.)?.894:.48;
             diffuseColor.rgb*=mix(1.,pores,amt*close);
           }else if(mode==19.){
             diffuseColor.rgb*=mix(1.,pores,.25*close);
           }
           if(mode==24.&&diffuseColor.r>1.61*diffuseColor.b){
             vec2 grid=vec2(st.x*12.+floor(st.y*7.)*.5,st.y*7.);
             vec2 cell=floor(grid);
             float vary=fract((cell.x*4.969+cell.y*.499)*.6532);
             vec2 local=(fract(grid)-.5+.191*vec2(vary-.5,fract(vary*24.)-.5))*vec2(1.211,1.071);
             float d=length(local);
             float sharp=1.-smoothstep(.28,.85,length(fwidth(grid)));
             float seed=(1.-smoothstep(.066,.209,d))*sharp;
             diffuseColor.rgb*=1.-.42*sharp*(1.-smoothstep(.184,.46,d));
             diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.53,.29),seed*.56);
             diffuseColor.rgb*=mix(vec3(.65,.49,.52),vec3(1.32,1.19,.98),smoothstep(.02,.72,st.y));
             // Reflected strip light in each tiny recessed seed rim.
             totalEmissiveRadiance+=vec3(.14,.102,.07)*(1.-smoothstep(.018,.058,abs(d-.18)))
               *sharp*max(0.,local.y*4.3)*smoothstep(-.27,.84,N.y);
           }
           diffuseColor.rgb*=mix(1.,clamp(.21+1.62*grain.r,.33,1.42)*crust,matt?.87:.49);
           float bake=max(.24,.58+.41*N.y);
           diffuseColor.rgb*=vec3(.95,.86,.75)+vec3(.137,.246,.384)*bake;
         }else{
           diffuseColor.rgb*=.86+.268*rough;
         }
         float spec=pow(max(.0,dot(refl,direction)),smoothness);
         if(mode==24.||mode==21.||mode==17.){
           // Reflected light bar in the glaze. Let the laminated dough
           // scatter the same light over a much wider area than the fruit.
           float dz=1.295-blPos.z,dy=(blPos.y>1.41?1.694:1.412)-blPos.y;
           float err=abs((dz*refl.y-dy*refl.z)/max(.05,length(vec2(dz,dy))));
           float gloss=mode==17.?.126:.693;
           float weight=smoothstep(.12,.363,refl.z)*smoothstep(-.06,.32,refl.y);
           float lobe=exp2(-err*(mode==17.?11.:43.))*(.57+.43*rough);
           totalEmissiveRadiance+=vec3(1.,.836,.633)*gloss*weight*lobe*lip;
         }
         float top=1.-smoothstep(2.39,2.64,blPos.y);
         float strip=exp2(-48.*abs(refl.y-.47))+.21*exp2(-17.*abs(refl.y+.15));
         vec3 tint=mix(vec3(1.,.747,.548),vec3(1.,.584,.236),blNight);
         vec3 film=mix(vec3(.66,.82,.98),vec3(.34,.45,.48),blNight);
         float coat=matt?.029:(mode==21.||mode==24.?.276:.152+.57*mirror);
         float linear=pow(max(0.,1.-abs(dot(view0,N))),3.);
         float dihedral=pow(abs(refl.x),19.)*.24+pow(max(0.,-refl.z),19.)*.13;
         vec3 gleam=tint*(spec*(1.12+1.32*blNight)+strip*(.53+.49*mirror))+
            film*(.34*linear+dihedral+.27*mirror*smoothstep(.0,.63,refl.y));
         if(mode==22.)gleam*=vec3(1.,.697,.332);
         totalEmissiveRadiance+=gleam*coat*top*(.79+.37*rough)*lip;
       }
       if(mode==23.||mode==22.||mode==15.||mode==16.){
         // Fit the image of the striped awning to the actual vinyl seam
         // and project the fluorescent tube along the take-away shelf.
         float facing=smoothstep(.03,.293,refl.z);
         float lengthZ=(2.172-blPos.z)/max(.081,refl.z);
         vec2 canopy=blPos.xy+refl.xy*lengthZ;
         float a=abs(canopy.y-2.143);
         float stripe=exp2(-a*7.2);
         float mask=.52+.38*smoothstep(-.36,.61,cos(canopy.x*11.181));
         float sharp=1.-smoothstep(.12,.94,length(fwidth(canopy)));
         float yCanopy=(2.283-blPos.y)/max(.11,refl.y);
         float bulb=exp2(-20.*abs(blPos.z+refl.z*yCanopy-1.613));
         float r=mode==23.?1.:(mode==22.?.71:(mode==16.?.31:.37));
         vec3 inc=mix(vec3(.756,.885,.97),vec3(.414,.607,.762),blNight);
         float edge=exp2(-18.*abs(canopy.y-1.126));
         vec3 accent=inc*stripe*mask+.74*vec3(1.,.78,.51)*bulb+.415*inc*edge;
         totalEmissiveRadiance+=accent*r*lip*sharp*facing;
         if(mode==23.&&blPos.x<-.87&&blPos.y<1.532&&blPos.z>.861){
           float darkBand=1.-smoothstep(1.378,1.465,blPos.y);
           float rib=clamp(.426-.26*refl.y+.145*cos(refl.y*14.),.138,.811);
           diffuseColor.rgb*=mix(vec3(1.),.28+vec3(.92,1.,1.17)*rib,darkBand);
           if(blPos.y<1.265&&N.y>.774){
             float dt=min(length(blPos.xz-vec2(-1.754,1.254)),length(blPos.xz-vec2(-1.467,1.254)));
             float mugShadow=1.-smoothstep(.022,.08,dt);
             diffuseColor.rgb*=1.-.89*mugShadow;
             totalEmissiveRadiance*=1.-.77*mugShadow;
           }
         }
       }
       if(mode==3.&&eyeDist<9.){
         // The bar top carries shorter fibres and a faint wiped cup ring
         // under the varnish. Break the ring where the cloth passed over it.
         float close=1.-smoothstep(3.,8.5,eyeDist);
         float fibre=texture(blPhoto,vec3(proj*vec2(2.65,7.3),8.)).g-.5;
         diffuseColor.rgb*=1.+close*fibre*.97;
         if(abs(blPos.y-1.1545)<.0003&&N.y>.98){
           vec2 ring=blPos.xz-vec2(-.578,1.235);
           float d=abs(length(ring)-.0447+fibre*.0018);
           float wipe=texture2D(blDirty,blPos.xz*8.21).g;
           float shape=(1.-smoothstep(.00051,.00282,d))*smoothstep(.016,.275,wipe);
           diffuseColor.rgb*=1.-shape*close*vec3(.218,.298,.346);
           float wash=clamp(.045+.136*edge+fibre*.069,0.,.22);
           totalEmissiveRadiance+=wash*close*vec3(.638,.497,.317);
         }
       }
       if(mode==26.){
         float fringe=1.-smoothstep(.002,.008,abs(blPos.y-2.037));
         float stitch=1.-smoothstep(.001,.003,abs(blPos.y-2.052));
         diffuseColor.rgb*=1.-fringe*.257-stitch*.2;
         float thread=.5+.5*cos(blPos.x*1228.)*cos(blPos.y*1211.);
         float lift=1.-smoothstep(.0004,.0025,fwidth(blPos.x)+fwidth(blPos.y));
         float seam=1.-smoothstep(.001,.006,.281*abs(fract(blPos.x/.281)-.5));
         diffuseColor.rgb*=(1.-.22*seam)*(.84+thread*lift*.32);
       }
       // Contact on the serving ledge, saucers and behind the cups. The
       // interior receives less skylight than the top of the canopy.
       if(blPos.y>1.151&&blPos.y<1.159&&N.y>.91){
         vec2 cupA=blPos.xz-vec2(-.732,1.29);
         vec2 cupB=blPos.xz-vec2(-.399,1.283);
         float edgeA=1.-smoothstep(.033,.073,length(cupA));
         float edgeB=1.-smoothstep(.063,.118,length(cupB));
         if(mode==3.){
           // A broad canopy and a narrow source light the counter. The
           // distant edge is softer than the edge facing the front rail.
           float dish=length((cupB+vec2(.009,.022))*vec2(.87,1.04));
           float take=length((cupA+vec2(.016,.032))*vec2(1.,.793));
           float pooled=max(1.-smoothstep(.051,.119,dish),1.-smoothstep(.026,.112,take));
           vec2 receipt=blPos.xz-vec2(-.557,1.366);
           vec2 corner=abs(mat2(.991,.135,-.135,.991)*receipt)-vec2(.054,.029);
           float seat=1.-smoothstep(.0,.0048,length(max(corner,vec2(0.))));
           trapped=max(.53*seat,max(.46*pooled,.68*max(edgeA,edgeB)));
           diffuseColor.rgb*=1.-trapped;
         }
         float near=1.-smoothstep(.005,.132,length(max(abs(blPos.xz-vec2(.656,1.101))-vec2(.727,.262),vec2(0.))));
         float below=1.-smoothstep(.01,.123,length(max(abs(blPos.xz-vec2(-1.467,1.07))-vec2(.51,.293),vec2(0.))));
         diffuseColor.rgb*=1.-.77*max(max(edgeA,edgeB),max(near,below));
       }
       if(mode==16.&&blPos.x>-.534&&blPos.x<-.272&&blPos.z>1.178&&blPos.z<1.389&&blPos.y<1.1694&&N.y>.4){
         vec2 co=blPos.xz-vec2(-.399,1.283);
         float d=length(co);
         float pen=1.-smoothstep(.034,.077,d);
         float spoon=length(co-vec2(.065,-.037));
         float stem=length(vec2(co.x-.064+.09*co.y,max(abs(co.y-.02)-.052,.0)));
         float sha=max(1.-smoothstep(.002,.022,spoon),1.-smoothstep(.001,.009,stem));
         float shade=1.-smoothstep(.043,.077,length((co+vec2(.007,.014))*vec2(.94,1.)));
         trapped=max(.42*shade,.77*pen);
         diffuseColor.rgb*=(1.-trapped)*(1.-.46*sha);
         float rim=1.-smoothstep(.00034,.00115+fwidth(d),abs(d-.087));
         diffuseColor.rgb*=mix(vec3(1.),vec3(.63,.417,.219),rim);
       }
       if(blPos.x>-.052&&blPos.x<1.37&&blPos.z>.851&&blPos.z<1.332&&blPos.y>1.16&&blPos.y<1.698){
         float row=blPos.y>1.40?1.:0.;
         float col=floor((blPos.x-.66)/.265+.5);
         int origin=int(mod(col+2.-float(blSlide(shop,int(row))),5.)+.5);
         int dessert=((shop==20?4-origin:origin)+3*int(row))%5;
         vec2 q=vec2(blPos.x-.66-col*.265,blPos.z-1.114);
         float h=blPos.y-(row>.5?1.4365:1.1825);
         float d=length(q);
         float contact=1.;
         if(mode==4.&&h<.005&&N.y>.51){
           float dish=1.-smoothstep(.038,.129,d);
           vec2 foot=max(vec2(0.),abs(q-vec2(0.,.155))-vec2(.044,.016));
           float ticket=1.-smoothstep(.0,.023,length(foot));
           contact=1.-.716*max(dish,ticket);
         }else if(mode==16.&&h<.022&&N.y>.46){
           float cover=d-.065;
           if(dessert==4)cover=max(abs(q.x),abs(q.y))-.06;
           if(dessert==2){
             float gap=(q.y+.034-.073*pow(min(abs(q.x)*10.9,1.),2.21));
             cover=max(abs(q.x)-.091,abs(gap)-max(.009,.051-.36*abs(q.x)));
           }
           contact=.221+.779*smoothstep(-.009,.029,cover);
           float rim=1.-smoothstep(.00032,.00119+min(.001,fwidth(d)),abs(d-.1024));
           diffuseColor.rgb*=mix(vec3(1.),vec3(.79,.555,.28),rim*(1.-smoothstep(1.7,6.,eyeDist)));
         }else if(mode>=17.&&mode<=24.)contact=.52+.48*smoothstep(0.,.039,h);
         if(dessert==1&&mode==19.&&h<.063){
           float ring=abs(d-.052);
           contact*=.49+.51*smoothstep(.008,.022,ring);
         }
         if(mode==24.)contact*=.53+.47*smoothstep(-.72,.24,N.y);
         float strip=(1.-smoothstep(.19,.31,abs(blPos.z-1.292)))*(.63+.34*max(0.,N.y));
         totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.835,.629)*strip*(.308+.22*blNight);
         diffuseColor.rgb*=contact;
         totalEmissiveRadiance*=contact;
       }
     }
     if(mil+glazing+damp>.045&&distFade>.001){
       vec2 probe=vec2(atan(ray.x,ray.z+.000001)*.15915494+.496,
          .25*clamp(.294+.61*ray.y,.013,.989));
       vec3 day=textureLod(blCity,probe+vec2(0.,.25),2.9-1.65*glazing).rgb;
       vec3 dark=textureLod(blCity,probe,2.9-1.65*glazing).rgb;
       vec3 town=mix(day*day,dark*dark,blNight);
       town+=smoothstep(.1,.85,ray.y)*mix(vec3(.49,.66,.88),vec3(.055,.119,.168),blNight);
       float shine=pow(clamp(dot(ray,blSun),0.,1.),mode==8.?139.:58.);
       vec3 streak=vec3(1.92,1.61,1.28)*shine*(1.-.78*blNight);
       float sheen=(.031+edge*.24+damp*.07+mil*.26+glazing*.53)*(1.+blRain*.18);
       float dust=texture2D(blDirty,proj*.81).r;
       totalEmissiveRadiance+=(town+streak)*sheen*distFade*(.79+.21*dust);
     }
     totalEmissiveRadiance+=diffuseColor.rgb*power*lit;
     float bounce=.126*blNight+.064*(1.-blNight);
     totalEmissiveRadiance+=diffuseColor.rgb*bounce*vec3(.82,.90,1.04)*(.47+.53*horizont);
     if(mode==3.)totalEmissiveRadiance+=diffuseColor.rgb*blNight*.133*vec3(1.,.71,.42);
     if(eyeDist<80.&&mode<32.){
       // The lamps under the eaves are warm. Uncovered metal and fabric
       // take on the coloured light from the nearest tower fascia instead.
       vec3 room=vec3(0.);
       if(family==1){
         vec3 t=blPos-vec3(clamp(.81*floor(blPos.x/.81+.5),-1.62,1.62),2.107,.537);
         float bulb=(.55+.45*max(0.,-dot(blMask,t)/max(.001,length(t))))/(.29+dot(t,t));
         float shelf=length(vec2(blPos.z+.672,fract((blPos.y-.935)/.417+.5)*.417-.209));
         float crop=smoothstep(-2.171,-1.962,blPos.x)*(1.-smoothstep(.16,.334,blPos.x));
         float cabinet=crop*smoothstep(.81,.99,blPos.y)*(1.-smoothstep(2.071,2.168,blPos.y));
         float rail=exp2(-24.*shelf*shelf)*cabinet;
         float windowLight=.42/(.42+dot(blPos.yz-vec2(2.31,1.61),blPos.yz-vec2(2.31,1.61)));
         float intensity=1.-smoothstep(2.51,2.69,blPos.y);
         room=vec3(1.,.479,.172)*(.84*bulb+.79*rail+.45*windowLight)*intensity;
       }else if(family==2){
         vec3 rel=vec3(abs(blPos.x)-1.96,blPos.y-2.672,blPos.z-.494);
         rel.x=max(0.,abs(rel.x)-.663);
         room=vec3(.66,.791,.98)*.47/(.55+dot(rel,rel))*(1.-smoothstep(2.7,2.759,blPos.y));
       }else if(family==3){
         vec3 rel=vec3(blPos.x-clamp(.813*floor(blPos.x/.813+.5),-1.626,1.626),blPos.y-2.695,blPos.z-1.167);
         room=vec3(1.,.78,.52)*.36/(.36+dot(rel,rel))*(1.-smoothstep(2.705,2.746,blPos.y));
       }
       vec3 scatter=room*(.137+.837*blNight);
       ${lit?`
       int site=blShell%1024;
       if(site>0&&blNight>.007){
         vec3 worldView=inverseTransformDirection(eye,viewMatrix);
         vec3 wp=cameraPosition-worldView*eyeDist;
         float mask=family==1?smoothstep(1.71,2.59,blPos.y):1.;
         scatter+=quaySpill(wp,n,worldView,site,max(glazing,blRain))*mask*blNight;
       }
       `:''}
       totalEmissiveRadiance+=scatter*(.043+.17*mil+.069*glazing+.56*diffuseColor.rgb)*distFade;
       totalEmissiveRadiance*=1.-trapped;
     }
    }
   `)
  }
  return m
 }
 const mats=[material(false),material(true)]
 const cube=new T.BoxGeometry(),face=new T.PlaneGeometry(),primitives=new Map(),rgb=new Map()
 const temp=new V(),tmp=new V(),norm=new T.Matrix3(),quat=new T.Quaternion(),euler=new T.Euler(),M=new T.Matrix4(),S=new V(),up=new V(0,1,0)
 const unit=(key,create)=>{if(!primitives.has(key))primitives.set(key,create());return primitives.get(key)}
 const color=n=>{if(!rgb.has(n))rgb.set(n,new T.Color(n));return rgb.get(n)}
 const kits=new Map(),fixed=[]
 let batches,shift,made=0,triangles=0,wake=false,setting=0
 function build(label,make){
   batches=[0,1].map(()=>({p:[],n:[],c:[],i:[],uv:[]}))
   shift=new V();wake=label==='咖啡'||label==='远柜';make();wake=false
   const layers=batches.map((b,index)=>{
     if(!b.i.length)return null
     let g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
     g.setAttribute('normal',new T.Int8BufferAttribute(b.n,3,true))
     g.setAttribute('color',new T.Uint8BufferAttribute(b.c,3,true))
     g.setAttribute('bayMark',new T.Float32BufferAttribute(b.uv,4))
     g.setIndex(b.i);g.computeBoundingBox();g.computeBoundingSphere()
     triangles+=b.i.length/3;return {g,index}
   }).filter(Boolean)
   kits.set(label,{layers,points:[],name:label})
 }
 function translated(x,y,z,make){shift.x+=x;shift.y+=y;shift.z+=z;make();shift.x-=x;shift.y-=y;shift.z-=z}
 function part(g,x,y,z,w,h,d,c,s=0,l=0,Y=0,X=0,Z=0,clip=null){
   const film=s===glass||s===display||s===steam||s===ground||s===pool
   const B=batches[+film],P=g.attributes.position,N=g.attributes.normal,uv=g.attributes.uv,C=color(c)
   const offset=B.p.length/3
   // Spare integer bits of the emission attribute identify complete kits.
   // Preserve the fractional intensity, including the paper price labels.
   if(wake){
     const item=setting||(c===0x286d68?1:c===0x9e3028?2:s===timber?3:
       c===0xf5dfb9?4:s===imprint&&clip&&clip[0]>.75&&clip[1]>.75?6:0)
     l+=4*item
   }
   if(Y?.isQuaternion)quat.copy(Y);else quat.setFromEuler(euler.set(X,Y,Z,'YXZ'))
   M.compose(tmp.set(x+shift.x,y+shift.y,z+shift.z),quat,S.set(w,h,d));norm.getNormalMatrix(M)
   for(let i=0;i<P.count;i++){
     temp.fromBufferAttribute(P,i).applyMatrix4(M)
     B.p.push(temp.x,temp.y,temp.z)
     const ao=s>=32||l>0||film?1:Math.max(.61,.94+.06*P.getY(i)-.21*Math.max(.0,1.-temp.y*2.8))
     B.c.push(Math.round(C.r*255*ao),Math.round(C.g*255*ao),Math.round(C.b*255*(.06+.94*ao)))
     temp.fromBufferAttribute(N,i).applyNormalMatrix(norm)
     B.n.push(Math.round(temp.x*127),Math.round(temp.y*127),Math.round(temp.z*127))
     let u=uv.getX(i),v=uv.getY(i)
     if(clip){u=clip[0]+u*clip[2];v=clip[1]+v*clip[3]}
     B.uv.push(u,v,s,l)
   }
   if(g.index)for(let i=0;i<g.index.count;i++)B.i.push(offset+g.index.getX(i))
   else for(let i=0;i<P.count;i++)B.i.push(offset+i)
   made++
 }
 const box=(...q)=>part(cube,...q)
 function rod(x,y,z,r,h,c,s=anodized,l=0,Y=0,X=0,Z=0,n=10){
   part(unit('c'+n,()=>new T.CylinderGeometry(1,1,1,n)),x,y,z,r,h,r,c,s,l,Y,X,Z)
 }
 function dish(x,y,z,r1,r2,h,c,s=0,l=0,n=10){
   const k=r1/r2
   part(unit('p'+n+'_'+k,()=>new T.CylinderGeometry(k,1,1,n)),x,y,z,r2,h,r2,c,s,l)
 }
 function orb(x,y,z,w,h,d,c,s=0,l=0,Y=0,X=0,Z=0){
   part(unit('o',()=>new T.SphereGeometry(1,8,5)),x,y,z,w,h,d,c,s,l,Y,X,Z)
 }
 function loop(x,y,z,r,w,c,s=0,Y=0,X=0,n=20){
   const k=w/r
   part(unit('t'+k+'_'+n,()=>new T.TorusGeometry(1,k,5,n)),x,y,z,r,r,r,c,s,0,Y,X)
 }
 function strut(x,y,z,a,b,d,r,c,s=anodized,square=false,l=0){
   const diff=temp.set(a-x,b-y,d-z),h=diff.length()
   quat.setFromUnitVectors(up,diff.multiplyScalar(1/Math.max(.00001,h)))
   if(square)box((x+a)*.5,(y+b)*.5,(z+d)*.5,r*2,h,r*2,c,s,l,quat)
   else rod((x+a)*.5,(y+b)*.5,(z+d)*.5,r,h,c,s,l,quat,0,0,6)
 }
 const sign=(x,y,z,w,h,i,l=.42,Y=0,X=0,Z=0,clip=null)=>part(face,x,y,z,w,h,1,white,32+i,l,Y,X,Z,clip)
 const wrap=(x,y,z,w,h,d,i,l=.55,c=graphite)=>{
   box(x,y,z,w+.076,h+.076,d,c,anodized)
   sign(x,y,z+d*.5+.003,w,h,i,l)
 }
 const panel=(x,y,z,w,h,c,s=0,l=0,Y=0,X=0,Z=0)=>part(face,x,y,z,w,h,1,c,s,l,Y,X,Z)
 const contact=(x,z,w,d,opacity=.66,y=.009)=>panel(x,y,z,w,d,0x0c1521,ground,opacity,0,-half)
 const shine=(x,z,w,d,c=soft,k=.68,y=.012)=>panel(x,y,z,w,d,c,pool,k,0,-half)
 function seat(x,y,z,w){
   for(let i=0;i<5;i++)box(x,y,z+(i-2)*.111,w,.054,.102,[wood,0xb77d4b,0xa66837,wood,tan][i],timber)
   for(let a of [-1,1]){
     const X=x+a*w*.405
     box(X,y-.058,z,.093,.065,.54,graphite,anodized)
     box(X,(y-.096)/2,z,.086,y-.096,.31,steel,anodized)
     box(X,.021,z,.168,.039,.41,graphite,anodized)
     strut(X,y-.086,z-.235,X,y+.443,z-.291,.033,chrome)
     strut(X,y+.194,z-.265,X,y+.194,z+.17,.022,chrome)
     strut(X,y+.194,z+.17,X,y-.022,z+.17,.022,chrome)
     for(let b of [-1,1])rod(X,y+.031,z+.22*b,.013,.012,chrome,bright)
   }
   for(let j=0;j<3;j++)box(x,y+.189+j*.12,z-.234-j*.012,w,.111,.045,[0xac7342,wood,0xc68a4a][j],timber,0,0,-.095)
   contact(x,z,w*1.41,1.14,.79)
 }

 // Seven independent bays in each dispenser. Buttons, coin return, fascia
 // and bottles sit at slightly different depths behind a clear front panel.
 function can(x,y,z,id,s=.052,h=.126){
   const c=[0xde3821,0x1371a4,0xe5a329,0x328457][id]
   rod(x,y+h*.49,z,s,h*.96,c,0,.38,0,0,0,8)
   rod(x,y+h,z,s*.95,.01,chrome,bright,0,0,0,0,8)
   sign(x,y+h*.51,z+s+.001,s*1.44,h*.89,9,.64,0,0,0,[id*.25+.014,.01,.222,.98])
 }
 function soda(){
   for(let a of [-1,1])for(let b of [-1,1])box(a*.436,.058,b*.29,.134,.114,.137,steel,anodized)
   box(0,1.003,0,1.196,1.84,.77,ivory)
   box(0,.288,.39,1.137,.35,.072,0x902a23)
   box(0,1.226,.393,1.13,1.31,.056,red)
   wrap(0,1.765,.423,1.079,.234,.051,8,1.54,red)
   box(0,1.15,.438,1.066,.911,.049,white,0,.69)
   for(let j=0;j<3;j++){
     let Y=.824+j*.285
     box(0,Y-.056,.49,1.043,.116,.108,navy,anodized)
     sign(0,Y-.037,.546,1.024,.062,10,.64)
     for(let i=0;i<7;i++){
       let X=(i-3)*.148
       const id=[0,2,1,3,0,2,3][(i+j*2)%7]
       can(X,Y+.007,.504,id,.048,.139+(id&1)*.028)
       box(X,Y-.088,.547,.085,.026,.014,steel,anodized)
       box(X,Y-.088,.557,.054,.012,.012,i===2&&j===1?red:cyan,0,2.3)
     }
     box(0,Y+.166,.565,1.03,.017,.018,chrome,bright)
   }
   panel(0,1.18,.579,1.039,.815,0x5c8491,glass)
   for(let a of [-1,1])box(a*.544,1.168,.477,.062,.952,.202,red)
   box(0,.63,.489,1.116,.065,.215,red)
   box(0,.438,.449,1.144,.312,.125,ivory)
   box(-.159,.364,.53,.651,.174,.057,black,blackglass)
   box(-.159,.381,.563,.623,.111,.015,steel,anodized,0,0,.224)
   box(-.159,.433,.573,.653,.012,.023,chrome,bright)
   wrap(.356,.457,.551,.156,.193,.052,11,.88)
   box(.527,.439,.53,.056,.147,.04,graphite)
   rod(.525,.44,.564,.018,.035,chrome,bright,0,0,half)
   for(let j=0;j<4;j++)box(-.177,.134+j*.028,.435,.612,.014,.024,navy)
   sign(-.598-.003,.394,.086,.26,.154,12,.04,-half)
   for(let a of [-1,1]){
     box(a*.601,1.218,0,.025,1.19,.699,red)
     sign(a*.617,1.218,0,.656,1.154,19,.37,a*half)
   }
   contact(0,0,1.95,1.53,.87)
   shine(0,.827,2.16,2.28,0x54b8dd,.41)
 }
 function bins(){
   for(let a of [-1,1]){
     const x=a*.23,c=a>0?0x24736f:0x596370
     box(x,.397,0,.425,.769,.47,c,anodized)
     box(x,.095,0,.443,.143,.482,graphite,grip)
     box(x,.73,0,.447,.066,.487,steel,anodized)
     box(x,.778,-.012,.431,.069,.47,chrome,anodized,0,0,.12)
     rod(x,.83,.033,.104,.013,black,grip,0,0,.12)
     box(x,.503,.238,.23,.104,.012,ivory)
     for(let j=-1;j<2;j++)box(x+j*.046,.503,.247,.019,.065,.011,c)
   }
   contact(0,.01,1.37,.91,.6)
 }
 function paperseller(){
   const c=0xb84936
   box(0,.084,0,1.28,.156,.635,navy,grip)
   box(0,.318,0,1.26,.386,.615,c)
   box(0,.897,-.207,1.21,.881,.143,steel,anodized)
   for(let a of [-1,1]){
     box(a*.604,.729,-.015,.038,1.27,.641,c)
     rod(a*.604,1.417,-.172,.032,.23,graphite)
   }
   for(let j=0;j<3;j++){
     const h=.511+j*.231,z=.311-j*.162
     box(0,h,z-.082,1.166,.093,.222,graphite,anodized)
     box(0,h+.017,z+.032,1.164,.094,.025,chrome,bright)
     for(let i=-2;i<=2;i++){
       const x=i*.224,k=[22,26,27][(7+i+j)%3]
       box(x,h+.198,z-.079,.209,.287,.056,ivory,0,0,0,-.216)
       sign(x,h+.204,z-.049,.208,.285,k,.14,0,-.216)
     }
   }
   box(0,1.367,0,1.361,.084,.755,navy,anodized)
   wrap(0,1.528,0,.717,.265,.09,30,.74,navy)
   contact(0,0,1.83,1.13,.76)
 }
 function board(x,y,z,art){
   for(let side of [-1,1])for(let edge of [-1,1])
    strut(x+edge*.347,y,z+side*.341,x+edge*.347,y+1.24,z,.032,wood,timber,true)
   box(x,y+1.216,z,.753,.078,.093,wood,timber)
   for(let side of [-1,1]){
    box(x,y+.699,z+side*.165,.68,.947,.038,brass,timber,0,0,-side*.27)
    sign(x,y+.704,z+side*.188,.627,.892,art,.16,side<0?pi:0,-.27)
   }
   contact(x,z,1.21,1.02,.57)
 }
 // Chamfers and turned profiles use actual light-catching bevels. The
 // tessellation is kept in one indexed mesh for the whole serving counter.
 function edgeBox(x,y,z,w,h,d,r,tint,s=0,l=0){
   const g=unit('bevel:'+w+'/'+h+'/'+d+'/'+r,()=>{
     const flat=new T.BoxGeometry(1,1,1,5,5,5),p=flat.attributes.position,n=flat.attributes.normal
     for(let j=0;j<p.count;j++){
       const point=new V().fromBufferAttribute(p,j)
       const q=new V(Math.sign(point.x)*(w/2-r),Math.sign(point.y)*(h/2-r),Math.sign(point.z)*(d/2-r))
       for(let k of ['x','y','z'])point[k]=Math.sign(point[k])*Math.max(0,Math.abs(point[k])*2.5-.25)
       point.normalize();n.setXYZ(j,point.x,point.y,point.z)
       q.addScaledVector(point,r);p.setXYZ(j,q.x,q.y,q.z)
     }
     return flat
   })
   part(g,x,y,z,1,1,1,tint,s,l)
 }
 function lathe(x,y,z,outline,tint,s=0,l=0,n=24,flute=0,depth=0,turn=0,tilt=0){
   const g=unit('wake:'+n+':'+flute+':'+depth+':'+outline.join(','),()=>{
      const geo=new T.LatheGeometry(outline.map(p=>new T.Vector2(p[0],p[1])),n)
      if(flute){
        const p=geo.attributes.position
        for(let j=0;j<p.count;j++){
          const t=Math.floor(j/outline.length)*tau/n,k=1.+depth*Math.cos(flute*t)
          p.setXYZ(j,k*p.getX(j),p.getY(j),k*p.getZ(j))
        }
        geo.computeVertexNormals()
      }
      return geo
   })
   part(g,x,y,z,1,1,1,tint,s,l,turn,tilt)
 }
 function medallion(x,y,z,r,id,l=0,Z=0,X=0){
    const g=unit('wake-seal',()=>new T.CircleGeometry(1,40))
    part(g,x,y,z,r,r,r,white,imprint,l,0,X,Z,labelClip(id))
 }
 function labelOn(x,y,z,r,h,arc,id,l=0,turn=0){
    const g=unit('label'+arc,()=>new T.CylinderGeometry(1,1,1,16,1,true,-arc*.5,arc))
    part(g,x,y,z,r,h,r,white,imprint,l,turn,0,0,labelClip(id))
 }
 function bead(x,y,z,w,h,d,color,s,Y=0,X=0,Z=0){
   part(unit('bean',()=>new T.SphereGeometry(1,14,9)),x,y,z,w,h,d,color,s,0,Y,X,Z)
 }
 function pipe(points,r,tint,s=bright,n=18){
   const curve=new T.CatmullRomCurve3(points.map(a=>new V(...a)))
   part(new T.TubeGeometry(curve,n,r,8),0,0,0,1,1,1,tint,s)
 }
 function saucer(x,y,z,rr){
   lathe(x,y,z,[[.002,.001],[rr*.44,0],[rr*.51,0],[rr*.985,.009],[rr,.011],[rr,.013],[rr*.945,.014],[rr*.661,.007],[rr*.49,.006],[.001,.006]],0xf6ead2,ceramic,0,rr<.1?52:36)
   rod(x,y+.0053,z,rr*.52,.0014,0xf6ead2,ceramic,0,0,0,0,20)
 }
 function handleCup(x,y,z,r,col,side,coffee=false){
   const p=r/.049
   lathe(x,y,z,[[r*.53,0],[r*.66,0],[r*.69,.005*p],[r*.69,.012*p],[r*.85,.019*p],[r*.91,.03*p],[r*.997,.060*p],[r,.064*p],[r*.96,.065*p],[r*.908,.064*p],[r*.81,.021*p],[.0007,.016*p]],col,ceramic,0,coffee&&r>.05?56:32)
   loop(x+side*r*1.026,y+.036*p,z,.018*p,.005*p,col,ceramic,0,0,coffee&&r>.05?24:14)
   if(coffee)medallion(x,y+.058*p,z,r*.90,3,.074,.2,-half)
   else rod(x,y+.016*p,z,r*.51,.001*p,0xc1b494,ceramic)
 }
 function wakeMachine(){
   const x=-1.467,z=1.07,y=1.1545,red=0x9e3028,ss=0xb1bdbe
   translated(x,y,z,()=>{
     // Cast plinth, four feet, stainless drip grille and a walnut front.
     for(const t of [-1,1])for(const f of [-1,1]){
       rod(t*.442,.012,f*.197,.035,.024,rubber,grip)
       rod(t*.442,.026,f*.197,.033,.009,ss,polish)
     }
     edgeBox(0,.062,-.031,1.027,.076,.518,.016,steel,polish)
     box(0,.065,.235,1.004,.062,.21,ss,polish)
     box(0,.094,.18,.91,.014,.296,black,grip)
     for(let j=-23;j<=23;j++)box(.019*j,.103,.198,.012,.006,.243,ss,polish)
     for(let a of [-1,1]){
       box(a*.494,.217,-.012,.045,.258,.411,red,enamel)
       box(a*.494,.217,.201,.042,.251,.009,ss,polish)
       box(a*.462,.217,.198,.009,.242,.031,brass,copper)
       for(let i=0;i<9;i++)box(a*.517,.132+i*.019,-.036,.004,.009,.217,navy,grip)
     }
     box(0,.226,-.156,.948,.261,.169,ss,polish)
     edgeBox(0,.427,-.01,1.079,.271,.563,.047,red,enamel)
     box(0,.316,.272,1.007,.009,.006,brass,copper)
     box(0,.524,.272,1.007,.005,.006,ivory,enamel)
     for(let i=-1;i<=1;i++){
        const q=i*.287,z=.295
        // Small indicator lamps above a raised push-button bank.
        for(let j=-2;j<=2;j++){
          const k=q+j*.032
          rod(k,.359,.278,.011,.019,ss,polish,0,0,half,0,14)
          rod(k,.359,.289,.008,.006,j===0?amber:graphite,j===0?0:grip,j===0?.63:0,0,half,0,12)
        }
        if(i===0){
          edgeBox(0,.452,.282,.167,.093,.023,.009,graphite,grip)
          print(0,.452,.294,.147,.075,17,.42)
        }else{
          rod(q,.448,.285,.064,.033,ss,polish,0,0,half,0,32)
          medallion(q,.448,.303,.058,i<0?0:1,.119)
          loop(q,.448,.302,.059,.004,brass,copper,0,0,32)
          const a=i<0?1.178:1.312
          strut(q-Math.sin(a)*.009,.448-Math.cos(a)*.009,.304,q+Math.sin(a)*.039,.448+Math.cos(a)*.039,.304,.0019,0xad402b,grip)
          rod(q,.448,.305,.005,.005,black,polish,0,0,half)
        }
        // Extractor bell, bayonet, polished head and twin spouts.
        lathe(q,.282,.186,[[.001,-.034],[.061,-.034],[.064,-.02],[.069,-.011],[.067,.007],[.075,.012],[.075,.018]],ss,polish)
        rod(q,.243,.186,.061,.011,black,grip)
        dish(q,.221,.186,.06,.042,.034,ss,polish,0,20)
        for(let d of [-1,1]){
          strut(q,.208,.186,q+.029*d,.195,.186,.006,ss,polish)
          rod(q+.029*d,.192,.186,.006,.013,ss,polish)
        }
        const dx=.061*i-.058
        strut(q,.228,.224,q+dx*.45,.22,.309,.012,ss,polish)
        strut(q+dx*.45,.22,.309,q+dx,.201,.438,.016,0x23180e,grip)
        bead(q+dx,.201,.438,.0164,.016,.016,0x23180e,grip)
        if(i!==1)handleCup(q,.106,.184,.042,0xfff3dc,1,true)
     }
     // Steam wand and its knurled collar at both ends of the bar.
     for(let f of [-1,1]){
       rod(.436*f,.448,.291,.034,.068,ss,polish,0,0,half,0,16)
       rod(.436*f,.448,.323,.033,.039,graphite,grip,0,0,half,0,28)
       rod(.436*f,.448,.344,.025,.007,brass,copper,0,0,half,0,28)
       loop(.436*f,.448,.344,.027,.0026,ss,polish,0,0,24)
       for(let i=0;i<15;i++){
         const a=i*tau/15
         box(.436*f+.034*Math.cos(a),.448+.034*Math.sin(a),.331,.0027,.005,.018,0x273241,grip,0,0,0,a)
       }
       box(.436*f,.46,.349,.004,.016,.002,ivory)
       pipe([[.42*f,.291,.224],[.42*f,.252,.284],[.453*f,.23,.305],[.45*f,.147,.309],[.432*f,.121,.321]],.0057,ss,polish)
       rod(.452*f,.207,.307,.01,.045,rubber,grip)
     }
     print(0,.067,.342,.147,.052,16,.055)
     for(const sign of [-1,1])for(let i=0;i<2;i++)rod(sign*.473,.051+.026*i,.341,.006,.005,graphite,polish,0,0,half,0,12)
     box(0,.568,-.016,.981,.011,.467,ss,polish)
     for(let i=-4;i<=4;i++)box(i*.111,.576,-.032,.058,.005,.353,graphite,grip)
     for(let d of [-1,1]){
       strut(-.485,.608,d*.214,.485,.608,d*.214,.004,ss,polish)
       for(let k of [-1,1])strut(k*.481,.566,d*.214,k*.481,.608,d*.214,.006,ss,polish)
     }
     for(let j=-2;j<=2;j++){
       const xx=.171*j-.064,z=(j==0||j===-2)?.09:.012,col=j===-2||j===1?0x366a6c:0xefe7d6
       handleCup(xx,.5785,z,.047,col,1)
       if(j===-1||j===2)handleCup(xx,.623,z,.047,col,1)
     }
   })
   // The walk-up ledge has one lidded order and one latte with a ticket.
   const a=-.732,b=-.399
   lathe(a,y,1.29,[[.043,0],[.045,.006],[.059,.152],[.061,.154],[.06,.157]],0xecdcc4,ceramic,0,40)
   rod(a,y+.006,1.29,.043,.009,ivory)
   rod(a,y+.17,1.29,.019,.0035,graphite,grip)
   dish(a,y+.083,1.29,.059,.051,.074,0x17433c,cloth,0,40)
   labelOn(a,y+.084,1.29,.0592,.068,1.25,2,.071)
   lathe(a,y,1.29,[[.059,.148],[.064,.152],[.064,.16],[.062,.164],[.058,.166],[.056,.176],[.052,.179],[.046,.178],[.044,.172],[.001,.172]],0x273139,grip,0,48)
   bead(a,y+.179,1.34,.011,.002,.004,black,grip)
   for(let k=0;k<4;k++){
     const yaw=k*half
     const dx=.073*Math.sin(yaw),dz=.073*Math.cos(yaw)
     panel(b+dx,y+.154,1.283+dz,.146,.164,ivory,steam,.617,yaw)
     panel(x+dx*.68,y+.219,1.254+dz*.68,.099,.124,ivory,steam,2.411,yaw)
   }
   saucer(b,y,1.283,.092)
   handleCup(b,y+.006,1.283,.058,0xf5dfb9,-1,true)
   // A concave spoon rests on the rim, curved face up.
   const bowl=unit('spoon',()=>{
     const geo=new T.LatheGeometry([[.001,0],[.31,.028],[.58,.207],[.83,.546],[1,.882],[1.,1.],[.927,1.],[.73,.566],[.513,.316],[.236,.179],[.001,.169]].map(p=>new T.Vector2(...p)),24)
     return geo
   })
   part(bowl,b+.068,y+.01278,1.246,.011,.0052,.017,ss,polish,0,-.084)
   strut(b+.0666,y+.0171,1.261,b+.059,y+.017,1.343,.0021,ss,polish)
   bead(b+.058,y+.017,1.345,.0032,.0019,.015,ss,polish,-.084)
   print(-.557,y+.001,1.368,.108,.058,15,0,0,-half,.135)
 }
 // The individual layers remain solid when the camera passes the display.
 // Fluting, the pastry folds, cream piping and fruit are all real profiles.
 function pastry(x,y,z,id,seed){
   const milk=0xf0dfbb,berry=0xad2224,choc=0x3e1b14
   const dot=(xx,yy,zz,r,c)=>bead(xx,yy,zz,r,.91*r,r,c,fruit)
   function leaf(xx,yy,zz,a){
     const q=Math.sin(a),r=Math.cos(a)
     bead(xx+q*.011,yy+.004,zz+r*.011,.006,.0022,.014,0x509532,pulp,a,-.36)
   }
   function strawberry(xx,yy,zz,a,r){
     const f=r/.016
     const blush=Math.sin(5.12*a+seed)
     lathe(xx,yy,zz,[[.007*f,-.001*f],[.014*f,.002*f],[.016*f,.009*f],[.014*f,.018*f],[.009*f,.026*f],[.005*f,.03*f],[.00038*f,.031*f]],blush<-.3?0xce3327:blush>.3?0xc11d16:berry,fruit,0,16,0,0,a+.78,.138+.147*blush)
     leaf(xx,yy+.002,zz,a)
   }
   function swirl(xx,yy,zz,scale,col){
     const ribbon=unit('whipped',()=>{
       const pts=[],s=12,n=42
       for(let i=0;i<=34;i++){
         const t=i/34,a=t*4.49*pi,r=.0178*(1-t)**1.21+.00028
         pts.push(new V(r*Math.sin(a)+.0037*t**11,.005+.025*t+.010*t**9,r*Math.cos(a)))
       }
       const curve=new T.CatmullRomCurve3(pts)
       const geo=new T.TubeGeometry(curve,n,1,s)
       const p=geo.attributes.position,v=new V()
       for(let i=0;i<=n;i++){
         const u=i/n,c=curve.getPointAt(u)
         const size=.0103*(1-.994*u**7)*(.036+.964*Math.min(1,14*u))
         for(let j=0;j<=s;j++){
           const k=i*(s+1)+j,flute=1+.173*Math.cos(j*5*tau/s+4.09*u)
           v.fromBufferAttribute(p,k).sub(c).multiplyScalar(size*flute).add(c)
           p.setXYZ(k,v.x,v.y,v.z)
         }
       }
       geo.computeVertexNormals()
       return geo
     })
     part(ribbon,xx,yy,zz,scale,scale,scale,col,frost,0,seed)
     bead(xx,yy+.007*scale,zz,.014*scale,.011*scale,.014*scale,col,frost)
   }
   translated(x,y,z,()=>{
     if(id===0){
       // Dark mirror glaze broken by cacao nibs and two chocolate sails.
       rod(0,.007,0,.071,.014,0x512715,flake,0,0,0,0,22)
       rod(0,.02,0,.068,.013,0xb78660,roast,0,0,0,0,24)
       rod(0,.031,0,.069,.01,0x45241b,flake,0,0,0,0,24)
       lathe(0,0,0,[[.066,.035],[.07,.038],[.07,.059],[.068,.072],[.062,.079],[.046,.082],[.0007,.083]],choc,glaze,0,32)
       swirl(-.018,.082,.003,.89,milk)
       dot(.018,.092,.015,.012,0x3a245a)
       dot(.008,.091,.032,.01,0x251c37)
       leaf(-.009,.089,.027,1.87)
       for(let j=0;j<2;j++)box(-.026+j*.052,.103,-.019,.032,.055,.003,0x5c2817,glaze,0,.52*j,-.37,.29-.83*j)
       for(let j=0;j<8;j++)orb(Math.sin(7.4*j)*.059,.042+Math.sin(3.15*j)*.005,Math.cos(7.4*j)*.059,.013,.017,.013,0x573322,glaze)
     }else if(id===1){
       lathe(0,0,0,[[.002,.003],[.053,0],[.061,.002],[.082,.033],[.082,.04],[.074,.042],[.069,.035],[.055,.022],[.002,.022]],0xc36c25,flake,0,60,20,.036,.32)
       bead(0,.032,0,.073,.024,.073,0xf9c968,frost)
       for(let j=0;j<9;j++){
         const a=j*tau/9+seed,r=.052
         strawberry(Math.cos(a)*r,.044,Math.sin(a)*r,a,.014+.0019*Math.sin(a))
         dot(.053*Math.cos(a+.34),.047,.053*Math.sin(a+.34),.009,0x2c1949)
       }
       swirl(0,.054,0,1.27,milk)
       dot(.018,.077,.013,.012,berry)
       for(let k=0;k<3;k++)leaf(-.004,.081,-.006,k*1.52)
     }else if(id===2){
       // The centreline is a crescent. Each revolution rolls the previous
       // lamination under a slightly wider, browned lip.
       const croissant=unit('croissant',()=>{
         const p=[],uv=[],idx=[],rings=96,s=23
         for(let j=0;j<=rings;j++){
           const u=j/rings,t=u*2-1,a=t*1.31,k=Math.sin(pi*u)**.83
           const roll=u*9+.31,layer=roll-Math.floor(roll),bake=.925+.078*Math.cos(layer*tau)+.09*layer
           const r=(.00014+.048*k)*bake
           for(let i=0;i<=s;i++){
              const phi=(i/s+.74)*tau
              const flake=r*(1+.024*Math.sin(5*phi+t*27)+.012*Math.cos(8*phi+t*7)+.014*Math.cos(t*71+2*phi))
              const radial=Math.cos(phi)*flake,up=Math.sin(phi)*flake
              const xx=Math.sin(a)*(.094-radial),zz=.075-(.109-radial*1.04)*Math.cos(a)
              const floor=Math.max(.00021,Math.min(.008,.17*(Math.hypot(xx,zz)-.051)))
              p.push(xx,Math.max(floor,.034-.023*t*t+up*.914),zz)
              uv.push(u,i/s)
              if(i<s&&j<rings){
                const n=j*(s+1)+i
                idx.push(n,n+s+1,n+1,n+1,n+s+1,n+s+2)
              }
           }
         }
         const g=new T.BufferGeometry()
         g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
         g.setIndex(idx);g.computeVertexNormals()
         // Preserve separate UVs while welding the normals of the roll.
         const n=g.attributes.normal,q=new V(),v=new V()
         for(let j=0;j<=rings;j++){
           const a=j*(s+1),b=a+s
           q.fromBufferAttribute(n,a).add(v.fromBufferAttribute(n,b)).normalize()
           n.setXYZ(a,q.x,q.y,q.z);n.setXYZ(b,q.x,q.y,q.z)
         }
         return g
       })
       part(croissant,0,0,0,1,1,1,0xc07b2d,roast,0,seed*.124-.027)
     }else if(id===3){
       // Meringue and berry layers. Small irregular air holes in the sponge
       // are evaluated in object space so the cake can be viewed from behind.
       for(let t=0;t<3;t++){
         rod(0,.012+.031*t,0,.064,.024,0xe5b262,flake,0,0,0,0,28)
         rod(0,.0275+.031*t,0,.065,.007,milk,frost,0,0,0,0,28)
       }
       for(let j=0;j<7;j++){
         const a=j*tau/7
         bead(.05*Math.cos(a),.095,.05*Math.sin(a),.015,.012,.015,milk,frost)
       }
       strawberry(.008,.093,.019,.01,.019);swirl(-.019,.093,-.015,.98,milk)
       dot(.033,.104,-.014,.013,0x341f44);leaf(-.005,.106,.02,2.347)
     }else{
       edgeBox(0,.008,0,.12,.016,.12,.005,0x7a3e1a,roast)
       for(let j=0;j<6;j++){
         box(0,.021+j*.012,0,.12,.01,.12,j&1?0x899842:0xb6c160,pulp)
         box(0,.027+j*.012,0,.121,.002,.121,0xebdfbc,frost)
       }
       edgeBox(0,.094,0,.121,.012,.121,.004,0x55641f,glaze)
       swirl(0,.099,-.009,1.1,milk)
       leaf(.011,.12,-.016,.85);leaf(-.006,.123,-.013,-.89)
       dot(.018,.111,.024,.012,0x3b2147)
       box(-.028,.118,-.016,.025,.048,.002,choc,glaze,0,-.43,.117,.46)
     }
   })
 }
 function wakeCase(){
   const steel=0x385953,bronz=0xae7c45,top=1.712,base=1.1545,shelf=1.423
   edgeBox(.656,base+.011,1.101,1.454,.022,.524,.006,steel,polish)
   edgeBox(.656,top,1.101,1.462,.029,.531,.006,bronz,copper)
   box(.656,top+.017,1.101,1.407,.005,.495,steel,polish)
   box(.656,shelf,1.101,1.431,.015,.492,0x9ca690,polish)
   for(let i of [-1,1]){
     for(let z of [.864,1.337]){
       const x=.656+.705*i
       box(x,1.434,z,.024,.54,.023,bronz,copper)
       box(x,1.434,z+.012,.005,.513,.003,0xeac88a,polish)
       for(let j of [base+.031,top-.027,shelf])box(x,j,z,.03,.02,.028,steel,polish)
     }
     box(.656+.71*i,1.434,1.09,.011,.509,.003,chrome,polish)
     panel(.656+i*.704,1.437,1.101,.455,.528,0x86bcbe,display,0,i*half)
   }
   for(let i of [0,1]){
     const y=i?shelf+.0075:base+.022
     const cap=i?top-.015:shelf-.0075
     box(.656,y+.003,1.105,1.389,.006,.428,0x1e3534,stone)
     box(.656,cap-.004,1.292,1.379,.009,.021,soft,0,1.73)
     box(.656,cap-.008,1.341,1.405,.025,.016,steel,polish)
     box(.656,y+.001,1.339,1.409,.009,.017,bronz,copper)
     for(let j=0;j<5;j++){
       setting=16+j+5*i
       const x=.66+(j-2)*.265,k=(j+3*i)%5
       saucer(x,y+.006,1.114,.108)
       pastry(x,y+.012,1.114,k,i*.9+j*.153)
       box(x,y+.009,1.269,.094,.005,.038,bronz,copper)
       box(x,y+.021,1.269,.006,.025,.006,bronz,copper)
       box(x,y+.048,1.267,.121,.061,.005,steel,polish,0,0,-.287)
       print(x,y+.049,1.27,.115,.056,4+k,.147,0,-.287)
       setting=0
     }
   }
   panel(.656,1.438,1.337,1.386,.519,0x81b8b4,display)
   // Thin edge highlights at real corner panes and the cabinet's rounded rail.
   for(let j of [-1,1]){
     box(.656+.687*j,1.439,1.336,.006,.521,.006,0x79a79f,polish)
   }
 }
 // At street distance, the print, rolled steel and food silhouette fit
 // their original envelopes. Individual fixtures disappear beneath one
 // display pixel after this point, so they need no additional draw calls.
 function wakeFar(){
   const base=1.1545
   box(-1.467,1.2165,1.039,1.027,.076,.518,steel,polish)
   box(-1.467,1.2195,1.305,1.004,.062,.21,0xb1bdbe,polish)
   box(-1.467,1.2555,1.268,.91,.014,.274,0x727778,polish)
   print(-1.467,1.2215,1.412,.147,.052,16,.055)
   box(-1.467,1.3805,.914,.948,.261,.169,0xb1bdbe,polish)
   edgeBox(-1.467,1.5815,1.06,1.079,.271,.563,.047,0x9e3028,enamel)
   box(-1.467,1.7225,1.054,.981,.011,.467,0xb1bdbe,polish)
   box(-1.467,1.6065,1.352,.167,.093,.023,graphite,grip)
   for(let t of [-1,1]){
     box(-1.467+.494*t,1.37,1.058,.045,.258,.411,0x9e3028,enamel)
     box(-1.467+.494*t,1.3715,1.271,.042,.251,.009,0xb1bdbe,polish)
     rod(-1.467+.287*t,1.6025,1.355,.064,.033,0xb1bdbe,polish,0,0,half)
     medallion(-1.467+.287*t,1.6025,1.373,.058,t<0?0:1,.119)
     rod(-1.467+.436*t,1.6025,1.383,.034,.061,graphite,grip,0,0,half)
     strut(-1.467+.436*t,1.4455,1.304,-1.467+.442*t,1.2755,1.391,.007,chrome,polish)
   }
   print(-1.467,1.6065,1.364,.147,.075,17,.42)
   for(let j=-2;j<=2;j++){
     const xx=-1.531+.171*j,z=1.07+((j==0||j===-2)?.09:.012)
     const h=j===-1||j===2?.102:.064
     dish(xx,1.733+h*.5,z,.045,.031,h,j===-2||j===1?0x366a6c:0xefe7d6,ceramic)
   }
   for(let j of [-1,0,1]){
      const x=-1.467+.287*j
      rod(x,1.4065,1.256,.063,.092,0xb1bdbe,polish)
      box(x,1.5135,1.35,.145,.019,.02,0x665d57,polish)
      if(j!==1)dish(x,1.2925,1.254,.042,.025,.064,0xfff3dc,ceramic)
      strut(x,1.382,1.298,x+.061*j-.058,1.356,1.508,.015,graphite,grip)
   }
   dish(-.732,base+.084,1.29,.06,.043,.161,0x17433c,cloth)
   rod(-.732,base+.165,1.29,.063,.022,graphite,grip)
   dish(-.399,base+.046,1.283,.058,.032,.081,0xf5dfb9,ceramic)
   const bronze=0xae7c45
   box(.656,base+.011,1.101,1.454,.022,.524,0x385953,polish)
   box(.656,1.712,1.101,1.462,.029,.531,bronze,copper)
   box(.656,1.423,1.101,1.431,.015,.492,0x9ca690,polish)
   for(let j of [-1,1])for(let z of [.864,1.337])
     box(.656+.705*j,1.434,z,.024,.54,.023,bronze,copper)
   for(let i of [0,1]){
     const y=i?1.4305:1.1765
     box(.656,y+.003,1.105,1.389,.006,.428,0x1e3534,stone)
     box(.656,i?1.693:1.411,1.292,1.379,.009,.021,soft,0,1.73)
     box(.656,i?1.689:1.4075,1.341,1.405,.025,.016,steel,polish)
     box(.656,y+.001,1.339,1.409,.009,.017,bronze,copper)
     for(let j=0;j<5;j++){
       setting=16+j+5*i
       const x=.66+(j-2)*.265,k=(j+3*i)%5
       rod(x,y+.013,1.114,.106,.009,0xf6ead2,ceramic)
       dish(x,y+.054,1.114,.069,.066,.079,[0x45241b,0xc36c25,0xc07b2d,0xe5b262,0x87913d][k],pulp)
       if(k!==2)orb(x,y+.105,1.114,.04,.022,.041,k===1?0xad2224:0xf0dfbb,frost)
       print(x,y+.049,1.27,.115,.056,4+k,.147,0,-.287)
       setting=0
     }
   }
 }
 function kiosk(far=false){
   const c=0x286d68,cream=0xf0dfbf,brown=0x5f3b31
   box(0,.132,0,4.59,.243,2.43,steel,anodized)
   box(0,1.464,-1.071,4.46,2.564,.186,c)
   for(let x of [-2.153,2.153]){
     box(x,1.43,0,.153,2.62,2.287,c)
     box(x*1.04,.631,0,.048,.879,2.231,wood,timber)
     box(x*1.043,1.845,-.141,.037,1.339,1.293,black,anodized)
     sign(x*1.058,1.845,-.142,1.233,1.279,14,.59,x>0?half:-half)
     box(x,2.544,.097,.252,.104,2.35,brass,anodized)
     strut(x,1.91,1.132,x,2.132,2.122,.031,c,anodized,true)
     strut(x,2.446,1.135,x,2.181,2.167,.038,brass,anodized)
     for(let j=0;j<4;j++)box(x*1.043,.338+j*.179,0,.029,.012,2.27,brass,anodized)
     panel(x,2.437,.574,.31,.742,cream,0,.53,0,.03)
   }
   box(0,.617,1.035,4.385,.897,.322,brown,timber)
   for(let i=-16;i<=16;i++){
     box(i*.129,.639,1.217,.103,.814,.044,i%2?wood:0xa86735,timber)
   }
   box(0,.227,1.232,4.39,.108,.089,c,anodized)
   box(0,.284,1.235,4.276,.014,.111,amber,0,1.18)
   box(0,1.073,1.231,4.594,.089,.654,brown,timber)
   box(0,1.134,1.235,4.62,.041,.652,0xd19c66,timber)
   box(0,1.178,1.476,4.568,.054,.042,brass,bright)
   wrap(-.677,.756,1.245,2.21,.249,.074,13,.69,brass)
   // Riveted enamel franchise number to the right of the menu. Both
   // digits are part of the indexed body, never an extra DOM billboard.
   box(.9,.811,1.258,.397,.276,.038,brass,copper)
   box(.9,.811,1.28,.372,.251,.009,0x213732,enamel,.16)
   for(const side of [-1,1]){
     for(const h of [-1,1])rod(.9+side*.163,.811+h*.099,1.285,.009,.004,brass,copper,0,0,half,0,8)
     setting=side<0?7:8
     part(face,.9+.063*side,.811,1.2852,.126,.161,1,white,imprint,.16,0,0,0,[.25,.25,.5,.5])
     setting=0
   }
   box(0,2.773,.011,4.772,.205,2.64,graphite,anodized)
   box(0,2.567,1.098,4.663,.244,.166,c,anodized)
   box(0,2.899,.011,4.893,.087,2.738,c)
   for(let i=-2;i<=2;i++)box(i*.884,2.956,0,.027,.024,2.719,steel,anodized)
   box(-1.239,3.111,-.37,1.113,.306,.654,chrome,anodized)
   for(let j=0;j<5;j++)box(-1.239,3.012+j*.049,-.041,.971,.017,.019,steel,anodized)
   rod(1.43,3.282,-.46,.158,.736,chrome,anodized)
   dish(1.43,3.676,-.46,.147,.257,.073,graphite,anodized)
   box(0,3.313,1.215,4.257,.786,.142,brown)
   wrap(0,3.313,1.301,4.048,.664,.1,1,.83,brass)
   for(let i=-8;i<=8;i++){
     const X=i*.281,hue=(i&1)?c:cream
     box(X,2.344,1.656,.281,.051,1.133,hue,clothRoll,0,0,.248)
     box(X,2.118,2.202,.278,.196,.048,hue,clothRoll)
   }
   box(0,2.182,2.167,4.788,.073,.066,brass,anodized)
   box(0,2.312,1.611,4.18,.039,.08,soft,0,1.34,0,.245)
   // Rear shelves, mugs, coffee grinder, tap, and a glazed pastry case.
   for(let j=0;j<3;j++){
    const y=.956+j*.417
    box(-.863,y,-.834,2.292,.047,.302,wood,timber)
    box(-.863,y-.021,-.694,2.139,.028,.045,amber,0,.95)
    for(let i=-4;i<5;i++){
     const x=-.87+i*.237
     const id=(j*9+i+5)%6,vary=.006*Math.sin(i+14*j)
     const hue=[0x9a4e2e,0xd8cba8,brass,0x38686e,0x7a4035,0x547871][id]
     if(far){
       rod(x,y+.134,-.795,.087,.22,hue,enamel,.021)
       print(x,y+.139,-.706,.121,.079,9+id,.122)
       continue
     }
     rod(x,y+.134,-.795,.087,.22,hue,enamel,.021,0,0,0,20)
     rod(x,y+.251,-.795,.089,.016,0x34302c,polish,0,0,0,0,18)
     rod(x,y+.238,-.795,.088,.007,brass,copper,0,0,0,0,18)
     labelOn(x,y+.139+vary,-.795,.088,.089,1.947,9+id,.122,i*.039-.083*j)
    }
   }
   wrap(1.217,1.683,-.902,1.052,1.557,.13,2,.69,wood)
   if(far)wakeFar()
   else{wakeMachine();wakeCase()}
   wrap(1.796,1.352,1.318,.421,.256,.061,20,.88)
   box(1.796,1.227,1.212,.084,.144,.08,chrome,anodized)
   for(let i=-2;i<=2;i++){
     const x=.81*i
     rod(x,2.448,.537,.013,.516,steel,grip,0,0,0,0,6)
     if(far){
       dish(x,2.187,.537,.064,.175,.124,brass,copper)
       orb(x,2.107,.537,.076,.084,.076,soft,0,2.43)
       continue
     }
     lathe(x,2.126,.537,[[.173,0],[.175,.007],[.143,.021],[.082,.101],[.074,.119],[.049,.125],[.035,.126],[.035,.164],[.001,.164]],brass,copper,0,26)
     rod(x,2.669,.537,.073,.047,brass,copper)
     part(unit("opal",()=>new T.SphereGeometry(1,22,14)),x,2.107,.537,.076,.084,.076,soft,0,2.43)
   }
   box(-.863,2.15,-.834,2.292,.081,.302,wood,timber)
   box(-.863,2.105,-.706,2.271,.013,.024,soft,0,1.32)
   contact(0,.144,6.86,4.41,.81);shine(0,1.691,6.24,4.682,0xffaa53,.68)
   board(1.932,0,2.253,2)
 }

 // Inset entrance pavilion against the solid lower band on the quiet
 // face of a tower. All projecting members stay above the approach mat.
 function atrium(type){
   const c=[0x224f4c,0x2b3d53,0x693439][type],rim=type===1?chrome:brass
   box(0,1.428,.113,4.833,2.856,.226,navy,anodized)
   box(0,.051,.37,4.994,.102,.734,steel,stone)
   box(0,.057,1.101,2.32,.045,1.159,steel,grip)
   box(0,.036,.992,2.561,.068,1.437,old,stone)
   const sill=unit('entrySill',()=>{
     const g=new T.BoxGeometry(1,1,1),p=g.attributes.position
     for(let j=0;j<p.count;j++)p.setY(j,p.getY(j)>0?(p.getZ(j)>0?.011:1):0)
     g.computeVertexNormals()
     return g
   })
   part(sill,0,0,1.806,2.565,.08,.22,old,stone)
   for(let j=-6;j<=6;j++)box(0,.081,1.134+.082*j,2.263,.008,.018,graphite,grip)
   // A view through a lobby is held behind the glazing, independent of
   // the skyline reflection. Parallax and Fresnel are evaluated per eye.
   panel(0,1.358,.235,3.612,2.451,white,88+[4,0,16][type])
   panel(0,1.363,.269,3.607,2.435,0x2d5461,glass)
   box(0,2.6,.312,3.771,.121,.231,graphite,anodized)
   box(0,2.702,.319,3.824,.08,.194,c)
   box(0,2.655,.465,.291,.121,.146,black,grip)
   box(0,2.667,.543,.08,.011,.012,tide,0,1.05)
   for(let a of [-1,1]){
     const x=2.112*a
     box(x,1.418,.324,.622,2.701,.295,c,anodized)
     box(x,.329,.466,.635,.476,.097,steel,stone)
     box(x,2.53,.474,.637,.118,.098,rim,bright)
     for(let j=-2;j<=2;j++)box(x+.081*j,1.943,.475,.033,.931,.033,rim,anodized)
     for(let u of [1,1.803])box(a*u,1.344,.303,.046,2.422,.122,chrome,anodized)
     box(a*.021,1.333,.342,.037,2.423,.123,steel,anodized)
     box(a*.921,.138,.376,1.789,.071,.124,chrome,anodized)
     for(let y of [.843,1.603])box(a*.135,y,.447,.043,.04,.135,chrome,bright)
     rod(a*.135,1.223,.509,.024,.82,rim,bright)
     box(a*.896,1.214,.371,1.712,.043,.01,ivory,0,.25)
     box(a*.896,1.149,.371,1.712,.014,.01,ivory,0,.25)
     rod(a*2.241,1.397,1.556,.076,2.793,steel,bright)
     for(let y of [.157,2.547])rod(a*2.241,y,1.556,.13,.311,c,anodized)
     contact(a*2.241,1.556,.65,.604,.7)
   }
   wrap(-2.106,1.227,.485,.392,.328,.078,[15,18,17][type],.49)
   wrap(2.107,1.229,.49,.171,.262,.079,11,.47)
   box(0,2.787,.91,5.186,.183,1.815,graphite,anodized)
   box(0,2.977,.911,5.377,.291,1.821,c,anodized)
   box(0,3.118,.912,5.437,.043,1.82,rim,bright)
   box(0,2.804,1.824,5.181,.028,.016,soft,0,1.15)
   for(let i=-2;i<=2;i++)rod(i*.813,2.695,1.167,.094,.021,soft,0,1.47)
   box(0,3.014,1.823,2.981,.487,.118,rim,anodized)
   sign(0,3.014,1.888,2.93,.439,0,.86,0,0,0,[0,(2-type)/3+.008,1,.317])
   if(type===0)translated(-1.606,.102,.935,()=>{
    box(0,-.051,.026,.707,.102,.371,graphite,anodized)
    box(0,.461,0,.695,.922,.348,wood,timber)
    for(let a of [-1,1]){
     box(a*.347,.474,.007,.031,.949,.37,old)
     for(let y of [.288,.597,.888]){
       if(a===1)box(0,y,.111,.693,.032,.293,wood,timber)
       let id=(y>.811?27:y<.389?26:22)
       box(a*.155,y-.127,.213,.266,.208,.048,ivory)
       sign(a*.155,y-.126,.241,.264,.206,a<0?id:id===27?26:id===26?22:27,.36)
     }
    }
   })
   contact(0,.449,6.26,2.547,.68)
   shine(0,1.191,6.4,4.7,0xffc48b,.43)
 }
 function shelter(poster){
   const color=poster===3?teal:0x9e4230
   const ends=[-2.852,2.852],z=-.752
   for(const x of [...ends,-.88,.88]){
    box(x,.071,z,.247,.133,.26,graphite,anodized)
    box(x,1.396,z,.132,2.686,.124,chrome,anodized)
    box(x,1.167,z+.079,.05,1.918,.018,steel,anodized)
    box(x,2.704,.063,.097,.13,2.177,navy,anodized,0,0,-.037)
    strut(x,2.066,z+.03,x,2.691,.317,.046,chrome,anodized,true)
    strut(x,.347,z-.05,x,1.956,z-.05,.011,cyan,0,true,.45)
    contact(x,z,.79,.83,.74)
   }
   box(0,2.789,.062,6.142,.094,2.191,chrome,anodized,0,0,-.037)
   box(0,2.861,.062,6.201,.063,2.237,color,0,0,0,-.037)
   box(0,2.801,1.171,6.233,.192,.097,navy,anodized)
   box(0,2.766,1.225,6.091,.031,.011,cyan,0,1.64)
   for(let k=-8;k<=8;k++)box(k*.359,2.919,.061,.029,.022,2.192,steel,anodized,0,0,-.037)
   for(const a of [-1,1]){
     box(a*1.961,2.701,.494,1.331,.044,.178,ivory,0,1.68)
     box(a*2.946,2.811,.078,.083,.179,2.141,steel,anodized,0,0,-.037)
   }
   for(let j=0;j<3;j++){
    const x=[-2.846,-.88,.88,2.846]
    let w=x[j+1]-x[j]-.132,mid=(x[j]+x[j+1])*.5
    panel(mid,1.299,z,w,2.28,0x37647b,glass)
    for(const y of [.184,.913,1.348,2.394])box(mid,y,z+.017,w,.04,.054,y===1.348?ivory:chrome,anodized)
   }
   box(-2.83,1.319,.01,.197,2.333,1.361,steel,anodized)
   box(-2.83,1.319,.01,.231,2.23,1.282,ivory,0,.49)
   const side=poster===3?4:3
   sign(-2.949,1.319,.01,1.213,2.155,poster,.98,-half)
   sign(-2.709,1.319,.01,1.213,2.155,side,.57,half)
   box(-2.832,1.32,.694,.24,2.31,.072,color)
   box(-2.832,1.283,.736,.046,1.919,.011,ivory,0,1.11)
   for(let y of [.917,1.348])box(1.824,y,-.672,.801,.047,.129,steel,anodized)
   wrap(1.824,1.431,-.571,1.029,1.593,.115,5,.79)
   wrap(0,2.356,.606,2.941,.489,.144,7,1.16)
   for(let x of [-1.28,1.28])box(x,2.641,.591,.044,.189,.052,graphite)
   seat(-.624,.469,-.139,3.355)
   box(2.812,1.335,.353,.12,2.672,.12,chrome,anodized)
   panel(2.812,1.293,-.161,1.014,2.204,0x567087,glass,0,half)
   for(let j=0;j<8;j++)box(2.812,1.277,-.616+j*.123,.036,.119,.057,ivory,0,.27)
   box(2.329,.613,-.226,.167,1.211,.154,chrome,anodized)
   box(2.33,1.239,-.217,.382,.526,.237,navy)
   sign(2.33,1.239,-.095,.293,.451,11,.83)
   contact(.04,-.294,7.94,2.878,.43);shine(0,.252,7.714,3.511,0x7dceec,.68)
   shine(-2.723,.03,3.67,3.97,poster===3?0x59c4f0:0xfe7864,.44)
 }
 function marker(id=6){
   rod(0,.093,0,.123,.185,steel)
   rod(0,1.706,0,.059,3.33,chrome)
   rod(0,.761,0,.068,1.108,teal)
   for(let y of [1.152,1.242,1.339])rod(0,y,0,.078,.037,ivory)
   box(0,2.869,0,.182,1.044,.88,navy)
   box(0,3.411,0,.211,.061,.91,tide,0,1.65)
   for(let a of [-1,1])sign(.095*a,2.869,.001,.812,.966,id,1.12,a*half)
   box(0,2.038,0,.128,.471,.623,steel,anodized)
   for(let a of [-1,1])sign(.069*a,2.031,.001,.582,.397,23,.45,a*half)
   contact(0,0,.66,.69,.86)
 }
 function standard(info=24){
   rod(0,.085,0,.153,.163,steel)
   rod(0,.74,0,.106,1.444,navy)
   rod(0,3.488,0,.065,4.105,steel)
   dish(0,1.443,0,.062,.108,.185,chrome,anodized)
   box(0,.69,-.035,.254,.576,.188,navy,anodized)
   sign(0,.69,-.134,.189,.126,12,.08,pi)
   rod(0,5.416,0,.083,.163,chrome)
   rod(0,5.549,0,.074,.111,amber,0,.86)
   strut(0,5.41,0,0,5.89,.691,.052,steel,anodized,true)
   strut(0,4.916,0,0,5.752,.52,.022,steel)
   strut(0,5.89,.691,0,5.951,1.311,.055,steel,anodized,true)
   box(0,5.928,1.431,.294,.149,.686,graphite,anodized)
   box(0,5.846,1.431,.235,.044,.575,soft,0,2.46)
   for(let a of [-1,1])box(.125*a,5.961,1.44,.045,.035,.582,chrome,bright)
   for(let i=0;i<3;i++)rod(0,1.06+i*.129,0,.112,.091,i===1?teal:ivory)
   if(info!==0){
    box(0,3.76,-.912,.151,.596,1.695,steel,anodized)
    box(0,3.445,-.912,.162,.037,1.68,cyan,0,.74)
    for(let a of [-1,1])sign(.079*a,3.76,-.912,1.634,.551,info,.59,a*half)
   }
   contact(0,0,.8,.8,.84)
   shine(0,1.422,7.412,6.941,0xffe2bb,.36)
 }
 function lightbox(id){
   box(0,.111,0,1.356,.217,.427,graphite,anodized)
   box(0,1.352,0,1.289,2.392,.248,graphite,anodized)
   box(0,1.355,0,1.205,2.281,.266,chrome,anodized)
   sign(0,1.359,.137,1.166,2.185,id,1.04)
   sign(0,1.359,-.137,1.166,2.185,id===19?4:19,.55,pi)
   for(let a of [-1,1])box(a*.654,1.263,0,.049,1.883,.092,cyan,0,.89)
   box(0,2.545,.005,1.36,.074,.385,navy,anodized)
   contact(0,0,1.891,.851,.82)
   shine(0,.041,3.6,3.8,id===19?0xff934c:0x67bada,.52)
 }
 function charger(){
   box(0,.082,0,.699,.164,.478,graphite,grip)
   box(0,.742,.002,.621,1.308,.382,ivory,anodized)
   box(0,1.169,.002,.66,.682,.387,navy,anodized)
   box(0,1.525,.002,.694,.088,.449,steel,anodized)
   box(0,1.456,.002,.682,.043,.417,tide,signal,1.34)
   wrap(-.051,1.161,.216,.305,.392,.081,21,.73)
   wrap(.216,1.256,.23,.128,.195,.073,11,.66)
   sign(-.033,.621,.197,.277,.151,12,.07)
   for(let a of [-1,1]){
    box(.332*a,.938,.073,.106,.261,.147,rubber,grip)
    box(.38*a,1,.087,.106,.218,.092,graphite,0,0,0,.46)
    let p=[.418*a,.96,.088]
    for(let j=1;j<=10;j++){
      const u=j/10,ang=pi*u
      const q=[a*(.429+.12*Math.sin(ang)),.935-.659*Math.sin(ang),.09-.195*u]
      strut(...p,...q,.021,rubber,grip);p=q
    }
    box(.348*a,.98,-.102,.164,.167,.118,rubber,grip)
    rod(.445*a,.896,.094,.032,.083,rubber,grip)
   }
   contact(0,0,1.403,.866,.82)
 }
 function bollard(){
   rod(0,.065,0,.138,.128,graphite)
   rod(0,.434,0,.093,.742,steel)
   rod(0,.724,0,.098,.091,amber,0,.73)
   rod(0,.804,0,.101,.04,chrome,bright)
   contact(0,0,.576,.576,.72)
 }

 // Two independent wheelsets, a deep step-through frame, cranks and rails.
 function bike(c){
   const a=-.572,b=.545,y=.326
   for(let x of [a,b]){
    loop(x,y,0,.306,.022,rubber,grip,0,0,24)
    loop(x,y,.002,.276,.011,chrome,bright,0,0,20)
    rod(x,y,0,.037,.136,steel,anodized,0,0,half,0,8)
    for(let j=0;j<9;j++){
      const w=tau*j/9
      strut(x,y,j%2?-.033:.033,x+.277*Math.sin(w),y+.277*Math.cos(w),0,.0057,old,anodized,true)
    }
    for(let j of [1,5]){
      const w=tau*j/9
      strut(x+.178*Math.sin(w),y+.178*Math.cos(w),.002,x+.238*Math.sin(w),y+.238*Math.cos(w),.002,.011,amber,anodized,true)
    }
   }
   for(let z of [-.051,.051]){
    strut(a,y,z,-.105,.266,z,.016,c)
    strut(a,y,z,-.224,.709,z,.014,c)
    strut(b,y,z,.43,.709,z,.021,c)
   }
   strut(-.103,.269,0,-.228,.844,0,.036,c)
   strut(-.128,.287,0,.399,.61,0,.054,c)
   strut(-.164,.536,0,.425,.755,0,.032,c)
   strut(.438,.678,0,.36,.99,0,.034,chrome,bright)
   strut(-.218,.744,0,-.241,.886,0,.029,chrome,bright)
   orb(-.253,.886,.008,.149,.039,.09,black,grip)
   strut(.352,.991,-.254,.352,.991,.254,.019,chrome)
   for(let a of [-1,1]){
    strut(.35,.99,.208*a,.253,1.012,.31*a,.026,rubber,grip)
    strut(.32,.962,.152*a,.265,.957,.236*a,.013,chrome)
    strut(.426,.668,.049*a,.696,.712,.091*a,.011,steel)
   }
   box(.625,.748,0,.278,.031,.234,graphite,grip)
   for(let j=0;j<4;j++){
    const y=.757+j*.047
    for(let side of [-1,1]){
     box(.625,y,.122*side,.283,.013,.012,steel,anodized)
     box(.625+side*.135,y,0,.014,.011,.238,steel,anodized)
    }
   }
   for(let side of [-1,1])for(let z of [-.114,.114])box(.625+side*.135,.824,z,.012,.169,.012,steel,anodized)
   for(let d of [-1,1]){
    strut(a,y,.058*d,-.705,.666,.075*d,.009,steel)
    strut(-.567,.672,.067*d,-.211,.696,.037*d,.009,steel)
   }
   box(-.577,.676,0,.357,.035,.163,graphite)
   box(-.757,.665,0,.03,.063,.091,red,0,.44)
   rod(-.11,.278,0,.086,.157,graphite,anodized,0,0,half)
   for(let d of [-1,1]){
    strut(-.109,.278,.096*d,-.104,.278+.144*d,.096*d,.016,chrome)
    box(-.104,.278+.144*d,.142*d,.087,.034,.104,rubber,grip)
   }
   box(-.363,.324,.072,.451,.08,.035,steel)
   strut(-.224,.282,.065,-.263,.008,.179,.014,steel)
   contact(0,0,2.118,.443,.68)
 }
 function rental(){
   box(.02,.056,-.734,4.463,.11,.297,graphite,grip)
   for(let j=-2;j<=2;j++){
     const x=j*.889
     box(x,.399,-.749,.216,.71,.203,j%2?teal:steel,anodized)
     box(x,.781,-.75,.274,.091,.231,navy,anodized)
     sign(x,.611,-.643,.143,.077,12,.12)
     box(x,.724,-.623,.134,.038,.058,j===1?amber:cyan,0,.93)
     for(let dir of [-1,1])box(x+dir*.076,.318,-.522,.033,.365,.315,graphite,grip)
     if(j!==1&&j!==-2){
       translated(x,0,.276,()=>{
        // The docking rail holds the front wheel. Rotate the assembled
        // unit after its geometry is built to keep tread and pedals aligned.
        const from=batches.map(b=>b.p.length)
        bike([0xe4af37,teal,teal,red,0x477eb5][j+2])
        for(let b=0;b<2;b++){
          const m=batches[b]
          for(let i=from[b];i<m.p.length;i+=3){
            const dx=m.p[i]-x,dz=m.p[i+2]-.276,s=m.n[i]
            m.p[i]=x+dz;m.p[i+2]=.276-dx;m.n[i]=m.n[i+2];m.n[i+2]=-s
          }
        }
       })
     }
   }
   rod(-1.776,1.354,-.919,.044,2.691,graphite)
   wrap(-1.776,2.422,-.888,1.462,.408,.096,16,.72)
   contact(.025,-.751,5.84,.832,.66);contact(-1.775,-.919,.81,.81,.76)
 }
 function drain(){
   box(0,.084,.034,.675,.013,.355,graphite,anodized)
   sign(0,.092,.034,.658,.321,29,.015,0,-half)
 }
 function service(){
   rod(0,.084,0,.365,.013,steel,grip,0,0,0,0,26)
   part(unit('lid',()=>new T.CircleGeometry(1,28)),0,.092,0,.36,.36,1,chrome,60,.018,0,-half)
   loop(0,.094,0,.346,.006,old,anodized,0,half,24)
 }
 function curb(){
   // One tile is 2.99 m long, with a narrow reveal between adjacent tiles.
   box(0,.0717,-.001,2.994,.1434,.271,old,stone)
   box(0,.068,-.26,2.987,.032,.285,0xc2c0b8,stone,0,0,-.477)
   box(0,.107,.111,2.98,.026,.056,ivory)
   for(let j of [-1,1]){
     box(.496*j,.133,.001,.011,.023,.254,graphite,grip)
   }
 }
 function tactile(){
   box(0,.008,-.131,2.992,.016,.337,0xc49a57,stone)
   for(let j of [-1,0,1])box(0,.019,-.131+j*.086,2.986,.014,.039,0xe7b54b,stone)
   for(let a of [-1,0,1])box(.739*a,.014,-.131,.015,.019,.336,old,stone)
 }
 // The fern beds borrow the same plants as the park. Leaves are pairs
 // of oblique cutouts with a common root so the tips can move in the wind.
 function bed(spring=false){
   const frame=spring?0x904430:0x455861
   for(let d of [-1,1]){
     box(d*.504,.061,0,.185,.119,.511,graphite,stone)
     box(0,.347,d*.281,1.544,.484,.062,frame,anodized)
     for(let i=-6;i<=6;i++)box(i*.113,.344,d*.314,.092,.383,.023,[0x975630,0x986142,0xc88c54][(i+8)%3],timber)
     box(d*.734,.337,0,.076,.47,.506,frame,anodized)
     box(0,.583,d*.274,1.56,.056,.082,old,anodized)
     box(d*.735,.583,0,.081,.056,.492,old,anodized)
   }
   box(0,.326,0,1.398,.442,.482,0x44332a,grass)
   for(let j=-2;j<=2;j++)for(let i=0;i<6;i++){
     const yaw=i*2.399+j*4.735+(spring?3:0),p=.28+(i%3)*.326
     const w=.45+.039*(i%3),h=.366+.206*Math.cos(j*1.311)*Math.cos(j*1.311)+.021*i
     const id=i===0&&spring?2:[14,8,9,11,10,7][i]
     const dx=Math.sin(yaw)*h*Math.sin(p)*.45,dz=Math.cos(yaw)*h*Math.sin(p)*.45
     const X=j*.246+.047*Math.sin(j*2.51),Y=.516+h*.411*Math.cos(p),Z=.12*Math.sin(j*.8+i*.34)
     for(let side of [1,-1]){
       const a=side===1?yaw:yaw+pi
       part(face,X-dx,Y,Z-dz,w,h,1,i%2?0xe6ffeb:0xfff9d6,64+id,0,a,-side*p,0,side>0?null:[1,0,-1,1])
     }
   }
   contact(0,0,2.289,1.04,.68)
 }

 build('汽水',soda);build('回收',bins);build('报刊',paperseller);build('咖啡',kiosk)
 build('远柜',()=>kiosk(true))
 const nearKiosk=kits.get('咖啡').layers[0],farKiosk=kits.get('远柜').layers[0]
 nearKiosk.tier=1;farKiosk.tier=-1
 kits.get('咖啡').layers.push(farKiosk)
 kits.delete('远柜')
 build('蓝亭',()=>shelter(3));build('橘亭',()=>shelter(4));build('站标',marker);build('海标',()=>marker(31))
 if(bank.canopies){build('蕨圃',bed);build('花圃',()=>bed(true))}
 const entries=['书房','公寓','旅馆']
 if(bank.rooms)entries.forEach((name,i)=>build(name,()=>atrium(i)))
 build('街灯',()=>standard(0));build('光街',()=>standard(24));build('滨海',()=>standard(25))
 build('鲸歌',()=>lightbox(3));build('夏日',()=>lightbox(19))
 build('充电',charger);build('护柱',bollard);build('单车',rental)
 build('长椅',()=>seat(0,.46,0,2.145))
 build('雨箅',drain);build('检修',service);build('路缘',curb);build('盲道',tactile) // access tiles
 const C=Math.cos,F=Math.sin
 const datum=6.14,sector=5.487
 const anchors=[]
 // Index the closest physical frontage once. The only per-instance payload
 // is a 16-bit key. Reflections and glow need no additional draws.
 const border=network.frontages.map(({a,r,d,w,id,face})=>{
    const u=C(a),v=-F(a),q=r+face*(w*.5+1.531)
    return {id:id+1,u,v,x:q*u-870,z:q*v,b:d*.5+1.095}
 })
 function blAnchor(p,label){
    let near=12.1*12.1,site=0
    for(const s of border){
      const x=p.x-s.x,z=p.z-s.z
      if(Math.abs(x)+Math.abs(z)>50)continue
      const d=x*s.u+z*s.v,side=Math.max(0,Math.abs(x*s.v-z*s.u)-s.b)
      const r2=d*d+side*side
      if(r2<near){site=s.id;near=r2}
    }
    const family=label==='咖啡'?1:label==='蓝亭'||label==='橘亭'?2:entries.includes(label)?3:0
    const shop=family===1?kits.get(label).points.length:0
    return site+(shop>0?3+shop:family)*1024
 }
 function lay(label,a,r,offset,turn=0,priority=false){
   const kit=kits.get(label),sign=offset<0?-1:1
   const p=new V((r+offset)*C(a)-870,datum,-(r+offset)*F(a))
   const yaw=a-sign*half+turn,rot=new T.Matrix4().makeRotationY(yaw).setPosition(p)
   if(label==='路缘'||label==='盲道')rot.scale(new V((r+offset)/r,1,1))
   const pt={label,a,r,offset,p,yaw,rot,light:blAnchor(p,label),priority:priority&&['蓝亭','橘亭','咖啡','单车'].includes(label)}
   anchors.push(pt)
   kit.points.push(pt)
 }
 function place(a,r=576){
   return (label,s,d,theta=0,stat=false)=>lay(label,a+s/r,r,d,theta,stat)
 }
 const light=place(sector),bay=place(0),quay=place(0,634)
 const addGroup=(set,fn)=>{for(let data of set)fn(...data)}
 // The two sheltered approaches have different vendor rhythms. Set the
 // storefronts back to leave a through route clear on the inside of the kerb.
 addGroup([
  ['光街',18.72,-5.736],['橘亭',12.75,-7.21,0,true],['站标',8.909,-5.873],
  ['回收',17.039,-7.004],['鲸歌',20.85,-8.996,-.53],['咖啡',2.548,-9.135,0,true],
  ['长椅',-3.866,-6.645],['报刊',-8.13,-7.608,.126,true],['汽水',-9.594,-7.663,.126,true],
  ['街灯',-12.02,-5.719],['充电',-17.23,-6.021],['充电',-20.449,-6.021],['单车',-27.64,-7.143],
  ['街灯',-38.506,-5.781],['夏日',-43.642,-7.859,.51],['回收',-49.51,-7.028],
  ['蓝亭',-62.725,-7.275],['站标',-66.357,-5.88],['街灯',-72.938,-5.86],
  ['长椅',-78.751,-6.123],['充电',-84.679,-6.326],['充电',-86.942,-6.326],
  ['街灯',-97.28,-5.84],['报刊',-107.501,-7.816],
  ['街灯',-124.52,-5.87],['街灯',46.498,-5.844],['光街',72.889,-5.847],
  ['单车',64.688,-7.652],['长椅',39.434,-7.2],['街灯',103.42,-5.823],['街灯',126.77,-5.774],
  ['汽水',92.463,-8.755],['回收',90.952,-8.499],
  ['街灯',29.212,5.892],['光街',-1.753,5.705],['蓝亭',-20.625,7.271,0,true],
  ['站标',-16.505,5.885],['单车',15.544,7.767,0,true],['夏日',10.443,7.811,.724,true],
  ['汽水',5.48,9.569,0,true],['报刊',3.889,9.612,0,true],['回收',7.004,9.083],
  ['街灯',-32.446,5.865],['长椅',-8.505,6.65],['长椅',-11.088,6.71],['充电',-44.868,6.488],
  ['充电',-48.019,6.487],['街灯',-62.377,5.803],['咖啡',-71.219,9.03],
  ['鲸歌',-82.438,7.208,-.89],['街灯',-90.228,5.81],['街灯',-118.54,5.76],
  ['长椅',-106.707,6.687],['街灯',56.511,5.878],['报刊',47.289,7.971],
  ['街灯',81.029,5.8],['单车',70.619,7.913],['充电',94.862,6.062],
  ['街灯',108.657,5.835],['夏日',103.892,7.814,.714],['街灯',129,5.779]
 ],light)
 for(const [u,d] of [[-6.3,-5.58],[.9,-5.59],[3.1,-5.58],[5.3,-5.59],[8.4,5.61],[10.85,5.61],[13.3,5.61],[15.75,5.61],[18.2,5.61],[-39.51,5.68],[-37.42,5.68]])light('护柱',u,d)
 addGroup([
  ['滨海',37.827,-5.877],['蓝亭',53.854,-7.264,0,true],['海标',50.014,-5.876],['回收',49.227,-7.27],
  ['汽水',41.81,-8.772,.084],['鲸歌',61.772,-7.005,.74],['街灯',67.437,-5.852],
  ['长椅',84.852,-6.565],['充电',91.61,-6.044],['充电',94.665,-6.04],
  ['街灯',23.884,5.845],['滨海',52.23,5.815],['街灯',82.313,5.831],
  ['单车',57.137,7.958,0,true],['回收',53.278,7.145],['夏日',48.55,7.317,-.836],
  ['咖啡',73.251,9.211,0,true],['报刊',81.981,9.527],['汽水',83.516,9.484],
  ['街灯',112.652,5.792],['长椅',99.884,6.673],['长椅',103.338,6.641],
  ['街灯',135.773,5.812],['鲸歌',125.736,7.114,-.879],['充电',116.728,6.123],
  ['街灯',-28.74,-5.88],['街灯',-47.61,5.88],['长椅',-38.615,-6.76],['单车',-46.914,-7.91],
  ['汽水',-40.058,9.782],['报刊',-38.525,9.771],['街灯',-58.843,-5.785]
 ],bay)
 if(bank.canopies){
   addGroup([
    ['蕨圃',-5.245,6.966],['花圃',-13.432,6.865],['蕨圃',-40.593,-6.938],
    ['蕨圃',6.867,-7.368],['花圃',18.405,-7.091],['蕨圃',20.342,6.732],
    ['蕨圃',-1.447,-7.708],['花圃',-32.224,-6.948],['蕨圃',50.674,6.772],
    ['花圃',37.034,-7.109],['蕨圃',-66.725,7.137],['蕨圃',-75.032,7.153]
   ],light)
   addGroup([
    ['蕨圃',47.138,-7.188],['花圃',58.743,-7.552],['蕨圃',61.972,7.679],
    ['花圃',68.971,7.554],['蕨圃',77.529,7.822],['蕨圃',-42.221,-7.218]
   ],bay)
 }
 function road(a,r,l,u,side,walk=false){
   let n=Math.floor((u-l)/3),q=place(a,r)
   for(let j=0;j<n;j++){
     const m=l+1.5+j*3
     q('路缘',m,side*4.896)
     if(walk)q('盲道',m,side*11.436)
     if(j%6===1)q('雨箅',m-.137,side*4.45)
     if(j%16===5)q('检修',m+.98,side*2.99)
   }
 }
 for(let side of [-1,1]){
   road(sector,576,-126.84,130.8,side,side>0)
   road(0,576,14.32,side===1?148:109,side)
   road(0,576,-65,-14,side)
 }
 road(0,634,16,227,-1);road(0,634,-230,-15,-1)
 // Keep the waterfront outside the live taper. Only the landward edge of
 // the frontage road receives fittings. The median here can be very narrow.
 for(let i=0;i<8;i++){
   const n=21.686+i*32.627
   for(let sign of [-1,1]){
     quay(i===2?'滨海':'街灯',n*sign,-5.813)
     for(let j=1;j<=3;j++)quay('护柱',(n+8.1+j*3.1)*sign,-5.485)
   }
 }
 function local(s){return Math.atan2(F(s),C(s))}
 // Use the registered podium envelopes instead of repeating a symmetric
 // grid. A vehicle ramp, civic path or plaza without a tower gets no stall.
 for(const block of network.frontages){
   const {a,r,w,d,id}=block
   const inner=r===602||r===550
   if(!inner&&r!==1020.5&&r!==1072.5)continue
   const dist=inner?576:1046.5,side=Math.sign(r-dist),angle=inner?pi/3:pi/12
   const within=a-angle*Math.round(a/angle)
   // The back face has a clean plinth 1.70m beyond the structural line.
   const door=({6:1,170:0,169:2,172:1})[id]
   if(bank.rooms&&side===block.face&&block.podium>4.01&&w<24.95&&d>22.6&&
      (door!==undefined||(id*17+3)%7===2&&w<23.4&&Math.abs(within)*dist>43)){
      lay(entries[door??id%3],a,dist,side*(26-w*.5-1.702))
   }
   if(inner&&Math.abs(local(a-sector))*dist<149||inner&&local(a)>-.135&&local(a)<.291)continue
   if(Math.abs(within)*dist<27||Math.abs(within)*dist>angle*dist*.5-49)continue
   const q=place(a,dist),r1=(id*37+19)%23,r2=(id*19+21)%13
   const z=(d*.19-1.77)*(id%2?1:-1)
   q('街灯',z,side*(5.674+.069*(id%3)))
   if(r1===3||r1===9||r1===20){
     q('单车',-z,side*7.207)
   }else if(r1===6||r1===8){
     q('咖啡',z>0?-2.7:2.7,side*8.785)
   }else if(r1===0||r1===4||r1===18||r1===11){
     q('汽水',-z,side*8.284)
     if(id%2===1)q('回收',-z-1.459,side*8.263)
   }else if(r1===1||r1===5||r1===16){
     q('充电',-1.16,side*6.186);q('充电',1.16,side*6.186)
   }else if(r1===7||r1===14||r1===13){
     q('报刊',-z,side*7.335);q('长椅',.847,side*6.576)
   }else if(r2%3!==2){
     q(r2%2===1?'长椅':id%2?'夏日':'鲸歌',-z,side*6.956,.093*(r2-5))
   }
   road(a,dist,-d*.439,d*.435,side)
 }
 const stats={calls:0,visible:0,triangles:0}
 const meta={layouts:anchors.length,templates:kits.size,triangles,pieces:made}
 const draws=[]
 for(let kit of kits.values()){
   for(let q of kit.layers){
     if(q.index===1)continue
     const entries=kit.points.filter(p=>!p.priority)
     if(entries.length){
       let capacity=Math.min(entries.length,['路缘','盲道'].includes(kit.name)?512:196)
       const m=new T.InstancedMesh(q.g,mats[q.index],capacity)
       q.g.setAttribute('blOwner',new T.InstancedBufferAttribute(new Uint16Array(capacity),1).setUsage(T.DynamicDrawUsage))
       m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.visible=false;m.frustumCulled=false
       m.name='湾岸 · '+kit.name;m.layers.set(1);root.add(m)
       draws.push({m,entries,kit,capacity,tier:q.tier})
     }
     for(let p of kit.points.filter(p=>p.priority)){
       const geo=new T.BufferGeometry()
       for(const [k,attr] of Object.entries(q.g.attributes))if(k!=='blOwner')geo.setAttribute(k,attr)
       geo.setIndex(q.g.index)
       const owners=new Uint16Array(geo.attributes.position.count)
       geo.setAttribute('blOwner',new T.BufferAttribute(owners.fill(p.light),1))
       const m=new T.Mesh(geo,mats[q.index]);m.name='湾岸 · '+kit.name
       m.matrixAutoUpdate=false;m.matrix.copy(p.rot);m.layers.set(1);m.visible=false
       m.userData.sunCast=true
       root.add(m);fixed.push({m,p,tier:q.tier})
     }
   }
 }
 // All shadow decals, glass panes and coloured reflections share one
 // small static vertex pool. Change only visible indices as the eye travels.
 function glazing(){
   let v=0,n=0
   const rows=[],order=[]
   for(let b of kits.values())for(let {g,index} of b.layers)if(index===1){
     for(let p of b.points){
       rows.push({p,g,base:v,start:n,len:g.index.count})
       v+=g.attributes.position.count
       n+=g.index.count
     }
   }
   const g=new T.BufferGeometry()
   const owners=new Uint16Array(v),pos=new Float32Array(v*3),nm=new Int8Array(v*3),col=new Uint8Array(v*3),tags=new Float32Array(v*4)
   const Type=v<65535?Uint16Array:Uint32Array,indices=new Type(n),active=new Type(n)
   for(let item of rows){
     const {base,start,len,g,p}=item,{position,normal,bayMark,color}=g.attributes
     const matrix=p.rot
     norm.getNormalMatrix(matrix)
     for(let j=0;j<position.count;j++){
       const i=(base+j)*3
       temp.fromBufferAttribute(position,j).applyMatrix4(matrix).toArray(pos,i)
       temp.fromBufferAttribute(normal,j).applyNormalMatrix(norm).multiplyScalar(127).round().toArray(nm,i)
     }
     owners.fill(p.light%1024,base,base+position.count)
     tags.set(bayMark.array,base*4);col.set(color.array,base*3)
     for(let j=0;j<len;j++)indices[start+j]=g.index.array[j]+base
   }
   g.setAttribute('position',new T.BufferAttribute(pos,3))
   g.setAttribute('normal',new T.BufferAttribute(nm,3,true))
   g.setAttribute('color',new T.BufferAttribute(col,3,true))
   g.setAttribute('bayMark',new T.BufferAttribute(tags,4))
   g.setAttribute('blOwner',new T.BufferAttribute(owners,1))
   g.setIndex(new T.BufferAttribute(active,1).setUsage(T.DynamicDrawUsage))
   g.setDrawRange(0,0);g.computeBoundingSphere()
   const m=new T.Mesh(g,mats[1])
   m.name='湾岸 · 近景玻璃与阴影';m.layers.set(1);m.frustumCulled=false;m.visible=false
   root.add(m)
   const backFirst=(a,b)=>b.p.dSq-a.p.dSq
   return ()=>{
     let cur=0
     order.length=0
     for(let row of rows)if(row.p.inView)order.push(row)
     order.sort(backFirst)
     for(let row of order)for(let i=row.start,j=i+row.len;i<j;i++)active[cur++]=indices[i]
     m.visible=cur>0
     if(m.visible){
       g.setDrawRange(0,cur)
       g.index.clearUpdateRanges();g.index.addUpdateRange(0,cur);g.index.needsUpdate=true
       stats.calls++;stats.triangles+=cur/3
     }
   }
 }
 const films=glazing()
 const clip=new T.Frustum(),view=new T.Matrix4(),test=new T.Sphere(new V(),6.7)
 function update(t,cam){
   clock.value=t;night.value=world?.night||0;if(world)sun.value.copy(world.light)
   const p=cam.position,rad=Math.hypot(p.x+870,p.z)
   stats.calls=stats.triangles=stats.visible=0
   root.visible=p.y<148&&p.y>-.4&&((rad>385&&rad<817)||(rad>875&&rad<1213))
   if(!root.visible){for(const {m} of fixed)m.visible=false;return}
   // Same angular size at the transition, even when a telephoto camera
   // is used. Hysteresis avoids popping while hovering over the border.
   const tele=Math.min(3.8,Math.max(.97,.52057*cam.projectionMatrix.elements[5]))
   cam.updateMatrixWorld();clip.setFromProjectionMatrix(view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   for(let b of kits.values()){
     const reach=b.name==='单车'||b.name==='咖啡'?108:b.name==='街灯'||b.name==='路缘'?158:123
     const rr=reach*reach
     for(let e of b.points){
       e.dSq=e.p.distanceToSquared(p)
       if(b.name==='咖啡')e.tier=e.dSq<tele*tele*(e.tier===1?900:729)?1:-1
       const inZone=e.dSq<rr
       e.inView=inZone&&clip.intersectsSphere((test.center.copy(e.p),test))
       if(e.inView)stats.visible++
     }
   }
   films()
   for(let i=0;i<draws.length;i++){
     const {m,entries,capacity,tier}=draws[i]
     let n=0
     const owners=m.geometry.attributes.blOwner
     for(let e of entries)if(e.inView&&(!tier||tier===e.tier)&&n<capacity){
       owners.array[n]=e.light
       m.setMatrixAt(n++,e.rot)
     }
     if(n>0)owners.needsUpdate=true
     m.count=n;m.visible=n>0
     if(m.visible){
       m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,n*16);m.instanceMatrix.needsUpdate=true
       stats.calls++;stats.triangles+=m.geometry.index.count*n/3
     }
   }
   for(let {m,p,tier} of fixed){
     m.visible=p.inView&&(!tier||tier===p.tier)
     if(m.visible){stats.calls++;stats.triangles+=m.geometry.index.count/3}
   }
 }
 update.meta=meta;update.stats=stats
 update.counters=anchors.filter(p=>p.label==='咖啡').map(p=>p.rot)
 update.inspect=()=>anchors.map(p=>[p.label,p.a,p.r,p.offset,p.yaw,p.rot.elements,kits.get(p.label).layers[0].g.boundingBox.min.toArray(),kits.get(p.label).layers[0].g.boundingBox.max.toArray()])
 return update
}
