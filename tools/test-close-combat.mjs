import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {Builder} from '../src/build.js'
import {Game} from '../src/game.js'
import {cast} from '../src/actors.js'
import {gear,melee,byWeaponType} from '../src/melee.js'
import {counterMove} from '../src/strikes.js'
import {newRun} from '../src/run.js'
import {pveStats} from '../src/weapon-stats.js'
const idle={x:0,z:0,ax:0,az:-2}
function room(id,n=1){
 const m=new Builder()
 m.bounds(20,25,0,0)
 for(const [x,z] of [[0,-1.2],[1.15,-1],[-1,-.8],[0,.95]].slice(0,n))m.enemy(x,z)
 const g=new Game(m,{run:{...newRun(235),owned:[id],guns:[id],equipped:id}})
 for(const p of g.foes)Object.assign(p,{hp:500,maxHp:500,plating:0})
 g.takedownRoll=()=>.8
 return g
}
test('Melee weapons use rebalanced baseline damage, slower deliberate attack intervals, and consistent movement',()=>{
 for(const [i,w] of melee.entries()){
   const kit=pveStats(w.id)
   assert.equal(kit.power,[16,18,31,17,38,46][i])
   assert.ok(Math.abs(kit.interval-[.52,.48,.84,.816,.88,.816][i])<1e-6)
   const g=room(w.id)
   for(let j=0;j<100;j++)g.player(.01,{...idle,x:1})
   assert.ok(Math.abs(g.hero.vx-g.stats.speed*1.075*1.25)<1e-5)
   g.fire()
   assert.ok(Math.abs(g.cd-1/pveStats(w.id,{stats:g.stats}).rate)<1e-6)
   assert.equal(g.hero.swingDuration,g.cd*.92)
 }
})
test('A single sweep hits groups without locking the player into a takedown',()=>{
 for(const w of melee)for(const n of [2,3,4]){
   const g=room(w.id,n)
   for(const [i,p] of g.foes.entries())Object.assign(p,{x:(i-1.5)*.16,z:-1.2})
   g.fire()
   g.advanceSwing(g.hero,g,g.hero.swingDuration*.4)
   assert.ok(g.foes.every(p=>p.hp<500),w.name)
   assert.ok(!g.hero.execution)
   g.player(.01,{...idle,dash:true})
   assert.ok(g.hero.dash)
 }
})
test('All three variants per type can counter on the first warning frame without using ammunition',()=>{
 const seen=new Set()
 for(const w of gear){
   const key=w.melee?w.name:w.type
   if(seen.has(key))continue
   seen.add(key)
   const scene=new Scene(),figures=cast(scene),clips=new Set()
   for(let variant=1;variant<=3;variant++){
     const g=room(w.id),p=g.foes[0],h=g.hero,mag=g.ammo[w.id]
     p.plating=75
     h.lastCounter=variant-1
     g.step(.01,idle)
     assert.ok(p.brawl>.98,key)
     g.step(.01,{...idle,reload:true,guard:true})
     assert.equal(h.counterMove,counterMove(w,variant),key)
     assert.ok(h.execution&&p.captured)
     const clip=[]
     for(let j=0;j<115;j++){
       g.step(.01,idle)
       if(j%5!==0||!h.execution)continue
       figures.draw([h],.05,g.time,false)
       scene.updateMatrixWorld()
       for(const bone of scene.children[0].skeleton.bones){
         assert.ok(bone.matrixWorld.elements.every(Number.isFinite),key)
         clip.push(...bone.position.toArray().map(x=>Math.round(100*x)))
       }
     }
     clips.add(clip.join(','))
     assert.ok(p.dead&&!h.execution&&!h.counterMove,key)
     assert.equal(g.ammo[w.id],mag)
     assert.equal(g.kills,1)
   }
   assert.equal(clips.size,3,key)
   figures.draw([],0,0);figures.dispose()
 }
 assert.equal(seen.size,18)
})
test('Counter protection covers the animation and exactly another half second, even in Focus',()=>{
 for(const id of [0,35]){
   const g=room(id),h=g.hero
   g.step(.01,idle)
   g.step(.01,{...idle,reload:true})
   assert.ok(h.execution)
   const hp=h.hp
   for(let frame=0;frame<120&&h.execution;frame++){
     g.hit(h,10,0,g.foes[0])
     g.step(.01,{...idle,focus:true})
   }
   assert.ok(!h.execution)
   assert.equal(h.hp,hp)
   const end=g.real
   g.real=end+.499
   g.hit(h,10,0,g.foes[0])
   assert.equal(h.hp,hp)
   g.real=end+.5
   g.hit(h,10,0,g.foes[0])
   assert.ok(h.hp<hp)
 }
})
test('The attack lands after one second. Only a fresh R tap during the alert counters it',()=>{
 const g=room(0),h=g.hero
 g.ammo[0]--
 g.step(.01,{...idle,reload:true})
 assert.ok(!h.execution&&h.reload>0)
 for(let j=0;j<98;j++)g.step(.01,idle)
 assert.equal(h.hp,h.maxHp)
 g.step(.01,idle)
 assert.ok(h.hp<h.maxHp)
 const k=room(31)
 for(let i=0;i<110;i++)k.step(.01,{...idle,guard:true,reload:i===0})
 assert.equal(k.kills,0)
 assert.ok(k.hero.guardCharge<1)
 const c=room(35)
 for(let j=0;j<99;j++)c.step(.01,idle)
 c.step(.01,{...idle,reload:true})
 assert.ok(c.hero.execution)
})
test('Only projectile deflections roll for a fatal rebound and clearing a volley is safe',()=>{
 for(const roll of [.24999,.25]){
   const g=room(35)
   g.deflectRoll=()=>roll
   g.player(.01,{...idle,guard:true})
   g.hit(g.hero,20,0,{kind:'runner'})
   assert.equal(g.kills,0)
   for(let i=0;i<2;i++)g.shots.push({x:0,z:0,yaw:0,vx:0,vz:0,ttl:.9,dmg:100})
   g.step(.01,{...idle,guard:true})
   assert.equal(g.kills,roll<.25?1:0)
   assert.equal(g.shots.length,0)
   assert.equal(g.hero.hp,g.hero.maxHp)
 }
})
test('Type order puts melee ahead of pistols and SMGs',()=>{
 const sorted=gear.slice().sort(byWeaponType)
 assert.ok(sorted.slice(0,6).every(w=>w.melee))
 assert.equal(sorted[6].family,0)
 for(let i=7;i<sorted.length;i++)assert.ok(sorted[i].family>=sorted[i-1].family)
})
