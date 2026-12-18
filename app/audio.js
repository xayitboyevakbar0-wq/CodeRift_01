export function synth(ctx){
 if(!ctx)return {play(){},shot(){},impact(){},mix(){},stop(){}}
 const bus=ctx.createGain(),noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),buf=noise.getChannelData(0)
 for(let i=0;i<buf.length;i++)buf[i]=Math.random()*2-1
 bus.gain.value=.7
 const limiter=ctx.createDynamicsCompressor?.()
 if(limiter){
  limiter.threshold.value=-10;limiter.knee.value=6;limiter.ratio.value=9
  limiter.attack.value=.002;limiter.release.value=.09
  bus.connect(limiter);limiter.connect(ctx.destination)
 }else bus.connect(ctx.destination)
 function voice(hz,to,dur,vol,wave='sine',offset=0){
  const now=ctx.currentTime+offset,amp=ctx.createGain()
  let src,node
  if(wave==='air'){
   src=ctx.createBufferSource();src.buffer=noise;src.loop=true
   node=ctx.createBiquadFilter();node.type='lowpass';node.Q.value=1.35;src.connect(node)
  }else {src=ctx.createOscillator();src.type=wave;node=src}
  node.frequency.setValueAtTime(hz,now);node.frequency.exponentialRampToValueAtTime(to,now+dur)
  amp.gain.setValueAtTime(.0001,now);amp.gain.linearRampToValueAtTime(vol,now+Math.min(.015,dur*.2))
  amp.gain.exponentialRampToValueAtTime(.0001,now+dur)
  node.connect(amp);amp.connect(bus);src.start(now);src.stop(now+dur+.01)
 }
 const wind=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),rotor=ctx.createOscillator(),air=ctx.createGain(),engine=ctx.createGain()
 wind.buffer=noise;wind.loop=true;wind.connect(filter);filter.connect(air);air.connect(bus)
 rotor.type='triangle';rotor.connect(engine);engine.connect(bus)
 air.gain.value=engine.gain.value=0;wind.start();rotor.start()
 const sounds={
 switch:[[1770,320,.085,.15,'air'],[730,377,.092,.065,'triangle',.059],[3650,710,.093,.12,'air',.07]],
 distant:[[343,72,.28,.061,'triangle'],[1590,122,.187,.126,'air']],
 heavy:[[95,31,.7,.25],[2000,130,.63,.38,'air']],
 reload:[[2180,284,.16,.27,'air'],[2150,520,.129,.27,'air',.49],[435,170,.19,.13,'triangle',.64]],
 boot:[[170,2222,.9,.24,'air'],...[0,1,2,3].map(i=>[2500,115,.13,.32,'air',i*.12]),[550,1100,.33,.047,'sine',.52],[1100,1100,.29,.051,'sine',.7]],
 step:[[168,61,.17,.117,'triangle'],[1400,130,.139,.16,'air'],[910,460,.07,.023,'sine',.047]],
 jump:[[85,380,.39,.096,'triangle'],[330,2800,.5,.4,'air']],
 land:[[138,38,.51,.23],[1900,110,.48,.45,'air'],[420,151,.19,.05,'triangle',.079]],
 boost:[[99,58,.9,.23],[5200,250,.94,.5,'air'],[160,850,.76,.055,'triangle']],
 blast:[[1400,165,.352,.12,'triangle'],[172,44,.55,.235],[3900,421,.46,.354,'air']],
 enemy:[[281,63,.63,.047,'sawtooth'],[1800,710,.45,.29,'air']],
 hit:[[110,34,.72,.34],[4000,180,.68,.54,'air'],[540,210,.29,.08,'triangle']],
 lock:[[1100,1440,.17,.048]],
 shield:[[451,962,.41,.066],[890,2030,.42,.06,'sine',.12],[4930,600,.59,.25,'air']]}
 // One short sample per surface. Reuse the PCM, never the playing voice:
 // impacts on the same frame must be able to overlap.
 const samples={}
 function sample(name,low,ring,decay,grit){
  const n=Math.ceil(ctx.sampleRate*decay),b=ctx.createBuffer(1,n,ctx.sampleRate)
  const ch=b.getChannelData(0),tau=2*Math.PI
  let smooth=0
  for(let i=0;i<n;i++){
   const t=i/ctx.sampleRate,u=i/n,attack=Math.min(1,t*2200)
   smooth+=.26*(buf[i]-smooth)
   const thump=Math.sin(tau*low*(t+.009*(1-Math.exp(-100*t))))
   const metal=Math.sin(tau*ring*t)+.53*Math.sin(tau*ring*1.63*t)
   const crack=(buf[i]-smooth)*Math.exp(-240*t)
   ch[i]=attack*(1-u)*(.45*thump*Math.exp(-6*u)+.29*metal*Math.exp(-3.5*u)+grit*smooth*Math.exp(-9*u)+.59*crack)
  }
  samples[name]=b
 }
 sample('armor',169,1430,.17,.65)
 sample('wall',294,2560,.22,.84)
 sample('floor',119,362,.14,1.45)
 sample('base',104,877,.29,.87)
 sample('shield',415,1850,.25,.43)
 sample('incoming',88,527,.26,1.1)
 // Original procedural transients. Build them once, outside the input path.
 const profiles=[[89,.47,.31,932,.83],[122,.32,.15,1270,.57],[58,.76,.42,745,1],[77,.53,.4,1625,.92],[152,.24,.2,2133,.53]]
 const reports=profiles.map(([bass,len,cut,ring])=>{
  const rate=ctx.sampleRate,out=ctx.createBuffer(1,Math.ceil(rate*len),rate),pcm=out.getChannelData(0)
  let low=0,mid=0
  for(let i=0;i<pcm.length;i++){
   const t=i/rate,u=t/len,k=2*Math.PI
   low+=(buf[i]-low)*.058
   mid+=(buf[i]-mid)*cut
   const boom=Math.sin(k*bass*(t+.014*(1-Math.exp(-120*t))))
   const snap=(buf[i]-low)*Math.exp(-350*t)*cut
   const tail=(low*2.35+mid*.63)*Math.exp(-4.7*u)
   const mech=t-.048
   const click=mech>0?(.11*Math.sin(k*ring*mech)+.37*buf[i])*Math.exp(-125*mech):0
   pcm[i]=Math.min(1,t*6900)*(1-u)*Math.tanh(.63*boom*Math.exp(-13*u)+snap+mid*1.62*Math.exp(-17*u)+tail+click)
  }
  return out
 })
 function shot(index){
  const src=ctx.createBufferSource(),gain=ctx.createGain()
  src.buffer=reports[index];src.playbackRate.value=.972+.056*Math.random()
  gain.gain.value=profiles[index][4];src.connect(gain);gain.connect(bus)
  src.start()
 }
 function impact(material,volume,pan){
  const src=ctx.createBufferSource(),gain=ctx.createGain()
  src.buffer=samples[material]||samples.wall
  src.playbackRate.value=.93+.14*Math.random()
  gain.gain.value=volume;src.connect(gain)
  if(ctx.createStereoPanner){
   const node=ctx.createStereoPanner()
   node.pan.value=pan;gain.connect(node);node.connect(bus)
  }else gain.connect(bus)
  src.start()
 }
 function mix(on,flight,speed){
  const t=ctx.currentTime
  bus.gain.setTargetAtTime(on?.74:0,t,.023)
  filter.frequency.setTargetAtTime(280+speed*32,t,.091)
  air.gain.setTargetAtTime(flight?.135+speed*.003:.014+speed*.001,t,.1)
  rotor.frequency.setTargetAtTime(67+speed*3.75,t,.12)
  engine.gain.setTargetAtTime(flight?.058:.002,t,.05)
 }
 return {play(k){for(let a of sounds[k])voice(...a)},shot,impact,mix,stop(){wind.stop();rotor.stop();bus.disconnect();limiter?.disconnect()}}
}
