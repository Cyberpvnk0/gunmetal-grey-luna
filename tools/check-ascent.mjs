import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling']})
const errors=[]
const open=async()=>{
 const p=await b.newPage({viewport:{width:1366,height:768}})
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
 p.setDefaultTimeout(13000)
 await p.goto('http://localhost:5198/')
 await p.waitForFunction(()=>window.lab)
 await click(p,'endless')
 await p.waitForFunction(()=>document.querySelector('.rank')?.textContent.includes('Online'))
 return p
}
const click=(p,k)=>p.locator('[data-act="'+k+'"]').first().click()
try{
 const p=await open()
 await p.waitForTimeout(550)
 if(process.env.ASCENT_SHOT)await p.screenshot({path:process.env.ASCENT_SHOT})
 for(const k of ['Contracts','Threats','Evolutions','Rankings','Profile','Run'])await click(p,'asc-tab-'+k)
 await click(p,'asc-tab-Operators')
 for(let i=7;i>=0;i--){await click(p,'asc-op-'+i);await p.waitForTimeout(80)}
 await click(p,'asc-tab-Run')
 await click(p,'asc-launch')
 await p.waitForFunction(()=>lab.mode==='play')
 await p.evaluate(async()=>{
   const {newRun,finishFloor}=await import('/src/run.js')
   const r=Object.assign(newRun(123),{floor:20,mode:'casual',cash:99999,xp:99999})
   lab.enterRun(r)
   const g=lab.game
   finishFloor(g);Object.assign(g.run,{shop:true,selected:0});lab.show('shop')
 })
 await click(p,'buy-99')
 await click(p,'buy-mod-open')
 await click(p,'buy-mod-part0')
 await click(p,'buy-mod-upgrade')
 assert.equal(await p.locator('[data-act^="buy-mod-draw"],[data-act^="buy-mod-remove"],[data-act^="buy-mod-raise"]').count(),0)
 await click(p,'buy-mod-close')
 await click(p,'leave-shop')
 await click(p,'path-2')
 await p.evaluate(()=>{
   const g=lab.game,emit=g.emit
   if(g.hero.gun!==99)throw Error('launcher')
   window.bursts=[]
   g.emit=function(type,p,data){
     if(type==='detonate'&&!data.secondary)window.bursts.push(lab.view.project(p,1.12))
     return emit.call(this,type,p,data)
   }
 })
 for(const [x,y] of [[702,324],[1010,126]]){
   await p.waitForFunction(()=>lab.game.cd<=0)
   await p.mouse.click(x,y)
   await p.waitForFunction(()=>window.bursts.length)
   const hit=await p.evaluate(()=>window.bursts.shift())
   assert.ok(Math.hypot(hit.x-x,hit.y-y)<1,JSON.stringify(hit))
 }
 await p.waitForTimeout(600)
 console.log('Store and floor 21 passed')
 await p.evaluate(()=>{lab.save.run=null;lab.action('home')})
 await click(p,'endless')
 const q=await open()
 for(const t of [p,q]){await click(t,'asc-mode-crew')}
 await click(p,'crew-host')
 const code=await p.locator('#roomCode').textContent()
 console.log('host',code)
 await q.locator('#dial').fill(code)
 await click(q,'crew-join')
 await q.locator('#roomCode').waitFor()
 await click(p,'crew-start')
 await q.waitForFunction(()=>lab.mode==='guest'&&lab.game?.run?.mode==='crew')
 const x=await p.evaluate(()=>lab.game.party[1].x)
 await q.keyboard.down('KeyD')
 await p.waitForFunction(x=>Math.abs(lab.game.party[1].x-x)>.1,x)
 await q.keyboard.up('KeyD')
 console.log('Two seats moving')
 await p.evaluate(()=>{lab.game.xp=160})
 await p.waitForFunction(()=>lab.mode==='draft')
 await q.waitForFunction(()=>document.body.className==='frequency')
 await click(p,'buff-0')
 await p.evaluate(()=>{if(lab.mode==='pause')lab.action('resume')})
 await q.waitForFunction(()=>document.body.classList.contains('play'))
 console.log('Guest resumed')
 assert.deepEqual(errors,[])
}finally{await b.close()}
