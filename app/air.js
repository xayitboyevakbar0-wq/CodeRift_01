// Both sides use the same parametric orbit. The renderer samples fractional
// ticks, independent of room polling frequency.
export function airPose(index,tick){
 const a=tick*.049+index,c=Math.cos(a),s=Math.sin(a)
 const dx=-31*s,dz=34*c,dy=4*Math.cos(a*2)
 const flat=Math.hypot(dx,dz)
 return {x:31*c,z:34*s,y:10.5+2*Math.sin(a*2),yaw:Math.atan2(dx,-dz),
  pitch:Math.atan2(dy,flat),roll:-.32-.09*Math.cos(a*2),speed:.49*Math.hypot(flat,dy)}
}
export function airClock(initial){
 let phase=initial,offset=0
 return {
  sync(tick,ageMs=0){
   const target=tick+Math.max(0,Math.min(100,ageMs))*.01
   offset=target-phase
   if(Math.abs(offset)>22){phase=target;offset=0}
  },
  step(dt){
   const delta=Math.max(-dt*2,Math.min(dt*2,offset*(1-Math.exp(-dt*4))))
   phase+=dt*10+delta;offset-=delta
   return phase
  }
 }
}
