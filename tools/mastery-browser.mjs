import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {newCampaign,complete} from '../src/campaign.js'

// Disposable browser context. Reproduce an old campaign with four deliveries
// and verify the real controls, mission HUD and persistent slots after reload.
const url=process.argv[2]||'http://127.0.0.1:5188/'
const dev=new URL(url).port==='5188'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const press=k=>page.keyboard.press(k)
const click=k=>page.locator('[data-act="'+k+'"]').click()
const waitText=(id,text)=>page.waitForFunction(([id,s])=>document.getElementById(id)?.textContent.includes(s),[id,text])
const record=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('nightdebt.nyc.v1')).save.campaign)
try{
 const save=newCampaign('easy')
 for(let i=0;i<4;i++)complete(save,0)
 Object.assign(save,{gun:9,scene:'job',arrived:true,mastery:{
   0:{xp:20,parts:[],modifier:'fire'},7:{xp:90,parts:['echo'],modifier:'cold'},
   9:{xp:1360,parts:['relay','signal'],modifier:'electric'}
 }})
 await page.addInitScript(campaign=>{
   if(!localStorage.getItem('nightdebt.nyc.v1'))localStorage.setItem('nightdebt.nyc.v1',
      JSON.stringify({settings:{quality:2,volume:.12},save:{guns:[0],at:0,campaign}}))
 },save)
 if(dev)await page.routeWebSocket(/.*/,()=>{})
 await page.goto(url,{waitUntil:'domcontentloaded'})
 await click('campaign')
 await page.waitForSelector('body.play')
 if(dev)await page.evaluate(()=>{for(const p of lab.game.foes)p.stun=500})
 await press('Digit3')
 await waitText('weapon','3  /  Union')
 await waitText('coating','Blackout')
 await press('Digit4')
 await page.waitForTimeout(110)
 assert.equal((await record()).gun,9)
 await press('Digit2')
 await waitText('coating','Standard')
 await waitText('weapon','2  /  Meter')
 await waitText('gunLevel','LV 03')
 await press('KeyQ')
 await waitText('weapon','3  /  Union')
 await page.mouse.wheel(0,35)
 await waitText('weapon','1  /  Vesper')
 await waitText('coating','Standard')
 if(dev){
   // Keep the actual damage, FX, XP, and local save paths running. Place a
   // single low-HP target nearby so the next hit takes this gun to level two.
   await page.evaluate(async()=>{
     const {clear,sees}=await import('/src/game.js')
     const g=lab.game,h=g.hero,p=g.foes[0]
     let found=false
     for(let i=0;i<40;i++){
       const a=2.13+i*.155,x=h.x+Math.sin(a)*4,z=h.z+Math.cos(a)*4
       if(!clear(g.map,x,z,.6)||!sees(g.map,h,{x,z}))continue
       Object.assign(p,{x,z,hp:1,plating:0,stun:400})
       h.yaw=a;found=true;break
     }
     if(!found)throw Error('No space for preview')
     const random=g.rand
     g.rand=()=>.1
     g.fire()
     g.rand=random
   })
   await waitText('gunGain','Quick mag unlocked')
   await waitText('gunLevel','LV 02')
   assert.equal((await record()).mastery[0].xp,30)
 }
 await page.screenshot({path:'../../work/night/mastery-hud.jpg',quality:93})
 await press('Escape')
 await click('fm-locker')
 assert.equal(await page.locator('.lockerSlot').count(),3)
 assert.equal(await page.locator('.caseguns').count(),0)
 await click('fm-equip7')
 await press('Escape')
 await click('fm-leave')
 await page.reload({waitUntil:'domcontentloaded'})
 await click('campaign')
 await page.waitForSelector('body.play')
 await press('ShiftLeft')
 await waitText('weapon','2  /  Meter')
 const state=await record()
 assert.deepEqual(state.kit,[0,7,9])
 assert.equal(state.mastery[0].xp,dev?30:20)
 assert.deepEqual(state.mastery[7],save.mastery[7])
 assert.deepEqual(errors,[])
 console.log('Story kit migration, slot keys, Q, wheel, coating HUD, pause loadout and resume passed.'+
   (dev?' In-engine level-up and XP save passed.':''))
}finally{await browser.close()}
