import assert from 'node:assert/strict'
import {field,clean,inside} from '../app/field.js'
import {createGame,start,advance,member,stateFor,respawn} from '../app/match.js'
import {airClock,airPose} from '../app/air.js'
import {route} from '../app/patrol.js'
import {freePoint,botStart,laneOf,axes,spread} from '../app/tactics.js'

const ids=n=>Array.from({length:n},(_,i)=>i)
let combinations=0
for(const n of [2,3,4]){
 const map=field(n)
 for(const t of ids(n))for(const e of ids(n))if(t!==e)for(const k of [6,9]){
  for(let a=0;a<=k;a++)for(let b=0;b<=k-a;b++){
   const v=[a,b,k-a-b],plan=spread(map,t,e,ids(k),v),actual=[0,0,0]
   for(const [,pt] of plan)actual[laneOf(axes(n,t,e),...pt)]++
   assert.deepEqual(actual,v);combinations++
   for(const [id,[x,z]] of plan)for(const [j,[X,Z]] of plan)if(j!==id)assert(Math.hypot(x-X,z-Z)>5)
  }
 }
 for(const obstacle of map.crates){
  const x=obstacle.x,z=obstacle.z
  let last=freePoint(map,x-9,z)
  const dst=freePoint(map,x+9,z)
  const path=route(map,last,dst)
  assert(path.length)
  for(const point of path){
   for(let k=0;k<=100;k++){
    const t=k/100
    assert(!map.solids.some(w=>inside(point[0]*t+last[0]*(1-t),point[1]*t+last[1]*(1-t),w,.36)))
   }
   last=point
  }
  assert.deepEqual(last,dst)
 }
}
console.log('Valid lane counts:',combinations,'· all crate crossings clear')
const testMatch=()=>{
 const g=createGame(2)
 for(const i of [0,1,4])g.seats[i]=member('p'+i,'Test'+i,0,[])
 start(g,0)
 for(const u of g.units)u.inv=10000
 return g
}
const orders=Array.from({length:9},(_,i)=>i<6?[...freePoint(field(2),-24+i*8,-12),-1]:null)
const packet=(id,items)=>clean(clean({plan:{id,items}}))
const g=testMatch(),map=field(2),first=botStart(2,0)
function step(n,commands){for(let i=0;i<n;i++)advance(g,commands,g.time+100)}
step(1,{p1:packet(100,orders)})
assert.equal(g.plans,undefined)
step(1,{p0:packet(101,orders)})
assert.deepEqual(g.plans[0],orders)
const view=i=>stateFor(g,'p'+i,'ABCDEF',1)
assert.equal(view(0).mine.planAck,101)
assert.deepEqual(view(0).mine.orders,orders)
assert(!view(1).mine.orders)
assert(!view(4).mine.orders.some(Boolean))
assert(!packet(88,[[0,0,2]]).plan)
assert(!packet(88,Array(9).fill([Infinity,0,1])).plan)
const reached=new Set()
for(let k=0;k<180;k++){
 step(1,{p0:packet(101,orders)})
 for(const i of ids(6)){
  const u=g.units[first+i]
  assert(!map.solids.some(w=>inside(u.x,u.z,w,.36)))
  if(u.reached&&!reached.has(i))reached.add(i)
 }
}
assert.equal(reached.size,6)
for(const i of ids(6)){
 const u=g.units[first+i]
 assert.deepEqual([u.x,u.z],orders[i].slice(0,2))
 assert.equal(u.speed,0)
}
const still=g.units[first+1]
respawn(g,still);still.inv=10000
step(180,{})
assert.deepEqual([still.x,still.z],orders[1].slice(0,2))
const via=orders.slice()
via[0]=[-24,-18,1]
step(1,{p0:packet(102,via)})
const actor=g.units[first]
let through=false
for(let i=0;i<100;i++){
 step(1,{})
 if(actor.x===-24&&actor.z===-18)through=true
}
assert(through&&actor.z<-19)
step(1,{p0:packet(103,Array(9).fill(null))})
assert(!view(0).mine.orders.some(Boolean))
console.log('Role checks, hold, retry, respawn, via point, automatic reset OK')
{
 const game=testMatch(),startId=botStart(2,0)
 const m=game.seats[0]
 advance(game,{p0:clean({seq:98,cast:m.steps.steps[0].answer,target:1})},100)
 for(const i of ids(9))assert(game.units[startId+i].hp>0)
 for(let i=1;i<42;i++)advance(game,{},game.time+100)
 const agents=game.units.slice(startId,startId+6)
 assert(Math.min(...agents.map(u=>u.x))<-10)
 assert(Math.max(...agents.map(u=>u.x))>10)
 assert(new Set(agents.map(u=>u.speed.toFixed(1))).size>=3)
}
{
 const game=testMatch()
 game.seats[2]=member('pilot','Pilot',0,[])
 const answer=game.seats[2].steps.steps[0].answer
 const jet=game.units[botStart(2,0)+10]
 advance(game,{pilot:clean({seq:1,cast:answer,target:1})},100)
 assert(jet.hp>0)
 for(let i=0;i<30;i++){
  advance(game,{},game.time+100)
  const p=airPose(jet.id,game.tick)
  assert(Math.hypot(jet.x-p.x,jet.z-p.z)<.01)
 }
 for(const fps of [30,60,120]){
  const clock=airClock(0)
  let prev=airPose(jet.id,0)
  for(let i=1;i<=fps*5;i++){
   if(i%Math.round(fps*.62)===0)clock.sync(Math.floor(i*10/fps))
   const p=airPose(jet.id,clock.step(1/fps)),d=Math.hypot(p.x-prev.x,p.y-prev.y,p.z-prev.z)
   assert(d>10/fps&&d<22/fps)
   prev=p
  }
 }
 console.log('Independent routes, reserves and continuous air motion between packets OK')
}
