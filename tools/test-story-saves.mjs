import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newCampaign} from '../src/campaign.js'
import {campaignAt,changeSlot,restoreSlots,slots} from '../src/story-saves.js'

test('The active campaign remains at the legacy key and is stored exactly once',()=>{
 const save={campaign:{...newCampaign('hard'),cash:7805,mastery:{0:{xp:250,parts:[],modifier:'none'}}}}
 const settings={}
 restoreSlots(save,settings)
 const old=structuredClone(save.campaign)
 assert.equal(save.activeSlot,0)
 assert.equal(old.cash,7805)
 for(const i of [1,2])assert.ok(changeSlot(save,settings,()=>true,i,newCampaign('easy')))
 const disk=JSON.parse(JSON.stringify(save))
 restoreSlots(disk,settings)
 assert.deepEqual(campaignAt(disk,0),old)
 assert.equal(disk.otherStories[2],null)
 assert.ok(changeSlot(disk,settings,()=>true,0,campaignAt(disk,0)))
 assert.equal(settings.storyDifficulty,'hard')
 assert.ok(changeSlot(disk,settings,()=>true,0,null))
 assert.equal(disk.activeSlot,1)
 assert.ok(!JSON.stringify(disk).includes('7805'))
})
test('Failed writes leave active and inactive checkpoints intact',()=>{
 const save={campaign:newCampaign('insane')},settings={storyDifficulty:'insane'}
 restoreSlots(save,settings)
 const original=structuredClone(save)
 for(const i of slots)for(const s of [null,newCampaign('easy')]){
   assert.equal(changeSlot(save,settings,()=>false,i,s),false)
   assert.deepEqual(save,original)
   assert.equal(settings.storyDifficulty,'insane')
 }
 assert.equal(changeSlot(save,settings,()=>true,3,newCampaign()),false)
})
test('A broken active checkpoint does not hide valid slots or restore a retired story',()=>{
 const save={campaign:{book:1,scene:'invalid'},otherStories:[null,null,newCampaign('easy')]}
 restoreSlots(save,{})
 assert.equal(save.activeSlot,2)
 assert.equal(save.campaign.difficulty,'easy')
 const retired={campaign:{version:1,next:8}}
 restoreSlots(retired,{})
 assert.equal(retired.campaign,null)
 assert.equal(retired.previousCampaign.next,8)
})
