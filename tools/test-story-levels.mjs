import test from 'node:test'
import assert from 'node:assert/strict'
import {campaignGame,newCampaign,complete,restoreCampaign,validStory} from '../src/campaign.js'
import {setStoryLevel,storyBullet} from '../src/story-difficulty.js'
import {arsenal} from '../src/arsenal.js'
import {missions,favors} from '../src/frequency.js'
import {setParty} from '../src/party.js'

const tiers={easy:[.65,.94],normal:[1,1],hard:[1.3,1.05],insane:[2,1.10]}
const team=[0,1,2,3].map(id=>({id,name:'Guest '+id}))
const mission=(id='normal',next=0,side=-1)=>campaignGame({...newCampaign(id),next,side,scene:'job'},{easy:true})

test('The four ratings only adjust incoming damage and foe health, including mission bosses',()=>{
 const normal=mission()
 for(const [id,[damage,hp]] of Object.entries(tiers)){
   const g=mission(id)
   assert.equal(g.foes.length,normal.foes.length)
   assert.equal(g.easy,false)
   assert.equal(g.hero.maxHp,100)
   assert.equal(g.difficulty,null)
   assert.ok(g.foes.some(p=>p.duel))
   for(const [i,p] of g.foes.entries()){
     const n=normal.foes[i]
     assert.equal(p.maxHp,Math.round(n.maxHp*hp))
     assert.equal(p.hp,p.maxHp)
     for(const k of ['x','z','kind','variant','gun','plating'])assert.equal(p[k],n[k])
   }
   g.hit(g.hero,20,0)
   assert.equal(g.hero.hp,100-20*damage)
   g.hit(g.foes[0],1e6,0)
   assert.equal(g.hero.hp,104-20*damage)
 }
})

test('Live changes preserve health fractions and exhausted armor, even across party changes',()=>{
 const g=mission('hard'),p=g.foes[0],boss=g.foes.find(a=>a.duel)
 p.hp*=.35;boss.hp*=.45;p.plating=0
 g.hit(g.foes[1],1e6,0)
 setParty(g,team)
 for(const key of ['easy','normal','hard','insane','normal','insane']){
   setStoryLevel(g,key)
   assert.equal(g.story.save.difficulty,key)
   assert.equal(p.maxHp,Math.round(Math.round(p.baseStoryHp*tiers[key][1])*2.68))
   assert.equal(boss.maxHp,Math.round(Math.round(boss.baseStoryHp*tiers[key][1])*3.28))
   assert.ok(Math.abs(p.hp/p.maxHp-.35)<1e-8)
   assert.ok(Math.abs(boss.hp/boss.maxHp-.45)<1e-8)
   assert.equal(p.plating,0)
   assert.equal(g.foes[1].hp,0)
 }
 g.hit(g.party[2],20,0)
 assert.equal(g.party[2].hp,60)
 setParty(g,team.slice(0,1))
 assert.equal(p.maxHp,Math.round(p.baseStoryHp*1.1))
 assert.equal(g.story.incoming,2)
})

test('Every main and optional job caps the Insane increase at 10% before rounding',()=>{
 const jobs=missions.map((_,index)=>[index,-1]).concat(favors.map((f,i)=>[f.at,i]))
 for(const [next,side] of jobs){
   const g=mission('insane',next,side)
   for(const p of g.foes)assert.ok(p.maxHp<=1.1*p.baseStoryHp+.5)
   assert.equal(g.story.incoming,2)
 }
})

test('Legacy checkpoints keep progress and only future deliveries are flagged',()=>{
 const s=newCampaign()
 complete(s,0)
 delete s.difficulty;delete s.newGuns
 assert.equal(restoreCampaign(structuredClone(s),{easy:true}).difficulty,'easy')
 assert.equal(restoreCampaign(s,{}).difficulty,'normal')
 assert.deepEqual(s.newGuns,[])
 assert.equal(s.next,1)
 complete(s,0);complete(s,0)
 assert.deepEqual(s.newGuns,[missions[1].gun,missions[2].gun])
 s.side=0
 complete(s,0)
 assert.equal(s.newGuns.length,2)
 assert.ok(validStory(s))
 assert.ok(!validStory({...s,difficulty:'unknown'}))
 assert.ok(!validStory({...s,newGuns:[0]}))
 assert.ok(!validStory({...s,newGuns:[99]}))
})

const idle={x:0,z:0,ax:0,az:-1}
function shoot(g,gun,target=g.hero,kind='guard'){
 g.volley({x:target.x,z:target.z-.15,yaw:0,kind,gun},0,9,10)
 g.step(1/60,idle)
}

test('Insane light shots take half max HP and allow a dodge or recovery between hits',()=>{
 const g=mission('insane')
 shoot(g,0)
 assert.equal(g.hero.hp,50)
 shoot(g,5) // A simultaneous hit still respects the short immunity window.
 assert.equal(g.hero.hp,50)
 for(let i=0;i<23;i++)g.step(1/60,idle)
 shoot(g,8)
 assert.equal(g.hero.hp,0)
 assert.equal(g.finish,'down')
})

test('Insane uses the incoming projectile class, including live difficulty changes',()=>{
 const light=['Sidearm','Pistol','Twin pistols','Machine pistol','SMG','Assault rifle','Carbine']
 for(const w of arsenal){
   assert.equal(storyBullet({kind:'guard'},w),light.includes(w.type)?'light':'big',w.name)
 }
 for(const [kind,gun] of [['guard',5],['guard',2],['ace',11],['guard',12],['heavy',3],['boss',0]]){
   const g=mission()
   g.volley({x:g.hero.x,z:g.hero.z-.15,yaw:0,gun,kind},0,9,10)
   setStoryLevel(g,'insane')
   g.step(1/60,idle)
   assert.equal(g.finish,'down',kind+' with '+arsenal[gun].name)
 }
 for(const id of ['easy','normal','hard']){
   const g=mission(id)
   shoot(g,5)
   assert.equal(g.hero.hp,100-10*tiers[id][0])
 }
})

test('Insane crew shots respect the extra-health favor, downs, and party immunity',()=>{
 const g=campaignGame({...newCampaign('insane'),scene:'job',favors:[1]}, {})
 setParty(g,team)
 const [host,a,b,c]=g.party
 assert.equal(a.maxHp,120)
 shoot(g,0,a)
 assert.equal(a.hp,60)
 shoot(g,5,b)
 assert.ok(b.downed&&b.dead)
 assert.equal(g.finish,'')
 c.input={x:0,z:0,dash:true,ax:c.x,az:c.z-1}
 shoot(g,5,c)
 assert.equal(c.hp,120)
 assert.equal(host.hp,120)
})

test('Insane FDR riders use light shots, interceptors use big shots, and crashes stay doubled',()=>{
 const chase=()=>campaignGame({...newCampaign('insane'),next:5,scene:'job',leg:3,favors:[1]}, {})
 for(const car of [false,true]){
   const g=chase(),p=g.foes.find(p=>p.rideCar===car)
   g.volley({...p,x:g.hero.x,z:g.hero.z-.15,yaw:0},car?1:0,9,car?10:8)
   g.step(1/60,idle)
   assert.equal(g.hero.hp,car?0:60)
 }
 const g=chase()
 Object.assign(g.foes[0],{x:g.hero.x,z:g.hero.z,rideActive:true})
 g.step(1/60,idle)
 assert.equal(g.hero.hp,120-7*2)
})

test('Marked boss attacks still double their base value on Insane',()=>{
 const g=mission('insane')
 const boss=g.foes.find(p=>p.duel)
 g.story.reception=false;g.hero.civil=false
 Object.assign(boss,{dead:false,offstage:false,age:0,alert:true})
 boss.duel.marks=[{x:g.hero.x,z:g.hero.z,r:1,hole:0,weight:1,life:.001,total:1,delay:0}]
 g.step(1/60,idle)
 assert.equal(g.hero.hp,100-14*2)
})
