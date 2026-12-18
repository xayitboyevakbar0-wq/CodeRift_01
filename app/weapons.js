// Game balance only. Server ticks are 100 ms. One shared table for both ends.
export const arsenal=[
 {name:'AK-47',clip:30,gap:1,damage:16,base:5,zoom:.73,kick:.016,reload:17,speed:94},
 {name:'M4A1',clip:30,gap:1,damage:14,base:5,zoom:.68,kick:.009,reload:15,speed:109},
 {name:'AWP',clip:10,gap:10,damage:106,base:34,zoom:.33,kick:.036,reload:23,speed:160},
 {name:'Desert Eagle',clip:7,gap:3,damage:47,base:13,zoom:.8,kick:.026,reload:12,speed:85},
 {name:'MP5',clip:30,gap:1,damage:13,base:4,zoom:.8,kick:.007,reload:11,speed:81}
]
export const validWeapon=i=>Number.isInteger(i)&&i>=0&&i<arsenal.length?i:0
export function trajectory(u,o){
 const speed=arsenal[validWeapon(o.weapon)].speed
 const flat=Math.cos(o.pitch)*speed
 return [Math.sin(o.yaw)*flat,Math.sin(o.pitch)*speed,-Math.cos(o.yaw)*flat]
}
