import type {Environment} from './environment'
import {$,field} from './input'

function two(n:number){return String(n).padStart(2,'0')}

export function environmentUI(e:Environment){
  const hour=field('hour'), time=$('clockTime'), speed=$<HTMLSelectElement>('speed')
  const light=$('light'), icon=light.querySelector('use')!
  const panel=$('panel'), tools=$('tools')
  let previousMinute=-1, previousSpeed=-1, previousDark:boolean|undefined

  function refresh(){
    const dark=e.dusk>.48
    if(dark!==previousDark){
      previousDark=dark
      icon.setAttribute('href',dark?'#moon':'#sun')
      light.title=dark?'Switch to afternoon':'Switch to dusk'
      light.setAttribute('aria-label',light.title)
    }
    if(panel.hidden||tools.hidden){
      // Release keyboard input when the panel closes via a shortcut.
      if(document.activeElement===hour)hour.blur()
      if(document.activeElement===speed)speed.blur()
      return
    }
    if(e.speed!==previousSpeed){
      previousSpeed=e.speed
      speed.value=String(e.speed)
    }
    // At high speed, let the user hold the thumb still while scrubbing.
    const minute=hour.matches(':active')?hour.valueAsNumber:Math.floor(e.hour*60+1e-8)%1440
    if(minute===previousMinute)return
    previousMinute=minute
    const text=two(Math.floor(minute/60))+':'+two(minute%60)
    time.textContent=text
    hour.setAttribute('aria-valuetext',text)
    if(hour.valueAsNumber!==minute)hour.valueAsNumber=minute
  }

  light.onclick=()=>{e.toggleLight();refresh()}
  hour.oninput=()=>{e.setHour(hour.valueAsNumber/60);refresh()}
  speed.onchange=()=>{e.speed=Number(speed.value);refresh()}
  $('dev').addEventListener('click',refresh)
  refresh()
  return refresh
}
