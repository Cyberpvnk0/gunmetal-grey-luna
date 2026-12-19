import {buffs,playerStats} from './run.js'
import {classCards} from './class-cards.js'
import {recipes} from './ascent-cards.js'
import {roleOf} from './ascent-data.js'
import {
  MAX_DECK_SLOTS,
  RARITY_LABELS,
  deckSummary,
  slotUnlockFloor,
  salvageValue,
  dependentCards,
  cardTags,
  deckSynergies
} from './deck.js'

const num=n=>String(n).padStart(2,'0')
const money=n=>Math.round(n||0).toLocaleString('en-US')
const dollars=n=>'$'+money(n)

function coatStyle(b){
  if(!b?.modifier)return ''
  const rgb=b.color.slice(1).match(/../g).map(pair=>parseInt(pair,16))
  return ` style="--tone:${b.color};--rgb:${rgb}"`
}

export function rarityPips(rarity){
  const counts={common:1,uncommon:2,rare:3,epic:4,legendary:5,mythic:5}
  const n=counts[rarity]||1
  return `<span class="tierPips" aria-hidden="true">${'<b></b>'.repeat(n)}</span>`
}

export function deckCapacityBar(run,showButtons=true){
  const s=deckSummary(run,buffs)
  const pips=Array.from({length:MAX_DECK_SLOTS},(_,i)=>{
    if(i>=s.capacity)return '<i class="locked"></i>'
    if(i<s.used)return `<i class="${s.full?'full':'used'}"></i>`
    return '<i></i>'
  }).join('')
  const unlockNote=s.nextUnlock
    ?`+2 slots at Floor ${num(s.nextUnlock)}`
    :'Max 20 slots unlocked'
  return `<div class="draftBar">
    <div class="draftCapInfo">
      <span class="${s.full?'capFull':''}">Active Deck <strong>${s.used} / ${s.capacity}</strong></span>
      <span class="capPips" aria-hidden="true">${pips}</span>
      <span class="capMeta">${s.full?'Deck full · picking a new card swaps':'Slots open'} · ${unlockNote}</span>
    </div>
    ${showButtons?`<div class="draftActions">
      <button class="deckBtn reroll" data-act="draft-reroll" ${s.rerolls<=0?'disabled':''} aria-label="Reroll card offers (${s.rerolls} remaining)">
        Reroll Offers (${s.rerolls}) <kbd>R</kbd>
      </button>
      <button class="deckBtn" data-act="deck-open" aria-label="Inspect Build Deck">
        Build Deck <kbd>Tab</kbd>
      </button>
      <button class="deckBtn skip" data-act="draft-skip" aria-label="Skip this card draft">
        Skip
      </button>
    </div>`:''}
  </div>`
}

export function swapOverlay(g,pendingSlot,{glyph}){
  const run=g.run
  const incomingId=run?.offers?.[pendingSlot]
  const incoming=buffs[incomingId]
  if(!incoming)return ''
  const s=deckSummary(run,buffs)
  const isCoating=!!incoming.modifier
  const isKeystone=incoming.rarity==='mythic'&&!isCoating&&!incomingId.startsWith('key')
  const candidates=isCoating
    ?(s.coating?[s.coating]:[])
    :isKeystone
      ?(s.keystone?[s.keystone]:[])
      :s.active
  const slotTitle=isCoating?'Replace Weapon Coating':isKeystone?'Replace Mythic Keystone':'Active Deck Full · Swap Card'
  const hint=isCoating
    ?'Only 1 Weapon Coating can be active. Choose to replace your current coating for a salvage refund.'
    :isKeystone
      ?'Only 1 Mythic Keystone can be slotted. Replacing your current Keystone refunds Cash and Rerolls.'
      :`All ${s.capacity} active slots are full (${s.nextUnlock?'+2 unlock at Floor '+num(s.nextUnlock):'20 / 20 max'}). Select a card to salvage and replace:`

  return `<div class="swapBackdrop" role="dialog" aria-modal="true" aria-label="${slotTitle}">
    <div class="swapPanel ${incoming.rarity}"${coatStyle(incoming)}>
      <div class="swapHeader">
        <div class="swapIncoming">
          <span class="swapRarityLine">${isCoating?'Mythic · Weapon Coating':isKeystone?'Mythic · Keystone':RARITY_LABELS[incoming.rarity]||incoming.rarity} · Incoming Card</span>
          <h3>${incoming.name}</h3>
          <p>${isCoating?'50% chance on hit. ':''}${incoming.desc}</p>
        </div>
        <button class="deckBtn" data-act="swap-cancel"><kbd>Esc</kbd> Cancel Swap</button>
      </div>
      <div class="swapSub">${hint}</div>
      <div class="swapGrid">
        ${candidates.map(({id,stacks,card})=>{
          const refund=salvageValue(id,stacks,buffs,true)
          const deps=dependentCards(run,id,classCards)
          const depNames=deps.map(cid=>buffs[cid]?.name||cid).join(', ')
          const maxLabel=Number.isFinite(card.max)?`LV ${stacks} / ${card.max}`:`LV ${stacks}`
          const refundText=`+${dollars(refund.cash)}${refund.rerolls?` · +${refund.rerolls} Reroll${refund.rerolls>1?'s':''}`:''}`
          return `<button class="swapCard ${card.rarity}" data-act="swap-pick-${id}"${coatStyle(card)} aria-label="Replace ${card.name} for ${refundText}">
            <div class="swapCardTop">
              ${glyph(card.modifier?id:card.icon)}
              <span class="swapCardMeta">${RARITY_LABELS[card.rarity]||card.rarity} · ${maxLabel}</span>
            </div>
            <div class="swapCardName">${card.name}</div>
            <div class="swapCardDesc">${card.desc}</div>
            ${depNames?`<div class="swapCardWarn">Synergy link · Supports ${depNames}</div>`:''}
            <div class="swapCardFoot">
              <span class="swapRefund">Salvage ${refundText}</span>
              <span class="swapAction">Replace →</span>
            </div>
          </button>`
        }).join('')}
      </div>
    </div>
  </div>`
}

export function deckScreen(g,{glyph,symbol,kicker,confirmScrapId=null}){
  const run=g.run
  const s=deckSummary(run,buffs)
  const role=roleOf(run)
  const stats=playerStats(run)
  const syns=deckSynergies(s,buffs)
  const activeEvos=recipes.filter(r=>stats?.evo?.[r.id])
  const cash=g.cash??run.cash??0

  const renderSpecial=(slotTitle,emptyTitle,emptyDesc,entry)=>{
    if(!entry){
      return `<div class="specialSlot empty">
        <div class="specialIcon">${glyph(slotTitle.includes('Coating')?'damage':'crit')}</div>
        <div class="specialBody">
          <div class="specialLabel">${slotTitle} · 0 / 1</div>
          <div class="specialTitle">${emptyTitle}</div>
          <div class="specialDesc">${emptyDesc}</div>
        </div>
      </div>`
    }
    const {id,stacks,card}=entry
    const refund=salvageValue(id,stacks,buffs,false)
    const confirming=confirmScrapId===id
    const refundLabel=`+${dollars(refund.cash)}${refund.rerolls?` · +${refund.rerolls}R`:''}`
    return `<div class="specialSlot filled ${card.rarity}"${coatStyle(card)}>
      <div class="specialIcon">${glyph(card.modifier?id:card.icon)}</div>
      <div class="specialBody">
        <div class="specialLabel">${slotTitle} · Active · 0 Deck Slots</div>
        <div class="specialTitle">${card.name}</div>
        <div class="specialDesc">${card.modifier?'All weapons · 50% on hit · ':''}${card.desc}</div>
      </div>
      <button class="scrapBtn ${confirming?'confirm':''}" data-act="${confirming?'deck-scrap-confirm-':'deck-scrap-'}${id}" aria-label="${confirming?'Confirm scrap '+card.name:'Scrap '+card.name+' for '+refundLabel}">
        ${confirming?`Confirm (${refundLabel})`:`Scrap · ${refundLabel}`}
      </button>
    </div>`
  }

  const slotCards=Array.from({length:MAX_DECK_SLOTS},(_,idx)=>{
    if(idx<s.active.length){
      const {id,stacks,card}=s.active[idx]
      const refund=salvageValue(id,stacks,buffs,false)
      const confirming=confirmScrapId===id
      const tags=cardTags(id,card)[0]||'Offense'
      const rankLabel=Number.isFinite(card.max)?`LV ${stacks}/${card.max}`:`LV ${stacks}`
      const refundLabel=`+${dollars(refund.cash)}${refund.rerolls?` +${refund.rerolls}R`:''}`
      return `<article class="deckSlot occupied ${card.rarity}" data-slot-index="${idx+1}">
        <div class="deckSlotTop">
          <span class="deckSlotIndex">Slot ${num(idx+1)} · ${RARITY_LABELS[card.rarity]||card.rarity}</span>
          <span class="deckSlotRank">${rankLabel}</span>
        </div>
        <div class="deckSlotGlyph">
          ${glyph(card.icon)}
          <div class="deckSlotName">${card.name}</div>
        </div>
        <div class="deckSlotDesc">${card.desc}</div>
        <div class="deckSlotFoot">
          <span class="deckSlotTags">${tags}</span>
          <button class="scrapBtn ${confirming?'confirm':''}" data-act="${confirming?'deck-scrap-confirm-':'deck-scrap-'}${id}" aria-label="${confirming?'Confirm scrap '+card.name:'Scrap '+card.name+' for '+refundLabel}">
            ${confirming?'Confirm?':`Scrap ${refundLabel}`}
          </button>
        </div>
      </article>`
    }
    if(idx<s.capacity){
      return `<div class="deckSlot open" data-slot-index="${idx+1}">
        <span class="socketNum">Slot ${num(idx+1)}</span>
        <span class="socketHint">Open Slot</span>
      </div>`
    }
    const unlockAt=slotUnlockFloor(idx)
    return `<div class="deckSlot locked" data-slot-index="${idx+1}">
      ${symbol('lock')}
      <span class="socketNum">Slot ${num(idx+1)}</span>
      <span class="socketHint">Unlocks Floor ${num(unlockAt)}</span>
    </div>`
  }).join('')

  const resistPct=Math.round((stats.mitigation??stats.armor??0)*100)+'%'
  const dmgPct=Math.round((stats.damage||1)*100)+'%'
  const critPct=Math.round((stats.crit||0)*100)+'%'

  return `<section class="deckScreen" data-testid="build-deck">
    <header class="deckHeader">
      <div>
        ${kicker(`${role} · Floor ${num(run.floor)}`,s.nextUnlock?`Next +2 Slots at Floor ${num(s.nextUnlock)}`:'Full 20-Slot Deck Unlocked')}
        <h2>Active Build Deck</h2>
      </div>
      <div class="deckHeaderRight">
        <div class="deckMetrics">
          <span class="metricCyan">Slots <b>${s.used} / ${s.capacity}</b></span>
          <span class="metricGold">Rerolls <b>${s.rerolls}</b></span>
          <span>Cash <b>${dollars(cash)}</b></span>
        </div>
        <button class="deckBtn" data-act="deck-close"><kbd>Tab</kbd> Return</button>
      </div>
    </header>

    <div class="deckSpecials">
      ${renderSpecial(
        'Mythic Keystone Slot',
        'No Keystone Equipped',
        'Build-defining Mythic Keystones slot here without using any of your 20 active deck slots.',
        s.keystone
      )}
      ${renderSpecial(
        'Weapon Coating Slot',
        'No Coating Equipped',
        'Elemental Weapon Coatings apply across all weapons at 0 slot cost.',
        s.coating
      )}
    </div>

    <div class="deckTelemetry">
      <div class="synergyRow">
        <span class="synTitle">Build Synergy</span>
        ${syns.length?syns.map(([tag,count])=>`<span>${tag} <b>${count}</b></span>`).join(' · '):'<span>Draft cards to establish build synergies</span>'}
      </div>
      <div class="synergyRow">
        <span>HP <b>${stats.maxHp}</b></span> ·
        <span>Damage <b>${dmgPct}</b></span> ·
        <span>Resist <b>${resistPct}</b></span> ·
        <span>Crit <b>${critPct}</b></span> ·
        <span>Slide <b>${stats.slide.toFixed(2)}s</b></span>
      </div>
      ${(activeEvos.length||s.unlocks.length)?`<div class="deckUnlocks">
        ${activeEvos.map(c=>`<span>◆ ${c.name}</span>`).join(' · ')}
        ${s.unlocks.map(u=>`<span>★ ${u.card.name} Unlocked</span>`).join(' · ')}
      </div>`:''}
    </div>

    <div class="deckSectionHead">
      <h3>Active Deck Matrix · ${s.used} Occupied · ${s.open} Open · ${MAX_DECK_SLOTS-s.capacity} Locked</h3>
      <small>Duplicates stack vertically in-place · Scrap refunds Cash &amp; Reroll Tokens</small>
    </div>

    <div class="deckGrid">${slotCards}</div>
  </section>`
}
