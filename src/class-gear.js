import {roleOf} from './ascent-data.js'
export const equipmentRole=w=>w.cast?'Mage':w.melee?'Weaver':'Gunner'
export function compatible(r,w){
 return !!w&&w.id!==43&&w.id!==74&&equipmentRole(w)===roleOf(r)
}
export function allowed(r,w){
 return compatible(r,w)&&(!w.unique||!!r?.buffs?.['key'+roleOf(r)]||r?.shop&&!r.draftSkipped&&r.offers?.[r.selected]==='key'+roleOf(r))
}
export const parts=['relay','echo','pulse','signal','crown','drive','coil','lens','link','sink']
