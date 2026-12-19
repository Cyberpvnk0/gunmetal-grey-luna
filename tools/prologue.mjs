import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const url=process.argv.slice(2).find(v=>v.startsWith('http'))||'http://127.0.0.1:5188/'
const natural=process.argv.includes('--natural')
const dev=url.includes('5188')
const p=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
const act=id=>p.click('[data-act="'+id+'"]')
const press=k=>p.keyboard.press(k)
const step=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('nightdebt.nyc.v1')).save.campaign.scene)
try{
 if(dev)await p.routeWebSocket(/.*/,()=>{})
 await p.goto(url,{waitUntil:'domcontentloaded'})
 await act('campaign')
 await act('fm-difficulty-normal')
 await p.waitForSelector('[data-cine=skip]')
 if(!natural)await press('Escape')
 async function checkBriefing(){
   await p.waitForSelector('.words',{timeout:natural?300000:20000})
   assert.equal(await p.locator('.ndFilm').count(),0)
   assert.equal(await step(),'base')
   await p.waitForFunction(()=>document.querySelector('.words')?.textContent.includes('carbon copy'))
 }
 await checkBriefing()
 await p.evaluate(()=>{
   const key='nightdebt.nyc.v1',slot=JSON.parse(localStorage.getItem(key))
   slot.save.campaign.scene='prologue'
   localStorage.setItem(key,JSON.stringify(slot))
 })
 await p.reload()
 await act('campaign')
 await checkBriefing()
 for(let i=0;i<20&&await p.locator('.words').count();i++)await act('fm-next')
 await p.waitForSelector('body.play')
 assert.equal(await step(),'base')
 assert.deepEqual(errors,[])
 console.log('Intro and legacy checkpoint both lead directly to The Perch briefing.')
}finally{await browser.close()}
