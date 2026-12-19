import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {mkdir} from 'node:fs/promises'
import {attachArena} from '../multiplayer/server.mjs'
import {createServer as dev} from 'vite'
const integrated=process.argv[2]==='--integration'
const base=integrated?null:process.argv[2]
const folder='../../work/night/'
await mkdir(folder,{recursive:true})
const scaffold=`<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:,"></head>
<body style="margin:0;background:#05081e;overflow:hidden"><canvas id="city" style="width:100vw;height:100vh"></canvas>
<div id="screen" style="display:none"></div><button style="position:fixed;top:0;left:0;z-index:5" data-act="multiplayer">Play</button>
<script type="module">
 import {openMultiplayer} from '/src/pvp.js'
 import {View} from '/src/view.js'
 import {cast} from '/src/actors.js'
 import {Effects} from '/src/fx.js'
 import {Sound} from '/src/sound.js'
 import '/src/ui.js'
 const v=new View(document.getElementById('city'))
 const fx=new Effects(v),figures=cast(v.scene),sound=new Sound(),settings={volume:.2,music:.1,sfx:.35,blood:true,shake:true}
 v.configure({quality:1})
 document.querySelector('button').onclick=e=>{e.target.hidden=true;sound.enable();openMultiplayer({v,fx,figures,sound,settings,exit(){}})}
</script></body></html>`
const vite=base?null:await dev({server:{middlewareMode:true,hmr:false},appType:integrated?'spa':'custom'})
const http=createServer((req,res)=>{
 if(integrated||req.url!=='/')return vite.middlewares(req,res)
 res.writeHead(200,{'Content-Type':'text/html'})
 res.end(scaffold)
})
const server=attachArena(http)
if(!base)await new Promise(r=>http.listen(0,'127.0.0.1',r))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
const errors=[]
const open=async(name,width=1280,height=720)=>{
 const p=await browser.newPage({viewport:{width,height}})
 p.setDefaultTimeout(30000)
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,500))})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
 p.on('websocket',ws=>ws.on('socketerror',e=>console.error(e)))
 await p.goto(base||'http://127.0.0.1:'+http.address().port+'/',{waitUntil:integrated||base?'domcontentloaded':'networkidle'})
 const tap=id=>p.locator('[data-p="'+id+'"]').first().click()
 await p.click('[data-act=multiplayer]')
 await p.waitForSelector('#nd-code')
 await tap('tab-profile')
 await p.fill('#nd-name',name)
 await p.fill('#nd-tag','NY')
 await tap('save')
 await tap('suit-1')
 await tap('card-1')
 await tap('tab-play')
 const shot=async(id)=>{await p.waitForTimeout(410);await p.screenshot({path:folder+'arena-'+id+'.png'})}
 return {p,tap,shot}
}
try{
 const {p,tap,shot}=await open('Long Island')
 await shot('ready')
 await tap('tab-gear');await tap('gun-8');await tap('mod-0');await shot('gear')
 await tap('tab-profile');await shot('profile')
 await tap('tab-goals');await shot('goals')
 await tap('tab-play');await tap('mode-zone');await p.selectOption('#nd-map','2');await tap('practice')
 await p.waitForSelector('#nd-world')
 await p.keyboard.down('w');await p.waitForTimeout(3500)
 await p.mouse.move(360,245);await p.mouse.down()
 await p.waitForFunction(()=>document.querySelector('#nd-mag').textContent.split(' ')[0]<28)
 await shot('fight')
 await p.mouse.up();await p.keyboard.up('w')
 await p.keyboard.press('Escape');await shot('score')
 await tap('leave')
 await tap('mode-teams')
 await p.uncheck('#nd-bots')
 await tap('host')
 await p.waitForSelector('[data-p=start]')
 const code=(await p.locator('.nd-panel h2').innerText()).split(/\s+/).at(-1)
 console.log('Host room',code)
 const guest=await open('Sunrise',960,640)
 await guest.p.fill('#nd-code',code);await guest.tap('join')
 await p.waitForFunction(()=>document.querySelector('.nd-roster')?.innerText.toLowerCase().includes('sunrise'))
 await tap('inspect-2')
 assert.equal(await p.locator('.nd-data').count(),1)
 await shot('room')
 await tap('start')
 await p.waitForSelector('#nd-world');await guest.p.waitForSelector('#nd-world')
 await p.waitForTimeout(3450)
 await p.keyboard.down('w')
 await guest.p.keyboard.down('s')
 await p.waitForTimeout(720)
 await p.keyboard.up('w');await guest.p.keyboard.up('s')
 await shot('duel')
 await guest.p.keyboard.press('Escape');await guest.tap('leave')
 await p.waitForSelector('[data-p=start]')
 await shot('ended')
 await tap('leave');await tap('exit')
 await p.waitForSelector('#nd-pvp',{state:'detached'})
 if(integrated||base)await p.waitForSelector('[data-act=multiplayer]')
 assert.deepEqual(errors,[])
 console.log('Multiplayer practice, live controls, customization, room join, two-client match, departure and return passed.')
}catch(e){
 for(const c of browser.contexts())for(const p of c.pages())console.log((await p.locator('body').innerText()).slice(0,360))
 throw e
}finally{
 await browser.close()
 server.close()
 http.close()
 await vite?.close()
}
