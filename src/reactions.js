// 22 edited performances in one local MP3. Each starts on a whole second.
// Leave room for MP3 priming on decoders that retain the first silent frame.
// Vocal gains boosted ~2x for clear, visceral combat presence; paired with
// dedicated soft-limiting and concurrent-voice ducking in sound.js to prevent clipping.
export const groups=[
  {start:0,count:12,seconds:.73,gain:.59},
  {start:12,count:6,seconds:.82,gain:.50},
  {start:18,count:4,seconds:.82,gain:.42}
]

async function load(ctx){
  const response=await fetch('./voices/reactions.mp3')
  if(!response.ok)throw Error('Voice bank unavailable')
  const track=await ctx.decodeAudioData(await response.arrayBuffer())
  if(track.duration<21.82)throw Error('Voice bank incomplete')
  const pcm=track.getChannelData(0),hz=track.sampleRate
  return groups.map(({start,count,seconds})=>Array.from({length:count},(_,i)=>{
    const clip=ctx.createBuffer(1,Math.round(hz*seconds),hz)
    const at=hz*(start+i)
    clip.copyToChannel(pcm.subarray(at,at+clip.length),0)
    return clip
  }))
}

// Keep the grunts common. Space out longer cries, especially in crowds.
// Each group plays all of its takes before reusing any, including across
// rooms. Cooldowns run on audio time, independent of the game clock.
export class Reactions {
  constructor(ctx,random=Math.random){
    this.random=random
    this.next=0
    this.yell=0
    this.cry=0
    this.bags=groups.map(()=>[])
    this.last=[]
    this.ready=load(ctx).then(bank=>this.bank=bank).catch(()=>null)
  }
  take(now,heavy,slow){
    if(now<this.next)return
    const roll=this.random()
    const type=!this.bank||now<this.yell?0:
      now>=this.cry&&roll<(heavy?.19:.095)?2:roll<(heavy?.52:.36)?1:0
    const {count,gain}=groups[type]
    const bag=this.bags[type]
    if(!bag.length)for(let i=0;i<count;i++)bag.push(i)
    let at=Math.floor(this.random()*bag.length)
    if(bag[at]===this.last[type])at=(at+1)%bag.length
    const index=this.last[type]=bag.splice(at,1)[0]
    const rate=(.966+.071*this.random())*(heavy?.96:1)*(slow?.9:1)
    // Balanced spacing: responsive on rapid kills while preventing horde vocal chaos
    this.next=now+(type?.44:.31)/rate
    if(type)this.yell=now+1.35
    if(type===2)this.cry=now+3.6
    return {clip:this.bank?.[type][index],rate,gain,delay:.055+.038*this.random()}
  }
}
