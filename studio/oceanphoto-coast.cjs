// From studio run node oceanphoto-coast.cjs ../海上都市.html [inspect].
// Intersect the static world with mean sea level once before shipping. The
// resulting tide mask drives shading and wash on each quay and each support.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const source=path.resolve(process.argv[2]||path.join(__dirname,'..','海上都市.html'))
const dir=path.join(__dirname,'review','oceanphoto')
fs.mkdirSync(dir,{recursive:true})
async function survey(page){
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.context().setOffline(true)
 await page.setViewportSize({width:640,height:360})
 await page.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await page.goto(pathToFileURL(source).href,{timeout:110000})
 const [audit,lines]=await page.evaluate(async()=>{
   await stockReady
   paused=true
   cycleTime=false
   t=0
   changeMode(4,true)
   draw(0,true)
   scene.updateMatrixWorld(true)
   let audit=[],lines=[]
   const M=new T.Matrix4(),instance=new T.Matrix4()
   const points=[]
   scene.traverse(m=>{
     if(!m.isMesh||m===ocean.mesh||m.material.transparent)return
     const p=m.geometry.attributes.position
     if(!p||!p.array)return
     const owner=[]
     let parent=m
     while(parent){if(parent.name)owner.push(parent.name);parent=parent.parent}
     const label=owner.join('/')||'['+m.material.type+']'
     const idx=m.geometry.index?.array||null
     let hits=0,counts=0,lo=Infinity,hi=-Infinity,x0=1e5,x1=-1e5,z0=1e5,z1=-1e5
     const layers=[]
     for(let step=0;step<(m.isInstancedMesh?m.count:1);step++){
       if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
       if(m.isInstancedMesh){m.getMatrixAt(step,instance);M.multiplyMatrices(m.matrixWorld,instance)}else M.copy(m.matrixWorld)
       const bound=m.geometry.boundingBox.clone().applyMatrix4(M)
       if(bound.min.y>.01||bound.max.y<0||bound.max.x<-3050||bound.min.x>1320||bound.max.z<-2190||bound.min.z>2190)continue
       counts++
       lo=Math.min(lo,bound.min.y);hi=Math.max(hi,bound.max.y)
       const v=p.array,e=M.elements
       function cut(i,j,da,db){
        const s=da/(da-db)
        let x=v[i]+s*(v[j]-v[i]),y=v[i+1]+s*(v[j+1]-v[i+1]),z=v[i+2]+s*(v[j+2]-v[i+2])
        const X=x*e[0]+y*e[4]+z*e[8]+e[12]+870,Z=x*e[2]+y*e[6]+z*e[10]+e[14]
        x0=Math.min(x0,X);z0=Math.min(z0,Z);x1=Math.max(x1,X);z1=Math.max(z1,Z)
        points.push(X,Z)
       }
       const count=idx?idx.length:p.count
       for(let k=0;k<count;k+=3){
        const i=idx?idx[k]*3:k*3,j=idx?idx[k+1]*3:i+3,l=idx?idx[k+2]*3:i+6
        const a=v[i]*e[1]+v[i+1]*e[5]+v[i+2]*e[9]+e[13]-.002
        const b=v[j]*e[1]+v[j+1]*e[5]+v[j+2]*e[9]+e[13]-.002
        const c=v[l]*e[1]+v[l+1]*e[5]+v[l+2]*e[9]+e[13]-.002
        if((a<0)===(b<0)&&(a<0)===(c<0))continue
        points.length=0
        if((a<0)!==(b<0))cut(i,j,a,b)
        if((b<0)!==(c<0))cut(j,l,b,c)
        if((c<0)!==(a<0))cut(l,i,c,a)
        if(points.length===4){
          hits++
          layers.push(...points)
        }
       }
     }
     if(!hits)return
     const include=!/Shader|Basic|潜游|逐浪|座头鲸|海上巴士/.test(label)&&(!label.startsWith('[')||hits>=50)
     audit.push({label,hits,counts,lo:+lo.toFixed(2),hi:+hi.toFixed(2),x:[Math.floor(x0),Math.ceil(x1)],z:[Math.floor(z0),Math.ceil(z1)],include})
     if(include)for(const value of layers)lines.push(value)
   })
   return [audit,lines]
 })
 assert.deepEqual(errors,[])
 fs.writeFileSync(path.join(dir,'coast-audit.json'),JSON.stringify(audit))
 fs.writeFileSync(path.join(dir,'coast-lines.bin'),Buffer.from(Float32Array.from(lines).buffer))
 console.log(audit.length,lines.length/4)
 return lines
}
// Pack sparse 16 m squares. An index image lives in the bottom 272 rows
// of the first 272 columns. RGB planes independently carry one distance
// field each. A one texel apron gives bilinear continuity between pages.
async function bake(lines){
 const sharp=require('sharp')
 const side=2048,grid=272,tile=32,length=16,count=side/tile,header=Math.ceil(grid/tile)
 const tex=Buffer.alloc(side*side*3,255),slot=new Int32Array(grid*grid).fill(-1)
 const units=(tile-2)/length,off=grid*length/2,range=4.1,u=length/(tile-2)
 let free=0,n=0
 const channel=(x,y)=>((side-1-y)*side+x)*3
 const start=Date.now()
 for(let i=0;i<lines.length;i+=4){
  const x=lines[i]+off,z=lines[i+1]+off,X=lines[i+2]+off,Z=lines[i+3]+off
  const xmin=Math.min(x,X)-range,xmax=Math.max(x,X)+range,zmin=Math.min(z,Z)-range,zmax=Math.max(z,Z)+range
  if(xmax<=0||xmin>=2*off||zmax<=0||zmin>=2*off)continue
  const dx=X-x,dz=Z-z,scale=1/Math.max(dx*dx+dz*dz,.000001)
  const gx0=Math.max(0,Math.floor((xmin-u)/length)),gx1=Math.min(grid-1,Math.floor((xmax+u)/length))
  const gz0=Math.max(0,Math.floor((zmin-u)/length)),gz1=Math.min(grid-1,Math.floor((zmax+u)/length))
  for(let gz=gz0;gz<=gz1;gz++)for(let gx=gx0;gx<=gx1;gx++){
    const index=gz*grid+gx
    let id=slot[index]
    if(id<0){
      while(Math.floor(free/3)%count<header&&Math.floor(free/3/count)<header)free++
      slot[index]=id=free++
      n++;assert(id<count*count*3,'Unallocated page')
      let pixel=channel(gx,gz)
      tex[pixel]=Math.floor(id/3)%count
      tex[pixel+1]=Math.floor(id/3/count)
      tex[pixel+2]=id%3
    }
    const xBase=Math.floor(id/3)%count*tile,zBase=Math.floor(id/3/count)*tile
    const row0=Math.max(0,Math.floor((zmin-gz*length)*units)+1),row1=Math.min(tile-1,Math.floor((zmax-gz*length)*units)+1)
    const col0=Math.max(0,Math.floor((xmin-gx*length)*units)+1),col1=Math.min(tile-1,Math.floor((xmax-gx*length)*units)+1)
    for(let b=row0;b<=row1;b++){
      const rz=gz*length+u*(b-.5)-z
      let ip=channel(xBase+col0,zBase+b)+id%3
      for(let a=col0;a<=col1;a++,ip+=3){
        const rx=gx*length+u*(a-.5)-x
        const t=Math.max(0,Math.min(1,(rx*dx+rz*dz)*scale))
        const ax=rx-dx*t,az=rz-dz*t,d=Math.sqrt(ax*ax+az*az)
        if(d<range)tex[ip]=Math.min(tex[ip],Math.round(d*63/range)*4)
      }
    }
  }
 }
 const plates=path.join(__dirname,'plates')
 fs.mkdirSync(plates,{recursive:true})
 const image=await sharp(tex,{raw:{width:side,height:side,channels:3}}).webp({lossless:true,effort:5}).toBuffer()
 const recovered=await sharp(image).raw().toBuffer()
 assert.ok(tex.equals(recovered))
 fs.writeFileSync(path.join(plates,'waterline.webp'),image)
 console.log(n,'waterline pages of',count*count*3-header*header*3,'available, compressed',image.length,'bytes in',Date.now()-start,'ms')
}
if(require.main===module)require('./browser.cjs')(async page=>{
 const lines=await survey(page)
 if(process.argv[3]!=='inspect')await bake(lines)
}).catch(e=>{console.error(e);process.exitCode=1})
