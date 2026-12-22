import type {Day} from '../survival/day'
import type {Position,Site} from '../survival/sites'
import type {Choice} from '../survival/activities'
import {floodsAt} from '../crossing/land'

// Slack water off the tread at each ford, then three quieter catches
// along the river. Save order is stable. Higher shelves need a bigger rise.
export const bends=[
  {x:-3.23,z:2,side:-1,threshold:floodsAt,ford:1},
  {x:3.23,z:-93,side:1,threshold:.76,ford:-94},
  {x:157.33,z:517,side:-1,threshold:.7,ford:516},
  {x:-188.84,z:-406,side:-1,threshold:.82}, // Spar beach
  {x:-5.12,z:188,side:-1,threshold:.72}, // Flags
  {x:245.83,z:700,side:1,threshold:.8} // Sawyers’ pool
]
export const dayLength=1440,traceLife=9*dayLength,restock=7*dayLength
export function newBanks(){
  return {high:0,crest:0,left:0,peak:0,collected:bends.map(()=>0)}
}
type Banks=ReturnType<typeof newBanks>

export function validBanks(value:unknown,now:number):boolean{
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==5)return false
  const {high,crest,left,peak,collected}=value as Banks
  const minute=(v:number)=>Number.isSafeInteger(v)&&v>=0&&v<=now
  const level=(v:number)=>Number.isFinite(v)&&v>=floodsAt&&v<=1
  return minute(high)&&minute(left)&&(high?high>left&&level(crest):crest===0)&&
    (left?level(peak):peak===0)&&Array.isArray(collected)&&collected.length===bends.length&&
    bends.every((_,i)=>minute(collected[i])&&(!collected[i]||!!left))
}

// Measure the catchment even with High Water unloaded. A brief surge or
// a river hovering at the closure mark cannot generate fresh deposits.
export function tendBanks(day:Day,now:number){
  const b=day.changes.banks,water=day.reach.level
  if(water>=floodsAt){
    b.high ||= now
    b.crest=Math.max(b.crest,water)
  }else if(b.high){
    if(now-b.high<30)b.high=b.crest=0
    else if(water<.36){
      b.peak=b.crest
      b.left=now
      b.high=b.crest=0
    }
  }
}

// The cooldown is evaluated at deposition, never at pickup. Thus even
// waiting a week beside the same bare bank cannot respawn the catch.
export function sticks(b:Banks,i:number,age:number){
  const at=b.collected[i]
  return age>=0&&age<5*dayLength&&b.peak>=bends[i].threshold&&(!at||b.left-at>=restock)
}
export function exterior(day:Day){
  return day.away&&!day.inside&&!day.expedition.out&&day.changes.banks.left>0
}
function available(day:Day,i:number){
  const b=day.changes.banks
  return exterior(day)&&!day.stores.pack.log&&day.reach.level<.4&&sticks(b,i,day.body.minutes-b.left)
}
const id=(i:number,b:Banks)=>'wrack-'+i+'-'+b.left
export function bankChoice(day:Day,site:Site):Choice|undefined{
  if(site.kind!=='branches'||!site.id.startsWith('wrack-'))return
  const b=day.changes.banks
  const i=bends.findIndex((v,n)=>v.x===site.x&&v.z===site.z&&id(n,b)===site.id)
  const reason=()=>site.disabled||day.changes.banks!==b||i<0||id(i,b)!==site.id||!available(day,i)?
    'No loose sticks here':!day.stores.room('branches')?'Make room in your satchel':undefined
  return {id:'branches',name:'Salvage kindling',clip:'pick-branches',cue:'Lift fork',reason:reason(),
    effect:()=>{
      const blocked=reason()
      if(blocked)return blocked
      b.collected[i]=Math.floor(day.body.minutes)
      day.stores.pack.branches++
      site.disabled=true
      return 'Salvaged kindling from the riverbank'
    }}
}

export function nearby(day:Day,p:Position,sites:Site[]){
  if(!exterior(day)||day.stores.pack.log)return
  for(let i=0;i<bends.length;i++){
    const {x,z}=bends[i]
    if((x-p.x)**2+(z-p.z)**2<1.66**2&&available(day,i))
      sites.push({id:id(i,day.changes.banks),kind:'branches',x,z})
  }
}
