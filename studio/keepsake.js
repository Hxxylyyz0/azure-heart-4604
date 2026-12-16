// Print the exact view through the selected seat, without the HUD. The two
// SVG illustrations in the seat picker double as the engravings on the stub.
function railPrint(photo,d){
 const card=document.createElement('canvas'),tall=photo.width<photo.height*.99
 const w=card.width=tall?1280:2000,h=card.height=tall?2000:1000,tear=tall?1510:1380
 const g=card.getContext('2d')
 const paper='#fffaf0',ink='#103653',accent=d.metro?'#06756d':'#06558a',aqua='#a7f4ea',gold='#ffdb91'
 const faces={serif:'"Noto Serif SC","Songti SC","SimSun","STSong",serif',ui:'"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif',digit:'"Bahnschrift","Arial",sans-serif'}
 const text=(value,x,y,size,colour,weight=600,face='ui',align='left',max=1800)=>{
   g.font=weight+' '+size+'px '+faces[face];g.textAlign=align;g.textBaseline='middle'
   g.fillStyle=colour;g.fillText(value,x,y,max)
 }
 const dot=(x,y,r,colour)=>{
   g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=colour;g.fill()
 }
 const line=(x,y,x1,y1,colour,width=1,dash=[])=>{
   g.strokeStyle=colour;g.lineWidth=width;g.setLineDash(dash);g.beginPath()
   g.moveTo(x,y);g.lineTo(x1,y1);g.stroke();g.setLineDash([])
 }
 const rounded=(x,y,ww,hh,r)=>{
   g.beginPath()
   g.moveTo(x+r,y);g.arcTo(x+ww,y,x+ww,y+hh,r);g.arcTo(x+ww,y+hh,x,y+hh,r)
   g.arcTo(x,y+hh,x,y,r);g.arcTo(x,y,x+ww,y,r);g.closePath()
 }
 const print=(x,y,size)=>{
   // Render the inline stroke paths directly. No SVG image requests or
   // asynchronous user gestures are needed on a local file origin.
   g.save();g.translate(x,y);g.scale(size/260,size/260)
   g.lineCap=g.lineJoin='round'
   const root=document.querySelector(d.metro?'.ticket-train .ticket-sky':'.ticket-train .ticket-azure')
   for(const el of root.querySelectorAll('path,circle')){
     const prop=(key,other)=>el.closest('['+key+']')?.getAttribute(key)??other
     const fill=prop('fill','none'),stroke=prop('stroke','none')
     g.globalAlpha=+prop('opacity',1);g.lineWidth=+prop('stroke-width',1.2)
     let path
     if(el.localName==='circle'){
       path=new Path2D()
       path.arc(+el.getAttribute('cx'),+el.getAttribute('cy'),+el.getAttribute('r'),0,2*Math.PI)
     }else path=new Path2D(el.getAttribute('d'))
     if(fill!=='none'){g.fillStyle=fill;g.fill(path)}
     if(stroke!=='none'){g.strokeStyle=stroke;g.stroke(path)}
   }
   g.restore()
 }
 g.save();rounded(0,0,w,h,49);g.clip()
 g.fillStyle=paper;g.fillRect(0,0,w,h)
 const left=tall?0:tear,top=tall?tear:0,sw=w-left,sh=h-top
 const grad=g.createLinearGradient(left,top,w,h)
 grad.addColorStop(0,d.metro?'#073754':'#0b2c54');grad.addColorStop(1,d.metro?'#047c75':'#0a6687')
 g.fillStyle=grad;g.fillRect(left,top,sw,sh)
 // Centre-crop the current frame as a photographic print on warm paper.
 const x=43,y=43,pw=(tall?w:tear)-2*x,ph=(tall?tear:h)-219
 const crop=Math.max(pw/photo.width,ph/photo.height),sx=(photo.width-pw/crop)*.5,sy=(photo.height-ph/crop)*.5
 g.save();rounded(x,y,pw,ph,21);g.clip()
 g.imageSmoothingQuality='high'
 g.drawImage(photo,sx,sy,pw/crop,ph/crop,x,y,pw,ph)
 const dusk=g.createLinearGradient(0,y+ph-192,0,y+ph)
 dusk.addColorStop(0,'#041b3500');dusk.addColorStop(1,'#03162bbd')
 g.fillStyle=dusk;g.fillRect(x,y+ph-193,pw,193)
 g.drawImage($('azureHeart'),x+34,y+ph-111,86,86)
 text('海 上 都 市',x+136,y+ph-83,40,'#fff',700,'serif')
 text('星 潮 航 线    /    A Z U R E   H E A R T',x+137,y+ph-41,18,'#d5fcfe',600)
 text(d.period+'　'+d.time,x+pw-38,y+ph-58,30,'white',600,'ui','right')
 g.restore()
 // Orient the route diagram according to the direction of this particular
 // consist. The stamped station is either this stop or the next arrival.
 const ry=y+ph+64,x0=x+(d.metro?105:120),x1=x+pw-(d.metro?105:120)
 line(x0,ry,x1,ry,accent,5)
 const step=(x1-x0)/(d.names.length-1)
 for(let j=0;j<d.names.length;j++){
   const i=(d.names.length+j*d.dir)%d.names.length,on=d.index===i,pos=x0+j*step
   if(j){
     const mid=pos-step*.5
     line(mid-5,ry-7,mid+4,ry,accent,4);line(mid-5,ry+7,mid+4,ry,accent,4)
   }
   if(on)dot(pos,ry,26,d.metro?'#c0eae1':'#c6e5f4')
   dot(pos,ry,on?18:13,accent);dot(pos,ry,on?11:8,on?'#ffbf42':paper)
   text(d.names[i],pos,ry+61,29,on?accent:ink,on?750:500,'ui','center',step-12)
 }
 g.save();g.translate(left,top)
 // Guilloche and uncoated tear line on the dark coupon.
 g.beginPath();g.rect(0,0,sw,sh);g.clip()
 g.strokeStyle='#8ceee225';g.lineWidth=1.6
 for(let i=0;i<29;i++){
   g.beginPath();g.ellipse(sw*.96,sh*.73,sw*.41+i*9,sh*.36+i*8,-.55,0,Math.PI*2);g.stroke()
 }
 const title=d.metro?'中枢高铁':'蔚蓝之心',lineName=d.metro?'青穹环线':'海上环线'
 const field=(x,y,l,val,size,c)=>{
   text(l,x,y,23,aqua,550)
   text(val,x-1,y+70,size,c,700,'digit')
 }
 if(!tall){
   text('纪 念 车 票     /     R A I L    P A S S',53,79,21,aqua)
   text(title,51,174,77,paper,700,'serif')
   text(lineName+'   ·   '+d.run,54,250,32,gold)
   line(54,309,565,309,'#adede58a',2,[7,10])
   field(57,370,'车厢   CAR',d.car,79,paper);field(310,370,'座号   SEAT',d.seat,79,gold)
   text(d.where,56,543,24,aqua)
   text(d.names[d.index]+'站',54,613,51,paper,650,'ui','left',510)
   print(0,660,620)
   if(d.metro)line(0,995,620,995,'#97dfd97c',9)
 }else{
   text('纪 念 车 票    /    R A I L    P A S S',54,81,22,aqua)
   text(title,53,179,70,paper,700,'serif')
   text(lineName+'   ·   '+d.run,55,258,32,gold)
   line(55,311,375,311,'#adede583',2,[8,9])
   text(d.where,55,361,22,aqua)
   text(d.names[d.index]+'站',54,422,43,paper,650,'ui','left',349)
   field(484,91,'车厢   CAR',d.car,74,paper);field(731,91,'座号   SEAT',d.seat,74,gold)
   print(745,195,535)
 }
 g.restore()
 if(tall)line(44,tear,w-44,tear,'#8fbcbb',3,[9,11])
 else line(tear,44,tear,h-44,'#87b1b6',3,[9,11])
 g.globalCompositeOperation='destination-out'
 if(tall){dot(0,tear,34,'black');dot(w,tear,34,'black')}
 else{dot(tear,0,33,'black');dot(tear,h,33,'black')}
 g.restore()
 return card
}
