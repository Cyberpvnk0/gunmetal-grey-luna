import {angle,distance,sees,wallDist,clear} from './game.js'
import {pveStats} from './weapon-stats.js'
import {coatHit} from './coatings.js'
import {pulse} from './ascent-cards.js'
import {resolveProjectileBudget,capLifesteal} from './deck.js'

export function maxChargesFor(g,h){
  const c=g.stats?.c
  const base=2
  const bonus=h?.bladeKind?(c?.dashCharges||0):(c?.forceCharges||0)
  return Math.min(6,base+bonus)
}

export function suit(g,h){
  h.maxShield=g.stats.shield||0
  h.shield=h.maxShield
  h.maxEnergy=g.stats.maxEnergy||100
  h.energy=h.maxEnergy
  h.energyDelay=0
  h.energyLow=0
  h.shieldDelay=0
  h.maxCharges=maxChargesFor(g,h)
  h.charges=h.maxCharges
  h.boost=false
  h.castBeat=0
  h.castSide=-1
  h.castShape=0
}

export function clock(g,h,u,dt){
  const state=h===g.hero?g:h
  state.focus??=1
  const c=g.stats?.c
  const gun=g.stats?.role==='Gunner'||!g.run
  const mage=g.stats?.role==='Mage'
  const focus=gun&&!!u.focus&&!h.dead
  const free=gun&&state.freeUntil>g.real
  const wasBoost=!!h.boost
  h.boost=!!(free||focus&&state.focus>.003&&!g.finish)
  // Gunner Focus activation triggers (auto-reload & time-lock stun pulse)
  if(gun&&h.boost&&!wasBoost&&c){
    if(c.focusAutoReload>0&&state.ammo){
      const cap=g.capacity(h.gun)
      const add=Math.ceil(cap*Math.min(1,c.focusAutoReload))
      state.ammo[h.gun]=Math.min(cap,(state.ammo[h.gun]||0)+add)
      h.reload=0
    }
    if(c.focusStunPulse>0)pulse(g,h,h,4.2,0,c.focusStunPulse)
  }
  if(h.boost&&!free)state.focus=Math.max(0,state.focus-dt*(g.run?.68:.17)/(g.stats?.focus??1))
  else if(!focus){
    const baseRegen=g.story?.save.favors.includes(0)?.09625:.077+.02*(g.run?.buffs.calm||0)
    state.focus=Math.min(1,state.focus+dt*(g.stats?.evo.fusion?2:1)*(1+(c?.focusRegen||0))*baseRegen)
  }
  if(!gun&&g.stats){
    const maxC=maxChargesFor(g,h)
    h.maxCharges=maxC
    const cdBase=h.bladeKind?3.8*(c?.dashCdScale??1):5.2*(c?.forceCdScale??1)
    h.charges=Math.min(maxC,(h.charges??maxC)+dt*(g.stats.recharge||1)/Math.max(.6,cdBase))
  }
  if(mage&&!h.dead&&g.stats){
    h.maxEnergy=g.stats.maxEnergy||100
    h.maxShield=g.stats.shield||0
    const venting=!!u?.reload&&!h.dash
    if(venting&&!h.wasVent&&c?.ventNova>0&&h.energy<h.maxEnergy*.95){
      pulse(g,h,h,3.2,c.ventNova,.35)
      g.emit('field',h,{shape:12,tint:0x62ecff,area:3.2})
    }
    h.wasVent=venting
    if(h.energyDelay>0)h.energyDelay=Math.max(0,h.energyDelay-dt*(venting?2.2:1))
    if(h.energyDelay<=0){
      const rate=(g.stats.energyRegen||24)*(venting?1.75:1)
      h.energy=Math.min(h.maxEnergy,(h.energy??h.maxEnergy)+dt*rate)
    }
    if(h.shieldDelay>0)h.shieldDelay=Math.max(0,h.shieldDelay-dt)
    if(h.shieldDelay<=0&&h.shield<h.maxShield){
      const sRegen=6*(c?.shieldRegen||1)
      h.shield=Math.min(h.maxShield,h.shield+dt*sRegen)
    }
  }
}

function point(h,yaw,r){return {x:h.x+Math.sin(yaw)*r,z:h.z+Math.cos(yaw)*r}}

function signal(g,h,to,w,shape=w.shape,area=w.area){
  const origin=w.cast&&h.kind==='hero'&&shape!==3&&shape!==9?
    {x:h.x+Math.sin(h.yaw)*.51+Math.cos(h.yaw)*h.castSide*.26,z:h.z+Math.cos(h.yaw)*.51-Math.sin(h.yaw)*h.castSide*.26}:h
  g.emit('field',origin,{yaw:h.yaw,tx:to.x,tz:to.z,tint:w.tint,mode:w.mode,shape,area})
}

export function spawnZone(g,h,x,z,kind,r=2.1,life=3.2,dps=18){
  const list=g.groundZones??=[]
  if(list.length>=22)list.shift()
  list.push({h,x,z,kind,r,life,maxLife:life,dps,tick:0})
}

export function spawnBladeWave(g,h,yaw,basePower,tint=0x76f0ff,reach=5.4,single=false){
  const c=g.stats?.c
  const bwLv=Math.min(23,c?.bladeWaveLevel||0)
  // 20-tier Epic progression: starts very short/weak (4% dmg) and grows gradually to medium endgame damage (up to 42-52%).
  const tierT=bwLv>0?Math.min(1,(bwLv-1)/19):0
  const maxExtra=bwLv>=12?2:bwLv>=1?1:0
  const count=single?1:1+Math.min(maxExtra,c?.extraProj||0)
  // Fanned waves split energy (75% each for 2, 62% each for 3) so extra projectiles never multiply shotgun burst.
  const fanMult=count===1?1:count===2?.75:.62
  const effPower=basePower*fanMult
  const effDist=Math.min(reach,3.4+3.0*tierT)*(c?.projRange||1)
  const effPierce=bwLv>=16?Math.min(2,1+(c?.pierceCount||0)):bwLv>=8?Math.min(1,c?.pierceCount||0):0
  const effRicochet=Math.min(c?.ricochetCount||0,bwLv>=10?2:1)
  const effSplit=Math.min(c?.splitCount||0,bwLv>=12?2:1)
  const list=g.spellBolts??=[]
  for(let i=0;i<count;i++){
    const spread=count>1?(i/(count-1)-.5)*.38:0
    const a=yaw+spread
    if(list.length>=48)list.shift()
    list.push({
      h,x:h.x+Math.sin(a)*.55,z:h.z+Math.cos(a)*.55,yaw:a,
      speed:(12.8+3.6*tierT)*(c?.projSpeed||1),dist:0,maxDist:effDist,
      r:.62+.12*tierT,power:effPower,tint,wave:true,mode:4,
      pierce:effPierce,
      split:effSplit,
      ricochet:effRicochet,
      homing:0,
      hitIds:new Set()
    })
  }
}

export function applyCardEffectsOnHit(g,h,p,power,yaw,isCrit=false,isMelee=false,isBladeWave=false,procCoeff=1){
  const c=g.stats?.c
  if(!c||!p||p.dead)return power
  const pc=Math.max(0,Math.min(1,procCoeff))
  // Armor shred & ignore (reduced effectiveness on projected blade waves so melee stays primary)
  if(c.armorShred>0&&p.plating>0)p.plating=Math.max(0,p.plating*(1-Math.min(.85,c.armorShred*(isBladeWave?.15:.5))))
  // Vulnerability mark
  if(c.vulnMark>0&&!isBladeWave){p.vulnUntil=g.time+4;p.vulnAmt=Math.max(p.vulnAmt||0,c.vulnMark)}
  if(p.vulnUntil>g.time)power*=1+(p.vulnAmt||0)*(isBladeWave?.5:1)
  // Cryo-cored shells: chilled targets get an extra crit roll
  if(c.cryoCrit>0&&!isCrit&&p.chilledUntil>g.time&&g.rand()<c.cryoCrit)power*=c.critMult||1.6
  // Execute / Boss / Elite / Distance / Unplated modifiers
  const d=distance(h,p)
  if(c.pointBlank>0&&d<5)power*=1+c.pointBlank
  if(c.longshot>0&&d>8.5)power*=1+c.longshot
  if(c.unplatedDmg>0&&!(p.plating>0))power*=1+c.unplatedDmg
  if(c.bossDmg>0&&p.duel)power*=1+c.bossDmg
  if(c.eliteDmg>0&&(p.elite||p.duel))power*=1+c.eliteDmg
  if(c.executeBonus>0&&p.hp<p.maxHp*.35)power*=1+c.executeBonus
  if(c.rampDmg>0){
    p.rampCount=(p.rampAt>g.time-1.4?(p.rampCount||0):0)+1
    p.rampAt=g.time
    power*=1+Math.min(6,p.rampCount)*c.rampDmg
  }
  // Projected blade waves skip full melee proc cascades (bleed pops, chains, AoE novas, ground zones, execute culls, lifesteal)
  if(isBladeWave){
    const procRate=.30
    if(c.cryoChance>0&&g.rand()<c.cryoChance*procRate)p.chilledUntil=Math.max(p.chilledUntil||0,g.time+1.5)
    if(c.burnChance>0&&g.rand()<c.burnChance*procRate){p.burnUntil=g.time+2.2;p.burnDps=Math.max(p.burnDps||0,power*.20)}
    if(c.slowHit>0)p.chilledUntil=Math.max(p.chilledUntil||0,g.time+.85)
    return power
  }
  // Bleed stacking & Hemorrhage pop at 5 stacks
  if(c.bleedChance>0&&g.rand()<c.bleedChance*pc){
    p.bleedStacks=Math.min(5,(p.bleedStacks||0)+1)
    p.bleedDps=Math.max(p.bleedDps||0,power*(.22+(c.bleedPower||0)))
    p.bleedUntil=g.time+3.2
    if(c.bleedPop>0&&p.bleedStacks>=5&&!g.ripple&&pc>=.5){
      p.bleedStacks=0
      pulse(g,h,p,3.1,power*c.bleedPop/(g.stats.damage||1))
      g.emit('field',p,{shape:14,tint:0xff2854,mode:3,area:2.4})
    }
  }
  // Elemental statuses & PoE elemental reactions (Thermal Shock, Overload Cascade)
  const wasChilled=p.chilledUntil>g.time
  const wasBurned=p.burnUntil>g.time
  const wasShocked=p.shockUntil>g.time
  let appliedFire=false,appliedFrost=false
  if(c.burnChance>0&&g.rand()<c.burnChance*pc){
    p.burnUntil=g.time+3;p.burnDps=Math.max(p.burnDps||0,power*.24);appliedFire=true
  }
  if(c.cryoChance>0&&g.rand()<c.cryoChance*pc){
    p.chilledUntil=Math.max(p.chilledUntil||0,g.time+2.2);appliedFrost=true
  }
  if(c.shockChance>0&&g.rand()<c.shockChance*pc){
    p.shockUntil=g.time+2.6;p.shockVuln=Math.max(p.shockVuln||0,.14+(c.shockVuln||0))
  }
  if(c.acidChance>0&&g.rand()<c.acidChance*pc){
    p.acidUntil=g.time+3.5;p.acidDps=Math.max(p.acidDps||0,power*.22)
    if(p.plating>0)p.plating=Math.max(0,p.plating*.78)
  }
  if(p.shockUntil>g.time)power*=1+(p.shockVuln||.14)
  if(c.thermalShock>0&&((appliedFire&&wasChilled)||(appliedFrost&&wasBurned))&&!g.ripple&&pc>=.5){
    pulse(g,h,p,2.8,power*c.thermalShock/(g.stats.damage||1))
    g.emit('field',p,{shape:14,tint:0xff9840,mode:3,area:2.6})
  }
  // Overload extra chains & standard PoE Chain Support (primary hits only so secondary bolts cannot infinitely cascade)
  const chains=pc>=.5?(c.chainCount||0)+(wasShocked&&c.overloadArc?c.overloadArc:0):0
  if(chains>0&&!g.ripple){
    g.ripple=true
    try{
      let cur=p
      const visited=new Set([p])
      for(let i=0;i<Math.min(5,chains);i++){
        let next=null,best=4.4
        for(const o of g.foes)if(!o.dead&&!visited.has(o)&&distance(cur,o)<best&&sees(g.map,cur,o)){
          best=distance(cur,o);next=o
        }
        if(!next)break
        visited.add(next)
        g.emit('field',cur,{yaw:angle(cur,next),tx:next.x,tz:next.z,tint:0x76d8ff,shape:5,mode:2,area:.35})
        g.hit(next,power*(.55-.05*i),angle(cur,next),h,false)
        cur=next
      }
    }finally{g.ripple=false}
  }
  // Explosive payload / Secondary shockwave
  if(c.explosiveChance>0&&!g.ripple&&g.rand()<c.explosiveChance*pc){
    const rad=Math.max(2.0,c.explosiveRadius||2.3)
    pulse(g,h,p,rad,power*(c.explosiveDmg||.55)/(g.stats.damage||1))
    g.emit('field',p,{shape:14,tint:0xff8244,mode:3,area:rad*.85})
  }
  // Critical triggers (Crit Nova, Crit Energy, Crit Phantom Slash, Void Breach)
  if(isCrit&&!g.ripple&&pc>=.5){
    if(c.critNova>0){
      pulse(g,h,p,2.8,power*c.critNova/(g.stats.damage||1))
      g.emit('field',p,{shape:14,tint:0x9ef4ff,mode:7,area:2.6})
    }
    if(c.critEnergy>0&&g.stats.role==='Mage')h.energy=Math.min(h.maxEnergy||100,(h.energy||0)+c.critEnergy)
    if(isMelee&&c.critPhantomSlash>0){
      after(g,h,p,power*c.critPhantomSlash,.10)
      g.emit('field',p,{shape:13,tint:0xff5888,area:1.8,arc:1.9,side:-h.slashSide||1,reverse:true})
    }
    if(c.voidZone>0)spawnZone(g,h,p.x,p.z,'void',2.4,3.2,power*.28)
  }
  // Ground zone procs (scaled by proc coefficient so secondary splits don't flood the floor)
  if(c.burnZone>0&&g.rand()<.32*pc)spawnZone(g,h,p.x,p.z,'burn',2.1+c.burnZone*.25,3.4,power*.24)
  if(c.frostZone>0&&g.rand()<.32*pc)spawnZone(g,h,p.x,p.z,'frost',2.2+c.frostZone*.25,3.5,power*.14)
  if(c.shockZone>0&&g.rand()<.32*pc)spawnZone(g,h,p.x,p.z,'shock',2.1+c.shockZone*.25,3.1,power*.22)
  if(c.acidZone>0&&g.rand()<.32*pc)spawnZone(g,h,p.x,p.z,'acid',2.2+c.acidZone*.25,3.8,power*.24)
  // Melee lifesteal & overheal armor (throttled per second so infinite attack speed cannot make player immortal)
  if(isMelee&&c.meleeLifesteal>0){
    const rawGain=Math.max(1,power*c.meleeLifesteal)
    const gain=capLifesteal(h,g.time,rawGain)
    const over=Math.max(0,h.hp+gain-h.maxHp)
    h.hp=Math.min(h.maxHp,h.hp+gain)
    if(over>0&&c.overhealArmor>0)g.armor=Math.min(65,(g.armor||0)+Math.min(over,c.overhealArmor*.2))
  }
  if(c.slowHit>0)p.chilledUntil=Math.max(p.chilledUntil||0,g.time+1.2)
  if(c.voidPull>0&&!p.duel){p.shove=Math.min(1.6,c.voidPull*2.2);p.shoveYaw=angle(p,h)}
  if(c.executeCull>0&&!p.duel&&p.hp-power<=p.maxHp*c.executeCull)power=p.hp+(p.plating||0)+5
  return power
}

export function onClassKill(g,h,p){
  const c=g.stats?.c
  if(!c)return
  if(c.killEnergy>0&&g.stats.role==='Mage')h.energy=Math.min(h.maxEnergy||100,(h.energy||0)+c.killEnergy)
  if(c.shieldLeech>0&&g.stats.role==='Mage')h.shield=Math.min(h.maxShield||0,(h.shield||0)+c.shieldLeech)
  if(c.killHaste>0)h.haste=Math.max(h.haste||0,g.time+2.5)
  if(c.killRate>0)h.rateBoostUntil=g.time+2.5
  if(c.killArmor>0&&g.kills%5===0){
    g.armor=Math.min(65,(g.armor||0)+c.killArmor)
    if(c.focusShield>0)h.aegisUntil=g.time+1.2
  }
  if(c.focusKillExtend>0&&h.boost){
    const state=h===g.hero?g:h
    state.focus=Math.min(1,(state.focus||0)+c.focusKillExtend*.18)
  }
  if(c.focusKillMag>0&&h.boost&&g.stats.role==='Gunner'){
    const state=h===g.hero?g:h
    const cap=g.capacity(h.gun)
    state.ammo[h.gun]=Math.min(cap,(state.ammo[h.gun]||0)+Math.ceil(cap*c.focusKillMag))
  }
  if(c.focusSingularity>0&&h.boost&&!g.ripple)pulse(g,h,p,4.4,c.focusSingularity/(g.stats.damage||1),.35,true)
  const isWeaver=g.stats?.role==='Weaver'
  const floor=g.run?.floor||1
  const wDepth=Math.min(1,.26+floor/135)
  const wShardCap=floor>=100?6:floor>=65?4:floor>=35?3:2
  const canKillProj=!isWeaver||g.time>=(h.killProjAt||0)
  if(c.shatterOnKill>0&&p.chilledUntil>g.time&&!g.ripple&&canKillProj){
    const shards=Math.min(isWeaver?wShardCap:8,c.shatterOnKill)
    if(isWeaver)h.killProjAt=g.time+Math.max(.18,.52-floor*.003)
    for(let i=0;i<shards;i++){
      const a=i*Math.PI*2/shards
      spawnSpellBolt(g,h,p.x,p.z,a,{
        power:(isWeaver?13*wDepth:32)*g.stats.damage,tint:0x76f4ff,mode:1,
        speed:isWeaver?15.5:18,maxDist:isWeaver?3.8+3.0*wDepth:6.5,r:.28,pierce:isWeaver?0:1,secondary:true
      })
    }
  }
  if(c.shrapnelKill>0&&!g.ripple&&canKillProj){
    const n=Math.min(isWeaver?wShardCap:6,c.shrapnelKill)
    if(isWeaver)h.killProjAt=g.time+Math.max(.18,.52-floor*.003)
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n+g.rand()*.3
      spawnSpellBolt(g,h,p.x,p.z,a,{
        power:(isWeaver?11*wDepth:26)*g.stats.damage,tint:0xffb85c,mode:3,
        speed:isWeaver?16:19,maxDist:isWeaver?3.6+2.6*wDepth:5.8,r:.24,pierce:0,secondary:true
      })
    }
  }
}

export function spawnSpellBolt(g,h,x,z,yaw,opts){
  const list=g.spellBolts??=[]
  if(list.length>=90)list.shift()
  list.push({
    h,x,z,yaw,
    speed:opts.speed||17,
    dist:0,
    maxDist:opts.maxDist||12,
    r:opts.r||.38,
    area:opts.area||0,
    power:opts.power||24,
    tint:opts.tint||0x66e8ff,
    mode:opts.mode??0,
    shape:opts.shape??1,
    parts:opts.parts||[],
    pierce:opts.pierce||0,
    split:opts.split||0,
    fork:opts.fork||0,
    ricochet:opts.ricochet||0,
    ricochetBonus:opts.ricochetBonus||0,
    homing:opts.homing||0,
    wave:!!opts.wave,
    secondary:!!opts.secondary,
    isCrit:!!opts.isCrit,
    weapon:opts.weapon||null,
    hitIds:new Set(opts.exclude?[opts.exclude]:[])
  })
}

export function stepSpellBolts(g,dt){
  const list=g.spellBolts
  if(!list?.length)return
  for(let i=list.length-1;i>=0;i--){
    const b=list[i]
    if(b.h?.dead){list.splice(i,1);continue}
    // Gentle mid-flight homing guidance if unlocked via card or arcane dart
    if(b.homing>0){
      let best=null,bestD=8.5
      for(const f of g.foes)if(!f.dead&&!b.hitIds.has(f.id)){
        const d=distance(b,f)
        if(d<bestD&&sees(g.map,b,f)){bestD=d;best=f}
      }
      if(best){
        const want=angle(b,best)
        const diff=Math.atan2(Math.sin(want-b.yaw),Math.cos(want-b.yaw))
        b.yaw+=Math.max(-b.homing*dt,Math.min(b.homing*dt,diff))
      }
    }
    const step=b.speed*dt
    const dx=Math.sin(b.yaw),dz=Math.cos(b.yaw)
    const nx=b.x+dx*step,nz=b.z+dz*step
    b.dist+=step
    // Wall collision / Ricochet off walls (blade waves lose 25% power per bounce so they taper cleanly)
    if(!clear(g.map,nx,nz,.08)){
      if(b.ricochet>0){
        b.ricochet--
        const clearX=clear(g.map,nx,b.z,.08),clearZ=clear(g.map,b.x,nz,.08)
        const rdx=clearX?dx:-dx,rdz=clearZ?dz:-dz
        b.yaw=Math.atan2(rdx,rdz)
        if(b.wave)b.power*=.75
        else if(b.ricochetBonus)b.power*=1+b.ricochetBonus
        g.emit('spark',b)
        continue
      }
      if(b.area>0){
        g.emit('field',b,{shape:14,mode:b.mode,tint:b.tint,area:b.area})
        for(const p of g.foes)if(!p.dead&&!b.hitIds.has(p.id)&&distance(b,p)<=b.area){
          const dmg=applyCardEffectsOnHit(g,b.h,p,b.power*.75,b.yaw,b.isCrit,false,b.wave,.30)
          if(b.weapon)reactTo(g,b.h,p,b.weapon,dmg,b.yaw,b)
          else g.hit(p,dmg,b.yaw,b.h)
        }
      }
      g.emit('spark',b)
      list.splice(i,1)
      continue
    }
    b.x=nx;b.z=nz
    // Enemy hit detection along flight path
    let consumed=false
    for(const p of g.foes){
      if(p.dead||p.captured||b.hitIds.has(p.id))continue
      const hitRad=b.r+(p.kind==='boss'?.62:.44)
      if(distance(b,p)>hitRad)continue
      b.hitIds.add(p.id)
      g.emit('field',p,{shape:14,mode:b.mode,tint:b.tint,area:Math.max(.65,b.area||.85)})
      if(b.weapon)g.emit('mage-impact',p,{mode:b.mode,shape:b.shape,tint:b.tint})
      const hitProc=b.secondary?.25:1
      const dmg=applyCardEffectsOnHit(g,b.h,p,b.power,b.yaw,b.isCrit,false,b.wave,hitProc)
      if(b.weapon)reactTo(g,b.h,p,b.weapon,dmg,b.yaw,b)
      else g.hit(p,dmg,b.yaw,b.h)
      // Splash AoE on projectile impact (Orb / Rift / Blast bolts)
      if(b.area>.55&&!b.wave){
        for(const o of g.foes)if(o!==p&&!o.dead&&!b.hitIds.has(o.id)&&distance(p,o)<=b.area){
          b.hitIds.add(o.id)
          const sdmg=applyCardEffectsOnHit(g,b.h,o,b.power*.72,angle(p,o),b.isCrit,false,false,.30)
          if(b.weapon)reactTo(g,b.h,o,b.weapon,sdmg,angle(p,o),p)
          else g.hit(o,sdmg,angle(p,o),b.h)
        }
      }
      // Split Support: spawns angled child projectiles on first hit (marked secondary so proc chains stay bounded)
      if(b.split>0){
        const sc=b.split
        b.split=0
        for(let s=0;s<sc;s++){
          const off=sc===1?(s%2?-.42:.42):(s-(sc-1)/2)*.56
          spawnSpellBolt(g,b.h,p.x,p.z,b.yaw+off,{
            ...b,
            power:b.power*(b.wave?.30:.65),
            maxDist:b.wave?Math.min(2.8,Math.max(1.8,b.maxDist-b.dist)):Math.max(3.2,b.maxDist-b.dist+3),
            split:0,fork:0,secondary:true,
            pierce:b.wave?0:b.pierce,
            ricochet:b.wave?0:b.ricochet,
            exclude:p.id
          })
        }
      }
      // Fork Support: spawns ±28° forked projectiles when piercing
      if(b.fork>0&&b.pierce>0){
        b.fork=0
        for(const s of [-.48,.48]){
          spawnSpellBolt(g,b.h,p.x,p.z,b.yaw+s,{
            ...b,
            power:b.power*(b.wave?.32:.72),
            maxDist:b.wave?Math.min(2.8,Math.max(1.8,b.maxDist-b.dist)):Math.max(3.2,b.maxDist-b.dist+3),
            split:0,fork:0,pierce:0,secondary:true,
            ricochet:b.wave?0:b.ricochet,
            exclude:p.id
          })
        }
      }
      if(b.pierce>0){
        b.pierce--
      }else{
        consumed=true
        break
      }
    }
    if(consumed||b.dist>=b.maxDist){
      if(!consumed&&b.area>.85){
        g.emit('field',b,{shape:14,mode:b.mode,tint:b.tint,area:b.area})
      }
      list.splice(i,1)
    }
  }
}

export function stepGroundZones(g,dt){
  // Tick enemy DoTs (Bleed, Burn, Acid) cleanly
  for(const p of g.foes){
    if(p.dead||p.captured)continue
    let dot=0
    if(p.bleedUntil>g.time&&p.bleedStacks>0)dot+=(p.bleedDps||8)*(.6+.25*p.bleedStacks)*dt
    if(p.burnUntil>g.time)dot+=(p.burnDps||10)*dt
    if(p.acidUntil>g.time){
      dot+=(p.acidDps||10)*dt
      if(p.plating>0)p.plating=Math.max(0,p.plating-12*dt)
    }
    if(dot>0){
      p.dotAccum=(p.dotAccum||0)+dot
      if(p.dotAccum>=4){
        const deal=p.dotAccum;p.dotAccum=0
        g.hit(p,deal,p.yaw,g.hero,false)
      }
    }
  }
  const zones=g.groundZones
  if(!zones?.length)return
  for(let i=zones.length-1;i>=0;i--){
    const z=zones[i]
    z.life-=dt;z.tick-=dt
    if(z.life<=0){zones.splice(i,1);continue}
    if(z.tick>0)continue
    z.tick=.35
    for(const p of g.foes){
      if(p.dead||p.captured||distance(z,p)>z.r)continue
      if(z.kind==='frost')p.chilledUntil=Math.max(p.chilledUntil||0,g.time+.85)
      if(z.kind==='acid'&&p.plating>0)p.plating=Math.max(0,p.plating-10)
      if(z.kind==='void'&&!p.duel){p.shove=Math.min(1.4,distance(z,p)*.6);p.shoveYaw=angle(p,z)}
      if(z.kind==='shock')p.shockUntil=Math.max(p.shockUntil||0,g.time+1.0)
      if(z.dps>0)g.hit(p,z.dps*.35,angle(z,p),z.h||g.hero,false)
    }
  }
}

export function special(g,h,u,yaw,state){
  const pressed=u.abilityTap||u.focus&&!h.wasFocus
  h.wasFocus=!!u.focus
  if(!pressed||h.charges<1||g.stats.role==='Gunner'||h.dash)return
  const c=g.stats.c||{}
  h.charges--;h.castSide=-1;h.yaw=yaw;h.castBeat=1;h.castShape=11;h.swing=h.buffer=0;h.pendingSwing=null
  const cut=!!h.bladeKind,x=h.x,z=h.z,dx=Math.sin(yaw),dz=Math.cos(yaw)
  const distScale=cut?(c.dashDist||1):(c.forceRange||1)
  const areaScale=cut?(c.dashWidth||1):(c.forceRadius||1)
  const baseMax=cut?Math.min(6.4*distScale,Math.max(3.6,Math.hypot(u.ax-x,u.az-z)||6.4*distScale)):6.8*distScale
  const reach=Math.max(0,wallDist(g.map,x,z,dx,dz,baseMax+.35)-.35)
  if(cut){
    for(let d=0;d<reach;d+=.14)g.walk(h,dx*Math.min(.14,reach-d),dz*Math.min(.14,reach-d))
    state.inv=Math.max(state.inv,.22+(c.dashInvuln||0))
    h.slashSide=1;h.swing=1;h.swingDuration=.24;h.swingIndex=0
    if(c.riposteCrit>0)h.riposteCritUntil=g.time+2.4
  }
  const end=cut?h:point(h,yaw,reach)
  const visualArea=cut?1.25*areaScale:2.8*areaScale
  g.emit('field',{x:cut?x:x+.5*dx-.26*dz,z:cut?z:z+.5*dz+.26*dx},{yaw,tx:end.x,tz:end.z,tint:cut?0xff3659:0x66efff,shape:cut?10:11,area:visualArea})
  g.emit(cut?'weaver-dash':'force-blast',h,{kind:h.bladeKind,hero:true,yaw,hit:true,power:cut?c.dashDmgScale:c.forceDmgScale})
  g.emit(cut?'katana':'discharge',h,{kind:h.bladeKind,hero:true,yaw,hit:true,ability:true})

  // Lower early baseline damage (~56 Weaver / ~64 Mage) that scales massively via the 10-level Rare cards!
  const progScale=cut?(c.dashDmgScale||1):(c.forceDmgScale||1)
  const power=(cut?56:64)*progScale*g.stats.damage*(1+Math.min(1.6,g.run.floor*.022))

  if(!cut&&c.forceShieldRestore>0)h.shield=Math.min(h.maxShield||0,(h.shield||0)+c.forceShieldRestore)
  if(!cut&&c.forceEnergyRefund>0)h.energy=Math.min(h.maxEnergy||100,(h.energy||0)+20)

  let hitCount=0,killCount=0
  const maxWidth=cut?1.08*areaScale:(.72+.34*baseMax)*areaScale
  for(const p of g.foes){
    if(p.dead||p.captured)continue
    const along=(p.x-x)*dx+(p.z-z)*dz,side=(p.x-x)*dz-(p.z-z)*dx
    const limitWidth=cut?maxWidth:(.72+.34*Math.max(0,along))*areaScale
    if(along<-.32||along>(cut?distance(h,{x,z})+.45:baseMax)||Math.abs(side)>limitWidth||!sees(g.map,{x,z},p))continue
    hitCount++
    const a=cut?yaw:angle(h,p)
    p.impulse=cut?1.4:2.5
    if(!cut&&!p.duel){
      if(c.forcePull>0){
        const center=point(h,yaw,Math.min(reach,baseMax*.55))
        p.shove=Math.min(3.5,distance(p,center));p.shoveYaw=angle(p,center);p.launch=.18
      }else{
        const wall={},vx=Math.sin(a),vz=Math.cos(a)
        const d=wallDist(g.map,p.x,p.z,vx,vz,4.6,wall)
        p.shove=Math.max(0,d-.31);p.shoveYaw=a;p.launch=.22
        if(wall.wall){
          const impact=point(p,a,d)
          g.damage(g.props[wall.wall.prop],power*1.8,a,impact.x,impact.z)
          g.emit('spark',impact)
          if(g.blood)g.emit('hit',impact,{yaw:a,scale:1.25})
        }
      }
    }
    if(cut&&c.dashBleed>0){
      p.bleedStacks=Math.min(5,(p.bleedStacks||0)+c.dashBleed)
      p.bleedDps=Math.max(p.bleedDps||0,power*.35)
      p.bleedUntil=g.time+3.5
    }
    if(!cut&&c.forceBurn>0){p.burnUntil=g.time+3.5;p.burnDps=Math.max(p.burnDps||0,power*.28)}
    if(!cut&&c.forceFreeze>0){p.chilledUntil=g.time+2.8;if(!p.duel)p.stun=Math.max(p.stun||0,c.forceFreeze)}
    if(!cut&&c.forceShock>0){p.shockUntil=g.time+3.0;p.shockVuln=Math.max(p.shockVuln||0,.18)}
    if(cut&&g.blood&&!p.duel&&p.hp<=power)p.finishParts=['arm']
    const deal=applyCardEffectsOnHit(g,h,p,power,a,false,cut)
    g.hit(p,deal,a,h,true,Math.sign(side)*.12)
    if(p.dead)killCount++
    delete p.finishParts;delete p.impulse
  }

  // Ability progression side-effects: extra targets, echo waves, ground trails, heals & kill resets!
  if(cut){
    if(c.dashHeal>0&&hitCount>0)h.hp=Math.min(h.maxHp,h.hp+c.dashHeal*hitCount)
    if(c.dashArmor>0&&hitCount>=2)g.armor=Math.min(65,(g.armor||0)+c.dashArmor)
    if(c.dashShockwave>0)pulse(g,h,h,3.0*areaScale,power*c.dashShockwave/(g.stats.damage||1))
    if(c.dashExtraTargets>0){
      const extra=g.foes.filter(p=>!p.dead&&distance(h,p)<=4.5*areaScale&&sees(g.map,h,p)).slice(0,c.dashExtraTargets)
      for(const t of extra){
        g.emit('field',h,{yaw:angle(h,t),tx:t.x,tz:t.z,shape:13,area:1.8,arc:1.9,tint:0xff5888,side:1,reverse:true})
        after(g,h,t,power*.65,.12)
      }
    }
    if(c.dashTrailZone>0){
      const mid={x:(x+h.x)/2,z:(z+h.z)/2}
      spawnZone(g,h,mid.x,mid.z,'burn',2.2*areaScale,3.5,power*.26)
      spawnZone(g,h,h.x,h.z,'frost',2.2*areaScale,3.5,power*.18)
    }
    if(c.dashResetOnKill>0&&killCount>0&&!(h.dashResetCd>g.time)){
      h.charges=Math.min(h.maxCharges||2,h.charges+1)
      h.dashResetCd=g.time+2.0
    }
  }else{
    if(c.forceEnergyRefund>0&&hitCount>0)h.energy=Math.min(h.maxEnergy||100,(h.energy||0)+hitCount*c.forceEnergyRefund)
    if(c.forceBurn>0)spawnZone(g,h,end.x,end.z,'burn',2.4*areaScale,3.5,power*.28)
    if(c.forcePull>0&&c.voidZone>0)spawnZone(g,h,end.x,end.z,'void',2.8*areaScale,3.8,power*.30)
    if(c.forceExtraWaves>0){
      for(let w=1;w<=c.forceExtraWaves;w++){
        const center=point(h,yaw,Math.min(reach,baseMax*(.45+.2*w)))
        after(g,h,center,power*.55,.16*w,2.8*areaScale)
      }
    }
    if(c.forceKillReset>0&&killCount>=3){
      h.charges=Math.min(h.maxCharges||2,h.charges+1)
    }
  }
}

function after(g,h,p,dmg,delay,radius=0){
  const queue=g.echoQueue??=[]
  if(queue.length<160)queue.push({h,p,x:p.x,z:p.z,dmg,at:g.time+delay,radius})
}

export function echoes(g){
  const q=g.echoQueue
  if(!q)return
  for(let i=q.length-1;i>=0;i--){
    const e=q[i]
    if(e.at>g.time)continue
    q.splice(i,1)
    if(e.h.dead)continue
    if(e.castEcho){
      cast(g,e.h,e.aim,e.h===g.hero?g:e.h,true)
    }else if(e.radius){
      pulse(g,e.h,e,e.radius,e.dmg/(g.stats.damage||1))
    }else if(e.p&&!e.p.dead){
      g.emit('spark',e.p);g.hit(e.p,e.dmg,angle(e.h,e.p),e.h,false)
    }
  }
}

export function reactTo(g,h,p,w,power,yaw,center=h){
  const has=k=>w.parts?.includes(k)
  if(has('link'))after(g,h,p,power*.21,.24)
  if(has('sink')&&w.cast)h.shield=Math.min(g.stats.shield||0,(h.shield||0)+1)
  if(w.melee&&has('lens')&&p.plating)power*=1.35
  if(w.melee&&has('coil')&&h.combo>=3)power*=1.45
  if(w.melee&&has('sink'))h.stamina=Math.min(1,h.stamina+.065)
  if(w.cast&&has('drive'))after(g,h,p,power*.18,.42,1.75)
  const mode=w.mode
  if(mode===1){
    if(p.chilledUntil>g.time)power*=1.28
    p.chilledUntil=g.time+1.4
  }
  if(mode===2||has('coil')&&w.cast){
    let a,best=3.6
    for(const o of g.foes)if(o!==p&&!o.dead&&distance(o,p)<best&&sees(g.map,o,p)){best=distance(o,p);a=o}
    if(a){signal(g,p,a,w,0,.35);g.hit(a,power*((mode===2?.38:0)+(w.cast&&has("coil")?.19:0)),angle(p,a),h,false)}
  }
  if(mode===3)after(g,h,p,power*.38,.54,2.2)
  if(mode===6){power*=p.plating?1.5:1.1;p.plating=0}
  if(mode===7)after(g,h,p,power*.55,.32,1.35)
  if(mode===8)power*=1+.86*(1-p.hp/p.maxHp)
  if(w.cast&&g.stats.modifier!=='none')power=coatHit(g,h,p,g.stats.modifier,power,Math.sin(yaw),Math.cos(yaw),sees)
  p.impulse=mode===0?1.65:mode===4?.75:1
  p.strikeElement=w.element;p.strikeTrigger=g.trigger
  g.hit(p,power,mode===4?angle(p,center):yaw,h)
  delete p.impulse
  if(!p.duel){
    if(mode===0||mode===4){p.shove=mode===0?1.25:Math.min(2,distance(p,center));p.shoveYaw=mode===0?yaw:angle(p,center)}
    if(mode===5){p.tell=0;p.sequence=null;p.stun=.58}
  }
  if(mode===9&&p.dead)after(g,h,p,power*.62,.12,2.6)
}

export function cast(g,h,aim,state,isEcho=false){
  const w=pveStats(h.gun,{stats:g.stats}),s=w.shape,r=w.area
  const t=g.stats,c=t.c||{},b=g.run.buffs
  // Exosuit Energy / Capacitor consumption (skipped on free Spell Echoes)
  const cost=isEcho?0:Math.max(4,(w.energyCost??18)*(t.energyCostScale??1))
  if(!isEcho&&cost>0){
    const curE=h.energy??(t.maxEnergy||100)
    if(curE<cost){
      if(c.shieldCast&&(h.shield||0)>=(h.maxShield||0)*.06){
        h.shield=Math.max(0,h.shield-(h.maxShield||100)*.06)
      }else{
        h.energyLow=g.time+.45
        state.cd=.14
        g.emit('low-energy',h,{hero:true})
        return false
      }
    }else{
      h.energy=Math.max(0,curE-cost)
    }
    h.energyDelay=t.energyDelay??.55
    if(c.spendToShield>0)h.shield=Math.min(h.maxShield||0,(h.shield||0)+cost*c.spendToShield)
  }

  // Strictly manual aim along h.yaw (auto-lock disabled for Mage)
  const a=h.yaw,dx=Math.sin(a),dz=Math.cos(a)
  const d=Math.min(w.reach,Math.hypot((aim?.ax??h.x+dx*w.reach)-h.x,(aim?.az??h.z+dz*w.reach)-h.z)||w.reach)
  const end=point(h,a,Math.min(d,wallDist(g.map,h.x,h.z,dx,dz,w.reach)))
  const line=point(h,a,wallDist(g.map,h.x,h.z,dx,dz,w.reach))
  const center=s===3||s===9?h:s===0||s===2||s===4||s===7?line:end

  h.casts=(h.casts||0)+1
  if(w.parts.includes('lens')&&h.casts%5===1)w.power*=2

  // Alternating hand casting (main right -1 <-> off left +1)
  h.castSide=-(h.castSide||1)
  h.castBeat=1
  h.castShape=s
  g.trigger=(g.trigger||0)+1

  const killRateMult=h.rateBoostUntil>g.time?(1+(c.killRate||0)):1
  if(!isEcho)state.cd=1/((w.rate+(g.chain>=3?t.streak/w.interval:0))*killRateMult)

  // Compute Mage power & crit modifiers (Overcharge, Archmage, Shielded, Desperation)
  const eRatio=(h.energy||0)/(h.maxEnergy||100)
  const powerMult=1+
    (h.hp<h.maxHp/2?t.fury:0)+
    (Math.hypot(h.vx,h.vz)>.8*t.speed?t.rush:0)+
    (eRatio>=.65?(c.highEnergyDmg||0):0)+
    ((h.shield||0)>0?(c.shieldedDmg||0):0)+
    ((h.energy||0)*(c.archmageScale||0))
  const critChance=(t.crit||0)+(eRatio<=.40?(c.lowEnergyCrit||0):0)
  const isCrit=g.rand()<critChance
  const critScale=isCrit?(c.critMult||1.6):1
  const basePower=w.power*powerMult*critScale

  // Emit dedicated Mage cast sound event with elemental mode & form shape
  g.emit('mage-cast',h,{mode:w.mode,shape:s,tint:w.tint,hero:true,yaw:a,side:h.castSide})

  // Travelling projectile forms (Orb=1, Fork=4, Zap=5, Rift=6, Prism=8) -> manual aiming!
  const isProjectileForm=s===1||s===4||s===5||s===6||s===8
  if(isProjectileForm){
    const origin={
      x:h.x+dx*.54+Math.cos(a)*h.castSide*.24,
      z:h.z+dz*.54-Math.sin(a)*h.castSide*.24
    }
    const baseCount=s===4?(w.baseTargets||2):s===8?2:1
    const budget=resolveProjectileBudget(baseCount,c.extraProj||0,7,0.14)
    const total=budget.count
    const boltPower=basePower*(baseCount>1?.78:1)*budget.damageMult
    const fanSpread=s===4?.34:s===8?.20:.24
    const projSpeed=(s===5?23:s===1?15.5:s===6?17.5:19.5)*(c.projSpeed||1)
    for(let i=0;i<total;i++){
      const off=total>1?(i/(total-1)-.5)*fanSpread*(total>2?1.25:1):0
      spawnSpellBolt(g,h,origin.x,origin.z,a+off,{
        speed:projSpeed,
        maxDist:w.reach,
        r:s===1?.48:s===6?.68:.34,
        area:s===1?Math.max(.9,r):s===6?Math.max(.85,r):0,
        power:boltPower,
        tint:w.tint,mode:w.mode,shape:s,parts:w.parts,
        pierce:(s===6?2:0)+(c.pierceCount||0),
        split:c.splitCount||0,
        fork:c.forkCount||0,
        ricochet:c.ricochetCount||0,
        ricochetBonus:c.ricochetBonus||0,
        homing:c.homingStrength||0,
        isCrit,weapon:w
      })
    }
    // Emit crisp muzzle flash field cue at hand origin
    g.emit('field',origin,{yaw:a,tx:origin.x+dx*1.4,tz:origin.z+dz*1.4,tint:w.tint,mode:w.mode,shape:14,area:.55})
  }else{
    // Beam (0), Blast Cone (2), Orbit Pulse (3), Quake (7), Satellite Auto-Target (9)
    const orbitRad=Math.max(r,w.reach)
    signal(g,h,center,w,s,s===3?orbitRad:r)
    const seen=g.foes.filter(p=>!p.dead&&!p.captured&&distance(h,p)<=Math.max(w.reach,s===3?orbitRad:0)+.35&&sees(g.map,h,p))
    const hits=[]
    if(s===9){
      // Auto-targeted Satellite starts at 1 target and scales strictly via progression!
      const maxTargets=w.unique?Math.max(4,2+(c.extraTargets||0)):(w.baseTargets||1)+(c.extraTargets||0)
      hits.push(...seen.sort((p,q)=>distance(h,p)-distance(h,q)).slice(0,maxTargets))
      for(const p of hits)signal(g,h,p,w,0,.32)
    }else for(const p of seen){
      const uVal=(p.x-h.x)*dx+(p.z-h.z)*dz,vVal=Math.abs((p.x-h.x)*dz-(p.z-h.z)*dx)
      const near=distance(center,p)
      if([
        uVal>=0&&vVal<=r, // 0: Beam (manual line)
        false,
        uVal>=0&&vVal<=.40+uVal*r/6.2, // 2: Blast (manual directional cone)
        near<=orbitRad, // 3: Orbit (radial pulse around caster)
        false,false,false,
        [1,2,3].some(k=>Math.hypot(uVal-k*distance(h,center)/3,vVal)<r), // 7: Quake (manual line eruptions)
        false
      ][s])hits.push(p)
    }
    let impacts=0
    for(const p of hits)if(!p.dead){
      if(impacts++<7)g.emit('field',p,{shape:14,mode:w.mode,tint:w.tint,area:.55+w.impact*.54})
      const targetBonus=(p.hp===p.maxHp?t.cold:0)+(p.duel?.15*(b.giant||0):0)+(p.hp<p.maxHp*.25?.2*(b.finisher||0):0)
      const dmg=applyCardEffectsOnHit(g,h,p,basePower*(1+targetBonus),angle(h,p),isCrit,false)
      reactTo(g,h,p,w,dmg,angle(h,p),end)
      if(w.unique&&!p.duel){p.shove=distance(p,end);p.shoveYaw=angle(p,end);p.launch=.25}
    }
    // Extra projectiles on Beam/Quake fire capped flanking energy bolts with overflow damage bonus
    if((s===0||s===2||s===7)&&(c.extraProj||0)>0){
      const flankBudget=resolveProjectileBudget(0,c.extraProj,4,0.12)
      const flankCount=Math.min(4,c.extraProj)
      const flankOverflow=Math.max(0,c.extraProj-flankCount)
      const flankPower=basePower*.65*(1+flankOverflow*0.12)
      void flankBudget
      for(let k=0;k<flankCount;k++){
        const off=(k%2?1:-1)*(.18+.08*Math.floor(k/2))
        spawnSpellBolt(g,h,h.x+dx*.5,h.z+dz*.5,a+off,{
          speed:19*(c.projSpeed||1),maxDist:w.reach,r:.34,power:flankPower,
          tint:w.tint,mode:w.mode,shape:1,pierce:c.pierceCount||0,isCrit,weapon:w,secondary:true
        })
      }
    }
  }

  // Unique Zero Hour convergence implosion
  if(w.unique){
    signal(g,h,end,w,15,5)
    after(g,h,end,w.power*2,.34,5)
  }
  // Autonomous Drone Dart / Micro-Missile proc
  if(!isEcho&&c.microMissile>0&&h.casts%c.microMissile===0){
    spawnSpellBolt(g,h,h.x+dx*.4,h.z+dz*.4,a,{
      speed:16,maxDist:14,r:.36,area:2.2,power:basePower*1.2,
      tint:0x88f4ff,mode:w.mode,shape:1,homing:5.5,isCrit,weapon:w
    })
  }
  // Spell Echo Support (free delayed repeat cast)
  if(!isEcho&&c.echoCast>0&&g.rand()<c.echoCast){
    const q=g.echoQueue??=[]
    if(q.length<160)q.push({h,aim,castEcho:true,at:g.time+.16})
  }
  for(const o of g.props)if(o.life>0&&distance(o,center)<Math.max(.9,r*.65))g.damage(o,w.power,a,o.x,o.z)
  return true
}
