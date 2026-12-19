import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {J} from '../src/wardrobe.js'
import {carX,carZ,hinge,skin,panel,doorAngle,exitTime} from '../src/intro-exit.js'
import {cinematicCast,turnEnd} from '../src/intro-cast.js'
import {prologueGame,prologueStep} from '../src/prologue.js'
import {setParty} from '../src/party.js'
import {sees} from '../src/game.js'

test('Both front-seat actors step around the door tips without cutting through the panels',()=>{
 const scene=new Scene(),pose=cinematicCast(scene)
 const actors=scene.children.filter(a=>a.isSkinnedMesh)
 const previous=[],outside=[],v=new Vector3()
 for(let j=0;j<=560;j++){
   const t=34+j*.01
   pose(t)
   scene.updateMatrixWorld(true)
   for(let i=0;i<2;i++){
     const a=actors[i+1],side=i?1:-1
     if(j)assert.ok(Math.abs(a.rotation.y-previous[i])<.15,'Continuous yaw')
     previous[i]=a.rotation.y
     const arc=doorAngle(exitTime(t,i)),c=Math.cos(arc),s=Math.sin(arc)
     const tip=carZ+side*(skin+panel*s)
     if((a.position.z-tip)*side>.36)outside[i]=true
     for(const k of [J.hips,J.head,...[J.thigh,J.shin,J.shoe,J.arm,J.wrist,J.hand].flatMap(b=>[b,b+J.other])]){
       a.skeleton.bones[k].getWorldPosition(v)
       if(v.y<.29||v.y>1.435)continue
       const x=v.x-carX-hinge,z=(v.z-carZ)*side-skin
       const along=-x*c+z*s,off=x*s+z*c
       const distance=Math.hypot(off,Math.max(0,-along,along-panel))
       const hand=k===J.hand||k===J.hand+J.other
       assert.ok(distance>(hand ? .084 : .12),t+'s, seat '+i+' joint '+k+' distance '+distance)
     }
   }
 }
 assert.deepEqual(outside,[true,true])
})

test('Ro stops clear of Spin Cycle, plants each foot and turns directly into the playable encounter',()=>{
 const scene=new Scene(),pose=cinematicCast(scene),v=new Vector3()
 const ro=scene.children.find(a=>a.isSkinnedMesh)
 const g=prologueGame({scene:'prologue',guns:[0],gun:0,favors:[]},{})
 let heading=Math.PI
 const shoe=[null,null]
 for(let i=0;i<=230;i++){
   const t=turnEnd-(230-i)*.01
   pose(t)
   scene.updateMatrixWorld(true)
   for(const [index,offset] of [0,J.other].entries()){
     ro.skeleton.bones[J.hand+offset].getWorldPosition(v)
     assert.ok(v.z>-.98,'hand clear of the door at '+t)
     ro.skeleton.bones[J.shoe+offset].getWorldPosition(v)
     if(t>=54.42&&(index===0?t<=54.85:t>=54.86)){
       shoe[index]??=v.clone()
       assert.ok(v.distanceTo(shoe[index])<.009,'planted foot at '+t)
     }
   }
   assert.ok(ro.rotation.y>=heading&&ro.rotation.y-heading<.04)
   heading=ro.rotation.y
 }
 assert.ok(shoe.every(Boolean))
 assert.ok(Math.abs(ro.position.x-60-g.hero.x)<.001)
 assert.ok(Math.abs(ro.position.z-2.2-g.hero.z)<.001)
 assert.ok(Math.abs(heading-g.hero.yaw-2*Math.PI)<.001)
 pose(turnEnd-.12)
 assert.ok(ro.rotation.y<heading-.05,'cut lands on the turn, without a hold')
})

test('A host or guest can enter Spin Cycle only after defeating both pursuers and reaching the door',()=>{
 for(const crew of [false,true]){
   const s={scene:'prologue',guns:[0],gun:0,difficulty:'insane',favors:[]}
   const g=prologueGame(s,{})
   assert.equal(g.foes.length,2)
   assert.equal(g.story.incoming,2)
   assert.ok(g.foes.every(a=>sees(g.map,g.hero,a)))
   if(crew)setParty(g,[{id:0,name:'Host'},{id:1,name:'Guest'}])
   const p=crew?g.party[1]:g.hero
   const tick=want=>{p.interact=want;prologueStep(g,.017,{take:!crew&&want})}
   Object.assign(p,{x:0,z:-2.48})
   for(const foe of g.foes){
     tick(true)
     assert.equal(g.finish,'')
     g.hit(foe,1000,0,p)
   }
   p.z=.48
   tick(true)
   assert.equal(g.finish,'')
   p.z=-2.62
   tick(false)
   assert.equal(g.finish,'')
   tick(true)
   assert.equal(g.finish,'won')
   assert.equal(s.mastery[0].xp,20)
 }
})
