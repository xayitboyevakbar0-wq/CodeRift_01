// User preference and temporary UI focus are independent. Some embedded
// browsers reject pointer lock. Ordinary mouse movement still works there.
export function mouseLook(view,on,look,resetMouse,disabled){
 const stage=view.parentNode
 const locked=()=>document.pointerLockElement===view
 let wanted=window.matchMedia?.('(pointer: fine), (any-pointer: fine)').matches??true
 let edgeX=0,edgeY=0,previous=null
 function stopEdge(){edgeX=edgeY=0;previous=null}
 let suspended=false,pending=false,exiting=false,stopped=false
 const active=()=>wanted&&!suspended&&!stopped&&!disabled()
 function capture(){
  if(!active()||locked()||pending||exiting||!view.requestPointerLock||document.hidden)return
  if(window.navigator?.userActivation?.isActive===false)return
  pending=true
  try{
   view.requestPointerLock()?.catch?.(()=>{pending=false})
  }catch{pending=false}
 }
 function sync(){
  const aiming=active()
  stage.classList?.toggle('looking',aiming)
  const status=document.getElementById('cursorStatus')
  if(status)status.textContent=aiming?'Kursorni chiqarish':'Kursorni yashirish'
  if(!aiming){
   stopEdge();resetMouse()
   if(locked()&&!exiting){exiting=true;document.exitPointerLock?.()}
  }else capture()
 }
 on(document,'pointerlockerror',()=>{pending=false})
 on(document,'pointerlockchange',()=>{
  stopEdge()
  pending=false
  if(locked()){
   if(!active())sync()
  }else{
   // Esc or a browser-initiated release must leave the cursor usable.
   if(!exiting&&!suspended)wanted=false
   exiting=false
   sync()
  }
 })
 on(document,'mousemove',e=>{
  if(!active()||e.sourceCapabilities?.firesTouchEvents||document.hidden)return
  if(!locked()&&e.target!==view&&!stage.contains?.(e.target))return
  let x=e.movementX||0,y=e.movementY||0
  if(!locked()&&Number.isFinite(e.clientX)&&Number.isFinite(e.clientY)){
   // A host may deny pointer lock. Keep turning at the edge of the window.
   if(previous){x=e.clientX-previous.x;y=e.clientY-previous.y}
   previous={x:e.clientX,y:e.clientY}
   edgeX=e.clientX<=1?-1:e.clientX>=window.innerWidth-2?1:0
   edgeY=e.clientY<=1?-1:e.clientY>=window.innerHeight-2?1:0
  }
  if(x||y)look(x,y)
 })
 on(window,'blur',stopEdge)
 on(document,'visibilitychange',stopEdge)
 on(document,'mouseout',e=>{if(!e.relatedTarget)stopEdge()})
 sync()
 return {
  active,capture,
  step(dt){if((edgeX||edgeY)&&active()&&!locked())look(edgeX*dt*730,edgeY*dt*480)},
  toggle(){wanted=!wanted;sync()},
  show(){wanted=false;sync()},
  pause(){suspended=true;sync()},
  resume(){if(!disabled()){suspended=false;sync()}},
  stop(){stopped=true;sync()}
 }
}
