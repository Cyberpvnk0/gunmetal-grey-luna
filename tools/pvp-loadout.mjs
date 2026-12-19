import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {pvpStats} from '../src/weapon-stats.js'
import {pvpParts} from '../multiplayer/rules.mjs'

const url=process.argv[2]||'http://127.0.0.1:5188/'
const dir='../../work/night/'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 if(new URL(url).port==='5188')await page.routeWebSocket(/.*/,()=>{})
 const choice=id=>page.locator('[data-p="'+id+'"]')
 const equipped=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('nightdebt.multiplayer.v1')))
 const shot=async name=>{
   await page.evaluate(()=>document.fonts.ready)
   await page.waitForTimeout(290)
   await page.screenshot({path:dir+'loadout-'+name+'.png'})
 }
 const compare=async(id,mods)=>{
   const w=pvpStats(id,mods)
   await page.waitForSelector('.weaponBars[data-weapon="'+id+'"]',{timeout:4500})
   assert.equal(await page.locator('.weaponMetric').count(),7)
   const values=await page.locator('.weaponMetric').evaluateAll(rows=>Object.fromEntries(rows.map(row=>
     [row.dataset.stat,row.querySelector('.wbValue').textContent])))
   assert.equal(values.penetration,'0%')
   assert.equal(values.damage,String(Number(w.power.toFixed(1)))+(w.count>1?'×'+w.count:''))
   assert.equal(values.capacity,String(w.cap))
   assert.equal(values.rate,Math.round(60*w.rate)+' RPM')
   assert.equal(values.accuracy,(180*w.cone/Math.PI).toFixed(2)+'°')
   assert.equal(values.handling,Math.round(1000*w.handling)+' ms')
   assert.equal(values.reload,w.load.toFixed(2)+' s')
   assert.equal(await page.locator('.nd-preview canvas').getAttribute('data-parts'),pvpParts(id,mods))
 }
 const mounted=async()=>{
   await page.goto(url,{waitUntil:'domcontentloaded'})
   await page.click('[data-act=multiplayer]')
   await choice('tab-gear').click()
 }
 await mounted()
 await compare(0,[])
 await choice('gun-8').click()
 await choice('mod-0').click()
 await compare(8,[0])
 await shot('equipped')
 const saved=await equipped()
 assert.equal(saved.gun,8)
 assert.deepEqual(saved.mods,[0])
 await choice('gun-29').hover()
 await compare(29,[0])
 await shot('compare')
 assert.ok(await choice('gun-29').isDisabled())
 await page.mouse.click(...await choice('gun-29').evaluate(b=>{
   const r=b.getBoundingClientRect()
   return [r.x+r.width/2,r.y+r.height/2]
 }))
 await page.keyboard.press('Enter')
 assert.deepEqual(await equipped(),saved)
 await choice('gun-10').focus()
 await compare(10,[0])
 await choice('mod-2').focus()
 await compare(8,[0,2])
 assert.deepEqual(await equipped(),saved)
 await page.evaluate(()=>localStorage.setItem('nightdebt.multiplayer.v1',JSON.stringify({xp:12000,gun:8,mods:[]})))
 await mounted()
 await choice('mod-5').click()
 await choice('mod-3').click()
 await compare(8,[5,3])
 assert.ok((await page.locator('.nd-guide').textContent()).includes('6%'))
 await choice('gun-29').click()
 await compare(29,[5,3])
 assert.ok(await page.locator('.nd-bench').evaluate(el=>el.scrollTop>0))
 for(const [width,height] of [[1920,1080],[950,580],[768,560],[390,844]]){
   await page.setViewportSize({width,height})
   await shot(String(width))
   const overflow=await page.evaluate(()=>Array.from(document.querySelectorAll(
     '.nd-armory,.nd-spec,.nd-spec-data,.nd-vs,.nd-bench,.nd-grid,.weaponMetric,.wbLine'
   )).filter(x=>x.scrollWidth>x.clientWidth+1||x.getBoundingClientRect().bottom>innerHeight+1&&!x.closest('.nd-grid')).map(x=>x.className))
   assert.deepEqual(overflow,[])
 }
 assert.deepEqual(errors,[])
 console.log('Multiplayer Loadout passed preview, unlock, modifier, numerical and responsive checks.')
}finally{await browser.close()}
