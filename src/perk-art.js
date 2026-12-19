// Individually cut insignia. A common set of light and metal layers keeps
// all the cards legible at low resolution without loading raster textures.
const cuts={
 heart:'M0 31-31 1Q-41-14-29-24Q-15-35 0-20Q15-35 29-24Q41-14 31 1Z M-32 0H-12L-7-12 2 10 8-3H31L27 2H12L2 21-7 0-9 5H-27Z',
 speed:'M-40-21H-12L-1 0-29 21H-50L-19 0ZM-5-21H19L30 0 2 21H-21L9 0ZM26-21H35L46 0 18 21H9L37 0Z',
 damage:'M4-35H27L4-7H24L-25 37-10 6H-29ZM-29-23H-16L-13-12ZM18 14 35 9 27 21Z',
 rate:'M-35 15A37 37 0 0 1 18-28L10-18A25 25 0 0 0-23 15ZM25-21 37-29 28-10 7 11A10 10 0 1 1-7-3ZM-22 21H22L16 28H-16ZM29-3 36-10Q39 4 34 15H22Z',
 reload:'M-10-31A32 32 0 0 1 28-16L37-21 33 2 10-4 18-9A21 21 0 0 0-12-17ZM10 31A32 32 0 0 1-28 16L-37 21-33-2-10 4-18 9A21 21 0 0 0 12 17ZM0-11 9 0 0 11-9 0Z',
 mag:'M-28-14-22-26H-18L-12-14V23L-28 28ZM-8-18-2-30H2L8-18V18L-8 22ZM12-23 18-35H22L28-23V13L12 17ZM-25 32 30 17 28 24-26 38Z',
 slide:'M-42 24 31 17 22 26-41 29ZM3-25A8 8 0 1 0 19-25 8 8 0 1 0 3-25M-13-12 6-15 22 6 36-3 40 2 23 14 9 4-6 13-35 18-36 11-14 6-5-2-24 1-28-5ZM-42-12H-22L-48-7Z',
 armor:'M0-33 30-21V-3Q27 20 0 34Q-27 20-30-3V-21ZM0-24-22-15V-3Q-19 14 0 26Q19 14 22-3V-15ZM0-18 16-11Q18 6 0 20Z',
 focus:'M-26-30H26V-22H21Q21-10 8 0Q21 10 21 22H26V30H-26V22H-21Q-21 10-8 0Q-21-10-21-22H-26ZM-14-22Q-14-12 0-4Q14-12 14-22ZM-12 22H12L0 9Z',
 crit:'M-4-38H4V-31A31 31 0 0 1 31-4H38V4H31A31 31 0 0 1 4 31V38H-4V31A31 31 0 0 1-31 4H-38V-4H-31A31 31 0 0 1-4-31ZM-4-23A23 23 0 1 0 4-23V-15H-4ZM0-10 10 0 0 10-10 0Z',
 heal:'M-9-32H9V-10H31V9H9V31H-9V9H-31V-10H-9ZM-3-26H3V-3H25V3H3V25H-3V3H-25V-3H-3Z',
 cold:'M-34-8-10-10-5-35 6-11 32-13 14 3 25 29 0 15-24 31-15 6ZM-16-3 0-12 15-4 0 9ZM-32-30-18-25-22-19ZM21-25 33-34 29-22Z',
 streak:'M-36 27-23-3-36 5-18-27-12-10 1-36 10-5 25-21 21 1 37-5 31 23ZM-15 19 14 16 11 0 2 9-5-7Z',
 dodge:'M-40 22-13-23H-7L-34 22ZM-27 22 0-23H11L-16 22ZM-9 22 18-23H37L10 22ZM19 22 38-9 31 22Z',
 fury:'M-32-25-5-13 0-30 5-13 32-25 25 5 13 21 12 29H5V22H-5V29H-12L-13 21-25 5ZM-24-12-17 3-5 5-7-2ZM24-12 17 3 5 5 7-2ZM0 4-5 14H5Z',
 siphon:'M0-35Q7-21 20-4C43 34-32 48-25 4Q-24-4 0-35ZM2-15-14 8H-4L-8 23 13 0H2Z',
 rush:'M-38-24-7-12-1 0-19-3-13 7-31 1ZM38-24 7-12 1 0 19-3 13 7 31 1ZM-26 8-5 14 0 29 5 14 26 8 13 22 0 35-13 22Z',
 wave:'M-36 10Q-18-32 34-18Q4-4-20 26ZM-24 26Q-4-12 38 4Q14 14-8 34Z',
 cyclone:'M0-36A36 36 0 0 1 34 10L19 4A21 21 0 0 0 0-21ZM0 36A36 36 0 0 1-34-10L-19-4A21 21 0 0 0 0 21ZM-10-2A10 10 0 1 1 10 2A10 10 0 1 1-10-2Z',
 energy:'M-6-36H14L2-6H22L-14 36-2 4H-22ZM-30-16A32 32 0 0 0-26 22L-18 15A22 22 0 0 1-20-10ZM30 16A32 32 0 0 0 26-22L18-15A22 22 0 0 1 20 10Z',
 blast:'M0-36 8-12 34-16 14 2 32 24 6 14 0 36-8 14-32 24-14 2-34-16-8-12ZM0-12 10 0 0 12-10 0Z',
 bleed:'M0-36Q24-2 22 14A22 22 0 1 1-22 14Q-24-2 0-36ZM-6 4Q-10 18 4 22Q-2 12-6 4Z',
 chain:'M-34 22-8-12 4 4 34-24 10 14-2-2ZM-34-14-14-14-18-2ZM14 14 34 14 18 2Z',
 split:'M-34 0H-4L28-28 24-12 8 0 24 12 28 28-4 0ZM16-24 34-30 30-12ZM16 24 34 30 30 12Z',
 blade:'M26-34 34-26-8 16 2 24-6 30-16 20-28 32-34 26-22 14-32 4-26-4-16 6Z',
 nova:'M0-36 7-10 36 0 7 10 0 36-7 10-36 0-7-10ZM0-18A18 18 0 1 0 18 0A18 18 0 1 0 0-18Z',
 zone:'M0-24A34 18 0 1 1-.1-24ZM0-12A20 10 0 1 0 .1-12ZM-26 16Q0 28 26 16L20 26Q0 36-20 26Z',
 wide:'M-36 16A40 40 0 0 1 36 16L24 22A28 28 0 0 0-24 22ZM-24-4A28 28 0 0 1 24-4L14 4A16 16 0 0 0-14 4Z'
}
const ticks=Array.from({length:52},(_,i)=>`<path transform="rotate(${i*360/52})" d="M0-54v${i%13?i%2?2:4:9}"/>`).join('')
const flashes=Array.from({length:14},(_,i)=>{
 const x=67+i*31%65,y=i*23%75-38
 return `<path opacity="${.16+i%4*.16}" d="M${x} ${y}h${6+i%4*5}"/>`
}).join('')
const wing=`<path opacity=".25" d="M55 0H144M48-26H77L99-15H141M48 26H77L99 15H141"/>
  <path d="M56 0H84M115 0H122M65 6H76M72-6H107" opacity=".64"/>
  ${flashes}<path stroke-width="3" d="M84 0H86M57-25H63M96 24H101"/>`
export function perkArt(id,icon){
 const symbol=cuts[id]??cuts[icon]??cuts.damage,k='seal-'+id
 return `<svg class="perkArt" viewBox="0 0 320 140" aria-hidden="true" fill="none">
 <defs>
   <linearGradient id="${k}-metal" x2="24%" y2="100%">
    <stop stop-color="#fff"/><stop offset=".36" stop-color="currentColor"/><stop offset=".48" stop-color="#fff"/>
    <stop offset=".515" stop-color="currentColor"/><stop offset=".79" stop-color="currentColor" stop-opacity=".62"/><stop offset="1" stop-color="#fff"/>
   </linearGradient>
   <radialGradient id="${k}-wash"><stop stop-color="currentColor" stop-opacity=".36"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>
   <pattern id="${k}-grid" patternUnits="userSpaceOnUse" width="4" height="4" patternTransform="rotate(35)">
    <path d="M0 0V4" stroke="currentColor" stroke-width=".8"/>
   </pattern>
   <path id="${k}-cut" d="${symbol}" fill-rule="evenodd" stroke-linejoin="round"/>
 </defs>
 <g transform="translate(160 70)">
   <ellipse rx="144" ry="70" fill="url(#${k}-wash)" opacity=".55"/>
   <g stroke="currentColor" stroke-width=".8">
     <g>${wing}</g><g transform="rotate(180)">${wing}</g>
     <g opacity=".53">${ticks}</g>
     <circle r="60" stroke-width=".6" stroke-dasharray="12 5 14 5 28 25 5.25" opacity=".6"/>
     <path stroke-width="2.7" d="M-59-12A60 60 0 0 1-30-52M59 12A60 60 0 0 1 30 52"/>
     <path d="M0-67 5-62H-5ZM0 67 5 62H-5Z" fill="currentColor"/>
     <circle r="46" stroke-opacity=".49" fill="#050810" fill-opacity=".79"/>
     <circle r="44" fill="url(#${k}-grid)" opacity=".32"/>
     <circle r="44" fill="url(#${k}-wash)" stroke="none"/>
   </g>
   <g class="engraved">
    <use href="#${k}-cut" transform="translate(0 3)" stroke="#000" stroke-width="4" fill="#000"/>
    <use href="#${k}-cut" transform="translate(0 2)" fill="currentColor" opacity=".48"/>
    <use href="#${k}-cut" stroke="currentColor" stroke-opacity=".16" stroke-width="6"/>
    <use href="#${k}-cut" fill="url(#${k}-metal)" stroke="#fff" stroke-opacity=".69" stroke-width=".85"/>
   </g>
 </g></svg>`
}
