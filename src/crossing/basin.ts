import {clamp,mix,smooth,forecast} from '../climate'
import type {Environment} from '../environment'
import type {Fire} from '../survival/sim'
import {emptyStock} from '../survival/supplies'
import {deep,overlook,meadow,radius} from '../high/land'
import {crest,floodsAt} from './land'

export type Region='home'|'crossing'

export const postStores=()=>({...emptyStock(),shot:5,bread:1,tinder:1})

// Save only long-lived changes. Weather follows the shared solar clock,
// even before the player has made a trip or allocated the second scene.
export function newReach(){
  return {
    fire:{fuel:0,embers:0,intensity:0} as Fire,
    level:.12,
    fork:emptyStock(),
    landing:{...emptyStock(),wood:3,bread:2,dried:2,tinder:1,branches:2},
    winterPost:postStores()
  }
}
export type Reach=ReturnType<typeof newReach>
export function riverState(level:number,north=false){
  return level>=floodsAt?(north?'Flooded · take the downstream bridge':'Flooded · take the upstream bridge'):
    level>=.36?'Deep · expect wet clothes':'Low · ford open'
}

// A front reaches the higher catchment 90 minutes before the cabin.
// Manual weather controls hold the same storm in both places.
export function upland(home:Environment,local:Environment){
  Object.assign(local,home)
  if(home.automatic){
    Object.assign(local,forecast(home.date+1.5/24))
    local.temperature-=2
    local.wind=clamp(local.wind+.07)
    local.windX=Math.sin(local.bearing*Math.PI/180)*local.wind
    local.windZ=-Math.cos(local.bearing*Math.PI/180)*local.wind
  }
}

// Only the traveller and nearby scenery feel the exposed saddle or
// the wooded lee. The catchment, remote provisions and timber retain the
// regional forecast. The same wind factor applies to unattended field fires.
export function exposure(x:number,z:number){
  if(radius(x,z)>120)return Math.min(1,overlook(x,z)*1.35+.36*meadow(x,z))-.68*deep(x,z)
  if(x<26)return 0
  const ridge=smooth(.23,.88,crest(x,z))
  const vale=smooth(35,10,Math.hypot(x-56,z-19))
  return smooth(26,36,x)*(ridge-.69*vale)
}
export const trailWind=(wind:number,aspect:number)=>clamp(wind*(1+.77*aspect))
export function trailAir(base:Environment,local:Environment,aspect:number){
  Object.assign(local,base)
  local.temperature-=4*Math.max(0,aspect)
  local.wind=trailWind(base.wind,aspect)
  local.windX=Math.sin(local.bearing*Math.PI/180)*local.wind
  local.windZ=-Math.cos(local.bearing*Math.PI/180)*local.wind
}

// Integrate the hydrograph, rather than using a weather switch. A squall
// can pass while the ford is still closed. Thaw also contributes runoff.
export function runoff(r:Reach,air:Environment,m:number){
  const melt=air.snow*clamp(air.temperature/7)
  const target=clamp(.08+air.rain*1.14+.7*melt)
  const tau=target>r.level?58:315
  r.level=mix(r.level,target,1-Math.exp(-m/tau))
}
