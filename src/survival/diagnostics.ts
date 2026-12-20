import {$,field} from '../input'
import type {Day} from './day'

export function diagnostics(day:Day){
  const {body}=day
  const details=document.createElement('details')
  details.id='diagnostics'
  const stats=['health','hunger','thirst','warmth','fatigue','stamina','wetness','insulation','rate'] as const
  details.innerHTML='<summary>Survival simulation</summary>'+stats.map(k=>
    '<label>'+ (k==='rate'?'Depletion':k)+'<input type="range" id="sim-'+k+'" min="0" step="0.01" max="'+(k==='rate'?12:k==='insulation'?1:100)+'"><output></output></label>').join('')+
    '<label>Unlimited stamina<input id="unlimited" type="checkbox"></label><label>Invulnerable<input id="invulnerable" type="checkbox"></label><small id="diagnosis"></small>'
  $('openLab').after(details)
  const sliders=stats.map(k=>{
    const input=field('sim-'+k),output=input.nextElementSibling!
    input.oninput=()=>body[k]=input.valueAsNumber
    return ()=>{
      if(!input.matches(':active'))input.valueAsNumber=body[k]
      output.textContent=body[k].toFixed(k==='rate'||k==='insulation'?2:0)
    }
  })
  for(const k of ['unlimited','invulnerable'] as const)field(k).onchange=()=>body[k]=field(k).checked
  let stamp=-100
  return ()=>{
    if(!details.open||$('panel').hidden||performance.now()-stamp<90)return
    stamp=performance.now()
    for(const refresh of sliders)refresh()
    $('diagnosis').textContent=body.thermal+' · Max stamina '+Math.round(body.maxStamina)+' · Speed ×'+body.speedFactor.toFixed(2)+' · Interior '+Math.round(body.indoorTemp)+'°C · '+Math.floor(body.minutes)+' min survived'
  }
}
