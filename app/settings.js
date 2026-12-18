import {icon} from './icons.js'

const storageKey='rift_settings_v1'
export const defaults={mouse:100,ads:55,touch:100,fov:60,quality:'auto',stats:false,effects:75,voice:85}
const controls=[
 ['mouse','Sichqoncha sezgirligi',10,250,5,'%'],
 ['ads','Nishonga olish sezgirligi',10,150,5,'%'],
 ['touch','Sensorli ekran sezgirligi',10,250,5,'%'],
 ['fov','Ko‘rish burchagi',55,90,1,'°'],
 ['effects','O‘yin effektlari',0,100,5,'%'],
 ['voice','Jamoadoshlar ovozi',0,100,5,'%']
]
const presets={fast:'Yengil',auto:'Avto',high:'Yuqori'}
const detail={
 fast:'Kamroq effekt va pastroq aniqlik. Kadrlar tezligini oshiradi.',
 auto:'O‘yin tezligiga qarab tasvir aniqligini moslaydi.',
 high:'Tasvir aniqroq ko‘rinadi. Kuchliroq qurilma kerak bo‘lishi mumkin.'
}
export function validate(raw){
 const s={...defaults}
 if(!raw||typeof raw!=='object')return s
 for(const [key,,min,max] of controls){
  if(Number.isFinite(raw[key]))s[key]=Math.min(max,Math.max(min,Math.round(raw[key])))
 }
 if(Object.hasOwn(presets,raw.quality))s.quality=raw.quality
 s.stats=raw.stats===true
 return s
}
export const settings={...defaults}
try{Object.assign(settings,validate(JSON.parse(localStorage.getItem(storageKey))))}catch{}
export const lookScale=(touch,aim)=>.00262*(touch?settings.touch:settings.mouse)/100*(aim?settings.ads/100:1)
export function showSettings(done,inGame=false){
 if(document.getElementById('controlsPanel'))return
 const panel=document.createElement('dialog')
 panel.id='controlsPanel'
 panel.setAttribute('aria-labelledby','settingsTitle')
 panel.innerHTML=`<div class="settingsBox">
  <div class="row setHead"><h2 id="settingsTitle">${icon('settings',23)} Sozlamalar</h2>
   <button type="button" data-close aria-label="Yopish">${icon('close',21)}</button></div>
  <div class="setGroup">Kamera</div>
  ${controls.map(([key,label,lo,hi,step])=>`${key==='effects'?'<div class="setGroup">Ovoz</div>':''}<div class="setSlider">
   <div class="row"><label for="opt-${key}">${label}</label><output for="opt-${key}" id="val-${key}"></output></div>
   <input id="opt-${key}" type="range" name="${key}" min="${lo}" max="${hi}" step="${step}"></div>`).join('')}
  <div class="setGroup">Grafika</div>
  <div class="qualitySet" role="group" aria-label="Grafika sifati">
   ${Object.entries(presets).map(([key,title])=>`<button data-quality="${key}" type="button">${title}</button>`).join('')}
  </div>
  <p class="qualityTip"></p>
  <label class="row setStats">FPS va tarmoq kechikishini ko‘rsatish<input type="checkbox" name="stats"></label>
  <div class="row setFoot"><button type="button" data-reset>${icon('reload',16)} Tiklash</button>
  <button type="button" data-close class="mainbtn">${icon('check',18)} Tayyor</button></div>
  <p class="setNote">${inGame?'Jang davom etadi. ':''}Sozlamalar shu qurilmada avtomatik saqlanadi.</p>
 </div>`
 const get=q=>panel.querySelector(q)
 function fill(){
  for(const [key,,lo,hi,,suffix] of controls){
   const input=get('#opt-'+key)
   input.value=settings[key]
   input.style.setProperty('--val',(settings[key]-lo)*100/(hi-lo)+'%')
   get('#val-'+key).value=settings[key]+suffix
  }
  for(const b of panel.querySelectorAll('[data-quality]'))b.setAttribute('aria-pressed',String(settings.quality===b.dataset.quality))
  get('.qualityTip').textContent=detail[settings.quality]
  get('[name=stats]').checked=settings.stats
 }
 function change(){
  fill()
  try{localStorage.setItem(storageKey,JSON.stringify(settings))}
  catch{get('.setNote').textContent='Sozlamalar faqat shu seansda amal qiladi.'}
 }
 panel.oninput=({target})=>{
  if(target.name==='stats')settings.stats=target.checked
  else if(target.type==='range')settings[target.name]=target.valueAsNumber
  change()
 }
 function close(){
  if(!panel.open)return
  panel.close();panel.remove();done?.()
 }
 panel.onclick=e=>{
  const b=e.target.closest('button')
  if(b?.hasAttribute('data-close')||e.target===panel)return close()
  if(b?.hasAttribute('data-reset')){Object.assign(settings,defaults);change()}
  if(b?.dataset.quality){settings.quality=b.dataset.quality;change()}
 }
 panel.oncancel=e=>{e.preventDefault();close()}
 panel.onkeydown=e=>{
  e.stopPropagation()
  if((e.code==='KeyP'||e.code==='Escape')&&!e.repeat){e.preventDefault();close()}
 }
 document.body.append(panel);fill();panel.showModal()
 return close
}
