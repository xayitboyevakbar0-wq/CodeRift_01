import {env} from '../../../localdb.mjs'
import {createGame,member,start,advance,respawn,stateFor} from '../../match.js'
import {relay} from '../../relay.js'
import {promptFor} from '../../tasks.js'
import {active,clean} from '../../field.js'
import {alias,ranks} from '../../common.js'
const reply=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}})
const err=msg=>reply({error:msg})
const missing=()=>err('Bu xona topilmadi. Olti belgili kodni tekshiring.')
const day=86400000
const makeCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v&31]).join('')
const digest=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),x=>x.toString(16).padStart(2,'0')).join('')
function expire(g,rows,now){
 const ids=new Set(rows.filter(r=>now-r.stamp<(g.started?22000:47000)).map(r=>r.id.slice(6)))
 let changed=false
 g.seats=g.seats.map(m=>{if(!m||ids.has(m.id))return m;changed=true;return null})
 if(!g.seats[g.host])g.host=g.seats.findIndex(Boolean)
 return changed
}
function stage(m){
 return 3*m.correct+(m.steps.steps[m.correct].solo?2:m.steps.steps[m.correct].guided?1:0)
}
async function award(db,m){
 // CAS makes retries idempotent and preserves the best score earned in any room.
 for(let i=0;i<3;i++){
  const p=await db.prepare('SELECT version,record FROM pilots WHERE id=?').bind(m.id).first()
  if(!p)return
  const save=JSON.parse(p.record)
  const best=m.best.map((v,j)=>Math.max(v,save.best[j]||0))
  for(let j=best.length;j<save.best.length;j++)best.push(save.best[j])
  let active=save.active?.course===13&&save.active.level===best.length?save.active:null
  if(m.level===best.length&&stage(m)>(active?stage(active):0)){
   active={course:13,level:m.level,correct:m.correct,steps:m.steps}
  }
  if(JSON.stringify(save.best)===JSON.stringify(best)&&active===save.active)return
  const xp=best.reduce((a,b)=>a+b,0)
  const r=await db.prepare('UPDATE pilots SET version=version+1,record=?,xp=?,done=?,stamp=? WHERE id=? AND version=?').bind(JSON.stringify({...save,best,active}),xp,best.length,Date.now(),m.id,p.version).run()
  if(r.meta.changes)return
 }
}
export async function POST(req){
 if(!req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('sec-fetch-site')==='cross-site'||Number(req.headers.get('content-length'))>49152)return reply({},403)
 const raw=await req.text()
 if(raw.length>49152)return reply({},413)
 let b
 try{b=JSON.parse(raw)}catch{return reply({},400)}
 if(!b||typeof b.key!=='string'||!/^[a-f0-9]{64}$/.test(b.key))return reply({},400)
 const db=env.DB,id=await digest(b.key),action=b.action,now=Date.now()
 if(action!=='voice'&&raw.length>2800)return reply({},413)
 if(!['create','peek','join','start','sync','leave','hint','voice'].includes(action))return reply({},400)
 let code=action==='create'?makeCode():b.code
 if(typeof code!=='string'||!(/^[A-Z0-9]{6}$/).test(code))return missing()
 if(action==='voice')return reply(await relay(db,id,b,now))
 const signal=code+id
 const attach=db.prepare('INSERT OR REPLACE INTO signals (id,room,stamp,packet) VALUES (?,?,?,?)').bind(signal,code,now,'{}')
 const select=db.prepare('SELECT state,revision,stamp FROM arenas WHERE code=?').bind(code)
 const read=db.prepare('SELECT id,stamp,packet FROM signals WHERE room=? AND stamp>?').bind(code,now-47000)
 let profile=null
 if(action==='create'||action==='join'){
  const tag=crypto.randomUUID().replaceAll('-','').slice(0,7).toUpperCase()
  const first=db.prepare('INSERT OR IGNORE INTO pilots (id,tag,avatar,nickname,xp,done,record,stamp,version) VALUES (?,?,?,?,0,0,?,?,0)').bind(id,tag,0,alias[parseInt(tag[0],16)%alias.length],JSON.stringify({best:[],active:null}),now)
  const r=await db.batch([first,db.prepare('SELECT nickname,done,record FROM pilots WHERE id=?').bind(id)])
  profile=r[1].results[0]
 }
 const newMember=()=>{
  const {best,active}=JSON.parse(profile.record)
  const level=Number.isInteger(b.level)&&b.level>=0&&b.level<=profile.done&&b.level<ranks.length?b.level:Math.min(ranks.length-1,profile.done)
  const m=member(id,profile.nickname,level,best)
  if(active?.course===13&&active.level===level&&level===best.length){
   m.steps=active.steps;m.correct=active.correct
  }
  return m
 }
 if(action==='create'){
  if(![2,3,4].includes(b.n)||!Number.isInteger(b.slot)||b.slot<0||b.slot>=b.n*4)return err('Jamoa va vazifani tanlang.')
  const g=createGame(b.n);g.host=b.slot;g.seats[b.slot]=newMember()
  const r=await db.batch([
   db.prepare('DELETE FROM signals WHERE id IN (SELECT id FROM signals WHERE stamp<? LIMIT 32)').bind(now-day),
   db.prepare('DELETE FROM arenas WHERE code IN (SELECT code FROM arenas WHERE stamp<? LIMIT 8)').bind(now-day),
   db.prepare('INSERT OR IGNORE INTO arenas (code,revision,stamp,state) VALUES (?,1,?,?)').bind(code,now,JSON.stringify(g)),attach
  ])
  if(!r[2].meta.changes)return err('Boshqa xona ochib ko‘ring.')
  return reply(stateFor(g,id,code,1))
 }
 // Every player writes only their own controls. A single revision wins the tick,
 // so overlapping requests never speed the clock up or apply commands twice.
 const since=action==='sync'&&Number.isSafeInteger(b.afterEvent)?b.afterEvent:0
 const packet=clean(b.input&&typeof b.input==='object'?b.input:{})
 for(let attempt=0;attempt<5;attempt++){
  const ops=[select,read]
  if(!attempt&&action==='sync')ops.push(db.prepare('UPDATE signals SET stamp=?,packet=? WHERE id=? AND stamp<=?').bind(now,JSON.stringify(packet),signal,now))
  const [room,orders]=await db.batch(ops)
  const row=room.results[0]
  if(!row||now-row.stamp>day)return missing()
  const g=JSON.parse(row.state),rev=row.revision
  let changes=expire(g,orders.results,now)
  const seat=g.seats.findIndex(m=>m?.id===id)
  if(action==='peek')return reply(stateFor(g,id,code,rev))
  if(seat<0&&action!=='join')return reply({disconnected:true})
  const extra=[]
  if(action==='hint'){
   const m=g.seats[seat],step=m.steps.steps[m.correct]
   if(!g.started||g.winner>=0||!active(g.bases[seat>>2]))return err('Jang faol emas.')
   if(step.solo)return err('Mustaqil sinovda yordam berilmaydi.')
   if(b.casts!==m.casts||b.title!==promptFor(m).title&&b.title!==step.title)return err('Topshiriq yangilandi.')
   if(!step.guided){step.guided=true;changes=true}
  }else if(action==='join'){
   if(g.winner>=0)return err('Jang yakunlangan. Yangi xona oching.')
   if(!Number.isInteger(b.slot)||b.slot<0||b.slot>=g.seats.length||!active(g.bases[b.slot>>2]))return err('Boshqa jamoani tanlang.')
   if(seat===b.slot||seat>=0&&g.started)return reply(stateFor(g,id,code,rev))
   if(g.seats[b.slot])return err('Bu o‘rinni boshqa o‘yinchi band qildi.')
   if(seat>=0)g.seats[seat]=null
   await db.prepare('DELETE FROM signals WHERE id=?').bind('mic:'+code+':'+id).run()
   if(g.host<0||g.host===seat)g.host=b.slot
   g.seats[b.slot]=newMember()
   if(g.started){
    const u=g.units[b.slot];respawn(g,u);u.inv=g.tick+16;u.frags=0;u.downs=0;u.last={}
   }
   extra.push(attach);changes=true
  }else if(action==='leave'){
   const old=g.seats[seat];if(old.casts)await award(db,old)
   g.seats[seat]=null
   await db.prepare('DELETE FROM signals WHERE id=?').bind('mic:'+code+':'+id).run()
   if(g.host===seat)g.host=g.seats.findIndex(Boolean)
   changes=true
  }else if(action==='start'){
   if(g.host!==seat)return err('Jangni xona sardori boshlaydi.')
   if(!g.started){start(g,now);changes=true}
  }else if(action==='sync'&&g.started&&g.winner<0&&now-g.time>=100){
   const commands={},prev=g.tick
   for(const r of orders.results)if(now-r.stamp<950)commands[r.id.slice(6)]={...clean(JSON.parse(r.packet)),received:r.stamp}
   commands[id]={...packet,received:now}
   advance(g,commands,now)
   if(g.tick!==prev)changes=true
  }else if(now-row.stamp>8000)changes=true
  if(changes){
   const update=db.prepare('UPDATE arenas SET revision=revision+1,stamp=?,state=? WHERE code=? AND revision=?').bind(now,JSON.stringify(g),code,rev)
   // Only add a signal for the member that was actually seated.
   let ok
   if(extra.length){
    const add=db.prepare("INSERT OR REPLACE INTO signals (id,room,stamp,packet) SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM arenas WHERE code=? AND revision=? AND json_extract(state,?)=?)").bind(signal,code,now,'{}',code,rev+1,'$.seats['+b.slot+'].id',id)
    ok=(await db.batch([update,add]))[0].meta.changes
   }else ok=(await update.run()).meta.changes
   if(!ok){
    if(action!=='sync')continue
    const latest=await select.first()
    if(!latest)return missing()
    const saved=JSON.parse(latest.state)
    const m=saved.seats.find(m=>m?.id===id)
    if(m&&m.casts>(b.seen||0))await award(db,m)
    return reply({...stateFor(saved,id,code,latest.revision,since),tickAge:now-saved.time})
   }
  }
  const m=g.seats.find(m=>m?.id===id)
  if(m&&(action==='hint'||m.casts>(b.seen||0)))await award(db,m)
  return reply({...stateFor(g,id,code,rev+Number(changes),since),tickAge:now-g.time})
 }
 return err('Xona yangilandi. Yana urinib ko‘ring.')
}
