import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const url=process.argv[2]||'http://127.0.0.1:5188/'
const dev=new URL(url).port==='5188'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:960,height:540}})
 page.on('pageerror',e=>errors.push(e.message))
 if(dev)await page.routeWebSocket(/.*/,()=>{})
 await page.goto(url,{waitUntil:'domcontentloaded'})
 await page.click('[data-act=endless]')
 await page.waitForSelector('body.play')
 const mouse=page.mouse
 const results=await page.evaluate(()=>{
   if(window.lab)for(const enemy of lab.game.foes)enemy.stun=300
   const surface=document.getElementById('gameInput')
   const ids=[[8,8],[480,280],[940,519]].map(([x,y])=>document.elementFromPoint(x,y)?.id)
   const events=['contextmenu','dragstart','selectstart','auxclick']
   const flags=events.map(type=>!surface.dispatchEvent(new Event(type,{bubbles:true,cancelable:true})))
   const observed=window.observed={menu:0,drag:0,down:0,leaks:[],moves:0}
   for(const kind of ['contextmenu','dragstart','mousedown','mousemove']){
     window.addEventListener(kind,e=>{
       if(!e.isTrusted)return
       if(kind==='mousemove'){if(e.buttons&1)observed.moves++;return}
       if(!e.defaultPrevented)observed.leaks.push(kind)
       if(kind==='contextmenu')observed.menu++
       if(kind==='dragstart')observed.drag++
       if(kind==='mousedown')observed.down++
     })
   }
   return {ids,flags,interactive:getComputedStyle(document.getElementById('city')).pointerEvents}
 })
 assert.equal(results.interactive,'none')
 assert.deepEqual(results.ids,['gameInput','gameInput','gameInput'])
 assert.ok(results.flags.every(Boolean))
 const held=async(fire,focus)=>{
   if(dev)assert.deepEqual(await page.evaluate(()=>[lab.u.fire,lab.u.focus]),[fire,focus])
 }
 for(const first of ['right','left']){
   const right=first==='right',second=right?'left':'right'
   if(right)await page.keyboard.down('ShiftLeft')
   await mouse.move(350,300)
   await mouse.down({button:first})
   await held(!right,right)
   await mouse.down({button:second})
   await held(true,true)
   await mouse.move(936,18,{steps:9})
   await held(true,true)
   await mouse.up({button:first})
   await held(right,!right)
   await mouse.move(11,530,{steps:6})
   await mouse.up({button:second})
   await held(false,false)
   if(right)await page.keyboard.up('ShiftLeft')
 }
 const seen=await page.evaluate(()=>observed)
 assert.ok(seen.menu>=1&&seen.moves>=10)
 assert.equal(seen.down,4)
 assert.equal(seen.drag,0)
 assert.deepEqual(seen.leaks,[])
 await page.keyboard.press('Escape')
 await page.waitForSelector('body.pause')
 await page.click('[data-act=settings]')
 const mix=()=>page.evaluate(()=>Object.fromEntries(['volume','music','sfx'].map(k=>[k,+document.querySelector('[data-key="'+k+'"]').value])))
 assert.deepEqual(await mix(),{volume:100,music:75,sfx:100})
 const slider=page.locator('input[type=range]').first()
 const box=await slider.boundingBox()
 const value=await slider.inputValue()
 await mouse.click(box.x+box.width*.27,box.y+box.height*.5)
 assert.notEqual(await slider.inputValue(),value)
 const custom=await mix()
 await page.reload({waitUntil:'domcontentloaded'})
 await page.click('[data-act=settings]')
 assert.deepEqual(await mix(),custom)
 assert.deepEqual(errors,[])
 console.log('Chrome passed both button orders, Shift, held drag across the HUD, release, default mix and saved sliders.',seen)
}finally{await browser.close()}
