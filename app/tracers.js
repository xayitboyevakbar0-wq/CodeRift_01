import {gravity,point} from './flight.js'

// The server steps at 10 Hz. The same shot may appear in several snapshots
// before its impact, or start and finish between two snapshots.
export function tracers(initial){
 const active=new Map(),next=new Map(),predicted=new Map(),confirmed=[]
 function predict(p,clock){
  const key='self'+p.token
  const s={...p,start:clock,received:clock,age:0}
  active.set(key,s)
  predicted.set(p.token,clock)
 }
 let cursor=initial.events.at(-1)?.[0]||0
 function update(v,clock){
  for(const [token,at] of predicted)if(clock-at>7)predicted.delete(token)
  const packet=[]
  for(const p of v.flights||[])packet.push({...p,horizon:(1+v.tick-p.born)*.1})
  for(const e of v.events){
   const [id,tick,from,x,y,z,dealt,kind,victim=-1,material='base',uid,born=tick,X,Y,Z,ms,token,weapon]=e
   if(id<=cursor)continue
   cursor=id
   packet.push({id:uid??id,from,kind,born,token,weapon,x:X??x+3,y:Y??18,z:Z??z-6,
    end:{x,y,z,dealt,victim,material},duration:ms===undefined?.19:ms*.001})
  }
  packet.sort((a,b)=>a.born-b.born)
  for(const p of packet){
   if(p.from===initial.seat&&p.token&&predicted.has(p.token)){
    // Reconcile early replies in flight. A late reply triggers the real
    // hit marker but never repeats the muzzle, the tracer or contact audio.
    const live=active.get('self'+p.token)
    if(p.end){
     if(live)Object.assign(live,p)
     else if(p.end.dealt)confirmed.push({...p,confirmation:true})
    }
    continue
   }
   let s=active.get(p.id)
   if(!s){
    // Keep the cadence of a burst even when multiple shots arrive at once.
    const start=p.kind==='power'?clock:Math.max(clock,next.get(p.from)??0)
    if(p.kind!=='power')next.set(p.from,Math.min(clock+.45,start+.092))
    s={start,age:0}
    active.set(p.id,s)
   }
   if(!s.end)Object.assign(s,p,{received:clock})
  }
 }
 function step(clock,dt,begin,draw,finish){
  while(confirmed.length)finish(confirmed.shift())
  for(const [id,s] of active){
   if(clock<s.start)continue
   if(!s.end&&clock-s.received>1.8){active.delete(id);continue}
   if(!s.origin)s.origin=begin(s)
   const duration=Math.max(.075,s.duration||0)
   // Ease into the most recent confirmed segment on slow connections.
   const advance=s.end?dt:Math.min(dt,(s.horizon-s.age)*(1-Math.exp(-dt*12)))
   const t=s.age=s.end?Math.min(duration,s.age+advance):s.age+advance
   const pos=time=>{
    const a=s.origin
    if(s.kind==='power'){
     const f=time/duration
     return {x:a.x+(s.end.x-a.x)*f,y:a.y+(s.end.y-a.y)*f,z:a.z+(s.end.z-a.z)*f}
    }
    // Blend the barrel offset out on the same schedule before and after
    // confirmation. Avoid a sideways jump when the final packet arrives.
    const k=Math.max(0,1-time/Math.min(.135,s.end?duration:.135))
    let q
    if(s.end){
     const f=time/duration,r=1-f,h=.5*gravity*s.duration**2*f*r
     q={x:s.x*r+s.end.x*f,y:s.y*r+s.end.y*f+h,z:s.z*r+s.end.z*f}
    }else q=point(s,time)
    return {x:q.x+(a.x-s.x)*k,y:q.y+(a.y-s.y)*k,z:q.z+(a.z-s.z)*k}
   }
   const trail=s.kind==='power'?.108:s.kind==='tank'?.072:.041
   draw(s,pos(Math.max(0,t-trail)),pos(t))
   if(s.end&&t>=duration){
    active.delete(id)
    if(s.end.material!=='air')finish(s)
   }
  }
 }
 update(initial,0)
 return {update,predict,step,cursor:()=>cursor}
}
