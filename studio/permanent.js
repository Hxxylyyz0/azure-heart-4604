// Short-range permanent way. Every coupling, sleeper and aggregate cluster
// uses the fixed 7,920-step chainage. Cells recycle by index, never by time.
function railFinishings(T,scene,traceMaterial){
 const metal=new T.MeshPhongMaterial({vertexColors:true,shininess:21,specular:0x59483a})
 const slate=new T.MeshLambertMaterial({vertexColors:true,flatShading:true})
 metal.userData.coast='railmetal'
 const railway=new T.Group()
 railway.name='轨道 · 护轨五金与道砟'
 scene.add(railway)
 const cube=new T.BoxGeometry(),bolt=new T.CylinderGeometry(.5,.5,1,6)
 const cap=new T.CylinderGeometry(.5,.5,1,12),rock=new T.IcosahedronGeometry(.5,0)
 const V=(x,y,z)=>new T.Vector3(x,y,z),seed=rng(460402)
 const rot=new T.Quaternion(),ea=new T.Euler(),v=V(0,0,0),n=V(0,0,0)
 const matrix=new T.Matrix4(),inverse=new T.Matrix3()
 function bake(make){
   const pos=[],normal=[],tint=[],indices=[]
   function put(g,x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
     const read=g.attributes,base=pos.length/3,color=new T.Color(c)
     rot.setFromEuler(ea.set(rx,ry,rz))
     matrix.compose(V(x,y,z),rot,V(w,h,d));inverse.getNormalMatrix(matrix)
     for(let i=0;i<read.position.count;i++){
       v.fromBufferAttribute(read.position,i).applyMatrix4(matrix)
       n.fromBufferAttribute(read.normal,i).applyNormalMatrix(inverse)
       let ao=.6+.31*Math.max(0,n.y)+.13*Math.abs(n.x+n.z)
       pos.push(v.x,v.y,v.z);normal.push(n.x,n.y,n.z)
       tint.push(color.r*ao,color.g*ao,color.b*(.13+.87*ao))
     }
     if(g.index)for(const j of g.index.array)indices.push(j+base)
     else for(let i=0;i<read.position.count;i++)indices.push(base+i)
   }
   make(put)
   const q=new T.BufferGeometry()
   for(const [a,b] of [['position',pos],['normal',normal],['color',tint]])q.setAttribute(a,new T.Float32BufferAttribute(b,3))
   q.setIndex(indices);q.computeBoundingSphere()
   return q
 }
 const rows=[]
 function register(name,geo,mat,count,interval,span,offset=0){
   if(!geo.boundingSphere)geo.computeBoundingSphere()
  const m=new T.InstancedMesh(geo,mat,count)
   m.name=name;m.frustumCulled=false;m.receiveShadow=true;m.layers.set(1)
   if(mat===traceMaterial){
    for(let i=0;i<count;i++)m.setColorAt(i,new T.Color(0x646371))
  }
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   rows.push({m,count,interval,span,offset,origin:Infinity})
   railway.add(m)
 }
 const delta=5466.371217246/7920
 // The hard edge of a hex nut catches the sky even at grazing angles.
 const hex=new T.LatheGeometry([[.493,-.5],[.5,-.46],[.5,.36],[.413,.499],[.003,.5]].map(([r,h])=>new T.Vector2(r,h)),6).toNonIndexed()
 hex.computeVertexNormals()
 const stud=new T.LatheGeometry([[.48,-.5],[.5,.25],[.392,.483],[0,.5]].map(([r,h])=>new T.Vector2(r,h)),10)
 const lugs=bake(put=>{
   for(let side of [-1,1]){
     const x=.755*side
     for(let sign of [-1,1]){
       const post=x+sign*.132
       put(cube,post,3.042,0,.083,.044,.132,0x594742)
       put(cap,post,3.068,0,.071,.009,.071,0x1e292d)
       put(hex,post,3.082,0,.052,.023,.052,0x836d56,0,side*.59)
       put(stud,post,3.096,0,.026,.011,.026,0x5d514c)
       // Continuous bent spring and the insulating pad under its nose.
       put(cube,x+sign*.066,3.048,0,.049,.024,.124,0x2c2c31)
       const path=new T.CatmullRomCurve3([[.15,.057], [.127,.052],[.087,.074],[.066,.039],[.066,-.039],[.087,-.074],[.127,-.052],[.15,-.057]].map(([u,z])=>V(x+u*sign,3.059+(.074-Math.abs(z))*.21+(u>.077?.022:0),z)))
       put(new T.TubeGeometry(path,17,.0108,7,false),0,0,0,1,1,1,0x927053)
     }
   }
 })
 register('轨底 · 双弹条与螺栓',lugs,metal,80,delta,27.6)
 // A physically rippled layer for close shots. Its displacement is sampled in
 // polar metres by the same shader as the bed. At 8 m it has settled entirely
 // into the original bed. A 4-tie strip has common edges with its neighbours.
 if(traceMaterial&&globalThis.stock?.ballast){
   const strip=new T.PlaneGeometry(3.314,delta*4,122,104)
   strip.rotateX(-Math.PI/2);strip.translate(0,2.858,0)
   strip.computeBoundingSphere();strip.boundingSphere.radius+=.08
   register('道床 · 碎石',strip,traceMaterial,8,delta*4,8.5)
 }
 const joints=bake(put=>{
   for(let side of [-1,1]){
     let x=.755*side
     for(let sign of [-1,1]){
       put(cube,x+sign*.038,3.107,0,.022,.084,1.19,0x453b36)
       for(let j of [-.48,-.33,-.18,.18,.33,.48]){
         put(bolt,x+sign*.056,3.107,j,.047,.016,.047,0x715e51,0,0,Math.PI/2)
       }
     }
     for(let j of [-1,1]){
       put(cube,side*1.798,2.493,j*.249,.098,.284,.072,0x616667)
       put(bolt,side*1.861,2.49,j*.249,.062,.035,.062,0x6d6860,0,0,Math.PI/2)
     }
     put(cube,side*1.811,2.708,0,.113,.19,.064,0x424c53)
   }
   // Seaward scupper. The mouth projects beyond the girder. The joint
   // carrier is offset by half a sleeper, so restore that offset here.
   const z=delta*.5-1.146
   const elbow=new T.CatmullRomCurve3([V(1.79,2.748,z),V(1.874,2.748,z),V(1.936,2.732,z),V(1.964,2.689,z),V(1.968,2.586,z),V(1.968,2.123,z)])
   put(new T.TubeGeometry(elbow,15,.054,10),0,0,0,1,1,1,0x546263)
   put(cube,1.875,2.717,z,.034,.209,.184,0x3c4844)
   for(let d of [-1,1])for(let h of [2.646,2.794])
     put(bolt,1.899,h,z+.068*d,.023,.021,.023,0xb9af99,0,0,Math.PI/2)
   for(let h of [2.359,2.122]){
     put(new T.TorusGeometry(.054,.009,6,12),1.968,h,z,1,1,1,0x9ba4a4,Math.PI*.5)
   }
   put(cube,1.891,2.359,z,.13,.046,.055,0x52453b)
   put(cube,1.836,2.359,z,.03,.09,.104,0x4e4747)
   put(cap,1.968,2.143,z,.104,.007,.104,0x101011)
 })
 register('桥台 · 钢轨连接板',joints,metal,14,22*delta,93,delta*.5)
 const piers=bake(put=>{
   const ring=new T.TorusGeometry(1,.019,5,32)
   for(let y of [.50,1.71]){
      put(ring,0,y,0,1.261,.961,.978,0x596468,Math.PI*.5)
   }
   for(let side of [-1,1]){
     for(let j=-1;j<=1;j++){
       put(cube,side*1.657,2.07,j*.771,.068,.195,.158,0x859195)
       put(bolt,side*1.702,2.07,j*.771,.072,.047,.072,0x545457,0,0,Math.PI/2)
     }
     if(side===1){
       // Keep the scale vertical and clear of the footing and the steel bands.
       put(cube,1.371,.736,0,.032,1.844,.292,0x26363d)
       for(const y of [.21,.87,1.537]){
         put(cube,1.286,y,0,.16,.069,.187,0x727571)
         for(const d of [-1,1])put(bolt,1.397,y,d*.135,.023,.017,.023,0x9dacae,0,0,Math.PI*.5)
       }
     }
     // Colonies grow around the waterline, rarely above the high tide mark.
     for(let j=0;j<89;j++){
       let a=Math.floor(seed()*12)*Math.PI/6+seed()*.24
       let y=.026+seed()**1.58*.469,d=.067+seed()*.126
       if(y>.32)d*=.46
       put(rock,side*1.265*Math.cos(a),y,.937*Math.sin(a),d,d*.58,d*.73,
         [0x342f24,0x5d553b,0x253731,0x706955,0x373935][j%5],seed(),a,seed())
     }
   }
 })
 register('潮标 · 抱箍与礁壳',piers,slate,6,22*delta,49)
 // One vertical gauge per pier, with centimetre ticks at physical elevations.
 if(typeof document!=='undefined'){
   const sheet=document.createElement('canvas');sheet.width=256;sheet.height=1792
   const g=sheet.getContext('2d'),rand=rng(460405)
   const enamel='#eee5cf',blue='#102a33',red='#a72724'
   const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
   fill(0,0,256,1792,enamel)
   for(let i=-2;i<=16;i++){
     const y=1632-i*100,c=i<0?blue:i%2?red:blue
     for(let j=0;j<10;j++){
       fill(0,y-10*j-5,j===0?144:j===5?102:57,5,c)
       if(j%2===0)fill(58,y-10*j-10,45,10,c)
     }
     fill(49,y-100,15,100,c)
     if(i>=0&&i<16){
       g.fillStyle=c;g.textAlign='right';g.font='900 73px Arial'
       g.fillText((i*.1).toFixed(1),247,y-25)
     }
   }
   for(let i=0;i<4200;i++){
     let x=rand()*256,y=rand()*1792
     fill(x,y,1+rand()*4,rand()*9,'rgba(55,42,26,.114)')
   }
   for(let j=0;j<148;j++){
     let x=rand()*256,h=rand()
     fill(x,0,1+rand()*5,1792,'rgba(64,48,28,.039)')
     fill(x,951+382*h,3,964,'rgba(21,44,28,.069)')
   }
   for(let i=0;i<96;i++)fill(0,856+i*10,256,10,'rgba(23,39,28,'+Math.min(.76,i*i*.00009)+')')
   const plate=new T.CanvasTexture(sheet)
   plate.colorSpace=T.SRGBColorSpace;plate.anisotropy=4
   const tideGeometry=new T.PlaneGeometry(.256,1.792)
   tideGeometry.rotateY(Math.PI/2);tideGeometry.translate(1.389,.736,0)
   const m=new T.MeshLambertMaterial({map:plate})
   register('潮标 · 水尺',tideGeometry,m,6,22*delta,49)
 }
 // A veined rivulet exits each seaward downpipe in a shower. The thin
 // stream remains attached to the outlet, then breaks into falling drops.
 const weather=scene.userData?.weather
 let runoff
 if(weather?.rain&&weather?.time){
   const p=[],index=[],seed=rng(460401)
   for(let j=0;j<53;j++){
     const count=j?1:36
     const r=seed(),start=seed()
     let base=p.length/3
     for(let i=0;i<=count;i++){
       for(let d of [-1,1])p.push(d*(j?1+r:1),i/count,j?start+.004:0)
       if(i<count){let k=base+i*2;index.push(k,k+1,k+2,k+1,k+3,k+2)}
     }
   }
   const geom=new T.BufferGeometry()
   geom.setIndex(index);geom.setAttribute('position',new T.Float32BufferAttribute(p,3))
   geom.boundingSphere=new T.Sphere(V(1.97,.826,-1.146),1.64)
   runoff=new T.ShaderMaterial({
     transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
     uniforms:{rain:weather.rain,clock:weather.time,ink:{value:0}},
     vertexShader:`
      uniform float rain,clock;
      varying vec3 phase;
      void main(){
        float seed=position.z,wing=sign(position.x),drop=abs(position.x)-1.;
        float t=clock+instanceMatrix[3].x*.031+instanceMatrix[3].z*.056;
        float travel=seed>0.?fract(t*1.556+seed)*.646+position.y*.007:position.y*.647;
        float h=travel*(.95+4.906*travel);
        float pulse=t-travel;
        float broad=1.+.19*sin(pulse*28.)+.078*cos(pulse*80.);
        float r=(.017+.029*rain)*broad*inversesqrt(1.+travel*7.2);
        float width=seed>0.?.0026+.0057*drop:r;
        vec3 p=vec3(1.968,2.122-h,-1.146)+vec3(.116,0.,-.21)*travel*travel;
        if(seed>0.){
          float theta=drop*99.+floor(t*1.556+seed)*2.39;
          p.xz+=vec2(cos(theta),sin(theta))*(.019+(1.-drop)*travel*.231);
        }else p.xz+=vec2(cos(pulse*37.),sin(pulse*51.))*travel*.021;
        vec4 w=instanceMatrix*vec4(p,1.);
        vec3 v=cameraPosition-w.xyz;
        w.xz+=normalize(vec2(v.z,-v.x)+vec2(.0001))*wing*width;
        gl_Position=projectionMatrix*viewMatrix*w;
        phase=vec3(wing,pulse,seed>0.?1.:h*.232);
      }`,
     fragmentShader:`
       uniform float rain,ink,clock;
       varying vec3 phase;
       void main(){
         float time=phase.y;
         float shake=sin(time*59.6)+.6*cos(time*91.)+.59*sin(time*137.);
         float x=phase.x+.132*shake;
         float band=.5+.5*cos(x*7.6+1.82*shake+1.028*sin(x*4.3+time*12.2));
         float edge=1.-smoothstep(.68,1.,abs(phase.x));
         float glaze=pow(band,6.)*(.56+.44*cos(143.1*time-3.58*x));
         float a=phase.z>.93?.57:(.25+.27*glaze+.107*shake+.19*abs(x))*(1.-1.33*phase.z);
         a*=smoothstep(.01,.09,a);
         gl_FragColor=vec4(mix(vec3(.109,.166,.184),vec3(.945,.982,1.),.17+glaze*.69)*(1.-.78*ink),edge*a*rain);
         #include <colorspace_fragment>
       }`
   })
   register('海桥 · 泄水',geom,runoff,6,22*delta,34)
 }
 const pose=new T.Object3D(),viewFrustum=new T.Frustum(),view=new T.Matrix4(),limit=new T.Sphere()
 return camera=>{
   const p=camera.position,dist=Math.hypot(Math.hypot(p.x+870,p.z)-870,p.y-2.96)
   const s=Math.atan2(-p.z,p.x+870)*870
   railway.visible=dist<93&&p.y>-.58
   if(!railway.visible)return
   camera.updateMatrixWorld()
   viewFrustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   for(const r of rows){
     let {m,count,interval,span,offset}=r
     m.visible=dist<span
     if(m.material===runoff){
       m.visible=m.visible&&weather.rain.value>.015
       runoff.uniforms.ink.value=scene.userData.skyCycle?.night||0
     }
     if(!m.visible)continue
     const origin=Math.round((s-offset)/interval)-(count>>1)
     const range=span+2.
     let seen=0
     for(let i=0;i<count;i++){
       let a=((i+origin)*interval+offset)/870
       pose.position.set(870*Math.cos(a)-870,0,-870*Math.sin(a))
       pose.rotation.set(0,a,0);pose.updateMatrix()
       limit.copy(m.geometry.boundingSphere).applyMatrix4(pose.matrix)
       if(p.distanceToSquared(limit.center)>(range+limit.radius)**2||!viewFrustum.intersectsSphere(limit))continue
       m.setMatrixAt(seen++,pose.matrix)
     }
     m.count=seen;m.visible=seen>0
     if(seen)m.instanceMatrix.needsUpdate=true
   }
 }
}
