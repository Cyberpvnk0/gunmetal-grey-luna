import {chromium} from 'playwright'
import {enterSpinCycle} from './enter-spin-cycle.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const p=await browser.newPage({viewport:{width:1152,height:648}})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
p.on('console',m=>{if(m.type()==='error'&&/THREE|shader|WebGL/i.test(m.text())){errors.push(m.text());console.error(m.text().slice(0,600))}})
p.setDefaultTimeout(17000)
try{
 await p.routeWebSocket(/.*/,()=>{})
 await p.goto('http://127.0.0.1:5188/')
 await p.waitForFunction(()=>window.lab?.mode==='title')
 await p.click('[data-act=campaign]')
 await p.click('[data-act=fm-difficulty-normal]')
 await p.waitForSelector('[data-cine=skip]')
 await p.keyboard.press('Escape')
 await enterSpinCycle(p)
 await p.waitForSelector('.words')
 const styles=new Set()
 let spoken=0
 for(let i=0;i<9;i++){
   await p.waitForFunction(i=>window.lab.view.shot?.beat.index===i,i)
   await p.waitForTimeout(450)
   const frame=await p.evaluate(()=>{
     const {style,beat,cast,elapsed}=lab.view.shot
     return {style,elapsed,who:beat.who,speaker:cast[0].dialogue.open,listener:cast[1].dialogue.open}
   })
   console.log(i,frame.style,frame.who,frame.elapsed.toFixed(2),frame.speaker.toFixed(2))
   styles.add(frame.style)
   if(frame.speaker>.05)spoken++
   assert.equal(frame.listener,0)
   await p.screenshot({path:'../../work/night/dialogue/shot'+i+'.jpg',quality:88})
   await p.keyboard.press('KeyE')
 }
 await p.waitForFunction(()=>lab.mode==='play'&&!lab.view.shot)
 assert.ok(styles.size>=4&&spoken>=3)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
