import {createServer} from 'node:http'
import {once} from 'node:events'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {createServer as viteServer} from 'vite'
import {attachArena} from '../multiplayer/server.mjs'
import {ladder,katana} from '../multiplayer/rules.mjs'
import {arsenal} from '../src/arsenal.js'

const folder='../../work/night/'
await mkdir(folder,{recursive:true})
const vite=await viteServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'spa'})
const http=createServer(vite.middlewares),server=attachArena(http)
http.listen(0,'127.0.0.1')
await once(http,'listening')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
page.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
const click=id=>page.click('[data-p="'+id+'"]')
const photo=id=>page.screenshot({path:folder+'gun-game-'+id+'.jpg',quality:94})
let guest
try{
  const host='127.0.0.1:'+http.address().port
  // This middleware server only accepts the game's socket protocol.
  await page.routeWebSocket(url=>url.pathname!=='/arena',()=>{})
  await page.goto('http://'+host+'/',{waitUntil:'domcontentloaded'})
  await page.click('[data-act=multiplayer]')
  await click('mode-ladder');await click('practice')
  await page.waitForFunction(()=>document.querySelector('#nd-kit')?.textContent==='Latch')
  assert.equal(await page.locator('#nd-point').textContent(),'Stage 1 of 32')
  await photo('start')
  await page.keyboard.press('Escape');await click('leave')
  await page.uncheck('#nd-bots')
  await click('host');await page.waitForSelector('[data-p=start]')
  const [room]=server.rooms.values(),m=room.match
  guest=new WebSocket('ws://'+host+'/arena',{headers:{Origin:'http://'+host}})
  await once(guest,'open',{signal:AbortSignal.timeout(6000)})
  guest.send(JSON.stringify({type:'join',code:room.code,profile:{name:'Raven'}}))
  await click('start')
  await page.waitForSelector('#nd-world')
  assert.equal(m.mode,'ladder')
  m.time=3
  const [a,b]=m.players
  Object.assign(a,{x:0,z:0,shield:0})
  Object.assign(b,{x:0,z:1.8,shield:0})
  await page.waitForFunction(()=>document.querySelector('#nd-call')?.textContent==='')
  await page.waitForTimeout(650)
  // Use the authoritative host to schedule the 31 hits quickly. Each one
  // still crosses the room socket, renders a model and updates the HUD.
  for(const id of ladder.slice(0,-1)){
    await page.waitForFunction(name=>document.querySelector('#nd-kit')?.textContent===name,arsenal[id].name)
    assert.equal(a.gear.id,id)
    Object.assign(b,{x:0,z:1.8,shield:0,hp:1,dead:0})
    a.yaw=0
    m.shoot(a)
    assert.equal(b.hp,0)
    if(a.stage<=3){
      const title=['','Eliminated','Double elimination','Triple elimination'][a.stage]
      await page.waitForFunction(name=>document.querySelector('#nd-kit')?.textContent===name,arsenal[ladder[a.stage]].name)
      assert.equal(await page.locator('.ndTaken span').textContent({timeout:3000}),title)
      assert.equal(await page.locator('.ndElimination').count(),1)
      await page.waitForTimeout(360)
      await photo('streak-'+a.stage)
    }
  }
  Object.assign(b,{x:0,z:2.2,shield:0,hp:100,dead:0})
  await page.waitForFunction(()=>document.querySelector('#nd-mag').textContent==='Katana')
  assert.equal(a.gear.id,katana)
  assert.equal(await page.locator('.ndElimination .ndTaken b').textContent(),'Raven')
  assert.match(await page.locator('.ndElimination .ndAward strong').textContent(),/\+45\s*XP/)
  await page.waitForTimeout(470)
  await photo('ready')
  await page.mouse.click(640,60)
  await page.waitForTimeout(740)
  assert.equal(m.phase,'live')
  assert.ok(a.z<-.4)
  b.z=a.z+1.8
  await page.mouse.click(640,630)
  await page.waitForSelector('#nd-pvp.finishing')
  assert.equal(await page.locator('.ndElimination').count(),1)
  assert.equal(await page.locator('.ndElimination .ndTaken b').textContent(),'Raven')
  assert.match(await page.locator('.ndElimination .ndAward path').getAttribute('d'),/^M5 39/)
  await page.waitForTimeout(130)
  await photo('slash')
  await page.waitForSelector('.nd-panel h2')
  assert.equal(m.win,a.id)
  assert.equal((await page.locator('.nd-panel h2').textContent()).trim(),'Victory')
  const profile=await page.evaluate(()=>JSON.parse(localStorage.getItem('nightdebt.multiplayer.v1')))
  assert.equal(profile.ladder,1)
  assert.equal(profile.kills,32)
  await photo('results')
  // A winning shot in ordinary PvP must also be visible before results.
  guest.close()
  await page.locator('[data-p=leave]').first().click()
  await click('mode-free');await click('host');await page.waitForSelector('[data-p=start]')
  const fresh=[...server.rooms.values()].find(r=>r.match.mode==='free')
  const duel=fresh.match
  guest=new WebSocket('ws://'+host+'/arena',{headers:{Origin:'http://'+host}})
  await once(guest,'open',{signal:AbortSignal.timeout(6000)})
  guest.send(JSON.stringify({type:'join',code:fresh.code,profile:{name:'Midnight'}}))
  await click('start');await page.waitForSelector('#nd-world')
  duel.time=3
  const [leader,rival]=duel.players
  Object.assign(leader,{x:0,z:0,shield:0,k:16})
  const frag=async()=>{
    Object.assign(rival,{x:0,z:2.5,shield:0,hp:1,dead:0,heal:4})
    // Let the room tick process the winning hit and broadcast its final frame.
    await page.mouse.move(640,630)
    await page.waitForTimeout(620)
    await page.mouse.click(640,630)
  }
  await frag()
  await page.waitForSelector('.ndElimination')
  await page.waitForSelector('.ndElimination',{state:'detached',timeout:3500})
  await page.waitForTimeout(1600)
  await frag()
  await page.waitForSelector('#nd-pvp.finishing')
  assert.equal(await page.locator('.ndTaken span').textContent(),'Eliminated')
  assert.equal(await page.locator('.ndTaken b').textContent(),'Midnight')
  await page.waitForTimeout(370)
  await photo('final-shot')
  await page.waitForSelector('.nd-panel h2')
  assert.equal(duel.win,leader.id)
  assert.equal((await page.locator('.nd-panel h2').textContent()).trim(),'Victory')
  assert.deepEqual(errors,[])
  console.log('Gun Game passed in Chrome. Practice, 31 room weapons, streaks, missed lunge, final strike, victory and rewards. Free for All passed notification cleanup, streak reset and winning shot.')
}finally{
  guest?.close()
  await browser.close();server.close();http.close();await vite.close()
}
