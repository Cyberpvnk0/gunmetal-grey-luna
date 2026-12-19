import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {newCampaign} from '../src/campaign.js'
import {newRun} from '../src/run.js'
import {campaignAt} from '../src/story-saves.js'
const url=process.argv[2]||'http://127.0.0.1:5188/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const p=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
p.setDefaultTimeout(14000)
const key='nightdebt.nyc.v1'
const read=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).save,key)
const click=k=>p.click('[data-act="'+k+'"]')
const fm=k=>click('fm-'+k)
const esc=()=>p.keyboard.press('Escape')
const snap=async name=>{
 await p.mouse.move(5,5);await p.waitForTimeout(420)
 await p.screenshot({path:'../../work/night/saves-'+name+'.jpg',quality:92})
}
const reload=async()=>{await p.reload();await p.waitForSelector('[data-act=campaign]')}
const menu=async()=>{await fm('saves');await p.waitForSelector('.saveRow')}
const pick=async difficulty=>{await fm('difficulty-'+difficulty);await p.waitForSelector('[data-cine=skip]')}
try{
 if(url.includes('5188'))await p.routeWebSocket(/.*/,()=>{})
 await p.goto(url,{waitUntil:'domcontentloaded'})
 await p.waitForSelector('[data-act=campaign]')
 const campaign={...newCampaign('hard'),arrived:true,scene:'base',next:4,cash:8360,guns:[0,3],answers:{0:1},tapes:[1]}
 await p.evaluate(({key,save})=>localStorage.setItem(key,JSON.stringify({save,settings:{quality:0,volume:0}})),
   {key,save:{campaign,guns:[0],at:0,bestFloor:16,run:newRun()}})
 await reload()
 assert.equal(await p.locator('.splash .kicker,.splash .tag').count(),0)
 await snap('title')
 await menu()
 assert.equal(await p.locator('.saveRow').count(),3)
 assert.equal(await p.locator('.vacant').count(),2)
 await snap('list')
 await fm('open-1');await esc()
 assert.deepEqual((await read()).campaign,campaign)
 await fm('open-1');await pick('easy')
 const second=await read()
 assert.equal(second.activeSlot,1)
 assert.equal(second.campaign.difficulty,'easy')
 assert.deepEqual(campaignAt(second,0),campaign)
 await esc();await p.waitForSelector('.words')
 await reload();await menu();await fm('open-2');await pick('insane')
 await reload();await menu()
 assert.equal(await p.locator('.vacant').count(),0)
 await p.setViewportSize({width:960,height:540})
 await snap('full')
 await fm('delete-0');await snap('confirm');await esc()
 await p.evaluate(()=>{
   window.restoreWrites=Storage.prototype.setItem
   Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError')}
 })
 await fm('delete-0');await fm('saves-confirm')
 await p.waitForSelector('#saveWarning')
 assert.equal(await p.locator('.vacant').count(),0)
 await p.evaluate(()=>{Storage.prototype.setItem=window.restoreWrites})
 await fm('restart-0');await fm('saves-confirm');await esc()
 assert.deepEqual(campaignAt(await read(),0),campaign)
 await fm('open-0');await p.waitForSelector('body.play')
 assert.equal((await read()).activeSlot,0)
 await esc();await fm('leave');await menu()
 await fm('restart-0');await fm('saves-confirm');await pick('normal')
 const reset=await read()
 assert.deepEqual(reset.campaign,newCampaign('normal'))
 assert.equal(campaignAt(reset,1).difficulty,'easy')
 assert.equal(campaignAt(reset,2).difficulty,'insane')
 await reload();await menu()
 for(const i of [1,0,2]){
   await fm('delete-'+i);await fm('saves-confirm');await reload();await menu()
   const saved=await read()
   assert.equal(campaignAt(saved,i),null)
   if(i===0)assert.equal(saved.activeSlot,2)
   assert.equal(saved.bestFloor,16);assert.deepEqual(saved.run,second.run)
 }
 assert.equal(await p.locator('.vacant').count(),3)
 await esc();await click('campaign');await pick('hard')
 assert.equal((await read()).activeSlot,0)
 assert.deepEqual(errors,[])
 console.log('Passed legacy migration, three campaigns, cancellation, resume, restart, delete, reload and Endless isolation.')
}finally{await browser.close()}
