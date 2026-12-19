// Multipliers apply after mission progression. Team size is a separate
// calculation, so a join, retry or settings change never compounds them.
export const storyLevels={
  easy:  {label:'Easy',  damage:.65,health:.94},
  normal:{label:'Normal',damage:1,  health:1},
  hard:  {label:'Hard',  damage:1.3,health:1.05},
  insane:{label:'Insane',damage:2,health:1.10}
}
export const isStoryLevel=id=>typeof id==='string'&&Object.hasOwn(storyLevels,id)
export const teamHealth=(p,allies)=>Math.round(p.soloHp*(1+allies*(p.duel?.76:.56)))

// Lock the projectile class at launch, independent of party size and
// difficulty. The FDR interceptors use the heavy enemy class.
export function storyBullet(shooter,weapon){
  if(shooter.kind==='heavy'||shooter.kind==='boss')return 'big'
  const heavy=weapon?.type==='Heavy pistol'||weapon?.family===2||weapon?.family===4||weapon?.family===5
  return heavy?'big':'light'
}

// Resolve against the struck crew member, including their health favor.
// Melee, crashes, obstacles and boss marks retain the regular multiplier.
export function storyDamage(story,target,damage,bullet){
  if(story.save.difficulty==='insane'&&bullet)return target.maxHp*(bullet==='big'?1:.5)
  return damage*(story.incoming??1)
}

export function setStoryLevel(g,id){
  if(!g.story||!isStoryLevel(id))return
  const level=storyLevels[id]
  g.story.save.difficulty=id
  g.story.incoming=level.damage
  const allies=(g.party?.length||1)-1
  for(const p of g.foes){
    if(p.dead&&!p.offstage)continue
    p.baseStoryHp??=p.soloHp??p.maxHp
    p.soloHp=Math.round(p.baseStoryHp*level.health)
    const next=teamHealth(p,allies)
    if(next===p.maxHp)continue
    p.hp=p.hp/p.maxHp*next
    p.maxHp=next
  }
}
