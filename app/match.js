import {acceptPlan,botOrder,patrol,resetPatrol} from './patrol.js'
import {airPose} from './air.js'
import {arsenal,trajectory,validWeapon} from './weapons.js'
import {launch,botShot,trace} from './flight.js'
import {inspect} from './workbook.js'
import {make,accepted,promptFor,independentStep} from './tasks.js'
import {ranks,prizes} from './common.js'
import {field,syncStructures,move,center,inside,block,clip,dist,eye,roles,teams,active,coreOpen,maxhp,maxPart,countOn} from './field.js'
const {max,min,sin,cos,abs,atan2,round}=Math
const cache={}
const mapFor=n=>cache[n]??=field(n)
const round2=n=>round(n*100)/100
export function createGame(n){
 return {n,host:-1,started:false,winner:-1,tick:0,time:0,id:0,flights:[],events:[],log:[],units:[],seats:Array(n*4).fill(null),bases:Array.from({length:n},(_,i)=>({hp:[maxPart,maxPart,maxPart,maxPart,400],mask:Array(n).fill(0),buff:[0,0,0,0],focus:(i+1)%n,opened:0}))}
}
function log(g,msg,t){g.log.unshift([g.tick,msg,t]);g.log.length=Math.min(g.log.length,5)}
function unit(id,t,role,kind){return {id,t,role,kind,hp:0,resp:0,x:0,y:0,z:0,yaw:0,vy:0,fly:0,cool:0,pose:0,speed:0,ammo:30,reload:0,wait:0,inv:0,frags:0,downs:0,shots:0,last:{}}}
export function respawn(g,u){
 const a=u.id<g.n*4?u.role:(u.id-g.n*4)%11
 const slot=u.kind==='player'?(a-1.5)*3:u.kind==='tank'?0:((a%6)-2.5)*3.75
 const loc=center(g.n,u.t,slot,u.kind==='player'?10.05:u.kind==='tank'?13.7:11.3+Math.floor(a/6)*1.7)
 if(u.kind==='player'){
  u.life=(u.life||0)+1
  u.handled??=0
  u.weapon=validWeapon(u.weapon)
  u.magazines=arsenal.map(w=>w.clip)
 }
 Object.assign(u,loc,{hp:maxhp(u),y:u.kind==='jet'?11:0,speed:0,sprint:0,wait:3,resp:0,inv:15,pose:0,ammo:arsenal[u.weapon]?.clip||30,reload:0,vy:0,fly:0,cool:0})
 if(u.kind==='jet')Object.assign(u,airPose(u.id,g.tick))
 else{
  if(u.kind!=='tank')resetPatrol(u,g.tick)
  for(let b of syncStructures(mapFor(g.n),g.bases).solids)if(inside(u.x,u.z,b))u.y=max(u.y,b.h)
 }
}
export function start(g,now){
 g.started=true;g.time=now
 for(let i=0;i<g.seats.length;i++)g.units.push(unit(i,i>>2,i%4,'player'))
 for(let t=0;t<g.n;t++)for(let i=0;i<11;i++)g.units.push(unit(g.units.length,t,i%4,i===10?'jet':i===9?'tank':'bot'))
 for(let u of g.units)if(u.id<g.n*4||(u.id-g.n*4)%11<6)respawn(g,u)
 log(g,'Jang boshlandi',-1)
}
export function member(id,nick,level,best){
 return {id,nick,correct:0,level,best,steps:make(level),feedback:'',ack:0,ready:0,award:0,casts:0}
}
function explosion(g,u,x,y,z,hit,kind){
 g.events.push([++g.id,g.tick,u.id,round2(x),round2(y),round2(z),hit,kind])
}
function collapse(g,t,killer){
 g.bases[t].hp[4]=0
 for(let u of g.units)if(u.t===t){u.hp=0;u.resp=0}
 log(g,teams[t]+' bazasi yo‘q qilindi',killer)
 let left=g.bases.map((b,i)=>active(b)?i:-1).filter(i=>i>=0)
 if(left.length===1){g.winner=left[0];log(g,teams[g.winner]+' g‘olib bo‘ldi',g.winner)}
}
function baseHit(g,t,part,damage,by){
 const b=g.bases[t]
 if(part>=4||!b.hp[part]||!active(b)||t===by)return
 b.hp[part]=max(0,b.hp[part]-max(1,round(damage*(b.buff[3]>g.tick?.64:1))))
 if(b.hp[part]===0){
  syncStructures(mapFor(g.n),g.bases)
  log(g,teams[t]+' · '+(part+1)+'-bo‘lim buzildi',by)
  if(coreOpen(b)){b.opened=g.tick;log(g,teams[t]+' yadrosi ochildi. To‘rtta kod kerak!',by)}
 }
}
function opponent(g,t,want){
 if(want!==t&&g.bases[want]&&active(g.bases[want]))return want
 for(let i=1;i<g.n;i++){let k=(i+t)%g.n;if(active(g.bases[k]))return k}
 return -1
}
function ability(g,u,target,human){
 const r=u.role,t=u.t,our=g.bases[t],their=g.bases[target],map=mapFor(g.n)
 if(!their||!active(their)||!active(our))return ''
 const core=coreOpen(their)
 const msg=teams[t]+' · '+roles[r]
 if(core){
  our.focus=target
  if(their.mask[t]&(1<<r))return 'Sizning kodingiz qabul qilingan. Boshqa rollarni kuting.'
  their.mask[t]|=1<<r
  const n=countOn(their.mask[t])
  their.hp[4]=400-100*max(...their.mask.map(countOn))
  log(g,msg+' → '+teams[target]+' yadrosi '+n+'/4',t)
  const b=map.bases[target][4];explosion(g,u,b.x,4,b.z,100,'power')
  if(n===4)collapse(g,target,t)
  return 'Jamoaviy kod · '+n+'/4'
 }
 our.buff[r]=g.tick+(r===3?135:230)
 our.focus=target
 const extra=g.n*4+t*11
 if(r<=2){
  const first=extra+[6,9,10][r]
  for(let i=first;i<first+(r===0?3:1);i++){let ally=g.units[i];if(ally.hp<=0)respawn(g,ally);else ally.hp=maxhp(ally)}
 }else{
  for(let a of g.units)if(a.t===t&&a.hp>0)a.hp=min(a.hp+42,maxhp(a))
  const low=our.hp.slice(0,4).reduce((k,h,i)=>h>0&&(k===-1||h<our.hp[k])?i:k,-1)
  if(low>=0)our.hp[low]=min(maxPart,our.hp[low]+(human?85:32))
 }
 const k=their.hp[r]?r:their.hp.findIndex((h,i)=>i<4&&h>0),b=map.bases[target][k]
 const prior=their.hp[k]
 const dmg=human?[92,147,137,72][r]:[22,37,33,15][r]
 baseHit(g,target,k,dmg,t);explosion(g,u,b.x,2.6,b.z,dmg,'power')
 log(g,msg+' → '+teams[target]+' · '+(k+1)+'-bo‘lim',t)
 return ['Otryad kuchaydi','Tank hujumga o‘tdi','Havo hujumi boshlandi','Qalqon yoqildi'][r]+' · '+teams[target]+' −'+(prior-their.hp[k])
}
function execute(g,u,m,o){
 if(!o.cast||!o.seq||o.seq===m.ack)return
 m.ack=o.seq
 if(g.tick<m.ready){m.feedback='Qayta quvvatlanmoqda.';return}
 let st=m.steps.steps[m.correct],target=opponent(g,u.t,o.target)
 if(target<0)return
 const prev=m.steps.steps.slice(0,m.correct)
 const edits=o.previous??prev.map(accepted)
 if(edits.length!==prev.length){m.feedback='Topshiriq yangilandi. Terminalni qayta oching.';return}
 const result=inspect(m.steps.steps,[...edits,o.cast])
 if(result.error){
  m.steps.errors++;m.feedback=result.error;return
 }
 if(coreOpen(g.bases[target])&&(g.bases[target].mask[u.t]&(1<<u.role))){
  m.feedback='Bu yadroga hissa qo‘shdingiz. Boshqa rollarni kuting.';return
 }
 prev.forEach((s,j)=>{s.written=edits[j]})
 m.feedback=ability(g,u,target,true);m.ready=g.tick+40;m.casts++
 if(st.guided){
  m.steps.steps[m.correct]=independentStep(m.level,m.correct,m.steps.steps,o.cast)
  m.feedback+=' · Namuna to‘g‘ri. Endi mustaqil bajaring.'
  return
 }
 if(st.solo)m.feedback+=' · Mustaqil sinovdan o‘tdingiz!'
 st.written=m.level===26&&m.correct===1?"    "+o.cast.trim():o.cast
 m.correct++
 if(m.correct===m.steps.steps.length){
  const i=m.level,reward=max(prizes[i]/2,prizes[i]-5*m.steps.errors),gain=max(0,reward-(m.best[i]||0))
  m.best[i]=max(reward,m.best[i]||0);m.award++
  m.feedback+=' · '+ranks[i]+' +'+gain+' XP'
  m.level=(i+1)%ranks.length;m.steps=make(m.level);m.correct=0
 }
}
function damage(g,u,v,dmg){
 if(v.inv>g.tick||v.t===u.t||v.hp<=0)return 0
 const dealt=min(dmg,v.hp)
 v.hp-=dealt
 if(v.hp===0){
  v.resp=g.tick+(v.kind==='player'?48:75);v.speed=0;v.downs++;u.frags++
  if(v.kind==='player')log(g,(g.seats[u.id]?.nick||teams[u.t])+' → '+(g.seats[v.id]?.nick||teams[v.t]+' bot'),u.t)
 }
 return dealt
}
function equip(p,weapon){
 p.weapon??=0
 p.magazines??=arsenal.map(w=>w.clip)
 p.magazines[p.weapon]=p.ammo
 if(weapon===p.weapon)return
 p.weapon=weapon;p.ammo=p.magazines[weapon];p.reload=0
}
function fire(g,p,o){
 if(p.wait>g.tick||p.reload||!p.ammo)return
 p.wait=g.tick+arsenal[p.weapon].gap;p.ammo--;p.shots++
 p.magazines[p.weapon]=p.ammo
 const bullet=launch(g,p,'rifle',...trajectory(p,o))
 bullet.weapon=p.weapon
 if(o.id)bullet.token=o.id
}
const unitDamage={rifle:16,bot:6,tank:27,jet:19}
const partDamage={rifle:5,bot:2,tank:12,jet:9}
function stepShots(g,map,previous){
 g.flights=g.flights.filter(p=>{
  const h=trace(g,map,p,previous)
  if(!h)return true
  const {victim,solid,material,x,y,z,time}=h,u=g.units[p.from]
  let dealt=0
  if(victim)dealt=damage(g,u,victim,arsenal[p.weapon]?.damage??unitDamage[p.kind])
  if(solid?.t>=0){
   const parts=g.bases[solid.t].hp,before=parts[solid.i]
   baseHit(g,solid.t,solid.i,arsenal[p.weapon]?.base??partDamage[p.kind],u.t)
   dealt=before-parts[solid.i]
  }
  // Preserve the original event prefix for clients already in a room.
  // Append the flight ID and origin so a short shot between polls is visible.
  g.events.push([++g.id,g.tick,p.from,round2(x),round2(y),round2(z),dealt,p.kind,
    victim?.id??-1,material,p.id,p.born,p.x,p.y,p.z,round(time*1000),p.token??0,p.weapon??0])
  return false
 })
}
function human(g,p,m,o,map){
 p.pose=o.pose
 // Keep taps across slow polls. The server supplies the position, rate, ammo,
 // hit and damage. Packet retries cannot spend the same round twice.
 if(p.reload&&g.tick>=p.reload){p.ammo=arsenal[p.weapon||0].clip;p.reload=0}
 const shot=o.rounds?.find(r=>r.id>(p.handled||0)&&r.life===(p.life||0))
 equip(p,validWeapon(shot?.weapon??o.weapon))
 const gun=arsenal[p.weapon]
 if(o.jump&&o.jump!==p.last.jump&&p.y<=floorHeight(map,p)+.01){p.vy=8.3;p.pose=0}
 if(o.fly&&o.fly!==p.last.fly){
  if(p.fly>0)p.fly=0
  else if(p.cool<=g.tick){p.fly=6;p.cool=g.tick+148}
 }
 if(p.fly>0)p.pose=0
 move(p,o,.1,map,g.time)
 if(shot&&g.tick>=p.wait){
  fire(g,p,shot);p.handled=shot.id
 }else if(!o.rounds&&(o.shoot||o.burst&&o.burst!==p.last.burst))fire(g,p,o)
 if(!p.reload&&(!p.ammo||!shot&&o.reload!==p.last.reload&&o.reload&&p.ammo<gun.clip))p.reload=g.tick+gun.reload
 execute(g,p,m,o)
 p.last={jump:o.jump,fly:o.fly,burst:o.burst,reload:shot?p.last.reload:o.reload}
}
function floorHeight(map,p){
 let h=0
 for(let b of map.solids)if(inside(p.x,p.z,b))h=max(h,b.h)
 return h
}
function ai(g,u,map){
 const team=u.t,ours=g.bases[team],r=u.role,jet=u.kind==='jet',tank=u.kind==='tank'
 const order=botOrder(g,u)
 const focus=opponent(g,team,order&&order[2]>=0?order[2]:ours.focus)
 if(focus<0)return
 const b=g.bases[focus],lane=b.hp[r]?r:b.hp.findIndex((h,i)=>i<4&&h>0)
 const goal=map.bases[focus][lane<0?4:lane]
 if(u.kind==='player'){
  if(coreOpen(b)&&!(b.mask[team]&(1<<r))&&g.tick-b.opened>(g.seats.slice(team*4,team*4+4).some(Boolean)?35:200)+r*21)ability(g,u,focus,false)
  else if(!coreOpen(b)&&g.tick>55&&(g.tick+u.id*31)%215===0)ability(g,u,focus,false)
 }
 if(g.winner>=0||!active(b))return
 const range=tank?38:jet?45:24
 if(jet)Object.assign(u,airPose(u.id,g.tick))
 let closest=range*range,victim=null
 for(const v of g.units){
  if(v.hp<=0||v.t===team||v.inv>g.tick)continue
  let d=(v.x-u.x)**2+(v.z-u.z)**2+(v.y-u.y)**2
  if(d<closest&&block(map,u.x,u.y+eye(u),u.z,v.x,v.y+eye(v)*.8,v.z)>.99){closest=d;victim=v}
 }
 const hitBase=lane>=0&&dist(u,goal)<range&&block(map,u.x,u.y+eye(u),u.z,goal.x,2,goal.z,goal)>.99
 const f=hitBase&&(!victim||tank||jet||u.id%3===0)?goal:victim
 if(!jet&&!tank)patrol(g,u,map,order,focus,goal,f)
 if(tank){
  let dest=f||goal
  let yaw=atan2(dest.x-u.x,u.z-dest.z)
  u.yaw=yaw;u.speed=0;u.pose=0
  if(!f||dist(u,dest)>24){
   const strafe=f&&dist(u,dest)<9
   const a=yaw+(strafe?1.53:.31)*sin(g.tick*.043+u.id*3.84),step=.34
   for(let offset of [0,u.id%2?1.33:-1.33,u.id%2?-1.33:1.33]){
    let x=u.x+sin(a+offset)*step,z=u.z-cos(a+offset)*step
    if(abs(x)>45||abs(z)>45||map.solids.some(b=>inside(x,z,b,1.02)))continue
    u.x=x;u.z=z;u.speed=step*10;break
   }
  }
  u.y=max(0,u.y-.65);u.fly=0;u.vy=0
 }
 if(!f||u.wait>g.tick)return
 u.wait=g.tick+(tank?20:jet?14:(ours.buff[0]>g.tick?5:8)+u.id%4)
 const miss=f!==goal&&(u.shots*7+u.id*3)%10>(tank?8:jet?6:4)
 botShot(g,u,f,f===goal,tank?'tank':jet?'jet':'bot',miss)
 u.shots++
}
export function advance(g,orders,now){
 if(!g.started||g.winner>=0)return
 const map=syncStructures(mapFor(g.n),g.bases)
 g.flights??=[]
 const loops=clip(Math.floor((now-g.time)/100),0,7)
 if(now-g.time>800)g.time=now-loops*100
 for(let k=0;k<loops&&g.winner<0;k++){
  g.tick++;g.time+=100
  const previous=g.flights.length?g.units.map(u=>u.hp>0?{x:u.x,y:u.y,z:u.z}:null):[]
  for(let u of g.units){
   if(!active(g.bases[u.t])||g.winner>=0)continue
   const slot=g.seats[u.id]
   if(slot&&orders[slot.id]?.plan)acceptPlan(g,u,slot,orders[slot.id],map)
   if(u.hp<=0){
    const aux=u.id-g.n*4,ix=aux%11
    if(aux>=0&&ix>=6&&g.bases[u.t].buff[ix<=8?0:ix-8]<=g.tick)continue
    if(!u.resp||u.resp>g.tick)continue
    respawn(g,u);u.inv=g.tick+17
   }
   if(slot){
    const o=orders[slot.id]
    if(o)human(g,u,slot,o,map)
    else {u.speed=0;u.fly=0;move(u,{yaw:u.yaw,f:0,s:0},.1,map)}
   }else ai(g,u,map)
   u.x=round2(u.x);u.y=round2(u.y);u.z=round2(u.z)
  }
  stepShots(g,map,previous)
 }
 g.events=g.events.filter(e=>e[1]>g.tick-22).slice(-512)
}
export function stateFor(g,id,code,rev,since=0){
 const seat=g.seats.findIndex(m=>m?.id===id),m=g.seats[seat],step=m?.steps.steps[m.correct]
 const result={code,rev,eliminated:g.bases.flatMap((b,i)=>active(b)?[]:[i]),n:g.n,host:g.host,started:g.started,winner:g.winner,seat,seats:g.seats.map(m=>m?.nick||''),tick:g.tick}
 if(!m)return result
 const mine={...promptFor(m),award:m.award,level:m.level,correct:m.correct,total:m.steps.steps.length,solo:!!step.solo,mode:step.mode,feedback:m.feedback,ack:m.ack,casts:m.casts,ready:m.ready}
 if(!g.started)return {...result,mine}
 if(seat%4===0){
  mine.planAck=m.planAck||0
  mine.orders=g.plans?.[seat>>2]||Array(9).fill(null)
 }
 return {...result,mine,bases:g.bases,log:g.log,events:since?g.events.filter(e=>e[0]>since):g.events,flights:g.flights||[],me:g.units[seat],units:g.units.map(u=>[round2(u.x),round2(u.y),round2(u.z),round2(u.yaw),u.hp,u.pose,round2(u.speed),u.kind,u.t,u.role,u.frags,u.downs])}
}
