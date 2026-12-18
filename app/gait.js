import {WALK,RUN} from './field.js'
// Phase follows distance travelled. The planted foot moves backwards
// relative to the pelvis, the other foot swings and clears the ground.
const {min,max,hypot,cos,sin,PI,acos,atan2,exp}=Math
const clamp=(v,a,b)=>max(a,min(v,b))
export function gait(seed=0){
 let cycle=seed%1,amount=0,forward=1,side=0,sprint=0
 const legs=[{},{}]
 const state={legs}
 return (dt,speed,f,s,duck=0,crawl=0)=>{
  const ease=1-exp(-dt*15),dist=hypot(f,s)
  const moving=speed>.15&&dist>.01
  const mix=1-exp(-dt*19)
  amount+=((moving?1:0)-amount)*ease
  sprint+=(clamp((speed-WALK)/(RUN-WALK),0,1)-sprint)*ease
  if(moving){
   forward+=(f/dist-forward)*mix;side+=(s/dist-side)*mix
  }
  const span=2.78+.96*sprint-.86*duck-1.53*crawl
  const prev=cycle
  cycle+=(moving?min(2.62,speed/span):0)*dt
  state.contact=(prev<.5&&cycle>=.5)||cycle>=1
  cycle%=1
  const theta=cycle*PI*2
  state.amount=amount;state.sprint=sprint;state.side=side*amount
  state.front=forward*amount
  state.twist=cos(theta)*amount
  state.sway=sin(theta)*amount
  state.bob=-cos(theta*2-.48)*amount
  for(let j=0;j<2;j++){
   const p=(cycle+j*.5)%1,leg=legs[j]
   const plant=.34-.07*sprint+.10*duck+.08*crawl
   const u=clamp((p-plant)/(1-plant),0,1)
   const passage=p<plant?1-2*p/plant:-cos(PI*u)
   const lift=sin(PI*u)**2
   const travel=amount*passage*(.415+.045*sprint-.115*duck-.175*crawl)
   leg.z=travel*forward
   leg.x=travel*side*.81
   leg.lift=lift*amount*(.16+.16*sprint-.034*duck)
   leg.toe=amount*(.18*passage-.39*lift)*forward
  }
  return state
 }
}
// Two-link leg IK. Return a level sole to the floor on contact.
export function plantFoot(limb,path,height,shift,tilt,weight,upper=.464,lower=.436,footHeight=.109){
 const {hip,knee,foot,s}=limb
 const dy=max(.11,height-footHeight-path.lift)
 const dx=path.x-shift+.023*s
 const length=hypot(dy,dx)
 const reach=clamp(hypot(length,path.z),Math.abs(upper-lower)+.002,upper+lower-.002)
 const bend=acos(clamp((reach*reach-upper*upper-lower*lower)/(2*upper*lower),-1,1))
 const thigh=atan2(path.z,length)+atan2(lower*sin(bend),upper+lower*cos(bend))
 const roll=atan2(dx,dy)
 hip.rotation.order='ZXY'
 hip.rotation.x+=(thigh-tilt-hip.rotation.x)*weight
 hip.rotation.z+=(roll-hip.rotation.z)*weight
 knee.rotation.x+=(-bend-knee.rotation.x)*weight
 if(foot){
  foot.rotation.x+=(bend-thigh+path.toe-foot.rotation.x)*weight
  foot.rotation.z=-roll*weight
 }
}
