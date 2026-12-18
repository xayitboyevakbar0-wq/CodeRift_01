import assert from 'node:assert/strict'
import {point,touches,turnDevice} from '../app/handheld.js'
const rect={left:11,top:7,width:390,height:844}
assert.deepEqual(point(361,57,rect,true),[50,40])
assert.deepEqual(point(61,47,rect,false),[50,40])
globalThis.window=new EventTarget()
const style=()=>({removeProperty(k){delete this[k]}})
globalThis.document={getElementById:()=>({style:style(),removeAttribute(){}}),documentElement:{requestFullscreen:async()=>{throw Error('denied')}}}
globalThis.screen={orientation:{lock:async()=>{throw Error('blocked')}}}
const device=turnDevice()
await device.full()
device.stop()
for(const turn of [false,true]){
 const button=pad=>Object.assign(new EventTarget(),{dataset:{pad},style:style(),setPointerCapture(){}})
 const stick=button('stick'),fire=button('shoot')
 const root={querySelectorAll:()=>[stick,fire],classList:{contains:c=>c==='turned'&&turn}}
 const view=Object.assign(button('view'),{clientWidth:844,clientHeight:390,parentNode:root,focus(){},getBoundingClientRect(){return {left:0,top:0,width:turn?390:844,height:turn?844:390}}})
 stick.getBoundingClientRect=()=>{
  const x=parseFloat(stick.style.left)||40,y=parseFloat(stick.style.top)||176
  return {left:turn?390-y-100:x,top:turn?x:y,width:100,height:100}
 }
 const keys=new Set()
 let walk,delta
 const hands=touches(view,(b,k,f)=>b.addEventListener(k,f),{disabled:()=>false,action:k=>keys.add(k),lift:k=>keys.delete(k),move:(x,y)=>walk=[x,y],look:(x,y)=>delta=[x,y]})
 function send(b,id,type,x,y){
  b.dispatchEvent(Object.assign(new Event('pointer'+type),{pointerType:'touch',pointerId:id,clientX:turn?390-y:x,clientY:turn?x:y}))
 }
 send(view,1,'down',188,190)
 send(view,1,'move',188,125)
 assert.equal(walk[1],-1)
 send(view,2,'down',580,180)
 send(view,2,'move',625,160)
 assert(delta[0]>0&&delta[1]<0)
 send(fire,3,'down',731,266)
 assert(keys.has('shoot'))
 send(fire,3,'move',690,278)
 assert(delta[0]<0&&delta[1]>0)
 send(fire,3,'cancel',690,278)
 assert(!keys.has('shoot'))
 send(view,2,'up',625,160)
 send(view,4,'down',525,120)
 send(view,4,'up',525,120)
 send(view,5,'down',525,120)
 assert(keys.has('shoot'))
 assert.equal(walk[1],-1)
 send(view,5,'up',525,120)
 assert(!keys.has('shoot'))
 hands.clear()
 assert.deepEqual(walk,[0,0])
}
console.log('Mobile: floating stick, camera, simultaneous fire, double tap, cancellation, native and rotated layouts OK')

