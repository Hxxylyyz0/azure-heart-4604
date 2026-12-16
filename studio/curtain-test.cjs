// The same static DOM is also useful for checking the WebGL error screen.
const fs=require('node:fs'),assert=require('node:assert/strict')
const file=fs.readFileSync(process.argv[2]||'海上都市.html','utf8')
const head=file.slice(0,file.indexOf('<script>'))+'</body></html>'
require('./browser.cjs')(async page=>{
 await page.context().setOffline(true)
 await page.setContent(head)
 for(const [width,height] of [[1440,900],[390,844],[844,390],[320,580],[1050,320],[800,800]]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(210)
  const info=await page.evaluate(()=>{
   const b=document.getElementById('boot'),text=b.querySelector('span')
   const plate=getComputedStyle(b,'::before').backgroundImage
   const rects=['strong','small','i','span'].map(s=>b.querySelector(s).getBoundingClientRect())
   text.textContent='请在启用了硬件加速的浏览器中开启 WebGL，重新打开本文件。'
   rects.push(text.getBoundingClientRect())
   text.textContent='蔚蓝之心　·　正在装载海上都市'
   return [plate.length,rects.filter(r=>r.x<0||r.y<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5).map(r=>[r.x,r.y,r.width,r.height])]
  })
  await page.screenshot({path:__dirname+'/review/cover-'+width+'.jpg',quality:95})
  assert(info[0]>220000)
  assert.deepEqual(info[1],[])
  console.log(width,height,'OK')
 }
})
