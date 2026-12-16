function sailboats(scene,ocean){
 const T=THREE,V=T.Vector3,rand=rng(4612),sin=Math.sin,cos=Math.cos
 // A small fleet under sail. Use one mesh per hull with both sides of the sails modeled.
 function sloop(trim){
  let geo=new T.BufferGeometry(),p=[],c=[]
  function tri(a,b,d,color){
    p.push(...a,...b,...d)
    let col=new T.Color(color)
    for(let k=0;k<3;k++)c.push(col.r,col.g,col.b)
  }
  function face(a,b,c,d,color){tri(a,b,c,color);tri(c,d,a,color)}
  let plank=[[0,.2,-3.1],[.98,0,-1],[1.13,0,.93],[.75,.04,2.62],[-.75,.04,2.62],[-1.13,0,.93],[-.98,0,-1]]
  for(let i=0;i<7;i++){
   let a=plank[i],b=plank[(i+1)%7],side=([x,y,z],h)=>[x*(.74+h*.35),y+h,z*(.84+h*.23)]
   face(side(b,-.30),side(a,-.30),side(a,.28),side(b,.28),0x1e4661)
   face(side(b,.28),side(a,.28),side(a,.51),side(b,.51),trim)
   face(side(b,.51),side(a,.51),side(a,.68),side(b,.68),0xfffbe7)
   tri(side(a,.68),side(b,.68),[0,.68,0],0x9d8361)
  }
  for(let s of [-1,1]){
   let a0=[.06,1,-.28+s*.10],b0=[.93,1,-.28+s*2.4]
   for(let i=0;i<18;i++){
    let f=i/18,q=(i+1)/18
    // Keep a short, straight headboard at the mast. A pointed fan left a
    // zero-area triangle right on the forestay in the last strip of each sail.
    let xy=(z,k)=>[(.36*sin(k*Math.PI)+k*.89)*(1-z)+.038,1.13+z*(s===1?7.42:6.42)+k*.28*(1-z),-.25+s*(.11+k*(2.4-2.345*z))]
    for(let j=0;j<4;j++)face(xy(f,j/4),xy(q,j/4),xy(q,(j+1)/4),xy(f,(j+1)/4),i===13||i===11&&s>0?trim:(j>1?0xfffcdf:0xe3f7fe))
   }
  }
  face([-.044,.58,-.28],[.044,.58,-.28],[.044,8.88,-.28],[-.044,8.88,-.28],0x605042)
  face([0,.58,-.32],[0,.58,-.24],[0,8.88,-.24],[0,8.88,-.32],0x605042)
  tri([0,8.9,-.30],[0,8.4,-.3],[.57,8.6,.82],trim)
  for(let s of [-1,1]){
   for(let j=0;j<40;j++){
    let z=rand()*9,x=(.48+z*.16+rand()*.48)*s
    tri([x,.12,z],[x+s*rand()*.35,.115,z+.11],[x+.35*s,.09,z+rand()*1.42],0xb0f5f7)
   }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.computeVertexNormals()
  return new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 }
 const fleet=[]
 const ships=[sloop(0xe33b24),sloop(0xe47824),sloop(0x137695)]
 // The first anchorage leaves the east whale's opening dive undisturbed.
 for(let [s,x,yaw,size] of [[111,57,.42,1.1],[202,-78,-.56,.8],[709,96,.6,1],[802,-67,.8,1.2],[1006,88,-.85,.75],[1412,48,.1,.76],[1752,127,-.18,1.27],[1892,102,.17,.87],[2151,-75,1.2,.95],[2412,83,.53,1.4],[3099,-136,1,1.24],[3475,133,.8,1],[3603,55,1.45,.95],[3942,-71,.4,1],[4629,125,-.92,1],[4753,112,-1,.77],[5034,65,-.6,.8],[5214,-83,.28,.88]]){
  const boat=ships[fleet.length%3].clone(),site=at(s,Math.min(62,x))
  const [X,Z]=marineLife.moor(s,site.x,site.z)
  fleet.push({boat,s:R*Math.atan2(-Z,X+R),wave:s,x:Math.hypot(X+R,Z)-R,yaw})
  boat.scale.setScalar(size);scene.add(boat)
 }
 return function(t,cam){
  for(let {boat,s:j,x,yaw,wave} of fleet){
   let a=t*.044+wave
   boat.position.copy(at(j+sin(a)*12,x+cos(a)*8))
   boat.visible=boat.position.distanceTo(cam.position)<760
   if(!boat.visible)continue
   const heading=j/R+yaw+.26*sin(a),u=cos(heading),v=sin(heading)
   const sample=(dx,dz)=>ocean.surface(boat.position.x+dx*u+dz*v,boat.position.z-dx*v+dz*u,t)
   const bow=sample(0,-2.7),aft=sample(0,2.7),port=sample(-1.9,0),star=sample(1.9,0)
   boat.position.y=.04+sample(0,0)*.48+(bow+aft+star+port)*.13
   boat.rotation.set(Math.atan((bow-aft)/5.4),heading,Math.atan((star-port)/3.8)+.045*cos(j+t),'YXZ')
  }
 }
}
