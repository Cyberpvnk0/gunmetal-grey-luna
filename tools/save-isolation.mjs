// Exercise the same share link in two empty browser profiles. All progress
// comes from the UI so this also runs against the packaged and hosted builds.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {enterSpinCycle} from './enter-spin-cycle.mjs'

const url=process.argv[2]||'http://127.0.0.1:5188/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const errors=[]
const button=(p,name)=>p.locator('[data-act="'+name+'"]')
const title=p=>button(p,'campaign').waitFor()
const read=p=>p.evaluate(()=>{
 const {save}=JSON.parse(localStorage.getItem('nightdebt.nyc.v1'))||{}
 return {campaign:save?.campaign??null,run:save?.run??null,
   name:JSON.parse(localStorage.getItem('nightdebt.multiplayer.v1'))?.name??null}
})
async function visitor(link){
 const context=await browser.newContext({viewport:{width:960,height:600}})
 const p=await context.newPage()
 // Ignore development hot reloads without intercepting the room endpoints.
 if(new URL(link).hostname==='127.0.0.1')await p.routeWebSocket(/\/\?token=/,()=>{})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('websocket',s=>{
   if(['/api/rooms','/arena','/coop'].includes(new URL(s.url()).pathname))errors.push('Unexpected room connection')
 })
 await p.goto(link,{waitUntil:'domcontentloaded'})
 await title(p)
 assert.deepEqual(await read(p),{campaign:null,run:null,name:null})
 assert.match(await button(p,'campaign').textContent(),/Story mode/i)
 assert.equal(await button(p,'resume-run').count(),0)
 return p
}
async function lines(p){
 await button(p,'fm-next').waitFor()
 for(let i=0;i<20&&await button(p,'fm-next').count();i++)await p.keyboard.press('KeyE')
 await p.waitForSelector('body.play')
}
async function checkpoint(p,name,difficulty,dispatch){
 const link=p.url()
 await button(p,'multiplayer').click()
 await p.click('[data-p=tab-profile]')
 await p.fill('#nd-name',name)
 await p.click('[data-p=save]')
 await p.click('[data-p=exit]')
 await button(p,'campaign').click()
 await button(p,'fm-difficulty-'+difficulty).click()
 await p.waitForSelector('[data-cine=skip]')
 await p.keyboard.press('Escape')
 await enterSpinCycle(p)
 await lines(p)
 if(dispatch){
   await p.keyboard.press('KeyJ')
   await button(p,'fm-main').click()
   await lines(p)
 }
 await p.keyboard.press('Escape')
 await button(p,'fm-leave').click()
 if(dispatch){
   await button(p,'endless').click()
   await p.waitForSelector('body.play')
   await p.keyboard.press('Escape')
   await button(p,'home').click()
 }
 await title(p)
 assert.equal(p.url(),link)
 const record=await read(p)
 assert.equal(record.name,name)
 assert.equal(record.campaign.scene,dispatch?'job':'base')
 assert.equal(record.campaign.difficulty,difficulty)
 assert.equal(record.run?.floor,dispatch?1:undefined)
 return record
}
async function resume(p,record){
 await p.bringToFront()
 await p.reload({waitUntil:'domcontentloaded'})
 await title(p)
 assert.deepEqual(await read(p),record)
 assert.match(await button(p,'campaign').textContent(),/Resume story/i)
 assert.equal(await button(p,'resume-run').count(),Number(!!record.run))
 await button(p,'campaign').click()
 await p.waitForSelector('body.play')
 assert.equal(await p.locator('#hud.hub').count(),Number(record.campaign.scene==='base'))
 assert.deepEqual(await read(p),record)
 await p.keyboard.press('Escape')
 await button(p,'fm-leave').click()
}
try{
 const a=await visitor(url)
 const first=await checkpoint(a,'Orchard','hard',true)
 const b=await visitor(a.url())
 const second=await checkpoint(b,'Bowery','easy',false)
 await resume(a,first)
 await resume(b,second)
 assert.deepEqual(errors,[])
 console.log('Shared URL passed. Both profiles resumed their own story, difficulty, Endless state and callsign.')
}finally{await browser.close()}
