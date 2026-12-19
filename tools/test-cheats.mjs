import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {floorMap} from '../src/floors.js'
import {newRun,validRun} from '../src/run.js'
import {progress,MAX_STIMS,MAX_ARMOR} from '../src/economy.js'
import {operators} from '../src/ascent-data.js'
import {
  cheatFlags,
  resetCheatFlags,
  xpForLevel,
  setCash,
  addCash,
  setLevel,
  unlockAllWeapons,
  equipCheatWeapon,
  setWeaponGrade,
  toggleWeaponPart,
  unlockAllUpgrades,
  setCardStacks,
  clearAllCards,
  maxClassCards,
  refillHero,
  killAllEnemies,
  buildJumpToFloorRun
} from '../src/cheats.js'

function makeRunGame(role='Weaver'){
  const op=operators.find(o=>o.role===role)||operators[0]
  const run=newRun(123456,op.id)
  return new Game(floorMap(run),{run})
}

test('xpForLevel matches economy progress() across 1..100',()=>{
  for(const lv of [1,2,5,10,25,50,75,99,100]){
    const xp=xpForLevel(lv)
    assert.equal(progress(xp).level,lv,`level ${lv} should invert cleanly`)
  }
  assert.equal(xpForLevel(0),0)
  assert.equal(xpForLevel(999),xpForLevel(100))
})

test('setCash, addCash, and setLevel update run state cleanly without draft spam',()=>{
  resetCheatFlags()
  const g=makeRunGame('Weaver')
  assert.equal(addCash(g,10000),10000)
  assert.equal(g.cash,10000)
  assert.equal(g.run.cash,10000)
  assert.equal(setCash(g,250000),250000)
  assert.equal(g.run.cash,250000)

  assert.equal(setLevel(g,50),50)
  assert.equal(progress(g.xp).level,50)
  assert.equal(g.rewardLevel,50)
  assert.equal(validRun(g.run),true)
})

test('unlockAllWeapons, equipCheatWeapon, and unlockAllUpgrades work and pass validRun',()=>{
  resetCheatFlags()
  const g=makeRunGame('Weaver')
  const count=unlockAllWeapons(g,false)
  assert.ok(count>=10,'should unlock all Weaver weapons')
  assert.equal(equipCheatWeapon(g,121),true,'should equip Cryo Dual Laser Swords')
  assert.equal(g.hero.gun,121)

  const maxed=unlockAllUpgrades(g,false)
  assert.equal(maxed,g.owned.length)
  assert.equal(g.run.grades[121],10)
  assert.equal(g.run.paid[121].length,10)
  assert.equal(g.run.fittings[121].length,3)
  assert.equal(g.stims,MAX_STIMS)
  assert.equal(g.armor,MAX_ARMOR)

  setWeaponGrade(g,121,7)
  assert.equal(g.run.grades[121],7)
  const toggled=toggleWeaponPart(g,121,'relay')
  assert.equal(toggled,true)
  assert.ok(g.run.fittings[121].includes('relay'))
  assert.equal(validRun(g.run),true,'cheated run with maxed/unique weapons must remain valid')

  // Cross-class unlock & equip
  const total=unlockAllWeapons(g,true)
  assert.ok(total>count,'cross-class unlock adds weapons from all roles')
  assert.equal(validRun(g.run),true)
  resetCheatFlags()
})

test('setCardStacks, maxClassCards, and clearAllCards recalculate live hero stats',()=>{
  resetCheatFlags()
  const g=makeRunGame('Weaver')
  const baseHp=g.hero.maxHp
  assert.equal(setCardStacks(g,'heart',5),5)
  assert.ok(g.hero.maxHp>baseHp,'heart stacks should raise maxHp immediately')
  assert.equal(setCardStacks(g,'w_blade_wave',1),1)
  assert.ok(g.stats.c.bladeWave>0)

  const classCount=maxClassCards(g)
  assert.ok(classCount>=20,'should max all Weaver class cards')
  assert.equal(validRun(g.run),true)

  clearAllCards(g)
  assert.equal(Object.keys(g.run.buffs).length,0)
})

test('God Mode blocks all player damage and One-Hit Kill eliminates enemies instantly',()=>{
  resetCheatFlags()
  const g=makeRunGame('Mage')
  const startHp=g.hero.hp
  const startShield=g.hero.shield
  cheatFlags.godMode=true
  const foe=g.foes[0]
  g.hit(g.hero,999,0,foe)
  assert.equal(g.hero.hp,startHp,'God Mode must prevent HP loss')
  assert.equal(g.hero.shield,startShield,'God Mode must prevent shield loss')
  assert.equal(g.hero.dead,false)

  cheatFlags.oneHitKill=true
  foe.hp=5000
  foe.plating=500
  g.hit(foe,1,0,g.hero)
  assert.equal(foe.dead,true,'One-Hit Kill must kill target immediately')

  const killed=killAllEnemies(g)
  assert.ok(killed>=0)
  assert.equal(g.foes.every(f=>f.dead),true)
  resetCheatFlags()
})

test('buildJumpToFloorRun creates valid Floor 100 snapshot and refillHero restores pools',()=>{
  resetCheatFlags()
  const g=makeRunGame('Weaver')
  addCash(g,50000)
  setLevel(g,100)
  g.hero.hp=10
  refillHero(g)
  assert.equal(g.hero.hp,g.hero.maxHp)

  const f100=buildJumpToFloorRun(g,100,2)
  assert.equal(f100.floor,100)
  assert.equal(f100.level,2)
  assert.equal(f100.cash,50000)
  assert.equal(validRun(f100),true)

  const g100=new Game(floorMap(f100),{run:f100})
  assert.equal(g100.run.floor,100)
  assert.equal(g100.cash,50000)
})
