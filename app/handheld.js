// Map physical touch coordinates into the stage's local landscape space.
// The CSS fallback turns clockwise when native orientation lock is unavailable.
export function point(x,y,r,turned){
 return turned?[y-r.top,r.left+r.width-x]:[x-r.left,y-r.top]
}
export function turnDevice(){
 let ownsScreen=false,locked=false,stopped=false,busy=false
 async function full(){
  if(stopped||busy)return
  busy=true
  try{
   const root=document.documentElement
   if(!document.fullscreenElement&&root.requestFullscreen){
    try{await root.requestFullscreen({navigationUI:'hide'});ownsScreen=true}catch{}
   }
   if(!stopped&&screen.orientation?.lock){
    try{await screen.orientation.lock('landscape');locked=true}catch{}
   }
  }finally{busy=false;if(stopped)restore()}
 }
 function restore(){
  if(locked){try{screen.orientation?.unlock()}catch{}locked=false}
  if(ownsScreen&&document.fullscreenElement===document.documentElement){
   document.exitFullscreen?.().catch(()=>{})
  }
  ownsScreen=false
 }
 return {full,restore,stop(){stopped=true;restore()}}
}

const glyphs={
 shoot:'M9 16V8l3-5 3 5v8zM8 20h8M9 12h6M3 8V4h3m12 0h3v4M3 16v4h2m14 0h2v-4',
 aim:'M12 4a8 8 0 1 1-.01 0M12 1v6m0 10v6M1 12h6m10 0h6m-11 0h.01',
 Space:'M12 18V3M5 10l7-7 7 7M4 21h16',
 ControlLeft:'M15 4a2 2 0 1 1 4 0 2 2 0 1 1-4 0M3 20h8l-4-5 5-7 3 5h6M8 15h7l2 5',
 KeyF:'M3 15l9-7 9 7M3 9l9-7 9 7M12 9v13M8 17v3m8-3v3',
 KeyR:'M20 11a8 8 0 1 0-2 6m2-12v6h-6',
 more:'M5 4h14M5 12h14M5 20h14',
 stance:'M10 4a2 2 0 1 1 4 0 2 2 0 1 1-4 0M3 8h18M12 9v5l-5 7m5-7 5 7',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'
}
export function glyph(key){
 return `<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[key]}"/></svg>`
}
const touch=(k,label,inner=glyph(k))=>`<button type="button" aria-label="${label}" title="${label}" data-pad="${k}">${inner}</button>`
export function thumbPad(){
 return `<div class="pad">
 ${touch('stick','Yurish va yugurish','<i id="nub"></i>')}
 ${touch('KeyF','Uchish')}${touch('KeyR','O‘qdonni almashtirish')}
 ${touch('Space','Sakrash yoki ko‘tarilish')}${touch('ControlLeft','Cho‘kkalash yoki pasayish')}
 ${touch('aim','Nishonga olish')}${touch('shoot','Otish')}
 <button class="stances" data-q="stances" aria-label="Tana holati" aria-expanded="false">${glyph('stance')}</button>
 <div class="stanceTray" hidden>${touch('KeyB','Egilish','Egilish')}${touch('KeyZ','O‘tirish','O‘tirish')}${touch('KeyX','Yotish','Yotish')}${touch('stand','Tik turish','Tik turish')}</div>
 </div>`
}
export function tray(stage,show){
 const panel=stage.querySelector?.('.stanceTray')
 if(!panel)return
 panel.hidden=!show
 stage.querySelector('.stances').setAttribute('aria-expanded',String(show))
}
export function touches(view,on,{disabled,action,look,move,lift}){
 const stage=view.parentNode,active=new Map(),held=new Map()
 const buttons=Array.from(stage.querySelectorAll('[data-pad]'))
 const stick=buttons.find(b=>b.dataset.pad==='stick')
 const nub=document.getElementById('nub')
 const turned=()=>stage.classList?.contains?.('turned')||false
 const local=e=>point(e.clientX,e.clientY,view.getBoundingClientRect(),turned())
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
 let walk=null,tap=null
 function resetStick(){
  walk=null;move(0,0)
  nub?.removeAttribute('style')
  stick?.classList?.remove('moving')
  stick?.style?.removeProperty('left')
  stick?.style?.removeProperty('top')
 }
 function joystick(e,p){
  const r=stick.getBoundingClientRect()
  const [x,y]=point(e.clientX,e.clientY,r,turned())
  const size=r.width,limit=size*.325
  const dx=x-size*.5,dy=y-size*.5,d=Math.hypot(dx,dy)
  const force=clamp((d/limit-.085)/.915,0,1)
  const a=force*dx/(d||1),b=force*dy/(d||1)
  move(a,b)
  if(nub)nub.style.transform=`translate(${a*limit}px,${b*limit}px)`
  stick.classList?.toggle('moving',force>.05)
 }
 function place(x,y){
  const r=stick.getBoundingClientRect().width/2
  stick.style.left=(clamp(x,r+5,view.clientWidth*.48)-r)+'px'
  stick.style.top=(clamp(y,r+6,view.clientHeight-r-5)-r)+'px'
 }
 function begin(e,button){
  if(disabled()||active.has(e.pointerId)||(!button&&e.pointerType==='mouse'))return
  if(button&&e.pointerType==='mouse'&&button.dataset.pad==='switch'&&stage.classList?.contains?.('looking'))return
  e.preventDefault()
  view.focus({preventScroll:true})
  const surface=button||view
  let k=button?.dataset.pad||'look'
  const first=[e.clientX,e.clientY],time=e.timeStamp
  if(!button){
   tray(stage,false)
   const [x,y]=local(e)
   if(x<view.clientWidth*.41&&y>view.clientHeight*.25&&walk===null){
    place(x,y);k='stick'
   }else if(x>=view.clientWidth*.41&&tap&&time-tap.time<290&&Math.hypot(tap.x-x,tap.y-y)<36){
    k='shoot';tap=null
   }
  }
  if(k==='stick'&&walk!==null)return
  const p={k,first,x:first[0],y:first[1],time,button}
  active.set(e.pointerId,p)
  try{surface.setPointerCapture(e.pointerId)}catch{}
  if(k==='stick'){
   walk=e.pointerId
   if(button)joystick(e,p)
   else move(0,0)
  }else if(k!=='look'){
   held.set(k,(held.get(k)||0)+1)
   if(held.get(k)===1)action(k)
   if(['KeyB','KeyX','KeyZ','stand'].includes(k))tray(stage,false)
   if(k!=='aim')button?.classList?.add('pressed')
  }
 }
 function slide(e){
  const p=active.get(e.pointerId)
  if(!p||disabled())return
  e.preventDefault()
  if(p.k==='stick')return joystick(e,p)
  if(!['look','shoot','aim'].includes(p.k))return
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  p.x=e.clientX;p.y=e.clientY
  const gain=clamp(2290/view.clientWidth,1.9,4.3)
  if(turned())look(dy*gain,-dx*gain,true)
  else look(dx*gain,dy*gain,true)
 }
 function end(e){
  const p=active.get(e.pointerId)
  if(!p)return
  active.delete(e.pointerId)
  if(p.k==='stick')return resetStick()
  if(p.k==='look'){
   if(e.type==='pointerup'&&e.timeStamp-p.time<205&&Math.hypot(p.first[0]-e.clientX,p.first[1]-e.clientY)<12){
    const [x,y]=local(e)
    tap=x>=view.clientWidth*.41?{x,y,time:e.timeStamp}:null
   }else tap=null
   return
  }
  if(p.k!=='aim')p.button?.classList?.remove('pressed')
  held.set(p.k,held.get(p.k)-1)
  if(held.get(p.k)===0)lift(p.k)
 }
 for(const b of [view,...buttons]){
  on(b,'pointerdown',e=>begin(e,b===view?null:b))
  on(b,'pointermove',slide)
  for(const ev of ['lostpointercapture','pointerup','pointercancel'])on(b,ev,end)
 }
 for(const ev of ['pointerup','pointercancel'])on(window,ev,end)
 function clear(){
  for(const k of held.keys())lift(k)
  held.clear();active.clear();tap=null
  for(const b of buttons)b.classList?.remove('pressed')
  resetStick();tray(stage,false)
 }
 return {clear}
}
