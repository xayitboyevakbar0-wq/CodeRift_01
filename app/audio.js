import {settings} from './settings.js'
// Short, non-tonal transients. The low body falls away before it can ring.
// All PCM is built once per audio context, never in the input handler.
const cache=new WeakMap()
function bank(ctx){
 if(cache.has(ctx))return cache.get(ctx)
 const rate=ctx.sampleRate,out={}
 function make(name,len,depth,brightness,body,crack,tail=0){
  const b=ctx.createBuffer(1,Math.ceil(rate*len),rate),pcm=b.getChannelData(0)
  let low=0,mid=0,slow=0,peak=.01
  const alpha=1-Math.exp(-6.283*brightness/rate)
  for(let i=0;i<pcm.length;i++){
   const t=i/rate,u=i/pcm.length,v=Math.random()*2-1
   slow+=(v-slow)*.012
   low+=(v-low)*.064
   mid+=(v-mid)*alpha
   const punch=Math.sin(6.283*depth*(t+.005*(1-Math.exp(-170*t))))*Math.exp(-t*60)
   const attack=(v-mid)*crack*Math.exp(-t*340)
   const texture=(mid*1.35+low*.64)*Math.exp(-6.8*u)
   const echo=(slow*3.3+low*.47)*tail*Math.exp(-3.2*u)
   const a=Math.tanh(attack+texture+echo+punch*body)*Math.min(1,t*5000)*(1-u)
   pcm[i]=a;peak=Math.max(peak,Math.abs(a))
  }
  for(let i=0;i<pcm.length;i++)pcm[i]*=.91/peak
  out[name]=b
 }
 make('armor',.125,128,1350,.7,.42)
 make('wall',.145,92,2150,.28,.8)
 make('floor',.12,96,720,.23,.19)
 make('base',.235,75,950,.48,.34,.45)
 make('shield',.16,118,1260,.22,.26,.31)
 make('incoming',.21,64,600,.85,.22,.4)
 make('heavy',.64,49,1080,1,.56,1.68)
 make('distant',.32,74,660,.67,.26,1.02)
 make('switch',.093,131,1720,.14,.47)
 make('latch',.076,117,2400,.11,.48)
 make('slide',.155,83,840,.14,.08)
 make('step',.143,79,490,.38,.03,.03)
 make('sole',.101,91,1080,.04,.05)
 make('jump',.18,80,700,.1,.03,.14)
 make('land',.265,67,550,.51,.13,.23)
 make('boost',.69,68,1200,.19,.04,1.1)
 make('0',.41,88,3070,.96,1.16,1.38)
 make('1',.30,112,1710,.67,.68,.8)
 make('2',.71,53,3200,1.15,1.41,1.96)
 make('3',.47,75,3540,1.02,1.25,1.04)
 make('4',.21,127,2470,.63,.72,.55)
 cache.set(ctx,out);return out
}
export function synth(ctx){
 if(!ctx)return {play(){},shot(){},impact(){},mix(){},stop(){}}
 const bus=ctx.createGain(),samples=bank(ctx)
 bus.gain.value=0
 const limiter=ctx.createDynamicsCompressor?.()
 if(limiter){
  limiter.threshold.value=-12;limiter.knee.value=7;limiter.ratio.value=7
  limiter.attack.value=.002;limiter.release.value=.11
  bus.connect(limiter);limiter.connect(ctx.destination)
 }else bus.connect(ctx.destination)
 const wind=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),air=ctx.createGain()
 wind.buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
 const ch=wind.buffer.getChannelData(0)
 for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1
 wind.loop=true;wind.connect(filter);filter.connect(air);air.connect(bus)
 air.gain.value=0;wind.start()
 function emit(name,vol,pan=0,delay=0,variation=.05){
  if(vol<.008)return
  const src=ctx.createBufferSource(),gain=ctx.createGain()
  src.buffer=samples[name]||samples.wall
  src.playbackRate.value=1+(2*Math.random()-1)*variation
  gain.gain.value=vol;src.connect(gain)
  if(pan&&ctx.createStereoPanner){
   const node=ctx.createStereoPanner()
   node.pan.value=Math.max(-1,Math.min(1,pan));gain.connect(node);node.connect(bus)
  }else gain.connect(bus)
  src.start(ctx.currentTime+delay)
 }
 let foot=1
 function play(kind,power=1,pan=0){
  switch(kind){
   case 'switch':emit('switch',.21);emit('latch',.11,0,.069);break
   case 'reload':emit('switch',.28);emit('slide',.19,0,.2);emit('latch',.29,0,.49);emit('switch',.17,0,.57);break
   case 'step':foot*=-1;emit('step',.24,foot*.12,0,.12);emit('sole',.1,foot*.12,.04,.13);break
   case 'land':emit('land',.33);emit('sole',.19,-.12,.067);break
   case 'jump':emit('jump',.16);break
   case 'boost':emit('boost',.34);break
   case 'heavy':emit('heavy',.4*power,pan);break
   case 'distant':emit('distant',.21*power,pan);break
  }
 }
 let prev=-1,lastAir=-1
 return {play,shot(index){emit(index,[.79,.63,.91,.82,.55][index],0,0,.036)},
  impact(material,volume,pan){emit(material,.76*volume,pan,0,.09)},
  mix(on,flight,speed){
   const t=ctx.currentTime,g=on?.74*settings.effects/100:0
   if(g!==prev){bus.gain.setTargetAtTime(g,t,.015);prev=g}
   if(t-lastAir>.075){
    filter.frequency.setTargetAtTime(310+speed*35,t,.085)
    air.gain.setTargetAtTime(flight?.135+speed*.002:0,t,.1);lastAir=t
   }
  },
  stop(){wind.stop();bus.disconnect();limiter?.disconnect()}}
}
