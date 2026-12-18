import {arsenal} from './weapons.js'

// Original faceted models. Local -Z points out of the barrel. Bind all
// geometry before the renderer makes its instanced batches.
export function loadout(w,root,fp,team){
 const {group,box,taper,paint}=w
 const steel=paint(0x3e4f63,'metal'),black=0x111927,edge=0x586678,iron=0x253143
 const rubber=0x0b111c,wood=0x914021,copper=0xd16b34,amber=0xf9b858
 const lens=paint(0x239fbe,'metal'),dot=paint(0x8efcfa,'glow')
 const rows=arsenal.map((_,i)=>{
  const g=group(root),ak=i===0,m4=i===1,awp=i===2,pistol=i===3,mp=i===4
  const color=[wood,0x28616b,0x607550,0xb1bec9,0x414565][i]
  const tip=[-1.06,-1.11,-1.34,-.396,-.72][i]
  const b=(mat,y,z,width,height,length,x=0)=>box(g,mat,x,y,z,width,height,length)
  function tube(mat,y,z,d,len,x=0){
   const t=taper(g,mat,x,y,z,d,len,d,1,10);t.rotation.x=Math.PI/2;return t
  }
  const bands=(mat,y,z,d,len,count,step)=>{
   for(let j=0;j<count;j++)tube(mat,y,z-j*step,d,len)
  }
  if(pistol){
   b(black,-.06,-.051,.116,.089,.439)
   b(steel,.009,-.09,.128,.092,.53)
   b(color,.047,-.107,.134,.063,.542)
   b(edge,.085,-.146,.084,.023,.465)
   b(rubber,-.197,.077,.118,.265,.148).rotation.x=-.19
   b(steel,-.302,.096,.134,.046,.157)
   for(let j=0;j<7;j++)b(iron,.021,.022+j*.017,.14,.074,.009).rotation.x=.19
   for(const side of [-1,1])b(black,.105,.062,.028,.052,.066,side*.048)
   b(black,.102,-.34,.02,.042,.031)
   tube(black,.006,-.372,.077,.048)
  }else{
   b(iron,-.014,.01,.144,.17,.53)
   b(mp?black:steel,.05,.02,.153,.077,.48)
   tube(black,.084,-.036,.126,.53)
   b(black,-.161,.113,.088,.211,.114).rotation.x=-.19
   b(iron,-.12,.018,.035,.022,.134)
   b(black,.014,.289,.106,.099,.11)
   b(color,-.012,.449,.131,.168,.294).rotation.x=-.09
   b(rubber,-.028,.601,.145,.193,.046)
   b(black,-.164,-.121,.113,.177,.146)
   const mag=b(iron,-.282,-.121-(ak?.039:0),.109,awp?.09:.164,mp?.087:.139)
   mag.rotation.x=ak?.41:mp?.13:.05
   b(black,-.353,ak?-.191:-.125,.117,.036,mp?.096:.153).rotation.x=mag.rotation.x
   tube(iron,.015,(tip-.26)*.5,awp?.064:.049,-tip-.26)
   tube(black,.015,tip+.072,m4?.098:.081,.144)
   bands(steel,.015,tip+.034,m4?.101:.085,.012,3,-.032)
   tube(rubber,.015,tip,.033,.004)
   if(ak){
    b(wood,-.015,-.401,.144,.126,.331)
    b(copper,.04,-.413,.139,.044,.284)
    tube(wood,.084,-.408,.103,.251)
    b(black,.021,-.567,.129,.155,.037)
    tube(steel,.077,-.647,.053,.19)
    b(iron,.054,-.749,.06,.104,.047).rotation.x=.32
    b(black,.103,-.844,.046,.164,.039)
    b(black,.081,-.812,.031,.11,.04).rotation.x=-.46
    b(black,.142,-.196,.097,.054,.157)
    b(steel,.172,-.167,.077,.022,.128)
    for(let j=0;j<3;j++)b(copper,.019,-.291-j*.089,.146,.014,.066)
    for(let s of [-1,1])b(steel,.184,-.849,.014,.041,.036,s*.033)
    b(amber,.18,-.844,.014,.039,.015)
   }else if(awp){
    b(color,-.07,-.251,.165,.129,.867)
    b(black,-.102,-.584,.169,.058,.25)
    tube(steel,.03,-.402,.097,.53)
    for(let j=0;j<2;j++){
     b(black,.145,.032-j*.293,.106,.134,.107)
     tube(iron,.222,.032-j*.293,.174,.077)
    }
    tube(black,.222,-.091,.144,.725)
    tube(iron,.222,-.487,.207,.162)
    tube(black,.222,.243,.222,.23)
    bands(steel,.222,.214,.229,.019,4,-.03)
    tube(rubber,.222,.35,.237,.062)
    tube(steel,.222,.383,.182,.015)
    tube(lens,.222,.392,.151,.009)
    tube(0x10354b,.222,.398,.122,.005)
    tube(dot,.255,.403,.019,.004,-.028)
    b(black,.334,-.113,.092,.082,.093)
    b(steel,.377,-.113,.097,.022,.101)
    b(iron,.225,-.113,.252,.086,.084)
    for(let j=0;j<5;j++)b(iron,-.039,-.41-j*.046,.168,.024,.019)
   }else{
    tube(color,.019,mp?-.357:-.439,mp?.164:.176,mp?.302:.465)
    bands(black,.019,-.268,.183,.018,mp?6:9,.041)
    b(black,.142,-.077,.105,.031,.523)
    for(let j=0;j<11;j++)b(steel,.163,.144-.045*j,.11,.022,.027)
    if(m4){
     for(const z of [-.173,.11])b(black,.211,z,.067,.097,.057)
     b(iron,.26,-.033,.083,.034,.35)
     b(black,.109,-.687,.034,.185,.042)
     b(black,.119,-.65,.037,.167,.034).rotation.x=-.4
    }else{
     tube(iron,.146,-.545,.097,.046)
     for(const side of [-1,1])b(black,.179,.097,.035,.043,.081,side*.052)
    }
    b(dot,mp?.191:.21,mp?-.545:-.687,.015,.035,.017)
   }
   if(fp){
    for(let j=0;j<4;j++)tube(edge,-.006,.161-j*.063,.022,.019,-.073).rotation.y=1.57
    b(0x111725,.037,-.036,.018,.014,.291,-.076)
    b(steel,.042,.028,.066,.046,.052,-.097)
    b(ak?copper:team,.058,.122,.158,.019,.111)
   }
  }
  // Support hand, joint, reinforced knuckles, and cuff share weapon motion.
  if(fp){
   const z=pistol?.085:mp?-.341:-.448
   const x=pistol?-.064:-.093,y=pistol?-.162:-.096
   const arm=group(g,x-.078,y-.135,z+.235)
   arm.rotation.set(.47,-.35,.08)
   box(arm,iron,0,0,.154,.184,.19,.594)
   box(arm,team,0,0,-.078,.192,.203,.068)
   box(arm,rubber,0,0,-.151,.193,.211,.079)
   box(arm,steel,-.077,.042,.113,.06,.143,.264)
   b(black,y,z,.175,.158,.219,x+.024)
   for(let j=0;j<4;j++){
    b(iron,y+.049,z-.076+j*.047,.063,.094,.042,x-.041).rotation.z=-.2
    b(steel,y+.081,z-.076+j*.047,.055,.031,.037,x-.039)
   }
   b(black,y+.071,z+.057,.068,.067,.132,x-.014).rotation.x=.22
   b(team,y-.029,z,.025,.026,.166,x-.064)
   b(black,-.195,.142,.183,.193,.165,.028)
   b(iron,-.242,.303,.19,.164,.263,.077).rotation.y=.29
  }
  return {g,tip}
 })
 const muzzle=group(root,0,.015,rows[0].tip)
 let last=-1
 return {muzzle,show(i){
  if(i===last)return
  rows.forEach(({g},n)=>g.visible=i===n)
  muzzle.position.z=rows[i].tip
  last=i
 }}
}
