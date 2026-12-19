import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
 p.setDefaultTimeout(9000)
 await p.routeWebSocket(/.*/,()=>{})
 await p.goto(process.env.STORY_URL||'http://127.0.0.1:5188/')
 await p.waitForFunction(()=>window.lab?.mode==='title')
 await p.evaluate(async()=>{
   const {newCampaign}=await import('/src/campaign.js')
   lab.save.campaign={...newCampaign(),scene:'private',prep:2,arrived:true}
   window.hits=0
   const original=lab.sound.dramaticCut.bind(lab.sound)
   lab.sound.dramaticCut=(...args)=>{window.hits++;original(...args)}
 })
 const snap=name=>p.screenshot({path:'../../work/night/study-'+name+'.jpg',quality:94})
 await p.click('[data-act=campaign]')
 await p.waitForSelector('.words')
 await p.evaluate(()=>{while(document.querySelector('[data-act=fm-next]'))lab.action('fm-next')})
 await p.mouse.click(636,450)
 await p.waitForSelector('.lastCut.armed')
 await p.keyboard.press('Space')
 await p.mouse.click(635,450,{button:'right'})
 await p.waitForTimeout(840)
 assert.equal(await p.evaluate(()=>window.hits),0)
 await snap('wait')
 await p.mouse.click(630,442)
 await p.mouse.click(634,449)
 await p.waitForFunction(()=>lab.view.shot?.impact>.06)
 await snap('impact')
 await p.waitForFunction(()=>lab.view.shot?.impact>1.38)
 await snap('eyes')
 await p.waitForSelector('.words')
 assert.equal(await p.evaluate(()=>window.hits),1)
 assert.equal(await p.evaluate(()=>lab.game.story.save.scene),'report')
 assert.equal(await p.evaluate(()=>!!lab.view.impact),false)
 assert.deepEqual(errors,[])
 console.log('Passed early and secondary input, hold, single impact, reaction, cleanup and report.')
}finally{await browser.close()}
