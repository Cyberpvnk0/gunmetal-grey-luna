// Active Build Deck system: 10 starting slots (+2 every 5 floors, max 20),
// dedicated Mythic Keystone (1) and Weapon Coating (1) slots, swap/salvage
// economy, draft rerolls, synergy tags, and RoR2/PoE2 combat guardrails.

export const BASE_DECK_SLOTS=10
export const MAX_DECK_SLOTS=20
export const SLOTS_PER_STEP=2
export const FLOORS_PER_STEP=5
export const STARTING_REROLLS=2

export const RARITY_ORDER=['common','uncommon','rare','epic','legendary','mythic']
export const RARITY_LABELS={
  common:'Common',
  uncommon:'Uncommon',
  rare:'Rare',
  epic:'Epic',
  legendary:'Legendary',
  mythic:'Mythic'
}

const SALVAGE_CASH={common:45,uncommon:80,rare:140,epic:240,legendary:420,mythic:650}

export function deckCapacity(floor=1){
  const f=Math.max(1,Math.floor(Number(floor)||1))
  const steps=Math.floor((f-1)/FLOORS_PER_STEP)
  return Math.min(MAX_DECK_SLOTS,BASE_DECK_SLOTS+steps*SLOTS_PER_STEP)
}

export function slotUnlockFloor(slotIndex){
  if(slotIndex<BASE_DECK_SLOTS)return 1
  const step=Math.floor((slotIndex-BASE_DECK_SLOTS)/SLOTS_PER_STEP)+1
  return 1+step*FLOORS_PER_STEP
}

export function nextUnlockFloor(floor=1){
  const cap=deckCapacity(floor)
  if(cap>=MAX_DECK_SLOTS)return null
  return slotUnlockFloor(cap)
}

export function cardSlotKind(id,buffs){
  const card=buffs?.[id]
  if(!card)return 'none'
  if(card.modifier||id.startsWith('coat-'))return 'coating'
  if(id.startsWith('key'))return 'unlock'
  if(card.rarity==='mythic')return 'keystone'
  return 'deck'
}

export function deckSummary(run,buffs){
  const b=run?.buffs||{}
  const cap=deckCapacity(run?.floor||1)
  const active=[]
  let keystone=null
  let coating=null
  const unlocks=[]
  for(const [id,stacks] of Object.entries(b)){
    if(!stacks||stacks<=0||!buffs?.[id])continue
    const kind=cardSlotKind(id,buffs)
    if(kind==='coating')coating={id,stacks,card:buffs[id]}
    else if(kind==='keystone')keystone={id,stacks,card:buffs[id]}
    else if(kind==='unlock')unlocks.push({id,stacks,card:buffs[id]})
    else active.push({id,stacks,card:buffs[id]})
  }
  const rank=r=>RARITY_ORDER.indexOf(r)
  active.sort((a,c)=>rank(c.card.rarity)-rank(a.card.rarity)||c.stacks-a.stacks||a.card.name.localeCompare(c.card.name))
  return {
    floor:run?.floor||1,
    capacity:cap,
    maxCapacity:MAX_DECK_SLOTS,
    used:active.length,
    open:Math.max(0,cap-active.length),
    full:active.length>=cap,
    nextUnlock:nextUnlockFloor(run?.floor||1),
    active,
    keystone,
    coating,
    unlocks,
    rerolls:Number.isFinite(run?.rerolls)?run.rerolls:STARTING_REROLLS
  }
}

export function pickDisposition(run,id,buffs){
  const card=buffs?.[id]
  if(!card)return {mode:'invalid',needsSwap:false,slotKind:'none'}
  const stacks=run?.buffs?.[id]||0
  if(stacks>=card.max)return {mode:'maxed',needsSwap:false,slotKind:cardSlotKind(id,buffs)}
  const slotKind=cardSlotKind(id,buffs)
  if(stacks>0)return {mode:'upgrade',needsSwap:false,slotKind,from:stacks,to:stacks+1}
  if(slotKind==='unlock')return {mode:'equip',needsSwap:false,slotKind}
  const summary=deckSummary(run,buffs)
  if(slotKind==='coating'){
    if(summary.coating&&summary.coating.id!==id)return {mode:'swap',needsSwap:true,slotKind,currentId:summary.coating.id}
    return {mode:'equip',needsSwap:false,slotKind}
  }
  if(slotKind==='keystone'){
    if(summary.keystone&&summary.keystone.id!==id)return {mode:'swap',needsSwap:true,slotKind,currentId:summary.keystone.id}
    return {mode:'equip',needsSwap:false,slotKind}
  }
  if(summary.used>=summary.capacity)return {mode:'swap',needsSwap:true,slotKind}
  return {mode:'equip',needsSwap:false,slotKind,slotNumber:summary.used+1,capacity:summary.capacity}
}

export function salvageValue(id,stacks,buffs,forSwap=false){
  const card=buffs?.[id]
  if(!card||!stacks)return {cash:0,rerolls:0}
  const base=SALVAGE_CASH[card.rarity]||50
  const cash=Math.round((base*(1+0.55*Math.max(0,stacks-1)))/5)*5
  const rerolls=card.rarity==='mythic'||card.rarity==='legendary'?2:
    card.rarity==='epic'||card.rarity==='rare'||stacks>=2||forSwap?1:0
  return {cash,rerolls}
}

export function dependentCards(run,id,classCards){
  const b=run?.buffs||{}
  const deps=[]
  for(const [cid,stacks] of Object.entries(b)){
    if(stacks>0&&classCards?.[cid]?.req===id)deps.push(cid)
  }
  return deps
}

export function cardTags(id,card){
  if(!card)return []
  const text=`${card.name||''} ${card.desc||''} ${card.icon||''}`.toLowerCase()
  const tags=[]
  const add=t=>{if(!tags.includes(t))tags.push(t)}
  if(card.modifier||id.startsWith('coat-'))add('Coating')
  if(card.rarity==='mythic'&&!card.modifier&&!id.startsWith('key'))add('Keystone')
  if(/\b(projectile|ricochet|split|fork|pierce|pellet|missile|volley|shot|mag|magazine|reload|barrel|wave|waves)\b/.test(text))add('Projectile')
  if(/\b(fire|burn|cryo|chill|frost|freeze|shock|lightning|chain|acid|corrosive|void|element|elemental|thermal|prism|arc)\b/.test(text))add('Elemental')
  if(/\b(crit|critical|deadeye|headshot|precision)\b/.test(text))add('Crit')
  if(/\b(bleed|hemorrhage|serrated|crimson)\b/.test(text))add('Bleed')
  if(/\b(melee|slash|saber|blade|cyclone|stab|parry|counter|guard|cleave|swing)\b/.test(text))add('Melee')
  if(/\b(energy|shield|cast|force|orbit|beam|nova|rift|spell|arcane)\b/.test(text))add('Arcane')
  if(/\b(armor|hp|health|heal|stim|lifesteal|leech|shield|immunity|fatal|block|resist)\b/.test(text))add('Defense')
  if(/\b(speed|sprint|slide|dodge|stamina|haste|dash|mobility)\b/.test(text))add('Mobility')
  if(/\b(focus|chrono|dilation)\b/.test(text))add('Focus')
  if(/\$|\b(cash|xp|bounty|cost|shop|ammo)\b/.test(text))add('Economy')
  if(!tags.length)add('Offense')
  return tags.slice(0,3)
}

export function deckSynergies(summary,buffs){
  const counts={}
  const all=[...(summary.keystone?[summary.keystone]:[]),...(summary.coating?[summary.coating]:[]),...summary.active]
  for(const entry of all){
    for(const t of cardTags(entry.id,entry.card)){
      if(t==='Keystone'||t==='Coating')continue
      counts[t]=(counts[t]||0)+1
    }
  }
  return Object.entries(counts)
    .sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
    .slice(0,6)
}

// --- RoR2 / PoE2 Balance Guardrails (pure math helpers) ---

// Hyperbolic armor mitigation: smooth diminishing returns capped at 72%
// so defensive builds feel genuinely tanky without ever becoming immortal.
export const MAX_DAMAGE_MITIGATION=0.72
export function damageMitigation(rawArmor=0){
  const r=Math.max(0,Number(rawArmor)||0)
  if(r<=0)return 0
  return Math.min(MAX_DAMAGE_MITIGATION,r/(r+0.45))
}

// Soft projectile cap with overflow-to-damage conversion: keeps late-game
// screens crisp and readable while still rewarding every +Projectile card.
export function resolveProjectileBudget(baseCount=1,extraProj=0,cap=8,overflowBonusPerProj=0.12){
  const base=Math.max(1,Math.floor(baseCount)||1)
  const extra=Math.max(0,Math.floor(extraProj)||0)
  const effectiveCap=Math.max(base,Math.floor(cap)||8)
  const rawTotal=base+extra
  const count=Math.min(effectiveCap,rawTotal)
  const overflow=Math.max(0,rawTotal-count)
  const damageMult=1+overflow*overflowBonusPerProj
  return {count,overflow,damageMult}
}

// Per-second melee/on-hit lifesteal ceiling (28% max HP/s) prevents infinite sustain.
export const MAX_LEECH_FRACTION_PER_SEC=0.28
export function capLifesteal(h,time,gain){
  if(!h||gain<=0)return 0
  const maxPerSec=Math.max(6,(h.maxHp||80)*MAX_LEECH_FRACTION_PER_SEC)
  const window=Math.floor(time||0)
  if(h._leechWindow!==window){
    h._leechWindow=window
    h._leechUsed=0
  }
  const remain=Math.max(0,maxPerSec-(h._leechUsed||0))
  const applied=Math.min(gain,remain)
  h._leechUsed=(h._leechUsed||0)+applied
  return applied
}
