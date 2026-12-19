import {arsenal,gunPath} from './arsenal.js'
import {weaponBars} from './weapon-bars.js'
import {pvpStats} from './weapon-stats.js'
import {mountStudio} from './studio.js'
import {staminaMeter} from './stamina-hud.js'
import {hostedRooms} from './room-url.js'
import {modes,maps,standing,attachments,attachmentFor,pvpParts,cards,unlocked,outfits} from '../multiplayer/rules.mjs'
import {weapons,challenges,maxLevel,maxPrestige,ladder,katana} from '../multiplayer/rules.mjs'
export const number=n=>String(n).padStart(2,'0')
export const display=p=>(p.tag?'['+p.tag+'] ':'')+p.name
const ratio=p=>(p.kills/Math.max(1,p.deaths)).toFixed(2)
export const teamNames=['Cyan','Rose']
const icon=path=>`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="${path}"/></svg>`
const icons={
 teams:'M2 10 8 5h6v19l-6 4-6-4zm16-5h6l6 5v14l-6 4-6-4zM6 12h4m12 0h4',
 free:'M16 2v8m0 12v8M2 16h8m12 0h8M4 16a12 12 0 1 1 24 0 12 12 0 1 1-24 0zm9-3 6 6m-6 0 6-6',
 zone:'M4 9 16 2l12 7v14l-12 7-12-7zm5 3 7-4 7 4v8l-7 4-7-4zm7 4h1',
 ladder:'M3 13 16 4l13 9M3 20l13-9 13 9M3 27l13-9 13 9'
}
const tag=(p)=>`${p.prestige?'P'+p.prestige+' · ':''}LV ${number(standing(p.xp).level)}`
const block=(act,text,cls='',disabled=false)=>`<button data-p="${act}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`
const line=(label,val)=>`<div><small>${label}</small><b>${val}</b></div>`
const rule=(title)=>`<div class="nd-rule"><small>${title}</small></div>`
const playerCard=(p)=>`<div class="nd-card c${p.card}" style="--ink:${cards[p.card][1]};--tone:${cards[p.card][2]}">
 <div><small>${tag(p)}</small><strong>${display(p)}</strong></div>
 <div><small>Career K/D</small><strong>${ratio(p)}</strong></div></div>`
function rank(p){
 const r=standing(p.xp),max=r.level===maxLevel
 return `<div class="nd-rank"><small>${tag(p)} &nbsp; · &nbsp; ${max?'Max rank':r.progress+' / '+r.needed+' XP'}</small>
 <i><i style="width:${max?100:100*r.progress/r.needed}%"></i></i></div>`
}
const gear=id=>`<svg viewBox="0 0 100 48" fill="currentColor" aria-hidden="true"><path d="${gunPath(id)}"/></svg>`
function setup(s){
 const m=modes[s.mode]
 return `<h2>Find a fight</h2>
 <div class="nd-grid nd-modes">${Object.entries(modes).map(([k,r])=>block('mode-'+k,icon(icons[k])+'<b>'+r.label+'</b>',s.mode===k?'on':'')).join('')}</div>
 <p>${m.description}</p>
 <div class="nd-pickers"><label><small>Arena</small><select id="nd-map">${maps.map(({name,district},i)=>`<option value="${i}" ${i===s.map?'selected':''}>${name} · ${district}</option>`).join('')}</select></label>
 <label class="nd-check"><input id="nd-bots" type="checkbox" ${s.bots?'checked':''}> Room bots</label>
 <label class="nd-skill"><small>Solo difficulty</small><select id="nd-skill">${['rookie','regular','veteran'].map(key=>`<option value="${key}" ${s.skill===key?'selected':''}>${key[0].toUpperCase()+key.slice(1)}</option>`).join('')}</select></label></div>
 <div class="nd-row">${block('host','Host room &nbsp; →','nd-primary')}${block('practice','Solo vs bots','nd-alt')}</div>
 ${rule('Join a room')}
 <div class="nd-row"><input id="nd-code" maxlength="5" placeholder="Room code" aria-label="Room code" autocapitalize="characters" autocomplete="off">${block('join','Join','nd-alt')}</div>
 <p>${hostedRooms()?'Up to eight players. Share this link and the five-character code. Rooms are temporary. The game automatically retries if it can’t find the room.':'Use the same game server and enter the host’s five-character code. Up to eight players. Solo practice always fills with bots.'}</p>`
}
function armory(s){
 const p=s.user,l=standing(p.xp).level
 // Locked choices are still reachable by keyboard for comparison.
 const choice=(key,html,on,rank)=>`<button data-p="${key}" class="${on?'on':''}" aria-pressed="${on}"
   ${l<rank?'aria-disabled="true"':''}>${html}</button>`
 return `<div class="nd-readout">
 <div class="nd-bench-title"><h2>Loadout</h2><small>Equipped &nbsp; / &nbsp; <span>${arsenal[p.gun].name}</span></small></div>
 <div class="nd-spec">
   <div class="nd-preview"></div>
   <div class="nd-spec-data" aria-live="polite"></div>
 </div></div>
 <div class="nd-bench">
 ${rule('Attachments · '+p.mods.length+' / 2')}
 <div class="nd-grid nd-mods">${attachments.map((_,i)=>{
   const m=attachmentFor(p.gun,i)
   return choice('mod-'+i,`<b>${m.name}</b><small>${l<m.rank?'LV '+number(m.rank)+' · ':''}${m.copy}</small>`,p.mods.includes(i),m.rank)
 }).join('')}</div>
 ${rule('Weapons · '+weapons.filter(w=>w.rank<=l).length+' / '+weapons.length+' unlocked')}
 <div class="nd-grid nd-guns">${weapons.slice().sort((a,b)=>a.rank-b.rank).map(w=>choice('gun-'+w.id,gear(w.id)+'<div><b>'+arsenal[w.id].name+'</b><small>'+(l<w.rank?'LV '+number(w.rank):arsenal[w.id].type)+'</small></div>',w.id===p.gun,w.rank)).join('')}</div>
 <p>Attachments follow your loadout. Gun Game gives everyone the same 31 guns and a katana, with attachments disabled.</p></div>`
}

// Mount the model only when the inspected weapon changes. Attachment
// previews leave its rotation and the saved loadout alone.
export function mountArmory(root,p){
 const list=root.querySelector('.nd-bench'),model=root.querySelector('.nd-preview'),stats=root.querySelector('.nd-spec-data')
 const fitted=pvpStats(p.gun,p.mods),stock=pvpStats(p.gun)
 let current,inspected
 function preview(button){
   if(inspected===button)return
   inspected?.classList.remove('inspecting')
   inspected=button
   const [type,index]=button?.dataset.p.split('-')||[],i=Number(index)
   const gun=type==='gun'&&i!==p.gun,mod=type==='mod'&&!p.mods.includes(i)&&p.mods.length<2
   const id=gun?i:p.gun,item=arsenal[id],compare=gun||mod
   const mods=mod?[...p.mods,i]:p.mods,parts=pvpParts(id,mods)
   const proposed=compare?pvpStats(id,mods):fitted
   if(compare)button.classList.add('inspecting')
   const key=id+':'+parts
   if(key!==current){
     current=key
     model.innerHTML=`<div class="lockerStudio"><canvas class="lockerDisplay" tabindex="0"
      data-preview="${id}" data-parts="${parts}" aria-label="${item.name} 3D preview. Drag or use arrow keys to rotate. Press Home to reset."
      title="Drag to rotate · Double-click to reset"></canvas></div>
      <div><small>${item.type}</small><b>${item.name}</b></div>`
     mountStudio(model)
   }
   const label=mod?'+ '+attachmentFor(id,i).name:gun?'Preview':'Equipped'
   const status=compare&&button.ariaDisabled==='true'?' · Locked':''
   const reference=compare?arsenal[p.gun].name:p.mods.length?'Stock':''
   const speed=Math.round(100*(proposed.speed-1))
   stats.innerHTML=`<div class="nd-vs"><small>${label}${status}</small>${reference?'<small>vs. '+reference+'</small>':''}</div>
     ${weaponBars(proposed,compare?fitted:stock)}
     <div class="nd-guide"><span>Longer bars rank higher</span>${speed?'<span>+'+speed+'% move speed</span>':''}</div>`
 }
 for(const b of list.querySelectorAll('button')){
   // Keyboard navigation may move another button under a stationary cursor.
   // Only actual pointer movement should take over the preview from focus.
   b.onpointermove=()=>preview(b)
   b.onfocus=()=>preview(b)
 }
 list.onpointerleave=e=>{if(e.pointerType==='mouse')preview(null)}
 list.onfocusout=e=>{if(!list.contains(e.relatedTarget))preview(null)}
 preview(null)
}
function profilePage(s){
 const p=s.user,l=standing(p.xp).level
 return `<h2>Identity</h2><div class="nd-edit">
 <label><small>Callsign</small><input id="nd-name" value="${p.name}" maxlength="16" autocomplete="off"></label>
 <label><small>Clan tag</small><input id="nd-tag" value="${p.tag}" maxlength="4" autocomplete="off"></label>
 ${block('save','Save','nd-alt')}</div>
 <div class="nd-numbers">${line('Kills',p.kills)}${line('Deaths',p.deaths)}${line('Best streak',p.best)}${line('Wins',p.wins)}${line('Matches',p.matches)}</div>
 ${rule('Wardrobe')}
 <div class="nd-grid nd-mods">${outfits.map(([name,,,goal],i)=>block('suit-'+i,'<b>'+name+'</b><small>'+(unlocked(p,goal)?p.outfit===i?'Equipped':'Wear':challenges[goal][0])+'</small>',p.outfit===i?'on':'',!unlocked(p,goal))).join('')}</div>
 ${rule('Player card · '+cards[p.card][0])}
 <div class="nd-grid nd-mods">${cards.map(([name,c,d,goal],i)=>block('card-'+i,`<i style="background:linear-gradient(120deg,${c},${d})"></i><b>${name}</b>${!unlocked(p,goal)?'<small>'+challenges[goal][0]+'</small>':''}`,p.card===i?'on':'',!unlocked(p,goal))).join('')}</div>
 ${rule('Prestige · '+p.prestige+' / '+maxPrestige)}
 <p>At level ${maxLevel}, exchange your combat unlocks and XP for a prestige rank. Keep your career stats, outfits and cards. Room members see your card, level and stats.</p>
 ${block('prestige',p.prestige===maxPrestige?'Max prestige':s.confirm?'Confirm reset to level 1':'Prestige','nd-alt',l<maxLevel||p.prestige>=maxPrestige)}
 <p>Progress is saved in this browser. Practice and private matches both count.</p>`
}
function goals(s){
 return `<h2>Challenges</h2><p>Earn 45 XP per elimination, 6 per second on point, 100 for finishing and 150 for a win. Leave early and you keep your combat XP.</p>
 <div class="nd-goals">${challenges.map(([n,k,target,action,unlock],i)=>{
   const done=unlocked(s.user,i),v=Math.min(s.user[k],target)
   return `<div class="${done?'done':''}"><div><b>${n}</b><small>${target} ${action}</small></div><small>${done?'Unlocked':v+' / '+target} · ${unlock}</small>
   <i style="width:${100*v/target}%"></i></div>`
 }).join('')}</div>`
}
function roster(s,final){
 const info=s.info,team=modes[info.mode].team,stats=s.frame?.players||[]
 const rows=info.players.map(p=>({...p,score:stats.find(row=>row.id===p.id)}))
 const points=p=>p.score?.stage??p.score?.k??0
 rows.sort((a,b)=>team&&a.team!==b.team?a.team-b.team:points(b)-points(a))
 return `<div class="nd-roster">${rows.map(p=>`<div class="${p.id===s.id?'me':''}">
 <button class="nd-member" data-p="inspect-${p.id}" title="View career stats" aria-expanded="${s.inspect===p.id}">${playerCard(p.profile)}</button><small style="color:${team?(p.team?'#ff8194':'#71fff1'):'#e2dfed'}">${team?teamNames[p.team]+' · ':''}${p.bot?'Bot':p.id===info.host?'Host':'Player'}${p.id===s.id?' / You':''}</small>
 ${final?'<b>'+(info.mode==='ladder'?points(p)+' / '+ladder.length+' · ':'')+(p.score?.k||0)+' K &nbsp; '+(p.score?.d||0)+' D'+(info.mode==='zone'?' &nbsp; '+(p.score?.hold||0)+'s':'')+'</b>':''}</div>${s.inspect===p.id?`<div class="nd-data">${line('Kills',p.profile.kills)}${line('Deaths',p.profile.deaths)}${line('Best streak',p.profile.best)}${line('Wins',p.profile.wins)}${line('Matches',p.profile.matches)}</div>`:''}`).join('')}</div>`
}
function waiting(s){
 const info=s.info
 return `<h2>Room &nbsp; ${s.code}</h2>
 <p>${modes[info.mode].label} &nbsp; / &nbsp; ${maps[info.map].name} &nbsp; / &nbsp; ${info.bots?'Bot fill':'Players only'}</p>
 ${rule(info.players.length+(hostedRooms()?' / 8 · Share this code and the game link':' / 8 · Share this code with friends on the same host'))}
 ${roster(s,false)}
 <div class="nd-row">${info.host===s.id?block('start','Start match','nd-primary',!info.bots&&info.players.length<2):'<small>Waiting for host</small>'}${block('leave','Leave','nd-alt')}</div>
 <p>WASD to move · Shift to sprint · Space to slide · Mouse to aim · Hold left click to fire · R to reload · Tab for scores · Esc for menu</p>`
}
export function menu(s){
 const live=['waiting','final','connecting'].includes(s.tab)
 const body={play:setup,gear:armory,profile:profilePage,goals,waiting,final:results,connecting:()=>'<h2>Connecting…</h2>'+block('leave','Cancel','nd-alt')}
 return `<header>${block(live?'leave':'exit',live?'← Lobby':'← Main menu','nd-back')}
 <div class="nd-tabs">${live?'<small>Gunmetal Grey &nbsp; / &nbsp; Multiplayer</small>':['Play','Loadout','Profile','Challenges'].map((t,i)=>{
    const k=['play','gear','profile','goals'][i]
    return block('tab-'+k,t,k===s.tab?'on':'')
   }).join('')}</div>${rank(s.user)}</header>
 <div class="nd-columns"><div class="nd-panel${s.tab==='gear'?' nd-armory':''}">${body[s.tab](s)}</div>
 <div class="nd-player">${playerCard(s.user)}</div></div>
 <div id="nd-notice" role="status"></div>`
}
function results(s){
 const r=s.receipt
 return `<h2>${r.text}</h2><p>${modes[s.info.mode].label} · ${maps[s.info.map].name} · +${r.xp} XP${r.level?' · Level '+r.level:''}</p>
 ${r.unlock.length?'<p class="nd-new">Unlocked &nbsp; '+r.unlock.join(' · ')+'</p>':''}
 ${roster(s,true)}
 <div class="nd-row">${s.info.host===s.id?block('start','Rematch','nd-primary',!s.info.bots&&s.info.players.length<2):'<small>Waiting for host</small>'}${block('leave','Lobby','nd-alt')}</div>`
}
export function board(s,paused){
 return `<div class="nd-board"><small>${maps[s.info.map].name} · ${s.practice?'Practice · '+s.skill:'Room '+s.code} · ${paused?s.practice?'Paused':'Match continues':'Live scores'}</small>
 <h2>${modes[s.info.mode].label}</h2>${roster(s,true)}
 ${paused?'<div class="nd-row">'+block('resume','Resume','nd-primary')+block('leave','Leave match','nd-alt')+'</div>':''}</div>`
}
export function stageDisplay(stage){
 const next=ladder[stage+1]
 const caption=next==null?'One strike to win':'Next &nbsp; / &nbsp; '+(next===katana?'Katana':arsenal[next].name)
 const bars=ladder.map((_,i)=>`<i class="${i<stage?'won':i===stage?'live':''}"></i>`).join('')
 return `<div>${bars}</div><small>${caption}</small>`
}
export function hud(s){
 return `<canvas id="nd-world"></canvas>
 <div class="nd-top"><small>${modes[s.info.mode].label} &nbsp; / &nbsp; ${maps[s.info.map].name} &nbsp; · &nbsp; ${s.practice?'Practice':s.code}</small>
 <div id="nd-score"></div><small id="nd-point"></small>${s.info.mode==='ladder'?'<div id="nd-stage"></div>':''}</div>
 <div id="nd-food"></div>
 <div class="nd-bottom"><div><small id="nd-side"></small><b id="nd-hp"></b><small id="nd-slide"></small>${staminaMeter('nd-stamina')}</div>
 <div><small id="nd-kit"></small><b id="nd-mag"></b><small id="nd-reload"></small></div></div>
 <div id="nd-call"></div><div id="nd-sheet"></div>`
}
