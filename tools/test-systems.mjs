import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game,arsenal,clear} from '../src/game.js'
import {Builder} from '../src/build.js'
import {ammoMax,ammoPack,ammoLabel,ammoTint} from '../src/ammo.js'
import {supplyModel} from '../src/fx.js'
import {newRun} from '../src/run.js'
import {roles,assignRoles} from '../src/enemies.js'

function sandbox(){
 const m=new Builder()
 m.bounds(24,40,0,3)
 m.enemy(0,-10)
 const run={...newRun(234),guns:[6,7,8],owned:[6,7,8]}
 return new Game(m,{run})
}
function tick(g,n){
 for(let i=0;i<n;i++)g.step(1/120,{ax:0,az:-10,x:0,z:0})
}
test('Ammo is finite, shared by family, charged on reload and never spent on cancellation',()=>{
 const g=sandbox()
 assert.equal(new Set(arsenal.map(a=>a.family)).size,6)
 g.reserve[0]=3
 g.ammo[6]=0
 g.reload();tick(g,10)
 g.equip(7)
 assert.equal(g.reserve[0],3)
 g.ammo[7]=0
 tick(g,150)
 assert.equal(g.ammo[7],3)
 assert.equal(g.reserve[0],0)
 g.equip(6);tick(g,160)
 assert.equal(g.ammo[6],0)
 assert.equal(g.hero.reload,0)
 g.fire()
 assert.equal(g.ammo[6],0)
 const smg=g.reserve[1]
 const box={kind:'ammo',family:0,x:g.hero.x,z:g.hero.z}
 g.items.push(box)
 tick(g,2)
 assert.ok(box.taken)
 assert.equal(g.events.filter(e=>e.type==='collect-ammo').length,1)
 tick(g,130)
 assert.equal(g.ammo[6],10)
 assert.equal(g.reserve[1],smg)
 const full={kind:'ammo',family:0,x:g.hero.x,z:g.hero.z}
 g.reserve[0]=ammoMax(0)
 g.items.push(full)
 tick(g,2)
 assert.ok(!full.taken)
 assert.equal(g.pick,null)
})
test('Ammo and med stims auto-collect in sight and within range while respecting capacity caps',()=>{
 for(let family=0;family<6;family++){
   const g=sandbox(),box={kind:'ammo',family,x:1.61,z:3}
   const stim={kind:'stim',x:0,z:2.4}
   g.reserve[family]=0
   g.items=[box,stim]
   tick(g,1)
   // Stim at 0.6m auto-collects (2 -> 3); ammo at 1.61m is just outside 1.6m range.
   assert.ok(!box.taken&&stim.taken)
   assert.equal(g.stims,3)
   const fullStim={kind:'stim',x:0,z:2.4}
   g.items.push(fullStim)
   box.x=1.59
   g.map.walls.push({l:.7,r:.9,t:1.5,b:4.5})
   tick(g,1)
   assert.ok(!box.taken&&!fullStim.taken)
   assert.equal(g.pick,fullStim)
   g.map.walls.length=0
   tick(g,1)
   assert.ok(box.taken&&!fullStim.taken)
   assert.equal(g.reserve[family],ammoPack(family))
   g.reserve[family]=ammoMax(family)
   const extra={kind:'ammo',family,x:0,z:3}
   g.items.push(extra)
   tick(g,1)
   assert.ok(!extra.taken)
   assert.equal(g.reserve[family],ammoMax(family))
   g.reserve[family]-=2
   tick(g,3)
   assert.equal(g.reserve[family],ammoMax(family))
   assert.ok(extra.taken)
   assert.deepEqual(g.events.filter(e=>e.type==='collect-ammo').map(e=>e.amount),[ammoPack(family),2])
 }
})
test('Every ammo family has distinct case geometry, initials and lighting',()=>{
 const families=[0,1,2,3,4,5]
 assert.equal(new Set(families.map(ammoLabel)).size,6)
 assert.equal(new Set(families.map(ammoTint)).size,6)
 const shapes=new Set()
 for(const family of families){
   const m=supplyModel(family),geo=m.geometry
   const positions=geo.getAttribute('position')
   assert.ok(positions.array.every(Number.isFinite))
   assert.ok(geo.index.array.every(i=>i<positions.count))
   shapes.add(positions.array.join(','))
   geo.dispose();m.material.dispose()
 }
 assert.equal(shapes.size,6)
})
test('A prop records two distinct hit locations before losing collision and resets on retry',()=>{
 const m=new Builder()
 m.bounds(20,25,0,4)
 m.fragile('car',()=>{m.box(0,.6,0,2,1,4,0xff0000);m.box(0,1.3,0,1,.5,2,0x111111);m.block(0,0,2,4)})
 const g=new Game(m),p=g.props[0]
 g.damage(p,p.hp*.3,0,.41,2)
 g.damage(p,p.hp*.3,.23,-.38,2)
 assert.deepEqual(g.stages.map(e=>[e.stage,e.px]),[[1,.41],[2,-.38]])
 assert.equal(g.events.filter(e=>e.type==='damage-prop').length,2)
 assert.ok(!clear(g.map,0,0,.33))
 g.damage(p,p.hp,0,0,1.8)
 assert.equal(g.stages.at(-1).stage,3)
 assert.deepEqual(g.changed,[0])
 assert.ok(clear(g.map,0,0,.33))
 const retry=new Game(g.map)
 assert.equal(retry.props[0].stage,0)
 assert.ok(!clear(retry.map,0,0,.33))
})
test('All twelve outfits have matching base types, abilities and visible loadouts',()=>{
 const m=new Builder()
 m.bounds(30,40,0,12)
 const kinds=['guard','heavy','runner','ace','boss']
 for(let i=0;i<100;i++)m.enemy(i%10-5,Math.floor(i/10)-8,kinds[i%5])
 const run={...newRun(135),floor:20}
 assignRoles(m.foes,run)
 const g=new Game(m,{run})
 const seen=new Set()
 for(const p of g.foes){
   if(!p.variant)continue
   seen.add(p.variant)
   const role=roles[p.variant]
   assert.equal(role.kind,p.kind)
   if(role.family!=null)assert.equal(arsenal[p.gun].family,role.family)
   if(role.pattern)assert.equal(p.attack,role.pattern)
   if(role.armor){
     const hp=p.hp,armor=p.plating
     g.hit(p,10,0)
     assert.ok(p.plating<armor&&p.hp>hp-10)
   }
 }
 assert.deepEqual(seen,new Set(Object.keys(roles)))
})
test('The strongest finishers can split or detach all five parts. Cosmetic choices never grant bonus rewards',()=>{
 for(const w of arsenal){
   const heavy=w.family===2||w.type==='Heavy pistol'||w.family===5&&w.tier>=4
   for(const roll of [.08,.3]){
     const g=sandbox(),p=g.foes[0]
     g.hero.gun=w.id;g.visual=()=>roll
     g.hit(p,90,0)
     const cuts=p.cuts.map(c=>c.part)
     if(heavy){
       assert.deepEqual(cuts,roll<.19?['head','arm','leg','arm','leg']:['waist'])
       assert.ok(p.knockback>2)
     }else assert.ok(!cuts.includes('waist')&&cuts.length<5)
     assert.equal(g.kills,1)
     assert.equal(g.xp,11)
   }
 }
})
