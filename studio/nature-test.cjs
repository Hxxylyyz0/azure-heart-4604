const {pathToFileURL}=require('url')
const assert=require('node:assert/strict')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.context().setOffline(true)
 await p.goto(pathToFileURL('海上都市.html').href)
 await p.waitForFunction(()=>window.ready)
 p.setDefaultTimeout(8000)
 const click=id=>p.locator('#'+id).click(),wait=ms=>p.waitForTimeout(ms)
 const shoot=async file=>{await wait(500);await p.screenshot({path:'studio/review/'+file+'.jpg',quality:94})}
 const bounds=await p.evaluate(()=>{
  const tree=scene.children.find(x=>x.name.startsWith('源之大树'))
  const leaf=tree.children.find(x=>x.geometry?.attributes?.offset)
  const a=leaf.geometry.attributes.offset
  let top=-1,peak=[],others=[]
  for(let i=0;i<a.count;i++)if(a.getY(i)>top){top=a.getY(i);peak=tree.localToWorld(new THREE.Vector3(a.getX(i),top,a.getZ(i))).toArray()}
  for(const ob of scene.children)if(ob!==tree&&ob.name!=='潮汐'&&ob.renderOrder!==-1000){
   let box=new THREE.Box3().setFromObject(ob)
   if(box.max.y>90)others.push([ob.name||ob.id,Math.round(box.max.y)])
  }
  return {top:peak[1],peak,others:others.sort((a,b)=>b[1]-a[1]).slice(0,5),sprays:a.count}
 })
 console.log(bounds)
 assert(bounds.top>bounds.others[0][1])
 await click('sound');await click('play')
 await click('route');await shoot('natureBook');await click('peak');await shoot('peak')
 const frozen=await p.evaluate(()=>t)
 for(const id of ['gull','pod','fluke','reef']){
  await click('route');await click(id)
  const conf=await p.evaluate(()=>[mode,rate,paused,t])
  console.log(id,conf)
  assert.deepEqual(conf.slice(0,3),[3,1,true])
  assert.equal(conf[3],frozen,'Sighting changed the paused clock')
  await wait(300)
 }
 await click('play');await wait(360)
 assert(await p.evaluate(time=>!paused&&t>time,frozen))
 await click('route');await click('inspect');await shoot('crown')
 await p.setViewportSize({width:390,height:844})
 await click('route');await shoot('mobileBook');await click('inspect');await shoot('mobileCrown')
 await click('route');await click('peak');await shoot('mobilePeak')
 await click('route');await click('fluke')
 await p.evaluate(()=>{t=15.31;s=-102+t*11.8;paused=true;draw(.01)})
 await shoot('mobileWhale')
 assert.deepEqual(errors,[])
 console.log('PASS')
}).catch(e=>{console.error(e);process.exitCode=1})
