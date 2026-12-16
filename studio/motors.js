// The road network remains in charge of time, right of way and lanes.
// Substitute the close models at the precise transforms supplied by it.
function nearRoadVehicles(T,scene,kit,network){
 const V=T.Vector3,pi=Math.PI,tau=2*pi
 const ink=0x102337,shadow=0x0b101a,glass=0x19374d,cladding=0x374452
 const trim=0xa8b9bc,white=0xe4eff3,copper=0xe9ad64,plain=0x768b9f,blue=0x126d8a
 const red=0xfa2920,warm=0xffeecc,ice=0xaff4ff
 const parent=new T.Group()
 const orient=(d)=>[0,pi*.5*d,0]
 // Rounded corners, creased belt and rocker line. Each panel has its own
 // normals so the broad reflections roll only where sheet metal bends.
 function hull(b,levels,color,glow=0){
   let pos=[],idx=[]
   const steps=5,cols=(steps+1)*4
   for(let [y,half,front,back,r] of levels){
     for(let corner=0;corner<4;corner++){
       const cx=corner===1||corner===2?half-r:-half+r
       const cz=corner<2?front+r:back-r
       for(let j=0;j<=steps;j++){
         const a=pi+pi*.5*(corner+j/steps)
         pos.push(cx+r*Math.cos(a),y,cz+r*Math.sin(a))
       }
     }
   }
   for(let level=1;level<levels.length;level++)for(let j=0;j<cols;j++){
     let a=(level-1)*cols+j,c=(level-1)*cols+(j+1)%cols
     idx.push(a,a+cols,c+cols,a,c+cols,c)
   }
   const base=pos.length/3
   pos.push(...pos.slice(0,cols*3),...pos.slice(-cols*3))
   for(let j=1,k=base+cols;j<cols-1;j++)idx.push(base,base+j,base+j+1,k,k+j+1,k+j)
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
   b.geo(g,[0,0,0],[1,1,1],color,glow)
 }
 // Shared shell for the passenger cars. Use real seats behind the glass.
 // A moving car and its glass share one unmodified placement transform.
 function sedanShell(){
   const b=kit.batch(parent,'座舱 · 城际小车玻璃')
   hull(b,[[.912,.891,-1.633,2.12,.27],[1.535,.749,-.728,1.147,.245]],glass,2)
   const part=b.finish()
   const shader={
    uniforms:{rain:scene.userData.weather.rain},
    vertexShader:`
     varying vec3 vehicleLocal,carPoint,carN;
     void main(){
       mat4 body=modelMatrix*instanceMatrix;
       vec4 q=body*vec4(position,1.);
       carN=normalize(mat3(body)*normal);carPoint=q.xyz;vehicleLocal=position;
       gl_Position=projectionMatrix*viewMatrix*q;
     }`,
    fragmentShader:`
     uniform float rain;
     varying vec3 vehicleLocal,carPoint,carN;
     vec3 beads(vec2 uv,float time){
       vec2 cell=floor(uv),p=fract(uv)-.5;
       vec3 hash=fract(vec3(cell.xyx)*vec3(.1013,.1031,.0973));
       hash+=dot(hash,hash.yzx+19.19);
       vec2 r=fract((hash.xx+hash.yz)*hash.zy);
       p-=.64*(r-.5);
       float size=.066+.131*r.y;
       float phase=fract(time*.47+.17*cell.x+r.x);
       p.y+=.112*phase*phase;
       float a=1.-smoothstep(.02,size,length(p*vec2(1.,.97-r.y*.32)));
       return vec3(p*6.6*a,a)*smoothstep(.29,.74,r.x);
     }
     void main(){
       vec3 ray=carPoint-cameraPosition;
       float d=max(length(ray),.001);ray/=d;
       vec3 n=normalize(carN);
       vec3 p=vehicleLocal;
       float u=clamp((p.y-.912)/.623,0.,1.);
       float hood=1.-smoothstep(.021,.107,abs(p.z+1.633-u*.905));
       vec2 uv=vec2(mix(p.z,p.x,hood+step(1.964,p.z)),p.y);
       vec3 bead=vec3(0.);
       if(rain>.002&&d<26.){
         vec2 w=uv*vec2(61.,47.);
         float domain=length(vec2(abs(p.x)-.431,(p.y-.93)*1.14));
         float clear=(1.-smoothstep(.461,.495,domain))*hood;
         bead=(beads(w,uDistrictTime)+beads(w*1.827+.73,uDistrictTime)*.62)
            *rain*(1.-.89*clear)*(1.-smoothstep(10.,26.,d));
       }
       n=normalize(n+vec3(bead.x*.117,bead.y*.149,bead.x*.098));
       float angle=1.-min(1.,abs(dot(n,ray)));
       float fr=.077+.856*pow(angle,3.);
       vec3 r=reflect(ray,n);
       vec3 world=districtReflection(carPoint,r,1.16);
       vec3 light=districtLight(carPoint+r*6.17);
       float border=1.-smoothstep(.008,.046,min(u,1.-u));
       float sun=pow(clamp(dot(r,uDistrictSun),0.,1.),134.)*(1.-uDistrictNight)*(1.-.76*rain);
       vec3 color=world*vec3(.676,.816,.873)*(.266+1.03*fr)+light*.15+vec3(.009,.021,.037);
       color+=bead.z*vec3(.09,.124,.144)+vec3(1.,.88,.62)*sun*.71;
       color=mix(color,vec3(.009,.016,.023),border*.65);
       float a=gl_FrontFacing?.46+.41*fr+.19*border+.12*bead.z:.35;
       gl_FragColor=vec4(color,min(.978,a));
     }`
   }
   districtSkins.get(scene).attach(shader,['reflection'])
   part.material=new T.ShaderMaterial({...shader,side:T.DoubleSide,transparent:true,depthWrite:false})
   const item=prepare(part,'城市通勤 · 夹层玻璃',192)
   item.castShadow=item.receiveShadow=false
   return item
 }
 function passengerRoom(b){
   b.slab(0,.91,0,1.641,.047,2.451,.14,ink)
   b.slab(0,.936,-.99,1.614,.123,.552,.124,cladding)
   b.slab(0,1.049,-.984,1.632,.018,.539,.135,ink)
   b.box(.327,1.092,-.815,.42,.121,.065,shadow)
   b.box(.327,1.095,-.779,.378,.092,.009,0x75a8c8,.37)
   b.arc(.332,1.095,-.638,.143,.014,ink,0,[-.52,0,0],tau,18,5)
   b.rod([.332,1.038,-.838],[.332,1.099,-.638],.042,ink)
   b.box(.332,1.085,-.635,.233,.046,.032,cladding)
   b.box(0,1.432,-.664,.224,.073,.037,ink)
   b.rod([0,1.449,-.666],[0,1.531,-.604],.011,cladding)
   for(const z of [.175,1.027])for(const sign of [-1,1]){
     const x=.381*sign
     b.slab(x,.955,z,.54,.267,.179,.065,0x25313d)
     b.slab(x,1.2,z,.477,.057,.149,.039,cladding)
     for(const dx of [-.065,.065])b.rod([x+dx,1.25,z],[x+dx,1.322,z],.009,trim)
     b.slab(x,1.301,z,.278,.147,.112,.047,0x26343e)
     b.ellipse(x,1.449,z,.139,.032,.056,cladding,0,0,8)
   }
   b.box(0,1.478,.18,1.436,.031,.061,ink)
 }
 function roofGlass(b,bottom,top,closed=true){
   const [y,x,z,w,r]=bottom,[Y,X,Z,W,R]=top
   if(closed)hull(b,[bottom,top],glass,2)
   for(const d of [-1,1]){
     b.beam([d*(x-r*.62),y,z+.037],[d*(X-R*.62),Y,Z+.037],.082,.069,ink)
     b.beam([d*(x-r*.54),y,w-.053],[d*(X-R*.54),Y,W-.059],.117,.084,cladding)
     b.beam([d*x,y,z+r],[d*x,y,w-r],.046,.036,trim)
     b.beam([d*X,Y-.046,Z+R],[d*X,Y-.046,W-R],.035,.044,ink)
     const wiper=(px,u,depth)=>[px,y+u*(Y-y),z+u*(Z-z)-depth]
     b.rod(wiper(d*.441,.051,.035),wiper(d*.207,.142,.032),.011,shadow)
     b.rod(wiper(d*.627,.128,.038),wiper(d*.029,.156,.038),.009,shadow)
   }
 }
 function makeWheels(){
   const wheel=kit.batch(parent,'车体 · 带花纹的轮胎',{cast:true})
   const cross=[[.54,-.37],[.88,-.34],[.956,-.31],[1,-.22],[1,-.12],[.96,-.095],[1,-.068],
     [1,.085],[.96,.113],[1,.135],[1,.207],[.984,.262],[.926,.315],[.853,.338],[.705,.339],[.66,.312],[.65,-.37]]
   const revolved=new T.LatheGeometry(cross.map(pair=>new T.Vector2(...pair)),24)
   wheel.geo(revolved,[0,0,0],[1,1,1],0x171f27,0,[0,0,-pi/2])
   wheel.rod([.095,0,0],[.321,0,0],.665,0x344452,0,.678,24)
   wheel.rod([.321,0,0],[.371,0,0],.202,trim,0,.18,14)
   wheel.arc(.327,0,0,.643,.037,trim,0,orient(1),tau,24,4)
   for(let j=0;j<7;j++){
     const a=j*tau/7
     const pt=(rad,tilt,x)=>[x,Math.sin(a+tilt)*rad,Math.cos(a+tilt)*rad]
     wheel.beam(pt(.15,0,.345),pt(.624,.126,.347),.089,.071,white)
     wheel.beam(pt(.29,.043,.352),pt(.602,-.16,.343),.052,.046,plain)
     wheel.rod(pt(.139,.49,.36),pt(.139,.49,.384),.032,shadow,0,.031,6)
   }
   return wheel.finish()
 }
 function coupe(b,coat,taxi){
   // A four-door fastback, truncated tail and a gently stepped windscreen.
   b.slab(0,.154,0,1.655,.19,4.6,.232,ink)
   hull(b,[[.217,.854,-2.302,2.279,.23],[.307,.914,-2.359,2.345,.251],
     [.512,.932,-2.39,2.367,.292],[.71,.942,-2.362,2.382,.31],
     [.835,.926,-2.058,2.312,.281],[.914,.903,-1.528,2.024,.246]],coat,-2)
   roofGlass(b,[.912,.891,-1.633,2.12,.27],[1.535,.749,-.728,1.147,.245],false)
   passengerRoom(b)
   hull(b,[[1.521,.77,-.763,1.173,.228],[1.572,.754,-.692,1.129,.251],
     [1.617,.668,-.553,1.053,.26],[1.626,.546,-.491,.943,.232]],coat,-2)
   b.slab(0,1.625,.192,.984,.009,1.226,.19,glass,2)
   if(taxi){
     b.slab(0,1.63,.112,.536,.129,.231,.04,ink)
     b.box(0,1.718,.106,.439,.081,.247,warm,.92)
   }
   // Front and rear fascia, number plates and a thin continuous rear light.
   b.slab(0,.244,-2.338,1.479,.162,.14,.058,shadow)
   b.slab(0,.225,-2.278,1.619,.035,.291,.091,cladding)
   b.box(0,.236,-2.429,1.468,.011,.012,trim)
   b.box(0,.376,-2.412,1.125,.014,.019,plain)
   for(let i=0;i<4;i++)b.box(0,.269+i*.024,-2.409,1.123,.009,.018,cladding)
   for(let i=-8;i<=8;i++)b.box(i*.061,.315,-2.411,.008,.111,.018,ink)
   b.ellipse(0,.684,-2.382,.067,.046,.019,cladding,0,0,14)
   b.arc(0,.685,-2.404,.033,.005,trim,0,0,tau,14,5)
   b.box(0,.683,-2.41,.105,.006,.009,ice,.43)
   b.slab(0,.276,2.315,1.656,.138,.12,.05,cladding)
   b.box(0,.572,-2.374,.984,.15,.054,ink)
   b.box(0,.591,-2.408,.926,.024,.016,ice,.68)
   b.box(0,.662,2.374,1.322,.109,.044,0x531824)
   b.box(0,.689,2.398,1.236,.023,.017,red,.96)
   for(const s of [-1,1]){
     b.box(0,.469,2.391*s,.417,.132,.027,s>0?0x293a50:0x485064)
     b.box(0,.469,2.409*s,.349,.086,.009,warm,.26)
     b.box(s*.694,.589,-2.36,.398,.127,.089,cladding,0,-s*.167)
     b.box(s*.692,.651,-2.407,.379,.011,.009,trim,0,-s*.167)
     b.box(s*.687,.531,-2.416,.389,.008,.011,plain,0,-s*.167)
     b.box(s*.706,.667,2.345,.27,.094,.083,0x6b171e,0,s*.204)
     b.box(s*.713,.669,2.386,.252,.037,.022,red,1,s*.204)
     b.box(s*.785,.392,2.32,.093,.055,.067,red,.67)
     b.beam([s*.903,.913,.196],[s*.755,1.536,.317],.096,.061,ink)
     b.beam([s*.899,.917,1.529],[s*.761,1.531,1.045],.121,.085,coat)
     b.beam([s*.891,.911,-1.345],[s*.759,1.538,-.521],.061,.067,coat)
     b.beam([s*.933,.845,-1.159],[s*.933,.845,1.161],.019,.024,trim)
     b.beam([s*.927,.232,-1.101],[s*.927,.232,1.101],.062,.053,cladding)
     b.rod([s*.87,1.009,-.926],[s*1.036,1.036,-.994],.023,ink)
     b.ellipse(s*1.048,1.044,-1.018,.105,.058,.093,coat)
     b.box(s*1.046,1.047,-.947,.146,.068,.024,glass,2)
     for(const z of [.068,1.032]){
       b.slab(s*.929,.751,z,.038,.054,.21,.014,ink)
       b.box(s*.95,.784,z,.028,.017,.159,trim)
     }
     for(const z of [-1.123,.214,1.174]){
       const seam=[[.918,.319,0],[.935,.512,.005],[.945,.71,.012],[.93,.835,.019],[.907,.915,.024]]
       for(let k=1;k<seam.length;k++){
         const end=([x,y,d])=>[x*s,y,z+d]
         b.rod(end(seam[k-1]),end(seam[k]),.0048,ink,0,.0048,5)
       }
     }
     // Hood creases, recessed lamp lens, two inset vents and front splitter.
     for(const m of [-1,1]){
       const pts=[[.903,-1.575,.455],[.838,-2.058,.483],[.744,-2.302,.497]]
       for(let k=1;k<pts.length;k++){
         const end=([y,z,x])=>[s*(x+.015*m),y+.013,z]
         b.rod(end(pts[k-1]),end(pts[k]),.0047,m===1?cladding:coat,0,.0047,5)
       }
     }
     b.box(s*.721,.588,-2.414,.349,.105,.012,ink,0,-s*.167)
     b.box(s*.69,.627,-2.427,.397,.023,.017,ice,1,-s*.167)
     b.box(s*.822,.552,-2.409,.092,.012,.022,warm,.46,-s*.167)
     for(let j=0;j<3;j++)b.ellipse(s*(.559+j*.087),.572,-2.451+.015*j,.029,.026,.011,warm,.98,0,10)
     b.box(s*.636,.386,-2.384,.225,.091,.034,cladding,0,-s*.173)
     for(let j=0;j<3;j++)b.box(s*.635,.357+j*.027,-2.412,.197,.014,.021,ink,0,-s*.173)
     b.box(s*.659,.309,-2.408,.188,.014,.027,trim,0,-s*.173)
     b.box(s*.286,.32,-2.396,.024,.137,.027,cladding)
     b.box(s*.395,.709,-2.363,.122,.011,.016,trim)
     b.box(s*.673,.277,2.393,.101,.064,.049,shadow)
     b.box(s*.667,.271,2.409,.078,.021,.008,trim)
     b.box(s*1.046,1.032,-1.099,.106,.009,.018,warm,.44)
     b.box(s*.744,1.557,.204,.001,.013,1.233,cladding)
     b.rod([s*.727,1.58,-.494],[s*.727,1.58,.943],.009,plain)
     b.box(s*.916,.875,-.42,.023,.012,.18,trim)
     b.box(s*.928,.792,-.07,.028,.051,.219,cladding)
   }
 }

 function service(b,coat,truck){
   const front=truck?-3.051:-5.259,back=-front,W=1.159,H=truck?2.46:3.14
   hull(b,[[.201,1.066,front+.11,back-.13,.196],[.33,1.14,front+.02,back-.04,.22],
      [.673,W,front,back,.225],[truck?.917:1.038,W,front+.041,back-.043,.215]],coat)
   if(truck){
     roofGlass(b,[.904,1.137,front+.031,-1.039,.193],[2.34,.982,front+.435,-1.057,.181])
     b.slab(0,2.313,-1.803,2.025,.147,1.64,.145,white)
     b.slab(0,.771,1.026,2.288,1.891,4.083,.11,white)
     b.slab(0,2.642,1.026,2.302,.086,4.095,.115,plain)
     b.slab(0,2.604,-.52,1.464,.223,.819,.091,cladding)
     for(let k=-4;k<=4;k++)b.box(k*.144,2.844,-.536,.074,.027,.609,trim)
     for(const d of [-1,1]){
       b.box(d*1.143,1.215,1.1,.034,.195,3.767,blue)
       b.box(d*1.143,1.375,1.1,.034,.052,3.767,copper)
       b.box(d*.549,1.772,3.078,1.051,1.677,.036,trim)
       b.rod([d*.243,1.045,3.122],[d*.243,2.49,3.122],.033,cladding)
       b.box(d*.258,1.307,3.151,.264,.06,.061,ink)
       for(let j=0;j<3;j++)b.box(d*1.066,1.041+j*.705,3.148,.142,.091,.042,cladding)
       for(let j=0;j<15;j++)b.box(d*1.144,1.986,-.82+j*.254,.008,1.024,.028,trim)
     }
   }else{
     roofGlass(b,[1.022,1.143,front+.037,back-.026,.197],[2.94,1.113,front+.231,back-.122,.21])
     hull(b,[[2.915,1.141,front+.189,back-.14,.181],
        [3.046,1.146,front+.224,back-.16,.205],[H,1.037,front+.266,back-.229,.215]],blue)
     b.slab(0,H,1.18,1.821,.272,5.528,.18,white)
     b.slab(0,H+.272,.688,1.471,.038,3.09,.053,cladding)
     for(let j=0;j<13;j++)b.box(0,H+.32,-.64+j*.207,1.402,.041,.096,trim)
     b.box(0,2.618,-5.105,1.673,.286,.072,ink)
     for(let j=0;j<23;j++)b.box((j-11)*.064,2.634,-5.152,.039,.084+.08*Math.abs(Math.cos(4*j)),.032,copper,.74)
     for(const d of [-1,1]){
       b.box(d*W,.735,.02,.066,.251,9.91,blue)
       b.box(d*W,.898,.02,.066,.053,9.91,copper)
       b.box(d*W,1.896,.012,.028,.036,9.79,cladding)
       b.box(d*W,2.494,.012,.028,.041,9.79,plain)
       for(let j=0;j<=7;j++)b.box(d*1.142,1.981,-4.26+j*1.28,.068,1.88,.106,ink)
       for(const z of [-3.974,1.457]){
         b.box(d*1.154,1.515,z,.096,2.387,1.058,ink)
         for(const sign of [-1,1]){
           b.box(d*1.206,1.586,z+sign*.253,.021,2.036,.441,glass,2)
           b.box(d*1.221,1.222,z+sign*.123,.024,.322,.043,copper)
         }
       }
     }
   }
   b.slab(0,.24,front+.091,2.151,.13,.328,.142,ink)
   b.box(0,.635,front-.009,1.54,.174,.027,cladding)
   b.box(0,.427,back+.08,.586,.196,.021,ink)
   b.box(0,.428,back+.097,.509,.126,.01,warm,.34)
   for(const d of [-1,1]){
     b.box(d*.857,.699,front+.017,.399,.2,.122,ink)
     b.box(d*.857,.747,front-.045,.357,.043,.017,ice,1)
     b.box(d*.946,.679,back+.037,.184,.341,.087,ink)
     for(let j=0;j<3;j++){
       b.ellipse(d*(.765+j*.092),.661,front-.053,.031,.031,.018,warm,.97,0,8)
       b.box(d*.951,.595+j*.095,back+.084,.151,.046,.015,j===2?copper:red,1)
     }
     b.rod([1.061*d,2.103,front+.368],[1.267*d,2.151,front+.227],.028,ink)
     b.slab(1.274*d,1.869,front+.207,.138,.366,.169,.052,cladding)
     b.box(1.275*d,2.052,front+.301,.119,.297,.027,glass,2)
   }
 }

 // A shared glyph sheet gives each trip its own registration without
 // allocating a separate picture and material for each car.
 function transportPlates(){
   const sheet=document.createElement('canvas')
   sheet.width=128*16;sheet.height=160
   const ctx=sheet.getContext('2d')
   ctx.fillStyle='black';ctx.fillRect(0,0,sheet.width,sheet.height)
   ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle'
   const glyphs='0123456789海湾巡YE·'
   for(let j=0;j<16;j++){
     ctx.font=(j<10?'bold 152px Arial':'bold 135px "Microsoft YaHei",sans-serif')
     ctx.fillText(glyphs[j],j*128+64,85,113)
   }
   const map=new T.CanvasTexture(sheet),ids=new T.InstancedBufferAttribute(new Float32Array(256),1)
   map.anisotropy=4;ids.setUsage(T.DynamicDrawUsage)
   const geometry=new T.PlaneGeometry(1,1)
   geometry.setAttribute('serial',ids)
   const layer=new T.InstancedMesh(geometry,new T.ShaderMaterial({
     uniforms:{ledger:{value:map},night:{value:0}},
     vertexShader:`
       attribute float serial;
       varying float run;
       varying vec2 st;
       void main(){
         st=uv;run=serial;
         gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
       }`,
     fragmentShader:`
       varying float run;
       varying vec2 st;
       uniform sampler2D ledger;
       uniform float night;
       void main(){
         vec2 coord=(st-vec2(.064,.118))*vec2(8.026,1.313);
         float slot=clamp(floor(coord.x),0.,6.);
         float glyph=slot<1.?10.:slot<2.?(run>9000.?12.:13.):slot<3.?15.:
             mod(floor(run*pow(10.,slot-6.)+.0001),10.);
         float text=texture2D(ledger,vec2((glyph+.046+.908*fract(coord.x))/16.,clamp(coord.y,.01,.99))).r;
         vec2 edge=abs(st-.5);
         float line=max(edge.x,edge.y*.260+.37);
         float frame=smoothstep(.481,.492,line);
         float bolt=1.-smoothstep(.037,.057,length((edge-vec2(.465,.0))*vec2(3.62,1.)));
         float shape=1.-smoothstep(.111,.119,length(max(vec2(0.),edge*vec2(3.62,1.)-vec2(1.70,.389))));
         if(shape<.12)discard;
         text*=1.-smoothstep(.429,.445,line);
         vec3 bg=run>9000.?vec3(.017,.032,.055):vec3(.026,.162,.164);
         vec3 base=mix(bg,mix(vec3(.82,.91,.9),vec3(.58,.67,.83),night),text);
         gl_FragColor=vec4(mix(base,vec3(.26,.33,.39),max(bolt,frame)),1.);
         #include <colorspace_fragment>
       }`
   }),256)
   layer.name='海湾通行登记号';layer.instanceMatrix.setUsage(T.DynamicDrawUsage)
   layer.count=0;layer.visible=false;layer.frustumCulled=false;scene.add(layer)
   const local=new T.Matrix4(),at=new T.Matrix4(),scale=new V()
   function set(matrix,number,y,z,width,height,d){
     if(layer.count>=256)return
     local.makeRotationY(d<0?pi:0)
     local.setPosition(0,y,z)
     local.scale(scale.set(width,height,1))
     ids.setX(layer.count,number)
     layer.setMatrixAt(layer.count++,at.multiplyMatrices(matrix,local))
   }
   const outer=[]
   scene.traverse(m=>{
     if(m.isMesh&&m.name==='环海巡逻车'){
       const n=Number(m.parent.name?.split('/')[1])
       if(n>0)outer.push([m,9200+n])
     }
   })
   const world=new V()
   return {
     cars:outer,
     start(cam){
       layer.count=0
       for(const [m,n] of outer){
         if(!m.parent.visible||world.setFromMatrixPosition(m.matrixWorld).distanceToSquared(cam.position)>90*90)continue
         set(m.matrixWorld,n,.727,2.928,.596,.158,1)
         set(m.matrixWorld,n,.609,-2.952,.596,.158,-1)
       }
     },set,
     finish(){
       layer.material.uniforms.night.value=scene.userData.skyCycle.night
       layer.visible=layer.count>0
       if(layer.visible)layer.instanceMatrix.needsUpdate=ids.needsUpdate=true
     }
   }
 }

 // The fans behind each tyre share a single transparent pass. The source
 // matrix is the contact patch before wheel spin, with +Z pointing aft.
 // Reconstruct every droplet from simulation time so that pausing, seeking
 // and the subframes of a photograph agree without a particle history.
 function wetTracks(){
   const g=new T.BufferGeometry(),verts=[],spray=[],idx=[],cap=96
   const jet=new T.InstancedBufferAttribute(new Float32Array(4*cap),4)
   let state=251099
   const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
   for(let i=0;i<216;i++){
     const v=[(i%24+rand())/24,rand(),rand(),rand()],j=verts.length/3
     for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
       verts.push(x,y,i<72?1:0);spray.push(...v)
     }
     idx.push(j,j+1,j+2,j,j+2,j+3)
   }
   g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
   g.setAttribute('drift',new T.Float32BufferAttribute(spray,4))
   g.setAttribute('tyre',jet);jet.setUsage(T.DynamicDrawUsage)
   const roof=scene.userData.weather.awnings
   const shader={
     uniforms:{...roof?.uniforms,clock:{value:0},density:{value:0},night:{value:0}},
     depthWrite:false,transparent:true,
     vertexShader:`
       ${roof?.glsl||'float underSky(vec3 p,float lift){return 1.;}'}
       uniform float clock,density,night;
       attribute vec4 drift,tyre;
       varying vec4 light,cell;
       varying vec3 contact;
       void main(){
         float side=sign(tyre.x),speed=abs(tyre.x),back=step(.1,tyre.y);
         float pressure=smoothstep(1.1,16.,speed);
         float puff=position.z;
         // Flight time is twice the time to apex. Keep it fixed per
         // tracer so braking doesn't run a long-lived clock backwards.
         // Remove the highest trajectories first as the wheels slow down.
         float rise=(.42+1.57*drift.y)*mix(.68,1.,back);
         float period=rise*(2./9.81);
         float cycle=clock/period+drift.x+tyre.w;
         float u=fract(cycle),age=period*u;
         float pulse=fract(floor(cycle)*.618034+drift.w+tyre.w);
         // A dense spray at the contact fans out across the sidewalls.
         // Fine mist stays suspended in the airflow for longer than beads.
         float vx=(mix(-.58,-1.64,puff)+mix(2.55,3.72,puff)*drift.z+.36*pulse)*(.52+.48*pressure);
         float vz=(.54+.49*drift.w)*min(20.,speed);
         float outward=tyre.z*(.516*pulse-.19)+age*vx;
         float entrain=puff*(.026+.338*drift.w);
         float loft=(rise+entrain)*age-4.905*age*age;
         float run=tyre.z*.29+age*vz;
         vec3 path=vec3(side*outward,.018+loft,run);
         vec3 vel=vec3(side*vx,rise+entrain-9.81*age,vz);
         mat4 basis=viewMatrix*instanceMatrix;
         vec4 eye=basis*vec4(path,1.);
         vec3 course=mat3(basis)*vel;
         vec2 axis=course.xy+eye.xy*course.z/max(.03,-eye.z);
         float across=length(axis);
         axis=across>.00001?axis/across:vec2(1.,0.);
         float width=mix(.00122+.00263*drift.z,.047+(.267+.196*pulse)*u,puff);
         float stretch=mix(.00107*min(18.,across)*(.45+.79*pulse),width*.68,puff);
         vec2 shift=position.x*axis*(width+stretch)+position.y*vec2(-axis.y,axis.x)*width;
         // Fade where the moving volume intersects the local pavement.
         cell=vec4(position.xy,path.y+dot(shift,basis[1].xy),puff*(.1+pulse));
         contact=(instanceMatrix*vec4(path,1.)).xyz;
         eye.xy+=shift;
         gl_Position=projectionMatrix*eye;
         float fog=(1.-smoothstep(21.,39.,length(eye.xyz)))*smoothstep(.165,.59,-eye.z);
         float ageGate=smoothstep(.0,.094,u)*(1.-smoothstep(.39+.08*puff,1.,u));
         float alpha=mix(.32+.39*pulse,.015+.031*pulse,puff);
         float range=.44+.56*pressure;
         float alive=1.-smoothstep(range-.13,range+.12,drift.y);
         // Sample the road at release, not the current altitude of a bead.
         // A wet tread carries a diminishing film under the first span.
         vec3 origin=instanceMatrix[3].xyz+instanceMatrix[2].xyz*(age*speed);
         float sky=.52*underSky(origin,.35)
                  +.32*underSky(origin+instanceMatrix[2].xyz*1.64,.35)
                  +.16*underSky(origin+instanceMatrix[2].xyz*4.72,.5);
         float energy=alive*pressure*mix(.63,1.,back)*density*ageGate*fog*(.25+.75*sky);
         vec3 glow=mix(vec3(.686,.821,.926),vec3(.17,.251,.384),night)*mix(1.67,1.,puff);
         float lamps=back*night*exp(-abs(run-tyre.y)*1.51);
         glow+=vec3(.207,.029,.013)*lamps*mix(2.43,1.,puff);
         light=vec4(glow,alpha*energy);
       }`,
     fragmentShader:`
       varying vec4 light,cell;
       varying vec3 contact;
       void main(){
         float shape=max(0.,1.-dot(cell.xy,cell.xy));
         float alpha=light.a*shape*shape*smoothstep(.001,.029,cell.z);
         if(alpha<.00056)discard;
         vec3 color=light.rgb;
         vec2 district=contact.xz+vec2(870.,0.);
         if(dot(district,district)<1690000.)color+=min(vec3(.164),.41*districtLight(contact));
         if(cell.w>.01){
           vec2 eddy=cell.xy*vec2(18.,12.)+cell.w*vec2(17.,-21.);
           alpha*=.94+.27*sin(eddy.x+sin(eddy.y))*sin(eddy.y+.33*eddy.x);
         }
         gl_FragColor=vec4(color,alpha);
       }`
   }
   districtSkins.get(scene).attach(shader,[])
   const material=new T.ShaderMaterial(shader)
   const cloud=new T.InstancedMesh(g,material,cap)
   cloud.name='雨幕 · 车轮飞水';cloud.userData.travels=true;cloud.layers.set(1)
   cloud.count=0;cloud.visible=false;cloud.frustumCulled=false;cloud.renderOrder=3
   cloud.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(cloud)
   const place=new T.Matrix4(),turn=new T.Matrix4(),a=new V()
   function fan(base,x,y,z,yaw,side,tail,radius,speed,seed){
     if(!(speed>1.1)||cloud.count>=cap)return
     turn.makeRotationY(yaw);turn.setPosition(x,y,z)
     place.multiplyMatrices(base,turn)
     const i=cloud.count++
     cloud.setMatrixAt(i,place)
     jet.setXYZW(i,side*speed,tail,radius,((seed*53+54*side+(tail>0?17:0))%131)/131)
   }
   const close=(obj,cam)=>obj?.visible&&a.setFromMatrixPosition(obj.matrixWorld).distanceToSquared(cam.position)<47*47
   function start(t,cam){
     cloud.count=0
     const wet=scene.userData.weather,uniforms=material.uniforms
     uniforms.clock.value=t;uniforms.night.value=scene.userData.skyCycle.night
     uniforms.density.value=wet.rain.value*wet.wet.value
     if(uniforms.density.value<.002||cam.position.y>68)return false
     // Follow each sprung hub, including the brief waits at the junctions.
     if(typeof bridges!=='undefined'&&bridges.shuttles){
       const {fleet,odometer}=bridges.shuttles
       for(let i=0;i<fleet.length;i++){
         const {root,near,clock}=fleet[i]
         if(!close(root,cam)||!near.high.visible)continue
         const v=(odometer(clock(t+.078))-odometer(clock(t-.078)))/.156
         for(const hub of near.wheels){
           const {x,z}=hub.position
           fan(hub.matrixWorld,0,-.432,0,-pi*.5,Math.sign(z),x<0?1.197:0,.432,v,i+306)
         }
       }
       const van=bridges.response?.vehicle
       if(close(van,cam)&&typeof voyage!=='undefined'&&voyage.trip?.kind==='response'){
         const v=voyage.trip.drive*17
         for(const hub of van.children)if(hub.name.startsWith('海岬 · 前桥')||hub.name.startsWith('海岬 · 后桥')){
           const side=Math.sign(hub.position.x)
           fan(hub.matrixWorld,0,-.467,0,side<0?pi:0,side,hub.position.z>0?.986:0,.467,v,317)
         }
       }
     }
     for(const [m,n] of registers.cars){
       if(!m.parent.visible||!close(m,cam))continue
       const i=n-9201,v=Math.hypot(m.parent.position.x,m.parent.position.z)*(i%4<2?.00771:.00671)
       const heavy=i%3===1
       for(const sign of [-1,1]){
         fan(m.matrixWorld,sign*1.064,.002,heavy?-1.85:-1.767,0,sign,0,.463,v,n)
         if(heavy)fan(m.matrixWorld,sign*1.064,.002,1.056,0,sign,0,.463,v,n+66)
         fan(m.matrixWorld,sign*1.064,.002,heavy?2.147:1.76,0,sign,heavy?.712:1.099,.463,v,n)
       }
     }
     return true
   }
   function finish(){
     cloud.visible=cloud.count>0
     if(cloud.visible)cloud.instanceMatrix.needsUpdate=jet.needsUpdate=true
   }
   return {start,fan,finish}
 }
 const registers=transportPlates(),mist=wetTracks()
 const ledger=new Map(network.flow.map((c,i)=>[c,i+1201]))
 const left=new T.Matrix4(),right=new T.Matrix4(),wheelLocal=new T.Object3D()
 const layers=[],colors=[0xffb231,0xf1f5ff,0x41c5d5,0xcd4147,0x427dbc,0xe3f1f1]
 function prepare(m,name,count){
   const part=new T.InstancedMesh(m.geometry,m.material,count)
   part.name=name;part.castShadow=part.receiveShadow=true
   part.userData.travels=true;part.frustumCulled=false;part.visible=false
   part.instanceMatrix.setUsage(T.DynamicDrawUsage);part.count=0
   scene.add(part)
   return part
 }
 const sedans=sedanShell()
 // Keep the inside of the large coastal cars visible through the sloped
 // windshield. Fit the service car's own seals, instruments and headrests
 // against the same planes as its moving wipers.
 function outerWindows(){
   const cars=[],variants=new Map()
   scene.traverse(m=>{
     if(m.isMesh&&m.name==='环海巡逻车')cars.push(m)
   })
   function variant(m,i){
     const heavy=i===1,H=heavy?.31:i===2?.13:0
     const top=heavy?-1.13:-.855,rear=heavy?2.29:2.015
     const cabin=new T.Group(),b=kit.batch(cabin,'舱内车体 · 头枕与仪表')
     const h=1.99+H
     b.slab(0,1.183,.24,2.164,.027,4.518,.348,shadow)
     b.slab(0,1.197,-1.453,1.82,.079,.531,.119,cladding)
     b.slab(0,1.27,-1.485,1.798,.027,.501,.112,ink)
     b.slab(0,1.302,-1.303,1.59,.045,.181,.028,0x0f2131)
     b.box(.43,1.357,-1.287,.478,.126,.106,ink)
     b.box(.43,1.364,-1.231,.431,.088,.006,0x49cee1,.54)
     b.box(-.07,1.395,-1.333,.342,.221,.06,shadow)
     b.box(-.07,1.395,-1.301,.314,.197,.006,0x315a7e,.36)
     b.arc(.442,1.39,-1.045,.176,.016,ink,0,[-.49,0,0],tau,21,6)
     b.rod([.442,1.225,-1.315],[.442,1.39,-1.045],.048,shadow)
     b.box(.442,1.39,-1.045,.302,.076,.054,cladding)
     b.box(0,h-.159,top+.143,.369,.083,.048,shadow)
     b.rod([0,h-.161,top+.143],[0,h-.043,top+.164],.012,cladding)
     b.slab(0,h-.102,.566,1.84,.033,rear-top-.13,.24,ink)
     b.box(0,h-.114,1.037,1.32,.018,.08,0xffedd2,.17)
     for(const d of [-1,1]){
       const x=d*.462
       for(const z of [-.126,1.247]){
         b.slab(x,1.206,z,.669,.281+H*.35,.211,.068,0x374556)
         b.slab(x,1.466+H*.35,z,.614,.047,.207,.055,cladding)
         for(const q of [-1,1])b.rod([x+q*.092,1.486+H*.35,z],[x+q*.092,1.564+H*.35,z],.011,plain)
         b.slab(x,1.542+H*.35,z,.374,.151,.169,.041,0x1d2d3b)
         b.ellipse(x,1.692+H*.35,z,.18,.041,.081,0x223348,0,0,12)
         b.slab(x,1.681+H*.35,z,.357,.015,.161,.047,trim)
       }
       const side=(u,z,x=0)=>[d*(1.106-.14*u+x),1.186+(.804+H)*u,z]
       b.beam(side(0,-1.748),side(0,2.163),.054,.033,shadow)
       b.beam(side(0,.015),side(.976,.279),.149,.04,shadow)
       b.beam(side(0,1.566,.001),side(.967,1.374,.001),.079,.033,ink)
       b.beam(side(.9,top+.326),side(.9,rear-.346),.038,.033,ink)
       b.beam(side(.926,top+.326,.016),side(.926,rear-.346,.016),.013,.019,trim)
       b.beam(side(0,-1.67),side(.923,top+.25),.107,.073,ink)
       b.beam(side(0,2.107),side(.923,rear-.27),.12,.092,ink)
       b.beam([d*.762,1.186,-2.07],[d*.648,h-.062,top-(.049+.046*(1-H))],.061,.05,shadow)
       b.beam([d*.773,1.186,2.543],[d*.651,h-.05,rear+.037],.095,.048,ink)
       // Washer jets, locks, and the narrow air intake.
       for(const l of [.741,.852,.953]){
         const Z=-3.016+Math.max(0,l-.796)*.7
         b.ellipse(l*d,.81,Z,.026,.026,.008,0xfffddc,.99,0,12)
       }
       b.slab(d*.537,1.181,-2.113,.104,.029,.078,.014,ink)
       b.rod([d*.581,1.182,-1.958],[d*.593,1.209,-1.931],.011,ink)
       for(let n=0;n<14;n++)b.box(d*(.09+n*.041),1.192,-2.188,.027,.012,.103,shadow,0,-d*.09)
       b.beam([d*1.183,1.18,-1.079],[d*1.237,.942,-1.162],.014,.013,shadow)
       b.beam([d*1.18,1.18,.084],[d*1.225,.952,.085],.012,.014,shadow)
       b.beam([d*1.182,1.18,1.56],[d*1.224,.871,1.56],.014,.012,shadow)
       for(let j=0;j<7;j++)b.box(d*(.424+j*.065),1.202,2.156,.039,.011,.13,ink)
       if(!heavy)b.slab(.383*d,h+.214,.988,.473,.057,.39,.048,cladding)
       if(!heavy)for(let n=0;n<6;n++)b.box(d*.383,h+.272,.868+n*.044,.388,.009,.019,shadow)
     }
     b.finish()
     // Keep the bounding volumes and attribute layers of the fleet model.
     // The old opaque window faces yield to a continuous new glass shell.
     const geo=m.geometry,fx=geo.attributes.inlay.array,ix=geo.index.array
     for(let j=0;j<ix.length;j+=3)if(fx[ix[j]]===3)ix[j+1]=ix[j+2]=ix[j]
     geo.index.needsUpdate=true
     const windows=kit.batch(parent,'座舱 · 外海观察窗')
     hull(windows,[[1.185,1.102,-2.061,2.542,.34],[h-.019,.968,top-.019,rear,.33]],glass,2)
     const body=windows.finish()
     body.material=new T.ShaderMaterial({
       uniforms:{...sedans.material.uniforms,arch:{value:new V(h,top,rear)}},
       vertexShader:sedans.material.vertexShader.replace('modelMatrix*instanceMatrix','modelMatrix'),
       fragmentShader:'uniform vec3 arch;\n'+sedans.material.fragmentShader
        .replace('(p.y-.912)/.623','(p.y-1.185)/(arch.x-1.204)')
        .replace('p.z+1.633-u*.905','p.z+2.061-u*(2.042+arch.y)')
        .replace('step(1.964,p.z)','step(arch.z,p.z)')
        .replace('.431,(p.y-.93)*1.14','.47,(p.y-1.184)*1.29')
        .replace('gl_FragColor=vec4(color,min(.978,a));',
          'color*=vec3(.612,.735,.834);color+=.028*pow(1.-u,4.);gl_FragColor=vec4(color,min(.997,a+.027+.52*smoothstep(56.,112.,d)));'),
       side:T.DoubleSide,transparent:true,depthWrite:false
     })
     body.castShadow=false;body.receiveShadow=false
     return {body,cabin}
   }
   for(const m of cars){
     const i=(Number(m.parent.name.split('/')[1])-1)%3
     if(!variants.has(i))variants.set(i,variant(m,i))
     const {body,cabin}=variants.get(i),trim=m.parent.getObjectByName('近景饰件')
     m.parent.add(body.clone())
     if(trim)trim.add(cabin.clone())
   }
 }
 outerWindows()
 const far=[]
 scene.traverse(m=>{if(m.isInstancedMesh&&['巡游车','冷链配送车','环海巴士'].includes(m.name))far.push(m)})
 const wheels=prepare(makeWheels(),'车轮 · 近景',256)
 for(const [id,low] of far.entries()){
   const truck=id===4,bus=id===5
   const b=kit.batch(parent,'车体 · 承载结构')
   if(id<4)coupe(b,colors[id],id===0)
   else service(b,colors[id],truck)
   const tangent=bus?3.57:truck?2.09:1.549
   const radius=bus?.415:truck?.361:.335
   const width=id<4?.936:1.158
   for(const d of [-1,1])for(const z of [-tangent,tangent]){
     b.arc(d*width,radius,z,radius+.032,.034,shadow,0,orient(d),pi,16,4)
     b.arc(d*(width+.005),radius+.008,z,radius+.068,.016,cladding,0,orient(d),pi,16,4)
   }
   const near=prepare(b.finish(),'市区交通 · '+low.name,48)
   layers.push({id,low,near,tangent,radius,width,half:bus?5.28:truck?3.076:2.388})
 }

 // Screen-sized blooms are complemented by a pair of travelling highlights
 // on the road. Evaluate the real view vector against the water film.
 const glows=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-pi*.5),new T.ShaderMaterial({
   uniforms:{wet:scene.userData.weather.wet,dusk:{value:0},pavement:{value:globalThis.stock?.relief}},
   vertexShader:`
   varying vec3 vGround,vToEye;
   varying vec2 local;
   varying vec2 factors;
   void main(){
     vec3 across=instanceMatrix[0].xyz;
     vec3 up=instanceMatrix[1].xyz;
     vec3 along=instanceMatrix[2].xyz;
     vec3 world=(instanceMatrix*vec4(position,1.)).xyz;
     vec3 eye=cameraPosition-world;
     factors=vec2(instanceMatrix[1].y<0.?1.:0.,length(across));
     local=vec2(position.x*length(across),(position.z+.5)*length(along));
     vGround=world;
     vToEye=vec3(dot(eye,normalize(across)),dot(eye,normalize(up))*sign(up.y),dot(eye,normalize(along)));
     gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
   fragmentShader:`
   uniform float wet,dusk;
   uniform highp sampler2DArray pavement;
   varying vec3 vGround,vToEye;
   varying vec2 local,factors;
   void main(){
     vec3 E=normalize(vToEye);
     float red=factors.x,lightY=red>.5?.661:.622;
     vec2 asphalt=(texture(pavement,vec3(vGround.xz/1.614,0.)).xy-.5);
     vec3 N=normalize(vec3(asphalt.x*.69,1.,asphalt.y*.81));
     float x=abs(local.x),d=local.y;
     float illum=0.,reflection=0.;
     float intensity=(.18+.82*dusk);
     for(int i=0;i<2;i++){
       float signX=i==0?1.:-1.;
       vec3 a=vec3(signX*factors.y*.138-local.x,lightY,-d);
       float fall=1./max(dot(a,a),.17);
       vec3 L=normalize(a);
       float direct=max(0.,-L.z);
       vec3 halfVec=normalize(E+L);
       float shine=pow(max(0.,dot(halfVec,N)),153.);
       reflection+=shine*direct*min(1.,fall*7.);
       illum+=fall*max(0.,dot(L,N))*smoothstep(.17,.92,direct);
     }
     float bounds=(1.-smoothstep(.28,.484,x/factors.y))*(1.-smoothstep(3.1,6.34,d));
     float glints=(.13+wet*.91)*reflection;
     float flux=(mix(.39,.242,red)*illum+glints*1.69)*intensity;
     vec3 color=mix(vec3(.94,.97,.99),vec3(1.,.036,.005),red);
     gl_FragColor=vec4(color*flux,bounds*(1.-smoothstep(47.,91.,length(vToEye))));
   }`,
   depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
   side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending
 }),128)
 glows.name='街面灯影';glows.renderOrder=2;glows.frustumCulled=false
 glows.count=0;glows.visible=false;glows.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(glows)
 const placement=new T.Matrix4(),axle=new T.Matrix4(),p=new V()
 const crop=new T.Frustum(),cone=new T.Matrix4(),reflected=new V()
 function offscreen(p,r){
   for(let i=0;i<6;i++)if(crop.planes[i].distanceToPoint(p)<-r)return true
   return false
 }
 return function update(t,cam){
   glows.material.uniforms.dusk.value=scene.userData.skyCycle.night+.33*scene.userData.skyCycle.warmth
   glows.count=0;wheels.count=0
   sedans.count=0
   registers.start(cam)
   const wet=mist.start(t,cam)
   for(const [m] of registers.cars){
     if(!m.parent.visible||p.setFromMatrixPosition(m.matrixWorld).distanceToSquared(cam.position)>91*91)continue
     for(const z of [-1,1]){
       left.makeScale(6.034,-z,6.48*z);left.setPosition(0,.037,(2.862+3.24)*z)
       glows.setMatrixAt(glows.count++,right.multiplyMatrices(m.matrixWorld,left))
     }
   }
   if(cam.isCamera)crop.setFromProjectionMatrix(cone.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   const close=cam.isCamera?Math.min(135,Math.max(57,32.6*cam.projectionMatrix.elements[5])):86
   for(const {low,near,id,radius,width,tangent,half} of layers){
     let n=0;near.count=0
     for(let j=0;j<low.count;j++){
       low.getMatrixAt(j,placement)
       p.setFromMatrixPosition(placement)
       const d=p.distanceToSquared(cam.position)
       const pad=half+5
       if(cam.isCamera&&offscreen(p,pad)){
         reflected.copy(p);reflected.y*=-1
         if(offscreen(reflected,pad))continue
       }
       if(d>close*close||near.count>=48){
         if(n!==j)low.setMatrixAt(n,placement)
         n++
         continue
       }
       near.setMatrixAt(near.count++,placement)
       if(id<4&&sedans.count<192)sedans.setMatrixAt(sedans.count++,placement)
       const run=low.userData.runs[j],number=ledger.get(run)
       if(d<83*83){
         if(id<4){
           registers.set(placement,number,.469,2.417,.404,.116,1)
           registers.set(placement,number,.469,-2.417,.404,.116,-1)
         }else{
           registers.set(placement,number,.428,half+.109,.538,.15,1)
           registers.set(placement,number,.451,-half-.028,.485,.145,-1)
         }
       }
       const speed=Math.abs(run.v)*run.r
       const angle=-(speed*t/radius)%tau
       for(const side of [-1,1]){
         for(const z of [-tangent,tangent]){
           wheelLocal.position.set(side*(width-radius*.214),radius,z)
           if(wet&&d<47*47)mist.fan(placement,wheelLocal.position.x,0,z,0,side,z>0?half-z:0,radius,speed,number)
           wheelLocal.rotation.set(side*angle,side<0?pi:0,0,'YXZ')
           wheelLocal.scale.setScalar(radius);wheelLocal.updateMatrix()
           if(wheels.count<256)wheels.setMatrixAt(wheels.count++,axle.multiplyMatrices(placement,wheelLocal.matrix))
         }
         if(d>91*91||glows.count>=128)continue
         left.makeScale(5.6*width,-side,6.48*side)
         left.setPosition(0,.023,(half+3.24)*side)
         glows.setMatrixAt(glows.count++,right.multiplyMatrices(placement,left))
       }
     }
     low.count=n;low.visible=n>0
     near.visible=near.count>0
     if(near.visible)near.instanceMatrix.needsUpdate=true
   }
   registers.finish()
   mist.finish()
   for(const m of [glows,wheels,sedans]){
     m.visible=m.count>0
     if(m.visible)m.instanceMatrix.needsUpdate=true
   }
 }
}
