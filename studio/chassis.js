// Shared footprint pass. Local +Z follows the wheelbase, local Y is normal
// to the pavement. Keep the wheel contact dense even under diffuse skylight.
function motionShadows(T,scene){
 const types=new Map([
  ['环海巡逻车',[2.35,5.62]],['支援车外壳与医疗舱',[2.19,5.41]],['跨海巴士车体',[2.26,6.59,true]],
  ['巡游车',[1.91,4.8]],['冷链配送车',[2.38,6.15]],['环海巴士',[2.38,10.6]]
 ])
 const cars=[]
 scene.traverse(node=>{
  if(!node.isMesh||!types.has(node.name))return
  const [w,h,side]=types.get(node.name)
  const basis=new T.Matrix4().makeRotationY(side?Math.PI*.5:0)
  basis.scale(new T.Vector3(w*1.72,1,h*1.43))
  basis.elements[13]=.022
  cars.push({node,basis})
 })
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
  vertexShader:`
   varying vec2 local;
   void main(){
     local=(uv-.5)*vec2(1.72,1.43);
     gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 local;
   void main(){
     vec2 p=abs(local);
     float contact=length((p-vec2(.455,.332))*vec2(.98,1.66));
     float tire=1.-smoothstep(.041,.181,contact);
     vec2 d=max(p-vec2(.274,.337),vec2(0.));
     float base=1.-smoothstep(.063,.405,length(d*vec2(.93,1.245)));
     gl_FragColor=vec4(.0015,.0023,.004,(.73*base+.88*tire*(1.-.73*base)));
     #include <colorspace_fragment>
   }`
 })
 const footprints=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),mat,320)
 footprints.name='轮下散射阴影';footprints.frustumCulled=false
 footprints.instanceMatrix.setUsage(T.DynamicDrawUsage)
 footprints.renderOrder=-7;scene.add(footprints)
 const proxy=new T.Matrix4(),pose=new T.Matrix4(),pt=new T.Vector3()
 return function(cam){
   let total=0
   for(const {node,basis} of cars){
     let obj=node
     while(obj&&obj.visible)obj=obj.parent
     if(obj)continue
     const n=node.isInstancedMesh?node.count:1
     for(let i=0;i<n;i++){
       if(node.isInstancedMesh){node.getMatrixAt(i,pose);pose.premultiply(node.matrixWorld)}
       else pose.copy(node.matrixWorld)
       if(pt.setFromMatrixPosition(pose).distanceToSquared(cam.position)>235*235)continue
       proxy.multiplyMatrices(pose,basis)
       if(total<320)footprints.setMatrixAt(total++,proxy)
     }
   }
   footprints.count=total
   footprints.visible=total!==0
   if(total)footprints.instanceMatrix.needsUpdate=true
 }
}

// Near-field trim is shared across the cars in each fleet. The tyre sidewall
// rolls into the tread, and the hub, bolts and rim turn with the axle.
function touringTrim(T,kit,root,kind,H,light){
 const pi=Math.PI,tau=2*pi,heavy=kind===1
 const g=kit.group(root,'近景饰件')
 const {snow,steel,ink,pearl}=kit.palette
 const black=0x09101a,marine=0x12314a,silver=0xc2cfd3,chrome=0xe2e9e9
 const b=kit.batch(g,'巡逻车体 · 密封条与灯罩',{cast:true})
 const dark=0x182331,gun=0x425262,cool=0xbfe7ff,copper=0xdb7531
 b.slab(0,.302,-2.617,1.99,.128,.313,.152,dark)
 b.slab(0,.413,-2.672,1.78,.079,.263,.13,silver)
 b.slab(0,.253,-2.636,1.806,.056,.169,.068,steel)
 b.slab(0,.52,-2.834,1.46,.23,.163,.08,black)
 b.box(0,.521,-2.912,1.296,.039,.028,gun)
 b.box(0,.78,-2.882,1.38,.041,.044,steel)
 b.box(0,.896,-2.912,1.43,.127,.043,marine)
 b.box(0,.921,-2.937,1.355,.033,.018,0xbbfcff,.72)
 b.box(0,.898,-2.935,1.35,.015,.014,steel)
 b.box(0,.609,-2.922,.626,.176,.044,silver)
 b.box(0,.727,2.899,.623,.182,.042,marine)
 b.slab(0,.318,2.66,2.149,.142,.34,.168,marine)
 b.slab(0,.357,2.694,2.11,.048,.312,.156,pearl)
 b.box(0,.843,2.882,1.51,.061,.033,0x700e16)
 b.box(0,.85,2.9,1.36,.016,.008,0xff3d23,.72)
 // The seals and wiper arms follow the actual rake of the windscreen.
 const top=heavy?-1.13:-.855
 const windshield=(x,u,bias)=>[x,1.186+(.804+H)*u,-2.065+(top+2.065)*u-bias]
 b.beam(windshield(-.76,.037,.014),windshield(.76,.037,.014),.069,.044,black)
 b.beam(windshield(-.662,.958,.019),windshield(.662,.958,.019),.042,.042,marine)
 for(const d of [-1,1]){
   for(let k=0;k<5;k++)b.box(d*.521,.563+k*.036,-2.919,.344,.014,.022,k%2?gun:steel)
   for(let k=0;k<4;k++)b.box(d*(.37+k*.093),.634,-2.917,.009,.181,.018,gun)
   b.box(d*.25,.601,-2.95,.017,.017,.011,steel)
   b.box(d*.249,.727,2.927,.017,.017,.009,steel)
   const head=(x,y,z=.0)=>[d*x,y,-2.927+Math.max(0,x-.796)*.70-z]
   b.beam(head(.68,.812),head(.833,.812),.167,.107,black)
   b.beam(head(.81,.816),head(1.052,.816),.159,.129,black)
   b.beam(head(.70,.88,.057),head(.83,.88,.058),.025,.032,silver)
   b.beam(head(.81,.88,.059),head(1.033,.88,.08),.025,.035,chrome)
   for(const x of [.741,.852,.953]){
     const c=head(x,.81,.06)
     b.ellipse(...c,.05,.051,.025,steel,0,0,12)
     b.ellipse(c[0],c[1],c[2]-.019,.035,.038,.018,0xfff6dd,.997,0,12)
   }
   b.beam(head(1,.804,.076),head(1.045,.826,.075),.037,.029,0xff9308,1)
   b.box(.931*d,.566,-2.612,.172,.095,.19,dark)
   b.beam(head(.711,.472,-.13),head(.931,.589,-.185),.035,.035,light,.76)
   b.slab(d*.756,1.176,-1.911,.159,.034,.126,.052,black)
   const p=windshield(d*.61,.055,.072),q=windshield(d*.41,.15,.073)
   b.rod(p,q,.013,black)
   b.rod(windshield(d*.714,.139,.071),windshield(d*.082,.161,.071),.012,black)
   b.rod(windshield(d*.55,.147,.073),windshield(d*.22,.155,.073),.016,steel)
   b.beam([d*.676,.912,-2.846],[d*.631,1.192,-2.36],.009,.025,gun)
   b.beam([d*.672,.92,-2.837],[d*.634,1.187,-2.356],.009,.017,silver)
   b.beam(windshield(d*.73,.08,.022),windshield(d*.59,.957,.02),.032,.039,ink)
   b.beam([d*1.192,1.201,-1.662],[d*1.192,1.201,2.28],.023,.032,steel)
   b.beam([d*1.121,1.212,-1.663],[d*1.121,1.212,2.155],.019,.025,chrome)
   b.beam([d*1.256,.839,-1.525],[d*1.256,.839,1.538],.04,.052,silver)
   b.beam([d*1.267,.397,-1.213],[d*1.267,.397,1.192],.08,.143,ink)
   b.beam([d*1.303,.412,-1.154],[d*1.303,.412,1.138],.019,.068,chrome)
   b.box(d*1.23,.686,.142,.047,.339,.021,black)
   b.box(d*1.254,.714,-.031,.043,.043,.195,chrome)
   b.box(d*1.254,.714,.358,.043,.043,.194,chrome)
   b.slab(d*1.278,1.571,-1.299,.241,.117,.189,.045,marine)
   b.box(d*1.285,1.637,-1.389,.166,.013,.016,copper,.64)
   b.box(d*1.288,1.622,-1.156,.129,.069,.016,steel,2)
   b.box(d*.542,2.335+H,-.244,.444,.119,.033,black)
   for(let k=0;k<9;k++){
     b.box(d*(.347+.049*k),2.327+H,-.265,.029,.086,.012,k%2?cool:light,1)
     b.box(d*(.348+.049*k),2.334+H,.161,.036,.092,.018,k%2?light:cool,.86)
   }
   b.slab(d*.783,2.141+H,.639,.107,.073,1.693,.04,dark)
   b.slab(d*.783,2.214+H,.679,.055,.027,1.551,.022,silver)
 }
 b.finish()

 // One mesh per axle, shared across all the cars. Axle pivots are in
 // vehicle coordinates. Repeating the tread texture never affects the tyres' contact.
 const profile=[[.263,-.143],[.373,-.143],[.43,-.132],[.452,-.116],[.463,-.082],
   [.463,-.064],[.452,-.06],[.452,-.052],[.463,-.047],[.463,.019],[.452,.023],
   [.452,.032],[.463,.037],[.463,.123],[.457,.159],[.437,.183],[.391,.204],
   [.354,.211],[.335,.209],[.324,.203],[.321,.183]]
 const tire=kit.cache('tour-tyre',()=>new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),44))
 const rotor=kit.group(g,'滚动车轮',0,.465,-1.74),w=kit.batch(rotor,'巡逻车体 · 合金轮毂')
 for(const d of [-1,1]){
   const edge=(x,r,a=0)=>[x*d,Math.cos(a)*r,Math.sin(a)*r]
   w.geo(tire,[1.064*d,0,0],[1,1,1],0x121722,0,[0,0,-d*pi*.5])
   w.rod(edge(1.229,0),edge(1.288,0),.323,gun,0,.31,40)
   w.rod(edge(1.286,0),edge(1.308,0),.286,dark,0,.292,40)
   w.arc(1.292*d,0,0,.295,.012,silver,0,[0,pi/2,0],tau,40,5)
   w.arc(1.279*d,0,0,.356,.005,gun,0,[0,pi/2,0],tau,40,4)
   w.arc(1.272*d,0,0,.382,.004,gun,0,[0,pi/2,0],tau,40,4)
   w.arc(1.317*d,0,0,.111,.014,silver,0,[0,pi/2,0],tau,22,6)
   for(let j=0;j<9;j++){
     const a=j*tau/9
     w.beam(edge(1.323,.106,a),edge(1.311,.291,a+.133*d),.042,.024,silver)
     w.beam(edge(1.321,.164,a+.052*d),edge(1.31,.284,a-.092*d),.014,.02,steel)
     w.rod(edge(1.318,.086,a),edge(1.337,.086,a),.012,gun,0,.011,6)
     for(let k=0;k<3;k++)w.beam(edge(1.255,.401,a+.074*k),edge(1.219,.452,a+.048+.074*k),.014,.011,0x0b1019)
   }
   w.rod(edge(1.316,0),edge(1.331,0),.071,black,0,.064,16)
   w.rod(edge(1.329,0),edge(1.335,0),.044,light,.47,.044,16)
 }
 w.finish()
 const centers=heavy?[-1.85,1.056,2.147]:[-1.767,1.76]
 rotor.position.z=centers[0]
 for(const z of centers.slice(1)){const q=rotor.clone();q.position.z=z;g.add(q)}
 g.visible=false
}
