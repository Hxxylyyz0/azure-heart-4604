// Test navigation, real rotations, independent parts, and visual clearances.
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
if(!process.argv[2])require('./build.cjs')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href,{timeout:90000})
 await p.waitForFunction(()=>window.ready,null,{timeout:70000})
 const shot=async(n)=>{await p.waitForTimeout(420);await p.screenshot({path:'studio/review/crest-'+n+'.jpg',quality:94})}
 const click=q=>p.locator(q).click({timeout:9000}),key=k=>p.keyboard.press(k)
 const tap=q=>p.getByRole('button',{name:q,exact:true}).click()
 await p.evaluate(()=>{cycleTime=false;t=0;hour=12;if(!paused)$('play').click();draw(0)})
 await key('0')
 await shot('first');await click('#collection');await shot('folio')
 assert.equal(await p.locator('#watchbook img').count(),8)
 assert.ok(await p.evaluate(()=>Array.from(document.querySelectorAll('#watchbook img')).every(q=>q.naturalWidth===512)))
 for(let i=0;i<8;i++){
  await p.locator('#watchbook nav button').nth(i).click()
  assert.equal(await p.evaluate(()=>voyage.trip.index),i)
  await tap('近观')
  await p.evaluate(j=>{t=j*14.51;hour=j%3===2?21:12;draw(.01,true)},i)
  await shot('art-'+i)
  await tap('环绕')
  const a=await p.evaluate(()=>{let q=cam.position.clone();t+=11;draw(.04);return cam.position.distanceTo(q)})
  assert.ok(a>62)
  await tap('俯瞰');await tap('全景')
  if(i!==7)await click('#collection')
 }
 await tap('下一座 ›')
 assert.equal(await p.evaluate(()=>voyage.trip.index),0)
 // No art, including out-of-view art, may reach the air corridors or
 // telescope below the waterline. Sample a full cycle at many offsets.
 const radius=await p.evaluate(()=>{
   const records=[],eye=new T.Vector3(),v=new T.Vector3(),q=new T.Matrix4()
   for(const g of guardians.sites){
    let max=0,lo=1e6,hi=-1e6,frames=0,seen=new Set(),count=0
    const vert=[]
    g.rotor.traverse(o=>{
      if(!o.isMesh||!o.geometry?.attributes?.position)return
      const p=o.geometry.attributes.position
      let size=o.geometry.index?.count||p.count
      count+=size/3;vert.push([o,p])
    })
    cam.position.copy(g.center)
    for(let n=0;n<77;n++){
      guardians.update(n*1.421625,cam)
      g.root.updateMatrixWorld()
      const inv=g.root.matrixWorld.clone().invert()
      seen.add(g.rotor.rotation.y)
      for(const [m,p] of vert){
        q.multiplyMatrices(inv,m.matrixWorld)
        for(let k=0;k<p.count;k++){
          v.fromBufferAttribute(p,k).applyMatrix4(q)
          const d=v.x*v.x+v.z*v.z
          if(!Number.isFinite(v.y+d))throw Error('invalid coordinates')
          if(d>max)max=d
          if(v.y<lo)lo=v.y
          if(v.y>hi)hi=v.y
        }
      }
      frames++
    }
    records.push({index:g.i,frames,unique:seen.size,parts:g.motors.length,count,r:Math.sqrt(max),lo,hi})
   }
   draw(0);return records
 })
 for(let q of radius){
   console.log(q.index+1,'dynamic parts',q.parts,'triangles',q.count,'max radius',q.r.toFixed(2),'min-max y',q.lo.toFixed(2),q.hi.toFixed(2))
   assert.ok(q.frames===q.unique&&q.parts>=4&&q.r<112&&q.lo>5&&q.hi<175)
 }
 const a=await p.evaluate(()=>{const q=guardians.sites[0];draw(.023);return [q.rotor.rotation.y,q.stage.rotation.z]})
 await p.waitForTimeout(220)
 assert.deepEqual(a,await p.evaluate(()=>{const q=guardians.sites[0];return [q.rotor.rotation.y,q.stage.rotation.z]}))
 await key('p');await p.waitForTimeout(620)
 assert.notDeepEqual(a,await p.evaluate(()=>{const q=guardians.sites[0];return [q.rotor.rotation.y,q.stage.rotation.z]}))
 await key('p')
 await p.setViewportSize({width:390,height:844})
 await p.evaluate(()=>{t=4;hour=12;voyage.go('open',0)})
 await shot('phone');await click('#collection');await shot('index390')
 await p.setViewportSize({width:320,height:568});await shot('index320')
 await p.setViewportSize({width:844,height:390});await shot('landscape')
 await key('Escape');await p.keyboard.down('w');await p.waitForFunction(()=>!voyage.inMotion,null,{timeout:3800});await p.keyboard.up('w')
 assert.equal(await p.evaluate(()=>voyage.trip.locked),false)
 assert.deepEqual(errors,[])
 console.log('8 sculptures × 77 phases, 4 view modes, pause, collection, phone and free flight passed')
})
