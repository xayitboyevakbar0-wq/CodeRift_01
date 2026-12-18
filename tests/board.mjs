import assert from 'node:assert/strict'
import {createGame,start,member,stateFor,advance} from '../app/match.js'
import {clean,field,inside} from '../app/field.js'
import {makeBoard} from '../app/board.js'
import {botStart} from '../app/tactics.js'

// Exercise the board's actual pointer handlers, snapshot updates and command
// payload against the match. No layout engine or simulated animation clock.
function makeSheet(){
 const nodes=new Map(),counters=[]
 const node=()=>({
  children:[],dataset:{},classList:{toggle(){}},setAttribute(k,v){this[k]=v},setPointerCapture(){},focus(){},
  getBoundingClientRect(){return {left:0,top:0,width:500,height:500}},
  contains(a){return this===a},closest(){return this.dataset.pawn!=null?this:null},
  querySelector(){return null}
 })
 const sheet={hidden:true,querySelector:s=>nodes.get(s.slice(1)),querySelectorAll:s=>s==='[data-count]'?counters:[],
  set innerHTML(v){
   for(const x of v.matchAll(/ id="(\w+)"/g))nodes.set(x[1],node())
   for(const x of v.matchAll(/data-count="(\d)" data-step="(-?1)"/g))counters.push({...node(),dataset:{count:x[1],step:x[2]}})
  }
 }
 return {sheet,counters,el:k=>nodes.get(k),node}
}
for(const n of [2,3,4])for(let team=0;team<n;team++){
 const game=createGame(n),enemy=(team+1)%n
 game.seats[team*4]=member('one','One',0,[])
 start(game,0)
 const state=()=>stateFor(game,'one','ABCDEF',1)
 const {sheet,counters,el,node}=makeSheet()
 let items
 const board=makeBoard(sheet,state(),enemy,a=>items=structuredClone(a))
 const ui=el('boardPanel'),map=el('orderMap')
 const counts=()=>[0,1,2].map(i=>+el('laneNum'+i).textContent)
 const send=()=>el('boardSend').onclick()
 const pointer=(target,x,z)=>({target,button:0,pointerId:5,preventDefault(){},clientX:(50+x)*5,clientY:(50+z)*5})
 const tap=i=>{
  const a=node()
  a.dataset.pawn=String(i)
  const ev=pointer(a,0,0)
  ui.onpointerdown(ev);ui.onpointerup(ev)
 }
 assert(!sheet.hidden)
 assert.deepEqual(counts(),[2,2,2])
 counters.find(b=>b.dataset.count==='0'&&b.dataset.step==='1').onclick()
 assert.deepEqual(counts(),[3,1,2])
 send()
 assert(items.slice(0,6).every(a=>a[2]===enemy))
 if(n>2){
  el('enemyPick').onchange({target:{value:String((team+2)%n)}})
  send()
  assert(items.slice(0,6).every(a=>a[2]===(team+2)%n))
 }
 el('holdHere').onclick()
 const pawn=node();pawn.dataset.pawn='4'
 ui.onpointerdown(pointer(pawn,18,2))
 ui.onpointermove(pointer(map,-21,-4))
 board.update(state())
 ui.onpointerup(pointer(map,-21,-4))
 send()
 assert.deepEqual(items[4],[-21,-4,-1])
 tap(0);tap(1)
 ui.onpointerdown(pointer(map,0,0));ui.onpointerup(pointer(map,0,0))
 send()
 assert.deepEqual(items[0],[0,0,-1])
 assert(items[1][2]===-1&&Math.hypot(items[1][0],items[1][1])>5)
 assert.deepEqual(items[4],[-21,-4,-1])
 advance(game,{one:clean({plan:{id:22,items}})},100)
 assert.equal(state().mine.planAck,22)
 assert.deepEqual(state().mine.orders,items)
 advance(game,{one:clean({seq:23,cast:game.seats[team*4].steps.steps[0].answer,target:enemy})},200)
 board.update(state())
 assert.equal(el('liveCount').textContent,'9/9')
 el('selectTroop').onclick()
 ui.onpointerdown(pointer(map,45,45));ui.onpointerup(pointer(map,45,45))
 send()
 for(const [i,[x,z,k]] of items.entries()){
  assert.equal(k,-1)
  assert(!field(n).solids.some(w=>inside(x,z,w,.36)))
  assert(items.every(([X,Z],j)=>i===j||Math.hypot(x-X,z-Z)>5))
 }
 game.units[botStart(n,team)].hp=0
 board.update(state())
 assert.equal(el('liveCount').textContent,'8/9')
 el('boardAuto').onclick()
 send()
 assert.deepEqual(items,Array(9).fill(null))
}
console.log('Map controls OK · 9 team positions · counts, opponent, drag, group, reserves, reset and server acknowledgement')
