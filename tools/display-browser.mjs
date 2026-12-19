import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const url=process.argv[2]||'http://127.0.0.1:5188/'
const dev=new URL(url).port==='5188'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 if(dev)await page.routeWebSocket(/.*/,()=>{})
 const full=page.locator('#fullscreen')
 const cap=page.locator('select[data-key=fpsCap]')
 const show=page.locator('input[data-key=showFps]')
 const counter=page.locator('#fpsCounter')
 const click=a=>page.click('[data-act="'+a+'"]')
 const fullscreen=on=>page.waitForFunction(expected=>{
   const box=document.getElementById('fullscreen')
   return !!document.fullscreenElement===expected&&box?.checked===expected
 },on)
 const layout=async(width,height)=>{
   await page.setViewportSize({width,height})
   await page.evaluate(()=>document.fonts.ready)
   for(const control of [full,cap,show]){
     // A narrow window can scroll vertically. The actual input must remain reachable.
     await control.click({trial:true})
     assert.ok(await control.evaluate(el=>{
       const box=el.getBoundingClientRect(),screen=document.getElementById('screen')
       return box.left>=0&&box.right<=innerWidth&&screen.scrollWidth<=screen.clientWidth+1
     }),width+'px '+control)
   }
 }
 await page.goto(url,{waitUntil:'domcontentloaded'})
 await click('full')
 await page.waitForFunction(()=>!!document.fullscreenElement)
 await click('settings')
 await fullscreen(true)
 await page.evaluate(()=>document.exitFullscreen())
 await fullscreen(false)
 await full.click()
 await fullscreen(true)
 await full.click()
 await fullscreen(false)
 assert.equal(await cap.inputValue(),'0')
 assert.equal(await show.isChecked(),false)
 assert.ok(await counter.isHidden())
 await cap.selectOption('60')
 await show.check()
 await page.selectOption('[data-key=quality]','0')
 assert.equal(await cap.inputValue(),'60')
 await cap.selectOption('30')
 await layout(1280,720)
 await layout(1920,1080)
 await layout(390,844)

 await page.setViewportSize({width:960,height:540})
 await page.reload({waitUntil:'domcontentloaded'})
 await click('settings')
 await fullscreen(false)
 assert.equal(await cap.inputValue(),'30')
 assert.ok(await show.isChecked())
 await click('back')
 await click('endless')
 await page.waitForSelector('body.play')
 await counter.waitFor({state:'visible'})
 await page.waitForFunction(()=>parseInt(document.getElementById('fpsCounter')?.textContent.match(/\d+/)?.[0])>0)
 // Sample the renderer once per browser refresh. One game frame may contain
 // multiple render passes, so count changes instead of summing those passes.
 if(dev){
   const frames=await page.evaluate(()=>new Promise(resolve=>{
     const info=window.lab.view.r.info.render
     let start,previous=info.frame,draws=0
     function sample(t){
       start??=t
       if(previous!==info.frame)draws++
       previous=info.frame
       if(t-start>=1300)resolve({draws,ms:t-start})
       else requestAnimationFrame(sample)
     }
     requestAnimationFrame(sample)
   }))
   assert.ok(frames.draws>0&&frames.draws<=frames.ms*30/1000+2,JSON.stringify(frames))
 }
 const reading=await counter.evaluate(el=>{
   const box=el.getBoundingClientRect()
   return {text:el.textContent,mouse:getComputedStyle(el).pointerEvents,
     edgeX:Math.min(box.left,innerWidth-box.right),edgeY:Math.min(box.top,innerHeight-box.bottom)}
 })
 assert.ok(reading.edgeX>=0&&reading.edgeX<90&&reading.edgeY>=0&&reading.edgeY<90,JSON.stringify(reading))
 assert.equal(reading.mouse,'none')
 assert.match(reading.text,/fps/i)
 await page.keyboard.press('Escape')
 await click('settings')
 await show.uncheck()
 await cap.selectOption('0')
 await click('back')
 await click('resume')
 await page.waitForSelector('body.play')
 assert.ok(await counter.isHidden())
 assert.deepEqual(errors,[])
 console.log('Fullscreen, external exit, display layout, saved cap and noninteractive FPS counter passed.',reading)
}finally{await browser.close()}
