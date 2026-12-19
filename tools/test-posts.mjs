import {test} from 'node:test'
import assert from 'node:assert/strict'
import {campaignGame,newCampaign,validStory,storyStep} from '../src/campaign.js'
import {missions} from '../src/frequency.js'
import {distance} from '../src/game.js'
import {packRoom,mirror} from '../src/coop-state.js'
import {setParty} from '../src/party.js'

test('Every heist has fixed posts throughout the venue, including the bodyguard',()=>{
 for(const [next,m] of missions.entries()){
   assert.ok(m.bridge.length>=2)
   const cp={...newCampaign(),next,scene:'job',leg:2}
   const g=campaignGame(cp,{}),q=g.story
   assert.ok(g.foes.length>=22&&g.foes.length<=52)
   assert.ok(distance(g.map.exit,q.chief)<8,m.name)
   assert.ok(g.foes.every((p,i)=>!p.offstage&&!p.dead&&distance(p,g.hero)>7&&
     g.foes.slice(i+1).every(e=>distance(p,e)>=2.49)))
   const thirds=new Set(g.foes.map(p=>Math.floor((p.z/g.map.d+.5)*3)))
   assert.equal(thirds.size,3)
   const posts=g.foes.map(e=>[e.x,e.z])
   const retry=campaignGame({...cp,tapes:[next]}, {})
   assert.deepEqual(retry.foes.map(e=>[e.x,e.z]),posts)
   for(const [i,t] of q.tasks.entries())if(t.action==='stand'){
     q.index=i;q.target=t;q.link=.58
     Object.assign(g.hero,{x:t.x,z:t.z})
     storyStep(g,.03,{})
     assert.ok(t.squad.every(e=>e.alert&&!e.dead))
     assert.deepEqual(g.foes.map(e=>[e.x,e.z]),posts)
   }
 }
})
test('Late-game bounties survive reload and four-player replication above 32 posts',()=>{
 const s={...newCampaign(),scene:'job',next:11,leg:2}
 const g=campaignGame(s,{}),team=[0,1,2,3].map(id=>({id,name:'Player '+id}))
 setParty(g,team)
 const snapshot=packRoom(g,1,{mode:'play'},[])
 assert.ok(snapshot.length<27000)
 const guest=mirror(JSON.parse(snapshot),null,team,1,{})
 assert.deepEqual(guest.foes.map(p=>[p.x,p.z]),g.foes.map(p=>[p.x,p.z]))
 for(const p of g.foes){
   const old=s.cash
   g.hit(p,1e5,0)
   assert.ok(s.cash>old)
 }
 assert.ok(validStory(s))
 const saved=JSON.parse(JSON.stringify(s)),retry=campaignGame(saved,{})
 for(const p of retry.foes)retry.hit(p,1e5,0)
 assert.equal(saved.cash,s.cash)
})
