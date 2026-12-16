// Checkpoint independently seekable shots at the actual edit points. A full
// negative can be remixed later. An interrupted one resumes at the first
// missing shot, never in the middle of a rolling exposure or H.264 GOP.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const assert=require('node:assert/strict')
const digest=data=>crypto.createHash('sha256').update(data).digest()
function magazine({folder,fingerprint,cuts,schedule,fps,width,height}){
  const boundaries=cuts.map(t=>Math.round(t*fps))
  assert.ok(cuts[0]===0&&schedule.length+1===cuts.length)
  for(let j=1;j<cuts.length;j++){
    assert.ok(boundaries[j]>boundaries[j-1]&&Math.abs(cuts[j]*fps-boundaries[j])<1e-5)
  }
  const tag=digest(JSON.stringify({version:1,fingerprint,cuts,schedule,fps,width,height})).toString('hex')
  const base=path.join(folder,tag.slice(0,24))
  const file=i=>path.join(base,'take-'+String(i+1).padStart(2,'0')+'.roll')
  function verify(i,config,samples,cues){
    assert.ok(config?.length>6&&config[0]===1)
    assert.ok(i>=0&&i<schedule.length&&samples.length===boundaries[i+1]-boundaries[i])
    assert.ok(samples[0].key&&cues.length===samples.length)
    const pts=samples.map(s=>s.timestamp).sort((a,b)=>a-b)
    assert.equal(samples[0].timestamp,pts[0])
    for(let j=0;j<samples.length;j++){
      const u=samples[j],c=cues[j]
      assert.equal(pts[j],Math.round((boundaries[i]+j)*1e6/fps))
      assert.ok(u.data?.length>0&&typeof u.key==='boolean')
      assert.ok(c?.cut===i&&c.eye?.length===3&&c.q?.length===4&&[...c.eye,...c.q,c.t].every(Number.isFinite))
    }
  }
  function store(i,config,samples,cues){
    verify(i,config,samples,cues)
    const header=Buffer.from(JSON.stringify({tag,i,config:config.toString('base64'),cues,headers:samples.map(s=>[s.timestamp,s.key,s.data.length])}))
    const count=Buffer.alloc(4);count.writeUInt32BE(header.length)
    const data=Buffer.concat([count,header,...samples.map(s=>s.data)])
    const dest=file(i),next=dest+'.writing'
    fs.mkdirSync(base,{recursive:true})
    fs.writeFileSync(next,Buffer.concat([digest(data),data]))
    fs.renameSync(next,dest)
    return data.length+32
  }
  function open(i){
    const blob=fs.readFileSync(file(i)),data=blob.subarray(32)
    assert.ok(digest(data).equals(blob.subarray(0,32)),'Segment checksum')
    let r=4+data.readUInt32BE()
    const saved=JSON.parse(data.subarray(4,r).toString())
    assert.equal(saved.tag,tag);assert.equal(saved.i,i)
    const config=Buffer.from(saved.config,'base64')
    const samples=saved.headers.map(([timestamp,key,len])=>{
      const buffer=data.subarray(r,r+len);r+=len
      return {timestamp,key,data:buffer}
    })
    assert.equal(r,data.length)
    verify(i,config,samples,saved.cues)
    return {samples,config,cues:saved.cues}
  }
  function load(){
    const out={samples:[],cues:[],exposures:0,cuts:0}
    for(let i=0;i<schedule.length&&fs.existsSync(file(i));i++){
      let part
      try{part=open(i)}catch(e){
        console.log('Recapturing incomplete shot',i+1,e.message.slice(0,105))
        break
      }
      if(out.config)assert.ok(out.config.equals(part.config),'Inconsistent recording format')
      out.config=part.config
      out.samples.push(...part.samples);out.cues.push(...part.cues)
      out.exposures+=part.samples.length*schedule[i][0]
      out.cuts++
    }
    return out
  }
  return {store,open,load,file,boundaries}
}
module.exports=magazine
