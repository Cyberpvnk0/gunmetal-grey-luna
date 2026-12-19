import assert from 'node:assert/strict'
import {test} from 'node:test'
import {FrameClock,fpsCaps} from '../src/frame-clock.js'

test('All display limits preserve cadence and elapsed play time across monitors',()=>{
 for(const hz of [30,60,75,90,120,144,165,240,244,360])for(const cap of fpsCaps){
   const clock=new FrameClock()
   clock.configure(cap)
   let count=0,last=0,world=0
   for(let i=0;i<hz*8;i++){
     const now=Math.round(10000*i/hz)/10
     if(!clock.due(now))continue
     const dt=(now-last)*.001
     const steps=Math.max(1,Math.ceil(dt*100))
     for(let j=0;j<steps;j++)world+=dt/steps
     if(hz>=60)assert.equal(clock.slow(now-last),false,`${cap} cap on ${hz} Hz`)
     count++;last=now
   }
   assert.ok(Math.abs(count-Math.min(cap||hz,hz)*8)<=1,`${cap} cap on ${hz} Hz`)
   assert.ok(world>7.93&&world<=8)
 }
})

test('FPS uses presented images, including stalls, and resets across scene limits and tab switches',()=>{
 const c=new FrameClock(),samples=[]
 c.configure(60);c.onSample=n=>samples.push(n)
 const run=(offset,step,limit=0)=>{
   for(let i=0;i<=120;i++){
     if(!c.due(offset+i*step,limit))continue
     c.presented();c.presented()
   }
 }
 run(0,1000/120)
 assert.deepEqual(samples,[60,60])
 run(10000,1000/60,30)
 assert.deepEqual(samples,[60,60,30,30,30,30])
 run(13000,50)
 assert.equal(samples.at(-1),20)
 assert.equal(c.slow(50),true)
 assert.ok(!c.due(19005))
 c.configure(30)
 assert.ok(c.due(19005))
 assert.ok(!c.slow(33.34))
 c.configure(-1)
 assert.equal(c.cap,0)
})
