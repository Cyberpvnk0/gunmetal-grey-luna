import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Scene} from 'three'
import {privateRooms} from '../src/private.js'
import {inserts} from '../src/last-look.js'
import {newCampaign,campaignGame,validStory,storyStep} from '../src/campaign.js'
import {dialogueBeat,stageLine} from '../src/dialogue.js'
import {missions} from '../src/frequency.js'
import {cast} from '../src/actors.js'
import {setParty} from '../src/party.js'
import {mirror,packRoom} from '../src/coop-state.js'

test('All 12 guards finish their own duel before a private checkpoint with no live enemies',()=>{
 const names=new Set(),decks=new Set()
 for(const [next,m] of missions.entries()){
   const s={...newCampaign(),next,scene:'job',prep:2,leg:2}
   const g=campaignGame(s,{}),boss=g.story.chief
   const room=privateRooms[m.boss]
   assert.ok(boss.posted&&!boss.offstage&&!boss.dead)
   assert.equal(boss.duel.name,room.guard)
   names.add(room.guard);decks.add(boss.duel.deck.join('/'))
   delete s.leg;s.scene='private'
   assert.ok(validStory(s))
   const stage=campaignGame(s,{})
   assert.equal(stage.foes.length,0)
   assert.equal(stage.story.room,room)
   for(const [i] of room.lines.entries()){
     const shot=stageLine(stage,dialogueBeat(room.lines,i,0))
     assert.deepEqual(new Set(shot.cast.map(a=>a.variant||'ro')),new Set([room.id,'ro']))
     assert.ok(shot.cast.some(a=>a.raven))
   }
 }
 assert.equal(names.size,12);assert.equal(decks.size,12)
})

test('Final shots keep the cinematic skeleton and camera finite at contact and release',()=>{
 const scene=new Scene(),figures=cast(scene),v={cam:new PerspectiveCamera(37,1.78,.18,100)}
 for(const [id,insert] of Object.entries(inserts)){
   const next=missions.findIndex(m=>privateRooms[m.boss].id===id)
   const g=campaignGame({...newCampaign(),next,scene:'private'}, {})
   const beat={...dialogueBeat(['ro|',id+'|'],0,0),coda:true}
   const shot=stageLine(g,beat)
   if(insert.hold!=null){
     shot.frame(45,v,.016)
     assert.equal(shot.waiting,true)
     assert.equal(shot.cast[0].dialogue.raise,1)
     assert.ok(shot.impact<0)
     assert.equal(shot.flash,0)
     beat.release=45
   }
   for(const t of insert.hold!=null?[45,45.28,45.6,47.81]:[0,...insert.beats,insert.cut]){
     // Release at the same timestamp as the final held frame.
     const players=shot.frame(t,v,t===beat.release?0:.016)
     figures.draw(players,.016,t,false,g.map,g.story)
     scene.updateMatrixWorld(true)
     for(const mesh of scene.children)assert.ok(mesh.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)),id)
     assert.ok(v.cam.matrixWorld.elements.every(Number.isFinite))
     if(id==='sinclair'){
       assert.ok(players[1].x-players[0].x>1.4)
       assert.equal(shot.waiting,false)
       if(t===45)assert.ok(shot.flash>.95)
       if(t>=45.6)assert.ok(v.cam.position.distanceTo({x:players[0].x,y:1.65,z:0})<1.2)
     }
   }
 }
 assert.ok(!inserts.double)
 figures.dispose()
})

test('The sale breaks cover for a mandatory fight, synchronized with a guest',()=>{
 const g=campaignGame({...newCampaign(),scene:'job',leg:0},{})
 const team=[{id:0,name:'A'},{id:1,name:'B'}]
 setParty(g,team)
 const q=g.story
 Object.assign(g.hero,q.target);q.link=.999;storyStep(g,.02,{})
 assert.ok(g.party.every(a=>a.civil))
 Object.assign(g.hero,{x:q.target.x,z:q.target.z});q.pulses=2;q.elapsed=.65
 storyStep(g,.02,{take:true})
 assert.ok(g.party.every(a=>!a.civil))
 const guest=mirror(JSON.parse(packRoom(g,1,{mode:'play'},[])),null,team,1,{})
 assert.equal(guest.story.target.action,'hunt')
 assert.deepEqual(guest.story.target.squad.map(p=>p.id),q.target.squad.map(p=>p.id))
 Object.assign(g.hero,g.map.exit);storyStep(g,.02,{})
 assert.equal(g.finish,'')
 for(const e of q.target.squad)g.hit(e,1e5,0)
 storyStep(g,.02,{});storyStep(g,.02,{})
 assert.equal(g.finish,'won')
})
