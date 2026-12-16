// Bay Passage | an original 6/8 piano motif with a nocturnal analogue pulse.
// All buffers are synthesized after the first click and retained for the ride.
function makeAudio(){
  let rainLevel=0,diving=false,broadband,tideNoise,drip,nextBubble=0;
  let ac, master, piano, filter, wheels, air, surf, reverb, joint;
  let running=1,enabled=false, paused=false, speed=1, mode=0, dusk=0, sceneTime=0;
  let nextBar=0, nextJoint=0, bar=0, beat=0, timer, suspendTimer;
  const voices=new Map(), PI=Math.PI, rate=24000;
  let seed=0x1162;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function bus(to,value){
    let g=ac.createGain();g.gain.value=value;g.connect(to);return g
  }
  function cutoff(to,type,hz,q=.55){
    let f=ac.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(to);return f
  }
  function buffer(length,channels=1,sr=rate){
    return ac.createBuffer(channels,Math.floor(sr*length),sr)
  }
  // Incremental complex oscillators with exponential damping allow a full
  // multi-string piano tone to be precomputed without per-frame oscillator work.
  function partial(out,hz,amplitude,decay,phase=0){
    let a=amplitude*Math.cos(phase),b=amplitude*Math.sin(phase);
    const rad=2*PI*hz/rate, fade=Math.exp(-1/(rate*decay));
    const x=Math.cos(rad)*fade,y=Math.sin(rad)*fade;
    const n=Math.min(out.length,Math.ceil(rate*decay*8));
    for(let i=0;i<n;i++){
      out[i]+=b;
      let tmp=a*x-b*y;b=b*x+a*y;a=tmp
    }
  }
  function felt(key){
    const f=440*2**((key-69)/12),d=1.42*2**((56-key)/47);
    const sample=buffer(Math.min(8,d*6.9)),wave=sample.getChannelData(0);
    const levels=[.34,.162,.091,.044,.024,.019,.013,.007,.006,.004,.002];
    for(let j=1;j<=levels.length;j++){
      const h=f*j*Math.sqrt(1+(j*j-1)*(.00012+key*.000001));
      const level=levels[j-1]*(j===1&&key<48?.74:1);
      let tail=d/(1+(j-1)*.68);
      partial(wave,h,level*.65,tail,.16*j);
      partial(wave,h*1.00165,level*.23,tail*1.16,.16*j);
      if(j<=5)partial(wave,h*.9988,level*.18,tail*.83,.13*j);
    }
    let noise=0;
    for(let i=0;i<wave.length;i++){
      let t=i/rate;
      const attack=1-Math.exp(-t*238);
      noise=.76*noise+.24*(rand()*2-1);
      wave[i]=(wave[i]+noise*.047*Math.exp(-t*67))*attack*attack*Math.min(1,(wave.length-i)/400)
    }
    return sample
  }
  function note(key,time,velocity,sustain){
    let base=Math.round(key/5)*5;
    if(!voices.has(base))voices.set(base,felt(base));
    let player=ac.createBufferSource(),pos=ac.createStereoPanner();
    player.buffer=voices.get(base);
    player.playbackRate.value=2**((key-base+.012*(rand()-.5))/12);
    pos.pan.value=Math.min(.44,Math.max(-.44,(key-59)*.016));
    let g=bus(pos,velocity*(.92+.12*rand()));
    g.gain.setTargetAtTime(0,time+sustain,.22);
    player.connect(g);pos.connect(piano);
    player.start(time);player.stop(time+sustain+1.9)
  }
  // Spread bass voicings. The first two notes breathe apart as the melody lifts.
  const harmony={
    D:[38,45,54,61],D6:[42,50,57,59],D9:[38,45,52,54],
    G:[43,50,54,59],G9:[43,50,57,59],A:[45,52,57,61],
    A4:[45,52,55,62],B:[35,42,50,57],B7:[47,54,57,62],
    E:[40,47,55,62],F:[42,49,57,64],C:[37,45,52,57],
    Gm:[43,50,58,62],A6:[45,52,54,61],Ds:[45,50,54,62]
  };
  // Per-bar entries pair eighth-note positions and melody pitches. The opening
  // three notes return an octave lower after the middle passage.
  const music=[
    ['G9',1,69,3,66,4.5,64],['D6',0,62,4,64],['E',0,67,2,66,3,64],['A4',3,61,4,64,5,69],
    ['D',0,71,2.5,69,4,66],['C',0,64,3,61,5,62],['B',0,66,4,64,5,66],['F',0,69],
    ['G',1,69,3,66,4.5,64],['D6',0,62,3,69,4.5,71],['E',0,74,3,71,4,69],['A',0,64,4,64,5,66],
    ['G9',0,67,1.5,69,3,71,5,73],['D6',0,74,3,69],['E',1,66,2,67,3.5,64],['A6',0,62,4,57],
    ['B',0,66,2,69,3,74,5,76],['F',0,73,3.5,69],['G',0,71,1.5,74,3,78],['D',1,76,3,74,5,69],
    ['E',0,71,3,67,4.5,71],['B7',0,74,2,73,3,69],['G9',0,67,2.5,66,4,64],['A4',0,62,3,61],
    ['G',1,57,3,54,4.5,52],['D6',0,50,4,57],['Gm',0,58,3,62,4.5,64],['Ds',0,66,4.5,69],
    ['E',0,71,2.5,69,4,67],['A',0,64,3,61,5,64],['D9',0,62,3,69],['D',0,66],
    ['G9',3,74,4,76],['D6',0,69],['E',2,64,3,66],['A4']
  ];
  // A soft bowed resonance under the upper piano voices. Long attacks and
  // opposing stereo placement let this come in with the sea lights.
  let airChord=0
  function sustainChords(notes,time,length,blend){
    if(blend<.01)return
    for(let j=0;j<3;j++){
      const f=440*Math.pow(2,(notes[1+j]+12-69)/12)
      const pos=ac.createStereoPanner()
      pos.pan.setValueAtTime([-.38,.29,.12][j],time)
      pos.connect(piano)
      const out=bus(pos,0),when=time+.14*j
      let env=out.gain
      env.setValueAtTime(0,when)
      env.linearRampToValueAtTime(.016*blend,when+length*.41)
      env.linearRampToValueAtTime(.009*blend,when+length*.88)
      env.setTargetAtTime(.00002,when+length*.88,.31)
      for(let k=0;k<3;k++){
        const src=ac.createOscillator()
        src.frequency.setValueAtTime(f*[.9975,1.0028,2.001][k],when)
        src.frequency.linearRampToValueAtTime(f*[.999,1.0015,2.003][k],when+length)
        src.connect(bus(out,[.71,.63,.165][k]))
        src.start(when);src.stop(when+length+1.96)
      }
    }
  }
  function afterDark(notes,when,e,blend){
    if(blend<.04||mode===6)return
    const weight=(diving?.36:1)*blend
    // Follow the harmonic bass with the filter just above the first overtone.
    // Soft, nearly coincident attacks sit behind the mechanical rail rhythm.
    for(let i=0;i<3;i++){
      if(i===2&&bar%4!==2)continue
      const time=when+e*[.014,3.003,4.975][i],freq=440*2**((notes[i?1:0]-69)/12)
      const d=bus(piano,0)
      const tone=cutoff(d,'lowpass',freq*3,.92)
      const energy=weight*[.066,.038,.022][i]
      tone.frequency.setValueAtTime(freq*3.31,time)
      tone.frequency.exponentialRampToValueAtTime(freq*1.06,time+e*1.54)
      d.gain.setValueAtTime(.00002,time)
      d.gain.linearRampToValueAtTime(energy,time+e*.14)
      d.gain.exponentialRampToValueAtTime(.00002,time+e*2.9)
      for(let j=0;j<2;j++){
        const pulse=ac.createOscillator()
        pulse.type=j?'sine':'triangle'
        pulse.frequency.setValueAtTime(freq*(j?1.006:1),time)
        pulse.connect(tone);pulse.start(time);pulse.stop(time+e*3)
      }
    }
  }
  function measure(time){
    const line=music[bar%music.length],v=harmony[line[0]],round=Math.floor(bar/music.length);
    let e=(mode===6?.527:.416)+.023*dusk+.012*Math.sin(bar*.41)+(bar%8===7?.018:0);
    const hush=bar%36>=32?.73:1;
    note(v[0],time,.47*hush,5.4*e);
    note(v[1],time+e*(bar%4===1?.55:1),.246*hush,4.3*e);
    note(v[2],time+e*2.01,.26*hush,3.6*e);
    if(bar%4!==3)note(v[3],time+e*(bar%3===2?3.5:3.04),.26*hush,3*e);
    if(bar%3===0)note(v[1]+12,time+4.96*e,.19,2*e);
    const shift=round%3===1&&bar%36<4?12:0;
    for(let j=1;j<line.length;j+=2){
      const at=line[j],pitch=line[j+1]+shift,hold=(line[j+2]??6.7)-at;
      let onset=time+e*at+.018+.018*rand();
      let volume=(j===1?.67:.55)*hush*(.91+.098*Math.sin(bar*.53));
      note(pitch,onset,volume,(hold+.57)*e);
      if((round+bar)%4===1&&pitch>67&&j===1)note(pitch-12,onset+.026,.174,hold*e)
    }
    if(round%2&&bar%4===3)note(v[2]+12,time+4.47*e,.19,2.9*e);
    sustainChords(v,time,e*6,airChord)
    afterDark(v,time,e,Math.min(1,.81*dusk+.29*airChord+.21*rainLevel))
    bar++;return e*6
  }
  function wash(){
    const ir=buffer(2.84,2,ac.sampleRate);
    for(let c=0;c<2;c++){
      let out=ir.getChannelData(c),n=0;
      for(let i=0;i<out.length;i++){
        const t=i/ac.sampleRate;
        n=.56*n+.44*(rand()*2-1);
        if(t>.021)out[i]=n*Math.exp(-t*2.44)*Math.min(1,(t-.021)*94)
      }
    }
    return ir
  }
  function shore(to){
    let loop=ac.createBufferSource(),noise=buffer(8.41,2);
    for(let c=0;c<2;c++){
      let out=noise.getChannelData(c);
      for(let i=0;i<out.length;i++)out[i]=2*rand()-1
    }
    loop.buffer=noise;loop.loop=true;loop.connect(to);loop.start()
  }
  function rail(){
    let sample=buffer(.31),out=sample.getChannelData(0);
    for(const [f,a,d] of [[83,.28,.068],[153,.24,.039],[351,.14,.03],[701,.065,.015],[1195,.043,.011]])
      partial(out,f,a,d);
    let n=0;
    for(let i=0;i<out.length;i++){
      let t=i/rate;n=.7*n+.3*(rand()*2-1);
      out[i]=(out[i]+n*.33*Math.exp(-77*t))*Math.min(1,412*t)
    }
    return sample
  }
  function knock(time,gain){
    const s=ac.createBufferSource();s.buffer=joint;
    s.playbackRate.value=.88+.13*rand()+.028*speed;
    s.connect(bus(wheels,gain));s.start(time)
  }
  // The wildlife has its own random stream so it never changes the piano.
  let seaSeed=0x4604, wildlife, foam, spout, song;
  const seaRand=()=>((seaSeed=Math.imul(1664525,seaSeed)+1013904223>>>0)/4294967296);
  const events=new Set();
  function spray(breath=false){
    const sample=buffer(breath?2.74:1.17),out=sample.getChannelData(0);
    let bass=0,mid=0,hiss=0,flutter=0,peak=.001;
    // A short low slap opens into the foam hiss. The whale's exhalation
    // instead swells and breaks apart as the plume disperses.
    for(let i=0;i<out.length;i++){
      const t=i/rate,v=2*seaRand()-1;
      bass+=.043*(v-bass);mid+=.182*(v-mid);hiss+=.53*(v-hiss);
      flutter+=.0028*(2*seaRand()-1-flutter);
      let lift=breath?1-Math.exp(-t*12):1-Math.exp(-t*55);
      let body=breath?Math.exp(-t*1.29):Math.exp(-t*8.3);
      let plume=breath?Math.exp(-t*.6-Math.max(0,t-1.19)*2.25):Math.exp(-t*3.86);
      out[i]=lift*(bass*1.87*body+((mid-bass)*.81+(hiss-mid)*.39)*plume)*(1+flutter*3.3)
    }
    // Staggered, upward-bending resonances of bubbles of different sizes.
    for(let j=0;j<(breath?21:72);j++){
      let start=Math.floor(rate*(breath?1.13+.94*seaRand():.039+.66*seaRand()**2));
      let hz=204+seaRand()**1.65*875,phase=0,amplitude=(.042+.092*seaRand())*(breath?.24:1);
      let d=.019+.018*seaRand();
      for(let k=0;k<rate*d*5&&k+start<out.length;k++){
        let u=k/(rate*d);
        phase+=2*PI*hz*(1+.084*u)/rate;
        out[start+k]+=Math.sin(phase)*amplitude*Math.min(1,u*14)*Math.exp(-u)
      }
    }
    for(let i=0;i<out.length;i++)peak=Math.max(peak,Math.abs(out[i]));
    for(let i=0;i<out.length;i++)out[i]*=Math.min(1,(out.length-i)/860)/peak;
    return sample
  }
  function lowCall(){
    const sample=buffer(4.85),out=sample.getChannelData(0);
    let phase=0,noise=0;
    for(let i=0;i<out.length;i++){
      let t=i/rate,u=i/out.length;
      const swell=Math.sin(PI*u)**1.7;
      // Resolve gently onto A2, then let the pitch fall with the tail.
      let f=110-11*Math.exp(-t*1.68)-13*u**6+.31*Math.sin(4.3*t)+.19*Math.sin(11.8*t);
      phase+=2*PI*f/rate;
      noise+=.075*(2*seaRand()-1-noise);
      let core=.52*Math.sin(phase)+(.31+.103*Math.sin(t*1.23))*Math.sin(phase*2+.43);
      out[i]=swell*(core+.12*Math.sin(phase*3+.73*t)+.061*Math.sin(phase*4)+noise*.2)
    }
    return sample
  }
  function soundAt(buffer,gain,pan,pitch){
    let src=ac.createBufferSource(),pos=ac.createStereoPanner(),level=bus(pos,gain);
    src.buffer=buffer;src.playbackRate.value=pitch;pos.pan.value=pan;
    src.connect(level);pos.connect(wildlife);
    const event={src,level};events.add(event);
    src.onended=()=>events.delete(event);
    src.start(ac.currentTime)
  }
  let listener,grounds=[]
  // Contact calls follow the birds themselves. Each phrase has its own
  // breath and pitch curve. Soft flutters keep the second note from looping.
  let flightCall,bladeFoley
  function wingSound(){
    const clip=buffer(1.82),out=clip.getChannelData(0)
    let seed=3129
    for(const [start,d,pitch,end,level] of [[.01,.506,867,616,.61],[.693,.281,933,796,.43],[1.046,.496,776,641,.31]]){
      let phase=0,wind=0
      for(let k=0;k<d*rate;k++){
        const t=k/rate,u=t/d
        seed=Math.imul(1664525,seed)+1013904223>>>0
        wind+=.341*((seed/2147483648-1)-wind)
        const f=pitch+(end-pitch)*u+128*Math.sin(PI*(u+.103))+17*Math.sin(37*t)+24*wind
        phase+=2*PI*f/rate
        const pressure=Math.min(1,17*u)*Math.pow(Math.max(0,1-u*u),1.66)*level
        const signal=.39*Math.sin(phase)+.249*Math.sin(2*phase-.35)+.137*Math.sin(3*phase+.12)+.074*Math.sin(4*phase)+.043*Math.sin(5*phase)
        out[Math.floor(start*rate)+k]+=pressure*(signal*(.83+.105*Math.sin(79*t)+wind*.18)+.145*wind)
      }
    }
    return clip
  }
  function bladeNoise(){
    const clip=buffer(.284),out=clip.getChannelData(0)
    let seed=91801,low=0,v=0
    for(let i=0;i<out.length;i++){
      seed=Math.imul(1664525,seed)+1013904223>>>0
      const q=i/rate,wind=seed/2147483648-1
      low+=.094*(wind-low);v+=.471*(wind-v)
      const amp=Math.exp(-18*q)*Math.min(1,440*q)*(1.-i/out.length)
      out[i]=amp*(.533*(v-low)+.108*Math.sin(2*PI*q*(478-790*q))+.124*Math.sin(2*PI*q*(114-83*q)))
    }
    return clip
  }
  const ranges={up:86,down:110,spout:225,dive:245,song:395,gull:157}
  function call(name,point,gain){
    const eye=listener.position,dx=point.x-eye.x,dy=point.y-eye.y,dz=point.z-eye.z
    const d=Math.sqrt(dx*dx+dy*dy+dz*dz),r=ranges[name]
    if(d>=r)return
    const right=listener.matrixWorld.elements
    const pan=(dx*right[0]+dy*right[1]+dz*right[2])/(d+1)
    const volume=gain*Math.min(1,1.35*(1-d/r)**2)
    if(name==='gull'&&!diving)soundAt(flightCall,.068*volume*(1-.68*rainLevel),pan,1.+.097*Math.sin(dx*.1+dy))
    if(name==='up')soundAt(foam,.063*volume,pan,1.04+.14*seaRand())
    if(name==='down')soundAt(foam,.117*volume,pan,.8+.21*seaRand())
    if(name==='song')soundAt(song,.060*volume,pan,.978+.041*seaRand())
    if(name==='spout')soundAt(spout,.116*volume,pan,.94+.045*seaRand())
    if(name==='dive')soundAt(foam,.123*volume,pan,.455+.04*seaRand())
  }
  function encounters(prev,t){
    if(!(t>prev)||t-prev>.3)return;
    for(const ground of grounds)ground.sounds(prev,t,call)
    if(voice==='bus'&&rainLevel>.25&&Math.floor(prev*4.104/PI)!==Math.floor(t*4.104/PI))
      soundAt(bladeFoley,.041*rainLevel,.198,.82+.229*Math.cos(t*4.104))
  }
  // Low, quiet propulsion tones. Drive is supplied by the same pose used
  // for the animated wheels and rotors, including spin-down on the pad.
  let voice='',power=0,bed,hum,airflow,buzz,depth
  const tuning={
    road:[48,46,.030,.10,2.54,.024],
    cab:[51,42,.017,.025,2.54,.011],
    rescue:[36,44,.024,.29,8.42,.038],
    glide:[55,58,.014,.067,4.1,.019],
    bus:[46,57,.022,.029,2.81,.019],
    ferry:[42,31,.034,.106,6.48,.055],
    ferryRoom:[44,32,.022,.084,6.48,.024],
    mail:[48,38,.018,.198,5.14,.017]
  }
  function engine(){
    bed=bus(master,0)
    hum=[1,1.007,2.012,3.009].map((ratio,j)=>{
      const tone=ac.createOscillator()
      tone.frequency.value=61*ratio
      tone.connect(bus(bed,[.73,.31,.45,.22][j]));tone.start()
      return [tone,ratio]
    })
    airflow=bus(master,0)
    shore(cutoff(cutoff(airflow,'highpass',96),'lowpass',555,.74))
    buzz=ac.createOscillator();depth=ac.createGain()
    buzz.frequency.value=6;depth.gain.value=0
    buzz.connect(depth);depth.connect(bed.gain);buzz.start()
  }
  function mixDrive(at){
    const [base,rise,gain,flutter,hz,wind]=tuning[voice]||[42,7,0,0,1,0]
    const v=Math.sqrt(power),amp=gain*v
    for(const [osc,r] of hum)at(osc.frequency,(base+rise*power)*r,.19)
    at(bed.gain,amp,.18)
    at(airflow.gain,wind*power,.23)
    at(depth.gain,flutter*amp,.17)
    at(buzz.frequency,hz*(.38+.62*power),.23)
  }
  function tick(){
    if(!enabled||paused||!ac)return;
    let now=ac.currentTime;
    if(nextBar<now-.08)nextBar=now+.063;
    if(nextBar<now+.25)nextBar+=measure(Math.max(now+.02,nextBar));
    let gap=.82/Math.max(.21,speed*running);
    if(nextJoint<now-.08||nextJoint>now+.23+gap)nextJoint=now+.042;
    while(nextJoint<now+.22){
      knock(nextJoint,beat%2===0?.85:.63);knock(nextJoint+gap*.183,.49+.14*rand());
      beat++;nextJoint+=gap
    }
    const at=(param,value,delay=.26)=>param.setTargetAtTime(value,now,delay);
    mixDrive(at)
    const lower=mode===6,urban=mode===7,inside=['bus','ferryRoom','cab'].includes(voice)
    const stern=voice==='ferry',height=listener?.position.y||0
    const openSea=mode===3&&voice===''?Math.max(.21,Math.min(1,1-(height-5)*.011)):1
    at(broadband.frequency,diving?920:19400,.23)
    at(drip.gain,diving||lower?0:rainLevel*(mode===1||inside?.014:.047),.32)
    at(tideNoise.gain,diving?.106:0,.44)
    if(diving&&now>=nextBubble){
      nextBubble=now+1.1+rand()*4.16
      for(let j=0;j<3;j++){
        const when=now+j*(.106+rand()*.089),tone=ac.createOscillator(),amp=bus(master,0)
        const hz=340+rand()*450
        tone.type='sine';tone.frequency.setValueAtTime(hz,when)
        tone.frequency.exponentialRampToValueAtTime(hz*1.53,when+.062)
        amp.gain.setValueAtTime(.0001,when);amp.gain.linearRampToValueAtTime(.009,when+.011);amp.gain.exponentialRampToValueAtTime(.0001,when+.115)
        tone.connect(amp);tone.start(when);tone.stop(when+.118)
      }
    }
    const rise=1+.31*Math.sin(.75*sceneTime)+.23*Math.sin(1.42*sceneTime+.76);
    at(surf.gain,diving?.008:lower?0:(urban?.009:inside?.015:stern?.073+.051*power:mode===1?.024:.066)*rise*openSea);
    at(air.gain,lower?.007:(urban?.024:inside?.035:mode===1?.081:.055)*(.68+.32*Math.sqrt(speed)));
    at(wildlife.gain,lower||urban?0:inside?.48:([1,.41,.73,1.04][mode]||.72),.18);
    at(wheels.gain,(urban?.047:([.069,.106,.046][mode]||0))*Math.sqrt(running),.18);
    at(filter.frequency,lower?2230:5950-2480*dusk,.66);
    at(piano.gain,lower?.496:.63,.38);
    at(reverb.gain,diving?.51:lower?.72:.22+.081*dusk,.53)
  }
  function init(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return false;
    ac=new Audio();broadband=cutoff(ac.destination,'lowpass',19400);master=bus(broadband,0);
    tideNoise=bus(master,0);drip=bus(master,0);
    shore(cutoff(cutoff(tideNoise,'highpass',59),'lowpass',192,2.9))
    shore(cutoff(cutoff(drip,'highpass',1270),'lowpass',6850,.85))
    filter=cutoff(master,'lowpass',5650);piano=bus(filter,.63);
    let hall=ac.createConvolver();hall.buffer=wash();
    reverb=bus(hall,.245);piano.connect(reverb);hall.connect(master);
    wildlife=bus(cutoff(master,'lowpass',3280,.52),1);
    wildlife.connect(bus(hall,.185));
    foam=spray();spout=spray(true);song=lowCall();flightCall=wingSound();bladeFoley=bladeNoise();
    air=bus(master,.054);surf=bus(master,.051);
    shore(cutoff(cutoff(air,'highpass',48),'lowpass',231,.86));
    shore(cutoff(cutoff(surf,'highpass',282),'lowpass',1680,.72));
    wheels=bus(cutoff(master,'lowpass',1480),.072);joint=rail();
    engine()
    nextBar=ac.currentTime+.16;nextJoint=ac.currentTime+.042;return true
  }
  function resetCalls(){
    for(const {src,level} of events){
      level.gain.setTargetAtTime(0,ac.currentTime,.009);
      src.stop(ac.currentTime+.055)
    }
    events.clear()
  }
  function sync(){
    if(!ac)return;
    clearTimeout(suspendTimer);clearInterval(timer);
    const play=enabled&&!paused;
    if(enabled)ac.resume().catch(()=>{});
    if(!enabled){
      // A muted train keeps travelling. Don't replay its old encounters
      // when the audio context wakes up at another point on the route.
      resetCalls()
    }
    master.gain.setTargetAtTime(play?.84:0,ac.currentTime,play?.11:.023);
    if(play){tick();timer=setInterval(tick,96)}
    else suspendTimer=setTimeout(()=>{
      if(!enabled||paused)ac.suspend().catch(()=>{})
    },155)
  }
  return {
    water(rain,submerged){rainLevel=rain;diving=submerged},
    chords(amount){airChord=amount},
    vehicle(id='',level=0){
      voice=id;power=Number.isFinite(level)?Math.max(0,Math.min(level,1)):0
    },
    tap(up=false){
      if(!enabled||paused||!ac)return
      const now=ac.currentTime,source=ac.createBufferSource()
      source.buffer=joint;source.playbackRate.value=up?1.49:.82
      source.connect(bus(filter,.062));source.start(now+.018)
    },
    toggle(){
      try{if(!ac&&!init())return false;enabled=!enabled;sync();return enabled}
      catch{enabled=false;return false}
    },
    listen(cam,...sources){listener=cam;grounds=sources},
    chime(id=0,up=true){
      if(!enabled||paused||!ac)return
      const pitch=[62,69,74,78,81,83,86,88][id%8]
      for(let j=0;j<3;j++){
        const f=440*Math.pow(2,(pitch-69)/12)*[1,2.002,3.007][j]
        const osc=ac.createOscillator(),amp=bus(piano,0),when=ac.currentTime+.02+.057*j
        osc.frequency.setValueAtTime(f*(up?.991:1.019),when)
        osc.frequency.exponentialRampToValueAtTime(f,when+.25)
        osc.connect(amp);amp.gain.setValueAtTime(.0001,when)
        amp.gain.exponentialRampToValueAtTime([.061,.024,.009][j],when+.064)
        amp.gain.exponentialRampToValueAtTime(.0001,when+2.75-.41*j)
        osc.start(when);osc.stop(when+3.1)
      }
    },
    arrival(force=false){
      if(!enabled||paused||!ac||mode>=3&&!force)return
      let when=ac.currentTime+.03
      for(let hz of [880,1174.66,1318.51,987.77]){
        const bell=ac.createOscillator(),amp=bus(filter,0)
        bell.frequency.value=hz;bell.connect(amp)
        amp.gain.setValueAtTime(.0001,when)
        amp.gain.exponentialRampToValueAtTime(.029,when+.019)
        amp.gain.exponentialRampToValueAtTime(.0001,when+1.46)
        bell.start(when);bell.stop(when+1.52);when+=.21
      }
    },
    relocated(){if(ac)resetCalls()},
    update(t,rate,view,hold,k,moving=1){
      running=moving;
      const prev=sceneTime;
      speed=rate||1;mode=view;dusk=k||0;sceneTime=t;
      if(paused!==!!hold){paused=!!hold;sync()}
      if(enabled&&!paused&&ac&&mode<6)encounters(prev,t)
    }
  }
}
