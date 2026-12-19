import {gear as arsenal} from './melee.js'
import {coatingChance} from './mastery.js'

const bonus={fire:.55,cold:.35,electric:.30,piercing:.45}

// Each struck actor gets one roll per attack. A scatter hit can land several
// times, but gets just one visual burst, status and secondary effect.
export function coatHit(g,h,p,kind,power,dx,dz,visible){
 if(!Object.hasOwn(bonus,kind))return power
 if(p.coatingTrigger===g.trigger)return power*p.coatingScale
 p.coatingTrigger=g.trigger
 p.coatingKind=kind
 p.coatingScale=1
 if(g.rand()>=coatingChance)return power
 p.coatingScale+=bonus[kind]
 g.emit('modifier',h,{kind,dx,dz,endX:p.x,endZ:p.z})
 if(kind==='cold')p.chilledUntil=g.time+2
 else{
   // Secondary damage cannot trigger another modifier. The host resolves
   // targets and sends a link for each impact to the rest of the crew.
   const splash=power*Math.sqrt(arsenal[h.gun].count)
   let from=p,previous=null
   for(let i=0;i<(kind==='piercing'?1:2);i++){
     let best=kind==='fire'?2.15:kind==='electric'?3.8:7,target
     for(const other of g.foes){
       if(other===p||other===previous||other.dead||other.rideActive===false)continue
       const x=other.x-from.x,z=other.z-from.z,d=Math.hypot(x,z)
       if(d>=best||d<.001)continue
       if(kind==='piercing'&&(x*dx+z*dz<=0||Math.abs(x*dz-z*dx)>.56))continue
       if(visible(g.map,from,other)){target=other;best=d}
     }
     if(!target)break
     const x=(target.x-from.x)/best,z=(target.z-from.z)/best
     g.emit('modifier',from,{kind,dx:x,dz:z,endX:target.x,endZ:target.z,link:true})
     const scale=kind==='fire' ? .32 : kind==='electric' ? (i ? .4 : .58) : .85
     g.hit(target,splash*scale,Math.atan2(x,z),h)
     previous=target
     if(kind==='electric')from=target
   }
 }
 return power*p.coatingScale
}
