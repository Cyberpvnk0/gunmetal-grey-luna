import {arsenal,additions} from './arsenal.js'
import {meleeTempo} from '../multiplayer/rules.mjs'

// IDs follow the frozen firearm list. PvP has its own loadout namespace.
export const melee=[
 ['Knife',1,350,32,.325,1.48,1.4,.17,'M6 25H30V19H35V22L94 13L70 29H35V34H30V30H6Z'],
 ['Brass Knuckles',2,650,36,.30,1.4,1.7,.13,'M21 14Q48 2 79 14V33L65 39H35L21 33Z M26 16V25H35V16Z M39 14V23H48V14Z M52 14V23H61V14Z M65 16V25H74V16Z M36 30V34H64V30Z'],
 ['Machete',2,1050,62,.525,1.88,2.25,.63,'M4 25H31L89 9L97 15L87 30L30 31H4Z'],
 ['Dual Blades',3,1650,34,.51,1.72,1.95,.49,'M3 15H28L91 5L76 20H3Z M8 35H34L96 25L81 40H8Z'],
 ['Katana',4,2400,76,.55,2.2,2.45,.76,'M2 28H24V23H26V28Q68 26 98 17Q96 20 91 21Q65 29 26 31V36H24V31H2Z'],
 ['Laser Sword',5,3750,92,.51,2.38,2.65,.93,'M2 20H24V16H29V20H94Q102 24 94 28H29V32H24V28H2Z']
].map(([name,tier,cost,power,interval,reach,arc,impact,path],i)=>({
 id:31+i,melee:i+1,name,tier,cost,power:power*.5,interval:interval*2/meleeTempo,reach:reach+(i>=4?.12:0),arc:arc+(i>=4?.18:0),impact,path,type:'Melee',cap:1,count:1,spread:0,load:0,family:6
}))
export const gear=[...arsenal,...melee]
import {programs,tools} from './class-catalogue.js'
export const runGear=[...gear,...additions].map(w=>w.melee?w:{
 ...w,power:w.power*(w.blast?.92:1.25),interval:w.interval*(w.blast?1.08:1),
 ...(w.id===107?{unique:true,effect:'Impact pulls enemies into a gravity well and ruptures them'}:{})
}).concat(tools,programs)
// Keep gun families together regardless of their display names.
export function byWeaponType(a,b){
  const group=w=>w.melee?-1:w.family
  return group(a)-group(b)||a.type.localeCompare(b.type)||a.tier-b.tier||a.id-b.id
}
export function meleeStats(w,s,parts=[]){
 const has=id=>parts.includes(id)
 return {...w,basePower:w.power,power:w.power*(s?.damage??1)*(has("drive")?1.08:1)*(1+(s?.edge||0)+(has('crown')?.1:0)),
  rate:((s?.rate??1)+(s?.tempo||0)+(has('pulse')?.1:0))/w.interval,
  reach:w.reach*(s?.reachScale??1)+(s?.reachBonus||0)+(has('echo')?.2:0),arc:w.arc+(s?.arcBonus||0)+(has('relay')?.25:0),
  handling:has('signal')?.09:.15}
}
