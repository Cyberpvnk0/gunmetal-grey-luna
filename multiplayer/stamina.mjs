// Shared by the campaign, Arcade, Endless, arena host and client prediction.
// Call once per movement step, including while stationary or sliding.
export const rechargeDelay=.55
export const recharge=(value,dt,delay)=>Math.min(1,value+Math.max(0,dt-delay)/3)
export function sprintStep(h,u,dt,moving,sliding){
  const stamina=h.stamina??1
  if(stamina<=0)h.sprintLocked=true
  if(u.sprint&&moving&&!sliding&&!h.sprintLocked&&dt>0){
    const used=Math.min(dt,stamina*4)
    const left=stamina-used/4
    h.stamina=left>1e-8?left:0
    h.sprinting=h.stamina>0
    h.sprintLocked=!h.sprinting
    h.sprintDelay=rechargeDelay
    return 1+.35*used/dt
  }
  h.sprinting=false
  const delay=h.sprintDelay??0
  h.sprintDelay=Math.max(0,delay-dt)
  h.stamina=recharge(stamina,dt,delay)
  // Require a usable reserve before restarting to prevent a one-tick sprint
  // every time the bar gains a fraction while the player keeps Shift held.
  if(h.stamina>=.25-1e-8)h.sprintLocked=false
  return 1
}
