import {clock,special,suit,cast,echoes,reactTo,stepSpellBolts,stepGroundZones,applyCardEffectsOnHit,onClassKill,spawnBladeWave,spawnSpellBolt} from './class-combat.js'
import {compatible} from './class-gear.js'
import {onKill,pulse,cardHit} from './ascent-cards.js'
import {setupRun,worldStep} from './ascent-world.js'
import {chains,counterMove,counterReady,WINDUP,COUNTER_RANGE,strikeFor,finishFor,isKick,isThrust,isCyclone,isSpinAttack,isDualStrike,responses,react} from './strikes.js'
import {CONTACT,FINISH,smooth,advance as advanceStroke} from './melee-motion.js'
import {scatterCash,pullCash} from './payout.js'
import {sprintStep,recharge,rechargeDelay} from '../multiplayer/stamina.mjs'
import {runGear as arsenal} from './melee.js'
import {meleeTempo} from '../multiplayer/rules.mjs'
import {impactScale} from './arsenal.js'
import {pveStats,capacityFor,reloadTime} from './weapon-stats.js'
import {shotSpread} from '../multiplayer/rules.mjs'
import {floorSeed,playerStats,pressure,armEnemies} from './run.js'
import {combatRoles as roles} from './enemies.js'
import {assignBoss,duelStep,touches} from './bosses.js'
import {random} from './build.js'
import {newReserve,ammoMax,ammoPack} from './ammo.js'
import {bounty,MAX_ARMOR,MAX_STIMS,STIM_HEAL,MAX_GUNS} from './economy.js'
import {activeCoating,creditKill} from './mastery.js'
import {payEnemy} from './story-cash.js'
import {coatHit} from './coatings.js'
import {rollDeathFx,coatingElement,deathAge} from './death-fx.js'
import {storyBullet,storyDamage} from './story-difficulty.js'
import {cheatFlags} from './cheats.js'
export const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export {arsenal} from './arsenal.js'
export const route=[0,6,1,2,3,4,5]
export const chapters=[
  ['Canal Street','Chinatown','00:17','Someone put a price on your head. The courier who took the job is two blocks away at Five Lanterns.'],
  ['Five Lanterns','Chinatown','00:32','The courier left the drop in a takeout bag. Find the receipt before the kitchen closes.'],
  ['Atlantic Terminal','Brooklyn','01:11','A locker key. A train ticket. And a ledger of every contract in the city, signed by the same man.'],
  ['The Meridian','Midtown','02:04','The name on the ledger is Vale. His private elevator runs straight to the roof.'],
  ['Meridian Roof','Midtown','02:21','Vale left his people behind. Cross the roof to the service entrance of his club.'],
  ['Eclipse','Midtown','02:36','Vale is waiting in the back of the club. Close the account.'],
  ['Doyers Alley','Chinatown','00:23','The restaurant is locked down. Follow the steam through the service yards to the kitchen door.']
]
const stats={
  guard:[65,2.2,10,1.4,8.6], runner:[47,4.65,14,.96,0], heavy:[138,1.8,12,1.84,7.4], ace:[88,3.25,12,1.14,9.4], boss:[820,2.45,14,.85,10.2]
}
function human(id,kind,x,z,gun,rand){
  return {id,kind,x,z,yaw:id===0?Math.PI:rand()*.9-.45,vx:0,vz:0,gun,recoil:0,reload:0,dash:0,hurt:0,dead:false,age:0,fall:0,style:id%6,seed:rand(),hp:id===0?100:stats[kind][0],cd:0,alert:false,tell:0,stun:0}
}
const INF=1e6
export function wallDist(layout,x,z,dx,dz,limit,impact){
  const u=1/(dx||1e-9),v=1/(dz||1e-9)
  for(const wall of layout.walls){
    const left=(wall.l-x)*u,right=(wall.r-x)*u,top=(wall.t-z)*v,bottom=(wall.b-z)*v
    const first=Math.max(0,Math.min(left,right),Math.min(top,bottom))
    if(first<limit&&first<=Math.min(Math.max(left,right),Math.max(top,bottom))){
      limit=first
      if(impact)impact.wall=wall
    }
  }
  return limit
}
export function sees(m,a,b){
  const d=distance(a,b)
  return d<.001||wallDist(m,a.x,a.z,(b.x-a.x)/d,(b.z-a.z)/d,d)>=d-.005
}
export function clear(m,x,z,r=.38){
  return Math.abs(x)<m.w/2-r && Math.abs(z)<m.d/2-r&&!m.walls.some(w=>x>w.l-r&&x<w.r+r&&z>w.t-r&&z<w.b+r)
}
function move(m,p,dx,dz,r=.35){
  p.x=clamp(p.x+dx,-m.w/2+r,m.w/2-r)
  for(const w of m.walls)if(p.z>w.t-r&&p.z<w.b+r&&p.x>w.l-r&&p.x<w.r+r)p.x=dx>0?w.l-r:w.r+r
  p.z=clamp(p.z+dz,-m.d/2+r,m.d/2-r)
  for(const w of m.walls)if(p.x>w.l-r&&p.x<w.r+r&&p.z>w.t-r&&p.z<w.b+r)p.z=dz>0?w.t-r:w.b+r
}
// Shared direction field. Moving the character by a cell updates every pursuit.
export class Field{
  constructor(m){
    this.m=m;this.w=Math.round(m.w*2);this.d=Math.round(m.d*2)
    const n=this.w*this.d
    this.nodes=Array.from({length:n},(_,i)=>({x:(i%this.w+.5-this.w/2)*.5,z:(Math.floor(i/this.w)+.5-this.d/2)*.5}))
    this.free=this.nodes.map(v=>clear(m,v.x,v.z,.36));this.revision=m.revision
    this.dist=new Int16Array(n)
    this.q=new Int16Array(n);this.goal=-1
    this.links=this.nodes.map((_,i)=>this.free[i]?[i-1,i+1,i-this.w,i+this.w].filter(j=>this.free[j]):[])
  }
  closest(p){
    const i=clamp(Math.floor(p.x*2+this.w/2),0,this.w-1)+this.w*clamp(Math.floor(p.z*2+this.d/2),0,this.d-1)
    if(this.free[i])return i
    let best=INF,j=0
    for(let n=0;n<this.nodes.length;n++)if(this.free[n]){
      const d=distance(p,this.nodes[n])
      if(d<best){best=d;j=n}
    }
    return j
  }
  // Only blocked cells in the removed footprint can become walkable.
  open(w){
    for(let z=Math.max(0,Math.floor(this.d/2+w.t*2-1));z<Math.min(this.d,this.d/2+w.b*2+1);z++)
    for(let x=Math.max(0,Math.floor(this.w/2+w.l*2-1));x<Math.min(this.w,this.w/2+w.r*2+1);x++){
      const i=x+z*this.w,v=this.nodes[i]
      if(this.free[i]||!clear(this.m,v.x,v.z,.36))continue
      this.free[i]=true
      for(const j of [i-1,i+1,i-this.w,i+this.w])if(this.free[j]){
        this.links[i].push(j);this.links[j].push(i)
      }
    }
    this.goal=-1
  }
  target(p){
    if(this.revision!==this.m.revision){
      for(let i=this.revision;i<this.m.revision;i++)this.open(this.m.removed[i])
      this.revision=this.m.revision
    }
    const k=this.closest(p)
    if(k===this.goal)return
    this.goal=k;this.dist.fill(30000);this.dist[k]=0
    let head=0,tail=1;this.q[0]=k
    while(head<tail){
      const i=this.q[head++]
      for(const j of this.links[i])if(this.dist[j]===30000){this.dist[j]=this.dist[i]+1;this.q[tail++]=j}
    }
  }
  walk(p,n=4){
    let i=this.closest(p)
    for(let t=0;t<n;t++){
      let j=i
      for(const k of this.links[i])if(this.dist[k]<this.dist[j])j=k
      const v=this.nodes[j],a=angle(p,v),r=Math.min(distance(v,p),.45)
      if(j===i||!clear(this.m,p.x+Math.sin(a)*r,p.z+Math.cos(a)*r,.345))break
      i=j
    }
    return this.nodes[i]
  }
  place(p){
    let i=this.closest(p)
    if(this.dist[i]===30000){
      let d=INF
      for(let j=0;j<this.dist.length;j++)if(this.dist[j]<30000&&distance(p,this.nodes[j])<d){d=distance(p,this.nodes[j]);i=j}
    }else if(clear(this.m,p.x,p.z,.37))return
    Object.assign(p,this.nodes[i])
  }
}
import {factionAt,races} from './ascent-data.js'
export const invasionRoll=r=>random(Math.imul(floorSeed(r,0xb4c93e52),0x85ebca6b))()<.1
const warDeck=[
 ['rush','graves','halo'],['signature','grid','chain'],['signature','sweep','cross'],
 ['signature','bloom','graves'],['signature','rush','spokes'],['signature','chain','echo'],
 ['signature','cross','bounce'],['signature','echo','lanes'],['signature','spokes','grid'],
 ['signature','halo','tide'],['signature','groove','sweep']
]
export class Game{
  constructor(map,carry={}){
    // Share immutable scenery across retries. Damage belongs to this run.
    const base=map.base||map
    map={...base,base,walls:base.walls.slice(),removed:[],revision:0}
    this.map=map;this.level=map.level
    this.run=carry.run??null
    this.stats=this.run?playerStats(this.run):null
    this.difficulty=this.run?pressure(this.run.floor):null
    this.rand=random(this.run?floorSeed(this.run,0x2612875):108+map.level)

    this.deflectRoll=random(this.run?floorSeed(this.run,0x7562a):Math.floor(Math.random()*4294967296))
    this.penetrationRoll=random(this.run?floorSeed(this.run,0xd135419):491+map.level)
    const record=this.run||carry
    this.props=map.props.map(p=>({...p,life:p.hp,stage:0}))
    this.stages=[]
    this.details=this.props.filter(p=>!p.solid)
    this.changed=[]
    this.visual=random(carry.fxSeed??Math.floor(Math.random()*4294967296))
    this.blood=carry.blood!==false
    this.field=new Field(map);this.field.target(map.start)
    this.guns=(record.guns||[0]).slice()
    this.owned=(record.owned||this.guns).slice()
    this.ammo=arsenal.map(g=>this.capacity(g.id));this.events=[];this.shots=[]
    this.hero=human(0,'hero',map.start.x,map.start.z,record.equipped||0,this.rand)
    Object.assign(this.hero,{bladeKind:arsenal[this.hero.gun].melee,stamina:1,sprinting:false,sprintLocked:false,sprintDelay:0})
    this.foes=map.foes.map(({x,z,kind},i)=>human(i+1,kind,x,z,({runner:0,guard:0,heavy:2,ace:1,boss:5})[kind],this.rand))
    this.items=map.items.map(a=>({...a}))
    this.hero.hp=this.hero.maxHp=this.stats?.maxHp??100
    for(const p of this.foes)p.maxHp=p.hp
    if(this.run){
      this.foes.forEach((p,i)=>p.variant=map.foes[i].variant)
      armEnemies(this.run,this.foes,this.difficulty)
      this.reserve=newReserve(this.stats?.c?.reserveBonus||0)
      this.cash=record.cash;this.xp=record.xp;this.stims=record.stims;this.armor=record.armor
    }
    this.hazards=[]
    this.spellBolts=[]
    this.groundZones=[]
    this.actors=[this.hero,...this.foes]
    for(const p of this.foes)if(p.kind==='boss')assignBoss(this,p)
    for(const p of [...this.actors,...this.items])this.field.place(p)
    this.kills=0;this.score=record.score||0;this.chain=0;this.timer=0;this.longest=record.longest||0
    this.time=0;this.focus=1;this.slow=false;this.dashCd=0;this.inv=0;this.cd=0;this.ready=0
    this.danger=0;this.finish='';this.stop=0;this.flourish=0;this.pick=null;this.easy=!this.run&&!!carry.easy;this.real=0;this.bills=[];this.inFlight=0
    if(this.run){setupRun(this);suit(this,this.hero);if(this.stats.role!=='Gunner')this.items=this.items.filter(i=>i.kind!=='ammo')}
  }
  walk(actor,dx,dz){move(this.map,actor,dx,dz)}
  capacity(id){return capacityFor(arsenal[id],this.stats)}
  emit(type,p,props){this.events.push({type,x:p.x,z:p.z,...props})}
  // The solo HUD owns the original host counters. Guests store the same
  // counters on their own actors, sharing only the list of unlocked gear.
  equip(g,h=this.hero){
    const state=h===this.hero?this:h
    if(this.run&&!this.run.cheated&&!cheatFlags.unlockCrossClass&&!compatible(this.run,arsenal[g])||h.execution||!this.guns.includes(g)||g===h.gun)return
    h.linkMove=null
    h.bladeKind=arsenal[g].melee;h.swing=0;h.comboUntil=0;h.pendingSwing=null;h.buffer=0;h.guardBlend=0;h.slashSide=undefined;h.swingIndex=undefined;h.guarding=false;h.deflect=0;h.combo=0;h.finisher=0
    h.gun=g;h.reload=0;h.settle=0
    if(this.stats?.c?.swapSurge>0)h.swapSurgeUntil=this.time+2.5
    state.cd=pveStats(g,{stats:this.stats,parts:this.story?.save.mastery?.[g]?.parts}).handling*.6*(1-.2*(this.run?.buffs.swap||0))
    this.emit('equip',h,{gun:g})
  }
  reload(h=this.hero){
    if(arsenal[h.gun].melee||arsenal[h.gun].cast)return
    const state=h===this.hero?this:h
    if(!h.reload&&(!this.run||this.reserve[arsenal[h.gun].family]>0)&&state.ammo[h.gun]<this.capacity(h.gun)){h.reload=.001;this.emit('reload',h)}
  }
  take(p,h=this.hero){
    const state=h===this.hero?this:h
    if(p.taken)return
    if(this.run){
      if(p.kind==='ammo'){
        const family=p.family
        const routeScale=this.run.route===2?.78:1
        const yieldMult=(1+.25*(this.run.buffs.salvage||0)+(this.stats?.c?.ammoYield||0))*routeScale
        const amount=Math.min(Math.round(ammoPack(family)*yieldMult),ammoMax(family)-this.reserve[family])
        if(amount<=0)return
        this.reserve[family]+=amount
        this.emit('collect-ammo',p,{family,amount})
      }else{
        if(p.kind!=='stim'||this.stims>=MAX_STIMS)return
        this.stims++
        this.emit('collect-stim',p)
      }
    }else if(p.kind==='med'){if(h.hp>=h.maxHp)return;h.hp=Math.min(h.maxHp,h.hp+45);this.emit('heal',p)}
    else {
      if(this.story&&this.guns.length>=MAX_GUNS&&!this.guns.includes(p.kind))return
      if(!this.guns.includes(p.kind))this.guns.push(p.kind)
      this.equip(p.kind,h);state.ammo[p.kind]=this.capacity(p.kind);h.reload=0
      this.emit('acquire',p,{gun:p.kind})
    }
    p.taken=true
  }
  reflect(h,source){
    if(source.ttl==null||this.deflectRoll()>=.25)return
    const candidates=this.foes.filter(p=>!p.dead&&!p.captured&&!p.rideCar&&p.rideActive!==false&&
      distance(h,p)<=10&&sees(this.map,h,p))
    if(!candidates.length)return
    const target=candidates[Math.floor(this.rand()*candidates.length)]
    const yaw=angle(h,target)
    this.emit('rebound',h,{yaw,tx:target.x,tz:target.z})
    this.hit(target,target.hp+(target.plating||0)+1,yaw,h)
  }
  hit(p,dmg,yaw,source=this.hero,weaponKill=true,offset=0){
    const ally=p===this.hero||this.party?.includes(p)
    const h=ally?p:source
    const state=p===this.hero?this:p
    if(p.dead||p.execution||p.captured||p.deployUntil>this.time||ally&&(p.dash||this.real<p.counterSafeUntil))return
    if(ally&&cheatFlags.godMode)return
    if(!ally&&cheatFlags.oneHitKill)dmg=Math.max(dmg,(p.hp||0)+(p.plating||0)+9999)
    if(ally){
      if(p.guarding&&!p.guardBroken&&(source.ttl!=null||source.kind==='runner'||source.brawl!=null||source.kind==='heavy'||source.kind==='boss'||source.duel!=null)){
        const impact=yaw+Math.PI
        // Directional frontal blocking arc (~±106° around facing/aim yaw); rear flank hits bypass block.
        const frontOff=Math.abs(Math.atan2(Math.sin(impact-p.yaw),Math.cos(impact-p.yaw)))
        if(frontOff<=1.85){
          const gRed=this.stats?.c?.guardBonus||0
          const heavyHit=source.kind==='boss'||source.kind==='heavy'||source.ion||dmg>=32
          const baseDrain=(this.run?.buffs.buckler?.19:.25)*(heavyHit?1.32:1)
          p.guardCharge=Math.max(0,(p.guardCharge??1)-Math.max(.08,baseDrain*(1-gRed)))
          if(p.guardCharge<1e-6){
            p.guardCharge=0;p.guardBroken=true;p.guarding=false
          }
          p.guardDelay=rechargeDelay
          p.deflect=1;p.deflectSide=p.deflectSide===1?-1:1
          p.riposteUntil=this.time+.85
          state.focus=Math.min(1,(state.focus??1)+.08)
          p.guardAngle=impact
          this.emit('deflect',p,{yaw:impact,side:p.deflectSide,kind:p.bladeKind,gun:p.gun,broken:p.guardBroken,heavy:heavyHit,seat:p.seat})
          this.reflect(p,source)
          if(this.run?.buffs.discharge)pulse(this,p,p,3,this.stats.evo.storm?150:75)
          if(this.stats?.c?.parryNova>0)pulse(this,p,p,3.6,this.stats.c.parryNova/(this.stats.damage||1))
          // Balanced mitigation: normal blocks fully negate incoming damage; guard-breaking heavy blows bleed 25% chip.
          if(!p.guardBroken||!heavyHit)return
          dmg*=.25
        }
      }
      if(state.inv>0)return
      state.inv=.34
      if(this.run){
        this.tookHit=true;p.revenge=this.time+3
        const attacker=this.foes[source.owner-1]||source
        this.metric.source=attacker.duel?.name||attacker.variant||attacker.kind||'Crossfire'
        if(attacker.elite===5&&!attacker.dead)attacker.hp=Math.min(attacker.maxHp,attacker.hp+dmg)
        if(this.run.buffs.bleed)state.focus=Math.min(1,(state.focus??1)+.08)
        if(this.run.buffs.thorns)pulse(this,p,p,3,35)
      }
      if(this.story)dmg=storyDamage(this.story,p,dmg,source.bullet)
      else dmg*=this.stats?Math.max(.28,1-(this.stats.mitigation??this.stats.armor)):this.easy?.52:1
      if(this.run&&arsenal[p.gun].melee){
        const meleeMit=Math.min(.42,.1*(this.run.buffs.brace||0)+(p.swing>0?Math.min(.30,this.stats?.c?.swingArmor||0):0))
        dmg*=1-meleeMit
      }
      if(p.shield>0){
        const block=Math.min(p.shield,dmg)
        p.shield-=block;dmg-=block
        p.shieldDelay=4.5/(this.stats?.c?.shieldRegen||1)
        this.emit('field',p,{shape:12,tint:p.shield?0x4cefff:0xffab56,area:1,broken:!p.shield})
        if(this.stats?.c?.shieldThorns>0)pulse(this,p,p,3.2,this.stats.c.shieldThorns/(this.stats.damage||1))
        if(!p.shield&&this.stats?.c?.shieldNova>0)pulse(this,p,p,4.6,this.stats.c.shieldNova/(this.stats.damage||1),.9)
        if(dmg<=0)return
      }
      if(p.aegisUntil>this.time)dmg*=.5
      if(this.armor>0){
        const absorbed=Math.min(this.armor,Math.floor(dmg/2))
        this.armor-=absorbed;dmg-=absorbed
      }
      this.chain=0;state.danger=yaw
    }
    if(!ally&&this.run){
      dmg=cardHit(this,p,h,dmg)*(p.ward>this.time?.73:1)*(this.mods.includes(8)?1.5:1)
      const trait=arsenal[h.gun].trait
      if(trait===0&&(h.ammo||this.ammo)[h.gun]>=this.capacity(h.gun)/2||trait===5&&(p.elite||p.duel))dmg*=1.25
      if(trait===1&&this.trigger%4===0)p.chilledUntil=this.time+1
      const totals=this.metric.damage
      totals[h.gun]=(totals[h.gun]||0)+Math.min(dmg,p.hp)
    }
    if(p.plating>0){
      const ignore=ally?0:Math.min(.75,this.stats?.c?.armorIgnore||0)
      const blocked=Math.min(p.plating,dmg*.55*(1-ignore))
      p.plating-=blocked;dmg-=blocked
      this.emit('spark',p,{armor:true,broken:!p.plating})
    }
    const b=this.run?.buffs
    p.hp-=dmg;p.hurt=1;p.alert=true
    if(ally&&p.hp<=0&&b?.lifeline&&!this.rescued){
      this.rescued=true;p.hp=1;state.inv=1
      this.emit('stim',p)
    }
    if(ally&&p.hp<=0&&b?.immortal&&this.run.deathless!==Math.floor((this.run.floor-1)/10)){
      this.run.deathless=Math.floor((this.run.floor-1)/10);p.hp=1;state.inv=2;this.emit('stim',p)
    }
    if(p!==h&&p.elite!==2&&p.kind!=='boss'&&p.kind!=='heavy')p.stun=Math.max(.11,p.stun||0)
    if(p.hp>0){this.emit('hit',p,{yaw,hero:p===h,scale:ally?undefined:impactScale(arsenal[h.gun])});return}
    p.pendingSwing=p.brawl=null
    p.dead=true;p.hp=0;p.lastImpact=this.trigger;p.fall=yaw;p.style=Math.floor(this.visual()*10);p.dash=p.reload=0
    if(ally)p.sprinting=false
    // Elemental kills are rolled first so the cut and slide logic can see the hold.
    if(!ally){
      const element=p.strikeTrigger===this.trigger?p.strikeElement:p.coatingTrigger===this.trigger?coatingElement[p.coatingKind]:null
      const fx=rollDeathFx(element,this.stats?.role==='Mage'?.25:.1,()=>this.visual())
      if(fx){fx.born=p.age;p.deathFx=fx}
    }
    if(ally){
      p.cuts=[]
      p.speed=clamp(dmg*.055,2.3,6.3)
      if(p.style===6||p.style===9)p.speed+=1.65
    }else{
      this.fallResponse(p,h.gun,yaw,offset)
      if(p.deathFx?.hold)p.vx=p.vz=0
    }
    const reward=this.run&&p!==h?{...bounty(p.kind)}:null
    if(reward){
      const e=this.stats.evo
      reward.cash=Math.round((reward.cash+(e.dividend?6:3)*(b.bounty||0)+(b.hunt&&p.elite?45:0)+(b.cashback&&h.boost?4:0))*this.cashFactor)
      reward.xp=Math.round((reward.xp+2*(b.study||0)+(e.school?5:0))*this.xpFactor)
      if(p.duel?.warlord){
        Object.assign(reward,p.prize)
        this.emit('conquest',p,{...reward,name:p.duel.name,race:p.duel.asc})
        this.emit('detonate',p,{radius:3,yaw})
      }
      if(arsenal[h.gun].melee)this.metric.melee++
      if(p.duel&&!p.duel.warlord)this.metric.bosses++
      if(p.coatingTrigger===this.trigger&&this.trigger)this.metric.elemental++
      this.cash+=reward.cash;this.xp+=reward.xp
      scatterCash(this,p,reward.cash,yaw)
    }
    if(!p.offstage)this.emit('death',p,{...reward,yaw,hero:p===h,heavy:p.speed>4||p.kind==='boss',style:p.style,cuts:p.cuts,scale:p.impactScale,held:!!p.deathFx?.hold})
    if(ally){
      if(this.party){
        p.downed=true;p.revive=0;p.age=0;p.vx=p.vz=0
        if(this.party.some(a=>!a.dead))return
      }
      this.finish='down';return
    }
    this.kills++;this.chain++;this.timer=3.15+.75*(b?.timer||0);this.longest=Math.max(this.longest,this.chain)
    if(b?.breath)h.stamina=Math.min(1,h.stamina+.12*b.breath)
    if(b?.plate&&this.chain%4===0)this.armor=Math.min(MAX_ARMOR,this.armor+3*b.plate)
    if(arsenal[h.gun].melee&&weaponKill){
      h.hp=Math.min(h.maxHp,h.hp+4*(b?.drain||0))
      if(b?.veil)this.inv=Math.max(this.inv,.35)
    }
    if(this.story)payEnemy(this,p)
    if(this.story&&weaponKill)creditKill(this,h)
    this.score+=(p.kind==='boss'?1600:p.kind==='heavy'?240:120)*Math.min(6,this.chain)
    const meter=h===this.hero?this:h
    meter.focus=Math.min(1,(meter.focus??1)+(this.stats?.refund??.17))
    const healScale=this.run?.route===2?.65:1
    h.hp=Math.min(h.maxHp,h.hp+(this.stats?.heal??(this.easy?10:4))*healScale)
    this.stop=this.party?0:p.kind==='boss'?.1:arsenal[h.gun].melee?.009:.021
    if(this.run){
      const w=arsenal[h.gun]
      if(w.trait===3)meter.focus=Math.min(1,meter.focus+.12)
      if(w.trait===4)h.hp=Math.min(h.maxHp,h.hp+2)
      if(p.elite===6||p.elite===3)for(let j=0;j<8;j+=p.elite===6?1:4)this.volley(p,0,5,6,j*Math.PI/4)
      onKill(this,h,p,h===this.hero?this:h,w)
      onClassKill(this,h,p)
    }
    if(this.run&&p.duel&&!this.invaded&&invasionRoll(this.run))this.deployMech(p,reward)
    if(this.kills===this.foes.length){
      this.shots.length=0;this.hazards.length=0
      this.flourish=.65
      if(!p.duel?.warlord)this.emit('clear',this.map.exit)
    }
  }
  get remaining(){return this.foes.length-this.kills-(this.warlord&&!this.warlord.dead?1:0)}
  deployMech(boss,reward){
    const team=(this.party||[this.hero]).filter(h=>!h.dead)
    const score=spot=>{
      const near=Math.min(...team.map(h=>distance(h,spot)))
      return Math.abs(near-7)+(near<4?50:0)+(team.some(h=>sees(this.map,spot,h))?0:7)
    }
    const spot=[this.map.start,this.map.exit,...this.map.foes].sort((a,b)=>score(a)-score(b))[0]
    const p=this.addPilot(spot.x,spot.z,boss)
    p.prize={cash:reward.cash*5,xp:reward.xp*5}
    p.deployUntil=this.time+1.1
    this.emit('intercept',p,{bounty:p.prize.cash,xp:p.prize.xp,name:p.duel.name,race:p.duel.asc})
    this.emit('field',p,{tint:p.duel.light,shape:12,area:4})
    this.emit('detonate',p,{radius:2.25,yaw:0,secondary:true})
  }
  addPilot(x,z,boss=this.foes.find(a=>a.duel)){
    this.invaded=true
    const r=this.run,i=factionAt(r.floor)+1
    const [,race,,,color,light]=races[i-1]||[0,'Human',0,0,0x36475e,0xff6f37]
    const gun=[105,101,102,99,103,100,104,107,99,105,106][i]
    const p=this.warlord=human(this.foes.length+1,'boss',x,z,gun,random(floorSeed(r,0x381)))
    p.duel={pilot:i===0,warlord:true,asc:i,name:race+' Warlord',color,light,deck:warDeck[i],phase:1,cycle:0,wait:.65,
      move:'Breach',hint:'Optional · Exit or fight for 5× rewards',marks:[],turn:false,remix:1}
    p.outfit='warlord-'+i;p.alert=true;p.cd=.95
    p.soloHp=(boss?.soloHp||boss?.maxHp||820)*5
    p.hp=p.maxHp=(boss?.maxHp||820)*5
    this.field.place(p)
    this.foes.push(p);this.actors.push(p)
    return p
  }
  fallResponse(p,gun,yaw,offset=0){
    const scale=p.impactScale=impactScale(arsenal[gun])
    p.cuts=[]
    const weapon=arsenal[gun],mass=p.duel?1.8:p.kind==='heavy'?1.4:p.kind==='runner'?.86:1
    const impulse=(p.impulse||1)*(weapon.blast?1.6:weapon.cast?1.13:1)/mass
    p.knockback=Math.min(4,(1+scale*1.84)*impulse)
    p.exitBias=offset
    p.bleedTime=this.blood&&!p.rideCar?1+2*this.visual():0
    if(p.bleedTime)this.finishEffect(p,scale,yaw)
    p.speed=2.1+3.05*scale+((p.style===6||p.style===9)?.4+scale*.8:0)
    if(p.flinchTime===1&&arsenal[gun].melee){
      const profile=responses[p.flinch]
      p.fall=yaw+profile[7]*p.flinchSide
      p.speed*=isKick(p.flinch)?1.46:isThrust(p.flinch)?.67:1
    }
    const force=p.speed*impulse
    const x=Math.sin(p.fall)*force+p.vx*.58,z=Math.cos(p.fall)*force+p.vz*.58
    p.fall=Math.atan2(x,z);p.speed=clamp(Math.hypot(x,z),1.1,16)
  }
  finishEffect(p,scale,yaw){
    const r=this.visual
    // Light hits can take one limb. Preserve the higher rates on heavy hits.
    const chance=Math.max(.30,1.22*(scale-.23))
    if(!p.finishParts&&r()>=chance)return
    const add=(part,side)=>{
      const head=part==='head',arm=part==='arm',offset=head?0:arm?.23:.11
      const x=p.x+side*offset*Math.cos(p.yaw),z=p.z-side*offset*Math.sin(p.yaw)
      const a=yaw+side*(.52+r()*1.14),vx=Math.sin(a),vz=Math.cos(a)
      const range=Math.max(0,wallDist(this.map,x,z,vx,vz,(.55+.8*scale)+r()*2.1*scale)-.23)
      p.cuts.push({part,side,x,z,y:head?1.68:arm?1.35:.89,dx:range*vx,dz:range*vz,
        duration:.56+r()*.28,apex:.24+scale*(.2+r()*.61),spin:side*(1+r()*1.45),yaw:a})
    }
    if(p.finishParts){
      for(const part of p.finishParts)add(part,part==='head'?0:part==='leg'?-1:1)
      return
    }
    if(scale>.65){
      const finish=r()
      if(finish<.09+.3*(scale-.65)){
        add('head',0)
        p.cuts[0].whole=true
        for(const side of [-1,1]){add('arm',side);add('leg',side)}
        p.style=6
        return
      }
      if(finish<.31+.36*(scale-.65)){add('waist',0);p.style=2;return}
    }
    const roll=r(),side=r()<.5?-1:1
    if(scale>=.4&&roll<.34){add('head',0);p.style=r()<.55?7:6}
    else if(roll<.69){add('arm',side);p.style=r()<.55?8:5}
    else{add('leg',side);p.style=r()<.6?9:2}
    if(scale>=.47&&r()<.14*scale)add(roll<.69?'leg':'arm',-side)
  }
  damage(p,amount,yaw,x,z){
    if(!p||p.life<=0)return
    const old=p.life
    p.life=Math.max(0,old-amount)
    const stage=!p.life?3:p.life<=p.hp*.48?2:1
    if(stage>p.stage){
      p.stage=stage
      const event={id:p.id,prop:p.id,kind:p.kind,stage,yaw,px:x,pz:z}
      this.stages.push(event)
      if(stage<3)this.emit('damage-prop',p,event)
    }
    if(p.life===0){
      this.changed.push(p.id)
      for(const child of this.props)if(child.parent===p.id&&child.life>0){
        child.life=0;child.stage=3;this.changed.push(child.id)
        this.stages.push({id:child.id,stage:3,px:child.x,pz:child.z,yaw})
      }
      if(p.solid){
        const m=this.map
        m.walls=m.walls.filter(w=>{
          if(w.prop!==p.id)return true
          m.removed.push(w);m.revision++
          return false
        })
      }
    }
    this.emit('breakage',p,{object:p,yaw,px:x,pz:z,broken:p.life===0,first:old===p.hp})
  }
  strike(x,z,dx,dz,t,wall,power,yaw){
    // Fragile dressing can shatter on the way past without eating a hit.
    let nearest=null,depth=t+1.5
    for(const p of this.details){
      if(!p.life)continue
      const u=p.x-x,v=p.z-z,along=u*dx+v*dz
      const pad=wall&&p.parent===wall.prop&&p.parent!=null?1.45:.08
      if(along<0||along>t+pad||along>=depth)continue
      if(Math.abs(u*dz-v*dx)>.5*(p.w*Math.abs(dz)+p.d*Math.abs(dx))+.067)continue
      depth=along;nearest=p
    }
    if(nearest)this.damage(nearest,power,yaw,nearest.x,nearest.z)
    if(wall)this.damage(this.props[wall.prop],power,yaw,x+dx*t,z+dz*t)
  }
  hitFalling(dx,dz,limit,yaw,scale,h=this.hero){
    // A follow-through affects the falling pose only. It does not consume
    // a combat hit, award another kill, or redirect aim from a live target.
    let target=null,point=null,best=Infinity,joint
    for(const e of this.foes){
      if(!e.dead||e.age>1.38||e.lastImpact===this.trigger||e.rag?.grounded)continue
      const nodes=e.rag?.nodes
      for(let i=0;i<(nodes?.length??1);i++){
        const node=nodes?.[i]
        if(node?.detached)continue
        const v=node?.p??e
        const x=v.x-h.x,z=v.z-h.z
        const along=x*dx+z*dz
        if(along<=0||along>limit)continue
        // The targeting plane is at chest height. Allow for perspective as
        // the body drops below it, particularly for shots across the screen.
        const off=x*dz-z*dx,projected=off-((1.12-(v.y??1.12))*.54)*dx
        const gap=Math.min(Math.abs(off),Math.abs(projected))
        const radius=!node ? .43 : i<4 ? .32 : node.radius+.112
        if(gap>radius)continue
        const cost=along+gap*.26
        if(cost<best){target=e;point=v;best=cost;joint=node?i:undefined}
      }
    }
    if(!target)return
    const {x,y=1.22,z}=point,strength=1.95+2.55*scale
    target.lastImpact=this.trigger
    if(target.rag)target.rag.impact(x,y,z,yaw,strength)
    else (target.pendingImpacts??=[]).push({x,y,z,yaw,strength})
    const reach=wallDist(this.map,x,z,dx,dz,1.48)
    this.emit('bodyhit',point,{yaw,y,reach,scale,joint,strength,target:target.id})
  }
  tryCounter(h,state){
    let attacker
    for(const p of this.foes){
      if(!counterReady(p)||p.brawlTarget!==h.id||p.dead||p.captured||distance(h,p)>COUNTER_RANGE||!sees(this.map,h,p))continue
      if(!attacker||p.brawl<attacker.brawl)attacker=p
    }
    if(!attacker)return false
    const w=arsenal[h.gun]
    const variant=h.lastCounter=(h.lastCounter||0)%3+1
    h.pendingSwing=null
    h.buffer=h.reload=h.guardBlend=h.deflect=0
    h.slashSide=variant===2?1:-1
    h.counterMove=counterMove(w,variant)
    h.linkMove=w.melee&&w.melee!==2?'return':'jab'
    h.slashHit=true
    state.cd=0
    const yaw=angle(h,attacker)
    if(this.run?.buffs.dilation)state.freeUntil=this.real+2
    this.emit('counter',h,{yaw})
    this.startExecution(h,attacker,yaw,variant)
    return true
  }
  startExecution(h,p,yaw,variant){
    h.finisher=variant
    // Keep the first strike moving into the paired action. The two actors
    // turn into position over the first beat rather than snapping together.
    const move=finishFor(h)
    const span=isKick(move)?(move==='highKick'?.86:1.02):[.94,.92,.81,1.19,1.04,1.4,1.45][h.bladeKind||0]
    const near=clamp(distance(h,p)-span,-.42,1.6)
    h.swingDuration=[.76,.87,.96][variant-1]/meleeTempo
    const sidestep=h.slashSide*[0,-.34,0,.41][variant]
    h.execution={target:p.id,start:this.real,duration:h.swingDuration,yaw,near,travel:0,
      facing:h.yaw,other:p.yaw,sidestep,offset:0,move}
    h.swing=1;h.guarding=false;h.dash=h.vx=h.vz=0
    h.sprinting=false
    p.brawl=null
    p.captured=true;p.vx=p.vz=p.tell=p.lunge=0;p.sequence=null
    p.hurt=1
    if(!h.counterMove)this.emit('katana',h,{hero:true,hit:true,kind:h.bladeKind,yaw,contact:true,move:strikeFor(h)})
  }
  animateExecution(h,state){
    const q=h.execution,p=this.foes.find(e=>e.id===q.target)
    const t=Math.min(1,(this.real-q.start)/q.duration)
    h.swing=1-t
    const facing=smooth(0,.25,t)
    const aim=p&&!q.done?angle(h,p):q.aim??q.yaw
    h.yaw=q.facing+Math.atan2(Math.sin(aim-q.facing),Math.cos(aim-q.facing))*facing
    if(!p||(t>=1&&q.done)){
      if(p){p.captured=false;p.reaction=0}
      // Wall-clock game seconds keep the grace period independent of Focus and hit stop.
      if(h.counterMove)h.counterSafeUntil=this.real+.5
      h.counterMove=h.linkMove=null
      h.execution=null;h.swing=0;h.finisher=0;h.slashSide*=-1
      state.cd=0;h.comboUntil=this.time+.35
      return
    }
    if(q.done)return
    const turn=aim+Math.PI-q.other
    p.yaw=q.other+Math.atan2(Math.sin(turn),Math.cos(turn))*facing
    const travel=q.near*smooth(0,.39,t)
    const offset=q.sidestep*smooth(.08,.51,t),across=offset-q.offset
    const dx=Math.sin(q.yaw),dz=Math.cos(q.yaw)
    move(this.map,h,dx*(travel-q.travel)+dz*across,dz*(travel-q.travel)-dx*across)
    q.travel=travel;q.offset=offset;q.aim=aim
    p.reaction=smooth(.12,.32,t)*(1-smooth(.36,FINISH,t))*(q.move==='chop'?.94:q.move==='upper'?.76:.32)
    if(t>=.43&&!q.beat){
      q.beat=true
      this.emit('katana',h,{hero:true,kind:h.bladeKind||2,yaw:aim,windup:true,move:q.move})
    }
    if(t<FINISH)return
    q.done=true;p.captured=false;p.reaction=0
    const outcomes=[null,[[],[],['arm']],[[],[],[]],[['head'],['leg'],['arm']],
      [['arm'],[],['head']],[['head'],[],['arm']],[['arm'],['head'],['leg']]]
    p.finishParts=!h.bladeKind||isKick(q.move)?[]:outcomes[h.bladeKind][h.finisher-1]
    if(arsenal[h.gun].cast){
      h.castSide=-1;h.castBeat=1
      const w=arsenal[h.gun]
      this.emit('field',h,{tx:p.x,tz:p.z,tint:w.tint,mode:w.mode,shape:2,area:1.3})
      p.impulse=2
    }
    react(p,q.move,h.slashSide,aim)
    this.emit('clash',p,{yaw:aim,kind:h.bladeKind,heavy:true,side:h.slashSide,move:q.move})
    this.hit(p,p.hp+(p.plating||0)+1,aim,h)
    delete p.finishParts;delete p.impulse
    this.stop=this.party?0:.027
    this.emit('katana',h,{hero:true,hit:true,kind:h.bladeKind||2,yaw:aim,finish:h.finisher,contact:true,move:q.move})
  }
  // Score visible enemies without drawing a lock marker. Movement steers a
  // chain, while a stationary player can bias it with the pointer.
  meleeTarget(h,intent,reach){
    let best=Infinity,target=null
    for(const p of this.foes){
      if(p.dead||p.captured||p.rideActive===false)continue
      const d=distance(h,p)
      if(d>reach+1.18)continue
      const off=1-Math.cos(angle(h,p)-intent)
      const score=d+off*1.12-(p.id===h.nearId?.22:0)
      if(score<best&&sees(this.map,h,p)){best=score;target=p}
    }
    return target
  }
  // Resolve each sweep at contact, without locking movement.
  beginSwing(h,state){
    if(h.execution||h.pendingSwing||h.guarding)return
    h.linkMove=null
    const s=this.stats,c=s?.c,record=this.story?.save.mastery?.[h.gun]
    const kit=pveStats(h.gun,{stats:s,parts:record?.parts})
    const dual=h.bladeKind===4
    const inWindow=h.comboUntil>this.time
    const seq=chains[h.bladeKind||5]||chains[5]
    if(dual){
      // 10-stage Dual Saber combo (preserving Stages 1–4 + 6 ferocious Starkiller follow-ups):
      // 1: mainSlash -> 2: offReverseSlash -> 3: mainStab -> 4: cyclone ->
      // 5: xCross -> 6: reverseSweep -> 7: twinFlurry -> 8: risingFlip -> 9: spinCleave -> 10: twinFinisher
      h.combo=inWindow?(h.combo%seq.length)+1:1
      h.swingIndex=h.combo-1
      const stage=seq[h.swingIndex]
      h.linkMove=stage
      h.slashSide=(stage==='offReverseSlash'||stage==='reverseSweep'||stage==='spinCleave')?1:-1
      h.cycloneSpins=stage==='cyclone'?2+(c?.cycloneSpins||0):0
    }else{
      // 10-stage combos across all other melee weapon classes
      h.combo=inWindow?(h.combo%seq.length)+1:1
      h.swingIndex=h.combo-1
      h.cycloneSpins=0
      h.linkMove=seq[h.swingIndex]
      h.slashSide=h.slashSide===1?-1:1
    }
    const moveName=strikeFor(h)
    const cyc=isCyclone(moveName),spinMove=isSpinAttack(moveName),flurry=moveName==='twinFlurry'
    h.swing=1;h.finisher=0;h.slashHit=false;h.buffer=0
    const rateBoost=(h.rateBoostUntil>this.time?1+(c?.killRate||0):1)*
      (h.dodgeRateUntil>this.time?1+(c?.dodgeRate||0):1)*
      (h.stimFuryUntil>this.time?1+(c?.stimFury||0):1)*
      (h.hp<h.maxHp*.5&&c?.lowHpRate?1+c.lowHpRate:1)
    const baseCd=1/((kit.rate+(s&&this.chain>=3?s.streak/kit.interval:0))*rateBoost)
    const spins=cyc?(h.cycloneSpins||2):1
    state.cd=cyc?baseCd*(1.28+.24*Math.max(0,spins-2)):
      moveName==='spinCleave'?baseCd*1.12:
      moveName==='twinFinisher'?baseCd*1.16:
      baseCd
    h.swingDuration=state.cd*(spinMove?.96:.92)
    h.comboUntil=this.time+state.cd+(dual?.62:.46)+(c?.comboWindow||0)
    const target=h.dash||this.story?.ride?null:this.meleeTarget(h,h.intent??h.yaw,kit.reach)
    const gap=target?distance(h,target):0
    const span=moveName==='highKick'?.79:kit.reach*(h.bladeKind>=5?.47:.62)
    const travel=target?clamp(gap-span,0,moveName==='mainStab'||moveName==='twinFinisher'?2.25:h.bladeKind>=5?1.87:1.52):0
    const ticks=cyc?Array.from({length:spins},(_,i)=>.24+i*(.64/Math.max(1,spins))):
      flurry?[.24,.52]:
      [CONTACT]
    h.pendingSwing={kit,travel,span,target,startYaw:h.yaw,turn:0,ticks,tickIndex:0,moveName}
    this.emit('katana',h,{hero:true,kind:h.bladeKind,gun:h.gun,yaw:h.yaw,windup:true,move:moveName,combo:h.combo})
    if(this.run&&this.stats?.role==='Weaver'){
      const ev=cyc?'weaver-cyclone':moveName==='mainStab'?'weaver-stab':'weaver-swing'
      this.emit(ev,h,{hero:true,gun:h.gun,kind:h.bladeKind,move:moveName,reverse:moveName==='offReverseSlash'||moveName==='reverseSweep',spins,combo:h.combo})
    }
  }
  advanceSwing(h,state,dt){
    if(!h.swing)return
    const before=1-h.swing
    h.swing=Math.max(0,h.swing-dt/h.swingDuration)
    const t=1-h.swing,q=h.pendingSwing
    if(!q)return
    const target=q.target
    if(target&&!target.dead&&!h.dash&&!isCyclone(q.moveName)){
      const yaw=angle(h,target)
      const delta=yaw-q.startYaw-q.turn
      q.turn+=Math.atan2(Math.sin(delta),Math.cos(delta))
      h.yaw=q.startYaw+q.turn*smooth(0,CONTACT,t)
      const step=Math.min(Math.max(0,distance(h,target)-q.span*.92),
        q.travel*(advanceStroke(t)-advanceStroke(before)))
      if(step>0&&sees(this.map,h,target)){
        const steps=Math.ceil(step/.15)
        for(let i=0;i<steps;i++)move(this.map,h,Math.sin(yaw)*step/steps,Math.cos(yaw)*step/steps)
      }
    }
    const ticks=q.ticks||[CONTACT]
    while(q.tickIndex<ticks.length&&t+1e-8>=ticks[q.tickIndex]){
      const tickNum=q.tickIndex++
      this.meleeStrike(h,q.kit,q,tickNum)
    }
    if(q.tickIndex>=ticks.length)h.pendingSwing=null
  }
  meleeStrike(h,kit,q,tickNum=0){
    const s=this.stats,c=s?.c,b=this.run?.buffs||{},record=this.story?.save.mastery?.[h.gun]
    const coating=this.story?activeCoating(record):s?.modifier
    this.trigger=(this.trigger||0)+1
    h.meleeCount=(h.meleeCount||0)+1
    const moveName=q?.moveName||strikeFor(h),profile=responses[moveName]||responses.sweep
    const cyc=isCyclone(moveName),spinMove=isSpinAttack(moveName),stab=moveName==='mainStab'||moveName==='stab',rev=moveName==='offReverseSlash'||moveName==='reverseSweep'
    const flurry=moveName==='twinFlurry',finStage=moveName==='twinFinisher',xCross=moveName==='xCross'
    const dx=Math.sin(h.yaw),dz=Math.cos(h.yaw)
    const counter=h.riposteUntil>this.time
    const reachMult=stab?(1.24+(c?.stabReach||0)):spinMove?(1.12*(c?.cycloneRadius||1)):finStage?1.14:1
    const effReach=kit.reach*reachMult
    const effArc=spinMove?Math.PI*2:stab?Math.min(Math.PI*.48,kit.arc*.54):finStage||xCross?Math.min(Math.PI*1.35,kit.arc*1.16):kit.arc
    // Cap combo escalation smoothly across 10 stages so balance stays faithful to progression
    const comboStageMult=1+Math.min(4,h.combo-1)*(c?.comboEscalate||0)
    const stageDamageMult=(moveName==='mainSlash'&&c?.openerBleed?1+c.openerBleed:1)*
      (rev&&c?.reverseDmg?1+c.reverseDmg:1)*
      (moveName==='mainStab'?1.18+(c?.stabBonus||0):1)*
      (cyc?.78*(1+(c?.cycloneDmg||0)):1)*
      (flurry?.54:finStage?1.18:moveName==='spinCleave'?1.08:1)*comboStageMult
    const bonus=(counter?.5:0)+
      ((b.riposte||c?.riposteBonus)&&h.counterUntil>this.time?(b.riposte?.6:0)+(c?.riposteBonus||0):0)+
      ((h.combo===3||h.combo===10)&&!cyc&&!stab?(b.crescendo?.75:.22):0)+
      (h.stimFuryUntil>this.time?.20:0)

    const targets=[]
    for(const p of this.foes){
      if(p.dead||p.captured||p.rideActive===false)continue
      const d=distance(h,p)
      if(d>effReach||!sees(this.map,h,p))continue
      if(!spinMove&&(p.x-h.x)*dx+(p.z-h.z)*dz<d*Math.cos(effArc/2))continue
      targets.push(p)
    }

    // Crisp, restrained directional melee VFX (3D blade ribbon carries primary motion; field adds subtle kinetic accent)
    const energyBlade=kit.melee===6||kit.shape===9||!!kit.unique
    const fxTint=kit.tint||(energyBlade?0x57edff:kit.melee===4?0xb8e6ff:0xcce8ff)
    if(spinMove){
      if(tickNum===0){
        this.emit('field',h,{yaw:h.yaw,tx:h.x+dx*effReach,tz:h.z+dz*effReach,shape:17,area:effReach,tint:fxTint,mode:kit.mode||0,spins:cyc?(h.cycloneSpins||2):1,energy:energyBlade})
      }
      if(cyc&&c?.cyclonePull>0){
        for(const p of this.foes)if(!p.dead&&!p.duel&&distance(h,p)<effReach*1.65&&sees(this.map,h,p)){
          p.shove=Math.min(1.6,distance(h,p)*.45);p.shoveYaw=angle(p,h)
        }
      }
    }else if(stab){
      this.emit('field',h,{yaw:h.yaw,tx:h.x+dx*effReach,tz:h.z+dz*effReach,shape:16,area:effReach,tint:fxTint,mode:kit.mode||0,energy:energyBlade})
    }else{
      const sideSign=flurry?(tickNum===0?1:-1):h.slashSide
      this.emit('field',h,{yaw:h.yaw,tx:h.x+dx*effReach,tz:h.z+dz*effReach,shape:13,area:effReach,arc:effArc,tint:fxTint,mode:kit.mode||0,side:sideSign,reverse:rev,cross:xCross||finStage,energy:energyBlade})
    }

    // Projected Blade Wave & Cyclone radial waves: strictly gated & scaled by the 20-tier Epic card (4% -> 42-52% base dmg).
    const bwLv=Math.min(23,c?.bladeWaveLevel||0)
    const bwFrac=c?.bladeWave||0
    if(tickNum===0&&bwLv>0&&bwFrac>0&&this.time>=(h.bladeWaveAt||0)){
      const tierT=Math.min(1,(bwLv-1)/19)
      h.bladeWaveAt=this.time+(1.15-.60*tierT)
      spawnBladeWave(this,h,h.yaw,kit.power*bwFrac,fxTint,3.4+3.0*tierT,false)
    }
    if(cyc&&tickNum===(q?.ticks?.length||1)-1&&bwLv>0&&bwFrac>0&&c?.finisherWave>0){
      const maxRadial=bwLv>=14?4:bwLv>=7?3:2
      const n=Math.min(maxRadial,c.finisherWave)
      const tierT=Math.min(1,(bwLv-1)/19)
      for(let i=0;i<n;i++)spawnBladeWave(this,h,h.yaw+i*Math.PI*2/n,kit.power*bwFrac*.72,fxTint,3.2+2.4*tierT,true)
    }

    if(kit.unique&&tickNum===0){
      h.charges=Math.min(h.maxCharges||3,h.charges+.2)
      if(this.time>=(h.uniqueWaveAt||0)){
        h.uniqueWaveAt=this.time+.55
        spawnBladeWave(this,h,h.yaw,kit.power*Math.max(.22,bwFrac),0xff1a2b,5.8,true)
      }
    }

    if(targets.length)h.riposteUntil=0
    const critChance=(s?.crit||0)+(rev?(c?.reverseCrit||0):0)+(h.riposteCritUntil>this.time?(c?.riposteCrit||0):0)
    const critMult=c?.critMult||1.6

    for(const p of targets){
      if(p.dead)continue
      const yaw=angle(h,p)
      let power=kit.power*stageDamageMult*(1+bonus+(s&&p.hp===p.maxHp?s.cold:0)+(s&&h.hp<h.maxHp*.5?s.fury:0))
      let isCrit=false
      if(s){
        power+=kit.power*((Math.hypot(h.vx,h.vz)>s.speed*.8?s.rush:0)+
          (h.boost?.12*(b.trance||0):0)+(p.hp<p.maxHp*.25?.2*(b.finisher||0):0)+
          (p.kind==='boss'?.15*(b.giant||0):0))
        if(critChance>0&&this.rand()<critChance){power*=critMult;isCrit=true}
      }
      if(stab&&c?.stabShred>0&&p.plating>0)p.plating=Math.max(0,p.plating*(1-c.stabShred))
      if(moveName==='mainSlash'&&c?.openerBleed>0){
        p.bleedStacks=Math.min(5,(p.bleedStacks||0)+1)
        p.bleedDps=Math.max(p.bleedDps||0,power*.30)
        p.bleedUntil=this.time+3.2
      }
      if(coating&&coating!=='none')power=coatHit(this,h,p,coating,power,Math.sin(yaw),Math.cos(yaw),sees)
      if(this.run)power=applyCardEffectsOnHit(this,h,p,power,yaw,isCrit,true)
      react(p,moveName,-h.slashSide,yaw)
      this.emit('clash',p,{yaw,kind:kit.melee,gun:h.gun,energy:energyBlade,crit:isCrit,heavy:spinMove||stab||finStage||h.combo===10,side:h.slashSide,move:moveName})
      h.slashHit=true
      if(isKick(moveName)||kit.melee===2)p.finishParts=[]
      if(this.run)reactTo(this,h,p,kit,power,yaw)
      else this.hit(p,power,yaw,h)
      delete p.finishParts
      // Afterimage twin repeat strike
      if(this.run&&c?.afterimageStrike>0&&!p.dead&&this.rand()<c.afterimageStrike){
        this.hit(p,power*.75,yaw,h,false)
        this.emit('field',p,{shape:13,tint:0xc87eff,area:1.35,arc:1.6,side:-h.slashSide,reverse:true,energy:energyBlade})
      }
      if(!p.dead&&!p.duel&&!p.rideActive&&kit.mode!==0&&kit.mode!==4){
        const dir=yaw+profile[7]*p.flinchSide
        p.shove=profile[6]*(1+(c?.knockback||0))*(p.kind==='heavy'?.5:1)
        p.shoveYaw=dir
      }
    }

    // Earthshaker melee shockwave proc every 3rd hit
    if(h.slashHit&&c?.meleeShockwave>0&&h.meleeCount%3===0){
      pulse(this,h,{x:h.x+dx*effReach*.7,z:h.z+dz*effReach*.7},3.2,kit.power*c.meleeShockwave/(s?.damage||1))
    }

    const wall={},reach=wallDist(this.map,h.x,h.z,dx,dz,effReach,wall)
    this.strike(h.x,h.z,dx,dz,reach,wall.wall,kit.power,h.yaw)
    if(h.execution)return
    if(h.slashHit){
      this.stop=this.party?0:(spinMove||stab||finStage||h.combo===10)?.021:.009
      this.emit('katana',h,{hero:true,hit:true,yaw:h.yaw,kind:kit.melee,gun:h.gun,energy:energyBlade,finish:finStage?1:0,contact:true,move:moveName,combo:h.combo})
    }
  }
  detonate(h,x,z,yaw,radius,power,secondary=false){
    this.emit('detonate',{x,z},{yaw,radius,secondary})
    pulse(this,h,{x,z},radius,power/this.stats.damage)
    for(const o of this.props)if(o.life>0&&Math.hypot(o.x-x,o.z-z)<radius)this.damage(o,power,yaw,x,z)
  }
  fire(h=this.hero,aim){
    const state=h===this.hero?this:h,g=arsenal[h.gun]
    if(g.cast)return cast(this,h,aim,state)
    if(g.melee)return this.beginSwing(h,state)
    if(state.ammo[h.gun]<=0)return
    this.trigger=(this.trigger||0)+1
    const s=this.stats,c=s?.c,loadout=this.story?.save.mastery?.[h.gun],scale=impactScale(g)
    const coating=this.story?activeCoating(loadout):s?.modifier
    const kit=pveStats(h.gun,{stats:s,parts:loadout?.parts})
    const spread=shotSpread(kit,h.settle)
    h.settle=kit.handling
    const rateMult=(h.boost&&c?.focusRate?1+c.focusRate:1)*(h.reloadHasteUntil>this.time?1+(c?.reloadHaste||0):1)*(h.rateBoostUntil>this.time?1+(c?.killRate||0):1)
    state.cd=1/((kit.rate+(s&&this.chain>=3?s.streak/g.interval:0))*rateMult)
    if(h.boost&&this.run?.buffs.zoom)state.cd/=1.18
    if(g.trait===2&&this.chain>=3)state.cd/=1.14
    const cap=this.capacity(h.gun)
    const wasFull=state.ammo[h.gun]===cap
    h.recoil=1
    const keepChance=(this.run?.buffs.loaded?.2:0)+(c?.clipRefund||0)
    if(!(keepChance>0&&this.rand()<Math.min(.85,keepChance)))state.ammo[h.gun]--
    const bonus=(s?(h.hp<h.maxHp*.5?s.fury:0)+(Math.hypot(h.vx,h.vz)>s.speed*.8?s.rush:0):0)+
      (wasFull&&c?.firstShotBonus?c.firstShotBonus:0)+
      (h.swapSurgeUntil>this.time&&c?.swapSurge?c.swapSurge:0)+
      (h.boost&&c?.focusDamage?c.focusDamage:0)
    const critChance=(s?.crit||0)+(h.boost&&c?.focusCrit?c.focusCrit:0)
    const isCrit=critChance>0&&this.rand()<critChance
    const crit=isCrit?(c?.critMult||1.6)+(h.boost&&c?.focusCritMult?c.focusCritMult:0):1
    if(isCrit&&c?.critRefund>0&&this.rand()<c.critRefund)state.ammo[h.gun]=Math.min(cap,state.ammo[h.gun]+1)
    this.emit('fire',h,{yaw:h.yaw,gun:h.gun,hero:true,side:state.ammo[h.gun]%2,seat:h.seat,
      extension:loadout?.parts.includes('crown')})
    if(g.blast){
      if(s?.fittings?.[h.gun]?.includes('link')&&this.chain>=3)state.cd*=.9
      const x=aim?.ax??h.x+Math.sin(h.yaw)*6,z=aim?.az??h.z+Math.cos(h.yaw)*6
      const yaw=Math.atan2(x-h.x,z-h.z),power=(kit.power+g.power*bonus)*crit
      this.emit('trace',h,{yaw,tx:x,tz:z,hero:true})
      this.detonate(h,x,z,yaw,kit.radius,power)
      if(this.run.buffs.cluster){
        const queue=this.clusters??=[]
        for(let i=0;i<3;i++){
          const a=yaw+i*2*Math.PI/3,d=kit.radius*.39
          queue.push({at:this.time+(s?.fittings?.[h.gun]?.includes('signal')?.112:.16)*(i+1),h,x:x+Math.sin(a)*d,z:z+Math.cos(a)*d,yaw:a,radius:kit.radius*.58,power:power*.3})
        }
      }
      return
    }
    const shotCount=kit.count||g.count
    for(let i=0;i<shotCount;i++){
      const yaw=h.yaw+(shotCount>1?(i/(shotCount-1)-.5)*1.86+(this.rand()-.5)*.14:this.rand()*2-1)*spread
      const dx=Math.sin(yaw),dz=Math.cos(yaw)
      const hit={}
      let t=wallDist(this.map,h.x,h.z,dx,dz,17*(c?.projRange||1),hit),p=null
      for(const e of this.foes)if(!e.dead){
        const x=e.x-h.x,z=e.z-h.z,along=x*dx+z*dz,off=x*dz-z*dx
        if(e.rideActive!==false&&along>=0&&along<t&&Math.abs(off)<(e.rideCar?1.05:this.story?.ride?.58:e.kind==='boss'?.59:.46)){p=e;t=along}
      }
      const x=h.x+t*dx,z=h.z+t*dz
      this.emit('trace',h,{yaw,tx:x,tz:z,hero:true,ion:g.ion?g.tint:undefined,solid:!p&&t<16.99})
      let power=(kit.power+g.power*(bonus+(s&&p&&p.hp===p.maxHp?s.cold:0)))*crit
      if(this.kills)this.hitFalling(dx,dz,t,yaw,scale,h)
      this.strike(h.x,h.z,dx,dz,t,p?null:hit.wall,power,yaw)
      // Ricochet wall bounce support (spawns physical bouncing bolt if hitting wall)
      if(!p&&hit.wall&&c?.ricochetCount>0&&i===0){
        const w=hit.wall
        const hitX=Math.abs(x-w.l)<.1||Math.abs(x-w.r)<.1
        const ryaw=Math.atan2(hitX?-dx:dx,hitX?dz:-dz)
        spawnSpellBolt(this,h,x-dx*.12,z-dz*.12,ryaw,{
          speed:24,maxDist:11,r:.26,power:power*(1+(c.ricochetBonus||0)),
          tint:g.ion?g.tint:0xffdd88,mode:2,ricochet:c.ricochetCount-1,ricochetBonus:c.ricochetBonus||0,isCrit,secondary:true
        })
      }
      if(p){
        const b=this.run?.buffs
        if(b)power+=g.power*(
          (h.boost?.12*(b.trance||0):0)+
          (state.ammo[h.gun]===0?.25*(b.final||0):0)+
          (p.hp<p.maxHp*.25?.2*(b.finisher||0):0)+
          (p.kind==='boss'?.15*(b.giant||0):0))
        if(coating&&coating!=='none')power=coatHit(this,h,p,coating,power,dx,dz,sees)
        if(this.run)power=applyCardEffectsOnHit(this,h,p,power,yaw,isCrit,false)
        const offset=clamp((x-p.x)*dz-(z-p.z)*dx,-.135,.135)
        const redline=coating==='piercing'&&p.coatingTrigger===this.trigger&&p.coatingScale>1
        let secondary
        const extraPierce=c?.pierceCount||0
        if(redline||extraPierce>0||this.penetrationRoll()<kit.penetration){
          const ox=p.x+dz*offset,oz=p.z-dx*offset
          let reach=wallDist(this.map,ox,oz,dx,dz,3.9+extraPierce*2.2)
          for(const other of this.foes)if(other!==p&&!other.dead&&other.rideActive!==false){
            const u=other.x-ox,v=other.z-oz,d=u*dx+v*dz
            if(d>.22&&d<reach&&Math.abs(u*dz-v*dx)<.36){
              secondary=other;reach=d
            }
          }
          if(secondary)reach-=.18
          const edge=Math.min(.18,reach)
          this.emit('exit',{x:ox+dx*edge,z:oz+dz*edge},{yaw,scale,reach:reach-edge,fatal:p.hp<=power-Math.min(p.plating||0,power*.55)})
        }
        this.hit(p,power,yaw,h,true,offset)
        // Split / Fork Support for Gunner bullets
        if(c?.splitCount>0&&i===0){
          for(let sp=0;sp<c.splitCount;sp++){
            const off=(sp-(c.splitCount-1)/2)*.55
            spawnSpellBolt(this,h,p.x,p.z,yaw+off,{speed:24,maxDist:9,r:.26,power:power*.65,tint:g.ion?g.tint:0xffcf77,mode:3,exclude:p.id,isCrit,secondary:true})
          }
        }
        if(state.ammo[h.gun]===0&&c?.lastShotNova>0&&i===0){
          pulse(this,h,p,2.8,power*c.lastShotNova/(s?.damage||1))
        }
        if(g.unique){
          this.emit('field',p,{shape:14,mode:9,tint:g.tint,area:4.2})
          pulse(this,h,p,5,power*.74/(s?.damage||1),.42,true)
        }
        if(s?.fittings?.[h.gun]?.includes('link')&&this.chain>=3)state.cd*=.9
        if(secondary&&!redline)this.hit(secondary,power*(extraPierce>0?.75:.45),yaw,h)
      }
    }
    // Micro-Missile Pod proc
    if(c?.microMissile>0&&this.trigger%c.microMissile===0){
      spawnSpellBolt(this,h,h.x+Math.sin(h.yaw)*.4,h.z+Math.cos(h.yaw)*.4,h.yaw,{
        speed:17,maxDist:14,r:.34,area:2.4,power:kit.power*1.25,tint:0xff7438,mode:3,homing:5.5,isCrit
      })
    }
  }
  player(dt,u,h=this.hero){
    const state=h===this.hero?this:h,mag=state.ammo
    if(cheatFlags.infiniteResources){
      h.stamina=1;h.guardCharge=1;h.guardBroken=false
      if(h.maxEnergy)h.energy=h.maxEnergy
      if(h.maxCharges)h.charges=h.maxCharges
      state.focus=1;state.dashCd=Math.min(state.dashCd,0)
      if(mag&&h.gun!=null&&!arsenal[h.gun]?.melee&&!arsenal[h.gun]?.cast){
        mag[h.gun]=this.capacity(h.gun)
      }
      if(this.reserve&&arsenal[h.gun]?.family!=null){
        this.reserve[arsenal[h.gun].family]=Math.max(this.reserve[arsenal[h.gun].family]||0,999)
      }
    }
    if(h.guardCharge!=null){
      const delay=h.guardDelay||0
      h.guardCharge=recharge(h.guardCharge,dt,delay)
      h.guardDelay=Math.max(0,delay-dt)
      if(h.guardCharge>=.5-1e-8)h.guardBroken=false
    }
    h.deflect=Math.max(0,(h.deflect||0)-dt/.24)
    if(!h.execution&&u.reload&&!h.civil&&!h.dash&&!this.story?.ride)this.tryCounter(h,state)
    if(h.execution){
      state.inv-=dt;state.dashCd-=dt
      return this.animateExecution(h,state)
    }
    // Buffer one follow-up click until recovery. Holding the button
    // does not enqueue an extra swing after release.
    if(h.bladeKind){
      if(u.fire&&!h.fireHeld)h.buffer=Math.max(.135,state.cd+.055)
      else h.buffer=Math.max(0,(h.buffer||0)-dt)
      h.fireHeld=!!u.fire
    }
    const previous=state.cd
    h.settle=Math.max(0,(h.settle||0)-dt)
    state.inv-=dt;state.dashCd-=dt;state.cd-=dt
    if(u.stim&&this.run&&this.stims>0&&h.hp<h.maxHp){
      const c=this.stats?.c
      this.stims--;this.metric.stims++
      if(this.run.buffs.salve)this.armor=Math.min(65,this.armor+8)
      if(this.stats.evo.phoenix)h.hp=h.maxHp
      if(this.run.buffs.echoes)pulse(this,h,h,4,0,2)
      h.hp=Math.min(h.maxHp,h.hp+STIM_HEAL+10*(this.run.buffs.medic||0)+(c?.stimHeal||0))
      if(c?.stimHaste>0)h.haste=Math.max(h.haste||0,this.time+4)
      if(c?.stimFury>0)h.stimFuryUntil=this.time+5
      if(c?.stimEnergy>0&&this.stats.role==='Mage')h.energy=Math.min(h.maxEnergy||100,(h.energy||0)+c.stimEnergy)
      if(c?.stimShield>0&&this.stats.role==='Mage')h.shield=Math.min(h.maxShield||0,(h.shield||0)+c.stimShield)
      if(this.run.buffs.grace)state.inv=Math.max(state.inv,.6*this.run.buffs.grace)
      this.emit('stim',h)
    }
    if(u.slot!=null)this.equip(this.run?this.guns[u.slot]:u.slot,h)
    if(u.cycle)this.equip(this.guns[(this.guns.indexOf(h.gun)+u.cycle+this.guns.length)%this.guns.length],h)
    let yaw=Math.atan2(u.ax-h.x,u.az-h.z)
    if(!Number.isFinite(yaw))yaw=h.yaw
    if(this.run)special(this,h,u,yaw,state)
    const len=Math.hypot(u.x,u.z)
    let approach=null
    if(h.bladeKind){
      h.intent=yaw
      const guarding=!!u.guard&&!h.guardBroken&&!h.civil&&!h.dash&&!u.dash
      if(guarding&&!h.guarding){
        if(h.pendingSwing)state.cd=0
        h.pendingSwing=null;h.buffer=0
        this.emit('equip',h,{gun:h.gun})
      }
      h.guarding=guarding
      const target=h.pendingSwing?.target||(!h.civil&&!this.story?.ride&&!h.dash&&
        this.meleeTarget(h,h.intent,arsenal[h.gun].reach+(this.stats?.reachBonus||0)))
      if(target)h.nearId=target.id
      else if(!h.pendingSwing)h.nearId=null
      const aim=h.deflect>.35&&guarding?h.guardAngle:target?angle(h,target):yaw
      const turn=Math.atan2(Math.sin(aim-h.yaw),Math.cos(aim-h.yaw))
      if(!h.pendingSwing?.target)h.yaw+=turn*(1-Math.exp(-dt*(h.swing>.39?7:22)))
      if(target&&!target.dead&&(u.fire||h.pendingSwing)&&!guarding)approach=target
    }else if(arsenal[h.gun].cast){
      // Mage aims manually along pointer direction (no auto-lock magnet).
      h.yaw=yaw
    }else{
      let best=.13
      for(const e of this.foes)if(!e.dead){
        const a=angle(h,e),d=distance(h,e),off=Math.abs(Math.atan2(Math.sin(yaw-a),Math.cos(yaw-a)))
        if(off<best&&off*d<.65&&sees(this.map,h,e)){best=off;h.lock=a}
      }
      h.yaw=best<.13?h.lock:yaw
    }
    if(u.dash&&state.dashCd<=0){
      const c=this.stats?.c
      h.counterUntil=this.time+1
      state.dashCd=this.stats?.slide??.89;h.dash=.001;h.slide=len?Math.atan2(u.x,u.z):h.yaw
      if(this.run?.buffs.cool)state.cd*=.75
      if(this.run&&(this.run.buffs.stun||this.run.buffs.phantom))pulse(this,h,h,2.8,this.run.buffs.phantom?(this.stats.evo.drive?120:60):0,this.run.buffs.stun?(this.stats.evo.ice?3:.7):0)
      if(this.run?.buffs.spring)h.stamina=Math.min(1,h.stamina+.15*this.run.buffs.spring)
      if(h.reload&&this.run?.buffs.slideLoad)h.reload+=.25*this.run.buffs.slideLoad
      if(c?.slideReload>0&&this.stats?.role==='Gunner'){
        const cap=this.capacity(h.gun)
        state.ammo[h.gun]=Math.min(cap,(state.ammo[h.gun]||0)+Math.ceil(cap*c.slideReload))
      }
      if(c?.slideEnergy>0&&this.stats?.role==='Mage'){
        h.energy=Math.min(h.maxEnergy||100,(h.energy||0)+c.slideEnergy);h.energyDelay=0
      }
      if(c?.dodgeRate>0)h.dodgeRateUntil=this.time+2.2
      if(c?.riposteCrit>0)h.riposteCritUntil=this.time+2.2
      if(c?.dodgeCounterShot>0&&this.stats?.role==='Gunner'){
        for(let i=0;i<Math.min(5,c.dodgeCounterShot);i++){
          const off=(i-(Math.min(5,c.dodgeCounterShot)-1)/2)*.22
          spawnSpellBolt(this,h,h.x,h.z,h.yaw+off,{speed:24,maxDist:12,r:.26,power:24*this.stats.damage,tint:0xffdd88,mode:3})
        }
      }
      this.emit('dash',h,this.story?{yaw:h.slide,actor:h.id}:undefined)
    }
    const sprint=sprintStep(h,u,dt,len>0,h.dash)
    let steps=1
    if(h.dash){
      const phase=dt/.238,remaining=Math.max(0,1-h.dash-phase*.5)
      const speed=this.story?10+remaining*(5+7*remaining):16-6*h.dash
      h.vx=Math.sin(h.slide)*speed;h.vz=Math.cos(h.slide)*speed
      if(this.story)steps=Math.max(1,Math.ceil(speed*dt/.4))
      h.dash+=phase;if(h.dash>=1){h.dash=0;state.inv=this.stats?.recovery??.064}
    }else{
      const pace=h.bladeKind?(this.stats?.speed??6.65)*1.075*1.25*(h.guarding?.76:1):this.stats?this.stats.speed*(u.fire?.88:1):u.fire?5.85:6.65
      if(this.run?.buffs.lungs&&!h.sprinting)h.stamina=Math.min(1,h.stamina+dt*.12)
      const speed=pace*(cheatFlags.speedMult||1)*(this.mods?.includes(2)?1.2:1)*(h.haste>this.time?1.15:1)*(h.sprinting&&this.run?.buffs.feet?1.12:1)*(this.story?.92:1)*sprint/Math.max(1,len),t=1-Math.exp(-dt*24)
      h.vx+=(u.x*speed-h.vx)*t;h.vz+=(u.z*speed-h.vz)*t
      if(approach){
        const d=Math.max(.001,distance(h,approach))
        const x=(approach.x-h.x)/d,z=(approach.z-h.z)/d
        const excess=Math.max(0,h.vx*x+h.vz*z-Math.max(0,d-.83)*10)
        h.vx-=x*excess;h.vz-=z*excess
      }
    }
    for(let i=0;i<steps;i++)move(this.map,h,h.vx*dt/steps,h.vz*dt/steps)
    if(h.bladeKind){
      if(h.guarding)h.buffer=0
      h.guardBlend=clamp((h.guardBlend||0)+(h.guarding?14:-10)*dt,0,1)
      if(h.guardBlend===1)h.swing=0
      this.advanceSwing(h,state,dt)
      if(h.execution)return
    }else if(u.reload||!mag[h.gun]&&state.cd<=0)this.reload(h)
    if(h.reload){
      const save=this.story?.save
      h.reload+=dt/reloadTime(arsenal[h.gun],this.stats,save?.mastery?.[h.gun]?.parts,save?.favors.includes(2))
      if(h.reload>=1){
        const f=arsenal[h.gun].family
        const n=Math.min(this.capacity(h.gun)-mag[h.gun],this.run?this.reserve[f]:Infinity)
        mag[h.gun]+=n
        if(this.run)this.reserve[f]-=n
        h.reload=0;this.emit('loaded',h)
        if(this.stats?.c?.reloadNova>0)pulse(this,h,h,3.4,this.stats.c.reloadNova/(this.stats.damage||1),.5)
        if(this.stats?.c?.reloadHaste>0)h.reloadHasteUntil=this.time+3
      }
    }
    if(!h.guarding&&(u.fire||h.bladeKind&&h.buffer>0)&&!h.civil&&state.cd<=0&&!h.reload&&mag[h.gun]){
      const extra=previous>0?state.cd:0
      this.fire(h,u)
      state.cd+=extra
      if(h.bladeKind&&extra<0)this.advanceSwing(h,state,-extra)
    }
    state.pick=null
    for(const p of this.items)if(!p.taken&&distance(h,p)<1.6+(p.kind==='ammo'?.6*(this.run?.buffs.reach||0):0)&&sees(this.map,h,p)){
      if(p.kind==='ammo'&&this.run)this.take(p,h)
      else if(p.kind==='stim'&&this.run){
        // Automatic med stim collection on walk-over (respecting MAX_STIMS = 3).
        if(this.stims<MAX_STIMS)this.take(p,h)
        else if(!state.pick||distance(h,p)<distance(h,state.pick))state.pick=p
      }
      else if(p.kind==='med'){if(distance(h,p)<1)this.take(p,h)}
      else if(!state.pick||distance(h,p)<distance(h,state.pick))state.pick=p
    }
    if(state.pick&&u.take&&!(state.pick.kind==='stim'&&this.run)){this.take(state.pick,h);state.pick=null}
    if(!this.story&&this.remaining===0&&distance(h,this.map.exit)<1.36)this.finish='won'
  }
  volley(p,spread,bolt,dmg,offset=0,silent=false){
    const a=p.yaw+offset
    const bullet=this.story?storyBullet(p,arsenal[p.gun]):undefined
    const scatter=p.kind==='boss'?.079:Math.max(.003,.034-.007*(this.difficulty?.pursuit||0))
    const width=p.kind==='boss'?.17:.039
    if(!silent)this.emit('fire',p,{yaw:a,gun:p.gun})
    for(let i=-spread;i<=spread;i++){
      const yaw=a+i*width+(this.rand()-.5)*scatter
      this.shots.push({owner:p.id,x:p.x,z:p.z,yaw,vx:Math.sin(yaw)*bolt,vz:Math.cos(yaw)*bolt,ttl:1.85,dmg,bullet})
    }
  }
  // Every shot in a pattern shares the same committed direction.
  pattern(p,bolt,dmg,rush){
    const floor=this.run.floor
    const {extraShots,heat}=this.difficulty
    const special=p.special
    if(special&&((p.volleyIndex=(p.volleyIndex||0)+1)%2||this.mods.includes(4))){
      const h=this.nearest(p),a=angle(p,h)
      if(special==='ion'){
        this.emit('fire',p,{yaw:a,gun:p.gun,ion:true})
        const wings=1+Math.floor(extraShots/2)
        for(let i=-wings;i<=wings;i++){
          const yaw=a+i*.085
          this.shots.push({owner:p.id,x:p.x,z:p.z,yaw,vx:Math.sin(yaw)*bolt*1.45,vz:Math.cos(yaw)*bolt*1.45,ttl:1.45,dmg:dmg*.91,ion:true})
        }
        return
      }
      if(this.hazards.length<4){
        const total=(special==='beam'?.82:special==='nova'?.91:1.32)*(1-.25*heat)
        const m={special,owner:p.id,x:p.x,z:p.z,life:total,total,delay:0,hole:0,a,dmg}
        if(special==='beam'){
          m.w=.34;m.len=wallDist(this.map,p.x,p.z,Math.sin(a),Math.cos(a),16)
        }else if(special==='nova')m.r=5.45
        else {m.x=h.x;m.z=h.z;m.r=1.95}
        this.hazards.push(m)
        p.cd=Math.max(total+.7-.45*heat,p.cd)
        return
      }
    }
    let spread=0,count=1,spacing=.134,step=0
    switch(p.attack){
      case 'fan':spread=floor>=9?2:1;break
      case 'pair':count=2;spacing=.22;break
      case 'burst':count=floor>=12?4:3;step=.022;break
      case 'sweep':count=5;step=.042;spacing=.111;break
    }
    if(extraShots){
      if(spread)spread+=Math.ceil(extraShots/2)
      else {
        count+=extraShots
        spacing*=Math.max(.74,1-.28*heat)
        // Sweep across the escape path while keeping a shot on the aim line.
        if(!step)step=.032
      }
    }
    if(this.rand()<.5)step=-step
    const start=-step*(extraShots?Math.floor(count/2):(count-1)*.5)
    this.volley(p,spread,bolt,dmg,start)
    if(count>1)p.sequence={count,i:1,wait:spacing,spacing,start,step,spread,bolt,dmg}
  }
  resolveHazards(dt){
    for(let i=this.hazards.length-1;i>=0;i--){
      const m=this.hazards[i],p=this.foes[m.owner-1],kind=m.special
      if(m.life<-.16||p.dead&&kind!=='bomb'){this.hazards.splice(i,1);continue}
      if((m.life-=dt)>0||m.fired)continue
      m.fired=true
      if(kind==='nova'){
        this.emit('fire',m,{gun:2,yaw:m.a})
        const pellets=24+4*this.difficulty.extraShots
        for(let j=0;j<pellets;j++){
          const yaw=m.a+j*2*Math.PI/pellets
          this.shots.push({x:m.x,z:m.z,yaw,owner:p.id,vx:11*Math.sin(yaw),vz:11*Math.cos(yaw),ttl:m.r/11,dmg:m.dmg*1.15})
        }
        continue
      }
      if(kind==='beam'){
        this.emit('fire',m,{gun:104,yaw:m.a,ion:true})
        this.emit('trace',m,{yaw:m.a,tx:m.x+Math.sin(m.a)*m.len,tz:m.z+Math.cos(m.a)*m.len,ion:0xff24bf})
      }else this.emit('detonate',m,{radius:m.r,yaw:m.a})
      for(const h of this.party||[this.hero])if(!h.dead&&touches(m,h)&&sees(this.map,m,h))
        this.hit(h,m.dmg*(kind==='beam'?1.55:1.85),m.a,p)
    }
  }
  fieldFor(h){
    return this.partyFields?.get(h)??this.field
  }
  nearest(p){
    if(!this.party)return this.hero
    let target=this.hero,best=Infinity
    for(const h of this.party)if(!h.dead){
      const d=distance(h,p)
      // A clear line of sight beats a slightly closer player behind a wall.
      const cost=d+(sees(this.map,p,h)?0:4)
      if(cost<best){target=h;best=cost}
    }
    return target
  }
  neighbors(p){
    if(!this.cells)return this.actors
    const found=this.localActors;found.length=0
    const key=Math.floor(p.x/2)+512*Math.floor(p.z/2)
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const cell=this.cells.get(key+i*512+j)
      if(cell?.length)found.push(...cell)
    }
    return found
  }
  enemy(p,dt){
    if(p.captured||p.deployUntil>this.time)return
    if((!p.duel||p.posted)&&this.story&&(this.story.reception||this.story.coverUntil>this.story.elapsed)){
      p.vx=p.vz=0
      return
    }
    const h=this.nearest(p),d=distance(p,h),m=this.map
    if(p.posted){
      if(!p.alert&&(d>7||!sees(m,p,h)))return
      p.posted=false;p.alert=true
    }
    const pursuit=this.run&&p.kind!=='boss'?this.difficulty.pursuit:0
    if(!p.alert&&(d<8.5||d<12+pursuit&&sees(m,p,h)||h.recoil>.6&&d<14.5+pursuit))p.alert=true
    if(p.brawl!=null&&(h.dead||h.id!==p.brawlTarget||d>COUNTER_RANGE||!sees(m,p,h))){
      p.brawl=null;p.brawlDelay=.6
    }
    if(this.hazards.some(m=>m.owner===p.id&&m.special!=='bomb'&&m.life>0)){p.vx=p.vz=0;return}
    if(!p.alert||d>21&&!p.horde&&!p.duel?.marks.length){p.vx=p.vz=0;return}
    const [,baseSpeed,baseDamage,baseCycle,baseBolt]=stats[p.kind],a=angle(p,h),visible=sees(m,p,h),melee=!baseBolt
    const scaleUp=this.difficulty,role=roles[p.variant]
    const speed=baseSpeed*(p.horde?1.45:p.duel?.warlord?.45+.025*p.duel.asc:1)*(p.elite===1?1.6:p.elite===4&&(this.time%3)<.28?3.35:1)*(scaleUp?.speed??1)*(role?.speed??1)*(p.chilledUntil>this.time ? .55 : 1)
    const dmg=baseDamage*(p.duel?.warlord?1.62:1)*(scaleUp?.damage??1)*(role?.power??1)
    // Bounded top-end enemy fire cadence (~25% slower on Floor 100-150+ so endgame hordes stay intense yet readable)
    const rawCycle=baseCycle*(scaleUp?.cycle??1)*(role?.cycle??1)/(1+.055*pursuit)
    const cycle=Math.max(baseCycle*.36,rawCycle)
    const bolt=baseBolt*(scaleUp?.bolt??1)*(role?.bolt??1)
    p.stun-=dt;p.cd-=dt
    if(p.duel&&duelStep(this,p,dt,visible,d,dmg,wallDist,move,h))return
    if(!p.tell&&!p.sequence&&!p.lunge)p.yaw=a
    const rush=p.kind==='boss'&&p.hp<(this.run?p.maxHp*.51:420)
    p.brawlDelay=Math.max(0,(p.brawlDelay||0)-dt)
    p.brawlFollow=Math.max(0,(p.brawlFollow||0)-dt*4)
    if(p.kind!=='boss'&&!this.story?.ride&&!p.rideActive&&!h.civil){
      if(p.brawl==null&&!p.brawlDelay&&d<=Math.max(1.78,role?.reach||0)&&visible&&!h.dead&&!h.execution&&!h.dash&&p.stun<=0){
        p.brawlDelay=1.2
        if(!this.run||this.rand()<.25){
          p.brawl=WINDUP;p.brawlTarget=h.id
          p.sequence=null;p.tell=p.lunge=0
        }
      }
      if(p.brawl!=null){
        p.vx=p.vz=0;p.yaw=a
        p.brawl-=dt
        if(p.brawl<=1e-8){
          if(d<=2.06&&visible&&!h.dash){
            this.hit(h,dmg*(melee?1:1.3),a,p)
            this.emit('katana',p,{kind:2,move:'hook',hit:true,contact:true,yaw:a})
          }
          p.brawl=null;p.brawlFollow=1;p.brawlDelay=1.2;p.cd=.6
        }
        return
      }
    }
    if(p.sequence){
      const q=p.sequence
      p.vx=p.vz=0
      if((q.wait-=dt)<=0){
        p.recoil=1
        this.volley(p,q.spread,q.bolt,q.dmg,q.start+q.step*q.i)
        if(++q.i===q.count)p.sequence=null
        else q.wait+=q.spacing
      }
      return
    }
    if(p.lunge){
      p.vx=11*Math.sin(p.yaw);p.vz=11*Math.cos(p.yaw)
      move(m,p,p.vx*dt,p.vz*dt)
      p.lunge=Math.max(0,p.lunge-dt)
      if(distance(p,h)<.98&&sees(m,p,h)){
        p.lunge=0 // Close the gap, then use the same counterable windup.
      }
      return
    }
    const desired=p.horde?1.05:(role?.distance??(melee?.84:rush?3.4:p.kind==='heavy'?4.2:5.25+1.4*p.seed))*(melee?1:1-.06*pursuit)
    const r=visible?d>desired?1:d<desired*.68&&!melee?-.5:0:1
    const head=visible?a:angle(p,this.fieldFor(h).walk(p,2))
    const strafe=visible&&!melee&&d<8?.49*(role?.strafe??1)*Math.sin(this.time*1.9+p.id*4):0
    const scale=p.stun>0?0:p.tell?.15:rush?1.75:1
    p.vx=(Math.sin(head)*r+Math.cos(head)*strafe)*speed*scale
    p.vz=(Math.cos(head)*r-Math.sin(head)*strafe)*speed*scale
    for(const e of this.neighbors(p))if(e!==p&&!e.dead&&Math.abs(p.x-e.x)<.82&&Math.abs(p.z-e.z)<.82){
      const gap=distance(p,e)
      if(gap<.82&&gap>.001){const f=(.82-gap)*10/gap;p.vx+=(p.x-e.x)*f;p.vz+=(p.z-e.z)*f}
    }
    move(m,p,p.vx*dt,p.vz*dt)
    if(p.stun>0||p.duel)return
    if(p.tell){
      // Lock once, leaving time to dodge. Do not track through cover or dashes.
      const commit=.17-.107*(scaleUp?.heat||0)
      if(pursuit&&!melee&&visible&&!h.dash&&p.tell>commit&&p.tell-dt<=commit){
        const dx=h.x-p.x,dz=h.z-p.z
        let lead=commit+d/bolt
        for(let i=0;i<(scaleUp.heat?4:2);i++)lead=commit+Math.hypot(dx+h.vx*lead,dz+h.vz*lead)/bolt
        lead=Math.min(1.75,lead*(1+(2*p.seed-1)*scaleUp.aimError))
        const x=dx+h.vx*lead,z=dz+h.vz*lead
        p.yaw=x*dx+z*dz>0?Math.atan2(x,z):Math.atan2(dx,dz)
      }
      p.tell=Math.max(0,p.tell-dt)
      if(!p.tell){
        if(!melee&&p.kind!=='boss'){
          if(!visible)return
          if(!h.dash&&Math.hypot(h.vx,h.vz)<.3)p.yaw=angle(p,h)
        }
        p.recoil=1;p.cd=cycle*(.76+this.rand()*.42)*(rush?.56:1)
        if(melee){
          if(this.run&&visible&&d<=1.78)this.hit(h,dmg,a,p)
          else if(d>1.78&&(role?.lunge||this.run?.floor>=4))p.lunge=role?.lunge??.225
        }else if(this.run)this.pattern(p,bolt,dmg,rush)
        else this.volley(p,p.kind==='boss'?(rush?3:2):p.kind==='heavy'?1:0,bolt,dmg)
      }
    }else if(visible&&p.cd<=0&&d<(melee?(role?.lunge||this.run?.floor>=4?2.97:1.08):9.55+.55*pursuit)){
      const rawTell=(melee?(this.run?.floor>=4?.37:.28):p.kind==='boss'?.33:.46+p.seed*.15)*(scaleUp?.windup??1)*(role?.tell??1)
      p.tell=Math.max(melee?.20:p.kind==='boss'?.22:.28,rawTell)
      p.yaw=a
    }
  }
  allies(dt){
    for(const h of this.party){
      if(h===this.hero)continue
      const u=h.input
      h.interact=!!(u.take&&!h.dead)
      u.x=Number.isFinite(u.x)?clamp(u.x,-1,1):0
      u.z=Number.isFinite(u.z)?clamp(u.z,-1,1):0
      if(!h.dead){
        this.player(h.boost?dt*2.2:dt,u,h)
        this.fieldFor(h).target(h)
      }
      u.take=u.reload=u.tap=u.abilityTap=u.dash=u.stim=false
      u.cycle=0;u.slot=null
    }
    for(const h of this.party)if(h.downed){
      const aid=this.party.some(a=>!a.dead&&distance(a,h)<1.75&&sees(this.map,a,h))
      h.revive=aid?Math.min(1,h.revive+dt*.5):Math.max(0,h.revive-dt)
      if(h.revive>=1-1e-8){
        h.dead=h.downed=false;h.age=h.revive=h.hurt=h.recoil=0
        h.hp=Math.ceil(h.maxHp*.4)
        const state=h===this.hero?this:h
        state.inv=1.4;state.dashCd=state.cd=0
        this.emit('heal',h,{revived:true,seat:h.seat})
      }
    }
  }
  step(dt,u){
    this.real+=dt
    if(this.bills.length)pullCash(this,dt*(this.slow?.72:1))
    if(this.stop>0){this.stop-=dt;dt*=.2}
    clock(this,this.hero,u,dt)
    if(this.party)for(const guest of this.party)if(guest!==this.hero)clock(this,guest,guest.input,dt)
    if(!this.run&&this.party&&this.party.some(h=>h.boost)&&!this.hero.boost)this.focus=Math.max(0,this.focus-dt*.17)
    this.slow=this.run?this.hero.boost&&!this.party:this.party?.some(h=>h.boost)??this.hero.boost
    this.flourish=Math.max(0,this.flourish-dt)
    const t=dt*(this.slow?.32:this.flourish>0?.37:1)
    this.time+=t
    if(this.run&&!this.finish){
      worldStep(this,t);echoes(this)
      stepSpellBolts(this,t)
      stepGroundZones(this,t)
      if(this.run.buffs.tide)for(const hero of this.party||[this.hero]){
        const meter=hero===this.hero?this:hero
        if(hero.hp<hero.maxHp)meter.focus=Math.min(1,(meter.focus??1)+t*.05)
      }
    }
    for(const a of this.actors){
      if(a.flinchTime>0)a.flinchTime=Math.max(0,a.flinchTime-t/.31)
      if(a.castBeat>0)a.castBeat=Math.max(0,a.castBeat-t*3.8)
      if(a.launch>0&&a.shove>0){
        const push=Math.min(a.shove,a.shove*t/a.launch)
        const x=a.x,z=a.z
        for(let d=0;d<push;d+=.12)move(this.map,a,Math.min(.12,push-d)*Math.sin(a.shoveYaw),Math.min(.12,push-d)*Math.cos(a.shoveYaw))
        a.shove-=push;a.launch-=t
        if(Math.hypot(a.x-x,a.z-z)<push*.5){a.shove=0;a.speed=0;this.emit('spark',a)}
      }else if(a.shove>0){
        if(a.dead||a.captured)a.shove=0
        const push=Math.min(a.shove,t*2.85)
        move(this.map,a,push*Math.sin(a.shoveYaw),push*Math.cos(a.shoveYaw))
        a.shove-=push
      }
      a.hurt=Math.max(0,a.hurt-t*3.7);a.recoil=Math.max(0,a.recoil-t*8)
      if(a.dead){a.age+=t;const f=deathAge(a);if(f>=0&&f<.7&&!(a.launch>0)){const r=a.speed*Math.exp(-f*6)*t;move(this.map,a,r*Math.sin(a.fall),r*Math.cos(a.fall))}}
    }
    if(this.finish)return
    // Simulation time keeps delayed bursts paused during card drafts and in sync with Focus.
    while(this.clusters?.length&&this.clusters[0].at<=this.time){
      const c=this.clusters.shift()
      this.detonate(c.h,c.x,c.z,c.yaw,c.radius,c.power,true)
    }
    if((this.timer-=t)<=0)this.chain=0
    const activeDt=this.slow?dt*.71:t
    if(!this.hero.dead)this.player(this.party&&this.hero.boost?activeDt*2.2:activeDt,u)
    if(this.party)this.allies(activeDt)
    if(this.finish)return
    this.field.target(this.hero)
    if(this.hazards.length)this.resolveHazards(t)
    if(this.foes.length>30){
      this.cells??=new Map();this.localActors??=[]
      for(const cell of this.cells.values())cell.length=0
      for(const a of this.actors)if(!a.dead){
        const key=Math.floor(a.x/2)+512*Math.floor(a.z/2)
        if(!this.cells.has(key))this.cells.set(key,[])
        this.cells.get(key).push(a)
      }
    }
    for(const p of this.foes)if(!p.dead)this.enemy(p,t)
    for(let i=this.shots.length-1;i>=0;i--){
      const s=this.shots[i];s.ttl-=t
      const x=s.x+s.vx*t,z=s.z+s.vz*t
      if(s.ttl<=0||!clear(this.map,x,z,.04)){
        if(s.ttl>0){
          const w=this.map.walls.find(a=>x>a.l-.04&&x<a.r+.04&&z>a.t-.04&&z<a.b+.04)
          if(w)this.damage(this.props[w.prop],s.dmg*1.75,s.yaw,x,z)
          this.emit('spark',s)
        }
      }else{
        const h=this.party?this.party.find(a=>!a.dead&&Math.hypot(a.x-x,a.z-z)<.389):this.hero
        if(h&&Math.hypot(h.x-x,h.z-z)<.389){
          if(this.story)s.bullet??='light'
          this.hit(h,s.dmg,s.yaw,s)
          if(!this.shots.length)break // A reflection can clear the last hostile and its volley.
        }
        else {s.x=x;s.z=z;continue}
      }
      this.shots.splice(i,1)
    }
  }
}
