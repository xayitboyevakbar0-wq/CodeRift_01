import {block,eye} from './field.js'

// World units and seconds. Simulation and renderer share the same arc.
export const gravity=7.6
export const speeds={rifle:94,bot:81,tank:64,jet:98}
export function point(p,t){
 return {x:p.x+p.vx*t,y:p.y+p.vy*t-gravity*t*t*.5,z:p.z+p.vz*t}
}
const mm=n=>Math.round(n*1000)/1000
export function launch(g,u,kind,vx,vy,vz){
 const p={id:++g.id,born:g.tick,from:u.id,kind,x:u.x,y:mm(u.y+eye(u)),z:u.z,vx:mm(vx),vy:mm(vy),vz:mm(vz)}
 g.flights.push(p)
 return p
}
export function botShot(g,u,f,building,kind,miss){
 const x=f.x-u.x,z=f.z-u.z,flat=Math.max(.01,Math.hypot(x,z))
 const y=(building?2.35:f.y+eye(f)*.68)-u.y-eye(u)
 const sideways=miss?((u.id+u.shots)%2?1:-1)*(f.kind==='tank'||f.kind==='jet'?2.65:1.32):0
 const t=Math.max(.02,Math.hypot(flat,y,sideways)/speeds[kind])
 launch(g,u,kind,(x-sideways*z/flat)/t,y/t+gravity*t*.5,(z+sideways*x/flat)/t)
}

// Relative segment against an oriented ellipsoid. A moving unit can cross
// the shot's path during a tick, even if neither endpoint touches the unit.
function contact(a,b,v,prev){
 const tank=v.kind==='tank',jet=v.kind==='jet',low=v.pose===2
 const h=jet?.78:tank?1.1:eye(v)*.52+.19
 const w=jet?1.99:tank?1.47:low?.49:.56
 const length=jet?2.18:tank?1.95:low?1.11:.53
 const y=jet?.23:tank?1:eye(v)*.54+.06
 const c=Math.cos(v.yaw),s=Math.sin(v.yaw)
 const ax=a.x-prev.x,az=a.z-prev.z,bx=b.x-v.x,bz=b.z-v.z
 const x=(ax*c+az*s)/w,z=(az*c-ax*s)/length,dy0=(a.y-prev.y-y)/h
 const dx=(bx*c+bz*s)/w-x,dz=(bz*c-bx*s)/length-z,dy=(b.y-v.y-y)/h-dy0
 const r=x*x+dy0*dy0+z*z-1
 if(r<=0)return 0
 const dot=x*dx+dy0*dy+z*dz
 if(dot>=0)return Infinity
 const len=dx*dx+dy*dy+dz*dz,disc=dot*dot-len*r
 return disc<0?Infinity:(-dot-Math.sqrt(disc))/len
}
export function trace(g,map,p,previous){
 const t=(g.tick-p.born)*.1,a=point(p,t),b=point(p,t+.1)
 const obj={}
 let f=block(map,a.x,a.y,a.z,b.x,b.y,b.z,null,obj)
 let solid=obj.solid,material=solid?(solid.t>=0?'base':'wall'):null,victim=null
 if(b.y<=0){
  const floor=a.y/(a.y-b.y)
  if(floor<=f){f=floor;solid=null;material='floor'}
 }
 for(const axis of ['x','z']){
  if(Math.abs(b[axis])<46.5||Math.abs(a[axis])>46.5)continue
  const wall=(Math.sign(b[axis])*46.5-a[axis])/(b[axis]-a[axis])
  if(wall<=f&&a.y+wall*(b.y-a.y)<=1.66){f=wall;solid=null;material='wall'}
 }
 const owner=g.units[p.from]
 for(const v of g.units){
  if(v.hp<=0||v.t===owner.t)continue
  const prev=t===0?v:previous[v.id]||v
  if(Math.abs(a.x-v.x)>Math.abs(p.vx)*.1+5||Math.abs(a.z-v.z)>Math.abs(p.vz)*.1+5)continue
  const hit=contact(a,b,v,prev)
  if(hit<f){f=hit;victim=v;solid=null;material=v.inv>g.tick?'shield':'armor'}
 }
 if(!material){
  if(Math.max(Math.abs(b.x),Math.abs(b.z))<47&&t<1.4&&b.y<40)return null
  material='air'
 }
 return {victim,solid,material,time:t+.1*f,x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f}
}
