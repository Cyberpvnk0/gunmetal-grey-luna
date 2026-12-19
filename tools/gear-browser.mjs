import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {newRun,advance,playerStats} from '../src/run.js'
import {pveStats} from '../src/weapon-stats.js'
import {mkdir} from 'node:fs/promises'

const url=process.argv[2]||'http://127.0.0.1:5188/'
const dir='../../work/night/'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const p=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',e=>{if(e.text().includes('Shader Error'))errors.push(e.text())})
const record={...newRun(111),floor:5,xp:840,cash:1800,buffs:{mag:1,raw:1,precision:1,handling:1,pierce:1,damage:1,rate:1,reload:1},
  shop:true,selected:0,offers:['pierce','speed','crit'],clear:{kills:12,longest:3,score:420}}
const next=playerStats(advance(record,0))
const click=key=>p.click('[data-act="'+key+'"]')
const snap=async name=>{
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(380)
  await p.screenshot({path:dir+'gear-'+name+'.png'})
}
async function check(selector,id,stats){
  const bars=p.locator(selector+' .weaponBars[data-weapon="'+id+'"]')
  const values=await bars.locator('.wbValue').allTextContents()
  const s=pveStats(id,{stats})
  assert.deepEqual(values,[String(Number(s.power.toFixed(1))),Math.round(60*s.rate)+' RPM',
    (s.cone*180/Math.PI).toFixed(2)+'°',Math.round(s.handling*1000)+' ms',s.load.toFixed(2)+' s',String(s.cap),'30%'])
}
async function layouts(selector,label){
  for(const [width,height] of [[1280,720],[800,600],[390,844]]){
    await p.setViewportSize({width,height})
    await snap(label+width)
    const bad=await p.locator(selector+' .wbLine').evaluateAll(nodes=>nodes.filter(n=>
      n.scrollWidth>n.clientWidth+1||n.getBoundingClientRect().right>innerWidth+1||
      n.firstElementChild.getBoundingClientRect().bottom>n.getBoundingClientRect().bottom+1
    ).map(n=>n.textContent))
    assert.deepEqual(bad.slice(0,6),[])
  }
  await p.setViewportSize({width:1280,height:720})
}
try{
 if(new URL(url).port==='5188')await p.routeWebSocket(/.*/,()=>{})
 await p.addInitScript(run=>localStorage.setItem('nightdebt.nyc.v1',JSON.stringify({
   save:{at:0,guns:[0],run},settings:{volume:0}
 })),record)
 await p.goto(url,{waitUntil:'domcontentloaded'})
 await click('resume-run')
 await p.waitForSelector('.shopShelf')
 assert.equal(await p.locator('.stock .weaponMetric').count(),253)
 await check('.stock',7,next)
 await layouts('.stock','store')
 for(const order of ['penetration','handling','accuracy','capacity','price']){
   await p.selectOption('#shopOrder',order)
   await check('.stock',7,next)
 }
 await click('buy-7')
 assert.equal(await p.locator('.stock.equipped .weaponBars').getAttribute('data-weapon'),'7')
 await click('leave-shop');await click('path-0')
 await p.waitForSelector('body.play')
 await p.keyboard.press('Escape')
 await click('arsenal')
 await p.waitForSelector('.asset.chosen')
 await check('.asset.chosen',7,next)
 await layouts('.asset','rack')
 await click('gun-6')
 await check('.asset.chosen',6,next)
 assert.deepEqual(errors,[])
 console.log('37 store rows and arsenal cards, purchase, sorting, buff transfer, switch and three sizes passed.')
}finally{await browser.close()}
