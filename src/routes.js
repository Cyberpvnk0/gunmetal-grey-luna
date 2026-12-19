import {missions,favors} from './frequency.js'
import {storyVenues as venues} from './venues.js'

// Each setup banks a concrete asset. Peaceful jobs keep the public suit.
const setup=(venue,name,asset,intro,tasks,publicJob=false)=>({venue,name,asset,intro,tasks,publicJob})
const stops=[
 [setup(16,'The charity sale','Auction paddle','kit|See the horse? Lot seventeen. Today we buy our way into Friday’s auction.',
 [['listen','Hear the curator’s reserve price','kit|She wants three bids. Wait for her to finish each number.'],['bid','Qualify for lot seventeen','kit|You’re on the list. They’ll send the paddle over to table six.']],true),
 setup(20,'The roof garden','Private lift','june|Sinclair’s board meets above the garden. Get me a way upstairs.',
 [['secure','Clear the rooftop landing','ox|Roof’s ours. I can bring Naomi up.'],['pulse','Link the gallery lift','lucas|The car goes straight up to the auction floor.']])],
 [setup(44,'Return to sender','Trustee address','harry|The clerk’s at home. Find the address on the returned dividend slips.',
 [['search','Compare dividend slips','ro|Three checks. Same address.'],['relay','Send the address to Harry','harry|I used to sign those for him. I can get us a meeting.']]),
 setup(15,'The minority vote','Proxy votes','harry|We need the unprinted pages from the third shift.',
 [['hold','Finish the missing print run','harry|Two votes short. Turn the stack over.'],['use','Collect the proxy forms','ro|That makes a majority. Convene the board.']])],
 [setup(17,'Fish out of water','Shipping marks','ox|Look for a vulture stamped under the scales.',
 [['search','Check the empty crates','ox|Blue chalk is Vincent. Red is Scar.'],['use','Compare the freight seals','ox|Same serial number on both.']]),
 setup(33,'Last truck out','Cargo trailer','kit|Loading bay closes in fourteen seconds once you punch in.',
 [['start','Clock in as the driver','kit|Trailer’s moving!'],['rush','Catch the outbound truck','kit|I’m riding with you. Slide over.']])],
 [setup(41,'Coffee in the park','Dinner address','inez|You picked a park with no coffee shop. I brought a thermos.',
 [['listen','Join Elena by the path','inez|Dad says Vincent books the whole restaurant every Thursday.'],['use','Read the invitation','ro|Two seats. One for someone who’s been dead twenty-five years.']],true),
 setup(26,'House guest','Dinner jackets','june|Rosa has the tailor bring a spare suit here. Check the name.',
 [['start','Call the tailor’s lift','june|It’s going down. Run.'],['rush','Meet the tailor downstairs','june|Two jackets. Looks like we’re on the list.']])],
 [setup(28,'The B side','Studio number','kit|My friend recorded every con. Told me I’d want them when I was old.',
 [['listen','Play the test pressing','kit|God. That’s what I sound like?'],['sync','Isolate the studio number','lucas|That studio has a house account at the Flamingo.']]),
 setup(19,'Sparring partner','VIP wristbands','ox|The club’s doormen train here. One of them kept the evidence.',
 [['secure','Hold the ring for Jonathan','ox|I got him up. He’s talking.'],['use','Collect the guest bands','kit|Two passes. Save the pink one for me.']])],
 [setup(34,'The missing minute','Watch receipt','ro|Jamie’s mom found a claim ticket in his jacket. He dropped the watch off on Tuesday.',
 [['listen','Speak with the jeweler','tape|Sweet kid. Always asked me to set it fifteen minutes fast.'],['use','Read the collection ticket','ro|A man with a scar collected it yesterday.']],true),
 setup(6,'Borrowed wheels','Motorcycle','ox|If we find him I’ll drive. You’ll need to keep up.',
 [['hold','Wait for the tow lift','ox|It’s the black bike behind the van.'],['sync','Release the turntable','ox|We’ve got a way home.']])],
 [setup(23,'Fifteen minutes early','Jamie’s notebook','kit|His mother said he’d want you to have it. Take your time.',
 [['listen','Stay with Jamie’s family','tape|He kept a list of things he wanted to ask you. It’s quite long.'],['use','Open the notebook','ro|He found a second payroll at Parallax.']],true),
 setup(9,'Second payroll','Board itinerary','lucas|The second payroll’s on the private exchange. I’ll pull it for you.',
 [['pulse','Reconcile the duplicate entries','june|Lucas, why are you on here?'],['hold','Save the board itinerary','lucas|You’re looking at contractors. I did a job for them in college.']])],
 [setup(22,'Visiting hours','Surgeon’s statement','june|Jonathan’s in recovery. Wait here while I get his wife.',
 [['listen','Wait by Jonathan’s bed','ox|Naomi, I can hear you out there. Come sit down.'],['use','Sign for the report','aaron|My boss asked for a copy ten minutes before Jon got here. You got a minute?']],true),
 setup(11,'The last local','Court docket','aaron|Third car from the front. He got off at Canal without the folder.',
 [['search','Find Caldwell’s missing pages','aaron|See the correction in red? That’s my old captain.'],['secure','Hold the platform for Caldwell','aaron|That’s enough for a hearing. Meet me at court.']])],
 [setup(46,'A chair for Rosa','Guest roster','kit|Rosa’s holding court in the high-limit room. Bid when I nod.',
 [['bid','Take Rosa’s invitation','rosa|You’re a terrible liar, Dominic. I find it charming.'],['use','Read the seating plan','kit|Scar and Vincent at the same table. That’s new.']],true),
 setup(7,'White orchids','Summit delivery','june|I’m on the flower order. I need the penthouse number.',
 [['search','Check the delivery cards','june|Rosa ordered forty-one orchids.'],['relay','Send the penthouse number','kit|Freight car’s waiting. I’ll take the flowers.']])],
 [setup(14,'The scholarship','Foundation seal','harry|This is where I brought you after Christmas. They let you pick out your own school.',
 [['listen','Hear Harry’s account','harry|You asked how much I’d been paid. I said nothing. That was true.'],['use','Read the list of beneficiaries','ro|Forty-one children. They put us in alphabetical order.']],true),
 setup(49,'After the blackout','Archive power','inez|The archive closes at sunrise. Give me enough power to read it.',
 [['start','Engage the reserve cell','inez|The other end, Alex. I’ll hold this one.'],['rush','Start the second generator','inez|The observatory’s lit up.']])],
 [setup(43,'All passengers','Evacuation buses','aaron|The drivers won’t pull in with Vultures on the concourse.',
 [['secure','Secure the bus concourse','aaron|Keep the aisle free. We’ve got wheelchairs.'],['hold','Wait for the final bus','kit|Elena’s got them. I’m heading back.']]),
 setup(27,'Runaway','Express access','ox|The express is moving. Naomi needs a way onto it.',
 [['start','Open the platform shunt','ox|Watch the clock.'],['rush','Board the passing express','june|I can see Rosa. Keep the passengers down.']])],
 [setup(36,'Below the tower','Service lift','ox|I’ve got your lift on the board. Go all the way down.',
 [['pulse','Balance the boiler gauges','ox|Pressure’s good. Call it up.'],['secure','Hold the basement landing','kit|Stairs are clear. I’ll stay here with Naomi.']]),
 setup(4,'The last call','Hostage locations','inez|There are families inside. Give me a voice on every floor.',
 [['search','Count the occupied floors','aaron|All but one floor accounted for.'],['hold','Patch Elena through to the last family','inez|I’ve got them. We can go.']])]
]
const jobs=[
 setup(48,'Private screening','Film canister','june|The editor kept a print in the projection booth.',[['listen','Hear the raw take','june|That’s her voice.'],['use','Take the film','june|I know a studio that can transfer it.']]),
 setup(31,'Practice ice','Recital date','ox|They used to pin the recital dates up in the lobby.',[['use','Find the team photo','ox|That’s my girl.'],['sync','Read the scoreboard clock','ox|Saturday at ten. The reel’s at the gym.']]),
 setup(38,'The old neighborhood','College letter','kit|We played cards here after school.',[['search','Ask after the family','kit|His daughter got into college.'],['use','Pick up the letter','kit|Tuition. I think I can do that.']])
]
const branches={
 1:[0,setup(32,'On the record','Trustee address','aaron|Your clerk gave the paper an interview. Pick up the transcript.',[['listen','Hear the clerk’s interview','tape|The trustee prints twice. One for the union, one for the bank.'],['use','Collect the address','aaron|That print shop’s still in Greenpoint. My uncle works there.']],true)],
 3:[2,setup(13,'Steam and mirrors','Dinner address','rosa|Come to the baths. Leave your men outside.',[['listen','Meet Rosa at the pool','rosa|My father kept your father’s place card.'],['use','Take Rosa’s invitation','rosa|Thursday. Be punctual.']],true)],
 6:[5,setup(25,'Chain of custody','Jamie’s notebook','aaron|The watch led us to a courier. He kept the shipping notes.',[['secure','Hold the sorting line','aaron|He turned in a notebook, too.'],['use','Read Jamie’s last entry','ro|Two payrolls. Both at Parallax.']])],
 10:[9,setup(0,'Protective custody','Evacuation ferry','aaron|Harry gave me a name. The harbor captain owes us.',[['escort','Find the harbor captain','aaron|Get her to the wheelhouse.'],['lead','Bring her to the ferry','aaron|I’ll have a boat waiting for the families.']])]
}
export const consequences={
 0:['Harry protects the clerk. Trace the mail.','Caldwell finds a lead at the newspaper.'],
 2:['The workers disappear. Elena has a lead.','Rosa opens the baths to you.'],
 5:['Visit Jamie’s family in private.','Caldwell follows the courier trail.'],
 9:['Elena arranges buses at the terminal.','Harry’s testimony gets the families a ferry.']
}
export function routeFor(s,side=s.side){
 const job=side>=0?favors[side]:missions[s.next]
 if(!job)return []
 const branch=side<0&&branches[s.next]
 const alt=branch&&s.answers[branch[0]]===1
 const legs=side>=0?[jobs[side]]:[alt?branch[1]:stops[s.next][0],stops[s.next][1]]
 const route=legs.map(({venue,name,intro,tasks,asset,publicJob},i)=>({
   time:job.time,giver:job.giver,venue,name,intro,tasks,asset,publicJob,approach:true,
   brief:tasks[0][1]+'. '+tasks.at(-1)[1]+'.',
   consequence:i===0&&branch?consequences[branch[0]][alt?1:0]:null
 }))
 route.push(job)
 if(job===missions[5])route.push({ride:true,name:'FDR Drive',time:'02:28',intro:'ox|Everybody in? Good. Alex, stay with the van.'})
 return route
}
export function stageFor(s){
 const route=routeFor(s)
 return s.leg==null?(s.side>=0?favors[s.side]:missions[s.next]):route[s.leg]
}
export function stageName(stage){return stage.ride?stage.name:venues[stage.venue].name}
export function advanceRoute(s){
 const route=routeFor(s)
 const i=s.leg??route.findIndex(m=>!m.approach)
 if(!route[i+1])return false
 s.leg=i+1
 return true
}
