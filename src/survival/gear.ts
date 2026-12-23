import type {Day} from './day'
import type {Choice} from './activities'
import {items,type Item} from './supplies'

export const tools=['axe','hatchet','knife','gun','rod','coat'] as const
export type Tool=typeof tools[number]
export function canService(item:Item):item is Tool{return tools.some(t=>t===item)}

// Indexed by successful activity IDs. A miss expends a charge, already
// accounted for when the gun was loaded. A failed reload costs nothing.
const uses:Record<string,[Tool,number]>={
  chop:['axe',1],split:['axe',1],buck:['hatchet',2],limb:['hatchet',2],hew:['hatchet',1],
  clean:['knife',1],dress:['knife',3],takeCatch:['knife',1],prepareHide:['knife',2],
  preparePelt:['knife',1],reload:['gun',3],fish:['rod',2]
}
export function wear(d:Day,action:string){
  const use=uses[action]
  if(!use)return
  const [item,n]=use,s=d.stores
  if(!s.pack[item])return
  s.durability[item]=Math.max(0,(s.durability[item]??100)-n*(s.quality.temper&&(item==='axe'||item==='hatchet')?.5:1))
}
export function maintain(d:Day,item:Item){
  if(!canService(item)||!d.stores.pack[item]||(d.stores.durability[item]??100)>=100)return false
  d.stores.durability[item]=100
  if(item==='coat')d.body.insulation=d.stores.insulation
  return true
}

// Even a completely dull tool can earn its own upkeep. Only the last
// half of condition adds time, up to 50% at the limit. No breakage roll.
export function penalty(d:Day,item:Tool){
  return Math.max(0,50-(d.stores.durability[item]??100))/100
}
export function workPace(d:Day,choice:Choice):Choice{
  const use=uses[choice.id]
  if(!use||choice.id==='fish')return choice // Drift handles line condition.
  const delay=penalty(d,use[0])
  if(!delay)return choice
  const minutes=choice.minutes&&Math.ceil(choice.minutes*(1+delay))
  return {...choice,minutes,name:minutes?choice.name.replace(/\d+ min/,minutes+' min'):choice.name,
    speed:(choice.speed??1)/(1+delay*.5)}
}
export function care(d:Day,item:Tool):Choice{
  const name=items[item].name
  return {id:'care',name:'Tending '+name.toLowerCase(),work:'idle',clip:'care-'+item,minutes:20,
    reason:!d.stores.pack[item]?'Bring your '+name.toLowerCase():d.body.danger||undefined,
    effect:()=>maintain(d,item)?name+' · In good order':'No repair needed'}
}
export const improved={
  temper:'Steel edge',straps:'Pack straps',wool:'Double wool'
}
export type Upgrade=keyof typeof improved
export function upgradeFor(item:Item):Upgrade|undefined{
  return item==='axe'||item==='hatchet'?'temper':item==='satchel'?'straps':item==='coat'?'wool':undefined
}
