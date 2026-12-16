// Offline carriage material study. From the project root:
// node studio/confit-frame.cjs confitA confitTakeA 1440 6 spread cup cake brew window
// With the production filename, refresh the acceptance prints for the current edition.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const [file,take='confitRelease',widthText='1440',count='6',...requests]=process.argv.slice(2)
const production=file==='海上都市.html'&&take==='confitRelease'
for(const value of production?[take]:[file,take])assert.match(value,/^confit[a-zA-Z0-9_]+$/)
const root=path.join(__dirname,'review')
const html=production?path.resolve(__dirname,'..',file):path.join(root,file+'.html'),out=path.join(root,take)
const width=+widthText,height=width*9/16,samples=+count
assert.ok(fs.existsSync(html)&&(production||!fs.existsSync(out)))
assert.ok(Number.isInteger(height)&&width>=768&&width<=3840)
assert.ok(Number.isInteger(samples)&&samples>0&&samples<=32)
const cup={eye:[-.989,2.223,.154],look:[-1.191,2.063,.074],fov:29}
const spread={eye:[-.873,2.358,.141],look:[-1.131,2.044,-.028],fov:43}
const cake={eye:[-1.001,2.149,-.052],look:[-1.131,2.018,-.104],fov:33}
const views={
  spread,cup,cake,
  crust:{...cake,fov:19.7},
  brunch:{eye:[-.542,2.31,1.391],look:[-.949,2.047,1.52],fov:36,car:2},
  pen:{eye:[-.592,2.226,.127],look:[-.776,2.016,-.049],fov:38},
  brew:{eye:[.915,2.253,2.811],look:[1.171,2.062,2.946],fov:29},
  milk:{eye:[.973,2.348,-2.912],look:[1.18,2.059,-2.969],fov:31,car:0,light:7.04},
  port:{eye:[-.807,2.322,6.401],look:[-1.046,2.046,6.626],fov:37,car:3,light:19.3},
  dark:{...spread,light:22,rain:2},
  late:{...cup,light:18.39},
  rest:{...cup,speed:0},
  ride:{...cup,time:.419},
  stop:{...cup,speed:0,time:.419},
  window:{focus:[.449,.254]},
  ticket:{eye:[-.796,2.241,.262],look:[-1.118,2.046,.013],fov:39,focus:[.45,.42]}
}
const names=requests.length?requests:production?Object.keys(views):['spread','cup','cake','brew','window']
for(const name of names)assert.ok(Object.hasOwn(views,name),name)
assert.equal(names.length,new Set(names).size)
require('./browser.cjs')(async page=>{
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,680))})
  await page.context().setOffline(true)
  await page.setViewportSize({width,height})
  await page.addInitScript(()=>window.requestAnimationFrame=()=>0)
  await page.goto(pathToFileURL(html).href)
  await page.evaluate(async()=>{
    await stockReady
    await Promise.all(scene.userData.envSkies.map(tex=>tex.image?.decode?.()))
    paused=true;cycleTime=false;quality=.95
    resize=()=>{cam.aspect=innerWidth/innerHeight;renderer.setPixelRatio(1);renderer.setSize(innerWidth,innerHeight,false)}
    resize();body.classList.add('clean')
  })
  fs.mkdirSync(out,{recursive:production})
  for(const name of names){
    const started=Date.now()
    const result=await page.evaluate(([view,samples])=>{
      const {eye,look,fov,light=13.6,time=0,speed=1,car=1,rain=1,focus}=view
      frameVisit(['coffee','sea',1,light,time,'07B'])
      rolling=speed;weather.set(rain,true)
      const normalDrive=drive
      try{
        if(eye)drive=dt=>{
          normalDrive(dt)
          const unit=train.cars[car]
          const point=a=>new T.Vector3(...a).applyQuaternion(unit.quaternion).add(unit.position)
          cam.position.copy(point(eye))
          cam.lookAt(point(look));cam.fov=fov;cam.near=.028
          cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
        }
        optics.photo.capture(()=>draw(0,true),samples,!!focus,focus)
        const setting=train.coach.rooms[car].children.find(o=>o.material?.defines?.SURFACE===5&&o.material.defines?.SAUCER===1)
        return {frame:optics.photo.last,visible:train.coach.rooms[car].visible,
          speed:setting?.material.uniforms.sway.value??null,
          bytes:canvas.toDataURL('image/jpeg',.98).split(',')[1]}
      }finally{drive=normalDrive}
    },[views[name],samples])
    assert.deepEqual(errors,[])
    assert.equal(result.visible,true)
    assert.equal(result.frame.samples,samples)
    assert.equal(result.frame.width,width);assert.equal(result.frame.height,height)
    if(result.speed!==null)assert.equal(result.speed,views[name].speed??1)
    const bytes=Buffer.from(result.bytes,'base64')
    assert.ok(bytes.length>height*width*.019,name+' appears blank')
    fs.writeFileSync(path.join(out,name+'.jpg'),bytes,{flag:production?'w':'wx'})
    console.log(take,name,width,height,samples,'sway',result.speed,'bytes',bytes.length,Date.now()-started,'ms')
  }
  assert.deepEqual(errors,[])
})
