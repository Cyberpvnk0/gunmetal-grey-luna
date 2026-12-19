import {Game,route,distance,sees,Field} from '../src/game.js'
import {layout} from '../src/layout.js'
export function autopilot(g){
 const m=g.map,field=new Field(m)
 let goal=m.exit,stamp=-1
 return function drive(){
   const h=g.hero
   let best=null,nearest=null,near=1e6,range=1e6
   for(const p of g.foes)if(!p.dead){
     const d=distance(h,p)
     if(d<range&&d<11&&sees(m,h,p)){range=d;best=p}
     const cost=g.field.dist[g.field.closest(p)]+d*.1
     if(cost<near){near=cost;nearest=p}
   }
   if(!goal||stamp!==g.kills||goal.dead){
     goal=nearest||m.exit;stamp=g.kills
   }
   if(best)goal=best
   const d=distance(h,goal)
   field.target(goal)
   let a=field.walk(h,2)
   if(d<1&&sees(m,h,goal))a=goal
   const halt=best&&range<6,dir=Math.atan2(a.x-h.x,a.z-h.z)
   return {ax:goal.x,az:goal.z,fire:!!best,focus:false,take:false,x:halt?0:Math.sin(dir),z:halt?0:Math.cos(dir)}
 }
}
export function auto(index,weapon=0){
 const m=layout(index),g=new Game(m,{guns:[0,weapon],equipped:weapon})
 const steer=autopilot(g)
 const relocations=[]
 for(const [i,e] of m.foes.entries())if(distance(e,g.foes[i])>.001)relocations.push([e,g.foes[i].x,g.foes[i].z])
 let idle=0,last=0,peak=0
 for(let j=0;j<9000&&!g.finish;j++){
   const u=steer()
   g.step(1/120,u);g.step(1/120,u);g.events.length=0
   peak=Math.max(peak,g.shots.length)
   if(g.kills!==last){last=g.kills;idle=0}
   if(++idle>900)break
 }
 const result={level:index,weapon,props:m.parts.length,light:m.lamps.length,targets:m.foes.length,kills:g.kills,result:g.finish||'stuck',seconds:+g.real.toFixed(2),hp:g.hero.hp,peak}
 if(!g.finish)console.log('stuck',g.hero.x,g.hero.z,g.foes.filter(e=>!e.dead).map(a=>[a.x.toFixed(1),a.z.toFixed(1)]).slice(0,4))
 if(relocations.length)console.log('relocations',index,JSON.stringify(relocations).slice(0,220))
 return result
}
if(typeof process!=='undefined'&&process.argv[1]?.endsWith('patrol.mjs'))console.table(route.map(i=>auto(i,Number(process.argv[2]||0))))
