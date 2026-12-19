import {MAX_GUNS} from './economy.js'
import {runGear as arsenal} from './melee.js'

// Story progress belongs to the campaign. Arcade, Endless and PvP have their
// own inventories. The crew shares the host's locker and earns XP together.
const ranks=[0,30,80,150,240,360]
export const killXP=10
export const masteryKills=100
export const masteryXP=ranks.at(-1)+masteryKills*killXP
export const coatingChance=.5
// Old saves may remember a coating from before mastery was required. Keep
// the preference, but never grant it early, even on a co-op guest's HUD.
export const activeCoating=record=>record?.xp>=masteryXP?record.modifier:'none'
// Save IDs and unlock levels are stable across the original and physical kits.
const attachments=[
 {id:'relay',model:'speed',name:'Quick mag',level:2,description:'+15% reload speed'},
 {id:'echo',model:'sight',name:'Reflex sight',level:3,description:'20% tighter spread'},
 {id:'pulse',model:'trigger',name:'Match trigger',level:4,description:'+10% fire rate'},
 {id:'signal',model:'grip',name:'Foregrip',level:5,description:'20% less recovery time'},
 {id:'crown',model:'barrel',name:'Heavy barrel',level:6,description:'+10% damage'}
]
const kits=arsenal.map(w=>attachments.map(a=>{
 if(w.melee){
   const [name,description]={relay:['Wide arc','+0.25 radians of sweep'],echo:['Extension','+0.2 m reach'],
     pulse:['Tempo','+10% attack speed'],signal:['Quick draw','40% faster equip'],crown:['Impact','+10% damage']}[a.id]
   return {...a,name,description}
 }
 if(w.blast&&a.id==='echo')return {...a,description:'+10% blast radius'}
 if(a.id==='signal'&&w.family===0)return {...a,name:'Laser module'}
 if(a.id==='crown'&&w.family===2)return {...a,name:'Choke',model:'choke',description:'25% tighter spread'}
 return a
}))
export const attachmentsFor=id=>kits[id]
export function storyParts(id,parts){
 if(!parts?.length)return ''
 let result=''
 for(const a of kits[id])if(parts.includes(a.id))result+=(result?',':'')+a.model
 return result
}
export const modifiers=[
 {id:'fire',name:'Wildfire',color:'#ff7728',description:'+55% damage. Scorches nearby enemies.'},
 {id:'cold',name:'Whiteout',color:'#66edff',description:'+35% damage. Slows movement for 2s.'},
 {id:'electric',name:'Blackout',color:'#ae84ff',description:'+30% damage. Arcs to two more enemies.'},
 {id:'piercing',name:'Redline',color:'#ff3860',description:'+45% damage. Strikes a second enemy in line.'}
]
const levelOf=xp=>ranks.findLastIndex(min=>xp>=min)+1
export function mastery(s,id){
 const record=s.mastery?.[id],{xp=0,parts=[]}=record??{}
 const level=levelOf(xp)
 const progress=Math.min(masteryKills,Math.max(0,(xp-ranks.at(-1))/killXP))
 return {xp,level,kills:xp/killXP,floor:ranks[level-1],next:ranks[level]??null,parts,
   progress,mastered:xp>=masteryXP,modifier:activeCoating(record)}
}
function entry(s,id){
 s.mastery??={}
 return s.mastery[id]??={xp:0,parts:[],modifier:'none'}
}
const unlocked=(id,level)=>attachments.some(a=>a.id===id&&level>=a.level)
const coating=id=>id==='none'||modifiers.some(m=>m.id===id)
export function validLocker(s){
 const kit=s.kit
 if(kit!==undefined&&(!Array.isArray(kit)||!kit.length||kit.length>MAX_GUNS||
   new Set(kit).size!==kit.length||!kit.includes(s.gun)||!kit.every(id=>s.guns.includes(id))))return false
 if(s.mastery===undefined)return true
 if(!s.mastery||typeof s.mastery!=='object'||Array.isArray(s.mastery))return false
 return Object.entries(s.mastery).every(([key,w])=>{
   if(String(+key)!==key||!s.guns.includes(+key)||!w||!Number.isSafeInteger(w.xp)||w.xp<0||w.xp%killXP)return false
   const parts=w.parts
   return coating(w.modifier)&&Array.isArray(parts)&&parts.length<=2&&new Set(parts).size===parts.length&&
     parts.every(part=>unlocked(part,levelOf(w.xp)))
 })
}

// Saves predating slots keep their equipped gun, even when it was delivery 4+.
export function kitFor(s){
 const kit=(s.kit??s.guns).slice(0,MAX_GUNS)
 if(!kit.includes(s.gun))kit[Math.min(kit.length,MAX_GUNS-1)]=s.gun
 return kit
}
export function lockerAction(g,action,id,value){
 const s=g.story.save
 if(!s.guns.includes(id))return false
 if(action==='equip'){
   if(!g.guns.includes(id)){
     if(!g.story.hub)return false
     const slot=g.guns.length<MAX_GUNS?g.guns.length:g.guns.indexOf(g.hero.gun)
     g.guns[slot]=id
     s.kit=g.guns.slice()
     for(const ally of g.party??[])if(!g.guns.includes(ally.gun))g.equip(id,ally)
   }
   g.equip(id)
   s.gun=id
   return true
 }
 if(!g.story.hub)return false
 if(action==='modifier'&&coating(value)&&mastery(s,id).mastered){
   entry(s,id).modifier=value
   return true
 }
 if(action!=='part'||!unlocked(value,mastery(s,id).level))return false
 const parts=entry(s,id).parts,i=parts.indexOf(value)
 if(i>=0)parts.splice(i,1)
 else if(parts.length<2)parts.push(value)
 else return false
 return true
}

export function creditKill(g,actor){
 const q=g.story,id=actor.gun
 if(!q||q.hub||!q.save.guns.includes(id))return
 const w=entry(q.save,id),before=levelOf(w.xp)
 w.xp+=killXP
 q.banked=true
 const level=levelOf(w.xp)
 g.emit('mastery',actor,{gun:id,seat:actor.seat,level,amount:killXP,advanced:level!==before,mastered:w.xp===masteryXP})
}
