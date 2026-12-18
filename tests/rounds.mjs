import assert from 'node:assert/strict'
import {createGame,start,advance,stateFor,member} from '../app/match.js'
import {clean,field} from '../app/field.js'
import {point,botShot,trace} from '../app/flight.js'
import {tracers} from '../app/tracers.js'
import {synth} from '../app/audio.js'
const setup=(x=0,z=9,t=-9)=>{
 let g=createGame(2)
 g.seats[0]=member('p','A',0,[])
 g.seats[4]=member('b','B',0,[])
 start(g,0)
 for(const u of g.units)u.hp=0
 const a=g.units[0],b=g.units[4]
 Object.assign(a,{x,z,hp:125,inv:0,wait:0})
 Object.assign(b,{x,z:t,hp:125,inv:0,wait:0})
 const step=(n=1,input={},target={})=>advance(g,{p:clean(input),b:clean(target)},g.time+n*100)
 return {g,a,b,step,state:(since)=>structuredClone(stateFor(g,'p','ABCDEF',0,since))}
}
{
 const {g,b,step,state}=setup()
 delete g.flights
 step(1,{shoot:true})
 assert.equal(b.hp,125)
 assert.equal(g.flights.length,1)
 const p=g.flights[0]
 assert(point(p,.16).y<point(p,.08).y)
 const incoming=state()
 step(1)
 assert.equal(b.hp,109)
 assert.equal(g.events[0][9],'armor')
 assert.equal(g.events[0][10],p.id)
 assert.equal(g.flights.length,0)
 const final=state()
 assert.equal(state(g.events[0][0]).events.length,0)
 const rounds=tracers(incoming)
 let ended=0,last
 for(let i=1;i<=60;i++){
  if(i>=9)rounds.update(final,i/60)
  rounds.step(i/60,1/60,s=>s,(s,a,b)=>last=b,s=>{ended++;assert.equal(s.end.victim,4)})
 }
 assert.equal(ended,1)
 assert.equal(last.z,g.events[0][5])
 console.log('Delayed arrival, airborne curve, single damage, repeating snapshots OK')
}
{
 const {g,b,step,state}=setup(0,6,1)
 const rounds=tracers(state())
 step(6,{shoot:true})
 assert.equal(b.hp,29)
 const times=[]
 for(let i=0;i<60;i++){
  rounds.update(state(),i/60)
  rounds.step(i/60,1/60,s=>s,()=>{},s=>times.push(i))
 }
 assert.equal(times.length,6)
 assert(times.every((n,i)=>!i||n-times[i-1]>=4))
 assert.equal(new Set(g.events.map(e=>e[10])).size,6)
 console.log('6 shots per packet, impact frames',times)
}
{
 const {g,b,step}=setup()
 step(1,{shoot:true},{s:1,run:true})
 step(4,{}, {s:1,run:true})
 assert.equal(b.hp,125)
 assert(!g.events.some(e=>e[8]===b.id))
 console.log('Dodge OK')
}
{
 const {g,b,step}=setup(-9.5,22,10)
 step(3,{shoot:true})
 assert.equal(g.events.length,3)
 assert(g.events.every(e=>e[9]==='wall'&&e[5]===17.96&&e[6]===0))
 assert.equal(b.hp,125)
 console.log('Cover stops shots, contact at exact front face OK')
}
{
 const {g,b,step}=setup(8.85,-24)
 b.hp=0;step(1,{shoot:true})
 assert.equal(g.bases[1].hp[0],315)
 assert.equal(g.events[0][9],'base')
}
{
 const {g,b,step}=setup(0,-24)
 b.hp=0;step(1,{shoot:true});step(2)
 assert.equal(g.bases[1].hp[4],400)
 assert.equal(g.events[0][9],'base')
 assert.equal(g.events[0][6],0)
 console.log('Base HP and protected core OK')
}
{
 const {g,b,step}=setup()
 b.inv=10;step(1,{shoot:true});step()
 assert.equal(g.events[0][9],'shield')
 assert.equal(b.hp,125)
 step(1,{shoot:true,pitch:-.87});assert.equal(g.events.at(-1)[9],'floor')
 step(1,{shoot:true,pitch:1.2});step(6);assert.equal(g.events.at(-1)[9],'air')
 console.log('Spawn shield, ground, sky expiration OK')
}
{
 for(let kind of ['tank','jet','bot']){
  const {g,a,b,step}=setup()
  botShot(g,b,a,false,kind,false)
  g.flights[0].born++
  step(5)
  assert.equal(g.events[0][8],a.id)
  assert.equal(a.hp,125-({tank:27,jet:19,bot:6}[kind]))
 }
 console.log('Tank, jet and infantry damage OK')
}
{
 const plays=[]
 const node=()=>({connect(){},gain:{setTargetAtTime(){}},frequency:{setTargetAtTime(){}},playbackRate:{},pan:{},start(){if(this.buffer&&!this.loop)plays.push(this.buffer.data)},stop(){},disconnect(){}})
 const ctx={currentTime:0,sampleRate:44100,createOscillator:node,createGain:node,createBufferSource:node,createStereoPanner:node,createBiquadFilter:node,createBuffer(_,n){return {data:new Float32Array(n),getChannelData(){return this.data}}}}
 const audio=synth(ctx)
 for(let k of ['wall','floor','shield','incoming','base','armor','armor'])audio.impact(k,.63,.7)
 assert.equal(plays.length,7)
 assert.equal(new Set(plays).size,6)
 const rms=plays.map(p=>Math.sqrt(p.reduce((x,s)=>x+s*s,0)/p.length))
 assert(rms.every(n=>n>.01&&n<.4))
 console.log('7 distinct playback voices, PCM RMS by material',rms.map(n=>n.toFixed(3)))
 audio.stop()
}
{
 const g=createGame(4)
 for(let i=0;i<16;i++)g.seats[i]=member('s'+i,'Test',0,[])
 start(g,0)
 const orders=Object.fromEntries(g.seats.map((m,i)=>[m.id,clean({yaw:g.units[i].yaw,shoot:true})]))
 const finished=new Set(),done=new Set()
 const tracer=tracers({events:[]})
 let cursor=0,sz=0,peak=0,clock=0
 for(let k=1;k<=140;k++){
  advance(g,k<=125?orders:{},k*250)
  const s=stateFor(g,'s0','ABCDEF',k,cursor)
  for(const e of s.events)if(e[9]&&e[9]!=='air')finished.add(e[10])
  tracer.update(s,clock);cursor=tracer.cursor()
  for(let i=0;i<15;i++)tracer.step(clock+=1/60,1/60,s=>s,()=>{},s=>{
   if(s.kind!=='power'){assert(!done.has(s.id));done.add(s.id)}
  })
  sz+=JSON.stringify(s).length
  peak=Math.max(peak,JSON.stringify(g).length)
 }
 for(let i=0;i<180;i++)tracer.step(clock+=1/60,1/60,s=>s,()=>{},s=>{if(s.kind!=='power')done.add(s.id)})
 assert.deepEqual(done,finished)
 console.log('4 team load, all impacts rendered once:',done.size,'average packet bytes',Math.round(sz/140),'peak match bytes',peak)
}
