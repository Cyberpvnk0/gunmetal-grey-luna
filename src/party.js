import {suit} from './class-combat.js'
import {Field,clear,distance,sees} from './game.js'
import {teamHealth} from './story-difficulty.js'

// Keep pathfinding out of actor state so
// network snapshots never copy the navigation mesh with a player.
function guest(g,seat,team){
  const anchor=team.find(h=>!h.dead)||g.hero
  const {gun,maxHp,civil}=g.hero
  const variant='party'+seat
  const h={
    id:200+seat,kind:'hero',variant,seat,gun,bladeKind:g.hero.bladeKind,maxHp,hp:maxHp,civil,
    x:anchor.x,z:anchor.z,yaw:anchor.yaw,vx:0,vz:0,recoil:0,reload:0,dash:0,
    hurt:0,dead:false,downed:false,revive:0,age:0,fall:0,style:0,
    stamina:1,sprinting:false,sprintLocked:false,sprintDelay:0,
    seed:seat*.218,alert:false,tell:0,stun:0,cd:0,dashCd:0,inv:0,
    ammo:g.ammo.map((_,id)=>g.capacity(id)),input:{x:0,z:0}
  }
  // Joining mid-mission should put a player on the same side of cover as
  // their teammate. Falling back to sharing the anchor is safe in a doorway.
  for(let i=0;i<24;i++){
    const angle=(seat*4+i)*Math.PI/6,rad=i>=12?1.68:1.02
    const spot={x:anchor.x+rad*Math.cos(angle),z:anchor.z+rad*Math.sin(angle)}
    if(clear(g.map,spot.x,spot.z,.38)&&sees(g.map,anchor,spot)&&
       g.actors.every(p=>p.dead||distance(p,spot)>.76)){
      Object.assign(h,spot)
      break
    }
  }
  if(g.run)suit(g,h)
  g.actors.push(h)
  const field=new Field(g.map)
  field.target(h)
  g.partyFields.set(h,field)
  return h
}

function scaleOpposition(g,count){
  // Preserve exact fractions on a roster change, including depleted plating.
  const allies=count-1
  for(const p of g.foes){
    if(p.dead&&!p.offstage)continue
    p.soloHp??=p.maxHp
    const next=teamHealth(p,allies)
    const factor=next/p.maxHp
    p.hp=p.hp/p.maxHp*next
    if(p.plating)p.plating*=factor
    p.maxHp=next
  }
  if(g.run){
    const d=g.soloDifficulty??={...g.difficulty}
    g.difficulty={...d,cycle:d.cycle*(1-.077*allies),damage:d.damage*(1+.055*allies),speed:d.speed*(1+.036*allies)}
    return
  }
  g.difficulty=allies?{cycle:1-allies*.077,damage:1+.055*allies,speed:1+.036*allies}:null
}

export function setParty(g,players){
  if(!g.story&&!g.run)return
  const roster=new Map()
  for(const member of players??[]){
    if(Number.isInteger(member.id)&&member.id>=0&&member.id<4)roster.set(member.id,member.name)
  }
  const old=g.party||[g.hero]
  const team=[g.hero]
  g.hero.seat=0
  g.hero.name=roster.get(0)||'Alexander'
  g.partyFields??=new Map()
  for(const h of old)if(h!==g.hero&&!roster.has(h.seat)){
    if(h.execution){
      const target=g.foes.find(e=>e.id===h.execution.target)
      if(target){target.captured=false;target.reaction=0}
    }
    const index=g.actors.indexOf(h)
    if(index>=0)g.actors.splice(index,1)
    g.partyFields.delete(h)
  }
  for(let seat=1;seat<=3;seat++)if(roster.has(seat)){
    const h=old.find(p=>p.seat===seat)||guest(g,seat,team)
    if(g.run){h.operator=g.run.operator;h.skin=((g.run.skin||0)+seat)%7}
    h.name=roster.get(seat)||'Player '+(seat+1)
    team.push(h)
  }
  if(old.length!==team.length)scaleOpposition(g,team.length)
  g.party=team.length>1?team:undefined
  if(!g.party)g.partyFields=undefined
  if(!g.finish&&team.every(h=>h.dead))g.finish='down'
  return g.party
}
