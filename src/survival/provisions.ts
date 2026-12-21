import {canCook,type Fire} from './sim'
import {foodDates,foodLife,items,type Perishable} from './supplies'
import {lifeLeft} from './larder'
import type {Day} from './day'
import type {Choice} from './activities'

// Portion for portion, every product is lighter than its ingredient.
// Work spends time before the animation hands the new food to the player.
// A batch can fail if the fire dies, or the oldest portion spoils meanwhile.
function prepare(day:Day,input:Perishable,output:Perishable,n:number,minutes:number,fire?:Fire){
  const {stores:s,body}=day,{pack}=s
  const amount=pack[input]
  const reason=!amount?'Bring '+items[input].name.toLowerCase():
    lifeLeft(day,pack,input)<=minutes+1?'Too close to spoiling':
    pack.log?'Set down your load':undefined
  let done=false
  function effect(){
    if(done||reason)return reason??''
    if(fire&&!canCook(fire))return 'The fire is too low'
    const dates=foodDates(pack),now=body.minutes
    if(pack[input]!==amount||dates[input][0]<=Math.floor(now)||dates[input].length!==amount)
      return 'Food spoiled before you finished'
    if(dates[output].length!==pack[output])return 'Could not store the food'
    // Stale ingredients keep a shorter time after cooking or drying.
    // Calculate each yield separately so a mixed batch stays in order.
    const yields=dates[input].slice(0,n).map(deadline=>{
      const freshness=(deadline-Math.floor(now))/foodLife[input]
      const kept=output==='dressed'?freshness:freshness+.5
      return Math.ceil(now)+Math.round(foodLife[output]*Math.min(1,kept))
    })
    if(!s.removeFood(input,n))return 'No food left'
    done=true
    dates[output].push(...yields)
    dates[output].sort((a,b)=>a-b)
    pack[output]+=n
    return output==='dressed'?'Trout cleaned · Roast or smoke it at a fire':
      items[output].name+(n>1?' × '+n:'')+' · Ready'
  }
  return {reason,effect,minutes}
}

export function cleanTrout(day:Day):Choice{
  const work=prepare(day,'trout','dressed',1,5)
  return {id:'clean',name:'Clean trout · 5 min',clip:'fish-clean',work:'idle',...work,
    reason:!day.stores.pack.knife?'Bring a hunting knife':day.wading?'Find dry ground':work.reason}
}

interface Batch {
  id:string
  title:string
  input:Perishable
  output:Perishable
  minutes:number
  max:number
  knife?:boolean
}
const recipes:Batch[]=[
  {id:'smoke',title:'Smoke trout',input:'dressed',output:'smoked',minutes:90,max:3},
  {id:'dry',title:'Smoke venison',input:'raw',output:'dried',minutes:90,max:3,knife:true},
  {id:'smokeHare',title:'Smoke hare',input:'hare',output:'driedHare',minutes:75,max:3,knife:true},
  {id:'dryBerries',title:'Dry berries',input:'berries',output:'driedBerries',minutes:60,max:6},
  {id:'dryMushrooms',title:'Dry chanterelles',input:'mushrooms',output:'driedMushrooms',minutes:45,max:6}
]

export function cookingOptions(day:Day,fire:Fire):Choice[]{
  const {pack}=day.stores
  const options:Choice[]=[]
  const weak=canCook(fire)?undefined:'Build up the fire'
  function roast(id:string,name:string,input:Perishable,output:Perishable,minutes=15){
    const work=prepare(day,input,output,1,minutes,fire)
    options.push({id,name:'Roast '+name+' · '+minutes+' min',work:'idle',
      clip:input==='dressed'?'roast-trout':'cook-roast',cue:'check roast',...work,reason:weak||work.reason})
  }
  if(pack.hare)roast('roastHareMeat','hare','hare','roastHare')
  if(pack.dressed)roast('roast','trout','dressed','roastTrout',12)
  roast('cook','venison','raw','cooked')
  if(!day.inside)for(const {id,title,input,output,minutes,max,knife} of recipes){
    const n=Math.min(max,pack[input])
    if(!n)continue
    const work=prepare(day,input,output,n,minutes,fire)
    options.push({id,name:title+(n>1?' × '+n:'')+' · '+minutes+' min',
      clip:'fire-stir',work:'idle',repeats:minutes>60?3:2,speed:1.24,rackSize:n,...work,
      reason:weak||work.reason||(knife&&!pack.knife?'Bring your knife':
        fire.fuel<minutes+15?'Add firewood for a long burn':undefined)})
  }
  return options
}
