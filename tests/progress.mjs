import assert from 'node:assert/strict'
process.env.RIFT_TEST='1'
const {handle}=await import('../start.mjs')
const {env}=await import('../localdb.mjs')
const users=[1,2,3,4].map(i=>String(i).repeat(64))
const base='http://localhost'
for(const path of ['/voice-sampler.js','/app/intercom.js','/app/voice.js'])assert.equal((await handle(new Request(base+path))).status,200)
assert.equal((await handle(new Request(base+'/app/relay.js'))).status,404)
let code
const post=async(action,args={},i=0)=>{
 const q=['load','board'].includes(action)?'quest':'squad'
 const r=await handle(new Request(base+'/api/'+q,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,code,key:users[i],...args})}))
 assert.equal(r.status,200)
 return r.json()
}
const open=async()=>{
 const v=await post('create',{slot:0,n:2})
 code=v.code
 return post('start')
}
const real=Date.now
let t=real()
Date.now=()=>t
const state=()=>JSON.parse(env.DB.prepare('SELECT state FROM arenas WHERE code=?').bind(code).first().state)
const cast=async(seq,cast)=>{
 t+=220
 return post('sync',{input:{seq,cast,target:1}})
}
try{
 const v=await open()
 const q=await post('hint',{casts:0,title:v.mine.title})
 assert(q.mine.sample)
 const test=await cast(17,q.mine.sample)
 assert(test.mine.solo)
 assert.equal(test.mine.correct,0)
 assert.equal(test.mine.sample,null)
 await post('leave')
 const resumed=await open()
 assert.equal(resumed.mine.title,test.mine.title)
 assert(resumed.mine.solo)
 assert((await post('hint',{casts:0,title:test.mine.title})).error)
 const skipped=await cast(21,q.mine.sample)
 assert(skipped.mine.solo)
 assert.equal(skipped.mine.casts,0)
 for(let i=0;i<3;i++){
  const a=state().seats[0].steps.steps[i].answer
  const saved=await cast(31+i,a)
  assert.equal(saved.mine.correct,(i+1)%3)
  if(i<2){
   const next=await open()
   assert.equal(next.mine.correct,i+1)
   assert.equal(next.mine.lines[i],a)
   assert.equal(next.mine.title,saved.mine.title)
  }
 }
 const player=(await post('load')).player
 assert.equal(player.done,1);assert.equal(player.round,null);assert.equal(player.xp,95)
 assert.equal((await open()).mine.level,1)
 console.log('Progress: guided → solo → room changes → 3 lines → unlock and XP OK')
 await post('join',{slot:1},1)
 await post('join',{slot:4},2)
 const voice=(user,args={})=>post('voice',{token:users[user].slice(0,24),links:[],...args},user)
 assert((await voice(3)).disconnected)
 assert.equal((await voice(0)).peers.length,0)
 assert.equal((await voice(1)).peers[0].seat,0)
 assert.equal((await voice(2)).peers.length,0)
 const link={to:1,target:users[1].slice(0,24),nonce:'f'.repeat(24),type:'offer',sdp:'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n'}
 await voice(0,{links:[link]})
 const teammate=await voice(1)
 assert.equal(teammate.peers[0].link.sdp,link.sdp)
 assert.equal((await voice(2)).peers.length,0)
 assert((await voice(0,{links:[{...link,to:4}]})).disconnected)
 assert((await voice(0,{links:[{...link,sdp:link.sdp+'m=video 9\r\n'}]})).disconnected)
 const audio={to:1,target:link.target,parts:[{id:2,body:'A'.repeat(4038)+'=='}]}
 await voice(0,{audio:[audio]})
 assert.deepEqual((await voice(1)).peers[0].parts,audio.parts)
 assert.equal((await voice(2)).peers.length,0)
 assert((await voice(0,{audio:[{...audio,to:4}]})).disconnected)
 assert.equal((await voice(1,{token:'e'.repeat(24)})).peers[0].parts,undefined)
 await voice(0,{off:true})
 assert.equal((await voice(1)).peers.length,0)
 await voice(0)
 t+=8000
 assert.equal((await voice(1)).peers.length,0)
 console.log('Voice: same team only, recipient and session scoping, no video, mic off and timeout OK')
}finally{Date.now=real}
