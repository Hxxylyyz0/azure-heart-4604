// From the project directory run node studio/street-test.cjs 海上都市.html
// Exercise the three walking views and return to the aerial view at every stop.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const out=path.join(__dirname,'review',process.argv[3]||'street')
fs.mkdirSync(out,{recursive:true})
require('./browser.cjs')(async p=>{
 const errors=[],faults=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.context().setOffline(true)
 await p.setViewportSize({width:1184,height:666})
 await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 const locations=await p.evaluate(async()=>{
   await stockReady;await Promise.all(scene.userData.envSkies.map(q=>q.image?.decode?.()))
   quality=1;resize();body.classList.add('clean')
   paused=true;cycleTime=false
   return network.landmarks.map(k=>[k.kind,network.landmarks.filter(q=>q.kind===k.kind).indexOf(k),k.name,k.scenes.length,k.stop.index])
 })
 assert.equal(locations.length,17)
 assert.equal(new Set(locations.map(row=>row[4])).size,17)
 let pictures=0,rays=0,returns=0,expected=0
 for(const [kind,i,name,n,order] of locations){
   assert.equal(n,({stadium:4,park:6,hospital:5,school:4,pool:4})[kind])
   if(process.argv[4]&&!process.argv.slice(4).includes(kind))continue
   expected+=n
   const seq=await p.evaluate(([kind,i,n])=>{
     voyage.go(kind,i)
     const start={p:flyPos.clone(),f:fieldLens}
     const list=[]
     for(let j=0;j<=n;j++){
       const s=voyage.trip
       list.push(s.label)
       const b=$('views').querySelector('button')
       if(!b||!b.textContent.includes(j===0?'到街面':j===n?'回全景':'›'))throw Error('Street controls '+s.label+' '+j+': '+b?.textContent)
       if(s.localView!==j||s.kind!==kind||s.index!==i)throw Error('Route '+s.label)
       b.click()
     }
     if(flyPos.distanceTo(start.p)>.0001||Math.abs(fieldLens-start.f)>.0001||voyage.trip?.localView!==0)throw Error('Could not return to aerial view')
     return list
   },[kind,i,n])
   assert.deepEqual(seq,new Array(n+1).fill(name));returns++
   for(let step=1;step<=n;step++){
     await p.keyboard.press('ArrowRight')
     const info=await p.evaluate(([id,k])=>{
       const r=voyage.trip
       const site=network.landmarks.find(q=>q.stop.index===id).scenes[k-1]
       if(r?.localView!==k||r.label!==site.name||flyPos.distanceTo(site.eye)>.0001)throw Error('Keyboard step '+id+' '+k)
       t=36.43+id*.17;hour=k===1?13.31:k===2?11.81:k===3&&id%3===0?19.04:k===6?17.34:k===4?12.53:15.12
       weather.set(k===3&&id%3===0?2:0,true)
       optics.photo.capture(()=>draw(0,true),3,false)
       const casters=[]
       scene.traverseVisible(q=>{
         if(!q.isMesh||q.isInstancedMesh||q.material.transparent||q.material.depthWrite===false||!q.geometry?.boundingSphere||q.userData.tier===undefined)return
         const b=q.geometry.boundingSphere
         if(cam.position.distanceTo(b.center)<b.radius+4)casters.push(q)
       })
       const cast=new T.Raycaster()
       cast.far=2.2
       const lengths=[]
       for(let x of [-.73,0,.73])for(let y of [-.51,0,.51]){
         cast.setFromCamera({x,y},cam)
         const hit=cast.intersectObjects(casters,false)[0]
         lengths.push(hit?Math.round(hit.distance*100):220)
       }
       return {gl:renderer.getContext().getError(),lens:cam.fov,img:canvas.toDataURL('image/jpeg',.96).split(',')[1],lengths}
     },[order,step])
     assert.equal(info.gl,0);assert.ok(Number.isFinite(info.lens))
     fs.writeFileSync(path.join(out,kind+i+'-'+step+'.jpg'),Buffer.from(info.img,'base64'))
     rays+=info.lengths.length
     const near=Math.min(...info.lengths),center=info.lengths[4]
     if(near<28||center<120)faults.push([name,step,near,center])
     console.log(++pictures,name,step,'shortest rays in centimetres, centre',center,'frame',near)
   }
   await p.keyboard.press('ArrowLeft')
   assert.equal(await p.evaluate(()=>voyage.trip?.localView),n-1)
 }
 console.log({pictures,rays,returns,faults})
 assert.deepEqual(errors,[])
 assert.deepEqual(faults,[])
 assert.equal(pictures,expected)
 if(!process.argv[4]){assert.equal(pictures,84);assert.equal(rays,756)}
 console.log('Passed',pictures,'street-level views and',returns,'returns to the starting city panorama.')
})
