import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.routeWebSocket(/.*/,()=>{})
 await p.goto('http://127.0.0.1:5188/')
 await p.waitForFunction(()=>window.lab?.mode==='title')
 const guns=await p.evaluate(async()=>{
   const {newCampaign,complete}=await import('/src/campaign.js')
   const s=newCampaign()
   s.arrived=true
   complete(s,0);complete(s,0)
   lab.save.campaign=s
   return s.guns.slice(1)
 })
 assert.equal(guns.length,2)
 // Sample the overlay around the projected locker. Its ordinary text
 // label alone should never satisfy the gold area threshold.
 const marker=visible=>p.waitForFunction(expected=>{
   if(lab.mode!=='play'||!lab.game.story?.hub||!lab.game.real)return false
   const t=lab.game.story.terminals.find(t=>t.key==='locker')
   const {x,y}=lab.view.project(t,1.55)
   const pixels=document.querySelector('#overlay').getContext('2d').getImageData(x-26,y-55,52,64).data
   let gold=0
   for(let i=0;i<pixels.length;i+=4){
     if(pixels[i]>240&&pixels[i+1]>170&&pixels[i+1]<218&&pixels[i+2]<135)gold++
   }
   return (gold>300)===expected
 },visible)
 await p.click('[data-act=campaign]')
 await marker(true)
 await p.keyboard.press('KeyB')
 await p.waitForSelector('.storyLocker.shopping')
 await p.keyboard.press('Escape')
 await marker(true)
 assert.deepEqual(await p.evaluate(()=>lab.save.campaign.newGuns),guns)
 await p.reload()
 await p.click('[data-act=campaign]')
 await marker(true)
 await p.evaluate(()=>Object.assign(lab.game.hero,{x:-5.5,z:-2.5}))
 await p.waitForFunction(()=>lab.game.story.near?.key==='locker')
 await marker(true)
 await p.screenshot({path:'../../work/night/locker-delivery.png'})
 await p.keyboard.press('KeyE')
 await p.waitForSelector('.caseguns')
 assert.deepEqual(await p.locator('.lockerNew').evaluateAll(tags=>tags.map(t=>t.parentElement.dataset.act)),guns.map(id=>'fm-equip'+id))
 await p.keyboard.press('Escape')
 await marker(false)
 await p.reload()
 await p.click('[data-act=campaign]')
 await marker(false)
 await p.keyboard.press('KeyI')
 await p.waitForSelector('.caseguns')
 assert.equal(await p.locator('.lockerNew').count(),0)
 assert.deepEqual(errors,[])
 console.log('Locker marker follows the cabinet, persists until viewed and clears across reloads.')
}finally{await browser.close()}
