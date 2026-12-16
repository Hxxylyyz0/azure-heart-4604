const reefsAtSea=[[1030,-93,24,17],[1380,-130,37,23],[2050,-80,19,10],[2380,-130,38,17],[3320,-102,33,13],[3800,-98,25,15],[4728,-116,27,15],[5050,-130,34,14]]
function makeIslands(THREE,scene,kit=marineStudio(THREE,scene)){
  const T=THREE, pi=Math.PI, tau=pi*2, sin=Math.sin,cos=Math.cos;
  let seed=4923;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=arr=>arr[Math.floor(rand()*arr.length)];
  const chalk=0xfff6dc, white=0xf8fdff, red=0xf14232, ink=0x1a3c59,
        gold=0xffbd48, pale=0xffed9d, steel=0x437392, sea=0x128598;
  const basic=new T.MeshBasicMaterial({vertexColors:true});
  const matte=new T.MeshLambertMaterial({vertexColors:true});
  const metal=new T.MeshPhongMaterial({vertexColors:true,specular:0xffebbe,shininess:27});
 matte.userData.coast='island';metal.userData.coast='paint'
  const el=document.createElement('canvas'); el.width=el.height=256;
  const ctx=el.getContext('2d');
  ctx.fillStyle='#588ab0';ctx.fillRect(0,0,256,256);
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    let x=i*32,y=j*32;
    ctx.fillStyle=pick(['#80bcdf','#6597bd','#ccfdff','#91d4ed']);
    ctx.fillRect(x+2,y+4,29,28);
    ctx.fillStyle='#5785a7';ctx.fillRect(x+2,y+4,29,6);
    ctx.fillStyle='#ebffff';ctx.fillRect(x+2,y+4,3,28);
    ctx.fillStyle='#315986';ctx.fillRect(x+2,y+4,29,3);
    ctx.fillStyle='#ffffff75';ctx.fillRect(x+6,y+13,21,2);
  }
  const glassMap=new T.CanvasTexture(el);
  glassMap.wrapS=glassMap.wrapT=T.RepeatWrapping;
  glassMap.colorSpace=T.SRGBColorSpace;
  const glass=new T.MeshPhongMaterial({vertexColors:true,map:glassMap,specular:0xd9ffff,shininess:18});
  // Paint a tiny crown in layers, then plant it on criss-crossing planes.
  const crown=document.createElement('canvas');crown.width=crown.height=256;
  const leaf=crown.getContext('2d');
  function daub(x,y,r,fill){
    leaf.fillStyle=fill;leaf.beginPath();leaf.ellipse(x,y,r,r*.86,rand()*pi,0,tau);leaf.fill();
  }
  for(let layer=0;layer<5;layer++){
    const col=['#0d4551','#0d7166','#349651','#79b843','#acce4a'][layer];
    const tip=['#166252','#1b8961','#5cb84a','#9edc4a','#e9f46c'][layer];
    for(let n=0;n<23;n++){
      const a=rand()*tau, rad=Math.sqrt(rand())*(95-9*layer);
      const x=126+sin(a)*rad-5*layer, y=156+cos(a)*rad*.7-20*layer;
      const size=15+rand()*9;
      daub(x,y,size,col);
      for(let m=0;m<47;m++){
        const f=rand()*tau, r=Math.sqrt(rand())*size*1.19;
        daub(x+r*cos(f), y+r*sin(f), 1.2+rand()*3.9,
          sin(f)<-.12&&rand()>.26?tip:col);
      }
    }
  }
  const foliageMap=new T.CanvasTexture(crown);
  foliageMap.colorSpace=T.SRGBColorSpace;
  const foliage=new T.MeshLambertMaterial({map:foliageMap,vertexColors:true,side:T.DoubleSide,alphaTest:.38});
  if(typeof bayFlora==='function')bayFlora(T,scene,foliage,'island')
  const card=new T.PlaneGeometry(1,1);
  for(let i=0;i<4;i++)card.attributes.normal.setXYZ(i,0,.86,.5);
  const motions=[], cache=new Map(), matrix=new T.Matrix4(), normal=new T.Matrix3(),
    vec=new T.Vector3(), color=new T.Color(), rot=new T.Quaternion(), up=new T.Vector3(0,1,0);
  function group(parent,x,y,z){
    let g=new T.Group(); parent.add(g);g.position.set(x,y,z);return g;
  }
  function region(s,d,name){
    let a=s/870, root=group(scene,(870+d)*cos(a)-870,0,-(870+d)*sin(a));
    root.rotation.y=a;root.name=name;return root;
  }
  function shape(key,build){
    if(!cache.has(key))cache.set(key,build());
    return cache.get(key);
  }
  const cube=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(),rough=new T.IcosahedronGeometry(),
        orb=new T.SphereGeometry(1,20,12);
  // The coarse formation carries hard oblique beds; erosion comes from a
  // downsampled coastal displacement scan. The same topography is queried
  // by the plants, landing strips and seawater boundary.
  const outcrop=new T.MeshLambertMaterial({vertexColors:true})
  outcrop.userData.coast='crag'
  // A quantized sky-visibility bake keeps shadow in the seams when the camera's
  // high-resolution sun shadow map is busy illuminating the train or platforms.
  let boulderIndex=0,shoreIndex=0
  function beachLight(geo){
    if(typeof strandShadows==='undefined')return
    const p=geo.attributes.position,c=geo.attributes.color.array
    const row=strandShadows[shoreIndex++]
    let key=p.count
    for(let i=0;i<p.array.length;i+=23)key=Math.imul(key^Math.round(p.array[i]*64),16777619)
    if(!row||row[0]!==p.count||key!==row[1])return
    const data=atob(row[2])
    for(let i=0,j=0;i<p.count;i++,j+=3){
      const shadow=((data.charCodeAt(i>>1)>>((i&1)*4))&15)/15
      const concavity=shadow*shadow*.36+shadow*.64
      c[j]*=1.-.667*concavity
      c[j+1]*=1.-.631*concavity
      c[j+2]*=1.-.526*concavity
    }
    geo.userData.shadedShore=p.count
  }
  function rockCut(tall,i){
    return shape('outcrop'+(tall?'A':'B')+i,()=>{
      const src=new T.IcosahedronGeometry(1,tall?5:1),P=src.attributes.position
      const cache=new Map(),xyz=[],ix=[],dy=sin(i*11.53)
      const height=(x,z)=>{
        if(typeof screeMap==='undefined')return sin(2.41*x+2.6*z)
        return (screeMap.charCodeAt((Math.round(x)&63)+((Math.round(z)&63)<<6))-63)/17
      }
      const r=i*2.61,tilt=.28*sin(i*3.47+.18)
      for(let k=0;k<P.count;k++){
        let u=P.getX(k),v=P.getY(k),w=P.getZ(k)
        const hash=Math.round(u*512)+Math.round(v*512)*1027+Math.round(w*512)*1056787
        if(cache.has(hash)){ix.push(cache.get(hash));continue}
        const index=xyz.length/3
        cache.set(hash,index);ix.push(index)
        const u0=u+.12*w*dy,v0=v-tilt*w,w0=w-.08*u*dy
        const power=tall?5.8+1.86*dy:5.92
        // Hard bedding planes, with the upper corner cut along a second
        // fracture. The profiles share their vertices at each viewing level.
        const f=1/Math.max(Math.pow(Math.abs(u0)**power+Math.abs(v0)**power+Math.abs(w0)**power,1/power),
           .81*u0*dy+.64*v0+.432*w0,-.58*w0-.79*u0+.371*v0,.76*w0+.36*u0-.687*v0)
        const a=u*cos(r)+w*sin(r),b=-u*sin(r)+w*cos(r)
        const scallop=.57*height(a*14+7*i,b*18+v*9+12*i)+.43*height(a*19-v*7,23*v+5*i)
        const lift=Math.sin(3.71*a+1.46*b+r)*Math.cos(4.71*v+2.70*b+i)
        const bed=v0+.138*u0-.08*w0
        const q=bed*(7+2.3*dy)+r
        const lip=.078*Math.tanh(5*Math.sin(q))+.029*Math.sin(q*2.46)
        const d=(tall?.851:.822)+.072*lift+.097*scallop+lip-.203*Math.max(0,w*dy-v*.29-.24)
        const h=v*(.953+.072*lift+.095*scallop)+.23*tilt*w+.026*sin(q)+.109*a
        xyz.push(Math.max(-1,Math.min(1,u*d*f)),Math.max(-1,Math.min(1,h*f)),Math.max(-1,Math.min(1,w*d*f)))
      }
      const buff=new T.BufferGeometry()
      buff.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      buff.setIndex(ix);buff.computeVertexNormals()
       // The coarse icosahedron and its first subdivision are exact
       // subsets of this six-step mesh. Re-use the displaced points.
       const sub=n=>{
         const seed=shape('sample-'+n,()=>new T.IcosahedronGeometry(1,n)).attributes.position
         const order=[]
         for(let p=0;p<seed.count;p++){
           const code=Math.round(seed.getX(p)*512)+Math.round(seed.getY(p)*512)*1027+Math.round(seed.getZ(p)*512)*1056787
           const k=cache.get(code)
           if(k===undefined)return ix
           order.push(k)
         }
         return order
       }
       buff.userData.silhouette=sub(0)
       buff.userData.quarter=tall?sub(1):ix
      return buff
    })
  }
  function batch(g){
    const geometries=new Map();
    // Collect the actual upper surface of a reef while it is being built.
    // The deck reserves are applied to the mesh itself, then the plant roots
    // are placed on this same surface rather than on guessed rock heights.
    let bed=null
    function beginShore(x,z,r,h,isStation){
      const ground=new Map(),bin=10/r,primary=isStation&&x===0&&z===0
      const soft=(s,lim,buffer)=>s<=lim-buffer?s:lim-buffer*Math.exp((lim-buffer-s)/buffer)
      function relief(p,nx,nz){
        // The same coordinates are used for the joints in the material.
        const v=(p.y+.196*p.x-.082*p.z)*.085
        const at=(u,v)=>(screeLayer.charCodeAt((Math.floor(64*u)&63)+((Math.floor(64*v)&63)<<6))-63)/22
        const t=nx*nx/(nx*nx+nz*nz+.0001)
        return t*at(.071*p.z+.018*p.y,v)+(1-t)*at(.071*p.x-.013*p.y,v)
      }
      function shapePoint(p,stone,anchor){
        if(stone&&typeof screeLayer!=='undefined'&&anchor){
          const X=p.x-anchor.x,Z=p.z-anchor.z
          const strength=.085*relief(p,X,Z)*Math.min(1,Math.max(.0,p.y+.25))
          p.x+=X*strength;p.z+=Z*strength
        }
        if(primary){
          if(p.x<0)p.x=-soft(-p.x,24.15,4.1)
          // Keep the rocky shoreline itself out of the eastbound relief road.
          // The grade is six metres above sea level, the transfer halls above it.
          p.z=p.z>0?soft(p.z,26.0,5.8):-soft(-p.z,42.5,4)
          if(p.z>15)p.x=soft(p.x,41.5,4)
        }else if(isStation&&z>0)p.z=z-soft(z-p.z,17.8,3)
        if(stone)p.y=soft(p.y,h-.12,1.83)
        return p
      }
      function add(v,i,j,k){
        const X=v[i],Y=v[i+1],Z=v[i+2],U=v[j]-X,V=v[j+2]-Z,R=v[k]-X,Q=v[k+2]-Z
        const det=U*Q-V*R
        if(Math.abs(det)<1e-6)return
        const data=[X,Y,Z,U,V,R,Q,v[j+1]-Y,v[k+1]-Y,1/det]
        const u0=Math.floor((X+Math.min(0,U,R)-x-.002)*bin)
        const u1=Math.floor((X+Math.max(0,U,R)-x+.002)*bin)
        const v0=Math.floor((Z+Math.min(0,V,Q)-z-.002)*bin)
        const v1=Math.floor((Z+Math.max(0,V,Q)-z+.002)*bin)
        for(let kx=u0;kx<=u1;kx++)for(let kz=v0;kz<=v1;kz++){
          const label=kx+256*kz
          const list=ground.get(label)
          if(!list)ground.set(label,[data]);else list.push(data)
        }
      }
      bed={shapePoint,add}
      return function finishShore(){
        bed=null
        return (px,pz)=>{
          let y=-1
          const tile=ground.get(Math.floor((px-x)*bin)+256*Math.floor((pz-z)*bin))
          if(!tile)return y
          for(const [X,Y,Z,U,V,R,Q,A,B,D] of tile){
            const u=((px-X)*Q-(pz-Z)*R)*D,v=((pz-Z)*U-(px-X)*V)*D
            if(u>=-.00001&&v>=-.00001&&u+v<1.00001)y=Math.max(y,Y+u*A+v*B)
          }
          return y
        }
      }
    }

    function put(geo,x,y,z,w,h,d,col,mat=matte,angles=null,tx=1,ty=1){
      const sculpt=geo===rock||geo===rough
      if(sculpt){mat=outcrop;geo=rockCut(geo===rock,++boulderIndex%23)}
      if(!geometries.has(mat))geometries.set(mat,{v:[],n:[],c:[],uv:[],idx:[],curves:[]});
      let b=geometries.get(mat),base=b.v.length/3;
      const {position:p,normal:n,uv}=geo.attributes;
      if(!sculpt&&geo.index&&geo.type!=='BoxGeometry')b.curves.push([geo,b.idx.length,base,Math.max(Math.abs(w),Math.abs(d))]);
      if(sculpt)b.curves.push([geo,b.idx.length,base,Math.max(w,h,d)])
      if(angles?.isQuaternion) rot.copy(angles);
      else if(angles)rot.setFromEuler(new T.Euler(...angles));
      else rot.identity();
      const anchor=new T.Vector3(x,y,z)
      matrix.compose(anchor,rot,new T.Vector3(w,h,d));
      normal.getNormalMatrix(matrix);
      color.set(col);
      for(let i=0;i<p.count;i++){
        vec.fromBufferAttribute(p,i).applyMatrix4(matrix);
        if(bed)bed.shapePoint(vec,sculpt,anchor)
        b.v.push(vec.x,vec.y,vec.z);
        let grade=1;
        if(sculpt)grade=.84+.22*p.getY(i)+.058*sin(vec.y*2.13+vec.x);
        else if(mat===glass||mat===matte&&geo!==cube&&h>2||mat===matte&&geo===cube&&h>6)
          grade=.55+.48*(.5+p.getY(i));
        vec.fromBufferAttribute(n,i).applyNormalMatrix(normal);b.n.push(vec.x,vec.y,vec.z);
        b.c.push(color.r*grade,color.g*grade,color.b*(.18+.82*grade));
        if(mat===glass || mat===foliage)b.uv.push(uv.getX(i)*tx,uv.getY(i)*ty);
      }
      if(bed){
        const I=geo.index?.array
        for(let k=0;k<(I?I.length:p.count);k+=3)
          bed.add(b.v,3*(base+(I?I[k]:k)),3*(base+(I?I[k+1]:k+1)),3*(base+(I?I[k+2]:k+2)))
      }
      if(geo.index){for(let i of geo.index.array)b.idx.push(base+i);}
      else for(let i=0;i<p.count;i++)b.idx.push(base+i);
    }
    function box(x,y,z,w,h,d,col,mat,a){
      put(cube,x,y,z,w,h,d,col,mat,a,w/14,h/18);
    }
    function pillar(x,y,z,r,rt,h,col,mat,N=12){
      const ratio=rt/r;
      const geo=shape('c'+N+','+ratio,()=>new T.CylinderGeometry(ratio,1,1,N));
      put(geo,x,y+h*.5,z,r,h,r,col,mat,null,Math.PI*r/9,h/20);
    }
    function hoop(x,y,z,r,t,col,mat,a,arc=tau){
      const geo=shape('t'+[r,t,arc],()=>new T.TorusGeometry(r,t,7,arc===tau?68:22,arc));
      put(geo,x,y,z,1,1,1,col,mat,a);
    }
    function bar(p1,p2,r,col,mat){
      const p=new T.Vector3(...p1),q=new T.Vector3(...p2);
      const len=p.distanceTo(q), mid=p.clone().lerp(q,.5), angle=new T.Quaternion().setFromUnitVectors(up,q.sub(p).normalize());
      put(shape('bar',()=>new T.CylinderGeometry(1,1,1,6)),mid.x,mid.y,mid.z,r,len,r,col,mat,angle);
    }
    function finish(){
      for(const [mat,b] of geometries){
        const geo=new T.BufferGeometry();
        for(const [name,data,stride] of [['position',b.v,3],['normal',b.n,3],['color',b.c,3],['uv',b.uv,2]])
          if(data.length)geo.setAttribute(name,new T.Float32BufferAttribute(data,stride));
        geo.setIndex(b.idx);
        if(mat===outcrop)beachLight(geo)
        if(b.curves.length)geo.userData.curves=b.curves;
        geo.computeBoundingSphere();
        const part=new T.Mesh(geo,mat)
        if(mat===matte||mat===metal||mat===outcrop)part.receiveShadow=true
        g.add(part);
      }
      geometries.clear();
    }
    return {put,box,pillar,bar,hoop,finish,beginShore};
  }
  function bush(b,x,y,z,size){
    const angle=rand()*pi, tint=pick([0xb9fcef,0xffffff,0xf8e6c0,0xc5e6f1]);
    if(b.clearPad&&Math.hypot(x+45,z)<20+size*.6&&y+size*.55>16.91)return;
    for(let i=0;i<2;i++)b.put(card,x,y,z,size*1.34,size,size,tint,foliage,[0,angle+i*pi/2,.09]);
  }
  function cliff(b,x,z,r,h){
    const stone=[0x998d78,0x797573,0x89837b,0x747676,0xaca591];
    const surface=b.beginShore(x,z,r,h,b.clearPad),groves=[],trees=[]
    const canopy=(X,Z,W)=>groves.push([X,Z,W,rand()*pi,pick([0xb9fcef,0xffffff,0xf8e6c0,0xc5e6f1])])
    const reserved=(X,Z,W)=>{
      if(!b.clearPad)return false
      const dx=X-x,dz=Z-z,k=W*.7
      if(Math.hypot(X+45,Z)<20.6+k)return true
      const crown=x===0?19.74:z>0?9.77:12.25
      if(Math.hypot(dx,dz)<crown+k)return true
      if(x===0){
        if(Math.abs(Z)<4.1+k||Math.abs(X)<4.2+k)return true
        if(X>4&&X<18+k&&Math.abs(Z)>30-k)return true
        if(Math.abs(Z)>42.9-k||Z>26.0-k)return true
      }else if(z>0){
        if(dx>0&&Math.abs(dz)<3.6+k||Z<71+k)return true
      }else if(dz>0&&Math.abs(dx)<3.6+k)return true
      return false
    }
    const mantle=shape('mantle-'+Math.round(r*21+h),()=>{
      const mesh=new T.CylinderGeometry(.585,.915,1,63,9)
      const p=mesh.attributes.position
      for(let k=0;k<p.count;k++){
        const x=p.getX(k),z=p.getZ(k),y=p.getY(k)
        const a=Math.atan2(x,z)+.186*y
        const lay=sin(a*5-.784)+.61*sin(a*11-.267*r)+.366*sin(a*19+y*2.7)
        const gain=1.+.063*lay+.043*Math.tanh(4*sin(19*y+1.9*x-.93*z))
        p.setXYZ(k,x*gain,y,z*gain)
      }
      mesh.computeVertexNormals()
      return mesh
    })
    b.put(mantle,x,(h-1)*.5,z,r,h+1,r,0x79746a,outcrop);
    const cap=shape('turf-cap',()=>{
      const geom=new T.CylinderGeometry(.582,.65,1,39,2)
      const p=geom.attributes.position
      for(let k=0;k<p.count;k++){
        const x=p.getX(k),z=p.getZ(k),a=Math.atan2(x,z)
        const w=1+.113*Math.sin(7*a+1.2)*Math.cos(4*a-.7)+.051*Math.sin(13*a+.13)
        p.setXYZ(k,x*w,p.getY(k),z*w)
      }
      geom.computeVertexNormals()
      return geom
    })
    b.put(cap,x,h-.7,z,r,1.6,r,0x607b48,outcrop);
    for(let i=0;i<17;i++){
      const a=tau*(i+.265*sin(i*6.97+h))/17, wid=r*(.2+rand()*.17), H=h*(.42+rand()*.54);
      const slope=.644+.079*sin(5*a+r)+.044*cos(3*a+h)
      const px=x+r*slope*sin(a),pz=z+r*slope*cos(a);
      b.put(rock,px,H*.38,pz,wid*(1.+.211*sin(i*4.7)),H*.75,wid*(1+.17*sin(i*2.3)),pick(stone),matte,[.2*rand(),a+.22*sin(h+i*2),.3*rand()]);
      const band=.68+.217*cos(3.1*i+r)
      b.put(rough,px+(px-x)*.302,.15,pz+(pz-z)*.302,wid*.824,H*(.058+.162*band),wid*band,pick(stone),matte,[.05,a,.216]);
      for(let j=0;j<5;j++){
        const rx=px+(rand()-.5)*wid,rz=pz+(rand()-.5)*wid;
        const size=wid*(.30+.37*rand());
        canopy(rx,rz,1.65*size)
        canopy(rx+wid*.42*sin(a),rz+wid*.42*cos(a),size)
        if(j<3){
          const a2=a+.71*sin(2.15*i+j*7.32+r)
          const offset=(.359+.426*Math.abs(cos(i*1.8+j+z)))*wid
          const level=.157+.175*j+.069*sin(i*2.3+j*3.6)
          b.put(rough,px+offset*sin(a2),H*level,pz+offset*cos(a2),size*(1.+.354*sin(j*2.3+i)),H*(.054+.074*Math.abs(cos(j+i))),size*.743,pick(stone),matte,[.167*sin(i*7.5+j),a2,.277*cos(j+i*1.39)])
        }
      }
      if(r>13&&i%2===0){
        const dist=b.clearPad?r*.538:r*.46,u=x+dist*sin(a),v=z+dist*cos(a)
        const high=2.61+rand()*2.74
        trees.push([u,v,high])
      }
      if(!b.clearPad){
        for(let j=0;j<2;j++){
          const theta=a+.08+j*.107
          const reach=r*(.994+.066*cos(i*7.11+j*2.5+h))
          const size=r*(.043+.044*Math.abs(sin(i*.9+j*3.5-h)))
          b.put(rough,x+reach*sin(theta),-.09,z+reach*cos(theta),size,size*(.43+.201*cos(theta*5+i)),size*1.27,stone[(j+i)%5],matte,[.31,theta+.41,.126])
          // Thin shards taper into the water along the toe of the cliff.
          for(let n=0;n<2;n++){
            const t=theta+(n+1)*.047
            const dist=reach+size*(.263+.481*cos(3*i+n+j))
            const span=size*(.39+.217*sin(7*i+j+3.28*n))
            b.put(rough,x+dist*sin(t),-.028,z+dist*cos(t),span*1.4,span*.51,span*.76,stone[(i+2*n)%5],matte,[.32*cos(i),t+.76,.19*sin(i)])
          }
        }
      }
      canopy(x+r*.53*sin(a),z+r*.53*cos(a),3.2+rand()*3)
    }
    const ground=surface()
    if(typeof bayCliff==='function')bayCliff(T,scene,b,x,z,r,h,ground,reserved,foliage,matte)
    for(const [X,Z,W,angle,tint] of groves){
      const floor=ground(X,Z)
      if(floor<.7||reserved(X,Z,W))continue
      const size=Math.min(W,8.4)
      for(let i=0;i<2;i++)b.put(card,X,floor+.23*size,Z,size*1.34,size,size,tint,foliage,[0,angle+i*pi/2,.09])
    }
    for(const [u,v,high] of trees){
      const floor=ground(u,v)
      if(floor<.7||reserved(u,v,3.89))continue
      b.pillar(u,floor-.35,v,.27,.15,high+.36,0x65453b,matte,6)
      for(let j=-1;j<=1;j++)bush(b,u+j*.72,floor+high-Math.abs(j)*.47,v+j*.53,b.clearPad?3.45+rand()*.39:4+rand()*2)
    }
  }

  const aqua=0x62faff, flame=0xff772f, titanium=0xd3eaf8, deep=0x092950, skyglass=0x91f8ff;
  // Bent, tapered aerofoil sections shared by the three districts.
  function fin(b,x,y,z,w,h,d,a,sweep,lean,tint,cap=.12,material=matte) {
    const geo=shape('fairing:'+ [sweep,lean,cap],()=>{
      const g=new T.CylinderGeometry(cap,1,1,8,10);
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        let t=p.getY(i)+.5;
        p.setX(i,p.getX(i)+sin(pi*t)*sweep+t*lean);
      }
      g.computeVertexNormals();return g;
    });
    b.put(geo,x,y+h*.5,z,w,h,d,tint,material,[0,a,0],1,h*.055);
  }
  function rescue(b,land,x,z,y,k){
    const step=(h,r,rt,len,col,m)=>b.pillar(x,y+h*k,z,r*k,rt*k,len*k,col,m,28);
    step(-.2,15.7,15,2.2,deep);
    step(2,15.4,15.4,.76,aqua,basic);
    step(2.76,16,14.4,2.6,white);
    step(5.36,12.25,11.7,6.8,skyglass,glass);
    step(12.16,13.9,14.3,1.36,ink);
    step(13.52,14.3,14,.63,flame,basic);
    step(14.15,14.5,13.2,1.2,white);
    step(15.35,9,6.9,19.8,titanium,glass);
    step(35.15,7.6,10.8,3.8,white);
    step(38.95,10.7,10.3,1,deep);
    step(39.95,10.6,10.6,.75,aqua,basic);
    step(40.7,10.9,9.6,3,white);
    step(43.7,9.1,8.4,4,0x90c8dd,glass);
    step(47.7,9.51,9.7,1.4,ink);
    step(49.1,9.8,7.9,1.47,white);
    step(50.57,3.6,3.25,3.9,deep);
    step(54.47,4.5,4.5,.87,flame,basic);
    for(let i=0;i<4;i++){
      const a=i*pi/2+.39,X=cos(a),Z=-sin(a),tall=i%2===1;
      const start=y+3*k,ox=x+X*13*k,oz=z+Z*13*k,H=tall?53:36;
      fin(b,ox,start,oz,3*k,H*k,5*k,a,-1.18,.81,white,.22);
      fin(b,ox+X*1.61*k,start,oz+Z*1.61*k,.82*k,H*k,2*k,a,-4.32,1.45,0x3eeafd,.43,basic);
      b.pillar(ox+2.43*k*X,start+H*k,oz+2.43*k*Z,.36*k,.23*k,4.4*k,titanium,metal,7);
      b.pillar(ox+2.43*k*X,start+(H+4.4)*k,oz+2.43*k*Z,.47*k,.47*k,.87*k,flame,basic,7);
    }
    for(let i=0;i<8;i++){
      const a=i*pi/4+.23;
      b.pillar(x+7.58*k*cos(a),y+14*k,z+7.58*k*sin(a),.81*k,.69*k,25*k,white,matte,7);
    }
    const sensor=group(land,x,y+55.28*k,z),radar=batch(sensor);
    radar.box(0,1.75,0,5,4,5,steel);
    for(let s of [-1,1]){
      radar.box(s*6.49,3.7,0,12.5,5.6,2.2,white,matte,[-.19,0,0]);
      radar.box(s*6.49,3.7,s*.95,12,4.38,1.08,0x7adfff,glass,[-.19,0,0]);
      for(let j=0;j<5;j++)radar.box(s*(j*2.04+2),4.13,s*1.56,.35,3.57,.72,aqua,basic,[-.19,0,0]);
      radar.box(s*12.3,3.63,0,1.3,5.6,2.4,flame,matte,[-.19,0,0]);
    }
    radar.pillar(0,4,0,.52,.29,9.1,steel);
    radar.pillar(0,13.1,0,.41,.41,1.7,aqua,basic);
    radar.finish();sensor.scale.setScalar(k);
    motions.push(t=>sensor.rotation.y=.407*t+z);
  }
  // The three islets are connected at the upper storey. The lower bridge from
  // each service lift follows the apron in front of the cooling towers.
  function stationAccess(land,light,id){
    const p=kit.batch(land,'岛上连廊 · '+id,{cast:true,receive:true})
    const d=kit.batch(land,'岛上连廊 · 灯具与门框',{range:540})
    const floor=0x9eb4bd, dark=0x092347, rail=0xe5f8ff
    const xz=(x0,z0,x1,z1,y,w=4.8)=>{
      const X=(x0+x1)*.5,Z=(z0+z1)*.5,ax=x0!==x1
      const W=ax?Math.abs(x1-x0):w,D=ax?w:Math.abs(z1-z0)
      p.box(X,y-.61,Z,W,1.14,D,dark)
      p.box(X,y-.359,Z,W,.47,D+.01,white)
      p.box(X,y-.073,Z,W,.146,D,floor)
      for(let q of [-1,1])p.box(X+(ax?0:q*w*.499),y-.69,Z+(ax?q*w*.499:0),W*(ax?1:.028),.158,D*(ax?.028:1),light,.79)
    }
    const guard=(x,z,X,Z,y)=>{
      const N=Math.ceil(Math.hypot(X-x,Z-z)/3.1)
      p.rod([x,y+1.077,z],[X,y+1.077,Z],.073,rail,0,.073,6)
      d.beam([x,y+.354,z],[X,y+.354,Z],.11,.115,dark)
      d.rod([x,y+.77,z],[X,y+.77,Z],.043,light,.64,.043,5)
      for(let j=0;j<=N;j++)d.box(x+(X-x)*j/N,y+.546,z+(Z-z)*j/N,.1,1.12,.11,dark)
    }
    const entry=(x,z,y,a,w=3.6)=>{
      const X=(u,v)=>x+cos(a)*u+sin(a)*v,Z=(u,v)=>z-sin(a)*u+cos(a)*v
      const wall=(u,v,h,W,H,D,tone,fx=0)=>d.box(X(u,v),y+h,Z(u,v),W,H,D,tone,fx,[0,a,0])
      wall(-.18,0,1.344,.42,2.78,w+.32,dark)
      for(let j of [-1,1]){
        wall(.09,j*(w/4-.068),1.21,.126,2.421,w/2-.17,0x275c7e,2)
        wall(.153,j*(w/4-.068),1.35,.074,1.52,w/2-.47,0x104467,2)
        wall(.217,j*(w*.5-.06),1.293,.171,2.59,.18,white)
        wall(.309,j*(w*.5-.06),1.306,.063,2.4,.073,light,.84)
        wall(.217,j*.11,1.12,.095,.56,.046,brass)
      }
      wall(.19,0,2.641,.353,.154,w+.16,light,.78)
      wall(.471,0,2.865,1.75,.21,w+.36,white)
      wall(.839,0,2.743,.632,.053,w*.76,pale,.93)
    }
    const brass=0xf1b958,pearl=0xb8d5e1
    function lift(x,z,low,high,face,same=false){
      const axis=Math.abs(cos(face))>.8
      p.slab(x,-.75,z,axis?3.83:6.34,low+.79,axis?6.34:3.83,.43,ink)
      p.slab(x,low,z,axis?3.79:5.72,high-low+3.34,axis?5.72:3.79,.47,0x165679,2)
      for(let q of [-1,1]){
        p.box(x+(axis?0:q*2.82),(low+high+3.41)*.5,z+(axis?q*2.82:0),axis?3.74:.424,high-low+3.44,axis?.424:3.74,white)
        p.box(x+(axis?0:q*3.08),(low+high+3.41)*.5,z+(axis?q*3.08:0),axis?1.37:.116,high-low+3.38,axis?.116:1.37,light,.73)
      }
      for(let [y,tint] of [[low-.32,light],[high-.44,deep],[high+3.33,light],[high+3.58,white]])
        p.slab(x,y,z,axis?4.18:6.27,.285,axis?6.27:4.18,.52,tint,tint===light?.82:0)
      for(let j of [-1,1]){
        const a=face+(j===1||same?0:pi)
        entry(x+1.925*cos(a),z-1.925*sin(a),j===1?low:high,a,3.14)
      }
    }
    const level=25.47
    for(let a of [0,pi,pi/2,-pi/2])entry(19.61*cos(a),-19.61*sin(a),level,a)
    // From the front landing to the main tower.
    lift(-24.16,0,17.67,level,pi)
    xz(-27.98,0,-25.95,0,17.67,5.11)
    xz(-22.34,0,-19.41,0,level)
    for(let s of [-1,1])guard(-22.295,s*2.33,-19.48,s*2.33,level)
    for(let s of [-1,1]){
      const far=s>0?89:-76
      const y=s>0?11.34:14.34
      // A double bend keeps the upper walk clear of all heat exchangers.
      xz(0,s*19.42,0,s*31.6,level)
      xz(-2.4,s*34,14.4,s*34,level)
      xz(12,s*36.4,12,s>0?91.4:far+1.82,level)
      guard(-2.325,s*19.47,-2.325,s*36.32,level)
      guard(2.32,s*19.47,2.32,s*31.69,level)
      guard(2.32,s*31.69,14.32,s*31.69,level)
      guard(-2.32,s*36.32,9.68,s*36.32,level)
      guard(14.32,s*31.69,14.32,s*43.88,level)
      guard(14.32,s*48.52,14.32,s>0?86.68:far+1.89,level)
      guard(9.68,s*36.32,9.68,s>0?91.32:far+1.89,level)
      // The cooling apron has its own short lift outside the through-route.
      const zp=46.2*s
      // Same-side access. The lift doors face left on both storeys.
      lift(18.63,zp,5.15,level,pi,true)
      xz(14.4,zp,16.82,zp,level)
      xz(5.18,zp,16.82,zp,5.15,3.07)
      for(let j of [-1,1]){
        guard(14.32,zp+2.32*j,16.76,zp+2.32*j,level)
        guard(5.2,zp+1.49*j,16.76,zp+1.49*j,5.15)
      }
      guard(-61.47,44.61*s,5.08,44.61*s,5.15)
      guard(-61.47,70.19*s,5.08,70.19*s,5.15)
      guard(-61.47,44.61*s,-61.47,70.19*s,5.15)
      guard(5.08,47.69*s,5.08,70.19*s,5.15)
      for(let j=0;j<12;j++)d.box(3.36-5.6*j,5.165,zp,2.32,.021,.11,brass)
      // Intermediate bearing and handrails between the auxiliary islets.
      p.cylinder(12,-.72,61.38*s,1.341,.983,level-.51,ink,0,8)
      p.cylinder(12,.52,61.38*s,1.73,1.73,.42,light,.81,8)
      p.cylinder(12,level-2.38,61.38*s,1.08,2.19,1.29,pearl,0,8)
      if(s===1){
        guard(9.68,91.32,14.35,91.32,level)
        xz(14.4,89,16.82,89,level)
        lift(18.63,89,y,level,pi,true)
        xz(-9.43,89,16.82,89,y)
        for(let j of [-1,1]){
          guard(14.32,89+2.32*j,16.76,89+2.32*j,level)
          guard(-9.37,89+2.32*j,16.76,89+2.32*j,y)
        }
        entry(-9.27,89,y,0,3.03)
      }else{
        lift(12,far,y,level,pi/2)
        xz(12,-98.05,12,far-1.835,y)
        for(let q of [-1,1])guard(12+q*2.32,-97.78,12+q*2.32,far-1.89,y)
        entry(12,-97.76,y,-pi/2,3.03)
      }
    }
    p.finish();d.finish()
  }
  const stations=[]
  for(let gate=0;gate<4;gate++){
    const compass=['东','北','西','南'][gate], id=['E','N','W','S'][gate]
    const land=region(gate*435*Math.PI,1030,'萨芙凯特 · '+compass+'响应站'),b=batch(land);
    stations.push(land);b.clearPad=true;
    const inkLight=[0x63fcff,0x9aabff,0xffb54b,0x68ffc4][gate]
    // The outer boulevard meets the station at a shoreside transfer deck.
    // A rotating pair of split waveguides with a lettered docking beacon.
    const pole=group(land,0,102,0),antenna=batch(pole)
    for(let i=0;i<2;i++){
      const a=pi*i
      antenna.hoop(0,0,0,28,1.46,white,metal,[pi/2,0,a],2.28)
      antenna.hoop(0,.09,0,29.56,.52,inkLight,basic,[pi/2,0,a],2.28)
      for(let j=0;j<14;j++){
        const u=a+j*.155
        antenna.box(27.2*cos(u),0,27.2*sin(u),j%4?1.2:4,2.1,.88,inkLight,basic,[0,-u,0])
      }
    }
    antenna.finish();motions.push(t=>{pole.rotation.y=t*.22+gate;pole.position.y=102+sin(t+gate)*.7})
    const panel=document.createElement('canvas');panel.width=512;panel.height=112
    const cx=panel.getContext('2d')
    cx.fillStyle='#0c3555';cx.fillRect(0,0,512,112);cx.fillStyle='#'+inkLight.toString(16)
    cx.fillRect(0,0,118,112);cx.fillRect(0,107,512,5);cx.fillStyle='#102953';cx.font='900 83px Arial';cx.fillText(id,29,86)
    cx.fillStyle='white';cx.font='bold 44px "Microsoft YaHei",sans-serif';cx.fillText('外海响应站  ·  '+compass,142,55)
    cx.font='bold 22px Arial';cx.fillStyle='#99e4fa';cx.fillText('R E S P O N S E    /    0'+(gate+1),145,90)
    const badge=new T.CanvasTexture(panel);badge.colorSpace=T.SRGBColorSpace
    const namePlate=new T.Mesh(new T.PlaneGeometry(26,5.69),new T.MeshBasicMaterial({map:badge}))
    namePlate.position.set(-29,29,0);namePlate.rotation.y=-pi/2;land.add(namePlate)
    b.box(-28.55,29,0,.8,6.12,26.43,white)
    for(let sign of [-1,1]){
      b.pillar(-27.46,-1,sign*11.74,1.01,.83,3,steel)
      b.pillar(-27.46,2,sign*11.74,.48,.48,25.9,titanium)
      b.box(-27.92,27.4,sign*11.74,1.3,.77,.71,ink)
      for(let m=0;m<5;m++)b.box(-50+3.5*m,17.703,14.33*sign,1.85,.06,.38,inkLight,basic)
    }
    for(const [x,z,r,h,k] of [[0,0,42,25,1.25],[-19,89,20,11,.62],[12,-110,26,14,.78]]){
      cliff(b,x,z,r,h);rescue(b,land,x,z,h,k);
    }
    // Roof-level access deck connects the monitoring towers to the ocean heat exchangers.
    for(let s of [-1,1]){
      const z=s*57.4;
      for(let i=0;i<3;i++){
        const x=-48+i*20, H=[22,28,18][i];
        b.pillar(x,-.7,z,9.4,8.9,5,ink);
        b.pillar(x,4.3,z,8.62,6.15,H-9,white);
        b.pillar(x,H-4.7,z,6.18,6.77,2.7,deep);
        b.pillar(x,H-2,z,6.93,6.93,.85,aqua,basic);
        b.pillar(x,H-1.15,z,7.3,7.49,1.16,white);
        b.pillar(x,H,z,6.49,6.49,.21,deep);
        for(let j=0;j<10;j++){
          let a=tau*j/10,C=cos(a),S=sin(a);
          b.bar([x+C*8.58,4,z+S*8.58],[x+C*6.24,H-5,z+S*6.24],.46,titanium);
          b.bar([x+C*2,H+.24,z+S*2],[x+C*6,H+.21,z+S*6],.23,aqua,basic);
        }
      }
      b.box(-28.2,4,z,66.8,2.3,26,white)
      b.box(-28.2,2.34,z,67.2,1.1,26.4,steel)
    }
    stationAccess(land,inkLight,id)
    b.pillar(-45,-.5,0,10,8,10,ink);
    b.pillar(-45,9.5,0,8,20,4,white,matte,28);
    b.pillar(-45,13.5,0,20,20,2.3,ink,matte,28);
    b.pillar(-45,15.8,0,20.25,20.25,.57,aqua,basic,28);
    b.pillar(-45,16.37,0,20.25,20.25,1,white,matte,28);
    b.pillar(-45,17.37,0,18,18,.3,steel,matte,28);
    b.put(shape('landingPaint',()=>new T.RingGeometry(11.79,12.21,72)),-45,17.697,0,1,1,1,flame,basic,[-pi/2,0,0]);
    for(let side of [-1,1])b.box(-45,17.704,side*4,13,.048,2.3,white);
    b.box(-45,17.704,0,2.3,.048,7,white);
    for(const [x,z,h] of [[58,79,47],[88,14,61],[70,-55,49],[23,152,38],[-13,-180,40]]){
      b.pillar(x,-1,z,4.7,3.6,5,steel);
      b.pillar(x,4,z,2.3,.88,h-4,0xe5eeef,metal,20)
      b.pillar(x,3.81,z,3.66,3.66,.19,0xcfdbe6,metal,20)
      for(let i=0;i<16;i++){
        const a=i*pi*.125
        b.pillar(x+2.879*cos(a),4,z+2.879*sin(a),.117,.117,.12,0x436986,metal,6)
      }
      for(let n=1;n<4;n++){
        const d=2.3-1.42*n*.25
        b.pillar(x,4+(h-4)*n*.25,z,d+.029,d+.027,.079,0xa1b4bb,metal,20)
      }
      // A fixed nacelle, service walk and yaw bearing above a tapered mast.
      // Blade sections share the same perimeter coordinates at every paint seam.
      const hub=group(land,x,h,z);hub.rotation.y=-.87
      const pod=batch(hub),wheel=group(hub,0,0,2.66),blade=batch(wheel)
      b.pillar(x,4.03,z,2.5,2.46,.39,gold,metal,20)
      b.pillar(x,6.52,z,2.27,2.26,.63,gold,metal,20)
      b.pillar(x,h-1.81,z,1.13,1.13,.41,0x446176,metal,20)
      b.pillar(x,h-1.435,z,1.252,1.252,.16,0xc8d5df,metal,20)
      pod.put(orb,0,.02,-1.43,1.32,1.356,3.68,0xf0f4f4,metal)
      pod.box(0,.12,-1.57,2.44,2.15,5.53,0xe1e8e6,metal)
      pod.box(0,1.217,-3.07,2.21,.105,2.76,0x7e939c,metal)
      pod.box(0,1.359,-2.36,1.301,.27,1.12,0xcbd6d6,metal)
      pod.box(0,1.489,-2.36,1.406,.051,1.23,0xf7f8f7,metal)
      pod.box(0,.16,-2.19,2.68,.297,4.42,0x286784,metal)
      pod.pillar(.24,1.257,-3.41,.059,.059,1.183,steel,metal,8)
      pod.pillar(.24,2.44,-3.41,.171,.184,.229,0xf45535,basic,8)
      for(let side of [-1,1]){
        pod.box(side*1.232,-.382,-3.413,.064,.666,1.495,0x415763,metal)
        for(let j=0;j<7;j++)pod.box(side*1.286,-.404,-3.962+j*.179,.083,.459,.092,0x97a8aa,metal)
        pod.box(side*1.281,.668,-3.42,.121,.366,1.273,0x20313b,metal)
        pod.box(side*1.339,.668,-3.42,.041,.281,1.18,0x354c5f,metal)
        pod.bar([side*.98,1.,-4.17],[side*.98,1.65,-4.17],.035,steel,metal)
        pod.bar([side*.98,1.65,-4.17],[side*.98,1.65,-1.84],.035,steel,metal)
        pod.bar([side*.98,1.,-1.84],[side*.98,1.65,-1.84],.035,steel,metal)
      }
      pod.finish()
      blade.put(orb,0,0,.34,1.46,1.46,2.34,0xe3edf1,metal)
      blade.put(shape('wind-hub',()=>new T.CylinderGeometry(1.368,1.368,.138,22)),0,0,-.612,1,1,1,0x465764,metal,[pi/2,0,0])
      blade.hoop(0,0,1.845,1.12,.027,0x8b9fab,metal)
      blade.put(shape('turning-collar',()=>new T.CylinderGeometry(1.18,1.18,.918,16)),0,0,-1.14,1,1,1,steel,metal,[pi/2,0,0])
      for(let i=0;i<3;i++){
        const a=tau*i/3,r=h*.416
        blade.put(shape('rotor-pitch',()=>new T.CylinderGeometry(.603,.657,.28,12)),-sin(a)*1.48,cos(a)*1.48,0,1,1,1,0x607686,metal,[0,0,a])
        const bands=[[.026,.813,white,6],[.813,.891,red,1],[.891,.951,white,1],[.951,1,red,1]]
        for(const [start,end,col,steps] of bands){
          const foil=shape('foil-'+start,()=>{
            const g=new T.CylinderGeometry(1,1,1,10,steps,start!==.951)
            g.type='WindFoil'
            const p=g.attributes.position
            for(let j=0;j<p.count;j++){
              const t=start+(end-start)*(.5+p.getY(j)),u=p.getX(j),v=p.getZ(j)
              const twist=(1.-t)**2*.41
              const root=Math.min(1.,Math.max(.0,8.3*(t-.025)))
              const w=.46+root*(1.065-1.34*t)
              const d=(1.-root)*.42+.195*(1.-t)+.039
              p.setXYZ(j,.69*t*t-.381*root+w*u*cos(twist)-d*v*sin(twist),t,
               .196*root+.746*t*t*t+d*v*cos(twist)+w*u*sin(twist))
            }
            g.computeVertexNormals();return g
          })
          blade.put(foil,0,0,0,1,r,1,col,metal,[0,0,a])
        }
      }
      blade.finish()
      motions.push(t=>wheel.rotation.z=t*(.3+8/h)+z)
    }
    b.finish();
  }
  for(const [s,d,r,h] of reefsAtSea){
    const coast=batch(region(s,Math.max(-130,d),'海蚀崖'));
    cliff(coast,0,0,r,h);
    cliff(coast,-9,2*r,r*.5,h*.53);
    coast.finish();
  }
  {
    const land=region(870*pi*165/180,515,'莫缇 · 钢铁森林'),b=batch(land);land.scale.set(.63,.92,.83);
    seed=4923;
    const floors=new Map();
    for(let i=-4;i<=4;i++)for(let j=-5;j<=5;j++){
      const radius=Math.hypot(i/4.6,j/5.6);
      if((j===0&&i<0)||radius>1 || (rand()<.08 && radius>.45))continue;
      const x=i*28,z=j*28, w=12+rand()*6, d=12+rand()*7;
      const H=radius<.05?139:(.48+.81*rand())*(24+123*Math.pow(1-radius,1.29));
      const tint=pick([0x58c8ed,0x8befff,0xcdf4ff,0x68e4cc,0x6786ed,0x60d8ff]);
      const trim=pick([white,0xd3edfa,0x8bb5cb,0xbed8de]);
      b.box(x,1,z,24,4,24,steel)
      b.box(x,3.915,z,28,1.83,28,trim)
      b.box(x,4.96,z,28,.26,28,aqua,basic)
      b.box(x,5.3475,z,28,.515,28,(i+j)%2?0x91a5b6:0x9cb3be)
      for(let q of [-1,1]){
        b.box(x+13.711*q,5.624,z,.16,.037,27.56,0xdae5e9)
        b.box(x,5.624,z+13.711*q,27.23,.037,.16,0xdae5e9)
      }
      for(let m of [-1,1])for(let n of [-1,1]){
        b.pillar(x+m*11.5,-1,z+n*11.5,2,1.2,5,ink,matte,5);
        if(radius>.69)bush(b,x+m*11.5,6.5,z+n*11.5,4);
      }
      floors.set(i+','+j,H);
      const other=floors.get(i+','+(j-1));
      if(other&&Math.min(other,H)>23&&rand()<.68){
        const y=5+.51*Math.min(other,H);
        b.box(x,y,z-14,6,3.3,24,0xb0e7f8,glass);
        b.box(x,y-1.8,z-14,6.4,.93,24,ink);
        b.box(x,y-1.16,z-14,6.56,.46,24,aqua,basic);
        b.box(x,y+1.8,z-14,6.5,.53,24,chalk);
      }
      const form=radius<.1?0:Math.floor(rand()*5);
      if(form===1||form===4){
        const a=.18*sin(i*1.6+j), W=w*.44;
        const bend=(i+j)%2?.29:-.3;
        fin(b,x,5,z,W,H,d*.44,a,bend,.32,tint,.67,glass);
        for(let side of [-1,1]){
          const xx=x+side*W*.85*cos(a),zz=z-side*W*.85*sin(a);
          const h=H*(side>0?1.11:.94);
          fin(b,xx,5,zz,W*.22,h,d*.38,a,bend*4.54,1.55-1.82*side,white,.22);
          fin(b,xx,5,zz+.4,W*.07,h,d*.41,a,bend*14.28,4.61-5.65*side,aqua,.28,basic);
        }
        const Y=H*.64;
        const X=x+(bend*sin(pi*.64)+.22)*W;
        b.pillar(X,Y,z,W*1.15,W*1.21,1.7,white,matte,18);
        b.pillar(X,Y+1.7,z,W*1.19,W*1.17,.59,aqua,basic,18);
        b.pillar(x+W*.32,H+5,z,W*.49,W*.49,1.7,ink,matte,16);
        if(H>39)b.pillar(x+W*.32,H+6,z,.65,.16,18,white,metal,6);
        continue;
      }
      if(form===3&&radius>.41){
        const r=w*.46;
        b.pillar(x,5,z,r,r*.94,H,tint,glass,16);
        b.pillar(x,H+4,z,r*1.05,r,2,trim,matte,16);
        for(let k=0;k<7;k++){
          const a=tau*k/7;
          b.pillar(x+r*.95*sin(a),5,z+r*.95*cos(a),.48,.37,H*.94,trim,matte,5);
        }
        for(let k=13;k<H-3;k+=10)b.pillar(x,k,z,r+.47,r+.47,1.12,k%20===13?aqua:trim,k%20===13?basic:matte,16);
        b.pillar(x,H+6,z,r*.77,r*.62,3,sea,matte,16);
        b.pillar(x,H+9,z,r*.68,1.2,3,trim,matte,12);
        continue;
      }
      const height=H*.77;
      b.box(x,5+height*.5,z,w,height,d,tint,glass);
      b.box(x,5+height+H*.085,z,w*.76,H*.17,d*.76,tint,glass);
      b.box(x,5+H*.97,z,w*.57,H*.06,d*.57,trim);
      for(let m of [-1,1]){
        for(let n of [-1,1]){
          b.box(x+m*(w/2-.39),5+height*.51,z+n*(d*.5-.33),1.44,height*1.02,1.33,trim);
          b.box(x+m*w*.38,5+H*.86,z+n*d*.37,1.2,H*.19,1.44,trim);
        }
        if(form===0||form===3){
          b.box(x+m*(w*.5+.3),5+H*.45,z+1.7,.86,H*.83,1.22,aqua,basic);
          b.box(x,5+H*.45,z+m*d*.5,1.2,H*.9,1.4,trim);
          b.box(x+m*w*.5,5+H*.44,z,1.65,H*.88,d*.14,trim);
        }
      }
      b.box(x,5+height,z,w+.7,.97,d+.52,trim);
      b.box(x,4+height,z,w+.3,.95,d+.27,ink);
      if(form===2){
        for(let y=10;y<H*.76;y+=4.1)b.box(x,y,z,w+2,.53,d+2,trim);
        b.box(x,H+5,z,w*.68,1.6,d*.63,sea);
      }else if(form===3){
        b.box(x,5+H*.52,z,w*.31,H*1.04,d*.91,trim);
        b.box(x,5+H*.53,z,w*.23,H*1.06,d*.94,sea);
        for(let s of [-1,1])b.pillar(x,H+5,z+s*d*.34,.62,.18,4+H*.19,trim,metal,6);
      }else{
        for(let y=23;y<H*.76;y+=19)b.box(x,y,z,w+.7,1,d+.8,ink);
      }
      if(rand()<.53||H>90){
        b.pillar(x,H+5,z,1.5,.08,H*.19,trim,metal,8);
        b.pillar(x,H+4.5,z,2.4,2.4,1.4,aqua,basic,8);
      }
      if(radius>.63){
        for(let k=0;k<3;k++)b.box(x+rand()*4,H+5.3,z+rand()*4,1.3,rand()*3+1,1.5,steel);
      }
      if(radius<.1){
        b.pillar(x,H,z,4,2.8,34,skyglass,glass);
        b.pillar(x,H+31,z,1.75,.28,30,white,metal);
        b.pillar(x,H+61,z,.45,.45,2.1,aqua,basic);
        for(let n=0;n<4;n++){
          let a=n*pi*.5+.08;
          const base=n===2?12.966:6
          fin(b,11*cos(a),base,-11*sin(a),4.4,H+39-base,5,a,-.55,-1.86,white,.14);
          fin(b,11*cos(a),base,-11*sin(a),1.91,H+37-base,5.28,a,-1.26,-4.29,aqua,.17,basic);
          b.bar([15*cos(a),72,-15*sin(a)],[5*cos(a),114,-5*sin(a)],1.6,white);
        }
        for(let n=0;n<3;n++){
          let r=13-n*2.5;
          b.pillar(x,H+9+n*6,z,r,r*.96,2.4,white,matte,20);
          b.pillar(x,H+8+n*6,z,r,r,1.04,aqua,basic,20);
        }
      }
    }
    // The old gantries trace the curved shoreline of the freight port.
    // Give each cargo quay a separate footprint and join its apron to an
    // occupied block. All floor dimensions here precede the district scale.
    function gangway(x,z,edge,alongZ){
      const x0=alongZ?x:x+16.75,z0=alongZ?z-12.65:z
      const X=alongZ?x:edge,Z=alongZ?edge:z
      const run=Math.hypot(X-x0,Z-z0),rise=5.605-4.25
      const angle=Math.atan2(rise,run),sn=sin(angle),cs=cos(angle)
      const axis=alongZ?[angle,0,0]:[0,0,angle],len=Math.hypot(run,rise)
      const point=(u,v,h)=>[x0+(X-x0)*u+(alongZ?v:0),4.25+rise*u+h,z0+(Z-z0)*u+(alongZ?0:v)]
      const surface=(h,t,w,v,c,mat)=>{
        const [x,y,z]=point(.5,v,0),d=h-t*.5
        b.box(x-(alongZ?0:d*sn),y+d*cs,z+(alongZ?d*sn:0),alongZ?w:len,t,alongZ?len:w,c,mat,axis)
      }
      surface(0,.31,5.9,0,0x688399)
      surface(-.31,.51,5.79,0,ink)
      const N=Math.ceil(run/4.08)
      for(let q of [-1,1]){
        surface(.034,.035,.14,q*2.19,pale)
        surface(-.29,.18,.18,q*2.946,aqua,basic)
        for(let h of [.41,.84,1.22])b.bar(point(0,q*2.79,h),point(1,q*2.79,h),h===1.22?.105:.061,h===1.22?gold:steel)
        for(let j=0;j<=N;j++)b.box(...point(j/N,q*2.79,.61),.19,1.23,.23,ink)
      }
      if(run>25)for(let j=1;j<=2;j++){
        const [X,Y,Z]=point(j/3,0,0)
        b.pillar(X,-1,Z,1.91,1.26,Y+.31,steel,matte,9)
        b.pillar(X,.51,Z,1.943,1.94,.46,white)
      }
    }
    // A through aisle between the crane legs leads to each loading hall.
    function freightDoor(x,z,alongZ){
      const tile=(u,v,h,w,H,d,c,m=matte)=>b.box(x+(alongZ?v:-u),5.605+h,z+(alongZ?u:v),alongZ?w:d,H,alongZ?d:w,c,m)
      tile(6.45,0,1.83,7.85,3.66,5.19,ink)
      tile(9.081,0,1.595,6.11,3.19,.128,0x133247)
      for(let side of [-1,1]){
        tile(9.21,side*1.35,1.495,2.56,2.99,.141,0x386176)
        tile(9.29,side*1.35,1.856,2.25,1.27,.121,deep)
        tile(9.29,side*1.35,.364,2.32,.12,.147,ochre)
        tile(9.36,side*3.02,1.65,.596,3.3,.74,ochre)
        tile(9.77,side*3.02,1.67,.13,2.63,.113,gold,basic)
        tile(11.94,side*2.21,.019,.174,.038,4.09,0xffdc8b)
        for(let k=0;k<5;k++)tile(9.17,side*3.605,.373+.59*k,.47,.124,.46,steel)
      }
      tile(9.57,0,3.446,8.14,.42,2.19,white)
      tile(10.1,0,3.184,5.65,.114,.59,pale,basic)
      tile(10.82,0,.019,4.19,.035,.153,0xffdc8b)
    }
    const ochre=0xe86c32
    for(let [x,z,edge,alongZ] of [[-132,112,-98,false],[-56,182,154,true],[-149,-84,-70,false],[-132,-112,-98,false]]){
      gangway(x,z,edge,alongZ)
      freightDoor(alongZ?x:edge+14,alongZ?edge-14:z,alongZ)
      b.box(x,1,z,34,4.2,25,steel)
      b.box(x,3.5,z,35,1,26,chalk)
      b.box(x,4.125,z,33.5,.25,25.3,ink)
      for(let q of [-1,1]){
        for(let k=0;k<5;k++){
          const u=k*2.46
          if(alongZ)b.box(x+q*2.18,4.262,z-1.56-u,.143,.021,1.13,pale)
          else b.box(x+3.91+u,4.262,z+q*2.17,1.39,.021,.131,pale)
        }
        for(let i=0;i<3;i++){
          const X=x+q*15.63,Z=z+(i===0?-11.7:i===1?-6.52:11.7)
          b.pillar(X,4.25,Z,.58,.49,1.32,steel,matte,7)
          b.pillar(X,5.53,Z,.69,.69,.34,gold,matte,7)
        }
      }
      for(let a of [-1,1]){
        for(let n of [-1,1])b.bar([x+a*4,4,z+n*4],[x+a*1.8,15,z+n*2],.53,ochre);
        b.bar([x+6,18,z+a*1.35],[x-24,26,z+a*1.35],.48,ochre);
        b.bar([x-24,26,z+a*1.35],[x+1,27,z+a*1.35],.15,ink);
        b.bar([x+1,27,z+a*1.35],[x+8,17,z+a*1.35],.2,ink);
        b.bar([x+1,27,z+a*1.35],[x,16,z+a*1.35],.34,ochre);
      }
      b.box(x,15,z,9,1.4,6,ink);
      b.box(x+4,17,z,7,3,5,ochre);
      b.box(x-2,17,z,3,3,4,white);
      b.box(x-2,17.4,z,3.11,1.37,4.13,steel);
      b.box(x-24,26,z,1.5,1.5,3.7,ochre);
      b.bar([x-24,26,z],[x-24,15,z],.09,ink);
      b.box(x-24,15,z,1.3,1.7,1,ink);
      for(let k=0;k<9;k++){
        b.box(x+11-7*(k%4),5.475+(k>=8?2.45:0),z+7+2.63*(Math.floor(k/4)%2),6.44,2.45,2.52,pick([ochre,0xce4135,sea,white,0x234e68]));
      }
    }
    for(let i=-3;i<=3;i++){
      if(!i)continue;
      const x=-129,z=18*i;b.box(x,2.2,z,7,1.6,18,steel);
      b.box(x,3.2,z,7.3,.53,18,white);
      b.box(x,3.88,z,6.8,.92,16,0x76a447);
      for(let k=0;k<4;k++)bush(b,x,5.12,z+4.2*k-6,4.3);
      b.pillar(x,-1,z,2.6,2.6,3.5,ink,matte,8);
      b.pillar(x-3,3,z,.13,.11,5.2,steel,matte,5);
      b.box(x-3,8.5,z,.8,.84,.8,pale,basic);
    }
    b.finish();

  }
  {
    const land=region(870*pi*255/180,486,'索拉里斯 · 星之所向'),b=batch(land);
    const sapphire=0x0f5980;
    // Paired observatories and wing-mounted photovoltaic receivers flank the orrery.
    function lab(x,z,r,y){
      b.pillar(x,-1,z,r*1.14,r,5.05,ink,matte,32);
      b.pillar(x,4,z,r*1.12,r*1.12,.57,aqua,basic,32);
      b.pillar(x,4.57,z,r*1.13,r*1.1,1.52,white,matte,32);
      b.pillar(x,6,z,r*.94,r*.84,y-6,skyglass,glass,24);
      b.pillar(x,y,z,r,r,1.52,white,matte,32);
      b.pillar(x,y+1.52,z,r*.97,r*.97,.74,deep,matte,32);
      const hemisphere=shape('dome',()=>new T.SphereGeometry(1,32,10,0,tau,0,pi*.5));
      b.put(hemisphere,x,y+2,z,r*.91,r*.62,r*.91,skyglass,glass,null,4,1.3);
      for(let i=0;i<12;i++){
        const a=i*tau/12;
        let point=null;
        for(let n=0;n<=7;n++){
          const k=pi*n/14;
          const v=[x+r*.917*cos(a)*cos(k),y+2+r*.627*sin(k),z+r*.917*sin(a)*cos(k)];
          if(point)b.bar(point,v,.27,white);
          point=v;
        }
      }
      b.hoop(x,y+r*.31+2,z,r*.795,.32,aqua,basic,[pi/2,0,0]);
      b.pillar(x,y+r*.62+1.8,z,2.01,1.85,1.17,white);
      b.pillar(x,y+r*.62+2.97,z,1.13,1.12,.41,aqua,basic);
    }
    // Raised glazed doorways and open piers stop at each facade. The
    // observatory, paired labs and receivers share the same landing datum.
    const y0=6.146
    function threshold(x,z,nx,nz){
      const face=Math.atan2(nx,nz)
      const tile=(u,v,h,w,H,d,t,m=matte)=>b.box(x+nx*u+nz*v,y0+h,z+nz*u-nx*v,w,H,d,t,m,[0,face,0])
      tile(-.76,0,1.46,4.74,3.07,1.91,deep)
      for(let i of [-1,1]){
        tile(.237,i*.852,1.23,1.633,2.47,.149,steel)
        tile(.354,i*.852,1.465,1.346,1.552,.128,sapphire)
        tile(.411,i*.148,1.22,.057,.53,.096,gold)
        tile(.335,i*1.866,1.33,.313,2.66,.471,chalk)
        tile(.611,i*1.866,1.33,.103,2.54,.09,aqua,basic)
      }
      tile(.418,0,2.613,3.54,.143,.43,aqua,basic)
      tile(.69,0,2.89,4.85,.272,1.68,white)
      tile(1.138,0,2.712,3.2,.064,.58,pale,basic)
    }
    function passage(x,z,X,Z,branch=false){
      const across=x!==X
      const mid=(x+X)*.5,mz=(z+Z)*.5
      const w=across?Math.abs(X-x):4.6,d=across?4.6:Math.abs(z-Z)
      b.box(mid,y0-.68,mz,w,1.36,d,titanium)
      b.box(mid,y0-1.23,mz,w+.077,.41,d+.077,deep)
      b.box(mid,y0-.46,mz,w+.036,.21,d+.036,aqua,basic)
      const guard=(x,z,X,Z)=>{
        const n=Math.ceil(Math.hypot(X-x,Z-z)/2.95)
        b.bar([x,y0+1.085,z],[X,y0+1.085,Z],.085,deep)
        b.bar([x,y0+.736,z],[X,y0+.736,Z],.054,aqua,basic)
        b.bar([x,y0+.35,z],[X,y0+.35,Z],.087,steel)
        for(let i=0;i<=n;i++)b.box(x+(X-x)*i/n,y0+.543,z+(Z-z)*i/n,.156,1.11,.153,deep)
      }
      if(branch){
        const q=Math.sign(z)
        guard(-2.219,z,-2.219,47.78*q)
        guard(-2.219,52.22*q,-2.219,Z)
        guard(2.219,z,2.219,Z)
      }else for(let i of [-1,1]){
        const dx=across?0:2.219*i,dz=across?2.219*i:0
        guard(x+dx,z+dz,X+dx,Z+dz)
      }
    }
    lab(0,0,32,12)
    for(let k of [-1,1]){
      lab(0,k*82,19,11)
      passage(0,29.97*k,0,64.26*k,true)
      passage(-40.53,50*k,-2.3,50*k)
      passage(17.73,82*k,34.55,82*k)
      passage(0,99.73*k,0,111.54*k)
      threshold(0,30.08*k,0,k)
      threshold(0,64.14*k,0,-k)
      threshold(17.86,82*k,1,0)
      threshold(0,99.86*k,0,k)
      threshold(-40.4,50*k,1,0)
      threshold(34.4,82*k,-1,0)
      threshold(0,111.4*k,0,-k)
      for(const [x,z] of [[-22,50],[0,50]]){
        b.pillar(x,-1,z*k,1.93,1.17,5.96,deep)
        b.pillar(x,.65,z*k,1.94,1.94,.32,aqua,basic)
      }
      for(let m=0;m<3;m++){
        const z=k*[50,82,119][m],X=[-48,42,0][m],Y=[43,28,36][m];
        b.pillar(X,-1,z,9.7,8.8,6,ink);
        b.pillar(X,5,z,9.2,9.6,.86,white);
        b.pillar(X,5.86,z,9.57,9.57,.23,aqua,basic);
        b.pillar(X,6.09,z,7.6,5.67,7.41,white);
        for(let n of [-1,1]){
          fin(b,X+n*5.3,12,z,2.33,Y-11,3.94,0,-n*.84,-n*1.13,white,.54);
          b.bar([X+4.7*n,13,z],[X+2.27*n,Y,z],.55,skyglass,basic);
        }
        b.pillar(X,Y-2,z,3,4,2.45,deep,matte,18);
        b.pillar(X,Y+.45,z,4,4,.76,aqua,basic,18);
        const receiver=group(land,X,Y+3.5,z),array=batch(receiver);
        array.box(0,-1.8,0,4.7,2.2,4.7,steel);
        for(let side of [-1,1]){
          for(let n=0;n<3;n++){
            let u=side*(2.9+4.16*n);
            array.box(u,0,0,4.06,.72,11.6,white);
            array.box(u,.44,0,3.79,.21,11.19,0x266cce,glass);
            array.box(u,-.45,0,3.78,.25,11.16,0x18568f,glass);
            array.box(u,-.61,0,.35,.24,11.3,aqua,basic);
          }
          array.box(13.32*side,0,0,.53,1.42,12,white);
          array.box(13.68*side,0,0,.21,1.1,11.8,aqua,basic);
        }
        array.finish();
        motions.push(t=>{receiver.rotation.set(-.8+.22*sin(t*.19+k*m),-.33+k*.74+.24*cos(t*.16+k*m),0,'YXZ')});
      }
    }
    for(const k of [-1,1]){
      let x=22.68*k,z=38.67*k;
      b.pillar(x,-1,z,6,5.6,6,steel);
      fin(b,x,4,z,5.33,55,5.33,.48,.74*k,-.22*k,white,.48);
      fin(b,x,4,z,4.46,53,5.69,.48,.74*k,-.23*k,skyglass,.46,glass);
      b.bar([x,57,z],[k*19.4,81.6,k*33.83],2.16,white);
    }
    b.finish();
    const orbit=group(land,0,81.6,0);
    orbit.rotation.y=-1.05;
    const outer=batch(orbit);
    outer.hoop(0,0,0,39,2,white,matte);
    outer.hoop(0,0,0,37.2,1.07,deep,matte);
    outer.hoop(0,0,0,36.3,.47,aqua,basic);
    for(let i=0;i<72;i++){
      const a=tau*i/72,L=i%6===0?6.4:2.39;
      outer.box(37*cos(a),37*sin(a),0,L,i%6===0?1.42:.46,.84,aqua,basic,[0,0,a]);
      if(i%6===0){
        const L=i%18===0?8:5;
        outer.box(39*cos(a),39*sin(a),0,L,4.62,5.2,sapphire,metal,[0,0,a]);
        for(let s of [-1,1]){
          outer.box(39*cos(a),39*sin(a),s*2.74,L*.79,4.07,1.1,white,matte,[0,0,a]);
          outer.box(39*cos(a),39*sin(a),s*3.34,L*.53,2.4,.38,aqua,basic,[0,0,a]);
        }
      }
    }
    outer.finish();
    for(let i=0;i<3;i++){
      const g=group(orbit,0,0,0),a=batch(g),radius=30-i*5.76;
      a.hoop(0,0,0,radius,1.03,i===0?white:sea,metal);
      a.hoop(0,0,0,radius-1.55,.42,aqua,basic);
      for(let j=0;j<8;j++){
        let u=j*pi/4;
        a.box(radius*cos(u),radius*sin(u),0,3.48,5.66,2.46,white,metal,[0,0,u]);
        a.box(radius*cos(u),radius*sin(u),0,3.6,1.3,2.65,aqua,basic,[0,0,u]);
      }
      a.finish();
      motions.push(t=>{g.rotation.z=i*1.5+t*.117;g.rotation.x=sin(t*.22+i)*(1.2-i*.08);});
    }
    const gem=group(orbit,0,0,0),heart=batch(gem);
    heart.put(orb,0,0,0,10.8,10.8,10.8,0x117bff,new T.MeshPhongMaterial({emissive:0x002e85,vertexColors:true,specular:0xffffff,shininess:22}));
    for(let i=-3;i<=3;i++){
      const y=i*2.57;
      heart.hoop(0,y,0,Math.sqrt(121-y*y),.16,aqua,basic,[pi/2,0,0]);
    }
    for(let i=0;i<5;i++)heart.hoop(0,0,0,11,.15,aqua,basic,[0,pi*i/5,0]);
    for(let i=0;i<2;i++)heart.hoop(0,0,0,13.4,.5,white,metal,[.4,pi*i/2,.67],pi*1.32);
    heart.finish();
    motions.push(t=>{gem.rotation.y=t*.51;gem.position.y=sin(.75*t)*1.42;});
    const tex=document.createElement('canvas'); tex.width=tex.height=128;
    const paint=tex.getContext('2d'),fade=paint.createRadialGradient(64,64,0,64,64,64);
    fade.addColorStop(0,'rgba(142,255,255,.73)');fade.addColorStop(.34,'rgba(39,194,255,.37)');fade.addColorStop(1,'rgba(0,160,255,0)');
    paint.fillStyle=fade;paint.fillRect(0,0,128,128);
    const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(tex),depthWrite:false,blending:T.AdditiveBlending,opacity:.68}));
    sprite.scale.set(48,48,1);gem.add(sprite);
  }
  const rim=makeRim(T,scene,{group,region,batch,orb,basic,matte,metal,shape,bush},kit)
  return {stations,patrol:rim.patrol,patrolRoad:rim.patrolRoad,crew:rim.crew,update(t,cam){rim.update(t,cam);for(let f of motions)f(t);for(const root of stations)root.visible=cam.position.y>350||cam.position.distanceToSquared(root.position)<3700000}};
}
