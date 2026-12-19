import {arsenal,gunPath} from './arsenal.js'
import {eliminationXP} from '../multiplayer/rules.mjs'
import './elimination.css'

// One lower-third per local player. A follow-up restarts its animation
// without stacking plates over the encounter.
export function elimination(s,name,gun,now,sound){
 const board=document.getElementById('nd-sheet')
 if(!board)return
 const chain=now-s.lastElim<=3200?s.rapid+1:1
 s.rapid=chain;s.lastElim=now
 const plate=document.createElement('div')
 plate.className='ndElimination'+(chain>1?' multi':'')
 plate.setAttribute('role','status')
 const label=chain===1?'Eliminated':chain===2?'Double elimination':chain===3?'Triple elimination':chain+'× elimination'
 const w=arsenal[gun]
 const emblem=w?gunPath(gun):'M5 39 25 29 21 22 25 20 29 25 95 2Q80 18 33 30L36 38 32 39 28 33 8 44Z'
 plate.innerHTML=`<div class="ndPlate">
   <svg class="ndSeal" viewBox="0 0 64 64" aria-hidden="true">
    <path stroke="currentColor" stroke-width="1.2" fill="none" d="M32 2 62 32 32 62 2 32Z"/>
    <path fill="currentColor" fill-rule="evenodd" d="M32 11 47 18 50 33 43 39 41 46 35 50 34 43H31L30 50 23 46 21 39 14 33 17 18Z M19 25 29 28 28 33 24 34 20 31Z M45 25 35 28 36 33 40 34 44 31Z M32 33 29 39 35 39Z"/>
    <path stroke="#fff" stroke-width="2" d="M3 46 12 37M52 27 61 18"/>
   </svg>
   <div class="ndTaken"><span>${label}</span><b></b></div>
   <div class="ndAward"><strong>+${eliminationXP} <i>XP</i></strong><svg viewBox="0 0 100 48" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${emblem}"/></svg></div>
   <div class="ndSheen"></div>
 </div>`
 plate.querySelector('b').textContent=name
 plate.onanimationend=e=>{if(e.target===plate)plate.remove()}
 board.parentNode.querySelector('.ndElimination')?.remove()
 board.before(plate)
 sound.elimination(chain)
}
