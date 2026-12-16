// N33E129 elevation samples. Each member of the archipelago is an independent
// surface with its own shoreline and normals. Scale and placement are fictional.
function makeHeadlands(T,scene,air,heights){
 const mat=new T.ShaderMaterial({
  uniforms:{...air.uniforms,roughCountry:{value:globalThis.stock.surfaces}},defines:{LANDSCAPE:1},
  side:T.DoubleSide,vertexShader:`
   varying vec3 ray,islandP,islandN;
   void main(){
    islandP=position;
    islandN=normal;
    ray=position-cameraPosition;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
    gl_Position.z=min(gl_Position.z,gl_Position.w*.9999987);
   }`,
  fragmentShader:air.fragmentShader
 })
 // Bearing from the eastern station, offshore range, in-plane rotation,
 // horizontal metres per grid cell and vertical relief ratio.
 const itinerary=[
  [148,8870,1.09,15.6,1.06],[210,9430,.04,17.1,1.02],
  [69,9040,.07,17.9,1.08],[309,7770,.34,18.2,.937],
  [138,5510,-.79,14.4,.815],[22,7950,1.36,24.5,.92],
  [158,6330,1.51,15.7,.76],[334,7010,1.6,21.7,.89],
  [234,8040,1.82,16.9,.99],[73,5040,1.08,15.6,.72],
  [17,5160,-.65,14.9,.57],[299,5270,.345,17.1,.99],[195,6840,.93,17.5,.67]
 ]
 const banks=new T.Group()
 banks.name='远海 · 群岛'
 scene.add(banks)
 heights.forEach(([sx,sz,peak,step,bytes],id)=>{
   const src=atob(bytes)
   const [angle,range,offset,spacing,scale]=itinerary[id]
   const theta=angle*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta)
   const x0=-870+range*c,z0=-range*s,phi=theta+offset
   const a=Math.cos(phi),b=Math.sin(phi)
   const positions=[],ix=[],g=new T.BufferGeometry()
   for(let j=0,k=0;j<sz;j++)for(let i=0;i<sx;i++,k++){
     const x=(i-(sx-1)/2)*step*spacing*.84,z=(j-(sz-1)/2)*step*spacing
     const h=src.charCodeAt(k)
     const y=h>0?h*scale*peak/255:-9
     positions.push(x0+x*a+z*b,y,z0-x*b+z*a)
     if(i&&j){
       let l=k-1-sx,u=l+1,v=k-1
       if(!h&&!src.charCodeAt(l)&&!src.charCodeAt(u)&&!src.charCodeAt(v))continue
       if(Math.abs(h-src.charCodeAt(l))<Math.abs(src.charCodeAt(u)-src.charCodeAt(v)))ix.push(l,k,u,k,l,v)
       else ix.push(l,v,u,v,k,u)
     }
   }
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(ix)
   g.computeVertexNormals();g.computeBoundingSphere()
   // The city lens stops at 10.5 km. Allow the outermost low islands to
   // approach that plane without dropping a whole strip from view.
   g.boundingSphere.radius+=Math.max(0,range-7120)
   const island=new T.Mesh(g,mat)
   island.name='地平线 · '+(id+1);island.renderOrder=951
   banks.add(island)
 })
 return banks
}
