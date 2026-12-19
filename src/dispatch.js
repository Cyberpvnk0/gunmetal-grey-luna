import {privateRooms} from './private.js'
import {targets} from './campaign.js'
import {acts,actFor,crew,missions,favors} from './frequency.js'
import {routeFor,stageName} from './routes.js'
import {gunPath,arsenal} from './arsenal.js'
import {storyVenues as venues} from './venues.js'
import {payout} from './story-cash.js'
import './dispatch.css'
const two=n=>String(n).padStart(2,'0')
const dollars=n=>'$'+n.toLocaleString('en-US')
const gifts=['Faster focus recovery','20 extra health','Faster reloads']
export function dispatch(s){
 const step=s.prep||0,i=s.next,lead=missions[i],v=venues[lead.venue],route=routeFor(s,-1)
 const jobs=favors.map((f,n)=>{
   const done=s.favors.includes(n),locked=i<f.at,person=crew[f.giver]
   return `<button class="dispatchFavor" data-act="fm-side${n}" style="--contact:${person[2]}" ${locked||done?'disabled':''}>
     <span><i></i>${person[0]}<em>${done?'✓ Done':locked?'After '+two(f.at):'Ready ↗'}</em></span>
     <b>${f.name}</b>
     <p>${f.brief.split('Reward')[0]}</p>
     <small>${done?'✓':'+'} ${gifts[n]}${done?'':'<span class="jobPay">+'+dollars(payout(i,n))+'</span>'}</small>
   </button>`
 }).join('')
 return `<section class="dispatch">
   <header><div class="frequencyTag"><i></i> BLACK TIE &nbsp; / &nbsp; Dispatch</div>
     <span class="dispatchScale">${missions.map((m,n)=>'<i class="'+(i===n?'on':i>n?'played':'')+'"></i>').join('')} ${two(i+1)} / 12</span>
     <button class="back" data-act="fm-return"><kbd>Esc</kbd> Back</button>
   </header>
   <div class="caseLead dispatchLead">
     <div class="dispatchArt" style="background-image:url('./dispatch/${i}.jpg')">
       <div class="dispatchLocation"><i></i>${v.area} &nbsp; / &nbsp; ${lead.time}</div>
       <div class="dispatchIntro">
         <small>Act ${actFor(i)+1} &nbsp; / &nbsp; ${acts[actFor(i)]}</small>
         <h3>${lead.name}</h3><p>${lead.brief}</p>
       </div>
     </div>
     <div class="dispatchTrip">
       <span class="dispatchHeading">Operation <em>${route.length} checkpoints</em></span>
       <ol>${route.map((leg,n)=>`<li class="${n===step?'current':n<step?'secured':''}"><i>${two(n+1)}</i><span><b>${stageName(leg)}</b>${leg.ride?'Ride with Tower':leg.approach?(n<step?'✓ '+leg.asset:'Setup '+(n+1)+' · '+leg.name):'Heist · '+(lead.boss===7?'Parallax board':targets[lead.boss])+' / Guard · '+privateRooms[lead.boss].guard}</span></li>`).join('')}</ol>
       ${route[0].consequence?'<p class="dispatchChoice">'+route[0].consequence+'</p>':''}
     </div>
     <footer>
       <div class="dispatchReward"><svg viewBox="0 0 100 48" aria-hidden="true"><path d="${gunPath(lead.gun)}" fill-rule="evenodd"/></svg><span>Locker reward<b>${arsenal[lead.gun].name}</b></span><span>Payout<b>${dollars(payout(i))}</b></span></div>
       <button class="primary" data-act="fm-main">${step===2?'Launch heist':'Begin setup '+(step+1)}<span>↗</span></button>
     </footer>
   </div>
   <aside><div class="dispatchHeading">Crew jobs <em>${s.favors.length} / 3</em></div>${jobs}</aside>
   <div class="dispatchFoot"><span>${two(i)} heists complete</span><span>${two(s.tapes.length)} / 12 case files</span><span>Cash &nbsp; ${dollars(s.cash??0)}</span><span>Progress saves at each stop</span></div>
 </section>`
}
