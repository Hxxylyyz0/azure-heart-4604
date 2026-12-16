// From the project root run node studio/verify.cjs geometry, marine, or browser.
// Names can follow any group. Browser tests use Playwright and studio/browser.cjs.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process')
const base=path.join(__dirname,'..'),logs=path.join(__dirname,'review')
const geometry='camera-test coach-plaques-test coach-distance city-test campus-check cityskin-audit curtainwall-audit network-test metro-test post-docks post-test air-test rescue-test arrival-test boarding-test bridge-audit link-test envelopes lanes bypass-test van-details viaduct-details traffic-test lift-audit baybus-test courier-geometry archive-geometry coffee-check roofbed-test wheelmist-test spring-test platform-ends buckle-test archive-lift archive-sight kerb-test rootway-test wheelsets-test suspension silver-window-audit confit-audit gardener-shade lily-geometry'.split(' ')
const marine='strand-bake avenue-test marine-audit whale-check wildlife-test water-test ship-audit ship-eyes flipper-physics'.split(' ')
const browser='neon-test startup-test isolated-test test field-test tide-test nature-test sea-test interface-test discovery-test ring-test voyage-test transfers access-test atlas-test detail-test sight-test seating-test keepsake-test service-clock dispatch-test watch-test handoff-review heartwood-test wildlife-audio regional-test archive-roundtrip sunlight-test street-test canopy-light rainglass docklens-views coffee-route rooflight-views lineside-test wheelsets-views viewfinder-test street-mirror headlights oceanphoto-motion schoolshade rest-test folio-test tarmac-light shutter-test silver-test darkroom-test confit-frame cab-vision'.split(' ')
module.exports={geometry,marine,browser}
if(require.main===module){
fs.mkdirSync(logs,{recursive:true})
const args={'cab-vision':['海上都市.html','windshield','1920'],'confit-frame':['海上都市.html'],'strand-bake':['audit'],'flipper-physics':['--stress'],lanes:['roads'],'traffic-test':['3600'],'marine-audit':['720'],'wildlife-test':['.137','3'],'heartwood-test':['audit','arc']}
const group=module.exports[process.argv[2]]
if(!Array.isArray(group))throw Error('Expected geometry | marine | browser')
const filter=process.argv.slice(3)
const steps=filter.length?filter:group
const bad=[]
// Browser tests only read the current production build. Keep the inputs intact.
const master=path.join(base,'海上都市.html')
const digest=()=>require('node:crypto').createHash('sha256').update(fs.readFileSync(master)).digest('hex')
const initial=group===browser?digest():null
for(const name of steps){
 if(!group.includes(name))throw Error('Unknown test '+name)
 const test=name==='lanes'?'envelopes':name
 const script=path.join(__dirname,test+'.cjs')
 const options=args[name]||(group===browser&&fs.readFileSync(script,'utf8').includes('process.argv[2]')?['海上都市.html']:[])
 const start=Date.now()
 const run=spawnSync(process.execPath,[script,...options],{encoding:'utf8',windowsHide:true,cwd:base,timeout:1200000,maxBuffer:32*1024*1024})
 const seconds=((Date.now()-start)/1000).toFixed(1),out=(run.stdout||'')+'\n'+(run.stderr||'')+(run.error?String(run.error):'')
 fs.writeFileSync(path.join(logs,name+'.log'),['node studio/'+test+'.cjs '+options.join(' '),out.trimEnd(),'','Exit '+run.status+' · '+seconds+' s',''].join('\n'))
 if(initial&&(!fs.existsSync(master)||digest()!==initial))throw Error('Master changed while testing '+name)
 if(run.status!==0||/(THREE.WebGLProgram: Shader Error|TypeError:|ReferenceError:|AssertionError|CONTEXT_LOST_WEBGL|Error creating WebGL context|SyntaxError:|uncaught exception)/i.test(out)){
   console.log('FAILED',name,seconds,out.slice(-480))
   bad.push(name);process.exitCode=1
 }else console.log('OK',name,seconds)
}
console.log(steps.length-bad.length+'/'+steps.length+' passed.',bad.join(', '))
}
