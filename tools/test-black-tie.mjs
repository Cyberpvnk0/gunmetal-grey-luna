import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newCampaign,campaignGame,storyStep} from '../src/campaign.js'
import {setParty} from '../src/party.js'
import {missions,crew} from '../src/frequency.js'
import {stageLine,dialogueBeat} from '../src/dialogue.js'
import {suit} from '../src/wardrobe.js'
import {memories,memoryLength} from '../src/origin.js'
import {makeScore} from '../src/intro-score.js'

test('The family prologue covers the frame-up, loss and return to Manhattan in order',()=>{
 let last=0
 for(const [start,end,who,line] of memories){
   assert.ok(start>=last&&start<end&&end<=memoryLength&&who&&line)
   last=end
 }
 const lines=memories.map(row=>row[3]).join(' ')
 assert.match(lines,/lawyer.*doctored.*thirty to forty.*own life.*overdose.*make it right.*Manhattan/)
 assert.doesNotMatch(lines,/\b(tapes?|pressroom|chase)\b/i)
 assert.ok(memories.find(row=>row[2]==='Mom')[0]>memories.find(row=>row[3].includes('own life'))[1])
 const silent=makeScore(null,memoryLength)
 silent.frame(1);silent.pause(true);silent.dispose()
})

test('Alexander reserves the two positive facial cues for Elena',()=>{
 const moments=[]
 for(const job of missions)for(const reel of [job.scenes,job.briefing,job.report]){
   for(const [i] of reel.entries()){
     const shot=stageLine({hero:{},story:{save:{}}},dialogueBeat(reel,i,0))
     const cue=shot.cast[0].dialogue.expression
     if(cue){
       assert.equal(shot.beat.who,'ro')
       assert.equal(shot.beat.partner,'inez')
       moments.push(cue)
     }
   }
 }
 assert.deepEqual(moments,['halfSmile','privateSmile'])
})

test('Every portrait and outfit has finite positions and normals, including the flashback roles',()=>{
 for(const role of [...Object.keys(crew).filter(k=>!['air','tape'].includes(k)),'printer','young','mother','officer','second']){
   for(const framed of [true,false]){
     const mesh=suit(role==='ro'||role==='young'?'hero':'guard',role==='ro'?undefined:role,null,framed)
     assert.equal(!!mesh.userData.expression,framed,role)
     for(const attr of ['position','normal','color'])assert.ok(mesh.attributes[attr].array.every(Number.isFinite),role+' '+attr)
     mesh.dispose()
   }
 }
})

test('The gala handoff changes the entire party from guests to operatives before alerting guards',()=>{
 const g=campaignGame({...newCampaign(),scene:'job',prep:2,leg:2},{blood:false})
 setParty(g,[{id:0,name:'A'},{id:1,name:'B'}])
 const q=g.story
 assert.ok(g.party.every(p=>p.civil))
 const e=g.foes[0]
 e.alert=false
 e.x=g.hero.x;e.z=g.hero.z+1
 g.enemy(e,.016)
 assert.equal(e.alert,false)
 Object.assign(g.hero,{x:q.target.x,z:q.target.z})
 q.link=.999
 storyStep(g,.01,{})
 assert.equal(q.index,1)
 assert.ok(g.party.every(p=>!p.civil))
 assert.ok(q.coverUntil>q.elapsed)
 assert.ok(q.chief.posted&&!q.chief.dead)
 q.elapsed=q.coverUntil+.1
 e.x=g.hero.x;e.z=g.hero.z+.5
 g.enemy(e,.016)
 assert.equal(e.alert,true)
})
