export const fpsCaps=[0,30,40,45,50,60,72,75,90,100,120,144,165,180,200,240,244,360]

// Only the active scene requests frames. Advance the ideal deadline rather
// than rounding each interval up to a whole number of monitor refreshes.
export class FrameClock{
  constructor(){this.configure(0)}
  configure(cap){
    this.cap=fpsCaps.includes(cap)?cap:0
    this.limit=null
    this.next=0
    this.first=this.stamp=this.previous=null
    this.count=0
  }
  due(now,ceiling=0){
    const limit=ceiling?Math.min(this.cap||ceiling,ceiling):this.cap
    const period=limit?1000/limit:0
    const reset=limit!==this.limit||now-this.stamp>1000||now<this.stamp
    if(reset){
      this.limit=limit
      this.first=null
      this.next=now
    }
    if(now+.25<this.next)return false
    // Discard missed slots after a stall. Never render a burst to catch up.
    this.next=(now-this.next>=period?now:this.next)+period
    this.stamp=now
    return true
  }
  // Called once per completed image, independent of GPU passes and fixed steps.
  presented(){
    if(this.stamp==null||this.previous===this.stamp)return
    this.previous=this.stamp
    if(this.first==null){this.first=this.stamp;this.count=0;return}
    this.count++
    const elapsed=this.stamp-this.first
    if(elapsed>=499){
      this.onSample?.(Math.round(1000*this.count/elapsed))
      this.first=this.stamp
      this.count=0
    }
  }
  // A frame intentionally held for the cap can wait another refresh before
  // it is presented. Don't interpret that wait as GPU overload.
  slow(ms){return ms>(this.cap&&this.cap<60?1000/this.cap+17:30)}
}
export const frames=new FrameClock()
