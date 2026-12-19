import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const source=process.argv[2]??'http://127.0.0.1:5188/'
const dev=new URL(source).port==='5188'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const page=await browser.newPage({viewport:{width:1440,height:810}})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,550))})
page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())})
page.setDefaultTimeout(21500)
const act=a=>page.click('[data-act="'+a+'"]')
const snap=async name=>{
 await page.waitForTimeout(840)
 await page.screenshot({path:'../../work/night/defeat-'+name+'.jpg',quality:93})
 const center=await page.locator('#fallTitle').boundingBox()
 assert.ok(Math.abs(center.x+center.width/2-page.viewportSize().width/2)<35)
 assert.ok(await page.evaluate(()=>document.getElementById('screen').scrollHeight<=innerHeight+2))
}
try{
 if(dev)await page.routeWebSocket(/.*/,()=>{})
 await page.goto(source,{waitUntil:'domcontentloaded'})
 await act('campaign');await act('fm-difficulty-insane')
 await page.waitForSelector('[data-cine=skip]');await page.keyboard.press('Escape')
 await page.waitForSelector('body.play')
 await page.waitForSelector('.deadAir')
 await snap('story')
 if(dev){
   await page.waitForFunction(()=>lab.sound.soundtrack?.cue?.audio.currentTime>.5)
   const inspect=()=>page.evaluate(()=>{
     const track=lab.sound.soundtrack
     return {mode:track.mode,seconds:track.current.audio.currentTime,playing:!track.current.audio.paused,
       music:track.cue?.audio.src,loop:track.cue?.audio.loop}
   })
   const a=await inspect()
   assert.equal(a.mode,'afterhours');assert.equal(a.playing,false)
   assert.ok(a.loop&&a.music.endsWith('afterhours.mp3'))
   await act('fm-record');await page.keyboard.press('Escape')
   await page.waitForSelector('.deadAir')
   assert.equal((await inspect()).seconds,a.seconds)
   await page.keyboard.press('Enter')
   await page.waitForFunction(()=>lab.mode==='play'&&lab.sound.soundtrack.mode==='game')
   const resumed=await inspect()
   assert.ok(resumed.playing&&Math.abs(resumed.seconds-a.seconds)<1)
   await page.evaluate(()=>{
     const g=lab.game,h=g.hero
     g.volley({x:h.x,z:h.z-.15,yaw:0,gun:5,kind:'guard'},0,9,10)
   })
   await page.waitForSelector('.deadAir')
 }
 await act('fm-level');await act('fm-difficulty-normal')
 await act('fm-retry');await page.waitForSelector('body.play')
 await page.keyboard.press('Escape');await act('fm-leave')
 if(dev){
   await page.setViewportSize({width:960,height:540})
   await act('endless');await page.waitForSelector('body.play')
   const down=()=>page.evaluate(()=>{const g=lab.game;lab.u.take=true;g.inv=0;g.hit(g.hero,1000,0)})
   await down();await page.waitForSelector('body.over')
   await snap('endless')
   await act('run-review');await page.keyboard.press('Escape')
   await page.waitForSelector('body.over');await act('home')
   await page.evaluate(()=>lab.begin(0));await page.waitForSelector('body.play')
   await down();await page.waitForSelector('body.down')
   await snap('arcade')
   await act('retry');await page.waitForSelector('body.play')
 }
 assert.deepEqual(errors,[])
 console.log('Centered defeat screen, difficulty change and retry passed.'+(dev?' Verified cue and playlist positions, evidence, run review, and Arcade.':''))
}finally{await browser.close()}
