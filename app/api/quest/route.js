import {env} from '../../../localdb.mjs'
import {alias} from '../../common.js'
const reply=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}})
function summary(p,game){
 const {nickname,tag,avatar,xp,done,version}=p
 const round=game.active?.course===13?{at:game.active.correct,solo:!!game.active.steps.steps[game.active.correct].solo}:null
 return {nickname,tag,avatar,xp,done,version,round,best:game.best}
}
const sum=best=>best.reduce((a,b)=>a+b,0)
export async function POST(req){
 if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>3000||req.headers.get('sec-fetch-site')==='cross-site')return reply({error:'Request'},403)
 const body=await req.text()
 if(body.length>3000)return reply({},413)
 let b
 try{b=JSON.parse(body)}catch{return reply({},400)}
 if(!b||typeof b.key!=='string'||!/^[0-9a-f]{64}$/.test(b.key))return reply({},400)
 const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(b.key))),x=>x.toString(16).padStart(2,'0')).join('')
 const db=env.DB
 let p=await db.prepare('SELECT * FROM pilots WHERE id=?').bind(id).first()
 if(b.action==='board'){
 const list=(await db.prepare('SELECT nickname,avatar,tag,xp,done FROM pilots WHERE xp>0 ORDER BY xp DESC,stamp ASC,tag ASC LIMIT 50').all()).results
 const pos=p?.xp?(await db.prepare('SELECT 1+COUNT(*) AS pos FROM pilots WHERE xp>? OR (xp=? AND (stamp<? OR (stamp=? AND tag<?)))').bind(p.xp,p.xp,p.stamp,p.stamp,p.tag).first()).pos:null
 return reply({list,pos})
 }
 if(!p){
 if(b.action==='load')return reply({player:null})
 if(b.action!=='profile')return reply({reload:true})
 const tag=crypto.randomUUID().replaceAll('-','').slice(0,7).toUpperCase()
 await db.prepare('INSERT OR IGNORE INTO pilots (id,tag,avatar,nickname,xp,done,record,stamp,version) VALUES (?,?,?,?,0,0,?,?,0)').bind(id,tag,0,alias[parseInt(tag[0],16)%alias.length],JSON.stringify({best:[],active:null}),Date.now()).run()
 p=await db.prepare('SELECT * FROM pilots WHERE id=?').bind(id).first()
 }
 const g=JSON.parse(p.record)
 const result=(extras={})=>reply({player:summary(p,g),...extras})
 if(b.action==='load')return result()
 if(b.version!==p.version)return result({stale:true})
 let extra={},a=g.active
 if(b.action==='profile'&&typeof b.nickname==='string'&&/^[a-zA-Z0-9_]{3,15}$/.test(b.nickname)&&Number.isInteger(b.avatar)&&b.avatar>=0&&b.avatar<5){
 p.nickname=b.nickname;p.avatar=b.avatar
 }else return reply({error:'Amal mavjud emas.'},400)
 const r=await db.prepare('UPDATE pilots SET avatar=?,nickname=?,xp=?,done=?,record=?,stamp=?,version=version+1 WHERE id=? AND version=?').bind(p.avatar,p.nickname,p.xp,p.done,JSON.stringify(g),p.stamp,id,p.version).run()
 if(!r.meta.changes)return reply({reload:true})
 p.version++
 return result(extra)
}
