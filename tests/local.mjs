import assert from 'node:assert/strict'
process.env.RIFT_TEST='1'
const {handle}=await import('../start.mjs')
const root='http://localhost'
const get=path=>handle(new Request(root+path))
const key='a'.repeat(64),key2='b'.repeat(64)
async function post(api,params){
 const r=await handle(new Request(root+'/api/'+api,{method:'POST',
  headers:{'Content-Type':'application/json'},body:JSON.stringify({key,...params})}))
 assert.equal(r.status,200)
 const v=await r.json()
 assert(!v.error,v.error)
 return v
}
const paths=new Set()
async function follow(path){
 if(paths.has(path))return
 paths.add(path)
 const r=await get(path)
 assert.equal(r.status,200,path)
 if(!path.endsWith('.js'))return
 const source=await r.text()
 for(const m of source.matchAll(/from ['"](\.\/[^'"]+)['"]/g))await follow(new URL(m[1],root+path).pathname)
}
for(const path of ['/','/app/quest.js','/app/squad.css','/app/globals.css','/squad.webp','/fonts/Barlow.woff','/manifest.webmanifest','/sw.js','/rift180.png','/rift192.png','/rift512.png'])await follow(path)
for(const path of ['/coderift.sqlite','/app/api/quest/route.js','/app/match.js','/app/patrol.js','/app/tasks.js','/localdb.mjs','/.env','/start.mjs'])assert.equal((await get(path)).status,404)
assert.equal((await post('quest',{action:'load'})).player,null)
assert.equal((await post('quest',{action:'profile',nickname:'TestABC',avatar:2,version:0})).player.nickname,'TestABC')
assert.equal((await post('quest',{action:'board'})).list.length,0)
const {code}=await post('squad',{action:'create',n:2,slot:0})
assert.equal(code.length,6)
assert.equal((await post('squad',{action:'join',code,key:key2,slot:4})).seat,4)
const realNow=Date.now,base=realNow()
Date.now=()=>base
const v=await post('squad',{action:'start',code})
assert(v.started)
try{
 for(let i=1;i<=5;i++){
  Date.now=()=>base+i*200
  const packet={weapon:2,rounds:[{id:1,life:v.me.life,weapon:2,yaw:0,pitch:-.41}]}
  const state=await post('squad',{action:'sync',code,input:packet})
  if(i>=2)assert.equal(state.me.ammo,9)
 }
 Date.now=()=>base+1600
 const input={weapon:2,f:1,run:true,motion:[[1100,0,0,0,0],[10,1,0,1,0]]}
 const sprint=await post('squad',{action:'sync',code,input})
 assert(Math.abs(v.me.z-sprint.me.z-.05)<.015)
 Date.now=()=>base+1800
 input.motion=[[1200,0,0,0,0],[210,1,0,1,0]]
 const cruise=await post('squad',{action:'sync',code,input})
 assert(Math.abs(v.me.z-cruise.me.z-1.388)<.03)
 console.log('Shift + W over HTTP request handler, 600 ms backlog OK')
 Date.now=()=>base+2000
 const items=Array(9).fill(null)
 items[0]=[0,0,-1]
 items[1]=[14,0,-1]
 const commanded=await post('squad',{action:'sync',code,input:{plan:{id:313,items}}})
 assert.equal(commanded.mine.planAck,313)
 assert.deepEqual(commanded.mine.orders[0],items[0])
 assert.deepEqual(commanded.mine.orders[1],[14,-.5,-1]) // Snap a blocked point to open ground.
 const other=await post('squad',{action:'sync',code,key:key2,input:{}})
 assert(!other.mine.orders.some(Boolean))
 console.log('Piyoda · order acknowledged over HTTP and hidden from the other team')
}finally{Date.now=realNow}
await post('squad',{action:'leave',code})
console.log('Local server OK · '+paths.size+' client paths · SQLite · 2 profiles · create/join/start/fire/retry/leave')
