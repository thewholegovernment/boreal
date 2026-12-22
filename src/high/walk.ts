import type {Vector2,Vector3} from 'three'
import type {Day} from '../survival/day'
import type {Play} from '../survival/play'
import {message} from '../input'
import {plan,type Plan} from './roads'

// The atlas supplies waypoints, never a position change. Every substep
// goes through the same collisions, weather, wildlife and survival clock.
export function walker(main:HTMLElement,day:Day,game:Play,p:Vector3){
  const stop=document.createElement('button')
  stop.id='halt';stop.hidden=true
  main.append(stop)
  let path:Plan|undefined,destination='',pace=1,i=0,stalled=0,x=0,z=0,alert=''
  function cancel(reason=''){
    if(!path)return
    path=undefined;stop.hidden=true
    if(reason)message(reason)
  }
  stop.onclick=()=>cancel()
  window.addEventListener('walk-high',e=>{
    if(!day.away||day.body.cause)return
    if(game.active)return message('Finish your work first')
    const detail=(e as CustomEvent<{destination:string,pace:number,via?:string}>).detail
    cancel()
    const result=plan(p.x,p.z,detail.destination,day.reach.level,detail.via)
    if(!result)return message('Find the trail first')
    destination=detail.destination;path=result
    x=p.x;z=p.z;i=stalled=0
    pace=detail.pace===3?3:1
    alert=day.body.danger||''
    stop.textContent='Stop  ·  '+destination+'  '+pace+'×'
    stop.hidden=false
  })
  function steer(dt:number,v:Vector2){
    if(!path)return
    if(!day.away||day.body.cause||game.active||v.lengthSq()>.001||game.hunt.stalking||Math.hypot(x-p.x,z-p.z)>2)return cancel()
    if(day.body.danger&&day.body.danger!==alert)return cancel(day.body.danger)
    const d=Math.hypot(x-p.x,z-p.z)
    stalled=d<.003?stalled+dt:0
    if(stalled>1.3)return cancel('Trail blocked · Check the river sketch')
    x=p.x;z=p.z
    while(i<path.line.length){
      const [a,b]=path.line[i]
      const length=Math.hypot(a-x,b-z)
      if(length>.25){v.set(a-x,b-z).setLength(2.25);return}
      i++
    }
    cancel(destination)
  }
  return {steer,cancel,get active(){return !!path},get pace(){return path?pace:1}}
}
