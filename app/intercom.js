// Fallback when direct ICE connectivity is unavailable. A new ECDH pair
// is generated per opt-in session. Only ciphertext goes to the game API.
import {settings} from './settings.js'
const encode=bytes=>btoa(String.fromCharCode(...bytes))
const decode=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0))
const algorithm={name:'ECDH',namedCurve:'P-256'}
const loaded=new WeakMap()
const aad=(from,to,id)=>new TextEncoder().encode([from,to,id].join('/'))
const decodeTable=Float32Array.from({length:256},(_,i)=>{
 const x=(i-128)/127
 return Math.sign(x)*Math.expm1(Math.abs(x)*Math.log(256))/255
})
export async function intercom(ctx,stream,token){
 const pair=await crypto.subtle.generateKey(algorithm,false,['deriveKey'])
 const pub=encode(new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey)))
 const frames=[]
 let input,reader,loading,ended=false,id=0
 async function setup(){
  input=ctx.createMediaStreamSource(stream)
  const engine=input.context
  if(!loaded.has(engine))loaded.set(engine,engine.audioWorklet.addModule('/voice-sampler.js'))
  await loaded.get(engine)
  if(ended)return
  reader=new AudioWorkletNode(engine,'rift-speech',{numberOfOutputs:1,outputChannelCount:[1]})
  reader.port.onmessage=e=>{
   if(ended)return
   frames.push({id:++id,bytes:e.data})
   if(frames.length>2)frames.shift()
  }
  input.connect(reader)
  reader.connect(engine.destination) // the worklet produces silence locally
 }
 async function attach(p,pubkey){
  if(!loading)loading=setup()
  await loading
  const remote=await crypto.subtle.importKey('raw',decode(pubkey),algorithm,false,[])
  p.secret=await crypto.subtle.deriveKey({name:'ECDH',public:remote},pair.privateKey,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  p.cursor=0;p.next=0;p.frames=[]
  p.gain=ctx.createGain();p.gain.gain.value=settings.voice/100;p.gain.connect(ctx.destination)
 }
 async function packet(p){
  const parts=[]
  for(const f of frames.slice()){
   let cached=p.frames.find(c=>c.id===f.id)
   if(!cached){
    const iv=crypto.getRandomValues(new Uint8Array(12))
    const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(token,p.token,f.id)},p.secret,f.bytes)
    cached={id:f.id,body:encode(iv)+encode(new Uint8Array(cipher))}
   }
   parts.push(cached)
  }
  p.frames=parts
  return {to:p.seat,target:p.token,parts}
 }
 async function receive(p,parts){
  for(const {id,body} of parts){
   if(ended||id<=p.cursor)continue
   const iv=decode(body.slice(0,16)),data=decode(body.slice(16))
   const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad(p.token,token,id)},p.secret,data)
   if(ended||raw.byteLength!==3000)continue
   const b=ctx.createBuffer(1,3000,12000),floats=b.getChannelData(0),bytes=new Uint8Array(raw)
   for(let j=0;j<bytes.length;j++)floats[j]=decodeTable[bytes[j]]
   const src=ctx.createBufferSource()
   src.buffer=b;src.connect(p.gain)
   const t=ctx.currentTime
   if(p.next<t||p.next>t+.82)p.next=t+.065
   src.start(p.next);p.next+=.25
   p.cursor=id;p.received=Date.now()
  }
 }
 function stop(){
  ended=true;frames.length=0;input?.disconnect()
  if(reader){reader.port.onmessage=null;reader.port.close();reader.disconnect()}
 }
 return {pub,attach,packet,receive,stop}
}
