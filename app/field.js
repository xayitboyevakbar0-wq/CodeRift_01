import {validWeapon} from './weapons.js'
export const colors=['#40d9ff','#ff704e','#6af595','#c18aff']
export const teams=['Moviy','Olov','Zumrad','Binafsha']
export const roles=['Piyoda','Tank','Aviatsiya','Muhandis']
export const skills=['M bilan xaritani ochib, askarlarni boshqaring. Kod yozsangiz, yana 3 askar safga qo‘shiladi va otryad tezroq o‘q uzadi.','Tank maydonga chiqadi va tanlangan bazaga zarba beradi.','Samolyot havodan raqib bazasiga zarba beradi.','Buzilmagan bo‘lim va jamoadoshlar tuzaladi. Baza qalqon oladi.']
export const poses=['Tik','Cho‘kkalash','Yotish','O‘tirish','Egilish']
export const maxPart=320
export const clip=(a,l,h)=>Math.max(l,Math.min(h,a))
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const center=(n,t,side=0,front=0)=>{
 const a=t*Math.PI*2/n,x=Math.sin(a),z=Math.cos(a)
 return {x:x*(37-front)+z*side,z:z*(37-front)-x*side,yaw:-a}
}
export function field(n){
 const bases=[],solids=[],crates=[]
 for(let t=0;t<n;t++){
  let row=[]
  for(let i=0;i<5;i++){
   const o={...center(n,t,i<4?(i-1.5)*5.9:0,i<4?3.5:-2),t,i,w:i===4?2.25:1.98,d:i===4?2.25:1.98,h:i===4?6.6:4.5}
   row.push(o);solids.push(o)
  }
  bases.push(row)
 }
 for(let j=0;j<4;j++)for(const [x,z,w,d,h] of [[5.4,8.3,1.77,1.32,1.54],[-9.5,16.8,3.4,1.16,2.36],[6.7,23,2.45,1.23,1.35],[18,20,1.4,2,2.65],[-1.6,13.8,1.48,.85,1.15]]){
  const a=j*Math.PI/2,c=Math.cos(a),s=Math.sin(a)
  const o={x:x*c+z*s,z:z*c-x*s,w:j%2?d:w,d:j%2?w:d,h,t:-1}
  if(solids.some(b=>Math.abs(b.x-o.x)<o.w+b.w+1&&Math.abs(b.z-o.z)<o.d+b.d+1))continue
  crates.push(o);solids.push(o)
 }
 return {n,bases,crates,solids}
}
export function syncStructures(map,bases){
 for(const row of map.bases)for(const b of row){
  const full=b.i===4?6.6:4.5
  b.h=bases[b.t].hp[b.i]?full:full*.095
 }
 return map
}
export const eye=p=>p.kind==='tank'?1.75:p.kind==='jet'?.35:[1.63,1.1,.42,.85,1.3][p.pose]||1.63
export const maxhp=p=>p.kind==='tank'?380:p.kind==='jet'?210:p.kind==='bot'?66:125
export const inside=(x,z,b,r=.36)=>Math.abs(x-b.x)<b.w+r&&Math.abs(z-b.z)<b.d+r
export function floor(map,x,z){
 let h=0
 for(let b of map.solids)if(inside(x,z,b))h=Math.max(h,b.h)
 return h
}
// Fraction of a segment inside the first solid. Both the camera and hit detection use the same geometry.
export function block(map,x,y,z,X,Y,Z,ignore=null,contact=null){
 const dx=X-x||1e-7,dy=Y-y||1e-7,dz=Z-z||1e-7
 let f=1
 for(let b of map.solids){
  if(b===ignore||Math.min(y,Y)>b.h||Math.min(x,X)>b.x+b.w||Math.max(x,X)<b.x-b.w||Math.min(z,Z)>b.z+b.d||Math.max(z,Z)<b.z-b.d)continue
  const a=(b.x-b.w-x)/dx,c=(b.x+b.w-x)/dx,d=(b.z-b.d-z)/dz,e=(b.z+b.d-z)/dz,h=(b.h-y)/dy
  const lo=Math.max(0,Math.min(a,c),Math.min(d,e),dy<0?h:0)
  if(lo<Math.min(f,Math.max(a,c),Math.max(d,e),dy>=0?h:1)){f=lo;if(contact)contact.solid=b}
 }
 return f
}
export const WALK=5.3, RUN=7.8
const RAMP=.2
// The client, server and corrections all slide along cover the same way.
// Do not stride through a corner, even in a full 100 ms server tick.
export function slide(p,dx,dz,map){
 const count=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.15))
 for(let i=0;i<count;i++){
  const x=clip(p.x+dx/count,-46,46),z=clip(p.z+dz/count,-46,46)
  if(floor(map,x,p.z)<=p.y+.005)p.x=x
  if(floor(map,p.x,z)<=p.y+.005)p.z=z
 }
}
function walk(p,f,s,run,yaw,dt,map){
 const norm=Math.hypot(f,s)
 if(!norm){p.sprint=0;return}
 const goal=run&&p.pose===0?1:0,old=p.sprint||0
 const ramp=Math.min(dt,Math.abs(goal-old)*RAMP)
 p.sprint=clip(old+Math.sign(goal-old)*ramp/RAMP,0,1)
 // Integrate the acceleration, including a possible cruise part. Distance
 // is independent of whether the same interval is split into 6 or 24 frames.
 const boost=(old+p.sprint)*.5*ramp+goal*(dt-ramp)
 const stride=p.pose===0?WALK*dt+(RUN-WALK)*boost:[0,2.9,1.65,0,3.65][p.pose]*dt
 const step=stride*(p.fly>0?1.45:1)/Math.max(1,norm),c=Math.cos(yaw),a=Math.sin(yaw)
 slide(p,(c*s+a*f)*step,(a*s-c*f)*step,map)
}
export function move(p,inpt,dt,map,until){
 const yaw=p.yaw=inpt.yaw, f=inpt.f, x=p.x,z=p.z
 const trail=inpt.motion
 if(trail?.length&&Number.isFinite(until)&&Number.isFinite(inpt.received)){
  // Apply changes at their offset inside the tick, not retroactively over
  // the entire backlog. Only the server clock can award simulation time.
  const start=until-dt*1000
  let cursor=start,prior=trail[0]
  for(const item of trail){
   const at=clip(inpt.received-item[0],start,until)
   if(at>cursor)walk(p,prior[1],prior[2],prior[3],prior[4],(at-cursor)*.001,map)
   cursor=Math.max(cursor,at);prior=item
  }
  if(cursor<until)walk(p,prior[1],prior[2],prior[3],prior[4],(until-cursor)*.001,map)
 }else walk(p,f,inpt.s,inpt.run,yaw,dt,map)
 if(p.fly>0){
  p.vy=clip((inpt.up?8:inpt.down?-7:0)+f*Math.sin(inpt.pitch)*8,-10,12)
  if(p.fly>5.6)p.vy=9
  p.fly=Math.max(0,p.fly-dt)
 }else p.vy=Math.max(-24,p.vy-22*dt)
 const ground=floor(map,p.x,p.z)
 p.y=clip(p.y+p.vy*dt,ground,15)
 if(p.y===ground||p.y===15)p.vy=0
 p.speed=Math.hypot(p.x-x,p.z-z)/dt
}
export const coreOpen=b=>b.hp.slice(0,4).every(x=>x===0)
export const active=b=>b.hp[4]>0
export const total=b=>b.hp.reduce((a,x)=>a+x,0)
export const countOn=mask=>[1,2,4,8].filter(v=>mask&v).length
export function clean(o={}){
 const num=(x,b=1)=>Number.isFinite(x)?clip(x,-b,b):0
 const rounds=Array.isArray(o.rounds)?o.rounds.slice(0,12).filter(r=>r&&Number.isSafeInteger(r.id)&&r.id>0&&r.id<1e10).map(r=>({
  id:r.id,yaw:num(r.yaw,1000),pitch:num(r.pitch,1.4),weapon:validWeapon(r.weapon),life:num(r.life,1e8)
 })):undefined
 const motion=Array.isArray(o.motion)?o.motion.slice(-12).filter(a=>Array.isArray(a)&&a.length===5)
  .map(a=>[Math.max(0,num(a[0],1200)),num(a[1]),num(a[2]),+!!a[3],num(a[4],1000)])
  .sort((a,b)=>b[0]-a[0]):undefined
 let plan
 const spec=o.plan
 if(Number.isSafeInteger(spec?.id)&&spec.id>0&&spec.id<1e10&&
    Array.isArray(spec.items)&&spec.items.length===9&&spec.items.every(a=>a===null||
     Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)&&Number.isInteger(a[2])&&a[2]>=-1&&a[2]<4)){
  plan={id:spec.id,items:spec.items.map(a=>a&&[num(a[0],45),num(a[1],45),a[2]])}
 }
 return {plan,motion,rounds,weapon:validWeapon(o.weapon),yaw:num(o.yaw,1000),pitch:num(o.pitch,1.4),f:num(o.f),s:num(o.s),run:!!o.run,shoot:!!o.shoot,up:!!o.up,down:!!o.down,pose:clip(Math.trunc(num(o.pose,4)),0,4),
 jump:num(o.jump,1e10),burst:num(o.burst,1e10),fly:num(o.fly,1e10),reload:num(o.reload,1e10),previous:Array.isArray(o.previous)?o.previous.slice(0,3).map(line=>typeof line==='string'?line.slice(0,156):''):undefined,cast:typeof o.cast==='string'?o.cast.slice(0,156):'',seq:num(o.seq,1e10),target:Math.trunc(num(o.target,3))}
}
