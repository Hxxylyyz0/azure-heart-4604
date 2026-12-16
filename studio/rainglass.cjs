// Sample weather exposure at known rail, ferry and bridge points in the GPU
// height field. Compare fixed time vs a later capillary state in the wet test.
const {pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
require('./browser.cjs')(async p=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.context().setOffline(true)
 await p.setViewportSize({width:1376,height:774})
 await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
 await p.goto(pathToFileURL(process.argv[2]||'海上都市.html').href)
 await p.evaluate(async()=>{await stockReady;await Promise.all(scene.userData.envSkies.map(x=>x.image?.decode?.()));paused=true;cycleTime=false;quality=1;resize();body.classList.add('clean')})
 const data=await p.evaluate(()=>{
   weather.set(2,true);t=44.123;s=-134;hour=17.62;changeMode(3,true)
   const roof=weather.awnings,grid=128,h=90
   const test=new T.WebGLRenderTarget(grid,h,{depthBuffer:false}),lens=new T.Camera()
   const samples=new T.Scene(),uniforms={...roof.uniforms,sourceFrame:{value:new T.Vector3()},surfaceClock:{value:t},power:{value:1},actual:{value:0}}
   const surface=new T.ShaderMaterial({depthTest:false,uniforms,
     vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
     fragmentShader:roof.glsl+roof.splash+`
      uniform vec3 sourceFrame;uniform float surfaceClock,power,actual;
      void main(){
        vec2 q=(gl_FragCoord.xy-vec2(64.5,45.5))*.018;
        vec3 p=sourceFrame+vec3(q.x,0.,q.y);
        vec2 at=.5+(p.xz-roofMidpoint)*vec2(1./88.,-1./88.);
        float roof=480.-481.*textureLod(roofLine,at,0.).r;
        float open=underSky(p,.295);
        vec3 wave=rainRings(p,surfaceClock,power);
        gl_FragColor=mix(vec4(open,clamp(roof/40.,0.,1.),underSky(p+vec3(.0,.184,.0),-.069),1.),vec4(wave.xy*.84+.5,wave.z,1.),actual);
      }`})
   const quad=new T.Mesh(new T.PlaneGeometry(2,2),surface);quad.frustumCulled=false;samples.add(quad)
   const past=renderer.getRenderTarget()
   function sample(at,clock=null,power=1){
     uniforms.sourceFrame.value.copy(at);uniforms.actual.value=clock===null?0:1
     uniforms.surfaceClock.value=clock??0;uniforms.power.value=power
     const pixels=new Uint8Array(grid*h*4)
     renderer.setRenderTarget(test);renderer.render(samples,lens)
     renderer.readRenderTargetPixels(test,0,0,grid,h,pixels)
     renderer.setRenderTarget(past);return pixels
   }
   function drift(p,clock,dt,force=1){
     const a=sample(p,clock,force),b=sample(p,clock+dt,force)
     return a.reduce((n,k,i)=>n+(Math.abs(k-b[i])>2?1:0),0)
   }
   const probes=[],travel=[],rings=[]
   const top=(a,r,x,y)=>new T.Vector3(r*Math.cos(a)+x*Math.sin(a)-870,y,-r*Math.sin(a)+x*Math.cos(a))
   const stop=(n,x,z,y=4.123)=>top(n/R,870+x,z,y)
   function see(p){
     const o=p.clone().add(new T.Vector3(2,3.1,.529))
     overlook(o,p,1,true);fieldLens=49;draw(0,true)
   }
   function probe(type,p,sheltered){
     const k=(grid*45+64)*4
     const data=sample(p)
     probes.push([type,sheltered,data[k],data[k+2],Number((data[k+1]*40/255).toFixed(2))])
   }
   for(let n of [316,1630,3000,4390]){
     see(stop(n,-8.8,6.7))
     for(let j of [-1,1]){
       probe('roof'+n,stop(n,-8.35,6.68*j),true)
       probe('over'+n,stop(n,-8.35,6.68*j,9.3),false)
       probe('ledge'+n,stop(n,-3.44,6.68*j),false)
     }
     probe('link'+n,stop(n,-7.1,.37),false)
     const dry=stop(n,-8.44,6.68),rainy=stop(n,-3.76,7.21)
     rings.push([n,drift(dry,t,.1),drift(rainy,t,.1),drift(rainy,t,0),drift(rainy,t,.1,0)])
   }
   for(let i=0;i<6;i++){
     const ang=i*Math.PI/3,pt=(x,y)=>top(ang,812,x,y)
     see(pt(0,5.1))
     probe('span'+i,pt(.67,5.1),true)
     probe('rail'+i,pt(2.1,17.725),false)
     probe('sea'+i,pt(13.7,1.2),false)
   }
   for(let i=0;i<6;i++){
     const ang=(i+.5)*Math.PI/3
     see(top(ang,225,5,21))
     probe('canopy'+i,top(ang,226.13,5,20.87),true)
     probe('sky'+i,top(ang,226.13,6.6,26.92),false)
   }
   for(let i=0;i<5;i++){
     see(stop(316,2.25*i-8.85,6.7))
     travel.push(roof.refreshes)
   }
   weather.set(0,true);draw(0,true)
   const clear=roof.uniforms.roofActive.value,gl=renderer.getContext().getError()
   quad.geometry.dispose();surface.dispose();test.dispose()
   return {probes,travel,rings,clear,gl,count:roof.count}
 })
 const failed=data.probes.filter(([name,under,a,b])=>under?a>3||b>3:a<249||b<249)
 console.log(JSON.stringify({...data,probes:data.probes.length,failed}))
 assert.deepEqual(errors,[]);assert.equal(data.gl,0)
 assert.ok(data.count>30&&data.probes.length===58)
 assert.equal(data.clear,0)
 assert.equal(new Set(data.travel).size,1)
 assert.deepEqual(failed,[])
 for(let [n,under,exposed,still,sun] of data.rings){
   assert(under<exposed*.04&&exposed>500&&still===0&&sun===0,n+' invalid pulse distribution')
 }
 console.log('Exposure, pause and motion validated at all four sea stations, six bridges and six core platforms')
})
