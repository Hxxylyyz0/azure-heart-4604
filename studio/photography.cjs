// Native 4K exposures. No browser screenshot resize or synthesized detail.
// node studio/photography.cjs 海上都市.html [frame ids...]
const {frames,expose}=require('./still.cjs')
const portraits=[
 ['黎明驶来','dawn',12],
 ['海上之城','azure',16],
 ['沿窗而坐','coffee',-26],
 ['日光泳池',['poolside','sport',[[8,7.99,22],[-9,8,-3],48,4],15.2,7.43],14],
 ['学园高架','tram',16],
 ['云端故乡',['rise','facade',[[-144,41,164],[-304,62,196],46],12.1,4.2],12],
 ['鲸跃出海','jump',18],
 ['浅湾潜游','dive',16],
 ['曲面风挡',['glass','hangar',0,14,0,[[4.8,3.9,-9.34],[0,2.359,-4.2],32]],-24],
 ['应急航站',['bayview','hangar',0,14.32,3.62,[[-11,8,-15],[0,1.64,.1],52]],16],
 ['暮色海湾','blue',16],
 ['蔚蓝之心','face',-22],
 ['雨落长街',['lane99','lane',0,18.98,99],20],
 ['夜窗微光',['glazing','facade',[[-295.8,21,-45],[-260,23,-47],28],21.6,21.3],14],
 ['月上海蜇','jellies',14],
 ['海星花园',['rockpool','dive',2,12,0,0],18],
 ['渡轮小憩',['oceanseat','launch',0,15.2,15.14,{seat:'berth'}],16],
 ['穿雨而行',['baybus','coastbus',0,19.54,.627,{weather:2,seat:'front'}],18],
 ['记忆中庭','heart',16],
 ['空港来信','mail',18],
 ['午后轮对',['rolling','tour','lineside',14.79,17.4,{unit:2}],-22],
 ['潮尺旁的阵雨',['saltline','tour','tripod',13.94,4,{weather:2,chain:0,eye:[3.883,1.028,-3.486],aim:[1.591,1.432,-.126],fov:39.91}],18],
 ['曲线来车',['runby','tour','lineside',16.6,14.33,{unit:5,pass:25}],22],
 ['航迹咖啡',['counter','tour','coffee',13.75,3.16,{unit:2,detail:3}],-24],
 ['今日点心',['patisserie','tour','coffee',15.08,4.12,{unit:4,detail:2}],-26],
 ['水底游鱼',['calico','tour','park',13.17,7.61,{unit:0,detail:4}],18],
 ['绽放时分',['lily','tour','park',11.82,8.21,{unit:0,detail:5}],-26],
 ['光的入口',['rootway','tour','tripod',12.43,2.74,{chain:-134,eye:[-804,8.05,1.2],aim:[-826,9.82,0],fov:48}],20],
 ['取档车与抽屉',['reader','tour','reader',12,37.49,{unit:0}],18],
 ['银鸥伴桥','gull',16],
 ['绿海龟','turtle',16],
 ['海豚家族',['dolphins','dolphins',0,12.63,13,{scale:.701,lead:2.362,fov:22,lift:1.07}],20]
].map(([title,setting,samples],i)=>{
 const view=typeof setting==='string'?frames.find(row=>row[0]===setting):setting
 return {file:String(i+1).padStart(2,'0')+' '+title+'.jpg',id:view[0],view,samples}
})
module.exports=portraits
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
 const {pathToFileURL}=require('node:url')
 const root=path.join(__dirname,'review','photographs')
 fs.mkdirSync(root,{recursive:true})
 const ids=process.argv.slice(3)
 const selection=portraits.filter(q=>!ids.length||ids.includes(q.id))
 assert.equal(selection.length,ids.length||portraits.length)
 require('./browser.cjs')(async p=>{
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.context().setOffline(true)
  await p.setViewportSize({width:3840,height:2160})
  await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
  await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
  await p.evaluate(async()=>{
   await stockReady
   await Promise.all(scene.userData.envSkies.map(s=>s.image?.decode?.()))
   paused=true;cycleTime=false
   // Integrate over multiple camera samples instead of hardware MSAA.
   quality=.95
   resize=()=>{cam.aspect=innerWidth/innerHeight;renderer.setPixelRatio(1);renderer.setSize(innerWidth,innerHeight,false)}
   resize();body.classList.add('clean')
  })
  let n=0
  for(const {file,view,samples} of selection){
   await p.evaluate(([n,id])=>{
     globalThis._samples=n
     globalThis._focus=id==='coffee'?[.449,.254]:null
   },[samples,view[0]])
   const [w,h,jpg]=await p.evaluate(expose,view)
   const last=await p.evaluate(()=>optics.photo.last)
   assert.equal(w,3840);assert.equal(h,2160)
   assert.equal(last.width,w);assert.equal(last.height,h)
   assert.equal(last.samples,Math.abs(samples))
   const bytes=Buffer.from(jpg,'base64')
   assert.equal(bytes.readUInt16BE(),0xffd8);assert.equal(bytes.readUInt16BE(bytes.length-2),0xffd9)
   assert.ok(bytes.length>140000,view[0]+' incomplete '+bytes.length)
   fs.writeFileSync(path.join(root,file),bytes)
   console.log(++n,view[0],file,bytes.length,'bytes',samples,'samples',last.distance)
  }
  assert.deepEqual(errors,[])
  console.log(n,'native photographs at 3840 × 2160')
 })
}
