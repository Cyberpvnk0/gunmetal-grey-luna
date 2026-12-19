import './stamina.css'

export function staminaMeter(id){
 return `<div id="${id}" class="staminaMeter" role="meter" aria-label="Sprint stamina" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100">
   <svg viewBox="0 0 12 16" fill="currentColor" aria-hidden="true"><path d="M7 0H12L7 6H11L1 16L4.5 9H.5Z"/></svg>
   Shift <div><i></i></div>
 </div>`
}
export function guardMeter(){
 return `<div class="staminaMeter guardMeter" id="guard" hidden role="meter" aria-label="Melee block" aria-valuemin="0" aria-valuemax="100">
  <svg viewBox="0 0 12 16" fill="currentColor" aria-hidden="true"><path d="M6 0 12 3V8Q12 12 6 16Q0 12 0 8V3Z"/></svg>
  <span>V · Block</span><div><i></i></div>
 </div>`
}
export function showGuard(el,h){
 if(!el)return
 el.hidden=!h.bladeKind||!!h.civil
 if(el.hidden)return
 const state=h.guardBroken?'empty':h.guarding?'active':'rest'
 if(el.dataset.state!==state){
   el.dataset.state=state
   el.querySelector('span').textContent=h.guardBroken?'Recover':h.guarding?'Blocking':'V · Block'
 }
 const percent=Math.round(100*(h.guardCharge??1))
 if(el.getAttribute('aria-valuenow')!==String(percent)){
   el.setAttribute('aria-valuenow',percent)
   el.style.setProperty('--charge',percent/100)
 }
}
export function showStamina(el,actor){
 const charge=Math.round((actor.stamina??1)*100)
 const state=actor.sprintLocked?'empty':actor.sprinting?'active':charge===100?'full':'rest'
 if(el.dataset.state!==state)el.dataset.state=state
 if(el.getAttribute('aria-valuenow')!==String(charge)){
   el.setAttribute('aria-valuenow',charge)
   el.style.setProperty('--charge',charge/100)
 }
}
