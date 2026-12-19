import './cheat-menu.css'
import {
  cheatFlags,
  resetCheatFlags,
  setCash,
  addCash,
  setLevel,
  getWeaponsCatalog,
  unlockAllWeapons,
  equipCheatWeapon,
  setWeaponGrade,
  toggleWeaponPart,
  unlockAllUpgrades,
  setCardStacks,
  clearAllCards,
  maxClassCards,
  getCardsCatalog,
  refillHero,
  killAllEnemies,
  buildJumpToFloorRun,
  setRunDifficulty,
  switchRunOperator
} from './cheats.js'
import {progress,bank} from './economy.js'
import {runGear} from './melee.js'
import {operators,roleOf,routes} from './ascent-data.js'
import {modules} from './ascent-market.js'
import {offersFor,finishFloor,buffs} from './run.js'
import {deckSummary} from './deck.js'

const DISTRICTS=[
  'Canal Street',
  'Doyers Street',
  'Bleecker Hotel',
  'The Dining Room',
  'Kitchen & Alley',
  'The Velvet Club',
  'Penthouse Roof'
]
const TIER_NAMES=['Starter','Standard','Enhanced','Tactical','Prototype','Mythic']
const RARITY_ORDER=['all','active','common','uncommon','rare','epic','legendary','mythic']
const SPEED_OPTIONS=[1,1.25,1.5,2]

const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))

export function createCheatMenu({
  getGame,
  getMode,
  enterRun,
  show,
  store,
  syncHud,
  startTestRun,
  onOpenChange
}){
  const root=document.createElement('div')
  root.id='cheatOverlay'
  root.setAttribute('role','dialog')
  root.setAttribute('aria-modal','true')
  root.setAttribute('aria-label','Developer Console')
  root.hidden=true
  document.body.append(root)

  let open=false
  let tab='overview'
  let cardSearch=''
  let cardScope='class' // 'class' | 'all' | 'active'
  let cardRarity='all'
  let weaponSearch=''
  let weaponRoleFilter='compatible' // 'compatible' | 'all' | 'Gunner' | 'Mage' | 'Weaver'
  let expandedWeapon=null
  let toastText=''
  let toastTimer=0

  function notify(msg){
    toastText=msg
    clearTimeout(toastTimer)
    const el=root.querySelector('.cm-toast')
    if(el){
      el.textContent=msg
      el.classList.add('show')
    }
    toastTimer=setTimeout(()=>{
      toastText=''
      const t=root.querySelector('.cm-toast')
      if(t)t.classList.remove('show')
    },2600)
  }

  function refresh(preserveScroll=true){
    if(!open)return
    const main=root.querySelector('.cm-main')
    const scrollTop=preserveScroll&&main?main.scrollTop:0
    const activeEl=document.activeElement
    const focusSel=activeEl&&root.contains(activeEl)&&activeEl.dataset?.cmFocus
      ?`[data-cm-focus="${activeEl.dataset.cmFocus}"]`:null
    const selStart=activeEl&&typeof activeEl.selectionStart==='number'?activeEl.selectionStart:null

    root.innerHTML=render()

    const nextMain=root.querySelector('.cm-main')
    if(preserveScroll&&nextMain)nextMain.scrollTop=scrollTop
    if(focusSel){
      const target=root.querySelector(focusSel)
      if(target){
        target.focus({preventScroll:true})
        if(selStart!=null&&typeof target.setSelectionRange==='function'){
          target.setSelectionRange(selStart,selStart)
        }
      }
    }
  }

  function renderNoRun(){
    return `
      <div class="cm-empty">
        <h3>No Active Run</h3>
        <p>Start a test run right now with any class to unlock weapons, pick buff cards, set levels, jump to any floor, and test combat with God Mode.</p>
        <div class="cm-control-row">
          <button class="cm-btn primary" data-cm="launch:Weaver">Start Weaver Run</button>
          <button class="cm-btn primary" data-cm="launch:Gunner">Start Gunner Run</button>
          <button class="cm-btn primary" data-cm="launch:Mage">Start Mage Run</button>
        </div>
      </div>`
  }

  function renderOverview(g){
    const r=g.run
    const lv=progress(g.xp).level
    const aliveFoes=(g.foes||[]).filter(f=>!f.dead).length
    const routeIdx=r.route||0
    return `
      <section class="cm-section">
        <div class="cm-section-head">
          <h3 class="cm-section-title">Combat &amp; Survival</h3>
          <p class="cm-section-sub">Toggle invincibility, damage overrides, and movement speed.</p>
        </div>
        <div class="cm-grid-3">
          <button class="cm-toggle" data-cm="toggle:godMode" aria-pressed="${cheatFlags.godMode}">
            <span>God Mode (No Damage)</span>
            <span class="cm-toggle-state">${cheatFlags.godMode?'ON':'OFF'}</span>
          </button>
          <button class="cm-toggle" data-cm="toggle:oneHitKill" aria-pressed="${cheatFlags.oneHitKill}">
            <span>One-Hit Kill</span>
            <span class="cm-toggle-state">${cheatFlags.oneHitKill?'ON':'OFF'}</span>
          </button>
          <button class="cm-toggle" data-cm="toggle:infiniteResources" aria-pressed="${cheatFlags.infiniteResources}">
            <span>Infinite Ammo &amp; Stamina</span>
            <span class="cm-toggle-state">${cheatFlags.infiniteResources?'ON':'OFF'}</span>
          </button>
        </div>
        <div class="cm-control-row">
          <span class="cm-row-meta">Move Speed</span>
          <div class="cm-seg" role="group" aria-label="Movement speed multiplier">
            ${SPEED_OPTIONS.map(m=>`<button data-cm="speed:${m}" aria-pressed="${cheatFlags.speedMult===m}">${m}×</button>`).join('')}
          </div>
          <button class="cm-btn" data-cm="refill">Full Heal, Shield &amp; Ammo</button>
          <button class="cm-btn danger" data-cm="kill-all">Kill All Enemies (${aliveFoes})</button>
        </div>
      </section>

      <section class="cm-section">
        <div class="cm-section-head">
          <h3 class="cm-section-title">Progression &amp; Economy</h3>
          <p class="cm-section-sub">Adjust run cash, XP level, and quick unlock presets.</p>
        </div>
        <div class="cm-grid-2">
          <div>
            <div class="cm-side-heading">Cash · $${(g.cash||0).toLocaleString()}</div>
            <div class="cm-control-row">
              <button class="cm-btn" data-cm="cash-add:1000">+$1,000</button>
              <button class="cm-btn" data-cm="cash-add:10000">+$10,000</button>
              <button class="cm-btn" data-cm="cash-add:100000">+$100,000</button>
            </div>
            <div class="cm-control-row" style="margin-top:8px">
              <input class="cm-input cm-input-num" type="number" min="0" max="99999999" value="${g.cash||0}" id="cmCashInput" aria-label="Set exact cash">
              <button class="cm-btn primary" data-cm="cash-set">Set Cash</button>
            </div>
          </div>
          <div>
            <div class="cm-side-heading">Run Level · LV ${lv} / 100</div>
            <div class="cm-control-row">
              <button class="cm-btn" data-cm="level-set:${Math.min(100,lv+1)}">+1 LV</button>
              <button class="cm-btn" data-cm="level-set:${Math.min(100,lv+10)}">+10 LV</button>
              <button class="cm-btn" data-cm="level-set:50">LV 50</button>
              <button class="cm-btn" data-cm="level-set:100">LV 100</button>
            </div>
            <div class="cm-control-row" style="margin-top:8px">
              <input class="cm-input cm-input-num" type="number" min="1" max="100" value="${lv}" id="cmLevelInput" aria-label="Set exact level">
              <button class="cm-btn primary" data-cm="level-input">Set Level</button>
            </div>
          </div>
        </div>
        <div class="cm-control-row">
          <button class="cm-btn primary" data-cm="unlock-weapons:class">Unlock All Class Weapons</button>
          <button class="cm-btn primary" data-cm="unlock-weapons:all">Unlock All Weapons (All Classes)</button>
          <button class="cm-btn primary" data-cm="max-upgrades">Max All Upgrades (Grade 10 + Mods)</button>
        </div>
      </section>

      <section class="cm-section">
        <div class="cm-section-head">
          <h3 class="cm-section-title">Quick Floor Warp &amp; Build Deck</h3>
          <p class="cm-section-sub">Floor ${r.floor} · ${routes[routeIdx]?.[0]||'Normal'} · Deck ${deckSummary(r,buffs).used}/${deckSummary(r,buffs).capacity} slots · ${deckSummary(r,buffs).rerolls} rerolls.</p>
        </div>
        <div class="cm-control-row">
          ${[1,5,10,25,50,100,150].map(fl=>`<button class="cm-btn ${r.floor===fl?'active':''}" data-cm="floor-jump:${fl}">Floor ${fl}</button>`).join('')}
        </div>
        <div class="cm-control-row">
          <input class="cm-input cm-input-num" type="number" min="1" max="999" value="${r.floor}" id="cmFloorQuick" aria-label="Target floor number">
          <button class="cm-btn primary" data-cm="floor-quick-go">Jump to Floor</button>
          <button class="cm-btn" data-cm="add-rerolls:5">+5 Rerolls</button>
          <button class="cm-btn" data-cm="open-deck">Open Build Deck</button>
          <button class="cm-btn" data-cm="open-shop">Open Floor Shop</button>
          <button class="cm-btn" data-cm="open-draft">Open Card Draft</button>
        </div>
      </section>`
  }

  function renderWeapons(g){
    const r=g.run
    const role=roleOf(r)
    const showAll=weaponRoleFilter!=='compatible'
    const q=weaponSearch.trim().toLowerCase()
    const list=getWeaponsCatalog(r,showAll).filter(w=>{
      if(weaponRoleFilter!=='compatible'&&weaponRoleFilter!=='all'&&w.role!==weaponRoleFilter)return false
      if(q&&!w.name.toLowerCase().includes(q)&&!w.role.toLowerCase().includes(q))return false
      return true
    })
    return `
      <section class="cm-section">
        <div class="cm-section-head">
          <h3 class="cm-section-title">Weapons &amp; Upgrades</h3>
          <p class="cm-section-sub">${g.owned.length} owned · Active weapon: ${esc(runGear[g.hero.gun]?.name||'Unknown')}</p>
        </div>
        <div class="cm-control-row">
          <button class="cm-btn primary" data-cm="unlock-weapons:class">Unlock All ${esc(role)} Weapons</button>
          <button class="cm-btn" data-cm="unlock-weapons:all">Unlock Every Weapon (Cross-Class)</button>
          <button class="cm-btn primary" data-cm="max-upgrades">Max All Owned Upgrades</button>
        </div>
        <div class="cm-control-row">
          <input class="cm-input cm-input-search" type="search" placeholder="Search weapons..." value="${esc(weaponSearch)}" data-cm-input="weaponSearch" data-cm-focus="weaponSearch" aria-label="Search weapons">
          <div class="cm-seg" role="group" aria-label="Filter weapons by class">
            ${[['compatible','My Class'],['all','All'],['Weaver','Weaver'],['Gunner','Gunner'],['Mage','Mage']].map(([val,label])=>
              `<button data-cm="wfilter:${val}" aria-pressed="${weaponRoleFilter===val}">${label}</button>`
            ).join('')}
          </div>
        </div>
        <div class="cm-list">
          ${list.length?list.map(w=>{
            const owned=g.owned.includes(w.id)
            const equipped=g.hero.gun===w.id
            const grade=r.grades?.[w.id]||0
            const fitted=r.fittings?.[w.id]||[]
            const expanded=expandedWeapon===w.id
            const mods=expanded?modules(runGear[w.id]):[]
            return `
              <div class="cm-row">
                <div class="cm-row-main">
                  <div class="cm-row-title">
                    <span>${esc(w.name)}</span>
                    <span class="cm-row-meta">${esc(w.role)} · ${w.unique?'Unique':TIER_NAMES[w.tier]||'Tier '+w.tier} · Grade ${grade}/10 · ${fitted.length}/3 mods</span>
                  </div>
                  ${expanded?`
                    <div class="cm-parts-bar">
                      ${mods.map(m=>{
                        const isFit=fitted.includes(m.id)
                        return `<button class="cm-btn cm-btn-sm ${isFit?'active':''}" data-cm="wpart:${w.id}:${m.id}" title="${esc(m.description)}">${isFit?'Fitted · ':''}${esc(m.name)}</button>`
                      }).join('')}
                    </div>`:''}
                </div>
                <div class="cm-row-actions">
                  <button class="cm-btn cm-btn-sm" data-cm="wgrade:${w.id}:${Math.max(0,grade-1)}" ${grade<=0?'disabled':''} aria-label="Decrease grade for ${esc(w.name)}">−G</button>
                  <button class="cm-btn cm-btn-sm" data-cm="wgrade:${w.id}:${Math.min(10,grade+1)}" ${grade>=10?'disabled':''} aria-label="Increase grade for ${esc(w.name)}">+G</button>
                  <button class="cm-btn cm-btn-sm" data-cm="wgrade:${w.id}:10">G10</button>
                  <button class="cm-btn cm-btn-sm ${expanded?'active':''}" data-cm="wexpand:${w.id}">Mods</button>
                  <button class="cm-btn cm-btn-sm ${equipped?'active':'primary'}" data-cm="wequip:${w.id}">${equipped?'Equipped':owned?'Equip':'Unlock &amp; Equip'}</button>
                </div>
              </div>`
          }).join(''):'<p class="cm-row-desc" style="padding:14px 4px">No weapons match this filter.</p>'}
        </div>
      </section>`
  }

  function renderCards(g){
    const r=g.run
    const role=roleOf(r)
    const allCards=getCardsCatalog(r)
    const activeCount=allCards.filter(c=>c.stacks>0).length
    const q=cardSearch.trim().toLowerCase()
    const filtered=allCards.filter(c=>{
      if(cardScope==='active'&&c.stacks<=0)return false
      if(cardScope==='class'&&!c.matchesRole)return false
      if(cardRarity==='active'&&c.stacks<=0)return false
      if(cardRarity!=='all'&&cardRarity!=='active'&&c.rarity!==cardRarity)return false
      if(q&&!c.name.toLowerCase().includes(q)&&!c.desc.toLowerCase().includes(q)&&!c.id.toLowerCase().includes(q))return false
      return true
    }).sort((a,b)=>(b.isClassCard-a.isClassCard)||(b.stacks>0)-(a.stacks>0))
    return `
      <section class="cm-section">
        <div class="cm-section-head">
          <h3 class="cm-section-title">Buff Cards</h3>
          <p class="cm-section-sub">${activeCount} active cards · Showing ${filtered.length} of ${allCards.length}</p>
        </div>
        <div class="cm-control-row">
          <input class="cm-input cm-input-search" type="search" placeholder="Search cards by name or effect..." value="${esc(cardSearch)}" data-cm-input="cardSearch" data-cm-focus="cardSearch" aria-label="Search buff cards">
          <button class="cm-btn primary" data-cm="cards-max-class">Max All ${esc(role)} Cards</button>
          <button class="cm-btn danger" data-cm="cards-clear">Clear All Cards</button>
        </div>
        <div class="cm-control-row">
          <div class="cm-seg" role="group" aria-label="Card class scope">
            <button data-cm="cscope:class" aria-pressed="${cardScope==='class'}">${esc(role)} + Universal</button>
            <button data-cm="cscope:all" aria-pressed="${cardScope==='all'}">All Classes</button>
            <button data-cm="cscope:active" aria-pressed="${cardScope==='active'}">Active (${activeCount})</button>
          </div>
          <div class="cm-seg" role="group" aria-label="Card rarity filter">
            ${RARITY_ORDER.filter(x=>x!=='active').map(rar=>
              `<button data-cm="crarity:${rar}" aria-pressed="${cardRarity===rar}">${rar==='all'?'All Rarities':rar[0].toUpperCase()+rar.slice(1)}</button>`
            ).join('')}
          </div>
        </div>
        <div class="cm-list">
          ${filtered.length?filtered.map(c=>`
            <div class="cm-row">
              <div class="cm-row-main">
                <div class="cm-row-title">
                  <span>${esc(c.name)}</span>
                  <span class="cm-row-meta cm-rarity-${esc(c.rarity)}">${esc(c.rarity[0].toUpperCase()+c.rarity.slice(1))}</span>
                  <span class="cm-row-meta">${esc(c.role)} · ${esc(c.category)}</span>
                </div>
                <div class="cm-row-desc">${esc(c.desc)}</div>
              </div>
              <div class="cm-row-actions">
                <button class="cm-btn cm-btn-sm" data-cm="card:${esc(c.id)}:${Math.max(0,c.stacks-1)}" ${c.stacks<=0?'disabled':''} aria-label="Remove stack of ${esc(c.name)}">−</button>
                <span class="cm-stack-val ${c.stacks>0?'has':''}">${c.stacks} / ${c.max}</span>
                <button class="cm-btn cm-btn-sm primary" data-cm="card:${esc(c.id)}:${Math.min(c.max,c.stacks+1)}" ${c.stacks>=c.max?'disabled':''} aria-label="Add stack of ${esc(c.name)}">+</button>
                <button class="cm-btn cm-btn-sm" data-cm="card:${esc(c.id)}:${c.max}" ${c.stacks>=c.max?'disabled':''}>Max</button>
              </div>
            </div>`).join(''):'<p class="cm-row-desc" style="padding:14px 4px">No buff cards match your search and filters.</p>'}
        </div>
      </section>`
  }

  function renderWorld(g){
    const r=g.run
    const routeIdx=r.route||0
    const curOp=r.operator??0
    return `
      <section class="cm-section">
        <div class="cm-section-head">
          <h3 class="cm-section-title">Floor &amp; District Warp</h3>
          <p class="cm-section-sub">Jump directly to any floor (1–999) with full enemy scaling and optional district override.</p>
        </div>
        <div class="cm-control-row">
          <label class="cm-row-meta" for="cmFloorInput">Floor</label>
          <input class="cm-input cm-input-num" type="number" min="1" max="999" value="${r.floor}" id="cmFloorInput">
          <label class="cm-row-meta" for="cmDistrictSelect">District</label>
          <select class="cm-select" id="cmDistrictSelect">
            <option value="-1">Auto (By Floor)</option>
            ${DISTRICTS.map((name,i)=>`<option value="${i}" ${r.level===i?'selected':''}>${i+1}. ${esc(name)}</option>`).join('')}
          </select>
          <button class="cm-btn primary" data-cm="floor-warp">Warp Now</button>
        </div>
        <div class="cm-control-row">
          ${[1,5,10,20,35,50,75,100,150,200].map(fl=>`<button class="cm-btn cm-btn-sm ${r.floor===fl?'active':''}" data-cm="floor-jump:${fl}">F${fl}</button>`).join('')}
        </div>
      </section>

      <section class="cm-section">
        <div class="cm-section-head">
          <h3 class="cm-section-title">Difficulty Tier</h3>
          <p class="cm-section-sub">Switch difficulty immediately and warp to reload enemy scaling.</p>
        </div>
        <div class="cm-grid-3">
          ${routes.map(([name,desc],i)=>`
            <button class="cm-toggle" data-cm="difficulty:${i}" aria-pressed="${routeIdx===i}">
              <span>${esc(name)}</span>
              <span class="cm-toggle-state">${routeIdx===i?'ACTIVE':'SET'}</span>
            </button>`).join('')}
        </div>
      </section>

      <section class="cm-section">
        <div class="cm-section-head">
          <h3 class="cm-section-title">Switch Class / Operator</h3>
          <p class="cm-section-sub">Reload current floor as any operator while keeping your cash, level, and cheats.</p>
        </div>
        <div class="cm-grid-3">
          ${operators.map(op=>`
            <button class="cm-toggle" data-cm="operator:${op.id}" aria-pressed="${curOp===op.id}">
              <span>${esc(op.name)} · ${esc(op.role)}</span>
              <span class="cm-toggle-state">${curOp===op.id?'ACTIVE':'SWAP'}</span>
            </button>`).join('')}
        </div>
      </section>

      <section class="cm-section">
        <div class="cm-section-head">
          <h3 class="cm-section-title">Session Controls</h3>
          <p class="cm-section-sub">Trigger shop/draft overlays or reset active debug toggles.</p>
        </div>
        <div class="cm-control-row">
          <button class="cm-btn" data-cm="open-shop">Force Open Shop</button>
          <button class="cm-btn" data-cm="open-draft">Force Open Card Draft</button>
          <button class="cm-btn danger" data-cm="reset-flags">Reset All Toggles</button>
        </div>
      </section>`
  }

  function render(){
    const g=getGame()
    const r=g?.run
    const role=r?roleOf(r):'No Run'
    const routeName=r?routes[r.route||0]?.[0]||'Normal':'Menu'
    const lv=r?progress(g.xp).level:0
    const activeCards=r?Object.values(r.buffs||{}).filter(n=>n>0).length:0
    const weaponName=g?.hero&&runGear[g.hero.gun]?runGear[g.hero.gun].name:'—'

    let body=''
    if(!r)body=renderNoRun()
    else if(tab==='overview')body=renderOverview(g)
    else if(tab==='weapons')body=renderWeapons(g)
    else if(tab==='cards')body=renderCards(g)
    else body=renderWorld(g)

    return `
      <div class="cm-shell">
        <header class="cm-header">
          <div class="cm-header-left">
            <h2 class="cm-title">Developer Console</h2>
            <span class="cm-crumb">${r?`Floor ${String(r.floor).padStart(2,'0')} · ${esc(role)} · ${esc(routeName)} · LV ${lv}`:'Title / Menu · Press 0 anytime'}</span>
          </div>
          <div class="cm-header-right">
            <span class="cm-toast ${toastText?'show':''}" role="status" aria-live="polite">${esc(toastText)}</span>
            <button class="cm-close" data-cm="close">Close (0)</button>
          </div>
        </header>

        <aside class="cm-sidebar">
          <nav class="cm-nav" role="tablist" aria-label="Developer console sections">
            <button class="cm-nav-btn" role="tab" data-cm="tab:overview" aria-selected="${tab==='overview'}">
              <span>Overview</span>
              <span class="cm-nav-count">Main</span>
            </button>
            <button class="cm-nav-btn" role="tab" data-cm="tab:weapons" aria-selected="${tab==='weapons'}">
              <span>Weapons &amp; Upgrades</span>
              <span class="cm-nav-count">${r?g.owned.length:0}</span>
            </button>
            <button class="cm-nav-btn" role="tab" data-cm="tab:cards" aria-selected="${tab==='cards'}">
              <span>Buff Cards</span>
              <span class="cm-nav-count">${activeCards}</span>
            </button>
            <button class="cm-nav-btn" role="tab" data-cm="tab:world" aria-selected="${tab==='world'}">
              <span>Floor &amp; World</span>
              <span class="cm-nav-count">${r?'F'+r.floor:'—'}</span>
            </button>
          </nav>

          <div class="cm-side-block">
            <h3 class="cm-side-heading">Live Run State</h3>
            <dl class="cm-kv-list">
              <div class="cm-kv"><dt>Floor</dt><dd>${r?r.floor:'—'}</dd></div>
              <div class="cm-kv"><dt>Level</dt><dd>${r?'LV '+lv:'—'}</dd></div>
              <div class="cm-kv"><dt>Cash</dt><dd>${r?'$'+(g.cash||0).toLocaleString():'—'}</dd></div>
              <div class="cm-kv"><dt>HP</dt><dd>${r?`${Math.ceil(g.hero.hp)} / ${g.hero.maxHp}`:'—'}</dd></div>
              ${r&&g.hero.maxShield?`<div class="cm-kv"><dt>Shield</dt><dd>${Math.ceil(g.hero.shield||0)} / ${g.hero.maxShield}</dd></div>`:''}
              <div class="cm-kv"><dt>Weapon</dt><dd title="${esc(weaponName)}">${esc(weaponName)}</dd></div>
              <div class="cm-kv"><dt>Active Cards</dt><dd>${activeCards}</dd></div>
            </dl>
          </div>

          <div class="cm-side-block">
            <h3 class="cm-side-heading">Quick Toggles</h3>
            <div class="cm-toggle-stack">
              <button class="cm-toggle" data-cm="toggle:godMode" aria-pressed="${cheatFlags.godMode}">
                <span>God Mode</span>
                <span class="cm-toggle-state">${cheatFlags.godMode?'ON':'OFF'}</span>
              </button>
              <button class="cm-toggle" data-cm="toggle:oneHitKill" aria-pressed="${cheatFlags.oneHitKill}">
                <span>One-Hit Kill</span>
                <span class="cm-toggle-state">${cheatFlags.oneHitKill?'ON':'OFF'}</span>
              </button>
              <button class="cm-toggle" data-cm="toggle:infiniteResources" aria-pressed="${cheatFlags.infiniteResources}">
                <span>Infinite Stamina</span>
                <span class="cm-toggle-state">${cheatFlags.infiniteResources?'ON':'OFF'}</span>
              </button>
            </div>
          </div>
        </aside>

        <div class="cm-main">${body}</div>
      </div>`
  }

  function handleAction(cmd){
    const g=getGame()
    const [head,...rest]=cmd.split(':')
    if(head==='close'){closeMenu();return}
    if(head==='tab'){tab=rest[0]||'overview';refresh(false);return}
    if(head==='launch'){
      const role=rest[0]||'Weaver'
      closeMenu()
      startTestRun(role)
      return
    }
    if(head==='toggle'){
      const flag=rest[0]
      if(flag in cheatFlags){
        cheatFlags[flag]=!cheatFlags[flag]
        const labels={godMode:'God Mode',oneHitKill:'One-Hit Kill',infiniteResources:'Infinite Ammo & Stamina'}
        notify(`${labels[flag]||flag} ${cheatFlags[flag]?'enabled':'disabled'}`)
        refresh(true)
      }
      return
    }
    if(head==='speed'){
      cheatFlags.speedMult=Number(rest[0])||1
      notify(`Move speed set to ${cheatFlags.speedMult}×`)
      refresh(true)
      return
    }
    if(head==='reset-flags'){
      resetCheatFlags()
      notify('All debug toggles reset')
      refresh(true)
      return
    }
    if(!g?.run)return

    if(head==='refill'){
      refillHero(g)
      store();syncHud()
      notify('HP, shield, stamina, stims, and ammo refilled')
      refresh(true)
    }else if(head==='kill-all'){
      const n=killAllEnemies(g)
      syncHud()
      notify(n?`Eliminated ${n} enemies`:'No active enemies on floor')
      refresh(true)
    }else if(head==='cash-add'){
      const total=addCash(g,Number(rest[0])||0)
      store();syncHud()
      notify(`Cash updated to $${total.toLocaleString()}`)
      refresh(true)
    }else if(head==='cash-set'){
      const val=Number(root.querySelector('#cmCashInput')?.value)
      const total=setCash(g,val)
      store();syncHud()
      notify(`Cash set to $${total.toLocaleString()}`)
      refresh(true)
    }else if(head==='level-set'){
      const lv=setLevel(g,Number(rest[0])||1)
      store();syncHud()
      notify(`Run level set to LV ${lv}`)
      refresh(true)
    }else if(head==='level-input'){
      const val=Number(root.querySelector('#cmLevelInput')?.value)
      const lv=setLevel(g,val)
      store();syncHud()
      notify(`Run level set to LV ${lv}`)
      refresh(true)
    }else if(head==='unlock-weapons'){
      const all=rest[0]==='all'
      const count=unlockAllWeapons(g,all)
      store();syncHud()
      notify(`Unlocked ${count} ${all?'total':'class'} weapons`)
      refresh(true)
    }else if(head==='max-upgrades'){
      const count=unlockAllUpgrades(g,cheatFlags.unlockCrossClass)
      store();syncHud()
      notify(`Maxed upgrades & mods on ${count} weapons`)
      refresh(true)
    }else if(head==='wfilter'){
      weaponRoleFilter=rest[0]||'compatible'
      refresh(false)
    }else if(head==='wexpand'){
      const id=Number(rest[0])
      expandedWeapon=expandedWeapon===id?null:id
      refresh(true)
    }else if(head==='wequip'){
      const id=Number(rest[0])
      if(equipCheatWeapon(g,id)){
        store();syncHud()
        notify(`Equipped ${runGear[id]?.name||'weapon'}`)
        refresh(true)
      }
    }else if(head==='wgrade'){
      const id=Number(rest[0]),gr=Number(rest[1])
      const next=setWeaponGrade(g,id,gr)
      store();syncHud()
      notify(`${runGear[id]?.name||'Weapon'} set to Grade ${next}/10`)
      refresh(true)
    }else if(head==='wpart'){
      const id=Number(rest[0]),partId=rest[1]
      const on=toggleWeaponPart(g,id,partId)
      store();syncHud()
      notify(`${on?'Fitted':'Removed'} ${partId} on ${runGear[id]?.name||'weapon'}`)
      refresh(true)
    }else if(head==='cscope'){
      cardScope=rest[0]||'class'
      refresh(false)
    }else if(head==='crarity'){
      cardRarity=rest[0]||'all'
      refresh(false)
    }else if(head==='card'){
      const id=rest[0],stacks=Number(rest[1])
      const next=setCardStacks(g,id,stacks)
      store();syncHud()
      notify(`Set card stacks to ${next}`)
      refresh(true)
    }else if(head==='cards-clear'){
      clearAllCards(g)
      store();syncHud()
      notify('Cleared all buff cards')
      refresh(true)
    }else if(head==='cards-max-class'){
      const n=maxClassCards(g)
      store();syncHud()
      notify(`Maxed all ${n} class cards`)
      refresh(true)
    }else if(head==='floor-jump'){
      const fl=Number(rest[0])||1
      const nextRun=buildJumpToFloorRun(g,fl)
      if(nextRun){
        enterRun(nextRun)
        notify(`Warped to Floor ${nextRun.floor}`)
        refresh(true)
      }
    }else if(head==='floor-quick-go'){
      const fl=Number(root.querySelector('#cmFloorQuick')?.value)||1
      const nextRun=buildJumpToFloorRun(g,fl)
      if(nextRun){
        enterRun(nextRun)
        notify(`Warped to Floor ${nextRun.floor}`)
        refresh(true)
      }
    }else if(head==='add-rerolls'){
      const add=Number(rest[0])||5
      g.run.rerolls=(Number.isFinite(g.run.rerolls)?g.run.rerolls:2)+add
      store()
      notify(`Added +${add} Reroll Tokens (${g.run.rerolls} total)`)
      refresh(true)
    }else if(head==='open-deck'){
      close()
      show('deck')
    }else if(head==='floor-warp'){
      const fl=Number(root.querySelector('#cmFloorInput')?.value)||1
      const distVal=Number(root.querySelector('#cmDistrictSelect')?.value)
      const nextRun=buildJumpToFloorRun(g,fl,distVal>=0?distVal:null)
      if(nextRun){
        enterRun(nextRun)
        notify(`Warped to Floor ${nextRun.floor} · ${DISTRICTS[nextRun.level]}`)
        refresh(true)
      }
    }else if(head==='difficulty'){
      const idx=setRunDifficulty(g,Number(rest[0])||0)
      const nextRun=buildJumpToFloorRun(g,g.run.floor,g.run.level)
      if(nextRun){
        enterRun(nextRun)
        notify(`Difficulty set to ${routes[idx]?.[0]||'Normal'}`)
        refresh(true)
      }
    }else if(head==='operator'){
      const opId=Number(rest[0])
      const nextRun=switchRunOperator(g,opId)
      if(nextRun){
        enterRun(nextRun)
        notify(`Switched to ${operators[opId]?.name||'operator'}`)
        refresh(true)
      }
    }else if(head==='open-shop'){
      bank(g)
      const r=g.run
      r.cheated=true
      r.clear={score:g.score,kills:g.kills,longest:g.longest}
      r.offers=offersFor(r)
      r.selected=0
      r.shop=true
      // Keep floor divisible by 5 so shop purchase rules pass seamlessly
      if(r.floor%5!==0)r.floor=Math.max(5,Math.ceil(r.floor/5)*5)
      store()
      closeMenu()
      show('shop')
    }else if(head==='open-draft'){
      finishFloor(g)
      g.run.cheated=true
      store()
      closeMenu()
      show('draft')
    }
  }

  root.addEventListener('click',e=>{
    if(e.target===root){closeMenu();return}
    const btn=e.target.closest('button[data-cm]')
    if(btn&&!btn.disabled)handleAction(btn.dataset.cm)
  })
  root.addEventListener('input',e=>{
    const key=e.target?.dataset?.cmInput
    if(key==='cardSearch'){cardSearch=e.target.value;refresh(false)}
    else if(key==='weaponSearch'){weaponSearch=e.target.value;refresh(false)}
  })

  function openMenu(){
    if(open)return
    open=true
    root.hidden=false
    refresh(false)
    onOpenChange?.(true)
  }
  function closeMenu(){
    if(!open)return
    open=false
    root.hidden=true
    onOpenChange?.(false)
  }
  function toggle(){
    if(open)closeMenu()
    else openMenu()
  }

  return {
    open:openMenu,
    close:closeMenu,
    toggle,
    isOpen:()=>open,
    refresh
  }
}
