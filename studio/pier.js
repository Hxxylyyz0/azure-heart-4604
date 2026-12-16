// Four ferry interchanges. The high platform is bent around the railway,
// while the outer berth remains perfectly straight for docking.
function makePiers(T,scene){
  const stops=[316,1630,3000,4390],names=['青叶','北汐','西岬','星砂'],
    roma=['AOBA','KITASHIO','NISHIMISAKI','HOSHISUNA'],accents=['#159e90','#246aca','#c16539','#6455b5'];
  const half=Math.PI/2,tau=Math.PI*2,sides=[-1,1],v=new T.Vector3(),n=new T.Vector3(),q=new T.Quaternion(),up=new T.Vector3(0,1,0);
  const white=0xf0fafa,cream=0xffedcf,navy=0x123d61,blue=0x1e68ba,glassBlue=0x4cbce6,
    cyan=0x9cfbff,aqua=0x1babb2,slate=0x406780,pale=0xb6ced5,steel=0x79939f,
    gray=0x839194,yellow=0xfbba41,orange=0xdb5029,wood=0xc58245;
  const paint=new T.MeshLambertMaterial({vertexColors:true}),glow=new T.MeshBasicMaterial({vertexColors:true}),
    glass=new T.MeshPhongMaterial({color:0x90e8ff,shininess:45,transparent:true,opacity:.51,side:T.DoubleSide,depthWrite:false});
 paint.userData.coast='pier';glass.userData.shedsRain=true
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;
  const ctx=canvas.getContext('2d');
  const fill=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  function word(s,x,y,h,c){
    ctx.font='bold '+h+'px "Yu Gothic UI","Microsoft YaHei",sans-serif';ctx.fillStyle=c;
    ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(s,x,y)
  }
  function disc(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()}
  const ink='#153759',paper='#fffef3';
  for(let i=0;i<4;i++){
    const y=i*256;
    fill(0,y,1024,256,paper);
    fill(0,y+159,1024,42,accents[i]);
    disc(91,y+82,68,accents[i]);disc(91,y+82,57,paper);
    word('0'+(i+1),91,y+85,64,ink);
    word(names[i].split('').join('  '),512,y+61,96,ink);
    word(roma[i],512,y+132,34,ink);
    word('换乘',908,y+65,53,accents[i]);word('FERRY',909,y+118,30,ink);
    word('海  上  铁  路',512,y+180,29,paper);
    word('←  '+names[(i+3)%4],119,y+229,40,ink);word(names[(i+1)%4]+'  →',897,y+229,40,ink)
  }
  const atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  const signs=new T.MeshBasicMaterial({map:atlas});
  const cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,10),blob=new T.IcosahedronGeometry(1,0),
    tire=new T.TorusGeometry(.291,.065,7,24),bins=new Map(),mat=new T.Matrix4(),scale=new T.Vector3();
  let bend=true;
  function bin(m){
    if(!bins.has(m))bins.set(m,{xyz:[],norm:[],col:[],indices:[],uv:[]});
    return bins.get(m)
  }
  function point(b,c,u=0,w=0){
    if(bend){
      const a=v.z/R,co=Math.cos(a),si=Math.sin(a);
      v.set((R+v.x)*co-R,v.y,(R+v.x)*si);
      n.set(n.x*co-n.z*si,n.y,n.x*si+n.z*co)
    }
    b.xyz.push(v.x,v.y,v.z);b.norm.push(n.x,n.y,n.z);b.col.push(c.r,c.g,c.b);b.uv.push(u,w)
  }
  function stamp(g,color,m=paint){
    const b=bin(m),k=b.xyz.length/3,c=new T.Color(color),p=g.attributes.position,f=g.attributes.normal,
      norm=new T.Matrix3().getNormalMatrix(mat);
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(mat);n.fromBufferAttribute(f,i).applyMatrix3(norm).normalize();point(b,c)
    }
    if(g.index)for(let i=0;i<g.index.count;i++)b.indices.push(k+g.index.getX(i));
    else for(let i=0;i<p.count;i++)b.indices.push(k+i)
  }
  function box(x,y,z,w,h,d,color,m=paint,tilt=0){
    mat.makeRotationZ(tilt).scale(scale.set(w,h,d)).setPosition(x,y,z);stamp(cube,color,m)
  }
  function rod(a,b,r,color,m=paint){
    const p=new T.Vector3(...a),e=new T.Vector3(...b),dir=e.clone().sub(p);
    scale.set(r,dir.length(),r);q.setFromUnitVectors(up,dir.normalize());
    mat.compose(p.lerp(e,.5),q,scale);stamp(pole,color,m)
  }
  function circle(x,y,z,r,col){mat.makeRotationY(half).scale(scale.setScalar(r)).setPosition(x,y,z);stamp(tire,col)}
  function patch(x,y,z,w,h,a,b,p,d,facing=1){
    const batch=bin(signs),k=batch.xyz.length/3,c=new T.Color(white);
    for(const [j,l] of [[0,0],[1,0],[1,1],[0,1]]){
      v.set(x,y+h*(l-.5),z+facing*w*(.5-j));n.set(facing,0,0);point(batch,c,(a+1+j*(p-2))/1024,1-(b+1+(1-l)*(d-2))/1024)
    }
    batch.indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  function flush(){
    const group=new T.Group();
    for(const [m,b] of bins){
      const g=new T.BufferGeometry();
      for(const [key,data,size] of [['position',b.xyz,3],['normal',b.norm,3],['color',b.col,3],['uv',b.uv,2]])
        g.setAttribute(key,new T.Float32BufferAttribute(data,size));
      g.setIndex(b.indices);g.computeBoundingSphere();
      const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=m===paint;group.add(o)
    }
    bins.clear();return group
  }
  // Paired piles and through girders carry the curved deck.
  for(let z=-30;z<=30;z+=10){
    for(const x of [-10.46,-3.24]){
      rod([x,-1.01,z],[x,2.79,z],.61,gray);
      rod([x,.17,z],[x,.55,z],.72,slate);
      rod([x,2.34,z],[x,2.74,z],.81,pale);
      rod([x,2.38,z],[x+(x<-7?-1:1)*1.22,3.31,z],.2,steel)
    }
    box(-6.91,2.956,z,10,.68,1.1,pale);
    box(-6.91,3.21,z,10.18,.167,1.18,navy)
  }
  for(let z=-32.5;z<=32.5;z+=5){
    box(-6.92,3.735,z,10.18,.642,5.003,steel);
    box(-6.92,4.064,z,10.206,.112,4.988,0xd1d9d7);
    for(const x of [-11.978,-1.857]){
      box(x,3.89,z,.153,.324,4.997,white);
      box(x,3.832,z,.164,.065,5,blue);
      box(x,3.577,z,.14,.176,4.997,navy);
      box(x,3.617,z,.158,.027,4.53,cyan,glow)
    }
    box(-2.758,4.126,z,.354,.017,4.98,yellow);
    box(-2.012,4.126,z,.148,.016,4.94,white);
    box(-5.16,4.125,z,.041,.012,4.94,steel);
    box(-6.4,4.128,z,.12,.026,1.51,white);
    box(-9.8,4.124,z,.084,.01,4.95,pale)
  }
  // Two wings leave the central ferry passage and the rail-facing side open.
  const roof=t=>[-11.94+6.23*t,7.595+.86*Math.sin(Math.PI*t)];
  for(const side of sides){
    for(let j=0;j<=4;j++){
      const z=(4.18+j*5)*side;
      box(-11.03,6.014,z,.218,3.789,.252,white);
      box(-11.03,4.423,z,.34,.587,.35,navy);
      box(-11.03,4.721,z,.366,.1,.383,blue);
      rod([-11.03,6.45,z],[-8.744,8.36,z],.069,white);
      rod([-11.03,6.66,z],[-11.847,7.531,z],.073,white);
      for(let a=0;a<9;a++){
        const [x,y]=roof(a/9),[xx,yy]=roof((a+1)/9);
        const angle=Math.atan2(yy-y,xx-x),len=Math.hypot(xx-x,yy-y);
        box((x+xx)/2,(y+yy)/2,z,len+.022,.15,.146,white,paint,angle);
        if(j!==4)box((x+xx)/2,(y+yy)/2+.024,z+side*2.5,len,.04,4.925,glassBlue,glass,angle)
      }
      if(j!==4)for(const a of [0,3,6,9]){
        const [x,y]=roof(a/9),lip=a===0||a===9;
        box(x,y,z+side*2.5,.112,lip?.257:.087,5.02,white);
        if(lip){
          box(x,y-.077,z+side*2.5,.132,.073,5.014,blue);
          box(x,y-.14,z+side*2.5,.104,.035,4.5,cyan,glow)
        }
      }
    }
    for(const [z,w,h,x] of [[side*14.18,3.57,.919,-6.71],[side*29.42,4.29,1.114,-6.76]]){
      const y=Math.abs(z)<20?6.977:5.731;
      box(x,y,z,.173,h+.1,w+.116,navy);
      box(x+.079,y,z,.046,h+.046,w+.054,pale);
      for(const d of sides){
        const zz=z+w*.421*d;
        if(y>6.8)box(x,7.717,zz,.053,.734,.061,steel);
        else{
          box(x,4.833,zz,.102,1.452,.105,slate);
          box(x,4.22,zz,.193,.19,.2,steel)
        }
      }
    }
  }
  function walk(){
    for(const s of sides){
      for(let k=0;k<13;k++){
        const z=(2.29+k*2.71)*s;
        box(-11.829,4.678,z,.068,1.103,.066,slate);
        if(k<12){
          box(-11.829,5.191,z+1.355*s,.102,.08,2.723,white);
          box(-11.829,4.647,z+1.355*s,.035,.931,2.663,glassBlue,glass)
        }
      }
      if(s===1)continue; // Outward gateway to the transfer lift and stair.
    for(let j=0;j<=3;j++)box(-11.817+j*2.82,4.679,34.84*s,.07,1.1,.073,slate);
      box(-7.575,5.174,34.84*s,8.486,.099,.113,white);
      box(-7.575,4.592,34.84*s,8.485,.043,.063,pale)
    }
  }
  walk();
  bend=false;
  const slope=Math.atan2(2.47,12.12),run=Math.hypot(12.12,2.47);
  box(-18.06,2.753,0,run,.276,4.431,slate,paint,slope);
  box(-18.06,2.869,0,run,.052,4.358,cream,paint,slope);
  for(const d of sides){
    box(-18.06,2.952,d*2.19,run,.181,.089,blue,paint,slope);
    box(-18.06,3.977,d*2.19,run,.083,.104,white,paint,slope);
    box(-18.06,3.427,d*2.19,run,.056,.07,pale,paint,slope);
    for(let j=0;j<=6;j++)box(-12-j*2.02,4.665-j*2.47/6,2.19*d,.084,1.125,.083,slate)
  }
  // The fenders are inset from x=-30. The entire approach side is kept free.
  box(-27,.8,0,5.902,1.433,24,navy);
  box(-27,1.53,0,5.949,.236,24.01,pale);
  for(let j=-5;j<=5;j++){
    box(-29.938,1.057,2.071*j,.084,.888,.257,slate);
    box(-29.948,1.232,2.071*j,.075,.144,.278,white)
  }
  for(const d of sides){
    for(const z of [3,7,11]){
      rod([-24.31,1.61,z*d],[-24.31,2.768,z*d],.053,slate);
      rod([-28.743,1.61,z*d],[-28.743,1.851,z*d],.13,navy);
      rod([-28.743,1.851,z*d],[-28.743,1.914,z*d],.172,yellow)
    }
    for(const y of [2.21,2.711])box(-24.31,y,7*d,.061,.061,8.16,white);
    box(-24.36,3.138,11.607*d,.169,3.065,.169,white);
    box(-24.36,4.685,11.607*d,.273,.36,.277,cyan,glow);
    box(-24.36,4.899,11.607*d,.277,.058,.282,navy)
  }
  const platform=flush();
  for(let i=1;i<28;i++)box(-12-i*12.12/28,4.13-i*2.47/28,0,.051,.023,4.281,steel,paint,slope);
  for(let i=0;i<60;i++)box(-26.985,1.657,-11.8+i*.4,5.7,.018,.381,i%3===0?0xc29e73:0xd5b689);
  for(const x of [-29.407,-24.619])box(x,1.675,0,.081,.018,23.934,white);
  for(const d of sides){
    circle(-24.183,2.23,7*d,1,orange);
    box(-24.104,2.23,d*7.292,.072,.104,.146,white);
    box(-24.104,2.23,d*6.708,.072,.104,.146,white)
  }
  bend=true;
  const rand=rng(742);
  function seat(z){
    for(const s of sides){
      box(-9.48,4.15,z+s*1.19,.56,.061,.11,slate);
      box(-9.48,4.546,z+s*1.19,.57,.055,.105,slate);
      for(const u of [-.207,.211])rod([-9.48+u,4.18,z+s*1.19],[-9.48+u,4.194,z+s*1.19],.021,steel);
      box(-9.53,4.349,z+s*1.19,.081,.466,.107,slate);
      box(-9.77,4.637,z+s*1.19,.078,.821,.119,slate,paint,.121)
    }
    for(let i=0;i<4;i++)box(-9.701+i*.129,4.599,z,.117,.064,3.213,wood);
    for(const s of sides)for(let j=0;j<4;j++){
      const x=-9.701+j*.129
      rod([x,4.629,z+s*1.19],[x,4.633,z+s*1.19],.0092,steel,lacquer)
    }
    for(let i=0;i<3;i++)box(-9.729-.018*i,4.754+i*.143,z,.062,.114,3.213,i===2?honey:wood,paint,.117);
    for(const d of [-1.554,-.52,.52,1.554]){
      box(-9.466,4.68,z+d,.048,.253,.049,navy);
      box(-9.508,4.806,z+d,.492,.051,.07,white)
    }
  }
  const honey=0xe0a464;
  // The small print used by the platform lockers, bottle labels and the
  // transfer ticket. It has its own atlas so the route signs stay sharp.
  const details=document.createElement('canvas')
  details.width=1024;details.height=1024
  const ink2=details.getContext('2d')
  function flag(x,y,w,h,c){ink2.fillStyle=c;ink2.fillRect(x,y,w,h)}
  function print(s,x,y,h,c,font='Arial'){
    ink2.fillStyle=c;ink2.textAlign='center';ink2.textBaseline='middle'
    ink2.font='bold '+h+'px '+font+', "Microsoft YaHei UI",sans-serif'
    ink2.fillText(s,x,y)
  }
  const rust=0xa86731,rubber=0x162132,silver=0xb9c5cb,gilt=0xcb883c
  const drinkNames=['青 橘','冰露','茶町','霜盐','苏打','山风','咖啡','星砂']
  const fruit=['#e95e1a','#3662be','#557130','#009293','#d72a2c','#1f292e','#79351f','#963a60']
  const tint=['#fdb72c','#35c7d5','#91ba30','#c3e6d6','#eb9969','#90bfbc','#fcce9f','#e478ac']
  for(let j=0;j<8;j++){
    const x=j*128
    const g=ink2.createLinearGradient(x,0,x,256) 
    g.addColorStop(0,fruit[j]);g.addColorStop(.61,fruit[j]);g.addColorStop(1,tint[j])
    flag(x,0,128,256,g)
    ink2.beginPath();ink2.arc(x+62,158,31,0,tau);ink2.fillStyle=tint[j];ink2.fill()
    for(let a=0;a<7;a++){
      const t=a*tau/7
      ink2.beginPath();ink2.moveTo(x+62,158);ink2.lineTo(x+62+30*Math.cos(t),158+30*Math.sin(t))
      ink2.strokeStyle='#fff9d68c';ink2.lineWidth=3;ink2.stroke()
    }
    const highlights=ink2.createLinearGradient(x,0,x+128,0)
    for(const [f,c] of [[0,'#1f0d2883'],[.18,'#07143d49'],[.28,'#ffffdd37'],[.32,'#fffff290'],[.34,'#ffffff18'],[.57,'#22224406'],[.68,'#fff7e71a'],[.78,'#11001c56'],[.872,'#fffde327'],[1,'#04153182']])highlights.addColorStop(f,c)
    flag(x,0,128,256,highlights)
    print(drinkNames[j],x+64,72,38,paper)
    print('B A Y   4 6',x+64,109,12,paper)
    print(j%2?'280 ml':'330 ml',x+64,217,16,paper)
    flag(x,232,128,3,paper);flag(x,17,128,2,paper)
    flag(x,256,128,54,'#e6f5ef');flag(x,256,128,11,j%3===0?'#e97823':'#286ac4')
    print('¥ '+[5,4,8,6,5,4,9,6][j]+'.00',x+64,286,26,'#17344c')
  }
  for(let j=0;j<2;j++){
    const x=j*512,accent=j?'#b9381e':'#18468b'
    flag(x,320,512,232,'#f7e4be')
    flag(x+8,327,496,53,accent)
    print(j?'04   星 砂   HOSHISUNA':'01   青 叶   AOBA',x+256,355,32,paper)
    print('BAY LINE     /     4604',x+175,434,28,'#172836')
    print('旅 行 行 李    ·    托 运',x+175,498,23,accent)
    for(let k=0,a=x+343;k<21;k++){const w=2+k%4;flag(a,399,w,103,ink);a+=w+1+k%3}
    print('A '+(j?'2193':'0752'),x+413,526,21,ink)
    flag(x,568,512,128,accent)
    print(j?'鲜 榨 果 汁':'潮 汐 饮 品',x+257,616,74,paper)
    print(j?'F R E S H    J U I C E':'T I D E     D R I N K S',x+256,669,23,'#fdd9a2')
    flag(x,716,512,104,'#eef4ef')
    print(j?'冷 藏   C O L D':'冰 饮   C O L D',x+256,765,44,'#174774')
    flag(x,834,512,89,'#103c52')
    print('取 饮 口   /   P I C K   U P',x+256,875,31,'#f7f4ee')
    flag(x,938,512,86,'#092c31')
    print('¥ 0.00     请 选 择',x+253,981,43,'#a1ffda','Consolas')
  }
  const smallMap=new T.CanvasTexture(details)
  smallMap.colorSpace=T.SRGBColorSpace;smallMap.anisotropy=4
  const printInk=new T.MeshPhongMaterial({map:smallMap,shininess:11,specular:0x19171a})
  const bottleInk=new T.MeshPhongMaterial({map:smallMap,emissiveMap:smallMap,emissive:0xf1f8ff,specular:0x758286,shininess:61})
  const coldWell=new T.MeshBasicMaterial({color:0xb6d4da})
  const lacquer=new T.MeshPhongMaterial({vertexColors:true,shininess:33,specular:0x443e31})
  const leather=new T.MeshPhongMaterial({vertexColors:true,shininess:13,specular:0x201915})
  const backlit=new T.MeshBasicMaterial({map:smallMap,color:0xe5f2f3})
  const paneGlass=new T.MeshPhongMaterial({color:0xc4eeff,opacity:.078,shininess:112,specular:0x517281,transparent:true,depthWrite:false})
  leather.userData.coast='resin'
  lacquer.userData.coast='chrome'
  // Use the visible quay and calibrated sky in the glass as well as the
  // actual scene transmitted through it. Reduce the view-angle term for the
  // bottles behind a second sheet of tempered glass.
  const quay=typeof districtSkins!=='undefined'&&districtSkins.get(scene)
  if(quay)for(const m of [glass,paneGlass]){
    const window=m===glass
    m.customProgramCacheKey=()=>window?'pier-balustrade':'pier-dispenser'
    m.onBeforeCompile=p=>{
      quay.attach(p,['reflection'])
      p.fragmentShader=p.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 E=normalize(vViewPosition),dir=districtWorld(reflect(-E,normal));
      vec3 origin=cameraPosition-districtWorld(E)*length(vViewPosition);
      vec3 sceneReflection=districtReflection(origin,dir,1.48);
      float rim=pow(clamp(1.-abs(dot(E,normal)),0.,1.),4.);
      float weight=${window?'(.17+.51*rim)':'(.039+.21*rim)'};
      float film=${window?'.09':'.027'};
      diffuseColor.a=min(.854,film+weight);
      outgoingLight=(outgoingLight*film+sceneReflection*weight)/diffuseColor.a;
      #include <opaque_fragment>`)
    }
  }
  const binShapes=new Map()
  function round(x,y,z,w,h,d,r,col,m=leather,res=4){
    const spec=[w,h,d,r,res].join(',')
    let g=binShapes.get(spec)
    if(!g){
      g=new T.BoxGeometry(w,h,d,res,res,res)
      const B=new T.Vector3(w*.5-r,h*.5-r,d*.5-r),A=B.clone().negate(),p=g.attributes.position,ns=g.attributes.normal
      // Shift just the boundary grid rows to the fillets, leaving the broad
      // central area flat regardless of the length of the piece.
      for(let i=0;i<p.count;i++){
        const remap=(t,size)=>{
          const a=Math.abs(t*2/size)
          return Math.sign(t)*(size*.5-r+Math.sin(Math.PI*.5*a)*r)
        }
        v.set(remap(p.getX(i),w),remap(p.getY(i),h),remap(p.getZ(i),d))
        const inner=v.clone().clamp(A,B)
        n.subVectors(v,inner).normalize()
        v.copy(inner).addScaledVector(n,r)
        p.setXYZ(i,v.x,v.y,v.z);ns.setXYZ(i,n.x,n.y,n.z)
      }
      binShapes.set(spec,g)
    }
    mat.makeTranslation(x,y,z);stamp(g,col,m)
  }
  function letter(x,y,z,w,h,a,b,p,d,m=printInk){
    const batch=bin(m),k=batch.xyz.length/3,c=new T.Color(white)
    for(const [j,l] of [[0,0],[1,0],[1,1],[0,1]]){
      v.set(x,y+h*(l-.5),z+w*(.5-j));n.set(1,0,0);point(batch,c,(a+1+j*(p-2))/1024,1-(b+1+(1-l)*(d-2))/1024)
    }
    batch.indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  const edgeBlue=0x182d40
  function luggage(z,x,col){
    const seam=0x503027
    const tag=col===orange||col===blue?0:512
    const skids=col===wood||col===aqua
    const Y=4.49
    // Two rounded shells, stitched rim, five stiffening ribs and a belly
    // zipper. Small feet meet the station's tiled walking level at 4.12.
    round(x,Y,z,.353,.556,.51,.047,col,leather,8)
    round(x-.007,Y,z,.023,.567,.523,.011,edgeBlue)
    round(x+.004,Y,z,.005,.568,.526,.0021,silver,lacquer,2)
    for(let j=-2;j<=2;j++){
      round(x+.171,Y,z+.071*j,.017,.424,.019,.008,col)
    }
    for(let d of sides){
      round(x,Y,z+d*.17,.379,.57,.046,.018,skids?seam:navy,leather,6)
      round(x+.192,Y+.109,z+d*.17,.014,.062,.061,.005,gilt,lacquer)
      box(x+.2,Y+.109,z+d*.17,.005,.044,.041,rubber,leather)
      box(x+.205,Y+.109,z+d*.17,.005,.008,.054,0xe6c288,lacquer)
      for(let u of sides){
        box(x+.192,Y-.026,z+d*.17+.016*u,.004,.298,.0015,0x95794f,leather)
        round(x+.151,Y+.231*u,z+d*.212,.062,.074,.074,.022,skids?seam:edgeBlue,leather)
        rod([x+.181,Y+.23*u,z+d*.213],[x+.185,Y+.23*u,z+d*.213],.007,silver,lacquer)
        const cx=x+.119*u,cz=z+.191*d
        round(cx,4.201,cz,.091,.032,.075,.012,edgeBlue)
        box(cx,4.177,cz,.027,.051,.044,steel,lacquer)
        for(const r of sides){
          rod([cx+r*.0115,4.155,cz],[cx+r*.036,4.155,cz],.035,rubber,leather)
          rod([cx+r*.036,4.155,cz],[cx+r*.039,4.155,cz],.017,silver,lacquer)
        }
      }
      const tall=skids?.363:.114
      round(x-.04,4.768,z+d*.09,.044,.032,.047,.009,rubber)
      box(x-.04,4.77+tall*.5,z+d*.09,.023,tall,.021,pale,lacquer)
      round(x-.04,4.773+tall,z+d*.09,.037,.043,.038,.01,edgeBlue)
      if(d>0)round(x-.04,4.788+tall,z,.041,.029,.215,.013,rubber,leather,6)
    }
    round(x+.066,4.779,z,.054,.045,.242,.018,rubber)
    box(x+.187,4.397,z,.011,.067,.138,cream,leather)
    letter(x+.193,4.397,z,.132,.06,tag,320,512,232)
    const p=x+.109
    rod([p,4.835,z-.045],[p,4.835,z+.045],.014,seam,leather)
    for(let u of sides){
      rod([p,4.766,z+u*.063],[p,4.833,z+u*.044],.008,gilt,lacquer)
      box(p,4.767,z+u*.074,.027,.019,.069,gilt,lacquer)
    }
  }
  const seedlings=[],stems=typeof bayUnderstorey==='function'?bayUnderstorey(T,scene)?.():null
  function plants(z){
    const x=-10.36
    box(x,4.291,z,1.008,.343,3.135,0xe7e5d8)
    box(x,4.183,z,1.021,.026,3.152,0x454b50)
    box(x,4.47,z,1.041,.099,3.175,slate)
    box(x,4.51,z,.913,.054,3.067,0x4a3733)
    for(const d of sides){
      box(x+.491*d,4.534,z,.052,.047,3.158,0xbbaf98,paint)
      box(x,4.534,z+1.557*d,.93,.047,.04,0xd4c5a8,paint)
    }
    const rose=rand()<.58,tones=rose?[0xffac89,0xf9765c,0xe6794f,0xf3deb3]:[0xebac40,0xffd361,0xffeed5,0xcf7fa8]
    for(let j=0;j<31;j++){
      const xx=x+rand()*.492-.246,zz=z+2.686*((j+rand()*.7)/31-.5)
      const h=.223+.191*rand(),a=rand()*tau
      if(stems){
        const tile=rand()<.39?7:rand()<.51?14:11
        const c=.85+rand()*.534
        const A=zz/R,u=(R+xx)*Math.cos(A)-R,w=(R+xx)*Math.sin(A)
        for(let k=0;k<5;k++){
          const size=h*(.63+.476*rand())
          stems.grow(u,4.505,w,a+2.4*k,size*(tile===11?.677:1.308),size,.11+rand()*.59,tile,c*.77,c*.96,c*.84)
        }
        if(rand()<.25)continue
        const H=4.53+h*(.821+rand()*.337),xd=xx+.085*Math.cos(a),zd=zz+.094*Math.sin(a),b=zd/R
        rod([xx,4.532,zz],[xd,H,zd],.0039,0x477238,leather)
        for(let f=0;f<2;f++){
          const t=.38+.264*f,az=(zz+(zd-zz)*t)/R
          const r=R+xx+(xd-xx)*t
          stems.grow(r*Math.cos(az)-R,4.532+(H-4.532)*t,r*Math.sin(az),a+Math.PI*f,.066-.012*f,.081-.017*f,.67,11,.77,.97,.63)
        }
        seedlings.push([(R+xd)*Math.cos(b)-R,H,(R+xd)*Math.sin(b),.038+rand()*.036,tones[j%4]])
      }else{
        mat.makeScale(.15,h*.51,.176).setPosition(xx,4.501+.31*h,zz)
        stamp(blob,0x307955)
      }
    }
  }
  // Refrigerated bottle wells. The cylinder labels follow the embossed
  // shells, with an actual air gap behind a sheet of safety glass.
  function bottle(x,y,z,k,i){
    const b=bin(bottleInk),start=b.xyz.length/3,c=new T.Color(white)
    const r=k===2||k===6?.031:.035
    const stem=i%3!==1
    const layers=stem?[[.0,.91],[.008,1],[.062,.99],[.079,.89],[.099,.405]]:[[0,.83],[.006,1],[.086,1],[.092,.89]]
    for(let j=0;j<layers.length;j++){
      const [dy,f]=layers[j]
      for(let l=0;l<=12;l++){
        const a=(l/12-.5)*tau,C=Math.cos(a),S=Math.sin(a)
        v.set(x+r*C*f,y+dy,z-r*S*f);n.set(C,0,-S)
        point(b,c,(k*128+64+58*Math.sin(a*.77))/1024,1-(246-233*dy/(stem?.099:.092))/1024)
        if(!j||!l)continue
        const u=start+13*j+l
        b.indices.push(u-14,u-13,u,u-14,u,u-1)
      }
    }
    const Y=y+(stem?.099:.092)
    rod([x,Y-.003,z],[x,Y+(stem?.018:.003),z],stem?.016:.033,stem?(i%4?white:yellow):silver,lacquer)
  }
  function dispenser(x,z,j){
    const enamel=j?0xc3432b:0x184896,face=x+.321,shift=j*512
    box(x-.061,5.04,z,.518,1.826,.936,enamel)
    box(x,4.222,z,.683,.202,.934,0x363638)
    box(x,5.948,z,.665,.04,.952,white)
    box(x+.253,4.71,z,.143,.86,.934,enamel,leather)
    box(x+.258,5.865,z,.136,.151,.932,enamel,leather)
    for(let side of sides)box(x+.257,5.465,z+side*.448,.138,.69,.037,enamel,leather)
    letter(face+.009,5.872,z,.543,.113,shift,568,512,128,backlit)
    box(x+.202,5.464,z,.012,.657,.866,0x94b2b7,coldWell)
    for(let row=0;row<3;row++){
      const y=5.184+row*.217
      box(x+.261,y,z,.116,.019,.864,0x82a6b2,lacquer)
      box(x+.263,y+.021,z,.111,.021,.846,0xd7fdfd,glow)
      box(face,y+.011,z,.023,.067,.859,0xc9d7d4,lacquer)
      box(x+.257,y+.202,z,.084,.014,.837,0xcbfffd,glow)
      for(let b=0;b<7;b++){
        const k=(j*3+row*4+b+(b===3?1:0))%8,W=z+.115*(b-3)
        bottle(x+.254,y+.043,W,k,b+row)
        letter(face+.013,y+.022,W,.081,.026,k*128,256,128,54,backlit)
        rod([face+.012,y-.005,W],[face+.018,y-.005,W],.013,0x31506a,lacquer)
        rod([face+.018,y-.005,W],[face+.02,y-.005,W],.0087,b===j+1&&row===1?0xf84838:0x60dff6,glow)
      }
    }
    box(face,5.802,z,.019,.031,.871,silver,lacquer)
    for(const side of sides)box(face,5.471,z+side*.435,.018,.628,.012,silver,lacquer)
    box(face-.004,5.467,z,.004,.647,.866,white,paneGlass)
    letter(face+.006,4.942,z+.207,.322,.075,shift,716,512,104,backlit)
    round(face+.015,4.901,z-.201,.039,.349,.334,.016,0x182b3e,lacquer)
    letter(face+.036,5.006,z-.192,.251,.049,shift,938,512,86,backlit)
    box(face+.038,4.948,z-.198,.009,.015,.203,0x050d19,leather)
    box(face+.044,4.938,z-.199,.016,.005,.202,silver,lacquer)
    rod([face+.025,4.834,z-.261],[face+.043,4.834,z-.261],.057,steel,lacquer)
    rod([face+.043,4.834,z-.261],[face+.047,4.834,z-.261],.036,0x12ead2,glow)
    round(face+.039,4.831,z-.107,.018,.089,.103,.008,0x4e6c7d,lacquer)
    box(face+.048,4.83,z-.1,.008,.058,.008,rubber,leather)
    round(face+.013,4.572,z,.063,.195,.636,.031,0x112437,lacquer)
    for(let side of sides)box(face+.061,4.573,z+side*.281,.056,.163,.043,0x2e3944,lacquer)
    box(face+.072,4.485,z,.068,.022,.587,0x606169,lacquer)
    letter(face+.046,4.577,z,.397,.073,shift,834,512,89)
    for(let i=0;i<6;i++)box(face+.005,4.358+i*.012,z+.02,.014,.005,.69,0x18252d,lacquer)
  }
  for(const d of sides){
    for(const z of [6.449,13.649,21.541])seat(z*d);
    for(const z of [3.92,10.059,17.6,25.93,31.188])plants(z*d);
    luggage(8.499*d,-9.111,d>0?orange:blue);
    luggage(9.117*d,-9.421,d>0?aqua:wood);
    for(const z of [9.175,19.175]){
      box(-8.219,8.066,z*d,1.017,.094,.051,navy);
      box(-8.22,8.001,z*d,.301,.108,2.762,cream,glow)
    }
    for(const z of [26.3,33.39]){
      if(d===1&&z>33)continue;
      box(-5.932,5.68,z*d,.092,3.126,.081,slate);
      box(-5.932,4.434,z*d,.18,.602,.165,white);
      box(-5.458,7.244,z*d,1.031,.103,.171,white);
      box(-5.336,7.184,z*d,.719,.049,.141,cyan,glow)
    }
    for(let j=0;j<2;j++){
      const z=d*(15.904+j*.968),x=-8.925;
      dispenser(x,z,j)
    }
    for(let i=-16;i<17;i++)box(-2.758+.224*d,4.12,i*2.1,.036,.006,.947,cream)
  }
  const detail=flush()
  if(stems)stems.plant(detail,'月台花槽 · 岩蕨与莎草')
  const localEye=new T.Vector3(),viewer={position:new T.Vector3()}

  const stations=stops.map((s,i)=>{
    const p=new T.Group(),shell=platform.clone(),furniture=detail.clone();
    p.name=names[i]+' · 海上月台';
    p.position.copy(at(s));p.rotation.y=s/R;
    for(const side of sides){
      patch(-6.604,6.977,side*14.18,3.546,.896,0,256*i,1024,256);
      patch(-6.654,5.731,side*29.42,4.266,1.092,0,256*i,1024,256)
      // Ferry-side boards omit direction arrows for the opposite viewpoint.
      patch(-6.803,6.977,side*14.18,3.546,.872,0,256*i,1024,201,-1);
      patch(-6.853,5.731,side*29.42,4.266,1.062,0,256*i,1024,201,-1)
    }
    const letters=flush();
    furniture.add(letters);p.add(shell,furniture);scene.add(p);
    const blossoms=typeof bayCorollas==='function'&&seedlings.length?bayCorollas(T,scene,furniture):null
    if(blossoms)for(const seed of seedlings)blossoms.add(...seed)
    const bloom=blossoms?.finish()
    for(const m of furniture.children)if(m.name.startsWith('源树 · 光苞花'))m.name='月台 · 萱草'
    const fine=furniture.children.filter(o=>o.isMesh&&o.material!==paint&&o.material!==glow)
    return {p,furniture,bloom,fine}
  });
  return (t,k,cam)=>{
    glass.opacity=.48+.14*k;
    for(const {p,furniture,bloom,fine} of stations){
      const d=p.position.distanceTo(cam.position);
      p.visible=d<1150||cam.position.y>475;
      furniture.visible=d<290
      if(furniture.visible)for(const obj of fine)obj.visible=d<125
      if(bloom&&d<125){
        localEye.copy(cam.position).sub(p.position).applyAxisAngle(up,-p.rotation.y)
        viewer.position.copy(localEye).add(p.position)
        bloom(viewer)
      }
    }
  }
}
