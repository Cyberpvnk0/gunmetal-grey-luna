import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {newCampaign,complete} from '../src/campaign.js'
import {shopIds,price} from '../src/story-cash.js'

// Use a new browser profile and seed it once. Reload checks read the game's
// local save, with no development hooks or subsequent writes by the test.
const url=process.argv[2]||'http://127.0.0.1:5188/'
const dir='../../work/night/'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const press=k=>page.keyboard.press(k)
const button=k=>page.locator('[data-act="fm-'+k+'"]')
const click=k=>button(k).click()
const record=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('nightdebt.nyc.v1')).save.campaign)
const shop='.storyLocker.shopping'
const screen=page.locator('canvas.lockerDisplay')
const picture=async name=>{
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(350)
  await page.screenshot({path:dir+name+'.png'})
}
async function resume(){
  await page.click('[data-act=campaign]')
  await page.waitForSelector('body.play')
}
// Read from the same 2D surface the player sees. A blank canvas, a CSS
// transformation or a label change alone cannot satisfy the drag check.
function pixels(canvas){
  const ctx=canvas.getContext('2d')
  if(!ctx||!canvas.width||!canvas.height)return 0
  const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data
  let hash=0,first=-1,varied=false
  for(let i=0;i<rgba.length;i+=16){
    const pixel=rgba[i]+(rgba[i+1]<<8)+(rgba[i+2]<<16)+rgba[i+3]
    if(first===-1)first=pixel
    if(pixel!==first)varied=true
    hash=Math.imul(hash^pixel,16777619)
  }
  return varied?hash:0
}
async function rotate(){
  await screen.waitFor()
  await screen.scrollIntoViewIfNeeded()
  await page.waitForTimeout(260)
  const {x,y,width,height}=await screen.boundingBox()
  const before=await screen.evaluate(pixels)
  assert.ok(before,'The inspection canvas should contain a rendered model')
  await page.mouse.move(x+width*.4,y+height*.48)
  await page.mouse.down()
  await page.mouse.move(x+width*.73,y+height*.61,{steps:10})
  await page.mouse.up()
  await page.waitForTimeout(220)
  const after=await screen.evaluate(pixels)
  assert.ok(after&&after!==before,'Drag should change the rendered model')
}
try{
  const save=newCampaign('normal')
  for(let i=0;i<4;i++)complete(save,0)
  Object.assign(save,{arrived:true,kit:[0,7,9],gun:7,newGuns:[]})
  const target=shopIds.find(id=>price(id)>=1200&&price(id)<=save.cash)
  const expensive=shopIds.at(-1)
  assert.ok(target!=null&&price(expensive)>save.cash)
  await page.addInitScript(campaign=>{
    if(!localStorage.getItem('nightdebt.nyc.v1'))localStorage.setItem('nightdebt.nyc.v1',
      JSON.stringify({settings:{quality:2,volume:.12},save:{guns:[0],at:0,campaign}}))
  },save)
  if(new URL(url).port==='5188')await page.routeWebSocket(/.*/,()=>{})
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await resume()
  await press('KeyI')
  await page.waitForSelector('.storyLocker:not(.shopping)')
  await rotate()
  await click('shop-open')
  await page.waitForSelector(shop)
  await click('inspect'+expensive)
  await button('buy'+expensive).waitFor()
  assert.ok(await button('buy'+expensive).isDisabled(),'Unaffordable item must be disabled')
  assert.equal((await record()).cash,save.cash)
  await click('collection')
  await page.waitForSelector('.storyLocker:not(.shopping)')
  await press('Escape')
  await page.waitForSelector('body.play')
  await press('KeyB')
  await page.waitForSelector(shop)
  await click('inspect'+target)
  await button('buy'+target).waitFor()
  assert.ok(await button('buy'+target).isEnabled())
  await picture('shop-final')
  const thumbnails=page.locator('canvas.lockerGun:visible')
  assert.ok(await thumbnails.count()>=2)
  assert.ok(await thumbnails.first().evaluate(pixels),'Thumbnail must be rendered')
  await rotate()
  await page.setViewportSize({width:960,height:540})
  await picture('shop-small')
  await rotate()
  await click('buy'+target)
  await page.waitForFunction(id=>JSON.parse(localStorage.getItem('nightdebt.nyc.v1')).save.campaign.guns.includes(id),target)
  const purchased=await record()
  assert.equal(purchased.cash,save.cash-price(target))
  assert.deepEqual(purchased.guns,[...save.guns,target])
  assert.equal(purchased.gun,save.gun)
  assert.deepEqual(purchased.kit,save.kit)
  if(await page.locator(shop).count()&&!await button('equip'+target).isVisible())await click('collection')
  await click('equip'+target)
  const equipped=await record()
  assert.equal(equipped.gun,target)
  assert.deepEqual(equipped.kit,[0,target,9])
  assert.equal(equipped.cash,purchased.cash)
  await page.reload({waitUntil:'domcontentloaded'})
  await resume()
  await press('KeyI')
  await page.waitForSelector('.storyLocker:not(.shopping)')
  const restored=await record()
  for(const k of ['gun','guns','kit','cash'])assert.deepEqual(restored[k],equipped[k],k)
  assert.ok(await button('equip'+target).isVisible())
  assert.deepEqual(errors,[])
  console.log('Story locker and B shortcut, rendered thumbnails, drag rotation, affordability, purchase, explicit equip and reload passed at 1280×720 and 960×540.')
}catch(error){
  await page.screenshot({path:dir+'shop-failure.png'}).catch(()=>{})
  throw error
}finally{await browser.close()}
