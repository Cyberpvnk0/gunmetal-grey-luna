import {extra,rankStats} from './ascent-cards.js'
import {classCards,cardCompatible,weaponTagsFor,applyClassCardStats} from './class-cards.js'
import {allowed,parts} from './class-gear.js'
import {roleOf,starter,routes,operators,skins} from './ascent-data.js'
import {combatRoles as roles} from './enemies.js'
import {random} from './build.js'
import {runGear as gear} from './melee.js'
import {arsenal} from './arsenal.js'
import {bank,progress,MAX_GUNS,MAX_STIMS,MAX_ARMOR} from './economy.js'
import {modifiers} from './mastery.js'
import {STARTING_REROLLS,deckSummary,pickDisposition,salvageValue,cardSlotKind,damageMitigation} from './deck.js'

const perk=(name,desc,icon,rarity='common',max=Infinity)=>({name,desc,icon,rarity,max})
export const buffs={
  ...extra,
  ...classCards,
  ward:perk('Capacitor','+10 mana shield next floor.','armor','rare',10),
  flux:perk('Fast Cycle','Recharge special abilities 12% faster.','speed','rare',5),
  cluster:perk('Cluster Grenades','Afterparty erupts three more times for 30% damage each.','damage','epic',1),
  shockwave:perk('Shockwave','+20% Afterparty blast radius, including clusters.','wide','rare',1),
  heart:perk('Second Wind','+7 maximum health · 20 stacks max.','heart','uncommon',20),
  speed:perk('Quickstep','+0.24 movement speed.','speed','uncommon',7),
  damage:perk('Hard Hit','+5% of base damage on every hit.','damage','uncommon'),
  rate:perk('Tempo','+5% fire rate.','rate','common',8),
  reload:perk('Sleight of Hand','+10% reload speed.','reload','common',7),
  mag:perk('Deep Pockets','+12% magazine capacity, rounded up.','mag','common',6),
  slide:perk('Low Profile','Slide cooldown drops by 0.07 seconds.','slide','common',5),
  armor:perk('Lined Coat','Block 4% of incoming damage.','armor','rare',6),
  focus:perk('Tunnel Vision','+12% Focus duration.','focus','rare',5),
  crit:perk('Dead Eye','+7% chance to deal 1.6× damage.','crit','rare',5),
  heal:perk('Kickback','Recover 1 more HP per takedown.','heal','rare',4),
  cold:perk('Cold Open','+12% of base damage against full-health enemies.','damage','rare'),
  streak:perk('Overdrive','+10% fire rate during a streak of 3 or more.','rate','rare',3),
  dodge:perk('Afterimage','Stay invulnerable for 0.06 seconds longer after a slide.','dodge','epic',3),
  fury:perk('Last Stand','+18% of base damage below half health.','damage','epic'),
  siphon:perk('Borrowed Time','Each takedown restores 3% more of the Focus meter.','focus','epic',3),
  rush:perk('Hot Pursuit','+10% of base damage while moving at running speed.','speed','epic',4),
  edge:perk('Heavy Hands','+10% melee damage.','damage','common',4),
  tempo:perk('Flurry','+8% melee attack speed.','rate','common',3),
  stepIn:perk('Step In','+0.18 m melee reach.','slide','common',3),
  wide:perk('Wide Arc','Extend the melee sweep by 18 degrees.','dodge','rare',3),
  drain:perk('Second Pulse','Melee kills restore 4 extra HP.','heal','uncommon',3),
  brace:perk('Guard','Take 10% less damage holding a melee weapon.','armor','rare',3),
  riposte:perk('Countercut','+60% melee damage for 1 second after sliding.','speed','epic',1),
  crescendo:perk('Crescendo','Every third combo strike deals 50% more damage.','rate','legendary',1),
  veil:perk('Ghost Step','A melee kill grants 0.35 seconds of immunity.','dodge','epic',1),
  raw:perk('Raw Damage','+10% of base damage on every hit.','damage','rare',3),
  pierce:perk('Perforator','+10 percentage points to penetration chance.','crit','rare',2),
  bounty:perk('Side Hustle','Earn $3 extra per kill.','siphon','common',3),
  study:perk('Fast Learner','Earn 2 extra XP per kill.','streak','rare',2),
  salvage:perk('Scavenger','Ammo cases give 25% more rounds.','mag','common',3),
  reach:perk('Long Reach','Collect ammo from 0.6 m farther away.','siphon','common',2),
  medic:perk('Double Dose','Stims restore 10 extra HP.','heal','uncommon',3),
  grace:perk('Painkiller','Stims grant 0.6 seconds of immunity.','armor','rare',2),
  breath:perk('Catch Your Breath','Kills restore 12% stamina.','speed','uncommon',2),
  calm:perk('Clear Head','Regenerate 2% more Focus per second outside Focus.','focus','rare',2),
  spring:perk('Rebound','Slides restore 15% stamina.','slide','uncommon',2),
  timer:perk('Overtime','Keep your streak alive for 0.75 seconds longer.','streak','common',2),
  precision:perk('Steady Hand','Reduce shot spread by 10%.','crit','common',3),
  handling:perk('Quick Reset','Reduce aim recovery time by 10%.','rate','common',3),
  trance:perk('In the Zone','+12% base damage during Focus.','focus','rare',3),
  final:perk('Last Word','The last round in a magazine adds 25% base damage.','mag','rare',3),
  finisher:perk('Closing Time','+20% base damage to enemies below 25% HP.','fury','uncommon',3),
  giant:perk('Giant Killer','+15% base damage against bosses.','damage','rare',3),
  slideLoad:perk('Slipstream','Sliding advances an active reload by 25%.','reload','rare',2),
  swap:perk('Quick Draw','Fire 20% sooner after switching weapons.','speed','common',2),
  plate:perk('Patchwork','Restore 3 armor every 4 kills in a streak.','armor','epic',2),
  lifeline:perk('Stay With Me','Survive a fatal hit at 1 HP with 1 second of immunity once per floor.','heart','legendary',1)
}
// Keep coatings out of the normal draw, including the fallback when a
// rarity runs out. One pick coats the run, even after swapping equipment.
const closeCards=new Set(['edge','tempo','stepIn','wide','drain','brace','riposte','crescendo','veil','reap','buckler','discharge'])
const ordinary=Object.keys(buffs)
const gunOnly=new Set('rate streak zoom bleed reserve tide cashback lock dilation loaded timeLord reload mag focus siphon pierce salvage reach calm precision handling trance final slideLoad cluster shockwave range'.split(' '))
const mageAllowedFireRate=new Set(['rate','streak'])
export function isCardEligibleForRun(id,run,tags=null){
  const card=buffs[id]
  if(!card||card.modifier||id.startsWith('key'))return false
  if((run.buffs?.[id]||0)>=card.max)return false
  if(classCards[id])return cardCompatible(id,run,tags)
  const role=roleOf(run),gun=role==='Gunner',mage=role==='Mage',weaver=role==='Weaver'
  if(gunOnly.has(id)){
    if(weaver)return false
    if(mage&&!mageAllowedFireRate.has(id))return false
  }
  if(id==='ward'&&!mage)return false
  if(id==='flux'&&gun)return false
  const armed=run.guns.some(g=>gear[g]?.melee)
  const launcher=run.guns.some(g=>gear[g]?.blast)
  if(closeCards.has(id)&&(!armed||!weaver))return false
  if((id==='cluster'||id==='shockwave')&&!launcher)return false
  if(id==='knifeWork'&&!weaver&&!gun)return false
  return true
}
for(const [role,name] of Object.entries({Gunner:'Event Horizon',Mage:'Zero Hour',Weaver:'Eclipse Twins'})){
 buffs['key'+role]=perk(name,'Unlock this Unique in the shop this run · LV 100 · $50,000','damage','mythic',1)
}
const coatings=modifiers.map(({id,name,color,description})=>{
  const key='coat-'+id
  buffs[key]={...perk(name,description,key,'mythic',1),modifier:id,color}
  return key
})
const equippedCoating=run=>coatings.find(id=>run.buffs[id])

export function newRun(seed=Math.floor(Math.random()*4294967296),operator){
  const id=starter({operator})
  return {seed:seed>>>0,floor:1,level:0,visited:1,buffs:{},offers:null,rerolls:STARTING_REROLLS,
    score:0,longest:0,kills:0,cash:0,xp:0,stims:2,armor:0,guns:[id],owned:[id],equipped:id,...(operator==null?{}:{operator}),kitVersion:1}
}
export function migrateRun(r){
  // Pre-shop checkpoints keep their equipment and get standard kill credit.
  if(r&&typeof r==='object'&&r.cash===undefined){
    const kills=r.kills+(r.clear?.kills||0)
    Object.assign(r,{cash:kills*12,xp:kills*10,stims:2,armor:0})
    delete r.loot
  }
  if(r&&typeof r==='object'&&r.rerolls===undefined)r.rerolls=STARTING_REROLLS
  if(Array.isArray(r?.guns)&&!r.owned){
    r.owned=[...new Set(r.guns)]
    r.guns=r.owned.slice(0,MAX_GUNS)
    if(!r.guns.includes(r.equipped)&&r.owned.includes(r.equipped))r.guns[MAX_GUNS-1]=r.equipped
  }
  if(r&&typeof r==='object'&&r.operator!=null)r.mode??='casual'
  if(r&&!r.kitVersion&&Array.isArray(r.owned)&&Array.isArray(r.guns)&&r.owned.every(i=>Number.isInteger(i)&&gear[i])){
    const id=starter(r)
    r.owned=[...new Set([id,...r.owned.filter(i=>allowed(r,gear[i]))])]
    r.guns=r.guns.filter(i=>r.owned.includes(i))
    if(!r.guns.length)r.guns=[id]
    if(!r.guns.includes(r.equipped))r.equipped=r.guns[0]
    for(const field of [r.grades,r.paid,r.fittings])if(field)for(const k of Object.keys(field))if(!r.owned.includes(+k))delete field[k]
    r.kitVersion=1
  }
  if(Number.isSafeInteger(r?.buffs?.heart)&&r.buffs.heart>=20){
    r.buffs.heart=20
    if(Array.isArray(r.offers)&&r.offers.includes('heart')){
      const replacement=ordinary.find(k=>!r.offers.includes(k)&&(r.buffs[k]||0)<buffs[k].max&&!['cluster','shockwave'].includes(k))
      if(replacement)r.offers[r.offers.indexOf('heart')]=replacement
    }
  }
  return validRun(r)?r:null
}
export function validRun(r){
  const nonnegative=n=>Number.isSafeInteger(n)&&n>=0
  return !!(r&&nonnegative(r.floor)&&r.floor>0&&nonnegative(r.level)&&r.level<7&&
    (!r.mode||['ranked','casual','daily','crew'].includes(r.mode))&&
    (r.operator==null||nonnegative(r.operator)&&operators[r.operator])&&
    (r.skin==null||nonnegative(r.skin)&&skins[r.skin])&&
    (r.route==null||nonnegative(r.route)&&routes[r.route])&&
    (r.rerolls==null||nonnegative(r.rerolls))&&
    (r.draftRerolls==null||nonnegative(r.draftRerolls))&&
    Array.isArray(r.owned)&&new Set(r.owned).size===r.owned.length&&
    [r.paid,r.fittings].every((table,i)=>!table||Object.entries(table).every(([k,v])=>
      String(+k)===k&&r.owned.includes(+k)&&Array.isArray(v)&&v.length<=(i?3:10)&&new Set(v).size===v.length&&
      v.every(id=>parts.includes(id)&&(!i||r.paid?.[k]?.includes(id)))))&&
    (!r.grades||Object.entries(r.grades).every(([k,v])=>r.owned.includes(+k)&&nonnegative(v)&&v<=10))&&
    nonnegative(r.seed)&&nonnegative(r.visited)&&nonnegative(r.score)&&nonnegative(r.kills)&&nonnegative(r.longest)&&
    nonnegative(r.cash)&&nonnegative(r.xp)&&nonnegative(r.stims)&&r.stims<=MAX_STIMS&&nonnegative(r.armor)&&r.armor<=MAX_ARMOR&&
    (!r.shop||r.floor%5===0&&Array.isArray(r.offers)&&nonnegative(r.selected)&&r.selected<3)&&
    (r.draftSkipped==null||typeof r.draftSkipped==='boolean')&&
    (r.selectedReplace==null||typeof r.selectedReplace==='string'&&Object.hasOwn(buffs,r.selectedReplace))&&
    Array.isArray(r.owned)&&(r.cheated||r.owned.includes(starter(r)))&&r.owned.every(n=>nonnegative(n)&&gear[n]&&(r.cheated||(allowed(r,gear[n])&&(!gear[n].unique||progress(r.xp).level===100))))&&
    Array.isArray(r.guns)&&r.guns.length<=MAX_GUNS&&new Set(r.guns).size===r.guns.length&&
    r.guns.includes(r.equipped)&&r.guns.every(n=>r.owned.includes(n))&&
    r.buffs&&typeof r.buffs==='object'&&!Array.isArray(r.buffs)&&
    Object.entries(r.buffs).every(([id,n])=>Object.hasOwn(buffs,id)&&nonnegative(n)&&n<=buffs[id].max)&&
    (r.offers===null||Array.isArray(r.offers)&&r.offers.length===3&&new Set(r.offers).size===3&&
      r.offers.every(id=>typeof id==='string'&&Object.hasOwn(buffs,id)&&(r.buffs[id]||0)<buffs[id].max)&&
      nonnegative(r.clear?.score)&&nonnegative(r.clear.kills)&&nonnegative(r.clear.longest))&&
    coatings.filter(id=>r.buffs[id]||r.offers?.includes(id)).length<=1)
}
// Separate streams keep loot and choices stable when combat timing changes.
export const floorSeed=(run,salt=0)=>(run.seed^Math.imul(run.floor,0x9e3779b1)^salt)>>>0
function choose(rng,pool){return pool[Math.floor(rng()*pool.length)]}
export function offersFor(run,rank=0,rerollSalt=0){
  const boss=!rank&&run.floor%5===0
  const salt=0x871124af^Math.imul(rank,0x9e3779b9)^Math.imul(rerollSalt||0,0x517cc1b7)
  const rng=random(floorSeed(run,salt))
  const role=roleOf(run)
  const tags=weaponTagsFor(run)
  const available=ordinary.filter(id=>isCardEligibleForRun(id,run,tags))
  const summary=deckSummary(run,buffs)
  const equippedUpgradeable=available.filter(id=>(run.buffs?.[id]||0)>0)
  const offers=[]
  for(let i=0;i<3;i++){
    const roll=rng()
    const rarity=i===0&&boss?'epic':i===2&&!rank&&run.route===2?'legendary':
      roll<.012?'mythic':roll<.055?'legendary':roll<.165?'epic':roll<.40?'rare':roll<.68?'uncommon':'common'
    const preferClass=rng()<.72
    const classPool=available.filter(id=>!!classCards[id])
    const basePool=preferClass&&classPool.length?classPool:available
    // Once the player has 5+ active cards, bias ~32% of non-guaranteed slots toward
    // ranking up equipped deck cards (or direct supports) so builds grow vertically like RoR2/PoE2.
    const upgradeChance=summary.full?.42:summary.used>=5?.30:0
    const canAffinity=!(i===0&&boss)&&!(i===2&&!rank&&run.route===2)&&upgradeChance>0&&equippedUpgradeable.length>0&&rng()<upgradeChance
    let pick
    if(canAffinity){
      const eqRarity=equippedUpgradeable.filter(id=>buffs[id].rarity===rarity&&available.includes(id))
      const eqAny=equippedUpgradeable.filter(id=>available.includes(id))
      pick=choose(rng,eqRarity.length?eqRarity:eqAny)
    }
    if(!pick){
      const rarityPool=basePool.filter(id=>buffs[id].rarity===rarity)
      const fallbackRarity=available.filter(id=>buffs[id].rarity===rarity)
      pick=choose(rng,rarityPool.length?rarityPool:fallbackRarity.length?fallbackRarity:basePool.length?basePool:available)
    }
    if(!pick)break
    offers.push(pick)
    available.splice(available.indexOf(pick),1)
  }
  // One 1% roll per three-card draft. Keep the boss's guaranteed epic.
  if(!equippedCoating(run)&&rng()<.01){
    const slot=choose(rng,run.route===2&&!rank?[1]:boss?[1,2]:[0,1,2])
    offers[slot]=choose(rng,coatings)
  }
  const key="key"+role
  if(!run.buffs[key]&&!offers.some(k=>buffs[k].modifier)&&rng()<.004)offers[1]=key
  return offers
}

export function applyBuffChoice(run,id,replaceId=null){
  if(!run||!id||!buffs[id])return null
  const disp=pickDisposition(run,id,buffs)
  if(disp.mode==='invalid'||disp.mode==='maxed')return null
  const nextBuffs={...run.buffs}
  let refund={cash:0,rerolls:0}
  let replaced=null
  if(disp.needsSwap){
    const target=replaceId||(disp.slotKind==='keystone'||disp.slotKind==='coating'?disp.currentId:null)
    if(!target||!nextBuffs[target]||target===id)return null
    if(cardSlotKind(target,buffs)!==disp.slotKind)return null
    refund=salvageValue(target,nextBuffs[target],buffs,true)
    replaced={id:target,stacks:nextBuffs[target]}
    delete nextBuffs[target]
  }
  nextBuffs[id]=(nextBuffs[id]||0)+1
  const curRerolls=Number.isFinite(run.rerolls)?run.rerolls:STARTING_REROLLS
  return {
    buffs:nextBuffs,
    refund,
    replaced,
    mode:disp.mode,
    cash:(run.cash||0)+refund.cash,
    rerolls:curRerolls+refund.rerolls
  }
}

function syncHeroAfterDeckChange(g){
  g.stats=playerStats(g.run)
  for(const h of g.party||[g.hero]){
    if(!h)continue
    if(!h.dead){
      const dHp=g.stats.maxHp-h.maxHp
      h.hp=Math.max(1,Math.min(g.stats.maxHp,h.hp+(dHp>0?dHp:0)))
    }
    h.maxHp=g.stats.maxHp
    if(g.stats.role==='Mage'){
      const dShield=(g.stats.shield||0)-(h.maxShield||0)
      if(dShield>0&&!h.dead)h.shield=Math.min(g.stats.shield,(h.shield||0)+dShield)
      else if(h.shield>(g.stats.shield||0))h.shield=g.stats.shield||0
      h.maxShield=g.stats.shield||0
      const dEng=(g.stats.maxEnergy||100)-(h.maxEnergy||100)
      if(dEng>0&&!h.dead)h.energy=Math.min(g.stats.maxEnergy,(h.energy||0)+dEng)
      else if(h.energy>(g.stats.maxEnergy||100))h.energy=g.stats.maxEnergy||100
      h.maxEnergy=g.stats.maxEnergy||100
    }
  }
}

// Keep mid-floor picks with the live game. Reloading the floor rolls back
// both its XP and its picks together, so a checkpoint cannot farm rewards.
export function beginLevelDraft(g){
  if(!g.run||g.hero?.execution||g.finish==='down'||g.run.offers)return false
  g.rewardLevel??=progress(g.run.xp).level
  if(progress(g.xp).level<=g.rewardLevel)return false
  g.levelDraft=g.rewardLevel+1
  g.run={...g.run,draftRerolls:0,offers:offersFor(g.run,g.levelDraft,0)}
  return true
}
export function takeLevelBuff(g,slot,replaceId=null){
  const id=g.run.offers?.[slot]
  if(!g.levelDraft||!id||(g.run.buffs[id]||0)>=buffs[id].max)return false
  const applied=applyBuffChoice(g.run,id,replaceId)
  if(!applied)return false
  g.run={...g.run,offers:null,draftRerolls:0,buffs:applied.buffs,rerolls:applied.rerolls}
  if(applied.refund.cash>0){
    g.cash=(g.cash||0)+applied.refund.cash
    g.run.cash=g.cash
  }
  syncHeroAfterDeckChange(g)
  g.rewardLevel=g.levelDraft
  g.levelDraft=0
  return true
}

export function rerollDraft(g){
  if(!g?.run?.offers)return false
  const cur=Number.isFinite(g.run.rerolls)?g.run.rerolls:STARTING_REROLLS
  if(cur<=0)return false
  const nextSalt=(g.run.draftRerolls||0)+1
  const nextOffers=offersFor(g.run,g.levelDraft||0,nextSalt)
  if(!nextOffers?.length)return false
  g.run={...g.run,rerolls:cur-1,draftRerolls:nextSalt,offers:nextOffers}
  return true
}

export function scrapDeckCard(g,id){
  if(!g?.run?.buffs?.[id])return null
  const kind=cardSlotKind(id,buffs)
  if(kind==='unlock'||kind==='none')return null
  const stacks=g.run.buffs[id]
  const refund=salvageValue(id,stacks,buffs,false)
  const nextBuffs={...g.run.buffs}
  delete nextBuffs[id]
  const curRerolls=Number.isFinite(g.run.rerolls)?g.run.rerolls:STARTING_REROLLS
  g.cash=(g.cash||0)+refund.cash
  g.run={...g.run,buffs:nextBuffs,cash:g.cash,rerolls:curRerolls+refund.rerolls}
  syncHeroAfterDeckChange(g)
  return refund
}

export function finishFloor(g){
  const r=g.run
  if(r.buffs.read)g.xp+=20
  if(r.buffs.perfect&&!g.tookHit)g.cash+=120
  bank(g)
  r.draftRerolls=0
  r.offers=offersFor(r,0,0)
  r.clear={score:g.score,kills:g.kills,longest:g.longest}
  return r
}
export function advance(run,slot,replaceId=null){
  const id=run.offers?.[slot]
  const skipped=slot==null||run.draftSkipped
  if((!skipped&&(!id||!buffs[id]||(run.buffs[id]||0)>=buffs[id].max||buffs[id]?.modifier&&equippedCoating(run)&&!replaceId))||!run.clear)return null
  const applied=skipped
    ?{buffs:run.buffs,cash:run.cash||0,rerolls:Number.isFinite(run.rerolls)?run.rerolls:STARTING_REROLLS}
    :applyBuffChoice(run,id,replaceId)
  if(!applied)return null
  // Draw each of the seven districts once per circuit without a boundary repeat.
  const visited=run.visited===127?0:run.visited
  const pool=[0,1,2,3,4,5,6].filter(n=>n!==run.level&&!(visited&(1<<n)))
  const level=choose(random(floorSeed(run,0x35c8f77b)),pool)
  const {offers,clear,shop,selected,selectedReplace,draftSkipped,replaceId:savedReplace,drawn,rolls,marketOffers,draftRerolls, ...carry}=run
  const bossReroll=run.floor%5===0?1:0
  return {...carry,seed:run.seed,floor:run.floor+1,level,visited:visited|(1<<level),
    buffs:applied.buffs,offers:null,score:run.clear.score,
    cash:applied.cash,rerolls:applied.rerolls+bossReroll,
    xp:run.xp,stims:run.stims,armor:run.armor,owned:run.owned.slice(),
    longest:run.clear.longest,kills:run.kills+run.clear.kills,guns:run.guns.slice(),equipped:run.equipped}
}
export function playerStats(run){
  const n=run.floor-1,b=run.buffs
  // Flat increases prevent multiplicative runaway. Natural speed gains taper
  // off so that doorways and projectile spacing still matter in long runs.
  const stats=applyClassCardStats(run,rankStats(run,{
    modifier:buffs[equippedCoating(run)]?.modifier??'none',
    maxHp:78+2*n+Math.min(n,12)+7*Math.min(20,b.heart||0),
    speed:4.85+2.01*n/(n+9)+.24*(b.speed||0),
    damage:.9+.012*n+.028*Math.min(n,9)+.05*(b.damage||0)+.1*(b.raw||0),
    rate:1+.026*Math.min(n,9)+.05*(b.rate||0),reload:1+.1*(b.reload||0),
    mag:1+.12*(b.mag||0),armor:.04*(b.armor||0),slide:Math.max(.42,1.02-.07*(b.slide||0)),
    heal:2+(b.heal||0),focus:1+.12*(b.focus||0),crit:.07*(b.crit||0),
    recovery:Math.min(.28,.064+.06*(b.dodge||0)),refund:.10+.03*(b.siphon||0),
    edge:.1*(b.edge||0),tempo:.08*(b.tempo||0),reachBonus:.18*(b.stepIn||0),arcBonus:Math.PI/10*(b.wide||0),
    pierce:b.pierce||0,blastScale:b.shockwave?1.2:1,
    precision:Math.max(.2,1-.1*(b.precision||0)),handling:Math.max(.25,1-.1*(b.handling||0)),
    cold:.12*(b.cold||0),fury:.18*(b.fury||0),rush:.1*(b.rush||0),streak:.1*(b.streak||0)
  }))
  // RoR2 hyperbolic armor mitigation ceiling (capped at 72% so no build hits invincibility).
  stats.mitigation=damageMitigation(stats.armor)
  return stats
}
export function pressure(floor){
  // After 100, raise lethality faster than passive HP. Keep movement and
  // fire density bounded so a planned dodge remains possible in long runs.
  const n=floor-1,over=Math.max(0,floor-100),heat=over/(over+75)
  return {
    heat,extraShots:Math.min(4,Math.ceil(over/25)),
    pursuit:1.5+n/(n+12)+3.6*heat,
    aimError:(.219-.119*n/(n+14))*(1-.92*heat)**2,
    hp:.78+.033*n+.095*Math.max(0,n-9),
    damage:(.95+.038*n+.031*Math.max(0,n-9))*(1+.016*over),
    speed:(1+.45*n/(n+13))*(1+.54*heat),
    bolt:(1.08+.56*n/(n+17))*(1+.40*heat),
    cycle:(1-.30*n/(n+10))/(1+.42*heat),
    windup:(.93-.24*n/(n+14))/(1+.36*heat),
    tier:Math.min(5,1+Math.floor(n/3))
  }
}
const tierPools=Array.from({length:6},(_,t)=>arsenal.filter(w=>w.tier===t))
export function armEnemies(run,foes,difficulty){
  const rng=random(floorSeed(run,0x79eff472))
  for(const p of foes){
    const boss=p.kind==='boss',heavy=p.kind==='heavy',ace=p.kind==='ace'
    const role=roles[p.variant]
    p.maxHp=p.hp=Math.round(p.hp*difficulty.hp*(role?.hp??1)*(boss?(run.floor<=10?.51:.76):1))
    const tier=Math.min(5,difficulty.tier+(boss?2:heavy||ace?1:0))
    p.plating=Math.round(p.maxHp*(role?.armor||0))
    const picks=tierPools[tier].filter(w=>role?.family!=null?w.family===role.family:heavy?w.count>1:boss?w.type==='LMG':
      ace?w.type==='SMG'||w.model===1:run.floor<3?w.model===0||w.type==='Pistol':w.count===1)
    p.gun=choose(rng,picks.length?picks:tierPools[tier]).id
    const w=arsenal[p.gun]
    p.attack=role?.pattern??(boss?'boss':p.kind==='runner'?'rush':heavy?'fan':
      run.floor>=7&&w.type==='LMG'?'sweep':run.floor>=3&&(ace||w.model===1||w.type==='SMG')?'burst':
      run.floor>=5&&w.type==='Assault rifle'?'pair':'single')
  }
}
