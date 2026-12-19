import {restoreCampaign} from './campaign.js'
import {missions,favors} from './frequency.js'
import {storyLevels} from './story-difficulty.js'

export const slots=[0,1,2]
export const slotName=i=>'Slot 0'+(i+1)
export const campaignAt=(save,i)=>i===save.activeSlot?save.campaign:save.otherStories[i]

// Keep the active checkpoint at its original key for upgrades, solo and
// host play. Never serialize a second copy of it alongside the idle slots.
export function restoreSlots(save,settings){
 if(save.campaign&&!save.campaign.book){
   save.previousCampaign=save.campaign
   save.campaign=null
 }
 const restore=s=>{
   try{return s?.book===1?restoreCampaign(s,settings):null}
   catch{return null}
 }
 const active=slots.includes(save.activeSlot)?save.activeSlot:0
 const all=slots.map(i=>restore(i===active?save.campaign:save.otherStories?.[i]))
 installSlots(save,all,active)
}

function installSlots(save,all,active){
 save.activeSlot=all[active]?active:Math.max(0,all.findIndex(Boolean))
 save.campaign=all[save.activeSlot]
 save.otherStories=all
 all[save.activeSlot]=null
}

// A slot operation is one write including the active slot and difficulty.
// A failed write must leave the previous checkpoint playable.
export function changeSlot(save,settings,store,i,campaign){
 if(!slots.includes(i))return false
 const {activeSlot,otherStories}=save,previous=save.campaign,difficulty=settings.storyDifficulty
 const all=slots.map(n=>campaignAt(save,n))
 all[i]=campaign
 installSlots(save,all,campaign?i:activeSlot)
 settings.storyDifficulty=save.campaign?.difficulty??difficulty
 if(store())return true
 Object.assign(save,{activeSlot,otherStories,campaign:previous})
 settings.storyDifficulty=difficulty
 return false
}

export function checkpoint(s){
 if(!s)return 'Empty slot'
 if(s.scene==='intro'||s.scene==='prologue')return 'Prologue'
 if(s.scene==='credits')return 'Epilogue'
 if(s.scene==='finale')return 'The final decision'
 return (s.side>=0?favors[s.side]:missions[s.next]).name
}

function row(save,i){
 const s=campaignAt(save,i),active=s&&i===save.activeSlot
 const stage=s&&({private:'Private meeting',report:'Debrief',base:'The Perch',
   credits:'Complete',job:s.side>=0?'Crew job':s.leg<2?'Setup '+(s.leg+1):'Heist'})[s.scene]
 return `<article class="saveRow ${active?'selected':''} ${s?'':'vacant'}">
   <div class="saveNo">${slotName(i)}${active?'<b>Active</b>':''}</div>
   <div class="saveInfo"><h3>${checkpoint(s)}</h3>
   ${s?`<small>${storyLevels[s.difficulty].label}${stage?' · '+stage:''} · $${s.cash.toLocaleString('en-US')}</small>
     <div class="saveTrack" aria-label="${s.next} of ${missions.length} heists complete">${missions.map((_,n)=>'<i class="'+(n<s.next?'done':'')+'"></i>').join('')}<small>${s.next} / ${missions.length} heists</small></div>`:'<small>Available for a new story</small>'}</div>
   <div class="saveButtons">
     <button class="savePlay" data-act="fm-open-${i}">${s?s.scene==='credits'?'View ending':'Resume':'New story'} <span>↗</span></button>
     ${s?`<button data-act="fm-restart-${i}">Start over</button><button class="erase" data-act="fm-delete-${i}">Delete</button>`:''}
   </div>
 </article>`
}
export function saveMenu(save,confirm){
 const header=`<header><div class="frequencyTag"><i></i>Black Tie &nbsp; / &nbsp; Story mode</div>
 <button class="back" data-act="fm-saves-back"><kbd>Esc</kbd> ${confirm?'Cancel':'Back'}</button></header>`
 if(confirm){
   const {i,erase}=confirm,s=campaignAt(save,i)
   return `<section class="casepage saveConfirm">${header}
     <h2>${erase?'Delete':'Restart'} ${slotName(i)}?</h2>
     <div class="saveSubject">${checkpoint(s)} &nbsp; · &nbsp; ${storyLevels[s.difficulty].label} &nbsp; · &nbsp; ${s.next} / ${missions.length} heists</div>
     <p>${erase?'This permanently deletes':'Choosing a difficulty will replace'} this story, including your decisions, cash, locker and weapon progress. Your other saves and game modes stay intact.</p>
     <div><button class="frequencyBtn" data-act="fm-saves-back">Keep save</button>
       <button class="frequencyBtn primary" data-act="fm-saves-confirm">${erase?'Delete save':'Choose difficulty'} <span>↗</span></button></div></section>`
 }
 return `<section class="casepage saveMenu">${header}<h2>Story saves</h2>
   ${slots.map(i=>row(save,i)).join('')}
   <p>Each story saves automatically in this browser. Resume story opens the active slot.</p></section>`
}
