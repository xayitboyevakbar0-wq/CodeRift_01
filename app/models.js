import {settings} from './settings.js'
import {cargo} from './port.js'
import {gait,plantFoot} from './gait.js'
import {colors} from './field.js'
const {sin,cos,PI,abs}=Math
export function decorate(w,map){
 const {scene,group,box,taper,paint}=w
 const gray=paint(0x697981,'flat'),dark=paint(0x24323d,'flat'),silver=paint(0x707d94,'flat'),yellow=paint(0xffbb4b,'glow')
 const bases=[]
 cargo(w,map)
 for(let t=0;t<map.n;t++){
  const color=paint(parseInt(colors[t].slice(1),16),'glow'),row=[]
  for(let b of map.bases[t]){
   const core=b.i===4,g=group(scene,b.x,0,b.z),a=b.w*2,h=b.h
   box(g,dark,0,.39,0,a+.43,.75,a+.43)
   box(g,gray,0,h*.486,0,a,h*.85,a)
   const tile=w.texture(128,128,c=>{
    c.fillStyle='#4e5a63';c.fillRect(0,0,128,128)
    for(let k=0;k<16;k++){c.fillStyle=k%2?'#6c797a':'#728083';c.fillRect(0,k*8,128,7)}
    c.fillStyle=colors[t];c.fillRect(0,10,128,14)
    c.fillStyle='#12202d';c.fillRect(30,28,68,78)
    c.fillStyle=colors[t];c.font='bold 72px monospace';c.textAlign='center';c.fillText(core?'<>':'0'+(b.i+1),64,93,60)
   })
   box(g,tile,0,h*.47,0,a+.06,h*.61,a+.06)
   box(g,silver,0,h*.78,0,a+.2,.23,a+.2)
   box(g,color,0,h*.818,0,a+.2,.112,a+.2)
   box(g,dark,0,h*.932,0,a+.03,h*.134,a+.03)
   for(let j of [-1,1])for(let k of [-1,1]){
    box(g,dark,j*(a/2-.14),h*.49,k*(a/2-.14),.55,h*.885,.55)
    box(g,color,j*(a/2+.154),h*.493,k*(a/2-.14),.075,h*.49,.19)
    box(g,color,j*(a/2-.14),h*.493,k*(a/2+.154),.19,h*.49,.075)
   }
   const rotor=group(g,0,h+.54,0)
   if(core){
    taper(g,silver,0,h+.46,0,.7,1.38,.7,.9)
    taper(g,color,0,h+2.11,0,.114,5.69,.114,1)
    for(let i=0;i<3;i++)box(rotor,color,0,.62*i,0,2.45-i*.58,.105,2.45-i*.58).rotation.y=i*.44
   }else{
    box(g,gray,0,h+.18,0,2.38,.5,2.36)
    box(rotor,color,0,.17,0,1.24,.124,1.24)
   }
   row.push({g,rotor})
  }
  bases.push(row)
 }
 return (snap,t)=>{
  for(let [i,row] of bases.entries())for(let [k,{g,rotor}] of row.entries()){
   const hp=snap.bases[i].hp[k]
   g.scale.y+=((hp?1:.095)-g.scale.y)*.16
   rotor.rotation.y=t*1.58+i*.77;rotor.visible=!!hp
   if(k===4)rotor.position.y=7.38+sin(t*3)*.23
  }
 }
}
export function remote(w,u){
 const {scene,box,taper,group,paint}=w
 const g=group(scene,u[0],u[1],u[2]),mat=parseInt(colors[u[8]].slice(1),16),lit=paint(mat,'glow')
 const dark=paint(0x121b2e,'flat'),plate=paint(mat,'flat'),metal=paint(0x4c5870,'flat'),kind=u[7]
 const base=group(g),limbs=[]
 let far,near,detail
 const plumes=[]
 let muzzle
 if(kind==='tank'){
  for(let s of [-1,1]){
   box(g,dark,s*.98,.56,0,.79,1.02,4)
   box(g,plate,s*1.07,1.14,0,.91,.23,4.22)
   for(let i=0;i<4;i++)taper(g,metal,s*1.395,.539,-1.4+.93*i,.83,.088,.83,1).rotation.z=PI/2
   box(g,lit,s*1.07,.95,-2.02,.53,.12,.045)
  }
  box(g,metal,0,.85,0,2.12,.84,3.77)
  taper(g,dark,0,1.37,0,2.57,.24,2.57,1)
  taper(g,plate,0,1.77,0,2.08,.65,2.48,1.3)
  box(g,metal,0,1.82,-1.92,.39,.374,2.3)
  box(g,dark,0,1.82,-3.04,.53,.49,.88)
  box(g,lit,0,1.82,-3.34,.54,.5,.097)
  muzzle=group(g,0,1.82,-3.55)
 }else if(kind==='jet'){
  taper(g,metal,0,0,0,1.53,5.85,1.06,.052,6).rotation.x=PI/2
  box(g,0x152440,0,.29,-.79,.63,.47,1.74).rotation.x=-.13
  for(let s of [-1,1]){
   taper(g,plate,s*1.81,0,.66,2.63,3.78,.296,.141,5).rotation.set(0,-.409*s,PI/2*s,'YXZ')
   box(g,metal,s*.65,.553,1.97,.19,1.398,.83).rotation.z=-.32*s
   box(g,dark,s*.647,0,.4,.51,.5,3.37)
   box(g,lit,s*.647,0,2.1,.393,.39,.25)
   const exhaust=group(g,s*.647,0,2.18)
   taper(exhaust,lit,0,0,.6,.29,1.21,.29,.049).rotation.x=-PI/2
   plumes.push(exhaust)
  }
  muzzle=group(g,0,-.4,-1.76)
 }else{
  base.position.y=.95
  const trim=paint([0x227adb,0xd34129,0x24ad68,0x8752cf][u[8]],'flat')
  // Distant silhouettes keep the team stripe and moving legs. Their
  // equipment and small parts are only visible in the near model.
  near=group(base);detail=group(near);far=group(base)
  box(far,trim,0,.29,0,.78,.68,.485)
  box(far,dark,0,.68,-.035,.455,.282,.47)
  box(far,trim,0,.84,-.04,.5,.19,.5)
  box(far,lit,0,.701,-.275,.36,.078,.032)
  box(far,dark,0,.292,.236,.449,.45,.188)
  box(far,dark,.195,.376,-.57,.18,.19,1.08)
  for(const s of [-1,1]){
   const limb=group(far,s*.151,0,0)
   box(limb,metal,0,-.219,0,.267,.441,.308)
   box(limb,dark,0,-.653,-.01,.254,.441,.326)
   far.userData[s]=limb
  }
  box(near,trim,0,.291,0,.614,.665,.44)
  box(near,dark,0,.662,-.04,.438,.334,.453)
  box(near,trim,0,.817,-.04,.498,.22,.507)
  box(near,lit,0,.779,-.04,.511,.057,.518)
  box(near,lit,0,.686,-.276,.36,.074,.026)
  box(near,dark,0,.272,.231,.458,.468,.218)
  box(detail,metal,0,.272,.325,.344,.311,.092)
  box(detail,lit,0,.28,.378,.232,.053,.022)
  box(detail,dark,0,.298,-.212,.472,.294,.111)
  box(detail,dark,0,.058,0,.638,.133,.467)
  box(detail,dark,0,.76,-.3,.509,.039,.09)
  box(detail,metal,0,.56,-.26,.24,.131,.059)
  for(let s of [-1,1]){
   const hip=group(near,s*.153,0,0),knee=group(hip,0,-.432,0)
   box(hip,metal,0,-.213,0,.268,.445,.322)
   box(knee,dark,0,-.23,0,.245,.49,.293)
   box(knee,trim,0,-.142,0,.26,.19,.309)
   box(knee,dark,0,-.45,-.063,.264,.14,.409)
   limbs.push({hip,knee,s})
   box(near,trim,s*.379,.423,0,.249,.299,.307)
   box(near,dark,s*.334,.342,-.228,.201,.193,.619).rotation.x=-.22
   box(detail,lit,s*.382,.425,0,.258,.075,.318)
   box(detail,metal,s*.225,.655,-.02,.093,.155,.148)
  }
  box(near,metal,.198,.391,-.45,.207,.198,.688)
  box(near,dark,.198,.413,-.898,.129,.138,.563)
  box(detail,dark,.198,.238,-.548,.115,.266,.164).rotation.x=.27
  box(detail,dark,.198,.545,-.433,.136,.115,.186)
  box(detail,lit,.198,.415,-1.103,.132,.148,.041)
  muzzle=group(base,.198,.429,-1.19)
  if(kind==='bot')g.scale.setScalar(.928)

 }
 const shadow=group(scene)
 box(shadow,paint(0x4b525c,'flat'),.14,0,-.09,kind==='tank'?2.7:.87,.022,kind==='tank'?4:.62)
 let fall=0
 const cycle=gait((Math.abs(u[0]*.23+u[2]*.37))%1)
 const pose=(u,dt,t,blend,air)=>{
  if(kind==='jet'&&air){
   g.visible=true;shadow.visible=false
   g.position.set(air.x,air.y,air.z)
   g.rotation.set(air.pitch,-air.yaw,air.roll,'YXZ')
   for(const trail of plumes)trail.scale.z=1+.17*sin(t*23)+.09*sin(t*41)
   return
  }
  const [x,y,z,yaw,hp,p,speed]=u
  const dx=x-g.position.x,dz=z-g.position.z
  let k=blend??(1-Math.exp(-dt*10))
  if(!hp&&!g.visible){shadow.visible=false;return}
  if(!hp||dx*dx+dz*dz>36)k=1
  g.position.x+=(x-g.position.x)*k;g.position.y+=(y-g.position.y)*k;g.position.z+=(z-g.position.z)*k
  g.rotation.y+=Math.atan2(sin(-yaw-g.rotation.y),cos(-yaw-g.rotation.y))*k
  fall=hp?0:Math.min(1,fall+dt*1.38)
  g.visible=hp>0||fall<1&&kind!=='jet'&&kind!=='tank'
  shadow.visible=g.visible&&kind!=='jet'&&g.position.y<1
  shadow.position.set(g.position.x,.037,g.position.z);shadow.rotation.y=g.rotation.y
  if(!limbs.length){if(kind==='jet')g.rotation.z=.22*sin(t);return}
  const dist2=(g.position.x-w.camera.position.x)**2+(g.position.z-w.camera.position.z)**2
  const fast=settings.quality==='fast'||w.lowDetail,high=settings.quality==='high'
  const limit=fast?16:high?49:30
  far.visible=(p===0||p===4)&&dist2>(limit+(far.visible?-1:1))**2
  near.visible=!far.visible
  detail.visible=dist2<(fast?144:high?1600:529)
  const duck=p===1,sit=p===3,prone=p===2
  const stride=cycle(dt,speed,dx*sin(yaw)-dz*cos(yaw),dx*cos(yaw)+dz*sin(yaw),+duck,+prone)
  base.rotation.set(prone?-1.47:p===4?-.53:-.09-stride.front*.09-stride.sprint*.14,stride.twist*.064,fall*1.62-stride.sway*.035)
  base.position.y=(sit?.21:duck?.573:prone?.234:.95)-fall*.694+(.034*stride.bob-.063*stride.amount)*(sit||prone?0:1)
  if(far.visible){
   const shift=stride.twist*stride.amount*.46
   far.userData[1].rotation.x=shift-base.rotation.x
   far.userData[-1].rotation.x=-shift-base.rotation.x
   return
  }
  for(const limb of limbs){
   const {hip,knee,s}=limb
   hip.rotation.set(.12+(sit?1.66:0)+(prone?.3*s*stride.twist:0),0,s*.09)
   knee.rotation.x=-.18
   if(!prone&&!sit)plantFoot(limb,stride.legs[s>0?1:0],base.position.y,0,base.rotation.x,1-fall,.432,.424,.068)
  }
 }
 g.visible=shadow.visible=false
 return {g,pose,muzzle,head:kind==='player'?group(base,0,.74,-.04):null}
}
