import {Environment} from '../environment'
import type {Day} from './day'
import {critical,Survival,type Context} from './sim'

export const trailMinutes=(day:Day)=>Math.round(105/day.stores.slow)
export type Hazard=keyof typeof critical
export type JourneyWarning=ReturnType<typeof assessJourney>

// Refresh at the sign and before departure, never during proximity scans. Walk the
// exposed trail on copies, including prior exposure and the fixed fires.
// Remote camp rings cannot warm the trail, so leave them out of the forecast.
// Sample each minute so even a brief cold spell along the way counts.
export function assessJourney(day:Day,minutes:number,aspect?:(progress:number)=>number){
  const body=Object.assign(new Survival(),structuredClone(day.body))
  const env=Object.assign(new Environment(),day.env)
  const walk:Context={work:'walk',load:day.load,inside:false,fireDistance:Infinity,
    away:day.away,basin:structuredClone(day.reach),local:new Environment(),
    rescue:day.away?'return':undefined}
  if(aspect){
    walk.trail=new Environment()
    body.insulation=day.stores.insulation
  }
  const risks=new Set<Hazard>()
  function check(){
    if(body.warmth<=critical.warmth)risks.add('warmth')
    if(body.thirst>=critical.thirst)risks.add('thirst')
    if(body.hunger>=critical.hunger)risks.add('hunger')
    if(body.fatigue>=critical.fatigue)risks.add('fatigue')
  }
  check()
  // Allow a little time for the short approach and turn at the post.
  const horizon=minutes+Math.min(2,Math.ceil(3*env.speed))
  for(let i=0;i<horizon;i++){
    if(aspect)walk.aspect=aspect(i/horizon)
    if(!body.step(env,0,walk,1))break
    check()
  }
  return {risks:[...risks],lethal:!!body.cause,injury:body.health<day.body.health}
}
