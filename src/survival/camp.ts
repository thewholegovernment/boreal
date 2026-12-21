import type {Region} from '../crossing/basin'
import type {Fire} from './sim'
import type {Stock} from './supplies'
import type {Position,Stand} from './sites'

export interface Camp extends Stand {
  id:number
  region:Region
  bed:boolean
  cover:boolean
  ring:boolean
  fire:Fire
  stock:Stock
}

export interface Drop extends Stand {
  id:number
  region:Region
  item:'log'|'branches'|'wood'
  count:number
}

export function nextId(list:readonly {id:number}[]){
  return list.reduce((id,v)=>Math.max(id,v.id+1),1)
}

export const distance=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.z-b.z)
export function offset(c:Stand,x:number,z:number){
  const co=Math.cos(c.yaw),si=Math.sin(c.yaw)
  return {x:c.x+x*co+z*si,z:c.z-x*si+z*co}
}

export const maxCamps=12,maxDrops=48
export const ringDistance=1.95
export function ringAt(c:Stand){return offset(c,0,ringDistance)}
export const campTime=(bed:boolean,cover:boolean)=>cover?18:bed?8:4

// The canvas slopes down behind the bed. Keep that rear panel solid, the
// front completely open and the fire reachable from the dry side.
export function campOpen(camps:Camp[],region:Region,x:number,z:number){
  for(const c of camps){
    const u=x-c.x,v=z-c.z
    if(c.region!==region||Math.abs(u)>3||Math.abs(v)>3)continue
    const co=Math.cos(c.yaw),si=Math.sin(c.yaw)
    const side=Math.abs(u*co-v*si),front=u*si+v*co
    if(c.ring&&side**2+(front-ringDistance)**2<.76**2)return false
    if(c.cover&&((side<1.6&&front<-.53&&front> -1.45)||
      (side-1.34)**2+(front-.1)**2<.29**2))return false
  }
  return true
}
