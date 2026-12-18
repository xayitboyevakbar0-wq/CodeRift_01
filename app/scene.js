import {airClock,airPose} from './air.js'
import {movementLog,prediction} from './prediction.js'
import {arsenal,trajectory} from './weapons.js'
import {launch,trace} from './flight.js'
import {settings,lookScale} from './settings.js'
import {tracers} from './tracers.js'
import {mouseLook} from './look.js'
import * as T from './three.mjs'
import {world} from './world.js'
import {rig} from './rig.js'
import {decorate,remote} from './models.js'
import {synth} from './audio.js'
import {WALK,RUN,field,syncStructures,move,block,eye as height,floor,center,clip,colors,teams,active,coreOpen} from './field.js'
const {min,max,abs,cos,sin,atan2,hypot,exp,PI}=Math
const V=(...a)=>new T.Vector3(...a),id=s=>document.getElementById(s),tau=2*PI
export function battle(view,opts){
 const hud=id('overlay'),c=hud.getContext('2d'),stage=view.parentNode
 let snap=opts.initial,me=snap.seat,team=me>>2,hero={...snap.me}
 const map=field(snap.n),w=world(view,hud,map),{camera}=w
 const buildings=decorate(w,map),{body,animate,muzzles,jets,helm}=rig(w,opts.skin,team)
 // Keep the camera clear of rails, glowing corners and other solid trim.
 const bounds={solids:map.solids.map(o=>({...o,w:o.w+.30,d:o.d+.30}))}
 function structures(v){
  syncStructures(map,v.bases)
  bounds.solids.forEach((b,i)=>b.h=map.solids[i].h+.18)
 }
 structures(snap)
 const actors=snap.units.map((u,j)=>j===me?null:remote(w,u)),audio=synth(opts.ctx)
 const ctl=new AbortController(),on=(t,k,fn)=>t.addEventListener(k,fn,{signal:ctl.signal})
 const sound=k=>{if(opts.sound())audio.play(k)}
 function nearby(kind,s){
  if(!opts.sound())return
  const dx=s.x-hero.x,dz=s.z-hero.z,d=hypot(dx,s.y-hero.y,dz)
  audio.play(kind,1/(1+(d/(kind==='heavy'?21:13))**2),(cos(yaw)*dx+sin(yaw)*dz)/max(1,d))
 }
 let yaw=hero.yaw,pitch=-.042,cam=opts.cam,clock=0,ms=17,frame,last=0,done=false
 let drag=null,stick=[0,0],keys=new Set(),pose=0,seq=1,shot=0,hit=0,mark=0,down=0,kick=0,shoot=false,aiming=false,hand=0,noise=0
 let grounded=true,verticalError=0,nextShot=0,zoom=0,change=0
 let autoTimer=0
 let weapon=snap.me.weapon||0,shotId=snap.me.handled||0,pending=[],tapUntil=0
 const padDrag=new Map()
 const motion=movementLog(),pred=prediction(),skyTime=airClock(snap.tick)
 pred.reset(performance.now())
 motion.record({yaw},performance.now())
 const rounds=tracers(snap),flashes=[],bursts=[],presses={}
 const aim=V(),right=V(),origin=V(),held=k=>+keys.has(k)
 let targetYaw=yaw,targetPitch=pitch,arm=1,overShoulder=cam===3
 function cancelLook(){targetYaw=yaw;targetPitch=pitch}
 const mouse=mouseLook(view,on,look,()=>{shoot=false;aiming=false;drag=null;cancelLook()},opts.disabled)
 function release(){clear();mouse.pause()}
 function clear(){
  cancelLook();clearTimeout(autoTimer);tapUntil=0;padDrag.clear();stick=[0,0];keys.clear();drag=null;shoot=false;aiming=false;id('nub')?.removeAttribute('style');recordMotion()
 }
 function look(x,y,touch=false){
  const m=lookScale(touch,aiming)*(aiming&&weapon===2?.52:1)
  targetYaw+=x*m;targetPitch=clip(targetPitch-y*m,-1.32,1.22)
 }
 function ammo(){
  const left=(snap.me.weapon||0)===weapon?snap.me.ammo:snap.me.magazines?.[weapon]??arsenal[weapon].clip
  return max(0,left-pending.filter(r=>r.weapon===weapon).length)
 }
 function loading(){return (snap.me.weapon||0)===weapon&&!!snap.me.reload}
 function mag(){
  const gun=arsenal[weapon]
  for(const [key,v] of [['ammo',ammo()],['capacity',gun.clip],['magText',loading()?'O‘QDON…':gun.name+'  ›']]){
   const node=id(key)
   if(node)node.textContent=String(v)
  }
 }
 function select(i){
  if(i===weapon||opts.disabled()||!snap.me.hp)return
  weapon=i;change=1;tapUntil=0;delete presses.reload
  mag();sound('switch');opts.wake?.()
 }
 // A slow frame must not postpone the next sound and input until the
 // following paint. The same nextShot gate also protects the RAF path.
 function armTimer(){
  clearTimeout(autoTimer)
  if(!shoot&&!held('KeyE'))return
  autoTimer=setTimeout(()=>{
   if(!done&&(shoot||held('KeyE')))discharge(performance.now())
  },max(1,Math.ceil(nextShot-performance.now())))
 }
 function discharge(now,tap=false){
  if(!snap.me.hp||opts.disabled()||document.hidden||loading()||pending.length>=12||!ammo())return
  if(now<nextShot){
   if(tap&&nextShot-now<85)tapUntil=now+90
   armTimer()
   return
  }
  const gun=arsenal[weapon]
  nextShot=(tap?now:max(now-18,nextShot))+gun.gap*100
  armTimer()
  tapUntil=0
  const r={id:++shotId,yaw,pitch,weapon,life:snap.me.life||0}
  pending.push(r)
  shot=1;kick=gun.kick
  if(opts.sound())audio.shot(weapon)
  mag()
  // Render on the first frame even if the network is busy. No HP is
  // changed here. Use the shared collision routine with a frozen snapshot.
  const g={tick:0,id:0,flights:[],units:snap.units.map(([x,y,z,yaw,hp,pose,,kind,t],id)=>({id,x,y,z,yaw,hp,pose,kind,t}))}
  const p=launch(g,hero,'rifle',...trajectory(hero,r))
  for(;g.tick<16;g.tick++){
   const h=trace(g,map,p,[])
   if(h){
    const {x,y,z,material}=h
    rounds.predict({...p,token:r.id,duration:h.time,end:{x,y,z,material,dealt:0,victim:-1}},clock)
    break
   }
  }
  opts.wake?.()
 }
 function action(code){
  if(!snap.me.hp)return
  if(code==='Space'&&hero.fly<=0){if(grounded){hero.vy=8.3;grounded=false;pose=0}presses.jump=++seq;sound('jump')}
  if(code==='KeyF'){
   if(hero.fly>0||snap.me.cool<=snap.tick){
    if(hero.fly<=0){hero.fly=6;pose=0;sound('boost')}else hero.fly=0
    presses.fly=++seq
   }
  }
  if(code==='KeyR'){presses.reload=++seq;opts.wake?.()}
  if(code==='switch'||code==='KeyQ')select((weapon+1)%arsenal.length)
  if(code==='aim')aiming=!aiming
  if(/^Digit[1-5]$/.test(code))select(+code.at(-1)-1)
  if(code==='shoot'||code==='KeyE'){
   if(code==='shoot')shoot=true
   discharge(performance.now(),true)
  }
  const mode={ControlLeft:1,ControlRight:1,KeyX:2,KeyZ:3,KeyB:4}[code]
  if(mode&&!hero.fly)pose=pose===mode?0:mode
 }
 function input(){
  const out={yaw,pitch,pose,weapon,rounds:pending,...presses}
  if(opts.disabled()||document.hidden||!snap.me.hp)return out
  return {...out,shoot:shoot||!!held('KeyE'),run:!!(held('ShiftLeft')||held('ShiftRight')||hypot(...stick)>.91),
   up:!!held('Space'),down:!!(held('ControlLeft')||held('ControlRight')),f:clip(held('KeyW')-held('KeyS')-stick[1],-1,1),s:clip(held('KeyD')-held('KeyA')+stick[0],-1,1)}
 }
 function recordMotion(){
  if(motion.record(input(),performance.now()))opts.wake?.()
 }
 function networkInput(){
  const o=input()
  return {...o,motion:motion.packet(o,performance.now())}
 }
 on(window,'blur',clear)
 on(document,'visibilitychange',()=>{clear();audio.mix(false,false,0)})
 on(document,'keydown',e=>{
  if(id('controlsPanel')?.open)return
  if(e.code==='KeyY'&&!e.repeat&&e.target.tagName!=='INPUT'){e.preventDefault();opts.keys('voice');return}
  if(e.code==='KeyP'&&!opts.disabled()&&!e.repeat&&e.target.tagName!=='INPUT'){e.preventDefault();opts.keys('settings');return}
  if(e.key==='Escape'){
   if(opts.disabled()){e.preventDefault();opts.keys('close')}
   else mouse.show()
   return
  }
  if(e.target.tagName==='INPUT'||e.metaKey||e.altKey)return
  if(e.code==='KeyM'&&!e.repeat&&!id('controlsPanel')?.open){
   if(!opts.disabled()||id('boardPanel')){e.preventDefault();opts.keys('board')}
   return
  }
  if(e.code==='Tab'){e.preventDefault();if(!e.repeat)opts.keys('score');return}
  if(opts.disabled())return
  if(!['Digit1','Digit2','Digit3','Digit4','Digit5','KeyQ','KeyW','KeyA','KeyS','KeyD','KeyC','KeyX','KeyB','KeyZ','KeyR','KeyT','KeyF','Space','KeyE','KeyV','ShiftLeft','ShiftRight','ControlLeft','ControlRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))return
  e.preventDefault()
  if(e.repeat)return
  if(e.code==='KeyV')return opts.keys('cam')
  if(e.code==='KeyT')return opts.keys('code')
  if(e.code==='KeyC')return mouse.toggle()
  mouse.capture()
  keys.add(e.code)
  action(e.code)
  recordMotion()
 })
 on(document,'keyup',e=>{if(keys.delete(e.code))recordMotion()})
 on(view,'contextmenu',e=>e.preventDefault())
 on(view,'wheel',e=>{
  if(mouse.active()&&e.deltaY){e.preventDefault();select((weapon+arsenal.length+Math.sign(e.deltaY))%arsenal.length)}
 })
 on(view,'mousedown',e=>{
  if(!mouse.active()||e.sourceCapabilities?.firesTouchEvents)return
  view.focus({preventScroll:true})
  mouse.capture()
  if(e.button===0)action('shoot')
  if(e.button===2)aiming=true
 })
 on(window,'mouseup',e=>{
  if(e.button===0)shoot=false
  if(e.button===2)aiming=false
 })
 on(view,'pointerdown',e=>{
  if(e.pointerType==='mouse'||opts.disabled())return
  view.focus({preventScroll:true})
  drag={x:e.clientX,y:e.clientY,id:e.pointerId}
  try{view.setPointerCapture(e.pointerId)}catch{}
 })
 on(view,'pointermove',e=>{
  if(drag?.id===e.pointerId&&!opts.disabled()){
   look((e.clientX-drag.x)*2,(e.clientY-drag.y)*2,true);drag.x=e.clientX;drag.y=e.clientY
  }
 })
 for(const a of ['pointerup','pointercancel'])on(window,a,e=>{
  if(drag?.id===e.pointerId)drag=null
 })
 for(const b of stage.querySelectorAll('[data-pad]')){
  const k=b.dataset.pad
  function joystick(e){
   let r=b.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.41),y=(e.clientY-r.top-r.height/2)/(r.height*.41),s=max(1,hypot(x,y))
   stick=[x/s,y/s];recordMotion();id('nub').style.transform='translate('+stick[0]*105+'%,'+stick[1]*105+'%)'
  }
  on(b,'pointerdown',e=>{
   if(opts.disabled())return
   e.preventDefault();view.focus({preventScroll:true});b.setPointerCapture(e.pointerId)
   if(k==='shoot'||k==='aim')padDrag.set(e.pointerId,[e.clientX,e.clientY])
   if(k==='stick')joystick(e);else {keys.add(k);action(k)}
  })
  if(k==='stick')on(b,'pointermove',e=>{if(b.hasPointerCapture(e.pointerId))joystick(e)})
  if(k==='shoot'||k==='aim')on(b,'pointermove',e=>{
   const last=padDrag.get(e.pointerId)
   if(!last||opts.disabled())return
   look((e.clientX-last[0])*2,(e.clientY-last[1])*2,true)
   last[0]=e.clientX;last[1]=e.clientY
  })
  on(b,'lostpointercapture',e=>{padDrag.delete(e.pointerId);if(k==='stick'){stick=[0,0];recordMotion();id('nub').removeAttribute('style')}else keys.delete(k)
   if(k==='shoot')shoot=false
  })
 }
 function sparks(p,col,count){
  for(let i=0;i<(settings.quality==='fast'?2:count)&&bursts.length<(settings.quality==='fast'?44:150);i++)bursts.push({p:p.clone(),c:col,v:V((Math.random()-.5)*6,Math.random()*5,(Math.random()-.5)*6),life:.11+Math.random()*.37})
 }
 let rtt=0,statsAt=0,packetAt=0,blendLeft=0,cadence=.232
 const monitor=id('statsPanel')
 function update(v,delay=0,sentAt=performance.now()-delay){
  if(delay>0)rtt=delay
  if(v.tick>snap.tick){
   skyTime.sync(v.tick,v.tickAge)
   // Spread each update over a full polling interval, so bots don't stop
   // and accelerate again between two snapshots.
   if(packetAt)cadence+=.3*(clip(clock-packetAt,.13,.38)-cadence)
   packetAt=clock
   blendLeft=clip(.5*cadence+.5*(v.tick-snap.tick)*.1,.12,.34)
  }
  let old=snap.me,p=v.me
  const renewed=p.hp>0&&(!old.hp||old.life!==p.life)
  if(!p.hp||renewed||old.life!==p.life){pending=[];nextShot=0;delete presses.reload}
  else pending=pending.filter(r=>r.id>(p.handled||0))
  shotId=max(shotId,p.handled||0)
  if(renewed){yaw=p.yaw;pitch=-.041;pose=0;clear()}
  if(!p.hp&&old.hp){clear();pose=0;down=0}
  if(p.reload&&!old.reload)sound('reload')
  if(renewed){
   hero={...p};verticalError=0;grounded=true
   const now=performance.now()
   pred.reset(now);motion.reset();motion.record({yaw},now)
  }else if(p.hp&&v.tick>snap.tick){
   pred.sync(hero,p,sentAt-clip(v.tickAge||0,0,100))
   verticalError=p.y-hero.y
   if(p.last.fly===presses.fly||!presses.fly)hero.fly=p.fly
  }
  snap=v;structures(v);mag()
  rounds.update(v,clock)
 }
 function frameCamera(dt){
  const d=cam===3||!snap.me.hp
  const eyeHeight=height(hero)
  hand+=(eyeHeight-hand)*(1-exp(-dt*19))
  origin.set(hero.x,hero.y+hand,hero.z)
  aim.set(sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch));right.set(cos(yaw),0,sin(yaw))
  zoom+=((aiming?1:0)-zoom)*(1-exp(-dt*17))
  change*=exp(-dt*11)
  const offset=d?Math.min(1.03-.354*zoom,view.clientWidth/view.clientHeight*.735):0
  const back=d?3.83-1.85*zoom:0
  const goal=origin.clone().addScaledVector(right,offset).addScaledVector(aim,-back)
  if(d)goal.y+=.33+down*.5
  let a=block(bounds,origin.x,origin.y,origin.z,goal.x,goal.y,goal.z)
  if(a<1)a=max(0,a-.082)
  if(goal.y<.26)a=min(a,(origin.y-.26)/(origin.y-goal.y))
  // Pull in immediately at a wall, ease back out, and avoid rapid view toggles.
  arm=a<arm?a:arm+(a-arm)*(1-exp(-dt*12))
  if(!d)arm=1
  overShoulder=d&&(!snap.me.hp||arm*back>(overShoulder?.72:1.03))
  a=overShoulder?arm:0
  camera.position.copy(origin).lerp(goal,a)
  camera.rotation.set(pitch-.014*a+kick*.54,-yaw+atan2(offset*a,24)+kick*.14*sin(clock*22),0,'YXZ')
  const fov=aiming?settings.fov*arsenal[weapon].zoom:settings.fov+4*clip((hero.speed-WALK)/(RUN-WALK),0,1)+(hero.fly?3:0)
  camera.fov+=(fov-camera.fov)*(1-exp(-dt*11));camera.updateProjectionMatrix()
  return overShoulder?3:1
 }
 const tmp=V(),vec=V()
 function paint(dt){
  const W=hud.width,H=hud.height,cx=W/2,cy=H/2,unit=clip(H/685,.75,1.8),scale=H/2*camera.projectionMatrix.elements[5]
  c.clearRect(0,0,W,H)
  function project(p){
   tmp.copy(p).applyMatrix4(camera.matrixWorldInverse)
   const s=-scale/tmp.z
   return {x:cx+s*tmp.x,y:cy-s*tmp.y,s}
  }
  function line(x,y,u,v,color,width){
   c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  function disc(x,y,r,col,width){
   if(r<.1||!isFinite(r))return
   c.beginPath();c.arc(x,y,r,0,tau)
   if(width){c.lineWidth=width;c.strokeStyle=col;c.stroke()}else {c.fillStyle=col;c.fill()}
  }
  function glow(q,r,color){
   if(q.s<=0||!isFinite(r)||r<1)return
   r=min(r,H*.6)
   const g=c.createRadialGradient(q.x,q.y,.01,q.x,q.y,r)
   g.addColorStop(0,'#ffffffec');g.addColorStop(.19,color+'cf');g.addColorStop(.54,color+'49');g.addColorStop(1,color+'00')
   disc(q.x,q.y,r,g)
  }
  c.save();c.globalCompositeOperation='lighter'
  if(body.visible&&snap.me.hp){
   for(let g of w.glints.slice(0,3)){
    let q=project(g.model.getWorldPosition(vec));glow(q,q.s*g.radius*.74,colors[team])
   }
   if(hero.fly>0)for(let j of jets){
    const p=j.getWorldPosition(V()),a=project(p),b=project(p.add(V(0,-.85-Math.random()*.34,0)))
    if(a.s>0&&b.s>0){line(a.x,a.y,b.x,b.y,'#19caff99',a.s*.113);line(a.x,a.y,b.x,b.y,'#dfffff',a.s*.038);glow(a,a.s*.27,'#11cffd')}
   }
  }
  if(shot>0){
   let q=project(muzzles[body.visible?0:1].getWorldPosition(vec))
   glow(q,min(H*.19,q.s*.21)*shot,'#ff9134')
  }
  function begin(s){
   if(s.kind==='power'){nearby('heavy',s);return V(s.x,s.y,s.z)}
   const local=s.from===me
   const barrel=local?muzzles[body.visible?0:1]:actors[s.from].muzzle
   const a=barrel.getWorldPosition(V())
   if(!local&&noise<=0&&hypot(hero.x-s.x,hero.z-s.z)<28){
    nearby(s.kind==='tank'||s.kind==='jet'?'heavy':'distant',s);noise=.115+Math.random()*.046
   }
   // Don't bend an old shot toward a new position after a respawn.
   if(hypot(a.x-s.x,a.y-s.y,a.z-s.z)>3.85)return V(s.x,s.y,s.z)
   return a
  }
  function visible(p){
   const eye=camera.position
   return block(map,eye.x,eye.y,eye.z,p.x,p.y,p.z)>.975
  }
  function draw(s,a,b){
   const p=project(a),q=project(b)
   if(q.s<=0||q.x< -95||q.y< -95||q.x>W+95||q.y>H+95||!visible(b))return
   const heavy=s.kind==='power'||s.kind==='tank'||s.kind==='jet'
   const col=heavy?'#ff9f38':s.from===me?'#ffbb53':colors[snap.units[s.from][8]]
   const width=unit*(heavy?3.3:s.from===me?1.95:1.22)
   if(p.s>0){
    line(p.x,p.y,q.x,q.y,col+'4b',width*3.8)
    line(p.x,p.y,q.x,q.y,col+'dc',width*1.43)
    line(p.x*.38+q.x*.62,p.y*.38+q.y*.62,q.x,q.y,'#fffce7',width*.78)
   }
   if(settings.quality!=='fast'||s.from===me)glow(q,clip(q.s*(heavy?.66:.215),width*3.4,width*10),col)
   disc(q.x,q.y,width*1.07,'#fff6cc')
  }
  function finish(s){
   const {x,y,z,dealt,victim,material}=s.end
   const own=s.from===me,incoming=victim===me&&dealt>0
   const heavy=s.kind==='power'||s.kind==='tank'||s.kind==='jet'
   const pos=V(x,y,z),dx=x-hero.x,dz=z-hero.z
   const range=hypot(dx,y-hero.y-hand,dz)
   const pan=clip((cos(yaw)*dx+sin(yaw)*dz)/max(1,range),-.96,.96)
   if(incoming){hit=min(1,.75+hit*.45);kick=max(kick,.033)}
   if(own&&dealt)mark=.145
   if(s.confirmation){if(visible(pos))sparks(pos,'#ff4930',4);return}
   if(opts.sound()){
    const volume=incoming?.74:own?(dealt?.63:.42):min(.26,(heavy?.4:.215)/(1+(range/8)**2))
    audio.impact(incoming?'incoming':material,volume,pan)
   }
   if(!visible(pos))return
   const strong=!!dealt||heavy,near=own||incoming
   flashes.push({pos,age:0,strong,heavy,own,near,life:near?(strong?.21:.16):.14})
   sparks(pos,heavy?'#ffac46':dealt?'#ff4930':'#ffbe64',heavy?13:dealt?6:3)
  }
  rounds.step(clock,dt,begin,draw,finish)

  for(let j=bursts.length-1;j>=0;j--){
   const b=bursts[j];b.life-=dt
   if(b.life<=0){bursts.splice(j,1);continue}
   let q=project(b.p);b.v.y-=dt*9.7;b.p.addScaledVector(b.v,dt);let p=project(b.p)
   if(q.s>0&&p.s>0)line(q.x,q.y,p.x,p.y,b.c,min(4,1.75*unit))
  }
  c.restore()
  // Draw the red contact pulse in normal compositing so it stays red on
  // pale surfaces. Only the player taking damage gets the edge vignette.
  c.save()
  for(let i=flashes.length-1;i>=0;i--){
   const f=flashes[i],t=f.age/f.life
   f.age+=dt
   if(t>=1){flashes.splice(i,1);continue}
   const q=project(f.pos)
   if(q.s<=0||q.x< -100||q.x>W+100||q.y< -100||q.y>H+100)continue
   const radius=clip(q.s*(f.heavy?1.11:f.strong?.52:.36),unit*(f.own?10:5),unit*(f.heavy?47:f.near?27:18))
   c.globalAlpha=(1-t)**1.28*(f.near?.98:f.strong?.77:.62)
   const r=radius*(.7+.74*t)*(f.near?1:.76)
   const g=c.createRadialGradient(q.x,q.y,0,q.x,q.y,r)
   g.addColorStop(0,'#fff6d8');g.addColorStop(.17,'#ff6545');g.addColorStop(.36,'#ff1433')
   g.addColorStop(.65,'#ed102594');g.addColorStop(1,'#ee152600')
   disc(q.x,q.y,r,g)
   disc(q.x,q.y,r*(.47+t*.46),'#ff363bf3',unit*(f.strong?2.1:1.2))
  }
  if(hit>.01){
   c.globalAlpha=hit
   const border=c.createRadialGradient(cx,cy,min(cx,cy)*.46,cx,cy,hypot(cx,cy))
   border.addColorStop(0,'#e2092900');border.addColorStop(.44,'#ea102522');border.addColorStop(1,'#ff1324be')
   c.fillStyle=border;c.fillRect(0,0,W,H)
  }
  c.restore()
  if(!snap.me.hp){c.fillStyle='#1016246e';c.fillRect(0,0,W,H)}

  const font=clip(W/99,12,17)
  c.textAlign='center';c.font='bold '+font+'px Arial'
  for(const row of map.bases)for(const b of row){
   const hp=snap.bases[b.t].hp[b.i]
   if(!hp)continue
   const q=project(vec.set(b.x,b.h+(b.i===4?3.15:1.01),b.z))
   if(q.s<=0||q.x<0||q.x>W||q.y<=0||q.y>H)continue
   const label=b.i===4?teams[b.t].toUpperCase()+' · '+(coreOpen(snap.bases[b.t])?'YADRO':'5'):''+(b.i+1)
   const len=c.measureText(label).width+font*1.3
   c.fillStyle='#07111ee8';c.fillRect(q.x-len/2,q.y-font,len,font*1.55)
   c.fillStyle=colors[b.t];c.fillText(label,q.x,q.y+font*.11)
   c.fillRect(q.x-len/2,q.y+font*.5,len*hp/(b.i===4?400:320),2.2*unit)
  }
  const badges=[]
  function nameplate(i,q){
   const label=snap.seats[i],hue=colors[i>>2]
   if(!label||!(q.s>0)||q.x<0||q.x>W||q.y<0||q.y>H)return
   const size=clip(font+(q.s>24?1:0),12,18),live=opts.connected?.(i)
   c.font='bold '+size+'px Arial'
   const wid=Math.ceil(c.measureText(label).width)+18+(live?12:0),h=size+8
   const x=clip(Math.round(q.x),wid/2+3,W-wid/2-3)
   let y=Math.round(q.y)-h-4
   for(let n=0;n<3&&badges.some(b=>abs(x-b.x)<(wid+b.wid)/2+3&&abs(y-b.y)<h+2);n++)y-=h+3
   if(y<1)return
   badges.push({x,y,wid})
   c.fillStyle='#050e1eed';c.fillRect(x-wid/2,y,wid,h)
   c.fillStyle=hue;c.fillRect(x-wid/2,y,3,h)
   c.fillStyle='#f1f7ff';c.fillText(label,x+(live?-4:1),y+size+2)
   if(live)disc(x+wid/2-9,y+h/2,3.1,'#48efac')
  }
  if(body.visible&&snap.me.hp&&snap.seats[me]){
   helm.getWorldPosition(vec);vec.y+=.37
   nameplate(me,project(vec))
  }
  for(let i=0;i<actors.length;i++){
   let a=actors[i],u=snap.units[i]
   if(!a||!a.g.visible||!u[4])continue
   const p=a.g.position,t=u[8],human=snap.seats[i]&&a.head
   if(human)a.head.getWorldPosition(vec)
   else vec.set(p.x,p.y+(u[7]==='tank'?2:u[7]==='jet'?1.1:u[5]===2?.42:1.72),p.z)
   if(block(map,origin.x,origin.y,origin.z,vec.x,vec.y,vec.z)<.986)continue
   vec.y+=human?.39:.67
   const q=project(vec)
   if(!(q.s>0)||q.y<0||q.y>H||q.x<0||q.x>W)continue
   const hue=colors[t]
   if(human)nameplate(i,q)
   const r=clip(q.s*.31,4,17)
   line(q.x-r,q.y,q.x+r,q.y,'#09152dce',5*unit)
   line(q.x-r,q.y,q.x-r+2*r*u[4]/({bot:66,player:125,tank:380,jet:210}[u[7]]),q.y,hue,2.38*unit)
  }
  // Radar rotates with the view.
  if(W>670){
   const r=clip(W*.048,47,87),X=r+22*unit,Y=r+94*unit
   c.save();c.translate(X,Y)
   disc(0,0,r,'#071323b0');disc(0,0,r,'#c7f3ff6e',1.2*unit);disc(0,0,r*.53,'#b9efff36',1)
   c.beginPath();c.arc(0,0,r,0,tau);c.clip()
   c.rotate(-yaw)
   let sc=r/51
   for(let j=0;j<snap.n;j++){
    const b=center(snap.n,j)
    if(active(snap.bases[j])){
     const dx=b.x-hero.x,dz=b.z-hero.z,k=Math.min(sc,(r-6)/Math.hypot(dx,dz))
     disc(dx*k,dz*k,5*unit,colors[j],2*unit)
    }
   }
   for(let i=0;i<snap.units.length;i++){
    const u=snap.units[i]
    if(!u[4])continue
    const p=actors[i]?.g.position||hero
    disc((p.x-hero.x)*sc,(p.z-hero.z)*sc,2*unit,colors[u[8]])
   }
   c.rotate(yaw);c.beginPath();c.moveTo(0,-8*unit);c.lineTo(-6*unit,6*unit);c.lineTo(6*unit,6*unit);c.closePath();c.fillStyle='white';c.fill()
   c.restore()
  }
  if(weapon===2&&zoom>.1&&snap.me.hp){
   c.save();c.globalAlpha=zoom
   const r=min(W,H)*.44
   c.beginPath();c.rect(0,0,W,H);c.moveTo(cx+r,cy);c.arc(cx,cy,r,0,tau,true)
   c.fillStyle='#020915e8';c.fill('evenodd')
   c.strokeStyle='#020817';c.lineWidth=unit*5;c.stroke()
   for(let j=0;j<4;j++){
    const x=cos(j*PI/2),y=sin(j*PI/2)
    line(cx+x*10,cy+y*10,cx+x*r,cy+y*r,'#0b1522',unit*1.5)
    for(let h=1;h<=5;h++){
     const u=cx+x*h*r*.14,v=cy+y*h*r*.14
     line(u-4*y,v-4*x,u+4*y,v+4*x,'#071624',unit*1.3)
    }
   }
   c.restore()
  }
  c.save();c.shadowColor='#031a31';c.shadowBlur=3*unit
  for(let j=0;j<4;j++){
   const angle=j*PI/2+(mark>0?.785:0),s=sin(angle),t=cos(angle),d=6+shot*4
   line(cx+s*d*unit,cy+t*d*unit,cx+s*(d+8)*unit,cy+t*(d+8)*unit,mark>0?'#ff3142':'#fff',(mark>0?2.95:1.94)*unit)
  }
  disc(cx,cy,unit*1.65,'#fff');c.restore()
 }
 function loop(now){
  if(done)return
  const elapsed=last?now-last:16,dt=clip(elapsed*.001,.001,.067);last=now
  ms=ms*.95+.05*min(elapsed,160)
  if(document.hidden){last=0;frame=requestAnimationFrame(loop);return}
  clock+=dt
  if(ms>29||ms<21)w.lowDetail=settings.quality==='auto'&&ms>29
  if(settings.quality!=='auto')w.lowDetail=false
  if(monitor?.isConnected){
   if(monitor.hidden!==!settings.stats)monitor.hidden=!settings.stats
   if(settings.stats&&clock>=statsAt){
    monitor.textContent=Math.round(1000/ms)+' FPS'+(rtt?'  ·  '+Math.round(rtt)+' ms':'')
    statsAt=clock+.38
   }
  }
  shot=max(0,shot-dt*8);hit=max(0,hit-dt*2.7);mark-=dt;noise-=dt;kick*=exp(-17*dt)
  if(!opts.disabled()){
   const dx=held('ArrowRight')-held('ArrowLeft'),dy=held('ArrowDown')-held('ArrowUp')
   if(dx||dy)look(dx*dt*688,dy*dt*505)
  }
  mouse.step(dt)
  // Use one orientation for rendering, locomotion and the next server input.
  // This filters event bursts while keeping full turn distance at any FPS.
  const follow=1-exp(-(aiming?55:69)*dt)
  yaw+=(targetYaw-yaw)*follow
  pitch+=(targetPitch-pitch)*follow
  if(abs(targetYaw-yaw)<.00002)yaw=targetYaw
  if(abs(targetPitch-pitch)<.00002)pitch=targetPitch
  if(abs(yaw)>tau){const turn=Math.trunc(yaw/tau)*tau;yaw-=turn;targetYaw-=turn}
  let o=input(),forward=0,strafe=0
  motion.record(o,performance.now())
  hero.pose=hero.fly?0:pose
  if(snap.me.hp){
   const wasX=hero.x,wasZ=hero.z
   const span=clip(elapsed*.001,.001,.1)
   move(hero,{f:0,s:0,...o},span,map)
   const dx=hero.x-wasX,dz=hero.z-wasZ
   pred.travel(now,dx,dz)
   forward=(dx*sin(yaw)-dz*cos(yaw))/span
   strafe=(dx*cos(yaw)+dz*sin(yaw))/span
   pred.correct(hero,map,dt)
   const lift=clip(verticalError*(1-exp(-dt*4)),-4*dt,4*dt)
   hero.y+=lift;verticalError-=lift
   const land=floor(map,hero.x,hero.z)
   if(hero.y<land&&land-hero.y<.6)hero.y=land
   if(!grounded&&hero.y<=land+.02&&hero.vy<-3)sound('land')
   grounded=hero.y<=land+.02
   if((o.shoot||now<tapUntil)&&now>=nextShot)discharge(now)
   down=0
  }else {down=min(1,down+dt*1.69);hero.speed=0;hero.fly=0}
  body.position.set(hero.x,hero.y,hero.z)
  const cameraType=frameCamera(dt)
  const contact=animate(clock,dt,{weapon,zoom,change,forward,strafe,aiming,yaw,pitch,cam:cameraType,flying:hero.fly>0,vertical:hero.vy,shoot:shot,hit,speed:hero.speed,ground:floor(map,hero.x,hero.z),air:!grounded?1:0,bank:o.s||0,death:down,pose:hero.pose,reload:loading()?1:0})
  if(contact)sound('step')
  buildings(snap,clock)
  const flightTick=skyTime.step(clip(elapsed*.001,.001,.12))
  const blend=blendLeft>dt?dt/blendLeft:1
  blendLeft=max(0,blendLeft-dt)
  for(let i=0;i<actors.length;i++){
   const a=actors[i]
   if(!a)continue
   const unit=snap.units[i]
   const air=unit[7]==='jet'&&unit[4]>0?airPose(i,flightTick):null
   a.pose(unit,dt,clock,blend,air)
   if(!a.g.visible)continue
   const p=a.g.position,isTank=snap.units[i][7]==='tank'
   const dx=p.x-hero.x,dz=p.z-hero.z,depth=dx*sin(yaw)-dz*cos(yaw)
   if(depth<.05&&abs(p.y-hero.y)<2.25&&hypot(dx,dz)<(isTank?5.3:4.1)&&
    abs(dx*cos(yaw)+dz*sin(yaw)-min(1,-depth*.28))<(isTank?2.2:.63))a.g.visible=false
  }
  audio.mix(!document.hidden&&opts.sound()&&snap.winner<0,hero.fly>0,hero.speed)
  w.draw(yaw,pitch,clock,ms);paint(dt)
  frame=requestAnimationFrame(loop)
 }
 hand=height(hero);mag();loop(performance.now())
 return {input:networkInput,update,lastEvent:rounds.cursor,release,resume:mouse.resume,camera(v){cam=v;arm=1;overShoulder=cam===3},stop(){done=true;cancelAnimationFrame(frame);clear();mouse.stop();ctl.abort();audio.stop();w.dispose()}}
}
