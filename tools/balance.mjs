import {Game,Field,arsenal,angle,distance,sees} from '../src/game.js'
import {floorMap} from '../src/floors.js'
import {newRun,finishFloor,advance} from '../src/run.js'

import {ammoMax} from '../src/ammo.js'
import {MAX_STIMS,STIM_HEAL,gunCost,gunLevel,purchase,progress} from '../src/economy.js'

// A repeatable simulation benchmark, not an estimate of player win rates.
// It steers toward pickups, shoots the nearest visible foe and spends Focus
// when projectiles close in. Does not dodge, alter health, or teleport.
function pilot(g,focus){
  const h=g.hero,field=new Field(g.map)
  let goal,last=-1,stuck=0,prev={x:0,z:0}
  const full=p=>p.kind==='stim'?g.stims===MAX_STIMS:p.kind==='ammo'&&g.reserve[p.family]>=ammoMax(p.family)
  return ()=>{
    let target=null,closest=12
    for(const p of g.foes)if(!p.dead){
      const d=distance(h,p)
      if(d<closest&&sees(g.map,h,p)){closest=d;target=p}
    }
    if(last!==g.kills||!goal||goal.taken||goal.dead||full(goal)){
      let best=Infinity
      goal=g.map.exit
      for(const p of [...g.items,...g.foes]){
        if(p.dead||p.taken||full(p))continue
        const d=g.field.dist[g.field.closest(p)]+distance(h,p)*.2
        if(d<best){best=d;goal=p}
      }
      last=g.kills
    }
    field.target(goal)
    const next=distance(h,goal)<1.5?goal:field.walk(h,2)
    const stop=target&&closest<6&&(g.ammo[h.gun]||g.reserve[arsenal[h.gun].family])
    if(!stop&&distance(h,prev)<.012)stuck++
    else stuck=0
    const a=angle(h,next)+(stuck>9?1.19:0)
    prev.x=h.x;prev.z=h.z
    const aim=target||goal
    const threat=target&&(closest<2.5||g.shots.some(s=>distance(s,h)<4))
    return {ax:aim.x,az:aim.z,x:stop?0:Math.sin(a),z:stop?0:Math.cos(a),fire:!!target,
      focus:!!(focus&&threat&&g.focus>.07),take:!!g.pick,stim:h.hp<=h.maxHp-STIM_HEAL}
  }
}
export function playFloor(run,focus=true){
  const g=new Game(floorMap(run),{run,fxSeed:500}),steer=pilot(g,focus)
  let damage=0,peak=0
  for(let i=0;i<5400&&!g.finish;i++){
    const cmd=steer()
    for(let j=0;j<2;j++){g.step(1/120,cmd);cmd.stim=cmd.take=false}
    damage+=g.events.filter(e=>e.hero&&e.type==='hit').length
    peak=Math.max(peak,g.shots.length)
    g.events.length=0
  }
  return {g,result:{floor:run.floor,area:run.level,kills:g.kills,hp:Math.ceil(g.hero.hp),hits:damage,
    peak,cash:g.cash,level:progress(g.xp).level,stims:g.stims,weapon:arsenal[g.hero.gun].name,time:Math.round(g.real),result:g.finish||'timeout'}}
}
if(process.argv[1]?.endsWith('balance.mjs')){
 const results=[]
 for(let i=0;i<Number(process.argv[2]||2);i++){
   let run=newRun(i*19867+8573)
   for(let j=0;j<Number(process.argv[3]||15);j++){
     const {g,result}=playFloor(run)
     if(g.finish==='won'){
       finishFloor(g)
       result.pick=run.offers[0]
       if(run.floor%5===0){
         run.shop=true;run.selected=0
         const candidates=arsenal.filter(w=>gunLevel(w.id)<=result.level&&gunCost(w.id)<=g.cash)
         const best=candidates.sort((a,b)=>gunCost(b.id)-gunCost(a.id))[0]
         purchase(g,best.id)
         while(purchase(g,'stim')){}
         purchase(g,'armor')
       }
     }
     results.push({seed:run.seed,...result})
     if(g.finish!=='won')break
     run=advance(run,0)
   }
 }
 console.table(results)
}
