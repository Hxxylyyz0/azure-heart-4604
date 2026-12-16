// Install after the actual real-time camera choreography. Capture a symmetric
// interval inside each shot, with the exact centre retained for sound and motion.
module.exports=function installShutter(){
 const schedule=[
  // sample count, shutter in degrees. A narrower opening for swift rail pans.
  [7,147],[9,135],[5,180],[5,180],[7,173],[7,158],[9,79],[9,128],[11,143],
  [9,119],[9,135],[11,78],[7,154],[9,133],[11,113],[9,136],[7,167],[7,154],[7,161],[9,126],[7,164],
  [7,157],[7,145],[7,163],[7,163],[9,129],[7,133],[7,152],[7,154],[7,146]
 ]
 if(schedule.length+1!==cuts.length)throw Error('Cut schedule changed')
 window.filmStock=schedule
 window.exposeAt=(u,fps)=>{
   const frameNo=Math.round(u*fps)
   const idx=Math.min(cuts.length-2,cuts.findLastIndex(c=>c<=u))
   const [n,angle]=schedule[idx],length=angle/(360*fps)
   const first=cuts[idx],last=cuts[idx+1]
   // Every centre stays at its actual timestamp. Shorten the opening at an edit.
   const span=Math.max(0,Math.min(length,2*(u-first),2*(last-u)))
   let middle=null
   optics.photo.shutter((offset,k)=>{
     const point=u+offset*span
     take(point,fps)
     const cue=window.mixCues[frameNo]
     if(!cue||cue.cut!==idx||!(point>=first&&point<last)||frameNo!==frame)
       throw Error('Exposure crossed a cut at '+u+' s')
     if(k===(n>>1))middle=cue
   },n)
   if(!middle||optics.photo.last.samples!==n||optics.photo.samples!==0)throw Error('Incomplete exposure')
   window.mixCues[frameNo]=middle
   return n
 }
}
