// Short-lived WebRTC descriptions share the signals table in a separate
// namespace. Fallback transport carries only per-recipient ciphertext.
const valid=value=>typeof value==='string'&&/^[a-f0-9]{24}$/.test(value)
const deny={disconnected:true}
export async function relay(db,id,b,now){
 const {code,token,links,pub='',audio=[]}=b
 if(!valid(token))return deny
 const key='mic:'+code+':'+id
 if(b.off){
  await db.prepare("DELETE FROM signals WHERE id=? AND json_extract(packet,'$.token')=?").bind(key,token).run()
  return {peers:[]}
 }
 if(!Array.isArray(links)||links.length>3)return deny
 const row=await db.prepare('SELECT state FROM arenas WHERE code=?').bind(code).first()
 if(!row)return deny
 const g=JSON.parse(row.state),me=g.seats.findIndex(m=>m?.id===id)
 if(me<0||!g.started||g.winner>=0)return deny
 const team=me>>2,room='voice:'+code+':'+team
 if((pub&&!(typeof pub==='string'&&/^[a-zA-Z0-9+/]{87}=$/.test(pub)))||!Array.isArray(audio)||audio.length>3)return deny
 const payload=[]
 for(const item of audio){
  if(!item||!valid(item.target)||!Number.isInteger(item.to)||item.to<0||item.to>=g.seats.length||item.to===me||(item.to>>2)!==team||!Array.isArray(item.parts)||item.parts.length>2)return deny
  const parts=[]
  for(const part of item.parts){
   if(!part||!Number.isSafeInteger(part.id)||part.id<1||typeof part.body!=='string'||part.body.length!==4040||!/^[A-Za-z0-9+/]+=*$/.test(part.body))return deny
   parts.push({id:part.id,body:part.body})
  }
  if(g.seats[item.to])payload.push({to:item.to,target:item.target,parts})
 }
 const out=[]
 for(const link of links){
  if(!link||!Number.isInteger(link.to)||link.to===me||link.to<0||link.to>=g.seats.length||(link.to>>2)!==team||!valid(link.target)||!valid(link.nonce))return deny
  const {to,target,nonce,type,sdp}=link
  if(type!==(me<to?'offer':'answer')||typeof sdp!=='string'||sdp.length>14000||!sdp.startsWith('v=0')||!/^m=audio /m.test(sdp)||/^m=(?!audio )/m.test(sdp))return deny
  if(g.seats[to])out.push({to,target,nonce,type,sdp})
 }
 const results=await db.batch([
  db.prepare("DELETE FROM signals WHERE id IN (SELECT id FROM signals WHERE room LIKE 'voice:%' AND stamp<? LIMIT 16)").bind(now-12000),
  db.prepare('INSERT OR REPLACE INTO signals (id,room,stamp,packet) VALUES (?,?,?,?)').bind(key,room,now,JSON.stringify({token,pub,links:out,audio:payload})),
  db.prepare('SELECT id,packet FROM signals WHERE room=? AND stamp>?').bind(room,now-7500),
  db.prepare('SELECT id FROM signals WHERE room=? AND stamp>?').bind(code,now-20000)
 ])
 const active=new Set(results[3].results.map(r=>r.id))
 if(!active.has(code+id))return deny
 const peers=[]
 for(let i=team*4;i<team*4+4;i++){
  const other=g.seats[i]?.id
  if(!other||i===me||!active.has(code+other))continue
  const entry=results[2].results.find(r=>r.id==='mic:'+code+':'+other)
  if(!entry)continue
  const msg=JSON.parse(entry.packet)
  const link=msg.links.find(l=>l.to===me&&l.target===token)
  const frame=msg.audio?.find(l=>l.to===me&&l.target===token)
  peers.push({seat:i,token:msg.token,pub:msg.pub,link,parts:frame?.parts})
 }
 return {peers}
}
