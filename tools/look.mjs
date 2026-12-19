import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--disable-background-timer-throttling']})
try{
 const page=await b.newPage({viewport:{width:1366,height:768}})
 page.on('pageerror',e=>console.error(e.message))
 page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,1200))})
 await page.goto('http://127.0.0.1:5188/')
 await page.waitForFunction(()=>window.preview,undefined,{timeout:30000})
 for(const a of process.argv.slice(2)){
   const [l,z,t]=a.split(',')
   console.log(a,await page.evaluate(([l,z,t])=>window.preview(+l,+z,!!t),[l,z,t]))
   await page.waitForTimeout(150)
   await page.screenshot({path:'../../work/night/view'+a+'.png'})
 }
}finally{await b.close()}
