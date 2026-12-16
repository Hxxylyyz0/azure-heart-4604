// Desktop and narrow layouts share the same three rendering presets.
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.context().setOffline(true)
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.waitForFunction(()=>window.ready,{},{timeout:115000})
 const materialAudit=await p.evaluate(()=>{
  const stats={outcrops:0,verts:0,shadowed:0,unowned:0,facadeVertices:0,locations:0,tubes:0}
  const sites=new Set(),visited=new Set()
  scene.traverse(o=>{
   const g=o.geometry,m=o.material
   if(!g||visited.has(g))return
   visited.add(g)
   if(m?.userData.coast==='crag'){
    stats.outcrops++
    stats.verts+=g.attributes.position.count
    stats.shadowed+=g.userData.shadedShore||0
   }
   if(m?.userData.coast==='network'){
    const count=g.attributes.position?.count||0
    stats.facadeVertices+=count
    const lot=g.attributes.facadeLot
    if(lot?.count!==count)stats.unowned++
    else for(let owner of lot.array)if(owner)sites.add(owner)
   }
  })
  const img=network.parcels?.image
  if(img)for(let i=1;i<img.height;i++)for(let j=14;j<23;j+=3){
    if(img.data[4*(img.width*i+j)+3]>0){if(j===14)stats.locations++;stats.tubes++}
  }
  stats.registered=sites.size
  return stats
 })
 console.log('In-browser baked shadows and façade light bindings',materialAudit)
 assert.equal(materialAudit.outcrops,12)
 assert.equal(materialAudit.verts,353640)
 assert.equal(materialAudit.shadowed,materialAudit.verts)
 assert.equal(materialAudit.unowned,0)
 assert.equal(materialAudit.locations,616)
 assert.equal(materialAudit.tubes,1062)
 assert.ok(materialAudit.facadeVertices>2000000)
 assert.equal(materialAudit.registered,materialAudit.locations)
 const before=await p.evaluate(()=>quality)
 await p.keyboard.press('p')
 const hold=await p.evaluate(()=>[paused,quality,lastAuto])
 assert.ok(hold[0]&&hold[1]===1&&hold[2]>0)
 console.log('Initial moving budget',before,'held budget',hold[1],'pending resume',hold[2])
 for(const [width,height] of [[1440,900],[390,844],[844,390],[320,568]]){
   await p.setViewportSize({width,height})
   await p.locator('#light').click()
   const btn=p.locator('#qualityMenu button')
   assert.equal(await btn.count(),3)
   const sizes=[]
   const bounds=await p.locator('#hours').boundingBox()
   assert.ok(bounds.x>=0&&bounds.width+bounds.x<=width+1&&bounds.y>=0&&bounds.y+bounds.height<=height+1,JSON.stringify(bounds))
   for(const i of [1,2,0]){
     await btn.nth(i).click()
     await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
     const v=await p.evaluate(()=>[qualityMode,canvas.width,canvas.height,
       Array.from(document.querySelectorAll('#qualityMenu button')).map(b=>b.getAttribute('aria-pressed')),paused])
     assert.equal(v[0],i);assert.equal(v[4],true)
     assert.deepEqual(v[3],[0,1,2].map(j=>''+(i===j)))
     sizes.push(v[1])
     if(i===2)await p.screenshot({path:__dirname+'/review/quality-'+width+'.jpg',quality:93})
   }
   assert.ok(sizes[1]>sizes[0]&&sizes[2]===sizes[1])
   console.log(width,height,sizes)
   await p.locator('#celestial').click()
   await p.waitForFunction(()=>document.getElementById('hours').hidden)
 }
 await p.keyboard.press('p')
 assert.equal(await p.evaluate(()=>paused),false)
 assert.equal(await p.evaluate(()=>quality),hold[2])
 assert.deepEqual(errors,[])
 console.log('Verified 12 graphics preset selections on four viewports')
})
