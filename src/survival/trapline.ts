import type {Day} from './day'
import type {Position} from './sites'
import type {Wildlife} from './wildlife'
import {routes,recoveryMinutes} from './hunt'
import {distance} from './camp'
import {runs} from './runs'

export interface SetTrap {
  run:string
  kind:'snare'|'boxTrap'
  status:'armed'|'caught'|'spent'|'sprung'
  checked:number
  noted:'set'|'baited'|'reset'|'empty'|'sprung'|'taken'
  bait:boolean
  effort:number
  caught:number
}
export interface Rack {
  kind:'hide'|'pelt'
  dry:number
  started:number
}
export interface Line {sets:SetTrap[],rack:Rack|null}
export const keeps=24*60
export const cureHours=(kind:Rack['kind'])=>kind==='hide'?16:8
const habitats=new Map(runs.map(run=>[run.id,{run,route:routes.find(r=>r.range.id===run.id&&!r.deer)!}]))
const notes=['set','baited','reset','empty','sprung','taken']

// A trapped hare leaves the hunting population at the same instant it
// enters the trap. A later reload cannot turn that hare into two meals.
export function validLine(value:unknown,now:number,wildlife:Wildlife){
  const line=value as Line
  if(!line||typeof line!=='object'||Object.keys(line).length!==2||
    !Array.isArray(line.sets)||line.sets.length>3)return false
  const past=(n:number)=>Number.isFinite(n)&&n>=0&&n<=now
  const rack=line.rack
  if(rack!==null&&(!rack||Object.keys(rack).length!==3||!['hide','pelt'].includes(rack.kind)||
    !past(rack.started)||!Number.isFinite(rack.dry)||rack.dry<0||rack.dry>1))return false
  const seen=new Set<string>()
  for(const s of line.sets){
    if(!s||Object.keys(s).length!==8||!habitats.has(s.run)||seen.has(s.run)||
      !['snare','boxTrap'].includes(s.kind)||!['armed','caught','spent','sprung'].includes(s.status)||
      !notes.includes(s.noted)||!past(s.checked)||typeof s.bait!=='boolean'||
      (s.bait&&(s.kind!=='boxTrap'||s.status!=='armed'))||
      !Number.isFinite(s.effort)||s.effort<0||s.effort>1000)return false
    seen.add(s.run)
    if(s.status==='caught'||s.status==='spent'){
      const a=wildlife[s.run]
      if(!a||!past(s.caught)||s.caught<s.checked||
        (s.status==='spent')!==(Math.floor(now)-s.caught>=keeps))return false
      // Old, spoiled sets can coexist with the next animal on this run.
      const recovered=now-s.caught>=recoveryMinutes(habitats.get(s.run)!.route)
      if(!recovered&&(!a.cleared||a.down!==s.caught))return false
    }else if(s.caught!==-1)return false
  }
  return true
}

// Called once for each crossed survival minute, including accelerated sleep
// and travel. Use the weather in the habitat, even if its scene is unloaded.
export function tendLine(day:Day,now:number,observer?:Position){
  const {sets,rack}=day.line
  if(rack&&rack.dry<1){
    const e=day.env
    const air=.69+e.wind*.57+e.daylight*.3+Math.min(.18,e.temperature*.009)
    const rain=Math.min(1,e.rain*1.9+e.snowfall*1.2+e.fog*.43)
    const rate=Math.max(.12,air)*(1-rain)*(e.temperature<0?.49:1)
    rack.dry=Math.min(1,rack.dry+rate/(60*cureHours(rack.kind)))
  }
  for(const s of sets){
    if(s.status==='caught'&&now-s.caught>=keeps)s.status='spent'
    if(s.status!=='armed')continue
    const {run,route}=habitats.get(s.run)!
    let animal=day.wildlife[s.run]
    const near=observer&&run.region===day.region
    // Keep an observed animal in view. A player camped right on a run
    // also keeps game away, even during a long rest.
    if(near&&(distance(observer,run)<14||animal&&distance(observer,animal)<15))continue
    if(!animal||animal.down>=0){
      if(animal&&now-animal.down<recoveryMinutes(route))continue
      animal=day.wildlife[s.run]=route.birth(now)
    }
    const air=run.region==='home'?day.env:day.upstream
    const twilight=Math.min(Math.abs(air.hour-air.sunrise),Math.abs(air.hour-air.sunset))<1.5
    const activity=twilight?1.65:air.daylight<.3?1.09:.86
    const storm=Math.min(.74,air.rain*.43+air.snowfall*.49+air.wind*.28)
    s.effort+=activity*(1-storm)*(s.bait?1.86:1)
    // Variation is keyed to the run and date. Reading a save or checking
    // the line repeatedly never draws another result for this encounter.
    const dayIndex=Math.floor((now+480)/1440)
    const date=dayIndex*17+route.index*31
    const threshold=(s.kind==='snare'?295:448)+(route.index*41)%109
    if(s.effort<threshold)continue
    const slipped=!s.bait&&s.run!=='falls'&&date%5===0
    s.bait=false
    if(slipped){s.status='sprung';continue}
    s.status='caught';s.caught=now
    animal.down=now;animal.cleared=true;animal.speed=animal.flee=animal.alert=0
  }
}
