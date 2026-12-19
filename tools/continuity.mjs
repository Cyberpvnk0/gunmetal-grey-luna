import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {route} from '../src/game.js'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--disable-background-timer-throttling']})
const p=await b.newPage({viewport:{width:1170,height:658}})
p.setDefaultTimeout(30000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
const action=k=>p.click('[data-act="'+k+'"]')
const mode=key=>p.waitForFunction(key=>window.lab?.mode===key,key)
try{
 await p.routeWebSocket(/.*/,()=>{})
 await p.goto('http://127.0.0.1:5188/')
 await mode('title');await action('start')
 await p.keyboard.press('KeyD')
 await p.evaluate(()=>{const {hero:h}=lab.game;lab.game.items.unshift({x:h.x,z:h.z,kind:1})})
 await p.keyboard.press('KeyE')
 await p.waitForFunction(()=>lab.game.hero.gun===1)
 await p.keyboard.press('Escape');await action('arsenal');await action('gun-0')
 await action('back');await action('resume')
 await p.evaluate(()=>lab.game.hit(lab.game.hero,200,0))
 await mode('down');await action('retry')
 assert.deepEqual(await p.evaluate(()=>lab.game.guns),[0,1])
 // Skip encounter time for this UI-only pass. The driver tests the actual fights.
 for(let i=0;i<route.length;i++){
   await mode('play')
   assert.equal(await p.evaluate(()=>lab.game.level),route[i])
   await p.keyboard.press('KeyD')
   await p.evaluate(()=>{
     const g=lab.game
     for(const e of g.foes)if(!e.dead)g.hit(e,1000,0)
   })
   if(i===0)await p.waitForFunction(()=>lab.view.queued?.map.level===6)
   await p.keyboard.down('w')
   await p.evaluate(()=>{const g=lab.game;Object.assign(g.hero,g.map.exit,{vx:0,vz:0})})
   if(i===route.length-1){await p.keyboard.up('w');break}
   await p.waitForFunction(lv=>lab.game.level===lv&&lab.mode==='play',route[i+1])
   await p.waitForFunction(()=>lab.game.hero.z<lab.game.map.start.z-.02)
   await p.keyboard.up('w')
   assert.equal(await p.evaluate(()=>lab.sound.soundtrack.mode),'game')
   assert.equal(await p.locator('body.arrival').count(),0)
   if(i===1){
     await p.reload()
     await mode('title');await action('continue')
     assert.deepEqual(await p.evaluate(()=>lab.game.guns),[0,1])
   }
 }
 await mode('end')
 await p.screenshot({path:'../../work/night/won.png'})
 await action('home');await action('chapters')
 assert.equal(await p.locator('.list button:not(:disabled)').count(),7)
 await action('level-6');await mode('play')
 assert.equal(await p.evaluate(()=>lab.game.level),6)
 assert.deepEqual(errors,[])
 console.log('Passed loadout switching, death, retry, chapter progression, reload, ending and all seven replay unlocks.')
}finally{await b.close()}
