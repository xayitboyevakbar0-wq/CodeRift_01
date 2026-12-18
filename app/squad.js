import {turnDevice,thumbPad,glyph,tray} from './handheld.js'
import {teamVoice} from './voice.js'
import {makeBoard} from './board.js'
import {showSettings} from './settings.js'
import {teams,colors,roles,skills,poses,total,coreOpen,active,countOn,maxPart} from './field.js'
import {lessons,tech,ranks,symbols,format} from './common.js'
import {icon as I} from './icons.js'
import {battle} from './scene.js'
const el=s=>document.getElementById(s)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(k,v,cls='minor')=>`<button type="button" class="${cls}" data-q="${k}" ${labels[k]?`title="${labels[k]}"`:''}>${v}</button>`
const labels={voice:'Jamoa ovozi · Y',board:'Otryad xaritasi · M',settings:'Sozlamalar · P',askexit:'Jangdan chiqish',audio:'Ovozni boshqarish',score:'Hisob · Tab',cam:'Kamerani almashtirish · V',invite:'Xona havolasini nusxalash',code:'Kod yozish · T',close:'Yopish'}
const signs=['team','shield','jet','code']
const each=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const clock=x=>Math.floor(x/600)+':'+String(Math.floor(x/10)%60).padStart(2,'0')
export function squad(opts){
 const {app,key,toast}=opts, controller=new AbortController()
 const phone=matchMedia('(pointer:coarse), (any-pointer:coarse)')
 const device=turnDevice()
 let natural=false
 function fit(){
  const root=el('front')
  if(!root)return
  const touch=phone.matches||window.innerWidth<=710
  const rotate=!natural&&phone.matches&&window.innerHeight>window.innerWidth
  if(root.classList.contains('turned')!==rotate)view?.clear()
  root.classList.toggle('handheld',touch)
  root.classList.toggle('turned',rotate)
  const vp=window.visualViewport
  root.style.setProperty('--visibleH',(vp?.height||innerHeight)+'px')
  root.style.setProperty('--visibleTop',(vp?.offsetTop||0)+'px')
 }
 const on=(a,k,f)=>a.addEventListener(k,f,{signal:controller.signal})
 let n=2,slot=0,join=opts.join,code=opts.room||'',snap=null,inside=false,view=null,timer,closed=false,busy=false,serial=0
 let open=false,target=0,send=null,submitted=0,seen=0,delay=0,errors=0,asking=false,waiting=false,cam=opts.cam
 let closeSettings=null,board=null,plan=null
 let ctx=opts.ctx,terminalState='',voice=null
 const statusKey=()=>snap.mine.casts+':'+Number(!!snap.mine.sample)+':'+snap.bases.map((b,i)=>active(b)?(coreOpen(b)?b.mask[team()]:-1):-2).join(',')
 const readyAudio=()=>{try{ctx??=new AudioContext({latencyHint:'interactive'});if(ctx.state==='suspended')ctx.resume()}catch{}}
 const role=()=>slot%4,team=()=>slot>>2
 on(window,'resize',fit)
 if(window.visualViewport){
  on(window.visualViewport,'resize',fit)
  on(window.visualViewport,'scroll',fit)
 }
 const valid=()=>snap?.seats.map((v,i)=>(!v||snap.seat===i)&&!snap.eliminated?.includes(i>>2))||Array(n*4).fill(true)
 const invite=async()=>{
  let link=location.origin+location.pathname+'#room='+code
  try{await navigator.clipboard.writeText(link);toast('Xona havolasi nusxalandi')}catch{window.prompt('Xona havolasi',link)}
 }
 async function request(action,extra={}){
  let res=await fetch('/api/squad',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,key,code,slot,n,level:opts.level,seen,...extra}),signal:AbortSignal.timeout(6800),keepalive:action==='leave'||!!extra.off})
  if(!res.ok)throw Error('Aloqa uzildi. Qayta urinib ko‘ring.')
  let v=await res.json()
  if(v.error)throw Error(v.error)
  return v
 }
 function exit(){
  if(inside)request('leave').catch(()=>{})
  stop();opts.leave()
 }
 function stop(){
  if(closed)return
  closed=true;device.stop();voice?.stop();closeSettings?.();clearTimeout(timer);view?.stop();view=null;controller.abort()
 }
 function setup(){
  const inRoom=inside&&snap,can=valid(),hasJoin=join&&!snap
  const selected=can[slot],isHost=snap&&snap.host===slot
  app.innerHTML=`<div class="hangar"><div class="hangContent">
  <div class="hangNav">${btn('exit',I('exit')+(inside?'Xonadan chiqish':'Bosh sahifa'))}<span class="brand"><img src="/icon.svg" alt="">Code<b>Rift</b></span><span class="stamp">${btn('settings',I('settings',20))}${I('user',16)} ${esc(snap?.seats[slot]||opts.nick)}</span></div>
  <div class="panes">
  <section class="lobby">
   <div class="eyebrow"><i></i> ${snap?'Xona · '+code:'Jamoaviy jang'}</div>
   <h2>${hasJoin?'Xonaga kirish':inside?'Jangga tayyorgarlik':'Jamoangizni tanlang'}</h2>
   ${hasJoin?`<form id="linkJoin"><label for="roomCode">Sardordan olgan xona kodini kiriting.</label><input id="roomCode" autocomplete="off" autofocus required placeholder="ABC123" maxlength="6" value="${esc(code)}"><button class="mainbtn">Xonani topish ${I('team')}</button></form>${btn('new','Yangi xona yaratish','learnMore')}`:`
   ${!snap?`<div class="labelrow"><strong>Jamoalar soni</strong><span>Har jamoada 4 ta o‘rin</span></div><div class="teamCount">${each(3,i=>btn('n'+(i+2),(i+2)+' jamoa',n===i+2?'chosen':''))}</div>`:`<div class="labelrow"><strong>${n} jamoa · ${snap.seats.filter(Boolean).length}/${n*4} o‘yinchi</strong><span>${snap.started?'Jang davom etmoqda':'Bo‘sh joylarda botlar'}</span></div>`}
   <div class="teamPick">${each(n,i=>`<button type="button" style="--t:${colors[i]}" data-q="team${i}" class="${team()===i?'on':''}"><i></i>${teams[i]}</button>`)}</div>
   <div class="rolelist" style="--t:${colors[team()]}">${each(4,i=>{
    let seat=team()*4+i,v=snap?.seats[seat]
    return `<button class="${role()===i?'selected':''}" data-q="slot${seat}" ${!can[seat]?'disabled':''}><span class="roleIcon">${I(signs[i],22)}</span><span><strong>${roles[i]}</strong><small>${i+1}-bo‘lim</small></span><b>${v?esc(v)+(snap.seat===seat?' · Siz':''):role()===i&&can[seat]?'Siz':can[seat]?'Bot':'Yopiq'}</b>${role()===i&&selected?I('check',19):''}</button>`
   })}</div>
   <div class="lobbyfoot">${inside?(isHost?btn('start',I('play')+'Jangni boshlash','mainbtn'):'<strong>Sardor boshlashini kuting…</strong>'):(selected?btn(snap?'join':'create',I('play')+(snap?'Jamoaga qo‘shilish':'Xona yaratish'),'mainbtn'):'<span>Bo‘sh jamoani tanlang</span>')}
   ${inside?btn('invite',I('share')+'Havola','altbtn'):btn('switch',snap?'Boshqa xona':'Kod bilan kirish','altbtn')}</div>`}
   <div id="roomError" role="status"></div>
  </section>
  <aside class="brief">
   <div class="cover"></div>
   <div class="brieftext">
   <div class="eyebrow"><i></i> ${inRoom?'Xona kodi · '+code:'Vazifa'}</div>
   <h3>${hasJoin?'Birgalikda yenging':roles[role()]+' · '+(role()+1)+'-bo‘lim'}</h3>
   <p>${hasJoin?'Jamoani va bo‘sh rolni tanlang. Do‘stlaringiz bilan bitta maydonda jang qiling.':skills[role()]}</p>
   <div class="baseDemo">${each(4,i=>`<i style="color:${colors[team()]}">${i+1}</i>`)}<i>${I('lock',19)}</i></div>
   <p>Raqibning 4 bo‘limini buzing. 5-bo‘limni ochgach, har bir rol o‘sha bazaga bittadan to‘g‘ri kod yuborsin.</p>
   <div class="tutorial">${role()===0?'<kbd>M</kbd> Xarita ':''}<kbd>T</kbd> Kod yozish <kbd>V</kbd> Kamera <kbd>Y</kbd> Ovoz</div>
   </div>
  </aside></div></div></div>`
  if(hasJoin)el('roomCode').focus()
 }
 let polling=false,urgent=false,lastSend=-1000
 function wake(){
  urgent=true
  if(!polling&&!busy&&inside&&!closed)schedule()
 }
 function schedule(){
  clearTimeout(timer)
  if(inside&&!closed&&snap.winner<0)timer=setTimeout(poll,view?(document.hidden?1400:urgent&&!errors?Math.max(0,105-performance.now()+lastSend):Math.max(14,205-delay)):1580)
 }
 async function command(action){
  if(busy||closed)return
  busy=true;clearTimeout(timer);serial++
  const error=el('roomError')
  if(error)error.textContent='Ulanmoqda…'
  try{
   const v=await request(action)
   if(closed)return
   if(v.disconnected){inside=false;throw Error('Xona bilan aloqa uzildi. Qayta kiring.')}
   if(v.winner>=0)throw Error('Bu jang tugagan. Yangi xona yarating.')
   code=v.code;n=v.n;snap=v
   if(v.seat>=0){
    slot=v.seat;inside=true;history.replaceState(null,'','#room='+code)
    if(v.started){if(!view)enter(v)}else setup()
   }else{
    slot=valid().findIndex(Boolean)
    if(slot<0)slot=0
    setup()
   }
  }catch(e){
   if(inside&&snap)slot=snap.seat
   if(!view)setup()
   if(el('roomError'))el('roomError').textContent=e.message
  }finally{busy=false;schedule()}
 }
 async function poll(){
  if(closed||!inside||busy||polling)return
  polling=true;urgent=false;lastSend=performance.now()
  const vnum=serial,t0=performance.now(),inp=view?.input()||{}
  if(send)Object.assign(inp,send)
  if(plan)inp.plan=plan
  try{
   const v=await request('sync',{input:inp,afterEvent:view?.lastEvent?.()})
   if(closed||vnum!==serial)return
   delay=performance.now()-t0;errors=0
   if(v.disconnected||v.seat<0){
    inside=false;stop();opts.leave();toast('Aloqa uzildi. Xonaga kod bilan qayta kiring.');return
   }
   if(v.rev<snap.rev)return
   let refresh=v.host!==snap.host||v.seats.join()!==snap.seats.join()
   snap=v;slot=v.seat
   if(v.started){
    if(!view)enter(v)
    else {view.update(v,delay,t0);updateHud(v)}
   }else if(refresh)setup()
  }catch(e){
   if(closed||vnum!==serial)return
   errors++
   if(errors===2)toast('Serverga qayta ulanmoqda…')
   if(errors>=8){stop();opts.leave();toast(e.message);return}
   delay=-500
  }finally{polling=false;if(vnum===serial)schedule()}
 }
 function enter(v){
  target=v.bases.findIndex((b,i)=>i!==team()&&active(b))
  app.innerHTML=`<div id="front" style="--t:${colors[team()]}">
   <canvas class="skybox"></canvas><canvas id="arena" tabindex="0" aria-label="Jang maydoni"></canvas><canvas id="overlay"></canvas>
   <div class="hudtop"><div class="baseStrip" id="strip"></div>
    <div class="deck"><button data-q="more" class="minor mobileMenu" title="Jang menyusi" aria-label="Jang menyusi">${glyph('more')}</button>${btn('invite',I('share',16)+'<b>'+code+'</b>')}${btn('settings',I('settings',18))}${btn('voice',I('micOff',17))}${btn('audio',I(opts.getSound()?'audio':'mute',17))}${btn('score',I('team',18))}${btn('askexit',I('exit',18))}</div>
   </div>
   <div id="statsPanel" hidden></div><div id="radio"></div><div id="notice"></div><div id="alert"></div>
   <div class="suit"><div id="life"></div><div id="suitText"></div></div>
   <button class="mag" data-pad="switch" aria-label="Qurolni almashtirish" title="1–5 · Q"><strong id="ammo">30</strong> / <span id="capacity">30</span> <small id="magText">AK-47 ›</small></button>
   <div class="abilities">${role()===0?btn('board',I('map',17)+'Xarita <kbd>M</kbd>'):''}${btn('cam',I('cam',17)+'<span id="cameraName">'+cam+'-shaxs</span>')}${btn('code',I('code',19)+'<strong id="codeLabel">Kod yozish</strong> <kbd>T</kbd>','mainbtn')}</div>
   <div class="movebar"><b>WASD</b> Yurish <b>Shift</b> Yugurish <b>Space</b> Sakrash <b>F</b> Uchish <b>B</b> Egilish <b>Ctrl</b> Cho‘kkalash <b>Z</b> O‘tirish <b>X</b> Yotish <b>1–5</b> Qurol <b>R</b> O‘qdon <b>V</b> Kamera <b>C</b> <span id="cursorStatus">Kursorni chiqarish</span> <b>P</b> Sozlamalar <b>Tab</b> Hisob</div>
   ${thumbPad()}
   <section id="terminal" hidden></section><div id="sheet" hidden></div>
  </div>`
  fit()
  const mic=app.querySelector('[data-q="voice"]')
  function showVoice(mode,count){
   const on=mode==='on',waiting=mode==='waiting'
   const title=on?'Mikrofon yoqilgan · '+count+' ta jamoadosh · Y bilan o‘chirish':waiting?'Ruxsat kutilmoqda · Y bilan bekor qilish':'Ovozli chat · Y'
   if(mic.title===title)return
   mic.title=title;mic.setAttribute('aria-label',title);mic.setAttribute('aria-pressed',String(on))
   mic.classList.toggle('micLive',on)
   mic.innerHTML=I(on?'mic':'micOff',17)+(on?'<span>'+count+'</span>':waiting?'…':'<kbd>Y</kbd>')
  }
  showVoice('off',0)
  voice=teamVoice({seat:slot,ctx,notice:notify,render:showVoice,request:data=>request('voice',data)})
  view=battle(el('arena'),{ctx,wake,connected:i=>voice.connected(i),skin:opts.skin,cam,sound:opts.getSound,keys:run,disabled:()=>!!closeSettings||open||!el('sheet')?.hidden||!!el('exitBox'),target:()=>target,initial:v})
  el('arena').focus();updateHud(v)
  notify(phone.matches?'Chapda yuring · O‘ngda surib qarang · Ikki marta tegib, bosib turing — otish':role()===0?'Otryadni boshqarish uchun Xarita tugmasi yoki M ni bosing.':matchMedia('(pointer:coarse)').matches?'O‘ngda suring · Qurolni o‘zgartirish uchun o‘q soniga bosing':'1–5 — qurol · C — kursor · T — kod · V — kamera',4700)
 }
 function notify(text,duration=2850){
  const box=el('notice')
  if(!box)return
  clearTimeout(waiting);box.textContent=text
  waiting=setTimeout(()=>box.textContent='',duration)
 }
 async function showHint(){
  if(asking||send||!open||snap.mine.solo||snap.mine.sample)return
  asking=true
  const {casts,title}=snap.mine
  el('castBtn').disabled=true
  const btn=el('terminal').querySelector('[data-q=hint]')
  if(btn){btn.disabled=true;btn.textContent='Kutilmoqda…'}
  try{
   const v=await request('hint',{casts,title})
   if(closed||v.disconnected||v.seat!==slot||v.rev<snap.rev)return
   snap=v;view.update(v);updateHud(v)
  }catch(e){
   if(!closed&&open&&el('answer'))el('answer').textContent=e.message
  }finally{
   asking=false
   if(btn?.isConnected){btn.disabled=false;btn.textContent='Yordam'}
   if(!closed&&open&&el('castBtn'))el('castBtn').disabled=!!send||!snap.me.hp||snap.mine.ready>snap.tick
  }
 }
 function terminal(reset=false){
  if(!open||target<0)return
  const m=snap.mine,i=m.level,b=snap.bases[target]
  const k=m.mode,[title,body]=lessons[k]
  const field=reset?null:el('order'),old=field?.value||'',caret=field?.selectionStart
  const editing=field&&field===document.activeElement
  terminalState=statusKey()
  const mode=coreOpen(b)
  el('terminal').innerHTML=`<div class="row"><span class="tagline">${I('code')} ${tech(k)} · ${ranks[i]}</span>${btn('close',I('close')+'Yopish')}</div>
  <div class="targetButtons">${snap.bases.map((v,j)=>j!==team()&&active(v)?`<button type="button" style="--c:${colors[j]}" class="${target===j?'picked':''}" data-q="target${j}">${teams[j]} · ${total(v)}</button>`:'').join('')}</div>
  <h3>${roles[role()]} · ${mode?'Yadro '+countOn(b.mask[team()])+'/4':(role()+1)+'-bo‘lim'}</h3>
  <p>${mode?(b.mask[team()]&(1<<role())?'Siz hissa qo‘shdingiz. Qolgan rollarni kuting.':'To‘g‘ri kod yuborib jamoangizga yadro kalitini bering.'):skills[role()]}</p>
  ${m.solo?'':`<details ${i===0&&!m.sample?'open':''}><summary>${title} · Qisqa dars</summary><p>${esc(body)}</p></details>`}
  <div class="fileSteps"><div><b>${format(i+1)} · ${esc(title)}</b><small>${m.correct}/${m.total} qator</small></div>
  ${(m.lines||[]).map((line,j)=>`<code><i>${format(j+1)}</i>${esc(line)}</code>`).join('')}
  <code class="writing"><i>${format(m.correct+1)}</i>${k===26&&m.correct===1?'    ':''}▏</code></div>
  <div class="orderLabel">${m.solo?'MUSTAQIL SINOV':'TOPSHIRIQ'} ${m.correct+1} / ${m.total}</div><strong class="mission">${esc(m.title)}</strong>
  ${m.sample?`<div class="sampleBox"><b>Shu vazifa uchun namuna</b><code>${esc(m.sample)}</code><p>Namunani yozing. Keyin o‘xshash vazifani yordamsiz bajaring.</p></div>`:m.solo?'<p class="soloText">Namuna to‘g‘ri. Endi yangi vazifani o‘zingiz bajaring.</p>':''}
  <form id="cast"><input id="order" value="${esc(old)}" required maxlength="155" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Kod" placeholder="Kodni yozing…">
  <div class="keys">${symbols(k).map(ch=>`<button type="button" data-symbol="${esc(ch)}">${esc(ch)}</button>`).join('')}</div>
  <div class="row"><button id="castBtn" class="mainbtn">Kodni yuborish</button>${m.solo||m.sample?'':btn('hint',I('hint',15)+'Yordam')}</div></form>
  <p id="answer" role="status"></p>`
  const preview=el('terminal').querySelector('.writing'),prefix=k===26&&m.correct===1?'    ':''
  const updateLine=()=>{preview.lastChild.textContent=prefix+el('order').value+'▏'}
  el('order').oninput=updateLine;updateLine()
  if(editing||!phone.matches&&matchMedia('(pointer:fine)').matches)el('order').focus()
  if(editing)el('order').setSelectionRange(caret,caret)
  el('castBtn').disabled=asking||!!send||!snap.me.hp||snap.mine.ready>snap.tick
 }
 function toggle(value=!open){
  if(!view||snap.winner>=0)return
  open=value;if(open)view.release();el('terminal').hidden=!open;el('front').classList.toggle('coding',open)
  if(open){fit();terminal()}else {el('terminal').innerHTML='';el('arena').focus({preventScroll:true});view.resume()}
 }
 let lastLife=-1,lastLog='',lastBars=''
 function setText(id,value){const e=el(id);if(e.textContent!==value)e.textContent=value}
 function updateHud(v){
  const p=v.me,m=v.mine,base=v.bases[team()]
  seen=m.casts
  if(plan&&m.planAck===plan.id){
   notify(plan.items.some(Boolean)?'Otryad buyruqni oldi':'Otryad avtomatik boshqaruvda')
   plan=null
  }
  if(board){
   if(!active(base)||v.winner>=0){board=null;el('sheet').hidden=true;el('sheet').innerHTML=''}
   else board.update(v)
  }
  if(target<0||!active(v.bases[target])){target=v.bases.findIndex((b,i)=>i!==team()&&active(b));if(open&&target>=0)terminal()}
  const bars=v.bases.map((b,i)=>`<div style="--c:${colors[i]}" class="teamBar ${i===team()?'ally':''}"><strong>${teams[i]} ${i===team()?'· Siz':''}</strong><b>${active(b)?total(b):'×'}</b>
  <div>${b.hp.map((h,k)=>`<i style="--w:${100*h/(k===4?400:maxPart)}%"></i>`).join('')}</div>
  ${coreOpen(b)&&active(b)?'<small>Yadro · '+(i===team()?4-b.hp[4]/100:countOn(b.mask[team()]))+'/4</small>':''}</div>`).join('')
  if(bars!==lastBars){lastBars=bars;el('strip').innerHTML=bars}
  if(lastLife!==p.hp){
   lastLife=p.hp
   el('life').innerHTML=`<strong>+ ${p.hp}</strong><i><b style="width:${p.hp*.8}%"></b></i>`
  }
  setText('suitText',roles[role()]+' · '+(p.fly?'Parvoz '+Math.ceil(p.fly)+' s':poses[p.pose])+' · '+clock(v.tick))

  const log=v.log.filter(([t])=>v.tick-t<48).slice(0,3).map(([,msg,t])=>`<div style="border-color:${colors[t]||'#ddd'}">${esc(msg)}</div>`).join('')
  if(log!==lastLog){lastLog=log;el('radio').innerHTML=log}
  setText('alert',!active(base)?'Baza buzildi · Siz kuzatuvchisiz':!p.hp?'Jangga qaytish · '+Math.ceil((p.resp-v.tick)/10)+' s':p.cool>v.tick&&!p.fly?'Parvoz · '+Math.ceil((p.cool-v.tick)/10)+' s':'')
  setText('codeLabel',target>=0&&coreOpen(v.bases[target])?'Yadro kodi':tech(m.mode)+' · '+m.correct+'/'+m.total)
  if(send&&m.ack===send.seq){
   send=null
   const ok=m.casts>submitted
   if(ok){opts.fx('cast');if(open){if(m.solo)terminal(true);else toggle(false)}notify(m.feedback,4400)}
   else if(el('answer')){el('answer').textContent=m.feedback;el('order').focus()}
   else notify(m.feedback)
  }
  if(open&&el('castBtn')){
   if(target>=0&&terminalState!==statusKey())terminal()
   for(const button of el('terminal').querySelectorAll('.targetButtons button')){
    const i=Number(button.dataset.q.slice(6)),label=teams[i]+' · '+total(v.bases[i])
    if(button.textContent!==label)button.textContent=label
   }
   const blocked=m.ready>v.tick||!p.hp||!!send||asking
   el('castBtn').disabled=blocked
   el('castBtn').textContent=asking?'Namuna yuklanmoqda…':!p.hp?'Kutib turing':send?'Tekshirilmoqda…':blocked?'Quvvat · '+Math.ceil((m.ready-v.tick)/10)+' s':'Kodni yuborish'
  }
  if(!active(base)&&open)toggle(false)
  if(v.winner>=0){
   el('front').classList.remove('coding');voice?.stop();closeSettings?.();view.release();open=false;el('terminal').hidden=true
   if(v.winner===team())opts.fx('win')
   scores(true)
  }else if(el('scores'))scores(false)
 }
 function scores(end){
  view.release()
  el('sheet').hidden=false
  el('sheet').innerHTML=`<div id="scores"><div class="row"><h2>${end?(teams[snap.winner]+' jamoasi yutdi!'):'Jamoalar'}</h2>${end?'':btn('close',I('close'))}</div>
   <p>${clock(snap.tick)} · ${snap.n} jamoa · ${snap.seats.filter(Boolean).length} o‘yinchi · Siz yuborgan kodlar — ${snap.mine.casts}</p>
   <div class="tables">${each(n,i=>`<section><h3 style="color:${colors[i]}">${teams[i]} · ${total(snap.bases[i])} HP</h3>${each(4,j=>{
    const k=i*4+j
    return `<div><b>${esc(snap.seats[k]||'Bot')}${slot===k?' · Siz':''}${voice?.connected(k)?' · 🎙':''}</b> <small>${roles[j]}</small><span>${snap.units[k][10]} / ${snap.units[k][11]}</span></div>`
   })}</section>`)}</div><p>Hisob — raqibni yiqitish / yiqilish</p><div class="row">${btn('exit','Bosh sahifa','mainbtn')}${end?'':btn('invite',I('share')+'Havola')}</div></div>`
 }
 function run(k){
  if(closed)return
  if(k==='exit'){exit();return}
  if(!view&&busy)return
  readyAudio()
  if(view&&el('touchMenu')&&k!=='close'&&k!=='exit'){
   el('sheet').hidden=true;el('sheet').innerHTML=''
   if(k!=='settings'&&k!=='askexit'&&k!=='score')view.resume()
  }
  if(k==='stances'){
   tray(el('front'),el('front').querySelector('.stanceTray').hidden)
   return
  }
  if(k==='wide'){natural=false;device.full();fit();return}
  if(k==='natural'){natural=true;device.restore();fit();return}
  if(k==='more'){
   view.release()
   const pane=el('sheet')
   pane.hidden=false
   pane.innerHTML=`<div id="touchMenu">
    <div class="row"><strong>${code} · ${teams[team()]}</strong>${btn('close',I('close',18)+'Yopish')}</div>
    <div class="quickGrid">
    ${btn('wide',glyph('full')+'Keng ekran')}${btn('natural',I('cam',17)+'Erkin ekran')}
    ${btn('settings',I('settings',17)+'Sozlamalar')}${btn('audio',I(opts.getSound()?'audio':'mute',17)+(opts.getSound()?'Ovozni o‘chirish':'Ovozni yoqish'))}
    ${btn('score',I('team',17)+'Hisob')}${btn('invite',I('share',17)+'Xona havolasi')}
    </div>
    <p>Chapda surib yuring. O‘ngda surib qarang. Otish uchun o‘ng tomonga ikki marta tegib, ushlab turing. Qurolni almashtirish uchun o‘q sonini bosing.</p>
    ${btn('askexit',I('exit',17)+'Jangdan chiqish')}</div>`
   return
  }
  if(k==='new'||k==='switch'){device.restore();join=k==='switch';snap=null;slot=0;code='';setup();return}
  if(k==='settings'){
   if(closeSettings||snap?.winner>=0)return
   view?.release()
   closeSettings=showSettings(()=>{
    closeSettings=null
    if(view&&!closed&&!open&&el('sheet')?.hidden){el('arena').focus({preventScroll:true});view.resume()}
   },!!view)
   return
  }
  if(k==='invite')return invite()
  if(k==='audio'){el('front').querySelector('[data-q="audio"]').innerHTML=I(opts.flipSound()?'audio':'mute',17);return}
  if(k==='create'||k==='join'||k==='start'){
   if(phone.matches&&(k==='start'||k==='join'))device.full()
   return command(k)
  }
  if(k[0]==='n'){n=+k.slice(1);slot=slot%(4*n);setup();return}
  if(k.startsWith('team')||k.startsWith('slot')){
   let j=k.startsWith('slot')?+k.slice(4):Number(k.slice(4))*4+role()
   if(!valid()[j])j=valid().findIndex((ok,i)=>ok&&(i>>2)===(j>>2))
   if(j<0)return toast('Bu jamoada bo‘sh o‘rin yo‘q.')
   slot=j
   if(inside)command('join');else setup()
   return
  }
  if(!view||snap.winner>=0)return
  if(k==='voice'){
   if(voice.active)return voice.stop('Ovozli chat o‘chirildi.')
   if(!el('sheet').hidden||open||closeSettings)return
   view.release();el('sheet').hidden=false
   el('sheet').innerHTML=`<div id="exitBox"><h2>Jamoa ovozi</h2>
   <p>Faqat shu jamoadagi chatga qo‘shilgan o‘yinchilar sizni eshitadi. Ovoz qurilmalar orasida bevosita, zarur bo‘lsa shifrlangan holda server orqali o‘tadi. Bevosita ulanishda jamoadoshlar tarmoq manzilingizni ko‘rishi mumkin.</p>
   <p>Y yoki mikrofon tugmasi chatdan chiqaradi. Ovoz balandligini P orqali sozlang.</p>
   <div class="row">${btn('close','Bekor qilish')}${btn('joinVoice',I('mic',16)+'Mikrofonni yoqish','mainbtn')}</div></div>`
   return
  }
  if(k==='joinVoice'){
   voice.start()
   run('close')
   return
  }
  if(k==='board'){
   if(board)return run('close')
   if(role()!==0)return notify('Xaritani Piyoda roli boshqaradi.')
   if(open||!el('sheet').hidden||closeSettings||target<0||!active(snap.bases[team()]))return
   if(plan)return notify('Avvalgi buyruq tasdiqlanmoqda…')
   view.release()
   board=makeBoard(el('sheet'),snap,target,items=>{
    plan={id:crypto.getRandomValues(new Uint32Array(1))[0]||1,items}
    run('close');notify('Buyruq yuborilmoqda…');wake()
   })
   return
  }
  if(k==='close'){
   if(!el('sheet').hidden){board=null;el('sheet').hidden=true;el('sheet').innerHTML='';el('arena').focus({preventScroll:true});view.resume()}
   else toggle(false)
  }
  if(k==='askexit'){view.release();el('sheet').hidden=false;el('sheet').innerHTML=`<div id="exitBox"><h2>Jangdan chiqasizmi?</h2><p>O‘rningizni bot egallaydi. Olingan XP saqlanadi.</p><div class="row">${btn('close','Qaytish','mainbtn')}${btn('exit','Chiqish')}</div></div>`}
  if(k==='cam'){cam=4-cam;opts.setCam(cam);view.camera(cam);el('cameraName').textContent=cam+'-shaxs'}
  if(k==='score'){if(board)return run('close');if(el('scores'))run('close');else scores(false)}
  if(k==='code'){if(!active(snap.bases[team()]))return notify('Baza buzildi. Jamoalar hisobini Tab orqali ko‘ring.');toggle()}
  if(k.startsWith('target')){target=Number(k.slice(6));terminal()}
  if(k==='hint')return showHint()
 }
 on(app,'click',e=>{
  const q=e.target.closest('button')
  if(!q)return
  if(q.dataset.q)run(q.dataset.q)
  if(q.hasAttribute('data-symbol')){let a=el('order');a.setRangeText(q.dataset.symbol,a.selectionStart,a.selectionEnd,'end');a.oninput?.();a.focus()}
 })
 on(app,'submit',e=>{
  e.preventDefault()
  if(e.target.id==='linkJoin'){code=el('roomCode').value.trim().toUpperCase();command('peek')}
  if(e.target.id==='cast'&&!asking&&!send&&snap.me.hp>0&&snap.tick>=snap.mine.ready){
   submitted=snap.mine.casts
   send={seq:crypto.getRandomValues(new Uint32Array(1))[0]||1,target,cast:el('order').value}
   el('castBtn').disabled=true;el('castBtn').textContent='Tekshirilmoqda…'
  }
 })
 on(document,'visibilitychange',()=>{if(document.hidden)voice?.stop()})
 on(window,'pagehide',()=>{device.restore();voice?.stop();if(inside&&!closed)request('leave').catch(()=>{})})
 setup()
 if(code)command('peek')
 return {stop,unlock:()=>view?.release()}
}
