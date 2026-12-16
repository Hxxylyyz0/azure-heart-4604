// Six electric bridge shuttles share a shell, passenger fittings and glazing.
// Forward is local +X. +Z is the kerb side. Dimensions and sight lines are in metres.
function makeBayBus(T,scene,kit){
 const {batch,group,sign,vec,palette:P,cache}=kit,{ink,snow,pearl,ice,steel}=P
 const pi=Math.PI,tau=2*pi,pair=[-1,1],cs=Math.cos,sn=Math.sin,atan=Math.atan
 const seal=0x132130,tyre=0x1f242b,grip=0x354253,charcoal=0x222e37,brass=0xd69545,amber=0xfda444,
       mop=0xddd4bd,alloy=0xadb6b7,piping=0x57777a,teal=0x195665,foam=0x203b4d,orange=0xe75726
 const tube=[pi*.5,0,0],cap=[0,pi*.5,0],theta=atan(.247),c=cs(theta),s=sn(theta)
 const face=y=>3.336-.247*(y-1.147)
 const blank=new T.Group(),structure=group(blank,'客厢 · 共用骨架')
 const b=batch(structure,'跨海巴士车体',{cast:true})
 const bodyFx=-2.25
 // A moulded box uses the vertex rows nearest the sides as its edge radius.
 function rounded(batch,x,y,z,w,h,d,r,col,a=0,shine=0,cushion=''){
   let size=[w,h,d],key='bayRoll'+[...size,r,cushion].join(':')
   const g=cache(key,()=>{
     // Add only the three extra width samples per side that describe
     // the side bolster and the recessed seam on a padded seat.
     const g=new T.BoxGeometry(w,h,d,3,3,cushion?9:3)
     const pos=g.attributes.position,norm=g.attributes.normal
     for(let i=0;i<pos.count;i++){
       const f=(v,l)=>Math.sign(v)*(l*.5-r+(Math.abs(v)>.32*l?r:0))
       const z0=pos.getZ(i),section=Math.round(Math.abs(z0)*9/d-.5)
       const zp=cushion?Math.sign(z0)*(d*.5-[r+.062,r+.034,r+.028,r,0][section]):f(z0,d)
       const p=vec(f(pos.getX(i),w),f(pos.getY(i),h),zp)
       const u=vec(...size).multiplyScalar(.5).addScalar(-r)
       const v=p.clone().clamp(u.clone().negate(),u)
       const n=p.sub(v).normalize()
       v.addScaledVector(n,r)
       if(cushion&&n[cushion]>.1){
         v[cushion]+=[-.0035,-.0045,.001,.0015,.0015][section]*n[cushion]
         n.z-=[0,.22,.18,.012,0][section]*Math.sign(z0)*n[cushion]
         n.normalize()
       }
       pos.setXYZ(i,v.x,v.y,v.z);norm.setXYZ(i,n.x,n.y,n.z)
     }
     return g
   })
   batch.geo(g,[x,y,z],[1,1,1],col,shine,a)
 }
 const rod=(a,u,r,col,k=0)=>b.rod(a,u,r,col,k,r,10)
 const line=(a,u,w,h,col,k=0)=>b.beam(a,u,w,h,col,k)
 // Sill, wheel wells and floor. The body panels stop at the arch instead
 // of covering the tyres with a parked silhouette.
 b.slab(0,.174,0,6.19,.301,1.402,.108,charcoal)
 b.slab(0,.442,0,6.46,.138,1.419,.128,grip)
 b.box(0,.566,0,6.367,.064,1.761,piping)
 b.box(-.09,.6,-.067,6.192,.008,1.616,grip)
 // Align the nonslip runner with the gap between the two armrests.
 b.box(-.729,.606,.19,4.902,.01,.548,0x6d7781)
 for(const q of pair){
   b.box(-.729,.612,.19+q*.247,4.832,.002,.013,0xc69848)
   for(const l of [-2.123,2.123]){
     b.slab(l,.469,.841*q,1.114,.446,.437,.064,grip)
     b.slab(l,.902,.81*q,1.126,.031,.48,.063,charcoal)
     const arc=a=>[l+.525*cs(a),.403+.525*sn(a),1.096*q]
     let last=arc(0)
     for(let j=1;j<=20;j++){
       const now=arc(j*pi/20)
       b.poly(last,now,[now[0],1.014,now[2]],[last[0],1.014,last[2]],snow,bodyFx,q<0)
       line(last,now,.039,.047,seal)
       last=now
     }
     for(const j of pair)b.box(l+j*.524,.356,1.095*q,.04,.096,.059,seal)
     b.rod([l,.415,.616*q],[l,.415,.974*q],.267,tyre,0,.346,18)
   }
   b.box(0,.655,1.052*q,3.189,.695,.093,snow,bodyFx)
   for(const j of pair)b.box(2.86*j,.655,1.048*q,.43,.698,.1,snow,bodyFx)
   b.box(0,1.08,q*1.062,6.13,.179,.119,snow,bodyFx)
   b.box(0,1.162,q*1.058,6.121,.054,.14,seal)
   b.box(.02,1.148,q*.997,6.066,.042,.045,alloy)
   b.box(-.029,.984,q*1.001,5.837,.279,.052,mop)
   for(const x of [-1.452,-.03,1.466])b.box(x,.481,1.1*q,.034,.225,.006,seal)
   for(const j of [-2.85,-1.432,-.069,1.508,2.804]){
     b.box(j,.948,1.132*q,.097,.046,.018,ink)
     b.box(j,.948,1.143*q,.073,.033,.009,j<-2.6?0xf24719:amber,.46)
   }
   const entries=q<0?[-2.975,-1.947,-1.012,-.067,.882,1.818,2.749]:[-2.975,-1.947,-1.012,-.067,.559,1.519,2.749]
   for(const x of entries){
     b.box(x,1.841,q*1.075,.065,1.356,.069,seal)
     b.box(x,1.829,q*1.024,.083,1.356,.036,mop)
     b.box(x,2.34,q*1.016,.126,.053,.057,piping)
   }
   b.box(-.104,2.302,1.084*q,5.761,.041,.034,seal)
   b.box(-.088,2.465,q*1.083,5.899,.074,.082,grip)
   line([3.068,1.157,q*1.074],[2.735,2.453,q*1.074],.127,.095,seal)
   line([3.059,1.154,q*1.111],[2.74,2.462,q*1.111],.058,.043,snow)
   line([3.318,1.165,.939*q],[2.989,2.45,.939*q],.107,.116,seal)
   line([3.29,1.171,.878*q],[2.97,2.45,.878*q],.06,.052,mop)
   line([3.37,1.172,.97*q],[3.053,2.45,.97*q],.041,.043,pearl)
   b.box(-3.232,1.81,.878*q,.143,1.366,.115,snow,bodyFx)
   b.box(-3.221,1.813,.813*q,.108,1.343,.033,seal)
   // Articulated front mirrors and amber repeaters.
   rod([2.78,2.281,.997*q],[2.903,2.244,1.28*q],.027,grip)
   rod([2.903,2.244,1.28*q],[2.96,2.049,1.28*q],.024,seal)
   rounded(b,2.913,1.998,q*1.269,.129,.306,.174,.037,seal,-q*.232)
   b.box(2.846,2.01,q*1.256,.016,.257,.147,0x7395ae,2,-q*.232)
   b.box(2.932,1.988,q*1.353,.081,.028,.011,amber,.51,-q*.232)
 }
 b.slab(0,.244,0,3.182,.183,2.227,.048,charcoal)
 b.slab(0,.243,0,3.14,.042,2.263,.031,alloy)
 // Front and back fascias are discrete so that one can see all the way
 // through the empty passenger aisle. The windscreen is raked by theta.
 for(let d of pair){
   b.slab(d*3.183,.342,0,.273,.816,2.166,.151,snow,bodyFx)
   b.slab(d*3.224,.244,0,.262,.211,2.142,.099,ink)
   b.slab(d*3.24,.36,0,.265,.093,2.149,.086,pearl)
   b.box(d*3.34,1.141,0,.042,.081,1.924,seal)
   if(d<0)b.box(-3.274,1.787,0,.052,1.26,.038,ink)
   for(const q of pair){
     b.slab(d*3.283,.598,.715*q,.174,.276,.516,.081,seal)
     b.box(d*3.376,.677,.692*q,.024,.041,.351,d===1?snow:0xe92221,.88)
     for(const off of [-.096,0,.096]){
       const z=q*(.704+off)
       b.rod([3.361*d,.778,z],[d*3.38,.778,z],.046,alloy,0,.045,12)
       b.rod([3.378*d,.778,z],[d*3.384,.778,z],.039,d>0?0xfffada:0xf53515,.96,.034,14)
     }
   }
   for(let j=0;j<6;j++)b.box(d*3.33,.648+.036*j,0,.047,.019,.797,grip)
   b.box(d*3.356,.535,0,.022,.177,.531,seal)
   b.box(d*3.37,.535,0,.008,.159,.505,alloy)
   b.rod([d*3.316,.957,0],[d*3.346,.957,0],.077,grip,0,.077,28)
   b.rod([d*3.34,.957,0],[d*3.354,.957,0],.059,ice,.31,.057,6)
 }
 b.loft([-.109,2.429,0,6.29,2.227,.238],[-.109,2.628,0,6.296,2.217,.242],snow,bodyFx)
 b.loft([-.109,2.626,0,6.298,2.212,.24],[-.183,2.795,0,5.942,2.097,.229],pearl,bodyFx,snow)
 b.slab(-.91,2.792,0,2.736,.116,1.47,.148,ink)
 for(const l of [-1.61,-.253]){
   b.cylinder(l,2.907,0,.421,.41,.041,charcoal,0,29)
   for(let k=0;k<7;k++){
     const a=k*tau/7
     b.box(l+.21*cs(a),2.946,-.21*sn(a),.356,.019,.094,steel,0,a+.309)
   }
   b.cylinder(l,2.94,0,.107,.105,.024,grip,0,12)
   for(let r of [.172,.253,.334,.416])b.arc(l,2.971,0,r,.006,alloy,0,tube,tau,28,4)
 }
 b.slab(1.432,2.781,0,1.199,.081,1.482,.074,grip)
 for(let j=0;j<8;j++)b.box(1.021+.113*j,2.859,0,.068,.029,1.29,snow)
 b.box(-3.258,2.31,0,.112,.245,1.44,seal)
 b.box(face(2.327)-.033,2.32,0,.11,.231,1.81,seal,0,[0,0,theta])
 b.box(2.972,2.31,0,.134,.184,1.779,0x17253c,0,[0,0,theta])
 b.box(2.906,2.297,0,.052,.219,1.71,mop)
 b.box(2.878,2.298,0,.014,.163,1.21,ink)
 b.box(1.029,.922,1.093,.985,1.313,.053,ink)
 for(const x of [.795,1.264]){
   b.box(x,1.005,1.132,.441,.84,.024,grip)
   b.box(x,1.021,1.147,.345,.772,.015,0x44728a,2)
   b.box(x,.493,1.136,.43,.113,.019,charcoal)
 }
 for(let x of [.565,1.03,1.513])b.box(x,1.474,1.119,.042,2.034,.04,seal)
 b.box(1.028,.378,1.126,.984,.066,.151,ink)
 b.box(1.028,.406,1.136,.956,.027,.154,amber)
 b.box(1.03,2.387,1.133,.995,.098,.027,seal)
 b.box(1.03,2.375,1.149,.843,.022,.009,0xfef8de,.71)
 b.finish()
 // Moulded passenger seats, the hatch step, grab rails and ventilated ceiling.
 const inner=group(blank,'巴士 · 乘客区')
 const d=batch(inner,'接驳车 · 座舱及扶手',{receive:true})
 const cloth=batch(inner,'巴士 · 缝线软座'),calls=[]
 d.box(-.199,2.408,0,6.032,.037,2.108,0xf3ede4,.075)
 for(let q of pair){
   d.box(-.079,2.344,q*.84,5.871,.099,.316,mop,.076)
   d.box(-.094,2.285,q*.82,5.802,.026,.171,piping)
   for(let j=0;j<4;j++){
     const x=j*1.411-2.219
     d.box(x,2.283,.621*q,1.243,.192,.121,alloy)
     d.box(x,2.18,.621*q,1.164,.027,.078,0xfff2d4,.952)
     for(let k=0;k<11;k++)d.box(x-.43+k*.086,2.263,q*.82,.049,.019,.136,charcoal)
   }
   const hand=.19+q*.32
   for(const x of [-2.751,-1.586,-.45,.484,1.76]){
     d.rod([x,2.22,q*.565],[x,2.055,hand],.015,grip)
     d.rod([x,2.403,hand],[x,2.061,hand],.017,alloy)
     d.box(x,2.073,hand,.109,.077,.069,grip)
   }
   d.rod([-3.08,2.061,hand],[2.02,2.061,hand],.016,brass)
   for(let j=0;j<6;j++){
     let x=-2.399+j*.693
     d.box(x,2.061,hand,.046,.054,.054,0x222a31)
     d.box(x,1.997,hand,.03,.125,.015,teal)
     d.arc(x,1.889,hand,.057,.011,amber,0,0,tau,18,5)
   }
   for(let x of [-2.91,-1.017,-.061,.556,1.573]){
     d.rod([x,1.136,q*.985],[x,2.326,q*.985],.017,alloy)
     if(x<1.1){
       // On the window side place the switch aft of the reclined back.
       // The vertical grab pole stays aligned with the window mullion.
       const X=x-(q<0&&x>-1.1&&x<0?.106:0)
       if(X!==x)d.box((X+x)/2,1.372,q*.987,.128,.04,.024,alloy)
       d.rod([x,1.343,q*.985],[x,1.401,q*.985],.021,grip)
       rounded(d,X,1.371,q*.956,.088,.111,.053,.018,amber)
       d.rod([X,1.37,q*.931],[X,1.37,q*.922],.035,seal,0,.034,22)
       d.rod([X,1.37,q*.923],[X,1.37,q*.914],.029,0xec3426,.19,.026,22)
       calls.push([X,q])
     }
   }
   d.box(-.058,1.152,.994*q,5.951,.068,.036,0x8b633e)
   d.box(-.078,1.186,.995*q,5.893,.011,.033,0xcca775)
 }
 for(let x of [-2.87,-1.922,-.987,-.035,.914,1.854])
   d.box(x,2.375,0,.029,.039,1.135,0xbba991)
 d.box(1.022,.623,.897,.94,.038,.302,grip)
 for(const x of [.62,1.45]){
   d.rod([x,.636,.771],[x,2.235,.765],.019,amber)
   d.rod([x,1.059,.766],[x,1.054,.964],.019,alloy)
   d.rod([x,2.203,.766],[x,2.301,.872],.019,steel)
   d.box(x,.65,.771,.077,.051,.092,seal)
 }
 // In the near cabin each three-point belt rests on its own seat, not in
 // the aisle. Webbing, instruction cards and the 14 number plates share one atlas.
 const hardware='巴士 · 座舱织带与翻板',f=batch(inner,hardware,{receive:true})
 const print=document.createElement('canvas')
 print.width=print.height=1024
 const pen=print.getContext('2d'),rect=(x,y,w,h,col)=>{pen.fillStyle=col;pen.fillRect(x,y,w,h)}
 const label=(s,x,y,n,col)=>{pen.fillStyle=col;pen.font='bold '+n+'px "Microsoft YaHei", sans-serif';pen.fillText(s,x,y)}
 const navy='#143b49',ivory='#f4efdb',marigold='#efa94a'
 rect(0,0,1024,1024,'#fff')
 // Pale laminate recess with a fine safety legend and line motif.
 rect(0,0,560,320,'#becaca');rect(10,10,540,300,'#e6e5d9')
 for(let k=0;k<4;k++){
   pen.strokeStyle=['#9ebbbc','#a9c1bc','#c0ccbe','#d8d7bd'][k]
   pen.lineWidth=4;pen.beginPath();pen.moveTo(11,168+k*18)
   pen.bezierCurveTo(190,182+k*18,248,83+k*25,549,127+k*14);pen.stroke()
 }
 rect(32,55,7,23,marigold);label('BAYLINE   /   环湾交通',52,74,23,navy)
 label('下车前请收起小桌板',31,272,24,navy)
 label('STOW BEFORE LEAVING',307,271,18,navy)
 // The rear bulkhead has no following row. Its inspection panel carries
 // the interchange graphic in place of a table nobody could use.
 rect(0,334,560,320,navy)
 label('跨海接驳   /   BAY SHUTTLE',33,399,31,ivory)
 rect(68,490,424,7,marigold)
 for(let i=0;i<3;i++){
   const xx=68+i*212
   pen.beginPath();pen.arc(xx,493.5,17,0,tau);pen.fillStyle=ivory;pen.fill()
   pen.beginPath();pen.arc(xx,493.5,8,0,tau);pen.fillStyle=navy;pen.fill()
   label(['内城','跨海桥','外城'][i],xx-(i===1?40:27),558,27,ivory)
 }
 label('换乘  /  蔚蓝之心    4604',30,617,21,'#80dddd')
 // Woven nylon: selvedge, diagonal rib and double rows of stitching.
 rect(588,0,78,704,'#35414d')
 for(let j=-66;j<690;j+=5){
   pen.lineWidth=1.8;pen.strokeStyle='#586576';pen.beginPath()
   pen.moveTo(591,j);pen.lineTo(663,j+44);pen.stroke()
 }
 for(let j=0;j<704;j+=10)for(let x0 of [598,656])rect(x0,j,2,6,'#c2bcaa')
 for(let i=0;i<14;i++){
   const u=686+i%2*162,v=14+Math.floor(i/2)*84
   rect(u,v,152,72,navy);rect(u+9,v+8,7,56,marigold)
   label('0'+(5-Math.floor(i/3))+'ABC'[i%3],25+u,v+53,46,ivory)
 }
 rect(18,747,270,105,'#b3231b');label('STOP',46,827,74,ivory)
 rect(18,872,268,62,'#ce3623');label('P R E S S',48,919,46,ivory)
 rect(327,756,644,28,'#1c5359')
 for(let x=328;x<968;x+=10)rect(x,768,6,5,'#96bfb0')
 for(const [x,q] of calls){
   const key=(u,v)=>[x-q*u,1.37+v,q*.913]
   f.poly(key(-.02,-.008),key(.02,-.008),key(.02,.008),key(-.02,.008),0xffffff,-130)
 }
 let ordinal=0
 function fittings(x,y,z){
   const id=ordinal++,side=z<-.55?-1:1
   const rot=[0,0,.139],co=cs(.139),si=sn(.139)
   const sash=(h,u=0,d=0)=>[x-.141+.043/co-(h-.321)*si/co+.007+.005*sn(pi*(h-.05)/.455)-d,
                         y+h,z+side*(.152-.039*(h-.05)/.455)+u]
   for(let i=0;i<5;i++){
     const a=.05+.091*i,b=a+.091
     f.poly(sash(a,-.022),sash(a,.022),sash(b,.022),sash(b,-.022),0xffffff,-101-i,true)
     for(const q of pair){
       const e=q*.022
       f.poly(sash(a,e,.0025),sash(a,e),sash(b,e),sash(b,e,.0025),seal,0,q<0)
     }
   }
   for(const q of pair){
     // Stitching at the inner edges of the raised bolsters.
     const back=(u,v)=>[x-.141+.0405*co-si*v,y+.321+.0405*si+co*v,z+q*.124+u]
     const base=(u,v)=>[x+v,y+.045,z+q*.127+u]
     f.poly(back(-.002,-.238),back(.002,-.238),back(.002,.19),back(-.002,.19),0xffffff,-132,true)
     f.poly(base(-.002,-.065),base(.002,-.065),base(.002,.202),base(-.002,.202),0xffffff,-133)
   }
   // Retractor slot, shoulder guide and a sliding metal tongue with open keyway.
   for(const h of [.05,.505]){
     const [X,Y,Z]=sash(h)
     rounded(f,X-.004,Y,Z,.021,.032,.064,.008,seal,rot)
     f.box(X+.008,Y,Z,.004,.008,.05,ink,0,rot)
   }
   const [X,Y,Z]=sash(.239+.019*sn(2.67*id+.41))
   rounded(f,X+.005,Y,Z,.015,.038,.061,.006,grip,rot)
   for(const q of pair)f.box(X+.014,Y-.029,Z+q*.011,.004,.025,.007,alloy,0,rot)
   f.box(X+.016,Y-.044,Z,.004,.008,.029,alloy,0,rot)
   // Tether rooted in the cushion seam, release and latch aperture on top.
   const B=z-side*.181
   f.beam([x-.047,y+.019,B],[x-.008,y+.089,B],.02,.024,seal)
   rounded(f,x-.008,y+.096,B,.06,.061,.036,.009,grip,[0,0,-.16])
   f.box(x-.002,y+.126,B,.042,.005,.029,seal,0,[0,0,-.16])
   rounded(f,x-.001,y+.13,B+side*.006,.04,.009,.014,.0035,0xfa452d,[0,0,-.16],-110)
   const cap=(u,v)=>[x-.001+cs(.16)*u+sn(.16)*.0052,y+.13-sn(.16)*u+cs(.16)*.0052,B+side*.006-v]
   f.poly(cap(-.015,-.0034),cap(.015,-.0034),cap(.015,.0034),cap(-.015,.0034),0xffffff,-131)
   f.box(x-.002,y+.1285,B-side*.006,.032,.003,.004,0x060910,0,[0,0,-.16])
   // Plane coordinates on the reclined seat back. 'out' points aft.
   const tp=(u,v,out)=>[x-.207-co*out-si*v,y+.298-si*out+co*v,z+u]
   const pad=(u,v,out,d,h,w,col)=>f.box(...tp(u,v,out),d,h,w,col,0,rot)
   const card=(v,w,h,out,tag)=>f.poly(tp(-w,v-h,out),tp(w,v-h,out),tp(w,v+h,out),tp(-w,v+h,out),0xffffff,tag)
   rounded(d,...tp(0,-.01,.054),.021,.25,.327,.009,grip,rot)
   pad(0,.156,.049,.009,.038,.079,alloy)
   card(.156,.036,.016,.054,-201-id)
   if(id<3){
     card(-.01,.125,.074,.065,-120)
     for(const q of pair)for(const l of pair)f.rod(tp(q*.139,l*.089-.01,.063),tp(q*.139,l*.089-.01,.067),.004,alloy)
     return
   }
   // Stowed tray. The moulded lip protects a recessed veneer on the back.
   rounded(f,...tp(0,-.01,.076),.022,.189,.291,.009,alloy,rot)
   card(-.01,.134,.077,.088,-121)
   for(const q of pair){
     pad(q*.143,-.01,.086,.008,.156,.008,mop)
     pad(q*.107,-.105,.078,.03,.032,.027,seal)
     f.rod(tp(q*.131,-.105,.093),tp(q*.077,-.105,.093),.011,steel,-122)
     f.rod(tp(q*.133,-.105,.093),tp(q*.119,-.105,.093),.006,brass)
   }
   pad(0,-.098,.089,.009,.009,.154,mop)
   pad(0,.099,.078,.027,.022,.059,seal)
   rounded(f,...tp(0,.085,.095),.012,.038,.03,.005,grip,rot)
   pad(0,.073,.102,.004,.008,.024,amber)
   f.rod(tp(0,.096,.099),tp(0,.096,.103),.006,alloy)
 }
 function wrapFittings(){
   const mesh=f.finish(),g=mesh.geometry,a=g.attributes.inlay
   const uv=new T.BufferAttribute(new Float32Array(2*a.count),2)
   let k=0
   for(let i=0;i<a.count;i++){
     const n=-a.getX(i)
     if(!i||a.getX(i-1)!==-n)k=0
     const right=k===1||k===2,up=k>=2
     let u=958,v=936
     if(n>=101&&n<=105){u=right?662:592;v=686-(n-101+Number(up))*134}
     if(n===120||n===121){u=right?555:5;v=(n===120?334:0)+(up?5:315)}
     if(n===130){u=right?285:21;v=up?750:849}
     if(n===131){u=right?283:21;v=up?875:931}
     if(n===132||n===133){u=up?(n===132?965:728):330;v=right?762:778}
     if(n>=201){u=686+(n-201)%2*162+(right?150:2);v=14+Math.floor((n-201)/2)*84+(up?2:70)}
     uv.setXY(i,u/1024,1-v/1024);k=(k+1)%4
   }
   g.setAttribute('uv',uv)
   const map=new T.CanvasTexture(print);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   const trim=new T.MeshPhongMaterial({map,vertexColors:true,specular:0x2c3131,shininess:24})
   // Warm diffuse return from the two continuously lit ceiling strips.
   trim.onBeforeCompile=p=>{
     p.fragmentShader=p.fragmentShader.replace('#include <emissivemap_fragment>',
       'totalEmissiveRadiance += diffuseColor.rgb * vec3(.161,.138,.104);')
   }
   mesh.material=trim
 }
 // Green, amber, blue flecks on moquette cushions. A small rise on each
 // front edge keeps the piping out of the mesh even at the back seat.
 function chair(x,z,pilot){
   const w=pilot?.52:.409,ypad=pilot?1.032:1.002
   // Only the outer seat of each rear pair actually sits on a wheel well.
   const raised=Math.abs(x)>1.56&&Math.abs(z)>.57
   if(raised){
     d.box(x+(x< -2?.06:-.08),.939,z,.17,.013,.19,seal)
     rounded(d,x,ypad-.04,z,.427,.034,w+.01,.014,ink)
   }else{
     const cap=pilot?.946:ypad-.115
     d.box(x,(.619+cap)/2,z,.217,cap-.619,.114,grip)
     d.box(x,.615,z,.32,.026,pilot?.198:w*.632,seal)
     for(const l of pair)for(const side of pair){
       const X=x+l*.127,Z=z+side*(pilot?.076:.102)
       f.rod([X,.628,Z],[X,.634,Z],.007,alloy,0,.006,6)
     }
     if(pilot)rounded(d,x,ypad-.058,z,.427,.073,w+.01,.03,ink)
     else rounded(d,x,ypad-.068,z,.427,.102,w+.01,.044,ink)
   }
   rounded(cloth,x+.019,ypad,z,.466,.095,w,.037,pilot?0x354959:teal,0,0,'y')
   rounded(d,x-.207,ypad+.298,z,.091,.611,w+.009,.04,foam,[0,0,.139])
   rounded(cloth,x-.141,ypad+.321,z,.086,.572,w-.004,.038,pilot?0x526660:0x1c7777,[0,0,.139],0,'x')
   rounded(cloth,x-.183,ypad+.61,z,.109,.172,w-.022,.049,pilot?charcoal:0x1c575d,[0,0,.121])
   for(let side of pair){
     const edge=z+side*(w*.5-.028)
     d.rod([x-.102,ypad+.095,edge],[x-.163,ypad+.548,edge],.0038,alloy)
     d.rod([x-.172,ypad+.541,edge],[x-.268,ypad+.551,edge],.011,seal)
   }
   if(!pilot){
     // Leave enough room between the shell and the bar to curl fingers.
     d.rod([x-.344,ypad+.522,z-w*.36],[x-.344,ypad+.522,z+w*.36],.013,amber)
     for(const q of pair){
       const Z=z+w*.36*q
       d.rod([x-.344,ypad+.522,Z],[x-.264,ypad+.519,Z],.012,grip)
       d.rod([x-.294,ypad+.52,Z],[x-.274,ypad+.519,Z],.018,alloy)
     }
   }
   if(pilot||z>-.55){
     const side=z>0?-1:1,Z=z+side*(.013+w*.5)
     d.box(x-.16,ypad+.103,Z,.044,.223,.032,seal)
     rounded(d,x-.017,ypad+.201,Z,.345,.056,.044,.019,grip)
   }
   if(!pilot)fittings(x,ypad,z)
 }
 for(const x of [-2.554,-1.637,-.719,.211,1.124]){
   chair(x,-.758,false);chair(x,-.319,false)
   if(x<.7)chair(x,.697,false)
 }
 chair(2.012,-.459,true)
 wrapFittings()
 // Entry validator, screen behind the driver and amber transverse rail.
 // Step the cab partition over the front wheel well.
 d.box(1.613,1.3455,-.458,.039,.825,.884,foam)
 d.box(1.613,.77,-.292,.039,.328,.552,foam)
 d.box(1.613,.622,-.292,.05,.038,.552,seal)
 d.box(1.612,1.731,-.443,.061,.051,.912,seal)
 d.box(1.575,1.411,-.433,.056,.295,.432,mop)
 d.rod([1.821,.609,.114],[1.821,2.389,.114],.019,alloy)
 d.rod([1.821,.824,.114],[1.821,1.248,.114],.023,brass)
 d.rod([1.821,1.254,.114],[1.692,1.17,.28],.022,grip)
 rounded(d,1.697,1.129,.278,.115,.259,.185,.042,amber,[0,0,-.133])
 d.box(1.635,1.152,.279,.018,.131,.135,seal,0,[0,0,-.133])
 d.box(1.626,1.17,.279,.012,.05,.117,0x3ae5d3,.33,[0,0,-.133])
 d.rod([1.681,1.04,.278],[1.622,1.04,.278],.035,foam)
 // Instrument binnacle and textured rubber dashboard. All switches are in
 // local coordinates so that one can look out, back or down on a gradient.
 d.slab(2.997,.628,0,.454,.543,1.786,.174,foam)
 d.slab(2.879,1.139,0,.611,.082,1.898,.09,charcoal)
 d.slab(2.764,1.198,0,.574,.092,1.899,.079,grip)
 d.slab(2.778,1.151,0,.635,.044,1.902,.082,0x9e7553)
 d.slab(2.745,1.193,0,.613,.014,1.879,.071,alloy)
 d.box(3.113,1.211,0,.238,.043,1.852,seal)
 for(let i=-15;i<=15;i++)d.box(3.107,1.239,i*.054,.084,.019,.021,0x14191f)
 d.box(2.788,1.326,-.426,.354,.173,.87,charcoal,0,[0,0,-.13])
 d.box(2.628,1.357,-.421,.104,.262,.82,0x1b222b,0,[0,0,-.19])
 d.box(2.577,1.378,-.423,.018,.211,.789,seal,0,[0,0,-.19])
   rounded(d,2.785,1.489,-.42,.432,.032,.88,.013,0x2a333a,[0,0,-.058])
   d.box(2.573,1.497,-.421,.012,.011,.852,alloy)
   for(let j=-10;j<=10;j++)d.box(2.931,1.5-.021,-.419+.036*j,.079,.002,.014,0x182129,0,[0,0,-.058])
 d.box(2.558,1.306,.267,.117,.327,.411,grip,0,[0,0,-.209])
 d.box(2.493,1.315,.265,.023,.296,.382,0x1b212c,0,[0,0,-.209])
 for(let z of [-.878,.519,.835]){
   d.box(2.566,1.28,z,.071,.131,.128,seal)
   for(let k=-2;k<=2;k++)d.box(2.522,1.28+.022*k,z,.038,.008,.109,steel)
 }
 for(let j=0;j<2;j++)for(let k=0;k<5;k++){
   const z=.52+(k+.5)*.064
   d.box(2.667+.078*j,1.295,z,.07,.017,.053,seal)
   d.box(2.663+.078*j,1.308,z,.054,.021,.039,k===2&&!j?orange:k===0&&j?0x307480:grip)
   d.box(2.654+.078*j,1.319,z,.007,.003,.021,k===2?amber:pearl,.234)
 }
 d.rod([2.644,1.003,-.453],[2.252,1.232,-.453],.061,grip,0,.038,13)
 d.rod([2.334,1.192,-.452],[2.312,1.294,-.723],.014,seal)
 d.rod([2.312,1.294,-.723],[2.305,1.295,-.773],.028,charcoal)
 d.rod([2.334,1.192,-.452],[2.312,1.296,-.195],.014,seal)
 d.box(2.366,1.249,-.277,.08,.03,.105,grip)
 d.box(2.333,1.245,-.277,.012,.036,.097,0x314353)
 d.finish()
 const seats=cloth.finish()
 const fabric=new T.MeshPhongMaterial({vertexColors:true,specular:0x111b1e,shininess:6})
 fabric.userData.coast='busseat';seats.material=fabric
 const wheelRig=group(inner,'巴士 · 仪表台',2.233,1.259,-.457)
 wheelRig.rotation.set(-1.165,-pi*.5,0,'YXZ')
 const steering=group(wheelRig,'巴士 · 方向盘')
 const h=batch(steering,'方向盘 · 座舱')
 h.arc(0,0,0,.213,.018,charcoal,0,0,tau,39,10)
 h.arc(0,0,0,.202,.007,0x766550,0,0,tau,39,7)
 for(const v of [0,pi,-pi*.5]){
   h.beam([.052*cs(v),.052*sn(v),0],[.203*cs(v),.203*sn(v),0],.041,.028,grip)
   h.beam([.058*cs(v),.058*sn(v),.015],[.175*cs(v),.175*sn(v),.015],.016,.009,alloy)
 }
 h.rod([0,0,-.034],[0,0,.037],.08,charcoal,0,.064,27)
 h.rod([0,0,.036],[0,0,.04],.034,alloy,0,.032,24)
 h.rod([0,0,.04],[0,0,.041],.025,teal,0,.025,6)
 h.finish()
 // Continuous, two-sided glazing. The two rain blades and the beads on the
 // laminated front light use one physical pivot and the same angular sweep.
 const sky=scene.userData.skyCycle,weather=scene.userData.weather
 const water=weather?.rain||{value:0},clock=weather?.time||{value:0}
 const stroke={value:.067}
 const glass=new T.MeshPhongMaterial({specular:0x728b9d,transparent:true,shininess:73,
        side:T.DoubleSide,depthWrite:false,color:0x7298a0,opacity:.314})
 glass.forceSinglePass=true
 glass.customProgramCacheKey=()=>'baybus-glass-3'
 glass.onBeforeCompile=sh=>{
   const skybox=typeof districtSkins!=='undefined'&&districtSkins.get(scene)
   if(!skybox)return
   skybox.attach(sh,['reflection'])
   Object.assign(sh.uniforms,{bayBusRain:water,bayBusTime:clock,bayBusWiper:stroke,bayBusDust:{value:globalThis.stock.smut}})
   sh.vertexShader='varying vec3 busLocal,busAxis,busEye;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       busLocal=position;busAxis=normal;busEye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);`)
   sh.fragmentShader=`
     varying vec3 busLocal,busAxis,busEye;
     uniform float bayBusRain,bayBusTime,bayBusWiper;
     uniform sampler2D bayBusDust;
     // Trace the reflected ray in vehicle coordinates. The row spacing,
     // twin light strips and overhead rails are shared by all six coaches.
     float busSpan(float radius,float distance,float softness){
       return 1.-smoothstep(radius-softness,radius+softness,abs(distance));
     }
     vec3 busCabin(vec3 origin,vec3 ray,float night){
       vec3 dir=mix(vec3(-.0001),vec3(.0001),step(vec3(0.),ray))+ray;
       vec3 span=(mix(vec3(-3.253,.611,-1.079),vec3(3.097,2.389,1.079),step(vec3(0.),dir))-origin)/dir;
       vec3 dist=mix(vec3(100.),span,step(vec3(.006),span));
       float stopAt=min(min(dist.x,dist.y),dist.z);
       vec3 p=origin+ray*stopAt;
       float fade=1.-.656*night;
       vec3 color=vec3(.033,.056,.071);
       if(stopAt==dist.y&&ray.y>0.){
         color=vec3(.41,.346,.246)*fade;
         color*=1.-.44*smoothstep(.62,.68,abs(p.z));
       }else if(p.y>1.16&&p.y<2.31) {
         float mullion=busSpan(.041,mod(p.x+.488,.92)-.46,.02);
         float pane=(1.-mullion)*busSpan(2.91,p.x+.104,.048);
         color=mix(color,vec3(.207,.288,.323)*fade,pane);
       }
       if(ray.y>.002){
         float t=(2.179-origin.y)/dir.y;
         vec3 c=origin+ray*t;
         if(t>.001&&t<stopAt){
            float strip=busSpan(.046,abs(c.z)-.621,.018+.006*t);
            float row=busSpan(.582,mod(c.x+2.219+.7055,1.411)-.7055,.028);
            color+=vec3(1.15,.931,.634)*strip*row*busSpan(2.787,c.x+.099,.01);
         }
       }
       if(ray.y<.05&&origin.y<2.03){
          // Seat backs are tilted eight degrees towards the rear.
          float u=dir.x+.139*dir.y;
          if(abs(u)>.003){
            for(int k=0;k<5;k++){
              float x=-2.751+float(k)*.92;
              float t=(x-origin.x-.139*(origin.y-1.31))/u;
              if(t<=.004||t>=stopAt)continue;
              vec3 w=origin+ray*t;
              float side=min(abs(w.z+.758),abs(w.z+.319));
              if(k<4)side=min(side,abs(w.z-.697));
              float cover=busSpan(.203,side,.015+t*.009)*busSpan(.359,w.y-1.33,.017+t*.009);
              if(cover>.063){
                vec3 cloth=vec3(.024,.138,.154)*(1.-smoothstep(1.502,1.553,w.y)*.45);
                cloth+=vec3(.446,.238,.082)*busSpan(.012,w.y-1.524,.01)*busSpan(.156,side,.014);
                color=mix(color,cloth*fade,cover);
                stopAt=t;
              }
            }
          }
       }
       if(abs(dir.z)>.002){
         for(int k=0;k<2;k++){
           float t=((k==0?-.285:.285)-origin.z)/dir.z;
           if(t<=.002||t>=stopAt)continue;
           vec3 w=origin+ray*t;
           float rail=busSpan(.019,w.y-2.061,.011+t*.005)*busSpan(2.545,w.x+.531,.009);
           color=mix(color,vec3(.681,.395,.129)*fade,rail);
         }
       }
       return color;
     }
     float bayBead(vec2 k){
       vec3 p=fract(k.xyy*vec3(.1031,.11369,.13787));
       p+=dot(p,p.yzx+19.19);
       return fract((p.x+p.y)*p.z);
     }
     vec3 beadRow(vec2 loc,float scale){
        vec2 grid=loc*vec2(41.,28.)*scale;
        float row=bayBead(vec2(floor(grid.x),31.));
        grid.y+=bayBusTime*(.38+3.67*pow(row,7.));
        float h=bayBead(floor(grid)),rain=smoothstep(.312,.863,h);
        vec2 r=fract(grid)-vec2(.183+.603*fract(h*41.31),.16+.683*fract(h*53.03));
        float l=dot(r,r);
        float m=(1.-smoothstep(.008,.026,l))*rain;
        float strand=(1.-smoothstep(.016,.052,abs(r.x)))*smoothstep(.083,.21,r.y)*max(0.,.55-r.y);
        return vec3(m*r,m+rain*strand);
     }
   `+sh.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 ray=districtWorld(reflect(-eye,normal));
      vec3 p=cameraPosition-districtWorld(eye)*length(vViewPosition);
      bool front=busLocal.x>2.889&&abs(busAxis.x)>.8;
      vec2 loc=vec2(abs(busAxis.x)>.71?busLocal.z:busLocal.x,busLocal.y);
      float edge=pow(1.-clamp(abs(dot(normal,eye)),0.,1.),4.);
      float close=1.-smoothstep(5.,32.,length(vViewPosition));
      float film=texture2D(bayBusDust,loc*.61).r;
      float wet=bayBusRain*close;
      if(front){
        vec2 u=vec2(.852-abs(busLocal.z),(busLocal.y-1.153)*1.0301);
        float a=atan(u.y,u.x),reach=length(u);
        float band=smoothstep(.057,.1,a)*(1.-smoothstep(1.362,1.405,a));
        float wipe=smoothstep(.157,.184,reach)*(1.-smoothstep(.81,.837,reach));
        float nearBlade=1.-smoothstep(.0,.286,abs(a-bayBusWiper));
        wet*=1.-band*wipe*(.727+.229*nearBlade+.031*sin(858.*reach));
      }
      vec3 drop=vec3(0.);
      if(wet>.002)drop=wet*(beadRow(loc,1.)+.457*beadRow(loc*1.872+.277,1.14));
      ray.y+=drop.y*1.63+.134*(film-.15)+.014;
      ray.xz+=normalize(vec2(1.e-7,1.e-7)+vec2(ray.z,-ray.x))*drop.x*1.38;
      bool passenger=abs(busEye.z)<1.075&&busEye.x> -3.246&&busEye.x<3.112&&busEye.y>.53&&busEye.y<2.4;
      vec3 quay;
      if(passenger){
        vec3 localRay=reflect(normalize(busLocal-busEye),normalize(busAxis));
        localRay=normalize(localRay+vec3(drop.x,.71*drop.y,.38*drop.x));
        quay=busCabin(busLocal,localRay,uDistrictNight);
        if(front)quay*=.64;
      }else quay=districtReflection(p,normalize(ray),1.175);
      float rainOpacity=clamp(.31*drop.z+.971*length(drop.xy),0.,1.);
      float skyStrength=passenger?(front?.032:.073):.33;
      float env=skyStrength+edge*(passenger?.26:.487)+.084*rainOpacity;
      float base=(passenger?.033:.197)+.04*film;
      diffuseColor.a=clamp(env+base+.42*rainOpacity,.03,.97);
      vec3 clear=quay*env+vec3(.83,.911,1.)*max(0.,drop.y*.67-drop.x*.37);
      outgoingLight=(outgoingLight*base*.271+clear+.015*rainOpacity)/diffuseColor.a;
      #include <opaque_fragment>`)
 }
 const panel=batch(structure,'巴士 · 夹层曲面挡风玻璃')
 const window=(x1,x2,z,y0,y1,inv)=>panel.poly([x1,y0,z],[x2,y0,z],[x2,y1,z],[x1,y1,z],snow,0,inv)
 for(const q of pair){
   window(-2.999,2.755,1.077*q,1.166,2.448,q<0)
   panel.poly([2.747,1.166,1.077*q],[3.068,1.166,1.077*q],[2.746,2.455,1.077*q],null,snow,0,q<0)
   panel.poly([3.046,1.165,1.075*q],[face(1.165),1.165,.931*q],[face(2.45),2.45,.931*q],[2.735,2.45,1.075*q],snow,0,q<0)
   panel.poly([-3.238,1.16,.852*q],[-2.99,1.163,1.077*q],[-2.99,2.45,1.077*q],[-3.238,2.45,.852*q],snow,0,q<0)
 }
 panel.poly([face(1.161),1.161,.917],[face(1.161),1.161,-.917],[face(2.23),2.23,-.917],[face(2.23),2.23,.917],snow)
 panel.poly([-3.266,1.15,-.855],[-3.266,1.15,.855],[-3.266,2.255,.855],[-3.266,2.255,-.855],snow)
 const pane=panel.finish()
 pane.material=glass;pane.renderOrder=4;pane.userData.travels=true
 for(let q of pair){
   const mount=group(inner,'刮水器基座 '+q,face(1.153)+.027,1.153,.852*q)
   mount.rotation.z=theta
   const blade=group(mount,'雨刷 '+q)
   const w=batch(blade,'雨刷 · 车体')
   w.rod([-.034,0,0],[.038,0,0],.026,grip)
   w.rod([.038,0,0],[.033,.497,0],.0095,seal)
   w.rod([.032,.489,0],[0,.489,0],.014,grip)
   w.box(0,.501,0,.023,.659,.015,seal)
   w.box(-.011,.501,0,.008,.657,.011,tyre)
   w.finish()
 }
 // Tubeless wheels rotate by accumulated arc length. Animated knuckles
 // follow the local change in heading while the bus goes round the island.
 const tyreR=.432,axleY=.41
 for(const q of pair){
   const carrier=group(blank,'轮架 '+q)
   const rolling=group(carrier,'轮毂 '+q)
   const w=batch(rolling,'辐条轮圈 · 车体')
   const hub=(l,r,a,b,col)=>w.rod([0,0,q*l],[0,0,q*r],a,col,0,b,32)
   hub(-.124,-.083,.392,tyreR,tyre)
   hub(-.083,.083,tyreR,tyreR,tyre)
   hub(.083,.126,tyreR,.398,tyre)
   hub(.126,.132,.402,.337,0x30333a)
   hub(.132,.137,.337,.291,tyre)
   hub(.138,.143,.293,.257,alloy)
   hub(.142,.146,.249,.239,seal)
   w.arc(0,0,q*.137,.281,.017,alloy,0,0,tau,32,6)
   for(let j=0;j<9;j++){
     const a=j*tau/9,u=cs(a),v=sn(a)
     w.box(u*.178,v*.178,q*.151,.141,.05,.031,alloy,0,[0,0,a+.18])
     w.rod([u*.095,v*.095,q*.145],[u*.095,v*.095,q*.171],.013,grip)
   }
   hub(.142,.168,.121,.111,alloy)
   hub(.159,.174,.066,.062,grip)
   hub(.173,.179,.037,.031,pearl)
   w.finish()
   carrier.position.set(-2.123,axleY,q*.94)
   const pivot=carrier.clone()
   pivot.position.x=2.123;blank.add(pivot)
 }
 // Repaint the speed readout only when the displayed value changes.
 // All three instruments are independent of the exterior destination plate.
 function instrumentation(parent,i,name){
   const readout=group(parent,'巴士 · 行程仪表')
   const cv=document.createElement('canvas')
   cv.width=512;cv.height=144
   const ctx=cv.getContext('2d')
   const map=new T.CanvasTexture(cv)
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   const mat=new T.MeshBasicMaterial({map,color:0xf2f6ed})
   const meter=new T.Mesh(cache('screen',()=>new T.PlaneGeometry()),mat)
   meter.name='跨海线 · 实时车速'
   meter.scale.set(.733,.187,1)
   meter.position.set(2.562,1.374,-.421)
   meter.rotation.set(0,-pi*.5,-.19,'ZYX')
   readout.add(meter)
   const label='B0'+(i+1)
   const msg=sign(readout,label+'   '+name,'BAY  LINE    /    自 动 巡 航',[2.471,1.326,.267],.346,.211,-pi*.5,{bg:'#0f3245',fg:'#f5bb60'})
   msg.rotation.set(0,-pi*.5,-.209,'ZYX')
   sign(readout,'中枢空港   ⇄   外城空港',label+'    '+name,[2.867,2.301,0],1.175,.154,-pi*.5,{bg:'#0d2234',fg:'#e8bb67'})
   sign(readout,'请系好安全带','PLEASE FASTEN SEAT BELT',[1.542,1.413,-.431],.375,.216,-pi*.5,{bg:'#195354',fg:'#8fdad4'})
   const text=(txt,x,y,size,color,limit=194)=>{
     ctx.font='bold '+size+'px "Segoe UI","Microsoft YaHei",sans-serif'
     ctx.textBaseline='middle';ctx.textAlign='center'
     ctx.fillStyle=color;ctx.fillText(txt,x,y,limit)
   }
   let prior=''
   function paint(speed,out){
     const n=Math.round(speed*3.6),key=n*2+Number(out)
     if(key===prior)return
     prior=key;ctx.fillStyle='#07182a';ctx.fillRect(0,0,512,144)
     for(let a=0;a<=40;a++){
       const u=.861*pi+a*.032*pi
       ctx.beginPath()
       ctx.arc(92,82,66,u,u+.068)
       ctx.strokeStyle=a>n*2/3?'#345569':'#7feae3';ctx.lineWidth=8;ctx.stroke()
     }
     text(String(n).padStart(2,'0'),92,78,63,'#ffffff')
     text('km/h',92,119,19,'#80ddd1')
     text(label,225,31,29,'#f3b456')
     text(n===0?'路口让行':out?'开往外城':'开往内城',278,79,36,'#fffff2')
     text('B A Y   T R A N S I T',284,125,17,'#74e5de')
     text('D',449,60,53,'#71e1e4')
     for(let j=0;j<5;j++){
       ctx.fillStyle=j===4?'#28515b':'#60dfab'
       ctx.fillRect(412+j*15,98,12,19)
     }
     map.needsUpdate=true
   }
   paint(0,true)
   return {readout,paint}
 }
 return function instantiate(parent,i,name){
   const high=blank.clone()
   high.name='B0'+(i+1)+' · 环湾交通'
   parent.add(high)
   const skin=group(high,'巴士 · 分线涂装')
   const l=batch(skin,'巴士 · 车体涂色',{receive:true})
   const tone=[0x2372b8,0xb24836,0x09817f,0x28649b,0xce7217,0x315798][i]
   for(const q of pair){
     l.box(0,.708,1.112*q,3.155,.349,.017,tone,bodyFx)
     l.box(-.011,1.031,1.127*q,6.124,.073,.011,tone,bodyFx)
     l.box(-.042,2.584,1.113*q,5.793,.056,.012,tone,bodyFx)
     l.box(q*3.327,1.027,0,.019,.065,1.956,tone,bodyFx)
     l.box(q*3.339,.411,0,.036,.074,1.941,tone,bodyFx)
     const reg='湾  A • 680'+(i+1)
     sign(skin,reg,'',[q*3.376,.536,0],.486,.137,pi*q*.5,{bg:'#176451',fg:'#a8e591'})
   }
   l.finish()
   sign(skin,'B0'+(i+1)+'   '+name,'',[face(2.317)+.069,2.312,0],1.539,.177,pi*.5,{bg:'#061f31',fg:'#dba448'}).rotation.set(0,pi*.5,theta,'ZYX')
   sign(skin,'B0'+(i+1)+'   跨海线','',[-3.322,2.303,0],1.322,.197,-pi*.5)
   sign(skin,'环 湾 交 通   •   B0'+(i+1),'',[-.499,.714,1.124],1.672,.211,0)
   const right=high.getObjectByName('巴士 · 乘客区')
   const details=right.getObjectByName(hardware)
   const {readout,paint}=instrumentation(right,i,name)
   const wipers=pair.map(q=>right.getObjectByName('雨刷 '+q))
   const grip=right.getObjectByName('巴士 · 方向盘')
   const wheels=high.children.filter(k=>k.name.startsWith('轮架 '))
   return {high,wheels,grip,wipers,tick(t,d,metres,speed,out,steer,up,down){
     const show=d<159
     high.visible=show
     if(!show)return
     right.visible=d<101
     readout.visible=d<23
     details.visible=d<16
     if(d<23)paint(speed,out)
     const r=water.value
     stroke.value=.0675+(.663-.663*cs(t*4.104))*r
     for(const q of pair)wipers[q<0?0:1].rotation.x=q*(stroke.value-pi*.5)
     grip.rotation.z=-steer*4.39
     for(const wheel of wheels){
       const front=wheel.position.x>0
       wheel.rotation.y=front?steer:0
       wheel.position.y=axleY+(front?up:down)
       wheel.children[0].rotation.z=-metres/tyreR
     }
   }}
 }
}
