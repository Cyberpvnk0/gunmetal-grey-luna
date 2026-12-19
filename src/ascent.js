import {classes,roleOf,starter,operators,skins,routes,dayKey,weekKey,challenges,freshProfile,careerLevel,needLevel,rewardProfile,races} from './ascent-data.js'
import {buffs,newRun} from './run.js'
import {runGear} from './melee.js'
import {recipes} from './ascent-cards.js'
import './ascent.css'
const makeKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('')
const button=(id,label,active=false,disabled=false)=>'<button data-act="asc-'+id+'" class="'+(active?'on':'')+'" '+(disabled?'disabled':'')+'>'+label+'</button>'
const bar=(v,m)=>'<em><i style="width:'+Math.min(100,v/m*100)+'%"></i></em>'
const safe=s=>String(s).replace(/[^a-zA-Z0-9 _-]/g,'')
const hex=n=>'#'+Number(n||0).toString(16).padStart(6,'0')
const views=['All time','Weekly','Co-op','My operator','Following','Kills','Score','Fastest 50','Clean floors','Live']
const store='bt.ascent.1'
const classMeta={
 Gunner:{tag:'Ballistic Specialist',accent:'#ff4659',rgb:'255,70,89',loop:'Firearms · Focus',vital:'Balanced HP & Sprint'},
 Mage:{tag:'Exosuit Arcanist',accent:'#56e8ff',rgb:'86,232,255',loop:'Manual Cast · Energy',vital:'High HP & Regenerating Shield'},
 Weaver:{tag:'Blade Duelist',accent:'#68ffbe',rgb:'104,255,190',loop:'4-Stage Combo · Guard',vital:'Fastest Mobility · Close Range'}
}
const routeMeta=[
 {name:'Normal',tag:'1× Baseline',desc:'Standard squads & pacing'},
 {name:'Hard',tag:'1.4× Challenge',desc:'Reinforced squads · faster elites · 1.35× loot'},
 {name:'Nightmare',tag:'4× Challenge',desc:'Relentless elites from F1 · scarce stims · 1.85× loot'}
]
const modeChoices=[
 ['casual','Solo','Offline-ready standard run'],
 ['ranked','Ranked','Leaderboard ascent'],
 ['crew','Co-op','Squad ascent room']
]
export function ascent({screen,game,show,save,enterRun,co,mode}){
 let data={}
 try{data=JSON.parse(localStorage.getItem(store))||{}}catch{}
 let {key=makeKey(),profile=freshProfile(),op=0,skin=0,friends=[],id='',offline=freshProfile()}=data
 let tab='Class',type='casual',selectedRole=operators[op]?.role||'Gunner',selectedRoute=0
 let peek=op,filter=0,online=false,rows=[],message='',busy=false,selected='',queue=Promise.resolve()
 function persist(){try{localStorage.setItem(store,JSON.stringify({key,profile,offline,op,skin,friends,id}))}catch{}}
 persist()
 const api=async(action,body={})=>{
   const resp=await fetch('/api/ascent',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,key,...body}),signal:AbortSignal.timeout(6500)})
   if(!resp.ok)throw Error('Offline')
   return resp.json()
 }
 const current=()=>online?profile:offline
 const level=()=>careerLevel(current().xp)
 const unlock=i=>skins[i][1]<=level()||i===7&&current().medals.includes(100)
 const rosterFor=role=>operators.filter(o=>o.role===role).sort((a,b)=>a.level-b.level)
 const defaultOpFor=role=>{
   const lv=level(),list=rosterFor(role)
   if(operators[op]?.role===role&&operators[op].level<=lv)return op
   return (list.find(o=>o.level<=lv)||list[0]).id
 }
 function accept(res){profile=res.profile;id=res.id;online=true;persist()}
 async function sync(){
   await queue
   try{accept(await api('read'))}catch{online=false}
   if(mode()==='ascent'&&(tab==='Class'||tab==='Character'))draw()
 }
 function report(g,cleared){
   if(g.reported)return
   g.reported=true
   const r=g.run,m=g.metric,floor=r.floor,seconds=Math.round(g.real)
   const result={floor,seconds,kills:g.kills,score:g.score,clears:+cleared,runs:+(floor===1),melee:m.melee,bosses:m.bosses,elemental:m.elemental,dry:+(!m.stims&&cleared),clean:+(!g.tookHit&&cleared)}
   r.duration=(r.duration||0)+seconds
   const build=[...g.guns.map(i=>runGear[i].name),...Object.keys(r.buffs).map(k=>buffs[k].name)]
   const local={...result,floor:floor-1+result.clears}
   g.accountGain=rewardProfile(r.ticket?profile:offline,local)
   persist()
   if(r.ticket)queue=queue.then(async()=>{
     try{accept(await api('report',{ticket:r.ticket,result,build}))}
     catch{online=false;message='Server did not confirm this result. Check your connection.'}
   })
 }
 async function start(override={}){
   if(busy)return
   busy=true;message=''
   const runOp=override.operator??op
   const runSkin=override.skin??skin
   const runRoute=override.route??selectedRoute
   const runMode=override.mode??type
   const options={mode:runMode,operator:runOp,skin:runSkin}
   let seed,ticket
   if(mode()==='ascent')draw()
   if(runMode==='ranked'){
     try{
       await queue
       const res=await api('start',options)
       accept(res);seed=res.seed;ticket=res.ticket
     }catch{
       online=false
       // Fall back gracefully to local run when offline so Begin Run never dead-ends.
     }
   }
   busy=false
   if(mode()!=='ascent'&&mode()!=='coop'&&!override.direct)return
   const first=starter(options)
   enterRun({...newRun(seed),...options,route:runRoute,ticket,guns:[first],owned:[first],equipped:first})
 }
 function open(target='Class'){
   tab=target
   selectedRole=operators[op]?.role||'Gunner'
   peek=op
   message=''
   show('ascent')
   if(target==='Rankings')refresh()
   else sync()
 }
 function previewOperator(idToShow){
   const hero=game().hero
   if(!hero)return
   hero.gun=starter({operator:idToShow})
   hero.bladeKind=runGear[hero.gun].melee
   hero.operator=idToShow
   hero.skin=skin
   hero.yaw=1.12
 }
 function board(){
   const day=dayKey(),metric=['floor','floor','floor','floor','floor','kills','score','seconds','clean','at'][filter]
   const seen=new Set(),list=rows.filter(o=>o.mode===(filter===2?'crew':'ranked')&&
     (filter!==1||o.week===weekKey(day))&&(filter!==3||o.operator===op)&&
     (filter!==4||friends.includes(o.id)||o.id===id)&&(filter!==7||o.floor===50))
     .sort((a,b)=>(filter===7?1:-1)*(a[metric]-b[metric])||b.at-a.at).filter(o=>{
      if(seen.has(o.id))return false
      seen.add(o.id);return filter!==9||o.live&&o.at>Date.now()-600000
     })
   return '<div class="tabs">'+views.map((s,i)=>button('filter-'+i,s,i===filter)).join('')+'</div><p>Updates every 5 seconds · Select a result for the build</p>'+
    (list.map((o,i)=>'<div class="result">'+button('row-'+o.id,'<b>'+String(i+1).padStart(2,'0')+'</b> '+safe(o.name)+' · '+operators[o.operator].name+'<strong>Floor '+o.floor+' &nbsp; / &nbsp; '+(filter===7?o.seconds+'s':filter===6?o.score+' pts':filter===8?o.clean+' clean':o.kills+' kills')+'</strong>',o.id===id)+
     (o.id===selected?'<p>'+o.build.map(safe).join(' · ')+'</p>'+button('friend-'+o.id,friends.includes(o.id)?'Unfollow':'Follow'):'')+'</div>').join('')||'<p>No results yet</p>')
 }
 async function refresh(){
   if(tab!=='Rankings'||mode()!=='ascent'||document.hidden)return
   try{rows=(await api('board')).rows}catch{message='Leaderboard unavailable'}
   if(tab==='Rankings'&&mode()==='ascent'){const top=screen.scrollTop;draw();screen.scrollTop=top}
 }
 setInterval(refresh,5000)
 function stepper(step){
   return `<ol class="runSteps" aria-label="New run setup">
     <li class="${step===1?'active':'done'}"><button data-act="asc-tab-Class"><b>01</b> Select Class</button></li>
     <li class="${step===2?'active':step>2?'done':''}"><button data-act="asc-tab-Character" ${step<2?'disabled':''}><b>02</b> Select Character</button></li>
     <li class="${step===3?'active':''}"><span><b>03</b> Begin Run</span></li>
   </ol>`
 }
 function draw(){
   const p=current(),lv=level()
   if(operators[op].level>lv&&online)op=0
   if(!unlock(skin)&&online)skin=0
   if(!operators[peek]||operators[peek].role!==selectedRole&&tab==='Character')peek=defaultOpFor(selectedRole)
   const a=operators[peek],locked=a.level>lv
   previewOperator(peek)
   const rank='<div class="rank"><strong>Best &nbsp; '+p.best+' floors</strong>'+safe(p.name)+' &nbsp; / &nbsp; LV '+lv+' &nbsp; · &nbsp; '+(online?'Online':'Local')+bar(lv===100?1:p.xp-needLevel(lv),lv===100?1:needLevel(lv+1)-needLevel(lv))+'</div>'
   document.body.className=screen.className='ascent'

   if(tab==='Class'){
     const cards=['Gunner','Mage','Weaver'].map(role=>{
       const c=classes[role],m=classMeta[role],roster=rosterFor(role)
       const ready=roster.filter(o=>o.level<=lv).length
       const gear=runGear[c.start]?.name||''
       const active=selectedRole===role
       return `<button class="classCard ${active?'on':''}" data-act="asc-pickclass-${role}" data-preview-role="${role}" style="--accent:${m.accent};--rgb:${m.rgb}">
         <span class="classTag">${m.tag}</span>
         <strong class="className">${role}</strong>
         <p class="classDesc">${c.desc}</p>
         <span class="classQuote">“${c.quote}”</span>
         <span class="classSpecs">
           <span><b>RMB Ability</b>${c.skill}</span>
           <span><b>Combat Loop</b>${m.loop}</span>
           <span><b>Starter Gear</b>${gear}</span>
           <span><b>Operators</b>${ready} / ${roster.length} ready</span>
         </span>
         <span class="classAction">Choose ${role} →</span>
       </button>`
     }).join('')
     screen.innerHTML=`<section class="ascentBody wizard classStage">
       <header><small>New Run &nbsp; / &nbsp; Step 1 of 2</small>${button('exit','Esc &nbsp; Hub')}</header>
       ${stepper(1)}
       <h2>Select Class</h2>
       <p class="wizardLead">Choose your combat discipline. Each class features 100+ unique upgrades, bespoke weaponry, and a dedicated operator roster.</p>
       <div class="classDeck">${cards}</div>
       <div role="status">${message}</div>
     </section>`
     return
   }

   if(tab==='Character'){
     const m=classMeta[selectedRole],c=classes[selectedRole],roster=rosterFor(selectedRole)
     const charCards=roster.map(o=>{
       const isLocked=lv<o.level,isChosen=o.id===peek
       return `<button class="charCard ${isChosen?'on':''} ${isLocked?'locked':''}" data-act="asc-op-${o.id}" style="--coat:${hex(o.coat)};--trim:${hex(o.trim)};--accent:${m.accent};--rgb:${m.rgb}">
         <span class="charHead"><i class="swatch" aria-hidden="true"></i><small>${o.house}</small><em>${isLocked?'LV '+o.level:isChosen?'Selected':'Ready'}</em></span>
         <strong class="charName">${o.name}</strong>
         <span class="charPerk">${o.desc}</span>
       </button>`
     }).join('')
     const skinButtons=skins.map(([s,n],i)=>button('skin-'+i,s+(unlock(i)?'':i===7?' · F100':' · LV '+n),i===skin,!unlock(i))).join('')
     const diffButtons=routeMeta.map((r,i)=>`<button data-act="asc-route-${i}" class="diffBtn d${i} ${selectedRoute===i?'on':''}"><b>${r.name}</b><small>${r.tag}</small><span>${r.desc}</span></button>`).join('')
     const modeButtons=modeChoices.map(([k,label])=>button('mode-'+k,label,type===k)).join('')
     screen.innerHTML=`<section class="ascentBody wizard charStage" style="--accent:${m.accent};--rgb:${m.rgb}">
       <header><small>New Run &nbsp; / &nbsp; Step 2 of 2 &nbsp; · &nbsp; ${selectedRole}</small><div class="headActions">${button('tab-Class','← Change Class')}${button('exit','Esc &nbsp; Title')}</div></header>
       ${stepper(2)}
       <h2>Select Character</h2>
       <div class="charGrid">${charCards}</div>
       <div class="charDetail">
         <div>
           <h3>${a.name} <span>/ ${a.role} · ${a.house}</span></h3>
           <p>${a.desc} · <b>RMB · ${c.skill}</b> · Starter: <b>${runGear[c.start]?.name||''}</b></p>
         </div>
         <div class="skinRow"><small>Suit Finish</small><div class="tabs">${skinButtons}</div></div>
       </div>
       <div class="runSetup">
         <div class="setupBlock"><small>Difficulty</small><div class="diffRow">${diffButtons}</div></div>
         <div class="setupBlock"><small>Run Mode</small><div class="tabs">${modeButtons}</div></div>
       </div>
       <div role="status">${locked?'Reach career LV '+a.level+' to deploy '+a.name+'. Select an unlocked operator to begin.':message}</div>
       <footer class="wizardFoot">
         ${button('tab-Class','← Back to Class')}
         <button class="beginCta" data-act="asc-begin" ${locked||busy?'disabled':''}>${busy?'Deploying…':type==='crew'?'Open Co-op Room →':'Begin Run →'}</button>
       </footer>
     </section>`
     return
   }

   if(tab==='Replace'){
     screen.innerHTML=`<section class="ascentBody wide">
       <header><small>New Run &nbsp; / &nbsp; Confirm</small>${button('tab-Character','← Back')}</header>
       <h2>Replace Floor ${save.run.floor}?</h2>
       <p>Deploying <b>${operators[op].name}</b> (${selectedRole} · ${routes[selectedRoute][0]}) replaces your saved floor ${save.run.floor} checkpoint. Your career progress stays intact.</p>
       <div class="wizardFoot">${button('tab-Character','Cancel')}<button class="beginCta" data-act="asc-confirm">Confirm &amp; Begin Run →</button></div>
     </section>`
     return
   }

   if(tab==='Hub'){
     const cards=[['arsenal','Arsenal','Loadouts, gear and mods','01','--accent:#66ebe1;--rgb:102,235,225'],['asc-tab-Rankings','Rankings','Global floor leaderboard','02','--accent:#ffbe5c;--rgb:255,190,92'],['asc-tab-Contracts','Contracts','Daily and weekly challenges','03','--accent:#ff3a52;--rgb:255,58,82'],['asc-tab-Profile','Profile','Callsign, milestones and keys','04','--accent:#a48cff;--rgb:164,140,255']]
       .map(([act,name,desc,no,style])=>`<button class="hubCard" data-act="${act}" style="${style}"><span class="hubNo">${no}</span><b>${name}</b><small>${desc}</small><span class="hubGo">Open →</span></button>`).join('')
     const actions=save.run?`<button class="beginCta hubStart" data-act="asc-resume">Continue Run · Floor ${save.run.floor} →</button><button class="hubSecondary" data-act="asc-tab-Class">Start New Run</button>`:`<button class="beginCta hubStart" data-act="asc-tab-Class">Start New Run →</button>`
     screen.innerHTML=`<section class="ascentBody hub">
       <header><small>The Ascent &nbsp; / &nbsp; ${p.xp} XP</small>${button('exit','Esc &nbsp; Title')}</header>
       <div class="hubMain">
         <small class="hubKicker">Ascent Hub</small>
         <h2>Play</h2>
         ${rank}
         <div class="hubActions">${actions}</div>
       </div>
       <div class="hubCards">${cards}</div>
       <div role="status">${message}</div>
     </section>`
     return
   }
   let html=''
   if(tab==='Rankings')html=board()
   else if(tab==='Contracts')html=challenges().map(c=>'<article><small>'+(c.weekly?'Weekly':'Daily')+' +'+c.reward+' XP</small><b>'+c.name+'</b> · '+(p.challenges[c.key]||0)+' / '+c.goal+' '+({dry:'floors without stims',clean:'unhurt clears',elemental:'elemental eliminations',melee:'melee eliminations',kills:'kills',clears:'clears',bosses:'bosses'})[c.metric] +bar(p.challenges[c.key]||0,c.goal)+'</article>').join('')
   else if(tab==='Evolutions')html=recipes.map(r=>'<article><b>'+r.name+'</b> · '+r.desc+'<small>'+r.keys.map(k=>buffs[k]?.name||k).join(' + ')+'</small></article>').join('')
   else if(tab==='Threats')html=races.map(([f,n,t,place])=>'<article><small>Floor '+f+' · '+place+'</small><b>'+n+'</b> · '+t+'</article>').join('')
   else html='<h3>'+safe(p.name)+'</h3><p>'+p.kills+' kills · '+p.clears+' clears · '+p.bosses+' bosses · '+p.runs+' runs · '+Math.floor(p.seconds/60)+' min</p><p>Milestones &nbsp; '+(p.medals.join(' / ')||'Clear floor 10 to earn your first crest')+'</p><input maxlength="16" id="callsign" placeholder="Public name">'+button('name','Save name')+
     '<h3>Transfer profile</h3><p>Keep this key private. Anyone with it can use your profile. Save it before switching accounts. Run checkpoints stay on this device.</p>'+button('copy','Copy private key')+'<br><input type="password" autocomplete="off" id="privateKey" placeholder="Paste private key">'+button('import','Link profile')
   screen.innerHTML='<section class="ascentBody wide"><header><small>The Ascent &nbsp; / &nbsp; '+p.xp+' XP</small>'+button('exit','Esc &nbsp; Hub')+'</header><h2>'+tab+'</h2>'+rank+
    '<nav>'+['Rankings','Contracts','Evolutions','Threats','Profile'].map(t=>button('tab-'+t,t,t===tab)).join('')+'<button data-act="asc-tab-Class" class="startNav">New Run →</button></nav><div role="status">'+message+'</div>'+html+'</section>'
 }
 // Live 3D operator preview on hovering/focusing a class card during Step 1.
 screen.addEventListener('pointerover',e=>{
   if(mode()!=='ascent'||tab!=='Class')return
   const card=e.target.closest('[data-preview-role]')
   if(!card)return
   const role=card.dataset.previewRole
   if(role&&classes[role])previewOperator(defaultOpFor(role))
 })
 async function action(code){
   const [a,v]=code.split('-')
   if(busy)return
   message=''
   if(a==='exit'){
     if(tab==='Character'){tab='Class';return draw()}
     if(tab==='Replace'){tab='Character';return draw()}
     if(tab!=='Hub'){tab='Hub';screen.scrollTop=0;return draw()}
     game().hero.gun=0;game().hero.bladeKind=undefined;delete game().hero.operator;delete game().hero.skin;game().hero.yaw=2.18
     return show('title')
   }
   if(a==='resume')return enterRun(save.run)
   if(a==='pickclass'&&classes[v]){
     selectedRole=v
     op=defaultOpFor(v);peek=op
     tab='Character';screen.scrollTop=0
     persist();return draw()
   }
   if(a==='op'){
     peek=+v
     if(operators[peek]&&operators[peek].level<=level()){op=peek;selectedRole=operators[peek].role}
   }
   if(a==='skin'&&unlock(+v))skin=+v
   if(a==='route'){selectedRoute=Math.max(0,Math.min(2,+v))}
   if(a==='mode'){type=v}
   if(a==='tab'){
     tab=v;screen.scrollTop=0
     if(v==='Character'){peek=defaultOpFor(selectedRole);op=peek}
     if(v==='Rankings')refresh()
   }
   if(a==='filter')filter=+v
   if(a==='row')selected=selected===v?'':v
   if(a==='friend')friends=friends.includes(v)?friends.filter(x=>x!==v):friends.concat(v)
   if(a==='begin'||a==='confirm'){
     if(operators[peek]?.level>level()){message='Select an unlocked character to begin.';return draw()}
     op=peek
     if(save.run&&a!=='confirm'){tab='Replace';return draw()}
     if(type==='crew')return co.open(true)
     return start()
   }
   try{
     if(a==='name')accept(await api('name',{name:screen.querySelector('#callsign').value}))
     if(a==='copy'){await navigator.clipboard.writeText(key);message='Private key copied'}
     if(a==='import'){
        const k=screen.querySelector('#privateKey').value.trim()
        const res=await api('read',{key:k})
        if(!res.exists)throw Error()
        key=k;accept(res);message='Profile linked'
     }
   }catch{message='Unable to complete that request'}
   persist();if(mode()==='ascent')draw()
 }
 return {draw,action,open,start,report}
}
