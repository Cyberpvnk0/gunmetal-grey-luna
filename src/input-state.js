// Persistent physical keyboard tracker.
// Survives modal and buff-draft transitions so holding WASD/Shift/R across
// a level-up or floor-clear draft resumes smooth movement immediately upon
// returning to play, without requiring key release and re-press.
export function createInputState(){
  const physicalHeld=new Set()

  function keyDown(code,isEditable=false){
    if(isEditable||!code)return
    physicalHeld.add(code)
  }

  function keyUp(code){
    if(!code)return
    physicalHeld.delete(code)
  }

  // Only called on OS/window focus loss (blur / document.hidden) where
  // keyup events may never reach the window.
  function clearAll(){
    physicalHeld.clear()
  }

  function has(code){
    return physicalHeld.has(code)
  }

  function size(){
    return physicalHeld.size
  }

  function readControls(active){
    if(!active){
      return {x:0,z:0,sprint:false,guard:false,anyHeld:physicalHeld.size>0}
    }
    const right=physicalHeld.has('KeyD')||physicalHeld.has('ArrowRight')
    const left=physicalHeld.has('KeyA')||physicalHeld.has('ArrowLeft')
    const down=physicalHeld.has('KeyS')||physicalHeld.has('ArrowDown')
    const up=physicalHeld.has('KeyW')||physicalHeld.has('ArrowUp')
    return {
      x:Number(right)-Number(left),
      z:Number(down)-Number(up),
      sprint:physicalHeld.has('ShiftLeft')||physicalHeld.has('ShiftRight'),
      guard:physicalHeld.has('KeyV'),
      anyHeld:physicalHeld.size>0
    }
  }

  return {physicalHeld,keyDown,keyUp,clearAll,has,size,readControls}
}
