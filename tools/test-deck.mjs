import {test} from 'node:test'
import assert from 'node:assert/strict'
import {
  BASE_DECK_SLOTS,
  MAX_DECK_SLOTS,
  STARTING_REROLLS,
  MAX_DAMAGE_MITIGATION,
  deckCapacity,
  slotUnlockFloor,
  nextUnlockFloor,
  cardSlotKind,
  deckSummary,
  pickDisposition,
  salvageValue,
  damageMitigation,
  resolveProjectileBudget,
  capLifesteal
} from '../src/deck.js'
import {
  buffs,
  newRun,
  playerStats,
  finishFloor,
  advance,
  rerollDraft,
  scrapDeckCard,
  beginLevelDraft,
  takeLevelBuff
} from '../src/run.js'
import {pveStats} from '../src/weapon-stats.js'

test('Deck capacity starts at 10 slots and unlocks +2 every 5 rooms up to 20',()=>{
  assert.equal(BASE_DECK_SLOTS,10)
  assert.equal(MAX_DECK_SLOTS,20)
  assert.equal(deckCapacity(1),10)
  assert.equal(deckCapacity(5),10)
  assert.equal(deckCapacity(6),12)
  assert.equal(deckCapacity(10),12)
  assert.equal(deckCapacity(11),14)
  assert.equal(deckCapacity(16),16)
  assert.equal(deckCapacity(21),18)
  assert.equal(deckCapacity(26),20)
  assert.equal(deckCapacity(150),20)

  assert.equal(slotUnlockFloor(0),1)
  assert.equal(slotUnlockFloor(9),1)
  assert.equal(slotUnlockFloor(10),6)
  assert.equal(slotUnlockFloor(11),6)
  assert.equal(slotUnlockFloor(12),11)
  assert.equal(slotUnlockFloor(18),26)
  assert.equal(slotUnlockFloor(19),26)

  assert.equal(nextUnlockFloor(1),6)
  assert.equal(nextUnlockFloor(5),6)
  assert.equal(nextUnlockFloor(6),11)
  assert.equal(nextUnlockFloor(25),26)
  assert.equal(nextUnlockFloor(26),null)
})

test('Mythic Keystones, Weapon Coatings, and Unique Unlocks do not consume the 20 active deck slots',()=>{
  const run=newRun(42)
  const keystoneId=Object.keys(buffs).find(id=>cardSlotKind(id,buffs)==='keystone')
  const coatingId=Object.keys(buffs).find(id=>cardSlotKind(id,buffs)==='coating')
  assert.ok(keystoneId,'Expected at least one Mythic Keystone')
  assert.ok(coatingId,'Expected at least one Weapon Coating')

  run.buffs={
    damage:2,speed:1,rate:1,
    [keystoneId]:1,
    [coatingId]:1,
    keyGunner:1
  }
  const s=deckSummary(run,buffs)
  assert.equal(s.used,3)
  assert.equal(s.open,7)
  assert.equal(s.keystone?.id,keystoneId)
  assert.equal(s.coating?.id,coatingId)
  assert.equal(s.unlocks.length,1)
})

test('Full 10-slot deck blocks free equip of new cards, allows in-place duplicate upgrades, and swaps with Salvage refund',()=>{
  const run=newRun(77)
  const starter10=['damage','speed','rate','reload','mag','slide','armor','focus','crit','heal']
  for(const id of starter10)run.buffs[id]=1
  const s=deckSummary(run,buffs)
  assert.equal(s.used,10)
  assert.equal(s.full,true)

  // Duplicate owned card upgrades in place without requiring a swap
  const dupDisp=pickDisposition(run,'damage',buffs)
  assert.equal(dupDisp.mode,'upgrade')
  assert.equal(dupDisp.needsSwap,false)

  // Brand-new deck card requires a swap
  const newDisp=pickDisposition(run,'fury',buffs)
  assert.equal(newDisp.mode,'swap')
  assert.equal(newDisp.needsSwap,true)

  // Advance without replaceId fails when full; passing replaceId succeeds and refunds Cash + Rerolls
  run.offers=['fury','damage','cold']
  run.clear={score:500,kills:8,longest:4}
  assert.equal(advance(run,0),null)

  const expectedRefund=salvageValue('heal',1,buffs,true)
  assert.ok(expectedRefund.cash>0)
  assert.ok(expectedRefund.rerolls>=1)

  const next=advance(run,0,'heal')
  assert.ok(next)
  assert.equal(next.buffs.fury,1)
  assert.equal(next.buffs.heal,undefined)
  assert.equal(deckSummary(next,buffs).used,10)
  assert.equal(next.cash,run.cash+expectedRefund.cash)
  assert.equal(next.rerolls,STARTING_REROLLS+expectedRefund.rerolls)
})

test('Boss clears every 5 floors award +1 Reroll Token and rerollDraft cycles offers deterministically',()=>{
  const run={...newRun(99),floor:5,rerolls:2}
  const g={...run,run,cash:100,xp:0,score:1000,kills:10,longest:5,hero:{gun:run.equipped,hp:80,maxHp:80}}
  finishFloor(g)
  const firstOffers=g.run.offers.slice()
  assert.equal(rerollDraft(g),true)
  assert.equal(g.run.rerolls,1)
  assert.equal(g.run.offers.length,3)
  assert.notDeepEqual(g.run.offers,firstOffers)

  // Advancing from floor 5 grants +1 boss reroll (1 -> 2)
  const next=advance(g.run,0)
  assert.equal(next.floor,6)
  assert.equal(next.rerolls,2)
  assert.equal(deckCapacity(next.floor),12)
})

test('scrapDeckCard removes card, refunds Cash and Rerolls, and updates hero stats',()=>{
  const run=newRun(55)
  run.buffs={heart:3,armor:2}
  const g={
    run,cash:0,
    stats:playerStats(run),
    hero:{hp:99,maxHp:99,dead:false}
  }
  const beforeMax=g.stats.maxHp
  const refund=scrapDeckCard(g,'heart')
  assert.ok(refund&&refund.cash>0)
  assert.equal(g.run.buffs.heart,undefined)
  assert.equal(g.cash,refund.cash)
  assert.ok(g.stats.maxHp<beforeMax)
  assert.equal(g.hero.maxHp,g.stats.maxHp)
})

test('RoR2 / PoE2 math guardrails: hyperbolic mitigation cap, projectile overflow conversion, lifesteal cap',()=>{
  assert.equal(damageMitigation(0),0)
  assert.ok(damageMitigation(0.24)>0.30&&damageMitigation(0.24)<0.40)
  assert.ok(damageMitigation(1.0)<MAX_DAMAGE_MITIGATION)
  assert.equal(damageMitigation(100),MAX_DAMAGE_MITIGATION)

  const run=newRun(33)
  run.buffs={armor:6,slide:5,dodge:3}
  const st=playerStats(run)
  assert.ok(st.mitigation<=MAX_DAMAGE_MITIGATION)
  assert.ok(st.slide>=0.42)
  assert.ok(st.recovery<=0.28)

  // Projectile budget converts overflow projectiles into damage multiplier
  const over=resolveProjectileBudget(1,12,8,0.12)
  assert.equal(over.count,8)
  assert.equal(over.overflow,5)
  assert.ok(Math.abs(over.damageMult-1.60)<1e-9)

  // Gunner pveStats enforces projectile cap & overflow power boost
  const stackedStats={damage:1,rate:1,c:{extraProj:12}}
  const baseGun=pveStats(6,{stats:{damage:1,rate:1,c:{extraProj:0}}})
  const cappedGun=pveStats(6,{stats:stackedStats})
  assert.equal(cappedGun.count,8)
  assert.ok(cappedGun.power>baseGun.power*1.5)

  // Per-second lifesteal ceiling (28% max HP/s)
  const hero={maxHp:100}
  assert.equal(capLifesteal(hero,1.2,20),20)
  assert.ok(Math.abs(capLifesteal(hero,1.5,20)-8)<1e-9)
  assert.equal(capLifesteal(hero,1.9,10),0)
  // Next second window resets budget
  assert.equal(capLifesteal(hero,2.05,15),15)
})

test('Mid-floor level draft supports full-deck swap cleanly',()=>{
  const run=newRun(123)
  for(const id of ['damage','speed','rate','reload','mag','slide','armor','focus','crit','heal']){
    run.buffs[id]=1
  }
  const g={
    run,xp:300,cash:0,
    stats:playerStats(run),
    hero:{hp:80,maxHp:80,dead:false}
  }
  assert.equal(beginLevelDraft(g),true)
  g.run.offers[0]='fury'
  assert.equal(takeLevelBuff(g,0),false)
  assert.equal(takeLevelBuff(g,0,'heal'),true)
  assert.equal(g.run.buffs.fury,1)
  assert.equal(g.run.buffs.heal,undefined)
  assert.ok(g.cash>0)
})
