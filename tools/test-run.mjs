import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game,clear} from '../src/game.js'
import {Builder} from '../src/build.js'
import {arsenal} from '../src/arsenal.js'
import {floorMap} from '../src/floors.js'
import {gunCost,gunLevel,progress,purchase,STIM_COST,ARMOR_COST,MAX_STIMS,MAX_ARMOR,STIM_HEAL} from '../src/economy.js'
import {newRun,validRun,migrateRun,playerStats,pressure,buffs,beginLevelDraft,takeLevelBuff,offersFor,finishFloor,advance} from '../src/run.js'
import {deckCapacity,deckSummary,pickDisposition} from '../src/deck.js'

test('Level picks freeze floor progress, stack across thresholds and bank separately from the exit',()=>{
  const checkpoint=newRun(83),g=room(checkpoint)
  g.hero.hp=21
  g.xp=149
  assert.equal(beginLevelDraft(g),false)
  g.xp=340
  for(const level of [2,3]){
    assert.ok(beginLevelDraft(g))
    assert.equal(g.levelDraft,level)
    assert.equal(new Set(g.run.offers).size,3)
    assert.equal(takeLevelBuff(g,4),false)
    if(level===2)g.run.offers[0]='heart'
    assert.ok(takeLevelBuff(g,0))
    assert.equal(takeLevelBuff(g,0),false)
    assert.equal(g.hero.maxHp-g.hero.hp,57)
    assert.equal(g.run.floor,1)
  }
  assert.equal(beginLevelDraft(g),false)
  assert.deepEqual(checkpoint,newRun(83))
  const next=advance(finishFloor(g),0)
  assert.equal(next.floor,2)
  assert.equal(Object.values(next.buffs).reduce((a,b)=>a+b),3)
  assert.equal(beginLevelDraft(room(next)),false)
  assert.equal(progress(newRun().xp).level,1)
})
test('Pass-throughs hit one extra target, respect cover and scale with cards and weapon family',()=>{
  function shot(id,roll,stacks=0,cover=false){
    const run=newRun(12),m=new Builder()
    m.bounds(20,25,0,3);m.enemy(0,-2);m.enemy(0,-4);m.enemy(0,-5)
    if(cover)m.block(0,-3,4,.2)
    run.buffs.pierce=stacks
    const g=new Game(m,{run})
    g.hero.gun=id;g.ammo[id]=4;g.rand=()=>.5;g.penetrationRoll=()=>roll
    g.fire()
    assert.ok(g.foes[0].hurt)
    assert.ok(!g.foes[2].hurt)
    return !!g.foes[1].hurt
  }
  assert.equal(shot(6,.15),false)
  assert.equal(shot(6,.15,1),true)
  assert.equal(shot(6,0,0,true),false)
  const heavy=arsenal.findIndex(w=>w.family===5&&w.tier===5)
  assert.equal(shot(heavy,.59),true)
  assert.equal(shot(heavy,.71),false)
})
const roundtrip=r=>JSON.parse(JSON.stringify(r))
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' differs from '+b)
function tick(g,n,action={}){
  for(let i=0;i<n;i++)g.step(1/120,{x:0,z:0,ax:0,az:-8,...action})
}
function room(run,kind='guard'){
  const m=new Builder()
  m.bounds(20,25,0,3);m.enemy(0,-2,kind)
  return new Game(m,{run,blood:false})
}

test('Fresh run starts weak and story equipment, score and easy mode stay separate',()=>{
  const run=newRun(927)
  const g=new Game(floorMap(run),{run,guns:[0,1,2],equipped:2,score:9999,easy:true})
  assert.deepEqual(g.guns,[6])
  assert.equal(g.hero.gun,6)
  assert.equal(g.score,0)
  assert.equal(g.easy,false)
  assert.ok(arsenal[6].interval>arsenal[0].interval&&arsenal[6].power<arsenal[0].power)
  assert.ok(g.hero.hp<100&&g.stats.speed<6&&g.stats.damage<1)
  assert.ok(g.items.every(p=>p.kind==='stim'||p.kind==='ammo'))
  assert.deepEqual([g.cash,g.xp,g.armor,g.stims],[0,0,0,2])
  assert.ok(validRun(run))
  assert.equal(advance(run,0),null)
})

test('Seeded floors, loot rolls and enemy groups replay without rerolls',()=>{
  const run=newRun(7234)
  const a=floorMap(run),b=floorMap(roundtrip(run))
  for(const k of ['start','exit','foes','walls','items','props','lamps'])assert.deepEqual(a[k],b[k])
  assert.notDeepEqual(a.foes,floorMap(newRun(7235)).foes)
  const original=new Game(a,{run})
  original.take({kind:5})
  assert.deepEqual(original.guns,[6])
  const restored=new Game(b,{run:roundtrip(run)})
  assert.deepEqual(restored.items,original.items)
  assert.deepEqual(restored.foes,original.foes)
  assert.equal(restored.hero.gun,original.hero.gun)
})

test('Each district is reachable, with a single boss every fifth floor and an epic choice',()=>{
  let r=newRun(114)
  for(let i=1;i<=15;i++){
    const m=floorMap(r),g=new Game(m,{run:r,blood:false})
    assert.equal(g.foes.filter(p=>p.kind==='boss').length,i%5===0?1:0)
    for(const p of [m.start,m.exit,...m.foes,...m.items]){
      assert.ok(clear(g.map,p.x,p.z,.35))
      assert.ok(g.field.dist[g.field.closest(p)]<30000)
    }
    for(const p of g.foes)g.hit(p,1e6,0)
    if(g.invaded){
      const pilot=g.foes.at(-1)
      assert.ok(pilot.duel.pilot&&!pilot.dead)
      g.time=pilot.deployUntil
      g.hit(pilot,1e6,0)
    }
    Object.assign(g.hero,m.exit)
    tick(g,1)
    assert.equal(g.finish,'won')
    const draft=finishFloor(g)
    if(i%5===0)assert.ok(draft.offers.some(id=>buffs[id].rarity==='epic'))
    const oldKills=r.kills
    r=advance(roundtrip(draft),1)
    assert.equal(r.kills,oldKills+g.foes.length)
    assert.equal(r.score,g.score)
    assert.ok(validRun(r))
  }
})

test('350 draft rounds preserve choices across saves, respect caps and cycle all districts',()=>{
  let run=newRun(0x190affaa),cycle=new Set()
  run.guns.push(7,99);run.owned.push(7,99)
  for(let floor=1;floor<=350;floor++){
    cycle.add(run.level)
    if(floor%7===0){assert.equal(cycle.size,7);cycle=new Set()}
    const draft=finishFloor({...run,run,hero:{gun:run.equipped},kills:10,score:floor*1200,longest:10})
    const saved=roundtrip(draft)
    assert.ok(validRun(saved))
    assert.equal(saved.offers.length,3)
    assert.equal(new Set(saved.offers).size,3)
    assert.deepEqual(saved.offers,offersFor(saved))
    if(floor%5===0)assert.ok(saved.offers.some(id=>buffs[id].rarity==='epic'))
    for(const id of saved.offers)assert.ok((saved.buffs[id]||0)<buffs[id].max)
    assert.equal(advance(saved,3),null)
    const limited=saved.offers.findIndex(id=>Number.isFinite(buffs[id].max))
    const slot=limited<0?floor%3:limited
    const chosen=saved.offers[slot]
    const disp=pickDisposition(saved,chosen,buffs)
    const summaryBefore=deckSummary(saved,buffs)
    const replaceId=disp.needsSwap
      ?(disp.currentId||summaryBefore.active.at(-1)?.id)
      :null
    const next=advance(saved,slot,replaceId)
    assert.deepEqual(next,advance(draft,slot,replaceId))
    const expectedBuffs={...saved.buffs}
    if(replaceId)delete expectedBuffs[replaceId]
    expectedBuffs[chosen]=(expectedBuffs[chosen]||0)+1
    assert.deepEqual(next.buffs,expectedBuffs)
    assert.ok(deckSummary(next,buffs).used<=deckCapacity(next.floor))
    assert.notEqual(next.level,run.level)
    assert.equal(next.floor,floor+1)
    assert.equal(next.kills,floor*10)
    assert.equal(next.offers,null)
    assert.ok(validRun(next))
    run=next
  }
  for(const [id,b] of Object.entries(buffs))if(!b.modifier&&Number.isFinite(b.max)&&run.buffs[id]&&!id.startsWith("key"))assert.ok(run.buffs[id]<=b.max)
  assert.equal(validRun({...run,buffs:{...run.buffs,speed:buffs.speed.max+1}}),false)
})

test('All run weapons can be bought, switched, reloaded and kept after a draft',()=>{
  const run={...newRun(10),floor:10,cash:500000,xp:20000}
  run.buffs={mag:2,reload:3}
  const g=room(run)
  g.foes[0].stun=999
  finishFloor(g)
  run.shop=true;run.selected=2
  for(const w of arsenal){
    assert.ok(purchase(g,String(w.id)))
    assert.equal(g.hero.gun,w.id)
    assert.equal(g.capacity(w.id),Math.ceil(w.cap*1.24-1e-8))
    g.events.length=0
    g.hero.yaw=Math.PI*.5
    g.fire()
    assert.equal(g.ammo[w.id],g.capacity(w.id)-1)
    assert.equal(g.events.filter(e=>e.type==='trace').length,w.count)
    tick(g,1,{reload:true})
    assert.ok(g.hero.reload>0)
    tick(g,Math.ceil(120*w.load/1.3))
    assert.equal(g.ammo[w.id],g.capacity(w.id))
  }
  assert.equal(g.owned.length,arsenal.length)
  assert.equal(g.guns.length,3)
  const balance=g.cash
  assert.ok(purchase(g,'6'))
  assert.ok(purchase(g,'7'))
  assert.deepEqual(g.guns,[7,0,5])
  assert.equal(g.cash,balance)
  tick(g,1,{slot:0})
  assert.equal(g.hero.gun,7)
  tick(g,1,{cycle:-1})
  assert.equal(g.hero.gun,g.guns.at(-1))
  tick(g,1,{slot:1})
  assert.equal(g.hero.gun,0)
  run.equipped=g.hero.gun
  const next=advance(roundtrip(run),2)
  const restored=room(next)
  assert.deepEqual(restored.guns,g.guns)
  assert.equal(restored.owned.length,31)
  assert.equal(restored.hero.gun,0)
})

test('Kills pay once and only completed floors bank earnings. Old saves keep progress',()=>{
  const run=newRun(2),g=room(run,'heavy')
  g.hit(g.foes[0],9999,0)
  g.hit(g.foes[0],9999,0)
  assert.deepEqual([g.cash,g.xp,g.kills],[26,22,1])
  assert.deepEqual([run.cash,run.xp,run.kills],[0,0,0])
  const saved=roundtrip(finishFloor(g))
  const next=advance(saved,0)
  assert.deepEqual([next.cash,next.xp,next.kills],[26,22,1])
  delete saved.cash;delete saved.xp;delete saved.stims;delete saved.armor
  delete saved.owned
  saved.guns=[6,2,4,5];saved.equipped=5;saved.loot=[5]
  assert.ok(validRun(migrateRun(saved)))
  assert.deepEqual(saved.guns,[6,2,5])
  assert.deepEqual(saved.owned,[6,2,4,5])
  assert.deepEqual([saved.cash,saved.xp,saved.stims,saved.armor,saved.equipped],[12,10,2,0,5])
  assert.equal('loot' in saved,false)
})

test('XP thresholds, rising prices, level gates, shop-only purchases and persistence',()=>{
  assert.deepEqual(progress(149),{level:1,into:149,needed:150})
  assert.deepEqual(progress(150),{level:2,into:0,needed:190})
  for(let n=1;n<=100;n++)assert.equal(progress(n*(130+20*n)).level,Math.min(100,n+1))
  for(const a of arsenal)for(const b of arsenal){
    if(a.power*a.count/a.interval>b.power*b.count/b.interval)assert.ok(gunCost(a.id)>=gunCost(b.id))
    if(a.tier>b.tier)assert.ok(gunLevel(a.id)>=gunLevel(b.id))
  }
  const run={...newRun(14),floor:10,cash:9000,xp:0},g=room(run)
  assert.equal(purchase(g,'armor'),false)
  finishFloor(g);run.shop=true;run.selected=1
  assert.equal(purchase(g,'7'),false)
  assert.equal(purchase(g,'-1'),false)
  assert.equal(g.cash,9000)
  g.xp=150
  assert.ok(purchase(g,'7'))
  assert.equal(purchase(g,'7'),false)
  assert.equal(purchase(g,'30'),false)
  assert.ok(purchase(g,'6'))
  assert.ok(purchase(g,'7'))
  assert.equal(g.cash,9000-gunCost(7))
  assert.ok(purchase(g,'stim'));assert.ok(purchase(g,'armor'))
  assert.equal(purchase(g,'stim'),false);assert.equal(purchase(g,'armor'),false)
  assert.ok(validRun(roundtrip(run)))
  assert.equal(validRun({...run,floor:11}),false)
  const next=advance(roundtrip(run),run.selected)
  const restored=room(next)
  assert.deepEqual([restored.hero.gun,restored.stims,restored.armor,restored.cash],
    [7,MAX_STIMS,MAX_ARMOR,9000-gunCost(7)-STIM_COST-ARMOR_COST])
  g.cash=0;g.stims=0
  assert.equal(purchase(g,'stim'),false)
  assert.deepEqual([g.cash,g.stims],[0,0])
})

test('Stims auto-collect on walk-over, cap at three, require health loss to use and armor depletes',()=>{
  const run={...newRun(4),armor:15},g=room(run),h=g.hero
  const p={kind:'stim',x:h.x,z:h.z}
  g.items.push(p)
  tick(g,1,{stim:true})
  // Walking directly over a stim automatically picks it up up to MAX_STIMS=3 without pressing E.
  assert.ok(p.taken);assert.equal(g.stims,MAX_STIMS)
  const spare={kind:'stim',x:h.x,z:h.z,taken:false}
  g.items.push(spare)
  tick(g,1)
  assert.ok(!spare.taken);assert.equal(g.stims,MAX_STIMS)
  g.hit(h,20,0);assert.equal(g.armor,5);assert.equal(h.hp,h.maxHp-10)
  g.inv=0;g.hit(h,45,0);assert.equal(g.armor,0);assert.equal(h.hp,h.maxHp-50)
  tick(g,1,{stim:true})
  // Using one stim drops to 2 and immediately auto-collects the spare on the ground back to 3.
  assert.equal(h.hp,h.maxHp-50+STIM_HEAL);assert.ok(spare.taken);assert.equal(g.stims,MAX_STIMS)
  tick(g,1,{stim:true});assert.equal(h.hp,h.maxHp);assert.equal(g.stims,2)
  const third={kind:'stim',x:h.x+4,z:h.z,taken:false}
  g.take(third);g.take(third);assert.equal(g.stims,3)
})

test('Stacked perks change the simulation including conditional damage and recovery',()=>{
  const run=newRun(31)
  const base=playerStats(run)
  run.buffs=Object.fromEntries(['heart','speed','armor','rate','streak','damage','raw','cold','fury','rush','crit','heal','siphon','slide','dodge','focus'].map(id=>[id,2]))
  const g=room(run,'heavy'),s=g.stats,h=g.hero,e=g.foes[0]
  assert.equal(h.maxHp,base.maxHp+14)
  close(s.speed,base.speed+.48)
  g.hit(h,50,0)
  close(h.hp,h.maxHp-50*(1-s.mitigation))
  assert.ok(s.mitigation>0&&s.mitigation<=0.72)
  h.hp=20;h.vz=s.speed;h.yaw=Math.PI;g.chain=3
  g.rand=()=>0
  e.hp=e.maxHp=1000
  g.fire()
  close(g.cd,arsenal[6].interval/(s.rate+s.streak))
  close(e.maxHp-e.hp,arsenal[6].power*1.25*(base.damage+.30+.24+.36+.2)*1.6)
  const left=e.hp
  h.hp=h.maxHp;h.vz=0;g.rand=()=>.5
  g.fire()
  close(left-e.hp,arsenal[6].power*1.25*(base.damage+.3))
  h.hp=20;g.focus=.3
  g.hit(e,1e6,0)
  assert.equal(h.hp,24)
  close(g.focus,.46)
  const slide=room(roundtrip(run))
  tick(slide,1,{dash:true})
  close(slide.dashCd,base.slide-.14)
  tick(slide,28)
  close(slide.inv,base.recovery+.12)
  tick(slide,120,{focus:true})
  close(slide.focus,1-.68/1.24)
})

test('Late floors increase pressure, unlock new enemy patterns and outscale passive growth',()=>{
  const fresh=newRun(3),late={...newRun(3),floor:20}
  const first=pressure(1),last=pressure(20),base=playerStats(fresh),up=playerStats(late)
  assert.ok(up.maxHp>base.maxHp&&up.speed>base.speed&&up.damage>base.damage)
  assert.ok(last.hp/first.hp>up.damage/base.damage&&last.damage/first.damage>up.maxHp/base.maxHp)
  assert.ok(last.speed>first.speed&&last.bolt>first.bolt&&last.cycle<first.cycle&&last.windup<first.windup)
  const a=room(fresh),b=room(late)
  assert.ok(b.foes[0].hp>a.foes[0].hp)
  assert.ok(arsenal[b.foes[0].gun].tier>arsenal[a.foes[0].gun].tier)
  for(const g of [a,b]){
    const e=g.foes[0]
    e.special=null // Compare base projectiles independently of specialist attacks.
    e.tell=.001
    g.enemy(e,.01)
  }
  assert.ok(b.shots[0].dmg>a.shots[0].dmg)
  const ace=room(late,'ace'),heavy=room(late,'heavy')
  for(const g of [ace,heavy]){g.foes[0].special=null;g.foes[0].tell=.001;g.enemy(g.foes[0],.01)}
  assert.ok(ace.foes[0].sequence?.count>=3)
  assert.ok(heavy.shots.length>=3)
})
