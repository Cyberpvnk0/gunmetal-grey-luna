import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir='../../work/night/intro/'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
try{
 const errors=[]
 const page=await browser.newPage({viewport:{width:1152,height:648}})
 page.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
 page.on('console',e=>{if(e.type()==='error'){console.log(e.text().slice(0,900));errors.push(e.text())}else if(e.type()==='warning')console.log(e.text().slice(0,200))})
 await page.routeWebSocket(/.*/,()=>{})
 await page.route('**/intro-check',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><body style="margin:0;background:black;overflow:hidden"><canvas id="city" style="width:100vw;height:100vh"></canvas><div id="screen" style="display:none"></div><div id="show"></div><script type=module>
 import {memoryLength} from '/src/origin.js'
 window.originLength=memoryLength
 import {playIntro,introDuration} from '/src/intro.js'
 window.endTime=introDuration
 import {Sound} from '/src/sound.js'
 import '/src/ui.js'
 import {View} from '/src/view.js'
 const renderer=window.r=new View(city).r
 renderer.setSize(innerWidth,innerHeight,false)
 const sound=window.s=new Sound()
 window.startIntro=()=>{
   sound.enable()
   window.done=false
   window.stopIntro=playIntro({renderer,sound,container:show,onDone:()=>window.done=true,quality:2})
 }
 window.ready=true
 </script></body>`}))
 await page.goto('http://127.0.0.1:5188/intro-check')
 await page.waitForFunction(()=>window.ready)
 await page.evaluate(async()=>{
   await document.fonts.load('900 85px "Barlow Condensed"')
   await document.fonts.load('600 24px Barlow')
   startIntro()
 })
 const full=process.argv.includes('--full')
 const marks=full?[]:process.argv.slice(2).length?process.argv.slice(2).map(Number):[1.7,5.3,13,20,31,36,42.46,45.6,48,58,68,73,74.4,78.6,81.6,84.3,88.1,91.6,92.9,97,102,107,121,125.45,128,145]
 for(const t of marks){
   await page.evaluate(t=>{
     stopIntro.preview(t)
     document.querySelector('.ndFilm').classList.remove('ndPaused')
     document.querySelector('.ndButtons').style.display='none'
   },t)
   await page.screenshot({path:dir+t+'.png'})
 }
 if(full){
   await page.waitForFunction(()=>window.done,null,{timeout:320000})
   console.log('Natural ending passed',await page.evaluate(()=>r.info.memory))
   await page.evaluate(()=>{startIntro();stopIntro.preview(1.2)})
 }else{
   assert.equal(await page.evaluate(()=>endTime),await page.evaluate(()=>originLength))
   assert.equal(await page.locator('.ndCredits').count(),0)
   await page.evaluate(()=>stopIntro.preview(endTime-.01))
   await page.keyboard.press('Space')
   await page.waitForFunction(()=>window.done,null,{timeout:5000})
   assert.equal(await page.locator('.ndFilm').count(),0)
   await page.evaluate(()=>{startIntro();stopIntro.preview(1.2)})
 }
 console.log(await page.evaluate(()=>[r.info.memory,r.getContext().getError(),s.ctx.state]))
 await page.keyboard.press('Space')
 await page.waitForTimeout(260)
 await page.keyboard.press('Space')
 assert.equal(await page.locator('.ndFilm.ndPaused').count(),1)
 await page.keyboard.press('Escape')
 assert.equal(await page.evaluate(()=>done),true)
 assert.equal(await page.locator('.ndFilm').count(),0)
 await page.evaluate(()=>{startIntro();document.querySelector('[data-cine=skip]').click()})
 assert.equal(await page.evaluate(()=>done),true)
 console.log('After cleanup',await page.evaluate(()=>r.info.memory))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
