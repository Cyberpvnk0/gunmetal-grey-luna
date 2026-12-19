import {crew} from './frequency.js'
import {objective} from './campaign.js'
import {rideHud} from './ride-view.js'
import {gunPath} from './arsenal.js'
const node=id=>document.getElementById(id)
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
function waypoint(v,c,t,label,color,goal=false){
 const p=v.project(t,t.actor?2.37:1.55)
 const x=clamp(p.x,52,v.w-52),y=clamp(p.y,56,v.h-89)
 const out=x!==p.x||y!==p.y
 if(!goal&&out)return
 c.save()
 c.translate(x,y)
 c.font='600 12px "IBM Plex Mono",monospace'
 c.textAlign='center';c.textBaseline='middle'
 const w=c.measureText(label).width+21
 c.fillStyle='#080c18e8'
 c.fillRect(-w/2,-13,w,24)
 c.fillStyle=color;c.fillRect(-w/2,-13,2,24)
 c.fillText(label,0,0)
 if(goal){
    c.rotate(out?Math.atan2(p.y-y,p.x-x)-Math.PI/2:0)
    c.beginPath();c.moveTo(-5,14);c.lineTo(5,14);c.lineTo(0,20);c.fill()
 }
 c.restore()
}

// Cache each silhouette once. The regular labels disappear near the screen
// edges, but the top of the locker is already visible at the entrance.
const deliveries=new Map()
function lockerDrop(v,c,t,id,time){
 const p=v.project(t,1.55)
 if(p.x<0||p.x>v.w||p.y<0||p.y>v.h)return
 if(!deliveries.has(id))deliveries.set(id,new Path2D(gunPath(id)))
 const x=Math.round(clamp(p.x,25,v.w-25))
 const y=Math.max(v.w/v.h>=1.7?20:17,Math.round(p.y)-33)
 c.save()
 c.translate(x,y)
 c.beginPath()
 c.moveTo(-21,-11);c.lineTo(16,-11);c.lineTo(21,-6)
 c.lineTo(21,10);c.lineTo(4,10);c.lineTo(0,14);c.lineTo(-4,10)
 c.lineTo(-21,10);c.closePath()
 c.shadowColor='#050713';c.shadowBlur=6
 c.fillStyle='#ffc667';c.fill()
 c.shadowBlur=0;c.lineWidth=1.5;c.strokeStyle='#110f1a';c.stroke()
 c.fillStyle='#141122'
 c.save()
 c.translate(-14,-7);c.scale(.28,.28)
 c.fill(deliveries.get(id),'evenodd')
 c.restore()
 c.translate(18,-8)
 c.beginPath();c.moveTo(0,-7)
 for(let i=0;i<4;i++){
   c.quadraticCurveTo(1,-1,7,0);c.rotate(Math.PI/2)
 }
 c.lineWidth=2.6;c.lineJoin='round';c.strokeStyle='#141122';c.stroke()
 c.shadowColor='#ffc667';c.shadowBlur=4+2*Math.sin(time*2.6)
 c.fillStyle='#fff7d2';c.fill()
 c.restore()
}
export function storyHud(g,v,c){
 const q=g.story
 if(!q)return
 const left=Math.max(q.coverUntil||0,q.supportUntil||0)-q.elapsed
 const label=q.ride?rideHud(g,v,c):objective(q,g)+(q.reception?'  ·  Under cover':left>0?'  /  '+q.support+(q.coverUntil>q.elapsed?' '+left.toFixed(1)+'s':''):'')
 if(node('mission').textContent!==label)node('mission').textContent=label
 const signal=node('onair')
 const line=q.messageTime>g.real?q.radio:''
 if(signal.dataset.line!==line){
   signal.dataset.line=line
   signal.replaceChildren()
   if(line){
     const [who,words]=line.split('|'),person=crew[who]
     signal.style.setProperty('--voice',person[2])
     const title=document.createElement('b')
     title.textContent=person[0];signal.append(title,document.createTextNode(words))
   }
 }
 if(g.party&&!q.hub)for(const ally of g.party)if(ally.downed&&ally!==g.hero){
    waypoint(v,c,ally,'REVIVE  ·  '+ally.name.toUpperCase(),'#ff7884',true)
 }
 if(q.hub){
   const item=q.save.newGuns?.at(-1)
   for(const t of q.terminals){
     const fresh=t.key==='locker'&&item!=null
     waypoint(v,c,t,t.label.toUpperCase(),fresh?'#ffcd73':crew[t.key]?.[2]||'#86ffea')
     if(fresh)lockerDrop(v,c,t,item,g.real)
   }
 }else{
   if(q.tape)waypoint(v,c,q.tape,'INTEL','#ffcd73')
   if(!q.target&&q.chief&&!q.chief.dead&&!q.chief.posted)waypoint(v,c,q.chief,q.chief.duel.name.toUpperCase(),'#ffc781',true)
   else if(q.target&&q.target.action!=='hunt'&&!(q.target.action==='stand'&&q.link>=1))waypoint(v,c,q.target,q.prologue?'HALE':'0'+(q.index+1)+' / 0'+q.tasks.length,'#80fff3',true)
   else if(q.room&&g.kills===g.foes.length)waypoint(v,c,g.map.exit,q.room.place.toUpperCase(),'#ffd289',true)
   else if(!q.target&&(q.m.approach||q.destination&&g.kills===g.foes.length))waypoint(v,c,g.map.exit,(q.m.approach&&q.save.side<0?'EXTRACT':q.destination.toUpperCase()),'#80fff3',true)
   if(q.tune!=null||q.link>0){
     const w=Math.min(313,v.w*.33),x=(v.w-w)*.5,y=v.h*.64
     c.save()
     c.fillStyle=g.real<q.miss?'#ee2739':'#050617ea';c.fillRect(x-4,y-4,w+8,21)
     const gap=g.easy?.26:.17
     c.fillStyle=q.target?.action==='bid'?'#ffc564':'#4af0db'
     if(q.tune!=null){
       c.fillRect(x+(.5-gap)*w,y,gap*2*w,13)
       c.fillStyle='white';c.fillRect(x+w*q.tune-2,y-5,4,23)
     }else c.fillRect(x,y,w*q.link,13)
     c.restore()
   }
 }
}
