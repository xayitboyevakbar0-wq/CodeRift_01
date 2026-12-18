import {inside,center,clip} from './field.js'

export const botStart=(n,t)=>n*4+t*11
export const defaultLane=i=>[0,0,1,1,2,2,0,1,2][i]??1
const round=x=>Math.round(x*10)/10
export function freePoint(map,x,z){
 x=round(clip(x,-45,45));z=round(clip(z,-45,45))
 const open=(x,z)=>Math.abs(x)<=45&&Math.abs(z)<=45&&!map.solids.some(b=>inside(x,z,b,.53))
 if(open(x,z))return [x,z]
 // Project drops on top of containers and base sections onto open ground.
 let best=Infinity,result
 for(const b of map.solids){
  for(const [a,c] of [[b.x-b.w-.65,z],[b.x+b.w+.65,z],[x,b.z-b.d-.65],[x,b.z+b.d+.65]]){
   const r=(a-x)**2+(c-z)**2
   if(r<best&&open(round(a),round(c))){best=r;result=[round(a),round(c)]}
  }
 }
 return result||[0,0]
}
export function axes(n,t,target){
 const home=center(n,t),away=center(n,target)
 const dx=away.x-home.x,dz=away.z-home.z,L=Math.hypot(dx,dz)||1
 return {x:(home.x+away.x)/2,z:(home.z+away.z)/2,fx:dx/L,fz:dz/L,rx:-dz/L,rz:dx/L}
}
export function lanePoint(map,t,target,lane,index){
 const a=axes(map.n,t,target)
 const side=(lane-1)*18+[-3.5,3.5,0,-4,4,-5,5,-5,5][index%9]
 const along=[-3,3,8,3,-3,11,-11,-11,11][index%9]
 return freePoint(map,a.x+a.rx*side+a.fx*along,a.z+a.rz*side+a.fz*along)
}
export function laneOf(a,x,z){
 const d=(x-a.x)*a.rx+(z-a.z)*a.rz
 return d< -9?0:d>9?2:1
}
export function spread(map,t,target,slots,counts){
 const used=[0,0,0]
 return slots.map((id,i)=>{
  const lane=i<counts[0]?0:i<counts[0]+counts[1]?1:2
  return [id,[...lanePoint(map,t,target,lane,used[lane]++),target]]
 })
}
