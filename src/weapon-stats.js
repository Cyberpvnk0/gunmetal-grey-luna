import {runGear as arsenal,meleeStats} from './melee.js'
import {penetrationChance,arsenal as legacy} from './arsenal.js'
import {handlingTime,tune,weapons} from '../multiplayer/rules.mjs'
import {resolveProjectileBudget} from './deck.js'

export const capacityFor=(w,stats)=>w.cast||w.melee?1:Math.ceil(w.cap*(stats?.mag??1)*(stats?.fittings?.[w.id]?.includes("coil")?1.22:1)-1e-8)
export function reloadTime(w,stats,parts,reloadFavor){
  parts??=stats?.fittings?.[w.id]
  return w.load/(parts?.includes('sink')?1.12:1)/((stats?.reload??(reloadFavor?1.2:1))*(parts?.includes('relay')?1.15:1))
}
// The baseline includes fitted upgrades. Chain, movement, critical
// and on-hit bonuses are resolved only on the actual trigger.
export function pveStats(id,{stats,parts,reloadFavor}={}){
  const w=stats==null&&legacy[id]?legacy[id]:arsenal[id]
  parts??=stats?.fittings?.[id]
  const grade=stats?.grades?.[id]||0
  if(grade)stats={...stats,damage:stats.damage*(1+.06*grade),rate:stats.rate*(1+.025*grade)}
  const has=k=>parts?.includes(k)
  const cs=stats?.c
  if(w.cast)return {...w,rate:(stats?.rate??1)*(has('pulse')?1.15:1)/w.interval,
    power:w.power*(stats?.damage??1)*(has('crown')?1.15:1),
    reach:w.reach*(cs?.projRange??1)*(has('echo')?1.25:1),
    area:w.area*(stats?.area??1)*(has('relay')?1.28:1),handling:has('signal')?.04:.18,parts:parts||[]}
  if(w.melee)return {...meleeStats(w,stats,parts),parts:parts||[]}
  const muzzle=parts?.includes('crown')
  const choke=w.family===2||w.count>1?Math.max(.35,1-(cs?.shotgunChoke||0)):1
  const spread=w.spread*(stats?.precision??1)*choke*(parts?.includes('echo')?.8:1)*(muzzle&&w.family===2?.75:1)
  // Soft projectile cap (8 for single-shot firearms, up to max(w.count+2,10) for scatter): overflow converts into +12% damage per extra projectile.
  const projCap=w.count>1?Math.max(w.count+2,10):8
  const proj=resolveProjectileBudget(w.count,cs?.extraProj||0,projCap,0.12)
  return {id,count:proj.count,projOverflow:proj.overflow,basePower:w.power,penetration:Math.min(1,penetrationChance(w,stats?.pierce)+(has("lens")?.12:0)),
    power:w.power*(stats?.damage??1)*proj.damageMult*(has("drive")?1.08:1)*(muzzle&&(w.family!==2||w.blast)?1.1:1),
    rate:(stats?.rate??1)*(parts?.includes('pulse')?1.1:1)/w.interval,
    load:reloadTime(w,stats,parts,reloadFavor),cap:capacityFor(w,stats),
    ...(w.blast?{radius:w.radius*(stats?.blastScale??1)*(has('lens')?1.14:1)*(has('signal')?1.08:1)*(parts?.includes('echo')?1.1:1)}:{}),
    spread,cone:2*spread,handling:handlingTime(w.base??id)*(stats?.handling??1)*(parts?.includes('signal')?.8:1)}
}
export function pvpStats(id,mods=[]){
  const w=tune(id,mods)
  return {...w,penetration:0,basePower:weapons.find(a=>a.id===id).power,cone:2*w.spread}
}
