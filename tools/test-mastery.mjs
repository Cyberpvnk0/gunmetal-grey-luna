import test from 'node:test'
import assert from 'node:assert/strict'
import {newCampaign,restoreCampaign,campaignGame,validStory,complete} from '../src/campaign.js'
import {mastery,lockerAction,modifiers,kitFor,masteryXP} from '../src/mastery.js'
import {newRun} from '../src/run.js'
import {Game,arsenal} from '../src/game.js'
import {Builder} from '../src/build.js'
import {pveStats} from '../src/weapon-stats.js'
import {storyParts,attachmentsFor} from '../src/mastery.js'
import {setParty} from '../src/party.js'
import {mirror,collectEvents,packRoom} from '../src/coop-state.js'

const team=[{id:0,name:'Host'},{id:1,name:'Guest'}]
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' differs from '+b)
function street(kind='fire',parts=[],id=0,others=[]){
 const m=new Builder()
 m.bounds(24,26,0,4)
 for(const [x,z] of [[0,1],...others])m.enemy(x,z,'guard')
 const g=new Game(m,{guns:[id],equipped:id,blood:false})
 g.story={save:{...newCampaign(),guns:[id],gun:id,mastery:{[id]:{xp:masteryXP,modifier:kind,parts}}}}
 g.rand=()=>.1
 g.hero.yaw=Math.PI
 for(const p of g.foes)p.hp=p.maxHp=500
 return g
}
function checkpoint(){
 const s=newCampaign()
 for(let i=0;i<4;i++)complete(s,0)
 return s
}

test('Existing stories keep their equipped delivery, three carried slots and all unlocks after migration',()=>{
 const s=checkpoint()
 s.gun=9
 const save=restoreCampaign(s,{})
 assert.deepEqual(save.guns,[0,7,8,2,9])
 assert.deepEqual(kitFor(save),[0,7,9])
 const hub=campaignGame(save,{})
 assert.equal(hub.hero.gun,9)
 assert.ok(lockerAction(hub,'equip',7))
 assert.ok(lockerAction(hub,'equip',2))
 assert.deepEqual(hub.guns,[0,2,9])
 const field=campaignGame({...save,scene:'job'},{})
 assert.equal(field.hero.gun,2)
 assert.deepEqual(field.guns,[0,2,9])
 assert.ok(!lockerAction(field,'equip',8))
 assert.ok(!lockerAction(field,'modifier',2,'cold'))
 field.take({kind:8})
 field.equip(7)
 assert.deepEqual(field.guns,[0,2,9])
 assert.ok(lockerAction(field,'equip',0))
 assert.equal(field.hero.gun,0)
 assert.ok(validStory(save))
})

test('Kills credit only the weapon used, survive a retry and cannot be earned from a corpse',()=>{
 const s=checkpoint()
 s.scene='job'
 const g=campaignGame(s,{})
 for(const foe of g.foes.slice(0,3)){g.hit(foe,9999,0);g.hit(foe,9999,0)}
 g.equip(7)
 g.hit(g.foes[3],9999,0)
 assert.ok(g.story.banked)
 assert.equal(mastery(s,0).xp,30)
 assert.equal(mastery(s,0).level,2)
 assert.equal(mastery(s,7).xp,10)
 assert.equal(mastery(s,8).xp,0)
 assert.equal(g.events.filter(e=>e.type==='mastery'&&e.advanced).length,1)
 const saved=restoreCampaign(JSON.parse(JSON.stringify(s)),{})
 assert.equal(mastery(campaignGame(saved,{}).story.save,0).level,2)
 saved.scene='base'
 const hub=campaignGame(saved,{})
 assert.ok(lockerAction(hub,'part',0,'relay'))
 assert.ok(!lockerAction(hub,'part',0,'echo'))
 assert.ok(!lockerAction(hub,'part',7,'relay'))
 for(const {id} of modifiers)assert.ok(!lockerAction(hub,'modifier',7,id))
 assert.equal(mastery(saved,7).modifier,'none')
 assert.equal(mastery(saved,0).modifier,'none')
 assert.ok(validStory(saved))
})

test('Story coatings need level six and 100 further kills per weapon, including legacy saves',()=>{
 const g=street('electric'),s=g.story.save
 s.guns.push(7)
 s.mastery[0].xp=360
 assert.equal(mastery(s,0).progress,0)
 assert.equal(mastery(s,0).level,6)
 assert.equal(mastery(s,0).modifier,'none')
 g.fire()
 assert.ok(!g.events.some(e=>e.type==='modifier'))
 s.mastery[0].xp=1350
 const legacy=restoreCampaign(structuredClone(s),{})
 assert.ok(legacy)
 assert.equal(mastery(legacy,0).progress,99)
 assert.equal(mastery(legacy,0).modifier,'none')
 g.story.hub=true
 assert.equal(lockerAction(g,'modifier',0,'cold'),false)
 g.story.hub=false
 g.foes[0].hp=1
 g.fire()
 assert.equal(g.events.filter(e=>e.type==='mastery'&&e.mastered).length,1)
 assert.ok(!g.events.some(e=>e.type==='modifier'))
 assert.equal(mastery(s,0).progress,100)
 assert.equal(mastery(s,0).modifier,'electric')
 g.story.hub=true
 for(const {id} of modifiers){
   assert.ok(lockerAction(g,'modifier',0,id))
   assert.equal(mastery(s,0).modifier,id)
   assert.ok(!lockerAction(g,'modifier',7,id))
 }
 assert.ok(lockerAction(g,'modifier',0,'none'))
 assert.equal(mastery(s,0).modifier,'none')
})

test('Max level, slot limits, removing parts and checkpoint validation',()=>{
 const g=street(),s=g.story.save
 g.story.hub=true
 assert.equal(mastery(s,0).level,6)
 assert.equal(mastery(s,0).next,null)
 for(const id of ['relay','pulse'])assert.ok(lockerAction(g,'part',0,id))
 assert.ok(!lockerAction(g,'part',0,'echo'))
 assert.ok(lockerAction(g,'part',0,'relay'))
 assert.ok(lockerAction(g,'part',0,'crown'))
 assert.ok(!lockerAction(g,'modifier',0,'unknown'))
 assert.ok(!lockerAction(g,'equip',9))
 assert.ok(validStory(s))
 for(const kit of [[0,0],[0,7],[],[0,1,2,3]])assert.ok(!validStory({...s,kit}))
 for(const w of [{xp:-10},{xp:0},{parts:['echo','echo']},{parts:['echo','relay','pulse']},{modifier:'other'}])
   assert.ok(!validStory({...s,mastery:{0:{...s.mastery[0],...w}}}))
})

test('Each attachment changes its stated stat only while fitted',()=>{
 for(const weapon of arsenal){
   const {id}=weapon,base=pveStats(id)
   const parts=['signal','echo'],fitted=street('none',parts,id)
   fitted.rand=()=>1;fitted.fire()
   close(fitted.hero.settle,base.handling*.8)
   close(fitted.events.filter(e=>e.type==='trace').at(-1).yaw-fitted.hero.yaw,base.spread*.8)
   const muzzle=pveStats(id,{parts:['crown']})
   close(muzzle.spread,base.spread*(weapon.family===2?.75:1))
   close(muzzle.power,base.power*(weapon.family===2?1:1.1))
   assert.equal(storyParts(id,['crown']),weapon.family===2?'choke':'barrel')
   assert.equal(storyParts(id,parts),'sight,grip')
   assert.equal(attachmentsFor(id)[3].name,weapon.family===0?'Laser module':'Foregrip')
 }
 const g=street('none',['pulse','crown'])
 g.fire()
 close(g.cd,arsenal[0].interval/1.1)
 close(g.foes[0].hp,500-arsenal[0].power*1.1)
 const b=street('none',['relay','echo'])
 b.focus=0;b.foes[0].hp=1;b.fire()
 close(b.focus,.17)
 b.reload()
 b.player(.1,{x:0,z:0,ax:0,az:1})
 close(b.hero.reload,.001+.1*1.15/arsenal[0].load)
})

test('Modifier odds, removal, misses and scatter hits respect a single roll per enemy',()=>{
 for(const [roll,parts,kind,n] of [[.499,[],'cold',1],[.50,[],'fire',0],[.499,['signal'],'cold',1],[.5,['signal'],'cold',0],[0,[],'none',0]]){
   const g=street(kind,parts)
   g.rand=()=>roll;g.fire()
   assert.equal(g.events.filter(e=>e.type==='modifier').length,n)
 }
 const g=street('fire',[],2)
 g.foes[0].z=2.5
 let calls=0
 g.rand=()=>{calls++;return .01}
 g.fire()
 assert.equal(calls,arsenal[2].count+1)
 assert.equal(g.events.filter(e=>e.type==='modifier').length,1)
 close(g.foes[0].hp,500-arsenal[2].power*arsenal[2].count*1.55)
 g.hero.yaw=0;g.fire()
 assert.equal(g.events.filter(e=>e.type==='modifier').length,1)
})

test('Four distinct impact effects, valid direction and cover blocking secondary hits',()=>{
 for(const [kind,bonus,secondary] of [['fire',.55,[true,false]],['cold',.35,[false,false]],['electric',.30,[true,true]],['piercing',.45,[false,true]]]){
   const g=street(kind,[],0,[[1.5,1],[0,-2]])
   g.fire()
   const [head,a,b]=g.foes
   close(head.hp,500-arsenal[0].power*(1+bonus))
   assert.deepEqual([a.hp<500,b.hp<500],secondary)
   const events=g.events.filter(e=>e.type==='modifier')
   assert.equal(events.length,1+secondary.filter(Boolean).length)
   const e=events[0]
   assert.ok(e.kind===kind&&e.z===4&&e.endZ===1&&e.dz<0)
   if(kind==='cold'){
     assert.equal(head.chilledUntil,2)
     head.stun=0;head.cd=5;g.enemy(head,.01)
     const speed=Math.hypot(head.vx,head.vz)
     // Compare at the same strafe phase, once chilled and once expired.
     head.x=0;head.z=1;head.chilledUntil=g.time;g.enemy(head,.01)
     assert.ok(speed>0)
     close(speed,.55*Math.hypot(head.vx,head.vz))
   }
   const blocked=street(kind,[],0,[[0,0]])
   blocked.map.walls.push({l:-3,r:3,t:.4,b:.6})
   blocked.fire()
   assert.equal(blocked.foes[1].hp,500)
 }
})

test('Co-op locker swaps apply to guests, and secondary hits credit the correct shared weapon',()=>{
 const save=checkpoint(),hub=campaignGame(save,{})
 setParty(hub,team)
 const snapshot=g=>{
   const events=[]
   collectEvents(g,events)
   return JSON.parse(packRoom(g,1,{mode:'play'},events))
 }
 const old=mirror(snapshot(hub),null,team,1,{})
 assert.ok(lockerAction(hub,'equip',9))
 assert.deepEqual(hub.party.map(h=>h.gun),[9,9])
 const remote=mirror(snapshot(hub),old,team,1,{})
 assert.equal(remote.hero.gun,9)
 assert.deepEqual(remote.guns,hub.guns)
 const g=street('electric',[],7,[[1,1],[2,1]])
 setParty(g,team)
 for(const p of g.foes)p.hp=1
 const guest=g.party[1]
 Object.assign(guest,{x:0,z:4,yaw:Math.PI})
 g.fire(guest)
 assert.equal(mastery(g.story.save,7).xp,masteryXP+30)
 assert.equal(g.kills,3)
 assert.equal(snapshot(g).events.filter(e=>e.type==='modifier').length,3)
})

test('Arcade combat stays independent of Story XP and coatings',()=>{
 const g=street()
 delete g.story
 g.fire()
 close(g.foes[0].hp,500-arsenal[0].power)
 assert.ok(!g.events.some(e=>e.type==='modifier'||e.type==='mastery'))
})

test('Endless applies the selected coating to starter, swapped and future weapons, never granting Story XP',()=>{
 for(const {id} of modifiers){
   const r=newRun(81)
   r.buffs['coat-'+id]=1
   r.guns.push(7);r.owned.push(7)
   for(const gun of [6,7,9]){
     if(gun===9){r.guns.push(9);r.owned.push(9)}
     const m=new Builder()
     m.bounds(24,26,0,4);m.enemy(0,1)
     const g=new Game(m,{run:structuredClone(r)})
     g.foes[0].hp=500;g.hero.yaw=Math.PI
     g.equip(gun)
     assert.equal(g.hero.gun,gun)
     g.rand=()=>.50;g.fire()
     assert.ok(!g.events.some(e=>e.type==='modifier'))
     g.rand=()=>.499;g.fire()
     assert.equal(g.events.find(e=>e.type==='modifier')?.kind,id)
     assert.ok(!g.events.some(e=>e.type==='mastery'))
   }
 }
})
