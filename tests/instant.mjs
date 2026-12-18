import assert from 'node:assert/strict'
import {createGame,start,advance,stateFor,member,respawn} from '../app/match.js'
import {clean} from '../app/field.js'
import {arsenal} from '../app/weapons.js'
import {tracers} from '../app/tracers.js'
const g=createGame(2)
g.seats[0]=member('p','Nova',0,[])
start(g,0)
const u=g.units[0]
for(const bot of g.units.slice(1))bot.hp=0
const packet=(rounds,weapon=0,reload=0)=>clean(clean({weapon,rounds,reload}))
const fire=(id,weapon=0)=>({id,weapon,yaw:0,pitch:-.64,life:u.life})
const step=(o,n=1)=>{for(let i=0;i<n;i++)advance(g,{p:o},g.time+100)}
const state=()=>structuredClone(stateFor(g,'p','ABCDEF',1))
const trails=tracers(state())
let starts=0,contacts=0,draws=0
function frame(i){
 trails.step(i/60,1/60,s=>{starts++;return s},()=>draws++,()=>contacts++)
}
trails.predict({from:0,token:1,kind:'rifle',x:u.x,y:1.6,z:u.z,duration:.04,end:{material:'floor',x:u.x,y:0,z:u.z-2}},0)
frame(1)
assert.equal(draws,1)
assert.equal(g.tick,0)
for(let i=2;i<10;i++)frame(i)
const shot=packet([fire(1)])
step(shot,6)
assert.equal(u.shots,1)
assert.equal(u.ammo,29)
assert.equal(g.events[0][16],1)
for(let i=10;i<35;i++){trails.update(state(),i/60);frame(i)}
assert.equal(starts,1)
assert.equal(contacts,1)
const taps=packet([fire(1),fire(2),fire(3)])
step(taps,5);assert.equal(u.shots,3)
let id=3
for(let w=1;w<5;w++){
 const retry=packet([fire(++id,w),fire(++id,w)],w)
 step(retry);assert.equal(u.ammo,arsenal[w].clip-1)
 step(retry,arsenal[w].gap-1);assert.equal(u.ammo,arsenal[w].clip-1)
 step(retry);assert.equal(u.ammo,arsenal[w].clip-2)
 step(packet([],w,14+w),arsenal[w].reload+1)
 assert.equal(u.ammo,arsenal[w].clip)
}
step(packet([]))
assert.equal(u.ammo,27)
const old=packet([fire(++id)])
respawn(g,u)
step(old,8);assert.equal(u.ammo,30)
assert.equal(packet(Array(100).fill(fire(1,50))).rounds.length,12)
assert.equal(packet([fire(1,20)]).rounds[0].weapon,0)
assert.equal(packet([null,{},[]]).rounds.length,0)
console.log('Before first server tick, tracer drawn. Retries, cooldown, 5 magazines, reload, respawn and input limits OK.')

