import {floorMap} from './floors.js'
import {validRun,playerStats} from './run.js'
import {Game,clamp,distance,sees} from './game.js'
import {validStory,campaignGame,pulseValue} from './campaign.js'
import {prologuePrompt} from './prologue.js'
import {setParty} from './party.js'
import {setStoryLevel} from './story-difficulty.js'
import {runGear as arsenal} from './melee.js'
import {kitFor} from './mastery.js'

// Keep prior checkpoint fixtures testable without bundling the campaign in the game.
const legacy=!import.meta.env?.PROD
// Only the host runs the simulation. Actors share deterministic IDs and the
// scene geometry is constructed locally from the host's mission checkpoint.
const fields=['x','z','yaw','vx','vz','hp','maxHp','gun','dead','age','hurt','recoil','dash','slide','reload','alert','tell','fall','style','speed','knockback','plating','downed','revive','dashCd','speaking','stamina','sprinting','sprintLocked','chilledUntil','rideActive','impactScale','bleedTime','exitBias','bladeKind','swingIndex','counterMove','linkMove','brawl','brawlTarget','brawlFollow','flinch','flinchTime','flinchSide','flinchYaw','reaction','slashSide','slashHit','finisher','swing','swingDuration','guardBlend','combo','comboUntil','guarding','guardCharge','guardBroken','deflect','deflectSide','riposteUntil','offstage','civil','posted','shield','maxShield','charges','maxCharges','energy','maxEnergy','castBeat','castSide','castShape','cycloneSpins','boost','focus','deployUntil','launch','shoveYaw']
const totals=['real','time','score','kills','chain','longest','focus','slow','flourish','danger','easy']
const task=['index','elapsed','helping','link','radio','messageTime','miss','pulses','limit','tune','support','supportUntil','coverUntil','reception']
const round=x=>typeof x==='number'?Math.round(x*1000)/1000:x
const pack=(obj,keys)=>keys.map(k=>round(obj[k]))
const unpack=(obj,keys,row)=>{for(let i=0;i<keys.length;i++)obj[keys[i]]=row[i]??undefined}
// Three bit masks avoid dozens of null fields per NPC on horde floors.
function packActor(p){
 const row=[0,0,0]
 for(let i=0;i<fields.length;i++){
   const v=p[fields[i]]
   if(v==null)continue
   row[i>>5]|=1<<(i&31)
   row.push(round(v))
 }
 return row
}
function readActor(p,row){
 let cursor=3
 for(let i=0;i<fields.length;i++)p[fields[i]]=row[i>>5]&(1<<(i&31))?row[cursor++]:undefined
}
// Never send the renderer's transient joint vectors and quaternions as plain JSON.
const stamp=(k,v)=>(k==='socket'||k==='end'||k==='upperQ'||k==='lowerQ')&&typeof v==='object'?undefined:round(v)
const axis=n=>Number.isFinite(n)?clamp(n,-1,1):0
const aim=n=>Number.isFinite(n)?clamp(n,-160,160):0
export function readPad(m,p){
 const old=p.input||{}
 p.input={x:axis(m.x),z:axis(m.z),ax:aim(m.ax),az:aim(m.az),fire:m.fire===true,focus:m.focus===true,abilityTap:!!(old.abilityTap||m.abilityTap===true),
  stim:!!(old.stim||m.stim===true),guard:m.guard===true,sprint:m.sprint===true,dash:!!(old.dash||m.dash===true),take:!!(old.take||m.take===true),reload:!!(old.reload||m.reload===true),
  slot:Number.isInteger(m.slot)&&m.slot>=0&&m.slot<arsenal.length?m.slot:old.slot,
  cycle:Math.sign(axis(m.cycle))||old.cycle||0}
 p.lastPad=performance.now()
}
export function packRoom(g,epoch,view,events){
 const q=g.story||{}
 const actors=g.actors.map(p=>[p.id,packActor(p),p.duel&&[p.duel.phase,p.duel.active,p.duel.cycle,p.duel.marks],
   p.age<=3?p.cuts:null,p.seat>0?Object.fromEntries(g.guns.map(id=>[id,p.ammo[id]])):null])
 const msg={t:'state',compact:true,epoch,view,save:q.save,actors,stats:pack(g,totals),task:pack(q,task),tape:!!q.tape,
   invaded:g.invaded,hazards:g.hazards,shots:g.shots.map(s=>[s.x,s.z,s.yaw,s.ion]),items:g.items.map(i=>!!i.taken),
   damage:g.props.filter(p=>p.stage).map(p=>[p.id,p.stage,p.life]),events}
 if(g.run){
   const {level,seed,floor,visited,operator,skin,buffs,route,grades,fittings,bonusHP}=g.run
   msg.run={level,seed,floor,visited,operator,skin,buffs,route,grades,fittings,paid:g.run.paid,bonusHP,mode:'crew',
     guns:g.guns,owned:g.owned,equipped:g.hero.gun,cash:g.cash,xp:g.xp,stims:g.stims,armor:g.armor,
     score:g.score,kills:g.kills,longest:g.longest,offers:null}
   const key=g.run.shop&&!g.run.draftSkipped&&g.run.offers?.[g.run.selected]
   if(key&&key.startsWith('key'))msg.run.buffs={...buffs,[key]:1}
   msg.reserve=g.reserve
 }
 // Cosmetic effects are expendable under heavy load. World state isn't.
 let s=JSON.stringify(msg,stamp)
 if(s.length>28000){
   msg.events=events.filter(e=>['intercept','conquest','warning','field'].includes(e.type)).slice(-10)
   s=JSON.stringify(msg,stamp)
 }
 if(s.length>31000){
   msg.events=[]
   for(const actor of actors)actor[3]=null
   s=JSON.stringify(msg,stamp)
 }
 return s
}
export function collectEvents(g,events){
 for(const e of g.events){
   if(events.length>=56)break
   const {object,...event}=e
   if(object)event.objectId=object.id
   events.push(event)
 }
}
export function mirror(m,previous,roster,id,settings){
 if(m.run?(!validRun(m.run)||m.run.mode!=='crew'||!Array.isArray(m.reserve)):!legacy||!validStory(m.save)||!m.save.guns.every(k=>Number.isInteger(k)&&arsenal[k]))throw Error('Incompatible checkpoint')
 const fresh=!previous||previous.epoch!==m.epoch
 const g=!fresh?previous:legacy&&!m.run?campaignGame(m.save,settings):new Game(floorMap(m.run),{run:m.run,blood:settings.blood})
 g.epoch=m.epoch
 const q=legacy&&g.story
 if(m.run){
   g.run=m.run;g.stats=playerStats(m.run);g.reserve=m.reserve
   for(const key of ['guns','owned','cash','xp','stims','armor'])g[key]=m.run[key]
 }else if(legacy){
 if(q.save.difficulty!==m.save.difficulty)setStoryLevel(g,m.save.difficulty)
 q.save=m.save
 g.guns=kitFor(m.save)
 g.owned=m.save.guns.slice()
 }
 if(fresh||g.roster!==roster){
   g.hostHero??=g.hero
   g.hero=g.hostHero
   setParty(g,roster)
   g.roster=roster
   g.hero=g.party.find(p=>p.seat===id)
   g.byId=new Map(g.actors.map(a=>[a.id,a]))
 }
 if(m.run&&m.invaded&&!g.invaded){
   const p=g.addPilot(g.map.exit.x,g.map.exit.z)
   g.byId.set(p.id,p)
 }
 g.hazards=m.hazards||[]
 unpack(g,totals,m.stats)
 if(q)unpack(q,task,m.task)
 if(q&&!q.hub){
   q.target=q.tasks[q.index]
   if(!m.tape)q.tape=null
 }
 for(const [key,row,boss,cuts,ammo] of m.actors){
   const a=g.byId.get(key)
   if(!a)continue
   const x=a.x,z=a.z
   if(m.compact)readActor(a,row);else unpack(a,fields,row)
   if(!arsenal[a.gun])throw Error('Incompatible loadout')
   // Keep the guest's animated sockets and landing flags between packets.
   // The host stops sending this immutable list once the body has settled.
   if(!a.dead)a.cuts=undefined
   else if(!a.cuts?.length)a.cuts=cuts||[]
   if(boss&&a.duel){
     const [phase,active,cycle,marks]=boss
     Object.assign(a.duel,{phase,active,cycle,marks})
   }
   if(a===g.hero&&ammo)Object.assign(g.ammo,ammo)
   if(!fresh&&Math.hypot(a.x-x,a.z-z)<1.75){
     a.toX=a.x;a.toZ=a.z;a.x=x;a.z=z
   }else{a.toX=a.x;a.toZ=a.z}
 }
 g.focus=g.hero.focus??g.focus
 g.dashCd=g.hero.dashCd||0
 g.shots=m.shots.map(([x,z,yaw,ion])=>({x,z,yaw,ion}))
 m.items.forEach((taken,i)=>{if(g.items[i])g.items[i].taken=taken})
 for(const [i,stage,life] of m.damage){
   const p=g.props[i]
   if(!p)continue
   p.life=life
   if(p.stage>=stage)continue
   p.stage=stage
   g.stages.push({id:i,prop:i,stage,px:p.x,pz:p.z,yaw:0})
   if(stage===3){
     g.changed.push(i)
     if(p.solid)g.map.walls=g.map.walls.filter(w=>w.prop!==i)
   }
 }
 for(const e of m.events){
   if(e.type==='bodyhit'){
     const target=g.byId.get(e.target)
     if(target?.dead&&target.age<=1.38){
       if(target.rag)target.rag.impact(e.x,e.y,e.z,e.yaw,e.strength)
       else (target.pendingImpacts??=[]).push(e)
     }
   }
   if(e.objectId!=null)e.object=g.props[e.objectId]
   if(e.type==='breakage'&&!e.object)continue
   if(e.hero)e.hero=distance(g.hero,e)<.87
   if(g.events.length<100)g.events.push(e)
 }
 g.arrival=performance.now()
 return g
}
export function easeMirror(g,dt){
 const t=Math.min(1,dt*30)
 for(const p of g.actors)if(p.toX!=null){
   if(p.castBeat>0)p.castBeat=Math.max(0,p.castBeat-dt*3.8)
   if(p.flinchTime>0)p.flinchTime=Math.max(0,p.flinchTime-dt*(g.slow?.32:1)/.31)
   if(p.bladeKind||p.counterMove){
     const active=dt*(g.slow?.71:g.flourish>0?.37:1)
     if(p.deflect>0)p.deflect=Math.max(0,p.deflect-active/.24)
     if(p.swing>0&&p.swingDuration>0)p.swing=Math.max(0,p.swing-(p.finisher?dt:active)/p.swingDuration)
   }
   p.x+=(p.toX-p.x)*t;p.z+=(p.toZ-p.z)*t
 }
 if(!legacy||!g.story)return
 const h=g.hero,q=g.story,a=q.target
 q.prompt='';q.tune=null
 if(q.prologue)q.prompt=prologuePrompt(g)
 else if(q.hub)q.prompt='Host controls dispatch   /   Q  Cycle loadout'
 else if(q.tape&&distance(q.tape,h)<1.54)q.prompt='[ E ]   Collect case file'
 else if(a&&distance(a,h)<1.76&&sees(g.map,h,a)){
   if(a.action==='stand')q.prompt='Hold the zone  ·  '+Math.ceil((1-q.link)*9)+'s'
   else if(a.action==='hunt')q.prompt=''
   else if(a.action==='bid'){
     q.tune=q.elapsed*(.55+q.pulses*.1)%1
     q.prompt='[ E ]  Raise paddle in gold  ·  '+q.pulses+' / 3'
   }else if(a.action==='sync'||a.action==='pulse'){
     q.tune=pulseValue(q)
     q.prompt='[ E ]  Tune inside the cyan band'
   }else if(['listen','hold','secure'].includes(a.action))q.prompt='Stay in range  ·  '+Math.round(q.link*100)+'%'
   else if(a.action==='lead')q.prompt='Wait for your passenger'
   else q.prompt='[ E ]  '+a.label
 }
}
