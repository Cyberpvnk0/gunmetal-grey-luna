import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {createServer as dev} from 'vite'
import {attachCoop} from '../multiplayer/coop.mjs'
import {enterSpinCycle} from './enter-spin-cycle.mjs'

const target=process.argv[2]
const vite=target?null:await dev({server:{middlewareMode:true,hmr:false},appType:'spa'})
const http=createServer((req,res)=>vite.middlewares(req,res))
attachCoop(http)
if(!target)await new Promise(r=>http.listen(0,'127.0.0.1',r))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling']})
const errors=[],dir='../../work/night/'
const log=msg=>console.log(new Date().toISOString().slice(11,19),msg)
const btn=(p,s)=>p.locator('[data-act="'+s+'"]').first().click()
const open=async(name,code)=>{
 const p=await browser.newPage({viewport:{width:1000,height:625},deviceScaleFactor:.75})
 p.setDefaultTimeout(55000)
 p.on('pageerror',e=>{
   if(errors.includes(e.message))return
   errors.push(e.message);console.log(name,e.stack?.slice(0,400))
 })
 p.on('crash',()=>console.log(name,'Browser tab crashed'))
 p.on('console',e=>{if(e.type()==='error')console.log(name,e.text().slice(0,280))})
 await p.addInitScript(()=>{localStorage.setItem('nightdebt.nyc.v1',JSON.stringify({settings:{quality:0,volume:0},save:{guns:[0],at:0}}))})
 await p.goto(target||'http://127.0.0.1:'+http.address().port+'/')
 try{await btn(p,'coop')}catch(error){
   log(name+' did not reach the title screen. '+await p.locator('body').innerText({timeout:1000}).then(s=>s.slice(0,280),()=>'(unreachable)'))
   throw error
 }
 await p.fill('#callSign',name)
 if(code)await p.fill('#dial',code)
 await btn(p,code?'crew-join':'crew-host')
 if(!target&&code&&name==='Late')return p
 await p.waitForSelector('#roomCode')
 log(name+' reached lobby')
 return p
}
const shot=(p,f)=>p.screenshot({path:dir+'coop-'+f+'.png'})
const dialogue=async p=>{
 await p.waitForSelector('.words')
 for(let n=0;n<15;n++){
    await p.keyboard.press((await p.locator('[data-act=fm-choice0]').count())?'Digit1':'e')
    if(await p.locator('body.play').count())return
 }
 throw Error('Unexpected dialogue')
}
try{
 const host=await open('Ro'),code=await host.locator('#roomCode').innerText()
 log('Host ready')
 const a=await open('Brook',code),b=await open('Lenox',code),c=await open('May',code)
 await host.waitForFunction(()=>document.querySelectorAll('.seats .online').length===4)
 await shot(host,'room')
 log('Four connected')
 await btn(host,'crew-start')
 await btn(host,'fm-level-back')
 assert.equal(await host.locator('#roomCode').innerText(),code)
 await btn(host,'crew-start')
 await btn(host,'fm-difficulty-hard')
 await a.waitForSelector('#guestCinema .ndFilm')
 await host.waitForSelector('[data-cine=skip]')
 if(!target)await a.waitForFunction(()=>lab.sound.soundtrack.mode==='film')
 await host.keyboard.press('Escape')
 await enterSpinCycle(host)
 await a.waitForSelector('.words')
 if(!target){
   await a.waitForFunction(()=>lab.view.shot?.style==='pair'&&lab.view.shot.elapsed>.22)
   assert.equal(await a.evaluate(()=>lab.view.shot.cast[0].dialogue.talking),true)
   assert.equal(await a.evaluate(()=>lab.view.shot.cast[1].dialogue.open),0)
   await host.keyboard.press('e')
   await a.waitForFunction(()=>lab.view.shot?.style==='shoulder'&&lab.view.shot.elapsed>.38)
   assert.equal(await a.evaluate(()=>lab.view.shot.beat.who),'ro')
 }
 await shot(a,'guest-talk')
 assert.equal(await a.locator('.words').innerText(),await host.locator('.words').innerText())
 await dialogue(host);await a.waitForSelector('body.play')
 log('Film and dialogue sync')
 await shot(a,'hub')
 await a.keyboard.down('ShiftLeft')
 await a.keyboard.down('a')
 if(!target)await host.waitForFunction(()=>lab.game.party?.[1].vx<-.15&&lab.game.party[1].sprinting)
 await a.waitForFunction(()=>document.getElementById('stamina')?.dataset.state==='active')
 await a.keyboard.up('a')
 await a.keyboard.up('ShiftLeft')
 if(!target)assert.equal(await host.evaluate(()=>lab.game.hero.stamina),1)
 await host.keyboard.press('j')
 await a.waitForSelector('body.frequency')
 if(!target)await a.waitForFunction(()=>lab.sound.soundtrack.mode==='base'&&lab.sound.soundtrack.current.audio.paused)
 await btn(host,'fm-main');await dialogue(host)
 await host.keyboard.press('s');await a.waitForSelector('body.play')
 if(!target){
   // Advance just the two approaches in the local harness. Each checkpoint
   // must reach the guest before we continue with the South Ferry checks.
   for(const leg of [0,1,2]){
     await host.waitForFunction(i=>lab.game.story.save.leg===i,leg)
     await host.evaluate(()=>{for(const p of lab.game.foes)p.stun=150})
     await a.waitForFunction(i=>lab.game.story.save.leg===i,leg)
     if(leg<2)await host.evaluate(()=>{lab.game.finish='won'})
   }
   log('Both approaches and South Ferry synced')
   await a.waitForFunction(()=>!lab.game.story.hub&&lab.game.hero.seat===1)
   await a.waitForFunction(()=>lab.sound.soundtrack.mode==='game'&&!lab.sound.soundtrack.cue)
   assert.equal(await a.evaluate(()=>lab.game.party.length),4)
   assert.equal(await a.evaluate(()=>lab.game.story.save.difficulty),'hard')
   await host.keyboard.press('Escape')
   await btn(host,'fm-level')
   await btn(host,'fm-difficulty-insane')
   await a.waitForFunction(()=>lab.game.story.save.difficulty==='insane'&&lab.game.story.incoming===2)
   assert.equal(await a.evaluate(()=>lab.game.foes[0].maxHp),await host.evaluate(()=>lab.game.foes[0].maxHp))
   await btn(host,'fm-go')
   await a.waitForSelector('body.play')
   const hp=await host.evaluate(()=>lab.game.foes[0].maxHp)
   await a.mouse.move(560,250)
   await a.mouse.down({button:'right'});await a.mouse.down()
   await host.waitForFunction(()=>lab.game.slow&&lab.game.party[1].recoil>0)
   await a.mouse.up();await a.mouse.up({button:'right'})
   log('Guest aim, fire, focus')
   await host.evaluate(()=>{
     const g=lab.game,p=g.party[2]
     Object.assign(p,{x:g.story.tape.x,z:g.story.tape.z,vx:0,vz:0})
   })
   await b.waitForFunction(()=>!lab.game.story.hub&&document.getElementById('prompt').textContent.includes('Side B'))
   await b.keyboard.press('e')
   await host.waitForFunction(()=>!lab.game.story.tape)
   await c.waitForFunction(()=>!lab.game.story.tape)
   await host.evaluate(()=>{const g=lab.game,p=g.party[1];p.inv=0;p.x=g.hero.x;p.z=g.hero.z;g.hit(p,900,0)})
   await a.waitForFunction(()=>lab.game.hero.downed)
   await a.waitForFunction(()=>!lab.game.hero.downed)
   log('Shared tape and proximity revive')
   await shot(a,'field')
   await c.close()
   await host.waitForFunction(()=>lab.game.party.length===3)
   assert.ok((await host.evaluate(()=>lab.game.foes[0].maxHp))<hp)
   const late=await open('Late',code)
   await late.waitForFunction(()=>window.lab?.game?.hero.seat===3)
   assert.equal(await late.evaluate(()=>lab.game.foes[0].maxHp),hp)
   await late.close();await b.close()
   await host.waitForFunction(()=>lab.game.party.length===2)
   log('Rebalanced after drop-out and replacement')
   await host.evaluate(()=>{
     const g=lab.game
     for(const e of g.foes)if(!e.dead)g.hit(e,99999,0)
     g.story.index=g.story.tasks.length
     Object.assign(g.party[1],g.map.exit)
   })
   await host.waitForSelector('.words')
   await a.waitForSelector('.words')
   await dialogue(host)
   await a.waitForFunction(()=>lab.game.story.hub&&lab.game.story.save.next===1)
   assert.equal(await a.evaluate(()=>!!lab.save.campaign),false)
   log('Mission report and guest save isolation')
 }
 await a.keyboard.press('Escape')
 await a.locator('dialog [data-act=crew-leave]').click()
 await a.waitForSelector('body.title')
 if(!target)await host.waitForFunction(()=>!lab.game.party)
 await host.keyboard.press('Escape')
 await btn(host,'fm-leave')
 await host.waitForSelector('body.title')
 assert.deepEqual(errors,[])
 log('Passed crew session')
}finally{await browser.close();http.close();await vite?.close()}
