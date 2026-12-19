import {runGear} from './melee.js'
import {buffs,playerStats} from './run.js'
import {classCards} from './class-cards.js'
import {allowed,compatible,parts as partSlots,equipmentRole} from './class-gear.js'
import {MAX_GUNS,MAX_STIMS,MAX_ARMOR,progress,bank} from './economy.js'
import {operators,roleOf,routes,starter} from './ascent-data.js'

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))

// Persistent in-memory runtime toggles that survive floor jumps and run transitions.
export const cheatFlags={
  godMode:false,
  oneHitKill:false,
  infiniteResources:false,
  speedMult:1,
  unlockCrossClass:false
}

export function resetCheatFlags(){
  cheatFlags.godMode=false
  cheatFlags.oneHitKill=false
  cheatFlags.infiniteResources=false
  cheatFlags.speedMult=1
  cheatFlags.unlockCrossClass=false
}

// Exact inverse of progress(xp) in economy.js: returns minimum cumulative XP for level 1..100.
export function xpForLevel(level){
  const clamped=clamp(Math.floor(Number(level)||1),1,100)
  const n=clamped-1
  return n*(130+20*n)
}

// Recomputes derived stats on a live Game instance and keeps hero pools & save synced.
export function syncRunStats(g){
  if(!g?.run)return null
  g.run.cheated=true
  g.stats=playerStats(g.run)
  for(const h of g.party||[g.hero]){
    if(!h)continue
    const prevMaxHp=h.maxHp||g.stats.maxHp
    h.maxHp=g.stats.maxHp
    if(!h.dead&&h.maxHp>prevMaxHp)h.hp=Math.min(h.maxHp,(h.hp||0)+(h.maxHp-prevMaxHp))
    else if(!h.dead)h.hp=Math.min(h.maxHp,h.hp||h.maxHp)
    if(g.stats.role==='Mage'){
      const prevShield=h.maxShield||0
      h.maxShield=g.stats.shield||0
      if(!h.dead&&h.maxShield>prevShield)h.shield=Math.min(h.maxShield,(h.shield||0)+(h.maxShield-prevShield))
      else if(!h.dead)h.shield=Math.min(h.maxShield,h.shield||0)
      const prevEnergy=h.maxEnergy||100
      h.maxEnergy=g.stats.maxEnergy||100
      if(!h.dead&&h.maxEnergy>prevEnergy)h.energy=Math.min(h.maxEnergy,(h.energy||0)+(h.maxEnergy-prevEnergy))
      else if(!h.dead)h.energy=Math.min(h.maxEnergy,h.energy||0)
    }
    if(g.stats.role==='Weaver'){
      h.maxCharges=Math.max(1,g.stats.charges||2)
      h.charges=Math.min(h.maxCharges,h.charges??h.maxCharges)
    }
  }
  bank(g)
  return g.stats
}

export function setCash(g,amount){
  if(!g?.run)return 0
  const next=clamp(Math.floor(Number(amount)||0),0,99999999)
  g.cash=next
  g.run.cash=next
  g.run.cheated=true
  bank(g)
  return next
}

export function addCash(g,delta){
  if(!g?.run)return 0
  return setCash(g,(g.cash||0)+(Number(delta)||0))
}

export function setLevel(g,targetLevel){
  if(!g?.run)return 1
  const lv=clamp(Math.floor(Number(targetLevel)||1),1,100)
  const xp=xpForLevel(lv)
  g.xp=xp
  g.run.xp=xp
  // Sync rewardLevel so closing the console does not queue dozens of mid-floor drafts.
  g.rewardLevel=progress(xp).level
  g.run.cheated=true
  syncRunStats(g)
  return g.rewardLevel
}

export function getWeaponsCatalog(run,includeAllClasses=false){
  return runGear
    .map((w,id)=>w?{
      id,
      name:w.name,
      role:equipmentRole(w),
      tier:w.tier||0,
      unique:!!w.unique,
      melee:!!w.melee,
      cast:!!w.cast,
      compatible:run?compatible(run,w):true
    }:null)
    .filter(w=>w&&(includeAllClasses||w.compatible))
}

export function unlockAllWeapons(g,includeAllClasses=false){
  if(!g?.run)return 0
  const r=g.run
  r.cheated=true
  if(includeAllClasses)cheatFlags.unlockCrossClass=true
  const ids=getWeaponsCatalog(r,includeAllClasses).map(w=>w.id)
  const ownedSet=new Set([...(g.owned||[]),...ids])
  g.owned=[...ownedSet]
  r.owned=g.owned.slice()
  // Fill any open loadout slots up to MAX_GUNS
  for(const id of ids){
    if(g.guns.length>=MAX_GUNS)break
    if(!g.guns.includes(id))g.guns.push(id)
  }
  r.guns=g.guns.slice()
  bank(g)
  return g.owned.length
}

export function equipCheatWeapon(g,id){
  if(!g?.run||!runGear[id])return false
  const r=g.run
  r.cheated=true
  if(!compatible(r,runGear[id]))cheatFlags.unlockCrossClass=true
  if(!g.owned.includes(id))g.owned.push(id)
  if(!g.guns.includes(id)){
    if(g.guns.length<MAX_GUNS)g.guns.push(id)
    else{
      const idx=Math.max(0,g.guns.indexOf(g.hero.gun))
      g.guns[idx]=id
    }
  }
  if(g.ammo&&g.ammo[id]==null&&typeof g.capacity==='function'){
    g.ammo[id]=g.capacity(id)
  }
  if(g.reserve&&runGear[id].family!=null){
    g.reserve[runGear[id].family]=Math.max(g.reserve[runGear[id].family]||0,180)
  }
  g.equip(id)
  syncRunStats(g)
  return true
}

export function setWeaponGrade(g,id,grade){
  if(!g?.run||!runGear[id])return 0
  const r=g.run
  r.cheated=true
  if(!g.owned.includes(id))g.owned.push(id)
  const val=clamp(Math.floor(Number(grade)||0),0,10)
  ;(r.grades??={})[id]=val
  syncRunStats(g)
  return val
}

export function toggleWeaponPart(g,id,partId){
  if(!g?.run||!runGear[id]||!partSlots.includes(partId))return false
  const r=g.run
  r.cheated=true
  if(!g.owned.includes(id))g.owned.push(id)
  const paid=(r.paid??={})[id]??=[]
  const fitted=(r.fittings??={})[id]??=[]
  if(!paid.includes(partId))paid.push(partId)
  if(fitted.includes(partId)){
    fitted.splice(fitted.indexOf(partId),1)
  }else{
    if(fitted.length>=3)fitted.shift()
    fitted.push(partId)
  }
  syncRunStats(g)
  return fitted.includes(partId)
}

export function unlockAllUpgrades(g,includeAllClasses=false){
  if(!g?.run)return 0
  const r=g.run
  r.cheated=true
  const ids=g.owned?.length?g.owned.slice():getWeaponsCatalog(r,includeAllClasses).map(w=>w.id)
  r.grades??={}
  r.paid??={}
  r.fittings??={}
  // Pick 3 strong default fittings per weapon if fewer than 3 are fitted
  const defaultMods=['crown','drive','lens']
  for(const id of ids){
    r.grades[id]=10
    r.paid[id]=partSlots.slice()
    const cur=r.fittings[id]??=[]
    for(const m of defaultMods){
      if(cur.length>=3)break
      if(!cur.includes(m))cur.push(m)
    }
    r.fittings[id]=cur.slice(0,3)
  }
  g.stims=MAX_STIMS
  g.armor=MAX_ARMOR
  syncRunStats(g)
  return ids.length
}

export function setCardStacks(g,cardId,stacks){
  if(!g?.run||!buffs[cardId])return 0
  const r=g.run
  r.cheated=true
  const max=buffs[cardId].max||1
  const next=clamp(Math.floor(Number(stacks)||0),0,max)
  const nextBuffs={...r.buffs}
  // Only one weapon coating can be active at once
  if(next>0&&buffs[cardId].modifier){
    for(const [k,def] of Object.entries(buffs)){
      if(def.modifier&&k!==cardId)delete nextBuffs[k]
    }
  }
  if(next<=0)delete nextBuffs[cardId]
  else nextBuffs[cardId]=next
  r.buffs=nextBuffs
  syncRunStats(g)
  return next
}

export function clearAllCards(g){
  if(!g?.run)return
  g.run.buffs={}
  g.run.cheated=true
  syncRunStats(g)
}

export function maxClassCards(g){
  if(!g?.run)return 0
  const role=roleOf(g.run)
  const nextBuffs={...g.run.buffs}
  let count=0
  for(const [id,card] of Object.entries(classCards)){
    if(card.role===role){
      nextBuffs[id]=card.max||1
      count++
    }
  }
  g.run.buffs=nextBuffs
  g.run.cheated=true
  syncRunStats(g)
  return count
}

export function getCardsCatalog(run){
  const role=run?roleOf(run):null
  return Object.entries(buffs).map(([id,def])=>{
    const cc=classCards[id]
    return {
      id,
      name:def.name,
      desc:def.desc,
      rarity:def.rarity||'common',
      max:def.max||1,
      role:cc?.role||'Universal',
      category:cc?.cat||(def.modifier?'Coating':'Core'),
      isClassCard:!!cc,
      matchesRole:!cc||!role||cc.role===role,
      stacks:run?.buffs?.[id]||0
    }
  })
}

export function refillHero(g){
  if(!g?.hero)return
  const h=g.hero
  h.hp=h.maxHp
  if(h.maxShield)h.shield=h.maxShield
  if(h.maxEnergy)h.energy=h.maxEnergy
  if(h.maxCharges)h.charges=h.maxCharges
  h.stamina=1
  h.guardCharge=1
  h.guardBroken=false
  g.focus=1
  g.dashCd=0
  if(g.run){
    g.stims=MAX_STIMS
    g.armor=MAX_ARMOR
    for(const id of g.guns||[]){
      if(g.ammo&&typeof g.capacity==='function')g.ammo[id]=g.capacity(id)
    }
    if(g.reserve){
      for(let i=0;i<g.reserve.length;i++)g.reserve[i]=Math.max(g.reserve[i]||0,300)
    }
    bank(g)
  }
}

export function killAllEnemies(g){
  if(!g?.foes)return 0
  let killed=0
  for(const p of g.foes){
    if(p.dead)continue
    p.plating=0
    g.hit(p,(p.hp||100)+9999,0,g.hero,true)
    if(!p.dead){p.dead=true;p.hp=0}
    killed++
  }
  return killed
}

// Builds a clean run snapshot positioned at any target floor (1..999) for instant floor jumping.
export function buildJumpToFloorRun(g,targetFloor,districtLevel=null){
  if(!g?.run)return null
  bank(g)
  const floor=clamp(Math.floor(Number(targetFloor)||1),1,999)
  const prev=g.run
  const level=districtLevel!=null&&Number.isInteger(districtLevel)&&districtLevel>=0&&districtLevel<7
    ?districtLevel
    :(floor-1)%7
  const {offers,clear,shop,selected,drawn,rolls,marketOffers,...carry}=prev
  return {
    ...carry,
    floor,
    level,
    visited:1<<level,
    offers:null,
    cheated:true,
    guns:g.guns.slice(),
    owned:g.owned.slice(),
    equipped:g.hero.gun,
    cash:g.cash,
    xp:g.xp,
    stims:g.stims,
    armor:g.armor,
    score:g.score,
    kills:g.kills,
    longest:g.longest
  }
}

export function setRunDifficulty(g,routeIdx){
  if(!g?.run)return 0
  const idx=clamp(Math.floor(Number(routeIdx)||0),0,routes.length-1)
  g.run.route=idx
  g.run.cheated=true
  bank(g)
  return idx
}

export function switchRunOperator(g,operatorId){
  if(!g?.run||!operators[operatorId])return null
  bank(g)
  const next={...g.run,operator:operatorId,cheated:true}
  const baseStarter=starter(next)
  if(!next.owned.includes(baseStarter))next.owned=[baseStarter,...next.owned]
  next.guns=[baseStarter,...next.guns.filter(id=>id!==baseStarter&&allowed(next,runGear[id]))].slice(0,MAX_GUNS)
  if(!next.guns.includes(next.equipped))next.equipped=next.guns[0]
  return next
}
