import {loadout} from './loadout.js'
import {gait,plantFoot} from './gait.js'
const {PI,sin,cos,max,min,abs}=Math
export function rig(w,skin,variant){
 const {group,box,paint,flare,camera}=w
 const body=group(),hips=group(body,0,1,0),chest=group(hips,0,.1,0),helm=group(chest,0,.71,-.035)
 const white=[0xcdd8db,0xb33631,0x2a394d,0x3868a0,0xc3975f][skin]||0xcdd8db
 const orange=[0x2194da,0xe65a35,0x26b679,0x8859ce][variant],black=0x192330,metal=0x3e5061,edge=0x8996a3
 const cyan=paint([0x62edff,0xff8e56,0x78ffa9,0xe697ff][variant],'glow'),ice=paint(0xf3ffff,'glow')
 const limbs=[],jets=[]
 const shadow=group()
 box(shadow,paint(0x4b525c,'flat'),.13,0,-.075,.89,.018,.55)
 box(hips,black,0,.005,0,.53,.19,.35)
 box(chest,metal,0,.27,0,.57,.59,.37)
 box(chest,orange,0,.39,0,.62,.31,.398)
 box(chest,black,0,.21,-.177,.49,.31,.12)
 box(chest,black,0,.49,.23,.48,.14,.13)
 // Segmented equipment pack with two square jump jets.
 box(chest,black,0,.29,.258,.47,.49,.212)
 box(chest,white,0,.334,.36,.375,.33,.08)
 box(chest,metal,0,.35,.412,.303,.179,.035)
 box(chest,cyan,0,.35,.438,.21,.046,.025)
 box(chest,black,0,.127,.374,.42,.108,.09)
 box(chest,orange,0,.137,.43,.325,.049,.021)
 box(chest,black,-.188,.652,.265,.034,.29,.036)
 box(chest,cyan,-.188,.818,.265,.034,.047,.036)
 box(helm,black,0,-.01,0,.422,.405,.437)
 box(helm,white,0,.113,0,.489,.223,.485)
 box(helm,orange,0,.064,0,.504,.063,.508)
 box(helm,black,0,.047,-.24,.496,.045,.122)
 box(helm,cyan,0,-.018,-.228,.365,.091,.038)
 box(helm,metal,0,-.144,-.192,.275,.128,.095)
 box(helm,black,0,.035,.244,.242,.132,.041)
 box(helm,cyan,0,.035,.267,.143,.031,.017)
 for(let s of [-1,1]){
  box(helm,metal,s*.229,-.054,.01,.096,.171,.167)
  box(helm,orange,s*.275,-.052,.01,.022,.132,.135)
  box(helm,metal,s*.138,.225,0,.037,.026,.398)
  box(chest,metal,s*.248,.322,.25,.142,.36,.192)
  box(chest,black,s*.248,.19,.251,.148,.164,.201)
  box(chest,cyan,s*.248,.178,.356,.074,.078,.019)
  flare(group(chest,s*.248,.18,.373),'#39c6ed',.071)
  box(chest,edge,s*.2,.034,0,.138,.123,.425)
  const shoulder=group(chest,s*.364,.478,-.005),elbow=group(shoulder,0,-.328,0)
  box(shoulder,metal,0,-.117,0,.236,.374,.285)
  box(shoulder,white,0,-.01,0,.277,.224,.322)
  box(shoulder,orange,0,-.13,0,.283,.069,.325)
  box(elbow,black,0,-.129,0,.203,.34,.24)
  box(elbow,white,0,-.146,0,.232,.21,.255)
  box(elbow,orange,0,-.246,0,.239,.049,.264)
  box(elbow,black,0,-.352,-.004,.208,.18,.225)
  const hip=group(hips,s*.143,0,0),knee=group(hip,0,-.464,0),foot=group(knee,0,-.436,0)
  box(hip,metal,0,-.215,0,.262,.456,.308)
  box(hip,black,0,-.12,0,.271,.072,.318)
  box(hip,white,s*.103,-.238,0,.12,.162,.235)
  box(knee,black,0,-.168,0,.235,.438,.287)
  box(knee,metal,0,-.173,0,.251,.246,.305)
  box(knee,orange,0,-.196,.154,.18,.073,.022)
  box(knee,white,0,-.039,-.136,.225,.156,.075)
  box(foot,black,0,-.025,-.043,.253,.166,.388)
  box(foot,metal,0,-.073,-.051,.262,.064,.397)
  jets.push(group(foot,0,-.116,.068))
  limbs.push({s,shoulder,elbow,hip,knee,foot})
 }
 const rifles=[group(chest,.335,.297,-.495),group(camera,.235,-.215,-.55)]
 const models=rifles.map((r,i)=>loadout(w,r,i===1,orange))
 const muzzles=models.map(m=>m.muzzle)
 let reload=0,swing=0,tilt=0,priorYaw,priorPitch
 let fall=0,prone=0,sit=0,duck=0,bend=0
 const strideCycle=gait()
 let soar=0,support=1
 function animate(t,dt,a){
  const {yaw,pitch,cam,flying,vertical,shoot,hit,speed,ground,air,bank,death,pose}=a
  const blend=1-Math.exp(-dt*16)
  fall+=(death-fall)*(1-Math.exp(-dt*7))
  prone+=(Number(pose===2)-prone)*blend
  sit+=(Number(pose===3)-sit)*blend
  duck+=(Number(pose===1)-duck)*blend
  bend+=(Number(pose===4)-bend)*blend
  soar+=(Number(flying)-soar)*blend
  support+=(Number(!air&&!flying)-support)*blend
  const gaitState=strideCycle(dt,air||flying||death?0:speed,a.forward||0,a.strafe||0,duck,prone)
  const {amount:stride,twist,sway,bob,sprint,front,side,legs,contact}=gaitState
  const {zoom=0,weapon=0,change=0}=a
  const steady=1-.79*zoom
  for(const m of models)m.show(weapon)
  const dx=yaw-(priorYaw??yaw),dy=pitch-(priorPitch??pitch)
  priorYaw=yaw;priorPitch=pitch
  const mix=1-Math.exp(-dt*13)
  swing+=(max(-1,min(1,Math.atan2(sin(dx),cos(dx))/dt*.17))-swing)*mix
  tilt+=(max(-1,min(1,dy/dt*.23))-tilt)*mix
  reload+=((a.reload||0)-reload)*(1-Math.exp(-dt*10))
  const lean=soar*min(1,speed/17),lift=max(0,min(1,vertical/6))
  const transfer=(1-prone)*(1-sit)*support
  body.visible=cam===3
  body.rotation.set(0,-yaw,fall*1.56,'YXZ')
  body.position.y+=.246*fall
  const shift=-.028*sway*transfer
  hips.position.set(shift,1-.074*stride+(.032+.026*sprint)*bob+.009*sin(t*2.45)*(1-stride)-hit*.069,0)
  hips.position.y-=duck*(.405-.052*stride)+prone*.748+sit*.785+bend*.099
  hips.position.y+=(.99-hips.position.y)*fall
  hips.rotation.set((-lean*1.21+pitch*lean*.67-.074-.105*front-.115*sprint-prone*1.49-.38*bend-duck*.11)*(1-fall),
    twist*.082*transfer,-side*.058-.4*soar*bank)
  chest.rotation.set(-.045*stride-.09*sprint+.16*hit+pitch*.5+.022*bob,-twist*.18*steady-.12*shoot,-.041*sway-.067*side)
  helm.rotation.set(pitch*.47+.75*lean+.12*stride+.11*sprint+prone*.98+bend*.32,-chest.rotation.y*.8-hips.rotation.y,.028*sway+.08*side)
  for(const limb of limbs){
   const {s,shoulder,elbow,hip,knee,foot}=limb
   const path=legs[s>0?1:0]
   const crawl=prone*twist*s
   shoulder.rotation.set(1.14+pitch*.53+prone*.91-.12*stride+.07*s-.17*shoot+.115*s*twist*steady+.23*crawl,.09*s,-.03+s*(.065+.045*stride+.1*lift))
   elbow.rotation.x=.61+prone*.29+.14*s-.11*s*twist*steady+.16*sprint
   hip.rotation.set(.092+.11*soar+air*(s>0?.24:.81)*(1-soar)+sit*1.73+prone*.12+.31*crawl,0,s*(.076+.083*soar+.12*prone))
   knee.rotation.x=-.13-air*(s>0?.54:1)*(1-soar)-.2*soar-sit*.38-prone*.13-max(0,crawl)*.62
   foot.rotation.x=-.51*knee.rotation.x-.59*soar
   plantFoot(limb,path,hips.position.y,shift,hips.rotation.x,transfer*(1-fall))
  }
  const drift=.012*sway*steady,raise=.012*bob*steady
  shadow.visible=body.visible&&body.position.y-ground<5
  shadow.position.set(body.position.x,ground+.01,body.position.z);shadow.rotation.y=-yaw
  const grip=rifles[1],scope=weapon===2,handgun=weapon===3
  rifles[0].position.set(.335+drift,.297+raise-.1*change,-.541+.06*shoot)
  rifles[0].rotation.set(pitch*.5+prone*1.43+.047*shoot-.32*reload+.02*twist+.06*stride,.024*sway,-.08*stride)
  grip.visible=cam===1&&!(scope&&zoom>.56)
  const portrait=min(1,camera.aspect/.99)
  const low=scope?.267:weapon===1?.233:.2
  const breath=sin(2.18*t)*.0026*(1-stride)*steady
  const leanIn=steady*(swing*.013+side*.004)
  const recoil=shoot*(scope?1.27:handgun?1.25:weapon===0?1:.71)
  grip.scale.setScalar((handgun?.79:.627)*(1-.12*zoom))
  grip.position.set(((handgun?.172:.255)-zoom*(handgun?.12:.194))*portrait+.75*drift-leanIn,
    -low+raise*.72+breath-tilt*.018*steady-.116*reload-.145*change+.034*zoom,
    (handgun?-.494:-.558)+.055*recoil-.009*twist-.038*zoom)
  grip.rotation.set(.035+.052*recoil+.009*bob*steady-.16*change-.105*reload-.015*tilt,
    .141*portrait*(1-zoom)+.016*sway*steady-.023*swing*steady,
    reload*.59-change*.28-.024*twist*steady-.033*swing*steady)
  return contact&&transfer>.6&&!death
 }
 return {body,animate,jets,muzzles,helm}
}
