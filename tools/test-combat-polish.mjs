import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {chains,isSpinAttack,isDualStrike} from '../src/strikes.js'
import {closePose} from '../src/melee-motion.js'
import {createInputState} from '../src/input-state.js'
import {Builder} from '../src/build.js'
import {Game} from '../src/game.js'
import {newRun} from '../src/run.js'
import {runGear} from '../src/melee.js'
import {meleeAcousticProfile} from '../src/sound.js'
import {groups as reactionGroups} from '../src/reactions.js'

function bladeTip(pose,len=1.32){
  const e=new T.Euler(pose.pitch||0,pose.yaw||0,pose.roll||0,'YXZ')
  const q=new T.Quaternion().setFromEuler(e)
  const flip=pose.gripFlip??(pose.reverseGrip?1:0)
  if(flip>1e-4)q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),flip*Math.PI))
  const dir=new T.Vector3(0,0,1).applyQuaternion(q)
  return {
    origin:new T.Vector3(pose.x,pose.y,pose.z),
    dir,
    tip:new T.Vector3(pose.x+dir.x*len,pose.y+dir.y*len,pose.z+dir.z*len)
  }
}

test('Combat Polish: Natural Dual Saber forward/reverse stance has zero torso clipping and visible 3D slash ribbons',()=>{
  const idleActor={bladeKind:4,gun:34,swing:0,swingIndex:0,slashSide:1}
  const rightIdle=closePose({},1,idleActor,0,false)
  const leftIdle=closePose({},1,idleActor,0,true)

  assert.equal(rightIdle.gripFlip,0,'Main-hand saber uses standard forward grip')
  assert.equal(leftIdle.gripFlip,1,'Off-hand saber uses reverse grip')

  // Verify geometric torso clearance along the ENTIRE length of BOTH sabers
  const rightGeo=bladeTip(rightIdle)
  const leftGeo=bladeTip(leftIdle)
  for(const frac of [0,.2,.4,.6,.8,1]){
    const rx=rightGeo.origin.x+rightGeo.dir.x*1.32*frac
    const lx=leftGeo.origin.x+leftGeo.dir.x*1.32*frac
    assert.ok(rx<-.24,`Right forward saber must stay cleanly outside torso at frac=${frac} (x=${rx.toFixed(3)})`)
    assert.ok(lx>.28,`Left reverse saber must stay cleanly outside torso at frac=${frac} (x=${lx.toFixed(3)})`)
  }
  assert.ok(rightGeo.dir.z>0.5,'Main-hand forward saber points forward ready to strike')
  assert.ok(leftGeo.dir.x>0,'Left reverse-grip blade angles outward away from spine')
})

test('Combat Polish: 3D weapon slash ribbons have visible non-zero vertex alphas (no invisible smooth bug)',async()=>{
  const {katana}=await import('../src/katana.js')
  const hips=new T.Group()
  const k=katana(hips)
  const p={bladeKind:4,gun:121,swing:.6,swingIndex:3,slashSide:1,cycloneSpins:2}
  k.update(p,0)
  k.fit(new T.Quaternion())
  const ribbons=hips.children.filter(c=>c.name==='Afterimage')
  assert.ok(ribbons.length>=2,'Cyclone should render twin 3D ribbons for both Dual Laser Swords')
  for(const r of ribbons){
    assert.equal(r.visible,true,'Slash ribbon must be visible mid-swing')
    const colors=r.geometry.attributes.color.array
    let maxAlpha=0
    for(let i=3;i<colors.length;i+=4)if(colors[i]>maxAlpha)maxAlpha=colors[i]
    assert.ok(maxAlpha>.8,`3D ribbon vertex alpha must be brightly visible (got ${maxAlpha})`)
  }
  k.dispose()
})

test('Combat Polish: Projected Blade Wave is a 20-tier Epic card scaling from very low (4%) to medium (42%) with bounded support interactions',async()=>{
  const {spawnBladeWave,applyCardEffectsOnHit}=await import('../src/class-combat.js')
  const {classCards,cardCompatible}=await import('../src/class-cards.js')
  const {playerStats}=await import('../src/run.js')

  const bwCard=classCards.w_blade_wave
  assert.equal(bwCard.rarity,'epic','Projected Blade Wave must be an Epic card')
  assert.equal(bwCard.max,20,'Projected Blade Wave must have 20 upgrade tiers')

  // Support cards must strictly require w_blade_wave and never grant standalone early blade waves
  const baseRun={...newRun(7,10),floor:5,guns:[121],owned:[121],equipped:121,buffs:{}}
  assert.equal(cardCompatible('w_wave_split',baseRun),false,'Forking Blade Waves requires w_blade_wave')
  assert.equal(cardCompatible('w_wave_ricochet',baseRun),false,'Ricochet Blade Waves requires w_blade_wave')
  assert.equal(cardCompatible('w_epic_waves',baseRun),false,'Fanned Blade-Wave requires w_blade_wave')
  assert.equal(cardCompatible('w_leg_waves',baseRun),false,'Sword-Saint Projections requires w_blade_wave')
  assert.equal(playerStats({...baseRun,buffs:{w_epic_stab:1,w_myt_eclipse:1}}).c.bladeWave,0,'Other cards never unlock free standalone blade waves')

  // LV 1 = very low (4%) -> LV 20 = medium (42%) -> maxed with Legendary/Mythic capped <= 52%
  const stLv1=playerStats({...baseRun,buffs:{w_blade_wave:1}})
  const stLv10=playerStats({...baseRun,buffs:{w_blade_wave:10}})
  const stLv20=playerStats({...baseRun,buffs:{w_blade_wave:20}})
  const stMaxAll=playerStats({...baseRun,buffs:{w_blade_wave:20,w_epic_waves:1,w_leg_waves:1,w_myt_eclipse:1}})
  assert.ok(Math.abs(stLv1.c.bladeWave-.04)<1e-6,`LV 1 wave must deal 4% damage (got ${stLv1.c.bladeWave})`)
  assert.ok(Math.abs(stLv10.c.bladeWave-.22)<1e-6,`LV 10 wave must deal 22% damage (got ${stLv10.c.bladeWave})`)
  assert.ok(Math.abs(stLv20.c.bladeWave-.42)<1e-6,`LV 20 wave must deal 42% damage (got ${stLv20.c.bladeWave})`)
  assert.ok(stMaxAll.c.bladeWave<=.52+1e-6,`Even fully stacked endgame waves must be capped <= 52% (got ${stMaxAll.c.bladeWave})`)

  // Verify live wave spawn & support card anti-cascade behavior (no melee chain/explosion/execute procs on waves)
  const map=new Builder()
  map.bounds(24,24,0,0)
  map.enemy(0,-3)
  map.enemy(1.5,-3)

  const rLv1={...baseRun,buffs:{w_blade_wave:1,w_wave_ricochet:2,w_wave_split:2,w_epic_thunder:1,w_epic_executioner:1}}
  const gLv1=new Game(map,{run:rLv1,blood:false})
  spawnBladeWave(gLv1,gLv1.hero,Math.PI,100*gLv1.stats.c.bladeWave,0x66e8ff,6.4,false)
  assert.equal(gLv1.spellBolts.length,1,'LV 1 spawns 1 wave')
  assert.ok(gLv1.spellBolts[0].power<=5,'LV 1 wave deals minimal chip damage')
  assert.equal(gLv1.spellBolts[0].pierce,0,'LV 1 wave does not pierce')
  assert.ok(gLv1.spellBolts[0].maxDist<=3.6,'LV 1 wave has short reach')

  // Blade wave hit must NOT trigger chain lightning onto nearby enemy
  const hpNeighbor0=gLv1.foes[1].hp
  applyCardEffectsOnHit(gLv1,gLv1.hero,gLv1.foes[0],4,Math.PI,true,false,true)
  assert.equal(gLv1.foes[1].hp,hpNeighbor0,'Blade wave hits must never trigger melee chain-lightning cascades')

  const rLv20={...baseRun,floor:120,buffs:{w_blade_wave:20,w_epic_waves:1,w_leg_waves:1,w_wave_ricochet:2}}
  const gLv20=new Game(map,{run:rLv20,blood:false})
  spawnBladeWave(gLv20,gLv20.hero,Math.PI,100*gLv20.stats.c.bladeWave,0x66e8ff,6.4,false)
  assert.ok(gLv20.spellBolts.length>=2&&gLv20.spellBolts.length<=3,'LV 20 + Fanned spawns 2-3 bounded waves')
  assert.ok(gLv20.spellBolts[0].power>gLv1.spellBolts[0].power*5,'LV 20 wave scales meaningfully stronger into endgame')
  assert.ok(gLv20.spellBolts[0].ricochet<=2,'Wall bounces stay strictly capped <= 2')
})

test('Combat Polish: Eclipse Twins are red laser swords with crimson aura and blacked-out vicious hilt',async()=>{
  const {closeModel}=await import('../src/close-art.js')
  const eclipse=runGear[201]
  assert.equal(eclipse.name,'Eclipse Twins')
  assert.equal(eclipse.tint,0xff1a2b,'Eclipse Twins must use crimson-red tint')
  const mesh=closeModel(4,eclipse)
  const aura=mesh.children.find(c=>c.name==='Laser aura')
  assert.ok(aura,'Eclipse Twins must include luminous laser aura')
  assert.ok(aura.material.uniforms.uOuter.value.x>.9&&aura.material.uniforms.uOuter.value.z<.15,'Eclipse Twins laser aura must be crimson red, not blue')
  // Verify dark blacked-out obsidian hilt vertices exist alongside crimson accents
  const colors=mesh.geometry.attributes.color.array
  let darkVerts=0,crimsonVerts=0
  for(let i=0;i<colors.length;i+=3){
    const r=colors[i],g=colors[i+1],b=colors[i+2]
    if(r<.08&&g<.08&&b<.08)darkVerts++
    if(r>.75&&g<.12&&b<.18)crimsonVerts++
  }
  assert.ok(darkVerts>100,'Eclipse Twins hilt must feature blacked-out obsidian geometry')
  assert.ok(crimsonVerts>40,'Eclipse Twins hilt must feature glowing crimson vents/accents')
})

test('Combat Polish: Floor 150 spawns PoE2-style endgame hordes with bounded top-end enemy fire rate',async()=>{
  const {floorMap}=await import('../src/floors.js')
  const {pressure}=await import('../src/run.js')
  const map150Norm=floorMap({...newRun(42,10),floor:150,route:0})
  const map150Nm=floorMap({...newRun(42,10),floor:150,route:2})
  assert.ok(map150Norm.foes.length>=75,`Floor 150 Normal should spawn dense PoE2 hordes (got ${map150Norm.foes.length})`)
  assert.ok(map150Nm.foes.length>=95,`Floor 150 Nightmare should spawn massive PoE2 hordes (got ${map150Nm.foes.length})`)
  // Top-end fire rate cycle on Floor 150 must be bounded (~25% slower than old 0.495)
  const p150=pressure(150)
  assert.ok(p150.cycle>=.58,`Floor 150 cycle must be softened by ~25% on top end (got ${p150.cycle.toFixed(3)})`)
  assert.ok(p150.windup>=.60,`Floor 150 windup must stay human-readable (got ${p150.windup.toFixed(3)})`)
})

test('Combat Polish: All 6 melee weapon classes chain through 10 unique attacks',()=>{
  for(let kind=1;kind<=6;kind++){
    assert.equal(chains[kind].length,10,`Weapon class ${kind} must have 10 combo attacks`)
    assert.equal(new Set(chains[kind]).size,10,`Weapon class ${kind} must have 10 unique attacks`)
  }
  assert.equal(isSpinAttack('cyclone'),true)
  assert.equal(isSpinAttack('spinCleave'),true)
  assert.equal(isDualStrike('xCross'),true)
  assert.equal(isDualStrike('twinFlurry'),true)
  assert.equal(isDualStrike('twinFinisher'),true)
})

test('Combat Polish: Melee blocking bound to V hold while R stays strictly for Quick Counter / Reload and Alt is unbound',()=>{
  const input=createInputState()

  // Holding R must NOT activate melee guard (R is Quick Counter / Reload only)
  input.keyDown('KeyR',false)
  let c=input.readControls(true)
  assert.equal(c.guard,false,'KeyR must never activate melee blocking')
  assert.equal(input.has('KeyR'),true,'KeyR remains tracked for Reload / Quick Counter')
  input.keyUp('KeyR')

  // Holding AltLeft or AltRight must NOT activate melee guard (avoids browser/OS shortcut conflict)
  input.keyDown('AltLeft',false)
  assert.equal(input.readControls(true).guard,false,'AltLeft must not activate melee blocking')
  input.keyUp('AltLeft')
  input.keyDown('AltRight',false)
  assert.equal(input.readControls(true).guard,false,'AltRight must not activate melee blocking')
  input.keyUp('AltRight')

  // Holding KeyV activates melee guard cleanly
  input.keyDown('KeyV',false)
  c=input.readControls(true)
  assert.equal(c.guard,true,'KeyV hold activates melee blocking')
  input.keyUp('KeyV')
  assert.equal(input.readControls(true).guard,false,'Releasing KeyV immediately drops melee block')
})

test('Combat Polish: Exhaustive 3D zero self-clipping check across ALL melee weapon classes, ALL 10 combos, idle, guard, and finishers',()=>{
  const bladeLens={1:.52,3:.90,4:1.34,5:1.31,6:1.36}
  const weaponFor={1:31,3:33,4:121,5:35,6:36}
  const pose={}

  function segmentMinDistToPoint(ox,oz,dx,dz,len,px,pz){
    const len2=dx*dx+dz*dz
    let s=0
    if(len2>1e-6)s=Math.max(0,Math.min(len,-((ox-px)*dx+(oz-pz)*dz)/len2))
    return Math.hypot(ox+dx*s-px,oz+dz*s-pz)
  }

  function checkPose(actor,t,left,label){
    const k=actor.bladeKind
    const len=bladeLens[k]
    closePose(pose,t,actor,0,left)
    const geo=bladeTip(pose,len)
    // Torso center (0, 0) and leaning chest center (0, 0.10 * max(0, lean))
    const chestZ=Math.max(0,(pose.lean||0))*.34
    const dTorso=segmentMinDistToPoint(geo.origin.x,geo.origin.z,geo.dir.x,geo.dir.z,len,0,0)
    const dChest=segmentMinDistToPoint(geo.origin.x,geo.origin.z,geo.dir.x,geo.dir.z,len,0,chestZ)
    assert.ok(dTorso>=.25,`${label}: blade clips torso (minDist=${dTorso.toFixed(3)}, grip=[${pose.x.toFixed(2)},${pose.z.toFixed(2)}], yaw=${pose.yaw.toFixed(2)}, flip=${pose.gripFlip})`)
    assert.ok(dChest>=.22,`${label}: blade clips leaning chest (minDist=${dChest.toFixed(3)}, chestZ=${chestZ.toFixed(2)}, grip=[${pose.x.toFixed(2)},${pose.z.toFixed(2)}], yaw=${pose.yaw.toFixed(2)}, flip=${pose.gripFlip})`)
    return geo
  }

  for(const k of [1,3,4,5,6]){
    const hands=k===4?[false,true]:[false]
    // 1. Idle stance
    for(const left of hands){
      checkPose({bladeKind:k,gun:weaponFor[k],swing:0,swingIndex:0,slashSide:1},0,left,`idle k=${k} left=${left}`)
    }
    // 2. Defensive Guard (Hold V) + Deflection snap
    for(const deflect of [0,.3,.7,1]){
      for(const left of hands){
        checkPose({bladeKind:k,gun:weaponFor[k],swing:0,swingIndex:0,slashSide:1,guardBlend:1,deflect,deflectSide:1},0,left,`guard k=${k} def=${deflect} left=${left}`)
      }
    }
    // 3. All 10 combo attacks across 51 animation frames (t = 0..1)
    for(let idx=0;idx<10;idx++){
      const move=chains[k][idx]
      for(const slashSide of [1,-1]){
        const actor={bladeKind:k,gun:weaponFor[k],swing:.5,swingIndex:idx,slashSide,cycloneSpins:2}
        for(let step=0;step<=50;step++){
          const t=step/50
          for(const left of hands){
            const geo=checkPose(actor,t,left,`k=${k} idx=${idx}(${move}) side=${slashSide} t=${t.toFixed(2)} left=${left}`)
            // At active contact frame (t = 0.34), active blade must extend outward/forward toward enemies
            if(step===17&&move!=='kick'&&move!=='roundhouse'&&move!=='highKick'){
              const isActive=k!==4||isDualStrike(move)||
                (left&&(move==='offReverseSlash'||move==='reverseSweep'))||
                (!left&&(move==='mainSlash'||move==='mainStab'||move==='risingFlip'))
              if(isActive){
                const tipDist=Math.hypot(geo.tip.x,geo.tip.z)
                assert.ok(tipDist>=bladeLens[k]*.75,`k=${k} ${move} left=${left} must extend fully outward at contact (tipDist=${tipDist.toFixed(2)})`)
                if(!isSpinAttack(move)){
                  assert.ok(geo.tip.z>0.25,`k=${k} ${move} left=${left} must extend forward toward enemies at contact (tipZ=${geo.tip.z.toFixed(2)})`)
                }
              }
            }
          }
        }
      }
    }
    // 4. Finishers (finisher = 1..3) and Counter moves across all phases
    for(const fin of [1,2,3]){
      const actor={bladeKind:k,gun:weaponFor[k],swing:.5,swingIndex:0,slashSide:1,finisher:fin}
      for(let step=0;step<=25;step++){
        const t=step/25
        for(const left of hands)checkPose(actor,t,left,`fin=${fin} k=${k} t=${t.toFixed(2)} left=${left}`)
      }
    }
    const counterActor={bladeKind:k,gun:weaponFor[k],swing:.5,swingIndex:0,slashSide:1,counterMove:1}
    for(let step=0;step<=25;step++){
      const t=step/25
      for(const left of hands)checkPose(counterActor,t,left,`counter k=${k} t=${t.toFixed(2)} left=${left}`)
    }
  }
})

test('Combat Polish: Directional melee blocking blocks frontal attacks, bypasses rear flanks, and handles heavy guard breaks',()=>{
  const map=new Builder()
  map.bounds(24,24,0,0)
  map.enemy(0,-2)
  const run={...newRun(42,10),guns:[34],owned:[34],equipped:34}
  const g=new Game(map,{run,blood:false})
  const h=g.hero
  // Aim north (-Z, yaw = PI) while holding V guard
  const guardPad={x:0,z:0,ax:0,az:-3,guard:true}
  g.player(.02,guardPad)
  assert.equal(h.guarding,true)

  const hp0=h.hp
  // Frontal attack coming from -Z moving +Z (yaw = 0 -> impact = PI matches h.yaw = PI)
  g.hit(h,18,0,{kind:'runner',brawl:1})
  assert.equal(h.hp,hp0,'Frontal melee strike must be fully blocked')
  assert.ok(h.guardCharge<1,'Blocking drains guard meter')

  // Rear attack coming from +Z moving -Z (yaw = PI -> impact = 0 is directly behind hero)
  g.hit(h,18,Math.PI,{kind:'runner',brawl:1})
  assert.ok(h.hp<hp0,'Rear flank attack from behind must bypass frontal guard')
})

test('Combat Polish: Material-distinct melee acoustic profiles & ~2x boosted enemy death vocals',()=>{
  const dualLaser=runGear.find(w=>w.melee===4&&w.shape===9)
  const singleLaser=runGear.find(w=>w.melee===6)
  const tradDual=runGear.find(w=>w.melee===4&&w.shape!==9&&!w.unique)
  const katanaW=runGear.find(w=>w.melee===5&&!w.unique)
  const macheteW=runGear.find(w=>w.melee===3)
  const knucklesW=runGear.find(w=>w.melee===2)

  assert.equal(meleeAcousticProfile(dualLaser,4),'energy','Dual Laser Swords must use plasma/energy acoustic profile & hum')
  assert.equal(meleeAcousticProfile(singleLaser,6),'energy','Single Laser Sword must use energy acoustic profile')
  assert.equal(meleeAcousticProfile(tradDual,4),'steel','Traditional Dual Blades must use steel acoustic profile')
  assert.equal(meleeAcousticProfile(katanaW,5),'steel','Katana must use steel acoustic profile')
  assert.equal(meleeAcousticProfile(macheteW,3),'heavy','Heavy cleaver/machete must use heavy acoustic profile')
  assert.equal(meleeAcousticProfile(knucklesW,2),'blunt','Brass knuckles must use blunt acoustic profile')

  // Enemy vocal death gain groups should be ~2x original (.30, .25, .21 -> >= .55, .45, .38)
  assert.ok(reactionGroups[0].gain>=.55,'Grunt death vocal gain boosted ~2x')
  assert.ok(reactionGroups[1].gain>=.45,'Yell death vocal gain boosted ~2x')
  assert.ok(reactionGroups[2].gain>=.38,'Cry death vocal gain boosted ~2x')
})
