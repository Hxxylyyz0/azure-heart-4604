// Reflect a real passenger room between its two long windows. The target sees
// only the fitted interior, including lamps, straps, numbered seats and tables.
// An empty pixel is open to the outside; the distant light probe still shows
// there. No view of the train from the outside incurs a second carriage pass.
function silverWindow(T,renderer,train){
 const glass=train.glass,uniforms=glass.uniforms,cam=new T.PerspectiveCamera()
 const size=new T.Vector2(),color=new T.Color(),axis=new T.Vector3()
 const inv=new T.Matrix4(),flat=new T.Matrix4(),view=new T.Matrix4()
 const flip=new T.Matrix4().makeScale(-1,1,1)
 const signedLength=new T.Vector4(),available=new T.Vector3()
 const lens=1.546
 const cards=[-1,1].map(side=>{
   const target=new T.WebGLRenderTarget(1,1,{
     type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
     magFilter:T.LinearFilter,minFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false
   })
   const key='pane'+(side<0?'L':'R'),matrix=new T.Matrix4()
   target.texture.name='4604 · '+key
   target.scissorTest=true
   uniforms[key]={value:target.texture}
   uniforms[key+'Project']={value:matrix}
   return {side,target,matrix}
 })
 uniforms.paneReach={value:available}
 uniforms.paneCar={value:signedLength}
 const pad=()=>Array.from({length:14},()=>new T.Vector4())
 const first=pad(),second=pad()
 // Clip the window itself, not its enclosing box, in homogeneous coordinates.
 // From the aisle both ends of the side glass can lie behind the observer.
 function region(card,car,w,h){
   let a=first,b=second,n=4
   const wall=lens*card.side
   const projection=view.multiplyMatrices(card.matrix,car.matrixWorld)
   a[0].set(wall,2.062,-7.427,1).applyMatrix4(projection)
   a[1].set(wall,2.062,7.427,1).applyMatrix4(projection)
   a[2].set(wall,3.318,7.427,1).applyMatrix4(projection)
   a[3].set(wall,3.318,-7.427,1).applyMatrix4(projection)
   for(let j=0;j<6;j++){
      const dir=j&1?1:-1,k=j>>1
      let count=0,prev=a[n-1],c=prev.w+dir*prev.getComponent(k)
      for(let i=0;i<n;i++){
         const p=a[i],d=p.w+dir*p.getComponent(k)
         if((c<0)!==(d<0))b[count++].lerpVectors(prev,p,c/(c-d))
         if(d>=0)b[count++].copy(p)
         prev=p;c=d
      }
      if(count<3)return false
      n=count
      const q=a;a=b;b=q
   }
   let l=1,r=-1,u=-1,d=1
   for(let i=0;i<n;i++){
      const x=a[i].x/a[i].w,y=a[i].y/a[i].w
      l=Math.min(l,x);r=Math.max(r,x);u=Math.max(u,y);d=Math.min(d,y)
   }
   if((u-d)*(r-l)<.00001)return false
   const x=Math.max(0,Math.floor((1+l)*.5*w)-11)
   const y=Math.max(0,Math.floor((1+d)*.5*h)-11)
   const width=Math.min(w,Math.ceil((r+1)*.5*w)+11)-x
   const height=Math.min(h,Math.ceil((u+1)*.5*h)+11)-y
   card.target.setSize(w,h)
   card.target.scissor.set(x,y,width,height)
   return width*height
 }
 const pass={enabled:true,cards,active:-1,surfaces:0,calls:0,pixels:0,triangles:0,update}
 function update(eye,budget=1){
   const v=available
   v.set(0,0,0)
   pass.active=-1;pass.surfaces=pass.calls=pass.pixels=pass.triangles=0
   if(!pass.enabled||!uniforms.indoor.value)return
   let best=75
   for(let i=0;i<train.cars.length;i++){
     const d=train.cars[i].position.distanceToSquared(eye.position)
     if(d<best&&train.coach.rooms[i].visible){pass.active=i;best=d}
   }
   const index=pass.active
   if(index<0)return
   const car=train.cars[index],room=train.coach.rooms[index]
   inv.copy(car.matrixWorld).invert()
   axis.copy(eye.position).applyMatrix4(inv)
   if(Math.abs(axis.x)>1.443||axis.y<1.3||axis.y>3.6||Math.abs(axis.z)>7.735)return
   v.z=1-T.MathUtils.smoothstep(Math.abs(axis.z),7.02,7.727)
   if(v.z<.001)return
   const e=inv.elements
   signedLength.set(e[2],e[6],e[10],e[14])
   renderer.getDrawingBufferSize(size)
   // Live frames exclude the saloon from the distant sea reflection by putting
   // its meshes on the eye-only layer. This near mirror needs that layer too.
   cam.layers.mask=eye.layers.mask
   const proportion=Math.min(1,budget>.954?.596:.422,1248/Math.max(size.x,size.y))
   const w=Math.max(64,Math.ceil(size.x*proportion)),h=Math.max(64,Math.ceil(size.y*proportion))
   const original=renderer.getRenderTarget(),old=renderer.getClearAlpha(),clear=renderer.autoClear
   const shadow=renderer.shadowMap.autoUpdate
   renderer.getClearColor(color)
   try{
     renderer.autoClear=true;renderer.shadowMap.autoUpdate=false
     renderer.setClearColor(0,0)
     for(let i=0;i<2;i++){
       const card=cards[i],target=card.target
       // Reflect the eye and camera axes about the train-local plane. Flip
       // the image basis too, so culling and glyph orientation are correct.
       flat.makeScale(-1,1,1).setPosition(card.side*2*lens,0,0)
       view.multiplyMatrices(car.matrixWorld,flat).multiply(inv).multiply(eye.matrixWorld).multiply(flip)
       view.decompose(cam.position,cam.quaternion,cam.scale)
       cam.projectionMatrix.copy(eye.projectionMatrix)
       const p=cam.projectionMatrix.elements
       p[0]*=.958;p[5]*=.958
       cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
       cam.updateMatrixWorld()
       card.matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
       const area=region(card,car,w,h)
       if(!area)continue
       renderer.setRenderTarget(target)
       renderer.render(room,cam)
       v.setComponent(i,1)
       pass.surfaces++;pass.calls+=renderer.info.render.calls
       pass.pixels+=area;pass.triangles+=renderer.info.render.triangles
     }
   }finally{
     renderer.autoClear=clear;renderer.shadowMap.autoUpdate=shadow
     renderer.setClearColor(color,old);renderer.setRenderTarget(original)
   }
 }
 return pass
}
