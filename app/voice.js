import {intercom} from './intercom.js'
import {settings} from './settings.js'
const nonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('')
function iceReady(pc){
 if(pc.iceGatheringState==='complete')return Promise.resolve()
 return new Promise(resolve=>{
  const end=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',change);resolve()}
  const change=()=>{if(pc.iceGatheringState==='complete'||pc.signalingState==='closed')end()}
  const timer=setTimeout(end,3400)
  pc.addEventListener('icegatheringstatechange',change)
 })
}
const release=stream=>stream?.getTracks().forEach(t=>t.stop())
// Only the lower numbered seat offers. A new session invalidates delayed
// offers, and a new offer nonce invalidates old answers after a retry.
const connected=p=>!!p&&(p.secret?Date.now()-p.received<4200:p.pc.connectionState==='connected')
export function teamVoice({seat,request,ctx,render,notice}){
 let session=null
 function closePeer(p){
  p.pc.ontrack=p.pc.onconnectionstatechange=null
  p.source?.disconnect();p.gain?.disconnect()
  if(p.audio){p.audio.pause();p.audio.srcObject=null}
  p.pc.close()
 }
 function stop(message){
  const s=session
  if(!s)return
  session=null
  clearTimeout(s.timer)
  s.backup?.stop();release(s.stream)
  for(const p of s.peers.values())closePeer(p)
  s.peers.clear()
  if(s.stream)request({token:s.token,off:true}).catch(()=>{})
  render('off',0)
  if(message)notice(message)
 }
 function refresh(s){
  if(session!==s)return
  const count=[...s.peers.values()].filter(connected).length
  render('on',count)
 }
 function createPeer(s,remote){
  const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]})
  const p={pc,token:remote.token,nonce:nonce(),time:Date.now(),seat:remote.seat}
  s.peers.set(p.seat,p)
  pc.onconnectionstatechange=()=>refresh(s)
  pc.ontrack=e=>{
   if(session!==s||e.track.kind!=='audio'||s.peers.get(p.seat)!==p)return
   const stream=e.streams[0]||new MediaStream([e.track])
   // Attach a muted sink for browsers that require one for remote audio.
   p.audio=new Audio();p.audio.muted=true;p.audio.srcObject=stream
   p.audio.play().catch(()=>{})
   p.source=ctx.createMediaStreamSource(stream);p.gain=ctx.createGain()
   p.gain.gain.value=settings.voice/100
   p.source.connect(p.gain);p.gain.connect(ctx.destination)
  }
  pc.addTrack(s.stream.getAudioTracks()[0],s.stream)
  return p
 }
 async function negotiate(s,p,link){
  const {pc}=p
  p.busy=true
  try{
   if(seat<p.seat){
    if(!pc.localDescription)await pc.setLocalDescription(await pc.createOffer())
    else if(link?.type==='answer'&&link.nonce===p.nonce&&!pc.remoteDescription){
     await pc.setRemoteDescription({type:link.type,sdp:link.sdp});return
    }else return
   }else{
    if(link?.type!=='offer'||pc.remoteDescription)return
    p.nonce=link.nonce
    await pc.setRemoteDescription({type:link.type,sdp:link.sdp})
    await pc.setLocalDescription(await pc.createAnswer())
   }
   await iceReady(pc)
   if(session!==s||s.peers.get(p.seat)!==p)return
   const {sdp,type}=pc.localDescription
   if(!/^a=candidate:/m.test(sdp)){p.failed=true;return}
   p.link={to:p.seat,target:p.token,nonce:p.nonce,type,sdp}
  }catch{p.failed=true}
  finally{p.busy=false}
 }
 async function poll(s){
  if(session!==s)return
  const begun=performance.now()
  try{
   const current=Array.from(s.peers.values())
   const links=current.filter(p=>!p.secret&&p.link&&!connected(p)).map(p=>p.link)
   const audio=await Promise.all(current.filter(p=>p.secret).map(p=>s.backup.packet(p)))
   if(session!==s)return
   const result=await request({token:s.token,links,audio,pub:s.backup.pub})
   if(session!==s)return
   if(result.disconnected)return stop('Jamoa bilan ovozli aloqa uzildi.')
   const {peers}=result
   for(const [i,p] of s.peers){
    const r=peers.find(q=>q.seat===i&&q.token===p.token)
    const newOffer=!p.secret&&i<seat&&r?.link?.type==='offer'&&r.link.nonce!==p.nonce&&!p.busy
    if(!r||newOffer){
     closePeer(p);s.peers.delete(i)
    }
   }
   for(const r of peers){
    if(session!==s)return
    if(r.seat<seat&&!r.link&&!r.parts&&!s.peers.has(r.seat))continue
    const p=s.peers.get(r.seat)||createPeer(s,r)
    const bad=p.failed||p.pc.connectionState==='failed'||(!connected(p)&&Date.now()-p.time>12000)
    if(!p.secret&&r.pub&&(bad||r.parts)){
     closePeer(p)
     await s.backup.attach(p,r.pub)
     if(session!==s){p.gain.disconnect();return}
    }
    if(p.gain)p.gain.gain.setTargetAtTime(settings.voice/100,ctx.currentTime,.02)
    if(p.secret){
     if(r.parts)await s.backup.receive(p,r.parts)
    }else if(!p.busy&&!p.pc.remoteDescription)negotiate(s,p,r.link)
   }
   refresh(s);s.errors=0
  }catch{
   if(session!==s)return
   if(++s.errors>=3)return stop('Ovozli chat bilan aloqa uzildi.')
  }
  const fallback=Array.from(s.peers.values()).some(p=>p.secret)
  if(session===s)s.timer=setTimeout(()=>poll(s),fallback?Math.max(15,248-(performance.now()-begun)):1050)
 }
 async function start(){
  if(session)return
  if(!globalThis.isSecureContext||!navigator.mediaDevices?.getUserMedia||!globalThis.RTCPeerConnection||!ctx)return notice('Ovozli chat uchun HTTPS yoki localhost va mos brauzer kerak.')
  const s=session={token:nonce(),peers:new Map(),errors:0}
  render('waiting',0)
  try{
   ctx.resume().catch(()=>{})
   const stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
   if(session!==s){release(stream);return}
   s.stream=stream
   const track=stream.getAudioTracks()[0]
   if(!track)throw Error()
   track.onended=()=>{if(session===s)stop('Mikrofon uzildi.')}
   s.backup=await intercom(ctx,stream,s.token)
   if(session!==s){s.backup.stop();return}
   refresh(s)
   notice('Mikrofon yoqildi. Chatdan chiqish uchun Y yoki mikrofonni bosing.')
   poll(s)
  }catch(e){
   if(session===s)stop(e.name==='NotAllowedError'?'Mikrofonga ruxsat berilmadi. Brauzerdagi sayt ruxsatlarini tekshiring.':'Mikrofon topilmadi yoki boshqa ilovada band.')
  }
 }
 return {start,stop,get active(){return !!session},connected:i=>connected(session?.peers.get(i))}
}
