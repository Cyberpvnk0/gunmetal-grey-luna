import {chromium} from 'playwright'
import {enterSpinCycle} from './enter-spin-cycle.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const p=await browser.newPage({viewport:{width:960,height:540}})
const errors=[]
p.on('pageerror',e=>{console.error(e.message,e.stack?.slice(0,300));errors.push(e.message)})
p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,240))})
p.setDefaultTimeout(22000)
const dir='../../work/night/'
const snap=async name=>{await p.waitForTimeout(480);await p.screenshot({path:dir+'fm-'+name+'.png'})}
const press=k=>p.keyboard.press(k)
const button=(k)=>p.click('[data-act="'+k+'"]')
const wait=m=>p.waitForFunction(m=>window.lab?.mode===m,m)
const advance=n=>p.waitForFunction(n=>{
 const g=lab.game,q=g.story
 if(q.index>n)return true
 for(const e of q.target.squad||[])if(!e.dead)g.hit(e,1e6,0)
 if(q.target.action==='stand')q.link=1
 return false
},n)
const lines=async()=>{
 await wait('frequency')
 for(let i=0;i<28;i++){
   if(await p.evaluate(()=>!!lab.game.story.beat?.coda)){
     if(await p.locator('.triggerCue').count()){
       await p.waitForSelector('.lastCut.armed')
       await p.mouse.click(480,270)
     }
     await p.waitForFunction(()=>!lab.game.story.beat?.coda)
   }
   const finished=await p.evaluate(()=>{
     for(let k=0;k<25;k++){
       const act=document.querySelector('[data-act=fm-next],[data-act=fm-choice0]')?.dataset.act
       if(!act)return !lab.game.story?.beat?.coda
       lab.action(act)
     }
     return false
   })
   if(finished)return
 }
 throw Error('Long dialogue')
}
try{
 await p.routeWebSocket(/.*/,()=>{})
 await p.goto(process.env.STORY_URL||'http://127.0.0.1:5188/')
 await wait('title')
 await snap('title')
 await button('campaign')
 await button('fm-difficulty-normal')
 await wait('cinema')
 await p.waitForSelector('[data-cine=skip]')
 await snap('cinema')
 await press('Escape')
 await enterSpinCycle(p)
 await wait('frequency')
 await snap('talk')
 await lines()
 await wait('play')
 await snap('home')
 await press('KeyI');await snap('locker');await press('Escape')
 await press('Tab');await press('Escape')
 await press('KeyJ')
 await snap('board')
 await button('fm-main')
 await lines()
 await wait('play')
 await p.evaluate(()=>{for(const e of lab.game.foes)e.stun=200;lab.u.take=true})
 await snap('mission')
 await press('Escape')
 await button('fm-leave')
 await button('campaign')
 await wait('play')
 assert.equal(await p.evaluate(()=>lab.game.story.m.venue),16)
 for(let i=0;i<12;i++){
   for(let leg=0;leg<2;leg++){
     await p.waitForFunction(leg=>lab.game.story.save.leg===leg,leg)
     await p.evaluate(()=>{
       for(const e of lab.game.foes)e.stun=200
       lab.u.take=true
     })
     const count=await p.evaluate(()=>lab.game.story.tasks.length)
     for(let t=0;t<count;t++){
       await p.evaluate(t=>{
         const g=lab.game,q=g.story
         if(q.index>t)return
         for(const e of q.target.squad||[])if(!e.dead)g.hit(e,1e5,0)
         Object.assign(g.hero,{x:q.target.x,z:q.target.z})
         for(const e of g.foes)if(Math.hypot(e.x-g.hero.x,e.z-g.hero.z)<5.3)g.hit(e,1e5,0)
         if(q.target.action==='lead')Object.assign(q.rescue,{x:q.target.x,z:q.target.z})
         q.link=.999
         if(q.target.action==='pulse')q.pulses=2
         q.elapsed=q.pulses?(2*Math.PI-5.6)/3.49:0
         if(q.target.action==='bid'){q.pulses=2;q.elapsed=.66}
         lab.u.take=true
       },t)
       await advance(t)
     }
     await p.evaluate(()=>Object.assign(lab.game.hero,lab.game.map.exit))
     await p.waitForFunction(leg=>lab.game.story.hub&&lab.game.story.save.prep===leg+1,leg)
     await press('KeyJ')
     await button('fm-main')
     await lines()
     await wait('play')
     assert.equal(await p.evaluate(()=>lab.save.campaign.leg),leg+1)
   }
   await p.evaluate(()=>{
      const g=lab.game
      g.hero.hp=5000
      for(const e of g.foes)e.stun=200
      lab.u.take=true
      Object.assign(g.hero,{x:g.story.tape.x,z:g.story.tape.z})
   })
   await p.waitForFunction(()=>!lab.game.story.tape)
   const count=await p.evaluate(()=>lab.game.story.tasks.length)
   for(let n=0;n<count;n++){
     await p.evaluate(n=>{
       const g=lab.game,q=g.story,t=q.target
       if(q.index>n)return
       Object.assign(g.hero,{x:t.x,z:t.z})
       if(t.action==='lead')Object.assign(q.rescue,{x:t.x,z:t.z})
       q.link=.999;q.elapsed=0;lab.u.take=true
     },n)
     await advance(n)
   }
   await p.evaluate(()=>{
     const g=lab.game
     for(const e of g.foes)if(!e.duel&&!e.dead)g.hit(e,1e6,0)
   })
   await p.waitForFunction(()=>lab.game.story.chief&&!lab.game.story.chief.posted)
   if(i===0){
      await p.evaluate(()=>{
        const g=lab.game,b=g.foes.at(-1)
        b.x=g.hero.x;b.z=g.hero.z-3;b.stun=0;b.alert=true;b.duel.wait=.03
      })
      await p.waitForFunction(()=>lab.game.foes.at(-1).duel.marks.length>0)
      await snap('boss')
   }
   await p.evaluate(()=>{
     const g=lab.game
     for(const e of g.foes)g.hit(e,1e6,0)
     Object.assign(g.hero,g.map.exit)
   })
   await lines()
   if(i===5){
     await p.waitForFunction(()=>lab.game.story.ride)
     await p.evaluate(()=>{
       const g=lab.game
       g.time=89
       for(const p of g.foes){p.rideActive=true;g.hit(p,1e6,0)}
     })
     await lines()
   }
   if(i===11)break
   await wait('play')
   assert.equal(await p.evaluate(()=>lab.save.campaign.next),i+1)
   console.log('Completed job',i+1)
   await press('KeyJ')
   if(i===4)await snap('ride-dispatch')
   await button('fm-main')
   await lines()
   await wait('play')
 }
 await snap('decision')
 await button('fm-final-1')
 await lines()
 await p.waitForSelector('.ndEnding')
 await press('Escape')
 await p.waitForSelector('[data-act=fm-ending]')
 await button('fm-ending')
 await p.waitForSelector('.ndEnding')
 await press('Escape')
 await p.waitForSelector('[data-act=fm-ending]')
 await snap('credits')
 await button('fm-leave')
 await p.reload()
 await wait('title')
 await button('campaign')
 assert.equal(await p.evaluate(()=>lab.save.campaign.scene),'credits')
 await button('fm-leave')
 await button('multiplayer')
 await p.waitForSelector('#nd-pvp')
 await snap('pvp')
 assert.deepEqual(errors,[])
 console.log('Intro, hub, conversations, resume, all story objectives, epilogue, multiplayer entry passed.')
}catch(e){await snap('error');console.log((await p.locator('body').innerText()).slice(-520));throw e}finally{await browser.close()}
