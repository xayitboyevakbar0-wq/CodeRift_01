import assert from 'node:assert/strict'
import {WALK,RUN,clean,move} from '../app/field.js'
import {createGame,start,advance,member} from '../app/match.js'
import {movementLog,prediction} from '../app/prediction.js'

const flat={solids:[]}
const origin=()=>({x:0,z:0,y:0,vy:0,pose:0,fly:0,speed:0})
const forward={yaw:0,pitch:0,f:1,s:0,run:true}
const walking={...forward,run:false},idle={...walking,f:0}
const near=(n,v,d=1e-6)=>assert(Math.abs(n-v)<d,n+' vs '+v)
const length=p=>Math.hypot(p.x,p.z)
for(const hz of [10,20,30,60,90,120,144]){
 const player=origin(),other=origin()
 for(let i=0;i<hz;i++){
  move(player,forward,1/hz,flat)
  move(other,{...forward,s:1},1/hz,flat)
  assert(player.speed<=RUN+1e-7&&other.speed<=RUN+1e-7)
 }
 near(length(player),RUN-(RUN-WALK)*.1)
 near(length(other),length(player))
 for(let i=0;i<hz;i++)move(player,walking,1/hz,flat)
 near(player.speed,WALK)
 near(length(player),RUN+WALK)
 move(player,idle,1/hz,flat)
 near(player.speed,0)
}
console.log('Walk, ramp, sprint, diagonals, release: 10–144 Hz')
const play=()=>{
 const g=createGame(2)
 g.seats[0]=member('a','Nova',0,[]);start(g,0)
 const u=g.units[0],z=u.z
 const log=movementLog()
 log.record(idle,0)
 function step(o,now){
  const packet=clean(clean({...o,motion:log.packet(o,now)}))
  advance(g,{a:{...packet,received:now}},now)
  return z-u.z
 }
 return {u,z,step,log}
}
// A new run key after a long idle must not consume the previous idle ticks.
for(const gap of [200,500,600,700,900]){
 const {step,log}=play()
 log.record(forward,gap-10)
 const first=step(forward,gap)
 near(first,.05,.011)
 const atCruise=step(forward,gap+200)
 near(atCruise,1.388,.025)
 log.record(idle,gap+210)
 const stop=step(idle,gap+700)
 near(stop-atCruise,.078,.015)
 near(step(idle,gap+900),stop)
 console.log(gap+' ms gap: first move '+first.toFixed(2)+' · cruise '+atCruise.toFixed(2)+' · stopped '+stop.toFixed(2))
}
{
 const {step,log}=play()
 log.record(walking,0)
 log.record(forward,440)
 near(step(forward,600),.6*WALK+.16*.16*(RUN-WALK)/.4,.03)
}
{
 const log=movementLog()
 log.record(idle,0);log.record(forward,100)
 const input={...clean({...forward,motion:log.packet(forward,200)}),received:200}
 const future=origin()
 move(future,input,.1,flat,300)
 near(-future.z,WALK*.1+.025*(RUN-WALK))
}
// While sprinting on a long straight, a delayed reply is compared to the
// frame that produced it. A 600 ms return delay must never pull us back.
{
 const hero=origin(),pred=prediction()
 pred.reset(0)
 for(let i=1;i<=180;i++){
  const before=hero.z,t=i/60
  move(hero,forward,1/60,flat)
  pred.travel(t*1000,0,hero.z-before)
  if(i>=60&&i%12===0){
   const then=t-.6
   pred.sync(hero,{x:0,z:-(then*RUN-(RUN-WALK)*.1)},1000*then)
  }
  pred.correct(hero,flat,1/60)
  assert(before-hero.z>0)
  assert(before-hero.z<=RUN/60+.0001)
 }
 near(-hero.z,3*RUN-(RUN-WALK)*.1)
}
// An outlier several metres away must be corrected over frames, never
// instantly and never through the front of a solid crate.
{
 const hero=origin(),pred=prediction(),target={x:0,z:-8}
 pred.reset(0);pred.sync(hero,target,0);near(hero.z,0)
 const wall={solids:[{x:0,z:-3,w:2,d:.6,h:2}]}
 for(let i=0;i<150;i++){
  const z=hero.z
  pred.correct(hero,wall,1/60)
  assert(Math.abs(hero.z-z)<=5/60+1e-8)
  assert(hero.z>=-2.04)
 }
 for(let i=0;i<240;i++)pred.correct(hero,flat,1/60)
 near(hero.z,target.z,.01)
}
assert.equal(clean({motion:Array(100).fill([100,0,2,1,0])}).motion.length,12)
assert.equal(clean({motion:[{},null,0]}).motion.length,0)
console.log('Delayed response, bounded corrections, walls, packet limits OK')
