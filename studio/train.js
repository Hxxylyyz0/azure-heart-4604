// 4604 | The four passenger cars and cab share a continuous, walkable aisle.
function makeTrain(T,env){
  const V=T.Vector3, PI=Math.PI, H=PI/2, pitch=16.1, cabin={x:0,y:2.64,z:-6.4};
  const cobalt=0x1247ac, sapphire=0x1266cb, marine=0x0a265d, porcelain=0xf3f5ed, gold=0xffce72, steel=0xb9cfe2, pale=0xf5fdff,
    deep=0x0e2142, night=0x06132a, blue=0x233d64, iron=0x7186a4, teal=0x184d87, sea=0x1464a4, cyan=0x7ad0e8;
  // Enamel placards, route rollsign, printed maps and instruments on one atlas.
  const sheet=document.createElement('canvas');sheet.width=2048;sheet.height=1024;
  const c=sheet.getContext('2d'), cream='#fff0c3', ink='#081d44', amber='#ffd172', white='#fafdff';
  function panel(x,y,w,h,fill){
    c.fillStyle=fill;c.fillRect(x,y,w,h);return [x+1,y+1,w-2,h-2]
  }
  function label(str,x,y,size,fill,weight=650){
    c.fillStyle=fill;c.textAlign='center';c.textBaseline='middle';
    c.font=weight+' '+size+'px "Yu Gothic UI","Microsoft YaHei",sans-serif';c.fillText(str,x,y)
  }
  const sign=panel(0,0,1024,218,ink);
  panel(18,17,236,184,'#164bd1');label('急 行',137,114,82,white);
  label('蔚 蓝 之 心',641,88,132,white);label('A Z U R E      H E A R T',642,176,39,amber);
  const number=[1024,0,502,190];label('4604',1272,100,167,cream);
  const ticket=panel(1024,203,490,278,'#fff0cc');
  panel(1024,203,490,49,'#1252cb');
  label('蔚蓝之心    •    N° 4604',1269,229,31,white);
  label('青叶站    →    星砂站',1269,315,33,ink);
  panel(1039,357,458,4,ink);
  label('08   /   12                14 : 52',1269,398,34,ink);
  label('S U M M E R     E X P R E S S',1269,449,21,ink);
  const emblem=panel(1536,0,512,512,ink);
  for(const r of [241,220]){
    c.strokeStyle=r>225?cream:amber;c.lineWidth=r>225?15:3;
    c.beginPath();c.arc(1792,256,r,0,PI*2);c.stroke()
  }
  const wing=[0,224,1024,204];
  for(const s of [-1,1])for(let i=0;i<3;i++){
    c.fillStyle=cream;c.beginPath();
    c.moveTo(500+s*74,337+i*26);c.lineTo(500+s*(470-i*76),264+i*37);
    c.lineTo(500+s*(420-i*74),300+i*36);c.lineTo(500+s*82,351+i*25);c.fill()
  }
  const map=panel(530,528,1482,447,'#eaf7ff');
  panel(530,528,1482,118,'#123b91');
  label('海上急行  •  蔚蓝之心   /   AZURE HEART  4604',1271,588,56,white);
  panel(713,760,1119,16,'#16afd2');
  ['青叶站','北汐站','西岬站','星砂站'].forEach((n,i)=>{
    let x=713+i*373;
    c.beginPath();c.arc(x,768,32,0,PI*2);c.fillStyle='#1645bc';c.fill();
    c.beginPath();c.arc(x,768,17,0,PI*2);c.fillStyle=white;c.fill();
    label(n,x,872,57,ink)
  });
  // Maintenance lettering and service symbols keep their physical height.
  // They share the rollsign sheet, avoiding additional file requests.
  const capacity=[],carPlate=[];
  for(let i=0;i<4;i++){
    const y=518+124*i;
    capacity.push(panel(1,y,366,115,'#0d2a52'));
    label('AH   4604 – 0'+(i+1),183,y+36,47,'#f8f0d4',700);
    label('海上急行     •     定员  '+(i?56:48),183,y+87,31,'#aebec3',550);
    carPlate.push(panel(376,y,137,115,'#0c2342'));
    label('0'+(i+1),444,y+56,85,'#f5efdf',800)
  }
  const mobility=panel(1,437,334,68,'#f2deae');
  label('小心站台间隙',168,473,43,'#4f3928',700);
  const warning=panel(346,437,316,68,'#891c16');
  label('请勿倚靠车门',504,473,41,'#f6e1b8',700);
  const maker=panel(676,437,334,68,'#e5e1d1');
  label('海 上 环 线   •   4604',843,471,29,'#20304a',600);
  const controls=[];
  for(let j=0;j<4;j++){
    controls.push(panel(515+j*121,515,119,12,'#101727'));
    label(['D O O R','B E L L','L A M P','W I P E'][j],574+j*121,522,10,'#ebede7',700)
  }
  const atlas=new T.CanvasTexture(sheet);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  // The same embedded PNG is used by the masthead, both enamel badges,
  // the door wings and the ornament hanging in the cab.
  const badge=document.getElementById('azureHeart')
  function printBadge(){
    c.imageSmoothingQuality='high'
    // The PNG's opaque centre is four pixels below the source centre.
    // The separate enamel number plate carries 4604 below both badges.
    c.drawImage(badge,1582,38,420,420)
    c.drawImage(badge,400,222,200,200)
    atlas.needsUpdate=true
  }
  if(badge.complete&&badge.naturalWidth)printBadge()
  else badge.addEventListener('load',printBadge,{once:true})
  const paint=new T.MeshLambertMaterial({vertexColors:true}),
    unlit=new T.MeshBasicMaterial({vertexColors:true}),
    signMat=new T.MeshBasicMaterial({map:atlas,alphaTest:.38}),
    glassMat=new T.ShaderMaterial({
      uniforms:{sunset:{value:0},moonlight:{value:0},moonDir:{value:new V(-.55,.72,-.39).normalize()}},
      vertexShader:`varying vec3 wp,wn; varying vec2 tc; varying float lamp;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        wp=p.xyz;wn=mat3(modelMatrix)*normal;tc=uv;
        // The lamp pattern travels with the seating bays. Vestibules and
        // windscreens retain dark-adapted glazing at both ends of the train.
        float bay=floor(position.z/1.5+.5);
        lamp=abs(position.z)<3.75?1.-mod(bay,2.):0.;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
      fragmentShader:`varying vec3 wp,wn; varying vec2 tc; varying float lamp;
      uniform float sunset,moonlight;
      uniform vec3 moonDir;
      void main(){
        vec3 v=normalize(wp-cameraPosition),r=reflect(v,wn);
        float y=r.y*.37+tc.y*.32-.125;
        float f=pow(1.-abs(dot(v,wn)),2.);
        float shore=(sin(r.x*30.)+sin(r.x*61.)*.5+sin(66.*r.z))*.014;
        vec3 a=mix(vec3(.022,.078,.165),vec3(.08,.225,.393),tc.y);
        a=mix(a,mix(vec3(.37,.68,.81),vec3(.025,.21,.48),smoothstep(0.,.32,y)),smoothstep(shore-.014,shore+.01,y)*(.55+.31*f));
        float d=tc.x-.43*tc.y+.17*r.x;
        a+=vec3(.16,.28,.34)*(float(d>.16&&d<.31)*.39+float(d>.34&&d<.37)*.4+f*.63);
        a*=1.-.28*smoothstep(.86,.99,tc.y);
        a=mix(a,vec3(a.g*.88,a.g*.59,a.b*.71)+vec3(.23,.055,.01)*exp(-abs(y)*8.),sunset);
        if(moonlight>0.){
          float lunar=max(0.,dot(r,moonDir));
          float skyline=smoothstep(shore-.022,shore+.022,y);
          vec3 sea=mix(vec3(.034,.067,.165),vec3(.096,.171,.34),tc.y);
          vec3 sky=mix(vec3(.24,.36,.625),vec3(.074,.11,.295),smoothstep(.0,.21,y));
          vec3 reflected=mix(sea,sky,skyline)+vec3(.31,.53,.9)*(.32*pow(lunar,14.)+.58*pow(lunar,427.));
          float curtain=1.-smoothstep(.345,.491,abs(tc.x-.5));
          float halo=length((tc-vec2(.49,.82))*vec2(1.,1.09));
          vec3 light=mix(vec3(.36,.204,.16),vec3(.99,.719,.398),smoothstep(.04,.65,tc.y));
          light+=vec3(.24,.285,.21)*exp(-6.*halo);
          light*=.76+.24*curtain;
          float catches=(float(d>.16&&d<.31)*.17+float(d>.34&&d<.37)*.22+.38*f);
          vec3 pane=mix(reflected,light,lamp*(.91-.62*f))+vec3(.39,.61,.92)*catches;
          pane*=1.-.28*smoothstep(.88,.997,tc.y);
          a=mix(a,pane,moonlight);
        }
        gl_FragColor=vec4(pow(max(a,vec3(0.)),vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`
    });
  const shadeSheet=document.createElement('canvas');shadeSheet.width=shadeSheet.height=128;
  const shadeCtx=shadeSheet.getContext('2d');
  let radial=shadeCtx.createRadialGradient(64,64,2,64,64,64);
  radial.addColorStop(0,'rgba(16,18,40,.72)');radial.addColorStop(.6,'rgba(16,18,40,.42)');radial.addColorStop(1,'rgba(16,18,40,0)');
  shadeCtx.fillStyle=radial;shadeCtx.fillRect(0,0,128,128);
  const shadeTex=new T.CanvasTexture(shadeSheet);shadeTex.colorSpace=T.SRGBColorSpace;
  const shade=new T.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false});
  function onTop(x,y,z,rot,fn){
    const old=frame;
    frame=old.clone().multiply(new T.Matrix4().makeRotationY(rot).setPosition(x,y,z)).multiply(new T.Matrix4().makeRotationX(-H));
    fn();frame=old
  }
  function ao(x,y,z,w,l){
    onTop(x,y,z,0,()=>plaque(0,0,0,w,l,0,night,shade))
  }
  // Bake static pieces by finish. Build details in local +Z facing planes, then
  // transform their positions and normals once, independent of the route.
  const cube=new T.BoxGeometry(1,1,1), cylinders=new Map(), colors=new Map(), car=new T.Group(), inner=new T.Group();
  let frame=new T.Matrix4(), bins=new Map();
  function local(x,y,z,ry,fn){
    const old=frame;
    frame=old.clone().multiply(new T.Matrix4().makeRotationY(ry).setPosition(x,y,z));fn();frame=old
  }
  function buf(m){
    if(!bins.has(m))bins.set(m,{pos:[],norm:[],col:[],uv:[],idx:[],grade:m===paint||m===exteriorSkin?[]:null});
    return bins.get(m)
  }
  function vert(b,p,n,col,u=0,v=0){
    const q=p.applyMatrix4(frame),w=n.transformDirection(frame);
    if(!colors.has(col))colors.set(col,new T.Color(col));
    let k=colors.get(col);
    b.pos.push(q.x,q.y,q.z);b.norm.push(w.x,w.y,w.z);b.col.push(k.r,k.g,k.b);b.uv.push(u,v);
    if(b.grade)b.grade.push(col===steel?1:col===gold?.915:col===iron?.8:col===blue?.64:col===deep?.56:col===night?-.91:col===marine?.20:col===teal?.42:0);
  }
  function stamp(g,mat,col,m){
    const b=buf(m),base=b.pos.length/3, nm=new T.Matrix3().getNormalMatrix(mat);
    const {position:p,normal:n}=g.attributes;
    for(let i=0;i<p.count;i++)vert(b,new V().fromBufferAttribute(p,i).applyMatrix4(mat),new V().fromBufferAttribute(n,i).applyMatrix3(nm),col);
    for(let i=0;i<g.index.count;i++)b.idx.push(base+g.index.getX(i))
  }
  function box(x,y,z,w,h,l,col,m=paint,rz=0,rx=0){
    stamp(cube,new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,0,rz)).scale(new V(w,h,l)).setPosition(x,y,z),col,m)
  }
  function rod(p,q,r,col,m=paint,segments=8){
    if(!cylinders.has(segments))cylinders.set(segments,new T.CylinderGeometry(1,1,1,segments,1));
    const a=new V(...p), b=new V(...q),d=b.clone().sub(a);
    const mat=new T.Matrix4().compose(a.lerp(b,.5),new T.Quaternion().setFromUnitVectors(new V(0,1,0),d.clone().normalize()),new V(r,d.length(),r));
    stamp(cylinders.get(segments),mat,col,m)
  }
  function disk(x,y,z,r,depth,col,m=paint,n=24){rod([x,y,z-depth*.5],[x,y,z+depth*.5],r,col,m,n)}
  function patch(points,col,m=paint,normals=null){
    const b=buf(m),i=b.pos.length/3;
    const pts=points.map(p=>new V(...p)),n=pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
    pts.forEach((p,j)=>vert(b,p,normals?new V(...normals[j]):n.clone(),col));
    b.idx.push(i,i+1,i+2,i,i+2,i+3)
  }
  function plaque(x,y,z,w,h,r,col,m=paint,region=null){
    const b=buf(m),i=b.pos.length/3;
    function point(xx,yy){
      let u=xx/w+.5,v=yy/h+.5;
      if(region){u=(region[0]+region[2]*u)/2048;v=1-(region[1]+region[3]*(1-v))/1024}
      vert(b,new V(x+xx,y+yy,z),new V(0,0,1),col,u,v)
    }
    point(0,0);
    const steps=r>0?5:0,N=4*(steps+1);
    for(let j=0;j<4;j++)for(let k=0;k<=steps;k++){
      const a=(j+k/(steps||1))*H;
      point((j===0||j===3?1:-1)*(w/2-r)+r*Math.cos(a),(j<2?1:-1)*(h/2-r)+r*Math.sin(a))
    }
    for(let j=0;j<N;j++)b.idx.push(i,i+1+j,i+1+(j+1)%N)
  }
  function decal(x,y,z,w,h,region,r=0){plaque(x,y,z,w,h,r,porcelain,signMat,region)}
  function flush(group){
    for(const [m,b] of bins){
      const g=new T.BufferGeometry();
      for(const [n,d,k] of [['position',b.pos,3],['normal',b.norm,3],['color',b.col,3],['uv',b.uv,2]])
        g.setAttribute(n,new T.Float32BufferAttribute(d,k));
      if(b.grade)g.setAttribute('railGrade',new T.Float32BufferAttribute(b.grade,1));
      g.setIndex(b.idx);g.computeBoundingSphere();
      const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=m===paint||m===exteriorSkin;group.add(o)
    }
    bins=new Map()
  }
  // Each pane has a real through-opening. Eight nested returns model the
  // enamel rebate, brushed trim, a black compression gasket and the bead
  // pressing against the glass. Normals follow the roll on the inner lip.
  function windowPane(x,y,z,w,h,r){
    const n=4,ring=[],mesh=paint;
    const screen=w>2,door=w<.7;
    const levels=[
      [.047,-.015,screen?night:marine],[.044,-.005,iron],[.039,.003,pale],
      [.031,.004,steel],[.026,.001,iron],[.024,-.002,night],[.021,.005,deep],
      [.014,.006,night],[.010,.002,0x233547],[.006,-.006,night],[.005,-.012,deep]
    ];
    const corner=(j,t,add,depth)=>{
      const angle=(j+t)*H,c=Math.cos(angle),s=Math.sin(angle);
      return [x+(j===0||j===3?1:-1)*(w*.5-r)+(r+add)*c,
              y+(j<2?1:-1)*(h*.5-r)+(r+add)*s,z+depth]
    };
    for(const [add,d,col] of levels){
      const row=[];
      for(let j=0;j<4;j++)for(let k=0;k<=n;k++){
        const p=corner(j,k/n,add,d);
        if(add===levels[0][0]){
          const ratio=(r+add)/Math.max(Math.abs(p[0]-x)-(w*.5-r),Math.abs(p[1]-y)-(h*.5-r));
          p[0]=x+Math.sign(p[0]-x)*((w*.5-r)+ratio*(Math.abs(p[0]-x)-(w*.5-r)));
          p[1]=y+Math.sign(p[1]-y)*((h*.5-r)+ratio*(Math.abs(p[1]-y)-(h*.5-r)))
        }
        row.push(p)
      }
      ring.push(row)
    }
    for(let j=0;j<ring[0].length;j++){
      const k=(j+1)%ring[0].length;
      for(let i=1;i<ring.length;i++){
        patch([ring[i-1][j],ring[i-1][k],ring[i][k],ring[i][j]],levels[i][2],mesh)
      }
    }
    plaque(x,y,z-.010,w+.011,h+.011,r+.005,deep,glassMat);
    if(!door){
      // Two drain holes and a stop screw are visible above each sill.
      for(const d of [-1,1]){
        plaque(x+d*(.5*w-.10),y-.5*h-.036,z+.005,.048,.007,.003,night);
        for(const f of [-1,1])plaque(x+d*(.5*w+.035),y+f*(.5*h-.096),z+.005,.008,.008,.004,deep)
      }
    }
  }
  // Closed metal panels bridging the actual glass cut-outs. The side and
  // windscreen centres remain open in every camera mode.
  function shellBay(x,y,z,w,h,width,lower,upper,col=porcelain){
    for(const d of [-1,1]){
      const edge=w*.5+.027,post=width*.5;
      if(post>edge)plaque(x+d*(edge+post)*.5,(lower+upper)*.5,z,post-edge,upper-lower,0,col,exteriorSkin);
      const end=d<0?lower:upper,lip=y+d*(.5*h+.026);
      if((end-lip)*d>0)plaque(x,.5*(lip+end),z,edge*2,Math.abs(end-lip),0,col,exteriorSkin)
    }
  }
  const exteriorSkin=paint.clone();
  if(env&&typeof glazeRail==='function')glazeRail(T,env,glassMat,paint,exteriorSkin);
  const vestibule=4.77,aperture=.774;
  // Cut the platform openings out of both skins, including the narrow
  // decorative stripes. No invisible wall remains under the moving doors.
  function wallPieces(side,l,r,fn){
    if(side>0)return fn(l,r);
    const near=vestibule-aperture,far=vestibule+aperture;
    for(const [a,b] of [[l,Math.min(r,-far)],[Math.max(l,-near),Math.min(r,near)],[Math.max(l,far),r]]){
      if(b>a)fn(a,b)
    }
  }
  // Lower shell, striped trim and rounded corners.
  box(0,1.09,0,3,.29,15.38,marine);
  box(0,.88,0,2.78,.16,15.24,deep);
  box(0,3.67,0,3,.15,15.40,cobalt);
  for(const s of [-1,1]){
    local(s*1.54,0,0,s*H,()=>{
      const panelStrip=(y,z,w,h,d,col,m)=>{
        wallPieces(s,-w/2,w/2,(a,b)=>{
          // A single outward-facing enamel layer leaves the view through the
          // opposite sash clear to anyone standing in the station doorway.
          if(m===exteriorSkin)plaque((a+b)/2,y,z+d/2,b-a,h,0,col,m);
          else box((a+b)/2,y,z,b-a,h,d,col,m)
        })
      };
      for(const [y,h,col] of [[1.51,1.02,cobalt],[1.08,.065,marine],[1.15,.024,cyan],[1.898,.046,cyan],[1.964,.023,porcelain],[2.064,.088,porcelain],[3.395,.21,porcelain],[3.543,.095,cobalt],[3.612,.044,marine],[3.673,.078,sapphire]]){
        if(y+h/2<1.27||y-h/2>3.278)box(0,y,h>1?-.038:h<.08?.005:-.035,15.08,h,h<.08?.015:.075,col);
        else panelStrip(y,h>1?-.038:h<.08?.005:-.035,15.08,h,h<.08?.015:.075,col)
      }
      for(const x of [-3,-1.5,0,1.5,3])shellBay(x,2.695,.001,1.27,1.038,1.5,2.101,3.303);
      for(const d of [-1,1]){
        box(d*3.872,2.698,-.049,.249,1.19,.1,porcelain);
        box(d*5.599,2.698,-.049,.111,1.19,.1,porcelain)
      }
      // A continuous arcing blue wave with an opaline leading edge.
      for(let j=0;j<42;j++){
        wallPieces(s,15.08*j/42-7.54,15.08*(j+1)/42-7.54,(lo,hi)=>{
          const crest=x=>1.103+.21*(Math.abs(x)/7.54)**2+.047*Math.cos(x*1.35);
          patch([[lo,1.001,.007],[hi,1.001,.007],[hi,crest(hi),.007],[lo,crest(lo),.007]],marine);
          patch([[lo,crest(lo),.016],[hi,crest(hi),.016],[hi,crest(hi)+.068,.016],[lo,crest(lo)+.068,.016]],sapphire);
          patch([[lo,crest(lo)+.068,.017],[hi,crest(hi)+.068,.017],[hi,crest(hi)+.094,.017],[lo,crest(lo)+.094,.017]],cyan,unlit)
        })
      }
      panelStrip(1.815,.004,15.08,.125,.013,sapphire);
      box(0,3.593,.01,15.08,.018,.016,cyan,unlit);
      for(const k of [-1,1]){
        box(k*7.445,2.697,-.05,.19,1.19,.1,porcelain);
        box(k*5.74,2.697,-.05,.29,1.19,.1,porcelain);
        windowPane(k*6.62,2.698,.015,1.47,1.185,.065);
        box(k*6.13,2.70,.026,.038,1.21,.025,steel,exteriorSkin);
        decal(k*(s<0?6.948:6.58),1.56,.014,.62,.22,number);
        let x=k*vestibule;
        if(s<0){
          // The sill and door frame stay fixed, in a pocket behind the sash.
          box(x,1.134,-.036,1.556,.269,.076,cobalt);
          box(x,1.261,-.067,1.555,.037,.273,steel);
          box(x,1.277,.038,1.543,.014,.073,gold);
          box(x,3.312,-.029,1.559,.074,.159,deep);
          box(x,3.36,.064,1.632,.154,.12,porcelain);
          box(x,3.319,.129,1.497,.025,.022,marine);
          for(const d of [-1,1]){
            box(x+d*.791,2.283,-.029,.049,2.016,.183,marine);
            box(x+d*.77,2.284,-.103,.018,2.004,.166,iron);
            box(x+d*.78,2.286,.073,.017,2.013,.018,pale);
            for(let j=0;j<3;j++)box(x+d*(.554+j*.073),1.282,-.046,.032,.009,.104,deep);
          }
        }else{
          box(x,2.299,.032,.025,2.289,.031,night);
          for(const d of [-1,1])box(x+d*.776,2.299,.032,.045,2.289,.031,marine)
        }
        if(s>0)for(const d of [-1,1]){
          let X=x+d*.382;
          box(X,1.58,.048,.743,.933,.035,sapphire);
          shellBay(X,2.72,.0655,.503,.97,.743,2.046,3.418);
          box(X,1.902,.07,.744,.045,.02,cyan,unlit);
          box(X,1.966,.069,.744,.023,.019,porcelain);
          box(X,1.191,.071,.744,.117,.019,marine);
          windowPane(X,2.72,.072,.503,.97,.064);
          decal(X,2.129,.077,.282,.057,mobility);
          box(X-d*.25,1.70,.087,.054,.283,.037,marine);
          box(X-d*.25,1.72,.105,.033,.26,.044,steel);
          for(let y of [1.607,1.824])box(X-d*.25,y,.127,.036,.012,.01,pale)
        }
        // On the platform side, recess the fixed lip under the sliding step.
        box(x,s<0?.965:1.037,.04,1.67,.061,.21,steel);
        box(x,3.456,.057,1.62,.081,.09,marine);
        box(x,3.459,.109,.72,.028,.017,cyan,unlit);
        box(x,3.497,.067,1.68,.03,.13,steel);
        plaque(k*3.84,2.863,.023,.2,.29,.035,teal);
        plaque(k*3.84,2.86,.03,.09,.12,.035,porcelain);
        for(let i=0;i<5;i++)box(k*5.82,1.34+i*.072,.01,.38,.031,.027,marine)
      }
      for(let i=-2;i<3;i++){
        let x=i*1.5;
        windowPane(x,2.695,.016,1.27,1.038,.07);
        box(x,3.015,.027,1.31,.033,.034,steel,exteriorSkin);
        box(x,2.989,.022,1.30,.016,.031,deep,exteriorSkin);
        box(x,2.102,.032,1.35,.034,.083,pale)
      }
      for(let i=-9;i<=9;i++){
        plaque(.784*i,1.248,.011,.021,.021,.01,marine);
        plaque(.784*i,1.254,.014,.013,.013,.006,gold)
      }
      for(let d of [-1,1]){
        for(let y of [1.7,2.28])box(d*5.596,y,.032,.083,.024,.052,steel);
        rod([d*5.596,1.7,.066],[d*5.596,2.28,.066],.018,steel);
        box(d*7.305,1.509,.014,.018,.677,.017,marine)
      }
      decal(0,1.564,.026,1.58,.33,wing);
      decal(-2.6,1.57,.024,1.21,.27,sign);
      box(0,3.74,-.017,15.32,.075,.108,iron);
      box(0,3.795,-.017,15.34,.039,.112,pale)
    });
    local(0,0,0,s===1?0:PI,()=>{
      for(const k of [-1,1]){
        for(let i=0;i<7;i++){
          const a=(k===1?i:i-7)*H/7,b=a+H/7;
          function edge(t,y){return [k*1.3+.24*Math.sin(t),y,7.54+.24*Math.cos(t)]}
          const bands=[[1,marine],[1.28,sapphire],[1.346,cyan],[1.37,cobalt],[1.75,sapphire],[1.88,cyan],[1.924,cobalt],[2.02,porcelain],[3.5,cobalt],[3.72,iron],[3.793]];
          for(let j=0;j<bands.length-1;j++){
            let y=bands[j][0],h=bands[j+1][0],u=[Math.sin(a),0,Math.cos(a)],v=[Math.sin(b),0,Math.cos(b)];
            patch([edge(a,y),edge(b,y),edge(b,h),edge(a,h)],bands[j][1],paint,[u,v,v,u])
          }
        }
      }
      // Leave a real aperture for the gangway, including its lower sill.
      box(0,1.113,7.722,2.605,.226,.116,cobalt);
      for(const d of [-1,1]){
        box(d*.91875,1.623,7.722,.7675,.794,.116,cobalt);
        box(d*.91875,2.033,7.722,.7675,.044,.116,porcelain)
      }
      box(0,3.46,7.722,2.605,.12,.116,porcelain);
      box(0,3.63,7.722,2.605,.225,.116,cobalt);
      box(0,3.773,7.676,2.604,.062,.21,iron)
    })
  }
  // The roof is a pressed shell. Use the gradient of its ellipse for a
  // continuous highlight across the flattened centre.
  function roll(a){const n=new V(.267*Math.sin(a),1.557*Math.cos(a),0).normalize();return n.toArray()}
  for(let i=0;i<20;i++){
    const t=-H+PI*i/20,u=t+PI/20;
    const p=(a,z)=>[1.557*Math.sin(a),3.78+.267*Math.cos(a),z];
    for(const [a,b,col] of [[-7.68,-7.49,iron],[-7.49,7.49,0xbac3c8],[7.49,7.68,iron]]){
      patch([p(t,b),p(u,b),p(u,a),p(t,a)],col,paint,[roll(t),roll(u),roll(u),roll(t)])
    }
    for(const z of [-6.19,-4.513,-2.328,0,2.328,4.513,6.19]){
      const q=(a,d)=>[1.561*Math.sin(a),3.784+.267*Math.cos(a),z+d];
      patch([q(t,.015),q(u,.015),q(u,-.015),q(t,-.015)],0x8b9aa6)
    }
    for(const s of [-1,1]){
      let a=p(t,s*7.68),b=p(u,s*7.68);
      const pts=[[a[0],3.77,a[2]],[b[0],3.77,b[2]],b,a];
      if(s<0)pts.reverse();
      patch(pts,steel)
    }
  }
  for(let s of [-1,1]){
    for(let k=0;k<2;k++)box(s*(1.17-k*.175),3.961+k*.035,0,.069,.064,14.88,iron);
    for(const z of [-6,-3,0,3,6])box(s*.882,3.998,z,.38,.068,.096,pale)
  }
  for(const z of [-3.25,-1.29,1.29,3.25]){
    box(0,4.034,z,1.42,.166,1.285,blue);box(0,4.104,z,1.37,.20,1.224,iron);
    for(let i=-3;i<=3;i++)box(0,4.152,z+i*.153,1.40,.036,.057,deep);
    box(0,4.223,z,1.497,.065,1.317,0xa4afb7);
    for(let k=-3;k<=3;k++)box(0,4.255,z+k*.149,1.298,.001,.078,iron)
  }
  for(const z of [-6.78,6.78]){
    box(0,4.041,z,1.074,.163,.586,iron);
    for(let s of [-1,1]){
      box(s*.55,4.066,z,.105,.195,.62,blue);
      for(let j=-2;j<=2;j++)box(s*.611,4.073,z+.121*j,.041,.125,.039,steel);
      rod([s*.442,4.173,z],[s*.442,4.201,z],.041,iron)
    }
    box(0,4.144,z,1.192,.073,.622,0xb1b8c2)
  }
  // Chassis, wheel sets, axles, rocker springs, battery and brake reservoirs.
  for(let s of [-1,1])local(0,0,5.29*s,PI*(s+1)/2,()=>{
    // Leave a channel around the wheel flange, under the transverse bolster.
    box(0,.632,0,1.045,.409,3.02,night);
    box(0,.632,0,2.27,.409,1.011,night);
    for(let k of [-1,1]){
      box(k*1.03,.649,0,.21,.331,2.996,night);
      for(let u of [-1,1]){
        box(u*1.10,.452,k*1.03,.272,.322,.403,blue);
        rod([u*1.16,.421,k*1.03],[u*1.302,.421,k*1.03],.116,iron)
      }
      box(k*1.15,.526,0,.33,.213,2.9,deep);
      box(k*1.19,.332,0,.22,.088,1.76,blue);
      for(let j=0;j<4;j++)box(k*1.145,.429+j*.083,0,.322,.049,.641,iron)
    }
  });
  for(const k of [-1,1]){
    rod([k*.721,.577,-3.523],[k*.721,.577,-1.272],.279,blue,paint,12);
    for(const z of [-3.31,-1.689])rod([k*.721,.577,z],[k*.721,.577,z+.117],.292,iron,paint,12);
    box(k*.762,.61,1.008,.783,.547,3.325,blue);
    for(let j=0;j<8;j++)box(k*1.17,.59,-.57+j*.42,.04,.399,.34,deep);
    box(k*1.22,.39,1.055,.04,.047,3.34,iron)
  }
  flush(car);
  const cars=[car.clone(),car.clone(),car.clone(),car.clone()];
  // The wheelsets have their own track frame. The saloon rocks slightly above
  // them, while the journals, coil springs and dampers stay with the bogies.
  // Two instanced batches cover the entire train, including the last car.
  function rollingStock(){
    const radius=870,turns=2160,tread=radius/turns,rail=.755,level=3.207-3.2;
    const wheelMaterial=paint.clone();
    wheelMaterial.customProgramCacheKey=()=> '4604-wheelsets-v1';
    wheelMaterial.onBeforeCompile=(shader,renderer)=>{
      paint.onBeforeCompile(shader,renderer);
      // Keep the local sheet coordinates from the enamel finish, but take
      // the environment probe and eye direction at the spun wheel's position.
      shader.vertexShader=shader.vertexShader.replace(
        'railWorld=(modelMatrix*vec4(transformed,1.)).xyz;',
        'railWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
      if(!shader.fragmentShader.includes('railLocalNormal'))return;
      shader.uniforms.wheelLettering={value:atlas};
      shader.fragmentShader='uniform sampler2D wheelLettering;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        // Fine turned rings, warm oil around the boss, and a worn inspection
        // stripe on the outboard face. All three stay locked to axle angle.
        if(fade>.08){
          vec2 spoke=railLocal.yz;
          float d=length(spoke),outside=smoothstep(.751,.777,abs(railLocal.x));
          float aa=clamp(fwidth(d),.00045,.051);
          float lathe=(1.-smoothstep(.0008,.005,aa))*sin(d*983.+.37*sin(47.*d));
          float machining=(1.-smoothstep(.0017,.009,aa))*sin(d*385.+1.76);
          float contact=smoothstep(.39,.402,d)*smoothstep(.68,.704,abs(railLocal.x));
          float gasket=abs(d-.172);
          float oil=1.-smoothstep(.013,.091,gasket+.041*macro);
          vec3 film=mix(vec3(1.),vec3(.65,.477,.32),oil);
          film*=1.+(.064*lathe+.073*machining)*outside;
          film*=1.-.156*(1.-smoothstep(.003,.014,abs(d-.313)));
          film*=1.+contact*(.12+.082*sin(483.*railLocal.x)*(1.-smoothstep(.002,.008,aa)));
          float edgeMark=1.-smoothstep(.011,.014+aa,abs(spoke.y-.124*spoke.x+.043));
          float band=smoothstep(.297,.302+aa,spoke.x)*(1.-smoothstep(.38,.384+aa,spoke.x));
          float stripe=edgeMark*band*outside*clamp(.78+.52*dirt,.15,.957);
          // The rail scours a bright narrow surface. Pitting sits outside
          // the running band, with a softer mark on the recessed web.
          float run=abs(railLocal.x)-.737;
          float scoured=contact*(1.-smoothstep(.026,.052,abs(run)));
          float chamfer=smoothstep(.382,.389,d)*(1.-smoothstep(.392,.399,d))*outside;
          float skyReturn=clamp(.95+.18*duskValue-.861*darkness-.071*rainLevel,.108,1.15);
          vec2 millBand=vec2(railLocal.x*8.5,spoke.x+.632*spoke.y);
          float scratch=texture2D(railMill,millBand.yx).g-.59;
          vec2 cell=spoke*3.25+railLocal.xx*.73;
          vec2 pitting=texture2D(railSmut,cell).rg;
          float rust=smoothstep(.135,.412,pitting.g)*(1.-scoured);
          float shoulder=1.-smoothstep(.001,.004+aa,min(abs(d-.319),abs(d-.374)));
          float tooth=(railTex(floor(spoke*956.))-.5)*(1.-smoothstep(.001,.004,aa));
          float patina=clamp(.071+1.92*scratch+.16*tooth,.0,.58);
          film*=mix(vec3(1.),vec3(1.45,.854,.514),rust);
          outgoingLight*=mix(vec3(1.),film*(.87+.26*patina),fade);
          vec3 worn=vec3(.061,.074,.081)*(1.+1.12*humidity+3.24*scratch)
             *(.083+.94*scoured+.43*chamfer+.088*outside*shoulder);
          vec3 edgeLight=vec3(.14,.11,.064)*(1.-.45*rust)*shoulder*outside*(.16+.382*edge);
          // The four digits use the existing plate print, aligning with the
          // turned face. One serial on each wheel, opposite its witness mark.
          vec2 letters=vec2(.5-spoke.y*sign(railLocal.x)*9.86,(spoke.x+.349)*33.2+.5);
          float serial=0.;
          if(abs(letters.x-.5)<.482&&abs(letters.y-.5)<.48&&outside>.9){
             vec2 st=vec2(.5,1.)+vec2(.245117*letters.x,.18554*(letters.y-1.));
             serial=texture2D(wheelLettering,st).a*(1.-smoothstep(.002,.009,aa));
          }
          stripe*=clamp(1.127-pitting.r*1.42+.31*tooth,.069,1.);
          outgoingLight+=fade*skyReturn*(worn+edgeLight+vec3(.201,.151,.087)*(stripe+.574*serial));
        }
        #include <opaque_fragment>`);
    };
    // A continuous turned profile from the shaft to the flange, running
    // surface, dish and shoulder. Positive x points towards the outer rail.
    function wheelGeometry(near){
      const pos=[],norm=[],tint=[],grade=[],index=[],count=near?56:22;
      const soot=0x3e3938,scale=0x594639,web=0x614e41,burnished=0xb6bcc1;
      for(const d of [-1,1]){
        const r=tread+d*rail/turns;
        const profile=near?[
          [0,.088,0x41404a,.61],[.534,.088,soot,.51],[.572,.131,scale,.56],
          [.647,.139,soot,.47],[.677,.172,web,.54],[.681,.186,scale,.55],
          [.684,.295,scale,.55],[.676,.301,0x9d8c6d,.61],[.652,.305,soot,.4],
          [.644,.311,0xbeb4a5,.71],[.644,.395,0x67584b,.53],
          [.644,r+.019,0x69574b,.57],[.651,r+.024,0x938270,.67],
          [.665,r+.024,0x86776b,.68],[.673,r+.021,0xb1a597,.77],
          [.682,r+.005,0xaba69f,.79],[.689,r+.0004,0x979b9e,.77],
          [.7,r,burnished,.96],[.779,r,0xb1b9bb,.98],
          [.789,r-.002,0x97999c,.91],[.798,r-.01,0x797979,.85],
          [.8,r-.018,0x997f69,.68],[.8,.37,0x867369,.673],[.8,.331,web,.55],[.8,.321,web,.55],
          [.797,.317,0xad9883,.71],[.789,.314,0x41372e,.51],
          [.759,.296,scale,.48],[.754,.29,0x5e4a34,.57],[.754,.214,0x514032,.53],
          [.767,.17,0x433932,.52],[.791,.157,0x655748,.61],
          [.837,.149,0x524337,.44],[.844,.138,0x92887d,.73],
          [.844,.106,soot,.54],[1.058,.106,0x625f5b,.66]
        ]:[
          [0,.103,soot,.52],[.648,.103,scale,.53],[.648,r+.017,0x705f53,.61],
          [.674,r+.017,0x70675e,.67],[.69,r,burnished,.96],[.791,r,burnished,.96],
          [.797,.381,0x8f7765,.69],[.797,.317,web,.56],[.755,.284,scale,.49],
          [.799,.12,soot,.41],[1.058,.106,0x615c59,.56]
        ];
        const start=pos.length/3;
        for(let j=0;j<profile.length;j++){
          const [x,b,color,g]=profile[j],rgb=new T.Color(color);
          const prev=profile[Math.max(0,j-1)],next=profile[Math.min(j+1,profile.length-1)];
          const a=Math.atan2(b-prev[1],x-prev[0]),c=Math.atan2(next[1]-b,next[0]-x);
          const m=!j?c:j===profile.length-1?a:(a+c)*.5;
          for(let k=0;k<count;k++){
            const angle=2*PI*k/count,co=Math.cos(angle),si=Math.sin(angle);
            const weathering=1+(.079*Math.cos(7*angle+.56)+.173*Math.sin(3*angle+.29)+.091*Math.sin(11*angle))*(1.12-g);
            pos.push(d*x,b*co,b*si);
            norm.push(-d*Math.sin(m),Math.cos(m)*co,Math.cos(m)*si);
            tint.push(rgb.r*weathering,rgb.g*weathering,rgb.b*weathering);
            grade.push(g);
            if(j){
              const here=start+j*count+k,there=start+j*count+(k+1)%count;
              const A=here-count,B=there-count;
              if(d>0)index.push(A,B,here,B,there,here);
              else index.push(A,here,B,B,here,there);
            }
          }
        }
      }
      const geometry=new T.BufferGeometry();
      for(const [name,items,size] of [['position',pos,3],['normal',norm,3],['color',tint,3],['railGrade',grade,1]])
        geometry.setAttribute(name,new T.Float32BufferAttribute(items,size));
      geometry.setIndex(index);geometry.computeBoundingSphere();
      return geometry
    }
    const batches=[false,true].map(high=>{
      const m=new T.InstancedMesh(wheelGeometry(high),wheelMaterial,16);
      m.name=high?'蔚蓝之心 · 轮对近景':'蔚蓝之心 · 轮对远景';
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      m.boundingSphere=new T.Sphere(new V(-.8,level+tread,24.15),32.1);
      m.castShadow=m.receiveShadow=true;
      cars[0].add(m);
      return m
    });
    const wheelsets=[],tilt=new T.Matrix4().makeRotationZ(Math.atan(1/turns));
    for(let i=0;i<4;i++)for(const bogie of [-5.29,5.29])for(const carrier of [-1.03,1.03]){
      // A point on the tangent through the car centre would hang as much
      // as 23 mm outside the arc. Place the tyre directly on the rail instead.
      const angle=-i*pitch/radius-Math.asin((bogie+carrier)/radius);
      const x=radius*(Math.cos(angle)-1),z=-radius*Math.sin(angle);
      const frame=new T.Matrix4().makeRotationY(angle).multiply(tilt).setPosition(x,level+tread,z);
      wheelsets.push({frame,x,z,offset:angle*turns,near:false})
    }
    const spin=new T.Matrix4(),axlePose=new T.Matrix4(),eye=new V(),up=new V(0,1,0);
    function roll(cam){
      const lead=cars[0],travel=env?.userData?.travelPosition??lead.parent?.userData?.travelPosition??(lead.rotation.y*radius);
      const phase=-travel/tread;
      if(cam)eye.copy(cam.position).sub(lead.position).applyAxisAngle(up,-lead.rotation.y);
      // Reserve the finer turning profile for lenses close enough to read
      // its rim and hub. A narrow lens can resolve these from further away.
      const detail=cam?Math.min(26,Math.max(10.5,6.1/Math.tan(cam.fov*PI/360))):0;
      for(const m of batches){m.count=0;m.rotation.z=-lead.rotation.z}
      for(const axle of wheelsets){
        const dx=eye.x-axle.x,dz=eye.z-axle.z;
        const threshold=detail*(axle.near?1.19:1);
        axle.near=!cam||dx*dx+dz*dz+eye.y*eye.y<threshold*threshold;
        const m=batches[axle.near?1:0];
        spin.makeRotationX(phase-axle.offset);
        m.setMatrixAt(m.count++,axlePose.multiplyMatrices(axle.frame,spin))
      }
      for(const m of batches){
        m.visible=m.count>0;
        if(m.visible)m.instanceMatrix.needsUpdate=true
      }
    }
    roll();
    return roll
  }
  const rollWheelsets=rollingStock();
  // Cast number plates, edge guards and capacity lettering. Keep hardware
  // clear of the sliding door's lateral travel along the outside face.
  for(const [i,c] of cars.entries()){
    for(const s of [-1,1])local(s*1.54,0,0,s*H,()=>{
      for(const k of [-1,1]){
        const x=k*3.85;
        plaque(x,2.856,.032,.176,.177,.019,iron);
        decal(x,2.856,.034,.163,.161,carPlate[i],.015);
        plaque(k*6.674,1.11,.023,.513,.172,.012,steel);
        decal(k*6.674,1.11,.026,.497,.154,capacity[i],.009);
        for(const d of [-1,1])for(const h of [-1,1]){
          disk(x+.091*d,2.861+h*.123,.027,.006,.007,steel,paint,6)
        }
      }
    });
    flush(c)
  }
  // Near-camera detail follows the engineering stack-up. The journal lid
  // sits over the bearing, the bearing inside the frame, the frame rides
  // on coils and a diagonal damper. Conduits follow the reservoir saddles.
  const service=new T.Group();
  service.name='蔚蓝之心 · 走行部和车顶检修件';
  function spring(x,y,z,r,h){
    const path=[];
    for(let i=0;i<=54;i++){
      const a=i*10*PI/54;
      path.push(new V(x+r*Math.cos(a),y+h*i/54,z+r*Math.sin(a)))
    }
    stamp(new T.TubeGeometry(new T.CatmullRomCurve3(path),48,.015,5,false),new T.Matrix4(),iron,paint)
  }
  function conduit(points,r,col,segments=18){
    const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
    stamp(new T.TubeGeometry(path,segments,r,6,false),new T.Matrix4(),col,paint)
  }
  for(const s of [-1,1]){
    local(s*1.289,0,0,s*H,()=>{
      for(const centre of [-5.29,5.29]){
        box(centre,.773,-.005,3.39,.093,.187,blue);
        box(centre,.812,.072,3.39,.025,.026,iron);
        box(centre,.377,.059,1.59,.052,.068,iron);
        for(const d of [-1,1]){
          const x=centre+d*1.03,y=.421;
          plaque(x,.487,.039,.467,.369,.073,deep);
          box(x,.644,.05,.472,.062,.054,blue);
          disk(x,y,.067,.159,.071,blue,paint,16);
          disk(x,y,.108,.125,.04,iron,paint,16);
          disk(x,y,.135,.081,.03,blue,paint,16);
          disk(x,y,.154,.052,.015,0x2e3b43,paint,8);
          disk(x,y,.163,.029,.018,0xb6854d,paint,6);
          for(let i=0;i<6;i++){
            const u=x+.099*Math.cos(PI*i/3),v=y+.099*Math.sin(PI*i/3);
            disk(u,v,.14,.013,.023,steel,paint,6)
          }
          const u=centre+d*.53;
          box(u,.711,.029,.302,.035,.186,iron);
          box(u,.43,.05,.255,.068,.216,blue);
          spring(u,.471,.096,.091,.218);
          box(u,.469,.098,.228,.023,.152,iron);
          box(u,.68,.092,.226,.022,.162,iron);
          rod([x-d*.16,.378,.118],[x-d*.631,.722,.118],.022,steel);
          rod([x-d*.178,.394,.118],[x-d*.412,.567,.118],.047,deep);
          rod([x-d*.391,.551,.118],[x-d*.434,.583,.118],.051,iron);
          for(const [a,b] of [[x-d*.16,.378],[x-d*.632,.722]]){
            disk(a,b,.117,.058,.098,blue,paint,10);disk(a,b,.172,.026,.034,steel,paint,6)
          }
          rod([x+d*.287,.285,.007],[x+d*.306,.729,.007],.016,iron);
          rod([x+d*.186,.293,.015],[x+d*.306,.293,.015],.019,iron);
          box(x+d*.293,.473,-.001,.074,.192,.084,blue)
        }
        // A low return pipe, the two flexible bonding leads and fasteners
        // remain on the suspension when the axle turns beneath the journal.
        rod([centre-.69,.336,.043],[centre+.69,.336,.043],.012,0x746b56,paint,8);
        for(const d of [-1,1]){
          const u=centre+d*.614;
          conduit([[u,.335,.043],[u+d*.091,.319,.057],[u+d*.173,.282,.066],
                   [u+d*.239,.278,.072],[u+d*.311,.31,.097]],.0085,night,9);
          for(const x of [centre+d*.221,centre+d*.582]){
             box(x,.357,.052,.029,.076,.031,iron);
             disk(x,.373,.095,.013,.019,0xb7936a,paint,6)
          }
        }
        plaque(centre,.571,.043,.551,.259,.019,0x283440);
        plaque(centre,.57,.048,.438,.157,.01,iron);
        for(let i=-2;i<=2;i++)plaque(centre,.568+i*.026,.052,.394,.012,0,deep);
        for(let i=-5;i<=5;i++)disk(centre+i*.301,.766,.088,.013,.021,steel,paint,6)
      }
      box(0,.857,.106,14.65,.101,.033,0x193044);
      for(let x=-7.2;x<7.26;x+=.26)plaque(x,.857,.126,.015,.015,.006,iron);
      for(let j=-1;j<=1;j++)rod([-3.731,.617+j*.071,.018],[3.73,.617+j*.071,.018],.018,j===-1?iron:blue);
      for(let i=-4;i<=4;i++)box(i*.842,.622,.043,.041,.246,.049,iron);
      for(let i=-1;i<=1;i++){
        const x=s*(2.271+i*.892);
        for(const side of [-1,1])disk(x+side*.186,.613,.052,.024,.033,0x996b39,paint,6)
      }
    });
    conduit([[s*.782,.563,-3.45],[s*1.112,.565,-3.571],[s*1.162,.546,-2.815],
      [s*1.16,.555,-.835],[s*1.149,.666,-.513]],.032,iron);
    for(const z of [-2.97,-1.436])rod([s*1.041,.548,z],[s*1.201,.548,z],.063,blue);
    for(let j=0;j<8;j++){
      const z=-.57+j*.42;
      box(s*1.192,.396,z,.033,.036,.357,iron);
      box(s*1.192,.79,z,.033,.036,.357,iron);
      for(let i=-3;i<=3;i++)box(s*1.207,.571+i*.033,z,.026,.016,.286,blue);
    }
  }
  // Vent-grille rings, intake filters, cross straps and insulated cables.
  const meshRings=new Map();
  function grille(x,z,r){
    onTop(x,4.256,z,0,()=>{
      disk(0,0,.004,r+.036,.011,blue,paint,32);
      disk(0,0,.011,r+.026,.01,steel,paint,32);
      disk(0,0,.017,r,.009,night,paint,32);
      for(let j=0;j<9;j++){
        const a=2*PI*j/9;
        const p=(ang,d,h)=>[d*Math.cos(ang),d*Math.sin(ang),h];
        patch([p(a,.068,.024),p(a+.092,r*.96,.024),p(a+.439,r*.945,.032),p(a+.282,.075,.032)],iron)
      }
      disk(0,0,.028,.071,.017,blue,paint,12);
      disk(0,0,.039,.046,.011,iron,paint,12);
      disk(0,0,.046,.018,.011,steel,paint,6);
      for(let j=2;j<=5;j++){
        if(!meshRings.has(j))meshRings.set(j,new T.TorusGeometry(j*r/5,.006,3,28));
        stamp(meshRings.get(j),new T.Matrix4().makeTranslation(0,0,.045),j===5?steel:blue,paint)
      }
      for(let j=0;j<3;j++){
        const a=PI*j/3;
        rod([r*Math.cos(a),r*Math.sin(a),.048],[-r*Math.cos(a),-r*Math.sin(a),.048],.008,blue,paint,5)
      }
    })
  }
  for(const z of [-3.25,-1.29,1.29,3.25]){
    for(const k of [-1,1]){
      grille(k*.338,z+.112,.261);
      box(k*.718,4.167,z,.049,.033,1.162,iron);
      for(let i=-3;i<=3;i++)box(k*.714,4.112,z+.151*i,.036,.094,.032,iron);
      for(let j=-2;j<=2;j++)rod([k*.698,4.249,z+.26*j],[k*.698,4.267,z+.26*j],.015,iron,paint,6)
    }
    box(0,4.262,z-.419,1.244,.017,.297,deep);
    for(let i=-5;i<=5;i++)box(0,4.277,z-.419+i*.025,1.228,.022,.012,iron,paint,0,-.23);
    for(let k=-2;k<=2;k++)box(.257*k,4.292,z-.419,.013,.013,.273,steel);
    for(const d of [-1,1]){
      box(d*.638,4.269,z+.381,.068,.023,.329,iron);
      for(const h of [-1,1])rod([d*.64,4.275,z+.381+h*.127],[d*.64,4.296,z+.381+h*.127],.014,steel,paint,6)
    }
  }
  for(let s of [-1,1]){
    rod([s*.91,4.018,-7.21],[s*.91,4.018,7.21],.027,blue);
    rod([s*.99,4.039,-7.21],[s*.99,4.039,7.21],.018,iron);
    for(let j=-7;j<=7;j++){
      const z=j*.971;
      box(s*.929,4.05,z,.231,.017,.056,iron);
      box(s*.811,4.026,z,.036,.053,.069,steel);
      for(let k=1;k<5;k++)rod([s*1.253,3.958,z+k*.194],[s*1.256,3.97,z+k*.194],.011,iron,paint,5)
    }
    for(const z of [-6.78,6.78]){
      box(s*.303,4.188,z,.037,.022,.574,iron);
      box(s*.467,4.188,z,.049,.021,.574,steel);
      for(const d of [-1,1]){
        rod([s*.303,4.2,z+d*.152],[s*.303,4.226,z+d*.152],.016,blue,paint,6);
        box(s*.39,4.221,z+d*.152,.193,.012,.016,blue);
        rod([s*.466,4.2,z+d*.152],[s*.466,4.226,z+d*.152],.016,blue,paint,6)
      }
    }
  }
  flush(service);
  const gear=cars.map(c=>{let extra=service.clone();c.add(extra);return extra});
  // Paired, outward-opening sliding leaves. The two vestibules in each
  // carriage share a pair of motion groups, so the artwork is only baked once.
  const leaves=[],footboards=[],signals=[];
  const arrivalLamp=new T.MeshBasicMaterial({color:0x59fcee});
  for(const d of [-1,1]){
    const sash=new T.Group();
    sash.name=d<0?'月台侧 · 前门扇':'月台侧 · 后门扇';
    local(-1.54,0,0,-H,()=>{
      for(const k of [-1,1]){
        const x=k*vestibule+d*.382;
        // Green lacquer and the inner brass return move with the sash.
        box(x,1.76,.032,.761,.948,.072,sapphire);
        box(x,2.14,.071,.759,.19,.013,porcelain);
        box(x,1.898,.073,.759,.047,.024,cyan,unlit);
        box(x,1.964,.074,.759,.024,.022,porcelain);
        box(x,1.345,.071,.759,.082,.021,marine);
        box(x,1.298,.079,.759,.022,.018,pale);
        box(x,3.212,.032,.761,.118,.072,porcelain);
        for(const j of [-1,1]){
          box(x+j*.319,2.695,.032,.123,.922,.072,porcelain);
          box(x+j*.319,2.692,-.011,.123,.948,.018,0x174d5e);
          box(x+j*.267,2.697,-.027,.018,.915,.026,gold);
        }
        windowPane(x,2.694,.07,.499,.927,.068);
        box(x-d*.374,2.279,.026,.016,1.982,.106,deep);
        box(x-d*.273,1.731,.087,.082,.331,.031,marine);
        rod([x-d*.273,1.60,.118],[x-d*.273,1.86,.118],.015,steel);
        for(const y of [1.61,1.85])box(x-d*.273,y,.107,.055,.026,.036,pale);
        box(x,1.759,-.017,.739,.94,.024,0x145663);
        box(x,1.736,-.032,.612,.674,.016,0x368485);
        box(x,1.736,-.045,.548,.608,.018,0x12666a);
        box(x,2.19,-.02,.736,.093,.033,0x125464);
        box(x,3.212,-.02,.74,.118,.033,0x125464);
        for(const y of [2.226,3.165])box(x,y,-.034,.528,.02,.019,gold);
        box(x-d*.262,1.867,-.056,.082,.329,.023,0x10394a);
        rod([x-d*.262,1.753,-.087],[x-d*.262,1.98,-.087],.013,gold);
        for(const y of [1.76,1.974])box(x-d*.262,y,-.071,.037,.023,.044,gold);
        box(x-d*.262,2.062,-.063,.07,.026,.012,0xffb046,unlit);
        decal(x,2.132,.081,.297,.058,mobility);
        plaque(x,1.333,.088,.552,.047,.009,iron);
        for(let i=-4;i<=4;i++)plaque(x+i*.053,1.334,.091,.026,.005,0,deep);
        for(const h of [-1,1]){
          disk(x+h*.259,1.336,.091,.007,.007,steel,paint,6);
          disk(x-d*.273,1.733+h*.118,.131,.018,.009,iron,paint,10)
        }
        local(x,0,0,PI,()=>decal(0,2.121,.038,.248,.052,warning))
      }
    });
    flush(sash);
    for(const c of cars){
      const panel=sash.clone();
      c.add(panel);leaves.push({panel,d})
    }
  }
  const stepBoard=new T.Group(),lightBar=new T.Group();
  stepBoard.name='月台踏板';lightBar.name='侧门指示灯';
  for(const k of [-1,1]){
    const z=k*vestibule;
    box(-1.31,1.049,z,.424,.079,1.442,iron);
    box(-1.32,1.093,z,.414,.014,1.415,steel);
    box(-1.496,1.103,z,.063,.012,1.407,gold);
    for(let u=0;u<4;u++)box(-1.405+u*.071,1.108,z,.023,.012,1.322,deep)
  }
  flush(stepBoard);
  for(const k of [-1,1]){
    box(-1.665,3.458,k*vestibule,.014,.046,.734,pale,arrivalLamp);
    box(-1.229,3.304,k*vestibule,.016,.044,.692,pale,arrivalLamp)
  }
  flush(lightBar);
  for(const c of cars){
    const board=stepBoard.clone(),lamp=lightBar.clone();
    board.visible=lamp.visible=false;
    c.add(board,lamp);footboards.push(board);signals.push(lamp)
  }
  const lead=new T.Group(), tail=new T.Group(), end=new T.Group();
  // Hollow inter-car bellows. The two halves overlap slightly through turns.
  for(const d of [-1,1]){
    box(d*.938,2.68,7.65,.806,1.571,.19,porcelain);
    box(d*.673,2.32,7.86,.25,2.52,.471,night)
  }
  box(0,3.467,7.86,1.12,.218,.471,night);
  box(0,1.145,7.86,1.12,.19,.471,night);
  for(let k=0;k<3;k++){
    const z=7.819+k*.102;
    for(const d of [-1,1])box(d*.787,2.31,z,.121,2.583,.077,blue);
    box(0,3.544,z,1.54,.118,.077,blue);
    box(0,1.077,z,1.54,.118,.077,blue)
  }
  box(0,.764,7.821,.46,.262,.661,deep);flush(end);
  for(let j=0;j<4;j++){
    if(j!==3)cars[j].add(end.clone());
    if(j!==0){let o=end.clone();o.rotation.y=PI;cars[j].add(o)}
  }
  // Pressed glass face of the sealed beam. Individual flutes bend the
  // reflected highlight and reveal the tungsten cup behind the crystal.
  const crystal=new T.ShaderMaterial({
    vertexColors:true,
    uniforms:{night:glassMat.uniforms.moonlight,dusk:glassMat.uniforms.sunset},
    vertexShader:`
      varying vec2 plate;varying vec3 eye,colorIn;
      void main(){
        plate=uv*2.-1.;colorIn=color;
        vec4 world=modelMatrix*vec4(position,1.);
        eye=(cameraPosition-world.xyz)*mat3(modelMatrix);
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec2 plate;varying vec3 eye,colorIn;
      uniform float night,dusk;
      void main(){
        float r=length(plate);
        float ring=1.-smoothstep(.014,.034,abs(r-.862));
        float ridge=cos(plate.x*87.+plate.y*plate.x*.76)+.42*cos(plate.y*48.);
        vec3 reflector=normalize(vec3(plate*.58+vec2(ridge*.072,0.),1.));
        vec3 view=normalize(eye);
        vec3 reflected=reflect(-view,reflector);
        float band=smoothstep(.16,.25,reflected.y);
        float highlight=pow(max(0.,dot(reflected,normalize(vec3(-.35,.581,.71)))),81.);
        float lip=1.-smoothstep(.789,1.019,r);
        float grooves=.85+.116*ridge+.069*cos(r*96.);
        float spot=pow(max(0.,1.-r),3.);
        float power=mix(.398,.859,max(night,dusk));
        if(colorIn.g<.15)power=mix(.25,.72,max(night,dusk));
        vec3 light=colorIn*grooves*(power+spot*2.691+.23*ring)*lip;
        light+=vec3(.42,.66,.88)*(.16*band+.92*highlight)*(.96-.61*night);
        light+=vec3(.185,.243,.287)*ring*(1.-.63*night);
        gl_FragColor=vec4(light,1.);
        #include <colorspace_fragment>
      }`
  });
  function beam(k,front,marker){
    const x=k*(marker?1.083:1.066),y=marker?1.232:1.609,r=marker?.074:.146;
    const trim=marker?.022:.041;
    const z=marker?7.835:7.875;
    disk(x,y,(7.783+z)*.5,r+trim+.026,z-7.783,marine,paint,28);
    disk(x,y,z-.023,r+trim+.014,.043,iron,paint,28);
    disk(x,y,z,r+trim,.029,steel,paint,36);
    disk(x,y,z+.013,r+trim*.71,.016,blue,paint,36);
    disk(x,y,z+.023,r+trim*.54,.016,0xe8e5d7,paint,36);
    disk(x,y,z+.034,r+trim*.36,.014,night,paint,36);
    plaque(x,y,z+.043,r*2,r*2,r,marker?(front?0xbc1510:0xff2021):(front?0xfff0be:0xff3211),crystal);
    for(let i=-1;i<=1;i+=2){
      const a=x+i*(r+trim*.56);
      disk(a,y,z+.03,.009,.013,steel,paint,8);
      box(a,y,z+.037,.012,.002,.002,blue)
    }
  }
  const sweepers=[];
  function cabWipers(set){
    for(const k of [-1,1]){
      const arm=new T.Group();
      arm.position.set(k*1.113,2.036,7.819);
      disk(0,0,.003,.049,.063,blue,paint,20);
      disk(0,0,.034,.03,.024,steel,paint,12);
      disk(0,0,.05,.019,.016,iron,paint,6);
      box(-k*.095,0,.023,.177,.045,.023,deep);
      box(-k*.095,.011,.035,.173,.004,.003,iron);
      rod([-k*.126,0,.022],[-k*.566,0,.012],.012,night);
      rod([-k*.127,.006,.026],[-k*.569,.006,.019],.003,iron);
      box(-k*.589,0,.01,.129,.033,.043,blue);
      disk(-k*.589,0,.035,.012,.008,steel,paint,6);
      rod([-k*.605,0,0],[-k*.373,0,-.018],.008,night);
      rod([-k*.605,0,0],[-k*.831,0,-.018],.008,night);
      box(-k*.607,0,-.034,.873,.019,.018,night);
      box(-k*.607,.009,-.025,.866,.003,.003,blue);
      for(let j=0;j<4;j++)box(-k*(.295+j*.213),0,-.026,.026,.023,.022,deep);
      flush(arm);set.add(arm);sweepers.push({arm,k})
    }
  }
  // Both cab faces have genuine wraparound glazing.
  for(const [set,front] of [[lead,true],[tail,false]]){
    box(0,1.623,7.722,1.07,.794,.116,cobalt);
    box(0,2.033,7.722,1.07,.044,.116,porcelain);
    for(let s of [-1,1]){
      plaque(s*1.27,2.715,7.771,.071,1.39,0,porcelain);
      for(let y of [2.074,3.373])plaque(s*1.224,y,7.772,.153,.106,0,porcelain)
    }
    windowPane(0,2.729,7.776,2.569,1.347,.128);
    box(0,3.613,7.755,1.556,.36,.186,marine);
    plaque(0,3.611,7.859,1.498,.31,.045,pale);
    decal(0,3.61,7.874,1.448,.287,sign,.029);
    box(0,1.907,7.782,2.62,.046,.029,cyan,unlit);
    box(0,1.813,7.782,2.61,.122,.018,sapphire);
    box(0,1.183,7.782,2.61,.195,.018,marine);
    box(0,1.315,7.782,2.61,.066,.019,sapphire);
    box(0,1.36,7.782,2.61,.024,.024,cyan,unlit);
    box(0,1.069,7.773,2.62,.076,.069,marine);
    for(const k of [-1,1]){
      for(const j of [1,2,3,4,5]){
        plaque(k*.247*j,1.039,7.813,.025,.025,.012,deep);
        plaque(k*.247*j,1.044,7.816,.017,.017,.008,steel)
      }
      for(let y of [1.219,1.868]){
        disk(k*1.227,y,7.801,.018,.013,steel,paint,8)
      }
      box(k*1.041,3.597,7.802,.459,.056,.038,marine);
      box(k*1.041,3.599,7.827,.412,.027,.02,cyan,unlit);
      box(k*.49,1.27,7.81,.236,.027,.055,marine);
      box(k*.49,1.29,7.849,.242,.029,.038,steel);
      beam(k,front,false);beam(k,front,true);
      for(let j=0;j<3;j++)box(k*(.545-j*.03),1.525+j*.071,7.806,.409+j*.085,.035,.032,j===1?gold:porcelain,unlit,k*.106);
      box(k*.694,.855,7.762,1.105,.126,.28,blue);
      box(k*.804,.655,7.704,.826,.331,.16,iron,paint,0,-.27);
      box(k*.798,.495,7.653,.826,.066,.176,blue);
      disk(k*1.113,2.036,7.799,.062,.047,night,paint,16)
    }
    disk(0,1.605,7.826,.392,.097,cyan,unlit,40);
    disk(0,1.605,7.857,.378,.047,deep,paint,40);
    decal(0,1.605,7.885,.742,.742,emblem,.371);
    // A rolled lip protects the enamel insert. Keep the number below it
    // on a separate, narrow riveted plate, clear of the lower arc.
    stamp(new T.TorusGeometry(.367,.0068,6,64),new T.Matrix4().makeTranslation(0,1.605,7.886),gold,paint);
    box(0,1.115,7.806,.418,.149,.035,deep);
    plaque(0,1.115,7.825,.445,.159,.019,gold);
    plaque(0,1.115,7.828,.434,.148,.015,marine);
    decal(0,1.115,7.831,.393,.141,number);
    for(const d of [-1,1]){
      disk(d*.193,1.115,7.832,.011,.006,deep,paint,12);
      disk(d*.193,1.115,7.837,.007,.005,steel,paint,8)
    }
    // Drawgear under the twin lamps and hand-shaped rubber air hoses.
    box(0,.704,7.875,.456,.331,.48,night);
    box(0,.71,8.052,.401,.236,.145,iron);
    box(0,.705,8.128,.325,.175,.049,deep);
    box(0,.709,8.146,.232,.134,.038,night);
    for(let k of [-1,1]){
      box(k*.118,.716,8.154,.087,.147,.041,iron);
      box(k*.089,.756,8.168,.087,.062,.021,blue);
      box(k*.301,.716,7.956,.023,.224,.122,steel);
      rod([k*.163,.743,7.93],[k*.351,.743,7.932],.043,iron);
      for(let i=-2;i<=2;i++){
        const x=k*(.828+i*.14);
        box(x,.659,7.748,.081,.278,.111,blue,paint,0,-.27);
        plaque(x,.652,7.853,.014,.045,.006,iron)
      }
      for(let x of [.405,.754,1.1]){
        disk(k*x,.865,7.914,.035,.02,iron,paint,8);
        disk(k*x,.865,7.927,.018,.015,steel,paint,6)
      }
      disk(k*.354,.918,7.922,.065,.093,blue,paint,12);
      disk(k*.354,.918,7.976,.054,.064,iron,paint,12);
      conduit([[k*.354,.918,7.991],[k*.375,.897,8.032],[k*.419,.611,8.052],[k*.55,.494,8.036],[k*.637,.527,8.016],[k*.719,.68,7.946]],.024,night);
      rod([k*.666,.609,7.982],[k*.717,.704,7.944],.043,iron,paint,8);
      rod([k*.675,.636,7.979],[k*.693,.656,7.973],.046,k<0?0xa54531:0xf1ae3c,paint,8);
      box(k*1.211,1.084,7.839,.061,.074,.034,iron);
      box(k*1.22,1.233,7.827,.1,.024,.045,blue)
    }
    flush(set);cabWipers(set)
  }
  lead.rotation.y=PI;cars[0].add(lead);cars[3].add(tail);
  const pant=new T.Group();
  for(let k of [-1,1]){
    for(let s of [-1,1]){
      rod([k*.529,4.007,s*.73],[k*.529,4.262,s*.73],.063,blue);
      for(let j=0;j<3;j++)rod([k*.529,4.07+j*.06,s*.73],[k*.529,4.099+j*.06,s*.73],.097,porcelain);
      rod([k*.462,4.281,s*.217],[k*.462,4.733,s*1.125],.049,blue);
      rod([k*.462,4.733,s*1.125],[k*.402,5.176,s*.153],.038,blue)
    }
    rod([-.509,4.742,k*1.12],[.509,4.742,k*1.12],.047,blue);
    box(k*.52,4.261,0,.13,.095,1.81,deep);
    box(0,5.216,k*.148,1.842,.064,.064,deep);
    for(let s of [-1,1])rod([s*.921,5.216,k*.148],[s*1.147,5.07,k*.148],.024,blue);
    rod([k*.523,4.254,-.58],[k*.523,4.254,.58],.038,sapphire)
  }
  flush(pant);pant.position.z=-5.296;cars[1].add(pant);cars[2].add(pant.clone());
  // Pearl enamel, brushed metal and deep blue in the leading car.
  const alloy=0x315280,shadow=0x102448,fogBlue=0xb6cde3,brass=0xe8b969, enamel=0x112e60;
  box(0,1.145,-6.6,2.966,.128,2.218,alloy);
  for(let i=-7;i<=7;i++)box(i*.19,1.214,-6.6,.18,.019,2.067,i%2?shadow:alloy);
  box(0,3.53,-6.58,2.99,.105,2.26,0xe3f0fd);
  box(0,3.452,-6.132,1.58,.042,.237,brass);
  box(0,3.425,-6.132,1.51,.042,.186,porcelain,unlit);
  // The driver's seat is beside the through aisle. The sliding partition
  // belongs to the passenger fit-out so the door works from both sides.
  box(.817,2.034,-6.081,.646,.75,.159,enamel);
  // Fluted leather upholstery and warm brass piping echo the passenger room.
  box(.817,2.07,-6.166,.56,.612,.023,sea);
  for(const y of [1.823,1.974,2.125,2.276]){
    box(.817,y,-6.187,.488,.147,.042,0x176582);
    for(const d of [-1,1])box(.817+.243*d,y,-6.209,.008,.133,.005,0x3392a1)
  }
  for(const d of [-1,1]){
    box(.817+d*.303,2.037,-6.106,.042,.675,.158,alloy);
    box(.817+d*.301,2.39,-6.084,.021,.018,.156,brass);
  }
  box(.817,2.392,-6.164,.579,.016,.016,brass);
  // Rolled edge on the driver's cushion. The brass number above it is clear.
  for(const x of [.699,.935])rod([x,2.397,-6.119],[x,2.457,-6.119],.011,steel);
  const bolster=new T.SphereGeometry(1,22,12),vc=bolster.attributes.position;
  for(let n=0;n<vc.count;n++){
    const f=x=>Math.sign(x)*Math.pow(Math.abs(x),.48);
    vc.setXYZ(n,f(vc.getX(n)),f(vc.getY(n)),f(vc.getZ(n)))
  }
  bolster.computeVertexNormals();
  stamp(bolster,new T.Matrix4().makeScale(.216,.047,.065).setPosition(.817,2.464,-6.133),0x184b69,paint);
  for(const side of [-1,1]){
    const seam=(i)=>{
      const a=i*PI/8,curved=v=>Math.sign(v)*Math.pow(Math.abs(v),.48);
      return [.817+side*.145,2.464+.045*curved(Math.sin(a)),-6.133+.062*curved(Math.cos(a))]
    };
    for(let i=0;i<16;i++)rod(seam(i),seam(i+1),.002,0xc1905d,paint,4)
  }
  box(.817,1.701,-6.265,.615,.114,.514,sea);
  box(.817,1.448,-6.247,.184,.44,.202,iron);
  box(.817,1.267,-6.247,.434,.05,.41,shadow);
  for(const x of [.518,1.116]){
    box(x,1.856,-6.275,.053,.043,.429,alloy);
    box(x,1.882,-6.298,.061,.018,.368,0x267c91);
    box(x,1.856,-6.492,.052,.036,.012,brass);
    box(x,1.774,-6.315,.047,.179,.047,iron)
  }
  for(let s of [-1,1]){
    box(s*1.446,1.715,-6.56,.135,1.014,2.137,enamel);
    box(s*1.437,2.082,-6.56,.16,.07,2.127,alloy);
    box(s*1.433,2.674,-7.432,.119,1.215,.183,alloy);
    box(s*1.455,2.697,-5.812,.106,1.335,.162,alloy);
    box(s*1.447,2.707,-6.089,.034,1.24,.045,steel);
    box(s*1.463,3.337,-6.56,.143,.079,2.124,brass);
    box(s*1.436,3.418,-6.56,.153,.115,2.133,alloy);
    rod([s*1.334,1.72,-5.98],[s*1.334,3.425,-5.98],.032,brass);
    box(s*1.356,2.732,-7.551,.216,1.489,.188,shadow);
    box(s*1.316,2.728,-7.501,.144,1.485,.161,porcelain);
    box(s*1.234,2.727,-7.598,.031,1.394,.187,sapphire);
    box(s*1.267,2.718,-7.416,.017,1.366,.016,marine);
    for(let i=0;i<3;i++)box(s*1.267,2.292+.404*i,-7.405,.009,.351,.007,cyan,unlit);
    for(let j=0;j<5;j++)box(s*1.325,2.382+j*.031,-7.414,.069,.013,.016,deep);
    box(s*1.21,2.702,-7.648,.031,1.349,.119,deep);
    for(const y of [2.221,2.897,3.261])disk(s*1.324,y,-7.412,.017,.014,iron,paint,10)
  }
  box(0,3.454,-7.564,2.736,.171,.258,shadow);
  box(0,3.423,-7.479,2.686,.09,.167,porcelain);
  box(0,3.366,-7.592,2.567,.024,.152,cobalt);
  box(0,3.372,-7.511,2.528,.009,.012,cyan,unlit);
  box(0,3.341,-7.619,2.519,.032,.129,deep);
  for(let s of [-1,1]){
    rod([s*.058,3.432,-7.375],[s*1.152,3.432,-7.375],.036,steel,paint,16);
    for(let k of [.061,1.15])box(s*k,3.437,-7.405,.03,.116,.149,brass)
  }
  // Retain physical instrument surrounds and a paper route strip.
  box(0,1.475,-7.366,2.729,.78,.528,enamel);
  for(let s of [-1,1]){
    box(s*.907,1.986,-7.42,.971,.115,.61,shadow);
    box(s*.915,2.041,-7.413,.984,.052,.652,fogBlue);
    for(let j=0;j<2;j++)box(s*.911,2.067,-7.15-j*.361,.97,.001,.002,iron);
    box(s*.923,2.02,-7.084,.947,.009,.012,cyan,unlit);
    box(s*.922,1.97,-7.11,.963,.048,.04,sapphire);
    ao(s*1.332,2.068,-7.461,.36,.85);
    ao(s*.448,2.068,-7.422,.279,.703);
    for(let j=0;j<4;j++)ao(s*(.457+j*.28),2.068,-7.553,.727,.17)
  }
  box(0,2.071,-7.615,2.712,.039,.137,shadow);
  box(0,2.089,-7.628,2.612,.016,.095,steel);
  box(0,1.986,-7.438,.851,.365,.274,deep);
  box(0,2.011,-7.278,.829,.302,.058,enamel);
  box(0,1.865,-7.271,.844,.017,.064,sapphire);
  box(0,2.173,-7.414,.868,.023,.349,pale);
  box(0,2.156,-7.243,.841,.009,.016,cyan,unlit);
  box(0,2.186,-7.414,.849,.007,.336,alloy);
  for(let s of [-1,1]){
    for(let j of [1.902,2.128]){
      disk(s*.377,j,-7.248,.012,.013,brass,paint,12);
      box(s*.377,j,-7.239,.016,.003,.002,deep,paint,s*.631)
    }
  }
  ao(-.055,2.19,-7.425,.847,.33);
  onTop(-.082,2.193,-7.413,-.065,()=>{
    box(0,0,0,.578,.191,.005,porcelain);
    decal(0,0,.003,.575,.187,map);
    for(let j of [-1,1]){
      plaque(j*.093,0,.0035,.003,.186,0,0xaf8d65);
      plaque(j*.093+.003,0,.0036,.003,.186,0,porcelain)
    }
  });
  onTop(.241,2.198,-7.401,.283,()=>{
    box(0,0,0,.217,.121,.004,porcelain);
    decal(0,0,.0026,.216,.12,ticket)
  });
  // One live display behind a physical, double-lipped speedometer bezel.
  const face=document.createElement('canvas');face.width=768;face.height=256;
  const ctx=face.getContext('2d'),screenTex=new T.CanvasTexture(face);
  screenTex.colorSpace=T.SRGBColorSpace;screenTex.minFilter=T.LinearFilter;screenTex.generateMipmaps=false;
  const screen=new T.MeshBasicMaterial({map:screenTex});
  plaque(0,2.021,-7.24,.738,.269,.032,night);
  plaque(0,2.021,-7.23,.713,.238,.022,night,screen);
  for(const [r,w,col,z] of [[.122,.004,steel,-7.219],[.116,.002,brass,-7.216]]){
    const loop=new T.TorusGeometry(r,w,6,54);
    stamp(loop,new T.Matrix4().makeTranslation(0,2.021,z),col,paint);loop.dispose()
  }
  let lastTime=-1,lastDial=-1,speed=0;
  const prev=new V();
  function telemetry(t){
    const pos=cars[0].position;
    if(t>lastTime&&lastTime>=0){
      let v=3.6*pos.distanceTo(prev)/(t-lastTime);
      if(v<320)speed=v
    }
    lastTime=t;prev.copy(pos);
    if(!inner.visible||!currentRoom&&outerWall.visible||Math.abs(t-lastDial)<.085)return;
    lastDial=t;
    const ice='#64f6ff',soft='#86c6ff',sun='#ffce75';
    function text(str,x,y,size,col=white){
      ctx.fillStyle=col;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='bold '+size+'px Consolas,monospace';ctx.fillText(str,x,y)
    }
    function arc(x,y,r,a,b,w,color){
      ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,r,a,b);ctx.stroke()
    }
    function line(x,y,X,Y,w,color){
      ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()
    }
    ctx.fillStyle='#04142d';ctx.fillRect(0,0,768,256);
    for(let i=0;i<32;i++)line(24*i,0,24*i,256,1,'#143154');
    for(let i=0;i<12;i++)line(0,24*i,768,24*i,1,'#143154');
    arc(384,128,109,0,2*PI,4,'#41608e');
    let a=.737*PI,span=1.526*PI;
    arc(384,128,98,a,a+span,9,'#134886');
    arc(384,128,98,a,a+span*Math.min(speed/180,1),10,ice);
    for(let j=0;j<=36;j++){
      let angle=a+j*span/36;
      arc(384,128,84,angle-.012,angle+.012,j%3?7:13,j>30?sun:soft)
    }
    text(Math.round(speed).toString().padStart(3,'0'),384,126,74);
    text('km/h',384,185,29,ice);
    text('4604',622,58,56,sun);
    const heading=(Math.round(360-cars[0].rotation.y*180/PI)%360+360)%360;
    text(heading.toString().padStart(3,'0')+'°',622,178,41,white);
    line(520,124,736,124,3,soft);
    for(let j=-6;j<=6;j++){
      let x=628+16*j-((heading%5)-2)*3.2;
      line(x,113,x,j%3?135:144,4,ice)
    }
    line(628,100,628,128,6,sun);
    const az=t*1.21;
    for(let r of [29,59,90])arc(128,128,r,0,2*PI,3,r===90?ice:'#2873a1');
    for(let j=0;j<16;j++){let b=j*PI/8;arc(128,128,101,b-.021,b+.021,12,soft)}
    for(let j=0;j<12;j++)line(128,128,128+88*Math.cos(az-j*.057),128+88*Math.sin(az-j*.057),4,'rgba(70,218,255,'+(1-j/12)*.77+')');
    for(let j=0;j<4;j++){
      let b=j*PI/2+.26*Math.sin(t*.61),r=28+17*j;
      arc(128+r*Math.cos(b),128+r*Math.sin(b),4,0,PI*2,7,j?ice:sun)
    }
    screenTex.needsUpdate=true
  }
  // The control desk has stepped surrounds, replaceable label strips,
  // moving-contact slots and the tiny screws holding the appliance down.
  for(let s of [-1,1]){
    const x=s*.739;
    onTop(x,2.068,-7.162,0,()=>{
      plaque(0,0,0,.494,.052,.007,blue);
      decal(0,0,.002,.436,.037,maker);
      for(const d of [-1,1]){
        disk(d*.233,0,.004,.008,.006,steel,paint,8);
        box(d*.233,0,.007,.009,.002,.001,deep,paint,d*.58)
      }
    });
    for(const k of [-1,1]){
      box(s*(.738+k*.251),2.095,-7.369,.011,.023,s>0?.317:.231,iron);
      for(const d of [-1,1]){
        const depth=s>0?.144:.105;
        const y=s>0?2.108:2.104;
        onTop(s*(.738+k*.234),y,-7.367+d*depth,0,()=>{
          disk(0,0,.004,.007,.006,steel,paint,8);
          box(0,0,.008,.008,.0015,.001,night,paint,k*.47)
        })
      }
    }
    box(s*.484,2.032,-7.071,.012,.028,.016,iron);
    for(let i=-4;i<=4;i++){
      box(s*(.807+i*.058),2.055,-7.081,.038,.004,.014,blue)
    }
  }
  ao(-.777,2.069,-7.376,.809,.424);
  box(-.751,2.079,-7.363,.509,.039,.23,enamel);
  box(-.751,2.097,-7.367,.493,.011,.211,blue);
  for(let j=0;j<4;j++){
    let x=-.579-j*.111,col=j===0?0x92facd:j===1?gold:j===2?cyan:sapphire;
    box(x,2.104,-7.359,.087,.031,.081,deep);
    box(x,2.127,-7.359,.069,.027,.063,col,unlit);
    onTop(x,2.142,-7.359,0,()=>decal(0,0,.0003,.063,.013,controls[j]));
    box(x,2.131,-7.329,.065,.003,.006,blue);
    box(x,2.141,-7.379,.061,.002,.005,porcelain);
    box(x,2.105,-7.287,.061,.005,.015,steel);
    box(x,2.107,-7.427,.041,.011,.015,deep);
    box(x,2.114,-7.427,.032,.009,.008,col,unlit)
  }
  ao(.742,2.069,-7.397,.817,.558);
  box(.738,2.086,-7.368,.513,.046,.319,enamel);
  for(let j=0;j<5;j++){
    let x=.529+j*.104,z=-7.354-.037*Math.sin(j*5);
    box(x,2.121,-7.379,.047,.023,.181,deep);
    for(let i=-3;i<=3;i++)box(x+.034,2.112,-7.379+i*.024,.011,.007,.004,porcelain);
    box(x,2.147,z,.055,.036,.071,j%2?porcelain:steel);
    box(x,2.167,z,.049,.005,.007,blue);
    for(let k of [-1,1]){
      box(x+k*.025,2.126,-7.38,.003,.006,.178,iron);
      box(x,2.165,z+k*.017,.046,.006,.003,iron);
      box(x,2.131,-7.38+k*.08,.043,.004,.008,night)
    }
    box(x,2.119,-7.247,.052,.018,.022,night);
    box(x,2.13,-7.247,.037,.008,.011,j%2?cyan:0x8feab2,unlit)
  }
  rod([-.836,1.899,-7.119],[-.836,2.104,-7.084],.035,brass);
  rod([-.929,2.108,-7.084],[-.746,2.108,-7.084],.048,shadow,paint,16);
  for(let i=-10;i<=10;i++){
    let x=-.836+i*.00824;
    rod([x-.001,2.108,-7.084],[x+.001,2.108,-7.084],i%9===0?.052:.049, i%9===0?iron:night,paint,14)
  }
  for(let s of [-1,1]){
    const x=s*1.139;
    ao(x,2.069,-7.39,.362,.38);
    rod([x,2.069,-7.38],[x,2.093,-7.38],.11,deep,paint,24);
    rod([x,2.093,-7.38],[x,2.105,-7.38],.095,brass,paint,24);
    rod([x,2.105,-7.38],[x,2.121,-7.38],.076,night,paint,24);
    rod([x,2.121,-7.38],[x+.053*s,2.172,-7.383],.021,steel);
    rod([x+.053*s,2.172,-7.383],[x+.135*s,2.172,-7.383],.027,shadow,paint,16)
  }
  // The pivot is the centre of the rear trunnion. Its metal stem stays
  // attached to the ceiling while the head oscillates and the rotor spins.
  const ventilator=new T.Group(),guard=new T.Group(),rotor=new T.Group();
  ventilator.name='驾驶室 · 吊架转轴';
  guard.name='驾驶室 · 黄铜护圈';
  rotor.name='驾驶室 · 搪瓷扇叶';
  const axle=[-1.073,3.209,-6.066];
  const point=y=>[axle[0],y,axle[2]];
  rod(point(3.451),point(3.479),.068,enamel,paint,20);
  rod(point(3.445),point(3.455),.055,brass,paint,18);
  rod(axle,point(3.45),.014,alloy);
  for(const y of [3.233,3.428])rod(point(y),point(y+.014),.023,brass);
  box(-1.231,3.208,-5.915,.041,.113,.029,blue);
  disk(-1.231,3.224,-5.937,.013,.024,brass,paint,10);
  disk(-1.231,3.186,-5.937,.013,.024,porcelain,paint,10);
  flush(inner);
  const rim=(r,section,z,color,sides=32)=>{
    stamp(new T.TorusGeometry(r,section,5,sides),new T.Matrix4().makeTranslation(0,0,z),color,paint)
  };
  disk(0,0,-.112,.028,.028,brass,paint,16);
  disk(0,0,-.081,.053,.052,enamel,paint,20);
  disk(0,0,-.077,.054,.006,gold,paint,20);
  disk(0,0,-.046,.062,.021,alloy,paint,20);
  disk(0,0,-.035,.051,.006,iron,paint,16);
  disk(0,0,-.021,.011,.027,steel,paint,12);
  rim(.164,.005,.001,brass,44);
  rim(.16,.0025,-.019,alloy);
  rim(.159,.0028,.022,gold,44);
  rim(.125,.00165,.037,brass);
  rim(.086,.0016,.044,brass);
  rim(.045,.0016,.048,brass);
  // A shallow dome on either side leaves both the cap and the swept tips clear.
  for(let i=0;i<16;i++){
    const a=i*PI/8, at=(r,z)=>[r*Math.cos(a),r*Math.sin(a),z];
    rod(at(.022,.051),at(.125,.037),.00155,steel,paint,4);
    rod(at(.125,.037),at(.159,.022),.00155,steel,paint,4);
    rod(at(.159,.022),at(.164,.001),.00165,brass,paint,4);
    if(i%2)continue;
    rod(at(.164,.001),at(.16,-.019),.002,brass,paint,5);
    rod(at(.16,-.019),at(.06,-.048),.002,iron,paint,5)
  }
  disk(0,0,.051,.027,.01,gold,paint,24);
  disk(0,0,.058,.022,.006,marine,paint,24);
  for(const s of [-1,1]){
    const a=[0,.011,.063],b=[.011*s,-.009,.063];
    rod(a,b,.00185,gold,paint,5);rod(b,[0,-.009,.063],.00185,gold,paint,5)
  }
  flush(guard);
  // A folded root, pitched blade, rolled edge and rounded tip. Wind the back
  // separately so the cast blades can be viewed from either side of the cage.
  for(let i=0;i<4;i++){
    const sample=(u,v)=>{
      const r=.016+.128*u;
      const a=i*H+.31*u+v*(.16+.39*Math.pow(Math.max(0,Math.sin(PI*u)),.52));
      return [r*Math.cos(a),r*Math.sin(a),.0147*v*(1.15-.63*u)+.005*(1-v*v)]
    }
    for(let j=0;j<9;j++)for(let h=0;h<4;h++){
      const a=j/9,b=(j+1)/9,x=h/2-1,y=x+.5;
      const strip=[sample(a,x),sample(b,x),sample(b,y),sample(a,y)];
      patch(strip,h===0?porcelain:0x96d7d3);patch(strip.reverse(),0x599dba)
    }
  }
  disk(0,0,.003,.028,.042,enamel,paint,16);
  disk(0,0,.024,.022,.006,brass,paint,16);
  flush(rotor);
  ventilator.position.set(...axle);guard.position.z=.116;guard.add(rotor);
  ventilator.add(guard);inner.add(ventilator);
  const charm=new T.Group();
  rod([0,0,0],[0,-.269,0],.0039,brass);
  for(let i=0;i<16;i++){
    let a=i*PI/8,b=a+PI/8;
    rod([.064*Math.cos(a),-.331+.064*Math.sin(a),0],[.064*Math.cos(b),-.331+.064*Math.sin(b),0],.004,brass)
  }
  for(const side of [0,PI])local(0,-.331,0,side,()=>decal(0,0,.002,.127,.127,emblem,.0635));
  rod([0,-.392,0],[0,-.475,0],.0037,brass);
  box(0,-.531,0,.04,.164,.004,sapphire);
  box(0,-.591,.002,.04,.008,.005,porcelain);
  box(0,-.602,.002,.04,.003,.005,gold);
  flush(charm);charm.position.set(.948,3.428,-7.316);inner.add(charm);
  const coach=makeCoach(T,cars,{local,stamp,box,rod,disk,plaque,decal,ao,onTop,flush,unlit,emblem,ticket,map,number,sign,pitch,wallPieces,warning});
  const access={car:2,z:vestibule,walkZ:pitch+vestibule};
  let currentRoom=null,openAmount=0;
  // The exterior camera sees through both sides of the train. A low-cost
  // section of the actual seating plan is used when more than a car length
  // away. At the platform and inside the coach we see the complete fit-out.
  // The cab is visible through its own glazing even when the passenger car
  // fits in a few dozen pixels. Keep one real opening in both representations.
  // This copy shares buffers and materials with the interior, including the
  // etched pane and the brass pocket. Only one wall can ever be drawn.
  const outerWall=coach.cabWall.clone(),outsideDoor=outerWall.getObjectByName(coach.door.name);
  outerWall.name='驾驶室 · 车外透视';
  cars[0].add(outerWall);
  const saloon=coach.saloon;
  saloon.userData.railInterior=true;
  // Four sections round the shoulder of each linen cover. Use the same
  // atlas, dimensions and seat order as the close-up embroidery.
  function cover(x,z,d,num){
    const b=buf(saloon),data=coach.coverProfile;
    for(const [k,ny,nz] of [[0,.135,.991],[4,.452,.892],[7,.906,.423],[11,.993,-.118]]){
      const [y,a,v]=data[k];
      for(const side of [-1,1]){
        const q=new V(x+d*side*(k?.1825:.1765),y+(k?0:.005),z+d*(a-.636-(k<7?.003:0)));
        vert(b,q,new V(0,ny,d*nz),0xfffdfa,(num%8*256+128+123*side)/2048,1-((num>>3)*128+v)/1024)
      }
      if(k){const j=b.pos.length/3-4;b.idx.push(j,j+1,j+2,j+1,j+3,j+2)}
    }
  }
  // Three broad folds and the tied waist give the drapes a lit and a
  // shaded side. The window remains a through-opening on both models.
  function drape(x,d){
    const b=buf(saloon)
    for(const [y,w] of [[2.268,1],[2.582,.38],[2.923,.91],[3.19,1]]){
      for(let i=0;i<=8;i++){
        const a=i/8-.5,fold=Math.cos(5*Math.PI*a);
        const q=new V(x-d*(.002+.042*w)+a*(.036+.097*w),y,.12+(.008+.011*w)*fold);
        vert(b,q,new V(1.92*Math.sin(5*Math.PI*a),0,1).normalize(),0xe3b276);
        if(i&&y>2.268){const j=b.pos.length/3-1;b.idx.push(j-10,j-9,j,j-10,j,j-1)}
      }
    }
    box(x-d*.018,2.582,.132,.092,.051,.05,0x782b2e,saloon)
  }
  const profiles=[],bowl=new T.SphereGeometry(1,10,5);
  for(let i=0;i<2;i++){
    const shell=new T.Group();
    const front=i?-7.55:coach.bulkhead;
    box(0,3.557,(7.51+front)/2,2.91,.068,7.51-front,0xf1deba,saloon);
    box(0,1.265,(7.55+front)/2,2.9,.025,7.55-front,0x733c29,saloon);
    for(const s of [-1,1]){
      wallPieces(s,front,7.55,(a,b)=>{
        box(s*1.413,1.719,.5*(a+b),.107,.921,b-a,0x623124,saloon);
      });
      box(s*1.402,3.332,(7.55+front)/2,.13,.252,7.55-front,0xd6bc91,saloon);
      for(const [z,l] of [[0,7.53],[-6.589,1.588],[6.589,1.588]]){
        if(!i&&z<coach.bulkhead)continue;
        box(s*.904,3.04,z,.037,.078,l,0x693425,saloon);
        for(let j=0;j<8;j++)box(s*(.894+j*.058),3.023,z,.016,.015,l,0x704d31,saloon);
        for(let j=0;j<Math.round(l/.14);j++){
          const a=z-l*.5+.04+j*.14;
          const rail=[[s*.891,3.011,a],[s*1.327,3.011,a],[s*1.327,3.011,a+.01],[s*.891,3.011,a+.01]];
          patch(rail,0xa07443,saloon);
          patch(rail.reverse(),0xa07443,saloon)
        }
      }
      for(const z of [-4.77,4.77]){
        box(s*1.356,3.304,z,.219,.092,1.56,0x623124,saloon);
        if(s>0){
          box(s*1.305,1.74,z,.078,.939,1.5,0x134250,saloon);
          box(s*1.301,2.713,z,.072,.979,.249,0x103d49,saloon);
        }
        for(const d of [-1,1]){
          box(s*1.349,2.302,z+d*.867,.112,2.05,.176,0x623124,saloon);
          box(s*1.178,2.29,z+d*.876,.038,2.013,.038,0xc19359,saloon);
          if(s>0)box(s*1.303,2.7,z+d*.694,.07,1.124,.126,0x103d49,saloon);
        }
      }
      let first=0;
      for(const z of coach.bays){
        if(!i&&z<coach.bulkhead)continue;
        const w=Math.abs(z)>6?.7665:.683;
        box(s*.892,1.984,z,.993,.04,.476,0x9b5533,saloon);
        box(s*.631,1.611,z,.06,.647,.06,0x90592c,saloon);
        box(s*1.346,2.172,z,.126,.025,1.036,0xc78d57,saloon);
        box(s*1.388,3.015,z,.066,.042,2*w-.116,0x623124,saloon);
        box(s*1.393,3.175,z,.061,.044,2*w-.116,0x3b211c,saloon);
        box(s*1.334,2.996,z,.037,.028,.167,0xbc8743,saloon);
        for(const d of [-1,1]){
          box(s*.868,1.517,z+d*.446,.971,.291,.414,0x3b211c,saloon);
          box(s*.868,1.709,z+d*.444,.955,.139,.48,0x116068,saloon);
          box(s*.868,1.883,z+d*.674,.98,.738,.092,0x623124,saloon,0,d*.065);
          box(s*.868,1.988,z+d*.598,.954,.495,.119,0x105660,saloon,0,d*.116);
          box(s*.868,2.227,z+d*.677,.993,.06,.133,0x914d2e,saloon);
          box(s*.364,1.871,z+d*.611,.042,.631,.092,0x80442b,saloon,0,d*.10);
          box(s*.364,1.762,z+d*.326,.04,.301,.073,0x9b5533,saloon);
          box(s*.364,1.923,z+d*.484,.077,.076,.466,0x8d4c2b,saloon);
          box(s*.495,2.324,z+d*.696,.221,.027,.028,0xd49d58,saloon);
          for(const dx of [-.095,.095])box(s*(.495+dx),2.288,z+d*.696,.026,.075,.028,0xb1844b,saloon);
          const num=first+(d>0?4:0)+(s<0?0:2);
          cover(s*.646,z,-d,num+(s<0?1:0));
          cover(s*1.079,z,-d,num+(s>0?1:0));
          box(s*1.45,2.67,z+d*w,.15,1.046,.127,0x80442b,saloon);
          local(s*1.45,0,z,-s*H,()=>drape(s*d*w,s*d))
        }
        first+=8;
      }
    }
    for(const z of coach.fixtureZ){
      if(!i&&z<coach.bulkhead)continue;
      box(0,3.495,z,2.211,.051,.056,0x80442b,saloon);
      rod([0,3.51,z],[0,3.345,z],.187,0x9e682d,saloon);
      rod([0,3.244,z],[0,3.207,z],.051,0x9f682f,saloon,6);
    }
    for(const [x,y,z,col] of coach.luggage){
      if(!i&&z<coach.bulkhead)continue;
      box(x,y,z,.326,.235,.629,col,saloon);
      for(const d of [-1,1])box(x,y,z+d*.191,.339,.239,.045,0x603025,saloon);
    }
    for(const s of [-1,1]){
      const start=i?-7.26:coach.bulkhead;
      box(s*.561,3.316,(7.26+start)*.5,.034,.034,7.26-start,0x8d6035,saloon)
    }
    flush(shell);
    shell.name='蔚蓝之心 · 对侧座椅与吊灯';profiles.push(shell)
  }
  const handle=new T.TorusGeometry(.061,.011,3,8);
  const cup=new T.LatheGeometry([[0,.012],[.034,.012],[.054,.085],[.052,.094],[.048,.086],[0,.083]].map(q=>new T.Vector2(...q)),10);
  const screens=cars.map((car,i)=>{
    const proxy=profiles[i?1:0].clone();
    // The second batch holds the luminous bowls and the small, unique
    // tabletop silhouettes for this car. Negative V tags the lamp glass.
    for(const z of coach.fixtureZ){
      if(!i&&z<coach.bulkhead)continue;
      stamp(bowl,new T.Matrix4().makeScale(.168,.115,.168).setPosition(0,3.345,z),0xfffbdc,saloon)
    }
    const uv=buf(saloon).uv;
    for(let j=1;j<uv.length;j+=2)uv[j]=-1;
    for(const [group,s,z] of coach.hooks){
      if(!i&&z<coach.bulkhead)continue;
      const start=uv.length;
      box(s*.561,3.192,z,.036,.253,.015,0xc4814b,saloon);
      stamp(handle,new T.Matrix4().makeTranslation(s*.561,3.015,z),0xf1deba,saloon);
      for(let j=start;j<uv.length;j+=2)uv[j]=-1-coach.phaseOffset[i]-group;
    }
    for(const [kind,x,z,yaw,col] of coach.service[i])local(x,2.004,z,yaw,()=>{
      if(kind==='cup'){
        rod([0,0,0],[0,.014,0],.082,0xffecd2,saloon,10);
        stamp(cup,new T.Matrix4(),0xffecd2,saloon);
        rod([0,.084,0],[0,.086,0],.046,0x592914,saloon,10);
        box(.062,.063,0,.035,.025,.013,0xffecd2,saloon)
      }else if(kind==='plate'){
        rod([0,0,0],[0,.012,0],.071,0xffefd8,saloon,10);
        for(const d of [-1,1])rod([.027*d,.011,0],[.027*d,.026,0],.024,0xc78a50,saloon,6)
      }else if(kind==='journal'){
        box(0,.013,0,.149,.026,.215,col,saloon);
        box(.004,.014,-.001,.144,.019,.207,0xe7cea5,saloon)
      }else box(0,.001,0,.171,.002,.084,0xf2cf9f,saloon)
    });
    flush(proxy);car.add(proxy);return proxy
  });
  // Beyond the resolving power of the glass, reduce the instrument cluster
  // to its silhouette. The door is still genuinely hollow above the belt.
  const distantCab=new T.Group();
  distantCab.name='驾驶室 · 远景玻璃与舱壁';
  box(0,3.5,-6.625,2.92,.13,2.14,0xb69d78,saloon);
  box(0,1.935,-7.36,2.634,.427,.53,0x233853,saloon);
  box(.817,2.187,-6.09,.628,.94,.132,0x1a475d,saloon);
  const zWall=coach.bulkhead;
  box(0,1.716,zWall,2.954,.925,.16,0x15385b,saloon);
  box(0,3.253,zWall,2.954,.527,.16,0x173956,saloon);
  for(const side of [-1,1]){
    box(side*.895,2.584,zWall,1.16,.815,.16,0x1b4160,saloon);
    box(side*.453,2.557,zWall-.124,.047,1.394,.125,0xe1bc7a,saloon);
    box(side*1.4,3.368,-6.583,.14,.173,2.157,0x426484,saloon)
  }
  flush(distantCab);cars[0].add(distantCab);
  inner.name='驾驶室 · 司控台';
  // Like the seats behind them, cab details belong to the main eye pass.
  for(const inset of [inner,outerWall,distantCab])inset.traverse(o=>{if(o.isMesh)o.layers.set(1)});
  const portalPlanes=new T.Frustum(),viewCone=new T.Matrix4(),head=new V()
  const wallX=new V(),wallY=new V()
  function reveal(cam){
    const entered=currentRoom===true||currentRoom==='cab'||currentRoom==='coach',seeing=entered||openAmount>0;
    let occupied=false;
    // Only the first open gangway on each side can reveal neighbouring
    // interiors. Keep full cabins in both directions along the aisle.
    let anchor=-1,behind=true,ahead=true
    if(cam?.isCamera&&entered){
      let limit=8.42**2
      for(let i=0;i<cars.length;i++){
        const d=cam.position.distanceToSquared(cars[i].position)
        if(d<limit){anchor=i;limit=d}
      }
      if(anchor>=0){
        const c=cars[anchor]
        portalPlanes.setFromProjectionMatrix(viewCone.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
        wallX.set(1,0,0).applyQuaternion(c.quaternion)
        wallY.set(0,1,0).applyQuaternion(c.quaternion)
        const inView=z=>{
          head.set(0,2.277,z).applyQuaternion(c.quaternion).add(c.position)
          // Project a conservative opening, including a 10 cm allowance
          // for the inter-car angle, onto each of the frustum planes.
          for(const plane of portalPlanes.planes){
            const n=plane.normal
            const margin=.574*Math.abs(n.dot(wallX))+1.112*Math.abs(n.dot(wallY))+.026
            if(plane.distanceToPoint(head)<-margin)return false
          }
          return true
        }
        ahead=inView(-7.56)
        behind=inView(7.56)
      }
    }
    for(let i=0;i<cars.length;i++){
      const c=cars[i];
      const local=anchor<0||i===anchor||(i<anchor?ahead:behind)
      const detail=local&&(seeing||!!cam&&cam.position.distanceToSquared(c.position)<15.5*15.5);
      if(!i){
        const high=detail||!!cam&&local&&cam.position.distanceToSquared(c.position)<135*135;
        inner.visible=high;
        ventilator.visible=high&&(!cam||cam.position.distanceToSquared(c.position)<38*38);
        outerWall.visible=high&&!detail;
        distantCab.visible=!high
      }
      gear[i].visible=!entered&&(!cam||cam.position.distanceToSquared(c.position)<39*39);
      screens[i].visible=!detail;
      coach.rooms[i].visible=detail;
      occupied=occupied||detail
    }
    if(glassMat.uniforms.indoor)glassMat.uniforms.indoor.value=entered?1:0;
    return occupied||outerWall.visible
  }
  function setInside(flag){
    if(currentRoom===flag)return;
    currentRoom=flag;reveal()
  }
  function boarding(amount=0){
    const u=Math.min(1,Math.max(0,Number(amount)||0));
    if(u===openAmount)return;
    const wave=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x));
    const project=wave(u/.19),slide=wave((u-.19)/.81);
    for(const {panel,d} of leaves)panel.position.set(-.198*project,0,d*.805*slide);
    for(const board of footboards){board.position.x=-.408*wave(u/.37);board.visible=u>0}
    for(const lamp of signals)lamp.visible=u>0;
    arrivalLamp.color.setHex(u>.94?0x41ffd4:0xffaa28);
    coach.glimmer(slide);
    const visibilityChanged=(u>0)!==(openAmount>0);
    openAmount=u;
    if(visibilityChanged)reveal()
  }
  cars[0].add(inner);setInside(false);
  return {pitch,cars,cabin,coach,glass:glassMat,setInside,boarding,access,get doorAmount(){return openAmount},update(t,dusk=0,moonlight=0,cam=null){
    rollWheelsets(cam);
    const moon=cars[0].parent?.userData.skyCycle?.moon;
    if(moon)glassMat.uniforms.moonDir.value.copy(moon);
    glassMat.uniforms.sunset.value=dusk;
    glassMat.uniforms.moonlight.value=moonlight;
    const wet=env?.userData?.weather?.rain?.value||0;
    const wiperClock=env?.userData?.weather?.time?.value??t;
    const sweeping=.186+.57*(1.-Math.cos(4.36*wiperClock))*Math.min(1,wet*2.5);
    for(const {arm,k} of sweepers)arm.rotation.z=-k*sweeping;
    coach.update(t,dusk,moonlight,glassMat.uniforms.moonDir.value,reveal(cam));
    outsideDoor.position.x=coach.door.position.x;
    telemetry(t);
    if(ventilator.visible&&inner.visible){
      ventilator.rotation.set(.23,PI-.56-.274*Math.sin(t*.91),0,'YXZ');
      rotor.rotation.z=13.2*t+.91*Math.sin(.847*t)
    }
    charm.rotation.z=.071*Math.sin(2.37*t)+.033*Math.sin(3.96*t);
    charm.rotation.x=.055*Math.cos(2.79*t)
  }}
}
