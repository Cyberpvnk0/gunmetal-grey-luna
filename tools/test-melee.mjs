import test from 'node:test'
import assert from 'node:assert/strict'
import {Builder} from '../src/build.js'
import {Scene,Vector3} from 'three'
import {cast} from '../src/actors.js'
import {J} from '../src/wardrobe.js'
import {chains,endings,react} from '../src/strikes.js'
import {Game} from '../src/game.js'
import {melee} from '../src/melee.js'
import {newRun,validRun,advance,finishFloor,offersFor} from '../src/run.js'
import {purchase} from '../src/economy.js'
import {purchase as buy} from '../src/story-cash.js'
import {newCampaign,validStory,campaignGame} from '../src/campaign.js'
import {lockerAction} from '../src/mastery.js'
import {setParty} from '../src/party.js'
import {closePose,gallery} from '../src/close-art.js'
import {packRoom,mirror} from '../src/coop-state.js'
function connect(g,h=g.hero){
 g.fire(h)
 do g.advanceSwing(h,h===g.hero?g:h,h.swingDuration*.34)
 while(h.pendingSwing&&h.swing>0)
}
const room=(id,wall=false)=>{
 const map=new Builder()
 map.bounds(20,25,0,0)
 for(let i=0;i<3;i++)map.enemy(0,-1)
 if(wall)map.block(0,-.5,4,.1)
 const run={...newRun(88,10),guns:[id],owned:[...new Set([31,id])],equipped:id}
 const g=new Game(map,{run,blood:false})
 g.deflectRoll=()=>.5
 g.takedownRoll=()=>.5
 for(const p of g.foes)p.hp=1
 return g
}
test('All styles cut through groups, cycle through three hits and respect cover',()=>{
 for(const w of melee){
   const g=room(w.id),h=g.hero
   for(let i=0;i<3;i++){
     for(const [j,p] of g.foes.entries())p.z=j===i?-1:-7
     connect(g)
     assert.equal(h.combo,i+1)
     assert.equal(h.finisher,0)
     assert.ok(!h.execution)
     assert.equal(g.kills,i+1)
     assert.deepEqual(g.foes[i].cuts,[])
     h.x=h.z=0
   }
   assert.equal(g.shots.length,0)
   assert.equal(g.ammo[w.id],1)
   const blocked=room(w.id,true)
   connect(blocked)
   assert.equal(blocked.kills,0)
   for(const m of gallery(w.melee).children)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
 }
})
test('Melee gear persists through Endless checkout and Story mission, guest strikes credit the crew',()=>{
 for(const w of melee){
   const g=room(w.id)
   g.guns=[31];g.owned=[31];g.hero.gun=31
   g.cash=g.xp=50000;g.run.floor=5
   finishFloor(g);g.run.shop=true;g.run.selected=0
   if(w.id!==31)assert.ok(purchase(g,String(w.id)))
   const next=advance(g.run,0)
   assert.ok(validRun(next))
   assert.equal(next.equipped,w.id)
   const s=Object.assign(newCampaign(),{cash:50000,scene:'base',arrived:true})
   const base=campaignGame(s,{blood:false})
   assert.ok(buy(base,w.id)&&lockerAction(base,'equip',w.id))
   assert.ok(validStory(s))
   const game=campaignGame(Object.assign(s,{scene:'job',leg:1}),{blood:false})
   const roster=[{id:0},{id:1}]
   setParty(game,roster)
   const guest=game.party[1]
   Object.assign(game.foes[0],{x:guest.x,z:guest.z-.2,hp:1,plating:0})
   guest.yaw=Math.PI
   game.takedownRoll=()=>0
   connect(game,guest)
   const client=mirror(JSON.parse(packRoom(game,1,'play',[])),null,roster,1,{blood:false})
   assert.equal(client.hero.bladeKind,w.melee)
   assert.equal(client.hero.finisher,0)
   assert.ok(!guest.execution)
   assert.equal(s.mastery[w.id].xp,10)
 }
})
test('Regular attacks per style cycle cleanly without automatic execution or immunity',()=>{
 for(const w of melee){
   const g=room(w.id),h=g.hero
   let rolls=0
   g.takedownRoll=()=>{rolls++;return .25}
   const count=chains[w.melee].length
   const seen=new Set()
   for(let i=0;i<count;i++){
     for(const p of g.foes){p.hp=1e4;p.z=p===g.foes[0]?-1:-9}
     connect(g)
     assert.equal(h.finisher,0)
     seen.add(JSON.stringify([.1,.32,.54].map(t=>[closePose({},t,h,0),closePose({},t,h,0,true)])))
   }
   assert.equal(rolls,0)
   assert.equal(seen.size,count,w.name)
   g.takedownRoll=()=>0
   connect(g)
   assert.ok(!h.execution)
   assert.equal(g.kills,0)
   g.hit(h,10,0)
   assert.ok(h.hp<h.maxHp)
 }
})
const pad={x:0,z:0,ax:0,az:-2,guard:true}
test('Guard catches four shots, breaks, recharges with sprint and reactivates at half',()=>{
 const g=room(31),h=g.hero,hp=h.hp
 g.player(.01,pad)
 for(let n=1;n<=4;n++){
   g.hit(h,10,n%2?.45:-.45,{ttl:1})
   assert.equal(h.hp,hp)
   assert.equal(h.guardCharge,1-n/4)
   assert.equal(h.guardBroken===true,n===4)
 }
 g.hit(h,10,0,{ttl:1})
 assert.equal(h.hp,hp-10)
 h.stamina=0;h.sprintDelay=.55
 for(let i=0;i<204;i++){
   g.player(.01,pad)
   assert.equal(h.stamina,h.guardCharge)
   assert.ok(!h.guarding)
 }
 g.player(.01,pad)
 assert.ok(h.guarding)
 g.hit(h,10,0,{ttl:1})
 assert.ok(Math.abs(h.guardCharge-.25)<.0001)
 g.player(.01,{...pad,guard:false})
 assert.ok(!h.guarding)
 const p=g.foes[0];p.hp=200
 connect(g)
 assert.ok(Math.abs(200-p.hp-16*g.stats.damage*1.5)<.001)
 assert.equal(h.riposteUntil,0)
})
test('Held attack steps into range and flows to a second target at different tick rates',()=>{
 for(const hz of [30,60,144]){
   const g=room(35),h=g.hero
   g.foes[0].z=-3.15;g.foes[1].z=1.4;g.foes[2].z=-9
   const u={...pad,guard:false,fire:true}
   g.player(1/hz,u)
   assert.equal(g.kills,0)
   assert.equal(h.pendingSwing.target,g.foes[0])
   for(let i=0;i<hz*.35;i++)g.player(1/hz,u)
   assert.equal(g.kills,1)
   assert.ok(h.z<-.8)
   for(let i=0;i<hz*1.05;i++)g.player(1/hz,u)
   assert.equal(g.kills,2)
   assert.ok(g.foes[1].dead)
 }
 const g=room(35,true)
 assert.equal(g.meleeTarget(g.hero,Math.PI,2.48),null)
})
test('Steer a chain into an enemy without running through them, then back out',()=>{
 const g=room(32),h=g.hero,p=g.foes[0]
 p.hp=10000;p.z=-2.3;g.foes[1].z=g.foes[2].z=2
 const u={x:0,z:-1,ax:0,az:4,fire:true}
 for(let i=0;i<140;i++){
   g.player(.01,u)
   assert.ok(h.z-p.z>.8)
 }
 assert.ok(p.hp<9975)
 const z=h.z
 for(let i=0;i<20;i++)g.player(.01,{...u,fire:false,z:1})
 assert.ok(h.z>z+.4)
})
test('Guard can interrupt windup, while a missed swing cannot damage a departing target',()=>{
 const g=room(35),h=g.hero
 g.fire()
 g.player(.01,pad)
 assert.equal(h.pendingSwing,null)
 assert.ok(h.guarding)
 g.player(.01,{...pad,guard:false,fire:true})
 for(const p of g.foes)p.z=-9
 for(let i=0;i<25;i++)g.player(.01,{...pad,guard:false})
 assert.equal(g.kills,0)
 assert.equal(h.slashHit,false)
})
test('Guards have distinct reactions, paired fists stay separated and transitions match',()=>{
 const poses=new Set()
 for(const w of melee){
   const p={bladeKind:w.melee,guardBlend:1,deflect:.72,deflectSide:1}
   poses.add(JSON.stringify(closePose({},1,p)))
   const count=chains[w.melee].length
   for(let i=0;i<count;i++){
     const a={bladeKind:w.melee,swingIndex:i,slashSide:i%2?1:-1}
     for(const left of [true,false]){
       if(i===0){
         const rest=closePose({},1,{bladeKind:w.melee},0,left)
         const start=closePose({},0,a,0,left)
         for(const key of Object.keys(rest))if(key!=='spin')assert.ok(Math.abs(rest[key]-start[key])<1e-6,w.name+' '+key)
       }
       const end=closePose({},1,a,0,left)
       const start=closePose({},0,{...a,swingIndex:(i+1)%count,slashSide:-a.slashSide},0,left)
       for(const key of Object.keys(end))if(key!=='spin')assert.ok(Math.abs(end[key]-start[key])<1e-6,w.name+' '+key)
       if([2,4].includes(w.melee))for(let j=0;j<=60;j++){
         for(const actor of [a,p])assert.ok(closePose({},j/60,actor,0,left).x*(left?1:-1)>.08)
       }
     }
   }
 }
 assert.equal(poses.size,6)
})
test('Even lethal strikes leave the player free to move',()=>{
 for(const w of melee){
   const g=room(w.id)
   g.takedownRoll=()=>0
   connect(g)
   assert.equal(g.kills,3)
   assert.ok(!g.hero.execution)
   g.player(.02,{...pad,guard:false,x:1})
   assert.ok(g.hero.vx>0)
 }
})
test('A quick follow-up tap advances exactly once, no clicks lost during windup',()=>{
 const g=room(32)
 g.foes.forEach(p=>p.z=-9)
 for(let i=0;i<150;i++)g.player(.01,{...pad,guard:false,fire:i===0||i===3})
 assert.equal(g.hero.swingIndex,1)
 assert.equal(g.hero.swing,0)
})
test('All combo contacts per weapon dispatch the correct reaction, including kicks and 4-stage Dual Sabers',()=>{
 for(const w of melee){
   const g=room(w.id),p=g.foes[0]
   p.hp=1e4
   g.foes[1].z=g.foes[2].z=-9
   const hits=[],count=chains[w.melee].length
   for(let i=0;i<count;i++){
     connect(g)
     hits.push(p.flinch)
     assert.equal(p.flinchTime,1)
     assert.ok(p.shove>0)
   }
   assert.deepEqual(hits,chains[w.melee])
   assert.equal(new Set(hits).size,count)
   if(w.melee<=2)assert.deepEqual(hits.slice(0,6).filter((_,i)=>i%2),['bodyKick','roundhouse','highKick'])
   else if(w.melee===4){
     assert.equal(hits.length,10)
     assert.deepEqual(hits.slice(0,4),['mainSlash','offReverseSlash','mainStab','cyclone'])
   }
   else for(const id of ['sweep','return','rising'])assert.ok(hits.includes(id))
 }
})
test('Rigged feet reach each kick height, and all finishers and hit reactions move real joints',()=>{
 const scene=new Scene(),figures=cast(scene),g=room(31),h=g.hero,p=g.foes[0]
 const ankle=new Vector3()
 const draw=()=>{
   figures.draw([h,p],1/60,0,false)
   scene.updateMatrixWorld()
   const bones=scene.children[0].skeleton.bones
   for(const b of bones)assert.ok(b.matrixWorld.elements.every(Number.isFinite))
   return bones
 }
 for(const w of melee){
   Object.assign(h,{bladeKind:w.melee,gun:w.id,finisher:0})
   for(let i=0;i<6;i++){
     Object.assign(h,{swingIndex:i,swing:.66,slashSide:i%2?1:-1})
     const bones=draw()
     if(w.melee<=2&&i%2){
       const feet=[J.shoe,J.shoe+J.other].map(j=>bones[j].getWorldPosition(ankle).y)
       assert.ok(Math.min(...feet)<.15)
       const y=Math.max(...feet)
       assert.ok(i===1?y>1&&y<1.2:i===3?y>1.27&&y<1.5:y>1.58)
     }
   }
   const clips=new Set()
   for(let n=1;n<=3;n++){
     Object.assign(h,{swingIndex:0,slashSide:-1,finisher:n})
     const clip=[]
     for(let frame=0;frame<=40;frame++){
       h.swing=1-frame/40
       const bones=draw()
       if(frame>=14&&frame<=32)for(const j of [J.hand,J.hand+J.other,J.shoe,J.shoe+J.other])
         clip.push(...bones[j].position.toArray().map(x=>Math.round(x*100)))
     }
     clips.add(clip.join(','))
   }
   assert.equal(clips.size,3)
   assert.equal(new Set(endings[w.melee]).size,3)
 }
 const reactions=new Set()
 for(const move of new Set(chains.slice(1).flat())){
   react(p,move,1,Math.PI);p.flinchTime=.82
   draw()
   const bones=scene.children[1].skeleton.bones
   reactions.add([J.head,J.body,J.hand].flatMap(i=>bones[i].matrixWorld.elements.map(v=>Math.round(v*100))).join(','))
 }
 assert.equal(reactions.size,new Set(chains.slice(1).flat()).size)
 figures.draw([],0,0);figures.dispose()
})
test('Melee cards only enter a draft for melee-capable builds and never pollute pure Gunners',()=>{
 for(let seed=1;seed<=50;seed++){
  const r=newRun(seed)
  const meleeOnly=['edge','tempo','stepIn','wide','drain','brace','riposte','crescendo','veil']
  assert.ok(!offersFor(r).some(id=>meleeOnly.includes(id)||id.startsWith('w_')))
  const weaver=newRun(seed,10)
  assert.ok(offersFor(weaver).every(id=>!['reload','mag','pierce','focus','siphon'].includes(id)&&!id.startsWith('g_')))
 }
})
