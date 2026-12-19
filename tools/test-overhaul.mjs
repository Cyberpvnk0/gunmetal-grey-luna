import test from 'node:test'
import assert from 'node:assert/strict'
import {Builder} from '../src/build.js'
import {Game} from '../src/game.js'
import {newRun,offersFor,playerStats,buffs} from '../src/run.js'
import {classCards,cardCompatible,weaponTagsFor} from '../src/class-cards.js'
import {chains,isCyclone,strikeFor} from '../src/strikes.js'
import {closePose} from '../src/melee-motion.js'
import {katana} from '../src/katana.js'
import {runGear} from '../src/melee.js'
import {routeProfile} from '../src/ascent-world.js'
import {floorMap} from '../src/floors.js'
import {MAX_STIMS,purchase,STIM_COST} from '../src/economy.js'
import {createInputState} from '../src/input-state.js'
import {clock} from '../src/class-combat.js'
import {Group} from 'three'

function arena(run,enemies=[[0,-2.5]]){
  const m=new Builder()
  m.bounds(36,36,0,0)
  for(const [x,z] of enemies)m.enemy(x,z)
  const g=new Game(m,{run,blood:false})
  g.hero.yaw=Math.PI
  for(const p of g.foes){p.hp=p.maxHp=5000;p.plating=0;p.stun=999}
  return g
}

test('Requirement 1: Dual Saber forward/reverse grip, 10-stage combo (preserving stages 1-4), reset window, and nerfed baseline',()=>{
  // Grip orientation on 3D rigged Dual Sabers (main hand forward, off hand reverse)
  const hips=new Group()
  const k=katana(hips)
  k.update({bladeKind:4,gun:34,swing:0,slashSide:1,swingIndex:0},0)
  const blades=hips.children.filter(c=>c.userData&&'reverseGrip' in c.userData)
  assert.equal(blades.length,2,'Dual Sabers should mount both main and off-hand models')
  assert.equal(blades[0].userData.reverseGrip,false,'Main-hand saber uses standard forward grip')
  assert.equal(blades[1].userData.reverseGrip,true,'Off-hand saber uses reverse grip')
  k.dispose()

  // 10-stage combo sequence preserving Stages 1-4
  assert.equal(chains[4].length,10)
  assert.deepEqual(chains[4].slice(0,4),['mainSlash','offReverseSlash','mainStab','cyclone'])
  assert.equal(isCyclone('cyclone'),true)

  // Nerfed baseline DPS (substantially slower & weaker than old 28.5 dmg / 0.28s)
  const dual=runGear.find(w=>w.melee===4&&w.id===34)
  assert.ok(dual.interval>=.8,'Dual Blades interval should be slowed ~4x')
  assert.ok(dual.power<=20,'Dual Blades baseline damage should be nerfed')

  // Full 10-stage combo progression + 2x clockwise 360° cyclone hits + combo window reset
  const r={...newRun(11,10),guns:[34],owned:[34],equipped:34}
  const g=arena(r,[[0,-1.2],[1.0,0]])
  const h=g.hero,seenMoves=[]
  for(let stage=0;stage<10;stage++){
    g.fire(h)
    seenMoves.push(strikeFor(h))
    const beforeHp=g.foes[1].hp
    // Step through full swing
    for(let t=0;t<90&&h.swing>0;t++)g.step(1/60,{x:0,z:0,ax:0,az:-2})
    if(stage===3){
      // Stage 4 cyclone hits enemies 360° around hero, including the side foe!
      assert.ok(g.foes[1].hp<beforeHp,'Cyclone should strike enemies around 360°')
    }
    g.cd=0
  }
  assert.deepEqual(seenMoves,chains[4])

  // Clockwise 2x 360° spin pose (-4*PI)
  const pose=closePose({},.95,{bladeKind:4,swingIndex:3,slashSide:1,cycloneSpins:2},0,false)
  assert.ok(pose.spin<-Math.PI*3.9,'Cyclone must spin 2x 360° clockwise')

  // Letting combo window expire resets back to Stage 1 (mainSlash)
  g.fire(h)
  assert.equal(strikeFor(h),'mainSlash')
  for(let t=0;t<90&&h.swing>0;t++)g.step(1/60,{x:0,z:0,ax:0,az:-2})
  g.time=h.comboUntil+.5
  g.cd=0
  g.fire(h)
  assert.equal(strikeFor(h),'mainSlash','Combo should reset to stage 1 after combo window expires')
})

test('Requirement 2: Nightmare difficulty is challenging (-25% rebalanced) with PoE2 endgame hordes, elites and leaner supplies',()=>{
  const norm=routeProfile(0,1),nm=routeProfile(2,1)
  assert.ok(nm.hp>=norm.hp*1.50&&nm.hp<=norm.hp*1.65,'Nightmare enemy HP multiplier lowered ~25% (1.55x)')
  assert.ok(nm.damage>=norm.damage*1.55&&nm.damage<=norm.damage*1.70,'Nightmare enemy damage multiplier lowered ~25% (1.60x)')
  assert.ok(nm.cycle>=.74&&nm.cycle<=.82,'Nightmare enemy fire cadence lowered ~25% (.78)')
  assert.ok(nm.density>=1.45,'Nightmare enemy horde density remains high')
  const f1Nm=floorMap({...newRun(99,0),floor:1,route:2})
  assert.ok(f1Nm.foes.some(f=>f.elite),'Nightmare spawns elites from Floor 1')
  // Combined effective combat threat stays clearly tougher than Challenging while ~25% fairer than before
  const threat=(nm.hp*nm.damage*nm.density)/nm.cycle
  assert.ok(threat>=3.5,'Combined Nightmare challenge factor must be >= 3.5x, got '+threat.toFixed(2))

  // Resource pressure: Nightmare shop stim costs 1.35x and Nightmare map spawns denser packs
  const nmRun={...newRun(77,0),floor:5,route:2,cash:1000,stims:0,shop:true,clear:{score:0,kills:0,longest:0}}
  const g=arena(nmRun)
  assert.ok(purchase(g,'stim'))
  assert.equal(1000-g.cash,Math.round(STIM_COST*1.35))

  const mapNorm=floorMap({...newRun(99,0),floor:2,route:0})
  const mapNm=floorMap({...newRun(99,0),floor:2,route:2})
  assert.ok(mapNm.foes.length>mapNorm.foes.length,'Nightmare floor spawns denser enemy packs')
})

test('Requirement 4: At least 100 unique buff cards per class (300+ total) with strict compatibility filtering',()=>{
  const byRole={Gunner:[],Mage:[],Weaver:[]}
  const seenNames=new Set()
  for(const [id,c] of Object.entries(classCards)){
    assert.ok(byRole[c.role],'Valid role for '+id)
    byRole[c.role].push(id)
    assert.ok(!seenNames.has(c.name),'Duplicate card name: '+c.name)
    seenNames.add(c.name)
    assert.ok(['common','uncommon','rare','epic','legendary','mythic'].includes(c.rarity),'Valid rarity for '+id)
  }
  assert.ok(byRole.Gunner.length>=100,'Gunner cards >= 100 (got '+byRole.Gunner.length+')')
  assert.ok(byRole.Mage.length>=100,'Mage cards >= 100 (got '+byRole.Mage.length+')')
  assert.ok(byRole.Weaver.length>=100,'Weaver cards >= 100 (got '+byRole.Weaver.length+')')

  // Strict class compatibility across 150 randomized drafts per class
  const classOps={Gunner:0,Mage:8,Weaver:10}
  const gunOnly=['reload','mag','pierce','focus','siphon']
  for(const [role,op] of Object.entries(classOps)){
    const r=newRun(2026,op)
    const tags=weaponTagsFor(r)
    for(let n=0;n<150;n++){
      const draft=offersFor({...r,floor:1+(n%25)},n)
      assert.equal(draft.length,3)
      assert.equal(new Set(draft).size,3)
      for(const id of draft){
        if(role==='Weaver'){
          assert.ok(!gunOnly.includes(id),'Weaver never offered firearm card '+id)
          assert.ok(!id.startsWith('g_')&&!id.startsWith('m_'),'Weaver never offered Gunner/Mage card '+id)
        }else if(role==='Mage'){
          assert.ok(!gunOnly.includes(id),'Mage never offered firearm card '+id)
          assert.ok(!id.startsWith('g_')&&!id.startsWith('w_'),'Mage never offered Gunner/Weaver card '+id)
        }else{
          assert.ok(!id.startsWith('m_')&&!id.startsWith('w_'),'Gunner never offered Mage/Weaver card '+id)
        }
        if(classCards[id])assert.ok(cardCompatible(id,r,tags),'Offered card must satisfy compatibility: '+id)
      }
    }
  }
})

test('Requirement 5: Mage slower casting, Exosuit Energy pool, alternating hands, manual aiming, travelling bolts & 1-target Satellite',()=>{
  const r=newRun(55,8)
  const g=arena(r,[[0,-4.5],[4.5,-4.5]])
  const h=g.hero
  const starterAug=runGear[h.gun]
  assert.ok(starterAug.interval>=.85,'Mage starter cast speed should be ~3x slower')
  assert.ok(starterAug.energyCost>=14,'Mage augments must have Exosuit Energy cost')
  assert.equal(h.energy,h.maxEnergy)

  // Cast straight ahead manually (aiming at [0, -4.5], NOT auto-locking [4.5, -4.5])
  const side0=h.castSide||1
  g.fire(h,{x:0,z:0,ax:0,az:-4.5})
  assert.ok(!h.lock,'Mage manual casting must never set auto-aim h.lock')
  assert.ok(h.energy<h.maxEnergy,'Casting must consume Exosuit Energy')
  assert.notEqual(h.castSide,side0,'Mage must alternate left/right cast hands')

  // Test travelling spell bolt with Fire Orb (shape 1)
  const orb=runGear.find(w=>w.cast&&w.shape===1)
  r.guns=[orb.id];r.owned=[orb.id];h.gun=orb.id;h.energy=h.maxEnergy;g.cd=0
  g.foes[0].hp=5000
  // Aim AWAY from enemy (yaw = 0 -> +Z) -> projectile misses (manual aiming!)
  h.yaw=0
  g.fire(h,{x:0,z:0,ax:0,az:6})
  assert.ok(g.spellBolts.length>=1,'Orb must spawn a travelling projectile')
  for(let t=0;t<40;t++)g.step(1/60,{x:0,z:0,ax:0,az:6})
  assert.equal(g.foes[0].hp,5000,'Manually aiming away must miss the enemy')

  // Aim AT enemy (yaw = Math.PI -> -Z) -> projectile flies and strikes enemy
  h.yaw=Math.PI;h.energy=h.maxEnergy;g.cd=0
  g.fire(h,{x:0,z:0,ax:0,az:-4.5})
  for(let t=0;t<40;t++)g.step(1/60,{x:0,z:0,ax:0,az:-4.5})
  assert.ok(g.foes[0].hp<5000,'Manually aimed Orb must travel and hit enemy')

  // Low energy blocks casting and regenerates after delay
  h.energy=0;g.cd=0;g.events.length=0
  g.fire(h,{x:0,z:0,ax:0,az:-4.5})
  assert.ok(g.events.some(e=>e.type==='low-energy'),'Depleted energy blocks cast with low-energy feedback')
  clock(g,h,{reload:false},2.0)
  assert.ok(h.energy>20,'Exosuit Energy must regenerate after recharge delay')

  // Satellite (shape 9) starts at 1 target and scales with progression cards
  const sat=runGear.find(w=>w.cast&&w.shape===9)
  assert.equal(sat.baseTargets,1,'Satellite must start at 1 target')
  const gSat=arena({...newRun(55,8),guns:[sat.id],owned:[sat.id],equipped:sat.id},[[0,-3],[1,-3],[-1,-3]])
  gSat.fire(gSat.hero,{x:0,z:0,ax:0,az:-3})
  const hitCount=gSat.foes.filter(p=>p.hp<5000).length
  assert.equal(hitCount,1,'Baseline Satellite hits exactly 1 target')
})

test('Requirement 6: Mage Force Blast and Weaver Slashing Dash have 10-level rare damage cards and scale significantly',()=>{
  assert.equal(buffs.m_force_dmg.rarity,'rare')
  assert.equal(buffs.m_force_dmg.max,10)
  assert.equal(buffs.w_dash_dmg.rarity,'rare')
  assert.equal(buffs.w_dash_dmg.max,10)

  const baseMage=playerStats(newRun(1,8))
  const maxMage=playerStats({...newRun(1,8),buffs:{m_force_dmg:10,m_force_aoe:3,m_force_range:3,m_force_charge:2}})
  assert.ok(maxMage.c.forceDmgScale>baseMage.c.forceDmgScale*3.5,'10-level Force Blast damage card dramatically scales Force Blast')
  assert.ok(maxMage.c.forceRadius>baseMage.c.forceRadius*1.5)
  assert.ok(maxMage.c.forceCharges>=baseMage.c.forceCharges+2)

  const baseWeaver=playerStats(newRun(1,10))
  const maxWeaver=playerStats({...newRun(1,10),buffs:{w_dash_dmg:10,w_dash_dist:3,w_dash_width:3,w_dash_charge:2}})
  assert.ok(maxWeaver.c.dashDmgScale>baseWeaver.c.dashDmgScale*3.5,'10-level Slashing Dash damage card dramatically scales Slashing Dash')
  assert.ok(maxWeaver.c.dashDist>baseWeaver.c.dashDist*1.5)
  assert.ok(maxWeaver.c.dashCharges>=baseWeaver.c.dashCharges+2)
})

test('Requirement 9: Automatic walk-over med stim collection respects MAX_STIMS = 3',()=>{
  const r=newRun(88,0)
  const g=arena(r)
  g.stims=1
  const s1={kind:'stim',x:g.hero.x+.2,z:g.hero.z,taken:false}
  const s2={kind:'stim',x:g.hero.x-.2,z:g.hero.z,taken:false}
  const s3={kind:'stim',x:g.hero.x,z:g.hero.z+.2,taken:false}
  const s4={kind:'stim',x:g.hero.x,z:g.hero.z-.2,taken:false}
  g.items.push(s1,s2,s3,s4)
  // Step WITHOUT take: true
  g.step(1/60,{x:0,z:0,ax:0,az:-2})
  assert.equal(g.stims,MAX_STIMS,'Should auto-collect up to MAX_STIMS=3 without pressing E')
  assert.equal([s1,s2,s3,s4].filter(s=>s.taken).length,2,'Only 2 of 4 stims collected when starting at 1/3')
  assert.equal([s1,s2,s3,s4].filter(s=>!s.taken).length,2,'Excess stims remain on floor when full')
})

test('Requirement 10: Movement input persists continuously across buff card draft open/close without key re-press',()=>{
  const input=createInputState()
  // Player holds W + Shift while playing
  input.keyDown('KeyW',false)
  input.keyDown('ShiftLeft',false)
  let c=input.readControls(true)
  assert.equal(c.z,-1)
  assert.equal(c.sprint,true)

  // Level-up buff draft opens (active = false): movement pauses cleanly, physicalHeld stays intact
  c=input.readControls(false)
  assert.equal(c.z,0)
  assert.equal(c.sprint,false)
  assert.equal(input.has('KeyW'),true)

  // Player selects a buff card and draft closes (active = true) while STILL holding W
  c=input.readControls(true)
  assert.equal(c.z,-1,'Holding W across buff draft must immediately resume forward movement')
  assert.equal(c.sprint,true,'Holding Shift across buff draft must immediately resume sprinting')

  // Releasing W stops movement cleanly
  input.keyUp('KeyW')
  assert.equal(input.readControls(true).z,0)

  // Window blur clears physicalHeld safely so alt-tab never sticks keys
  input.clearAll()
  assert.equal(input.readControls(true).sprint,false)
})
