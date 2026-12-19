import {progress} from './economy.js'
import './rewards.css'

const fmt=n=>n.toLocaleString('en-US')
const pad=n=>String(n).padStart(2,'0')
const pulse=(el,frames,duration)=>{
 for(const a of el.getAnimations())a.cancel()
 el.animate(frames,{duration,easing:'ease-out'})
}
export function rewardUI(g){
 const [cash,lv,points,bar,gain,rank]=['cash','lv','points','progress','gain','rankup'].map(k=>document.getElementById(k))
 let value=g.cash-g.inFlight,xp=g.xp,last=g.real,income=0,earned=0,till=0,hold=0,level=progress(xp).level
 function render(){
   const p=progress(Math.floor(xp))
   const full=hold>last,amt=full?p.needed:p.into
   cash.textContent='$'+fmt(Math.floor(value))
   lv.textContent='LV '+pad(level)
   points.textContent=level>=100?"MAX":fmt(amt)+' / '+fmt(p.needed)+' XP'
   bar.style.transform='scaleX('+(full||level>=100?1:(p.into+xp%1)/p.needed)+')'
 }
 render()
 return ()=>{
   const dt=Math.min(.12,g.real-last)
   last=g.real
   let payout=0,award=0
   for(const e of g.events){
     if(e.type==='death'&&e.xp)award+=e.xp
     if(e.type==='cash')payout+=e.cash
   }
   if(till&&last>till){income=earned=till=0;gain.textContent=''}
   if(payout||award){
     income+=payout;earned+=award;till=last+1.32
     gain.textContent=[income?'+$'+fmt(income):'',earned?'+'+fmt(earned)+' XP':''].filter(Boolean).join('  /  ')
     if(payout)pulse(cash,[{transform:'scale(1.075)',color:'#fffce9',textShadow:'0 0 7px #ffbc4788'},{}],235)
     if(award)pulse(bar.parentElement,[{boxShadow:'0 0 17px #1deee6',filter:'brightness(2.2)'},{}],440)
   }
   const due=g.cash-g.inFlight
   if(last<hold)return
   if(value===due&&xp===g.xp&&!hold)return
   if(hold){xp=Math.ceil(xp);hold=0}
   value=Math.min(due,value+Math.max(42,(due-value)*17)*dt)
   if(xp<g.xp){
     const p=progress(Math.floor(xp)),edge=Math.floor(xp)-p.into+p.needed
     xp=Math.min(g.xp,xp+Math.max(22,(g.xp-xp)*10)*dt)
     if(level<100&&xp>=edge){
       xp=edge-.001;hold=last+.155
       level++
       rank.textContent='LEVEL UP   /   '+pad(level)
       pulse(rank,[{opacity:0,transform:'translateX(22px) scale(.92)'},{opacity:1,transform:'translateX(-5px)',offset:.09},{opacity:1,transform:'none',offset:.78},{opacity:0,transform:'translateY(-7px)'}],1660)
       pulse(lv,[{color:'white',transform:'scale(1.35)',textShadow:'0 0 12px cyan'},{}],500)
       pulse(bar.parentElement,[{background:'#fff',boxShadow:'0 0 20px 4px #64ffe4',filter:'brightness(4)'},{}],610)
     }
   }
   render()
 }
}
