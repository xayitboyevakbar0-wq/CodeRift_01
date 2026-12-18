import {inside,block,center,active} from './field.js'
import {botStart,freePoint,defaultLane,lanePoint} from './tactics.js'

// Construct a visibility graph of container corners once per map.
// Store only the remaining turns in a match, never a full grid per soldier.
const graphs=new WeakMap()
function network(map){
 if(graphs.has(map))return graphs.get(map)
 const bounds={solids:map.solids.map(b=>({...b,w:b.w+.43,d:b.d+.43,h:10}))}
 const points=[],edges=[]
 const clear=(a,b)=>block(bounds,a[0],1,a[1],b[0],1,b[1])>=1
 for(const b of map.solids)for(const i of [-1,1])for(const j of [-1,1]){
  const x=b.x+i*(b.w+.6),z=b.z+j*(b.d+.6)
  if(Math.max(Math.abs(x),Math.abs(z))>45||map.solids.some(q=>inside(x,z,q,.49)))continue
  points.push([x,z])
 }
 function links(i){
  if(edges[i])return edges[i]
  const list=edges[i]=[]
  for(let j=0;j<points.length;j++)if(j!==i&&clear(points[i],points[j]))list.push([j,distance(points[i],points[j])])
  return list
 }
 const nav={points,links,clear}
 graphs.set(map,nav)
 return nav
}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function route(map,from,to){
 const {points,links,clear}=network(map)
 if(clear(from,to))return [to]
 const n=points.length,prev=new Int16Array(n).fill(-1),cost=new Float64Array(n).fill(Infinity)
 const open=new Set(),total=new Float64Array(n)
 for(let i=0;i<n;i++)if(clear(from,points[i])){
  open.add(i);cost[i]=distance(from,points[i]);total[i]=cost[i]+distance(points[i],to)
 }
 while(open.size){
  let best=-1
  for(const i of open)if(best<0||total[i]<total[best])best=i
  open.delete(best)
  if(clear(points[best],to)){
   const out=[to]
   for(let i=best;i!==-1;i=prev[i])out.unshift(points[i])
   return out
  }
  for(const [i,len] of links(best)){
   const score=cost[best]+len
   if(score+.0001>=cost[i])continue
   cost[i]=score;prev[i]=best;total[i]=score+distance(points[i],to);open.add(i)
  }
 }
 return []
}
export function resetPatrol(u,tick,delay=true){
 delete u.path;delete u.destination;delete u.reached
 u.leaveAt=tick+(delay?(u.id*7+u.downs*11)%13:0)
}
export function acceptPlan(g,u,m,o,map){
 const data=o.plan
 if(!data||u.role!==0||u.kind!=='player'||u.id!==4*u.t||m.planAck===data.id)return
 const start=botStart(g.n,u.t)
 const orders=g.plans??={}
 const old=orders[u.t]||[]
 const next=data.items.map((item,i)=>{
  if(!item)return null
  const [x,z,target]=item
  return [...freePoint(map,x,z),target!==u.t&&target>=0&&target<g.n&&active(g.bases[target])?target:-1]
 })
 for(let i=0;i<9;i++){
  if(String(next[i]??'')!==String(old[i]??''))resetPatrol(g.units[start+i],g.tick,false)
 }
 orders[u.t]=next
 m.planAck=data.id
}
export function botOrder(g,u){
 if(u.kind!=='bot')return null
 return g.plans?.[u.t]?.[u.id-botStart(g.n,u.t)]||null
}
function setPath(u,map,to){
 const from=[u.x,u.z]
 const start=map.solids.some(b=>inside(u.x,u.z,b,.45))?freePoint(map,u.x,u.z):from
 u.path=route(map,start,to)
 if(start!==from)u.path.unshift(start)
}
// A chosen point has priority over nearby distractions. Shooting and travel
// are independent. Negative targets guard the point indefinitely.
export function patrol(g,u,map,order,focus,goal,f){
 const slot=u.id-botStart(g.n,u.t)
 const num=slot>=0?slot:(u.role*2+u.t)%6
 const guard=order&&order[2]===-1
 const march=!u.reached||guard
 const key=march?'via'+(order?'set':focus):'end'+focus+':'+goal.i
 if(u.destination!==key){
  u.destination=key
  let to
  if(march){
   to=order?order.slice(0,2):lanePoint(map,u.t,focus,defaultLane(num),num<6?num%2:2)
   if(!order&&slot<0)to=freePoint(map,to[0]+(u.role-1.5)*2.3,to[1]+(u.role%2?5:-5))
  }else{
   const b=center(g.n,focus,(goal.i===4?0:(goal.i-1.5)*5.9)+(num%3-1)*1.9,8.5+num%4)
   to=freePoint(map,b.x,b.z)
  }
  setPath(u,map,to)
 }
 if(u.path?.length&&g.tick>=(u.leaveAt||0)){
  const [x,z]=u.path[0],dx=x-u.x,dz=z-u.z,d=Math.hypot(dx,dz)
  const pace=.336+((u.id*13+u.downs*7)%15)*.009+.021*Math.sin(.073*g.tick+u.id)
  const k=Math.min(1,pace/Math.max(.0001,d))
  u.x+=dx*k;u.z+=dz*k;u.speed=d*k*10
  u.yaw=Math.atan2(dx,-dz)
  if(k===1)u.path.shift()
 }else u.speed=0
 if(!u.path?.length)u.reached=true
 if(f)u.yaw=Math.atan2(f.x-u.x,u.z-f.z)
 u.pose=u.speed<.1&&f&&(u.id%3===1)?1:0
 u.y=Math.max(0,u.y-.65);u.fly=0;u.vy=0
}
