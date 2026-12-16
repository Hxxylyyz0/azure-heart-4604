const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
if(!process.argv[2])require('./build.cjs')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.context().setOffline(true)
 await p.setViewportSize({width:960,height:600})
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.waitForFunction(()=>window.ready)
 const shoot=async name=>{await p.waitForTimeout(130);await p.screenshot({path:'studio/review/'+name+'.jpg',quality:94})}
 const facts=await p.evaluate(()=>{
   const g=scene.getObjectByName('银鸥 · 近处'),pod=scene.getObjectByName('逐浪'),w=scene.getObjectByName('潮汐 · 座头鲸群')
   paused=true
   function state(time,delta){
    t=time;s=-102+t*11.8;changeMode(0,true);draw(.05)
    const eye=cam.clone()
    s+=delta;rate=delta===0?1:4
    gulls(t,eye);dolphins(t,eye);whale(t,eye)
    return [Array.from(g.instanceMatrix.array.slice(0,16*g.count)),
            Array.from(g.geometry.attributes.bend.array.slice(0,4*g.count)),
            pod.children.filter(b=>b.visible&&!b.isInstancedMesh).map(b=>b.position.toArray()),
            w.children.filter(b=>b.visible).map(b=>b.position.toArray())]
   }
   let times=[3.44,4.92,10.45,15,45.1,91,164,345],invariance=times.every(time=>JSON.stringify(state(time,0))===JSON.stringify(state(time,2310)))
   let bend=[],error=0,bird=cam.clone(),dive=cam.clone(),leaps=0
   const {eye,aim}=dolphins.observe(1.6)
   dive.position.copy(eye);dive.lookAt(aim);dive.updateMatrixWorld(true)
   // Use the moving bird's actual viewing frustum. The last train view above
   // is at t=345 and is kilometres away from this flock at t=0.9.
   for(let j=0;j<150;j++){
    const u=.9+j/30,focus=gulls.focus(u)
    bird.position.copy(focus.position).add(new T.Vector3(5,2,5))
    bird.lookAt(focus.position);bird.updateMatrixWorld(true)
    gulls(u,bird)
    if(g.count){
      bend.push(g.geometry.attributes.bend.array[2])
      const pos=new T.Vector3().fromArray(g.instanceMatrix.array,12)
      error=Math.max(error,pos.distanceTo(focus.position))
      const before=Array.from(g.instanceMatrix.array.slice(0,16)),old=s
      s+=2310;gulls(u,bird);s=old
      invariance&&=g.count>0&&before.every((v,k)=>v===g.instanceMatrix.array[k])&&g.geometry.attributes.bend.array[2]===bend.at(-1)
    }
    dolphins(1.6+j/30,dive)
    leaps+=pod.children.filter(o=>o.visible&&!o.isInstancedMesh&&o.isMesh).length
   }
   const az=$('azureHeart')
   return {observed:bend.length,leaps,error,ready:az.complete,dimensions:[az.naturalWidth,az.naturalHeight],invariance,angles:[Math.min(...bend),Math.max(...bend)],whaleObjects:state(10.45,0)[3].length}
 })
 console.log(facts);assert.equal(facts.observed,150);assert(facts.error<.049&&facts.leaps>0&&facts.whaleObjects>0)
 assert(facts.ready&&facts.invariance&&facts.angles[1]-facts.angles[0]>.7)
 await p.waitForTimeout(500)
 await p.evaluate(()=>{rate=1;document.body.classList.add('clean');s=-102;paused=true})
 for(let [name,start,offsets] of [['gull',1.2,[0,.14,.29,2.9,4.1,7]],['pod',1.6,[1.84,3.32]],['pod',19,[1.9]],['fluke',7.9,[2.55,7.1]],['fluke',30,[1.9]],['reef',26,[.1]]]){
  let a=await p.evaluate(([name,start])=>{
   paused=false;t=start;watchNature(name);paused=true;draw(.01);return [cam.position.toArray(),cam.rotation.toArray()]
  },[name,start])
  console.log(name,start,a[0]);await p.waitForTimeout(470)
  for(let o of offsets){
   await p.evaluate(u=>{t=u;draw(.01)},start+o)
   await shoot(name+start+'-'+o)
  }
 }
 await p.evaluate(()=>{t=4;s=-102+t*11.8;changeMode(0,true);const end=s-train.pitch*3;overlook(at(end-14.8,2.3,5.7),at(end-7.8,0,5.6),1,true);fieldLens=34;draw(.01)})
 await p.waitForTimeout(490);await shoot('badge')
 await p.evaluate(()=>{changeMode(0,true);document.body.classList.remove('clean')})
 await p.setViewportSize({width:390,height:844})
 for(const n of [3.44,4.92,15]){
  await p.evaluate(u=>{t=u;s=-102+t*11.8;draw(.01)},n)
  await shoot('mob'+n)
 }
 assert.deepEqual(errors,[]);console.log('PASS')
}).catch(e=>{console.error(e);process.exitCode=1})
