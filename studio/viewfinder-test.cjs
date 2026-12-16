// Test a cold, offline link from the print gallery, then every fragment
// in the same tab, including resume and return to the train.
const path=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const album=require('./still.cjs'),prints=require('./photography.cjs')
const source=path.resolve(process.argv[2]||'海上都市.html')
const views=[...album.map(({file},i)=>['#scene='+(i+1),file.slice(3,-4),album.frames[i]]),
             ...prints.map(({file,view},i)=>['#print='+(i+1),file.slice(3,-4),view])]
assert.equal(new Set(views.map(x=>x[0])).size,113)
require('./browser.cjs')(async p=>{
  const errors=[],remote=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url())})
  await p.context().setOffline(true)
  await p.setViewportSize({width:960,height:540})
  const checkpoint='#print=28'
  await p.goto(pathToFileURL(source).href+checkpoint)
  await p.waitForFunction(()=>window.ready===true,undefined,{timeout:120000})
  const state=await p.evaluate(()=>[paused,albumArrival,hour,t,cam.position.toArray(),weather.index,$('note').textContent])
  assert.equal(state[0],true)
  assert.equal(state[1],views.find(q=>q[0]===checkpoint)[1])
  console.log('Cold offline camera',state)
  assert.ok(state[6].includes('P'))
  await p.keyboard.press('p')
  await p.waitForFunction(n=>!paused&&t>n+.14,state[3])
  console.log('P resumes in place.')
  let seen=0,stable=0
  for(const [hash,title,pose] of views){
    const r=await p.evaluate(async hash=>{
       const step=()=>new Promise(resolve=>requestAnimationFrame(resolve))
       const event=new Promise(resolve=>window.addEventListener('hashchange',()=>resolve(),{once:true}))
       location.hash=hash;await event;await step()
       const start=t
       const stamp=()=>[...cam.position.toArray(),...cam.quaternion.toArray(),cam.fov]
       const before=stamp()
       await step();await step()
       const after=stamp()
       return {cut:albumArrival,name:$('note').textContent,paused,hour,t,start,weather:weather.index,
         pressed:fronts.findIndex(f=>f.getAttribute('aria-pressed')==='true'),
         delta:Math.max(...after.map((x,i)=>Math.abs(x-before[i]))),
         rendering:!!optics.stats.calls,
         finite:after.every(Number.isFinite)&&cam.fov>1&&cam.fov<160&&Number.isFinite(t),
         error:renderer.getContext().getError(),trip:voyage.trip?.kind||mode}
    },hash)
    if(!r.paused||r.hour!==pose[3]||r.cut!==title||!r.finite||r.pressed!==r.weather||r.error!==0||r.t!==r.start||!r.rendering)console.log(hash,title,r)
    assert.ok(r.paused&&r.rendering&&r.finite&&r.cut===title&&r.t===r.start&&r.error===0,hash)
    assert.ok(Math.abs(r.hour-pose[3])<.0001,hash+' time')
    assert.equal(r.pressed,r.weather,hash+' weather')
    assert.deepEqual(errors,[])
    if(r.delta<1e-5)stable++;else console.log('settling',hash,r.delta)
    if(++seen%15===0)console.log('Checked',seen,'live views through',title)
  }
  assert.equal(stable,113,'paused gallery poses')
  for(const q of ['#scene=82','#print=33','#print=0','#scene=AA','#print=-3','#scene=1&z=1','#other=1'])assert.equal(await p.evaluate(hash=>visitPhotograph(hash),q),false)
  await p.keyboard.press('1')
  await p.keyboard.press('p')
  await p.waitForFunction(()=>mode===0&&!paused)
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[])
  console.log('PASS',seen,'gallery positions,',stable,'stationary after one frame, 7 invalid fragments ignored. P and 1 resume. No network.')
})
