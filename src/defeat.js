import {chapters} from './game.js'
import './defeat.css'

const two=n=>String(n).padStart(2,'0')
const action=(key,label)=>`<button data-act="${key}">${label}</button>`
const counter=(n,label)=>`<div><b>${n}</b><small>${label}</small></div>`
const wave=`<svg class="lastSignal" viewBox="0 0 720 105" aria-hidden="true">
 <defs>
   <linearGradient id="wire"><stop stop-color="#ff3957" stop-opacity="0"/><stop offset=".36" stop-color="#ff5369"/><stop offset=".46" stop-color="#ffbdbd"/><stop offset=".54" stop-color="#ffbdbd"/><stop offset=".64" stop-color="#ff5369"/><stop offset="1" stop-color="#ff3957" stop-opacity="0"/></linearGradient>
   <path id="line" d="M0 55H97l6-3 4 6 4-3h31l3-9 4 17 6-27 5 35 4-16h19l10-6 9 6h10l6-3 4 6 4-3h16l8-18 5 49 8-76 5 57 6-12h29l5-7 4 11 3-4h16M389 55h22l7-8 6 15 6-7h22l6-9 4 14 4-5h28l6-3 5 3H720"/>
 </defs>
 <use href="#line" fill="none" stroke="url(#wire)" stroke-width="1.65"/>
 <use href="#line" class="signalTrace" fill="none" pathLength="1" stroke="white" stroke-width="2.2"/>
 <g transform="translate(360 54)">
  <circle stroke="currentColor" r="45" stroke-dasharray="1 5.28" fill="none" opacity=".58"/>
  <path d="M0-42 42 0 0 42-42 0Z" stroke="currentColor" fill="#2a0816"/>
  <path d="M-9-16h18l6 5 2 10-4 7-5 2-1 6-4 2v-5H1v6h-3v-6h-2v5l-4-2-1-6-5-2-3-7 2-10Z M-13-5l10 4-2 4-6-1Z M13-5 3-1l2 4 6-1Z M0 1l-3 6h6Z" fill-rule="evenodd" fill="#ffe5da"/>
  <path d="M-21 16 17-16M-15 16 23-16" stroke="#ff2549" stroke-width="2"/>
 </g>
</svg>`

export function defeat(g,save,guest=false){
 const r=g.run,title='Run over',mode='Endless'
 const zone=g.map.venueName||chapters[g.level][0],where='Floor '+two(r.floor)
 const summary=guest?'Waiting for the host':'+'+(g.accountGain||0)+' profile XP  ·  '+Math.floor((r.duration||g.real)/60)+' min  ·  Best floor '+two(save.bestFloor)+'  ·  Best score '+save.bestScore.toLocaleString('en-US')
 const buttons=guest?action('crew-leave','Leave party'):action('run-review','View build')+action('settings','Settings')+action('home','Main menu')
 const retry='New endless run'
 const elapsed=Math.max(0,Math.floor(g.real))
 return `<section class="deadAir" aria-labelledby="fallTitle">
   <div class="signalMeta"><span>${mode}</span><i></i>${where}<i></i>${zone}</div>
   ${wave}
   <h2 id="fallTitle" data-title="${title}">${title}</h2>
   <p>${summary}</p>
   <div class="lastNumbers">
     ${counter(two(g.kills+(r?.kills||0)),'Eliminations')}
     ${counter(g.score.toLocaleString('en-US'),'Score')}
     ${counter('×'+g.longest,'Best streak')}
   </div>
   ${guest?'':`<button class="retryNow hot" data-act="endless">
     <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10a9 9 0 1 1 1 7M3 3v7h7"/></svg>${retry}<kbd>Enter</kbd></button>`}
   <nav>${buttons}</nav>
   <div class="lastTape" aria-hidden="true"><span>GUNMETAL GREY &nbsp; / &nbsp; ${chapters[g.level][2]}</span><span>${two(Math.floor(elapsed/60))}:${two(elapsed%60)} &nbsp; / &nbsp; Floor time</span></div>
 </section>`
}
