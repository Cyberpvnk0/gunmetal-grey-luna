import {random} from './build.js'

// Modifiers are relative to the base character. Armor absorbs part of a hit
// until its pool runs out. Distinct silhouettes signal the roles on sight.
export const roles={
  courier:{kind:'guard',from:1,hp:.78,speed:1.26,power:.88,family:0,pattern:'single',distance:3.7},
  patrol:{kind:'guard',from:2,hp:.93,armor:.24,speed:.93,family:3,pattern:'pair',cycle:1.24},
  broker:{kind:'guard',from:3,hp:.59,power:1.65,speed:.9,family:0,pattern:'single',cycle:1.35,tell:1.44,distance:7},
  sprinter:{kind:'runner',from:1,hp:.73,speed:1.22,power:.8,cycle:.87},
  slasher:{kind:'runner',from:2,hp:.9,speed:1.04,power:1.15,reach:1.7,lunge:.25},
  bouncer:{kind:'runner',from:4,hp:1.25,armor:.53,speed:.68,power:1.38,reach:1.82,tell:1.4,cycle:1.22},
  bulwark:{kind:'heavy',from:5,hp:1.04,armor:.46,speed:.78,family:2,pattern:'fan',distance:3.1,tell:1.21},
  enforcer:{kind:'heavy',from:4,hp:.79,armor:.13,speed:.91,family:5,pattern:'sweep',power:.85,cycle:1.22},
  sniper:{kind:'ace',from:3,hp:.53,power:1.78,speed:.81,family:4,pattern:'single',distance:8.15,cycle:1.54,tell:1.64,bolt:1.46},
  dancer:{kind:'ace',from:3,hp:.77,speed:1.13,family:1,pattern:'burst',power:.8,strafe:1.95,distance:4.5},
  marshal:{kind:'ace',from:6,hp:.92,armor:.29,speed:.89,family:3,pattern:'pair',power:1.09},
  kingpin:{kind:'boss',from:10,hp:.9,armor:.12,speed:.95,family:5,pattern:'boss',cycle:.94}
}
import {species} from './ascent-data.js'
const original=Object.keys(roles)
export const combatRoles={...roles,...Object.fromEntries(species.map(type=>[type.key,type]))}
export function assignRoles(foes,run){
  const rng=random((run.seed^Math.imul(run.floor,0x971a3761)^0x1183ef)>>>0)
  const available=original.filter(key=>roles[key].from<=run.floor)
  for(const p of foes){
    if(p.kind==='boss'){if(run.floor%10===0)p.variant='kingpin';continue}
    const pool=available.filter(key=>roles[key].kind===p.kind)
    if(pool.length&&rng()<.72)p.variant=pool[Math.floor(pool.length*rng())]
  }
}
