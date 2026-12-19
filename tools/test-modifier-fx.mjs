import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {ModifierFX} from '../src/modifier-fx.js'
import {Effects} from '../src/fx.js'
import {modifiers} from '../src/mastery.js'
import {Game} from '../src/game.js'
import {layout} from '../src/layout.js'

test('Modifier bursts share a bounded budget even with overlapping co-op volleys',()=>{
 for(const {id} of modifiers){
   const counts=[]
   for(const quality of [0,1,2,3,4]){
     const fx=new ModifierFX()
     for(let n=0;n<128;n++)fx.emit(id,n,0,0,1,n,17)
     assert.equal(fx.bursts.length,7)
     assert.equal(fx.bursts.at(-1).x,127)
     let glow=0,dark=0
     const check=(...args)=>{assert.ok(args.every(Number.isFinite))}
     const draw=dt=>fx.draw((...args)=>{glow++;check(...args)},(...args)=>{dark++;check(...args)},dt,quality)
     draw(0)
     counts.push(glow+dark)
     assert.equal(fx.bursts[0].age,0)
     for(let i=0;i<12;i++){
       glow=dark=0;draw(.065)
       assert.ok(glow<=512&&dark<=120)
     }
     assert.equal(fx.bursts.length,0)
   }
   assert.ok(counts.at(-1)>counts[0])
 }
})

test('Impact links originate at the last target. Only the primary burst tints the muzzle',()=>{
 const view={scene:new Scene(),flash:new Vector3(),quality:2}
 const fx=new Effects(view),g=new Game(layout(0))
 for(const {id,color} of modifiers){
   fx.reset()
   g.emit('fire',g.hero,{gun:0,hero:true,yaw:Math.PI})
   g.emit('trace',g.hero,{tx:0,tz:16,yaw:Math.PI})
   g.emit('modifier',g.hero,{kind:id,dx:0,dz:-1,endX:0,endZ:16})
   if(id!=='cold')g.emit('modifier',{x:0,z:16},{kind:id,dx:0,dz:-1,endX:0,endZ:14,link:true})
   fx.draw(g,.016,{},false);g.events.length=0
   const [primary,link]=fx.modifiers.bursts
   assert.equal(primary.x,view.flash.x)
   assert.equal(primary.z,view.flash.z)
   assert.equal(view.flash.tint,parseInt(color.slice(1),16))
   assert.equal(primary.link,false)
   if(id!=='cold'){
     assert.equal(link.link,true)
     assert.equal(link.x,primary.tx)
     assert.equal(link.z,primary.tz)
   }
   g.emit('fire',g.hero,{gun:0,hero:true,yaw:0})
   fx.draw(g,.016,{},false);g.events.length=0
   assert.equal(view.flash.tint,null)
 }
 fx.reset()
 assert.equal(fx.modifiers.bursts.length,0)
})
