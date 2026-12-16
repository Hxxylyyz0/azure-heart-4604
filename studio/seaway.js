// Materials and world coordinates for the four landing piers, crossing bridges,
// the shore patrol and the offshore sculptures. Distances are metres.
function marineStudio(T,scene){
  const PI=Math.PI,TAU=PI*2,cs=Math.cos,sn=Math.sin,V=T.Vector3
  const vec=(x=0,y=0,z=0)=>new V(x,y,z),point=p=>p.isVector3?p:vec(...p),up=vec(0,1,0)
  const palette={snow:0xf1fcfb,pearl:0xbcd8df,steel:0x699bb1,blue:0x2063b5,sea:0x147f94,navy:0x134069,ink:0x0b2340,shadow:0x142b43,water:0x3276a9,glass:0x1f5478,ice:0x62fff1,sun:0xffc568,orange:0xf16e32,coral:0xf27661,warm:0xffefb1,black:0x0c1a33,asphalt:0x39465c}
  const group=(parent,name,x=0,y=0,z=0)=>{const m=new T.Group();m.position.set(x,y,z);m.name=name;parent.add(m);return m}
  const frame=(a,r=0,name,parent=scene)=>{const g=group(parent,name,r*cs(a)-870,0,-r*sn(a));g.rotation.y=a;return g}
  const polar=(a,r,y,z=0)=>vec(-870+r*cs(a)+z*sn(a),y,-r*sn(a)+z*cs(a))
  const meshCache=new Map(),colors=new Map(),materials=new Map(),subsets=[]
  const cache=(id,f)=>{let g=meshCache.get(id);if(!g){g=f();meshCache.set(id,g)}return g}
  const tick={value:0},dark={value:0},daylight={value:new V(.5,.75,.2).normalize()}
  const hull=new T.MeshLambertMaterial({vertexColors:true})
  hull.userData.coast='quay'
  hull.onBeforeCompile=p=>{
    const glassLab=typeof districtSkins!=='undefined'&&districtSkins.get(scene)
    if(glassLab)glassLab.attach(p,['reflection'])
    p.uniforms.quayTime=tick;p.uniforms.quayNight=dark;p.uniforms.quaySun=daylight
    p.vertexShader='attribute float inlay; varying float vLayer; varying vec3 quayPos;\n'+p.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vLayer=inlay;
      #ifdef USE_INSTANCING
       quayPos=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      #else
      quayPos=(modelMatrix*vec4(position,1.)).xyz;
      #endif
    `)
    p.fragmentShader='uniform float quayTime,quayNight; uniform vec3 quaySun; varying float vLayer; varying vec3 quayPos;\n'+p.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float b=vLayer;
      if(b>.001 && b<1.9){
        float gleam=.59+quayNight*.75;
        if(b>1.01)gleam*=.50+.50*sin(4.4*quayTime+quayPos.x*.16+quayPos.z*.14);
        totalEmissiveRadiance+=min(1.,b)*gleam*vColor.rgb;
      }else if(b>=1.9){
        vec3 ray=normalize(quayPos-cameraPosition);
        vec3 n=inverseTransformDirection(normal,viewMatrix);
        vec3 ref=reflect(ray,n);
        float edge=pow(max(0.,1.-abs(dot(n,ray))),3.);
        float line=pow(max(0.,dot(ref,quaySun)),77.);
        vec3 sky=mix(vec3(.08,.26,.47),vec3(.65,.94,1.),smoothstep(-.28,.26,ref.y));
        sky=mix(sky,sky*vec3(.08,.16,.37),quayNight);
        float trace=smoothstep(-.03,.025,ref.y)-smoothstep(.06,.11,ref.y);
        ${glassLab?`
        vec3 panes=districtReflection(quayPos,ref,1.31);
        diffuseColor.rgb*=.235;
        bool smoked=b>2.90;
        vec3 room=sky*(smoked?.006+.033*edge:.031+.066*edge)+districtLight(quayPos)*(smoked?.019:.065);
        if(smoked)panes*=vec3(.32,.41,.46)+.29*edge;
        totalEmissiveRadiance+=panes*(.31+.47*edge)+room+vec3(1.,.85,.52)*line*.31;
        `:`
        totalEmissiveRadiance+=(.15+edge*.7+.16*trace)*sky+vec3(1.,.88,.58)*line*.94;
        `}
      }
    `)
  }
  const boxGeo=new T.BoxGeometry(), Q=new T.Quaternion(),rot=new T.Euler(),M=new T.Matrix4(),N=new T.Matrix3(),sz=vec(),v=vec(),tmp=vec()
  function col(x){
    if(!colors.has(x))colors.set(x,new T.Color(x))
    return colors.get(x)
  }
  function batch(parent,label,opts={}){
    const vehicle=/机体|转运舱|升力环|起降架|桨叶|车体|车外壳|座舱|接驳底盘|转运箱|船体|飞鱼翼|收发车|分拣箱|环海巡逻车|空中转运/.test(label)
    let p=[],n=[],rgb=[],cells=[],fx=[],curves=[]
    const push=(q,w,h,color,effect,ao=1)=>{
      p.push(q.x,q.y,q.z);n.push(w.x,w.y,w.z)
      rgb.push(color.r*ao,color.g*ao,color.b*(.1+.9*ao));fx.push(vehicle?(effect===0?-1:effect>=1.9?3:effect):effect)
    }
    function geo(mesh,center,dims,c,e=0,orientation=0,ao=1){
      const g=mesh.attributes,b=p.length/3
    if(mesh.index&&mesh.type!=='BoxGeometry')curves.push([mesh,cells.length,b,Math.max(Math.abs(dims[0]),Math.abs(dims[2]))])
      if(orientation?.isQuaternion)Q.copy(orientation)
      else if(Array.isArray(orientation))Q.setFromEuler(rot.set(orientation[0],orientation[1],orientation[2],orientation[3]||'YXZ'))
      else Q.setFromAxisAngle(up,orientation)
      M.compose(point(center),Q,sz.fromArray(dims));N.getNormalMatrix(M)
      const color=col(c)
      for(let j=0;j<g.position.count;j++){
        v.fromBufferAttribute(g.position,j).applyMatrix4(M)
        tmp.fromBufferAttribute(g.normal,j).applyNormalMatrix(N)
        const grad=ao>=1?1:ao+(1-ao)*Math.min(1,Math.max(0,g.position.getY(j)+.5))
        push(v,tmp,0,color,e,grad)
      }
      if(mesh.index)for(const k of mesh.index.array)cells.push(k+b)
      else for(let j=0;j<g.position.count;j++)cells.push(b+j)
    }
    function poly(a,b,c,d,tint,e=0,flip=false){
      const x=point(a),y=point(b),z=point(c)
      const normal=y.clone().sub(x).cross(z.clone().sub(x)).normalize()
      if(flip)normal.negate()
      const color=col(tint),i=p.length/3
      push(x,normal,0,color,e);push(y,normal,0,color,e);push(z,normal,0,color,e)
      if(d)push(point(d),normal,0,color,e)
      if(flip){cells.push(i,i+2,i+1);if(d)cells.push(i,i+3,i+2)}
      else {cells.push(i,i+1,i+2);if(d)cells.push(i,i+2,i+3)}
    }
    const box=(x,y,z,w,h,d,c,e=0,a=0,ao=1)=>geo(boxGeo,[x,y,z],[w,h,d],c,e,a,ao)
    const ellipse=(x,y,z,w,h,d,c,e=0,a=0,rings=12)=>geo(cache('orb'+rings,()=>new T.SphereGeometry(1,rings,Math.max(4,rings>>1))),[x,y,z],[w,h,d],c,e,a)
    const barrel=(sides,taper)=>cache('tube'+sides+'|'+taper,()=>new T.CylinderGeometry(taper,1,1,sides))
    const cylinder=(x,y,z,r,rt,h,c,e=0,sides=12,a=0)=>geo(barrel(sides,rt/r),[x,y+h/2,z],[r,h,r],c,e,a,.76)
    function beam(a,b,w,h,c,e=0){
      const first=point(a),second=point(b),axis=second.clone().sub(first),d=axis.length()
      if(d<.001)return
      const q=new T.Quaternion().setFromUnitVectors(vec(1,0,0),axis.normalize())
      geo(boxGeo,first.clone().lerp(second,.5),[d,w,h],c,e,q)
    }
    function rod(a,b,r,c,e=0,end=r,sides=8){
      const first=point(a),second=point(b),axis=second.clone().sub(first),d=axis.length()
      if(d<.001)return
      const q=new T.Quaternion().setFromUnitVectors(up,axis.normalize())
      geo(barrel(sides,end/r),first.clone().lerp(second,.5),[r,d,r],c,e,q)
    }
    function arc(x,y,z,r,tube,c,e=0,a=0,len=TAU,segments=64,radials=7){
      const geo0=cache(['arc',r,tube,len,segments,radials].join(':'),()=>new T.TorusGeometry(r,tube,radials,segments,len))
      geo(geo0,[x,y,z],[1,1,1],c,e,a)
    }
    // Horizontal eight-sided cross-sections, walking clockwise when seen from below.
    const rim=(x,y,z,w,d,h)=>{const u=w*.5,v=d*.5,k=Math.min(h,u-.0001,v-.0001)
      return [[-u+k,-v],[u-k,-v],[u,-v+k],[u,v-k],[u-k,v],[-u+k,v],[-u,v-k],[-u,-v+k]].map(([l,t])=>[x+l,y,z+t])}
    function loft(A,B,c,e=0,cap=c){
      const a=rim(...A),b=rim(...B)
      for(let i=0;i<8;i++){
        const j=(i+1)%8
        poly(a[i],b[i],b[j],a[j],c,e)
        poly([A[0],A[1],A[2]],a[i],a[j],null,c,e)
        poly([B[0],B[1],B[2]],b[j],b[i],null,cap,e)
      }
    }
    function slab(x,y,z,w,h,d,cut,c,e=0,roof=c){
      loft([x,y,z,w,d,cut],[x,y+h,z,w,d,cut],c,e,roof)
    }
    function finish(){
      if(!cells.length)return
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(p,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
      g.setAttribute('inlay',new T.Float32BufferAttribute(fx,1))
      g.setIndex(cells);g.computeBoundingSphere();g.computeBoundingBox()
    if(curves.length)g.userData.curves=curves
      const m=new T.Mesh(g,hull)
      m.name=label||'滨海构件'
      m.userData.family=opts.family||'quay'
      if(vehicle)m.userData.travels=true
      m.castShadow=!!opts.cast;m.receiveShadow=!!opts.receive||vehicle
      parent.add(m)
      if(opts.range)subsets.push({m,range:opts.range,world:parent.localToWorld(g.boundingSphere.center.clone()),size:g.boundingSphere.radius})
      p=n=rgb=cells=fx=null
      return m
    }
    return {box,poly,geo,ellipse,cylinder,beam,rod,arc,loft,slab,finish}
  }
  function sign(g,txt,sup,pos,w,h,yaw,opts={}){
    const key=[txt,sup,w,h,opts.fg,opts.bg,opts.tag].join(' ')
    if(!materials.has(key)){
      const cn=document.createElement('canvas')
      const k=cn.height=192,W=cn.width=Math.round(Math.min(1536,k*w/h))
      const ctx=cn.getContext('2d')
      const ink=opts.bg||'#092946',light=opts.fg||'#7cfdff'
      ctx.fillStyle=ink;ctx.fillRect(0,0,W,k)
      ctx.fillStyle=light;ctx.fillRect(0,k-7,W,7)
      ctx.textBaseline='middle';ctx.textAlign='center'
      const f=(x,n,y,color,max)=>{ctx.font='bold '+n+'px "Microsoft YaHei","PingFang SC",sans-serif';ctx.fillStyle=color;ctx.fillText(x,W/2,y,max)}
      f(txt,sup?94:118,sup?68:88,'#fffef2',W*.9)
      if(sup)f(sup,39,150,light,W*.89)
      const map=new T.CanvasTexture(cn);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace
      materials.set(key,new T.MeshBasicMaterial({map}))
    }
    const m=new T.Mesh(cache('screen',()=>new T.PlaneGeometry()),materials.get(key))
    m.position.copy(point(pos));m.scale.set(w,h,1);m.rotation.y=yaw
    m.name='指引 · '+txt;g.add(m)
    return m
  }
  function update(t,cam){
    tick.value=t
    const sky=scene.userData.skyCycle
    if(sky){dark.value=sky.night;daylight.value.copy(sky.light)}
    const q=cam.position
    for(let {m,world,range,size} of subsets)m.visible=world.distanceToSquared(q)<(range+size)**2
  }
  return {palette,vec,group,frame,polar,batch,sign,update,cache}
}
