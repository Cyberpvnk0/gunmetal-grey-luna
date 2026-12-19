import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {Builder} from '../src/build.js'
import {Game} from '../src/game.js'
import {cast} from '../src/actors.js'

function setUp({side=true,blood=false,style=1,gun=0}={}){
 const m=new Builder()
 m.bounds(16,22,0,3)
 m.enemy(0,-1);m.enemy(4,-8)
 if(side)m.fragile('counter',()=>{
    m.box(1.06,.55,-1,.92,1.1,2,0x887766)
    m.block(1.06,-1,.92,2)
 })
 const g=new Game(m,{blood,fxSeed:234,guns:[gun],equipped:gun})
 const p=g.foes[0],scene=new Scene(),render=cast(scene)
 p.yaw=0
 g.hero.yaw=Math.PI
 g.foes[1].stun=10
 g.hit(p,83,Math.PI)
 p.style=style
 function frame(t){
   p.age=t
   render.draw([p],1/90,t,blood,g.map)
   return p.rag
 }
 return {g,p,render,frame,scene}
}
test('A nearby hand reaches the counter and slips off without a second impact',()=>{
 const {p,frame,render}=setUp()
 const rag=frame(.01)
 assert.equal(rag.grip.phase,'reach')
 frame(.218)
 assert.equal(rag.grip.phase,'hold')
 assert.ok(rag.grip.limb.end.p.distanceTo(rag.grip.target)<.11)
 frame(1.9)
 assert.equal(p.rag.releaseReason,'slip')
 assert.equal(rag.grip,null)
 render.dispose()
})
test('An impact during a brace breaks the grip and preserves kill and reward counts',()=>{
 const {g,p,frame,render}=setUp({gun:2})
 const rag=frame(.01)
 frame(.21)
 assert.equal(rag.grip.phase,'hold')
 const before=[g.kills,g.focus,g.score,g.hero.hp,g.chain]
 g.events.length=0
 g.fire()
 assert.equal(rag.grip,null)
 assert.equal(rag.releaseReason,'impact')
 assert.equal(rag.impactCount,1)
 assert.equal(g.events.filter(e=>e.type==='bodyhit').length,1)
 assert.ok(!g.events.some(e=>e.type==='death'))
 assert.deepEqual([g.kills,g.focus,g.score,g.hero.hp,g.chain],before)
 frame(2)
 g.fire()
 assert.equal(p.rag.impactCount,1)
 render.dispose()
})
test('Broken supports and missing hands do not hold the body up',()=>{
 const {frame,g,render}=setUp()
 const rag=frame(.01)
 frame(.2)
 g.damage(g.props[0],999,0,1,-1)
 frame(.24)
 assert.equal(rag.releaseReason,'broken')
 render.dispose()
 const alt=setUp({blood:true})
 alt.p.cuts=[{part:'arm',side:1,x:0,z:-1,y:1.36,dx:.7,dz:0,apex:.54,duration:.56,spin:1,yaw:0}]
 const injured=alt.frame(.01)
 assert.notEqual(injured.grip?.side,1)
 alt.render.dispose()
})
test('Early impacts queue before pose initialization and never bypass scenery',()=>{
 const {g,p,frame,render}=setUp({side:false})
 g.fire()
 assert.equal(p.pendingImpacts.length,1)
 const rag=frame(.012)
 assert.equal(rag.impactCount,1)
 assert.equal(rag.grip,null)
 g.map.walls.push({l:-2,r:2,t:1,b:1.2})
 g.fire()
 assert.equal(rag.impactCount,1)
 render.dispose()
})
test('All reaction styles keep the original facing while the joints take over',()=>{
 for(let style=0;style<10;style++){
   const {p,frame,render,scene}=setUp({style,side:false})
   for(let i=1;i<90;i++){
     frame(i/90)
     assert.ok(Math.abs(scene.children[0].rotation.y-p.yaw)<.001)
   }
   render.dispose()
 }
})
