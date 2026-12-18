import {showSettings} from './settings.js'
import {ranks,prizes,lessons,tech,format,beasts,matches} from './common.js'
import {icon as I,medal} from './icons.js'
import {squad} from './squad.js'
import {foundation, coach, preview} from './study.js'
const $=s=>document.querySelector(s),el=id=>document.getElementById(id)
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const guest={nickname:'Nova',avatar:0,tag:'',xp:0,done:0,version:0,best:[]}
let p=guest,key='',view='home',level=0,sound=true,ctx,modal,ready=false,pending=false,scene,tm,cam=3,training=0,free=false,until=0,flash,hide,stopTime=0,initOnce=false
function pref(k,val){try{if(val!==undefined)localStorage.setItem('rift_'+k,val);return localStorage.getItem('rift_'+k)}catch{return null}}
function tone(f=540,d=.1,type='sine',v=.05){
 try{ctx??=new AudioContext({latencyHint:'interactive'});if(!sound)return;if(ctx.state==='suspended')ctx.resume()
 const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime
 o.type=type;o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*.68,t+d)
 g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(g);g.connect(ctx.destination);o.start();o.stop(t+d)}catch{}
}
function fx(kind){if(kind==='win')[392,523,659,784,1046].forEach((n,i)=>setTimeout(()=>tone(n,.36),i*85))
 else if(kind==='hit'){tone(112,.42,'sawtooth',.075);tone(58,.5,'triangle',.14)}
 else if(kind==='cast'){tone(810,.35,'triangle',.1);tone(196,.35)}
 else tone(460,.08)}
function toast(msg){const a=el('toast');a.textContent=msg;a.className='show';clearTimeout(hide);hide=setTimeout(()=>a.className='',3400)}
async function call(action,params={}){
 let res=await fetch('/api/quest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,action,version:p.version,...params}),signal:AbortSignal.timeout(12000)})
 if(!res.ok)throw Error()
 let a=await res.json()
 if(a.reload)return call('load')
 if(a.player)p=a.player
 return a
}
async function run(fn){
 if(pending)return
 pending=true;document.body.classList.add('busy')
 try{await fn()}catch(e){toast('Server bilan aloqa uzildi. Qayta urinib ko‘ring.');console.error(e);stopTime=performance.now()+4500}
 finally{pending=false;document.body.classList.remove('busy')}
}
const ava=n=>'<span class="face f'+n+'"></span>'
const xp=v=>'<span class="xp">'+I('gem',20)+v+' XP</span>'
const btn=(a,t,cls='mainbtn')=>'<button type="button" class="'+cls+'" data-do="'+a+'">'+t+'</button>'
function header(){
 el('top').hidden=view==='squad';if(view==='squad')return
 el('top').innerHTML=`<div class="wrap topbar "><button class="logo" aria-label="CodeRift bosh sahifasi" data-do="home"><img width="39" height="39" src="/icon.svg" alt=""><span>Code<b>Rift</b></span></button>
 <nav>${btn('home',I('swords')+'Bosh sahifa',view==='home'?'active':'')}${btn('practice',I('code')+'Mashqlar','')}${btn('board',I('cup')+'Reyting',view==='board'?'active':'')}${btn('help',I('book')+'Qo‘llanma','')}</nav>
 <div class="actions"><button data-do="settings" aria-label="Sozlamalar" title="Sozlamalar" class="audio">${I('settings',21)}</button><button data-do="audio" aria-label="${sound?'Ovozni o‘chirish':'Ovozni yoqish'}" title="Ovoz" class="audio">${I(sound?'audio':'mute',21)}</button>
 <button data-do="profile" class="account" aria-label="Profil">${xp(p.xp)}${ava(p.avatar)}</button></div></div>`
}
function pop(title,html,cls=''){
 scene?.unlock()
 modal.innerHTML=`<div class="dialog ${cls}"><div class="modalTitle"><h2 id="mtitle">${title}</h2><button data-do="close" aria-label="Yopish">${I('close',23)}</button></div>${html}</div>`
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
function shut(){if(modal.open)modal.close()}
let installer
async function install(){
 if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone){toast('CodeRift allaqachon ilova sifatida ochilgan.');return}
 if(installer){
  const ref=installer;installer=null
  try{await ref.prompt();await ref.userChoice;return}catch{}
 }
 pop('CodeRift’ni o‘rnatish',`<div class="guide">
 <p>Saytni brauzerda oching. Menyu nomlari qurilmangiz tiliga qarab farq qiladi.</p>
 <h3>Android · Chrome</h3><p>⋮ → “Install and create shortcut” yoki “Add to Home screen” → “Install”.</p>
 <h3>iPhone · Safari</h3><p>Ulashish → “Add to Home Screen”. “Open as Web App”ni yoqing va “Add”ni bosing.</p>
 <h3>Kompyuter · Chrome</h3><p>⋮ → “Cast, save, and share” → “Install page as app…”.</p>
 <p>Jamoaviy jang va reyting uchun internet kerak. Profilingiz shu brauzerga bog‘langan.</p>
 </div>${btn('close','Tushunarli')}`)
}
function help(){
 pop('Jang qo‘llanmasi',`<div class="guide">
 <h3>01 &nbsp; Jamoa tuzing</h3><p>2, 3 yoki 4 ta jamoa bilan xona oching. Har birida to‘rtta o‘rin bor. Xona havolasini ulashing. Bo‘sh o‘rinlarga botlar tushadi. Sardor jangni boshlaydi.</p>
 <h3>02 &nbsp; Otishma va harakat</h3><p>Sichqonchani siljitsangiz, kamera buriladi. P orqali sezgirlik, ko‘rish burchagi va grafikani sozlang. C ni bosing — kursor chiqadi va kamera to‘xtaydi. Yana C ni bossangiz, kursor yashirinadi va kamera yana buriladi. Chap tugma yoki E bilan o‘q uzing. 1 — AK-47, 2 — M4A1, 3 — AWP, 4 — Desert Eagle, 5 — MP5. Q yoki sichqoncha g‘ildiragi qurolni almashtiradi. Telefonda o‘q sonini bosib almashtiring. “Nishon” yaqinlashtiradi. “Otish”ni bosib turib sursangiz, kamera buriladi. R o‘qdonni almashtiradi. WASD bilan yuring, Shift bilan yuguring, Space bilan sakrang. F bilan 6 soniya uching, Space bilan ko‘tariling, Ctrl bilan pasaying. V bilan birinchi va uchinchi shaxs orasida almashing. O‘ng tugma bilan nishonni yaqinlashtiring.</p>
 <p>O‘q uchayotganda biroz pastlaydi. O‘q tekkan joy qizaradi va zarba ovozi eshitiladi. Raqibga zarar yetkazsangiz, nishon qizil X shakliga kiradi. Sizga o‘q tegsa, ekran chetlari qizaradi.</p>
 <p>B — egilish, Ctrl — cho‘kkalash, Z — o‘tirish, X — yotish. Tik turish uchun shu tugmani yana bosing. Esc kursorni bo‘shatadi. Tab orqali jamoalarni ko‘ring.</p>
 <h3>Piyoda · Otryad xaritasi</h3><p>Jangda M ni yoki “Xarita”ni bosing. Raqamli belgini xaritada suring yoki bir nechta askarni tanlab, boradigan joyni bosing. “Joyni tutish” tanlansa, askarlar manzilda qoladi. “Hujum” tanlansa, shu nuqtadan raqib bazasiga o‘tadi.</p>
 <p>Chap, markaz va o‘ngdagi +/− bilan butun otryadni qayta taqsimlang. Nuqtalar askarlarning hozirgi joyini ko‘rsatadi. “Buyruq berish” bilan rejani yuboring. Avtomatik boshqaruvga qaytish uchun “Avto”ni, keyin “Buyruq berish”ni bosing. Jang xarita ochiq turganda ham davom etadi.</p>
 <h3>03 &nbsp; Kod bilan yordam bering</h3><p>T orqali terminalni oching. Raqibni tanlang va topshiriqni bajaring. Enter kodni tekshiradi, Esc maydonga qaytaradi. «Yordam» aynan shu vazifa uchun namuna beradi. Uni yozganingizdan so‘ng o‘xshash vazifani yordamsiz bajaring. Shunda topshiriq hisobga olinadi. Piyoda askarlar chaqiradi, tank va aviatsiya hujum qiladi. Muhandis jamoani davolaydi va bazani tiklaydi.</p>
 <h3>04 &nbsp; Yadroni sindiring</h3><p>1–4-bo‘limlar to‘rt rolga tegishli. Ularni kod va o‘q bilan buzing. 5-bo‘lim ochilgach, bitta jamoaning har bir roli shu raqibga bittadan to‘g‘ri kod yuborishi shart. Botlar ham yordam beradi. Oxirida bazasi saqlangan jamoa g‘olib.</p>
 <h3>05 &nbsp; Daraja va reyting</h3><p>Darslarda bepul mashq qiling. Jangda 3 ta, yakuniy darajada 4 ta to‘g‘ri javob keyingi bosqichni ochadi. Har bir xato mukofotni 5 XP ga kamaytiradi. Kamida yarmi saqlanadi. Faqat eng yaxshi natijangiz reytingga kiradi.</p></div>${btn('close','Tushunarli')}`)
}
function profile(){
 pop('O‘yinchi profili',`<form id="profile"><div class="row profileline">${ava(p.avatar)}<span>${p.tag?'#'+p.tag:'Yangi profil'} · ${p.done}/12</span>${xp(p.xp)}</div>
 <label for="nick">Reytingdagi taxallus</label><input id="nick" maxlength="15" required pattern="[a-zA-Z0-9_]{3,15}" title="3–15 ta lotin harfi, raqam yoki _" value="${p.nickname}" autocomplete="off">
 <p>3–15 ta lotin harfi, raqam yoki _ ishlating. Shaxsiy ma’lumot kiritmang. Profil shu brauzerga bog‘langan.</p>
 <div class="avapick">${Array.from({length:5},(_,i)=>`<label><input type="radio" name="avatar" value="${i}" aria-label="Avatar ${i+1}" ${p.avatar===i?'checked':''}>${ava(i)}</label>`).join('')}</div>
 <button class="mainbtn">Saqlash</button></form>`)
}
function endScene(){scene?.stop();scene=null}
function startPage(v){endScene();view=v;shut();header();window.scrollTo(0,0)}
function pathHTML(){
 const coords=Array.from({length:12},(_,i)=>[i<6?9+16.4*i:9+16.4*(11-i),i<6?(i%2?76:144):(i%2?334:404)])
 let d='M'+coords[0].join(' ')
 for(let i=1;i<12;i++){
 let [x,y]=coords[i],[u,v]=coords[i-1],m=(u+x)/2
 d+=i===6?' C 102 '+v+' 102 '+y+' '+x+' '+y:' C '+m+' '+v+' '+m+' '+y+' '+x+' '+y
 }
 return `<section class="wrap route" id="path"><div class="routehead"><h2>${I('map',26)} Darajalar yo‘li</h2><div class="progress"><span><strong>${p.done}</strong> / 12</span><i><b style="width:${p.done/12*100}%"></b></i></div></div>
 <div class="map"><svg viewBox="0 0 100 510" preserveAspectRatio="none" class="links"><path vector-effect="non-scaling-stroke" d="${d}" fill="none" stroke="#324663" stroke-width="3" stroke-dasharray="6 7"/></svg>
 ${coords.map(([x,y],i)=>{
 let active=p.done===i,done=i<p.done
 return `<button class="node ${active?'now':done?'done':''}" data-do="level-${i}" style="--x:${x}%;--y:${y}px;--mx:${[23,50,77,50][i%4]}%;--my:${80+i*127}px">
 <span class="seal">${medal(i,active,done)}${done?I('check',28):active?I('swords',30):I('lock',22)}</span>
 <strong>${ranks[i]}</strong><small>${done?p.best[i]+' XP':(i+1)+'-daraja'}</small></button>`
 }).join('')}</div></section>`
}
function home(){
 startPage('home')
 el('app').innerHTML=`<div class="hero"><div class="wrap"><div class="intro">
 <div class="eyebrow"><i></i> Jamoaviy 3D simulyator</div>
 <h1>KOD <span>JANGI</span></h1>
 <p>Otryadni boshqaring, kod yozib tank va samolyotlarni jangga chaqiring. Jamoangiz bilan raqib bazasini egallang.</p>
 <div class="ctas">${btn('start',I('play')+(p.done===12?'Qayta o‘ynash':p.done?'Davom etish':'O‘yinni boshlash'))}${btn('enter',I('team',22)+'Xonaga kirish','altbtn')}</div>
 <button class="getRift" data-do="install"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg> O‘rnatish</button>
 </div></div></div>${pathHTML()}<footer class="wrap">CodeRift <span>HTML &nbsp; / &nbsp; CSS &nbsp; / &nbsp; JavaScript</span></footer>`
}
async function board(){
 startPage('board')
 el('app').innerHTML=`<div class="board wrap"><div class="eyebrow"><i></i> CodeRift</div><h2>Umumiy reyting</h2><div id="rows">Natijalar yuklanmoqda…</div></div>`
 try{
 const {list,pos}=await call('board')
 if(view!=='board')return
 el('rows').innerHTML=`<div class="rankbar">Sizning o‘rningiz <b>${pos?'#'+pos:'—'}</b>${xp(p.xp)}<button data-do="board" aria-label="Yangilash">${I('reload')}</button></div>
 ${list.length?`<div class="lb"><div class="tr thead"><span>№</span><span>O‘yinchi</span><span>Daraja</span><span>Ochko</span></div>${list.map((r,i)=>`<div class="tr ${p.tag===r.tag?'me':''}"><b>${i+1}</b><div>${ava(r.avatar)}<strong>${r.nickname}<small>#${r.tag}</small></strong></div><span>${ranks[r.done-1]}</span><b>${r.xp} XP</b></div>`).join('')}</div><p>Eng yuqori 50 ta natija · Har bir darajadan faqat eng yaxshi natija olinadi.</p>`:`<div class="empty">${I('cup',62)}<h3>Hali hech kim ochko to‘plamadi</h3><p>Birinchi jangda g‘alaba qozonib, reytingni oching.</p>${btn('start','Birinchi jang')}</div>`}`
 }catch{if(view==='board')el('rows').innerHTML=btn('board','Qayta yuklash')}
}
function locked(i){
 pop(ranks[i],`<div class="center">${I('lock',39)}<p>${i+1}-darajani ochish uchun ${ranks[i-1]} jangini yakunlang.</p>${xp(prizes[i])}</div>${btn('level-'+p.done,'Joriy darajani o‘rganish')}`)
}
function keys(i){
 return '<div class="keys">'+(i<5?['<','>','/','=','"','#']:i<8?['.','#','{','}',':',';','-','%']:['(',')','{','}',';','=','"','+','<','>']).map(x=>`<button type="button" data-char="${esc(x)}">${esc(x)}</button>`).join('')+'</div>'
}
function source(t){return '<code>'+esc(t).replace(/(&lt;\/?\w+|&gt;|\b(?:let|const|return|function|if|for)\b)/g,'<b>$1</b>')+'</code>'}
function editor(label,icon,mode=level){
 return `<form id="editor"><div class="inputRow"><label for="line">01</label><input id="line" type="text" placeholder="Kodni shu yerga yozing…" aria-label="Kod" maxlength="155" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" required><button class="mainbtn">${I(icon)}${label}</button></div>${keys(mode)}<div id="result" role="status"></div></form>`
}
function focus(){if(matchMedia('(pointer:fine)').matches)el('line')?.focus({preventScroll:true})}
function lesson(i,isFree=false){
 if(i>p.done&&!isFree)return locked(i)
 level=i;training=0;free=isFree;startPage('learn')
 const [title,body,codes]=lessons[i]
 el('app').innerHTML=`<div class="study"><div class="wrap panel">
 <div class="studyhead">${btn('home',I('exit')+'Chiqish','minor')}<span>${format(i+1)} / 12 &nbsp; · &nbsp; ${ranks[i]}</span>${xp(prizes[i])}</div>
 <div class="eyebrow"><i></i> ${tech(i)} &nbsp; / &nbsp; ${isFree?'Erkin mashq':'Jang oldidan'}</div>
 <h2>${title}</h2><p>${body}</p>
 ${i===0?btn('basics',I('book',17)+'IT asoslari · 0 dan boshlash','learnMore'):''}
 <div class="example">${codes.map((s,n)=>`<div><span>${format(n+1)}</span>${source(s)}</div>`).join('')}</div>
 <div class="training" id="practice"></div><div id="liveout" class="preview"></div>
 <div class="studyfoot">${isFree?btn('select','Boshqa mashq','minor'):'<span>Jangda '+(i===11?4:3)+' ta topshiriq</span>'}${i<=p.done?btn('fight',I('swords')+'Jangga kirish'):''}</div>
 </div></div>`
 showPractice()
}
function showPractice(){
 const list=lessons[level][2]
 if(training===0)el('liveout').innerHTML=''
 if(training===list.length){
 el('practice').innerHTML=`<div class="good">${I('check')} Mashq bajarildi! ${btn('repeat','Takrorlash','minor')}</div>`
 return
 }
 const idx=level===11?[11,5,0,10][training]:level
 el('practice').innerHTML=`<div class="trainlabel">Namunaning ${training+1}-qatorini yozib ko‘ring. <span>Vaqt cheklanmagan</span></div>${editor('Tekshirish','check',idx)}`
 focus()
}
function practiceCheck(txt){
 const ex=lessons[level][2][training]
 const idx=level===11?[11,5,0,10][training]:level
 if(matches(idx,txt,ex)){fx('cast');preview(el('liveout'),idx,ex);training++;showPractice();toast('To‘g‘ri!')}else{el('result').textContent=coach(idx,txt,ex);focus()}
}
function select(){pop('Mashq rejimi',btn('basics',I('book')+'IT asoslari · 0 dan boshlash','minor wide')+'<p>Istalgan darajani vaqtsiz mashq qiling. Bu rejimda ochko berilmaydi.</p><div class="select">'+ranks.map((r,i)=>btn('train-'+i,r+'<small>'+tech(i)+'</small>','minor')).join('')+'</div>')}

function launch(join,stageLevel,room=''){
 startPage('squad')
 scene=squad({app:el('app'),key,ctx,level:stageLevel,join,room,skin:p.avatar,cam,nick:p.nickname,done:p.done,toast,fx,
  getSound:()=>sound,flipSound:()=>{sound=!sound;pref('sound',sound?1:0);fx();return sound},
  setCam:v=>{cam=v;pref('camera',v)},
  leave:async()=>{history.replaceState(null,'',location.pathname);home();try{await call('load');if(view==='home')home()}catch{}}
 })
}
function click(e){
 if(view==='squad')return
 const b=e.target.closest('button')
 if(!b)return
 if(b.hasAttribute('data-char')){
 const a=el('line')
 a.setRangeText(b.dataset.char,a.selectionStart,a.selectionEnd,'end');a.focus();return
 }
 const a=b.dataset.do
 if(!a)return
 if(view==='squad')return
 if(a==='audio'){sound=!sound;pref('sound',sound?1:0);header();fx();return}
 if(pending&&a!=='close')return
 fx()
 if(a.startsWith('level-'))return lesson(+a.slice(6))
 if(a.startsWith('train-'))return lesson(+a.slice(6),true)
 switch(a){
 case 'home':home();break
 case 'enter':launch(true);break
 case 'basics':startPage('basics');foundation(el('app'),()=>lesson(0),fx);break
 case 'start':launch(false);break
 case 'practice':case 'select':select();break
 case 'board':board();break
 case 'help':help();break
 case 'close':shut();break
 case 'install':install();break
 case 'settings':showSettings();break
 case 'profile':profile();break
 case 'fight':launch(false,level);break
 case 'repeat':training=0;showPractice();break

 }
}
export async function init(){
 if(initOnce)return
 initOnce=true;modal=el('modal')
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e})
 window.addEventListener('appinstalled',()=>{installer=null;toast('CodeRift o‘rnatildi')})
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})
 key=pref('pilot')
 if(!key||!/^([0-9a-f]{64})$/.test(key)){
 key=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');pref('pilot',key)
 }
 sound=pref('sound')!=='0';cam=pref('camera')==='3'?3:1
 document.addEventListener('click',click)
 document.addEventListener('keydown',e=>{

 if(e.key==='Escape'&&!modal.open&&view==='learn')home()
 })
 document.addEventListener('submit',e=>{
 if(view==='squad')return
 e.preventDefault()
 if(e.target.id==='profile'){
 const data=new FormData(e.target),nickname=el('nick').value.trim()
 run(async()=>{await call('profile',{nickname,avatar:+data.get('avatar')});shut();header();if(view==='board')board();toast('Profil saqlandi.')})
 }else if(e.target.id==='editor'){
 const value=el('line').value
 if(!value.trim())return
 if(view==='learn')practiceCheck(value)

 }
 })
 home()
 try{let v=await call('load');ready=true;if(view==='home'&&v.player){header();el('path').outerHTML=pathHTML();document.querySelector('[data-do=start]').innerHTML=I('play')+(p.done===12?'Qayta o‘ynash':p.done?'Davom etish':'O‘yinni boshlash')}}
 catch{toast('Serverga ulanishni tekshiring. Mashq rejimi ishlaydi.')}


 const linked=()=>{let m=location.hash.match(/^#room=([A-Z0-9]{6})$/i);if(m&&view!=='squad')launch(true,undefined,m[1].toUpperCase())}
 linked();window.addEventListener('hashchange',linked)
}
