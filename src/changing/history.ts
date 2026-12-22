import {clamp} from '../climate'
import type {Environment} from '../environment'
import type {Day} from '../survival/day'
import {newBanks,tendBanks,validBanks} from './banks'
import {newCuts,validCuts} from './cuts'

const dayLength=1440
type Gale={at:number,bearing:number,force:number,seed:number}
function watershed(){
  return {stress:0,gale:null as Gale|null,pools:0,soak:0,flush:0}
}
type Watershed=ReturnType<typeof watershed>

export function newChanges(){
  return {home:watershed(),crossing:watershed(),banks:newBanks(),cuts:newCuts(),picked:{} as Record<string,number>}
}

// Persist an event, not every broken branch. A long gale can break the
// canopy once. Wait for the load to ease before arming the next storm.
function tend(s:Watershed,air:Environment,now:number,salt:number){
  const before=s.stress
  s.stress=clamp(before+(air.wind>.52?(air.wind-.52)/15:-1/90))
  if(before<1&&s.stress===1&&(!s.gale||now-s.gale.at>dayLength)){
    s.gale={at:now,bearing:air.bearing,force:clamp((air.wind-.4)*2),seed:Math.imul(now,salt)>>>0}
  }
  if(s.gale&&now-s.gale.at>=10*dayLength)s.gale=null

  // Ruts fill first and dry before the soil beneath them. Even a sunny
  // interval after rain leaves wet hollows for the walk back.
  const sun=air.daylight*(1-air.cloud),warm=clamp(air.temperature/20)
  const thaw=air.snow*warm*.32
  s.pools=clamp(s.pools+(air.rain+thaw)/92-(.04+.09*sun+.05*warm+.05*air.wind)/100)
  const soil=s.soak
  s.soak=clamp(soil+air.rain/150-(.33+.4*sun+.27*warm)/1440)
  if(soil<.8&&s.soak>=.8&&air.temperature>=5&&air.snow<.05&&
    (!s.flush||now-s.flush>5*dayLength))s.flush=now
  if(s.flush&&now-s.flush>=5*dayLength)s.flush=0
}

export function tendChanges(day:Day,now:number){
  tend(day.changes.home,day.env,now,73856093)
  tend(day.changes.crossing,day.upstream,now,19349663)
  day.env.pools=day.changes.home.pools
  day.upstream.pools=day.changes.crossing.pools
  tendBanks(day,now)
}

// Each picked patch has one chance per season at a smaller, short-lived
// second crop. A downpour immediately after harvesting does not qualify.
export function secondCrop(day:Day,away:boolean,id:string){
  const picked=day.changes.picked[id]
  if(picked===undefined||day.env.snow>=.08)return false
  const wet=day.changes[away?'crossing':'home'].flush
  if(wet-picked<7*dayLength)return false
  const age=day.body.minutes-wet,delay=480+(Number(id.slice('mushrooms-'.length))*137)%720
  return age>=delay&&age<delay+3*dayLength
}

export function validChanges(value:unknown,now:number,records:Record<string,number>){
  const object=(v:unknown,n?:number)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&
    (n===undefined||Object.keys(v).length===n)
  const minute=(v:number)=>Number.isSafeInteger(v)&&v>=0&&v<=now
  const ratio=(v:number)=>Number.isFinite(v)&&v>=0&&v<=1
  function region(s:Watershed){
    if(!object(s,5)||!ratio(s.stress)||!ratio(s.pools)||!ratio(s.soak)||!minute(s.flush))return false
    const g=s.gale
    return g===null||object(g,4)&&minute(g.at)&&ratio(g.force)&&Number.isFinite(g.bearing)&&
      g.seed===(g.seed>>>0)
  }
  if(!object(value,5))return false
  const s=value as ReturnType<typeof newChanges>
  return region(s.home)&&region(s.crossing)&&validBanks(s.banks,now)&&validCuts(s.cuts,now,records)&&
    object(s.picked)&&Object.entries(s.picked).every(([id,at])=>
      /^mushrooms-\d+$/.test(id)&&records[id]===1&&minute(at))
}
