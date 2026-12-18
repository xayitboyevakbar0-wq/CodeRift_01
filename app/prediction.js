import {clip,slide} from './field.js'

// A short, bounded history of controls. No positions, speeds or elapsed
// simulation time are trusted from the client.
export function movementLog(){
 const changes=[]
 function record(o,now){
  const last=changes.at(-1)
  const f=Math.round((o.f||0)*100)/100,s=Math.round((o.s||0)*100)/100
  const run=+(!!o.run&&!!(f||s)),yaw=Math.round(o.yaw*10000)/10000
  const same=last&&last[1]===f&&last[2]===s&&last[3]===run
  if(same&&(!(f||s)||last[4]===yaw||now-last[0]<55))return false
  const sample=[now,f,s,run,yaw]
  if(last&&now===last[0])changes.pop()
  changes.push(sample)
  while(changes.length>12||changes.length>1&&now-changes[1][0]>1200)changes.shift()
  return !same
 }
 return {record,reset(){changes.length=0},packet(o,now){
  record(o,now)
  return changes.map(([at,f,s,run,yaw])=>[clip(Math.round(now-at),0,1200),f,s,run,yaw])
 }}
}

// Compare a snapshot to the corresponding local frame, not to the current
// frame. Retain movement performed while the request was in flight.
export function prediction(){
 let x=0,z=0,ex=0,ez=0
 const history=[]
 function travel(at,dx,dz){
  x+=dx;z+=dz
  history.push({at,x,z})
  while(history.length>1&&(history[1].at<at-2000||history.length>512))history.shift()
 }
 function reset(at){
  history.length=0
  x=z=ex=ez=0
  travel(at,0,0)
 }
 function sync(local,server,at){
  let a=history[0],b=a
  for(let j=history.length-1;j>=0;j--){
   if(history[j].at<=at){a=history[j];b=history[j+1]||a;break}
  }
  const k=a===b?0:clip((at-a.at)/(b.at-a.at||1),0,1)
  ex=server.x+(x-a.x)-(b.x-a.x)*k-local.x
  ez=server.z+(z-a.z)-(b.z-a.z)*k-local.z
  if(Math.hypot(ex,ez)<.035)ex=ez=0
 }
 function correct(local,map,dt){
  const error=Math.hypot(ex,ez)
  if(error<.005)return
  // Never replace a living player's transform on receipt of a packet.
  // Bound correction speed, and apply it through the collision solver.
  const cap=local.speed>.1?1.55:Math.min(5,2+error)
  const k=Math.min(1-Math.exp(-dt*6),dt*cap/error)
  const x0=local.x,z0=local.z
  slide(local,ex*k,ez*k,map)
  ex-=local.x-x0;ez-=local.z-z0
 }
 return {travel,sync,reset,correct}
}
