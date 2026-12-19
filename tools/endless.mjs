import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const errors=[]
const dir='../../work/night/'
await mkdir(dir,{recursive:true})
const p=await browser.newPage({viewport:{width:1440,height:810}})
p.on('pageerror',e=>{console.error(e.message,e.stack?.slice(0,360));errors.push(e.message)})
p.setDefaultTimeout(18000)
const button=name=>p.click('[data-act="'+name+'"]')
const mode=name=>p.waitForFunction(name=>window.lab?.mode===name,name)
const snap=async name=>{await p.waitForTimeout(340);await p.screenshot({path:dir+'run-'+name+'.png'})}
const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('nightdebt.nyc.v1')))
const clear=async()=>{
  await p.evaluate(()=>{
    const g=lab.game
    lab.u.take=true
    for(const e of g.foes)if(!e.dead)g.hit(e,99999,0)
    Object.assign(g.hero,g.map.exit,{vx:0,vz:0})
  })
  await mode('draft')
  assert.equal(await p.locator('[data-act^=buff-]').count(),3)
}
try{
 await p.routeWebSocket(/.*/,()=>{})
 await p.goto('http://127.0.0.1:5188/')
 await mode('title')
 await snap('title')
 await button('settings')
 for(const level of [0,1,2,3,4]){
   await p.selectOption('[data-key=quality]',String(level))
   await p.waitForFunction(q=>lab.view.quality===q&&lab.view.shadows===q&&lab.view.reflections===q,level)
   await p.waitForTimeout(80)
 }
 await p.selectOption('[data-key=shadows]','0')
 assert.equal(await p.evaluate(()=>lab.view.shadows),0)
 await p.selectOption('[data-key=quality]','2')
 assert.equal((await save()).settings.shadows,-1)
 await p.locator('input[data-key=sfx]').fill('23')
 await p.waitForFunction(()=>Math.abs(lab.sound.sfx.gain.value-.23)<.005)
 await snap('settings')
 assert.equal((await save()).settings.sfx,.23)
 await button('back')
 await button('start')
 await mode('play')
 await p.keyboard.press('Escape');await button('home')
 await button('endless')
 await mode('play')
 await p.keyboard.press('KeyD')
 await p.waitForFunction(()=>lab.game.real>.1)
 assert.deepEqual(await p.evaluate(()=>[lab.game.hero.maxHp,lab.game.hero.gun,lab.game.run.floor]),[78,6,1])
 await snap('first')
 await p.evaluate(()=>{
    const g=lab.game,p=g.items.find(i=>i.kind==='ammo')
    Object.assign(p,{x:g.hero.x,z:g.hero.z})
 })
 await p.waitForFunction(()=>lab.game.reserve[0]===110)
 await p.evaluate(()=>{const g=lab.game;g.items.push({kind:'stim',x:g.hero.x,z:g.hero.z})})
 await p.keyboard.press('KeyE')
 await p.waitForFunction(()=>lab.game.stims===3)
 await p.evaluate(()=>{lab.game.hero.hp-=50})
 await p.keyboard.press('KeyQ')
 await p.waitForFunction(()=>lab.game.stims===2)
 await p.keyboard.press('Escape')
 await button('arsenal')
 assert.equal(await p.locator('button.asset').count(),31)
 await snap('gear')
 await button('back');await button('resume')
 const payout=await p.evaluate(()=>{
    const g=lab.game,h=g.hero
    for(const e of g.foes)e.stun=50
    g.xp=148
    Object.assign(g.foes[0],{x:h.x+1,z:h.z-3.4})
    g.hit(g.foes[0],9999,1)
    return [g.bills.length,g.inFlight,g.cash,g.xp]
 })
 assert.ok(payout[0]>=3&&payout[1]===payout[2])
 await snap('notes')
 await p.waitForFunction(()=>lab.game.inFlight===0&&document.querySelector('#cash').textContent==='$'+lab.game.cash)
 assert.equal(await p.locator('#lv').textContent(),'LV 02')
 assert.match(await p.locator('#rankup').textContent(),/LEVEL UP/)
 await snap('income')
 await clear()
 const won=(await save()).save.run
 assert.equal(won.floor,1)
 assert.ok(won.clear.score>0&&won.clear.kills===10)
 assert.ok(won.cash>=120&&won.xp>=100)
 await p.waitForFunction(()=>lab.sound.soundtrack.mode==='game'&&lab.sound.musicFilter.frequency.value<355)
 const at=await p.evaluate(()=>lab.sound.soundtrack.current.audio.currentTime)
 await p.waitForFunction(t=>lab.sound.soundtrack.current.audio.currentTime>t+.25,at)
 await p.locator('[data-act=buff-1]').hover()
 await p.waitForFunction(()=>lab.sound.hoverSlot===1)
 await snap('draft')
 await p.keyboard.press('ArrowRight')
 await p.keyboard.press('ArrowRight')
 assert.equal(await p.evaluate(()=>document.activeElement.dataset.act),'buff-1')
 await p.reload();await mode('title')
 assert.equal((await save()).settings.sfx,.23)
 await button('resume-run');await mode('draft')
 assert.deepEqual(await p.evaluate(()=>lab.game.run.offers),won.offers)
 await p.keyboard.press('Digit2')
 await mode('play')
 assert.ok(await p.evaluate(()=>lab.sound.buffLock>0))
 const active=(await save()).save
 assert.equal(active.run.floor,2)
 assert.equal(active.run.buffs[won.offers[1]],1)
 assert.equal(active.run.score,won.clear.score)
 assert.equal(active.run.equipped,6)
 assert.equal(active.run.cash,won.cash)
 assert.equal(active.at,0)
 assert.deepEqual(active.guns,[0])
 await p.keyboard.press('Escape');await button('home');await snap('resume')
 await button('endless');await mode('replace');await button('back')
 await button('continue');await mode('play')
 assert.deepEqual(await p.evaluate(()=>[lab.game.run,lab.game.guns]),[null,[0]])
 await p.keyboard.press('Escape');await button('home')
 await button('resume-run');await mode('play')
 for(let i=2;i<=10;i++){
   await clear()
   if(i===5){
     await snap('boss-draft')
     assert.equal(await p.locator('button.perk.epic').count()>0,true)
   }
   await button('buff-0')
   if(i===5){
     await mode('shop')
     assert.ok(await p.isEnabled('[data-act=buy-7]'))
     await button('leave-shop');await button('path-0')
   }
   if(i===10){
     await mode('shop')
     await snap('shop')
     const before=(await save()).save.run
     assert.equal(before.selected,0)
     assert.equal(await p.isDisabled('[data-act=buy-30]'),true)
     await button('buy-stim')
     await button('buy-armor')
     await button('buy-7')
     const bought=(await save()).save.run
     assert.ok(bought.cash<before.cash)
     assert.deepEqual([bought.armor,bought.stims,bought.equipped],[65,3,7])
     await p.reload();await mode('title')
     await button('resume-run');await mode('shop')
     assert.deepEqual((await save()).save.run,bought)
     await button('leave-shop');await button('path-0');await mode('play')
     await p.keyboard.press('Digit1')
     await p.waitForFunction(()=>lab.game.hero.gun===6)
     await p.keyboard.press('Digit2')
     await p.waitForFunction(()=>lab.game.hero.gun===7)
   }
   await mode('play')
   assert.equal((await save()).save.run.floor,i+1)
 }
 await p.keyboard.press('Escape');await snap('pause')
 await button('resume')
 await p.evaluate(()=>{lab.u.take=true;lab.game.hit(lab.game.hero,500,0)})
 await mode('over');await snap('over')
 const after=(await save()).save
 assert.equal(after.run,null)
 assert.equal(after.bestFloor,11)
 assert.ok(after.bestScore>won.clear.score)
 await button('endless');await mode('play')
 assert.deepEqual(await p.evaluate(()=>[lab.game.guns,lab.game.run.floor,lab.game.run.buffs]),[[6],1,{}])
 await p.keyboard.press('Escape');await button('home');await button('endless');await button('confirm-endless')
 await mode('play')
 assert.notEqual((await save()).save.run.seed,won.seed)
 assert.deepEqual(errors,[])
 console.log('Passed graphics, SFX, music during drafts, ammo, stims, XP, cash, slots, drafts, shop reload, restart, game over and separate story checkpoint')
}catch(e){console.log((await p.locator('body').innerText()).slice(0,420));await snap('error');throw e}
finally{await browser.close()}
