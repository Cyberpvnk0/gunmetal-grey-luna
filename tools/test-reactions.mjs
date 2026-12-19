import assert from 'node:assert/strict'
import test from 'node:test'
import {Reactions} from '../src/reactions.js'
import {Sound} from '../src/sound.js'

// One marker per second makes each slot identifiable after slicing.
async function reactions(t,roll){
  t.mock.method(globalThis,'fetch',async()=>new Response())
  const ctx={
    decodeAudioData:async()=>({duration:22,sampleRate:100,getChannelData:()=>Float32Array.from({length:2200},(_,i)=>Math.floor(i/100))}),
    createBuffer:(_,length)=>({length,copyToChannel(data){this.slot=data[0]}})
  }
  const r=new Reactions(ctx,()=>roll)
  assert.ok(await r.ready)
  return r
}

test('Every voice group cycles through its recordings before repeating',async t=>{
  for(const [roll,start,length] of [[.85,0,12],[.2,12,6],[.01,18,4]]){
    const r=await reactions(t,roll)
    const ids=Array.from({length:length+1},(_,i)=>r.take(i*5).clip.slot)
    assert.notEqual(ids[length],ids[length-1])
    assert.deepEqual(ids.slice(0,length).sort((a,b)=>a-b),Array.from({length},(_,i)=>start+i))
  }
})

test('Crowds leave breathing room between cries, even in Focus',async t=>{
  const r=await reactions(t,.01)
  const cry=r.take(0,true,true)
  assert.ok(cry.clip.slot>=18&&cry.rate>.8)
  for(let i=0;i<100;i++)assert.equal(r.take(i/200,true,true),undefined)
  const grunt=r.take(.9,true,true)
  assert.ok(grunt.clip.slot<12&&grunt.gain>cry.gain)
  const yell=r.take(1.7,true,true)
  assert.ok(yell.clip.slot>=12&&yell.clip.slot<18)
  assert.ok(r.take(3.4,true,true).clip.slot<18)
  assert.ok(r.take(5,true,true).clip.slot>=18)
})

test('Hero deaths, SFX mute and source saturation do not spend a reaction',async t=>{
  const sound=new Sound()
  sound.reactions=await reactions(t,.75)
  sound.ctx={currentTime:0}
  sound.sfx={gain:{}}
  const calls=[]
  sound.play=(...args)=>{if(args[0]?.slot!=null)calls.push(args)}
  const death=(hero=false,x=1)=>sound.event({hero:{x:0,z:0},time:0},{type:'death',style:1,x,z:0,hero})
  death(true)
  sound.sfx.gain._target=0
  death()
  sound.sfx.gain._target=1
  sound.voices=46
  death()
  assert.equal(calls.length,0)
  sound.voices=0
  death()
  death()
  assert.equal(calls.length,1)
  sound.ctx.currentTime=1
  death(false,-7)
  assert.ok(calls[0][1]>calls[1][1]&&calls[0][3]>0&&calls[1][3]<0)
})

test('Enemy deaths lift the voice and impact by 2 dB plus 25% while player deaths keep their level',()=>{
  const sound=new Sound()
  sound.ctx={currentTime:0}
  sound.sfx={gain:{_target:1}}
  sound.reactions={take:()=>({clip:{},gain:.2,rate:1,delay:0})}
  const gain=[]
  sound.play=(_,value)=>gain.push(value)
  for(const hero of [false,true])sound.event({hero:{x:0,z:0},time:0},{type:'death',style:1,x:0,z:0,hero})
  for(const [i,base] of [.2,.56].entries())assert.ok(Math.abs(20*Math.log10(gain[i]/(1.25*1.08*base))-2)<1e-5)
  assert.equal(gain[2],.96*1.08)
})

test('A missing recording bank leaves the procedural fallback available',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:404}))
  const r=new Reactions({})
  assert.equal(await r.ready,null)
  const v=r.take(0)
  assert.equal(v.clip,undefined)
  assert.ok(v.rate>0&&v.gain>0)
})
