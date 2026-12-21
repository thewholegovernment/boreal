// Each stage reports a fraction of its own work. Weight the stages by
// measured construction time, independently of frame rate and game time.
export function* stage<T>(from:number,to:number,work:Generator<number,T>){
  yield from
  for(;;){
    const step=work.next()
    if(step.done)return step.value
    yield from+step.value*(to-from)
  }
}

// Keep the partial scenery private. A cancelled walk leaves it ready for
// the next attempt. Loading a save or jumping directly finishes it at once.
export function prepare<T>(build:Generator<number,T>){
  let state:IteratorResult<number,T>={done:false,value:0}
  function advance(fraction:number){
    while(!state.done&&state.value<fraction)state=build.next()
  }
  function finish(){
    while(!state.done)state=build.next()
    return state.value
  }
  return {advance,finish}
}
