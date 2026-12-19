import './weapon-bars.css'

const short=n=>Number(n.toFixed(1))
const damage=(n,w)=>short(n)+(w.count>1?'×'+w.count:'')
const degrees=w=>w.cone*180/Math.PI
// Literal values, with longer bars for better performance. Curves keep
// compact weapons legible alongside much larger ones.
const metrics=[
  ['damage','Damage',w=>w.power*w.count/(w.power*w.count+53),w=>damage(w.power,w),
    w=>'Base damage '+damage(w.basePower,w)+(w.count>1?' per spread':' per hit')+'. Excludes temporary bonuses.'],
  ['rate','Fire rate',w=>w.rate/(w.rate+10),w=>Math.round(60*w.rate)+' RPM',()=> 'Rounds per minute while firing.'],
  ['accuracy','Accuracy',w=>1/(1+degrees(w)/5),w=>degrees(w).toFixed(2)+'°',()=> 'Full spread angle at rest. A smaller angle is more accurate.'],
  ['handling','Handling',w=>(.44-w.handling)/.36,w=>Math.round(w.handling*1000)+' ms',()=> 'Time to regain full accuracy after firing. Shorter is faster.'],
  ['reload','Reload',w=>(2.3-w.load)/2,w=>w.load.toFixed(2)+' s',()=> 'Seconds to reload. Shorter is faster.'],
  ['capacity','Capacity',w=>w.cap/(w.cap+24),w=>w.cap,()=> 'Rounds per magazine.'],
  ['penetration','Penetration',w=>w.penetration,w=>Math.round(w.penetration*100)+'%',w=>w.penetration?'Chance to pass through the first enemy before coating effects.':'Shots stop at the first player in PvP.']
]
const width=n=>n===0?'0%':Math.max(3,Math.min(100,n*100)).toFixed(2)+'%'
export function weaponBars(w,ref){
  if(w.melee||w.cast){
    const rows=a=>[['Damage',short(a.power),a.power/(a.power+90)],['Speed',a.rate.toFixed(1)+'/s',a.rate/9],
      ['Reach',a.reach.toFixed(2)+' m',a.reach/(a.cast?20:5)],a.cast?['Field',short(a.area)+' m',a.area/7]:['Sweep',Math.round(a.arc*180/Math.PI)+'°',a.arc/5],
      ['Equip',Math.round(a.handling*600)+' ms',1-a.handling*4],a.cast?['Impact',Math.round(a.impact*100)+'%',a.impact]:['Combo','×3',1]]
    const base=ref&&(ref.cast||ref.melee)?rows(ref):rows(w)
    return '<span class="weaponBars" data-weapon="'+w.id+'">'+rows(w).map(([label,val,n],i)=>{
      const [,old,score]=base[i],change=n>score?' up':n<score?' down':''
      return `<span class="weaponMetric${change}" style="--wb-fill:${width(n)};--wb-ref:${width(score)}"><span class="wbLine"><span>${label}</span><span class="wbValue" data-wb-ref="${old}">${val}</span></span><span class="wbBar"></span></span>`
    }).join('')+'</span>'
  }
  if(ref?.melee)ref=null
  const rows=metrics.map(([id,label,score,value,tip])=>{
    if(w.radius&&id==='accuracy'){
      id='radius';label='Blast radius'
      score=x=>x.radius/5;value=x=>x.radius.toFixed(2)+' m'
      tip=()=> 'Detonates at the cursor.'
    }
    const compare=id==='radius'||id==='accuracy'?!!w.radius===!!ref?.radius&&ref:ref
    const now=score(w),old=compare?score(compare):now,delta=now-old
    const change=Math.abs(delta)<1e-7?'':delta>0?' up':' down'
    const title=tip(w)+(change?' Compared with '+value(ref)+'.':'')
    const base=id==='damage'&&short(w.basePower)!==short(w.power)
      ?`<span class="wbBase"> · ${damage(w.basePower,w)} base</span>`:''
    return `<span class="weaponMetric${change}" data-stat="${id}" title="${title}"
      style="--wb-fill:${width(now)};--wb-ref:${width(old)}">
      <span class="wbLine"><span>${label}${base}</span><span class="wbValue" data-wb-ref="${value(compare||w)}">${value(w)}</span></span>
      <span class="wbBar" aria-hidden="true"></span></span>`
  }).join('')
  return `<span class="weaponBars" data-weapon="${w.id}">${rows}</span>`
}
