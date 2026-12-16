// Optical material plates. Maps contain untransformed RGB. The shader owning
// each textile, relief or surface decides how to interpret those samples.
function materialLibrary(T,renderer){
 const plates={/*PHOTO_PLATES*/}
 const bank=Object.create(null)
 const loader=new T.TextureLoader()
 const anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
 const pending=[]
 for(const [name,data] of Object.entries(plates)){
   const raw='data:image/webp;base64,'+data
   if(name==='surfaces'||name==='relief'||name==='tidal'){
     // Arrange the four-column print into array layers so texture edges wrap even
     // under oblique, minified pixel footprints. UNPACK_FLIP_Y is unsupported
     // on 3D uploads; invert each tile at readback.
     const map=bank[name]=new T.DataArrayTexture()
     map.format=T.RGBAFormat
     map.wrapS=map.wrapT=T.RepeatWrapping
     map.minFilter=T.LinearMipmapLinearFilter
     map.magFilter=T.LinearFilter;map.generateMipmaps=true
     map.anisotropy=Math.min(2,anisotropy)
     map.name='表面扫描 · '+name
     const img=new Image()
     pending.push(new Promise((resolve,reject)=>{
       img.onload=()=>{
          const count=Math.round(4*img.height/img.width)*4
         const n=img.width/4,canvas=document.createElement('canvas')
         canvas.width=n;canvas.height=n
         const ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false})
         ctx.translate(0,n);ctx.scale(1,-1)
         const buf=new Uint8Array(count*n*n*4)
         for(let i=0;i<count;i++){
           ctx.drawImage(img,(i%4)*n,(i>>2)*n,n,n,0,0,n,n)
           buf.set(ctx.getImageData(0,0,n,n).data,i*n*n*4)
         }
         map.image={data:buf,width:n,height:n,depth:count}
         map.needsUpdate=true;resolve(map)
       }
       img.onerror=()=>reject(new Error('Surface archive '+name))
       img.src=raw
     }))
     continue
   }
   pending.push(new Promise((resolve,reject)=>{
     const map=bank[name]=loader.load(raw,resolve,undefined,()=>reject(new Error('Invalid plate '+name)))
     map.name='摄影材质 · '+name
     map.wrapS=map.wrapT=T.RepeatWrapping
     map.minFilter=T.LinearMipmapLinearFilter
     map.magFilter=T.LinearFilter
     map.anisotropy=name==='waterline'?1:anisotropy
     map.colorSpace=T.NoColorSpace
   }))
 }
 globalThis.stock=bank
 globalThis.stockReady=Promise.all(pending)
 return bank
}
