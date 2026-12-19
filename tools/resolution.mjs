import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const url=process.argv[2]||'http://127.0.0.1:5188/'
const dev=new URL(url).port==='5188'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1.5})
 page.on('pageerror',error=>errors.push(error.message))
 if(dev)await page.routeWebSocket(/.*/,()=>{})
 const open=async()=>{
   await page.goto(url,{waitUntil:'domcontentloaded'})
   await page.click('[data-act=settings]')
   await page.waitForSelector('#renderSize')
   await page.evaluate(()=>document.fonts.ready)
 }
 const check=async(mode,expected,limited=false)=>{
   const result=await page.evaluate(()=>{
     const sel=document.getElementById('renderResolution')
     const el=document.getElementById('renderSize')
     const gl=document.getElementById('city').getContext('webgl2')
     const label=document.createRange()
     label.selectNodeContents(sel.parentNode.firstChild)
     return {mode:+sel.value,options:[...sel.options].map(o=>o.text),live:el.textContent,
       actual:gl.drawingBufferWidth+' × '+gl.drawingBufferHeight,
       overlap:label.getBoundingClientRect().right>sel.getBoundingClientRect().left+1}
   })
   assert.equal(result.mode,mode)
   assert.ok(result.options.length===6&&result.options.every(label=>/\d+ × \d+/.test(label)))
   assert.ok(result.options[mode+1].includes(expected),JSON.stringify(result))
   assert.equal(result.actual,limited?'1280 × 720':expected)
   assert.equal(result.live,result.actual+(limited?' · Reduced for performance':''))
   assert.ok(!result.overlap)
 }
 await open()
 await check(-1,'1440 × 810')
 if(dev){
   await page.evaluate(()=>{for(let i=0;i<8;i++)lab.view.pace(45)})
   await check(-1,'1440 × 810',true)
   await page.evaluate(()=>{for(let i=0;i<90;i++)lab.view.pace(16)})
   await check(-1,'1440 × 810')
 }
 for(const [i,expected] of ['854 × 480','1280 × 720','1440 × 810','1800 × 1013','2376 × 1336'].entries()){
   await page.selectOption('#renderResolution',String(i))
   await check(i,expected)
 }
 await page.selectOption('[data-key=quality]','0')
 await check(-1,'854 × 480')
 await page.selectOption('#renderResolution','1')
 await open()
 await check(1,'1280 × 720')
 for(const [width,height,expected] of [[1091,1080,'727 × 720'],[390,844,'333 × 720']]){
   await page.setViewportSize({width,height})
   await page.waitForFunction(size=>document.getElementById('renderSize').textContent===size,expected)
   await check(1,expected)
 }
 assert.deepEqual(errors,[])
 console.log('Resolution labels match the WebGL buffer across all options, overrides, reload, resizing'+(dev?' and adaptive scaling.':'.'))
}finally{await browser.close()}
