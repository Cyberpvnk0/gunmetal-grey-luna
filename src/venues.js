import {scatterProps} from './breakables.js'
import {extend} from './operations.js'
import {Builder,random} from './build.js'
import {shell} from './venues-shell.js'
import {fitout} from './venues-props.js'
import {details} from './venues-details.js'

// Plans are read from the entry towards the exit. Each word is a transverse
// section of the building, left to right as seen by the player.
// a–d select from that venue's furniture list, upper case turns a set 90°.
// A dash is a solid partition, + is glass, | a longitudinal wall, # a pillar.
const plans=[
  ['South Ferry','Battery Park',0,24,56,-1,1,'pier',0x48daff,0xff822f,'DEPARTURES','boat bench kiosk bag',
   'c..dB B.ab. b.#.b --.-- d.aa. a..db .c|.a b.|b. ac..d'],
  ['Needle Works','Long Island City',1,22,54,0,-2,'mill',0xff714c,0x4fd8da,'SIDE B','press vinyl box reel',
   'b...c aa.#d c.B.b .+.+. d.a.c C.a.C ---.. b..ad .bd.a'],
  ['Vesper & Sons','Green-Wood',3,20,52,1,0,'grand',0xffd67e,0x9463ff,'IN MEMORIAM','casket pew wreath candle',
   'c.d.. D.A.d --.-- bb.bb bb.bb c.A.c #...# d.a.d c...c'],
  ['Lucky Eight','Chinatown',5,20,50,-1,2,'club',0xff276a,0x31edff,'INSERT COIN','arcade claw game vending',
   'd..aA A.C.A A...b +.--- d..Aa a.b.C A.c.A ..++. ba..d'],
  ['Beacon Nine','Roosevelt Island',4,22,58,2,-1,'roof',0xff3838,0x54ccff,'ON AIR','mast dish hvac rack',
   'ca.d. #.cb. c..aa .---. b..cd .AD.a d..ba -.+.+ b..dc'],
  ['Night Court','Civic Center',3,24,54,0,0,'grand',0xf6c67e,0x60bef0,'COURTROOM 3','bench jury desk files',
   'b..bd +.c.+ d.#.d --.-- aa.aa aa.aa c...c .b.b. d.c.d'],
  ['Pier 76','Hell’s Kitchen',0,26,60,-2,1,'pier',0xff9424,0x38e4ce,'IMPOUND','car fence tool barrier',
   '.c.da a.a.a a..bc ..--- da.c. .a.aa c.d.a --.b. a.c.d'],
  ['The Orchid House','The Bronx',3,22,56,2,-2,'glass',0x73efb5,0xff65c7,'TROPIC ROOM','orchid palm pond bench',
   'a.d.. c.aba a...a .bcb. ++..+ d.a.d ab.a. .c.bD .ad.c'],
  ['Salt Shed','SoHo',1,26,60,-2,0,'mill',0x58e8ed,0xff8141,'ROCK SALT','salt loader drum box',
   '..a.c c.d.a ab..d aa.|. .c.|b c.bda .--.. a..cc ad.ba'],
  ['Crosswire','Civic Center',5,20,54,0,1,'mill',0x6deaff,0x9441ff,'TRUNK LINE','rack reel desk battery',
   'd...b c.aa. A#..c A.a.A .d..A +.--- b.c.d A.D.A a.b.a'],
  ['The Orpheum','Flatbush',1,24,56,-1,0,'velvet',0xf12a45,0xffc86a,'FINAL SHOW','row piano case trunk',
   'd..bb -.c.- Aa.aa aa.aa .d.c. aa.aa ca..d #.B.# d...C'],
  ['Essex Street','Lower East Side',3,18,62,1,-1,'rail',0x4ee7cd,0xffac38,'UPTOWN','bench ticket bag kiosk',
   'a.c.d .#.#. .AcA. d...c ++.+. b.a.B ..#.. D.#.a c..bc'],
  ['Cold Spring','Sunset Park',1,20,48,0,1,'brick',0x5ceafc,0xf468af,'WASH & FOLD','washer cart bench vending',
   'd...c A.b.A AAB.A ..a.. .+++. c.b.d a.a.b Ab..A c.a..'],
  ['Atlantic Baths','Brighton Beach',3,22,58,1,0,'pool',0x42dffc,0xff997d,'STEAM ROOMS','pool towel bench palm',
   'c.B.d .b.b. ++..+ a..dc a.a.a d.a.a +..++ .Bc.b d...c'],
  ['All Saints Chapel','Morningside',1,20,54,0,-1,'chapel',0xff9b35,0xbc57ff,'SANCTUARY','pew candle organ wreath',
   'b...b #.d.# aa.aa aa.aa #...# aa.aa b...b d.c.d b..cb'],
  ['Greenpoint Printworks','Greenpoint',1,24,60,2,2,'mill',0xf9bb47,0x49c6ff,'LATE EDITION','print reel box desk',
   'c.a.. b.d.b .aa.c a...c -.--- d.b.d a.a.b .c..a bc.c.'],
  ['Chroma Gallery','Chelsea',3,24,56,-2,1,'gallery',0xe557fa,0x4cf8ec,'AFTERIMAGE','sculpt canvas bench sphere',
   '.c.d. A.|.B c.|.a d.b.. .--.c B..bA .a.#b c.#.. b.d.a'],
  ['East River Fish Market','Hunts Point',0,24,54,-1,-2,'pier',0x6abaff,0xff6e4b,'FRESH CATCH','fish boat box freezer',
   'd..aa A.c.. A.abB c..c. --.-- a.a.d A.c.d .b.ac .adcb'],
  ['Nine Ball','Bushwick',5,20,54,2,-1,'club',0x32ecb4,0xff496e,'OPEN TABLE','billiard stool table jukebox',
   'b.c.d a.a.a .b.b. a.a.a .cd.. --..- d.aa. b.a.c c...b'],
  ['Red Line Boxing','East Harlem',1,22,50,0,2,'brick',0xff433b,0x68c6ff,'ROUND 12','ring bagstand bell bench',
   'd...c b..bB .---. d..d. .aa.c .aa.. #...# b.d.b cdb..'],
  ['Radio City Roof','Midtown',4,24,56,2,0,'roof',0xf2407a,0x5f88ff,'WAVE 88','tower mast hvac kettle',
   'bc.a. a..C. .d.#d c.B.c a..cD .+++. B..bc c.b.c d...b'],
  ['Dime Savings Bank','Downtown Brooklyn',3,26,52,0,0,'grand',0xffdf8d,0x4289e6,'SECURE VAULT','vault desk gold kiosk',
   'd...d #.b.# b.b.b +.+.+ c...c B.a.B c.c.c -..-- a...a'],
  ['Kings County ER','East Flatbush',3,20,60,-1,1,'clinic',0x63e3e9,0xff3f56,'EMERGENCY','bed med cart desk',
   'c..db .bb.c ++..+ b.A.b c.|.a A.|.A b...d .+.+. ad..b'],
  ['Cypress Cemetery','Ridgewood',4,24,58,-2,-2,'garden',0x94bcfc,0xfac872,'REST GARDENS','grave palm wreath statue',
   '.a.ac ab..a .ac.a a.D.a b.a.c a.ab. a...a ..dca .cb.a'],
  ['Double Shift','Tribeca',1,18,50,2,0,'brick',0xff5845,0x7ffff0,'ALL NIGHT','booth diner stove jukebox',
   'a.b.. a.b.d a.b.a .d..a +--.. c.c.b .cb.. a..ca d...c'],
  ['Express','Maspeth',1,26,56,1,2,'mill',0xffb92a,0x4a94ff,'OVERNIGHT','belt box cart rack',
   'bcd.. .a.A. ba.Ab ..c.a --..- c.a.b b.|.d c.|.b d.c..'],
  ['Parkside Motel','Queens Village',6,22,60,-2,1,'motel',0xf33f8b,0x40d9fb,'VACANCY','car bench vending palm',
   '..a.b cb..d b.a.c d.a.b .---. a.c.a ..d.a b.a.b ac..d'],
  ['Tunnel Service','Bowery',1,18,60,0,-1,'rail',0xffa62b,0xf25337,'TRACK CREW','reel barrier drum cart',
   'ab..c .#.bd c...a ..|.c d.|.a .a.#. .---. ca..c b..ad'],
  ['Astor Records','East Village',5,20,48,1,1,'velvet',0xff5d7b,0xe8bd66,'NEW RELEASES','vinyl turntable desk arcade',
   'ab... aa.aa .c..d .+++. ba.aB a..aa a.c.a ..a.. dc..b'],
  ['Midnight Bowling','Woodside',5,22,56,0,-2,'club',0x784aff,0xf44b87,'STRIKE','lane ballrack bench vending',
   'd...d c.c.b .b.b. a.a.a a.a.a a.a.a ..b.. b.c.b .d..c'],
  ['Long Island Sound','Queens',1,20,54,2,0,'velvet',0xff735e,0xca67ff,'STUDIO A','mixer piano rack case',
   'dc.d. .b..c c.+.c .a.a. c.d.c ++..+ b.#.d d.b.. c...a'],
  ['Swan Lake Ice Rink','Flushing',3,26,54,-1,0,'pool',0x7cdcff,0xc06aff,'OPEN SKATE','ice skate bench kiosk',
   'b..db c.b.c .++.. a...a a.a.a a...a ..++. b.c.b d...d'],
  ['Fulton Newsroom','Financial District',1,24,58,0,0,'brick',0xff595c,0x5adaff,'CITY DESK','desk files print tv',
   'd...b a.aa. .aa.a -..-- A.c.A A.a.A .b.b. ++.+. d...c'],
  ['Gansevoort Loading Dock','Meatpacking',6,24,60,-2,2,'brick',0xff7735,0x6faaff,'RECEIVING','loader box drum freezer',
   '.b.ab a..c. .ab.d b.c.b ..--- ac..d .|.aa b|.c. bda..'],
  ['Crown Jewelers','Diamond District',3,18,52,0,-1,'gallery',0xffcf65,0xa871ff,'PRIVATE SALES','jewel gold desk statue',
   'a...a .d.d. b.a.b .++.. A.c.A A..aA -.--- .d..c b..ba'],
  ['The Pink Flamingo','Upper West Side',5,22,50,1,-1,'club',0xff3773,0xc77cff,'LIVE MUSIC','sofa palm bar piano',
   'ba..d .C.ab a...C +..++ d.B.a .c.c. a.d.a C.a.C b..ab'],
  ['Baltic Boiler Room','Red Hook',1,20,56,-1,1,'mill',0xff591c,0x60f4e2,'PRESSURE','boiler reel rack drum',
   'a..dc .d..b bc.a. -..-- a.a.a c.|.d b.|.c .d.d. ab..a'],
  ['Queens Auto','Astoria',6,26,58,2,-1,'brick',0xfe8f24,0x42e7ef,'BODY SHOP','car tool tire lift',
   'bc.a. d..c. .a.ab c.bb. .---. b.c.d d...d .ab.. c..ab'],
  ['Canal Street Bazaar','Chinatown',0,22,58,1,-2,'brick',0xf63b43,0xff9f44,'NIGHT MARKET','fruit fish vinyl box',
   'ab..d ..c.a a.b.a cb..d .++.. d.a.c .b#.. ..aba .cd.b'],
  ['West Side Gym','Hell’s Kitchen',3,22,50,0,1,'glass',0x4bd3ff,0xf36173,'TRAIN HARD','gym treadmill bench towel',
   'd...b a.a.c b.b.b .cc.. --.-- .ad.b C.|.a a.|.c c.d..'],
  ['Pan Atlantic Cargo','Port Morris',0,26,62,2,-2,'pier',0xee6536,0x75a5f9,'CONTAINER 4','container loader box drum',
   'a.dc. a..ba d.a.a b.aa. c...a --..- .a.da .ab.c .d.cB'],
  ['Zebra Crossing','Prospect Park',4,26,56,-1,2,'garden',0x68dfac,0xffc66b,'GARDEN WALK','palm bench pond statue',
   'a..db .c.a. b.c.b a..ca .a.b. d...a bc.c. a.ab. bcd..'],
  ['Little Odessa','Brighton Beach',1,18,48,0,1,'brick',0xda4365,0x48f5f8,'CUT & SHAVE','barber towel sofa vending',
   'b...c a.b.a a...a .+.++ c..bd a.b.a b..bc .a.a. c.d..'],
  ['Continental Station','Port Authority',3,24,62,-2,2,'rail',0x5bc1ee,0xffbf57,'GATE 14','ticket bench bag kiosk',
   '.c.bd b.b.b a.c.a ++..+ cb..d #.b.# b.b.b .c.c. bd.a.'],
  ['Dead Letter Office','Midtown',1,20,54,2,-1,'grand',0xc72c49,0xeda748,'UNCLAIMED','mail desk cart files',
   'bc.d. a.a.a ac..d .---. b.a.b .d.c. A..dA A.b.A c..ca'],
  ['Hudson Penthouse','Hudson Yards',3,26,54,0,2,'glass',0xffac67,0x57ddff,'RESIDENCE 88','sofa piano bar orchid',
   'd...d a.b.c c..Cb .+.+. b...d .a.a. d.c.d --..- b.da.'],
  ['Laundered Money','Koreatown',5,24,56,-1,0,'velvet',0xff4c7c,0xffbd4d,'HIGH LIMIT','roulette slot table bar',
   'b..db .c.c. b.a.b ..a.. -..-- d.c.d a..a. .b.b. a...a'],
  ['North End Observatory','Inwood',4,24,54,2,-1,'roof',0x875aff,0x4bc7ff,'NORTH STAR','scope dish sphere bench',
   'c.a.. b..bd .#.#. a.c.a .bd.. ..+++ a..da .c.b. d..bc'],
  ['Dusk Cinema','Lower East Side',5,22,54,0,0,'velvet',0xd93058,0x7369ef,'SCREEN 02','row vending ticket reel',
   'b...b .c.d. --.-- aa.aa a.aaa aa.aa aaa.a aa.aa b...d'],
  ['Blackout Substation','Williamsburg',0,24,58,-2,1,'roof',0xf85237,0x83baff,'HIGH VOLTAGE','coil battery mast reel',
   '..bda a.#.b c.b.a .--.. bd.a. .C.aC d...d .+.+. ca..b']
]

// Keep story sets out of the seeded Endless rotation.
const operations=[
 ['Synapse Benefit','Midtown',3,26,66,-1,1,'gallery',0xfad396,0x5caaff,'SYNAPSE','canvas sculpt bar piano','a...a b...b .c.d. .#.#. ..+.. a...a .b.b. --.-- d...c'],
 ['Bellanti Social Club','Little Italy',3,22,58,1,-1,'velvet',0xe5a55d,0xd2374b,'FAMIGLIA','table sofa bar palm','c..bd b..ab d...d .+.+. aa.aa .b.b. .--.. d.a.c a...b'],
 ['The Glass Waltz','Lincoln Square',3,28,66,-2,0,'grand',0xffbf76,0xbc75fb,'HALE FOUNDATION','piano orchid table statue','b...b c...c d...d .b.b. a...b c...c ++..+ d...d b.a.b'],
 ['Parallax Holdings','Park Avenue',5,24,68,0,-1,'glass',0x849bff,0xe34672,'PARALLAX','desk rack files sofa','a.a.a a.a.a ++..+ b...b d.#.d c..cb .--.. a...a b.d.c'],
 ['Hudson Express','West Side Line',3,16,74,0,0,'rail',0x55c8fc,0xff5935,'EXPRESS','bench bag ticket kiosk','a...a b...a --.-- a...a b...b --.-- a...a a...b c...d'],
 ['Virelli Global','Financial District',3,28,74,1,0,'glass',0xd2ae72,0x879ef2,'VIRELLI GLOBAL','statue desk sofa gold','a...a b.b.b c..dc .+.+. b...b ..#.. .b.b. --.-- a...a']
]
// Keep legacy indices for archived maps. Transverse walls alternate their
// openings so the sightline breaks well before the next encounter.
const switchbacks=[
 ['Signal Exchange','Midtown',5,24,64,2,-2,'mill',0x4fefff,0xff7680,'RELAY 09','rack reel desk battery','a..b. ----. c.#.. ..d.a .---- ..#.b a.c.. ----. ...b.'],
 ['Orpheum','Bowery',5,24,62,-2,2,'club',0xff3072,0x89aaff,'SOUND CHECK','arcade claw game vending','b...d .---- ..a.b c..#. ----. ..c.. a...d .---- b...c'],
 ['Seawall','Red Hook',0,26,67,2,-1,'pier',0xefbe4d,0x40f0cb,'GATE 8','car fence tool barrier','a.b.. ---.. .d.|. ...|c ..--- ..a.. b.d.. ----. .c...'],
 ['Sunken Garden','Flushing',3,26,66,-1,1,'glass',0x3becad,0xfa88bc,'FERN HOUSE','orchid palm pond bench','a..bd .---. .b|a. ..|.. --.-- c...a .---- ...d. b...c'],
 ['Verdict','Tribeca',3,24,63,1,-2,'grand',0xffaf57,0xaa99ff,'COURT 12','bench jury desk files','a.c.. ----. .d... .--.. .|..b .|.-- ..... .---- c.a..'],
 ['Ghost Press','DUMBO',1,24,64,0,1,'mill',0xf94728,0x64d7ff,'PRINT HALL','press vinyl box reel','...db .---- ..a.. --..c ..|.. b.|.d ..|.. ---.. a..c.'],
 ['Cloudbreak','Chelsea',4,24,63,2,0,'roof',0x7596ff,0xff5588,'RELAY WEST','mast dish hvac rack','d..c. ----. a.... .--.b ..|.. ..|.. .--.. ..b.a c...d'],
 ['Sable Vault','Wall Street',3,24,64,-2,1,'grand',0xb7baf9,0xf8ba72,'DEPOSIT 7','bench jury desk files','..b.c ..--- .a..d ----. .b... c..d. .---- ..#.. a...b'],
 ['Floodgate','East River',0,26,68,1,-2,'pier',0x59cfff,0xff7353,'DRY DOCK','boat bench kiosk bag','b...c ----. ..d.. .a... ..--- .|..b .|.c. .|... ...d.'],
 ['The Kiln','Queens',1,26,68,-1,2,'mill',0xf08325,0x7e99fa,'REFINERY','salt loader drum box','a..cd .---- ...a. --.-- b...c ----. ..#.. .d.a. b..c.'],
 ['North Annex','Harlem',3,26,65,2,-1,'glass',0xff4574,0x4bcefa,'NORTH WING','desk rack files sofa','a...d ---.. .c.#. .---- ..a.. ..#b. ----. d.... ..c.b'],
 ['Dead Letter','SoHo',1,24,61,-2,2,'mill',0x8c56ff,0xf9c171,'SORTING','rack reel desk battery','d..a. .---. b..|. --.|. ..c.. ----. b.a.. ..--- c...d']
]
const passages=[["Hester Cut","a..b. .|.c. .|.-- ..d.a ----. .b.c. --.-- a.|.b ..|.."],["Velvet Rope","a..|b .--|. ..c.. .---- d...a --.-- b...c ---.. ...d."],["King Slip","a.b.. .---. .|.c. .|.d. ..--- b..a. ----. ...b. .c.a."],["Mercy Ward","..|.d a.|.. --.-- d...b .--.. .|.c. .|.-- a..b. ..#.."],["Lower Arcade","..b.. .---- a..c. .---. ..|.. ..|.b --.-- ..d.. a...c"],["Crucible","..a.. ---.. .b..c ..--- ...d. .---. .|..b .|.-- ...a."],["Heliport","..a.. --.-- .|... .|.b. ...-- c.d.. ----. ...a. .b..d"],["The Exchange","b..a. .---- .c... ---.. ..a.d ..|.. .--.. ..b.c ...d."],["The Canopy","b..a. .---. .|.|. ..d.. --.-- c.a.. .---. d.|.b ..|.."],["Atlantic Row","..b.c ----. a...d ..|.. --|.. ...b. .---- ...a. --..c"],["Wind Tunnel","a.b.d ---.. .c.|. ...|. --... a..b. .---- .c.|. d..|."],["The Catwalk","..a.. --.-- .|..c .|..b ..--- ..a.. .---. c.|.d ..|.."]]
// Alternate neighbourhoods and refit every passage with its own floor plan.
for(const [i,[name,plan]] of passages.entries()){
 const row=switchbacks[i].slice()
 row[0]=name;row[3]=26;row[4]=68;row[5]*=-1;row[6]*=-1
 if([0,7,9].includes(i))row[2]=6
 ;[row[8],row[9]]=[row[9],row[8]]
 row[10]=name.toUpperCase();row[12]=plan
 switchbacks.push(row)
}
const describe=(rows)=>rows.map(([name,area,level,w,d,entry,door,style,accent,fill,banner,furniture,plan],index)=>({
  name,area,level,w,d,entry,door,style,accent,fill,banner,index,
  furniture:furniture.split(' '),rows:plan.split(' ')
}))

const all=describe(plans.concat(operations))
export const venues=describe(plans.concat(switchbacks))
export const storyVenues=all
export function venueMap(index,story=false){
  const v=story&&all[index]?extend(all[index]):venues[index]
  if(!v)throw new RangeError('Unknown New York venue '+index)
  const m=new Builder(v.level)
  m.venue=index;m.venueName=v.name
  m.rand=random(Math.imul(index+1,0x7f4a7c15))
  m.bounds(v.w,v.d,v.entry*v.w/5,v.d/2-2,v.door*v.w/5,-v.d/2+2)
  shell(m,v)
  fitout(m,v)
  details(m,v)
  if(v.wing){
    const dz=(v.d-8)/v.rows.length
    for(const side of [-1,1]){
      const z=side*(v.rows.length-9)*dz/2+dz*.5
      m.sign(v.wing,0,.073,z+1.43,4.2,.76,v.fill,0x131b28,0,-Math.PI/2)
      for(const edge of [-1,1]){
        const x=edge*(v.w/2-.33)
        m.box(x,1.44,z,.21,2.88,.44,m.metal(0x373239))
        m.box(x-edge*.12,1.54,z,.053,2.49,.11,m.neon(v.accent))
        m.light(x*.83,1.75,z,v.accent,6,1.44)
      }
    }
  }
  scatterProps(m,index<50?index:story?[16,35,45,9,43,34][index-50]:[9,3,5,6,4,1,8,4,0,7,16,9][(index-50)%12],v.accent)
  return m
}
