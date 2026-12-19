import {species,races,factionAt,mutations} from './ascent-data.js'
import {random} from './build.js'
export function conditions(run){
 const {floor,seed}=run
 if(floor<10||floor%5===0)return []
 const r=random(seed^Math.imul(floor,0xa3863741))
 if(r()>.36+Math.min(.52,floor*.008))return []
 const first=Math.floor(r()*mutations.length)
 return floor>=45&&r()<.57?[first,(first+1+Math.floor(r()*9))%10]:[first]
}
export function transform(m,run){
 const race=factionAt(run.floor),mods=m.mods=conditions(run)
 const r=random(run.seed^Math.imul(run.floor,0x792f0561))
 const rate=Math.min(.93,.21+.062*race+.006*(run.floor-15))
 const route=run.route||0
 const eliteMinFloor=route===2?1:route===1?4:7
 const eliteRate=route===2?Math.min(.48,.18+run.floor*.0042):route===1?Math.min(.45,.12+run.floor*.003):Math.min(.36,.043+run.floor*.002)
 let first=true,elites=0
 for(const p of m.foes){
  if(p.kind==='boss')continue
  if(race>=0&&(first||r()<rate)){
   const group=first||r()<.64?race:Math.floor(r()*(race+1))
   const type=species[group*10+(mods.includes(9)&&r()<.72?(r()<.5?1:5):Math.floor(r()*10))]
   p.variant=type.key;p.kind=type.kind
  }else if(mods.includes(9)&&r()<.68){p.kind='runner';p.variant='slasher'}
  if(first&&mods.includes(3)){p.elite=1;p.hunting=true;elites++}
  else if(run.floor>=eliteMinFloor&&r()<eliteRate){p.elite=1+Math.floor(r()*7);elites++}
  first=false
 }
 if(route===2){
  const guaranteed=run.floor>=5?2:1
  for(const p of m.foes){
   if(elites>=guaranteed)break
   if(p.kind==='boss'||p.elite)continue
   p.elite=1+Math.floor(r()*7);elites++
  }
 }
 if(mods.includes(0))m.lamps.length=0
 if(race<0&&!mods.includes(0)&&!mods.includes(9))return
 const [,, ,title,shell,light]=races[race]||[0,0,0,'Emergency power',0x171123,0xff2846]
 m.venueName=title+'  /  '+(m.venueName||'Manhattan')
 const neon=m.neon(light,1.8),hull=m.metal(shell)
 for(const fl of m.floors)if(fl.w>6&&fl.d>6)fl.color=shell
 for(let i=0;i<7;i++){
  const z=m.d*(i-3)/7
  for(const s of [-1,1]){
   const x=s*(m.w/2+.26)
   m.box(x,1.42,z,.66,2.84,1.03,hull)
   m.box(x-s*.36,1.46,z,.07,2.52,.1,neon)
   m.light(x-s*.9,1.44,z,light,4.9,1.54)
   m.glow(x-s*.47,1.6,z,light,1.98,.42)
   if([2,4,5].includes(race)){
    m.ball(x,1.94,z,.58,1.28,.62,shell)
    for(let j=-1;j<=1;j++)m.ball(x-.52*s,2+j*.35,z,.12,.21,.14,neon)
    for(let j of [-1,1])m.rod(x,1.44,z,x-s*.95,.06,z+j*1.52,.125,hull)
   }else if(race>=6){
    for(let j=0;j<5;j++)m.box(x,2.8+.2*j,z,.4,1+.13*j,.4,j%2?neon:hull,j*.31,.67,j*.21)
    m.rod(x,2.4,z,x-s*1.3,3.3,z,.06,neon)
   }else{
    for(let j=-1;j<=1;j++)m.cyl(x,2.48,z+j*.4,.165,1.72,j?hull:neon,8)
    for(let j=0;j<4;j++)m.box(x-s*.37,.3+j*.42,z,.04,.08,.86,hull)
   }
  }
  m.box(0,.036,z,m.w,.003,.025,neon)
 }
 m.sign(title.toUpperCase(),m.start.x,.055,m.start.z-2.5,4,.58,light,0x0c1019,0,-Math.PI/2)
}
export function routeProfile(route=0,floor=1){
 const f=Math.max(0,floor-1)
 if(route===2)return {
  hp:1.55+Math.min(1.05,f*.021),damage:1.60+Math.min(.82,f*.0165),
  cycle:.78,windup:.84,bolt:1.20,speed:1.11,pursuit:1.5,aimError:.70,extraShots:floor>=20?1:0,
  density:1.50,eliteHp:1.58,elitePlate:.15,stimFactor:.62,ammoFactor:.88,healFactor:.85,payout:1.8
 }
 if(route===1)return {
  hp:1.35+Math.min(.5,f*.012),damage:1.35+Math.min(.4,f*.01),
  cycle:.86,windup:.90,bolt:1.12,speed:1.06,pursuit:.8,aimError:.82,extraShots:0,
  density:1.18,eliteHp:1.54,elitePlate:.15,stimFactor:.78,ammoFactor:.92,healFactor:.9,payout:1.35
 }
 return {
  hp:1,damage:1,cycle:1,windup:1,bolt:1,speed:1,pursuit:0,aimError:1,extraShots:0,
  density:1,eliteHp:1.46,elitePlate:.12,stimFactor:1,ammoFactor:1,healFactor:1,payout:1
 }
}
export function setupRun(g){
 const r=g.run,b=r.buffs,h=g.hero,d=g.difficulty
 h.operator=r.operator??0;h.skin=r.skin||0
 g.mods=g.map.mods||[]
 const has=n=>g.mods.includes(n),route=r.route||0
 const rp=routeProfile(route,r.floor)
 g.routeProfile=rp
 d.hp*=rp.hp
 d.damage*=rp.damage*(has(5)?1.25:1)*(has(8)?1.5:1)
 d.cycle*=rp.cycle*(has(1)?.78:1)
 d.windup*=rp.windup
 d.bolt*=rp.bolt
 d.speed*=rp.speed*(has(2)?1.2:1)
 d.pursuit+=rp.pursuit+(has(1)?2:0)
 d.aimError*=rp.aimError
 d.extraShots+=rp.extraShots
 g.cashFactor=rp.payout*(has(5)?2:1)*(has(4)?1.25:1)
 g.xpFactor=rp.payout*(has(1)?1.3:1)
 g.metric={damage:{},melee:0,elemental:0,bosses:0,stims:0,source:''}
 if(!r.offers){
  if(b.coin)g.cash+=32
  if(b.leather)g.armor=Math.min(65,g.armor+5)
  if(b.fresh)g.inv=4
  if(b.reserve)g.reserve=g.reserve.map(n=>Math.ceil(n*1.15))
 }
 const roll=random(r.seed^Math.imul(r.floor,0x352f74ab))
 let specialists=0
 const specMinFloor=route===2?1:2
 const specChance=route===2?Math.min(.48,.21+r.floor*.011):has(4)?.62:Math.min(.38,.105+r.floor*.009)
 for(const [i,p] of g.foes.entries()){
  if(r.floor>=specMinFloor&&p.kind!=='runner'&&p.kind!=='boss'&&(!specialists||roll()<specChance)){
   const kinds=['bomb','ion','nova','beam']
   p.special=kinds[(Math.max(0,r.floor-2)+specialists++)%4]
  }
  const a=g.map.foes[i]
  if(route){
   p.maxHp=p.hp=Math.round(p.hp*rp.hp)
   if(route===2&&p.kind!=='boss')p.plating=(p.plating||0)+Math.ceil(p.maxHp*.06)
  }
  p.elite=a.elite||0
  if(r.floor>25&&!p.duel&&i%2===0&&i/2<Math.ceil(52*Math.min(1,(r.floor-25)/115))){
    p.horde=true;p.alert=true
  }
  if(a.hunting)p.alert=true
  if(p.elite){p.maxHp=p.hp=Math.round(p.hp*(a.hunting?2.7:rp.eliteHp));p.plating=(p.plating||0)+Math.ceil(rp.elitePlate*p.hp)}
 }
}
export function worldStep(g,dt){
 if(g.nextPulse>g.time)return
 g.nextPulse=g.time+.35
 const war=g.mods.includes(7)
 for(const p of g.foes){
  if(p.dead||p.captured||!p.alert)continue
  const role=p.variant?.startsWith('asc')?+p.variant.at(-1):-1
  if(!war&&role!==8&&p.elite!==7)continue
  for(const a of g.foes){
   if(a===p||a.dead||Math.hypot(a.x-p.x,a.z-p.z)>4.25)continue
   if(p.elite===7)a.ward=g.time+.5
   if(role===8)a.hp=Math.min(a.maxHp,a.hp+.037*a.maxHp)
   if(war&&(a.id+p.id)%2&&!a.duel&&a.hp>1){
     a.hp=Math.max(1,a.hp-a.maxHp*.053)
     g.emit('trace',p,{yaw:Math.atan2(a.x-p.x,a.z-p.z),tx:a.x,tz:a.z,hero:false})
   }
  }
 }
}
