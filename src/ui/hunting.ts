import type {Day} from '../survival/day'
import type {Play} from '../survival/play'
import {icon} from './icons'
import {$} from '../input'
import './hunting.css'

// The vane and the direction read from a print use the same fixed camera
// bearing as the stick. Neither one updates from an unseen animal's position.
const arrow='<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16"/><path d="M18 3l6 17-6-5-6 5zM18 14v16m-4-3 4-5 4 5"/></svg>'
export function huntControl(day:Day,play:Play,refresh:()=>void){
  const {hunt}=play
  const toggle=document.createElement('button')
  toggle.id='hunt'
  const bearing=document.createElement('aside')
  bearing.id='hunt-bearing'
  bearing.innerHTML=arrow+'<div><small></small><span></span></div>'
  const dial=bearing.querySelector('svg')!,info=bearing.querySelector('small')!,name=bearing.querySelector('span')!
  $('hud').append(toggle,bearing)
  function action(){
    play.toggleHunt()
    refresh()
  }
  toggle.ontouchstart=e=>{e.preventDefault();action()}
  toggle.onclick=action
  let last='',text='',angle=Infinity
  return (tracks:boolean)=>{
    const active=play.active?.id
    const aiming=active==='aim'
    const on=hunt.stalking
    const visible=!day.inside&&!day.stores.pack.log&&(!active||aiming)
    toggle.hidden=!visible||(!tracks&&!on&&!day.stores.pack.gun)||hunt.stage==='shot'||hunt.stage==='lower'
    const label=aiming?'Lower':on?'Walk':'Hunt'
    if(label!==last){
      last=label
      toggle.innerHTML=icon(aiming?'gun':on?'stalk':'tracks')+'<span>'+label+'</span><kbd>Q</kbd>'
      toggle.setAttribute('aria-pressed',String(on))
      toggle.setAttribute('aria-label',label)
    }
    bearing.hidden=!visible||!on
    if(bearing.hidden)return
    const track=hunt.reading
    const wind=day.air.wind
    const title=track?'Trail direction':wind<.03?'Calm':wind>.45?'Strong wind':'Wind'
    const status=track?.name??(!day.stores.pack.gun?'Stalking':day.stores.loaded?'Loaded':'Unloaded')
    if(text!==title+status){
      text=title+status
      info.textContent=title;name.textContent=status
      bearing.classList.toggle('spoor',!!track)
    }
    const degrees=track?180-track.yaw*180/Math.PI+24:day.air.bearing+24
    if(Math.abs(degrees-angle)>.75){
      angle=degrees;dial.style.transform='rotate('+angle+'deg)'
    }
  }
}
