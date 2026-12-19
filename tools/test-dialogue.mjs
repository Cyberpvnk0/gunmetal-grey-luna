import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {dialogueBeat,stageLine,perform,phrasing} from '../src/dialogue.js'
import {missions,favors,asides,opening,finales} from '../src/frequency.js'

const reels=[opening]
test('Field arrivals, favors and decision replies have complete dialogue',()=>{
 for(const job of [...missions,...favors]){
   for(const line of [job.arrival,...favors.includes(job)?[job.request,job.thanks]:[]]){
     assert.equal(typeof line,'string')
     assert.ok(line.trim().length>0&&!line.includes('|'))
   }
   for(const response of job.question?.slice(3)||[])assert.match(response,/^[a-z]+\|[^|]+$/)
 }
})
for(const job of [...missions,...favors]){
  reels.push(job.scenes,job.briefing||[],job.report)
  for(const reply of job.question?.slice(3)||[])reels.push([reply])
}
for(const [who,lines] of Object.entries(asides))for(const line of lines)reels.push([who+'|'+line])
for(const ending of finales({answers:[0,0,0],tapes:Array(8),favors:Array(3)}))reels.push(ending.slice(2))

test('Every scripted camera cut frames the source or a silent listener and leaves the game actors untouched',()=>{
 const moods=new Set(),styles=new Set()
 const game={hero:{id:1,x:1,z:2},story:{save:{next:0,scene:'base',arrived:false}}}
 const v={cam:new PerspectiveCamera(37,16/9,.18,105)}
 for(const reel of reels)for(const [index] of reel.entries()){
   const beat=dialogueBeat(reel,index,5)
   const shot=stageLine(game,beat)
   const remote=['air','tape','rusk'].includes(beat.who)
   styles.add(shot.style)
   const [a,b]=shot.frame(5.72,v,1/60)
   moods.add(a.dialogue.mood)
   assert.notEqual(a.id,b.id)
   assert.equal(shot.style==='reaction',remote)
   assert.equal(a.speaking,!remote&&shot.elapsed<a.dialogue.duration)
   assert.equal(b.dialogue.open,0)
   assert.ok(v.cam.matrixWorld.elements.every(Number.isFinite))
   assert.ok(shot.focus>0)
   assert.ok(a.dialogue.duration>0)
   v.cam.aspect=.69
   shot.frame(40,v,1/30)
   assert.equal(a.dialogue.open,0)
   v.cam.aspect=16/9
 }
 assert.deepEqual(game.hero,{id:1,x:1,z:2})
 assert.ok(moods.size>=6&&styles.size>=5)
})

test('Speech closes during pauses, varies by vowel, and comes to rest while waiting for the player',()=>{
 const script=phrasing('Maybe, I can do it.','june')
 const cue=t=>perform(script,{},t,true,0)
 const timeline=Array.from({length:Math.ceil(script.duration*90)},(_,i)=>cue(i/90))
 assert.ok(timeline.some(x=>x.round>.7)&&timeline.some(x=>x.wide>.7))
 assert.ok(timeline.some(x=>x.open>.5))
 for(const rest of script.rests)assert.equal(cue(rest+.041).open,0)
 assert.equal(cue(90).open,0)
 assert.equal(cue(90).talking,false)
 assert.equal(perform(script,{},.39,false,0).open,0)
})
test('A guest joining mid-line gets the same camera position and mouth shape on arrival',()=>{
 const beat=dialogueBeat(opening,3,21.3)
 const game={hero:{},story:{save:{next:0,scene:'base',arrived:false}}}
 const a=stageLine(game,beat),b=stageLine(game,JSON.parse(JSON.stringify(beat)))
 const v={cam:new PerspectiveCamera()},w={cam:v.cam.clone()}
 for(let i=1;i<=68;i++)a.frame(beat.start+i/60,v,1/60)
 b.frame(beat.start+68/60,w,1/60)
 assert.ok(Math.abs(a.cast[0].dialogue.open-b.cast[0].dialogue.open)<.001)
 assert.ok(v.cam.position.distanceTo(w.cam.position)<.001)
})
